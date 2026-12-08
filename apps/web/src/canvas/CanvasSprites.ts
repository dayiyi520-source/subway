import {
  DESTINATIONS,
  DestinationId,
  Passenger,
  PROFESSIONS,
  TRAIN_MODELS,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
} from '../../../../packages/core/src/index';
import type { MedalTier } from '../../../../packages/core/src/data/dialects';
import { drawPixelDecorPreview } from './CanvasIcons';
import { fillRoundedRect, fontSpec, strokeRoundedRect } from './CanvasPrimitives';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

const shadeHexCache = new Map<string, string>();

/** Shift a #RRGGBB hex color brighter (+delta) or darker (-delta) for 3-tone pixel shading. */
function shadeHex(hex: string, delta: number): string {
  const key = `${hex}|${delta}`;
  const cached = shadeHexCache.get(key);
  if (cached !== undefined) return cached;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = clampByte(parseInt(clean.slice(0, 2), 16) + delta);
  const g = clampByte(parseInt(clean.slice(2, 4), 16) + delta);
  const b = clampByte(parseInt(clean.slice(4, 6), 16) + delta);
  const res = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  if (shadeHexCache.size > 128) shadeHexCache.clear();
  shadeHexCache.set(key, res);
  return res;
}

/**
 * Draw one of the 5 destination icons centered at (cx, cy).
 * Designed with bright high-contrast cream/white emblems + dark drop pixel
 * so every icon pops cleanly against its colored station badge even at 9px–11px.
 */
export function drawDestinationIcon(
  ctx: CanvasRenderingContext2D,
  dest: DestinationId,
  cx: number,
  cy: number,
  size: number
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

  if (dest === 'park') {
    // High-contrast crisp apple silhouette with bright green leaf
    px(7, 1, 2, 3, '#451A03'); // stem
    px(9, 1, 4, 2, '#4ADE80'); // crisp green leaf
    px(4, 4, 8, 9, '#14161C'); // dark contrast backing
    px(3, 5, 10, 7, '#14161C');
    px(4, 4, 8, 8, '#FFFFFF'); // bright crisp apple body
    px(3, 5, 10, 6, '#FFF1F2');
    px(5, 12, 6, 1, '#FFE4E6');
    px(5, 6, 2, 3, '#FDA4AF'); // warm inner dimple
  } else if (dest === 'beach') {
    // High-contrast double ocean wave crests + sun dot
    px(11, 2, 3, 3, '#FEF08A'); // golden sun accent
    px(2, 6, 12, 7, '#0C4A6E'); // wave shadow backing
    px(2, 5, 5, 2, '#FFFFFF'); // left crest
    px(8, 5, 6, 2, '#FFFFFF'); // right crest
    px(1, 7, 14, 2, '#E0F2FE'); // mid foam
    px(2, 10, 12, 2, '#7DD3FC'); // lower swell
    px(4, 12, 8, 1, '#FFFFFF'); // sparkle highlight
  } else if (dest === 'campus') {
    // Crisp 2-tier white/mint pine tree with dark trunk
    px(7, 1, 2, 2, '#FFFFFF'); // top tip
    px(5, 3, 6, 3, '#DCFCE7'); // upper bough
    px(3, 6, 10, 3, '#FFFFFF'); // mid bough
    px(2, 9, 12, 2, '#BBF7D0'); // lower bough
    px(6, 11, 4, 4, '#451A03'); // solid dark trunk
    px(7, 11, 2, 3, '#92400E');
  } else if (dest === 'nightmarket') {
    // Crisp 4-point star + secondary sparkle
    px(7, 1, 2, 14, '#FEF08A');
    px(1, 7, 14, 2, '#FEF08A');
    px(5, 4, 6, 8, '#FFFFFF');
    px(4, 5, 8, 6, '#FFFFFF');
    px(6, 6, 4, 4, '#FDE047');
    px(12, 2, 2, 2, '#FFFFFF');
  } else {
    // Crisp mechanical gear with hollow dark center
    px(6, 1, 4, 14, '#FEF3C7');
    px(1, 6, 14, 4, '#FEF3C7');
    px(3, 3, 10, 10, '#FFFFFF');
    px(4, 4, 8, 8, '#FDE68A');
    px(6, 6, 4, 4, '#78350F'); // axle shadow
    px(7, 7, 2, 2, '#451A03');
  }
  ctx.restore();
}

