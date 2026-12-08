import type {
  BannerAdPlacement,
  BroadcastDialect,
  IaaAdUnitConfig,
  InterstitialAdPlacement,
  RewardedAdPlacement,
  RewardedAdShowResult,
  SaveData,
  ShareReportPayload,
  ShareReportResult,
} from '../../../../packages/core/src/index';
import type { SoundEffectName } from '../core/GameCore';
import { resolveDefaultIaaConfig } from './IaaConfig';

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
  onTouchCancel(cb: () => void): () => void;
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
  configureAds(config: IaaAdUnitConfig): void;
  hasRealRewardedAd(placement: RewardedAdPlacement): boolean;
  showRewardedAd(placement: RewardedAdPlacement): Promise<RewardedAdShowResult>;
  showBannerAd(placement: BannerAdPlacement): void;
  hideBannerAd(): void;
  showInterstitialAd(placement: InterstitialAdPlacement): Promise<boolean>;
  shareBattleReport(payload: ShareReportPayload): Promise<ShareReportResult>;
}

interface WxRewardedVideoAd {
  load: () => Promise<void>;
  show: () => Promise<void>;
  onLoad: (cb: () => void) => void;
  offLoad?: (cb: () => void) => void;
  onError: (cb: (err: { errCode?: number; errMsg?: string }) => void) => void;
  offError?: (cb: (err: { errCode?: number; errMsg?: string }) => void) => void;
  onClose: (cb: (res?: { isEnded?: boolean }) => void) => void;
  offClose?: (cb: (res?: { isEnded?: boolean }) => void) => void;
  destroy?: () => void;
}

interface WxBannerAd {
  style: { left: number; top: number; width: number; height?: number };
  show: () => Promise<void>;
  hide: () => void;
  destroy: () => void;
  onResize?: (cb: (res: { width: number; height: number }) => void) => void;
  onError?: (cb: (err: { errCode?: number; errMsg?: string }) => void) => void;
}

interface WxInterstitialAd {
  load?: () => Promise<void>;
  show: () => Promise<void>;
  onError?: (cb: (err: { errCode?: number; errMsg?: string }) => void) => void;
  onClose?: (cb: () => void) => void;
  destroy?: () => void;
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
    createRewardedVideoAd?: (opts: { adUnitId: string }) => WxRewardedVideoAd;
    createBannerAd?: (opts: {
      adUnitId: string;
      adIntervals?: number;
      style: { left: number; top: number; width: number };
    }) => WxBannerAd;
    createInterstitialAd?: (opts: { adUnitId: string }) => WxInterstitialAd;
    shareAppMessage?: (opts: { title: string; imageUrl?: string; query?: string }) => void;
    onShareAppMessage?: (cb: () => { title: string; imageUrl?: string; query?: string }) => void;
    showShareMenu?: (opts?: { withShareTicket?: boolean; menus?: string[] }) => void;
  };
}

interface ExternalWebIaaBridge {
  hasRealRewardedAd?: (placement: RewardedAdPlacement) => boolean;
  showRewardedAd?: (placement: RewardedAdPlacement) => Promise<RewardedAdShowResult>;
  showBannerAd?: (placement: BannerAdPlacement) => void;
  hideBannerAd?: () => void;
  showInterstitialAd?: (placement: InterstitialAdPlacement) => Promise<boolean>;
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
  private touchCancelListeners = new Set<() => void>();
  private wheelListeners = new Set<WheelHandler>();

  private audioCtx: AudioContext | null = null;
  private decodedBuffers = new Map<SoundEffectName, AudioBuffer>();
  private muted = false;
  private mouseDown = false;
  private cachedRect: DOMRect | null = null;

