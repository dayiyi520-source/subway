import type { BroadcastDialect, SaveData } from '../../../../packages/core/src/index';
import type { SoundEffectName } from '../core/GameCore';

export interface CanvasMetrics {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  logicalWidth: number;
  logicalHeight: number;
  frameX: number;
  frameY: number;
  frameWidth: number;
  frameHeight: number;
  dpr: number;
  safeTop: number;
  safeBottom: number;
  isWideDesktop: boolean;
}

export interface TouchEventPoint {
  x: number; // logical canvas X (0 .. logicalWidth)
  y: number; // logical canvas Y (0 .. logicalHeight)
  id: number;
}

export type TouchHandler = (pt: TouchEventPoint) => void;
export type WheelHandler = (dx: number, dy: number, pt: TouchEventPoint) => void;

export interface IPlatformAdapter {
  getCanvas(): CanvasMetrics;
  createOffscreenCanvas(width: number, height: number): HTMLCanvasElement;
  onTouchStart(cb: TouchHandler): () => void;
  onTouchMove(cb: TouchHandler): () => void;
  onTouchEnd(cb: TouchHandler): () => void;
  onScrollWheel(cb: WheelHandler): () => void;
  saveData(key: string, value: string): void;
  loadData(key: string): string | null;
  playSound(name: SoundEffectName, combo?: number): void;
  registerAudioBuffer(name: SoundEffectName, buf: AudioBuffer): void;
  loadAudioArrayBuffer(url: string): Promise<ArrayBuffer>;
  decodeAudio(raw: ArrayBuffer): Promise<AudioBuffer | null>;
  setMuted(muted: boolean): void;
  speakLine(text: string, dialect: BroadcastDialect): void;
  requestFrame(callback: (timestampMs: number) => void): number;
  syncCloudScore(save: SaveData): void;
  vibrate(kind: 'short' | 'long'): void;
  startTextInput(
    initial: string,
    maxLen: number,
    onChange: (value: string) => void,
    onConfirm: (value: string) => void
  ): void;
  stopTextInput(): void;
}

