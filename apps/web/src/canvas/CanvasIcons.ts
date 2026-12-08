import type { TrainDecorId } from '../../../../packages/core/src/index';

export type PixelIconId =
  | 'pause'
  | 'play'
  | 'back'
  | 'close'
  | 'check'
  | 'lock'
  | 'sound_on'
  | 'sound_off'
  | 'retry'
  | 'megaphone'
  | 'swap'
  | 'door_exit'
  | 'bulb'
  | 'lightning'
  | 'snowflake'
  | 'thermos'
  | 'sunglasses'
  | 'heart'
  | 'ticket'
  | 'train'
  | 'moon'
  | 'gift'
  | 'bag'
  | 'crown'
  | 'medal'
  | 'book'
  | 'sparkle'
  | 'tv_ad'
  | 'home'
  | 'star'
  | 'trophy'
  | 'share';

export const ALL_PIXEL_ICON_IDS: readonly PixelIconId[] = [
  'pause',
  'play',
  'back',
  'close',
  'check',
  'lock',
  'sound_on',
  'sound_off',
  'retry',
  'megaphone',
  'swap',
  'door_exit',
  'bulb',
  'lightning',
  'snowflake',
  'thermos',
  'sunglasses',
  'heart',
  'ticket',
  'train',
  'moon',
  'gift',
  'bag',
  'crown',
  'medal',
  'book',
  'sparkle',
  'tv_ad',
  'home',
  'star',
  'trophy',
  'share',
] as const;

export interface PixelIconOptions {
  color?: string;
  accent?: string;
  outline?: string;
}

/**
 * 程序化像素图标库 (`drawPixelIcon`):
 * 基于 16x16 整数像素网格在 Canvas 上实时绘制，零 Emoji、零外部图集依赖，
 * 完全兼容浏览器 Canvas 与微信小游戏环境。
 */
