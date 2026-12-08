import {
  AdRewardContext,
  BannerAdPlacement,
  BroadcastDialect,
  CODEX_ENTRIES,
  CodexRarity,
  CodexRoleKey,
  createLevels,
  DAILY_TASK_CONFIG,
  DailyTaskState,
  DESTINATIONS,
  DestinationId,
  DetourRule,
  DIALECT_LABELS,
  DIALECT_ORDER,
  findAutoClearSequence,
  findBestHintMove,
  findMatchableTrio,
  formatChineseDate,
  GameScreenState,
  generateEndlessWave,
  generateMorningRushBattleReport,
  getPassengerSeatCost,
  getTodayDateKey,
  getUsedSeats,
  getYesterdayDateKey,
  HintRecommendation,
  InterstitialAdPlacement,
  LevelConfig,
  MECHANIC_INTROS,
  MechanicIntroData,
  MorningRushBattleReport,
  Passenger,
  PRESET_NICKNAMES,
  PropCounts,
  PropType,
  RewardedAdPlacement,
  RewardedAdShowResult,
  SaveData,
  ShareReportPayload,
  ShareReportResult,
  SkipStopRule,
  STREAK_MILESTONES,
  TOTAL_LEVELS,
  TRAIN_DECORATIONS,
  TRAIN_MODEL_LIST,
  TRAIN_MODELS,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
  UNCLE_LINES,
  UncleVoiceCategory,
  METRO_CITIES,
  MetroCityName,
  PassengerSubclassType,
  ProfessionId,
  SpecialRole,
} from '../../../../packages/core/src/index';

export type {
  DestinationId,
  GameScreenState,
  Passenger,
  PassengerSubclassType,
  ProfessionId,
  PropCounts,
  PropType,
  SpecialRole,
} from '../../../../packages/core/src/index';

export type SoundEffectName =
  | 'board'
  | 'alight'
  | 'combo'
  | 'prop'
  | 'click'
  | 'fail'
  | 'victory'
  | 'thaw'
  | 'surge'
  | 'hogger_evict'
  | 'shout'
  | 'vip'
  | 'arrive'
  | 'depart'
  | 'cut_in';

export interface PlatformBridge {
  loadData(key: string): string | null;
  saveData(key: string, value: string): void;
  playSound(name: SoundEffectName, combo?: number): void;
  setMuted(muted: boolean): void;
  speakLine(text: string, dialect: BroadcastDialect): void;
  syncCloudScore(save: SaveData): void;
  vibrate(kind: 'short' | 'long'): void;
  hasRealRewardedAd?: (placement: RewardedAdPlacement) => boolean;
  showRewardedAd?: (placement: RewardedAdPlacement) => Promise<RewardedAdShowResult>;
  showBannerAd?: (placement: BannerAdPlacement) => void;
  hideBannerAd?: () => void;
  showInterstitialAd?: (placement: InterstitialAdPlacement) => Promise<boolean>;
  shareBattleReport?: (payload: ShareReportPayload) => Promise<ShareReportResult>;
}

export type PreviewAnglePreset = 'side' | 'isometric' | 'front' | 'top';

export interface EjectParticle {
  x: number; // normalized 0..1 relative to train card
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: 'coin' | 'spark' | 'confetti' | 'passenger';
  rot?: number;
  spin?: number;
}

export interface BroadcastShockwave {
  id: number;
  age: number;
  duration: number;
  color: string;
  maxRadius: number;
}

export interface EvictedHoggerBlast {
  passenger: Passenger;
  seatUnitStart: number;
  seatCost: number;
  maxSeatsSnapshot: number;
  age: number;
  duration: number;
  shakePhaseDuration: number;
  dirX: number;
  dirY: number;
}

export interface FloatingComicTag {
  id: number;
  text: string;
  color: string;
  bgColor: string;
  zone: 'carriage' | 'lane' | 'center';
  slotRatioX: number;
  slotRatioY: number;
  age: number;
  duration: number;
  scalePop: number;
}

export interface ShoutWaveEffect {
  age: number;
  duration: number;
}

export interface ComboPopupState {
  combo: number;
  ttl: number;
  maxTtl: number;
  destination: DestinationId;
}

export interface BannerFeedback {
  text: string;
  tone: 'emerald' | 'amber' | 'teal' | 'rose';
  ttl: number;
}

export interface AttendantQuote {
  text: string;
  dialect: BroadcastDialect;
  id: number;
  ttl: number;
}

export interface VoiceBubbleAnchor {
  kind: 'megaphone' | 'passenger';
  passengerId?: string;
  seatIndex?: number;
  laneIdx?: number;
  posIdx?: number;
}

export interface VoiceBubblePrompt {
  id: number;
  text: string;
  dialect: BroadcastDialect;
  speaker: 'attendant' | 'thermos_uncle' | 'sunglasses_kid' | 'couple';
  ttl: number;
  maxTtl: number;
  priority: 'normal' | 'urgent';
  tone: 'amber' | 'emerald' | 'rose' | 'teal';
  anchor: VoiceBubbleAnchor;
}

export interface ToastMessage {
  text: string;
  ok: boolean;
  ttl: number;
}