interface WxMiniGameGlobal {
  wx?: {
    createCanvas?: () => HTMLCanvasElement;
    getSystemInfoSync?: () => {
      windowWidth: number;
      windowHeight: number;
      pixelRatio: number;
      safeArea?: { top: number; bottom: number; height: number };
    };
    getMenuButtonBoundingClientRect?: () => { top: number; bottom: number; height: number };
    onTouchStart?: (cb: (res: { changedTouches: Array<{ clientX: number; clientY: number; identifier: number }> }) => void) => void;
    onTouchMove?: (cb: (res: { changedTouches: Array<{ clientX: number; clientY: number; identifier: number }> }) => void) => void;
    onTouchEnd?: (cb: (res: { changedTouches: Array<{ clientX: number; clientY: number; identifier: number }> }) => void) => void;
    setStorageSync?: (k: string, v: string) => void;
    getStorageSync?: (k: string) => string;
    createInnerAudioContext?: () => {
      src: string;
      volume: number;
      play: () => void;
      stop: () => void;
      destroy: () => void;
    };
    setUserCloudStorage?: (opts: { KVDataList: Array<{ key: string; value: string }> }) => void;
    vibrateShort?: (opts?: { type?: 'light' | 'medium' | 'heavy' }) => void;
    vibrateLong?: () => void;
    showKeyboard?: (opts: { defaultValue: string; maxLength: number; multiple: boolean; confirmHold: boolean; confirmType: string }) => void;
    hideKeyboard?: () => void;
    onKeyboardInput?: (cb: (res: { value: string }) => void) => void;
    onKeyboardConfirm?: (cb: (res: { value: string }) => void) => void;
    offKeyboardInput?: () => void;
    offKeyboardConfirm?: () => void;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class WebCanvasPlatformAdapter implements IPlatformAdapter {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private metrics: CanvasMetrics;

  private touchStartListeners = new Set<TouchHandler>();
  private touchMoveListeners = new Set<TouchHandler>();
  private touchEndListeners = new Set<TouchHandler>();
  private wheelListeners = new Set<WheelHandler>();

  private audioCtx: AudioContext | null = null;
  private decodedBuffers = new Map<SoundEffectName, AudioBuffer>();
  private muted = false;
  private mouseDown = false;

  private activeKeyHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(canvasId = 'gameCanvas') {
    const el = document.getElementById(canvasId);
    if (!(el instanceof HTMLCanvasElement)) {
      const created = document.createElement('canvas');
      created.id = canvasId;
      document.body.appendChild(created);
      this.canvas = created;
    } else {
      this.canvas = el;
    }

    const context = this.canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Failed to acquire 2D canvas context');
    }
    this.ctx = context;
    this.metrics = this.recomputeMetrics();

    window.addEventListener('resize', () => {
      this.metrics = this.recomputeMetrics();
    });

    this.bindInputEvents();
  }

  private recomputeMetrics(): CanvasMetrics {
    const cssWidth = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 375);
    const cssHeight = Math.max(480, window.innerHeight || document.documentElement.clientHeight || 667);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    const isWideDesktop = cssWidth > cssHeight * 0.78;
    let logicalWidth: number;
    let logicalHeight: number;
    let frameX: number;
    let frameY: number;
    let frameWidth: number;
    let frameHeight: number;

    if (!isWideDesktop) {
      // Dynamic mobile portrait scaling: fixed base width 375, height scales with real aspect ratio
      // so there is ZERO top/bottom whitespace or letterboxing on any phone!
      logicalWidth = 375;
      logicalHeight = clamp(Math.round(375 * (cssHeight / cssWidth)), 520, 960);
      frameX = 0;
      frameY = 0;
      frameWidth = logicalWidth;
      frameHeight = logicalHeight;
    } else {
      logicalHeight = clamp(Math.round(cssHeight * 0.96), 680, 820);
      logicalWidth = Math.round(logicalHeight * (cssWidth / cssHeight));
      frameWidth = clamp(Math.round(logicalHeight * 0.54), 375, 420);
      frameHeight = logicalHeight - 24;
      const showSideGuide = logicalWidth >= frameWidth + 320;
      const totalGroupW = showSideGuide ? frameWidth + 24 + 296 : frameWidth;
      frameX = Math.round((logicalWidth - totalGroupW) / 2);
      frameY = 12;
    }

    return {
      canvas: this.canvas,
      ctx: this.ctx,
      logicalWidth,
      logicalHeight,
      frameX,
      frameY,
      frameWidth,
      frameHeight,
      dpr,
      safeTop: 0,
      safeBottom: 0,
      isWideDesktop,
    };
  }

  private toLogicalPoint(clientX: number, clientY: number, id: number): TouchEventPoint {
    const rect = this.canvas.getBoundingClientRect();
    const nx = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    const ny = rect.height > 0 ? (clientY - rect.top) / rect.height : 0;
    return {
      x: nx * this.metrics.logicalWidth,
      y: ny * this.metrics.logicalHeight,
      id,
    };
  }

