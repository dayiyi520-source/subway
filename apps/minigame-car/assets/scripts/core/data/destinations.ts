/* AUTO-GENERATED from packages/core/src — do not edit here. */
/**
 * Destination + profession identity tables — SINGLE SOURCE OF TRUTH.
 *
 * Generated from apps/web/src/data/destinations.ts; the Web app now re-exports
 * this file and the Cocos build vendors it via `pnpm sync:core`. Never copy
 * these tables by hand: a hand copy silently drifted once and rendered the
 * doctor as a pregnant woman.
 */
import { DestinationId, ProfessionId } from '../types';

export interface DestinationMeta {
  id: DestinationId;
  name: string;
  shortName: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  hex: string;
  accentHex: string;
  shapeLabel: string;
}

export const DESTINATIONS: Record<DestinationId, DestinationMeta> = {
  park: {
    id: 'park',
    name: '中央公园',
    shortName: '公园',
    bgClass: 'bg-[#E11D48]',
    borderClass: 'border-[#881337]',
    textClass: 'text-white',
    hex: '#E11D48',
    accentHex: '#FDA4AF',
    shapeLabel: '红苹果',
  },
  beach: {
    id: 'beach',
    name: '海滨广场',
    shortName: '海滨',
    bgClass: 'bg-[#0284C7]',
    borderClass: 'border-[#0C4A6E]',
    textClass: 'text-white',
    hex: '#0284C7',
    accentHex: '#7DD3FC',
    shapeLabel: '蓝海浪',
  },
  campus: {
    id: 'campus',
    name: '大学城',
    shortName: '大学',
    bgClass: 'bg-[#16A34A]',
    borderClass: 'border-[#14532D]',
    textClass: 'text-white',
    hex: '#16A34A',
    accentHex: '#86EFAC',
    shapeLabel: '绿松树',
  },
  nightmarket: {
    id: 'nightmarket',
    name: '星光夜市',
    shortName: '夜市',
    bgClass: 'bg-[#7C3AED]',
    borderClass: 'border-[#4C1D95]',
    textClass: 'text-white',
    hex: '#7C3AED',
    accentHex: '#DDD6FE',
    shapeLabel: '紫星星',
  },
  techpark: {
    id: 'techpark',
    name: '科技园',
    shortName: '科技',
    bgClass: 'bg-[#D97706]',
    borderClass: 'border-[#78350F]',
    textClass: 'text-white',
    hex: '#D97706',
    accentHex: '#FDE68A',
    shapeLabel: '橙齿轮',
  },
};

export interface ProfessionMeta {
  id: ProfessionId;
  name: string;
  shortDesc: string;
  shirtHex: string;
  hatHex: string;
  hasSkill: boolean;
}

export const PROFESSIONS: Record<ProfessionId, ProfessionMeta> = {
  inspector: {
    id: 'inspector',
    name: '调度督察',
    shortDesc: '传说支援：上车督导立刻延长停靠 +4 秒',
    shirtHex: '#1E3A8A',
    hatHex: '#FACC15',
    hasSkill: true,
  },
  doctor: {
    id: 'doctor',
    name: '孕妇',
    shortDesc: '临时救援：车厢紧迫时 +1 临时加座（不延长停靠时间）',
    shirtHex: '#F472B6',
    hatHex: '#1E293B',
    hasSkill: true,
  },
  courier: {
    id: 'courier',
    name: '快递员',
    shortDesc: '连续从同一列上车，额外 +5 票根 +2 秒',
    shirtHex: '#F59E0B',
    hatHex: '#B45309',
    hasSkill: true,
  },
  nurse: {
    id: 'nurse',
    name: '护士',
    shortDesc: '每关首次车厢紧迫时，延长停靠 +5 秒（不增加座席）',
    shirtHex: '#ECFEFF',
    hatHex: '#0D9488',
    hasSkill: true,
  },
  pupil: {
    id: 'pupil',
    name: '小学生',
    shortDesc: '与相邻同伴手拉手一起上车（单次接 2 人）',
    shirtHex: '#FACC15',
    hatHex: '#EAB308',
    hasSkill: true,
  },
  student: {
    id: 'student',
    name: '背包学生',
    shortDesc: '大号双肩包占 2 个车厢座位（仍算 1 名同站乘客）',
    shirtHex: '#3B82F6',
    hatHex: '#1D4ED8',
    hasSkill: true,
  },
  commuter: {
    id: 'commuter',
    name: '上班族',
    shortDesc: '佩戴领带的通勤族（按目的地凑组下车）',
    shirtHex: '#64748B',
    hatHex: '#334155',
    hasSkill: false,
  },
  delivery: {
    id: 'delivery',
    name: '外卖骑手',
    shortDesc: '准点达人：凑齐三人下车额外 +2 票根',
    shirtHex: '#FBBF24',
    hatHex: '#0EA5E9',
    hasSkill: false,
  },
  elder: {
    id: 'elder',
    name: '银发长者',
    shortDesc: '礼让乘客：凑齐三人下车额外 +3 票根',
    shirtHex: '#A78BFA',
    hatHex: '#E2E8F0',
    hasSkill: false,
  },
  photographer: {
    id: 'photographer',
    name: '摄影记者',
    shortDesc: '站台采风：凑齐三人下车延长 +1 秒停靠时间',
    shirtHex: '#475569',
    hatHex: '#0F172A',
    hasSkill: false,
  },
  runner: {
    id: 'runner',
    name: '晨练跑者',
    shortDesc: '戴运动发带的活力乘客，轻装快速上车',
    shirtHex: '#10B981',
    hatHex: '#EF4444',
    hasSkill: false,
  },
  musician: {
    id: 'musician',
    name: '街头音乐人',
    shortDesc: '背吉他包的文艺旅人，随旋律前往市区演出',
    shirtHex: '#7C3AED',
    hatHex: '#1E1B4B',
    hasSkill: false,
  },
  shopper: {
    id: 'shopper',
    name: '买菜主妇',
    shortDesc: '拎菜篮的街坊邻居，井然有序排队出行',
    shirtHex: '#FB7185',
    hatHex: '#9F1239',
    hasSkill: false,
  },
  coder: {
    id: 'coder',
    name: '夜班程序员',
    shortDesc: '穿格子衫背电脑包的科技园常客',
    shirtHex: '#0284C7',
    hatHex: '#1E293B',
    hasSkill: false,
  },
  tourist: {
    id: 'tourist',
    name: '观光游客',
    shortDesc: '戴渔夫帽的度假旅人，偏爱海滨与夜市',
    shirtHex: '#14B8A6',
    hatHex: '#FDE68A',
    hasSkill: false,
  },
};
