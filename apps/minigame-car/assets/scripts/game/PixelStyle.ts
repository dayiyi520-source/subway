import { Color, Graphics } from 'cc';

/**
 * Shared pixel-art visual language, aligned with the Web prototype's CSS:
 *   border-radius: 2px  (rounded-xs in Tailwind)
 *   border: 2px solid #14161C
 *   box-shadow: 0 4px 0 #14161C  (hard pixel drop, no blur)
 *
 * Cocos has no CSS box-shadow, so we draw the hard shadow as a solid rect
 * offset downward before drawing the face. Use this helper in view draw
 * routines instead of raw roundRect to keep both ends looking identical.
 */

export const PIXEL = {
  radius: 3,
  shadow: 4,
  ink: '#14161C',
  borderWidth: 2,
} as const;

export interface PixelRectOpts {
  radius?: number;
  border?: string | null; // null = no border
  borderWidth?: number;
  shadow?: boolean;
  /** Height of the hard drop in px. Web shrinks 3px -> 1px while pressed. */
  shadowOffset?: number;
  shadowColor?: string;
  alpha?: number;
}

/** Fill a pixel-style panel onto a Graphics context. */
export function drawPixelRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opts: PixelRectOpts = {}
): void {
  const r = opts.radius ?? PIXEL.radius;
  const border = opts.border === undefined ? PIXEL.ink : opts.border;
  const bw = opts.borderWidth ?? PIXEL.borderWidth;

  // Hard pixel shadow first (sits behind the face).
  if (opts.shadow) {
    const drop = opts.shadowOffset ?? PIXEL.shadow;
    g.fillColor = fromHex(opts.shadowColor ?? PIXEL.ink);
    g.roundRect(x, y - drop, w, h, r);
    g.fill();
  }

  g.fillColor = fromHex(fill, opts.alpha);
  g.roundRect(x, y, w, h, r);
  g.fill();

  if (border) {
    g.lineWidth = bw;
    g.strokeColor = fromHex(border);
    g.roundRect(x, y, w, h, r);
    g.stroke();
  }
}

/** Local hex parser so this helper has no dependency on a view's own hex(). */
function fromHex(value: string, alpha = 255): Color {
  const raw = value.replace('#', '');
  const n = parseInt(raw.slice(0, 6), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}
