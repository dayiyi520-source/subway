import type { Rect } from './HitRegionRegistry';
import { drawPixelIcon, type PixelIconId } from './CanvasIcons';

export const FONT_SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Outfit", sans-serif';
export const FONT_MONO = '"JetBrains Mono", "SFMono-Regular", Consolas, monospace';

export function fontSpec(size: number, weight: 600 | 700 | 800 = 700, mono = false): string {
  return `${weight} ${size}px ${mono ? FONT_MONO : FONT_SANS}`;
}

export function drawPixelBox(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  bgColor: string,
  options?: {
    borderColor?: string;
    borderWidth?: number;
    shadowOffset?: number;
    shadowColor?: string;
    radius?: number;
    highlightTop?: string;
  }
): void {
  const bw = options?.borderWidth ?? 2;
  const shadow = options?.shadowOffset ?? 3;
  const borderCol = options?.borderColor ?? '#14161C';
  const radius = options?.radius ?? 3;

  if (shadow > 0) {
    ctx.fillStyle = options?.shadowColor ?? '#14161C';
    fillRoundedRect(ctx, r.x, r.y + shadow, r.w, r.h, radius);
  }

  ctx.fillStyle = bgColor;
  fillRoundedRect(ctx, r.x, r.y, r.w, r.h, radius);

  if (options?.highlightTop) {
    ctx.fillStyle = options.highlightTop;
    ctx.fillRect(r.x + bw, r.y + bw, Math.max(0, r.w - bw * 2), 2);
  }

  if (bw > 0) {
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = bw;
    strokeRoundedRect(ctx, r.x + bw * 0.5, r.y + bw * 0.5, r.w - bw, r.h - bw, radius);
  }
}

export function drawPixelButton(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  label: string,
  bgColor: string,
  pressed = false,
  options?: {
    textColor?: string;
    fontSize?: number;
    subLabel?: string;
    disabled?: boolean;
    borderColor?: string;
    ringColor?: string;
    mono?: boolean;
    icon?: PixelIconId;
    iconRight?: PixelIconId;
    iconSize?: number;
    iconColor?: string;
    iconAccent?: string;
  }
): void {
  const dy = pressed && !options?.disabled ? 2 : 0;
  const shadow = options?.disabled ? 1 : pressed ? 1 : 3;
  const drawRect: Rect = { x: r.x, y: r.y + dy, w: r.w, h: r.h };

  ctx.save();
  if (options?.disabled) ctx.globalAlpha = 0.55;

  drawPixelBox(ctx, drawRect, bgColor, {
    borderColor: options?.borderColor ?? '#14161C',
    borderWidth: 2,
    shadowOffset: shadow,
    highlightTop: 'rgba(255,255,255,0.22)',
  });

  if (options?.ringColor) {
    ctx.strokeStyle = options.ringColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(drawRect.x - 1, drawRect.y - 1, drawRect.w + 2, drawRect.h + 2);
  }

  ctx.fillStyle = options?.textColor ?? '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fSize = options?.fontSize ?? 13;
  const iconSz = options?.iconSize ?? Math.max(11, Math.round(fSize * 1.05));
  const topRowY = options?.subLabel ? drawRect.y + drawRect.h * 0.36 : drawRect.y + drawRect.h / 2;

  if (!label && options?.icon) {
    drawPixelIcon(ctx, options.icon, drawRect.x + drawRect.w / 2, topRowY, iconSz, {
      color: options.iconColor,
      accent: options.iconAccent,
    });
  } else if (options?.icon || options?.iconRight) {
    ctx.font = fontSpec(fSize, 800, options?.mono);
    const rawW = ctx.measureText(label).width;
    const gap = 4;
    const leftW = options.icon ? iconSz + gap : 0;
    const rightW = options.iconRight ? iconSz + gap : 0;
    const availW = Math.max(10, drawRect.w - 10);
    const textMaxW = Math.max(8, availW - leftW - rightW);
    const drawnTextW = Math.min(rawW, textMaxW);
    const totalW = leftW + drawnTextW + rightW;
    const startX = drawRect.x + (drawRect.w - totalW) / 2;

    if (options.icon) {
      drawPixelIcon(ctx, options.icon, startX + iconSz / 2, topRowY, iconSz, {
        color: options.iconColor,
        accent: options.iconAccent,
      });
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = options?.textColor ?? '#FFFFFF';
    ctx.fillText(label, startX + leftW, topRowY + 0.5, textMaxW);

    if (options.iconRight) {
      drawPixelIcon(
        ctx,
        options.iconRight,
        startX + leftW + drawnTextW + gap + iconSz / 2,
        topRowY,
        iconSz,
        {
          color: options.iconColor,
          accent: options.iconAccent,
        }
      );
    }
  } else {
    ctx.font = fontSpec(fSize, 800, options?.mono);
    ctx.fillText(label, drawRect.x + drawRect.w / 2, topRowY + 0.5, drawRect.w - 8);
  }

  if (options?.subLabel) {
    ctx.textAlign = 'center';
    ctx.font = fontSpec(Math.max(9, fSize - 3), 700, options?.mono);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(
      options.subLabel,
      drawRect.x + drawRect.w / 2,
      drawRect.y + drawRect.h * (label ? 0.72 : 0.74),
      drawRect.w - 8
    );
  }
  ctx.restore();
}

export function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  if (rad <= 2 || w < 6 || h < 6) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.fill();
}

