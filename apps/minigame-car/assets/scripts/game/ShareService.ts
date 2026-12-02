/**
 * Share abstraction.
 *
 * - Browser preview: mock that resolves after a short delay.
 * - WeChat: wx.shareAppMessage (fire-and-forget; the platform gives no reliable
 *   success callback, so we resolve true once the call is accepted).
 */
export interface ShareService {
  share(title: string): Promise<boolean>;
}

interface WxShareLike {
  shareAppMessage?: (options: { title: string; imageUrl?: string }) => void;
  showShareMenu?: (options: { withShareTicket: boolean }) => void;
}

class MockShareService implements ShareService {
  share(title: string): Promise<boolean> {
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

  share(title: string): Promise<boolean> {
    try {
      if (typeof this.wx.shareAppMessage !== 'function') return Promise.resolve(false);
      this.wx.shareAppMessage({ title });
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(false);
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