  private bindInputEvents(): void {
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.mouseDown = true;
      this.unlockAudioContext();
      const pt = this.toLogicalPoint(e.clientX, e.clientY, 0);
      this.touchStartListeners.forEach((cb) => cb(pt));
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.mouseDown) return;
      const pt = this.toLogicalPoint(e.clientX, e.clientY, 0);
      this.touchMoveListeners.forEach((cb) => cb(pt));
    });

    window.addEventListener('mouseup', (e) => {
      if (!this.mouseDown) return;
      this.mouseDown = false;
      const pt = this.toLogicalPoint(e.clientX, e.clientY, 0);
      this.touchEndListeners.forEach((cb) => cb(pt));
    });

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.unlockAudioContext();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const pt = this.toLogicalPoint(t.clientX, t.clientY, t.identifier);
          this.touchStartListeners.forEach((cb) => cb(pt));
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const pt = this.toLogicalPoint(t.clientX, t.clientY, t.identifier);
          this.touchMoveListeners.forEach((cb) => cb(pt));
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchend',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          const pt = this.toLogicalPoint(t.clientX, t.clientY, t.identifier);
          this.touchEndListeners.forEach((cb) => cb(pt));
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const pt = this.toLogicalPoint(e.clientX, e.clientY, 0);
        this.wheelListeners.forEach((cb) => cb(e.deltaX, e.deltaY, pt));
      },
      { passive: false }
    );
  }

  public getCanvas(): CanvasMetrics {
    return this.metrics;
  }

  public createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }

  public onTouchStart(cb: TouchHandler): () => void {
    this.touchStartListeners.add(cb);
    return () => this.touchStartListeners.delete(cb);
  }

  public onTouchMove(cb: TouchHandler): () => void {
    this.touchMoveListeners.add(cb);
    return () => this.touchMoveListeners.delete(cb);
  }

  public onTouchEnd(cb: TouchHandler): () => void {
    this.touchEndListeners.add(cb);
    return () => this.touchEndListeners.delete(cb);
  }

  public onScrollWheel(cb: WheelHandler): () => void {
    this.wheelListeners.add(cb);
    return () => this.wheelListeners.delete(cb);
  }

  public saveData(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore
    }
  }

  public loadData(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private getOrCreateAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) this.audioCtx = new AudioCtx();
    return this.audioCtx;
  }

  private unlockAudioContext(): void {
    const ctx = this.getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public async loadAudioArrayBuffer(url: string): Promise<ArrayBuffer> {
    const res = await fetch(url);
    return res.arrayBuffer();
  }

  public async decodeAudio(raw: ArrayBuffer): Promise<AudioBuffer | null> {
    const ctx = this.getOrCreateAudioContext();
    if (!ctx) return null;
    try {
      return await ctx.decodeAudioData(raw.slice(0));
    } catch {
      return null;
    }
  }

  public registerAudioBuffer(name: SoundEffectName, buf: AudioBuffer): void {
    this.decodedBuffers.set(name, buf);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public playSound(name: SoundEffectName, combo = 1): void {
    if (this.muted) return;
    const ctx = this.getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const buf = this.decodedBuffers.get(name);
    if (buf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        if (name === 'combo' && combo > 2) {
          src.playbackRate.value = Math.min(1.45, 1 + (combo - 2) * 0.08);
        }
        const gain = ctx.createGain();
        gain.gain.value = 0.5;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        return;
      } catch {
        // fallback to chiptune synth below
      }
    }

    // Compact fallback synthesis
    const playTone = (freq: number, dur: number, type: OscillatorType = 'square', delay = 0) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    };
    if (name === 'board') playTone(523, 0.07);
    else if (name === 'alight') {
      playTone(2093, 0.04, 'sine', 0);
      playTone(659, 0.08, 'triangle', 0.05);
      playTone(880, 0.1, 'triangle', 0.11);
    } else if (name === 'combo') {
      playTone(659, 0.06, 'square', 0);
      playTone(880, 0.06, 'square', 0.06);
      playTone(1174, 0.14, 'triangle', 0.12);
    } else if (name === 'victory') {
      [523, 659, 784, 1046].forEach((f, idx) => playTone(f, 0.1, 'square', idx * 0.08));
    } else if (name === 'fail') {
      playTone(320, 0.14, 'sawtooth', 0);
      playTone(210, 0.22, 'sawtooth', 0.14);
    } else if (name === 'cut_in') {
      playTone(880, 0.06, 'sawtooth', 0);
      playTone(660, 0.06, 'sawtooth', 0.07);
      playTone(988, 0.09, 'sawtooth', 0.14);
    } else {
      playTone(760, 0.04, 'triangle', 0);
    }
  }

  public speakLine(_text: string, _dialect: BroadcastDialect): void {
    if (this.muted) return;
    const ctx = this.getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const playTone = (freq: number, dur: number, type: OscillatorType = 'square', delay = 0) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    };
    playTone(587, 0.08, 'square', 0);
    playTone(880, 0.08, 'square', 0.08);
    playTone(1175, 0.14, 'triangle', 0.16);
  }

  public requestFrame(callback: (timestampMs: number) => void): number {
    return window.requestAnimationFrame(callback);
  }

  public syncCloudScore(_save: SaveData): void {
    // Web preview no-op (WeChat adapter calls wx.setUserCloudStorage)
  }

  public vibrate(kind: 'short' | 'long'): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(kind === 'long' ? 45 : 14);
      } catch {
        // ignore
      }
    }
  }

  public startTextInput(
    initial: string,
    maxLen: number,
    onChange: (value: string) => void,
    onConfirm: (value: string) => void
  ): void {
    this.stopTextInput();
    let current = initial;
    this.activeKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.stopTextInput();
        onConfirm(current);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.stopTextInput();
        onConfirm(initial);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        current = current.slice(0, -1);
        onChange(current);
      } else if (e.key.length === 1 && current.length < maxLen) {
        current += e.key;
        onChange(current);
      }
    };
    window.addEventListener('keydown', this.activeKeyHandler);
  }

  public stopTextInput(): void {
    if (this.activeKeyHandler) {
      window.removeEventListener('keydown', this.activeKeyHandler);
      this.activeKeyHandler = null;
    }
  }
}