const SAVE_KEY = 'next_stop_dont_squeeze_save_v1';
const PROP_KEYS: Array<keyof PropCounts> = ['swap', 'remove', 'shout', 'hint'];
const PROP_CN_NAMES: Record<keyof PropCounts, string> = {
  swap: '挤一挤',
  remove: '请下车',
  shout: '司机喊话',
  hint: '提示',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function addProps(
  base: PropCounts | undefined,
  delta: Partial<PropCounts> | undefined,
  mult = 1
): PropCounts {
  return {
    swap: (base?.swap ?? 0) + (delta?.swap ?? 0) * mult,
    remove: (base?.remove ?? 0) + (delta?.remove ?? 0) * mult,
    shout: (base?.shout ?? 0) + (delta?.shout ?? 0) * mult,
    hint: (base?.hint ?? 0) + (delta?.hint ?? 0) * mult,
  };
}

export function createFreshDailyTaskState(todayKey: string): DailyTaskState {
  return {
    taskDate: todayKey,
    checkedInToday: false,
    checkInAdClaimed: false,
    deliveredToday: 0,
    deliver40Claimed: false,
    endlessClearsToday: 0,
    endless20Claimed: false,
    allCompletedToday: false,
    streakDays: 0,
  };
}

export function normalizeDailyTaskForToday(
  prevTask: Partial<DailyTaskState> | undefined,
  todayKey: string
): DailyTaskState {
  const yesterdayKey = getYesterdayDateKey(todayKey);
  const lastFull = prevTask?.lastFullCompleteDate;
  const activeStreak =
    lastFull === todayKey || lastFull === yesterdayKey ? prevTask?.streakDays ?? 0 : 0;

  if (prevTask && prevTask.taskDate === todayKey) {
    return {
      taskDate: todayKey,
      checkedInToday: Boolean(prevTask.checkedInToday),
      checkInAdClaimed: Boolean(prevTask.checkInAdClaimed),
      deliveredToday: prevTask.deliveredToday ?? 0,
      deliver40Claimed: Boolean(prevTask.deliver40Claimed),
      endlessClearsToday: prevTask.endlessClearsToday ?? 0,
      endless20Claimed: Boolean(prevTask.endless20Claimed),
      allCompletedToday: Boolean(prevTask.allCompletedToday),
      todayBonusProp: prevTask.todayBonusProp,
      streakDays: prevTask.streakDays ?? activeStreak,
      lastFullCompleteDate: lastFull,
      milestone5Claimed: Boolean(prevTask.milestone5Claimed),
      milestone7Claimed: Boolean(prevTask.milestone7Claimed),
      milestone15Claimed: Boolean(prevTask.milestone15Claimed),
    };
  }

  return {
    ...createFreshDailyTaskState(todayKey),
    streakDays: activeStreak,
    lastFullCompleteDate: lastFull,
    milestone5Claimed: Boolean(prevTask?.milestone5Claimed),
    milestone7Claimed: Boolean(prevTask?.milestone7Claimed),
    milestone15Claimed: Boolean(prevTask?.milestone15Claimed),
  };
}

function createDefaultSave(): SaveData {
  return {
    unlockedLevel: 1,
    stars: {},
    tickets: 20,
    endlessBestDelivered: 0,
    endlessBestCombo: 0,
    endlessBestStops: 0,
    campaignBestCombo: 0,
    totalDelivered: 0,
    codexStats: {},
    muted: false,
    dialect: 'mandarin',
    vipMissedStreak: 0,
    playerName: '站台调度员',
    ownedProps: { swap: 0, remove: 0, shout: 0, hint: 0 },
    unlockedTrainModels: ['classic_blue'],
    equippedTrainModel: 'classic_blue',
    unlockedDecorations: [],
    equippedDecorations: {},
    dailyTask: createFreshDailyTaskState(getTodayDateKey()),
  };
}

/* ==================== 1. PASSENGER OBJECT MODEL (零 DOM 纯模型) ==================== */
export type PassengerSeatUnits = 1 | 2;

export interface PassengerModelOptions {
  profession?: Passenger['profession'];
  role?: Passenger['role'];
  seatCost?: PassengerSeatUnits;
  pairId?: string;
  cutterMovesLeft?: number;
  umbrellaHidden?: boolean;
  isVip?: boolean;
  vipShiftSeconds?: number;
  frozenClicksLeft?: number;
  subclassType?: PassengerSubclassType;
  moveSpeed?: number;
  moveTrait?: string;
}

/** 乘客基类（Pure Base Passenger） */
export class BasePassenger implements Passenger {
  public id: string;
  public destination: DestinationId | null;
  public profession: ProfessionId;
  public role: SpecialRole;
  public seatCost?: 1 | 2;
  public pairId?: string;
  public cutterMovesLeft?: number;
  public umbrellaHidden?: boolean;
  public isVip?: boolean;
  public vipShiftSeconds?: number;
  public frozenClicksLeft?: number;
  public subclassType: PassengerSubclassType;
  public moveSpeed: number;
  public moveTrait: string;

  constructor(
    id: string,
    destination: DestinationId | null,
    options: PassengerModelOptions = {}
  ) {
    this.id = id;
    this.role = options.role ?? 'normal';
    this.destination = this.role === 'hogger' ? null : destination;
    this.profession = options.profession ?? 'commuter';
    this.seatCost = options.seatCost;
    this.pairId = options.pairId;
    this.cutterMovesLeft = this.role === 'cutter' ? options.cutterMovesLeft ?? 3 : options.cutterMovesLeft;
    this.umbrellaHidden = options.umbrellaHidden;
    this.isVip = options.isVip;
    this.vipShiftSeconds = options.vipShiftSeconds;
    this.frozenClicksLeft = options.frozenClicksLeft;
    this.subclassType = options.subclassType ?? 'standard';
    this.moveSpeed = options.moveSpeed ?? 1.0;
    this.moveTrait = options.moveTrait ?? '标准步速排队';
  }
}

/**
 * 乘客子类 1：拿保温杯的油腻大爷 (ThermosUnclePassenger)
 * 移动属性：慢悠悠踱步走，速度倍率 0.6x，手持保温杯淡定品茶
 */
export class ThermosUnclePassenger extends BasePassenger {
  public thermosTeaTemp: number;
  public sipCount: number;

  constructor(
    id: string,
    destination: DestinationId | null,
    options: PassengerModelOptions = {}
  ) {
    super(id, destination, {
      ...options,
      profession: options.profession ?? 'elder',
      role: options.role ?? 'normal',
      subclassType: 'thermos_uncle',
      moveSpeed: options.moveSpeed ?? 0.6,
      moveTrait: options.moveTrait ?? '慢悠悠品茶踱步 (0.6x)',
    });
    this.thermosTeaTemp = 85;
    this.sipCount = 0;
  }

  public takeSip(): string {
    this.sipCount++;
    this.thermosTeaTemp = Math.max(45, this.thermosTeaTemp - 3);
    return '咕嘟...大爷慢悠悠呷了一口枸杞浓茶';
  }
}

/**
 * 乘客子类 2：戴墨镜的熊孩子 (SunglassesKidPassenger)
 * 移动属性：戴着酷炫黑超墨镜，身手敏捷冲刺，速度倍率 1.6x，躁动不安
 */
export class SunglassesKidPassenger extends BasePassenger {
  public sunglassesTint: string;
  public dashCount: number;

  constructor(
    id: string,
    destination: DestinationId | null,
    options: PassengerModelOptions = {}
  ) {
    super(id, destination, {
      ...options,
      profession: options.profession ?? 'runner',
      role: options.role ?? (options.cutterMovesLeft ? 'cutter' : 'normal'),
      cutterMovesLeft: options.cutterMovesLeft ?? (options.role === 'cutter' ? 2 : undefined),
      subclassType: 'sunglasses_kid',
      moveSpeed: options.moveSpeed ?? 1.6,
      moveTrait: options.moveTrait ?? '戴墨镜敏捷冲刺 (1.6x)',
    });
    this.sunglassesTint = '#0F172A';
    this.dashCount = 0;
  }

  public dash(): string {
    this.dashCount++;
    return '戴墨镜的熊孩子蹭地一下敏捷钻了过去！';
  }
}

/**
 * 乘客子类 3：腻腻歪歪的情侣 (LoveyDoveyCouplePassenger)
 * 移动属性：双人必须绑定一致行动，占用 2 个席位，步调一致粘合双人同行
 */
export class LoveyDoveyCouplePassenger extends BasePassenger {
  public partnerId: string | null;
  public affectionScore: number;

  constructor(
    id: string,
    destination: DestinationId | null,
    pairId: string,
    partnerId?: string,
    options: PassengerModelOptions = {}
  ) {
    super(id, destination, {
      ...options,
      profession: options.profession ?? 'pupil',
      role: options.role ?? 'normal',
      pairId,
      subclassType: 'lovey_dovey_couple',
      moveSpeed: options.moveSpeed ?? 1.0,
      moveTrait: options.moveTrait ?? '步调一致双人同行 (绑定行动)',
    });
    this.partnerId = partnerId ?? null;
    this.affectionScore = 100;
  }

  public sweetTalk(): string {
    return '“亲爱的，挤地铁也要和你紧紧黏在一起~”';
  }
}

/**
 * 乘客子类 4：霸座者 (SeatHoggerPassenger)
 * 特性：占据地铁座位且没有目的地，不会随普通三人消除移除，
 * 必须使用【请下车】道具触发大叔广播轰飞后才会离开车厢，增加策略性挑战。
 */
export class SeatHoggerPassenger extends BasePassenger {
  public readonly canNormalEliminate = false;
  public readonly requiresBroadcastEviction = true;
  public evictedByBroadcast = false;

  constructor(
    id: string,
    options: PassengerModelOptions = {}
  ) {
    super(id, null, {
      ...options,
      profession: options.profession ?? 'commuter',
      role: 'hogger',
      subclassType: 'seat_hogger',
      moveSpeed: options.moveSpeed ?? 0.5,
      moveTrait: options.moveTrait ?? '死赖占座不消，需【请下车】轰飞',
    });
    this.destination = null;
  }

  public evictByBroadcast(): string {
    this.evictedByBroadcast = true;
    return '“站务全车广播点名批评！霸座者灰溜溜起身下车了！”';
  }
}

export function isSeatHogger(passenger: Passenger): boolean {
  return passenger.role === 'hogger' || passenger.subclassType === 'seat_hogger';
}

export function createPassengerModel(
  id: string,
  destination: DestinationId | null,
  options: PassengerModelOptions = {}
): Passenger {
  if (options.role === 'hogger' || options.subclassType === 'seat_hogger') {
    return new SeatHoggerPassenger(id, options);
  }
  if (options.subclassType === 'thermos_uncle') {
    return new ThermosUnclePassenger(id, destination, options);
  }
  if (options.subclassType === 'sunglasses_kid') {
    return new SunglassesKidPassenger(id, destination, options);
  }
  if (options.subclassType === 'lovey_dovey_couple' && options.pairId) {
    return new LoveyDoveyCouplePassenger(id, destination, options.pairId, undefined, options);
  }
  return new BasePassenger(id, destination, options);
}

export function createThermosUncle(
  id: string,
  destination: DestinationId,
  options: PassengerModelOptions = {}
): ThermosUnclePassenger {
  return new ThermosUnclePassenger(id, destination, options);
}

export function createSunglassesKid(
  id: string,
  destination: DestinationId,
  options: PassengerModelOptions = {}
): SunglassesKidPassenger {
  return new SunglassesKidPassenger(id, destination, options);
}

export function createLoveyDoveyCouple(
  idPrefix: string,
  destination: DestinationId,
  options: PassengerModelOptions = {}
): [LoveyDoveyCouplePassenger, LoveyDoveyCouplePassenger] {
  const pairId = `couple_${idPrefix}_${Math.random().toString(36).slice(2, 6)}`;
  const p1 = new LoveyDoveyCouplePassenger(`${idPrefix}_1`, destination, pairId, `${idPrefix}_2`, options);
  const p2 = new LoveyDoveyCouplePassenger(`${idPrefix}_2`, destination, pairId, `${idPrefix}_1`, options);
  return [p1, p2];
}

export function createSeatHogger(
  id: string,
  options: PassengerModelOptions = {}
): SeatHoggerPassenger {
  return new SeatHoggerPassenger(id, options);
}

/**
 * 遍历候车队列，根据关卡和角色特征赋予新乘客子类：
 * - 拿保温杯的油腻大爷 (ThermosUnclePassenger)
 * - 戴墨镜的熊孩子 (SunglassesKidPassenger)
 * - 腻腻歪歪的情侣 (LoveyDoveyCouplePassenger)
 * - 霸座者 (SeatHoggerPassenger)
 * 保障既有目的地分配与消除解法不变。
 */
export function enrichLanesWithSubclasses(
  lanes: Passenger[][],
  levelId: number = 1
): Passenger[][] {
  let uncleAdded = false;
  let kidAdded = false;

  return lanes.map((col) => {
    const updatedCol: Passenger[] = [];
    for (let r = 0; r < col.length; r++) {
      const p = col[r];
      // If already a subclass instance, preserve
      if (p.subclassType && p.subclassType !== 'standard') {
        updatedCol.push(p);
        continue;
      }

      // Seat hogger role -> SeatHoggerPassenger
      if (p.role === 'hogger') {
        updatedCol.push(
          new SeatHoggerPassenger(p.id, {
            ...p,
            role: 'hogger',
            subclassType: 'seat_hogger',
          })
        );
        continue;
      }

      // Check if candidate for couple
      if (p.pairId) {
        updatedCol.push(
          new LoveyDoveyCouplePassenger(
            p.id,
            p.destination,
            p.pairId,
            undefined,
            { ...p, subclassType: 'lovey_dovey_couple' }
          )
        );
        continue;
      }

      // Check if candidate for Thermos Uncle: profession elder
      if (p.profession === 'elder') {
        updatedCol.push(
          new ThermosUnclePassenger(p.id, p.destination, {
            ...p,
            subclassType: 'thermos_uncle',
            moveSpeed: 0.6,
            moveTrait: '慢悠悠品茶踱步 (0.6x)',
          })
        );
        uncleAdded = true;
        continue;
      }

      // Check if candidate for Sunglasses Kid: role cutter or profession runner
      if (p.role === 'cutter' || p.profession === 'runner') {
        updatedCol.push(
          new SunglassesKidPassenger(p.id, p.destination, {
            ...p,
            subclassType: 'sunglasses_kid',
            moveSpeed: 1.6,
            moveTrait: '戴墨镜敏捷冲刺 (1.6x)',
          })
        );
        kidAdded = true;
        continue;
      }

      // In levels >= 1, if no uncle or kid added yet and row >= 1, selectively upgrade suitable commuter
      if (levelId >= 1 && !uncleAdded && r >= 1 && p.role === 'normal' && !p.isVip && !p.pairId && p.seatCost !== 2) {
        updatedCol.push(
          new ThermosUnclePassenger(p.id, p.destination, {
            ...p,
            subclassType: 'thermos_uncle',
            moveSpeed: 0.6,
            moveTrait: '慢悠悠品茶踱步 (0.6x)',
          })
        );
        uncleAdded = true;
        continue;
      }

      if (levelId >= 1 && !kidAdded && r >= 1 && p.role === 'normal' && !p.isVip && !p.pairId && p.seatCost !== 2) {
        updatedCol.push(
          new SunglassesKidPassenger(p.id, p.destination, {
            ...p,
            subclassType: 'sunglasses_kid',
            moveSpeed: 1.6,
            moveTrait: '戴墨镜敏捷冲刺 (1.6x)',
          })
        );
        kidAdded = true;
        continue;
      }

      updatedCol.push(p);
    }
    return updatedCol;
  });
}

/**
 * 语音触发管理器 (VoiceTriggerManager)
 * 当乘客消除或触发特定逻辑时，随机播放方言风格的文字气泡提示（如“后面别挤了！”或“中间都是空的！”）。
 * 【强制规范】：方言不要 AI 合成，纯 Canvas 文字气泡呈现 + 本地轻快音效，绝不调用外部语音接口。
 */
export class VoiceTriggerManager {
  private bridge: PlatformBridge;
  private promptSeq = 0;
  private lastTriggerTime = -999;
  private cooldownSec = 0.8;

  constructor(bridge: PlatformBridge) {
    this.bridge = bridge;
  }

  /**
   * 乘客三人消除时触发方言气泡提示
   * 包含“后面别挤了！”、“中间都是空的！”等经典地铁方言警句
   */
  public triggerEliminationQuote(
    dialect: BroadcastDialect = 'mandarin',
    combo = 1,
    clockTime = 0
  ): VoiceBubblePrompt {
    const classicDialectLines: Record<BroadcastDialect, string[]> = {
      mandarin: [
        '后面别挤了！往里走，中间都是空的！',
        '后面别挤了！',
        '中间都是空的！',
        '滴——到站！刷卡喷射下车，别磨蹭！',
        '先下后上，里面还能站三个瘦的！',
        '全车透心凉！车厢中间全腾空了！',
      ],
      cantonese: [
        '後面咪再逼啦！行入啲，中間大把位呀！',
        '後面咪再逼啦！',
        '中間大把位呀！',
        '嘀——到站！拍卡落車，唔好阻住後面！',
        '開門放水！三位靚仔靚女飛快彈落車！',
      ],
      sichuan: [
        '莫挤莫挤！往里头走嘛，中间空得很！',
        '莫挤莫挤！',
        '中间空得很！',
        '滴——到站咯！麻溜往下蹿，莫磨蹭！',
        '车门甩开咯！三位巴适下车，莫挡道！',
      ],
      dongbei: [
        '后边儿别嘎哈挤了！往里挪挪都是空座儿！',
        '后边儿别嘎哈挤了！',
        '往里挪挪都是空座儿！',
        '滴——到站！刷卡直接往下呲溜，利索点！',
        '开闸放人咯！三位麻溜下车腾地方！',
      ],
    };

    const lines = classicDialectLines[dialect] || classicDialectLines.mandarin;
    const text = lines[Math.floor(Math.random() * lines.length)];
    this.promptSeq++;
    this.lastTriggerTime = clockTime;
    const ttl = combo >= 2 ? 3.2 : 2.8;

    return {
      id: this.promptSeq,
      text,
      dialect,
      speaker: 'attendant',
      ttl,
      maxTtl: ttl,
      priority: combo >= 2 ? 'urgent' : 'normal',
      tone: combo >= 2 ? 'emerald' : 'amber',
      anchor: { kind: 'megaphone' },
    };
  }

  /**
   * 乘客上车或触发车厢事件时的方言气泡提示
   */
  public triggerBoardingQuote(
    dialect: BroadcastDialect,
    category: UncleVoiceCategory,
    clockTime = 0,
    force = false,
    anchor: VoiceBubbleAnchor = { kind: 'megaphone' }
  ): VoiceBubblePrompt | null {
    if (!force && clockTime - this.lastTriggerTime < this.cooldownSec) {
      return null;
    }
    const pool = UNCLE_LINES[dialect]?.[category] ?? UNCLE_LINES.mandarin[category];
    if (!pool || pool.length === 0) return null;
    const text = pool[Math.floor(Math.random() * pool.length)];
    this.promptSeq++;
    this.lastTriggerTime = clockTime;
    const ttl = 2.8;

    return {
      id: this.promptSeq,
      text,
      dialect,
      speaker: category === 'board_couple' ? 'couple' : 'attendant',
      ttl,
      maxTtl: ttl,
      priority: category === 'reject_full' ? 'urgent' : 'normal',
      tone: category === 'reject_full' ? 'rose' : category === 'board_couple' ? 'teal' : 'amber',
      anchor,
    };
  }

  /**
   * 触发专属子类角色（大爷品茶、熊孩子冲刺、情侣秀恩爱）的个性方言文字气泡
   */
  public triggerSubclassQuote(
    subclass: PassengerSubclassType,
    dialect: BroadcastDialect = 'mandarin',
    anchor: VoiceBubbleAnchor = { kind: 'passenger' }
  ): VoiceBubblePrompt {
    this.promptSeq++;
    if (subclass === 'thermos_uncle') {
      const quotes = [
        '拿保温杯的大爷：“咕嘟...不急不躁，慢悠悠喝口枸杞浓茶~”',
        '大爷淡定踱步：“早高峰挤啥呀，跟大爷我学学慢节奏~”',
      ];
      const ttl = 2.8;
      return {
        id: this.promptSeq,
        text: quotes[Math.floor(Math.random() * quotes.length)],
        dialect,
        speaker: 'thermos_uncle',
        ttl,
        maxTtl: ttl,
        priority: 'normal',
        tone: 'amber',
        anchor,
      };
    }
    if (subclass === 'sunglasses_kid') {
      const quotes = [
        '戴墨镜熊孩子：“蹭——看我黑超飞毛腿，先走一步咯！”',
        '熊孩子敏捷冲刺：“闪开闪开！戴墨镜的帅气冲锋！”',
      ];
      const ttl = 2.8;
      return {
        id: this.promptSeq,
        text: quotes[Math.floor(Math.random() * quotes.length)],
        dialect,
        speaker: 'sunglasses_kid',
        ttl,
        maxTtl: ttl,
        priority: 'normal',
        tone: 'teal',
        anchor,
      };
    }
    if (subclass === 'lovey_dovey_couple') {
      const quotes = [
        '腻歪小情侣：“亲爱的抓紧手，早高峰也要和你紧紧贴着~”',
        '小情侣甜言蜜语：“一口气占俩座，谁也不能把我们分开~”',
      ];
      const ttl = 2.8;
      return {
        id: this.promptSeq,
        text: quotes[Math.floor(Math.random() * quotes.length)],
        dialect,
        speaker: 'couple',
        ttl,
        maxTtl: ttl,
        priority: 'normal',
        tone: 'rose',
        anchor,
      };
    }
    const ttl = 2.5;
    return {
      id: this.promptSeq,
      text: '乘客：“滴——排好队，准备上车！”',
      dialect,
      speaker: 'attendant',
      ttl,
      maxTtl: ttl,
      priority: 'normal',
      tone: 'amber',
      anchor,
    };
  }

  public triggerCustomQuote(
    text: string,
    dialect: BroadcastDialect,
    speaker: VoiceBubblePrompt['speaker'] = 'attendant',
    tone: VoiceBubblePrompt['tone'] = 'amber',
    anchor: VoiceBubbleAnchor = { kind: 'megaphone' }
  ): VoiceBubblePrompt {
    this.promptSeq++;
    const ttl = 2.8;
    return {
      id: this.promptSeq,
      text,
      dialect,
      speaker,
      ttl,
      maxTtl: ttl,
      priority: 'normal',
      tone,
      anchor,
    };
  }
}

export function getPassengerSeatUnits(passenger: Passenger): PassengerSeatUnits {
  return getPassengerSeatCost(passenger);
}

export function getSeatedCapacityUsed(seats: Passenger[]): number {
  return getUsedSeats(seats);
}

export function isPassengerFrozen(passenger: Passenger): boolean {
  return (passenger.frozenClicksLeft ?? 0) > 0;
}

export function isPairedHandInHand(first: Passenger, second?: Passenger): boolean {
  return Boolean(
    first.pairId &&
      second?.pairId === first.pairId &&
      !isPassengerFrozen(first) &&
      !isPassengerFrozen(second)
  );
}

/* ==================== 2. QUEUE MANAGEMENT LOGIC (队列管理逻辑) ==================== */
export interface QueuePosition {
  laneIdx: number;
  posIdx: number;
}

export interface BoardingGroupPlan {
  passengers: Passenger[];
  seatCost: number;
  isPair: boolean;
}

export function resolveFrontBoardingGroup(lane: Passenger[]): BoardingGroupPlan | null {
  if (!lane || lane.length === 0) return null;
  const first = lane[0];
  if (isPassengerFrozen(first)) return null;
  const second = lane[1];
  const pair = isPairedHandInHand(first, second);
  const passengers = pair ? [first, second] : [first];
  const seatCost = passengers.reduce((sum, p) => sum + getPassengerSeatUnits(p), 0);
  return { passengers, seatCost, isPair: pair };
}

export function dequeueFrontFromLanes(
  lanesInput: Passenger[][],
  laneIdx: number,
  count: number
): { lanes: Passenger[][]; revealedUmbrella: boolean } {
  let revealedUmbrella = false;
  const nextLanes = lanesInput.map((col, idx) =>
    idx === laneIdx ? col.slice(count) : [...col]
  );
  if (nextLanes[laneIdx]?.[0]?.umbrellaHidden) {
    nextLanes[laneIdx][0] = { ...nextLanes[laneIdx][0], umbrellaHidden: false };
    revealedUmbrella = true;
  }
  return { lanes: nextLanes, revealedUmbrella };
}

export function enqueueToShortestLane(
  lanesInput: Passenger[][],
  passenger: Passenger
): { lanes: Passenger[][]; targetLaneIdx: number } {
  const nextLanes = lanesInput.map((col) => col.map((p) => ({ ...p })));
  if (nextLanes.length === 0) return { lanes: [[passenger]], targetLaneIdx: 0 };
  let shortestIdx = 0;
  for (let i = 1; i < nextLanes.length; i++) {
    if (nextLanes[i].length < nextLanes[shortestIdx].length) shortestIdx = i;
  }
  nextLanes[shortestIdx].push({ ...passenger, umbrellaHidden: false });
  return { lanes: nextLanes, targetLaneIdx: shortestIdx };
}

export function swapPassengersInQueues(
  lanesInput: Passenger[][],
  posA: QueuePosition,
  posB: QueuePosition
): { lanes: Passenger[][]; revealedUmbrellaCount: number } | null {
  const rawA = lanesInput[posA.laneIdx]?.[posA.posIdx];
  const rawB = lanesInput[posB.laneIdx]?.[posB.posIdx];
  if (!rawA || !rawB) return null;
  const nextLanes = lanesInput.map((col) => col.map((p) => ({ ...p })));
  const pA = { ...rawA };
  const pB = { ...rawB };
  let revealedUmbrellaCount = 0;

  if (posB.posIdx === 0) {
    if (pA.umbrellaHidden) revealedUmbrellaCount += 1;
    pA.umbrellaHidden = false;
  }
  if (posA.posIdx === 0) {
    if (pB.umbrellaHidden) revealedUmbrellaCount += 1;
    pB.umbrellaHidden = false;
  }

  nextLanes[posA.laneIdx][posA.posIdx] = pB;
  nextLanes[posB.laneIdx][posB.posIdx] = pA;
  return { lanes: nextLanes, revealedUmbrellaCount };
}

export function thawFrozenQueueTickets(lanesInput: Passenger[][]): {
  lanes: Passenger[][];
  thawedCount: number;
} {
  let thawedCount = 0;
  const nextLanes = lanesInput.map((col) =>
    col.map((p) => {
      if ((p.frozenClicksLeft ?? 0) > 0) {
        const nextLeft = (p.frozenClicksLeft ?? 1) - 1;
        if (nextLeft <= 0) {
          thawedCount += 1;
          return { ...p, frozenClicksLeft: undefined };
        }
        return { ...p, frozenClicksLeft: nextLeft };
      }
      return p;
    })
  );

  // Anti-softlock frozen guard: if every non-empty lane front is frozen, unfreeze the earliest one
  const nonEmptyCols = nextLanes.filter((c) => c.length > 0);
  if (nonEmptyCols.length > 0 && nonEmptyCols.every((c) => isPassengerFrozen(c[0]))) {
    let bestColIdx = -1;
    let minVal = Number.POSITIVE_INFINITY;
    nextLanes.forEach((c, idx) => {
      if (c.length > 0 && (c[0].frozenClicksLeft ?? 999) < minVal) {
        minVal = c[0].frozenClicksLeft ?? 999;
        bestColIdx = idx;
      }
    });
    if (bestColIdx >= 0) {
      nextLanes[bestColIdx][0] = {
        ...nextLanes[bestColIdx][0],
        frozenClicksLeft: undefined,
      };
      thawedCount += 1;
    }
  }

  return { lanes: nextLanes, thawedCount };
}

export function stepCuttersForward(lanesInput: Passenger[][]): {
  lanes: Passenger[][];
  someoneCut: boolean;
} {
  let someoneCut = false;
  const nextLanes = lanesInput.map((col) => {
    const updatedCol = [...col];
    for (let i = 1; i < updatedCol.length; i++) {
      const p = updatedCol[i];
      if (p.role !== 'cutter' || isPassengerFrozen(p)) continue;
      const left = (p.cutterMovesLeft ?? 3) - 1;
      if (left <= 0) {
        const mover: Passenger = { ...p, cutterMovesLeft: 3, umbrellaHidden: false };
        const prevPassenger = updatedCol[i - 1];
        let targetIdx = i - 1;
        if (
          i >= 2 &&
          prevPassenger.pairId &&
          updatedCol[i - 2]?.pairId === prevPassenger.pairId
        ) {
          targetIdx = i - 2;
        }
        updatedCol.splice(i, 1);
        updatedCol.splice(targetIdx, 0, mover);
        if (updatedCol[0]?.umbrellaHidden) {
          updatedCol[0] = { ...updatedCol[0], umbrellaHidden: false };
        }
        someoneCut = true;
      } else {
        updatedCol[i] = { ...p, cutterMovesLeft: left };
      }
    }
    return updatedCol;
  });
  return { lanes: nextLanes, someoneCut };
}

export interface DequeuePassengerResult {
  passengers: Passenger[];
  seatCost: number;
  isPair: boolean;
  revealedUmbrella: boolean;
}

export interface SpawnCutInOptions {
  cutInChance?: number;
  targetLaneIdx?: number;
  preserveUmbrella?: boolean;
  randomFn?: () => number;
}

export interface SpawnCutInResult {
  laneIdx: number;
  posIdx: number;
  didCutIn: boolean;
  revealedUmbrella: boolean;
  passenger: Passenger;
}

/**
 * 候车队列管理器 (`QueueManager`)：零 DOM 纯逻辑管理多条候车队列，
 * 提供查询、取出、入队、任意位置移动、换位及生成插队行为接口。
 */
export class QueueManager {
  private queues: Passenger[][];
  public defaultCutInChance = 0.28;

  constructor(initialLanes: Passenger[][] = []) {
    this.queues = initialLanes.map((col) => col.map((p) => ({ ...p })));
  }

  /** 使用新的多列队列快照替换当前全部候车队列。 */
  public setLanes(lanes: Passenger[][]): void {
    this.queues = lanes.map((col) => col.map((p) => ({ ...p })));
  }

  /** 获取全部候车队列数组。 */
  public getAllLanes(): Passenger[][] {
    return this.queues;
  }

  /** 获取候车队列总条数。 */
  public getLaneCount(): number {
    return this.queues.length;
  }

  /** 统计所有候车队列中的总人数。 */
  public getTotalWaitingCount(): number {
    return this.queues.reduce((sum, col) => sum + col.length, 0);
  }

  /** 获取指定序号的单条候车队列。 */
  public getLane(laneIdx: number): Passenger[] {
    return this.queues[laneIdx] ?? [];
  }

  /** 根据 `(laneIdx, posIdx)` 获取指定位置的乘客（不移除）。 */
  public getPassengerAt(laneIdx: number, posIdx: number): Passenger | null {
    return this.queues[laneIdx]?.[posIdx] ?? null;
  }

  /** 查看指定队列队首乘客（不移除）。 */
  public peekFrontPassenger(laneIdx: number): Passenger | null {
    return this.queues[laneIdx]?.[0] ?? null;
  }

  /** 根据乘客 ID 查找其所在的队列位置。 */
  public findPassengerPosition(passengerId: string): QueuePosition | null {
    for (let laneIdx = 0; laneIdx < this.queues.length; laneIdx++) {
      const posIdx = this.queues[laneIdx].findIndex((p) => p.id === passengerId);
      if (posIdx >= 0) return { laneIdx, posIdx };
    }
    return null;
  }

  /** 判断队列中是否存在满足条件的乘客。 */
  public hasPassenger(
    predicate: (passenger: Passenger, pos: QueuePosition) => boolean
  ): boolean {
    for (let laneIdx = 0; laneIdx < this.queues.length; laneIdx++) {
      const col = this.queues[laneIdx];
      for (let posIdx = 0; posIdx < col.length; posIdx++) {
        if (predicate(col[posIdx], { laneIdx, posIdx })) return true;
      }
    }
    return false;
  }

  /** 统计队列中满足条件的乘客人数。 */
  public countPassengers(
    predicate: (passenger: Passenger, pos: QueuePosition) => boolean
  ): number {
    let count = 0;
    for (let laneIdx = 0; laneIdx < this.queues.length; laneIdx++) {
      const col = this.queues[laneIdx];
      for (let posIdx = 0; posIdx < col.length; posIdx++) {
        if (predicate(col[posIdx], { laneIdx, posIdx })) count += 1;
      }
    }
    return count;
  }

  /** 解析队首当前可上车编组（自动处理冻结阻塞与手拉手双人成组）。 */
  public getFrontBoardingPlan(laneIdx: number): BoardingGroupPlan | null {
    return resolveFrontBoardingGroup(this.queues[laneIdx] ?? []);
  }

  /** 从指定队列队首取出乘客（或手拉手双人），并在后续乘客走到队首时自动揭开雨伞。 */
  public dequeueFront(laneIdx: number): DequeuePassengerResult | null {
    const plan = this.getFrontBoardingPlan(laneIdx);
    if (!plan) return null;
    const res = dequeueFrontFromLanes(this.queues, laneIdx, plan.passengers.length);
    this.queues = res.lanes;
    return {
      passengers: plan.passengers.map((p) => ({
        ...p,
        umbrellaHidden: false,
        frozenClicksLeft: undefined,
      })),
      seatCost: plan.seatCost,
      isPair: plan.isPair,
      revealedUmbrella: res.revealedUmbrella,
    };
  }

  /** 从任意队列指定位置移出一名乘客，若其后方带伞乘客顶到队首则自动揭伞。 */
  public removePassengerAt(
    pos: QueuePosition
  ): { removed: Passenger; revealedUmbrella: boolean } | null {
    const col = this.queues[pos.laneIdx];
    if (!col || !col[pos.posIdx]) return null;
    const nextLanes = this.queues.map((c) => c.map((p) => ({ ...p })));
    const [removed] = nextLanes[pos.laneIdx].splice(pos.posIdx, 1);
    let revealedUmbrella = false;
    if (nextLanes[pos.laneIdx][0]?.umbrellaHidden) {
      nextLanes[pos.laneIdx][0] = { ...nextLanes[pos.laneIdx][0], umbrellaHidden: false };
      revealedUmbrella = true;
    }
    this.queues = nextLanes;
    return { removed, revealedUmbrella };
  }

  /** 司机喊话：将所有候车队列中的乘客重新洗牌/排序一次。 */
  public shuffleQueues(): void {
    const allPassengers: Passenger[] = [];
    const lens = this.queues.map((col) => col.length);
    for (const col of this.queues) {
      for (const p of col) {
        allPassengers.push({ ...p });
      }
    }
    for (let i = allPassengers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allPassengers[i], allPassengers[j]] = [allPassengers[j], allPassengers[i]];
    }
    let idx = 0;
    this.queues = lens.map((len) => {
      const col: Passenger[] = [];
      for (let k = 0; k < len; k++) {
        if (idx < allPassengers.length) {
          col.push(allPassengers[idx++]);
        }
      }
      return col;
    });
  }

  /** 将乘客加入指定队列末尾（未指定或越界时自动加入最短队列），返回最终目标列下标。 */
  public enqueueToLane(
    passenger: Passenger,
    targetLaneIdx?: number,
    preserveUmbrella = false
  ): number {
    const nextPassenger: Passenger = preserveUmbrella
      ? { ...passenger }
      : { ...passenger, umbrellaHidden: false };

    if (this.queues.length === 0) {
      this.queues = [[nextPassenger]];
      return 0;
    }
    if (
      targetLaneIdx !== undefined &&
      targetLaneIdx >= 0 &&
      targetLaneIdx < this.queues.length
    ) {
      this.queues = this.queues.map((col, idx) =>
        idx === targetLaneIdx ? [...col, nextPassenger] : [...col]
      );
      return targetLaneIdx;
    }
    return this.enqueueToShortest(passenger, preserveUmbrella);
  }

  /** 将乘客加入当前人数最短的队列末尾，返回目标列下标。 */
  public enqueueToShortest(passenger: Passenger, preserveUmbrella = false): number {
    if (preserveUmbrella) {
      const nextLanes = this.queues.map((col) => col.map((p) => ({ ...p })));
      if (nextLanes.length === 0) {
        this.queues = [[{ ...passenger }]];
        return 0;
      }
      let shortestIdx = 0;
      for (let i = 1; i < nextLanes.length; i++) {
        if (nextLanes[i].length < nextLanes[shortestIdx].length) shortestIdx = i;
      }
      nextLanes[shortestIdx].push({ ...passenger });
      this.queues = nextLanes;
      return shortestIdx;
    }
    const res = enqueueToShortestLane(this.queues, passenger);
    this.queues = res.lanes;
    return res.targetLaneIdx;
  }

  /**
   * 将乘客从 `from` 位置移动到 `to` 位置（跨队列或同队列内部调整；
   * 若省略 `to.posIdx`，则移动到目标队列末尾），并处理队首雨伞显形。
   */
  public movePassenger(
    from: QueuePosition,
    to: { laneIdx: number; posIdx?: number }
  ): { movedPassenger: Passenger; revealedUmbrella: boolean } | null {
    const srcCol = this.queues[from.laneIdx];
    const dstCol = this.queues[to.laneIdx];
    if (!srcCol || !dstCol || !srcCol[from.posIdx]) return null;

    const nextLanes = this.queues.map((col) => col.map((p) => ({ ...p })));
    const [removed] = nextLanes[from.laneIdx].splice(from.posIdx, 1);

    const insertIdx =
      to.posIdx === undefined
        ? nextLanes[to.laneIdx].length
        : clamp(to.posIdx, 0, nextLanes[to.laneIdx].length);

    let revealedUmbrella = false;
    const placed: Passenger = { ...removed };
    if (insertIdx === 0 && placed.umbrellaHidden) {
      placed.umbrellaHidden = false;
      revealedUmbrella = true;
    }
    nextLanes[to.laneIdx].splice(insertIdx, 0, placed);

    if (nextLanes[from.laneIdx][0]?.umbrellaHidden) {
      nextLanes[from.laneIdx][0] = { ...nextLanes[from.laneIdx][0], umbrellaHidden: false };
      revealedUmbrella = true;
    }

    this.queues = nextLanes;
    return { movedPassenger: placed, revealedUmbrella };
  }

  /** 交换任意两位候车乘客的位置，并返回因换到队首而揭开的雨伞数量。 */
  public swapPassengers(
    posA: QueuePosition,
    posB: QueuePosition
  ): { revealedUmbrellaCount: number } | null {
    const res = swapPassengersInQueues(this.queues, posA, posB);
    if (!res) return null;
    this.queues = res.lanes;
    return { revealedUmbrellaCount: res.revealedUmbrellaCount };
  }

  /** 推进全队列冻结车票解冻倒计时（含防全体死锁保底解冻）。 */
  public thawFrozenTickets(): number {
    const res = thawFrozenQueueTickets(this.queues);
    this.queues = res.lanes;
    return res.thawedCount;
  }

  /** 推进候车队列中的插队熊孩子往前拱位（跳过手拉手小情侣）。 */
  public stepCuttersForward(): boolean {
    const res = stepCuttersForward(this.queues);
    this.queues = res.lanes;
    return res.someoneCut;
  }

  /** 揭开各队列前 `depth` 排乘客的雨伞遮挡（提示道具使用）。 */
  public revealFrontUmbrellas(depth = 4): boolean {
    const anyHidden = this.hasPassenger((p, pos) => pos.posIdx < depth && Boolean(p.umbrellaHidden));
    if (anyHidden) {
      this.queues = this.queues.map((col) =>
        col.map((p, idx) => (idx < depth && p.umbrellaHidden ? { ...p, umbrellaHidden: false } : p))
      );
    }
    return anyHidden;
  }

  /**
   * 插队核心逻辑：将新生成的乘客插入到已有非空队列的随机位置（支持跳过/保护手拉手情侣不拆散），
   * 返回插入位置与是否成功插队标记。
   */
  public insertPassengerAtRandomPos(
    passenger: Passenger,
    targetLaneIdx?: number,
    preserveUmbrella = false,
    randomFn: () => number = Math.random
  ): SpawnCutInResult {
    const nonEmptyIndices: number[] = [];
    for (let i = 0; i < this.queues.length; i++) {
      if (this.queues[i].length > 0) nonEmptyIndices.push(i);
    }

    const useLaneIdx =
      targetLaneIdx !== undefined &&
      targetLaneIdx >= 0 &&
      targetLaneIdx < this.queues.length &&
      this.queues[targetLaneIdx].length > 0
        ? targetLaneIdx
        : nonEmptyIndices.length > 0
          ? nonEmptyIndices[Math.floor(randomFn() * nonEmptyIndices.length)]
          : -1;

    if (useLaneIdx < 0) {
      const laneIdx = this.enqueueToLane(passenger, targetLaneIdx, preserveUmbrella);
      const posIdx = Math.max(0, (this.queues[laneIdx]?.length ?? 1) - 1);
      return {
        laneIdx,
        posIdx,
        didCutIn: false,
        revealedUmbrella: false,
        passenger: this.queues[laneIdx][posIdx],
      };
    }

    const nextLanes = this.queues.map((col) => col.map((p) => ({ ...p })));
    const targetCol = nextLanes[useLaneIdx];
    let insertIdx = Math.floor(randomFn() * targetCol.length);
    insertIdx = clamp(insertIdx, 0, Math.max(0, targetCol.length - 1));

    // Avoid splitting an adjacent hand-in-hand couple
    if (
      insertIdx > 0 &&
      targetCol[insertIdx - 1]?.pairId &&
      targetCol[insertIdx]?.pairId === targetCol[insertIdx - 1]?.pairId
    ) {
      insertIdx -= 1;
    }

    let revealedUmbrella = false;
    const placed: Passenger = preserveUmbrella
      ? { ...passenger }
      : { ...passenger, umbrellaHidden: false };
    if (insertIdx === 0 && placed.umbrellaHidden) {
      placed.umbrellaHidden = false;
      revealedUmbrella = true;
    }
    targetCol.splice(insertIdx, 0, placed);
    this.queues = nextLanes;

    return {
      laneIdx: useLaneIdx,
      posIdx: insertIdx,
      didCutIn: true,
      revealedUmbrella,
      passenger: placed,
    };
  }

  /**
   * 当新乘客生成入队时，按概率触发【插队行为】：
   * 有概率插入已有队列的随机位置（戴墨镜熊孩子插队概率更高），否则常规排入队尾。
   */
  public spawnPassengerWithCutIn(
    passenger: Passenger,
    options: SpawnCutInOptions = {}
  ): SpawnCutInResult {
    const rand = options.randomFn ?? Math.random;
    const baseChance =
      options.cutInChance !== undefined
        ? options.cutInChance
        : passenger.subclassType === 'sunglasses_kid'
          ? Math.min(0.85, this.defaultCutInChance + 0.22)
          : this.defaultCutInChance;

    const hasTargetQueue =
      options.targetLaneIdx !== undefined
        ? (this.queues[options.targetLaneIdx]?.length ?? 0) > 0
        : this.queues.some((col) => col.length > 0);

    if (hasTargetQueue && baseChance > 0 && rand() < baseChance) {
      return this.insertPassengerAtRandomPos(
        passenger,
        options.targetLaneIdx,
        options.preserveUmbrella ?? false,
        rand
      );
    }

    const laneIdx = this.enqueueToLane(
      passenger,
      options.targetLaneIdx,
      options.preserveUmbrella ?? false
    );
    const posIdx = Math.max(0, (this.queues[laneIdx]?.length ?? 1) - 1);
    return {
      laneIdx,
      posIdx,
      didCutIn: false,
      revealedUmbrella: false,
      passenger: this.queues[laneIdx][posIdx],
    };
  }

  /**
   * 队列生成阶段触发一次随机插队检查：抽取队列后排一名普通乘客重新通过插队逻辑入队，
   * 保持关卡总人数与消除奇偶性不变，同时真实改变前排队列顺序。
   */
  public applySpawnCutInPass(
    cutInChance = 0.35,
    randomFn: () => number = Math.random
  ): SpawnCutInResult | null {
    const candidates: QueuePosition[] = [];
    for (let c = 0; c < this.queues.length; c++) {
      const col = this.queues[c];
      for (let r = 1; r < col.length; r++) {
        const p = col[r];
        if (
          p.role === 'normal' &&
          !p.isVip &&
          !p.pairId &&
          !p.frozenClicksLeft &&
          !p.umbrellaHidden &&
          p.seatCost !== 2
        ) {
          candidates.push({ laneIdx: c, posIdx: r });
        }
      }
    }
    if (candidates.length === 0 || cutInChance <= 0 || randomFn() >= cutInChance) {
      return null;
    }

    const picked = candidates[Math.floor(randomFn() * candidates.length)];
    const removedRes = this.removePassengerAt(picked);
    if (!removedRes) return null;

    const targetLanes = this.queues
      .map((col, idx) => ({ idx, len: col.length }))
      .filter((item) => item.len > 0 && item.idx !== picked.laneIdx);
    const preferredLane =
      targetLanes.length > 0
        ? targetLanes[Math.floor(randomFn() * targetLanes.length)].idx
        : picked.laneIdx;

    return this.insertPassengerAtRandomPos(
      removedRes.removed,
      preferredLane,
      false,
      randomFn
    );
  }

  /** 当站台人数不足或有空道时，从高峰潮汐后备池取出一批乘客生成入队（含概率插队）。 */
  public replenishFromSurge(
    surgePool: Passenger[],
    triggerRemaining = 11,
    options: SpawnCutInOptions = {}
  ): { remainingSurge: Passenger[]; addedCount: number; cutInEvents: SpawnCutInResult[] } {
    if (surgePool.length === 0) {
      return { remainingSurge: surgePool, addedCount: 0, cutInEvents: [] };
    }
    const totalWaiting = this.getTotalWaitingCount();
    const hasEmptyLane = this.queues.some((col) => col.length === 0);
    if (totalWaiting > triggerRemaining && !hasEmptyLane) {
      return { remainingSurge: surgePool, addedCount: 0, cutInEvents: [] };
    }

    const batchSize = Math.min(this.queues.length, surgePool.length);
    const batch = surgePool.slice(0, batchSize);
    const remainingSurge = surgePool.slice(batchSize);
    const cutInEvents: SpawnCutInResult[] = [];
    for (const p of batch) {
      const res = this.spawnPassengerWithCutIn(p, {
        preserveUmbrella: true,
        cutInChance: options.cutInChance ?? 0.35,
        randomFn: options.randomFn,
      });
      if (res.didCutIn) {
        cutInEvents.push(res);
      }
    }
    return { remainingSurge, addedCount: batch.length, cutInEvents };
  }
}

