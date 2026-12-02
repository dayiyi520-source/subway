import React from 'react';
import { TRAIN_MODELS } from '../data/cosmetics';
import { DESTINATIONS, PROFESSIONS } from '../data/destinations';
import {
  DestinationId,
  Passenger,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
} from '../types/game';
import { getPassengerSeatCost, getUsedSeats } from '../utils/solver';

interface DestinationIconProps {
  destination: DestinationId;
  size?: number;
}

/**
 * 16x16 high-contrast pixel-art destination icons with dark outlines & accent details
 * matching each station's shapeLabel:
 * - park: 红苹果 (Apple with green leaf & stem)
 * - beach: 蓝海浪 (Curling ocean wave with white crest)
 * - campus: 绿松树 (3-tier pine tree with wooden trunk)
 * - nightmarket: 紫星星 (5-point golden star with bright core)
 * - techpark: 橙齿轮 (8-tooth cogwheel with dark axle hole)
 */
export const DestinationPixelIcon: React.FC<DestinationIconProps> = ({
  destination,
  size = 16,
}) => {
  switch (destination) {
    case 'park':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          {/* Stem & vivid green leaf */}
          <rect x="7" y="1" width="2" height="3" fill="#451A03" />
          <rect x="9" y="1" width="3" height="2" fill="#4ADE80" />
          <rect x="10" y="3" width="2" height="1" fill="#16A34A" />
          {/* Dark outline behind apple body */}
          <rect x="3" y="3" width="4" height="1" fill="#4C0519" />
          <rect x="9" y="3" width="4" height="1" fill="#4C0519" />
          <rect x="2" y="4" width="12" height="7" fill="#4C0519" />
          <rect x="3" y="11" width="10" height="3" fill="#4C0519" />
          <rect x="4" y="14" width="3" height="1" fill="#4C0519" />
          <rect x="9" y="14" width="3" height="1" fill="#4C0519" />
          {/* Crisp cream-white apple silhouette */}
          <rect x="4" y="4" width="3" height="1" fill="#FFFFFF" />
          <rect x="9" y="4" width="3" height="1" fill="#FFFFFF" />
          <rect x="3" y="5" width="10" height="6" fill="#FFFFFF" />
          <rect x="4" y="11" width="8" height="2" fill="#FFE4E6" />
          <rect x="5" y="13" width="2" height="1" fill="#FFE4E6" />
          <rect x="9" y="13" width="2" height="1" fill="#FFE4E6" />
          {/* Gloss highlight & stem notch */}
          <rect x="7" y="4" width="2" height="1" fill="#9F1239" />
          <rect x="4" y="6" width="1" height="3" fill="#FECDD3" />
          <rect x="5" y="6" width="1" height="1" fill="#FFFFFF" />
        </svg>
      );

    case 'beach':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          {/* Deep navy wave outline / curl shadow */}
          <rect x="5" y="1" width="6" height="2" fill="#082F49" />
          <rect x="3" y="3" width="10" height="2" fill="#082F49" />
          <rect x="2" y="5" width="5" height="4" fill="#082F49" />
          <rect x="10" y="4" width="3" height="3" fill="#082F49" />
          <rect x="1" y="9" width="14" height="5" fill="#082F49" />
          {/* White curling crest foam */}
          <rect x="5" y="2" width="6" height="1" fill="#FFFFFF" />
          <rect x="4" y="3" width="8" height="1" fill="#FFFFFF" />
          <rect x="10" y="4" width="2" height="2" fill="#FFFFFF" />
          <rect x="9" y="5" width="1" height="1" fill="#E0F2FE" />
          {/* Sweeping cyan wave body */}
          <rect x="3" y="4" width="5" height="2" fill="#E0F2FE" />
          <rect x="3" y="6" width="3" height="3" fill="#BAE6FD" />
          <rect x="2" y="9" width="12" height="2" fill="#E0F2FE" />
          <rect x="2" y="11" width="12" height="1" fill="#7DD3FC" />
          {/* Crisp white sea-foam baseline */}
          <rect x="1" y="13" width="14" height="1" fill="#FFFFFF" />
          <rect x="2" y="12" width="3" height="1" fill="#FFFFFF" />
          <rect x="8" y="12" width="4" height="1" fill="#FFFFFF" />
        </svg>
      );

    case 'campus':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          {/* Dark pine outline */}
          <rect x="7" y="0" width="2" height="2" fill="#052E16" />
          <rect x="5" y="2" width="6" height="3" fill="#052E16" />
          <rect x="3" y="5" width="10" height="4" fill="#052E16" />
          <rect x="1" y="9" width="14" height="4" fill="#052E16" />
          <rect x="6" y="12" width="4" height="4" fill="#451A03" />
          {/* Tier 1 (Top pointed crown) */}
          <rect x="7" y="1" width="2" height="1" fill="#FFFFFF" />
          <rect x="6" y="2" width="4" height="2" fill="#FFFFFF" />
          <rect x="5" y="4" width="6" height="1" fill="#DCFCE7" />
          {/* Tier 2 (Middle pine boughs) */}
          <rect x="5" y="5" width="6" height="1" fill="#FFFFFF" />
          <rect x="4" y="6" width="8" height="2" fill="#FFFFFF" />
          <rect x="3" y="8" width="10" height="1" fill="#BBF7D0" />
          {/* Tier 3 (Wide bottom boughs) */}
          <rect x="3" y="9" width="10" height="1" fill="#FFFFFF" />
          <rect x="2" y="10" width="12" height="2" fill="#FFFFFF" />
          <rect x="2" y="11" width="12" height="1" fill="#86EFAC" />
          {/* Wooden tree trunk */}
          <rect x="7" y="12" width="2" height="3" fill="#92400E" />
          <rect x="7" y="12" width="1" height="3" fill="#FDE68A" />
        </svg>
      );

    case 'nightmarket':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          {/* Dark violet outline around 5-point star */}
          <rect x="6" y="0" width="4" height="4" fill="#2E1065" />
          <rect x="0" y="4" width="16" height="4" fill="#2E1065" />
          <rect x="3" y="8" width="10" height="3" fill="#2E1065" />
          <rect x="2" y="11" width="5" height="4" fill="#2E1065" />
          <rect x="9" y="11" width="5" height="4" fill="#2E1065" />
          {/* Vivid gold 5-pointed star */}
          <rect x="7" y="1" width="2" height="3" fill="#FDE047" />
          <rect x="1" y="5" width="14" height="1" fill="#FEF08A" />
          <rect x="2" y="6" width="12" height="2" fill="#FACC15" />
          <rect x="4" y="8" width="8" height="2" fill="#FACC15" />
          <rect x="4" y="10" width="3" height="2" fill="#FACC15" />
          <rect x="3" y="12" width="2" height="2" fill="#EAB308" />
          <rect x="9" y="10" width="3" height="2" fill="#FACC15" />
          <rect x="11" y="12" width="2" height="2" fill="#EAB308" />
          {/* Bright white inner sparkle */}
          <rect x="7" y="4" width="2" height="4" fill="#FFFFFF" />
          <rect x="6" y="5" width="4" height="2" fill="#FFFFFF" />
        </svg>
      );

    case 'techpark':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          {/* Dark amber outline */}
          <rect x="5" y="0" width="6" height="3" fill="#451A03" />
          <rect x="5" y="13" width="6" height="3" fill="#451A03" />
          <rect x="0" y="5" width="3" height="6" fill="#451A03" />
          <rect x="13" y="5" width="3" height="6" fill="#451A03" />
          <rect x="2" y="2" width="12" height="12" fill="#451A03" />
          {/* 8 prominent gear teeth */}
          <rect x="6" y="1" width="4" height="2" fill="#FFFFFF" />
          <rect x="6" y="13" width="4" height="2" fill="#FEF3C7" />
          <rect x="1" y="6" width="2" height="4" fill="#FFFFFF" />
          <rect x="13" y="6" width="2" height="4" fill="#FEF3C7" />
          <rect x="2" y="2" width="3" height="3" fill="#FFFFFF" />
          <rect x="11" y="2" width="3" height="3" fill="#FFFFFF" />
          <rect x="2" y="11" width="3" height="3" fill="#FEF3C7" />
          <rect x="11" y="11" width="3" height="3" fill="#FEF3C7" />
          {/* Gear main ring */}
          <rect x="3" y="3" width="10" height="10" fill="#FFFFFF" />
          <rect x="4" y="4" width="8" height="8" fill="#FEF3C7" />
          {/* Deep hollow axle hole */}
          <rect x="6" y="6" width="4" height="4" fill="#451A03" />
          <rect x="7" y="7" width="2" height="2" fill="#B45309" />
        </svg>
      );
  }
};

