/**
 * Share abstraction.
 *
 * - Browser preview: mock that resolves after a short delay.
 * - WeChat: wx.shareAppMessage (fire-and-forget; the platform gives no reliable
 *   success callback, so we resolve true once the call is accepted).
 *
 * Options may include a generated card image (`imageUrl`) and a `query` string
 * that carries the challenge / friend-help payload back into the game.
 */

export interface ShareOptions {
  title: string;
  imageUrl?: string;
  query?: string;
}

export interface ShareService {
  share(options: ShareOptions | string): Promise<boolean>;
  onShareAppMessage?: (handler: () => ShareOptions) => void;
}

interface WxShareLike {
  shareAppMessage?: (options: {
    title: string;
    imageUrl?: string;
    query?: string;
  }) => void;
  showShareMenu?: (options: { withShareTicket: boolean; menus?: string[] }) => void;
  onShareAppMessage?: (handler: () => ShareOptions) => void;
}

class MockShareService implements ShareService {
  share(options: ShareOptions | string): Promise<boolean> {
    const title = typeof options === 'string' ? options : options.title;
    console.log(`[share] mock: ${title}`);
    return new Promise((resolve) => {
      setTimeout(() => resolve(true), 600);
    });
  }
}

class WxShareService implements ShareService {
  constructor(private readonly wx: WxShareLike) {
    if (typeof wx.showShareMenu === 'function') {
      try {
        wx.showShareMenu({ withShareTicket: true });
      } catch {
        // ignore
      }
    }
  }

  share(options: ShareOptions | string): Promise<boolean> {
    const opts: ShareOptions = typeof options === 'string' ? { title: options } : options;
    try {
      if (typeof this.wx.shareAppMessage !== 'function') return Promise.resolve(false);
      this.wx.shareAppMessage({
        title: opts.title,
        imageUrl: opts.imageUrl,
        query: opts.query,
      });
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(false);
    }
  }

  onShareAppMessage(handler: () => ShareOptions): void {
    if (typeof this.wx.onShareAppMessage === 'function') {
      try {
        this.wx.onShareAppMessage(handler);
      } catch {
        // ignore
      }
    }
  }
}

export function createShareService(): ShareService {
  const wx = (globalThis as unknown as { wx?: WxShareLike }).wx;
  if (wx && typeof wx.shareAppMessage === 'function') {
    return new WxShareService(wx);
  }
  return new MockShareService();
}

/** Normalize a string or options object into ShareOptions. */
export function asShareOptions(options: ShareOptions | string): ShareOptions {
  return typeof options === 'string' ? { title: options } : options;
}
