/**
 * Safe-area helper for WeChat mini-game.
 *
 * The UI is authored at a fixed 750x1334 design resolution with "fit width".
 * On phones with a notch / status bar / WeChat capsule, the very top of the
 * canvas is covered. We read wx.getSystemInfoSync().safeArea and convert the
 * top inset into design pixels so views can nudge their top row downward.
 *
 * Browser preview has no wx object → insets are 0 and layout is unchanged.
 */

const DESIGN_WIDTH = 750;

interface WxSystemInfoLike {
  screenWidth?: number;
  screenHeight?: number;
  safeArea?: { top?: number; bottom?: number; height?: number };
}

interface WxLike {
  getSystemInfoSync?: () => WxSystemInfoLike;
}

function wx(): WxLike | undefined {
  return (globalThis as unknown as { wx?: WxLike }).wx;
}

/** Cached — the safe area never changes during a session. */
let cachedTop: number | null = null;

/** Top inset in design pixels (capped so it can never push UI off screen). */
export function safeTopInset(): number {
  if (cachedTop !== null) return cachedTop;
  let top = 0;
  const api = wx();
  if (api && typeof api.getSystemInfoSync === 'function') {
    try {
      const info = api.getSystemInfoSync();
      const screenWidth = info.screenWidth || DESIGN_WIDTH;
      const scale = DESIGN_WIDTH / screenWidth;
      const safeTop = info.safeArea?.top ?? 0;
      top = Math.round(safeTop * scale);
    } catch {
      top = 0;
    }
  }
  // Cap at 46 design px (~23pt). The top HUD row sits 60px above the second
  // row, so a larger inset would collide; this still clears the status bar.
  cachedTop = Math.max(0, Math.min(46, top));
  return cachedTop;
}