export function drawOverheadBadge(
  ctx: CanvasRenderingContext2D,
  passenger: Passenger,
  cx: number,
  cy: number,
  compact = false
): void {
  const bw = compact ? 17 : 23;
  const bh = compact ? 12 : 15;
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(cy - bh / 2);
  const radius = 2.5;

  if (passenger.role === 'hogger') {
    ctx.fillStyle = '#450A0A';
    fillRoundedRect(ctx, bx, by, bw, bh, radius);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.5;
    strokeRoundedRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, radius);
    ctx.fillStyle = '#FCA5A5';
    ctx.font = fontSpec(compact ? 8.5 : 10.5, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('霸', cx, cy + 0.5);
    return;
  }

  if (passenger.umbrellaHidden || !passenger.destination) {
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, bx, by, bw, bh, radius);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(bx + 2, by + 1, bw - 4, 1);
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1.4;
    strokeRoundedRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, radius);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(compact ? 9 : 11, 800, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy + 0.5);
    return;
  }

  const dest = DESTINATIONS[passenger.destination];
  // 1px bottom bevel shadow for pill depth
  ctx.fillStyle = '#14161C';
  fillRoundedRect(ctx, bx, by + 1, bw, bh, radius);
  ctx.fillStyle = dest.hex;
  fillRoundedRect(ctx, bx, by, bw, bh, radius);
  // Subtle glossy top rim
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(bx + 2, by + 1, bw - 4, 1);

  ctx.strokeStyle = passenger.isVip ? '#FACC15' : '#14161C';
  ctx.lineWidth = passenger.isVip ? 1.8 : 1.25;
  strokeRoundedRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, radius);

  drawDestinationIcon(ctx, passenger.destination, cx, cy, compact ? 9 : 12);
}

/**
 * Draw volumetric 2.5D/3D-shaded pixel passenger centered at (cx, cy).
 * Uses a 24x24 virtual grid with directional top-left lighting, ground contact shadow,
 * rounded sculpted head, distinct arms/shoulders, and iconic held props.
 */
