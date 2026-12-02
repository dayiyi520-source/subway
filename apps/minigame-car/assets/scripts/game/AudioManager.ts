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

/**
 * Tiny audio + haptics facade.
 *
 * Clips live in assets/resources/audio/*.wav so they can be loaded with the
 * built-in `resources` bundle without wiring @property references in the editor.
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

  init(host: Node): void {
    if (this.source && this.source.isValid) return;
    this.source = host.addComponent(AudioSource);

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

  /** WeChat haptics; silently no-ops on Web / unsupported devices. */
  vibrate(kind: 'light' | 'medium' | 'heavy' = 'light'): void {
    const wx = (globalThis as unknown as { wx?: { vibrateShort?: (opts: { type: string }) => void } }).wx;
    if (wx && typeof wx.vibrateShort === 'function') {
      try {
        wx.vibrateShort({ type: kind });
      } catch {
        // ignore: vibration is a nice-to-have
      }
    }
  }
}