export function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  if (rad <= 2 || w < 6 || h < 6) {
    ctx.strokeRect(x, y, w, h);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.stroke();
}

const ellipsisCache = new Map<string, string>();
const wrapCache = new Map<string, string[]>();

export function drawTextEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign = 'left'
): void {
  ctx.textAlign = align;
  const wKey = Math.round(maxWidth);
  const key = `${ctx.font}|${wKey}|${text}`;
  const cached = ellipsisCache.get(key);
  if (cached !== undefined) {
    ctx.fillText(cached, x, y);
    return;
  }

  let result = text;
  if (ctx.measureText(text).width > maxWidth) {
    let lo = 1;
    let hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(`${text.slice(0, mid)}…`).width <= maxWidth) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    result = `${text.slice(0, lo)}…`;
  }
  if (ellipsisCache.size > 256) ellipsisCache.clear();
  ellipsisCache.set(key, result);
  ctx.fillText(result, x, y);
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const wKey = Math.round(maxWidth);
  const key = `${ctx.font}|${wKey}|${text}`;
  const cached = wrapCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line.length > 0) lines.push(line);
  if (wrapCache.size > 256) wrapCache.clear();
  wrapCache.set(key, lines);
  return lines;
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  filled: boolean,
  fillColor = '#FBBF24'
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.46;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? fillColor : '#475569';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#14161C';
  ctx.stroke();
  ctx.restore();
}

export function drawTicketIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size = 12): void {
  drawPixelIcon(ctx, 'ticket', cx, cy, Math.max(12, Math.round(size * 1.15)));
}

export function drawHazardStripes(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  c1 = '#EF4444',
  c2 = '#1E293B'
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.fillStyle = c2;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = c1;
  const step = 18;
  for (let x = r.x - r.h; x < r.x + r.w + r.h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, r.y + r.h);
    ctx.lineTo(x + 9, r.y + r.h);
    ctx.lineTo(x + 9 + r.h, r.y);
    ctx.lineTo(x + r.h, r.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  ratio: number,
  fillColor: string,
  bgColor = '#14192B'
): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = bgColor;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  if (clamped > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(r.x + 1, r.y + 1, Math.max(0, (r.w - 2) * clamped), Math.max(0, r.h - 2));
  }
  ctx.strokeStyle = '#14161C';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
}

/**
 * 高频闪烁霓虹像素光圈与动态发光边框：
 * 用于提示道具（建议移动/上车/换位）及选中乘客的高显度视觉反馈，
 * 在拥挤暗调的像素场景中极度醒目。
 */
