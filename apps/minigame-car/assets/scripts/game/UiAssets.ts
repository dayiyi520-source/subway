import { ImageAsset, SpriteFrame, Texture2D, resources } from 'cc';

export type UiName =
  | 'hero_metro'
  | 'carriage_bg'
  | 'prop_mute'
  | 'prop_swap'
  | 'prop_remove'
  | 'prop_shout'
  | 'prop_hint';

const NAMES: UiName[] = [
  'hero_metro',
  'carriage_bg',
  'prop_mute',
  'prop_swap',
  'prop_remove',
  'prop_shout',
  'prop_hint',
];

/**
 * Loads the sliced UI textures from assets/resources/ui/.
 * Views can build immediately and apply the skin once `onReady` fires.
 */
class UiAssetsImpl {
  private frames = new Map<UiName, SpriteFrame>();
  private loading = false;
  private ready = false;
  private listeners: Array<() => void> = [];

  load(): void {
    if (this.loading || this.ready) return;
    this.loading = true;
    let pending = NAMES.length;

    const finish = () => {
      pending -= 1;
      if (pending > 0) return;
      this.loading = false;
      this.ready = true;
      const queue = this.listeners.splice(0);
      queue.forEach((fn) => fn());
    };

    for (const name of NAMES) {
      resources.load(`ui/${name}`, SpriteFrame, (err, frame) => {
        if (!err && frame) {
          this.frames.set(name, frame);
          finish();
          return;
        }
        // Fallback: build a SpriteFrame from the raw ImageAsset.
        resources.load(`ui/${name}`, ImageAsset, (imageErr, image) => {
          if (!imageErr && image) {
            const texture = new Texture2D();
            texture.image = image;
            const spriteFrame = new SpriteFrame();
            spriteFrame.texture = texture;
            this.frames.set(name, spriteFrame);
          }
          finish();
        });
      });
    }
  }

  get(name: UiName): SpriteFrame | null {
    return this.frames.get(name) ?? null;
  }

  onReady(callback: () => void): void {
    if (this.ready) callback();
    else this.listeners.push(callback);
  }
}

export const UiAssets = new UiAssetsImpl();
