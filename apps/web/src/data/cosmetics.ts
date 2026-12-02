import {
  PropCounts,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
} from '../types/game';

export type CosmeticRarity = 'common' | 'fine' | 'rare' | 'epic';

export interface PropShopItem {
  id: keyof PropCounts;
  name: string;
  shortDesc: string;
  price: number;
  accentBg: string;
}

export interface TrainModelMeta {
  id: TrainModelId;
  name: string;
  rarity: CosmeticRarity;
  rarityLabel: string;
  description: string;
  unlockWay: string;
  shopPrice?: number;
  endlessStopsReq?: number;
  // Visual palette
  bodyBg: string;
  cabBg: string;
  headerBg: string;
  seatGridBg: string;
  stripeColor: string;
  windowBg: string;
  accentBadge: string;
}

export interface TrainDecorMeta {
  id: TrainDecorId;
  name: string;
  slot: TrainDecorSlot;
  slotLabel: string;
  price: number;
  description: string;
  accentColor: string;
}

export interface StreakMilestoneReward {
  days: 5 | 7 | 15;
  title: string;
  tickets: number;
  props: Partial<PropCounts>;
  trainModel: TrainModelId;
}

export const DAILY_TASK_CONFIG = {
  checkInTickets: 30,
  checkInAdTickets: 30,
  deliverTarget: 40,
  deliverTickets: 35,
  endlessClearTarget: 20,
  endlessClearTickets: 50,
} as const;

export const PROP_SHOP_ITEMS: PropShopItem[] = [
  {
    id: 'swap',
    name: '挤一挤',
    shortDesc: '交换候车区任意两位乘客的位置',
    price: 15,
    accentBg: 'bg-[#4DAF3E]',
  },
  {
    id: 'remove',
    name: '请下车',
    shortDesc: '请走车厢内赖座者或将乘客放回队尾',
    price: 20,
    accentBg: 'bg-[#D98218]',
  },
  {
    id: 'shout',
    name: '司机喊话',
    shortDesc: '冻结全员插队者行动 4 回合',
    price: 20,
    accentBg: 'bg-[#2B78E4]',
  },
  {
    id: 'hint',
    name: '提示',
    shortDesc: '标出最优上车顺序并揭开雨伞遮挡',
    price: 10,
    accentBg: 'bg-[#7C4DFF]',
  },
];

export const TRAIN_MODELS: Record<TrainModelId, TrainModelMeta> = {
  classic_blue: {
    id: 'classic_blue',
    name: '标准蓝银号',
    rarity: 'common',
    rarityLabel: '经典',
    description: '城市地铁标准蓝白涂装，沉稳可靠的日常通勤列车。',
    unlockWay: '默认拥有',
    bodyBg: '#E8EEF5',
    cabBg: '#1E3A8A',
    headerBg: '#2563EB',
    seatGridBg: '#C4D0DF',
    stripeColor: '#FACC15',
    windowBg: '#DCE8F5',
    accentBadge: 'bg-slate-600 text-white',
  },
  retro_dawn: {
    id: 'retro_dawn',
    name: '晨曦复古号',
    rarity: 'fine',
    rarityLabel: '精良',
    description: '薄荷绿与暖奶油拼色复古电车，带有怀旧双灯与暖光车厢。',
    unlockWay: '连续5天今日任务 / 商店兑换',
    shopPrice: 80,
    bodyBg: '#F4F1DE',
    cabBg: '#1B7F6E',
    headerBg: '#2A9D8F',
    seatGridBg: '#D8E8E2',
    stripeColor: '#F4A261',
    windowBg: '#ECFAF4',
    accentBadge: 'bg-emerald-600 text-white',
  },
  sakura_tram: {
    id: 'sakura_tram',
    name: '樱花观光号',
    rarity: 'fine',
    rarityLabel: '精良',
    description: '粉白樱花涂装的春季观光列车，车厢洋溢温柔浪漫气息。',
    unlockWay: '商店票根兑换',
    shopPrice: 90,
    bodyBg: '#FFF1F2',
    cabBg: '#BE185D',
    headerBg: '#EC4899',
    seatGridBg: '#FCE7F3',
    stripeColor: '#FDE047',
    windowBg: '#FFF5F7',
    accentBadge: 'bg-pink-600 text-white',
  },
  ocean_express: {
    id: 'ocean_express',
    name: '碧海特快号',
    rarity: 'rare',
    rarityLabel: '稀有',
    description: '深海青与浪花白流线涂装，穿越跨海高架的快车编组。',
    unlockWay: '连续7天今日任务 / 商店兑换',
    shopPrice: 130,
    bodyBg: '#ECFEFF',
    cabBg: '#0E7490',
    headerBg: '#06B6D4',
    seatGridBg: '#CFFAFE',
    stripeColor: '#38BDF8',
    windowBg: '#F0FDFA',
    accentBadge: 'bg-cyan-600 text-white',
  },
  midnight_gold: {
    id: 'midnight_gold',
    name: '午夜金标号',
    rarity: 'rare',
    rarityLabel: '稀有',
    description: '黑金涂装的末班特快列车，专属城市夜航线荣誉涂装。',
    unlockWay: '末班车达 3 站解锁 / 商店兑换',
    shopPrice: 120,
    endlessStopsReq: 3,
    bodyBg: '#334155',
    cabBg: '#0F172A',
    headerBg: '#B45309',
    seatGridBg: '#475569',
    stripeColor: '#FACC15',
    windowBg: '#CBD5E1',
    accentBadge: 'bg-amber-600 text-white',
  },
  neon_night: {
    id: 'neon_night',
    name: '霓虹夜光号',
    rarity: 'epic',
    rarityLabel: '史诗',
    description: '电光紫与霓虹洋红涂装，夜间巡游最具存在感的幻彩列车。',
    unlockWay: '连续15天今日任务解锁',
    bodyBg: '#2E1065',
    cabBg: '#4C1D95',
    headerBg: '#9333EA',
    seatGridBg: '#3B1D6E',
    stripeColor: '#F472B6',
    windowBg: '#DDD6FE',
    accentBadge: 'bg-purple-600 text-white',
  },
  starlight_bullet: {
    id: 'starlight_bullet',
    name: '星光巡航号',
    rarity: 'epic',
    rarityLabel: '史诗',
    description: '银河深蓝配香槟金星轨涂装，征服末班车长途的王牌旗舰。',
    unlockWay: '末班车达 8 站解锁 / 商店兑换',
    shopPrice: 200,
    endlessStopsReq: 8,
    bodyBg: '#1E293B',
    cabBg: '#172554',
    headerBg: '#1D4ED8',
    seatGridBg: '#27354F',
    stripeColor: '#FDE047',
    windowBg: '#DBEAFE',
    accentBadge: 'bg-indigo-600 text-white',
  },
};

