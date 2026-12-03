/**
 * Share-card poster generator.
 *
 * WeChat Mini Games expose an offscreen `wx.createCanvas()` with a 2D context.
 * We draw a 5:4 pixel-style poster (game result + brag line) and export it via
 * `canvas.toTempFilePath()` so wx.shareAppMessage can use it as `imageUrl`.
 *
 * Outside WeChat this degrades to a no-op (returns null) — the share still
 * works, just without a custom image. No DOM / html2canvas is involved.
 */

export interface ScoreCardData {
  /** Main brag line, e.g. "我在末班车坚持了 12 站". */
  headline: string;
  /** Secondary detail, e.g. "送达 86 人 · 最高连消 7". */
  detail: string;
  /** Small footer, e.g. "第 12 关 · 三星通关". */
  footer: string;
  /** Optional big number shown in the center badge. */
  badge?: string;
  badgeLabel?: string;
}

interface CanvasLike {
  width: number;
  height: number;
  getContext(type: '2d'): Ctx2D | null;
  toTempFilePath(opts: {
    x: number;
    y: number;
    width: number;
    height: number;
    destWidth: number;
    destHeight: number;
    fileType: string;
    quality: number;
    success: (res: { tempFilePath: string }) => void;
    fail: () => void;
  }): void;
}

interface Ctx2D {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  font: string;
  textAlign: string;
  textBaseline: string;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
}

interface WxCanvasLike {
  createCanvas?: () => CanvasLike;
}

const W = 500;
const H = 400;

function wxApi(): WxCanvasLike | undefined {
  return (globalThis as unknown as { wx?: WxCanvasLike }).wx;
}

/**
 * Generate the share card. Resolves to a temp file path suitable for
 * `imageUrl`, or null when running outside WeChat / on failure.
 * `toTempFilePath` is asynchronous on real devices, hence the Promise.
 */
export function generateShareCard(data: ScoreCardData): Promise<string | null> {
  const wx = wxApi();
  if (!wx || typeof wx.createCanvas !== 'function') return Promise.resolve(null);

  try {
    const canvas = wx.createCanvas();
    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve(null);
    canvas.width = W;
    canvas.height = H;

    // Backdrop
    ctx.fillStyle = '#1B2236';
    ctx.fillRect(0, 0, W, H);

    // Pixel border
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Top band
    ctx.fillStyle = '#252D46';
    ctx.fillRect(16, 16, W - 32, 70);
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('下一站，别挤了！', W / 2, 52);

    // Center badge (big number)
    if (data.badge) {
      ctx.fillStyle = '#059669';
      ctx.fillRect(W / 2 - 110, 104, 220, 120);
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 6;
      ctx.strokeRect(W / 2 - 110, 104, 220, 120);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 76px sans-serif';
      ctx.fillText(data.badge, W / 2, 158);
      if (data.badgeLabel) {
        ctx.fillStyle = '#F4EFE6';
        ctx.font = '22px sans-serif';
        ctx.fillText(data.badgeLabel, W / 2, 208);
      }
    }

    // Headline
    ctx.fillStyle = '#F4EFE6';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(clip(data.headline, 22), W / 2, 258);

    // Detail
    ctx.fillStyle = '#9AA8C0';
    ctx.font = '22px sans-serif';
    ctx.fillText(clip(data.detail, 26), W / 2, 300);

    // Footer
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '20px sans-serif';
    ctx.fillText(clip(data.footer, 28), W / 2, 352);

    return new Promise<string | null>((resolve) => {
      try {
        canvas.toTempFilePath({
          x: 0,
          y: 0,
          width: W,
          height: H,
          destWidth: W * 2,
          destHeight: H * 2,
          fileType: 'png',
          quality: 1,
          success: (res) => resolve(res.tempFilePath || null),
          fail: () => resolve(null),
        });
      } catch {
        resolve(null);
      }
    });
  } catch {
    return Promise.resolve(null);
  }
}

function clip(text: string, max: number): string {
  const s = typeof text === 'string' ? text : '';
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
