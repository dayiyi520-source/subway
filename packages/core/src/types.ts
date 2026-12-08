export type DestinationId = 'park' | 'beach' | 'campus' | 'nightmarket' | 'techpark';

export type ProfessionId =
  | 'courier'
  | 'nurse'
  | 'student'
  | 'pupil'
  | 'commuter'
  | 'inspector'
  | 'doctor'
  | 'delivery'
  | 'elder'
  | 'photographer'
  | 'runner'
  | 'musician'
  | 'shopper'
  | 'coder'
  | 'tourist';

export type SpecialRole = 'normal' | 'cutter' | 'hogger';

export type PropType = 'swap' | 'remove' | 'shout' | 'hint' | 'pause';

export type CodexRarity = 'legendary' | 'rare' | 'common';

export type CodexRoleKey =
  | 'vip'
  | 'inspector'
  | 'doctor'
  | 'nurse'
  | 'courier'
  | 'pupil'
  | 'frozen'
  | 'umbrella'
  | 'student'
  | 'cutter'
  | 'hogger'
  | 'commuter'
  | 'delivery'
  | 'elder'
  | 'photographer'
  | 'runner'
  | 'musician'
  | 'shopper'
  | 'coder'
  | 'tourist';

export type GameScreenState =
  | 'TITLE_MENU'
  | 'LEVEL_SELECT'
  | 'ACHIEVEMENTS'
  | 'LEADERBOARD'
  | 'SHOP'
  | 'PLAYING'
  | 'PAUSED'
  | 'SIMULATED_AD'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'ENDLESS_OVER';

export type PassengerSubclassType =
  | 'standard'
  | 'thermos_uncle'
  | 'sunglasses_kid'
  | 'lovey_dovey_couple'
  | 'seat_hogger';

export interface Passenger {
  id: string;
  destination: DestinationId | null; // null only for 'hogger' (霸座者)
  profession: ProfessionId;
  role: SpecialRole;
  seatCost?: 1 | 2; // 背包学生占用 2 个车厢座位，其余默认 1
  pairId?: string; // 小学生手拉手配对标识：相邻同 pairId 一起上车
  cutterMovesLeft?: number; // Counts down each boarding action until cutter jumps ahead
  umbrellaHidden?: boolean; // Temporary rain occlusion
  isVip?: boolean; // 重要人物：在站台时定期变换目的地，上车后锁定，必须上车否则失败
  vipShiftSeconds?: number; // 距离下次目的地变换的秒数
  frozenClicksLeft?: number; // 冻结车票：需其他乘客上车 N 次后解冻才可上车
  subclassType?: PassengerSubclassType; // 乘客子类：'thermos_uncle' | 'sunglasses_kid' | 'lovey_dovey_couple' | 'seat_hogger'
  moveSpeed?: number; // 移动速度倍率 (大爷 0.6x 慢踱, 熊孩子 1.6x 冲刺, 情侣 1.0x 同步)
  moveTrait?: string; // 移动特性描述
}

export interface PropCounts {
  swap: number;
  remove: number;
  shout: number;
  hint: number;
}

export interface DetourRule {
  triggerAtDelivered: number;
  newRouteStops: DestinationId[];
  message: string;
}

export interface SkipStopPhase {
  minDelivered: number;
  skippedStops: DestinationId[];
  message: string;
}

export interface SkipStopRule {
  phases: SkipStopPhase[];
}

export interface MatchTimeBonus {
  baseSeconds: number; // e.g. +2s per trio match
  comboSeconds: number; // e.g. +3s when combo >= 2
}

export interface LevelConfig {
  id: number;
  name: string;
  stageLabel: string;
  subtitle: string;
  routeName: string;
  routeStops: DestinationId[];
  timerSeconds: number | null; // null = no timer (tutorial levels 1-2)
  targetDelivered: number;
  lanes: Passenger[][]; // lanes[laneIdx][0] is the front-most passenger
  surgePool?: Passenger[]; // 高峰潮汐：站外候车波次，随着站台空位动态补入队尾
  surgeTriggerRemaining?: number; // 当站台总人数 <= 此值时涌入下一波潮汐
  props: PropCounts;
  hasCourier: boolean;
  hasNurse: boolean;
  hasStudentBackpack?: boolean;
  hasPupilPair?: boolean;
  hasTroublemakers: boolean;
  vipEligible?: boolean; // 第 15 关起进入随机 VIP 概率池
  allowSimulatedAd: boolean;
  tutorialTip?: string;
  detourRule?: DetourRule;
  skipStopRule?: SkipStopRule;
  matchTimeBonus?: MatchTimeBonus;
  starTimeThresholds?: [number, number]; // [3-star remaining sec, 2-star remaining sec]
}

export interface HintRecommendation {
  type: 'board' | 'remove' | 'swap' | 'shout';
  laneIndices?: number[];
  seatIndex?: number;
  message: string;
}