/* ==================== 3. TRIO ELIMINATION RULES (三人消除判定规则) ==================== */
export interface TrioMatchEvaluation {
  destination: DestinationId;
  indices: number[];
}

export function evaluateTrioElimination(
  seats: Passenger[],
  routeStops: DestinationId[],
  skippedStops: DestinationId[] = []
): TrioMatchEvaluation | null {
  return findMatchableTrio(seats, routeStops, skippedStops);
}

export function applyTrioElimination(
  seats: Passenger[],
  match: TrioMatchEvaluation
): {
  matchedPassengers: Passenger[];
  remainingSeats: Passenger[];
} {
  const indexSet = new Set(match.indices);
  // 霸座者绝不会随普通三人消除被移除，必须使用【请下车】触发广播轰飞
  return {
    matchedPassengers: seats.filter((p, idx) => indexSet.has(idx) && !isSeatHogger(p)),
    remainingSeats: seats.filter((p, idx) => !indexSet.has(idx) || isSeatHogger(p)),
  };
}

export function isSeatCapacityDeadlocked(
  seats: Passenger[],
  maxSeats: number,
  routeStops: DestinationId[],
  skippedStops: DestinationId[] = []
): boolean {
  if (evaluateTrioElimination(seats, routeStops, skippedStops) !== null) {
    return false;
  }
  return getSeatedCapacityUsed(seats) >= maxSeats;
}

interface DailyTaskProgressDelta {
  checkIn?: boolean;
  checkInAd?: boolean;
  addDelivered?: number;
  addEndlessClear?: number;
  rolledBonusProp?: keyof PropCounts;
}

function applyDailyTaskProgress(
  prevSave: SaveData,
  delta: DailyTaskProgressDelta,
  todayKey: string = getTodayDateKey()
): {
  nextSave: SaveData;
  noticeBanner: string | null;
} {
  const yesterdayKey = getYesterdayDateKey(todayKey);
  const task = normalizeDailyTaskForToday(prevSave.dailyTask, todayKey);
  let tickets = prevSave.tickets;
  let ownedProps = { ...(prevSave.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 }) };
  const unlockedModels = [...(prevSave.unlockedTrainModels ?? ['classic_blue'])];
  const notices: string[] = [];

  if (delta.checkIn && !task.checkedInToday) {
    task.checkedInToday = true;
    tickets += DAILY_TASK_CONFIG.checkInTickets;
  }

  if (delta.checkInAd && task.checkedInToday && !task.checkInAdClaimed) {
    task.checkInAdClaimed = true;
    tickets += DAILY_TASK_CONFIG.checkInAdTickets;
  }

  if (delta.addDelivered && delta.addDelivered > 0) {
    task.deliveredToday += delta.addDelivered;
    if (task.deliveredToday >= DAILY_TASK_CONFIG.deliverTarget && !task.deliver40Claimed) {
      task.deliver40Claimed = true;
      tickets += DAILY_TASK_CONFIG.deliverTickets;
      notices.push(`今日任务【送达40位乘客】达成！+${DAILY_TASK_CONFIG.deliverTickets} 票根`);
    }
  }

  if (delta.addEndlessClear && delta.addEndlessClear > 0) {
    task.endlessClearsToday += delta.addEndlessClear;
    if (task.endlessClearsToday >= DAILY_TASK_CONFIG.endlessClearTarget && !task.endless20Claimed) {
      task.endless20Claimed = true;
      tickets += DAILY_TASK_CONFIG.endlessClearTickets;
      notices.push(
        `今日任务【末班车通关20次】达成！+${DAILY_TASK_CONFIG.endlessClearTickets} 票根`
      );
    }
  }

  const allThreeDone =
    task.checkedInToday &&
    (task.deliver40Claimed || task.deliveredToday >= DAILY_TASK_CONFIG.deliverTarget) &&
    (task.endless20Claimed || task.endlessClearsToday >= DAILY_TASK_CONFIG.endlessClearTarget);

  if (allThreeDone && !task.allCompletedToday) {
    task.allCompletedToday = true;
    const bonusProp =
      delta.rolledBonusProp ?? PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
    task.todayBonusProp = bonusProp;
    ownedProps = addProps(ownedProps, { [bonusProp]: 1 }, 1);

    if (task.lastFullCompleteDate === yesterdayKey) {
      task.streakDays += 1;
    } else if (task.lastFullCompleteDate !== todayKey) {
      task.streakDays = 1;
    }
    task.lastFullCompleteDate = todayKey;

    const unlockedNames: string[] = [];
    for (const ms of STREAK_MILESTONES) {
      const already =
        ms.days === 5
          ? task.milestone5Claimed
          : ms.days === 7
            ? task.milestone7Claimed
            : task.milestone15Claimed;
      if (!already && task.streakDays >= ms.days) {
        if (ms.days === 5) task.milestone5Claimed = true;
        if (ms.days === 7) task.milestone7Claimed = true;
        if (ms.days === 15) task.milestone15Claimed = true;
        tickets += ms.tickets;
        ownedProps = addProps(ownedProps, ms.props, 1);
        if (!unlockedModels.includes(ms.trainModel)) {
          unlockedModels.push(ms.trainModel);
          unlockedNames.push(TRAIN_MODELS[ms.trainModel].name);
        } else {
          tickets += 60;
        }
      }
    }

    if (unlockedNames.length > 0) {
      notices.push(
        `连续 ${task.streakDays} 天今日任务全完成！得【${PROP_CN_NAMES[bonusProp]}】×1 与新车型【${unlockedNames.join('、')}】`
      );
    } else {
      notices.push(
        `今日任务全部完成！已连续 ${task.streakDays} 天，额外获随机道具【${PROP_CN_NAMES[bonusProp]}】×1`
      );
    }
  }

  return {
    nextSave: {
      ...prevSave,
      tickets,
      ownedProps,
      unlockedTrainModels: unlockedModels,
      dailyTask: task,
    },
    noticeBanner: notices.length > 0 ? notices[notices.length - 1] : null,
  };
}

export class GameCore {
  private bridge: PlatformBridge;
  public readonly levels: LevelConfig[];
  public save: SaveData;

  // Navigation & Modal State
  public screen: GameScreenState = 'TITLE_MENU';
  public previousScreenBeforeAd: GameScreenState = 'GAME_OVER';
  public dailyTaskModalOpen = false;
  public activeIntroModal: MechanicIntroData | null = null;
  public adContext: AdRewardContext | null = null;
  public adCountdown = 3;
  private adAccum = 0;
  public adRequestInFlight = false;
  private lastInterstitialClock = -999;

  // Subview States
  public shopTab: 'trains' | 'decors' = 'trains';
  public shopSlotFilter: 'all' | TrainDecorSlot = 'all';


  public achievementsTab: 'medals' | 'codex' = 'medals';
  public achievementsRarityFilter: 'all' | CodexRarity = 'all';

  public leaderboardCategory: 'stars' | 'endless' | 'combo' | 'city' = 'stars';
  public leaderboardScope: 'friends' | 'global' = 'friends';
  public editingName = false;
  public draftName = '站台调度员';

  // Scroll offsets per screen (in logical pixels)
  public scrollOffsets: Record<string, number> = {
    LEVEL_SELECT: 0,
    SHOP: 0,
    ACHIEVEMENTS: 0,
    LEADERBOARD: 0,
    CHECKIN: 0,
  };

  // Active Match State
  public isEndless = false;
  public currentLevelId = 1;
  public routeName = '1号线 · 教学';
  public routeStops: DestinationId[] = ['park'];
  public activeStopIndex = 0;
  public seats: Passenger[] = [];
  public maxSeats = 6;
  public readonly queueManager = new QueueManager();
  public get lanes(): Passenger[][] {
    return this.queueManager.getAllLanes();
  }
  public set lanes(next: Passenger[][]) {
    this.queueManager.setLanes(next);
  }
  public surgePool: Passenger[] = [];
  public activeSurgeTrigger?: number;
  public activeSkipStopRule?: SkipStopRule;
  public skippedStops: DestinationId[] = [];
  public skipPhaseIdx = 0;
  public propsLeft: PropCounts = { swap: 0, remove: 0, shout: 0, hint: 0 };
  public timeLeft: number | null = null;
  private secTimerAccum = 0;
  private vipTimerAccum = 0;
  private cutterTimerAccum = 0;