interface DestinationBadgeProps {
  passenger: Passenger;
  compact?: boolean;
}

export const OverheadDestinationBadge: React.FC<DestinationBadgeProps> = ({
  passenger,
  compact = false,
}) => {
  if (passenger.role === 'hogger' || !passenger.destination) {
    return (
      <div
        className="flex items-center justify-center px-1.5 h-[22px] rounded-sm bg-slate-900 border-2 border-amber-400 text-amber-300 font-extrabold text-[9.5px] leading-none shadow-[0_2px_0_#14161c] whitespace-nowrap"
        title="赖座者：上车后占座不参与消除，可用【请下车】移除"
      >
        赖座
      </div>
    );
  }

  if (passenger.umbrellaHidden) {
    return (
      <div
        className="w-[26px] h-[26px] rounded-sm bg-slate-700 border-2 border-[#14161c] ring-1 ring-inset ring-slate-400/50 flex items-center justify-center text-white font-extrabold text-xs shadow-[0_2px_0_#14161c]"
        title="雨伞遮挡：走到队首或使用提示后显现目的地"
      >
        ?
      </div>
    );
  }

  const meta = DESTINATIONS[passenger.destination];
  const isFrozen = (passenger.frozenClicksLeft ?? 0) > 0;

  return (
    <div
      className={`flex items-center justify-center gap-1 rounded-sm border-2 ${
        isFrozen
          ? 'border-cyan-200 ring-2 ring-cyan-400/90'
          : 'border-[#14161c] ring-1 ring-inset ring-white/40'
      } shadow-[0_2px_0_#14161c] ${meta.bgClass} ${meta.textClass} ${
        compact ? 'w-[26px] h-[26px]' : 'h-[23px] px-1.5'
      }`}
      title={`${meta.name}（${meta.shapeLabel}）${isFrozen ? ' · 车票冻结中' : ''}`}
    >
      <DestinationPixelIcon destination={passenger.destination} size={compact ? 18 : 15} />
      {!compact && (
        <span className="text-[10px] font-extrabold leading-none tracking-tight whitespace-nowrap drop-shadow-[0_1px_0_rgba(0,0,0,0.45)]">
          {meta.shortName}
        </span>
      )}
    </div>
  );
};

interface ProfessionRoleBadgeProps {
  profession: Passenger['profession'];
  isVip?: boolean;
  role?: Passenger['role'];
  seatCost?: 1 | 2;
  umbrellaHidden?: boolean;
}

const RANK_BADGE_THEMES: Record<
  'vip' | 'inspector' | 'doctor' | 'nurse' | 'courier' | 'pupil' | 'student' | 'hogger',
  {
    rank: string;
    rankBg: string;
    rankText: string;
    badgeBg: string;
    badgeText: string;
    label: string;
    tooltip: string;
  }
> = {
  vip: {
    rank: 'S',
    rankBg: 'bg-[#DC2626]',
    rankText: 'text-[#FEF08A]',
    badgeBg: 'bg-amber-300',
    badgeText: 'text-slate-950',
    label: '★VIP',
    tooltip: 'S级重要人物：在站台定时变换目的地，上车后锁定，必须上车否则失败！',
  },
  inspector: {
    rank: 'S',
    rankBg: 'bg-[#1D4ED8]',
    rankText: 'text-[#FEF08A]',
    badgeBg: 'bg-sky-300',
    badgeText: 'text-slate-950',
    label: '督察',
    tooltip: 'S级调度督察：上车立刻延长停靠时间 +4 秒！',
  },
  doctor: {
    rank: 'S',
    rankBg: 'bg-[#BE185D]',
    rankText: 'text-white',
    badgeBg: 'bg-rose-200',
    badgeText: 'text-slate-950',
    label: '孕妇',
    tooltip: '孕妇乘客：车厢紧迫时触发 +1 临时加座（不延长停靠时间）！',
  },
  hogger: {
    rank: '!',
    rankBg: 'bg-[#991B1B]',
    rankText: 'text-[#FECACA]',
    badgeBg: 'bg-slate-800',
    badgeText: 'text-rose-300',
    label: '霸座',
    tooltip: '赖座者：上车后占座不参与消除，需用【请下车】移除',
  },
  nurse: {
    rank: 'A+',
    rankBg: 'bg-[#059669]',
    rankText: 'text-white',
    badgeBg: 'bg-[#14B8A6]',
    badgeText: 'text-slate-950',
    label: '护士',
    tooltip: 'A+级护士：车厢紧迫时触发 +10秒 与 1 个临时加座',
  },
  courier: {
    rank: 'A',
    rankBg: 'bg-[#EA580C]',
    rankText: 'text-[#FFFBEB]',
    badgeBg: 'bg-[#F59E0B]',
    badgeText: 'text-slate-950',
    label: '快递',
    tooltip: 'A级快递员：同列连续上车奖励 +5 票根 +2秒',
  },
  pupil: {
    rank: 'A',
    rankBg: 'bg-[#CA8A04]',
    rankText: 'text-[#FEF9C3]',
    badgeBg: 'bg-yellow-300',
    badgeText: 'text-slate-950',
    label: '手拉手',
    tooltip: '小学生：与身后同伴手拉手一起上车（需 2 个空位）',
  },
  student: {
    rank: 'B',
    rankBg: 'bg-[#2563EB]',
    rankText: 'text-white',
    badgeBg: 'bg-sky-200',
    badgeText: 'text-slate-950',
    label: '占2座',
    tooltip: '背包学生：双肩大背包占用车厢 2 个座位',
  },
};

export const ProfessionRoleBadge: React.FC<ProfessionRoleBadgeProps> = ({
  profession,
  isVip,
  role,
  seatCost,
  umbrellaHidden,
}) => {
  if (umbrellaHidden) return null;

  const key: keyof typeof RANK_BADGE_THEMES | null = isVip
    ? 'vip'
    : role === 'hogger'
      ? 'hogger'
      : profession === 'inspector'
        ? 'inspector'
        : profession === 'doctor'
          ? 'doctor'
          : profession === 'nurse'
            ? 'nurse'
            : profession === 'courier'
              ? 'courier'
              : profession === 'pupil'
                ? 'pupil'
                : profession === 'student' && seatCost === 2
                  ? 'student'
                  : null;

  if (!key) return null;

  const theme = RANK_BADGE_THEMES[key];

  return (
    <span
      className="inline-flex items-stretch rounded-xs border border-[#14161c] shadow-[0_1px_0_#14161c] overflow-hidden select-none leading-none"
      title={theme.tooltip}
    >
      <span
        className={`px-1 py-[1.5px] ${theme.rankBg} ${theme.rankText} text-[7.5px] font-extrabold font-mono-num flex items-center justify-center border-r border-[#14161c]`}
      >
        {theme.rank}
      </span>
      <span
        className={`inline-flex items-center gap-0.5 px-1 py-[1.5px] ${theme.badgeBg} ${theme.badgeText} text-[8.5px] font-extrabold whitespace-nowrap`}
      >
        {key === 'courier' && (
          <svg width="7" height="7" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="1" y="2" width="6" height="5" fill="#78350F" />
            <rect x="2" y="3" width="4" height="1" fill="#FDE68A" />
          </svg>
        )}
        {key === 'nurse' && (
          <svg width="7" height="7" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="1" y="1" width="6" height="6" fill="#FFFFFF" />
            <rect x="3" y="2" width="2" height="4" fill="#DC2626" />
            <rect x="2" y="3" width="4" height="2" fill="#DC2626" />
          </svg>
        )}
        {key === 'doctor' && (
          <svg width="7" height="7" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="1" y="2" width="2" height="2" fill="#E11D48" />
            <rect x="5" y="2" width="2" height="2" fill="#E11D48" />
            <rect x="1" y="3" width="6" height="2" fill="#E11D48" />
            <rect x="2" y="5" width="4" height="1" fill="#E11D48" />
            <rect x="3" y="6" width="2" height="1" fill="#E11D48" />
          </svg>
        )}
        <span>{theme.label}</span>
      </span>
    </span>
  );
};