export function drawNeonPixelHalo(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  clockTime: number,
  options?: {
    theme?: 'purple' | 'cyan' | 'gold' | 'emerald';
    tag?: string;
    showPointer?: boolean;
  }
): void {
  const theme = options?.theme ?? 'purple';
  const pulse = (Math.sin(clockTime * 14) + 1) * 0.5;
  const fastStrobe = Math.sin(clockTime * 28) > 0;
  const bounceY = Math.round(Math.sin(clockTime * 16) * 2.5);

  let glowColor = `rgba(192, 132, 252, ${0.28 + pulse * 0.35})`;
  let primaryColor = fastStrobe ? '#F5D0FE' : '#C084FC';
  let accentColor = '#FFFFFF';
  let bracketColor = fastStrobe ? '#FFFFFF' : '#FDE047';
  let tagBg = '#7E22CE';

  if (theme === 'cyan') {
    glowColor = `rgba(34, 211, 238, ${0.30 + pulse * 0.35})`;
    primaryColor = fastStrobe ? '#CFFAFE' : '#22D3EE';
    accentColor = '#FFFFFF';
    bracketColor = fastStrobe ? '#FFFFFF' : '#67E8F9';
    tagBg = '#0891B2';
  } else if (theme === 'gold') {
    glowColor = `rgba(250, 204, 21, ${0.32 + pulse * 0.35})`;
    primaryColor = fastStrobe ? '#FEF9C3' : '#FACC15';
    accentColor = '#FFFFFF';
    bracketColor = fastStrobe ? '#FFFFFF' : '#F59E0B';
    tagBg = '#B45309';
  } else if (theme === 'emerald') {
    glowColor = `rgba(52, 211, 153, ${0.30 + pulse * 0.35})`;
    primaryColor = fastStrobe ? '#D1FAE5' : '#34D399';
    accentColor = '#FFFFFF';
    bracketColor = fastStrobe ? '#FFFFFF' : '#10B981';
    tagBg = '#059669';
  }

  ctx.save();

  // 1. 外层呼吸发光光晕 (Outer Breathing Glow)
  const expand = 3 + Math.round(pulse * 3);
  ctx.fillStyle = glowColor;
  fillRoundedRect(ctx, rect.x - expand, rect.y - expand, rect.w + expand * 2, rect.h + expand * 2, 4);

  // 2. 高亮霓虹双层边框 (Double Neon Glowing Border)
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 2.5;
  strokeRoundedRect(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 3);

  // 3. 动态跑马灯像素虚线 (Animated Laser Dash)
  ctx.setLineDash([5, 3]);
  ctx.lineDashOffset = -clockTime * 24;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  strokeRoundedRect(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 3);
  ctx.setLineDash([]);

  // 4. 像素四角瞄准准星 [ ] (Pixel Corner Target Brackets)
  const cLen = Math.max(5, Math.min(8, Math.round(rect.w * 0.20)));
  const cOff = 3 + Math.round(pulse * 1.5);
  ctx.fillStyle = bracketColor;
  // 左上
  ctx.fillRect(rect.x - cOff, rect.y - cOff, cLen, 2);
  ctx.fillRect(rect.x - cOff, rect.y - cOff, 2, cLen);
  // 右上
  ctx.fillRect(rect.x + rect.w + cOff - cLen, rect.y - cOff, cLen, 2);
  ctx.fillRect(rect.x + rect.w + cOff - 2, rect.y - cOff, 2, cLen);
  // 左下
  ctx.fillRect(rect.x - cOff, rect.y + rect.h + cOff - 2, cLen, 2);
  ctx.fillRect(rect.x - cOff, rect.y + rect.h + cOff - cLen, 2, cLen);
  // 右下
  ctx.fillRect(rect.x + rect.w + cOff - cLen, rect.y + rect.h + cOff - 2, cLen, 2);
  ctx.fillRect(rect.x + rect.w + cOff - 2, rect.y + rect.h + cOff - cLen, 2, cLen);

  // 5. 顶部动态指针箭头与提示标签 (Bouncing Pointer Chevron & Tag)
  const tagText = options?.tag;
  const showPointer = options?.showPointer ?? Boolean(tagText);
  if (showPointer) {
    const arrowX = Math.round(rect.x + rect.w / 2);
    const arrowY = rect.y - 4 + bounceY;
    // 下指像素三角箭头
    ctx.fillStyle = fastStrobe ? '#FFFFFF' : bracketColor;
    ctx.fillRect(arrowX - 4, arrowY, 8, 2);
    ctx.fillRect(arrowX - 3, arrowY + 2, 6, 2);
    ctx.fillRect(arrowX - 1, arrowY + 4, 2, 2);

    if (tagText) {
      const tagW = Math.max(32, tagText.length * 10 + 10);
      const tagH = 13;
      const tagX = Math.round(rect.x + (rect.w - tagW) / 2);
      const tagY = arrowY - tagH - 2;

      ctx.fillStyle = tagBg;
      ctx.fillRect(tagX, tagY, tagW, tagH);
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(tagX, tagY, tagW, tagH);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(8, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, tagX + tagW / 2, tagY + tagH / 2 + 0.5);
    }
  }

  ctx.restore();
}