export const TRAIN_MODEL_LIST: TrainModelMeta[] = [
  TRAIN_MODELS.classic_blue,
  TRAIN_MODELS.retro_dawn,
  TRAIN_MODELS.sakura_tram,
  TRAIN_MODELS.ocean_express,
  TRAIN_MODELS.midnight_gold,
  TRAIN_MODELS.neon_night,
  TRAIN_MODELS.starlight_bullet,
];

export const TRAIN_DECORATIONS: Record<TrainDecorId, TrainDecorMeta> = {
  // 3 车顶装饰
  roof_cat_ears: {
    id: 'roof_cat_ears',
    name: '萌猫耳天线',
    slot: 'roof',
    slotLabel: '车顶',
    price: 45,
    description: '车顶装上一对俏皮像素猫耳信号器',
    accentColor: '#F472B6',
  },
  roof_beacon: {
    id: 'roof_beacon',
    name: '复古警示灯',
    slot: 'roof',
    slotLabel: '车顶',
    price: 55,
    description: '车顶闪烁琥珀色快车调度警示灯',
    accentColor: '#F59E0B',
  },
  roof_lantern: {
    id: 'roof_lantern',
    name: '福运红灯笼',
    slot: 'roof',
    slotLabel: '车顶',
    price: 70,
    description: '车顶挂起喜庆的节庆双红灯笼',
    accentColor: '#EF4444',
  },
  // 3 车头装饰
  front_wings: {
    id: 'front_wings',
    name: '镀铬飞翼徽',
    slot: 'front',
    slotLabel: '车头',
    price: 50,
    description: '驾驶室前方镶嵌闪亮银翼车标',
    accentColor: '#38BDF8',
  },
  front_clover: {
    id: 'front_clover',
    name: '幸运四叶草',
    slot: 'front',
    slotLabel: '车头',
    price: 45,
    description: '车头点缀翠绿像素四叶草徽记',
    accentColor: '#4ADE80',
  },
  front_dragon: {
    id: 'front_dragon',
    name: '祥云金龙头',
    slot: 'front',
    slotLabel: '车头',
    price: 85,
    description: '黄金祥云龙首装饰，霸气开路',
    accentColor: '#FACC15',
  },
  // 3 车身装饰
  side_neon: {
    id: 'side_neon',
    name: '极光电光带',
    slot: 'side',
    slotLabel: '车身',
    price: 60,
    description: '车身下沿点亮青紫渐变极光灯条',
    accentColor: '#22D3EE',
  },
  side_cherry: {
    id: 'side_cherry',
    name: '落樱花瓣贴',
    slot: 'side',
    slotLabel: '车身',
    price: 55,
    description: '车厢外侧点缀纷飞粉色像素樱花',
    accentColor: '#FB7185',
  },
  side_banner: {
    id: 'side_banner',
    name: '星辉锦旗条',
    slot: 'side',
    slotLabel: '车身',
    price: 75,
    description: '车身环绕金星荣耀涂装徽带',
    accentColor: '#FBBF24',
  },
};

export const TRAIN_DECORATION_LIST: TrainDecorMeta[] = Object.values(TRAIN_DECORATIONS);

export const STREAK_MILESTONES: StreakMilestoneReward[] = [
  {
    days: 5,
    title: '连续5天奖励',
    tickets: 40,
    props: { swap: 1, hint: 1 },
    trainModel: 'retro_dawn',
  },
  {
    days: 7,
    title: '连续7天奖励',
    tickets: 60,
    props: { remove: 1, shout: 1 },
    trainModel: 'ocean_express',
  },
  {
    days: 15,
    title: '连续15天终极礼',
    tickets: 120,
    props: { swap: 2, remove: 2, shout: 2, hint: 2 },
    trainModel: 'neon_night',
  },
];