interface PassengerAvatarProps {
  passenger: Passenger;
  size?: number;
}

/**
 * 20x20 Chibi Pixel-Art Passenger Sprites with full #14161c 1px dark outlines,
 * shaded outfits, expressive faces, and distinct silhouette props.
 */
export const PassengerPixelAvatar: React.FC<PassengerAvatarProps> = ({
  passenger,
  size = 40,
}) => {
  const prof = PROFESSIONS[passenger.profession];
  const isCutter = passenger.role === 'cutter';
  const isHogger = passenger.role === 'hogger';
  const isVip = Boolean(passenger.isVip);

  // Raincoat commuter holding dark umbrella when umbrellaHidden
  if (passenger.umbrellaHidden) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        shapeRendering="crispEdges"
        className="select-none shrink-0"
        aria-label="打伞的乘客"
      >
        {/* Umbrella Ferrule & Dark Domed Canopy */}
        <rect x="9" y="0" width="2" height="2" fill="#14161c" />
        <rect x="5" y="2" width="10" height="1" fill="#14161c" />
        <rect x="3" y="3" width="14" height="2" fill="#14161c" />
        <rect x="1" y="5" width="18" height="3" fill="#14161c" />
        <rect x="5" y="3" width="10" height="1" fill="#475569" />
        <rect x="3" y="4" width="14" height="2" fill="#64748B" />
        <rect x="2" y="6" width="16" height="1" fill="#334155" />
        {/* Canopy ribs & rain sheen */}
        <rect x="5" y="4" width="2" height="1" fill="#94A3B8" />
        <rect x="9" y="3" width="2" height="3" fill="#94A3B8" />
        {/* Shadowed face & collar */}
        <rect x="6" y="8" width="8" height="3" fill="#14161c" />
        <rect x="7" y="8" width="6" height="2" fill="#94A3B8" />
        <rect x="9" y="8" width="2" height="2" fill="#1E293B" />
        {/* Raincoat body */}
        <rect x="5" y="11" width="10" height="6" fill="#14161c" />
        <rect x="6" y="11" width="8" height="5" fill="#CBD5E1" />
        <rect x="9" y="11" width="2" height="5" fill="#475569" />
        <rect x="7" y="12" width="1" height="3" fill="#E2E8F0" />
        {/* Rain boots */}
        <rect x="6" y="17" width="3" height="2" fill="#14161c" />
        <rect x="11" y="17" width="3" height="2" fill="#14161c" />
        <rect x="7" y="17" width="2" height="1" fill="#F59E0B" />
        <rect x="11" y="17" width="2" height="1" fill="#F59E0B" />
      </svg>
    );
  }

  const shirtColor = isVip ? '#991B1B' : isHogger ? '#475569' : prof.shirtHex;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      className="select-none shrink-0"
      aria-label={`${isVip ? '重要人物·' : ''}${prof.name}${isCutter ? '（插队者）' : isHogger ? '（赖座者）' : ''}`}
    >
      {/* === 1. SILHOUETTE DARK OUTLINE FRAME === */}
      {/* Head / Hat outer frame */}
      <rect x="5" y="2" width="10" height="9" fill="#14161c" />
      <rect x="4" y="4" width="12" height="6" fill="#14161c" />
      {/* Torso + Arms outline */}
      <rect x="4" y="10" width="12" height="6" fill="#14161c" />
      <rect x="3" y="11" width="14" height="4" fill="#14161c" />
      {/* Legs / Shoes outline */}
      <rect x="5" y="16" width="4" height="3" fill="#14161c" />
      <rect x="11" y="16" width="4" height="3" fill="#14161c" />

      {/* === 2. HAT / CROWN / HAIR === */}
      {isVip ? (
        <>
          <rect x="5" y="0" width="2" height="3" fill="#14161c" />
          <rect x="9" y="0" width="2" height="3" fill="#14161c" />
          <rect x="13" y="0" width="2" height="3" fill="#14161c" />
          <rect x="5" y="1" width="2" height="2" fill="#FACC15" />
          <rect x="9" y="0" width="2" height="3" fill="#FEF08A" />
          <rect x="13" y="1" width="2" height="2" fill="#FACC15" />
          <rect x="6" y="2" width="8" height="2" fill="#CA8A04" />
          <rect x="9" y="2" width="2" height="1" fill="#EF4444" />
          <rect x="5" y="4" width="10" height="1" fill="#1E293B" />
        </>
      ) : isCutter ? (
        <>
          {/* Spiky dark hair + vivid red bandana with trailing knot */}
          <rect x="6" y="2" width="8" height="2" fill="#0F172A" />
          <rect x="5" y="3" width="10" height="2" fill="#DC2626" />
          <rect x="15" y="3" width="3" height="2" fill="#14161c" />
          <rect x="15" y="3" width="2" height="1" fill="#EF4444" />
          <rect x="16" y="4" width="2" height="1" fill="#B91C1C" />
        </>
      ) : passenger.profession === 'inspector' ? (
        <>
          {/* Metro Peaked Cap with gold emblem */}
          <rect x="4" y="1" width="12" height="3" fill="#14161c" />
          <rect x="5" y="1" width="10" height="2" fill="#1E3A8A" />
          <rect x="9" y="1" width="2" height="2" fill="#FACC15" />
          <rect x="4" y="3" width="12" height="1" fill="#F59E0B" />
          <rect x="5" y="4" width="10" height="1" fill="#0F172A" />
        </>
      ) : passenger.profession === 'doctor' ? (
        <>
          {/* Pregnant passenger: warm long dark hair with pink headband */}
          <rect x="5" y="2" width="10" height="3" fill="#27272A" />
          <rect x="4" y="4" width="2" height="6" fill="#27272A" />
          <rect x="14" y="4" width="2" height="6" fill="#27272A" />
          <rect x="6" y="3" width="8" height="1" fill="#F472B6" />
        </>
      ) : passenger.profession === 'nurse' ? (
        <>
          {/* Crisp white nurse cap with teal/red cross */}
          <rect x="6" y="0" width="8" height="3" fill="#14161c" />
          <rect x="7" y="1" width="6" height="2" fill="#FFFFFF" />
          <rect x="9" y="1" width="2" height="2" fill="#0D9488" />
          <rect x="8" y="2" width="4" height="1" fill="#0D9488" />
          <rect x="5" y="3" width="10" height="2" fill="#334155" />
        </>
      ) : passenger.profession === 'courier' ? (
        <>
          {/* Orange courier cap with visor */}
          <rect x="5" y="2" width="10" height="2" fill="#F59E0B" />
          <rect x="8" y="2" width="4" height="1" fill="#FEF08A" />
          <rect x="4" y="4" width="12" height="1" fill="#B45309" />
        </>
      ) : passenger.profession === 'pupil' ? (
        <>
          {/* Bright Yellow Safety Cap */}
          <rect x="5" y="2" width="10" height="2" fill="#FACC15" />
          <rect x="4" y="4" width="12" height="1" fill="#EAB308" />
          <rect x="9" y="2" width="2" height="1" fill="#FFFFFF" />
        </>
      ) : passenger.profession === 'student' ? (
        <>
          {/* Blue baseball cap */}
          <rect x="5" y="2" width="10" height="2" fill="#2563EB" />
          <rect x="4" y="4" width="11" height="1" fill="#1E40AF" />
          <rect x="14" y="4" width="3" height="1" fill="#14161c" />
          <rect x="13" y="4" width="3" height="1" fill="#3B82F6" />
        </>
      ) : passenger.profession === 'delivery' ? (
        <>
          {/* Sky-blue scooter helmet with yellow stripe & cute ears */}
          <rect x="4" y="1" width="12" height="4" fill="#14161c" />
          <rect x="5" y="1" width="2" height="1" fill="#38BDF8" />
          <rect x="13" y="1" width="2" height="1" fill="#38BDF8" />
          <rect x="5" y="2" width="10" height="2" fill="#0EA5E9" />
          <rect x="8" y="2" width="4" height="2" fill="#FDE047" />
          <rect x="5" y="4" width="10" height="1" fill="#0369A1" />
        </>
      ) : passenger.profession === 'elder' ? (
        <>
          {/* Silver-white hair + top bun */}
          <rect x="8" y="0" width="4" height="2" fill="#14161c" />
          <rect x="9" y="1" width="2" height="1" fill="#F8FAFC" />
          <rect x="5" y="2" width="10" height="3" fill="#E2E8F0" />
          <rect x="4" y="4" width="2" height="3" fill="#CBD5E1" />
          <rect x="14" y="4" width="2" height="3" fill="#CBD5E1" />
        </>
      ) : passenger.profession === 'photographer' ? (
        <>
          {/* Dark tilted beret */}
          <rect x="4" y="1" width="11" height="3" fill="#14161c" />
          <rect x="5" y="2" width="9" height="2" fill="#334155" />
          <rect x="3" y="3" width="4" height="1" fill="#475569" />
          <rect x="5" y="4" width="10" height="1" fill="#0F172A" />
        </>
      ) : passenger.profession === 'runner' ? (
        <>
          {/* Spiky hair + vivid red sweatband */}
          <rect x="5" y="2" width="10" height="2" fill="#78350F" />
          <rect x="5" y="4" width="10" height="1" fill="#EF4444" />
          <rect x="8" y="4" width="4" height="1" fill="#FFFFFF" />
        </>
      ) : passenger.profession === 'musician' ? (
        <>
          {/* Indigo knit beanie */}
          <rect x="6" y="1" width="8" height="3" fill="#14161c" />
          <rect x="6" y="2" width="8" height="2" fill="#4338CA" />
          <rect x="5" y="4" width="10" height="1" fill="#312E81" />
        </>
      ) : passenger.profession === 'shopper' ? (
        <>
          {/* Burgundy headscarf / hair */}
          <rect x="5" y="2" width="10" height="3" fill="#9F1239" />
          <rect x="7" y="2" width="6" height="1" fill="#FECDD3" />
          <rect x="4" y="4" width="2" height="4" fill="#881337" />
          <rect x="14" y="4" width="2" height="4" fill="#881337" />
        </>
      ) : passenger.profession === 'coder' ? (
        <>
          {/* Messy dark hair */}
          <rect x="5" y="2" width="10" height="2" fill="#1E293B" />
          <rect x="7" y="1" width="2" height="1" fill="#1E293B" />
          <rect x="11" y="1" width="2" height="1" fill="#1E293B" />
          <rect x="5" y="4" width="10" height="1" fill="#0F172A" />
        </>
      ) : passenger.profession === 'tourist' ? (
        <>
          {/* Wide-brim straw bucket hat with orange ribbon */}
          <rect x="5" y="1" width="10" height="2" fill="#FDE68A" />
          <rect x="5" y="3" width="10" height="1" fill="#F97316" />
          <rect x="2" y="4" width="16" height="1" fill="#14161c" />
          <rect x="3" y="4" width="14" height="1" fill="#FBBF24" />
        </>
      ) : (
        <>
          {/* Commuter neat parted dark hair */}
          <rect x="5" y="2" width="10" height="3" fill="#334155" />
          <rect x="9" y="2" width="1" height="2" fill="#475569" />
        </>
      )}

      {/* === 3. FACE & EXPRESSION === */}
      <rect x="6" y="5" width="8" height="5" fill="#FDE2B8" />
      <rect x="6" y="9" width="8" height="1" fill="#F4C794" />

      {isHogger ? (
        <>
          {/* Cool dark visor sunglasses with cyan glint */}
          <rect x="5" y="6" width="10" height="2" fill="#0F172A" />
          <rect x="6" y="6" width="3" height="1" fill="#38BDF8" />
          <rect x="11" y="6" width="3" height="1" fill="#38BDF8" />
          <rect x="9" y="8" width="2" height="1" fill="#B45309" />
        </>
      ) : isCutter ? (
        <>
          {/* Furrowed angry brows + glare */}
          <rect x="6" y="6" width="2" height="1" fill="#14161c" />
          <rect x="12" y="6" width="2" height="1" fill="#14161c" />
          <rect x="7" y="7" width="1" height="1" fill="#DC2626" />
          <rect x="12" y="7" width="1" height="1" fill="#DC2626" />
          <rect x="9" y="8" width="2" height="1" fill="#78350F" />
        </>
      ) : passenger.profession === 'coder' ? (
        <>
          {/* Thick glasses with screen glare */}
          <rect x="5" y="6" width="4" height="2" fill="#0F172A" />
          <rect x="11" y="6" width="4" height="2" fill="#0F172A" />
          <rect x="9" y="6" width="2" height="1" fill="#0F172A" />
          <rect x="6" y="7" width="2" height="1" fill="#93C5FD" />
          <rect x="12" y="7" width="2" height="1" fill="#93C5FD" />
        </>
      ) : passenger.profession === 'elder' ? (
        <>
          {/* Round glasses + warm smile + white mustache */}
          <rect x="6" y="6" width="3" height="2" fill="#64748B" />
          <rect x="11" y="6" width="3" height="2" fill="#64748B" />
          <rect x="7" y="6" width="1" height="2" fill="#14161c" />
          <rect x="12" y="6" width="1" height="2" fill="#14161c" />
          <rect x="8" y="8" width="4" height="1" fill="#E2E8F0" />
        </>
      ) : passenger.profession === 'tourist' ? (
        <>
          {/* Vacation sunglasses */}
          <rect x="6" y="6" width="3" height="2" fill="#0F172A" />
          <rect x="11" y="6" width="3" height="2" fill="#0F172A" />
          <rect x="9" y="6" width="2" height="1" fill="#0F172A" />
          <rect x="7" y="6" width="1" height="1" fill="#FDE047" />
          <rect x="12" y="6" width="1" height="1" fill="#FDE047" />
        </>
      ) : (
        <>
          {/* Crisp expressive 2px eyes + optional cute blush */}
          <rect x="7" y="6" width="1" height="2" fill="#14161c" />
          <rect x="12" y="6" width="1" height="2" fill="#14161c" />
          {(passenger.profession === 'pupil' ||
            passenger.profession === 'nurse' ||
            passenger.profession === 'doctor') && (
            <>
              <rect x="6" y="8" width="1" height="1" fill="#FDA4AF" />
              <rect x="13" y="8" width="1" height="1" fill="#FDA4AF" />
            </>
          )}
        </>
      )}

      {/* === 4. TORSO, ARMS & SIGNATURE PROPS === */}
      <rect x="5" y="11" width="10" height="5" fill={shirtColor} />
      {/* Left & Right Hands */}
      <rect x="4" y="12" width="1" height="2" fill="#FDE2B8" />
      <rect x="15" y="12" width="1" height="2" fill="#FDE2B8" />

      {isVip && (
        <>
          {/* Royal gold sash & crimson cape */}
          <rect x="8" y="11" width="4" height="5" fill="#FACC15" />
          <rect x="9" y="12" width="2" height="4" fill="#DC2626" />
          <rect x="4" y="11" width="1" height="4" fill="#FACC15" />
          <rect x="15" y="11" width="1" height="4" fill="#FACC15" />
        </>
      )}

      {!isVip && passenger.profession === 'inspector' && !isHogger && (
        <>
          {/* Gold shoulder epaulettes + tie + walkie-talkie */}
          <rect x="5" y="11" width="2" height="1" fill="#FACC15" />
          <rect x="13" y="11" width="2" height="1" fill="#FACC15" />
          <rect x="9" y="11" width="2" height="4" fill="#FDE047" />
          <rect x="15" y="10" width="2" height="4" fill="#14161c" />
          <rect x="15" y="11" width="1" height="2" fill="#38BDF8" />
        </>
      )}

      {!isVip && passenger.profession === 'doctor' && !isHogger && (
        <>
          {/* Maternity silhouette: soft rose dress + rounded belly + cradling hand */}
          <rect x="6" y="11" width="8" height="5" fill="#F472B6" />
          <rect x="13" y="11" width="4" height="5" fill="#14161c" />
          <rect x="12" y="12" width="4" height="3" fill="#FB7185" />
          <rect x="13" y="12" width="2" height="2" fill="#FDA4AF" />
          <rect x="11" y="13" width="2" height="1" fill="#FDE2B8" />
        </>
      )}

      {!isVip && passenger.profession === 'nurse' && !isHogger && (
        <>
          {/* White coat + teal collar & stethoscope */}
          <rect x="8" y="11" width="4" height="1" fill="#0D9488" />
          <rect x="7" y="12" width="1" height="3" fill="#0D9488" />
          <rect x="12" y="12" width="1" height="3" fill="#0D9488" />
          <rect x="9" y="13" width="2" height="2" fill="#14B8A6" />
        </>
      )}

      {!isVip && passenger.profession === 'courier' && !isHogger && (
        <>
          {/* Vest straps + held brown parcel box */}
          <rect x="6" y="11" width="2" height="5" fill="#78350F" />
          <rect x="13" y="11" width="5" height="5" fill="#14161c" />
          <rect x="14" y="12" width="3" height="3" fill="#D97706" />
          <rect x="14" y="13" width="3" height="1" fill="#FEF08A" />
        </>
      )}

      {!isVip && passenger.profession === 'pupil' && !isHogger && (
        <>
          {/* Crisp Red Pioneer Scarf */}
          <rect x="7" y="11" width="6" height="1" fill="#EF4444" />
          <rect x="9" y="12" width="2" height="3" fill="#DC2626" />
        </>
      )}

      {!isVip && passenger.profession === 'student' && !isHogger && (
        <>
          {/* Blue hoodie straps + HUGE orange/yellow 2-seat backpack on back */}
          <rect x="6" y="11" width="1" height="5" fill="#1E3A8A" />
          <rect x="13" y="11" width="1" height="5" fill="#1E3A8A" />
          <rect x="14" y="9" width="5" height="7" fill="#14161c" />
          <rect x="15" y="10" width="3" height="5" fill="#EA580C" />
          <rect x="15" y="11" width="3" height="2" fill="#FACC15" />
        </>
      )}

      {!isVip && passenger.profession === 'delivery' && !isHogger && (
        <>
          {/* Rider logo + insulated food delivery box on back */}
          <rect x="8" y="12" width="4" height="2" fill="#0284C7" />
          <rect x="15" y="9" width="4" height="6" fill="#14161c" />
          <rect x="16" y="10" width="2" height="4" fill="#0EA5E9" />
          <rect x="16" y="11" width="2" height="1" fill="#FDE047" />
        </>
      )}

      {!isVip && passenger.profession === 'elder' && !isHogger && (
        <>
          {/* Cozy cardigan buttons + curved wooden walking cane */}
          <rect x="9" y="11" width="2" height="5" fill="#DDD6FE" />
          <rect x="15" y="11" width="3" height="2" fill="#14161c" />
          <rect x="16" y="12" width="2" height="7" fill="#14161c" />
          <rect x="16" y="12" width="1" height="6" fill="#92400E" />
          <rect x="15" y="12" width="2" height="1" fill="#B45309" />
        </>
      )}

      {!isVip && passenger.profession === 'photographer' && !isHogger && (
        <>
          {/* Camera strap + DSLR with bright blue lens glint */}
          <rect x="7" y="11" width="1" height="2" fill="#1E293B" />
          <rect x="12" y="11" width="1" height="2" fill="#1E293B" />
          <rect x="7" y="12" width="6" height="3" fill="#0F172A" />
          <rect x="9" y="12" width="2" height="2" fill="#38BDF8" />
        </>
      )}

      {!isVip && passenger.profession === 'runner' && !isHogger && (
        <>
          {/* White racing stripe down emerald singlet */}
          <rect x="9" y="11" width="2" height="5" fill="#ECFDF5" />
        </>
      )}

      {!isVip && passenger.profession === 'musician' && !isHogger && (
        <>
          {/* Amber strap + acoustic guitar neck sticking up */}
          <rect x="7" y="11" width="2" height="5" fill="#F59E0B" />
          <rect x="15" y="5" width="3" height="10" fill="#14161c" />
          <rect x="16" y="6" width="1" height="8" fill="#B45309" />
          <rect x="15" y="6" width="3" height="2" fill="#78350F" />
        </>
      )}

      {!isVip && passenger.profession === 'shopper' && !isHogger && (
        <>
          {/* Cream apron + green veggie basket */}
          <rect x="7" y="12" width="6" height="4" fill="#FFF1F2" />
          <rect x="14" y="12" width="5" height="5" fill="#14161c" />
          <rect x="15" y="13" width="3" height="3" fill="#16A34A" />
          <rect x="15" y="12" width="1" height="1" fill="#FB923C" />
          <rect x="17" y="12" width="1" height="1" fill="#4ADE80" />
        </>
      )}

      {!isVip && passenger.profession === 'coder' && !isHogger && (
        <>
          {/* Blue plaid flannel pattern */}
          <rect x="7" y="11" width="2" height="5" fill="#38BDF8" />
          <rect x="11" y="11" width="2" height="5" fill="#38BDF8" />
          <rect x="5" y="13" width="10" height="1" fill="#0369A1" />
        </>
      )}

      {!isVip && passenger.profession === 'tourist' && !isHogger && (
        <>
          {/* Aloha flower pattern */}
          <rect x="7" y="12" width="2" height="2" fill="#FDE047" />
          <rect x="11" y="13" width="2" height="2" fill="#FB7185" />
        </>
      )}

      {!isVip && passenger.profession === 'commuter' && !isHogger && (
        <>
          {/* Crisp white collar + crimson necktie */}
          <rect x="8" y="11" width="4" height="1" fill="#F8FAFC" />
          <rect x="9" y="11" width="2" height="4" fill="#DC2626" />
        </>
      )}

      {/* === 5. LEGS & SHOES === */}
      <rect x="6" y="16" width="2" height="2" fill="#334155" />
      <rect x="12" y="16" width="2" height="2" fill="#334155" />
      <rect x="6" y="18" width="3" height="1" fill={passenger.profession === 'runner' ? '#EF4444' : '#0F172A'} />
      <rect x="11" y="18" width="3" height="1" fill={passenger.profession === 'runner' ? '#EF4444' : '#0F172A'} />
    </svg>
  );
};