export function drawPixelIcon(
  ctx: CanvasRenderingContext2D,
  icon: PixelIconId,
  cx: number,
  cy: number,
  size = 14,
  options?: PixelIconOptions
): void {
  const s = size / 16;
  const outline = options?.outline ?? '#14161C';
  const primary = options?.color;
  const accent = options?.accent;

  ctx.save();
  ctx.translate(Math.round(cx - size / 2), Math.round(cy - size / 2));

  const px = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };

  switch (icon) {
    case 'pause': {
      const c = primary ?? '#F8FAFC';
      px(3, 2, 4, 12, outline);
      px(9, 2, 4, 12, outline);
      px(4, 3, 2, 10, c);
      px(10, 3, 2, 10, c);
      break;
    }

    case 'play': {
      const c = primary ?? '#FFFFFF';
      px(3, 2, 2, 12, outline);
      px(5, 3, 2, 10, outline);
      px(7, 4, 2, 8, outline);
      px(9, 5, 2, 6, outline);
      px(11, 6, 2, 4, outline);
      px(13, 7, 1, 2, outline);

      px(4, 3, 2, 10, c);
      px(6, 4, 2, 8, c);
      px(8, 5, 2, 6, c);
      px(10, 6, 2, 4, c);
      px(12, 7, 1, 2, accent ?? '#FEF08A');
      break;
    }

    case 'back': {
      const c = primary ?? '#FFFFFF';
      px(2, 7, 2, 2, outline);
      px(4, 5, 2, 6, outline);
      px(6, 3, 2, 10, outline);
      px(8, 6, 6, 4, outline);

      px(3, 7, 2, 2, c);
      px(5, 5, 2, 6, c);
      px(6, 4, 1, 8, c);
      px(7, 7, 6, 2, c);
      break;
    }

    case 'close': {
      const c = primary ?? '#FFFFFF';
      const pts: Array<[number, number]> = [
        [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11],
        [11, 3], [10, 4], [9, 5], [8, 6], [7, 7], [6, 8], [5, 9], [4, 10], [3, 11],
      ];
      for (const [x, y] of pts) px(x - 0.5, y - 0.5, 3, 3, outline);
      for (const [x, y] of pts) px(x, y, 2, 2, c);
      break;
    }

    case 'check': {
      const c = primary ?? '#4ADE80';
      const pts: Array<[number, number]> = [
        [2, 8], [3, 9], [4, 10], [5, 11], [6, 10], [7, 9], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4],
      ];
      for (const [x, y] of pts) px(x - 0.5, y - 0.5, 3, 3, outline);
      for (const [x, y] of pts) px(x, y, 2, 2, c);
      break;
    }

    case 'lock': {
      // Padlock shackle + golden body
      px(4, 2, 8, 5, outline);
      px(5, 2, 6, 5, '#CBD5E1');
      px(6, 4, 4, 3, '#1E293B');
      px(3, 6, 10, 8, outline);
      px(4, 7, 8, 6, primary ?? '#FBBF24');
      px(4, 7, 8, 1, '#FEF08A');
      px(7, 9, 2, 3, outline);
      break;
    }

    case 'sound_on': {
      const body = primary ?? '#F8FAFC';
      const wave = accent ?? '#34D399';
      px(2, 5, 4, 6, outline);
      px(6, 3, 3, 10, outline);
      px(3, 6, 3, 4, body);
      px(6, 4, 2, 8, body);
      px(10, 5, 2, 6, wave);
      px(12, 3, 2, 10, wave);
      px(11, 6, 1, 4, '#A7F3D0');
      break;
    }

    case 'sound_off': {
      const body = primary ?? '#CBD5E1';
      const slash = accent ?? '#F87171';
      px(2, 5, 4, 6, outline);
      px(6, 3, 3, 10, outline);
      px(3, 6, 3, 4, body);
      px(6, 4, 2, 8, body);
      // Red X next to speaker
      px(10, 5, 2, 2, slash);
      px(13, 5, 2, 2, slash);
      px(11.5, 7, 2, 2, slash);
      px(10, 9, 2, 2, slash);
      px(13, 9, 2, 2, slash);
      break;
    }

    case 'retry': {
      const c = primary ?? '#93C5FD';
      // Circular loop + arrow head
      px(4, 2, 7, 2, c);
      px(3, 3, 2, 3, c);
      px(2, 5, 2, 5, c);
      px(3, 10, 2, 2, c);
      px(5, 11, 6, 2, c);
      px(11, 9, 2, 3, c);
      // Top-right arrowhead
      px(10, 1, 2, 5, accent ?? '#FEF08A');
      px(12, 2, 2, 3, accent ?? '#FEF08A');
      px(8, 3, 2, 2, accent ?? '#FEF08A');
      break;
    }

    case 'megaphone': {
      // Crisp high-contrast red/white bullhorn cone + handle + vivid electric sound waves
      px(1, 6, 4, 4, outline);
      px(5, 4, 4, 8, outline);
      px(9, 2, 3, 12, outline);
      px(3, 10, 3, 4, outline);

      px(2, 7, 3, 2, '#CBD5E1'); // mouthpiece
      px(5, 5, 4, 6, '#EF4444'); // bright red throat
      px(5, 5, 4, 2, '#FCA5A5'); // top highlight
      px(9, 3, 2, 10, '#FFFFFF'); // crisp white bell rim
      px(10, 4, 1, 8, '#FACC15'); // inner gold horn
      px(4, 10, 2, 3, '#64748B'); // handle

      px(13, 3, 2, 2, accent ?? '#FEF08A');
      px(14, 7, 2, 2, accent ?? '#38BDF8');
      px(13, 11, 2, 2, accent ?? '#FEF08A');
      break;
    }

    case 'swap': {
      // Two distinct stylized passengers (coral left + sky-blue right) swapping places with gold arrows
      // Left passenger head & shoulders
      px(1, 2, 5, 5, outline);
      px(2, 3, 3, 3, '#FCD5B5');
      px(1, 7, 5, 6, outline);
      px(2, 8, 3, 4, '#FB7185');
      // Right passenger head & shoulders
      px(10, 2, 5, 5, outline);
      px(11, 3, 3, 3, '#FCD5B5');
      px(10, 7, 5, 6, outline);
      px(11, 8, 3, 4, '#38BDF8');

      // Bold bidirectional swap arrows across center
      px(5, 4, 5, 2, '#FACC15'); // top arrow bar ->
      px(8, 3, 2, 4, '#FEF08A'); // -> head
      px(6, 11, 5, 2, '#FFFFFF'); // bottom arrow bar <-
      px(6, 10, 2, 4, '#E2E8F0'); // <- head
      break;
    }

    case 'door_exit': {
      // Subway door frame on left + bright passenger stepping out to the right with exit arrow
      px(1, 1, 7, 14, outline);
      px(2, 2, 5, 12, '#334155');
      px(3, 3, 3, 5, '#7DD3FC'); // train door glass
      px(2, 13, 5, 1, '#FACC15'); // platform edge

      // Passenger stepping out + exit arrow
      px(9, 3, 4, 4, outline);
      px(10, 4, 2, 2, '#FCD5B5'); // head
      px(9, 7, 4, 5, '#FB923C'); // torso
      px(10, 12, 2, 3, '#F8FAFC'); // legs
      // Bold orange/yellow exit arrow pointing right
      px(6, 8, 7, 2, '#FACC15');
      px(12, 6, 2, 6, '#FEF08A');
      px(14, 7, 1, 4, '#FFFFFF');
      break;
    }

    case 'bulb': {
      // Crisp glowing bright lightbulb with clean dark outer silhouette & radiant rays
      px(5, 2, 6, 2, outline);
      px(3, 4, 10, 5, outline);
      px(5, 9, 6, 2, outline);
      px(5, 3, 6, 6, '#FACC15');
      px(4, 4, 8, 4, '#FEF08A'); // bright dome
      px(6, 5, 4, 2, '#FFFFFF'); // filament glow core
      px(7, 7, 2, 2, '#F59E0B'); // inner coil
      px(6, 11, 4, 3, '#CBD5E1'); // silver screw cap
      px(6, 12, 4, 1, '#64748B');
      px(7, 14, 2, 1, '#475569');
      // Crisp radial light rays
      px(1, 5, 2, 1, '#FEF08A');
      px(13, 5, 2, 1, '#FEF08A');
      px(7, 0, 2, 2, '#FEF08A');
      px(2, 2, 2, 1, '#FDE047');
      px(12, 2, 2, 1, '#FDE047');
      break;
    }

    case 'lightning': {
      const c = primary ?? '#FACC15';
      px(7, 1, 6, 3, outline);
      px(4, 4, 6, 4, outline);
      px(6, 7, 7, 3, outline);
      px(4, 10, 5, 5, outline);

      px(8, 2, 4, 2, c);
      px(6, 4, 4, 3, c);
      px(5, 6, 7, 2, c);
      px(8, 8, 4, 2, accent ?? '#FEF08A');
      px(6, 10, 3, 3, c);
      px(5, 13, 2, 2, c);
      break;
    }

    case 'snowflake': {
      const c = primary ?? '#67E8F9';
      const hi = accent ?? '#ECFEFF';
      px(7, 1, 2, 14, c);
      px(1, 7, 14, 2, c);
      px(3, 3, 2, 2, c);
      px(11, 3, 2, 2, c);
      px(3, 11, 2, 2, c);
      px(11, 11, 2, 2, c);
      px(5, 5, 6, 6, '#0891B2');
      px(6, 6, 4, 4, hi);
      break;
    }

    case 'thermos': {
      // Classic green stainless-cap thermos + tiny white steam
      px(6, 1, 2, 2, '#F8FAFC');
      px(9, 2, 2, 1, '#CBD5E1');
      px(5, 4, 6, 10, outline);
      px(6, 4, 4, 2, '#CBD5E1'); // silver lid
      px(6, 6, 4, 7, primary ?? '#16A34A'); // green body
      px(7, 7, 1, 5, '#86EFAC'); // specular highlight
      px(6, 9, 4, 1, '#FACC15'); // gold band
      break;
    }

    case 'sunglasses': {
      // Black cool shades with cyan diagonal reflection
      px(1, 5, 14, 2, outline);
      px(2, 6, 5, 5, outline);
      px(9, 6, 5, 5, outline);
      px(6, 6, 4, 2, outline);
      px(3, 7, 3, 3, '#0F172A');
      px(10, 7, 3, 3, '#0F172A');
      px(3, 7, 2, 1, accent ?? '#38BDF8');
      px(10, 7, 2, 1, accent ?? '#38BDF8');
      px(4, 8, 1, 1, '#E0F2FE');
      px(11, 8, 1, 1, '#E0F2FE');
      break;
    }

    case 'heart': {
      const c = primary ?? '#FB7185';
      const hi = accent ?? '#FFE4E6';
      px(2, 3, 5, 4, outline);
      px(9, 3, 5, 4, outline);
      px(3, 6, 10, 4, outline);
      px(5, 10, 6, 3, outline);
      px(7, 13, 2, 2, outline);

      px(3, 4, 4, 3, c);
      px(9, 4, 4, 3, c);
      px(4, 5, 8, 4, c);
      px(5, 9, 6, 2, c);
      px(7, 11, 2, 2, c);
      px(4, 5, 2, 1, hi);
      break;
    }

    case 'ticket': {
      px(1, 3, 14, 10, outline);
      px(2, 4, 12, 8, primary ?? '#FBBF24');
      px(2, 4, 12, 2, '#FEF08A');
      px(5, 5, 1, 6, '#B45309');
      px(7, 6, 5, 4, accent ?? '#D97706');
      px(8, 7, 3, 2, '#FEF3C7');
      break;
    }

    case 'train': {
      // Front-view metro train icon
      px(2, 1, 12, 13, outline);
      px(3, 2, 10, 10, '#E2E8F0');
      px(3, 2, 10, 3, primary ?? '#2563EB'); // header blue
      px(4, 6, 8, 4, '#38BDF8'); // windshield
      px(5, 7, 3, 2, '#BAE6FD'); // glass reflection
      px(3, 10, 10, 2, '#FACC15'); // safety stripe
      px(4, 12, 2, 1, '#FEF08A'); // left headlight
      px(10, 12, 2, 1, '#FEF08A'); // right headlight
      px(3, 14, 3, 1, '#64748B');
      px(10, 14, 3, 1, '#64748B');
      break;
    }

    case 'moon': {
      // Crescent moon + twinkling pixel stars
      const c = primary ?? '#FDE047';
      px(5, 2, 6, 2, outline);
      px(3, 4, 5, 8, outline);
      px(5, 12, 6, 2, outline);
      px(6, 3, 5, 2, c);
      px(4, 5, 3, 6, c);
      px(6, 11, 5, 2, c);
      px(5, 4, 2, 8, '#FEF9C3');
      px(11, 4, 2, 2, '#BAE6FD');
      px(13, 8, 2, 2, '#FDE047');
      break;
    }

    case 'gift': {
      // Gift box with golden ribbon bow
      px(4, 1, 3, 3, '#FACC15');
      px(9, 1, 3, 3, '#FACC15');
      px(2, 4, 12, 11, outline);
      px(3, 5, 10, 3, '#F43F5E');
      px(3, 8, 10, 6, '#E11D48');
      px(7, 4, 2, 10, '#FACC15');
      px(3, 7, 10, 1, '#FEF08A');
      break;
    }

    case 'bag': {
      // Orange shopping bag with arch handle
      px(5, 1, 6, 4, outline);
      px(6, 2, 4, 3, '#FDE68A');
      px(2, 5, 12, 10, outline);
      px(3, 6, 10, 8, primary ?? '#FB923C');
      px(3, 6, 10, 2, '#FDBA74');
      px(6, 9, 4, 3, '#FEF08A');
      break;
    }

    case 'crown': {
      const c = primary ?? '#FACC15';
      px(1, 4, 14, 9, outline);
      px(2, 5, 2, 5, c);
      px(7, 3, 2, 7, c);
      px(12, 5, 2, 5, c);
      px(2, 8, 12, 4, c);
      px(2, 11, 12, 2, '#D97706');
      px(7, 8, 2, 2, '#EF4444'); // ruby gem
      px(3, 9, 2, 1, '#38BDF8');
      px(11, 9, 2, 1, '#38BDF8');
      break;
    }

    case 'medal': {
      px(4, 1, 3, 4, '#DC2626');
      px(9, 1, 3, 4, '#2563EB');
      px(4, 5, 8, 10, outline);
      px(3, 6, 10, 8, outline);
      px(4, 6, 8, 8, '#D97706');
      px(5, 7, 6, 6, primary ?? '#FBBF24');
      px(7, 8, 2, 4, '#FEF08A');
      px(6, 9, 4, 2, '#FEF08A');
      break;
    }

    case 'book': {
      // Open pixel codex book
      px(1, 3, 14, 11, outline);
      px(2, 4, 5, 8, '#F8FAFC');
      px(9, 4, 5, 8, '#E2E8F0');
      px(7, 4, 2, 9, '#94A3B8');
      px(3, 6, 3, 1, '#3B82F6');
      px(3, 8, 3, 1, '#64748B');
      px(10, 6, 3, 1, '#EC4899');
      px(10, 8, 3, 1, '#64748B');
      break;
    }

    case 'sparkle': {
      const c = primary ?? '#FDE047';
      // Main 4-point star
      px(7, 1, 2, 12, c);
      px(2, 6, 12, 2, c);
      px(6, 4, 4, 6, '#FEF9C3');
      px(7, 6, 2, 2, '#FFFFFF');
      // Secondary sparkle corner
      px(12, 10, 1, 5, '#38BDF8');
      px(10, 12, 5, 1, '#38BDF8');
      break;
    }

    case 'tv_ad': {
      // Retro pixel TV / rewarded video frame with play triangle
      px(5, 1, 2, 2, '#CBD5E1');
      px(9, 1, 2, 2, '#CBD5E1');
      px(1, 3, 14, 11, outline);
      px(2, 4, 12, 9, '#334155');
      px(3, 5, 10, 7, '#0EA5E9');
      px(6, 6, 2, 5, '#FFFFFF');
      px(8, 7, 2, 3, '#FFFFFF');
      px(10, 8, 1, 1, '#FEF08A');
      break;
    }

    case 'home': {
      // Crisp pixel house
      px(7, 2, 2, 2, outline);
      px(5, 4, 6, 2, outline);
      px(3, 6, 10, 2, outline);
      px(3, 8, 10, 6, outline);

      px(7, 2, 2, 2, '#EF4444');
      px(5, 4, 6, 2, '#EF4444');
      px(3, 6, 10, 2, '#DC2626');
      px(4, 8, 8, 5, '#F8FAFC');
      px(7, 10, 2, 3, '#D97706');
      break;
    }

    case 'star': {
      const c = primary ?? '#FBBF24';
      const hi = accent ?? '#FEF08A';
      px(7, 1, 2, 12, outline);
      px(2, 5, 12, 3, outline);
      px(4, 8, 8, 4, outline);
      px(3, 11, 3, 3, outline);
      px(10, 11, 3, 3, outline);

      px(7, 2, 2, 10, c);
      px(3, 5, 10, 2, c);
      px(5, 7, 6, 4, c);
      px(4, 11, 2, 2, c);
      px(10, 11, 2, 2, c);
      px(7, 5, 2, 3, hi);
      break;
    }

    case 'trophy': {
      const c = primary ?? '#FACC15';
      px(3, 2, 10, 7, outline);
      px(1, 3, 3, 4, outline);
      px(12, 3, 3, 4, outline);
      px(6, 9, 4, 3, outline);
      px(4, 12, 8, 3, outline);

      px(4, 3, 8, 5, c);
      px(5, 4, 3, 3, '#FEF08A');
      px(2, 4, 2, 2, '#F59E0B');
      px(12, 4, 2, 2, '#F59E0B');
      px(7, 9, 2, 3, '#F59E0B');
      px(5, 12, 6, 2, '#D97706');
      break;
    }

    case 'share': {
      const box = primary ?? '#E2E8F0';
      const arrow = accent ?? '#FACC15';
      px(2, 7, 10, 7, outline);
      px(3, 8, 8, 5, '#1E293B');
      px(3, 8, 2, 5, box);
      px(9, 10, 2, 3, box);
      px(3, 11, 8, 2, box);
      px(8, 2, 6, 6, outline);
      px(9, 2, 5, 2, arrow);
      px(12, 2, 2, 5, arrow);
      px(7, 5, 2, 2, arrow);
      px(9, 4, 2, 2, arrow);
      break;
    }
  }

  ctx.restore();
}