export type TrainModelId =
  | 'classic_blue'
  | 'retro_dawn'
  | 'ocean_express'
  | 'neon_night'
  | 'midnight_gold'
  | 'starlight_bullet'
  | 'sakura_tram';

export type TrainDecorSlot = 'roof' | 'front' | 'side';

export type TrainDecorId =
  | 'roof_cat_ears'
  | 'roof_beacon'
  | 'roof_lantern'
  | 'front_wings'
  | 'front_clover'
  | 'front_dragon'
  | 'side_neon'
  | 'side_cherry'
  | 'side_banner';

export interface DailyTaskState {
  taskDate: string; // YYYY-MM-DD local date key for daily task progress
  checkedInToday: boolean;
  checkInAdClaimed: boolean;
  deliveredToday: number; // goal: 40
  deliver40Claimed: boolean;
  endlessClearsToday: number; // goal: 20
  endless20Claimed: boolean;
  allCompletedToday: boolean;
  todayBonusProp?: keyof PropCounts;
  streakDays: number; // consecutive days completing all 3 daily tasks
  lastFullCompleteDate?: string;
  milestone5Claimed?: boolean;
  milestone7Claimed?: boolean;
  milestone15Claimed?: boolean;
}

export type BroadcastDialect = 'mandarin' | 'cantonese' | 'sichuan' | 'dongbei';

export interface SaveData {
  unlockedLevel: number;
  stars: Record<number, number>;
  tickets: number;
  endlessBestDelivered: number;
  endlessBestCombo: number;
  endlessBestStops: number;
  campaignBestCombo: number;
  totalDelivered: number;
  codexStats: Partial<Record<CodexRoleKey, number>>;
  muted: boolean;
  dialect?: BroadcastDialect;
  vipMissedStreak: number; // 连续未触发重要人物的关卡次数（>5关升至50%，>10关下关100%必出）
  playerName?: string;
  playerCity?: string;
  lastCityChangeDate?: string;
  lastCheckInDate?: string;
  ownedProps?: PropCounts;
  unlockedTrainModels?: TrainModelId[];
  equippedTrainModel?: TrainModelId;
  unlockedDecorations?: TrainDecorId[];
  equippedDecorations?: Partial<Record<TrainDecorSlot, TrainDecorId>>;
  dailyTask?: DailyTaskState;
}

export type RewardedAdPlacement =
  | 'revive'
  | 'double_victory'
  | 'double_checkin'
  | 'prop_refill';

export type BannerAdPlacement =
  | 'menu_bottom'
  | 'level_select_bottom'
  | 'modal_bottom';

export type InterstitialAdPlacement = 'next_level';

export interface IaaAdUnitConfig {
  rewarded?: Partial<Record<RewardedAdPlacement, string>> & { default?: string };
  banner?: Partial<Record<BannerAdPlacement, string>> & { default?: string };
  interstitial?: Partial<Record<InterstitialAdPlacement, string>> & { default?: string };
}

export interface RewardedAdShowResult {
  supported: boolean;
  rewarded: boolean;
  cancelled?: boolean;
  error?: string;
}

export interface AdRewardContext {
  kind: 'revive' | 'double_tickets' | 'double_checkin' | 'prop_refill';
  baseTickets?: number;
  propId?: keyof PropCounts;
  rewardSummary?: string;
  onComplete: () => void;
}

export type MorningRushMoodKey =
  | 'clutch'
  | 'revive'
  | 'evict'
  | 'combo'
  | 'cutter'
  | 'zero_prop'
  | 'endless'
  | 'smooth'
  | 'fail';

export interface MorningRushBattleReportInput {
  outcome: 'victory' | 'fail';
  isEndless: boolean;
  levelId: number;
  routeName: string;
  delivered: number;
  stopsCleared: number;
  maxCombo: number;
  hoggersEvicted: number;
  cuttersStopped: number;
  propsUsedCount: number;
  endTimeLeft: number | null;
  victoryStars: number;
  reviveUsed: boolean;
  dialect: BroadcastDialect;
  seedVariant?: number;
}

export interface MorningRushBattleReport {
  mood: MorningRushMoodKey;
  lineTag: string;
  achievementBadge: string;
  personaTitle: string;
  summaryLine: string;
  dialect: BroadcastDialect;
  dialectLabel: string;
  dialectQuote: string;
  accentTone: 'gold' | 'emerald' | 'rose' | 'sky';
  stats: Array<{ label: string; value: string }>;
  shareTitle: string;
  shareQuery: string;
  copyText: string;
  seedVariant: number;
}

export interface ShareReportPayload {
  title: string;
  query: string;
  copyText: string;
}

export interface ShareReportResult {
  shared: boolean;
  channel: 'wechat' | 'clipboard' | 'preview';
}