/* ==================== TRAIN DECORATION & COMPACT PREVIEW PIXEL ART ==================== */
export const TrainDecorIcon: React.FC<{ decorId: TrainDecorId; size?: number }> = ({
  decorId,
  size = 22,
}) => {
  switch (decorId) {
    case 'roof_cat_ears':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="4" width="4" height="7" fill="#14161c" />
          <rect x="10" y="4" width="4" height="7" fill="#14161c" />
          <rect x="3" y="5" width="2" height="5" fill="#F472B6" />
          <rect x="11" y="5" width="2" height="5" fill="#F472B6" />
          <rect x="1" y="10" width="14" height="3" fill="#14161c" />
          <rect x="2" y="11" width="12" height="1" fill="#FBCFE8" />
        </svg>
      );
    case 'roof_beacon':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="2" width="6" height="2" fill="#FEF08A" />
          <rect x="5" y="4" width="6" height="6" fill="#14161c" />
          <rect x="6" y="5" width="4" height="4" fill="#F59E0B" />
          <rect x="7" y="5" width="2" height="2" fill="#FEF3C7" />
          <rect x="3" y="10" width="10" height="3" fill="#14161c" />
          <rect x="4" y="11" width="8" height="1" fill="#94A3B8" />
        </svg>
      );
    case 'roof_lantern':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="12" height="2" fill="#14161c" />
          <rect x="3" y="4" width="4" height="7" fill="#14161c" />
          <rect x="9" y="4" width="4" height="7" fill="#14161c" />
          <rect x="4" y="5" width="2" height="5" fill="#EF4444" />
          <rect x="10" y="5" width="2" height="5" fill="#EF4444" />
          <rect x="4" y="11" width="2" height="2" fill="#FACC15" />
          <rect x="10" y="11" width="2" height="2" fill="#FACC15" />
        </svg>
      );
    case 'front_wings':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="5" width="5" height="5" fill="#14161c" />
          <rect x="10" y="5" width="5" height="5" fill="#14161c" />
          <rect x="2" y="6" width="3" height="2" fill="#E0F2FE" />
          <rect x="11" y="6" width="3" height="2" fill="#E0F2FE" />
          <rect x="6" y="6" width="4" height="4" fill="#14161c" />
          <rect x="7" y="7" width="2" height="2" fill="#38BDF8" />
        </svg>
      );
    case 'front_clover':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="2" width="6" height="4" fill="#14161c" />
          <rect x="2" y="5" width="12" height="6" fill="#14161c" />
          <rect x="6" y="3" width="4" height="2" fill="#4ADE80" />
          <rect x="3" y="6" width="4" height="4" fill="#22C55E" />
          <rect x="9" y="6" width="4" height="4" fill="#22C55E" />
          <rect x="7" y="11" width="2" height="3" fill="#16A34A" />
        </svg>
      );
    case 'front_dragon':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="10" height="9" fill="#14161c" />
          <rect x="4" y="2" width="2" height="2" fill="#FEF08A" />
          <rect x="10" y="2" width="2" height="2" fill="#FEF08A" />
          <rect x="4" y="4" width="8" height="6" fill="#FACC15" />
          <rect x="5" y="6" width="2" height="1" fill="#DC2626" />
          <rect x="9" y="6" width="2" height="1" fill="#DC2626" />
          <rect x="5" y="9" width="6" height="2" fill="#F59E0B" />
        </svg>
      );
    case 'side_neon':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="5" width="14" height="6" fill="#14161c" />
          <rect x="2" y="6" width="4" height="4" fill="#22D3EE" />
          <rect x="6" y="6" width="4" height="4" fill="#A855F7" />
          <rect x="10" y="6" width="4" height="4" fill="#EC4899" />
        </svg>
      );
    case 'side_cherry':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="3" width="8" height="10" fill="#14161c" />
          <rect x="2" y="5" width="12" height="6" fill="#14161c" />
          <rect x="5" y="4" width="2" height="3" fill="#FDA4AF" />
          <rect x="9" y="4" width="2" height="3" fill="#FDA4AF" />
          <rect x="3" y="6" width="10" height="4" fill="#FB7185" />
          <rect x="7" y="7" width="2" height="2" fill="#FEF08A" />
        </svg>
      );
    case 'side_banner':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="4" width="14" height="8" fill="#14161c" />
          <rect x="2" y="5" width="12" height="6" fill="#B45309" />
          <rect x="4" y="6" width="2" height="4" fill="#FEF08A" />
          <rect x="7" y="6" width="2" height="4" fill="#FACC15" />
          <rect x="10" y="6" width="2" height="4" fill="#FEF08A" />
        </svg>
      );
  }
};

