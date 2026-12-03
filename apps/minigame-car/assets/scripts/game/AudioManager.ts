import { AudioClip, AudioSource, Node, resources } from 'cc';

const SFX_NAMES = [
  'board',
  'alight',
  'combo',
  'prop',
  'click',
  'fail',
  'victory',
  'thaw',
  'surge',
] as const;

export type SfxName = (typeof SFX_NAMES)[number];
export type HapticKind = 'light' | 'medium' | 'heavy' | 'long';

/**
 * Minimum gap between two haptic bursts (milliseconds).
 * WeChat / iOS silently coalesce taps inside ~100ms; keeping our own throttle
 * avoids stacking three shakes when one tap resolves a chain of matches.
 */
const HAPTIC_THROTTLE_MS = 90;

interface WxHapticsLike {
  vibrateShort?: (opts: { type: 'light' | 'medium' | 'heavy' }) => void;
  vibrateLong?: (opts: Record<string, never>) => void;
  setInnerAudioOption?: (opts: { obeyMuteSwitch: boolean; mixWithOther: boolean }) => void;
}

/**
 * Tiny audio + haptics facade.
 *
 * Clips live in assets/resources/audio/*.wav so they can be loaded with the
 * built-in `resources` bundle without wiring @property references in the editor.
 * All game feel (sound + vibration) is funnelled through the `feedback*`
 * methods so a single player action produces exactly one combined burst.
 */
export class AudioManager {
  private static _instance: AudioManager | null = null;

  static get instance(): AudioManager {
    if (!AudioManager._instance) AudioManager._instance = new AudioManager();
    return AudioManager._instance;
  }

  private source: AudioSource | null = null;
  private clips = new Map<string, AudioClip>();
  private pending = new Set<string>();
  private muted = false;
  private lastHapticAt = 0;

  init(host: Node): void {
    if (this.source && this.source.isValid) return;
    this.source = host.addComponent(AudioSource);

    // iOS: let game SFX play even when the physical mute switch is on.
    const wx = (globalThis as unknown as { wx?: WxHapticsLike }).wx;
    if (wx && typeof wx.setInnerAudioOption === 'function') {
      try {
        wx.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: true });
      } catch {
        // ignore: not all base libraries expose this
      }
    }

    for (const name of SFX_NAMES) {
      resources.load(`audio/${name}`, AudioClip, (err, clip) => {
        if (!err && clip) this.clips.set(name, clip);
      });
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  play(name: SfxName, volume = 0.7): void {
    if (this.muted || !this.source || !this.source.isValid) return;

    const cached = this.clips.get(name);
    if (cached) {
      this.source.playOneShot(cached, volume);
      return;
    }

    // Not preloaded yet (first seconds of a session): load, cache, then play once.
    if (this.pending.has(name)) return;
    this.pending.add(name);
    resources.load(`audio/${name}`, AudioClip, (err, clip) => {
      this.pending.delete(name);
      if (err || !clip) return;
      this.clips.set(name, clip);
      if (this.source && this.source.isValid && !this.muted) {
        this.source.playOneShot(clip, volume);
      }
    });
  }

  /**
   * WeChat haptics; silently no-ops on Web / unsupported devices.
   * Vibration is intentionally independent of `muted` — it is a physical cue,
   * not sound — but is throttled so chained matches do not buzz non-stop.
   */
  vibrate(kind: HapticKind = 'light'): void {
    const wx = (globalThis as unknown as { wx?: WxHapticsLike }).wx;
    if (!wx) return;

    const now = Date.now();
    // `long` is used for major moments (train depart / game over) and must not
    // be swallowed by a preceding short buzz from the same tap.
    if (kind !== 'long' && now - this.lastHapticAt < HAPTIC_THROTTLE_MS) return;
    this.lastHapticAt = now;

    try {
      if (kind === 'long' && typeof wx.vibrateLong === 'function') {
        wx.vibrateLong({});
      } else if (typeof wx.vibrateShort === 'function') {
        wx.vibrateShort({ type: kind === 'long' ? 'heavy' : kind });
      }
    } catch {
      // ignore: vibration is a nice-to-have
    }
  }

  /* ------------------------------------------------------------------ */
  /* Combined feedback — one player action = one sound + one buzz        */
  /* ------------------------------------------------------------------ */

  /** Player successfully boarded a passenger. */
  feedbackBoard(): void {
    this.play('board', 0.62);
    this.vibrate('light');
  }

  /** Three (or more) passengers alighted at the same station. */
  feedbackAlight(combo: number): void {
    if (combo >= 3) {
      this.play('combo', 0.95);
      this.play('victory', 0.32);
      this.vibrate('heavy');
    } else if (combo >= 2) {
      this.play('combo', 0.82);
      this.vibrate('medium');
    } else {
      this.play('alight', 0.72);
      this.vibrate('light');
    }
  }

  /** Train reached its destination and pulled out of the station. */
  feedbackDepart(): void {
    this.play('victory', 0.85);
    this.vibrate('long');
  }

  /** A helpful profession effect fired (nurse / inspector / courier …). */
  feedbackBonus(strong = false): void {
    this.play(strong ? 'combo' : 'prop', strong ? 0.55 : 0.45);
    this.vibrate(strong ? 'medium' : 'light');
  }

  /** VIP entered the car or changed destination — worth a stronger cue. */
  feedbackVip(): void {
    this.play('surge', 0.6);
    this.vibrate('medium');
  }

  /** Negative feedback: rejected tap, failed run. */
  feedbackFail(): void {
    this.play('fail', 0.8);
    this.vibrate('long');
  }
}