  public delivered = 0;
  public waveDelivered = 0;
  public waveTarget = 12;
  public endlessWave = 1;
  public stopsCleared = 0;

  public comboCount = 0;
  public comboStreak = 0;
  public comboWindowLeft = 0;
  public maxCombo = 0;
  public lastBoardedLane: number | null = null;
  public sameLaneStreak = 0;
  public lastBoardedWasCourier = false;

  public nurseBufferUsed = false;
  public doctorBufferUsed = false;
  public detourTriggered = false;
  public troublemakersFrozenSteps = 0;
  public broadcastEvictLeft = 0;

  // Interactive Modes & Animation State
  public activePropMode: 'swap' | 'remove' | null = null;
  public swapFirstPick: { laneIdx: number; posIdx: number } | null = null;
  public hintResult: HintRecommendation | null = null;

  public doorOpen = false;
  public alightingDest: DestinationId | null = null;
  public alightingIndices: number[] = [];
  public trainPhase: 'arriving' | 'docked' | 'departing' = 'docked';
  private trainPhaseTimer = 0;
  private trainPhaseNext: 'docked' | 'victory' | 'endless_next' | null = null;

  private pendingMatch: {
    destination: DestinationId;
    indices: number[];
    seatsSnapshot: Passenger[];
  } | null = null;
  private alightTimer = 0;
  public get alightProgress(): number {
    return this.alightTimer > 0 ? Math.min(1, (0.24 - this.alightTimer) / 0.24) : 0;
  }
  private autoClearTimer = 0;
  private autoPlayedChime = false;

  // Juice / Black-Humor FX State
  public clockTime = 0;
  public ejectParticles: EjectParticle[] = [];
  public broadcastShockwaves: BroadcastShockwave[] = [];
  public evictedHoggerBlast: EvictedHoggerBlast | null = null;
  public shakeTimeLeft = 0;
  public shakeIntensity = 0;
  public strobeTimeLeft = 0;
  public impactFlashAlpha = 0;
  public carriageBounce = 0;
  private carriageBounceVel = 0;
  public seatBoardAnims: Record<string, number> = {};
  public laneStepAnims: number[] = [];
  public floatingComicTags: FloatingComicTag[] = [];
  public shoutWaveEffect: ShoutWaveEffect | null = null;
  private comicTagSeq = 0;
  public comboStamp: { text: string; ttl: number; combo: number } | null = null;
  public comboPopup: ComboPopupState | null = null;

  public attendantQuote: AttendantQuote | null = null;
  public activeVoiceBubble: VoiceBubblePrompt | null = null;
  public activeVoiceBubbles: VoiceBubblePrompt[] = [];
  public voiceManager: VoiceTriggerManager;
  public cutInAlert: { laneIdx: number; posIdx: number; passengerId: string; ttl: number } | null = null;
  public bannerFeedback: BannerFeedback | null = null;
  public toast: ToastMessage | null = null;
  private quoteSeq = 0;
  private lineCursor = 0;
  private lastTtsTime = 0;

  // Settlement & Morning Rush Battle Report
  public failReason = '';
  public vipFailed = false;
  public victoryStars = 3;
  public victoryTickets = 15;
  public alreadyDoubled = false;
  public reviveUsed = false;
  public matchHoggersEvicted = 0;
  public matchCuttersStopped = 0;
  public morningBattleReport: MorningRushBattleReport | null = null;
  public shareReportModalOpen = false;
  public shareReportBonusClaimed = false;
  private lastSettlementOutcome: 'victory' | 'fail' = 'victory';
  private reportSeedVariant = 0;

  private baseFreeProps: PropCounts = { swap: 0, remove: 0, shout: 0, hint: 0 };
  private usedProps: PropCounts = { swap: 0, remove: 0, shout: 0, hint: 0 };

  constructor(bridge: PlatformBridge) {
    this.bridge = bridge;
    this.voiceManager = new VoiceTriggerManager(this.bridge);
    this.levels = createLevels();
    this.save = this.loadInitialSave();
    this.draftName = this.save.playerName || '站台调度员';
    this.bridge.setMuted(this.save.muted);
  }

  public get currentLevel(): LevelConfig {
    return this.levels.find((l) => l.id === this.currentLevelId) ?? this.levels[0];
  }

  public isEarlyOnboardingLevel(): boolean {
    return !this.isEndless && this.currentLevelId <= 5;
  }

  public isWarmupLevel(): boolean {
    return !this.isEndless && this.currentLevelId <= 2;
  }

  private spawnFloatingTag(
    text: string,
    zone: FloatingComicTag['zone'],
    slotRatioX: number,
    slotRatioY: number,
    color: string,
    bgColor: string,
    duration = 0.85,
    scalePop = 1.25
  ): void {
    this.comicTagSeq += 1;
    this.floatingComicTags.push({
      id: this.comicTagSeq,
      text,
      color,
      bgColor,
      zone,
      slotRatioX,
      slotRatioY,
      age: 0,
      duration,
      scalePop,
    });
    if (this.floatingComicTags.length > 6) {
      this.floatingComicTags.shift();
    }
  }