export const PixelTrainPreview: React.FC<{
  modelId: TrainModelId;
  equippedDecorations?: Partial<Record<TrainDecorSlot, TrainDecorId>>;
  width?: number;
}> = ({ modelId, equippedDecorations, width = 76 }) => {
  const m = TRAIN_MODELS[modelId] ?? TRAIN_MODELS.classic_blue;
  const roof = equippedDecorations?.roof;
  const front = equippedDecorations?.front;
  const side = equippedDecorations?.side;
  const height = Math.round(width * 0.56);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 44 25"
      shapeRendering="crispEdges"
      className="select-none shrink-0"
      aria-label={m.name}
    >
      {/* Roof decorations */}
      {roof === 'roof_cat_ears' && (
        <>
          <rect x="10" y="0" width="4" height="4" fill="#14161c" />
          <rect x="28" y="0" width="4" height="4" fill="#14161c" />
          <rect x="11" y="1" width="2" height="2" fill="#F472B6" />
          <rect x="29" y="1" width="2" height="2" fill="#F472B6" />
        </>
      )}
      {roof === 'roof_beacon' && (
        <>
          <rect x="19" y="0" width="6" height="4" fill="#14161c" />
          <rect x="20" y="1" width="4" height="2" fill="#F59E0B" />
        </>
      )}
      {roof === 'roof_lantern' && (
        <>
          <rect x="12" y="0" width="4" height="4" fill="#14161c" />
          <rect x="26" y="0" width="4" height="4" fill="#14161c" />
          <rect x="13" y="1" width="2" height="2" fill="#EF4444" />
          <rect x="27" y="1" width="2" height="2" fill="#EF4444" />
        </>
      )}

      {/* Outer chassis */}
      <rect x="2" y="4" width="40" height="16" fill="#14161c" />
      <rect x="3" y="5" width="38" height="14" fill={m.bodyBg} />
      {/* Roof stripe */}
      <rect x="3" y="5" width="38" height="3" fill={m.headerBg} />
      {/* Front cab */}
      <rect x="3" y="5" width="8" height="14" fill={m.cabBg} />
      <rect x="4" y="8" width="5" height="5" fill="#93C5FD" />
      <rect x="2" y="14" width="2" height="3" fill="#FDE047" />
      {/* Passenger windows */}
      <rect x="13" y="9" width="6" height="5" fill={m.windowBg} />
      <rect x="21" y="9" width="6" height="5" fill={m.windowBg} />
      <rect x="29" y="9" width="6" height="5" fill={m.windowBg} />
      {/* Side stripe */}
      <rect x="11" y="15" width="30" height="2" fill={m.stripeColor} />
      {/* Side decorations */}
      {side === 'side_neon' && (
        <>
          <rect x="12" y="17" width="9" height="2" fill="#22D3EE" />
          <rect x="21" y="17" width="9" height="2" fill="#A855F7" />
          <rect x="30" y="17" width="10" height="2" fill="#EC4899" />
        </>
      )}
      {side === 'side_cherry' && (
        <>
          <rect x="15" y="16" width="2" height="2" fill="#FB7185" />
          <rect x="23" y="15" width="2" height="2" fill="#FDA4AF" />
          <rect x="33" y="16" width="2" height="2" fill="#FB7185" />
        </>
      )}
      {side === 'side_banner' && (
        <>
          <rect x="12" y="15" width="28" height="3" fill="#B45309" />
          <rect x="16" y="16" width="2" height="1" fill="#FEF08A" />
          <rect x="24" y="16" width="2" height="1" fill="#FEF08A" />
          <rect x="32" y="16" width="2" height="1" fill="#FEF08A" />
        </>
      )}
      {/* Front decorations */}
      {front === 'front_wings' && <rect x="0" y="9" width="3" height="3" fill="#38BDF8" />}
      {front === 'front_clover' && <rect x="0" y="9" width="3" height="3" fill="#4ADE80" />}
      {front === 'front_dragon' && <rect x="0" y="8" width="3" height="4" fill="#FACC15" />}

      {/* Wheels */}
      <rect x="7" y="20" width="5" height="4" fill="#14161c" />
      <rect x="8" y="21" width="3" height="2" fill="#64748B" />
      <rect x="16" y="20" width="5" height="4" fill="#14161c" />
      <rect x="17" y="21" width="3" height="2" fill="#64748B" />
      <rect x="26" y="20" width="5" height="4" fill="#14161c" />
      <rect x="27" y="21" width="3" height="2" fill="#64748B" />
      <rect x="34" y="20" width="5" height="4" fill="#14161c" />
      <rect x="35" y="21" width="3" height="2" fill="#64748B" />
    </svg>
  );
};