export function drawPixelPassenger(
  ctx: CanvasRenderingContext2D,
  passenger: Passenger,
  cx: number,
  cy: number,
  size: number,
  clockTime = 0
): void {
  const s = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);

  const px = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };

  const prof = PROFESSIONS[passenger.profession];
  const subclass = passenger.subclassType;
  const isHogger = passenger.role === 'hogger' || subclass === 'seat_hogger';
  const isCutter = passenger.role === 'cutter';
  const isThermosUncle = subclass === 'thermos_uncle';
  const isSunglassesKid = subclass === 'sunglasses_kid';
  const isCouple = subclass === 'lovey_dovey_couple' || passenger.profession === 'pupil' || Boolean(passenger.pairId);
  const isStudent = passenger.profession === 'student';
  const isVip = Boolean(passenger.isVip);

  // 移动属性动画反馈：大爷 0.6x 慢悠悠踱步，熊孩子 1.6x 躁动冲刺，情侣同步微微摇摆
  const speedFactor =
    passenger.moveSpeed ?? (isThermosUncle ? 0.6 : isSunglassesKid ? 1.6 : 1.0);
  const walkBob = isSunglassesKid
    ? Math.sin(clockTime * speedFactor * 6.5) * 0.7
    : isThermosUncle
      ? Math.sin(clockTime * speedFactor * 3.0) * 0.3
      : isCouple
        ? Math.sin(clockTime * 3.5) * 0.4
        : 0;
  if (walkBob !== 0) {
    ctx.translate(0, walkBob * s);
  }

  const outline = '#14161C';
  const skinHi = '#FFE6D0';
  const skinMid = '#FCD5B5';
  const skinDark = '#E2A77D';

  const baseShirt = isHogger
    ? '#F1F5F9'
    : isThermosUncle
      ? '#FEF3C7'
      : isSunglassesKid
        ? (isCutter ? '#EF4444' : '#F97316')
        : isCouple
          ? '#F472B6'
          : prof.shirtHex;
  const shirtHi = shadeHex(baseShirt, 28);
  const shirtDark = shadeHex(baseShirt, -36);

  // 1. Crisp stepped pixel ground contact shadow for 3D grounding
  if (isHogger) {
    px(4, 21.5, 16, 1.5, 'rgba(15, 23, 42, 0.34)');
    px(6, 23, 12, 1, 'rgba(15, 23, 42, 0.22)');
  } else {
    px(6, 21.5, 12, 1.5, 'rgba(15, 23, 42, 0.34)');
    px(7.5, 23, 9, 1, 'rgba(15, 23, 42, 0.22)');
  }

  // 2. Backpacks / Behind-body props (student backpack, delivery box, guitar neck)
  if (isStudent && !isHogger) {
    // Bulging 3D twin-strap brick backpack
    px(1, 10, 5, 9, outline);
    px(18, 10, 5, 9, outline);
    px(2, 11, 3, 7, '#2563EB');
    px(2, 11, 3, 2, '#93C5FD'); // top flap highlight
    px(19, 11, 3, 7, '#1D4ED8');
    px(19, 11, 3, 2, '#60A5FA');
    px(3, 14, 1, 2, '#FACC15'); // buckle
    px(20, 14, 1, 2, '#FACC15');
  } else if (passenger.profession === 'delivery' && !isHogger) {
    // Yellow insulated food box behind shoulder
    px(17, 9, 6, 8, outline);
    px(18, 10, 4, 6, '#0EA5E9');
    px(18, 10, 4, 2, '#7DD3FC');
    px(19, 12, 2, 2, '#FACC15');
  } else if (passenger.profession === 'musician' && !isHogger) {
    // Diagonal guitar neck peeking over left shoulder
    px(4, 6, 2, 6, '#78350F');
    px(3, 4, 3, 2, '#D97706');
  }

  // 3. Legs & 3D Sneakers/Shoes (with sole & highlight)
  const pantCol = isThermosUncle ? '#57534E' : isHogger ? '#1E293B' : '#334155';
  const pantDark = shadeHex(pantCol, -20);
  const legW = isHogger ? 4 : 3;
  px(7, 18, legW, 3, outline);
  px(13, 18, legW, 3, outline);
  px(8, 18, legW - 1, 3, pantCol);
  px(13, 18, legW - 1, 3, pantDark);

  const shoeMain = isSunglassesKid
    ? '#FACC15'
    : isThermosUncle
      ? '#94A3B8'
      : passenger.profession === 'runner'
        ? '#EF4444'
        : '#1E293B';
  const shoeHi = shadeHex(shoeMain, 32);
  px(6, 20, 5, 3, outline);
  px(13, 20, 5, 3, outline);
  px(7, 20, 3, 2, shoeMain);
  px(7, 20, 2, 1, shoeHi);
  px(14, 20, 3, 2, shoeMain);
  px(7, 22, 4, 1, '#E2E8F0'); // white sneaker sole
  px(13, 22, 4, 1, '#CBD5E1');

  // 4. Volumetric 3D Torso & Arms
  const torsoX = isHogger ? 5 : 6;
  const torsoW = isHogger ? 14 : 12;
  px(torsoX, 11, torsoW, 8, outline);
  // Base midtone torso
  px(torsoX + 1, 12, torsoW - 2, 6, baseShirt);
  // Top-left directional highlight (3D chest/shoulder curvature)
  px(torsoX + 1, 12, torsoW - 4, 2, shirtHi);
  px(torsoX + 1, 12, 2, 5, shirtHi);
  // Bottom-right volumetric shadow
  px(torsoX + torsoW - 3, 13, 2, 5, shirtDark);
  px(torsoX + 2, 17, torsoW - 4, 1, shirtDark);

  // Left & Right Sleeves + Skin Hands
  if (!isHogger) {
    // Left arm (highlight side)
    px(4, 12, 3, 5, outline);
    px(5, 12, 2, 3, shirtHi);
    px(5, 15, 2, 2, skinMid);
    // Right arm (shadow side)
    px(17, 12, 3, 5, outline);
    px(17, 12, 2, 3, shirtDark);
    px(17, 15, 2, 2, skinDark);
  }

  // Torso details & held props by role/profession
  if (isHogger) {
    // Burly striped tank + gold chain + crossed thick arms
    px(8, 12, 8, 1, skinMid); // chest neck
    px(9, 13, 6, 1, '#FACC15'); // flashy chain
    px(7, 14, 10, 3, outline);
    px(7, 14, 5, 2, skinMid); // crossed left forearm
    px(12, 15, 5, 2, skinDark); // crossed right forearm
    px(6, 12, 12, 1, '#EF4444'); // red danger trim
  } else if (isThermosUncle) {
    // Open collar & cozy belly + classic green stainless-cap thermos + steam
    px(9, 12, 6, 1, skinMid);
    px(8, 15, 8, 2, '#D97706'); // relaxed belt
    px(11, 15, 2, 2, '#FACC15'); // brass buckle
    // Raised right hand holding chunky 3D green thermos
    px(18, 10, 5, 8, outline);
    px(19, 10, 3, 2, '#E2E8F0'); // silver cap
    px(19, 12, 3, 5, '#15803D'); // green flask body
    px(19, 12, 1, 5, '#4ADE80'); // specular highlight
    px(19, 14, 3, 1, '#FACC15'); // gold band
    const steamOff = (Math.sin(clockTime * 2.4) + 1) * 0.9;
    px(20, 7.5 - steamOff, 1, 2, 'rgba(248, 250, 252, 0.9)');
    px(21, 6 - steamOff * 0.7, 1, 1, 'rgba(226, 232, 240, 0.75)');
  } else if (isSunglassesKid) {
    // Sporty racing stripe + bright hoodie strings
    px(9, 12, 1, 3, '#FEF08A');
    px(14, 12, 1, 3, '#FEF08A');
    px(10, 15, 4, 2, '#FFFFFF');
  } else if (isCouple) {
    // 3D Shaded chest heart emblem + affectionate raised waving hand
    px(10, 13, 4, 3, '#FFE4E6');
    px(11, 14, 2, 2, '#F43F5E');
    px(18, 10, 2, 3, skinHi); // cheerful wave
  } else if (passenger.profession === 'inspector') {
    // Navy uniform gold buttons, shoulder epaulettes & held megaphone
    px(7, 12, 2, 1, '#FACC15');
    px(15, 12, 2, 1, '#FACC15');
    px(11, 13, 2, 4, '#FACC15');
    px(18, 11, 4, 4, outline);
    px(19, 11, 2, 3, '#EF4444');
    px(21, 10, 2, 5, '#F8FAFC');
  } else if (passenger.profession === 'nurse') {
    // Crisp teal V-neck + white coat pocket with red cross + clipboard
    px(10, 12, 4, 2, '#0D9488');
    px(11, 14, 2, 4, '#FFFFFF');
    px(18, 12, 4, 5, outline);
    px(19, 13, 2, 3, '#F8FAFC');
    px(19, 14, 2, 1, '#EF4444');
  } else if (passenger.profession === 'doctor') {
    // Soft rounded pastel-pink maternity dress + tote bag
    px(8, 13, 8, 4, '#FBCFE8');
    px(9, 14, 5, 2, '#FCE7F3'); // belly highlight
    px(18, 14, 4, 4, '#EC4899');
  } else if (passenger.profession === 'courier') {
    // Arms holding a 3D cardboard parcel box in front!
    px(8, 13, 8, 5, outline);
    px(9, 14, 6, 3, '#D97706');
    px(9, 14, 6, 1, '#FBBF24'); // parcel top light
    px(11, 14, 2, 3, '#FEF3C7'); // tape stripe
  } else if (passenger.profession === 'commuter') {
    // Office shirt V + crooked red tie + steaming coffee cup
    px(10, 12, 4, 2, '#F8FAFC');
    px(11, 12, 2, 4, '#DC2626');
    px(18, 12, 4, 4, outline);
    px(19, 13, 2, 2, '#78350F');
    px(19, 12, 2, 1, '#FFFFFF'); // cup lid
  } else if (passenger.profession === 'photographer') {
    // Pocket vest + black DSLR camera with silver lens at chest
    px(9, 13, 6, 4, '#0F172A');
    px(11, 14, 3, 2, '#CBD5E1'); // silver lens barrel
    px(12, 14, 1, 1, '#38BDF8'); // lens glass glint
  } else if (passenger.profession === 'musician') {
    // Acoustic guitar body slung diagonally across torso
    px(8, 13, 7, 5, '#92400E');
    px(9, 14, 5, 3, '#D97706');
    px(11, 15, 2, 2, '#451A03'); // soundhole
  } else if (passenger.profession === 'coder') {
    // Glowing cyan laptop held in front
    px(8, 13, 8, 5, '#1E293B');
    px(9, 14, 6, 3, '#38BDF8');
    px(10, 15, 3, 1, '#E0F2FE');
  } else if (passenger.profession === 'shopper') {
    // Apron + woven veggie basket on right arm
    px(9, 13, 6, 5, '#FFF1F2');
    px(18, 13, 5, 5, outline);
    px(19, 15, 3, 2, '#D97706'); // basket
    px(19, 13, 3, 2, '#4ADE80'); // leafy greens
  } else if (passenger.profession === 'elder') {
    // Cardigan buttons + wooden cane on side
    px(11, 12, 2, 5, '#DDD6FE');
    px(20, 14, 2, 9, '#78350F'); // walking cane
    px(19, 13, 3, 2, '#B45309'); // curved handle
  } else {
    // Crisp shirt collar & central highlight
    px(10, 12, 4, 1, '#F8FAFC');
    px(11, 13, 2, 3, shirtHi);
  }

  // 5. Rounded Sculpted 3D Head & Ears
  px(7, 4, 10, 8, outline); // main head box
  px(6, 5, 12, 6, outline); // rounded cheeks + ears
  px(8, 5, 8, 6, skinMid); // face fill
  px(7, 6, 10, 4, skinMid); // cheeks
  // Directional 3-tone face shading
  px(8, 5, 5, 2, skinHi); // top-left forehead highlight
  px(7, 7, 1, 2, skinHi); // left ear
  px(16, 7, 1, 2, skinDark); // right ear shadow
  px(14, 6, 2, 4, skinDark); // right cheek shadow
  px(9, 10, 6, 1, skinDark); // chin shadow

  // 6. Hair & Headgear (with 3D highlights & shadows)
  if (isThermosUncle) {
    // Shiny bald dome + fluffy grey side temples + mustache
    px(8, 4, 8, 2, '#FDE68A');
    px(9, 4, 3, 1, '#FFFFFF'); // bald dome specular shine
    px(6, 6, 2, 3, '#94A3B8'); // left grey tuft
    px(16, 6, 2, 3, '#64748B'); // right grey tuft
    px(10, 9, 4, 1, '#64748B'); // mustache
  } else if (isSunglassesKid) {
    // Backwards red cap + long visor sticking right + chunky wrap-around shades
    px(7, 3, 10, 3, '#DC2626');
    px(8, 3, 6, 1, '#FCA5A5'); // cap crown highlight
    px(16, 4, 4, 2, '#991B1B'); // backwards visor
    px(7, 7, 10, 2, '#0F172A'); // wrap-around shades
    const glareShift = Math.sin(clockTime * 6) > 0 ? 1 : 0;
    px(8 + glareShift, 7, 2, 1, '#38BDF8');
    px(13, 7, 2, 1, '#E0F2FE');
  } else if (isCouple) {
    // Cute pastel pink beret & hair bow + rosy cheeks
    px(7, 3, 10, 3, '#FB7185');
    px(9, 2, 6, 1, '#FFE4E6');
    px(15, 3, 2, 2, '#F43F5E');
    px(8, 9, 2, 1, '#FB7185'); // left blush
    px(14, 9, 2, 1, '#FB7185'); // right blush
  } else if (passenger.profession === 'inspector') {
    // Tall peaked navy cap with gold badge & black visor
    px(6, 2, 12, 3, '#1E3A8A');
    px(8, 2, 8, 1, '#60A5FA');
    px(11, 3, 2, 1, '#FACC15'); // gold cap emblem
    px(7, 5, 10, 1, '#0F172A'); // glossy visor
  } else if (passenger.profession === 'nurse') {
    // Crisp white nurse cap with bright red cross
    px(7, 2, 10, 3, '#FFFFFF');
    px(8, 2, 8, 1, '#E2E8F0');
    px(11, 2, 2, 3, '#EF4444');
    px(10, 3, 4, 1, '#EF4444');
  } else if (passenger.profession === 'delivery') {
    // Rounded sky-blue helmet + visor highlight
    px(6, 2, 12, 4, '#0284C7');
    px(8, 2, 6, 2, '#7DD3FC'); // helmet specular
    px(7, 5, 10, 1, '#0F172A');
  } else if (passenger.profession === 'tourist') {
    // Wide-brim straw sunhat with teal ribbon
    px(8, 2, 8, 2, '#FDE68A');
    px(4, 4, 16, 2, '#F59E0B');
    px(7, 4, 10, 1, '#14B8A6'); // teal hat band
  } else if (passenger.profession === 'runner') {
    // Hair + bright red sweatband
    px(7, 3, 10, 2, '#1E293B');
    px(7, 5, 10, 1, '#EF4444');
    px(8, 5, 4, 1, '#FCA5A5');
  } else if (passenger.profession === 'coder') {
    // Dark hair + cyan over-ear headphones
    px(7, 3, 10, 3, '#1E293B');
    px(5, 6, 2, 4, '#0284C7'); // left earcup
    px(17, 6, 2, 4, '#0284C7'); // right earcup
    px(8, 2, 8, 1, '#38BDF8'); // headband
  } else if (passenger.profession === 'elder') {
    // Fluffy silver-white hair
    px(6, 3, 12, 3, '#E2E8F0');
    px(8, 3, 6, 1, '#FFFFFF');
    px(6, 5, 2, 3, '#CBD5E1');
    px(16, 5, 2, 3, '#94A3B8');
  } else {
    const hatCol = isHogger ? '#0F172A' : prof.hatHex;
    px(7, 3, 10, 3, hatCol);
    px(8, 3, 6, 1, shadeHex(hatCol, 34));
    if (passenger.profession === 'courier') {
      px(6, 5, 12, 1, '#0284C7'); // visor
    }
  }

  // 7. Eyes, Glasses & Expressions
  if (!isSunglassesKid) {
    // Dark crisp eyes with white sclera highlight dot
    px(9, 7, 2, 2, outline);
    px(13, 7, 2, 2, outline);
    px(9, 7, 1, 1, '#FFFFFF');
    px(13, 7, 1, 1, '#FFFFFF');

    if (isHogger) {
      // Angry scowling V-brows & frown
      px(8, 6, 3, 1, '#7F1D1D');
      px(13, 6, 3, 1, '#7F1D1D');
      px(10, 10, 4, 1, '#7F1D1D');
    } else if (isStudent) {
      // Nerd glasses with lens sheen
      px(8, 7, 4, 2, '#1E293B');
      px(12, 7, 4, 2, '#1E293B');
      px(11, 7, 2, 1, '#1E293B');
      px(9, 7, 1, 1, '#BAE6FD');
      px(13, 7, 1, 1, '#BAE6FD');
    } else if (passenger.profession === 'commuter') {
      // Dark eye bags
      px(9, 9, 2, 1, '#64748B');
      px(13, 9, 2, 1, '#64748B');
    }
  }

  // 8. Overlays: VIP Crown, Couple Floating Heart, Umbrella, Cutter Badge, Ice Freeze
  if (isVip && !passenger.umbrellaHidden) {
    // 3D Shaded gold crown with ruby jewel
    px(7, 1, 10, 3, outline);
    px(8, 0, 2, 2, '#FACC15');
    px(11, 0, 2, 3, '#FEF08A');
    px(14, 0, 2, 2, '#FACC15');
    px(8, 2, 8, 2, '#F59E0B');
    px(11, 2, 2, 1, '#EF4444'); // ruby gem
  }

  if (isCouple && !isVip && !passenger.umbrellaHidden) {
    const heartBob = Math.sin(clockTime * 5) * 0.6;
    px(9, 0 + heartBob, 2, 1, '#EF4444');
    px(13, 0 + heartBob, 2, 1, '#EF4444');
    px(8, 1 + heartBob, 8, 1, '#EF4444');
    px(9, 2 + heartBob, 6, 1, '#F43F5E');
    px(11, 3 + heartBob, 2, 1, '#FB7185');
    px(9, 1 + heartBob, 1, 1, '#FFE4E6'); // heart shine
  }

  if (passenger.umbrellaHidden) {
    // 3D Domed ribbed dark-slate umbrella canopy + curved wooden handle
    px(5, 0, 14, 2, '#1E293B');
    px(3, 1, 18, 3, '#0F172A');
    px(2, 3, 20, 2, '#334155');
    px(5, 1, 6, 2, '#475569'); // dome highlight
    px(11, 5, 2, 7, '#64748B'); // shaft
    px(12, 11, 2, 2, '#92400E'); // curved J-handle
  }

  if (isCutter) {
    const bob = Math.sin(clockTime * 9) * 0.6;
    px(0, 0 + bob, 7, 7, '#DC2626');
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(0 * s), Math.round((0 + bob) * s), Math.round(7 * s), Math.round(7 * s));
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(Math.max(7, Math.round(5.5 * s)), 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('挤', Math.round(3.5 * s), Math.round((3.8 + bob) * s));
  }

  if ((passenger.frozenClicksLeft ?? 0) > 0) {
    ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
    ctx.fillRect(Math.round(2 * s), Math.round(9 * s), Math.round(20 * s), Math.round(14 * s));
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(Math.round(2 * s), Math.round(9 * s), Math.round(20 * s), Math.round(14 * s));
  }

  ctx.restore();
}