  private loadInitialSave(): SaveData {
    const def = createDefaultSave();
    try {
      const todayKey = getTodayDateKey();
      const raw = this.bridge.loadData(SAVE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const unlockedModels = Array.from(
        new Set([
          'classic_blue',
          ...(Array.isArray(parsed?.unlockedTrainModels) ? parsed.unlockedTrainModels : []),
        ])
      ) as TrainModelId[];
      return {
        ...def,
        ...parsed,
        codexStats: { ...(parsed?.codexStats ?? {}) },
        ownedProps: {
          swap: parsed?.ownedProps?.swap ?? 0,
          remove: parsed?.ownedProps?.remove ?? 0,
          shout: parsed?.ownedProps?.shout ?? 0,
          hint: parsed?.ownedProps?.hint ?? 0,
        },
        unlockedTrainModels: unlockedModels,
        equippedTrainModel: unlockedModels.includes(parsed?.equippedTrainModel)
          ? parsed.equippedTrainModel
          : 'classic_blue',
        unlockedDecorations: Array.isArray(parsed?.unlockedDecorations)
          ? parsed.unlockedDecorations
          : [],
        equippedDecorations: { ...(parsed?.equippedDecorations ?? {}) },
        dailyTask: normalizeDailyTaskForToday(parsed?.dailyTask, todayKey),
      };
    } catch {
      return def;
    }
  }

  private persistSave(updater: (prev: SaveData) => SaveData): void {
    this.save = updater(this.save);
    try {
      this.bridge.saveData(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore storage quota
    }
    this.bridge.syncCloudScore(this.save);
  }

  private flashBanner(
    text: string,
    tone: 'emerald' | 'amber' | 'teal' | 'rose' = 'amber',
    ttl = 2.4
  ): void {
    this.bannerFeedback = { text, tone, ttl };
  }

  public flashToast(text: string, ok: boolean): void {
    this.toast = { text, ok, ttl: 2.0 };
  }

  private pushVoiceBubble(bubble: VoiceBubblePrompt | null, updateAttendantQuote = true): void {
    if (!bubble) return;
    this.activeVoiceBubbles = [bubble];
    this.activeVoiceBubble = bubble;
    if (updateAttendantQuote) {
      this.attendantQuote = {
        text: bubble.text,
        dialect: bubble.dialect,
        id: bubble.id,
        ttl: bubble.ttl,
      };
    }
  }

  public dismissVoiceBubbles(): void {
    this.activeVoiceBubbles = [];
    this.activeVoiceBubble = null;
  }

  public getActiveVoiceBubbles(): VoiceBubblePrompt[] {
    if (this.activeVoiceBubbles.length > 0) return this.activeVoiceBubbles;
    return this.activeVoiceBubble ? [this.activeVoiceBubble] : [];
  }

  public broadcastUncle(
    category: UncleVoiceCategory,
    options?: { force?: boolean; customText?: string; anchor?: VoiceBubbleAnchor }
  ): void {
    const dialect = this.save.dialect ?? 'mandarin';
    const pool = UNCLE_LINES[dialect]?.[category] ?? UNCLE_LINES.mandarin[category];
    this.lineCursor = (this.lineCursor + 1) % pool.length;
    const text = options?.customText ?? pool[this.lineCursor];
    const id = ++this.quoteSeq;
    this.attendantQuote = { text, dialect, id, ttl: 3.1 };
    const tone =
      category === 'reject_full' || category === 'evict_hogger'
        ? 'rose'
        : category === 'combo' || category === 'revive'
          ? 'emerald'
          : category === 'board_couple' || category === 'shout_cutter'
            ? 'teal'
            : 'amber';
    this.pushVoiceBubble(
      this.voiceManager.triggerCustomQuote(
        text,
        dialect,
        category === 'board_couple' ? 'couple' : 'attendant',
        tone,
        options?.anchor ?? { kind: 'megaphone' }
      ),
      false
    );

    const allowSpeak = !this.save.muted && (options?.force || this.clockTime - this.lastTtsTime >= 1.9);
    if (allowSpeak) {
      this.lastTtsTime = this.clockTime;
      this.bridge.speakLine(text, dialect);
    }
  }

  private recordCodexEncounters(keys: CodexRoleKey[]): void {
    if (keys.length === 0) return;
    this.persistSave((prev) => {
      const nextCodex = { ...(prev.codexStats ?? {}) };
      for (const k of keys) {
        nextCodex[k] = (nextCodex[k] ?? 0) + 1;
      }
      return { ...prev, codexStats: nextCodex };
    });
  }

  private consumePropFromInventory(prop: keyof PropCounts): void {
    this.usedProps[prop] += 1;
    const freeLimit = this.baseFreeProps[prop];
    if (prop === 'hint' && freeLimit >= 50) return;
    if (this.usedProps[prop] > freeLimit) {
      this.persistSave((prev) => {
        const owned = prev.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
        return {
          ...prev,
          ownedProps: {
            ...owned,
            [prop]: Math.max(0, (owned[prop] ?? 0) - 1),
          },
        };
      });
    }
  }

  public getTrainSlideOffset(): number {
    if (this.trainPhase === 'arriving') {
      const t = clamp(1 - this.trainPhaseTimer / 0.55, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      return -1.15 * (1 - ease);
    }
    if (this.trainPhase === 'departing') {
      const t = clamp(1 - this.trainPhaseTimer / 0.55, 0, 1);
      const ease = t * t * t;
      return 1.25 * ease;
    }
    return 0;
  }

  private beginTrainArrival(): void {
    this.trainPhase = 'arriving';
    this.trainPhaseTimer = 0.55;
    this.trainPhaseNext = 'docked';
    this.bridge.playSound('arrive');
  }

  private clearActiveMatchTimers(): void {
    this.pendingMatch = null;
    this.alightTimer = 0;
    this.doorOpen = false;
    this.alightingDest = null;
    this.alightingIndices = [];
    this.trainPhase = 'docked';
    this.trainPhaseTimer = 0;
    this.trainPhaseNext = null;
    this.autoClearTimer = 0;
    this.autoPlayedChime = false;
  }

  /* ==================== SCREEN NAVIGATION ==================== */
  public openTitleMenu(): void {
    this.clearActiveMatchTimers();
    this.dailyTaskModalOpen = false;
    this.shareReportModalOpen = false;
    this.screen = 'TITLE_MENU';
    this.bridge.showBannerAd?.('menu_bottom');
    this.bridge.playSound('click');
  }

  public openLevelSelect(): void {
    this.shareReportModalOpen = false;
    this.screen = 'LEVEL_SELECT';
    this.scrollOffsets.LEVEL_SELECT = Math.max(
      0,
      Math.floor((Math.min(TOTAL_LEVELS, this.save.unlockedLevel) - 1) / 20) * 680 - 60
    );
    this.bridge.showBannerAd?.('level_select_bottom');
    this.bridge.playSound('click');
  }

  public openShop(): void {
    this.scrollOffsets.SHOP = 0;
    this.screen = 'SHOP';
    this.bridge.showBannerAd?.('menu_bottom');
    this.bridge.playSound('click');
  }

  public openAchievements(tab: 'medals' | 'codex' = 'medals'): void {
    this.achievementsTab = tab;
    this.scrollOffsets.ACHIEVEMENTS = 0;
    this.screen = 'ACHIEVEMENTS';
    this.bridge.showBannerAd?.('menu_bottom');
    this.bridge.playSound('click');
  }

  public openLeaderboard(): void {
    this.editingName = false;
    this.draftName = this.save.playerName || '站台调度员';
    this.scrollOffsets.LEADERBOARD = 0;
    this.screen = 'LEADERBOARD';
    this.bridge.showBannerAd?.('menu_bottom');
    this.bridge.playSound('click');
  }

  public openDailyTasks(): void {
    this.dailyTaskModalOpen = true;
    this.scrollOffsets.CHECKIN = 0;
    this.bridge.playSound('click');
  }

  public closeDailyTasks(): void {
    this.dailyTaskModalOpen = false;
    this.bridge.playSound('click');
  }

  public toggleMute(): void {
    const nextMuted = !this.save.muted;
    this.bridge.setMuted(nextMuted);
    this.persistSave((prev) => ({ ...prev, muted: nextMuted }));
  }

  public cycleDialect(): void {
    const current = this.save.dialect ?? 'mandarin';
    const nextIdx = (DIALECT_ORDER.indexOf(current) + 1) % DIALECT_ORDER.length;
    const nextDialect = DIALECT_ORDER[nextIdx];
    this.persistSave((prev) => ({ ...prev, dialect: nextDialect }));
    this.broadcastUncle('board', { force: true });
    this.flashBanner(`大喇叭已切换为【${DIALECT_LABELS[nextDialect]}】喊话！`, 'teal');
  }

  /* ==================== LEVEL / ENDLESS START ==================== */
  private maybePromoteRandomVip(
    lanesInput: Passenger[][],
    droppedStops: DestinationId[],
    initialSkippedStops: DestinationId[],
    shiftSeconds: number
  ): { lanes: Passenger[][]; vipBanner: string | null } {
    const nextLanes = lanesInput.map((col) => col.map((p) => ({ ...p })));
    const missed = this.save.vipMissedStreak ?? 0;
    const vipChance = missed > 10 ? 1.0 : missed > 5 ? 0.5 : 0.05;
    if (Math.random() >= vipChance) {
      this.persistSave((prev) => ({ ...prev, vipMissedStreak: (prev.vipMissedStreak ?? 0) + 1 }));
      return { lanes: nextLanes, vipBanner: null };
    }

    const candidates: Array<{ c: number; r: number }> = [];
    const fallback: Array<{ c: number; r: number }> = [];
    for (let c = 0; c < nextLanes.length; c++) {
      for (let r = 0; r < nextLanes[c].length; r++) {
        const p = nextLanes[c][r];
        if (
          p.role === 'normal' &&
          !p.umbrellaHidden &&
          !p.frozenClicksLeft &&
          p.destination &&
          !droppedStops.includes(p.destination)
        ) {
          fallback.push({ c, r });
          if (r >= 1 && r <= 3 && !initialSkippedStops.includes(p.destination)) {
            candidates.push({ c, r });
          }
        }
      }
    }
    const pool = candidates.length > 0 ? candidates : fallback;
    if (pool.length === 0) {
      this.persistSave((prev) => ({ ...prev, vipMissedStreak: (prev.vipMissedStreak ?? 0) + 1 }));
      return { lanes: nextLanes, vipBanner: null };
    }

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    nextLanes[chosen.c][chosen.r] = {
      ...nextLanes[chosen.c][chosen.r],
      profession: 'commuter',
      isVip: true,
      vipShiftSeconds: shiftSeconds,
    };
    this.persistSave((prev) => ({ ...prev, vipMissedStreak: 0 }));
    return {
      lanes: nextLanes,
      vipBanner: `本趟迎重要人物（触发率 ${Math.round(vipChance * 100)}%）：上车前会变站，必须接上车！`,
    };
  }

  public startCampaignContinue(): void {
    this.startLevel(Math.min(TOTAL_LEVELS, this.save.unlockedLevel));
  }

  public startLevel(levelId: number): void {
    this.clearActiveMatchTimers();
    const freshLevels = createLevels();
    const lvl = freshLevels.find((l) => l.id === levelId) ?? freshLevels[0];

    let initialLanes = enrichLanesWithSubclasses(
      lvl.lanes.map((col) => col.map((p) => ({ ...p }))),
      lvl.id
    );
    const initialSurge = lvl.surgePool
      ? enrichLanesWithSubclasses([lvl.surgePool.map((p) => ({ ...p }))], lvl.id)[0]
      : [];
    const initialSkipStops = lvl.skipStopRule?.phases[0]?.skippedStops ?? [];

    let spawnedVipBanner: string | null = null;
    if (lvl.vipEligible && lvl.id >= 15) {
      const dropped = lvl.detourRule
        ? lvl.routeStops.filter((s) => !lvl.detourRule!.newRouteStops.includes(s))
        : [];
      const vipRes = this.maybePromoteRandomVip(
        initialLanes,
        dropped,
        initialSkipStops,
        lvl.id >= 61 ? 5 : 6
      );
      initialLanes = vipRes.lanes;
      spawnedVipBanner = vipRes.vipBanner;
    }

    const owned = this.save.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
    this.baseFreeProps = { ...lvl.props };
    this.usedProps = { swap: 0, remove: 0, shout: 0, hint: 0 };

    this.isEndless = false;
    this.currentLevelId = lvl.id;
    this.routeName = lvl.routeName;
    this.routeStops = [...lvl.routeStops];
    this.activeStopIndex = 0;
    this.seats = [];
    this.maxSeats = 6;
    this.lanes = initialLanes;
    this.surgePool = initialSurge;
    this.activeSurgeTrigger = lvl.surgeTriggerRemaining;
    this.activeSkipStopRule = lvl.skipStopRule;
    this.skipPhaseIdx = 0;
    this.skippedStops = [...initialSkipStops];
    this.propsLeft = {
      swap: lvl.props.swap + (owned.swap ?? 0),
      remove: lvl.props.remove + (owned.remove ?? 0),
      shout: lvl.props.shout + (owned.shout ?? 0),
      hint: lvl.props.hint >= 50 ? lvl.props.hint : lvl.props.hint + (owned.hint ?? 0),
    };
    this.timeLeft = lvl.timerSeconds;
    this.secTimerAccum = 0;
    this.vipTimerAccum = 0;
    this.cutterTimerAccum = 0;

    this.delivered = 0;
    this.comboCount = 0;
    this.comboStreak = 0;
    this.comboWindowLeft = 0;
    this.maxCombo = 0;
    this.lastBoardedLane = null;
    this.sameLaneStreak = 0;
    this.lastBoardedWasCourier = false;
    this.nurseBufferUsed = false;
    this.doctorBufferUsed = false;
    this.detourTriggered = false;
    const totalHoggersInLevel =
      initialLanes.reduce((sum, col) => sum + col.filter((p) => isSeatHogger(p)).length, 0) +
      initialSurge.filter((p) => isSeatHogger(p)).length;
    this.broadcastEvictLeft = totalHoggersInLevel > 0 ? Math.max(2, totalHoggersInLevel + 1) : 1;

    this.troublemakersFrozenSteps = 0;

    this.activePropMode = null;
    this.swapFirstPick = null;
    this.hintResult = null;
    this.attendantQuote = null;
    this.activeVoiceBubble = null;
    this.activeVoiceBubbles = [];
    this.cutInAlert = null;
    this.ejectParticles = [];
    this.broadcastShockwaves = [];
    this.evictedHoggerBlast = null;
    this.comboStamp = null;
    this.comboPopup = null;
    this.shakeTimeLeft = 0;
    this.strobeTimeLeft = 0;
    this.impactFlashAlpha = 0;
    this.carriageBounce = 0;
    this.carriageBounceVel = 0;
    this.seatBoardAnims = {};
    this.laneStepAnims = initialLanes.map(() => 0);
    this.floatingComicTags = [];
    this.shoutWaveEffect = null;
    this.bannerFeedback = spawnedVipBanner
      ? { text: spawnedVipBanner, tone: 'amber', ttl: 2.8 }
      : null;

    this.alreadyDoubled = false;
    this.reviveUsed = false;
    this.matchHoggersEvicted = 0;
    this.matchCuttersStopped = 0;
    this.morningBattleReport = null;
    this.shareReportModalOpen = false;
    this.shareReportBonusClaimed = false;
    this.failReason = '';
    this.vipFailed = false;
    this.dailyTaskModalOpen = false;
    this.activeIntroModal = MECHANIC_INTROS[lvl.id] ?? null;
    this.screen = 'PLAYING';
    this.bridge.hideBannerAd?.();
    if (!this.activeIntroModal) {
      this.beginTrainArrival();
    }
    if (lvl.id >= 3) {
      const spawnCut = this.queueManager.applySpawnCutInPass(0.4);
      if (spawnCut?.didCutIn) {
        this.notifyCutInEvent(spawnCut, true);
      }
    }
  }

  public startEndless(): void {
    this.clearActiveMatchTimers();
    const wave = generateEndlessWave(1);
    const initialSkipStops = wave.skipStopRule?.phases[0]?.skippedStops ?? [];
    const vipRes = this.maybePromoteRandomVip(wave.lanes, [], initialSkipStops, 6);
    const enrichedLanes = enrichLanesWithSubclasses(vipRes.lanes, 10);
    const enrichedSurge =
      wave.surgePool.length > 0 ? enrichLanesWithSubclasses([wave.surgePool], 10)[0] : [];
    const owned = this.save.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
    const endlessBase: PropCounts = { swap: 2, remove: 2, shout: 2, hint: 3 };
    this.baseFreeProps = endlessBase;
    this.usedProps = { swap: 0, remove: 0, shout: 0, hint: 0 };

    this.isEndless = true;
    this.dailyTaskModalOpen = false;
    this.endlessWave = 1;
    this.stopsCleared = 0;
    this.routeName = wave.routeName;
    this.routeStops = [...wave.routeStops];
    this.activeStopIndex = 0;
    this.seats = [];
    this.maxSeats = 6;
    this.lanes = enrichedLanes;
    this.surgePool = enrichedSurge;
    this.activeSurgeTrigger = wave.surgeTriggerRemaining;
    this.activeSkipStopRule = wave.skipStopRule;
    this.skipPhaseIdx = 0;
    this.skippedStops = [...initialSkipStops];
    this.propsLeft = {
      swap: endlessBase.swap + (owned.swap ?? 0),
      remove: endlessBase.remove + (owned.remove ?? 0),
      shout: endlessBase.shout + (owned.shout ?? 0),
      hint: endlessBase.hint + (owned.hint ?? 0),
    };
    this.timeLeft = wave.timerBonus;
    this.secTimerAccum = 0;
    this.vipTimerAccum = 0;
    this.cutterTimerAccum = 0;

    this.delivered = 0;
    this.waveDelivered = 0;
    this.waveTarget = wave.targetInWave;
    this.comboCount = 0;
    this.comboStreak = 0;
    this.comboWindowLeft = 0;
    this.maxCombo = 0;
    this.lastBoardedLane = null;
    this.sameLaneStreak = 0;
    this.lastBoardedWasCourier = false;
    this.nurseBufferUsed = false;
    this.doctorBufferUsed = false;
    this.detourTriggered = false;
    this.troublemakersFrozenSteps = 0;
    this.broadcastEvictLeft = 2;

    this.activePropMode = null;
    this.swapFirstPick = null;
    this.hintResult = null;
    this.attendantQuote = null;
    this.activeVoiceBubble = null;
    this.activeVoiceBubbles = [];
    this.cutInAlert = null;
    this.ejectParticles = [];
    this.broadcastShockwaves = [];
    this.evictedHoggerBlast = null;
    this.comboStamp = null;
    this.comboPopup = null;
    this.shakeTimeLeft = 0;
    this.strobeTimeLeft = 0;
    this.impactFlashAlpha = 0;
    this.carriageBounce = 0;
    this.carriageBounceVel = 0;
    this.seatBoardAnims = {};
    this.laneStepAnims = enrichedLanes.map(() => 0);
    this.floatingComicTags = [];
    this.shoutWaveEffect = null;
    this.bannerFeedback = vipRes.vipBanner
      ? { text: vipRes.vipBanner, tone: 'amber', ttl: 2.8 }
      : {
          text: `末班地铁环线发车！第 1 站限时 ${wave.timerBonus} 秒（11 站起 30 秒）`,
          tone: 'teal',
          ttl: 2.6,
        };

    this.alreadyDoubled = false;
    this.reviveUsed = false;
    this.matchHoggersEvicted = 0;
    this.matchCuttersStopped = 0;
    this.morningBattleReport = null;
    this.shareReportModalOpen = false;
    this.shareReportBonusClaimed = false;
    this.failReason = '';
    this.vipFailed = false;
    this.activeIntroModal = null;
    this.screen = 'PLAYING';
    this.bridge.hideBannerAd?.();
    this.beginTrainArrival();
  }

  public confirmIntroModal(): void {
    this.activeIntroModal = null;
    this.beginTrainArrival();
  }

  public pauseGame(): void {
    if (this.screen === 'PLAYING') {
      this.screen = 'PAUSED';
      this.bridge.hideBannerAd?.();
      this.bridge.playSound('click');
    }
  }

  public resumeGame(): void {
    if (this.screen === 'PAUSED') {
      this.screen = 'PLAYING';
      this.bridge.hideBannerAd?.();
      this.bridge.playSound('click');
    }
  }

  public retryLevel(): void {
    if (this.isEndless) this.startEndless();
    else this.startLevel(this.currentLevelId);
  }

  public nextCampaignLevel(): void {
    const nextLvl = Math.min(TOTAL_LEVELS, this.currentLevelId + 1);
    if (!this.isEndless && this.currentLevelId >= 6 && this.clockTime - this.lastInterstitialClock >= 90) {
      this.lastInterstitialClock = this.clockTime;
      this.bridge.showInterstitialAd?.('next_level').catch(() => {});
    }
    this.startLevel(nextLvl);
  }

  /* ==================== CORE TICK LOOP ==================== */
  public tick(dtSec: number): void {
    const dt = Math.min(0.1, Math.max(0, dtSec));
    this.clockTime += dt;


    // Visual particle & FX decay
    if (this.shakeTimeLeft > 0) this.shakeTimeLeft = Math.max(0, this.shakeTimeLeft - dt);
    if (this.strobeTimeLeft > 0) this.strobeTimeLeft = Math.max(0, this.strobeTimeLeft - dt);
    if (this.impactFlashAlpha > 0) this.impactFlashAlpha = Math.max(0, this.impactFlashAlpha - dt * 2.4);

    // Carriage suspension spring-damper physics (sub-stepped for unconditional stability across variable dt)
    if (Math.abs(this.carriageBounce) > 0.02 || Math.abs(this.carriageBounceVel) > 0.1) {
      const steps = Math.max(1, Math.ceil(dt / 0.016));
      const subDt = dt / steps;
      for (let s = 0; s < steps; s++) {
        const springForce = -280 * this.carriageBounce - 18 * this.carriageBounceVel;
        this.carriageBounceVel += springForce * subDt;
        this.carriageBounce = clamp(this.carriageBounce + this.carriageBounceVel * subDt, -10, 10);
      }
      if (Math.abs(this.carriageBounce) < 0.03 && Math.abs(this.carriageBounceVel) < 0.2) {
        this.carriageBounce = 0;
        this.carriageBounceVel = 0;
      }
    }

    for (const pid of Object.keys(this.seatBoardAnims)) {
      const nextVal = this.seatBoardAnims[pid] - dt;
      if (nextVal <= 0) delete this.seatBoardAnims[pid];
      else this.seatBoardAnims[pid] = nextVal;
    }

    for (let li = 0; li < this.laneStepAnims.length; li++) {
      if (this.laneStepAnims[li] > 0) {
        this.laneStepAnims[li] = Math.max(0, this.laneStepAnims[li] - dt);
      }
    }

    if (this.floatingComicTags.length > 0) {
      for (let i = this.floatingComicTags.length - 1; i >= 0; i--) {
        this.floatingComicTags[i].age += dt;
        if (this.floatingComicTags[i].age >= this.floatingComicTags[i].duration) {
          this.floatingComicTags.splice(i, 1);
        }
      }
    }

    if (this.shoutWaveEffect) {
      this.shoutWaveEffect.age += dt;
      if (this.shoutWaveEffect.age >= this.shoutWaveEffect.duration) {
        this.shoutWaveEffect = null;
      }
    }

    if (this.comboWindowLeft > 0) {
      this.comboWindowLeft = Math.max(0, this.comboWindowLeft - dt);
      if (this.comboWindowLeft <= 0) this.comboStreak = 0;
    }
    if (this.comboPopup) {
      this.comboPopup.ttl -= dt;
      if (this.comboPopup.ttl <= 0) this.comboPopup = null;
    }
    if (this.comboStamp) {
      this.comboStamp.ttl -= dt;
      if (this.comboStamp.ttl <= 0) this.comboStamp = null;
    }
    if (this.bannerFeedback) {
      this.bannerFeedback.ttl -= dt;
      if (this.bannerFeedback.ttl <= 0) this.bannerFeedback = null;
    }
    if (this.attendantQuote) {
      this.attendantQuote.ttl -= dt;
      if (this.attendantQuote.ttl <= 0) this.attendantQuote = null;
    }
    if (this.activeVoiceBubbles.length > 0) {
      for (let i = this.activeVoiceBubbles.length - 1; i >= 0; i--) {
        this.activeVoiceBubbles[i].ttl -= dt;
        if (this.activeVoiceBubbles[i].ttl <= 0) {
          this.activeVoiceBubbles.splice(i, 1);
        }
      }
      this.activeVoiceBubble = this.activeVoiceBubbles[this.activeVoiceBubbles.length - 1] ?? null;
    } else if (this.activeVoiceBubble) {
      this.activeVoiceBubble.ttl -= dt;
      if (this.activeVoiceBubble.ttl <= 0) this.activeVoiceBubble = null;
    }
    if (this.cutInAlert) {
      this.cutInAlert.ttl -= dt;
      if (this.cutInAlert.ttl <= 0) this.cutInAlert = null;
    }
    if (this.toast) {
      this.toast.ttl -= dt;
      if (this.toast.ttl <= 0) this.toast = null;
    }

    if (this.ejectParticles.length > 0) {
      for (let i = this.ejectParticles.length - 1; i >= 0; i--) {
        const pt = this.ejectParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.spin) pt.rot = (pt.rot ?? 0) + pt.spin * dt;
        if (pt.kind === 'passenger') {
          pt.vy -= 2.4 * dt; // accelerated upward jet
        } else {
          pt.vy += 0.95 * dt; // gravity
        }
        pt.life -= dt;
        if (pt.life <= 0) {
          this.ejectParticles.splice(i, 1);
        }
      }
    }

    if (this.broadcastShockwaves.length > 0) {
      for (let i = this.broadcastShockwaves.length - 1; i >= 0; i--) {
        const wave = this.broadcastShockwaves[i];
        wave.age += dt;
        if (wave.age >= wave.duration) {
          this.broadcastShockwaves.splice(i, 1);
        }
      }
    }

    if (this.evictedHoggerBlast) {
      this.evictedHoggerBlast.age += dt;
      if (this.evictedHoggerBlast.age >= this.evictedHoggerBlast.duration) {
        this.evictedHoggerBlast = null;
      }
    }

    // Simulated Ad countdown
    if (this.screen === 'SIMULATED_AD' && this.adCountdown > 0) {
      this.adAccum += dt;
      if (this.adAccum >= 1) {
        this.adAccum -= 1;
        this.adCountdown = Math.max(0, this.adCountdown - 1);
      }
    }

    if (this.screen !== 'PLAYING') return;

    // Train arrival / departure glide
    if (this.trainPhase !== 'docked') {
      this.trainPhaseTimer -= dt;
      if (this.trainPhaseTimer <= 0) {
        const nextAct = this.trainPhaseNext;
        this.trainPhase = 'docked';
        this.trainPhaseTimer = 0;
        this.trainPhaseNext = null;
        if (nextAct === 'victory') {
          this.finishCampaignVictory();
          return;
        }
        if (nextAct === 'endless_next') {
          this.advanceNextEndlessWave();
          return;
        }
      }
      return;
    }

    // Pending trio ejection sequence (230ms door open + particle pop before clearing seats)
    if (this.pendingMatch) {
      this.alightTimer -= dt;
      if (this.alightTimer <= 0) {
        const match = this.pendingMatch;
        this.pendingMatch = null;
        this.doorOpen = false;
        this.alightingDest = null;
        this.alightingIndices = [];
        this.completeTrioAlight(match);
      }
      return;
    }

    if (this.activeIntroModal || this.adRequestInFlight) return;

    // 1s Match countdown timer
    if (this.timeLeft !== null) {
      this.secTimerAccum += dt;
      if (this.secTimerAccum >= 1) {
        this.secTimerAccum -= 1;
        this.timeLeft = Math.max(0, this.timeLeft - 1);
        if (this.timeLeft <= 0) {
          this.triggerFail('停靠倒计时结束，地铁必须准点发车！');
          return;
        }
      }
    }

    // Auto-clear check & execution
    const autoSeq = this.getAutoClearPlan();
    if (autoSeq && autoSeq.length > 0) {
      if (!this.autoPlayedChime) {
        this.autoPlayedChime = true;
        this.bridge.playSound('prop');
      }
      this.autoClearTimer += dt;
      if (this.autoClearTimer >= 0.28) {
        this.autoClearTimer = 0;
        this.boardFromLane(autoSeq[0]);
      }
      return;
    } else {
      this.autoPlayedChime = false;
      this.autoClearTimer = 0;
    }

    // Periodic VIP destination shift (1s tick)
    if (this.getVipWaitingCount() > 0) {
      this.vipTimerAccum += dt;
      if (this.vipTimerAccum >= 1) {
        this.vipTimerAccum -= 1;
        this.stepVipShifts();
      }
    }

    // Periodic Line Cutter auto-advance (Sunglasses Kid dashes faster with 1.6x moveSpeed)
    const hasCutterWaiting = this.queueManager.hasPassenger(
      (p, pos) => pos.posIdx >= 1 && p.role === 'cutter'
    );
    const hasAgileKidCutter = this.queueManager.hasPassenger(
      (p, pos) => pos.posIdx >= 1 && p.role === 'cutter' && p.subclassType === 'sunglasses_kid'
    );
    const cutterInterval = hasAgileKidCutter ? 2.6 : 4.0;
    if (hasCutterWaiting && this.troublemakersFrozenSteps <= 0) {
      this.cutterTimerAccum += dt;
      if (this.cutterTimerAccum >= cutterInterval) {
        this.cutterTimerAccum = 0;
        const someoneCut = this.queueManager.stepCuttersForward();
        if (someoneCut) {
          this.bridge.playSound('fail');
          let cutterAnchor: VoiceBubbleAnchor = { kind: 'megaphone' };
          const lanesNow = this.queueManager.getAllLanes();
          for (let li = 0; li < lanesNow.length; li++) {
            const idx = lanesNow[li].findIndex((p) => p.role === 'cutter');
            if (idx >= 0) {
              cutterAnchor = {
                kind: 'passenger',
                passengerId: lanesNow[li][idx].id,
                laneIdx: li,
                posIdx: idx,
              };
              break;
            }
          }
          this.pushVoiceBubble(
            this.voiceManager.triggerSubclassQuote(
              'sunglasses_kid',
              this.save.dialect ?? 'mandarin',
              cutterAnchor
            )
          );
          this.flashBanner('注意：戴墨镜熊孩子按耐不住敏捷冲刺往前挤了一位！', 'rose');
        }
      }
    } else {
      this.cutterTimerAccum = 0;
    }
  }

  private stepVipShifts(): void {
    let shiftedNotice: DestinationId | null = null;
    const shiftReset = this.isEndless
      ? this.endlessWave >= 11
        ? 5
        : 6
      : this.currentLevelId >= 61
        ? 5
        : 6;

    const nextLanes = this.lanes.map((col) => col.map((p) => ({ ...p })));
    for (let c = 0; c < nextLanes.length; c++) {
      for (let r = 0; r < nextLanes[c].length; r++) {
        const p = nextLanes[c][r];
        if (!p.isVip || !p.destination) continue;
        const currSec = p.vipShiftSeconds ?? 6;
        if (currSec > 1) {
          nextLanes[c][r].vipShiftSeconds = currSec - 1;
        } else {
          const currentDest = p.destination;
          const eligibleStops = this.routeStops.filter((s) => {
            if (s === currentDest) return false;
            if (!this.isEndless && !this.detourTriggered && this.currentLevel.detourRule) {
              return this.currentLevel.detourRule.newRouteStops.includes(s);
            }
            return true;
          });
          const swappable = eligibleStops.filter((stop) =>
            nextLanes.some((col) =>
              col.some(
                (cand, idx) =>
                  idx >= 1 && !cand.isVip && cand.role !== 'hogger' && cand.destination === stop
              )
            )
          );
          const poolStops = swappable.length > 0 ? swappable : eligibleStops;
          if (poolStops.length > 0) {
            const newDest = poolStops[Math.floor(Math.random() * poolStops.length)];
            nextLanes[c][r].destination = newDest;
            nextLanes[c][r].vipShiftSeconds = shiftReset;
            shiftedNotice = newDest;

            let swapped = false;
            for (let sc = 0; sc < nextLanes.length && !swapped; sc++) {
              for (let sr = nextLanes[sc].length - 1; sr >= 1; sr--) {
                const cand = nextLanes[sc][sr];
                if (!cand.isVip && cand.role !== 'hogger' && cand.destination === newDest) {
                  nextLanes[sc][sr].destination = currentDest;
                  swapped = true;
                  break;
                }
              }
            }
          } else {
            nextLanes[c][r].vipShiftSeconds = shiftReset;
          }
        }
      }
    }
    this.lanes = nextLanes;
    if (shiftedNotice) {
      this.bridge.playSound('vip');
      this.flashBanner(`重要人物改变行程！新目的地：【${DESTINATIONS[shiftedNotice].name}】`, 'amber');
    }
  }

  /* ==================== BOARDING & MATCHING ==================== */
  private spawnEjectBurst(destination: DestinationId, combo: number): void {
    const destHex = DESTINATIONS[destination].hex;
    const colors = [destHex, '#FACC15', '#FDE047', '#FFFFFF', '#34D399'];
    const count = combo >= 2 ? 36 : 22;
    for (let i = 0; i < count; i++) {
      const isPassenger = i < 4;
      const originX = 0.16 + (i % 4) * 0.22 + (Math.random() - 0.5) * 0.08;
      const angle = isPassenger
        ? -Math.PI * 0.5 + (Math.random() - 0.5) * 0.45
        : -Math.PI * 0.5 + (Math.random() - 0.5) * 2.0;
      const speed = isPassenger ? 1.3 + Math.random() * 0.6 : 0.4 + Math.random() * 0.72;
      this.ejectParticles.push({
        x: originX,
        y: 0.45,
        vx: Math.cos(angle) * speed,
        vy: (isPassenger ? -1.55 : Math.sin(angle) * speed) - 0.22,
        color: isPassenger ? destHex : colors[i % colors.length],
        size: isPassenger ? 18 : i % 3 === 0 ? 6 : 4,
        life: 0.72 + Math.random() * 0.3,
        maxLife: 1.02,
        kind: isPassenger ? 'passenger' : i % 3 === 0 ? 'coin' : i % 2 === 0 ? 'spark' : 'confetti',
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnHoggerEvictBurst(seatIdx: number): void {
    const colors = ['#EF4444', '#FACC15', '#FCA5A5', '#FFFFFF'];
    const originX = clamp(0.18 + seatIdx * 0.12, 0.15, 0.85);
    for (let i = 0; i < 24; i++) {
      const isPassenger = i === 0;
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.8;
      const speed = isPassenger ? 1.55 : 0.48 + Math.random() * 0.78;
      this.ejectParticles.push({
        x: originX,
        y: 0.5,
        vx: Math.cos(angle) * speed,
        vy: (isPassenger ? -1.7 : Math.sin(angle) * speed) - 0.25,
        color: colors[i % colors.length],
        size: isPassenger ? 16 : i % 2 === 0 ? 5.5 : 4,
        life: 0.75 + Math.random() * 0.25,
        maxLife: 1.0,
        kind: isPassenger ? 'passenger' : i % 3 === 0 ? 'spark' : 'confetti',
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 16,
      });
    }
  }

  private checkTrioAlightOrDeadlock(): void {
    const match = evaluateTrioElimination(this.seats, this.routeStops, this.skippedStops);
    if (match) {
      const nextCombo = this.comboCount + 1;
      this.comboCount = nextCombo;
      const nextStreak = this.comboWindowLeft > 0 ? this.comboStreak + 1 : 1;
      this.comboStreak = nextStreak;
      this.comboWindowLeft = 4.8;
      const displayCombo = Math.max(nextCombo, nextStreak);
      this.maxCombo = Math.max(this.maxCombo, displayCombo);

      this.doorOpen = true;
      this.alightingDest = match.destination;
      this.alightingIndices = [...match.indices];
      this.pendingMatch = {
        destination: match.destination,
        indices: [...match.indices],
        seatsSnapshot: [...this.seats],
      };
      this.alightTimer = 0.26;
      this.carriageBounceVel -= displayCombo >= 2 ? 125 : 88;
      this.impactFlashAlpha = Math.max(
        this.impactFlashAlpha,
        displayCombo >= 3 ? 0.34 : displayCombo === 2 ? 0.22 : 0.10
      );

      this.spawnEjectBurst(match.destination, displayCombo);
      const centerSlot =
        match.indices.reduce((s, idx) => s + idx, 0) / Math.max(1, match.indices.length);
      this.spawnFloatingTag(
        displayCombo >= 2 ? `爽! ×${displayCombo}喷射!` : '刷卡喷射!',
        'carriage',
        clamp((centerSlot + 0.5) / Math.max(1, this.maxSeats), 0.18, 0.82),
        0.22,
        displayCombo >= 2 ? '#FEF08A' : '#ECFDF5',
        displayCombo >= 2 ? '#DC2626' : '#059669',
        0.92,
        displayCombo >= 2 ? 1.4 : 1.25
      );
      this.bridge.playSound(displayCombo >= 2 ? 'combo' : 'alight', displayCombo);
      this.bridge.vibrate(displayCombo >= 2 ? 'long' : 'short');

      const dialect = this.save.dialect ?? 'mandarin';
      const voiceBubble = this.voiceManager.triggerEliminationQuote(dialect, displayCombo, this.clockTime);
      this.pushVoiceBubble(voiceBubble);

      if (displayCombo >= 2) {
        this.shakeTimeLeft = Math.max(this.shakeTimeLeft, Math.min(0.45, 0.28 + displayCombo * 0.03));
        this.shakeIntensity = Math.max(this.shakeIntensity, Math.min(9.5, 4.2 + displayCombo * 1.1));
        this.strobeTimeLeft = Math.max(this.strobeTimeLeft, 0.55);
        this.comboStamp = {
          text: displayCombo >= 3 ? `早高峰奇迹！×${displayCombo}` : `车厢瞬间清爽！×${displayCombo}`,
          ttl: 1.1,
          combo: displayCombo,
        };
        this.comboPopup = {
          combo: displayCombo,
          ttl: 1.15,
          maxTtl: 1.15,
          destination: match.destination,
        };
      }
      return;
    }

    // No trio yet -> Check Nurse & Doctor buffers and deadlock
    const usedCount = getSeatedCapacityUsed(this.seats);
    const nurseActive = this.isEndless || this.currentLevel.hasNurse;
    if (
      nurseActive &&
      !this.nurseBufferUsed &&
      this.seats.some((p) => p.profession === 'nurse') &&
      usedCount >= 5
    ) {
      this.nurseBufferUsed = true;
      if (this.timeLeft !== null) this.timeLeft += 5;
      this.bridge.playSound('prop');
      this.flashBanner('护士应急缓冲：停靠时间 +5 秒（不增加座席）', 'teal');
    }

    if (
      !this.doctorBufferUsed &&
      this.seats.some((p) => p.profession === 'doctor') &&
      usedCount >= 5
    ) {
      this.doctorBufferUsed = true;
      this.maxSeats = Math.min(8, this.maxSeats + 1);
      this.bridge.playSound('prop');
      this.flashBanner('孕妇乘客：临时加座 +1（不延长停靠时间）', 'teal');
    }

    if (isSeatCapacityDeadlocked(this.seats, this.maxSeats, this.routeStops, this.skippedStops)) {
      this.triggerFail('车厢座位已满，且无法凑齐当前可停靠站点的三人组！');
    }
  }

  private completeTrioAlight(match: {
    destination: DestinationId;
    indices: number[];
    seatsSnapshot: Passenger[];
  }): void {
    const { matchedPassengers, remainingSeats } = applyTrioElimination(match.seatsSnapshot, {
      destination: match.destination,
      indices: match.indices,
    });

    const effCombo = Math.max(this.comboCount, this.comboStreak);
    this.seats = remainingSeats;
    this.delivered += 3;
    this.waveDelivered += 3;
    this.maxCombo = Math.max(this.maxCombo, effCombo);

    const bonusTicketsFromProf =
      matchedPassengers.filter((p) => p.profession === 'delivery').length * 2 +
      matchedPassengers.filter((p) => p.profession === 'elder').length * 3;
    const photoBonusSec = matchedPassengers.filter((p) => p.profession === 'photographer').length;

    const rolledProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
    let taskNotice: string | null = null;
    this.persistSave((prev) => {
      const baseNext: SaveData = {
        ...prev,
        tickets: prev.tickets + bonusTicketsFromProf,
        totalDelivered: (prev.totalDelivered ?? 0) + 3,
        campaignBestCombo: this.isEndless
          ? prev.campaignBestCombo ?? 0
          : Math.max(prev.campaignBestCombo ?? 0, this.maxCombo),
        endlessBestCombo: this.isEndless
          ? Math.max(prev.endlessBestCombo ?? 0, this.maxCombo)
          : prev.endlessBestCombo ?? 0,
      };
      const prog = applyDailyTaskProgress(baseNext, {
        addDelivered: 3,
        rolledBonusProp: rolledProp,
      });
      taskNotice = prog.noticeBanner;
      return prog.nextSave;
    });
    if (taskNotice) this.flashBanner(taskNotice, 'amber');

    const lvBonus =
      !this.isEndless && this.currentLevel.matchTimeBonus
        ? effCombo >= 2
          ? this.currentLevel.matchTimeBonus.comboSeconds
          : this.currentLevel.matchTimeBonus.baseSeconds
        : 0;
    const totalAddedSec = lvBonus + photoBonusSec;

    if (totalAddedSec > 0 && this.timeLeft !== null) {
      this.timeLeft += totalAddedSec;
      this.flashBanner(
        effCombo >= 2
          ? `连消×${effCombo}！停靠时间 +${totalAddedSec} 秒`
          : `到站下车！停靠时间 +${totalAddedSec} 秒`,
        'emerald'
      );
    } else if (bonusTicketsFromProf > 0) {
      this.flashBanner(`礼让/准点乘车！额外 +${bonusTicketsFromProf} 票根`, 'amber');
    }

    // Replenish Peak Surge (with probabilistic cut-in when unfrozen)
    const surgeStep = this.queueManager.replenishFromSurge(
      this.surgePool,
      this.activeSurgeTrigger ?? 11,
      { cutInChance: this.troublemakersFrozenSteps > 0 ? 0 : 0.35 }
    );
    if (surgeStep.addedCount > 0) {
      this.surgePool = surgeStep.remainingSurge;
      if (surgeStep.cutInEvents.length > 0) {
        this.notifyCutInEvent(surgeStep.cutInEvents[0]);
      } else {
        this.bridge.playSound('surge');
        this.flashBanner(`高峰潮汐涌入！+${surgeStep.addedCount} 名乘客补入队尾`, 'teal');
      }
    }

    // Detour Rule
    let detourChanged = false;
    if (
      !this.isEndless &&
      this.currentLevel.detourRule &&
      !this.detourTriggered &&
      this.delivered >= this.currentLevel.detourRule.triggerAtDelivered
    ) {
      this.routeStops = [...this.currentLevel.detourRule.newRouteStops];
      this.detourTriggered = true;
      detourChanged = true;
      this.bridge.playSound('shout');
      this.flashBanner(this.currentLevel.detourRule.message, 'amber');
    }

    // Express Skip-Stop phase update
    let skipChanged = false;
    if (this.activeSkipStopRule) {
      const phases = this.activeSkipStopRule.phases;
      const progressVal = this.isEndless ? this.waveDelivered : this.delivered;
      let bestIdx = this.skipPhaseIdx;
      for (let pi = this.skipPhaseIdx + 1; pi < phases.length; pi++) {
        if (progressVal >= phases[pi].minDelivered) bestIdx = pi;
      }
      if (bestIdx > this.skipPhaseIdx) {
        this.skipPhaseIdx = bestIdx;
        this.skippedStops = [...phases[bestIdx].skippedStops];
        skipChanged = true;
        this.bridge.playSound('prop');
        this.flashBanner(phases[bestIdx].message, 'amber');
      }
    }

    // Update active stop indicator
    const stopIdx = this.routeStops.indexOf(match.destination);
    const hasMoreAtMatched =
      this.seats.some((p) => p.destination === match.destination) ||
      this.lanes.some((col) => col.some((p) => p.destination === match.destination)) ||
      this.surgePool.some((p) => p.destination === match.destination);

    if (!hasMoreAtMatched || detourChanged || skipChanged) {
      const nextIdx = this.routeStops.findIndex(
        (s) =>
          !this.skippedStops.includes(s) &&
          (this.seats.some((p) => p.destination === s) ||
            this.lanes.some((col) => col.some((p) => p.destination === s)) ||
            this.surgePool.some((p) => p.destination === s))
      );
      if (nextIdx >= 0) this.activeStopIndex = nextIdx;
      else if (stopIdx >= 0) this.activeStopIndex = stopIdx;
    } else if (stopIdx >= 0) {
      this.activeStopIndex = stopIdx;
    }

    // Campaign Victory
    if (!this.isEndless && this.delivered >= this.currentLevel.targetDelivered) {
      const vipStillWaiting =
        this.lanes.some((col) => col.some((p) => p.isVip)) ||
        this.surgePool.some((p) => p.isVip);
      if (vipStillWaiting) {
        this.triggerFail('虽已达送客人数，但重要人物还在站台！他大喊：「我还没有上车！」');
        return;
      }
      this.trainPhase = 'departing';
      this.trainPhaseTimer = 0.55;
      this.trainPhaseNext = 'victory';
      this.bridge.playSound('depart');
      return;
    }

    // Endless Wave Clear
    if (this.isEndless && this.waveDelivered >= this.waveTarget) {
      const vipStillWaiting =
        this.lanes.some((col) => col.some((p) => p.isVip)) ||
        this.surgePool.some((p) => p.isVip);
      if (vipStillWaiting) {
        this.triggerFail('虽已达本波送客人数，但重要人物还在站台！他大喊：「我还没有上车！」');
        return;
      }
      this.trainPhase = 'departing';
      this.trainPhaseTimer = 0.55;
      this.trainPhaseNext = 'endless_next';
      this.bridge.playSound('depart');
      return;
    }

    // Check chained trios
    this.checkTrioAlightOrDeadlock();
  }

  private finishCampaignVictory(): void {
    let earnedStars = 3;
    const lvl = this.currentLevel;
    if (lvl.starTimeThresholds && this.timeLeft !== null) {
      const [threeStarSec, twoStarSec] = lvl.starTimeThresholds;
      if (this.timeLeft < twoStarSec) earnedStars = 1;
      else if (this.timeLeft < threeStarSec) earnedStars = 2;
    } else if (this.reviveUsed) {
      earnedStars = 2;
    }
    const rewardTickets = 10 + earnedStars * 5;
    this.victoryStars = earnedStars;
    this.victoryTickets = rewardTickets;
    this.bridge.playSound('victory');
    this.persistSave((prev) => ({
      ...prev,
      unlockedLevel: Math.max(prev.unlockedLevel, Math.min(TOTAL_LEVELS, lvl.id + 1)),
      stars: {
        ...prev.stars,
        [lvl.id]: Math.max(prev.stars[lvl.id] ?? 0, earnedStars),
      },
      tickets: prev.tickets + rewardTickets,
    }));
    this.buildMorningRushReport('victory');
    this.screen = 'VICTORY';
    this.bridge.showBannerAd?.('modal_bottom');
  }

  private advanceNextEndlessWave(): void {
    const nextWaveNum = this.endlessWave + 1;
    const clearedTotal = this.stopsCleared + 1;
    const nextWave = generateEndlessWave(nextWaveNum);
    const nextInitialSkipped = nextWave.skipStopRule?.phases[0]?.skippedStops ?? [];
    const vipRes = this.maybePromoteRandomVip(
      nextWave.lanes,
      [],
      nextInitialSkipped,
      nextWaveNum >= 11 ? 5 : 6
    );

    this.endlessWave = nextWaveNum;
    this.stopsCleared = clearedTotal;
    this.waveDelivered = 0;
    this.waveTarget = nextWave.targetInWave;
    this.routeName = nextWave.routeName;
    this.routeStops = [...nextWave.routeStops];
    this.activeStopIndex = 0;
    this.lanes = enrichLanesWithSubclasses(vipRes.lanes, 10 + nextWaveNum);
    this.surgePool =
      nextWave.surgePool.length > 0
        ? enrichLanesWithSubclasses([nextWave.surgePool], 10 + nextWaveNum)[0]
        : [];
    this.activeSurgeTrigger = nextWave.surgeTriggerRemaining;
    this.activeSkipStopRule = nextWave.skipStopRule;
    this.skipPhaseIdx = 0;
    this.skippedStops = [...nextInitialSkipped];
    this.timeLeft = nextWave.timerBonus;

    const hasHoggerInWave = vipRes.lanes.some((col) => col.some((p) => p.role === 'hogger'));
    const hasCutterInWave = vipRes.lanes.some((col) => col.some((p) => p.role === 'cutter'));
    this.propsLeft = {
      ...this.propsLeft,
      swap: this.propsLeft.swap + (nextWaveNum % 2 === 0 ? 1 : 0),
      remove: hasHoggerInWave
        ? Math.max(2, this.propsLeft.remove + 1)
        : this.propsLeft.remove + (nextWaveNum % 3 === 0 ? 1 : 0),
      shout: hasCutterInWave ? Math.max(1, this.propsLeft.shout) : this.propsLeft.shout,
    };

    const rolledWaveProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
    let newlyUnlockedModelName: string | null = null;
    const prevModels = this.save.unlockedTrainModels ?? ['classic_blue'];
    if (clearedTotal >= 3 && !prevModels.includes('midnight_gold')) {
      newlyUnlockedModelName = TRAIN_MODELS.midnight_gold.name;
    }
    if (clearedTotal >= 8 && !prevModels.includes('starlight_bullet')) {
      newlyUnlockedModelName = TRAIN_MODELS.starlight_bullet.name;
    }

    let taskNotice: string | null = null;
    this.persistSave((prev) => {
      const models = [...(prev.unlockedTrainModels ?? ['classic_blue'])];
      if (clearedTotal >= 3 && !models.includes('midnight_gold')) models.push('midnight_gold');
      if (clearedTotal >= 8 && !models.includes('starlight_bullet')) models.push('starlight_bullet');
      const baseNext: SaveData = {
        ...prev,
        tickets: prev.tickets + 15,
        endlessBestStops: Math.max(prev.endlessBestStops, clearedTotal),
        unlockedTrainModels: models,
      };
      const prog = applyDailyTaskProgress(baseNext, {
        addEndlessClear: 1,
        rolledBonusProp: rolledWaveProp,
      });
      taskNotice = prog.noticeBanner;
      return prog.nextSave;
    });

    this.flashBanner(
      taskNotice ??
        (newlyUnlockedModelName
          ? `末班车突破 ${clearedTotal} 站！解锁新车型【${newlyUnlockedModelName}】！`
          : vipRes.vipBanner ?? `到达${nextWave.routeName}！本波限时 ${nextWave.timerBonus} 秒 & +15 票根`),
      taskNotice || newlyUnlockedModelName || vipRes.vipBanner ? 'amber' : 'emerald'
    );
    this.beginTrainArrival();
  }

  private triggerFail(reason: string): void {
    this.clearActiveMatchTimers();
    const vipLeftBehind =
      this.lanes.some((col) => col.some((p) => p.isVip)) ||
      this.surgePool.some((p) => p.isVip);

    if (vipLeftBehind) {
      this.vipFailed = true;
      this.bridge.playSound('vip');
      this.bridge.speakLine('我还没有上车！', 'mandarin');
      this.failReason = reason.includes('我还没有上车')
        ? reason
        : `${reason}（重要人物未上车，大喊：「我还没有上车！」）`;
    } else {
      this.vipFailed = false;
      this.bridge.playSound('fail');
      this.failReason = reason;
    }
    this.bridge.vibrate('long');

    if (this.isEndless) {
      this.persistSave((prev) => ({
        ...prev,
        endlessBestDelivered: Math.max(prev.endlessBestDelivered, this.delivered),
        endlessBestCombo: Math.max(prev.endlessBestCombo, this.maxCombo),
        endlessBestStops: Math.max(prev.endlessBestStops, this.stopsCleared),
      }));
      this.buildMorningRushReport('fail');
      this.screen = 'ENDLESS_OVER';
    } else {
      this.buildMorningRushReport('fail');
      this.screen = 'GAME_OVER';
    }
    this.bridge.showBannerAd?.('modal_bottom');
  }

  /* ==================== PLAYER GAMEPLAY ACTIONS ==================== */
  public canBoardLane(laneIdx: number): boolean {
    if (
      this.screen !== 'PLAYING' ||
      this.pendingMatch !== null ||
      this.activePropMode !== null ||
      this.trainPhase !== 'docked' ||
      this.activeIntroModal !== null
    ) {
      return false;
    }
    const plan = this.queueManager.getFrontBoardingPlan(laneIdx);
    if (!plan) return false;
    return getSeatedCapacityUsed(this.seats) + plan.seatCost <= this.maxSeats;
  }

  public boardFromLane(laneIdx: number): void {
    if (
      this.screen !== 'PLAYING' ||
      this.activePropMode !== null ||
      this.activeIntroModal !== null
    ) {
      return;
    }

    if (this.trainPhase === 'arriving') {
      this.trainPhase = 'docked';
      this.trainPhaseTimer = 0;
      this.trainPhaseNext = null;
    }
    if (this.trainPhase !== 'docked') {
      return;
    }

    if (this.pendingMatch !== null) {
      const match = this.pendingMatch;
      this.pendingMatch = null;
      this.doorOpen = false;
      this.alightingDest = null;
      this.alightingIndices = [];
      this.completeTrioAlight(match);
      if (this.screen !== 'PLAYING' || this.trainPhase !== 'docked') {
        return;
      }
    }

    this.dismissVoiceBubbles();
    const first = this.queueManager.peekFrontPassenger(laneIdx);
    if (!first) return;

    if (isPassengerFrozen(first)) {
      this.bridge.playSound('click');
      this.flashBanner('车票冻僵了，先让隔壁排乘客上车帮忙解冻！', 'teal');
      return;
    }

    const plan = this.queueManager.getFrontBoardingPlan(laneIdx);
    if (!plan) return;
    const isHandInHandPair = plan.isPair;
    const usedNow = getSeatedCapacityUsed(this.seats);
    const boardingCost = plan.seatCost;

    if (usedNow + boardingCost > this.maxSeats) {
      this.bridge.playSound('fail');
      this.bridge.vibrate('short');
      this.broadcastUncle('reject_full', { force: true });
      this.flashBanner(
        isHandInHandPair
          ? '车厢空位不足 2 座，手拉手小情侣死活挤不上去！'
          : boardingCost === 2
            ? '大背包考研党占 2 座，当前车厢剩余座位不足！'
            : '车厢空位已满！',
        'rose'
      );
      return;
    }

    const dequeued = this.queueManager.dequeueFront(laneIdx);
    if (!dequeued) return;

    this.hintResult = null;
    this.comboCount = 0;

    const boardedList = dequeued.passengers;
    const codexKeys: CodexRoleKey[] = [];
    for (const b of boardedList) {
      if (b.isVip) codexKeys.push('vip');
      if (b.role === 'cutter') codexKeys.push('cutter');
      if (b.role === 'hogger') codexKeys.push('hogger');
      codexKeys.push(b.profession);
    }
    if (dequeued.revealedUmbrella) {
      codexKeys.push('umbrella');
    }

    // Thaw frozen tickets (includes anti-softlock guard)
    const thawedAny = this.queueManager.thawFrozenTickets() > 0;
    if (thawedAny) {
      codexKeys.push('frozen');
    }

    this.recordCodexEncounters(codexKeys);
    if (thawedAny) {
      this.bridge.playSound('thaw');
      this.flashBanner('车票已解冻，可正常点击上车！', 'teal');
    }

    // Line cutters step forward
    if (this.troublemakersFrozenSteps > 0) {
      this.troublemakersFrozenSteps -= 1;
    } else if (this.queueManager.stepCuttersForward()) {
      this.bridge.playSound('fail');
      this.flashBanner('注意：戴墨镜熊孩子在队伍里往前拱了一位！', 'rose');
    }

    // Peak surge refill (with probabilistic cut-in when unfrozen)
    const surgeStep = this.queueManager.replenishFromSurge(
      this.surgePool,
      this.activeSurgeTrigger ?? 11,
      { cutInChance: this.troublemakersFrozenSteps > 0 ? 0 : 0.35 }
    );
    const nextSurge = surgeStep.remainingSurge;
    if (surgeStep.addedCount > 0) {
      this.surgePool = nextSurge;
      if (surgeStep.cutInEvents.length > 0) {
        this.notifyCutInEvent(surgeStep.cutInEvents[0]);
      } else {
        this.bridge.playSound('surge');
        this.flashBanner(`高峰潮汐涌入！+${surgeStep.addedCount} 名乘客补入队尾`, 'teal');
      }
    }

    const nextSeats = [...this.seats, ...boardedList];

    // VIP parity guard
    const boardedVip = boardedList.find((b) => b.isVip && b.destination);
    if (boardedVip && boardedVip.destination) {
      const nextLanes = this.queueManager.getAllLanes().map((col) => col.map((p) => ({ ...p })));
      const counts: Partial<Record<DestinationId, number>> = {};
      const acc = (p: Passenger) => {
        if (p.role !== 'hogger' && p.destination) {
          counts[p.destination] = (counts[p.destination] ?? 0) + 1;
        }
      };
      nextSeats.forEach(acc);
      nextLanes.forEach((col) => col.forEach(acc));
      nextSurge.forEach(acc);
      const overDest = (Object.keys(counts) as DestinationId[]).find((d) => (counts[d] ?? 0) % 3 === 1);
      const underDest = (Object.keys(counts) as DestinationId[]).find((d) => (counts[d] ?? 0) % 3 === 2);
      if (overDest && underDest) {
        let balanced = false;
        for (let c = 0; c < nextLanes.length && !balanced; c++) {
          for (let idx = nextLanes[c].length - 1; idx >= 1; idx--) {
            const cand = nextLanes[c][idx];
            if (!cand.isVip && !cand.pairId && cand.role !== 'hogger' && cand.destination === overDest) {
              nextLanes[c][idx] = { ...cand, destination: underDest };
              balanced = true;
              break;
            }
          }
        }
      }
      this.queueManager.setLanes(nextLanes);
    }

    this.seats = nextSeats;
    while (this.laneStepAnims.length < this.lanes.length) this.laneStepAnims.push(0);
    this.laneStepAnims[laneIdx] = 0.16;
    for (const b of boardedList) {
      this.seatBoardAnims[b.id] = 0.24;
    }

    const boardedInspector = boardedList.some((p) => p.profession === 'inspector');
    if (boardedInspector && this.timeLeft !== null) {
      this.timeLeft += 4;
    }

    const dialect = this.save.dialect ?? 'mandarin';
    const hoggerPassenger = boardedList.find((p) => isSeatHogger(p));
    const thermosUnclePassenger = boardedList.find((p) => p.subclassType === 'thermos_uncle');
    const sunglassesKidPassenger = boardedList.find((p) => p.subclassType === 'sunglasses_kid');
    const couplePassenger = boardedList.find(
      (p) => isHandInHandPair || p.subclassType === 'lovey_dovey_couple'
    );
    const seatIndexOf = (p: Passenger | undefined) =>
      p ? this.seats.findIndex((s) => s.id === p.id) : -1;

    this.carriageBounceVel += hoggerPassenger || boardingCost >= 2 ? 105 : 58;
    const leadSeatPos = Math.max(0, nextSeats.length - boardedList.length);
    const seatRatioX = clamp((leadSeatPos + 0.5) / Math.max(1, this.maxSeats), 0.14, 0.86);

    if (boardedVip && boardedVip.destination) {
      this.bridge.playSound('vip');
      this.spawnFloatingTag('VIP护驾!', 'carriage', seatRatioX, 0.25, '#FEF08A', '#B45309', 0.9, 1.3);
      this.flashBanner(
        `重要人物已上车！目的地已锁定为【${DESTINATIONS[boardedVip.destination].name}】`,
        'amber'
      );
    } else if (boardedInspector) {
      this.bridge.playSound('prop');
      this.spawnFloatingTag('督导+4s!', 'carriage', seatRatioX, 0.25, '#FEF08A', '#1E3A8A', 0.85, 1.25);
      this.flashBanner('传说调度督察上车督导！停靠时间 +4 秒', 'amber');
    } else if (hoggerPassenger) {
      this.bridge.playSound('fail');
      this.shakeTimeLeft = Math.max(this.shakeTimeLeft, 0.18);
      this.shakeIntensity = Math.max(this.shakeIntensity, 3.6);
      this.spawnFloatingTag('咚! 霸座!', 'carriage', seatRatioX, 0.22, '#FEF08A', '#991B1B', 0.95, 1.35);
      this.pushVoiceBubble(
        this.voiceManager.triggerCustomQuote(
          '霸座者：“我就坐这儿哪也不去！除非拿【请下车】喊大叔广播赶我！”',
          dialect,
          'attendant',
          'rose',
          { kind: 'passenger', passengerId: hoggerPassenger.id, seatIndex: seatIndexOf(hoggerPassenger) }
        )
      );
      this.flashBanner('霸座者占座不消！请用底部【请下车】点击他触发广播轰飞！', 'rose');
    } else if (couplePassenger) {
      this.bridge.playSound('board');
      this.spawnFloatingTag('黏上+2!', 'carriage', seatRatioX, 0.25, '#FFF1F2', '#BE185D', 0.82, 1.25);
      if (!this.isWarmupLevel()) {
        this.broadcastUncle('board_couple', {
          force: true,
          anchor: { kind: 'passenger', passengerId: couplePassenger.id, seatIndex: seatIndexOf(couplePassenger) },
        });
      }
      this.flashBanner('腻腻歪歪的情侣绑定上车，一口气占俩座！', 'emerald');
    } else if (boardingCost === 2) {
      this.bridge.playSound('board');
      this.spawnFloatingTag('挤! 占2座', 'carriage', seatRatioX, 0.25, '#EFF6FF', '#1D4ED8', 0.82, 1.25);
    } else if (thermosUnclePassenger) {
      this.bridge.playSound('board');
      if (!this.isEarlyOnboardingLevel()) {
        this.spawnFloatingTag('咕嘟~', 'carriage', seatRatioX, 0.28, '#FEF3C7', '#92400E', 0.65, 1.15);
        this.pushVoiceBubble(
          this.voiceManager.triggerSubclassQuote('thermos_uncle', dialect, {
            kind: 'passenger',
            passengerId: thermosUnclePassenger.id,
            seatIndex: seatIndexOf(thermosUnclePassenger),
          })
        );
      }
    } else if (sunglassesKidPassenger) {
      this.bridge.playSound('board');
      if (!this.isEarlyOnboardingLevel()) {
        this.spawnFloatingTag('蹭!', 'carriage', seatRatioX, 0.28, '#FFEDD5', '#C2410C', 0.65, 1.2);
        this.pushVoiceBubble(
          this.voiceManager.triggerSubclassQuote('sunglasses_kid', dialect, {
            kind: 'passenger',
            passengerId: sunglassesKidPassenger.id,
            seatIndex: seatIndexOf(sunglassesKidPassenger),
          })
        );
      }
    } else {
      this.bridge.playSound('board');
      if (!this.isEarlyOnboardingLevel()) {
        this.spawnFloatingTag('滴!', 'carriage', seatRatioX, 0.30, '#ECFEFF', '#0F766E', 0.52, 1.15);
        const leadBoarded = boardedList[0];
        this.pushVoiceBubble(
          this.voiceManager.triggerBoardingQuote(
            dialect,
            'board',
            this.clockTime,
            false,
            leadBoarded
              ? { kind: 'passenger', passengerId: leadBoarded.id, seatIndex: seatIndexOf(leadBoarded) }
              : { kind: 'megaphone' }
          )
        );
      }
    }
    this.bridge.vibrate('short');

    // Courier same-lane bonus
    const newStreak = this.lastBoardedLane === laneIdx ? this.sameLaneStreak + 1 : 1;
    const hasCourierBoarded = boardedList.some((b) => b.profession === 'courier');
    const involvesCourier =
      hasCourierBoarded || (this.lastBoardedLane === laneIdx && this.lastBoardedWasCourier);
    this.lastBoardedLane = laneIdx;
    this.sameLaneStreak = newStreak;
    this.lastBoardedWasCourier = hasCourierBoarded;

    if (
      (this.isEndless || this.currentLevel.hasCourier) &&
      newStreak >= 2 &&
      involvesCourier &&
      boardedList.every((b) => b.role !== 'hogger')
    ) {
      this.bridge.playSound('prop');
      this.persistSave((prev) => ({ ...prev, tickets: prev.tickets + 5 }));
      if (this.timeLeft !== null) this.timeLeft += 2;
      this.spawnFloatingTag('同列+5票!', 'carriage', seatRatioX, 0.14, '#FEF08A', '#B45309', 0.9, 1.3);
      this.flashBanner('快递员同列连送！+5 票根 +2秒', 'amber');
    }

    this.checkTrioAlightOrDeadlock();
  }

  public activateProp(prop: Exclude<PropType, 'pause'>): void {
    if (this.screen !== 'PLAYING' || this.pendingMatch !== null) return;
    this.dismissVoiceBubbles();

    if (prop === 'swap') {
      if (this.propsLeft.swap <= 0) return;
      this.activePropMode = this.activePropMode === 'swap' ? null : 'swap';
      this.swapFirstPick = null;
      this.bridge.playSound('prop');
    } else if (prop === 'remove') {
      if (this.propsLeft.remove <= 0 || this.seats.length === 0) return;
      this.activePropMode = this.activePropMode === 'remove' ? null : 'remove';
      this.swapFirstPick = null;
      this.bridge.playSound('prop');
    } else if (prop === 'shout') {
      if (this.propsLeft.shout <= 0) return;
      this.activePropMode = null;
      this.troublemakersFrozenSteps = 4;
      this.propsLeft = { ...this.propsLeft, shout: Math.max(0, this.propsLeft.shout - 1) };
      this.consumePropFromInventory('shout');
      this.queueManager.shuffleQueues();
      const cutterCountNow = this.queueManager.countPassengers((p) => p.role === 'cutter');
      if (cutterCountNow > 0) {
        this.matchCuttersStopped += cutterCountNow;
        this.recordCodexEncounters(['cutter']);
      } else {
        this.matchCuttersStopped += 1;
      }
      this.bridge.playSound('shout');
      this.shakeTimeLeft = 0.34;
      this.shakeIntensity = 5.0;
      this.impactFlashAlpha = Math.max(this.impactFlashAlpha, 0.24);
      this.shoutWaveEffect = { age: 0, duration: 0.65 };
      this.spawnFloatingTag('定! 全员站好!', 'center', 0.5, 0.52, '#FEF08A', '#1D4ED8', 0.95, 1.4);
      this.broadcastUncle('shout_cutter', { force: true });
      this.flashBanner('司机喊话：站台喇叭鸣响，候车队列重新排序！', 'teal');
    } else if (prop === 'hint') {
      if (this.propsLeft.hint <= 0) return;
      this.activePropMode = null;
      if (this.queueManager.revealFrontUmbrellas(4)) {
        this.recordCodexEncounters(['umbrella']);
      }
      const rawHint = findBestHintMove(
        this.seats,
        this.queueManager.getAllLanes(),
        this.routeStops,
        this.maxSeats,
        this.skippedStops
      );
      this.hintResult =
        rawHint.type === 'remove' &&
        rawHint.seatIndex !== undefined &&
        this.seats[rawHint.seatIndex] &&
        isSeatHogger(this.seats[rawHint.seatIndex])
          ? {
              ...rawHint,
              message: '车上有【霸座者】占座！请使用底部【请下车】点击他将其广播轰飞！',
            }
          : rawHint;
      if (this.propsLeft.hint < 50) {
        this.propsLeft = { ...this.propsLeft, hint: Math.max(0, this.propsLeft.hint - 1) };
        this.consumePropFromInventory('hint');
      }
      this.bridge.playSound('prop');
    }
  }

  public cancelPropMode(): void {
    this.activePropMode = null;
    this.swapFirstPick = null;
    this.bridge.playSound('click');
  }

  public selectForSwap(laneIdx: number, posIdx: number): void {
    if (this.activePropMode !== 'swap') return;
    if (!this.queueManager.getPassengerAt(laneIdx, posIdx)) return;
    this.dismissVoiceBubbles();

    if (!this.swapFirstPick) {
      this.swapFirstPick = { laneIdx, posIdx };
      this.bridge.playSound('prop');
      return;
    }

    if (this.swapFirstPick.laneIdx === laneIdx && this.swapFirstPick.posIdx === posIdx) {
      this.swapFirstPick = null;
      return;
    }

    const swapRes = this.queueManager.swapPassengers(this.swapFirstPick, { laneIdx, posIdx });
    if (!swapRes) return;
    if (swapRes.revealedUmbrellaCount > 0) {
      this.recordCodexEncounters(['umbrella']);
    }

    this.propsLeft = { ...this.propsLeft, swap: Math.max(0, this.propsLeft.swap - 1) };
    this.consumePropFromInventory('swap');
    this.activePropMode = null;
    this.swapFirstPick = null;
    this.hintResult = null;
    this.bridge.playSound('prop');
    this.flashBanner('挤一挤成功：两位候车乘客已换位！', 'amber');
  }

  public selectSeatToRemove(seatIdx: number): void {
    if (this.activePropMode !== 'remove') return;
    if (this.propsLeft.remove <= 0) return;
    const target = this.seats[seatIdx];
    if (!target) return;
    this.dismissVoiceBubbles();

    this.propsLeft = { ...this.propsLeft, remove: Math.max(0, this.propsLeft.remove - 1) };
    this.consumePropFromInventory('remove');
    this.activePropMode = null;
    this.hintResult = null;

    // 霸座者：通过【请下车】统一触发站务大叔“广播轰飞”特效并永久清离站台
    if (isSeatHogger(target)) {
      this.triggerHoggerBroadcastBlast(seatIdx, target);
      return;
    }

    this.seats = this.seats.filter((_, idx) => idx !== seatIdx);

    const spawnRes = this.spawnPassengerWithCutIn(target, { cutInChance: 0.3 });
    if (!spawnRes.didCutIn) {
      this.bridge.playSound('prop');
      this.flashBanner(`已请乘客下车并回到第 ${spawnRes.laneIdx + 1} 列队尾重新排队`, 'amber');
    }
  }

  public getSeatedHoggerCount(): number {
    return this.seats.filter((p) => isSeatHogger(p)).length;
  }

  /**
   * 触发站务大叔“广播轰飞”视觉与音效演出（合并至【请下车】点击霸座者时自动触发）
   */
  private triggerHoggerBroadcastBlast(hoggerIdx: number, hogger: Passenger): void {
    const seatUnitStart = getSeatedCapacityUsed(this.seats.slice(0, hoggerIdx));
    const seatCost = getPassengerSeatUnits(hogger);
    const maxSeatsSnapshot = this.maxSeats;

    if (hogger instanceof SeatHoggerPassenger) {
      hogger.evictByBroadcast();
    }
    this.matchHoggersEvicted += 1;

    this.seats = this.seats.filter((_, idx) => idx !== hoggerIdx);

    const waveIdBase = Math.round(this.clockTime * 1000) + this.quoteSeq;
    this.broadcastShockwaves.push(
      { id: waveIdBase + 1, age: 0, duration: 0.72, color: '#FACC15', maxRadius: 320 },
      { id: waveIdBase + 2, age: -0.09, duration: 0.82, color: '#EF4444', maxRadius: 360 },
      { id: waveIdBase + 3, age: -0.18, duration: 0.92, color: '#38BDF8', maxRadius: 400 }
    );
    this.evictedHoggerBlast = {
      passenger: hogger,
      seatUnitStart,
      seatCost,
      maxSeatsSnapshot,
      age: 0,
      duration: 0.95,
      shakePhaseDuration: 0.24,
      dirX: hoggerIdx < 2 ? -0.42 : 0.48,
      dirY: -1.0,
    };

    this.spawnHoggerEvictBurst(hoggerIdx);
    this.bridge.playSound('hogger_evict');
    this.bridge.vibrate('long');
    this.shakeTimeLeft = 0.48;
    this.shakeIntensity = 7.5;
    this.impactFlashAlpha = Math.max(this.impactFlashAlpha, 0.38);
    this.carriageBounceVel -= 130;
    this.spawnFloatingTag(
      '广播轰飞!!',
      'carriage',
      clamp((seatUnitStart + seatCost * 0.5) / Math.max(1, maxSeatsSnapshot), 0.18, 0.82),
      0.2,
      '#FEF08A',
      '#DC2626',
      1.0,
      1.45
    );
    this.recordCodexEncounters(['hogger']);
    this.broadcastUncle('evict_hogger', { force: true });
    this.flashBanner('站务广播点名批评！霸座者被声波轰出站台！', 'emerald');

    this.checkTrioAlightOrDeadlock();
  }

  /**
   * 乘客生成并加入候车队列（含概率随机插队），若发生插队则自动触发警示音效与调度提示。
   */
  public spawnPassengerWithCutIn(
    passenger: Passenger,
    options: SpawnCutInOptions = {}
  ): SpawnCutInResult {
    const effectiveChance =
      this.troublemakersFrozenSteps > 0 && options.cutInChance === undefined ? 0 : options.cutInChance;
    const res = this.queueManager.spawnPassengerWithCutIn(passenger, {
      ...options,
      cutInChance: effectiveChance,
    });
    if (res.didCutIn) {
      this.notifyCutInEvent(res);
    }
    return res;
  }

  private notifyCutInEvent(res: SpawnCutInResult, onWaveSpawn = false): void {
    this.bridge.playSound('cut_in');
    this.bridge.vibrate('long');
    this.shakeTimeLeft = 0.25;
    this.shakeIntensity = 3.5;
    this.spawnFloatingTag(
      '溜! 插队!',
      'lane',
      clamp((res.laneIdx + 0.5) / Math.max(1, this.lanes.length), 0.12, 0.88),
      clamp((res.posIdx + 0.4) / 4, 0.12, 0.82),
      '#FFFFFF',
      '#DC2626',
      0.95,
      1.3
    );
    this.cutInAlert = {
      laneIdx: res.laneIdx,
      posIdx: res.posIdx,
      passengerId: res.passenger.id,
      ttl: 2.6,
    };
    const dialect = this.save.dialect ?? 'mandarin';
    const bubble = this.voiceManager.triggerCustomQuote(
      onWaveSpawn
        ? `有人刚进站就直接插进第${res.laneIdx + 1}列！快重新调整调度！`
        : `警报！新乘客插队挤到第${res.laneIdx + 1}列第${res.posIdx + 1}位了！`,
      dialect,
      res.passenger.subclassType === 'sunglasses_kid' ? 'sunglasses_kid' : 'attendant',
      'rose',
      {
        kind: 'passenger',
        passengerId: res.passenger.id,
        laneIdx: res.laneIdx,
        posIdx: res.posIdx,
      }
    );
    this.pushVoiceBubble(bubble);
    this.flashBanner(
      `插队警报：新乘客插入第 ${res.laneIdx + 1} 列第 ${res.posIdx + 1} 位，请调整调度！`,
      'rose',
      2.6
    );
  }

  /* ==================== REWARDED ADS & REVIVE (IAA) ==================== */
  private launchRewardedAd(
    placement: RewardedAdPlacement,
    prevScreen: GameScreenState,
    context: AdRewardContext
  ): void {
    if (this.adRequestInFlight) return;

    const hasReal = Boolean(
      this.bridge.hasRealRewardedAd?.(placement) && this.bridge.showRewardedAd
    );
    if (hasReal && this.bridge.showRewardedAd) {
      this.adRequestInFlight = true;
      this.previousScreenBeforeAd = prevScreen;
      this.bridge.hideBannerAd?.();
      this.bridge
        .showRewardedAd(placement)
        .then((res) => {
          this.adRequestInFlight = false;
          if (res.rewarded) {
            context.onComplete();
          } else if (!res.supported) {
            this.openSimulatedAdFallback(prevScreen, context);
          } else if (res.cancelled) {
            this.flashToast('需完整观看激励视频才能领取奖励哦', false);
          } else {
            this.flashToast('激励视频暂未就绪，请稍后再试', false);
          }
        })
        .catch(() => {
          this.adRequestInFlight = false;
          this.flashToast('激励视频拉取失败，请稍后再试', false);
        });
      return;
    }

    this.openSimulatedAdFallback(prevScreen, context);
  }

  private openSimulatedAdFallback(prevScreen: GameScreenState, context: AdRewardContext): void {
    this.previousScreenBeforeAd = prevScreen;
    this.adCountdown = 3;
    this.adAccum = 0;
    this.adContext = context;
    this.bridge.hideBannerAd?.();
    this.screen = 'SIMULATED_AD';
  }

  public watchDoubleVictoryAd(): void {
    if (this.alreadyDoubled) return;
    this.launchRewardedAd('double_victory', 'VICTORY', {
      kind: 'double_tickets',
      baseTickets: this.victoryTickets,
      onComplete: () => {
        this.persistSave((prev) => ({ ...prev, tickets: prev.tickets + this.victoryTickets }));
        this.victoryTickets *= 2;
        this.alreadyDoubled = true;
        this.adContext = null;
        this.screen = 'VICTORY';
        this.bridge.showBannerAd?.('modal_bottom');
        this.bridge.playSound('victory');
      },
    });
  }

  public watchPropRefillAd(prop: keyof PropCounts): void {
    if (this.screen !== 'PLAYING' || this.activeIntroModal || this.adRequestInFlight) return;
    if (this.propsLeft[prop] > 0) return;

    this.launchRewardedAd('prop_refill', 'PLAYING', {
      kind: 'prop_refill',
      propId: prop,
      rewardSummary: `免费补给【${PROP_CN_NAMES[prop]}】+1 次`,
      onComplete: () => {
        this.propsLeft = { ...this.propsLeft, [prop]: this.propsLeft[prop] + 1 };
        this.adContext = null;
        this.screen = 'PLAYING';
        this.bridge.playSound('prop');
        this.flashBanner(`激励补给成功！【${PROP_CN_NAMES[prop]}】+1 次`, 'emerald');
      },
    });
  }

  public watchReviveAd(): void {
    if (this.reviveUsed) return;
    const prevScreen: GameScreenState = this.isEndless ? 'ENDLESS_OVER' : 'GAME_OVER';
    this.launchRewardedAd('revive', prevScreen, {
      kind: 'revive',
      onComplete: () => {
        if (this.timeLeft !== null) {
          this.timeLeft = Math.max(25, this.timeLeft + 25);
        }
        const nextSeats = this.seats.map((p) => ({ ...p }));
        const returned: Passenger[] = [];
        let clearedCount = 0;
        let hoggersKicked = 0;

        // 1. 踢飞车厢里所有霸座者（永久清离站台）
        for (let i = nextSeats.length - 1; i >= 0; i--) {
          if (isSeatHogger(nextSeats[i])) {
            nextSeats.splice(i, 1);
            clearedCount += 1;
            hoggersKicked += 1;
          }
        }

        const hasWaiting = this.lanes.some((col) => col.length > 0);
        const isBoardable = (testSeats: Passenger[]): boolean =>
          !hasWaiting ||
          this.lanes.some((col) => {
            if (col.length === 0) return false;
            const first = col[0];
            if ((first.frozenClicksLeft ?? 0) > 0) return false;
            const sec = col[1];
            const pair = Boolean(first.pairId && sec?.pairId === first.pairId && (sec.frozenClicksLeft ?? 0) === 0);
            const cost = pair ? getPassengerSeatCost(first) + getPassengerSeatCost(sec) : getPassengerSeatCost(first);
            return getUsedSeats(testSeats) + cost <= this.maxSeats;
          });

        // 2. 至少清出 3 个空位，且保证队首至少有一列能立刻上车
        while (nextSeats.length > 0) {
          const freeUnits = this.maxSeats - getUsedSeats(nextSeats);
          if (freeUnits >= 3 && isBoardable(nextSeats)) break;

          const openSet = new Set(this.routeStops.filter((s) => !this.skippedStops.includes(s)));
          let evictIdx = nextSeats.length - 1;
          let lowestScore = Number.POSITIVE_INFINITY;
          for (let i = nextSeats.length - 1; i >= 0; i--) {
            const p = nextSeats[i];
            const sameCount = nextSeats.filter(
              (x) => !isSeatHogger(x) && x.destination === p.destination
            ).length;
            const isOpen = p.destination !== null && openSet.has(p.destination) ? 10 : 0;
            const vipBonus = p.isVip ? 3 : 0;
            const score = sameCount + isOpen + vipBonus;
            if (score < lowestScore) {
              lowestScore = score;
              evictIdx = i;
            }
          }
          const [removed] = nextSeats.splice(evictIdx, 1);
          if (removed) returned.push({ ...removed, umbrellaHidden: false });
          clearedCount += 1;
        }

        if (clearedCount > 0) {
          this.seats = nextSeats;
          for (const ret of returned) {
            this.queueManager.enqueueToShortest(ret);
          }
        }

        if (hoggersKicked > 0) {
          this.matchHoggersEvicted += hoggersKicked;
          this.bridge.playSound('hogger_evict');
          this.shakeTimeLeft = Math.max(this.shakeTimeLeft, 0.42);
          this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
        }

        this.reviveUsed = true;
        this.vipFailed = false;
        this.adContext = null;
        this.screen = 'PLAYING';
        this.bridge.hideBannerAd?.();
        this.beginTrainArrival();
        this.broadcastUncle('revive', { force: true });
        this.flashBanner(
          hoggersKicked > 0
            ? `站务大叔全力清场！踢飞 ${hoggersKicked} 名霸座、腾出空位并延停 +25 秒！`
            : clearedCount > 0
              ? `站务大叔紧急疏通！+25秒并清出 ${clearedCount} 人空位！`
              : '站务大叔吹哨延停！+25秒停靠时间！',
          'emerald'
        );
      },
    });
  }

  public watchCheckInAd(): void {
    const todayKey = getTodayDateKey();
    const curTask = normalizeDailyTaskForToday(this.save.dailyTask, todayKey);
    if (!curTask.checkedInToday || curTask.checkInAdClaimed) return;
    this.dailyTaskModalOpen = false;
    this.launchRewardedAd('double_checkin', 'TITLE_MENU', {
      kind: 'double_checkin',
      baseTickets: DAILY_TASK_CONFIG.checkInAdTickets,
      onComplete: () => {
        this.bridge.playSound('victory');
        this.persistSave((prev) => applyDailyTaskProgress(prev, { checkInAd: true }).nextSave);
        this.adContext = null;
        this.screen = 'TITLE_MENU';
        this.bridge.showBannerAd?.('menu_bottom');
        this.dailyTaskModalOpen = true;
      },
    });
  }

  public completeAd(): void {
    if (this.screen !== 'SIMULATED_AD' || this.adCountdown > 0 || !this.adContext) return;
    this.adContext.onComplete();
  }

  public cancelAd(): void {
    if (this.screen !== 'SIMULATED_AD') return;
    this.adContext = null;
    this.screen = this.previousScreenBeforeAd;
    if (this.previousScreenBeforeAd === 'TITLE_MENU') {
      this.dailyTaskModalOpen = true;
      this.bridge.showBannerAd?.('menu_bottom');
    } else if (
      this.previousScreenBeforeAd === 'VICTORY' ||
      this.previousScreenBeforeAd === 'GAME_OVER' ||
      this.previousScreenBeforeAd === 'ENDLESS_OVER'
    ) {
      this.bridge.showBannerAd?.('modal_bottom');
    }
  }

  /* ==================== DAILY CHECK-IN / SHOP / LEADERBOARD ==================== */
  public dailyCheckIn(): void {
    const todayKey = getTodayDateKey();
    const curTask = normalizeDailyTaskForToday(this.save.dailyTask, todayKey);
    if (curTask.checkedInToday) return;
    const rolledProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
    this.bridge.playSound('prop');
    this.persistSave(
      (prev) =>
        applyDailyTaskProgress(prev, {
          checkIn: true,
          rolledBonusProp: rolledProp,
        }).nextSave
    );
  }

  public buyProp(propId: keyof PropCounts, price: number, name: string): boolean {
    if (this.save.tickets < price) {
      this.bridge.playSound('fail');
      this.flashToast('票根不足，先去跑几趟地铁吧！', false);
      return false;
    }
    this.bridge.playSound('prop');
    this.persistSave((prev) => {
      const owned = prev.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
      return {
        ...prev,
        tickets: prev.tickets - price,
        ownedProps: { ...owned, [propId]: (owned[propId] ?? 0) + 1 },
      };
    });
    this.flashToast(`已兑换【${name}】×1！`, true);
    return true;
  }

  public buyTrainModel(modelId: TrainModelId, price: number): boolean {
    if (this.save.tickets < price) {
      this.bridge.playSound('fail');
      this.flashToast('票根不足！', false);
      return false;
    }
    const name = TRAIN_MODELS[modelId].name;
    this.bridge.playSound('victory');
    this.persistSave((prev) => {
      const models = prev.unlockedTrainModels ?? ['classic_blue'];
      return {
        ...prev,
        tickets: prev.tickets - price,
        unlockedTrainModels: models.includes(modelId) ? models : [...models, modelId],
        equippedTrainModel: modelId,
      };
    });
    this.flashToast(`已解锁并装备【${name}】！`, true);
    return true;
  }

  public equipTrainModel(modelId: TrainModelId): void {
    this.bridge.playSound('prop');
    this.persistSave((prev) => ({ ...prev, equippedTrainModel: modelId }));
    this.flashToast(`已换乘【${TRAIN_MODELS[modelId].name}】！`, true);
  }

  public buyDecoration(decorId: TrainDecorId, price: number): boolean {
    if (this.save.tickets < price) {
      this.bridge.playSound('fail');
      this.flashToast('票根不足！', false);
      return false;
    }
    const decor = TRAIN_DECORATIONS[decorId];
    this.bridge.playSound('prop');
    this.persistSave((prev) => {
      const unlocked = prev.unlockedDecorations ?? [];
      return {
        ...prev,
        tickets: prev.tickets - price,
        unlockedDecorations: unlocked.includes(decorId) ? unlocked : [...unlocked, decorId],
        equippedDecorations: {
          ...(prev.equippedDecorations ?? {}),
          [decor.slot]: decorId,
        },
      };
    });
    this.flashToast(`已兑换并佩戴【${decor.name}】！`, true);
    return true;
  }

  public toggleEquipDecoration(decorId: TrainDecorId): void {
    const decor = TRAIN_DECORATIONS[decorId];
    const current = { ...(this.save.equippedDecorations ?? {}) };
    const removing = current[decor.slot] === decorId;
    if (removing) delete current[decor.slot];
    else current[decor.slot] = decorId;

    this.bridge.playSound('prop');
    this.persistSave((prev) => ({ ...prev, equippedDecorations: current }));
    this.flashToast(removing ? `已卸下【${decor.name}】` : `已装上【${decor.name}】！`, true);
  }


  public cycleNickname(): void {
    const curr = this.save.playerName?.trim() || PRESET_NICKNAMES[0];
    const idx = PRESET_NICKNAMES.indexOf(curr);
    const next = PRESET_NICKNAMES[(idx + 1) % PRESET_NICKNAMES.length];
    this.draftName = next;
    this.persistSave((prev) => ({ ...prev, playerName: next }));
    this.bridge.playSound('click');
  }

  public setPlayerNickname(name: string): void {
    const cleaned = name.trim().slice(0, 10) || '站台调度员';
    this.draftName = cleaned;
    this.editingName = false;
    this.persistSave((prev) => ({ ...prev, playerName: cleaned }));
  }

  public cyclePlayerCity(): void {
    const today = new Date().toISOString().slice(0, 10);
    if (this.save.lastCityChangeDate === today) {
      this.flashToast('每个赛区每天只可更改一次，明天再来吧！', false);
      return;
    }
    const curr = this.save.playerCity || '重庆地铁环线';
    const idx = METRO_CITIES.indexOf(curr as MetroCityName);
    const nextIdx = (idx >= 0 ? idx + 1 : 0) % METRO_CITIES.length;
    const nextCity = METRO_CITIES[nextIdx];
    this.persistSave((prev) => ({ ...prev, playerCity: nextCity, lastCityChangeDate: today }));
    this.bridge.playSound('click');
    this.flashToast(`已切换至【${nextCity}】！`, true);
  }

  /* ==================== MORNING RUSH REPORT & SHARE HOOK ==================== */
  private buildMorningRushReport(outcome: 'victory' | 'fail'): MorningRushBattleReport {
    this.lastSettlementOutcome = outcome;
    this.reportSeedVariant = Math.floor(this.clockTime * 10) + this.delivered + this.maxCombo;
    const report = generateMorningRushBattleReport({
      outcome,
      isEndless: this.isEndless,
      levelId: this.currentLevelId,
      routeName: this.routeName,
      delivered: this.delivered,
      stopsCleared: this.stopsCleared,
      maxCombo: this.maxCombo,
      hoggersEvicted: this.matchHoggersEvicted,
      cuttersStopped: this.matchCuttersStopped,
      propsUsedCount:
        this.usedProps.swap + this.usedProps.remove + this.usedProps.shout + this.usedProps.hint,
      endTimeLeft: this.timeLeft,
      victoryStars: this.victoryStars,
      reviveUsed: this.reviveUsed,
      dialect: this.save.dialect ?? 'mandarin',
      seedVariant: this.reportSeedVariant,
    });
    this.morningBattleReport = report;
    return report;
  }

  public openShareReportModal(): void {
    if (!this.morningBattleReport) {
      this.buildMorningRushReport(this.screen === 'VICTORY' ? 'victory' : 'fail');
    }
    this.shareReportModalOpen = true;
    this.bridge.playSound('prop');
  }

  public closeShareReportModal(): void {
    this.shareReportModalOpen = false;
    this.bridge.playSound('click');
  }

  public cycleReportDialect(): void {
    const current = this.save.dialect ?? 'mandarin';
    const nextIdx = (DIALECT_ORDER.indexOf(current) + 1) % DIALECT_ORDER.length;
    const nextDialect = DIALECT_ORDER[nextIdx];
    this.persistSave((prev) => ({ ...prev, dialect: nextDialect }));
    this.reportSeedVariant += 1;
    this.morningBattleReport = generateMorningRushBattleReport({
      outcome: this.lastSettlementOutcome,
      isEndless: this.isEndless,
      levelId: this.currentLevelId,
      routeName: this.routeName,
      delivered: this.delivered,
      stopsCleared: this.stopsCleared,
      maxCombo: this.maxCombo,
      hoggersEvicted: this.matchHoggersEvicted,
      cuttersStopped: this.matchCuttersStopped,
      propsUsedCount:
        this.usedProps.swap + this.usedProps.remove + this.usedProps.shout + this.usedProps.hint,
      endTimeLeft: this.timeLeft,
      victoryStars: this.victoryStars,
      reviveUsed: this.reviveUsed,
      dialect: nextDialect,
      seedVariant: this.reportSeedVariant,
    });
    this.bridge.playSound('click');
  }

  public async triggerShareBattleReport(): Promise<void> {
    const report =
      this.morningBattleReport ??
      this.buildMorningRushReport(this.screen === 'VICTORY' ? 'victory' : 'fail');
    const payload: ShareReportPayload = {
      title: report.shareTitle,
      query: report.shareQuery,
      copyText: report.copyText,
    };

    const res = this.bridge.shareBattleReport
      ? await this.bridge.shareBattleReport(payload)
      : ({ shared: true, channel: 'preview' } satisfies ShareReportResult);

    let bonusNote = '';
    if (!this.shareReportBonusClaimed) {
      this.shareReportBonusClaimed = true;
      this.persistSave((prev) => ({ ...prev, tickets: prev.tickets + 5 }));
      bonusNote = '（赠 +5 票根）';
    }

    this.bridge.playSound('victory');
    if (res.channel === 'wechat') {
      this.flashToast(`已调起微信转发调度战报${bonusNote}`, true);
    } else if (res.channel === 'clipboard') {
      this.flashToast(`战报金句已复制，快发群里炫耀${bonusNote}`, true);
    } else {
      this.flashToast(`今日地铁调度战报已生成${bonusNote}`, true);
    }
  }

  /* ==================== READ-ONLY COMPUTED HELPERS ==================== */
  public getAutoClearPlan(): number[] | null {
    if (
      this.screen !== 'PLAYING' ||
      this.activeIntroModal !== null ||
      this.activePropMode !== null ||
      this.doorOpen ||
      this.trainPhase !== 'docked' ||
      (!this.isEndless && this.currentLevelId <= 2)
    ) {
      return null;
    }
    return findAutoClearSequence(
      this.seats,
      this.lanes,
      this.routeStops,
      this.maxSeats,
      this.skippedStops,
      this.surgePool.length
    );
  }

  public getVipWaitingCount(): number {
    return (
      this.queueManager.countPassengers((p) => Boolean(p.isVip)) +
      this.surgePool.filter((p) => p.isVip).length
    );
  }

  public getDailyTaskSnapshot(): {
    todayKey: string;
    dateLabel: string;
    state: DailyTaskState;
    completedCount: number;
    allCompleted: boolean;
  } {
    const todayKey = getTodayDateKey();
    const state = normalizeDailyTaskForToday(this.save.dailyTask, todayKey);
    const t1 = state.checkedInToday;
    const t2 = state.deliveredToday >= DAILY_TASK_CONFIG.deliverTarget || state.deliver40Claimed;
    const t3 = state.endlessClearsToday >= DAILY_TASK_CONFIG.endlessClearTarget || state.endless20Claimed;
    const completedCount = [t1, t2, t3].filter(Boolean).length;
    return {
      todayKey,
      dateLabel: formatChineseDate(todayKey),
      state,
      completedCount,
      allCompleted: state.allCompletedToday || completedCount === 3,
    };
  }

  public getCodexEntriesFiltered() {
    return this.achievementsRarityFilter === 'all'
      ? CODEX_ENTRIES
      : CODEX_ENTRIES.filter((e) => e.rarity === this.achievementsRarityFilter);
  }
}