interface PixelSubwayProps {
  routeName: string;
  currentStopName: string;
  seats: Passenger[];
  maxSeats: number;
  waitingCount?: number;
  doorOpen: boolean;
  alightingDest: DestinationId | null;
  alightingCount: number;
  removeMode: boolean;
  recommendedRemoveSeat?: number;
  isRainy?: boolean;
  trainPhase?: 'arriving' | 'docked' | 'departing';
  trainModel?: TrainModelId;
  equippedDecorations?: Partial<Record<TrainDecorSlot, TrainDecorId>>;
  onSeatClick: (seatIndex: number) => void;
}

export const PixelSubwayView: React.FC<PixelSubwayProps> = ({
  routeName,
  currentStopName,
  seats,
  maxSeats,
  waitingCount,
  doorOpen,
  alightingDest,
  alightingCount,
  removeMode,
  recommendedRemoveSeat,
  isRainy = false,
  trainPhase = 'docked',
  trainModel = 'classic_blue',
  equippedDecorations,
  onSeatClick,
}) => {
  const usedSeats = getUsedSeats(seats);
  const emptyCount = Math.max(0, maxSeats - usedSeats);
  const emptySlots = Array.from({ length: emptyCount }, (_, i) => i);
  const modelMeta = TRAIN_MODELS[trainModel] ?? TRAIN_MODELS.classic_blue;
  const roofDecor = equippedDecorations?.roof;
  const frontDecor = equippedDecorations?.front;
  const sideDecor = equippedDecorations?.side;

  return (
    <div className="relative w-full select-none">
      {/* Subway Tunnel & Station Platform Backdrop */}
      <div
        className={`relative px-2 pt-3 pb-2.5 border-b-[3px] border-[#FBBF24] overflow-hidden ${
          isRainy
            ? 'bg-gradient-to-b from-[#11172A] to-[#1D2847]'
            : 'bg-gradient-to-b from-[#182036] to-[#263252]'
        }`}
      >
        {/* Overhead Catenary Wire & Subway Station Lamps */}
        <div className="absolute inset-x-0 top-1.5 flex items-center justify-between px-4 pointer-events-none">
          <div className="absolute inset-x-0 top-1 h-[2px] bg-[#3B496E]" />
          {[0, 1, 2, 3].map((lamp) => (
            <span
              key={lamp}
              className="relative z-10 w-5 h-1.5 bg-[#E0F2FE] border border-[#14161c] shadow-[0_0_8px_rgba(186,230,253,0.65)]"
            />
          ))}
        </div>

        {/* Underground Station Wall Tiles + Station Nameplate */}
        <div className="absolute inset-x-0 bottom-2 h-10 bg-[#1B233B]/75 border-t border-[#2E3B5E] pointer-events-none flex items-start justify-end pr-3 pt-1">
          <span className="px-1.5 py-0.5 bg-[#2563EB]/70 border border-[#14161c] text-[8px] font-extrabold text-sky-100 rounded-xs">
            🚇 {currentStopName}站
          </span>
        </div>

        {/* Steel Metro Rails & Track Sleepers at Track Bed */}
        <div className="absolute inset-x-0 bottom-0 h-2.5 bg-[#121622] border-t border-[#475569] pointer-events-none flex items-center justify-around px-1">
          {Array.from({ length: 16 }, (_, idx) => (
            <span key={idx} className="w-2 h-1.5 bg-[#334155]" />
          ))}
          <div className="absolute inset-x-0 top-0.5 h-[2px] bg-[#94A3B8]" />
        </div>

        {/* Arrival & Door Alight Banner */}
        {doorOpen && alightingDest && (
          <div className="absolute top-1 left-1/2 -translate-x-1/2 z-30 px-3 py-1 bg-emerald-500 text-slate-950 font-extrabold text-xs border-2 border-[#14161c] shadow-[0_3px_0_#14161c] whitespace-nowrap animate-alight-pop">
            抵达【{DESTINATIONS[alightingDest].name}】· 下车 {alightingCount} 人！
          </div>
        )}

        {/* Arriving / Departing Status Pill */}
        {trainPhase !== 'docked' && (
          <div
            className={`absolute top-1 left-2 z-30 px-2 py-0.5 border-2 border-[#14161c] rounded-xs text-[10px] font-extrabold shadow-xs ${
              trainPhase === 'arriving'
                ? 'bg-sky-300 text-slate-950 animate-pulse'
                : 'bg-amber-300 text-slate-950 animate-pulse'
            }`}
          >
            {trainPhase === 'arriving' ? '🚇 地铁进站停靠中...' : '🚇 关门发车出站中...'}
          </div>
        )}

        {/* Side-view Sleek Pixel Metro Train with Model Livery + Decorations */}
        <div
          className={`relative z-10 ${
            trainPhase === 'arriving'
              ? 'animate-train-arrive'
              : trainPhase === 'departing'
                ? 'animate-train-depart'
                : doorOpen
                  ? ''
                  : 'animate-bus-idle'
          }`}
        >
          {/* Roof Decoration Overlay */}
          {roofDecor && (
            <div className="absolute -top-2.5 inset-x-8 z-20 flex items-center justify-between px-4 pointer-events-none">
              {roofDecor === 'roof_cat_ears' && (
                <>
                  <span className="w-4 h-3 bg-[#14161c] border border-[#14161c] flex items-center justify-center">
                    <span className="w-2 h-2 bg-pink-400" />
                  </span>
                  <span className="w-4 h-3 bg-[#14161c] border border-[#14161c] flex items-center justify-center">
                    <span className="w-2 h-2 bg-pink-400" />
                  </span>
                </>
              )}
              {roofDecor === 'roof_beacon' && (
                <div className="mx-auto flex items-center gap-1 bg-[#14161c] px-2 py-0.5 border border-[#14161c]">
                  <span className="w-3 h-2 bg-amber-400 animate-pulse shadow-[0_0_8px_#F59E0B]" />
                </div>
              )}
              {roofDecor === 'roof_lantern' && (
                <>
                  <span className="px-1 py-0.5 bg-red-600 border border-[#14161c] text-[8px] text-amber-200 font-extrabold leading-none shadow-xs">
                    福
                  </span>
                  <span className="px-1 py-0.5 bg-red-600 border border-[#14161c] text-[8px] text-amber-200 font-extrabold leading-none shadow-xs">
                    运
                  </span>
                </>
              )}
            </div>
          )}

          <div
            style={{ backgroundColor: modelMeta.bodyBg }}
            className="relative flex items-stretch border-[3px] border-[#14161c] rounded-sm shadow-[0_3px_0_#14161c] overflow-hidden"
          >
            {/* Left Aerodynamic Metro Driver Cab + Headlight + Front Decoration */}
            <div
              style={{ backgroundColor: modelMeta.cabBg }}
              className="w-8 border-r-2 border-[#14161c] flex flex-col items-center justify-between py-1 shrink-0 relative"
            >
              <span
                className={`absolute -left-0.5 bottom-2.5 w-1.5 h-3 border border-[#14161c] ${
                  trainPhase === 'arriving'
                    ? 'bg-yellow-200 shadow-[0_0_12px_#FEF08A]'
                    : 'bg-amber-300'
                }`}
              />
              {frontDecor && (
                <span className="absolute top-0.5 -left-0.5 z-20 px-0.5 py-[1px] bg-[#14161c] rounded-xs">
                  <TrainDecorIcon decorId={frontDecor} size={11} />
                </span>
              )}
              <span className="text-[8.5px] font-extrabold text-sky-200 leading-none">上车</span>
              <div className="w-4.5 h-12 bg-[#93C5FD]/45 border border-[#14161c] rounded-xs flex flex-col justify-between p-0.5">
                <div className="w-full h-3 bg-[#E0F2FE]/70" />
                <div className="w-full h-1 bg-amber-300" />
              </div>
            </div>

            {/* Center Metro Car Windows + Custom Header & Stripe */}
            <div className="flex-1 flex flex-col min-w-0 relative">
              <div
                style={{ backgroundColor: modelMeta.headerBg }}
                className="flex items-center justify-between px-2 py-0.5 border-b-2 border-[#14161c] text-[10px] font-extrabold text-white"
              >
                <span className="truncate flex items-center gap-1">
                  <span
                    className="inline-block w-1.5 h-1.5"
                    style={{ backgroundColor: modelMeta.stripeColor }}
                  />
                  {routeName}
                </span>
                <span className="font-mono-num text-sky-100">
                  车厢 {usedSeats}/{maxSeats}
                </span>
              </div>

              {/* 6, 7, or 8 Metro Car Seats (2-seat backpack students span 2 columns) */}
              <div
                style={{ backgroundColor: modelMeta.seatGridBg }}
                className={`grid gap-1 p-1.5 ${
                  maxSeats >= 8 ? 'grid-cols-8' : maxSeats === 7 ? 'grid-cols-7' : 'grid-cols-6'
                }`}
              >
                {seats.map((occupant, idx) => {
                  const cost = getPassengerSeatCost(occupant);
                  const isTwoSeat = cost === 2;
                  const isRemoveCandidate = removeMode;
                  const isHintTarget = recommendedRemoveSeat === idx;

                  return (
                    <button
                      key={occupant.id}
                      type="button"
                      disabled={!isRemoveCandidate}
                      onClick={() => isRemoveCandidate && onSeatClick(idx)}
                      style={
                        !isRemoveCandidate && !occupant.isVip && occupant.role !== 'hogger' && !isTwoSeat
                          ? { backgroundColor: modelMeta.windowBg }
                          : undefined
                      }
                      className={`relative flex flex-col items-center justify-between pt-1 pb-0.5 h-[68px] rounded-xs border-2 transition-all overflow-visible ${
                        isTwoSeat ? 'col-span-2' : 'col-span-1'
                      } ${
                        isRemoveCandidate
                          ? 'bg-rose-200 border-rose-600 cursor-pointer ring-2 ring-rose-500'
                          : occupant.isVip
                            ? 'bg-amber-100 border-amber-500'
                            : occupant.role === 'hogger'
                              ? 'bg-amber-200 border-[#14161c]'
                              : isTwoSeat
                                ? 'bg-sky-100 border-[#1E3A8A]'
                                : 'border-[#14161c]'
                      } ${isHintTarget ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}
                      aria-label={`${idx + 1}号乘客：${
                        occupant.destination
                          ? DESTINATIONS[occupant.destination].name
                          : '赖座者'
                      }${isTwoSeat ? '（背包占2座）' : ''}`}
                    >
                      {/* Metro Bench Seat Backing */}
                      <div className="absolute bottom-0 inset-x-0.5 h-3.5 bg-[#64748B] border-t border-[#14161c]/50 rounded-t-xs" />

                      {/* Crisp Full-Size Destination Icon Token at Top of Window */}
                      <div className="relative z-10">
                        <OverheadDestinationBadge passenger={occupant} compact />
                      </div>

                      {/* Pixel Passenger Avatar */}
                      <div className="relative z-10 flex items-end justify-center gap-1">
                        <PassengerPixelAvatar passenger={occupant} size={30} />
                        {isTwoSeat && (
                          <div className="flex flex-col items-center" title="双肩大背包占用第2个座位">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 10 10"
                              shapeRendering="crispEdges"
                              aria-hidden="true"
                            >
                              <rect x="3" y="1" width="4" height="1" fill="#78350F" />
                              <rect x="2" y="2" width="6" height="7" fill="#EA580C" />
                              <rect x="3" y="3" width="4" height="2" fill="#FACC15" />
                              <rect x="3" y="6" width="4" height="2" fill="#9A3412" />
                            </svg>
                            <span className="text-[7px] font-extrabold text-orange-900 leading-none">
                              占2座
                            </span>
                          </div>
                        )}
                      </div>

                      {occupant.isVip && (
                        <span className="absolute bottom-0 right-0 z-20 px-0.5 bg-amber-300 text-slate-950 border border-[#14161c] text-[6.5px] font-extrabold rounded-xs leading-tight">
                          VIP
                        </span>
                      )}
                      {!occupant.isVip &&
                        (occupant.profession === 'nurse' || occupant.profession === 'doctor') && (
                          <span className="absolute bottom-0 right-0 z-20 px-0.5 bg-teal-400 text-slate-950 border border-[#14161c] text-[6.5px] font-extrabold rounded-xs leading-tight">
                            {occupant.profession === 'doctor' ? '孕' : '护'}
                          </span>
                        )}
                      {occupant.profession === 'pupil' && (
                        <span className="absolute bottom-0 right-0 z-20 px-0.5 bg-yellow-300 text-slate-950 border border-[#14161c] text-[6.5px] font-extrabold rounded-xs leading-tight">
                          童
                        </span>
                      )}

                      {isRemoveCandidate && (
                        <span className="absolute -bottom-1 z-20 px-1 bg-rose-600 text-white text-[8px] font-bold rounded-xs border border-[#14161c] whitespace-nowrap">
                          点我下车
                        </span>
                      )}
                    </button>
                  );
                })}

                {emptySlots.map((slotIdx) => {
                  const isExtraSlot = usedSeats + slotIdx >= 6;
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className={`relative flex flex-col items-center justify-end h-[68px] rounded-xs border-2 ${
                        isExtraSlot
                          ? 'bg-teal-100 border-dashed border-teal-700'
                          : 'bg-[#9FB1C7]/70 border-[#475569]'
                      }`}
                    >
                      <div className="absolute top-1 w-2.5 h-2 rounded-xs border border-amber-600/70 bg-amber-300/60" />
                      <div className="absolute bottom-0 inset-x-0.5 h-3.5 bg-[#64748B] border-t border-[#14161c]/50 rounded-t-xs" />
                      <span className="relative z-10 text-[9px] font-bold text-slate-600 pb-0.5">
                        {isExtraSlot ? '加座' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Side Decoration Trim Bar */}
              {sideDecor && (
                <div className="h-2 border-t border-[#14161c] flex items-center justify-around px-2 bg-[#14161c]/85">
                  {sideDecor === 'side_neon' && (
                    <div className="w-full h-1 bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400" />
                  )}
                  {sideDecor === 'side_cherry' && (
                    <div className="w-full flex items-center justify-around">
                      {[0, 1, 2, 3, 4].map((dot) => (
                        <span key={dot} className="w-1.5 h-1.5 bg-rose-400 border border-pink-200" />
                      ))}
                    </div>
                  )}
                  {sideDecor === 'side_banner' && (
                    <div className="w-full h-1.5 bg-amber-500 flex items-center justify-around">
                      {[0, 1, 2, 3].map((dot) => (
                        <span key={dot} className="w-1 h-1 bg-yellow-100" />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sliding Metro Alighting Door (下车) + Red Tail Light */}
            <div
              style={{ backgroundColor: modelMeta.cabBg }}
              className="w-8 border-l-2 border-[#14161c] flex flex-col items-center justify-between py-1 shrink-0 relative"
            >
              <span
                className={`absolute -right-0.5 bottom-2.5 w-1.5 h-3 border border-[#14161c] ${
                  trainPhase === 'departing'
                    ? 'bg-rose-400 shadow-[0_0_10px_#FB7185]'
                    : 'bg-rose-600'
                }`}
              />
              <span className="text-[8.5px] font-extrabold text-emerald-300 leading-none">下车</span>
              <div
                className={`relative w-4.5 h-12 border border-[#14161c] rounded-xs overflow-hidden flex items-center justify-center ${
                  doorOpen ? 'bg-emerald-400' : 'bg-[#64748B]'
                }`}
              >
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1/2 bg-[#CBD5E1] border-r border-[#14161c] transition-transform duration-200 ${
                    doorOpen ? '-translate-x-full' : 'translate-x-0'
                  }`}
                />
                <div
                  className={`absolute right-0 top-0 bottom-0 w-1/2 bg-[#CBD5E1] border-l border-[#14161c] transition-transform duration-200 ${
                    doorOpen ? 'translate-x-full' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tactile Yellow Metro Platform Safety Line + Waiting Bench Strip */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#D8CBB8] border-b-[3px] border-[#14161c] text-[10px] font-bold text-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-sm bg-[#2563EB] border-2 border-[#14161c] flex items-center justify-center text-white text-[9px] font-extrabold">
            铁
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800">{modelMeta.name}</span>
            <span className="text-[9.5px] text-slate-600">· 同站3人自动发车</span>
          </div>
        </div>

        <div className="px-2 py-0.5 bg-[#252C44] text-amber-300 font-mono-num rounded-xs border border-[#14161c] text-[10px] font-extrabold">
          {waitingCount !== undefined ? `候车 ${waitingCount} 人` : `${usedSeats}/${maxSeats}`}
        </div>
      </div>
    </div>
  );
};

export const PixelBusView = PixelSubwayView;