export function drawPixelTrainSidePreview(
  ctx: CanvasRenderingContext2D,
  modelId: TrainModelId,
  equippedDecorations: Partial<Record<TrainDecorSlot, TrainDecorId>> | undefined,
  x: number,
  y: number,
  width: number,
  clockTime = 0
): void {
  const m = TRAIN_MODELS[modelId] ?? TRAIN_MODELS.classic_blue;
  const h = Math.round(width * 0.46);
  const s = width / 64;

  ctx.save();
  ctx.translate(x, y);

  // Subtle dark rail track beneath train wheels
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, h - 1 * s, 64 * s, 2.5 * s);
  ctx.fillStyle = '#475569';
  ctx.fillRect(2 * s, h - 0.5 * s, 60 * s, 1 * s);

  // 1. Model-specific roof silhouette / pantograph BEFORE body
  if (modelId === 'retro_dawn') {
    // Vintage diamond pantograph + arched roof crown
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.beginPath();
    ctx.moveTo(18 * s, 2 * s);
    ctx.lineTo(22 * s, -3 * s);
    ctx.lineTo(26 * s, 2 * s);
    ctx.moveTo(19 * s, -3 * s);
    ctx.lineTo(25 * s, -3 * s);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(6 * s, 0.5 * s, 50 * s, 3 * s);
  } else if (modelId === 'sakura_tram') {
    // Panoramic skylight glass dome along the roof
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(8 * s, 0.5 * s, 44 * s, 3 * s);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(12 * s, 1 * s, 36 * s, 2 * s);
  }

  // 2. Model-specific body & nose silhouette
  const isAerodynamic =
    modelId === 'ocean_express' || modelId === 'starlight_bullet';
  const noseStart = modelId === 'starlight_bullet' ? 45 * s : 49 * s;
  const noseTipX = modelId === 'starlight_bullet' ? 63 * s : 61 * s;
  const bodyBottom = h - 4 * s;
  const bodyTop = 2.5 * s;

  const grad = ctx.createLinearGradient(0, bodyTop, 0, bodyBottom);
  grad.addColorStop(0, shadeHex(m.bodyBg, 14));
  grad.addColorStop(0.55, m.bodyBg);
  grad.addColorStop(1, shadeHex(m.bodyBg, -28));
  ctx.fillStyle = grad;

  if (isAerodynamic) {
    // Sleek slanted bullet / wedge train hull
    ctx.beginPath();
    ctx.moveTo(3 * s, bodyTop);
    ctx.lineTo(noseStart, bodyTop);
    ctx.quadraticCurveTo(58 * s, bodyTop + 2 * s, noseTipX, bodyBottom - 4 * s);
    ctx.lineTo(noseTipX, bodyBottom);
    ctx.lineTo(3 * s, bodyBottom);
    ctx.closePath();
    ctx.fill();

    // Header band clipped cleanly along nose slope
    ctx.save();
    ctx.clip();
    ctx.fillStyle = m.headerBg;
    ctx.fillRect(3 * s, bodyTop, 60 * s, 5 * s);
    ctx.fillStyle = m.stripeColor;
    ctx.fillRect(3 * s, 14.5 * s, 60 * s, 3 * s);
    ctx.fillStyle = m.cabBg;
    ctx.fillRect(noseStart, bodyTop, 20 * s, bodyBottom - bodyTop);
    ctx.restore();

    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Classic / Retro / Armored rectangular hull with distinct trim
    ctx.fillRect(3 * s, bodyTop, 56 * s, bodyBottom - bodyTop);
    ctx.fillStyle = m.headerBg;
    ctx.fillRect(3 * s, bodyTop, 56 * s, 5 * s);
    ctx.fillStyle = m.stripeColor;
    ctx.fillRect(3 * s, 14.5 * s, 56 * s, 3 * s);
    ctx.fillStyle = m.cabBg;
    ctx.fillRect(49 * s, bodyTop, 10 * s, bodyBottom - bodyTop);
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(3 * s, bodyTop, 56 * s, bodyBottom - bodyTop);
  }

  // 3. Model-specific signature windows, liveries & headlights
  if (modelId === 'retro_dawn') {
    // Arched vintage windows + big round protruding brass cyclops headlight
    for (const wx of [8, 19, 30, 40]) {
      ctx.fillStyle = '#78350F';
      ctx.fillRect((wx - 0.5) * s, 8.5 * s, 8 * s, 6.5 * s);
      ctx.fillStyle = m.windowBg;
      ctx.fillRect(wx * s, 9 * s, 7 * s, 5.5 * s);
    }
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(57 * s, 13 * s, 4 * s, 4.5 * s);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(58 * s, 13.8 * s, 2.5 * s, 2.5 * s);
  } else if (modelId === 'sakura_tram') {
    // Large panoramic sightseeing windows + pink floral decals
    for (const wx of [7, 20, 34]) {
      ctx.fillStyle = m.windowBg;
      ctx.fillRect(wx * s, 8 * s, 10 * s, 7 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect((wx + 1) * s, 9 * s, 3 * s, 5 * s);
      ctx.strokeStyle = '#BE185D';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx * s, 8 * s, 10 * s, 7 * s);
    }
    // Painted cherry blossoms on hull
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(11 * s, 18 * s, 3 * s, 3 * s);
    ctx.fillRect(28 * s, 18 * s, 3 * s, 3 * s);
    ctx.fillRect(42 * s, 18 * s, 3 * s, 3 * s);
  } else if (modelId === 'ocean_express') {
    // Continuous ribbon window + white wave crest graphic + cyan LED headlight
    ctx.fillStyle = '#083344';
    ctx.fillRect(7 * s, 8.5 * s, 38 * s, 5 * s);
    ctx.fillStyle = m.windowBg;
    ctx.fillRect(8 * s, 9 * s, 36 * s, 4 * s);
    // Wave crest decals
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(8 * s, 16 * s, 10 * s, 2 * s);
    ctx.fillRect(22 * s, 15 * s, 12 * s, 2 * s);
    ctx.fillRect(38 * s, 16 * s, 8 * s, 2 * s);
    ctx.fillStyle = '#67E8F9';
    ctx.fillRect(57 * s, 16 * s, 4 * s, 2.5 * s);
  } else if (modelId === 'midnight_gold') {
    // Armored bevel plates + gold rivets + bright searchlight beam
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(6 * s, 18 * s, 40 * s, 2 * s);
    ctx.fillRect(49 * s, 7 * s, 2 * s, 13 * s);
    for (const wx of [9, 21, 34]) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(wx * s, 9 * s, 8 * s, 4.5 * s);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect((wx + 1) * s, 10 * s, 6 * s, 2 * s);
    }
    // Searchlight cone beam
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath();
    ctx.moveTo(59 * s, 15 * s);
    ctx.lineTo(64 * s, 12 * s);
    ctx.lineTo(64 * s, 21 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(57 * s, 14 * s, 3.5 * s, 3.5 * s);
  } else if (modelId === 'neon_night') {
    // Cyberpunk visor + pulsing neon cyan/magenta underglow rail
    const pulse = Math.sin(clockTime * 5) > 0;
    ctx.fillStyle = pulse ? '#22D3EE' : '#F472B6';
    ctx.fillRect(5 * s, bodyBottom - 1.5 * s, 52 * s, 2 * s);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
    ctx.fillRect(4 * s, bodyBottom, 54 * s, 3 * s);
    // Glowing neon windows
    for (const wx of [8, 20, 33]) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(wx * s, 8.5 * s, 9 * s, 5 * s);
      ctx.fillStyle = pulse ? '#67E8F9' : '#E879F9';
      ctx.fillRect((wx + 1) * s, 9.5 * s, 7 * s, 3 * s);
    }
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(57 * s, 15 * s, 3.5 * s, 3 * s);
  } else if (modelId === 'starlight_bullet') {
    // Long streamlined cockpit + golden star-trail streak across side
    ctx.fillStyle = '#DBEAFE';
    ctx.fillRect(49 * s, 7.5 * s, 8 * s, 5 * s);
    for (const wx of [7, 17, 27, 37]) {
      ctx.fillStyle = m.windowBg;
      ctx.fillRect(wx * s, 9 * s, 7 * s, 4 * s);
    }
    // Twinkling star decals along cosmic hull
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(10 * s, 17 * s, 2 * s, 2 * s);
    ctx.fillRect(22 * s, 18 * s, 2 * s, 2 * s);
    ctx.fillRect(35 * s, 16.5 * s, 2.5 * s, 2.5 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(59 * s, 16.5 * s, 4 * s, 2.5 * s);
  } else {
    // Classic Blue metro car: crisp windows + center sliding doors + warm headlight
    ctx.fillStyle = m.windowBg;
    ctx.fillRect(8 * s, 9 * s, 9 * s, 5 * s);
    ctx.fillRect(21 * s, 8 * s, 11 * s, 12 * s);
    ctx.fillRect(35 * s, 9 * s, 10 * s, 5 * s);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(26.5 * s, 8 * s);
    ctx.lineTo(26.5 * s, 20 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(9 * s, 10 * s, 3 * s, 2 * s);
    ctx.fillRect(22 * s, 9.5 * s, 3 * s, 3 * s);
    ctx.fillRect(36 * s, 10 * s, 3 * s, 2 * s);
    ctx.fillStyle = m.windowBg;
    ctx.fillRect(51 * s, 7.5 * s, 6 * s, 5.5 * s);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(57 * s, 15 * s, 3 * s, 3 * s);
  }

  // 4. Bogies & Wheels
  ctx.fillStyle = '#14161C';
  ctx.fillRect(10 * s, bodyBottom, 11 * s, 3.5 * s);
  ctx.fillRect(39 * s, bodyBottom, 11 * s, 3.5 * s);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(12 * s, bodyBottom + 1 * s, 3 * s, 2 * s);
  ctx.fillRect(16 * s, bodyBottom + 1 * s, 3 * s, 2 * s);
  ctx.fillRect(41 * s, bodyBottom + 1 * s, 3 * s, 2 * s);
  ctx.fillRect(45 * s, bodyBottom + 1 * s, 3 * s, 2 * s);

  // 5. Prominent Equipped Decorations (Roof / Side / Front)
  const roof = equippedDecorations?.roof;
  if (roof) {
    drawPixelDecorPreview(ctx, roof, 28 * s, -2 * s, Math.max(12, 13 * s));
    if (roof === 'roof_lantern') {
      drawPixelDecorPreview(ctx, roof, 44 * s, -2 * s, Math.max(11, 11 * s));
    }
    if (roof === 'roof_beacon' && Math.sin(clockTime * 9) > 0) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
      ctx.beginPath();
      ctx.arc(28 * s, -2 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const side = equippedDecorations?.side;
  if (side === 'side_neon') {
    const pulse = Math.sin(clockTime * 6) > 0;
    ctx.fillStyle = pulse ? '#22D3EE' : '#A855F7';
    ctx.fillRect(5 * s, bodyBottom - 2 * s, 50 * s, 2.5 * s);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.fillRect(5 * s, bodyBottom, 50 * s, 2.5 * s);
  } else if (side === 'side_cherry') {
    drawPixelDecorPreview(ctx, 'side_cherry', 14 * s, 18.5 * s, Math.max(8, 9 * s));
    drawPixelDecorPreview(ctx, 'side_cherry', 29 * s, 18.5 * s, Math.max(8, 9 * s));
    drawPixelDecorPreview(ctx, 'side_cherry', 44 * s, 18.5 * s, Math.max(8, 9 * s));
  } else if (side === 'side_banner') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(6 * s, 17.5 * s, 44 * s, 3.5 * s);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(6 * s, 18.3 * s, 44 * s, 2 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(26 * s, 17.5 * s, 4 * s, 3.5 * s);
  }

  const front = equippedDecorations?.front;
  if (front) {
    drawPixelDecorPreview(
      ctx,
      front,
      (isAerodynamic ? 56 : 55) * s,
      15.5 * s,
      Math.max(11, 12 * s)
    );
  }

  ctx.restore();
}

export function drawPixelMedal(
  ctx: CanvasRenderingContext2D,
  tier: MedalTier,
  accentHex: string,
  cx: number,
  cy: number,
  size: number
): void {
  const s = size / 16;
  const bodyColor = tier === 'gold' ? '#FBBF24' : tier === 'silver' ? '#CBD5E1' : '#334155';
  const rimColor = tier === 'gold' ? '#B45309' : tier === 'silver' ? '#64748B' : '#1E293B';
  const coreColor = tier === 'gold' ? '#FEF08A' : tier === 'silver' ? accentHex : '#475569';
  const ribbonLeft = tier === 'locked' ? '#334155' : '#DC2626';
  const ribbonRight = tier === 'locked' ? '#475569' : '#2563EB';

  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const px = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  };
  px(4, 1, 3, 4, ribbonLeft);
  px(9, 1, 3, 4, ribbonRight);
  px(6, 2, 4, 3, '#14161C');
  px(7, 1, 2, 4, '#F8FAFC');
  px(4, 5, 8, 10, '#14161C');
  px(3, 6, 10, 8, '#14161C');
  px(4, 6, 8, 8, rimColor);
  px(5, 7, 6, 6, bodyColor);
  px(7, 8, 2, 4, coreColor);
  px(6, 9, 4, 2, coreColor);
  ctx.restore();
}