  private activeKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private adConfig: IaaAdUnitConfig = resolveDefaultIaaConfig();
  private activeBannerPlacement: BannerAdPlacement | null = null;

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
      this.cachedRect = null;
    });
    window.addEventListener(
      'scroll',
      () => {
        this.cachedRect = null;
      },
      { passive: true }
    );

    this.bindInputEvents();
  }

  private recomputeMetrics(): CanvasMetrics {
    const cssWidth = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 375);
    const cssHeight = Math.max(480, window.innerHeight || document.documentElement.clientHeight || 667);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.cachedRect = null;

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
    if (!this.cachedRect || this.cachedRect.width === 0) {
      this.cachedRect = this.canvas.getBoundingClientRect();
    }
    const rect = this.cachedRect;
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
      this.cachedRect = this.canvas.getBoundingClientRect();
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
        this.cachedRect = this.canvas.getBoundingClientRect();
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
      'touchcancel',
      () => {
        this.mouseDown = false;
        this.touchCancelListeners.forEach((cb) => cb());
      },
      { passive: true }
    );

    window.addEventListener('blur', () => {
      this.mouseDown = false;
      this.touchCancelListeners.forEach((cb) => cb());
    });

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

  public onTouchCancel(cb: () => void): () => void {
    this.touchCancelListeners.add(cb);
    return () => this.touchCancelListeners.delete(cb);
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

    // Crisp arcade metro sound synthesis
    const playTone = (
      freq: number,
      dur: number,
      type: OscillatorType = 'square',
      delay = 0,
      vol = 0.06,
      slideToFreq?: number
    ) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    };

    if (name === 'board') {
      playTone(784, 0.035, 'triangle', 0, 0.065);
      playTone(1046, 0.05, 'sine', 0.025, 0.055);
    } else if (name === 'alight') {
      playTone(1760, 0.04, 'sine', 0, 0.06);
      playTone(659, 0.07, 'triangle', 0.04, 0.065);
      playTone(988, 0.11, 'triangle', 0.09, 0.07);
    } else if (name === 'combo') {
      const pitchMult = Math.min(1.5, 1 + Math.max(0, combo - 2) * 0.11);
      playTone(659 * pitchMult, 0.055, 'square', 0, 0.055);
      playTone(880 * pitchMult, 0.06, 'square', 0.05, 0.06);
      playTone(1174 * pitchMult, 0.08, 'triangle', 0.10, 0.075);
      playTone(1568 * pitchMult, 0.14, 'sine', 0.15, 0.07);
    } else if (name === 'hogger_evict') {
      playTone(220, 0.08, 'sawtooth', 0, 0.08);
      playTone(580, 0.24, 'sawtooth', 0.07, 0.085, 130);
      playTone(1318, 0.09, 'square', 0.07, 0.06);
    } else if (name === 'shout') {
      playTone(523, 0.08, 'square', 0, 0.07);
      playTone(659, 0.14, 'square', 0.07, 0.075);
    } else if (name === 'thaw') {
      playTone(1318, 0.05, 'sine', 0, 0.06);
      playTone(1760, 0.08, 'sine', 0.045, 0.06);
    } else if (name === 'victory') {
      [523, 659, 784, 1046].forEach((f, idx) => playTone(f, 0.11, 'square', idx * 0.08, 0.065));
    } else if (name === 'fail') {
      playTone(320, 0.14, 'sawtooth', 0, 0.07);
      playTone(210, 0.22, 'sawtooth', 0.14, 0.07);
    } else if (name === 'cut_in') {
      playTone(880, 0.06, 'sawtooth', 0, 0.065);
      playTone(660, 0.06, 'sawtooth', 0.07, 0.065);
      playTone(988, 0.09, 'sawtooth', 0.14, 0.07);
    } else if (name === 'prop') {
      playTone(740, 0.04, 'triangle', 0, 0.06);
      playTone(988, 0.06, 'triangle', 0.035, 0.06);
    } else {
      playTone(760, 0.04, 'triangle', 0, 0.05);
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

  public configureAds(config: IaaAdUnitConfig): void {
    this.adConfig = {
      rewarded: { ...(this.adConfig.rewarded ?? {}), ...(config.rewarded ?? {}) },
      banner: { ...(this.adConfig.banner ?? {}), ...(config.banner ?? {}) },
      interstitial: { ...(this.adConfig.interstitial ?? {}), ...(config.interstitial ?? {}) },
    };
  }

  private getExternalWebBridge(): ExternalWebIaaBridge | undefined {
    return (globalThis as unknown as { __GAME_IAA_BRIDGE__?: ExternalWebIaaBridge })
      .__GAME_IAA_BRIDGE__;
  }

  public hasRealRewardedAd(placement: RewardedAdPlacement): boolean {
    const ext = this.getExternalWebBridge();
    if (ext?.hasRealRewardedAd) return ext.hasRealRewardedAd(placement);
    if (ext?.showRewardedAd) return true;
    return false;
  }

  public async showRewardedAd(placement: RewardedAdPlacement): Promise<RewardedAdShowResult> {
    const ext = this.getExternalWebBridge();
    if (ext?.showRewardedAd) {
      return ext.showRewardedAd(placement);
    }
    return { supported: false, rewarded: false };
  }

  public showBannerAd(placement: BannerAdPlacement): void {
    this.activeBannerPlacement = placement;
    const ext = this.getExternalWebBridge();
    ext?.showBannerAd?.(placement);
  }

  public hideBannerAd(): void {
    this.activeBannerPlacement = null;
    const ext = this.getExternalWebBridge();
    ext?.hideBannerAd?.();
  }

  public async showInterstitialAd(placement: InterstitialAdPlacement): Promise<boolean> {
    const ext = this.getExternalWebBridge();
    if (ext?.showInterstitialAd) {
      return ext.showInterstitialAd(placement);
    }
    return false;
  }

  public async shareBattleReport(payload: ShareReportPayload): Promise<ShareReportResult> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.copyText);
        return { shared: true, channel: 'clipboard' };
      }
    } catch {
      // Clipboard may be blocked in embedded iframe; canvas poster preview remains interactive
    }
    return { shared: true, channel: 'preview' };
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
  private adConfig: IaaAdUnitConfig = resolveDefaultIaaConfig();
  private rewardedAds = new Map<string, WxRewardedVideoAd>();
  private bannerAds = new Map<string, WxBannerAd>();
  private activeBannerUnitId: string | null = null;
  private interstitialAds = new Map<string, WxInterstitialAd>();
  private windowWidth = 375;
  private windowHeight = 667;
  private safeBottomPx = 0;

  constructor(wxApi: NonNullable<WxMiniGameGlobal['wx']>, adConfig?: IaaAdUnitConfig) {
    this.wxApi = wxApi;
    if (adConfig) this.configureAds(adConfig);
    this.wxApi.showShareMenu?.({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
    this.wxApi.onShareAppMessage?.(() => ({
      title: '下一站不许挤！快来挑战早高峰地铁极限调度！',
    }));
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
    this.windowWidth = info.windowWidth || 375;
    this.windowHeight = info.windowHeight || 667;
    this.safeBottomPx = safeBottomPx;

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

  public onTouchCancel(): () => void {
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

  public configureAds(config: IaaAdUnitConfig): void {
    this.adConfig = {
      rewarded: { ...(this.adConfig.rewarded ?? {}), ...(config.rewarded ?? {}) },
      banner: { ...(this.adConfig.banner ?? {}), ...(config.banner ?? {}) },
      interstitial: { ...(this.adConfig.interstitial ?? {}), ...(config.interstitial ?? {}) },
    };
  }

  private resolveRewardedAdUnitId(placement: RewardedAdPlacement): string | undefined {
    const id = this.adConfig.rewarded?.[placement] ?? this.adConfig.rewarded?.default;
    return id && id.trim() ? id.trim() : undefined;
  }

  private resolveBannerAdUnitId(placement: BannerAdPlacement): string | undefined {
    const id = this.adConfig.banner?.[placement] ?? this.adConfig.banner?.default;
    return id && id.trim() ? id.trim() : undefined;
  }

  private resolveInterstitialAdUnitId(placement: InterstitialAdPlacement): string | undefined {
    const id = this.adConfig.interstitial?.[placement] ?? this.adConfig.interstitial?.default;
    return id && id.trim() ? id.trim() : undefined;
  }

  public hasRealRewardedAd(placement: RewardedAdPlacement): boolean {
    return (
      typeof this.wxApi.createRewardedVideoAd === 'function' &&
      Boolean(this.resolveRewardedAdUnitId(placement))
    );
  }

  public showRewardedAd(placement: RewardedAdPlacement): Promise<RewardedAdShowResult> {
    const adUnitId = this.resolveRewardedAdUnitId(placement);
    if (!adUnitId || typeof this.wxApi.createRewardedVideoAd !== 'function') {
      return Promise.resolve({ supported: false, rewarded: false });
    }

    let videoAd = this.rewardedAds.get(adUnitId);
    if (!videoAd) {
      videoAd = this.wxApi.createRewardedVideoAd({ adUnitId });
      this.rewardedAds.set(adUnitId, videoAd);
    }

    return new Promise<RewardedAdShowResult>((resolve) => {
      let settled = false;
      const prevMuted = this.muted;
      this.setMuted(true);

      const cleanup = () => {
        this.setMuted(prevMuted);
        videoAd?.offClose?.(onClose);
        videoAd?.offError?.(onError);
      };

      const onClose = (res?: { isEnded?: boolean }) => {
        if (settled) return;
        settled = true;
        cleanup();
        const ended = res ? Boolean(res.isEnded) : true;
        resolve({ supported: true, rewarded: ended, cancelled: !ended });
      };

      const onError = (err: { errCode?: number; errMsg?: string }) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({
          supported: true,
          rewarded: false,
          error: err?.errMsg ?? `ad_error_${err?.errCode ?? 'unknown'}`,
        });
      };

      videoAd!.onClose(onClose);
      videoAd!.onError(onError);

      videoAd!
        .show()
        .catch(() => videoAd!.load().then(() => videoAd!.show()))
        .catch((err: unknown) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({
            supported: true,
            rewarded: false,
            error: err instanceof Error ? err.message : 'rewarded_show_failed',
          });
        });
    });
  }

  public showBannerAd(placement: BannerAdPlacement): void {
    const adUnitId = this.resolveBannerAdUnitId(placement);
    if (!adUnitId || typeof this.wxApi.createBannerAd !== 'function') return;

    if (this.activeBannerUnitId && this.activeBannerUnitId !== adUnitId) {
      this.hideBannerAd();
    }

    let banner = this.bannerAds.get(adUnitId);
    if (!banner) {
      const targetW = Math.min(340, Math.max(300, Math.round(this.windowWidth * 0.9)));
      const left = Math.round((this.windowWidth - targetW) / 2);
      banner = this.wxApi.createBannerAd({
        adUnitId,
        adIntervals: 30,
        style: {
          left,
          top: Math.max(0, this.windowHeight - this.safeBottomPx - 110),
          width: targetW,
        },
      });
      banner.onResize?.((size) => {
        if (!banner) return;
        banner.style.left = Math.round((this.windowWidth - size.width) / 2);
        banner.style.top = Math.max(0, this.windowHeight - this.safeBottomPx - size.height);
      });
      banner.onError?.(() => {});
      this.bannerAds.set(adUnitId, banner);
    }

    this.activeBannerUnitId = adUnitId;
    banner.show().catch(() => {});
  }

  public hideBannerAd(): void {
    if (!this.activeBannerUnitId) return;
    const banner = this.bannerAds.get(this.activeBannerUnitId);
    banner?.hide();
    this.activeBannerUnitId = null;
  }

  public async showInterstitialAd(placement: InterstitialAdPlacement): Promise<boolean> {
    const adUnitId = this.resolveInterstitialAdUnitId(placement);
    if (!adUnitId || typeof this.wxApi.createInterstitialAd !== 'function') {
      return false;
    }

    let interstitial = this.interstitialAds.get(adUnitId);
    if (!interstitial) {
      interstitial = this.wxApi.createInterstitialAd({ adUnitId });
      interstitial.onError?.(() => {});
      this.interstitialAds.set(adUnitId, interstitial);
    }

    try {
      await interstitial.show();
      return true;
    } catch {
      try {
        await interstitial.load?.();
        await interstitial.show();
        return true;
      } catch {
        return false;
      }
    }
  }

  public async shareBattleReport(payload: ShareReportPayload): Promise<ShareReportResult> {
    let imageUrl: string | undefined;
    try {
      const wxCanvas = this.canvas as unknown as {
        toTempFilePathSync?: (opts: {
          x: number;
          y: number;
          width: number;
          height: number;
          destWidth: number;
          destHeight: number;
        }) => string;
      };
      if (typeof wxCanvas.toTempFilePathSync === 'function') {
        imageUrl = wxCanvas.toTempFilePathSync({
          x: 0,
          y: 0,
          width: this.canvas.width,
          height: this.canvas.height,
          destWidth: 500,
          destHeight: 400,
        });
      }
    } catch {
      imageUrl = undefined;
    }

    if (typeof this.wxApi.shareAppMessage === 'function') {
      this.wxApi.shareAppMessage({
        title: payload.title,
        imageUrl,
        query: payload.query,
      });
      return { shared: true, channel: 'wechat' };
    }
    return { shared: false, channel: 'preview' };
  }
}

export function createPlatformAdapter(canvasId = 'gameCanvas'): IPlatformAdapter {
  const wxApi = (globalThis as unknown as WxMiniGameGlobal).wx;
  if (wxApi && typeof wxApi.createCanvas === 'function' && typeof wxApi.getSystemInfoSync === 'function') {
    return new WeChatPlatformAdapter(wxApi);
  }
  return new WebCanvasPlatformAdapter(canvasId);
}
