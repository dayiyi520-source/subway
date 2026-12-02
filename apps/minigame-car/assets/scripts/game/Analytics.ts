/**
 * Analytics facade.
 *
 * Event names are intentionally snake_case so they can be registered in the
 * MP backend for wx.reportAnalytics without renaming later.
 */
export type AnalyticsParams = Record<string, string | number>;

interface WxAnalyticsLike {
  reportAnalytics?: (eventName: string, data: AnalyticsParams) => void;
}

export function track(event: string, params: AnalyticsParams = {}): void {
  const wx = (globalThis as unknown as { wx?: WxAnalyticsLike }).wx;
  if (wx && typeof wx.reportAnalytics === 'function') {
    try {
      wx.reportAnalytics(event, params);
    } catch {
      // never let analytics break gameplay
    }
  }
  console.log(`[track] ${event}`, params);
}
