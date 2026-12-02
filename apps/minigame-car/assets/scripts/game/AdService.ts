/**
 * Rewarded-video abstraction.
 *
 * - Browser preview: mock that resolves after a short delay.
 * - WeChat: wx.createRewardedVideoAd; the reward is granted only when the
 *   user watches to the end (`res.isEnded`), per platform policy.
 *
 * Fill in AD_UNIT_ID once the mini-game has 流量主 access.
 */
export const AD_UNIT_ID = '';

export interface AdService {
  isAvailable(): boolean;
  /** Resolves true only when the user watched the whole video. */
  showRewarded(placement: string): Promise<boolean>;
}

class MockAdService implements AdService {
  isAvailable(): boolean {
    return true;
  }

  showRewarded(placement: string): Promise<boolean> {
    console.log(`[ad] mock rewarded (${placement}) — 1.2s`);
    return new Promise((resolve) => {
      setTimeout(() => resolve(true), 1200);
    });
  }
}

interface RewardedVideoAdLike {
  show(): Promise<void>;
  load(): Promise<void>;
  onClose(cb: (res?: { isEnded?: boolean }) => void): void;
  offClose(cb: (res?: { isEnded?: boolean }) => void): void;
  onError(cb: (err: unknown) => void): void;
}

interface WxAdLike {
  createRewardedVideoAd?: (options: { adUnitId: string }) => RewardedVideoAdLike;
}

class WxAdService implements AdService {
  private ad: RewardedVideoAdLike | null = null;

  constructor(wx: WxAdLike) {
    if (typeof wx.createRewardedVideoAd === 'function') {
      this.ad = wx.createRewardedVideoAd({ adUnitId: AD_UNIT_ID });
      this.ad.onError((err) => console.warn('[ad] rewarded error', err));
    }
  }

  isAvailable(): boolean {
    return Boolean(this.ad);
  }

  showRewarded(_placement: string): Promise<boolean> {
    const ad = this.ad;
    if (!ad) return Promise.resolve(false);

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (value: boolean) => {
        if (settled) return;
        settled = true;
        ad.offClose(onClose);
        resolve(value);
      };
      const onClose = (res?: { isEnded?: boolean }) => finish(Boolean(res?.isEnded));

      ad.onClose(onClose);
      ad.show().catch(() => {
        ad.load()
          .then(() => ad.show())
          .catch(() => finish(false));
      });
    });
  }
}

export function createAdService(): AdService {
  const wx = (globalThis as unknown as { wx?: WxAdLike }).wx;
  if (wx && AD_UNIT_ID) {
    try {
      return new WxAdService(wx);
    } catch (err) {
      console.warn('[ad] failed to create rewarded video, falling back to mock', err);
    }
  }
  if (wx && !AD_UNIT_ID) {
    console.warn('[ad] AD_UNIT_ID is empty — using mock. Fill it after 流量主 approval.');
  }
  return new MockAdService();
}