/**
 * WeChat Mini Game Platform Adapter (`wx.*`).
 * Ready for direct compilation into WeChat Mini Game runtime with zero changes to GameCore or Renderers.
 */
export class WeChatPlatformAdapter implements IPlatformAdapter {
  private wxApi: NonNullable<WxMiniGameGlobal['wx']>;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private metrics: CanvasMetrics;
  private muted = false;
  private audioUrlMap = new Map<SoundEffectName, string>();

  constructor(wxApi: NonNullable<WxMiniGameGlobal['wx']>) {
    this.wxApi = wxApi;
    this.canvas = wxApi.createCanvas ? wxApi.createCanvas() : (document.getElementById('gameCanvas') as HTMLCanvasElement);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('WeChat canvas 2D context unavailable');
    this.ctx = ctx;

    const info = wxApi.getSystemInfoSync?.() ?? {
      windowWidth: 375,
      windowHeight: 667,
      pixelRatio: 2,
    };
    const dpr = Math.min(info.pixelRatio || 2, 3);
    this.canvas.width = Math.round(info.windowWidth * dpr);
    this.canvas.height = Math.round(info.windowHeight * dpr);

    const safeTopPx = info.safeArea?.top ?? 0;
    const capsule = wxApi.getMenuButtonBoundingClientRect?.();
    const topClearPx = capsule ? Math.max(safeTopPx, capsule.bottom + 4) : safeTopPx;
    const safeBottomPx = info.safeArea ? Math.max(0, info.windowHeight - info.safeArea.bottom) : 0;

    const logicalWidth = 375;
    const logicalHeight = clamp(Math.round(375 * (info.windowHeight / info.windowWidth)), 520, 960);
    const scaleY = logicalHeight / info.windowHeight;

    this.metrics = {
      canvas: this.canvas,
      ctx: this.ctx,
      logicalWidth,
      logicalHeight,
      frameX: 0,
      frameY: 0,
      frameWidth: logicalWidth,
      frameHeight: logicalHeight,
      dpr,
      safeTop: Math.round(topClearPx * scaleY),
      safeBottom: Math.round(safeBottomPx * scaleY),
      isWideDesktop: false,
    };
  }

  private mapTouch(clientX: number, clientY: number, id: number): TouchEventPoint {
    const info = this.wxApi.getSystemInfoSync?.() ?? { windowWidth: 375, windowHeight: 667 };
    return {
      x: (clientX / Math.max(1, info.windowWidth)) * this.metrics.logicalWidth,
      y: (clientY / Math.max(1, info.windowHeight)) * this.metrics.logicalHeight,
      id,
    };
  }

  public getCanvas(): CanvasMetrics {
    return this.metrics;
  }