/**
 * 车体配饰专属像素预览绘制：在商店列表中替代纯文字方块，直观展示车顶/车头/车身装饰。
 */
export function drawPixelDecorPreview(
  ctx: CanvasRenderingContext2D,
  decorId: TrainDecorId,
  cx: number,
  cy: number,
  size = 24
): void {
  const s = size / 16;
  ctx.save();
  ctx.translate(Math.round(cx - size / 2), Math.round(cy - size / 2));

  const px = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };

  switch (decorId) {
    case 'roof_cat_ears':
      // Twin outlined pointed cat ears with pink inner blush
      px(1, 8, 14, 4, '#334155'); // roof bar base
      px(2, 2, 5, 8, '#14161C');
      px(9, 2, 5, 8, '#14161C');
      px(3, 3, 3, 6, '#F472B6');
      px(10, 3, 3, 6, '#F472B6');
      px(3, 2, 2, 2, '#F9A8D4'); // pointed tip
      px(11, 2, 2, 2, '#F9A8D4');
      px(4, 5, 2, 3, '#FFE4E6'); // inner ear
      px(10, 5, 2, 3, '#FFE4E6');
      break;
    case 'roof_beacon':
      // Siren beacon dome on roof with bright flashing rays
      px(2, 11, 12, 3, '#334155');
      px(4, 4, 8, 7, '#14161C');
      px(5, 5, 6, 5, '#F59E0B');
      px(6, 5, 4, 3, '#FEF08A');
      px(7, 6, 2, 2, '#FFFFFF');
      px(1, 4, 2, 2, '#FDE047');
      px(13, 4, 2, 2, '#FDE047');
      px(7, 1, 2, 2, '#FEF08A');
      break;
    case 'roof_lantern':
      // Classic glowing red Chinese lantern with gold caps & dangling tassel
      px(7, 1, 2, 2, '#FACC15');
      px(3, 3, 10, 8, '#14161C');
      px(4, 4, 8, 6, '#EF4444');
      px(5, 5, 6, 4, '#F87171');
      px(6, 6, 4, 2, '#FEF08A'); // warm inner glow
      px(5, 3, 6, 1, '#FACC15');
      px(5, 10, 6, 1, '#FACC15');
      px(7, 11, 2, 4, '#FDE047'); // tassel
      break;
    case 'front_wings':
      // Chrome winged crest emblem
      px(1, 3, 14, 7, '#14161C');
      px(1, 4, 5, 2, '#BAE6FD');
      px(10, 4, 5, 2, '#BAE6FD');
      px(2, 6, 4, 2, '#38BDF8');
      px(10, 6, 4, 2, '#38BDF8');
      px(5, 5, 6, 6, '#14161C');
      px(6, 6, 4, 4, '#F8FAFC');
      px(7, 7, 2, 2, '#38BDF8');
      break;
    case 'front_clover':
      // Bright 4-leaf clover emblem with stem
      px(5, 1, 6, 13, '#14161C');
      px(1, 5, 14, 6, '#14161C');
      px(6, 2, 4, 4, '#4ADE80');
      px(6, 9, 4, 4, '#22C55E');
      px(2, 6, 4, 4, '#4ADE80');
      px(10, 6, 4, 4, '#22C55E');
      px(7, 7, 2, 2, '#DCFCE7');
      px(7, 13, 2, 2, '#15803D');
      break;
    case 'front_dragon':
      // Golden dragon crest with horns, red eyes & whiskers
      px(2, 3, 12, 10, '#14161C');
      px(2, 1, 3, 4, '#FDE047'); // left horn
      px(11, 1, 3, 4, '#FDE047'); // right horn
      px(3, 4, 10, 7, '#FACC15');
      px(4, 5, 8, 2, '#FEF08A');
      px(4, 6, 2, 2, '#DC2626'); // red eyes
      px(10, 6, 2, 2, '#DC2626');
      px(5, 9, 6, 3, '#F59E0B');
      px(6, 10, 4, 1, '#FFFFFF'); // fangs
      break;
    case 'side_neon':
      // Vibrant glowing cyan-purple neon light rail
      px(1, 4, 14, 8, '#0F172A');
      px(1, 5, 14, 2, '#22D3EE');
      px(2, 6, 12, 2, '#E0F2FE');
      px(1, 8, 14, 2, '#C084FC');
      px(2, 10, 12, 1, '#A855F7');
      break;
    case 'side_cherry':
      // 5-petal sakura blossom + drifting petals
      px(5, 2, 6, 10, '#14161C');
      px(2, 5, 12, 6, '#14161C');
      px(6, 3, 4, 3, '#FDA4AF');
      px(6, 9, 4, 3, '#FB7185');
      px(3, 6, 3, 4, '#F472B6');
      px(10, 6, 3, 4, '#F472B6');
      px(7, 6, 2, 3, '#FEF08A'); // stamen
      px(12, 12, 2, 2, '#FFE4E6'); // falling petal
      break;
    case 'side_banner':
      // Bold gold-and-crimson royal honor sash with star badge
      px(1, 4, 14, 8, '#7F1D1D');
      px(1, 5, 14, 6, '#F59E0B');
      px(1, 6, 14, 4, '#FDE047');
      px(7, 4, 2, 8, '#EF4444');
      px(5, 6, 6, 4, '#FFFFFF');
      break;
  }

  ctx.restore();
}
