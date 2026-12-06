import type { SoundEffectName } from '../core/GameCore';
import type { IPlatformAdapter } from '../platform/PlatformAdapter';

const AUDIO_NAMES: SoundEffectName[] = [
  'board',
  'alight',
  'combo',
  'prop',
  'click',
  'fail',
  'victory',
  'thaw',
  'surge',
  'hogger_evict',
  'shout',
  'vip',
  'arrive',
  'depart',
  'cut_in',
];

export class ResourceManager {
  private platform: IPlatformAdapter;
  private spriteCache = new Map<string, HTMLCanvasElement>();
  private audioLoaded = false;

  constructor(platform: IPlatformAdapter) {
    this.platform = platform;
  }

  /** Preload all WAV clips cleanly through PlatformAdapter (no raw new Audio / fetch in game code). */
  public async preloadAll(): Promise<void> {
    if (this.audioLoaded) return;
    this.audioLoaded = true;

    await Promise.all(
      AUDIO_NAMES.map(async (name) => {
        try {
          const url = `./audio/${name}.wav`;
          const raw = await this.platform.loadAudioArrayBuffer(url);
          if (raw.byteLength > 0) {
            const decoded = await this.platform.decodeAudio(raw);
            if (decoded) {
              this.platform.registerAudioBuffer(name, decoded);
            }
          }
        } catch {
          // Safe fallback to chiptune synth if offline or asset unavailable
        }
      })
    );
  }

  public getOrBakeSprite(
    key: string,
    width: number,
    height: number,
    painter: (ctx: CanvasRenderingContext2D) => void
  ): HTMLCanvasElement {
    const cached = this.spriteCache.get(key);
    if (cached) return cached;
    const offscreen = this.platform.createOffscreenCanvas(width, height);
    const ctx = offscreen.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      painter(ctx);
    }
    this.spriteCache.set(key, offscreen);
    return offscreen;
  }
}