  public createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
    const c = this.wxApi.createCanvas ? this.wxApi.createCanvas() : document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }

  public onTouchStart(cb: TouchHandler): () => void {
    this.wxApi.onTouchStart?.((res) => {
      for (const t of res.changedTouches) cb(this.mapTouch(t.clientX, t.clientY, t.identifier));
    });
    return () => {};
  }

  public onTouchMove(cb: TouchHandler): () => void {
    this.wxApi.onTouchMove?.((res) => {
      for (const t of res.changedTouches) cb(this.mapTouch(t.clientX, t.clientY, t.identifier));
    });
    return () => {};
  }

  public onTouchEnd(cb: TouchHandler): () => void {
    this.wxApi.onTouchEnd?.((res) => {
      for (const t of res.changedTouches) cb(this.mapTouch(t.clientX, t.clientY, t.identifier));
    });
    return () => {};
  }

  public onScrollWheel(): () => void {
    return () => {};
  }

  public saveData(key: string, value: string): void {
    this.wxApi.setStorageSync?.(key, value);
  }

  public loadData(key: string): string | null {
    try {
      const v = this.wxApi.getStorageSync?.(key);
      return v ? String(v) : null;
    } catch {
      return null;
    }
  }

  public registerAudioBuffer(): void {}

  public async loadAudioArrayBuffer(): Promise<ArrayBuffer> {
    return new ArrayBuffer(0);
  }

  public async decodeAudio(): Promise<AudioBuffer | null> {
    return null;
  }

  public registerWeChatAudioPath(name: SoundEffectName, url: string): void {
    this.audioUrlMap.set(name, url);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public playSound(name: SoundEffectName): void {
    if (this.muted || !this.wxApi.createInnerAudioContext) return;
    const src = this.audioUrlMap.get(name) ?? `audio/${name}.wav`;
    const audio = this.wxApi.createInnerAudioContext();
    audio.src = src;
    audio.volume = 0.7;
    audio.play();
  }

  public speakLine(): void {
    // WeChat Mini Game renders live dialect megaphone bubble directly on Canvas
  }

  public requestFrame(callback: (timestampMs: number) => void): number {
    const raf =
      (this.canvas as unknown as { requestAnimationFrame?: (cb: (t: number) => void) => number })
        .requestAnimationFrame ?? requestAnimationFrame;
    return raf(callback);
  }

  public syncCloudScore(save: SaveData): void {
    if (!this.wxApi.setUserCloudStorage) return;
    const totalStars = Object.values(save.stars).reduce((s, v) => s + v, 0);
    const bestCombo = Math.max(save.campaignBestCombo ?? 0, save.endlessBestCombo ?? 0);
    this.wxApi.setUserCloudStorage({
      KVDataList: [
        { key: 'total_stars', value: String(totalStars) },
        { key: 'unlocked_level', value: String(save.unlockedLevel) },
        { key: 'endless_stops', value: String(save.endlessBestStops) },
        { key: 'endless_delivered', value: String(save.endlessBestDelivered) },
        { key: 'best_combo', value: String(bestCombo) },
      ],
    });
  }

  public vibrate(kind: 'short' | 'long'): void {
    if (kind === 'long') this.wxApi.vibrateLong?.();
    else this.wxApi.vibrateShort?.({ type: 'medium' });
  }

  public startTextInput(
    initial: string,
    maxLen: number,
    onChange: (value: string) => void,
    onConfirm: (value: string) => void
  ): void {
    this.wxApi.onKeyboardInput?.((r) => onChange(r.value));
    this.wxApi.onKeyboardConfirm?.((r) => {
      onConfirm(r.value);
      this.stopTextInput();
    });
    this.wxApi.showKeyboard?.({
      defaultValue: initial,
      maxLength: maxLen,
      multiple: false,
      confirmHold: false,
      confirmType: 'done',
    });
  }

  public stopTextInput(): void {
    this.wxApi.offKeyboardInput?.();
    this.wxApi.offKeyboardConfirm?.();
    this.wxApi.hideKeyboard?.();
  }
}

export function createPlatformAdapter(canvasId = 'gameCanvas'): IPlatformAdapter {
  const wxApi = (globalThis as unknown as WxMiniGameGlobal).wx;
  if (wxApi && typeof wxApi.createCanvas === 'function' && typeof wxApi.getSystemInfoSync === 'function') {
    return new WeChatPlatformAdapter(wxApi);
  }
  return new WebCanvasPlatformAdapter(canvasId);
}
