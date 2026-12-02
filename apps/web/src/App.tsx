import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckInModal } from './components/CheckInModal';
import {
  DesktopSidePanel,
  FailModal,
  LevelSelect,
  MechanicIntroData,
  MechanicIntroModal,
  PauseModal,
  SimulatedAdModal,
  TitleMenu,
  VictoryModal,
} from './components/Overlays';
import { AchievementsView } from './components/AchievementsView';
import { LeaderboardView, syncScoreToWeChatCloud } from './components/LeaderboardView';
import { GameStage } from './components/GameStage';
import { ShopView } from './components/ShopView';
import {
  DAILY_TASK_CONFIG,
  STREAK_MILESTONES,
  TRAIN_DECORATIONS,
  TRAIN_MODELS,
} from './data/cosmetics';
import { getTodayDateKey, getYesterdayDateKey } from './data/dailyChallenge';
import { DESTINATIONS } from './data/destinations';
import { createLevels, generateEndlessWave, TOTAL_LEVELS } from './data/levels';
import {
  AdRewardContext,
  CodexRoleKey,
  DailyTaskState,
  DestinationId,
  GameScreenState,
  HintRecommendation,
  LevelConfig,
  Passenger,
  PropCounts,
  PropType,
  SaveData,
  SkipStopRule,
  TrainDecorId,
  TrainModelId,
} from './types/game';
import {
  findAutoClearSequence,
  findBestHintMove,
  findMatchableTrio,
  getPassengerSeatCost,
  getUsedSeats,
} from './utils/solver';
import { soundEngine } from './utils/sound';

const SAVE_KEY = 'next_stop_dont_squeeze_save_v1';

const MECHANIC_INTROS: Record<number, MechanicIntroData> = {
  6: {
    badge: '阶段解锁 · 计时发车',
    badgeTone: 'helper',
    title: '105 秒停靠计时 & 自动上车',
    previewKind: 'timer_autoclear',
    bullets: [
      '第 6 关起进入正式调度阶段，本区段单关限时 105 秒！',
      '当车内+站台剩余总人数 ≤6 且可顺序清空时，将自动按序接驳上车。',
      '尽量提前凑齐同站三人组，加快周转效率。',
    ],
  },
  11: {
    badge: '新乘客 · 第 11 关解锁',
    badgeTone: 'helper',
    title: '快递员：同列连送',
    previewKind: 'courier',
    bullets: [
      '连续从同一队列安排快递员上车，会触发快递连送！',
      '每次连送奖励 +5 票根，并延长停靠时间 +2 秒。',
      '快递员依然只按头顶目的地凑三人组下车。',
    ],
  },
  14: {
    badge: '新乘客 · 第 14 关解锁',
    badgeTone: 'helper',
    title: '大背包学生（占 2 个座位）',
    previewKind: 'student_backpack',
    bullets: [
      '背着大号双肩书包的【背包学生】上车后会占用车厢 2 个座位！',
      '请留意车厢顶部的座位数显示，仅剩 1 个空位时将无法接他上车。',
      '三人下车凑组时，他仍只算作 1 名同站乘客。',
    ],
  },
  16: {
    badge: '新规则 · 第 16 关解锁',
    badgeTone: 'hazard',
    title: '随机重要人物（VIP）',
    previewKind: 'vip',
    bullets: [
      '从本关起可能随机迎来重要人物：基础 5% 概率，超 5 关未出升至 50%，超 10 关必出！',
      'VIP 在站台候车时每隔数秒会随机变换目的地，上车后永久锁站。',
      '只要他出现在站台就必须接上车，否则发车时直接失败！',
    ],
  },
  21: {
    badge: '新乘客 · 第 21 关解锁',
    badgeTone: 'helper',
    title: '护士：应急让座缓冲',
    previewKind: 'nurse',
    bullets: [
      '当车厢占用达 5 座以上却暂未消除时，在车护士会触发缓冲！',
      '每关首次触发时自动延长 +5 秒，不增加座席。',
      '合理让护士先上车，关键时刻能救回满员危机。',
    ],
  },
  26: {
    badge: '新乘客 · 第 26 关解锁',
    badgeTone: 'helper',
    title: '手拉手小学生（双人同行）',
    previewKind: 'pupil_pair',
    bullets: [
      '戴小黄帽的【小学生】会与身后同伴手拉手排队，点击队首时两人一起上车！',
      '接驳手拉手小学生时，车厢必须至少留有 2 个空座位。',
      '一次接两人更快凑齐同站三人组，注意提前留足空位！',
    ],
  },
  31: {
    badge: '新阻碍 · 第 31 关解锁',
    badgeTone: 'hazard',
    title: '插队者 与 司机喊话',
    previewKind: 'cutter',
    bullets: [
      '插队者每隔数次上车会向前挤 1 个身位，打乱队形节奏。',
      '使用底部蓝色【司机喊话】，可冻结全员插队者 4 回合！',
      '稳住队伍秩序后再从容接驳三人组。',
    ],
  },
  41: {
    badge: '新阻碍 · 第 41 关解锁',
    badgeTone: 'hazard',
    title: '赖座者 与 请下车',
    previewKind: 'hogger',
    bullets: [
      '戴墨镜的【赖座者】没有目的地，上车后占座且无法消除。',
      '用底部橙色【请下车】点击车厢内的赖座者，可直接将其请离车厢！',
      '切勿让多名赖座者把 6 个座位彻底堵死。',
    ],
  },
  46: {
    badge: '新环境 · 第 46 关解锁',
    badgeTone: 'hazard',
    title: '雨天打伞遮挡',
    previewKind: 'umbrella',
    bullets: [
      '雨天队伍中段乘客会撑起雨伞，暂时遮住头顶站牌（显示 ?）。',
      '只要走到队首、用【挤一挤】调到队首，或点【提示】就会显露真实目的地！',
    ],
  },
  51: {
    badge: '新事件 · 第 51 关解锁',
    badgeTone: 'hazard',
    title: '临时调度改道',
    previewKind: 'detour',
    bullets: [
      '列车运行至指定送客人数后，前方线路将触发临时改道！',
      '旧站点会停止停靠并新增终点站，请优先接送即将取消停靠的乘客。',
    ],
  },
  61: {
    badge: '新玩法 ① · 第 61 关解锁',
    badgeTone: 'hazard',
    title: '快车跳站运行',
    previewKind: 'skip_stop',
    bullets: [
      '部分站点在开局区间会显示【跳站】，该站乘客暂时无法凑组下车！',
      '请先送走当前开放停靠的站点乘客，推进进度后跳站站点将陆续开放。',
    ],
  },
  76: {
    badge: '极速冲刺 · 第 76 关起',
    badgeTone: 'helper',
    title: '30 秒极限计时 + 下车加时',
    previewKind: 'sprint_bonus',
    bullets: [
      '第 76–120 关每局初始停靠时间缩减至 30 秒，节奏全面提速！',
      '补偿机制开启：每次三人下车奖励 +2 秒，触发 2 连消及以上奖励 +3 秒！',
      '越快连消时间越充裕，冲击更高星级！',
    ],
  },
  81: {
    badge: '新玩法 ② · 第 81 关解锁',
    badgeTone: 'hazard',
    title: '高峰潮汐客流',
    previewKind: 'peak_surge',
    bullets: [
      '大客流站点超出站台长度的乘客将在站外候车区等待（显示 潮汐+N）。',
      '随着站台队伍缩短，站外候车波次将分批自动补入队尾。',
      '保持车厢空间流转，防止潮汐补员后堆满失控！',
    ],
  },
  101: {
    badge: '新玩法 ③ · 第 101 关解锁',
    badgeTone: 'hazard',
    title: '冻结车票（破冰上车）',
    previewKind: 'frozen_ticket',
    bullets: [
      '带【❄ 冻N】标记的乘客车票被寒霜锁定，无法直接点击上车！',
      '每从其他队列安排 1 名乘客上车，所有冻结计数 -1，归零后即可破冰乘车。',
    ],
  },
};

function createFreshDailyTaskState(todayKey: string): DailyTaskState {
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

function normalizeDailyTaskForToday(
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

const DEFAULT_SAVE: SaveData = {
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
  vipMissedStreak: 0,
  ownedProps: { swap: 0, remove: 0, shout: 0, hint: 0 },
  unlockedTrainModels: ['classic_blue'],
  equippedTrainModel: 'classic_blue',
  unlockedDecorations: [],
  equippedDecorations: {},
  dailyTask: createFreshDailyTaskState(getTodayDateKey()),
};

function loadSave(): SaveData {
  try {
    const todayKey = getTodayDateKey();
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw);
    const unlockedModels: TrainModelId[] = Array.from(
      new Set([
        'classic_blue',
        ...(Array.isArray(parsed?.unlockedTrainModels) ? parsed.unlockedTrainModels : []),
      ])
    ) as TrainModelId[];
    return {
      ...DEFAULT_SAVE,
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
    return DEFAULT_SAVE;
  }
}

function addProps(base: PropCounts | undefined, delta: Partial<PropCounts> | undefined, mult = 1): PropCounts {
  return {
    swap: (base?.swap ?? 0) + (delta?.swap ?? 0) * mult,
    remove: (base?.remove ?? 0) + (delta?.remove ?? 0) * mult,
    shout: (base?.shout ?? 0) + (delta?.shout ?? 0) * mult,
    hint: (base?.hint ?? 0) + (delta?.hint ?? 0) * mult,
  };
}

/**
 * Advances line-cutters forward toward position 0 (front of lane) without splitting hand-in-hand pairs.
 */
function stepCuttersForward(lanesInput: Passenger[][]): {
  lanes: Passenger[][];
  someoneCut: boolean;
} {
  let someoneCut = false;
  const nextLanes = lanesInput.map((col) => {
    const updatedCol = [...col];
    for (let i = 1; i < updatedCol.length; i++) {
      const p = updatedCol[i];
      if (p.role !== 'cutter' || (p.frozenClicksLeft ?? 0) > 0) continue;
      const left = (p.cutterMovesLeft ?? 3) - 1;
      if (left <= 0) {
        const mover: Passenger = { ...p, cutterMovesLeft: 3, umbrellaHidden: false };
        // Keep hand-in-hand pupil pairs together when cutting ahead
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

const PROP_KEYS: Array<keyof PropCounts> = ['swap', 'remove', 'shout', 'hint'];
const PROP_CN_NAMES: Record<keyof PropCounts, string> = {
  swap: '挤一挤',
  remove: '请下车',
  shout: '司机喊话',
  hint: '提示',
};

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
      notices.push(`★ 今日任务【送达40位乘客】达成！+${DAILY_TASK_CONFIG.deliverTickets} 票根`);
    }
  }

  if (delta.addEndlessClear && delta.addEndlessClear > 0) {
    task.endlessClearsToday += delta.addEndlessClear;
    if (task.endlessClearsToday >= DAILY_TASK_CONFIG.endlessClearTarget && !task.endless20Claimed) {
      task.endless20Claimed = true;
      tickets += DAILY_TASK_CONFIG.endlessClearTickets;
      notices.push(
        `★ 今日任务【末班车通关20次】达成！+${DAILY_TASK_CONFIG.endlessClearTickets} 票根`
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

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const initial = loadSave();
    soundEngine.setMuted(initial.muted);
    return initial;
  });

  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota issues
    }
    syncScoreToWeChatCloud(save);
  }, [save]);

  const levels = useMemo(() => createLevels(), []);

  // Navigation & Screen State
  const [screen, setScreen] = useState<GameScreenState>('TITLE_MENU');
  const [achievementsInitialTab, setAchievementsInitialTab] = useState<'medals' | 'codex'>('medals');
  const [dailyTaskModalOpen, setDailyTaskModalOpen] = useState(false);
  const [previousScreenBeforeAd, setPreviousScreenBeforeAd] = useState<GameScreenState>('GAME_OVER');
  const [isEndless, setIsEndless] = useState(false);
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const currentLevel: LevelConfig = useMemo(
    () => levels.find((l) => l.id === currentLevelId) ?? levels[0],
    [levels, currentLevelId]
  );

  // Active Match State
  const [routeName, setRouteName] = useState('1号线 · 教学');
  const [routeStops, setRouteStops] = useState<DestinationId[]>(['park']);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [seats, setSeats] = useState<Passenger[]>([]);
  const [maxSeats, setMaxSeats] = useState(6);
  const [lanes, setLanes] = useState<Passenger[][]>([]);
  const [surgePool, setSurgePool] = useState<Passenger[]>([]);
  const [activeSurgeTrigger, setActiveSurgeTrigger] = useState<number | undefined>(undefined);
  const [activeSkipStopRule, setActiveSkipStopRule] = useState<SkipStopRule | undefined>(undefined);
  const [skippedStops, setSkippedStops] = useState<DestinationId[]>([]);
  const [skipPhaseIdx, setSkipPhaseIdx] = useState(0);
  const [propsLeft, setPropsLeft] = useState<PropCounts>({ swap: 0, remove: 0, shout: 0, hint: 0 });
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const [delivered, setDelivered] = useState(0);
  const [waveDelivered, setWaveDelivered] = useState(0);
  const [waveTarget, setWaveTarget] = useState(12);
  const [endlessWave, setEndlessWave] = useState(1);
  const [stopsCleared, setStopsCleared] = useState(0);

  const [comboCount, setComboCount] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastBoardedLane, setLastBoardedLane] = useState<number | null>(null);
  const [sameLaneStreak, setSameLaneStreak] = useState(0);
  const [lastBoardedWasCourier, setLastBoardedWasCourier] = useState(false);

  const [nurseBufferUsed, setNurseBufferUsed] = useState(false);
  const [doctorBufferUsed, setDoctorBufferUsed] = useState(false);
  const [detourTriggered, setDetourTriggered] = useState(false);
  const [troublemakersFrozenSteps, setTroublemakersFrozenSteps] = useState(0);

  // Interactive Modes & Animation States
  const [activePropMode, setActivePropMode] = useState<'swap' | 'remove' | null>(null);
  const [swapFirstPick, setSwapFirstPick] = useState<{ laneIdx: number; posIdx: number } | null>(null);
  const [hintResult, setHintResult] = useState<HintRecommendation | null>(null);
  const [doorOpen, setDoorOpen] = useState(false);
  const [trainPhase, setTrainPhase] = useState<'arriving' | 'docked' | 'departing'>('docked');
  const [alightingDest, setAlightingDest] = useState<DestinationId | null>(null);
  const [alightingCount, setAlightingCount] = useState(0);
  const [bannerFeedback, setBannerFeedback] = useState<{
    text: string;
    tone: 'emerald' | 'amber' | 'teal' | 'rose';
  } | null>(null);
  const [activeIntroModal, setActiveIntroModal] = useState<MechanicIntroData | null>(null);

  // Settlement & Ad State
  const [failReason, setFailReason] = useState('');
  const [vipFailed, setVipFailed] = useState(false);
  const [victoryStars, setVictoryStars] = useState(3);
  const [victoryTickets, setVictoryTickets] = useState(15);
  const [alreadyDoubled, setAlreadyDoubled] = useState(false);
  const [reviveUsed, setReviveUsed] = useState(false);
  const [adContext, setAdContext] = useState<AdRewardContext | null>(null);

  const isAlightingRef = useRef(false);
  const autoPlayedRef = useRef(false);
  const timeoutRefs = useRef<number[]>([]);
  const baseFreePropsRef = useRef<PropCounts>({ swap: 0, remove: 0, shout: 0, hint: 0 });
  const usedPropsRef = useRef<PropCounts>({ swap: 0, remove: 0, shout: 0, hint: 0 });

  const consumePropFromInventory = useCallback((prop: keyof PropCounts) => {
    usedPropsRef.current[prop] += 1;
    const freeLimit = baseFreePropsRef.current[prop];
    if (prop === 'hint' && freeLimit >= 50) return;
    if (usedPropsRef.current[prop] > freeLimit) {
      setSave((prev) => {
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
  }, []);

  const clearPendingTimeouts = useCallback(() => {
    timeoutRefs.current.forEach((id) => window.clearTimeout(id));
    timeoutRefs.current = [];
    isAlightingRef.current = false;
    setTrainPhase('docked');
  }, []);

  const triggerTrainArrival = useCallback(() => {
    setTrainPhase('arriving');
    soundEngine.playTrainArrive();
    const tid = window.setTimeout(() => {
      setTrainPhase('docked');
    }, 620);
    timeoutRefs.current.push(tid);
  }, []);

  useEffect(() => {
    return () => clearPendingTimeouts();
  }, [clearPendingTimeouts]);

  const showBanner = useCallback(
    (text: string, tone: 'emerald' | 'amber' | 'teal' | 'rose' = 'amber') => {
      setBannerFeedback({ text, tone });
      const tid = window.setTimeout(() => {
        setBannerFeedback((curr) => (curr?.text === text ? null : curr));
      }, 2400);
      timeoutRefs.current.push(tid);
    },
    []
  );

  const recordCodexEncounters = useCallback((keys: CodexRoleKey[]) => {
    if (keys.length === 0) return;
    setSave((prev) => {
      const nextCodex = { ...(prev.codexStats ?? {}) };
      keys.forEach((k) => {
        nextCodex[k] = (nextCodex[k] ?? 0) + 1;
      });
      return { ...prev, codexStats: nextCodex };
    });
  }, []);

  const maybePromoteRandomVip = useCallback(
    (
      lanesInput: Passenger[][],
      droppedStops: DestinationId[],
      initialSkippedStops: DestinationId[],
      shiftSeconds: number
    ): { lanes: Passenger[][]; vipBanner: string | null } => {
      const nextLanes = lanesInput.map((col) => col.map((p) => ({ ...p })));
      const missed = saveRef.current.vipMissedStreak ?? 0;
      const vipChance = missed > 10 ? 1.0 : missed > 5 ? 0.5 : 0.05;
      const triggered = Math.random() < vipChance;

      if (!triggered) {
        setSave((prev) => ({ ...prev, vipMissedStreak: (prev.vipMissedStreak ?? 0) + 1 }));
        return { lanes: nextLanes, vipBanner: null };
      }

      const candidates: Array<{ c: number; r: number }> = [];
      const fallbackCandidates: Array<{ c: number; r: number }> = [];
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
            fallbackCandidates.push({ c, r });
            if (r >= 1 && r <= 3 && !initialSkippedStops.includes(p.destination)) {
              candidates.push({ c, r });
            }
          }
        }
      }

      const pool = candidates.length > 0 ? candidates : fallbackCandidates;
      if (pool.length === 0) {
        setSave((prev) => ({ ...prev, vipMissedStreak: (prev.vipMissedStreak ?? 0) + 1 }));
        return { lanes: nextLanes, vipBanner: null };
      }

      const chosen = pool[Math.floor(Math.random() * pool.length)];
      const orig = nextLanes[chosen.c][chosen.r];
      nextLanes[chosen.c][chosen.r] = {
        ...orig,
        profession: 'commuter',
        isVip: true,
        vipShiftSeconds: shiftSeconds,
      };
      setSave((prev) => ({ ...prev, vipMissedStreak: 0 }));
      return {
        lanes: nextLanes,
        vipBanner: `★ 本趟迎重要人物（触发率 ${Math.round(vipChance * 100)}%）：上车前会变站，必须接上车！`,
      };
    },
    []
  );

  // Start Campaign Level with Probabilistic VIP + Merged Shop Props
  const launchLevelConfig = useCallback(
    (lvl: LevelConfig) => {
      clearPendingTimeouts();

      let initialLanes = lvl.lanes.map((col) => col.map((p) => ({ ...p })));
      const initialSurge = lvl.surgePool ? lvl.surgePool.map((p) => ({ ...p })) : [];
      const initialSkipStops = lvl.skipStopRule?.phases[0]?.skippedStops ?? [];

      let spawnedVipBanner: string | null = null;
      if (lvl.vipEligible && lvl.id >= 16) {
        const dropped = lvl.detourRule
          ? lvl.routeStops.filter((s) => !lvl.detourRule!.newRouteStops.includes(s))
          : [];
        const vipRes = maybePromoteRandomVip(
          initialLanes,
          dropped,
          initialSkipStops,
          lvl.id >= 61 ? 5 : 6
        );
        initialLanes = vipRes.lanes;
        spawnedVipBanner = vipRes.vipBanner;
      }

      const owned = saveRef.current.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
      baseFreePropsRef.current = { ...lvl.props };
      usedPropsRef.current = { swap: 0, remove: 0, shout: 0, hint: 0 };

      setIsEndless(false);
      setCurrentLevelId(lvl.id);
      setRouteName(lvl.routeName);
      setRouteStops([...lvl.routeStops]);
      setActiveStopIndex(0);
      setSeats([]);
      setMaxSeats(6);
      setLanes(initialLanes);
      setSurgePool(initialSurge);
      setActiveSurgeTrigger(lvl.surgeTriggerRemaining);
      setActiveSkipStopRule(lvl.skipStopRule);
      setSkipPhaseIdx(0);
      setSkippedStops([...initialSkipStops]);
      setPropsLeft({
        swap: lvl.props.swap + (owned.swap ?? 0),
        remove: lvl.props.remove + (owned.remove ?? 0),
        shout: lvl.props.shout + (owned.shout ?? 0),
        hint: lvl.props.hint >= 50 ? lvl.props.hint : lvl.props.hint + (owned.hint ?? 0),
      });
      setTimeLeft(lvl.timerSeconds);

      setDelivered(0);
      setComboCount(0);
      setMaxCombo(0);
      setLastBoardedLane(null);
      setSameLaneStreak(0);
      setLastBoardedWasCourier(false);
      setNurseBufferUsed(false);
      setDoctorBufferUsed(false);
      setDetourTriggered(false);
      setTroublemakersFrozenSteps(0);

      setActivePropMode(null);
      setSwapFirstPick(null);
      setHintResult(null);
      setDoorOpen(false);
      setAlightingDest(null);
      setAlightingCount(0);
      setBannerFeedback(
        spawnedVipBanner ? { text: spawnedVipBanner, tone: 'amber' } : null
      );
      setAlreadyDoubled(false);
      setReviveUsed(false);
      setFailReason('');
      setVipFailed(false);
      autoPlayedRef.current = false;
      const intro = MECHANIC_INTROS[lvl.id] ?? null;
      setActiveIntroModal(intro);
      setDailyTaskModalOpen(false);
      setScreen('PLAYING');
      if (!intro) {
        triggerTrainArrival();
      }
    },
    [clearPendingTimeouts, maybePromoteRandomVip, triggerTrainArrival]
  );

  const startLevel = useCallback(
    (levelId: number) => {
      const freshLevels = createLevels();
      const lvl = freshLevels.find((l) => l.id === levelId) ?? freshLevels[0];
      launchLevelConfig(lvl);
    },
    [launchLevelConfig]
  );

  // Start Endless Mode (Waves 1-10: 60s, Waves 11+: 30s, all mechanics eligible anytime)
  const startEndless = useCallback(() => {
    clearPendingTimeouts();
    const wave = generateEndlessWave(1);
    const initialSkipStops = wave.skipStopRule?.phases[0]?.skippedStops ?? [];
    const vipRes = maybePromoteRandomVip(wave.lanes, [], initialSkipStops, 6);
    const owned = saveRef.current.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
    const endlessBase: PropCounts = { swap: 2, remove: 2, shout: 2, hint: 3 };
    baseFreePropsRef.current = endlessBase;
    usedPropsRef.current = { swap: 0, remove: 0, shout: 0, hint: 0 };

    setIsEndless(true);
    setDailyTaskModalOpen(false);
    setEndlessWave(1);
    setStopsCleared(0);
    setRouteName(wave.routeName);
    setRouteStops(wave.routeStops);
    setActiveStopIndex(0);
    setSeats([]);
    setMaxSeats(6);
    setLanes(vipRes.lanes);
    setSurgePool(wave.surgePool);
    setActiveSurgeTrigger(wave.surgeTriggerRemaining);
    setActiveSkipStopRule(wave.skipStopRule);
    setSkipPhaseIdx(0);
    setSkippedStops([...initialSkipStops]);
    setPropsLeft({
      swap: endlessBase.swap + (owned.swap ?? 0),
      remove: endlessBase.remove + (owned.remove ?? 0),
      shout: endlessBase.shout + (owned.shout ?? 0),
      hint: endlessBase.hint + (owned.hint ?? 0),
    });
    setTimeLeft(wave.timerBonus);

    setDelivered(0);
    setWaveDelivered(0);
    setWaveTarget(wave.targetInWave);
    setComboCount(0);
    setMaxCombo(0);
    setLastBoardedLane(null);
    setSameLaneStreak(0);
    setLastBoardedWasCourier(false);
    setNurseBufferUsed(false);
    setDoctorBufferUsed(false);
    setDetourTriggered(false);
    setTroublemakersFrozenSteps(0);

    setActivePropMode(null);
    setSwapFirstPick(null);
    setHintResult(null);
    setDoorOpen(false);
    setAlightingDest(null);
    setAlightingCount(0);
    setBannerFeedback(
      vipRes.vipBanner
        ? { text: vipRes.vipBanner, tone: 'amber' }
        : { text: `末班地铁环线发车！第 1 站限时 ${wave.timerBonus} 秒（11 站起 30 秒）`, tone: 'teal' }
    );
    setAlreadyDoubled(false);
    setReviveUsed(false);
    setFailReason('');
    setVipFailed(false);
    autoPlayedRef.current = false;
    setActiveIntroModal(null);
    setScreen('PLAYING');
    triggerTrainArrival();
  }, [clearPendingTimeouts, maybePromoteRandomVip, triggerTrainArrival]);

  const handleTriggerFail = useCallback(
    (reason: string, lanesSnapshot?: Passenger[][], surgeSnapshot?: Passenger[]) => {
      clearPendingTimeouts();
      const targetLanes = lanesSnapshot ?? lanes;
      const targetSurge = surgeSnapshot ?? surgePool;
      const vipLeftBehind =
        targetLanes.some((col) => col.some((p) => p.isVip)) ||
        targetSurge.some((p) => p.isVip);

      if (vipLeftBehind) {
        setVipFailed(true);
        soundEngine.playVipNotBoardedVoice();
        setFailReason(
          reason.includes('我还没有上车')
            ? reason
            : `${reason}（重要人物未上车，大喊：「我还没有上车！」）`
        );
      } else {
        setVipFailed(false);
        soundEngine.playFail();
        setFailReason(reason);
      }

      if (isEndless) {
        setSave((prev) => ({
          ...prev,
          endlessBestDelivered: Math.max(prev.endlessBestDelivered, delivered),
          endlessBestCombo: Math.max(prev.endlessBestCombo, maxCombo),
          endlessBestStops: Math.max(prev.endlessBestStops, stopsCleared),
        }));
        setScreen('ENDLESS_OVER');
      } else {
        setScreen('GAME_OVER');
      }
    },
    [clearPendingTimeouts, delivered, isEndless, lanes, maxCombo, stopsCleared, surgePool]
  );

  // Stop Countdown Timer (pauses while intro card is open or train arriving/departing)
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      timeLeft === null ||
      activeIntroModal !== null ||
      trainPhase !== 'docked'
    ) {
      return;
    }
    if (timeLeft <= 0) {
      handleTriggerFail('停靠倒计时结束，地铁必须准点发车！');
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((t) => (t !== null ? Math.max(0, t - 1) : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [screen, timeLeft, activeIntroModal, trainPhase, handleTriggerFail]);

  // Helper to replenish Peak Surge waves when platform thins out
  const tryReplenishSurge = useCallback(
    (
      currLanes: Passenger[][],
      currSurge: Passenger[]
    ): { lanes: Passenger[][]; surge: Passenger[]; addedCount: number } => {
      if (currSurge.length === 0) {
        return { lanes: currLanes, surge: currSurge, addedCount: 0 };
      }
      const totalWaiting = currLanes.reduce((sum, col) => sum + col.length, 0);
      const triggerAt = activeSurgeTrigger ?? 11;
      const hasEmptyLane = currLanes.some((col) => col.length === 0);

      if (totalWaiting > triggerAt && !hasEmptyLane) {
        return { lanes: currLanes, surge: currSurge, addedCount: 0 };
      }

      const batchSize = Math.min(currLanes.length, currSurge.length);
      const batch = currSurge.slice(0, batchSize);
      const remainingSurge = currSurge.slice(batchSize);
      const nextLanes = currLanes.map((col) => [...col]);

      batch.forEach((p) => {
        let shortestIdx = 0;
        for (let i = 1; i < nextLanes.length; i++) {
          if (nextLanes[i].length < nextLanes[shortestIdx].length) {
            shortestIdx = i;
          }
        }
        nextLanes[shortestIdx].push({ ...p });
      });

      return { lanes: nextLanes, surge: remainingSurge, addedCount: batch.length };
    },
    [activeSurgeTrigger]
  );

  // Core Trio Alighting Check (supports chained matches, skip-stop phase transitions, detours, surge, and Lv76+ match time bonus)
  const runTrioAlightCheck = useCallback(
    (
      candidateSeats: Passenger[],
      candidateLanes: Passenger[][],
      candidateSurge: Passenger[],
      candidateStops: DestinationId[],
      candidateSkipped: DestinationId[],
      currSkipPhaseIdx: number,
      currDelivered: number,
      currWaveDelivered: number,
      currCombo: number,
      currMaxCombo: number,
      currNurseUsed: boolean,
      currDoctorUsed: boolean,
      currMaxSeats: number,
      currTimeLeft: number | null,
      currDetourTriggered: boolean
    ) => {
      const match = findMatchableTrio(candidateSeats, candidateStops, candidateSkipped);

      if (match) {
        isAlightingRef.current = true;
        setDoorOpen(true);
        setAlightingDest(match.destination);
        setAlightingCount(3);
        soundEngine.playTrioMatch(currCombo + 1);

        const tid = window.setTimeout(() => {
          isAlightingRef.current = false;
          setDoorOpen(false);

          const indexSet = new Set(match.indices);
          const matchedPassengers = candidateSeats.filter((_, idx) => indexSet.has(idx));
          const remainingSeats = candidateSeats.filter((_, idx) => !indexSet.has(idx));
          const newDelivered = currDelivered + 3;
          const newWaveDel = currWaveDelivered + 3;
          const newCombo = currCombo + 1;
          const newMaxCombo = Math.max(currMaxCombo, newCombo);
          const stopIdx = candidateStops.indexOf(match.destination);

          const bonusTicketsFromProf =
            matchedPassengers.filter((p) => p.profession === 'delivery').length * 2 +
            matchedPassengers.filter((p) => p.profession === 'elder').length * 3;
          const photoBonusSec = matchedPassengers.filter(
            (p) => p.profession === 'photographer'
          ).length;

          setSeats(remainingSeats);
          setDelivered(newDelivered);
          setWaveDelivered(newWaveDel);
          setComboCount(newCombo);
          setMaxCombo(newMaxCombo);
          const rolledProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
          const deliveryTaskPreview = applyDailyTaskProgress(saveRef.current, {
            addDelivered: 3,
            rolledBonusProp: rolledProp,
          });
          setSave((prev) => {
            const baseNext: SaveData = {
              ...prev,
              tickets: prev.tickets + bonusTicketsFromProf,
              totalDelivered: (prev.totalDelivered ?? 0) + 3,
              campaignBestCombo: isEndless
                ? prev.campaignBestCombo ?? 0
                : Math.max(prev.campaignBestCombo ?? 0, newMaxCombo),
              endlessBestCombo: isEndless
                ? Math.max(prev.endlessBestCombo ?? 0, newMaxCombo)
                : prev.endlessBestCombo ?? 0,
            };
            return applyDailyTaskProgress(baseNext, {
              addDelivered: 3,
              rolledBonusProp: rolledProp,
            }).nextSave;
          });
          if (deliveryTaskPreview.noticeBanner) {
            showBanner(deliveryTaskPreview.noticeBanner, 'amber');
          }

          // Apply Lv 76-120 Match Time Bonus (+2s / combo +3s) + Photographer (+1s each)
          let updatedTimeLeft = currTimeLeft;
          const lvBonus =
            !isEndless && currentLevel.matchTimeBonus
              ? newCombo >= 2
                ? currentLevel.matchTimeBonus.comboSeconds
                : currentLevel.matchTimeBonus.baseSeconds
              : 0;
          const totalAddedSec = lvBonus + photoBonusSec;

          if (totalAddedSec > 0 && updatedTimeLeft !== null) {
            updatedTimeLeft += totalAddedSec;
            setTimeLeft(updatedTimeLeft);
            showBanner(
              newCombo >= 2
                ? `连消×${newCombo}！停靠时间 +${totalAddedSec} 秒`
                : `到站下车！停靠时间 +${totalAddedSec} 秒`,
              'emerald'
            );
          } else if (bonusTicketsFromProf > 0) {
            showBanner(`礼让/准点乘车！额外 +${bonusTicketsFromProf} 票根`, 'amber');
          }

          // Check Peak Surge replenishment after alighting
          const surgeStep = tryReplenishSurge(candidateLanes, candidateSurge);
          const nextLanes = surgeStep.lanes;
          const nextSurge = surgeStep.surge;
          if (surgeStep.addedCount > 0) {
            setLanes(nextLanes);
            setSurgePool(nextSurge);
            soundEngine.playSurgeArrive();
            showBanner(`高峰潮汐涌入！+${surgeStep.addedCount} 名乘客补入队尾`, 'teal');
          }

          // Check Temporary Detour (Lv 51+)
          let updatedStops = candidateStops;
          let nextDetourFlag = currDetourTriggered;
          if (!isEndless && currentLevel.detourRule && !currDetourTriggered) {
            if (newDelivered >= currentLevel.detourRule.triggerAtDelivered) {
              updatedStops = [...currentLevel.detourRule.newRouteStops];
              nextDetourFlag = true;
              setRouteStops(updatedStops);
              setDetourTriggered(true);
              soundEngine.playTroublemakerAlert();
              showBanner(currentLevel.detourRule.message, 'amber');
            }
          }

          // Check Express Skip-Stop phase update (Campaign Lv 61+ & Endless Mode)
          let nextSkipped = candidateSkipped;
          let nextSkipIdx = currSkipPhaseIdx;
          if (activeSkipStopRule) {
            const phases = activeSkipStopRule.phases;
            const progressVal = isEndless ? newWaveDel : newDelivered;
            let bestIdx = currSkipPhaseIdx;
            for (let pi = currSkipPhaseIdx + 1; pi < phases.length; pi++) {
              if (progressVal >= phases[pi].minDelivered) {
                bestIdx = pi;
              }
            }
            if (bestIdx > currSkipPhaseIdx) {
              nextSkipIdx = bestIdx;
              nextSkipped = [...phases[bestIdx].skippedStops];
              setSkipPhaseIdx(nextSkipIdx);
              setSkippedStops(nextSkipped);
              soundEngine.playPropUse();
              showBanner(phases[bestIdx].message, 'amber');
            }
          }

          // Advance activeStopIndex smoothly
          const hasMoreAtMatchedStop =
            remainingSeats.some((p) => p.destination === match.destination) ||
            nextLanes.some((col) => col.some((p) => p.destination === match.destination)) ||
            nextSurge.some((p) => p.destination === match.destination);

          if (!hasMoreAtMatchedStop || nextDetourFlag !== currDetourTriggered || nextSkipIdx !== currSkipPhaseIdx) {
            const nextPendingStopIdx = updatedStops.findIndex(
              (s) =>
                !nextSkipped.includes(s) &&
                (remainingSeats.some((p) => p.destination === s) ||
                  nextLanes.some((col) => col.some((p) => p.destination === s)) ||
                  nextSurge.some((p) => p.destination === s))
            );
            if (nextPendingStopIdx >= 0) {
              setActiveStopIndex(nextPendingStopIdx);
            } else if (stopIdx >= 0) {
              setActiveStopIndex(stopIdx);
            }
          } else if (stopIdx >= 0) {
            setActiveStopIndex(stopIdx);
          }

          // Check Level Victory (must also ensure no VIP is stranded on platform or surge queue)
          if (!isEndless && newDelivered >= currentLevel.targetDelivered) {
            const vipStillWaiting =
              nextLanes.some((col) => col.some((p) => p.isVip)) ||
              nextSurge.some((p) => p.isVip);
            if (vipStillWaiting) {
              handleTriggerFail(
                '虽已达送客人数，但重要人物还在站台！他大喊：「我还没有上车！」',
                nextLanes,
                nextSurge
              );
              return;
            }

            let earnedStars = 3;
            if (currentLevel.starTimeThresholds && updatedTimeLeft !== null) {
              const [threeStarSec, twoStarSec] = currentLevel.starTimeThresholds;
              if (updatedTimeLeft < twoStarSec) earnedStars = 1;
              else if (updatedTimeLeft < threeStarSec) earnedStars = 2;
            } else if (reviveUsed) {
              earnedStars = 2;
            }
            const rewardTickets = 10 + earnedStars * 5;
            setVictoryStars(earnedStars);
            setVictoryTickets(rewardTickets);

            setTrainPhase('departing');
            soundEngine.playTrainDepart();
            const departTid = window.setTimeout(() => {
              setTrainPhase('docked');
              soundEngine.playVictory();
              setSave((prev) => ({
                ...prev,
                unlockedLevel: Math.max(
                  prev.unlockedLevel,
                  Math.min(TOTAL_LEVELS, currentLevel.id + 1)
                ),
                stars: {
                  ...prev.stars,
                  [currentLevel.id]: Math.max(prev.stars[currentLevel.id] ?? 0, earnedStars),
                },
                tickets: prev.tickets + rewardTickets,
              }));
              setScreen('VICTORY');
            }, 620);
            timeoutRefs.current.push(departTid);
            return;
          }

          // Check Endless Wave Clear + Endless Mode Train Model Unlocks (3 stops & 8 stops)
          if (isEndless && newWaveDel >= waveTarget) {
            const vipStillWaiting =
              nextLanes.some((col) => col.some((p) => p.isVip)) ||
              nextSurge.some((p) => p.isVip);
            if (vipStillWaiting) {
              handleTriggerFail(
                '虽已达本波送客人数，但重要人物还在站台！他大喊：「我还没有上车！」',
                nextLanes,
                nextSurge
              );
              return;
            }

            setTrainPhase('departing');
            soundEngine.playTrainDepart();
            const departTid = window.setTimeout(() => {
              const nextWaveNum = endlessWave + 1;
              const clearedTotal = stopsCleared + 1;
              const nextWave = generateEndlessWave(nextWaveNum);
              const nextInitialSkipped = nextWave.skipStopRule?.phases[0]?.skippedStops ?? [];
              const vipRes = maybePromoteRandomVip(
                nextWave.lanes,
                [],
                nextInitialSkipped,
                nextWaveNum >= 11 ? 5 : 6
              );

              setEndlessWave(nextWaveNum);
              setStopsCleared(clearedTotal);
              setWaveDelivered(0);
              setWaveTarget(nextWave.targetInWave);
              setRouteName(nextWave.routeName);
              setRouteStops(nextWave.routeStops);
              setActiveStopIndex(0);
              setLanes(vipRes.lanes);
              setSurgePool(nextWave.surgePool);
              setActiveSurgeTrigger(nextWave.surgeTriggerRemaining);
              setActiveSkipStopRule(nextWave.skipStopRule);
              setSkipPhaseIdx(0);
              setSkippedStops([...nextInitialSkipped]);
              setTimeLeft(nextWave.timerBonus);

              const hasHoggerInWave = vipRes.lanes.some((col) =>
                col.some((p) => p.role === 'hogger')
              );
              const hasCutterInWave = vipRes.lanes.some((col) =>
                col.some((p) => p.role === 'cutter')
              );
              setPropsLeft((p) => ({
                ...p,
                swap: p.swap + (nextWaveNum % 2 === 0 ? 1 : 0),
                remove: hasHoggerInWave
                  ? Math.max(1, p.remove + (nextWaveNum % 3 === 0 ? 1 : 0))
                  : p.remove + (nextWaveNum % 3 === 0 ? 1 : 0),
                shout: hasCutterInWave ? Math.max(1, p.shout) : p.shout,
              }));

              const rolledWaveProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
              const endlessTaskPreview = applyDailyTaskProgress(saveRef.current, {
                addEndlessClear: 1,
                rolledBonusProp: rolledWaveProp,
              });
              let newlyUnlockedModelName: string | null = null;
              const prevModels = saveRef.current.unlockedTrainModels ?? ['classic_blue'];
              if (clearedTotal >= 3 && !prevModels.includes('midnight_gold')) {
                newlyUnlockedModelName = TRAIN_MODELS.midnight_gold.name;
              }
              if (clearedTotal >= 8 && !prevModels.includes('starlight_bullet')) {
                newlyUnlockedModelName = TRAIN_MODELS.starlight_bullet.name;
              }

              setSave((prev) => {
                const models = [...(prev.unlockedTrainModels ?? ['classic_blue'])];
                if (clearedTotal >= 3 && !models.includes('midnight_gold')) {
                  models.push('midnight_gold');
                }
                if (clearedTotal >= 8 && !models.includes('starlight_bullet')) {
                  models.push('starlight_bullet');
                }
                const baseNext: SaveData = {
                  ...prev,
                  tickets: prev.tickets + 15,
                  endlessBestStops: Math.max(prev.endlessBestStops, clearedTotal),
                  unlockedTrainModels: models,
                };
                return applyDailyTaskProgress(baseNext, {
                  addEndlessClear: 1,
                  rolledBonusProp: rolledWaveProp,
                }).nextSave;
              });

              showBanner(
                endlessTaskPreview.noticeBanner ??
                  (newlyUnlockedModelName
                    ? `★ 末班车突破 ${clearedTotal} 站！解锁新车型【${newlyUnlockedModelName}】！`
                    : vipRes.vipBanner ??
                      `到达${nextWave.routeName}！本波限时 ${nextWave.timerBonus} 秒 & +15 票根`),
                endlessTaskPreview.noticeBanner || newlyUnlockedModelName || vipRes.vipBanner
                  ? 'amber'
                  : 'emerald'
              );
              triggerTrainArrival();
            }, 620);
            timeoutRefs.current.push(departTid);
            return;
          }

          // Check chained trio (especially after Skip-Stop opens or Detour changes)
          const chained = findMatchableTrio(remainingSeats, updatedStops, nextSkipped);
          if (chained) {
            runTrioAlightCheck(
              remainingSeats,
              nextLanes,
              nextSurge,
              updatedStops,
              nextSkipped,
              nextSkipIdx,
              newDelivered,
              newWaveDel,
              newCombo,
              newMaxCombo,
              currNurseUsed,
              currDoctorUsed,
              currMaxSeats,
              updatedTimeLeft,
              nextDetourFlag
            );
          }
        }, 230);

        timeoutRefs.current.push(tid);
        return;
      }

      // No trio matched yet -> Check Nurse/Doctor Buffer OR Capacity Deadlock (using seatCost sum!)
      let workingMaxSeats = currMaxSeats;
      let workingTimeLeft = currTimeLeft;
      let workingNurseUsed = currNurseUsed;
      let workingDoctorUsed = currDoctorUsed;
      const usedSeatsCount = getUsedSeats(candidateSeats);

      const nurseActiveInGame = isEndless || currentLevel.hasNurse;
      const nurseOnBus = candidateSeats.some((p) => p.profession === 'nurse');
      const doctorOnBus = candidateSeats.some((p) => p.profession === 'doctor');

      if (
        nurseActiveInGame &&
        !workingNurseUsed &&
        nurseOnBus &&
        usedSeatsCount >= 5
      ) {
        workingNurseUsed = true;
        setNurseBufferUsed(true);
        if (workingTimeLeft !== null) {
          workingTimeLeft = workingTimeLeft + 5;
          setTimeLeft(workingTimeLeft);
        }
        soundEngine.playNurseBuffer();
        showBanner('护士应急缓冲：停靠时间 +5 秒（不增加座席）', 'teal');
      }

      if (!workingDoctorUsed && doctorOnBus && usedSeatsCount >= 5) {
        workingDoctorUsed = true;
        workingMaxSeats = Math.min(8, workingMaxSeats + 1);
        setDoctorBufferUsed(true);
        setMaxSeats(workingMaxSeats);
        soundEngine.playNurseBuffer();
        showBanner('孕妇乘客：临时加座 +1（不延长停靠时间）', 'teal');
      }

      if (usedSeatsCount >= workingMaxSeats) {
        handleTriggerFail('车厢座位已满，且无法凑齐当前可停靠站点的三人组！', candidateLanes, candidateSurge);
      }
    },
    [
      activeSkipStopRule,
      currentLevel,
      endlessWave,
      handleTriggerFail,
      isEndless,
      maybePromoteRandomVip,
      reviveUsed,
      showBanner,
      stopsCleared,
      triggerTrainArrival,
      tryReplenishSurge,
      waveTarget,
    ]
  );

  // Board front passenger (or hand-in-hand pupil pair) from a lane
  const handleBoardFromLane = useCallback(
    (laneIdx: number) => {
      if (
        screen !== 'PLAYING' ||
        isAlightingRef.current ||
        activePropMode !== null ||
        trainPhase !== 'docked'
      ) {
        return;
      }
      const targetLane = lanes[laneIdx];
      if (!targetLane || targetLane.length === 0) return;
      const first = targetLane[0];
      if ((first.frozenClicksLeft ?? 0) > 0) return;

      const second = targetLane[1];
      const isHandInHandPair = Boolean(
        first.pairId &&
          second?.pairId === first.pairId &&
          (second.frozenClicksLeft ?? 0) === 0
      );
      const rawBoarding = isHandInHandPair ? [first, second] : [first];
      const usedNow = getUsedSeats(seats);
      const boardingCost = rawBoarding.reduce((s, p) => s + getPassengerSeatCost(p), 0);

      if (usedNow + boardingCost > maxSeats) {
        soundEngine.playTroublemakerAlert();
        showBanner(
          isHandInHandPair
            ? '车厢空位不足 2 座，小学生手拉手暂时无法上车！'
            : boardingCost === 2
              ? '大背包学生占 2 座，当前车厢剩余座位不足！'
              : '车厢空位已满！',
          'rose'
        );
        return;
      }

      setHintResult(null);

      const boardedList = rawBoarding.map((p) => ({
        ...p,
        umbrellaHidden: false,
        frozenClicksLeft: undefined,
      }));

      const codexKeys: CodexRoleKey[] = [];
      boardedList.forEach((b) => {
        if (b.isVip) codexKeys.push('vip');
        if (b.role === 'cutter') codexKeys.push('cutter');
        if (b.role === 'hogger') codexKeys.push('hogger');
        codexKeys.push(b.profession);
      });

      let nextLanes = lanes.map((col, idx) =>
        idx === laneIdx ? col.slice(boardedList.length) : [...col]
      );

      if (nextLanes[laneIdx][0]?.umbrellaHidden) {
        nextLanes[laneIdx][0] = { ...nextLanes[laneIdx][0], umbrellaHidden: false };
        codexKeys.push('umbrella');
      }

      // Tick down Frozen Tickets across remaining platform passengers
      let thawedAny = false;
      nextLanes = nextLanes.map((col) =>
        col.map((p) => {
          if ((p.frozenClicksLeft ?? 0) > 0) {
            const nextLeft = (p.frozenClicksLeft ?? 1) - 1;
            if (nextLeft <= 0) {
              thawedAny = true;
              codexKeys.push('frozen');
              return { ...p, frozenClicksLeft: undefined };
            }
            return { ...p, frozenClicksLeft: nextLeft };
          }
          return p;
        })
      );

      // Emergency Anti-Softlock Guard: if all non-empty lane fronts are frozen, thaw the lowest-counter front
      const nonEmptyCols = nextLanes.filter((c) => c.length > 0);
      if (
        nonEmptyCols.length > 0 &&
        nonEmptyCols.every((c) => (c[0].frozenClicksLeft ?? 0) > 0)
      ) {
        let bestColIdx = -1;
        let minVal = 999;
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
          thawedAny = true;
          codexKeys.push('frozen');
        }
      }

      recordCodexEncounters(codexKeys);

      if (thawedAny) {
        soundEngine.playIceBreak();
        showBanner('❄ 车票已解冻，可正常点击上车！', 'teal');
      }

      // Process Line-Cutter countdowns on remaining platform passengers
      let nextFrozen = troublemakersFrozenSteps;
      if (nextFrozen > 0) {
        nextFrozen -= 1;
        setTroublemakersFrozenSteps(nextFrozen);
      } else {
        const cutRes = stepCuttersForward(nextLanes);
        nextLanes = cutRes.lanes;
        if (cutRes.someoneCut) {
          soundEngine.playTroublemakerAlert();
          showBanner('注意：插队者在队伍中往前挤了一位！', 'rose');
        }
      }

      // Replenish Peak Surge waves if lane emptied or threshold reached
      const surgeStep = tryReplenishSurge(nextLanes, surgePool);
      nextLanes = surgeStep.lanes;
      const nextSurge = surgeStep.surge;
      if (surgeStep.addedCount > 0) {
        setSurgePool(nextSurge);
        soundEngine.playSurgeArrive();
        showBanner(`高峰潮汐涌入！+${surgeStep.addedCount} 名乘客补入队尾`, 'teal');
      }

      const nextSeats = [...seats, ...boardedList];

      // Safety parity balance if a VIP boarded with a destination mismatch
      const boardedVip = boardedList.find((b) => b.isVip && b.destination);
      if (boardedVip && boardedVip.destination) {
        const counts: Partial<Record<DestinationId, number>> = {};
        nextSeats.forEach((p) => {
          if (p.role !== 'hogger' && p.destination) {
            counts[p.destination] = (counts[p.destination] ?? 0) + 1;
          }
        });
        nextLanes.forEach((col) =>
          col.forEach((p) => {
            if (p.role !== 'hogger' && p.destination) {
              counts[p.destination] = (counts[p.destination] ?? 0) + 1;
            }
          })
        );
        nextSurge.forEach((p) => {
          if (p.role !== 'hogger' && p.destination) {
            counts[p.destination] = (counts[p.destination] ?? 0) + 1;
          }
        });
        const overDest = (Object.keys(counts) as DestinationId[]).find(
          (d) => (counts[d] ?? 0) % 3 === 1
        );
        const underDest = (Object.keys(counts) as DestinationId[]).find(
          (d) => (counts[d] ?? 0) % 3 === 2
        );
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
      }

      setLanes(nextLanes);
      setSeats(nextSeats);

      const boardedInspector = boardedList.some((p) => p.profession === 'inspector');
      let updatedTime = timeLeft;
      if (boardedInspector && updatedTime !== null) {
        updatedTime += 4;
        setTimeLeft(updatedTime);
      }

      if (boardedVip && boardedVip.destination) {
        soundEngine.playVipBoard();
        showBanner(
          `重要人物已上车！目的地已锁定为【${DESTINATIONS[boardedVip.destination].name}】`,
          'amber'
        );
      } else if (boardedInspector) {
        soundEngine.playCourierBonus(2);
        showBanner('★ 传说调度督察上车督导！停靠时间 +4 秒', 'amber');
      } else if (isHandInHandPair) {
        soundEngine.playBoard();
        showBanner('🤝 小学生手拉手一起上车了！', 'emerald');
      } else {
        soundEngine.playBoard();
      }

      // Courier Consecutive Same-Lane Skill
      const newStreak = lastBoardedLane === laneIdx ? sameLaneStreak + 1 : 1;
      const hasCourierBoarded = boardedList.some((b) => b.profession === 'courier');
      const involvesCourier =
        hasCourierBoarded || (lastBoardedLane === laneIdx && lastBoardedWasCourier);
      setLastBoardedLane(laneIdx);
      setSameLaneStreak(newStreak);
      setLastBoardedWasCourier(hasCourierBoarded);

      if (
        (isEndless || currentLevel.hasCourier) &&
        newStreak >= 2 &&
        involvesCourier &&
        boardedList.every((b) => b.role !== 'hogger')
      ) {
        soundEngine.playCourierBonus(newStreak);
        setSave((prev) => ({ ...prev, tickets: prev.tickets + 5 }));
        if (updatedTime !== null) {
          updatedTime += 2;
          setTimeLeft(updatedTime);
        }
        showBanner('快递员同列连送！+5 票根 +2秒', 'amber');
      }

      runTrioAlightCheck(
        nextSeats,
        nextLanes,
        nextSurge,
        routeStops,
        skippedStops,
        skipPhaseIdx,
        delivered,
        waveDelivered,
        comboCount,
        maxCombo,
        nurseBufferUsed,
        doctorBufferUsed,
        maxSeats,
        updatedTime,
        detourTriggered
      );
    },
    [
      activePropMode,
      comboCount,
      currentLevel.hasCourier,
      delivered,
      detourTriggered,
      doctorBufferUsed,
      isEndless,
      lanes,
      lastBoardedLane,
      lastBoardedWasCourier,
      maxCombo,
      maxSeats,
      nurseBufferUsed,
      recordCodexEncounters,
      routeStops,
      runTrioAlightCheck,
      sameLaneStreak,
      screen,
      seats,
      showBanner,
      skipPhaseIdx,
      skippedStops,
      surgePool,
      timeLeft,
      trainPhase,
      troublemakersFrozenSteps,
      tryReplenishSurge,
      waveDelivered,
    ]
  );

  // Swap Prop Selection
  const handleSelectForSwap = useCallback(
    (laneIdx: number, posIdx: number) => {
      if (activePropMode !== 'swap') return;
      if (!lanes[laneIdx]?.[posIdx]) return;

      if (!swapFirstPick) {
        setSwapFirstPick({ laneIdx, posIdx });
        soundEngine.playPropUse();
        return;
      }

      if (swapFirstPick.laneIdx === laneIdx && swapFirstPick.posIdx === posIdx) {
        setSwapFirstPick(null);
        return;
      }

      const nextLanes = lanes.map((col) => [...col]);
      const pA = { ...nextLanes[swapFirstPick.laneIdx][swapFirstPick.posIdx] };
      const pB = { ...nextLanes[laneIdx][posIdx] };

      const swapRevealedKeys: CodexRoleKey[] = [];
      if (posIdx === 0 && pA.umbrellaHidden) {
        pA.umbrellaHidden = false;
        swapRevealedKeys.push('umbrella');
      } else if (posIdx === 0) {
        pA.umbrellaHidden = false;
      }
      if (swapFirstPick.posIdx === 0 && pB.umbrellaHidden) {
        pB.umbrellaHidden = false;
        swapRevealedKeys.push('umbrella');
      } else if (swapFirstPick.posIdx === 0) {
        pB.umbrellaHidden = false;
      }
      recordCodexEncounters(swapRevealedKeys);

      nextLanes[swapFirstPick.laneIdx][swapFirstPick.posIdx] = pB;
      nextLanes[laneIdx][posIdx] = pA;

      setLanes(nextLanes);
      setPropsLeft((p) => ({ ...p, swap: Math.max(0, p.swap - 1) }));
      consumePropFromInventory('swap');
      setActivePropMode(null);
      setSwapFirstPick(null);
      setHintResult(null);
      soundEngine.playPropUse();
      showBanner('挤一挤成功：两位候车乘客已换位！', 'amber');
    },
    [activePropMode, consumePropFromInventory, lanes, recordCodexEncounters, showBanner, swapFirstPick]
  );

  // Remove Prop Selection
  const handleSelectSeatToRemove = useCallback(
    (seatIdx: number) => {
      if (activePropMode !== 'remove') return;
      const target = seats[seatIdx];
      if (!target) return;

      const nextSeats = seats.filter((_, idx) => idx !== seatIdx);
      setSeats(nextSeats);
      setPropsLeft((p) => ({ ...p, remove: Math.max(0, p.remove - 1) }));
      consumePropFromInventory('remove');
      setActivePropMode(null);
      setHintResult(null);
      soundEngine.playPropUse();

      if (target.role === 'hogger') {
        recordCodexEncounters(['hogger']);
        showBanner('已将【赖座者】请下车，腾出宝贵座位！', 'emerald');
      } else {
        let shortestIdx = 0;
        lanes.forEach((col, i) => {
          if (col.length < lanes[shortestIdx].length) shortestIdx = i;
        });
        const nextLanes = lanes.map((col, i) =>
          i === shortestIdx ? [...col, { ...target, umbrellaHidden: false }] : [...col]
        );
        setLanes(nextLanes);
        showBanner(`已请乘客下车并回到第 ${shortestIdx + 1} 列队尾重新排队`, 'amber');
      }
    },
    [activePropMode, consumePropFromInventory, lanes, recordCodexEncounters, seats, showBanner]
  );

  // Activate Bottom Prop
  const handleActivateProp = useCallback(
    (prop: Exclude<PropType, 'pause'>) => {
      if (screen !== 'PLAYING' || isAlightingRef.current) return;

      if (prop === 'swap') {
        if (propsLeft.swap <= 0) return;
        setActivePropMode((m) => (m === 'swap' ? null : 'swap'));
        setSwapFirstPick(null);
        soundEngine.playPropUse();
      } else if (prop === 'remove') {
        if (propsLeft.remove <= 0 || seats.length === 0) return;
        setActivePropMode((m) => (m === 'remove' ? null : 'remove'));
        setSwapFirstPick(null);
        soundEngine.playPropUse();
      } else if (prop === 'shout') {
        if (propsLeft.shout <= 0) return;
        setActivePropMode(null);
        setTroublemakersFrozenSteps(4);
        setPropsLeft((p) => ({ ...p, shout: Math.max(0, p.shout - 1) }));
        consumePropFromInventory('shout');
        if (lanes.some((col) => col.some((p) => p.role === 'cutter'))) {
          recordCodexEncounters(['cutter']);
        }
        soundEngine.playShout();
        showBanner('司机喊话：全员按序排队！插队者已冻结 4 回合', 'teal');
      } else if (prop === 'hint') {
        if (propsLeft.hint <= 0) return;
        setActivePropMode(null);
        const revealedUmbrellas = lanes.some((col) =>
          col.some((p, idx) => idx < 4 && p.umbrellaHidden)
        );
        if (revealedUmbrellas) {
          recordCodexEncounters(['umbrella']);
        }
        setLanes((prev) =>
          prev.map((col) =>
            col.map((p, idx) => (idx < 4 && p.umbrellaHidden ? { ...p, umbrellaHidden: false } : p))
          )
        );
        const rec = findBestHintMove(seats, lanes, routeStops, maxSeats, skippedStops);
        setHintResult(rec);
        if (propsLeft.hint < 50) {
          setPropsLeft((p) => ({ ...p, hint: Math.max(0, p.hint - 1) }));
          consumePropFromInventory('hint');
        }
        soundEngine.playPropUse();
      }
    },
    [
      consumePropFromInventory,
      lanes,
      maxSeats,
      propsLeft,
      recordCodexEncounters,
      routeStops,
      screen,
      seats,
      showBanner,
      skippedStops,
    ]
  );

  // Simulated IAA Rewarded Ad Triggers
  const handleWatchDoubleAd = () => {
    setPreviousScreenBeforeAd('VICTORY');
    setAdContext({
      kind: 'double_tickets',
      baseTickets: victoryTickets,
      onComplete: () => {
        setSave((prev) => ({ ...prev, tickets: prev.tickets + victoryTickets }));
        setVictoryTickets((t) => t * 2);
        setAlreadyDoubled(true);
        setAdContext(null);
        setScreen('VICTORY');
        soundEngine.playCourierBonus();
      },
    });
    setScreen('SIMULATED_AD');
  };

  const handleWatchReviveAd = () => {
    const returnScreen = isEndless ? 'ENDLESS_OVER' : 'GAME_OVER';
    setPreviousScreenBeforeAd(returnScreen);
    setAdContext({
      kind: 'revive',
      onComplete: () => {
        setTimeLeft((t) => (t !== null ? Math.max(15, t + 15) : null));
        if (seats.length > 0) {
          const hoggerIdx = seats.findIndex((p) => p.role === 'hogger');
          const removeIdx = hoggerIdx >= 0 ? hoggerIdx : seats.length - 1;
          const removed = seats[removeIdx];
          setSeats((prev) => prev.filter((_, i) => i !== removeIdx));

          if (removed.role !== 'hogger') {
            setLanes((prev) => {
              let shortestIdx = 0;
              prev.forEach((col, i) => {
                if (col.length < prev[shortestIdx].length) shortestIdx = i;
              });
              return prev.map((col, i) =>
                i === shortestIdx ? [...col, { ...removed, umbrellaHidden: false }] : col
              );
            });
          }
        }
        setReviveUsed(true);
        setVipFailed(false);
        setAdContext(null);
        setScreen('PLAYING');
        triggerTrainArrival();
        showBanner('广告复活成功：+15秒停靠时间，并清出 1 个座位！', 'emerald');
      },
    });
    setScreen('SIMULATED_AD');
  };

  const toggleMute = () => {
    setSave((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  };

  // VIP waiting count & Auto-clear check (Only after Lv 5, strictly when onboard + waiting <= 6 & no surge/skip/freeze)
  const vipWaitingCount = useMemo(
    () =>
      lanes.reduce((sum, col) => sum + col.filter((p) => p.isVip).length, 0) +
      surgePool.filter((p) => p.isVip).length,
    [lanes, surgePool]
  );

  const totalWaitingCount = useMemo(
    () => lanes.reduce((sum, col) => sum + col.length, 0) + surgePool.length,
    [lanes, surgePool]
  );

  const autoClearSeq = useMemo(() => {
    if (
      screen !== 'PLAYING' ||
      activeIntroModal !== null ||
      activePropMode !== null ||
      doorOpen ||
      trainPhase !== 'docked' ||
      (!isEndless && currentLevel.id <= 5)
    ) {
      return null;
    }
    return findAutoClearSequence(
      seats,
      lanes,
      routeStops,
      maxSeats,
      skippedStops,
      surgePool.length
    );
  }, [
    screen,
    activeIntroModal,
    activePropMode,
    doorOpen,
    trainPhase,
    isEndless,
    currentLevel.id,
    seats,
    lanes,
    routeStops,
    maxSeats,
    skippedStops,
    surgePool.length,
  ]);

  useEffect(() => {
    if (seats.length + totalWaitingCount > 6) {
      autoPlayedRef.current = false;
      return;
    }
    if (
      !autoClearSeq ||
      autoClearSeq.length === 0 ||
      screen !== 'PLAYING' ||
      activeIntroModal !== null ||
      activePropMode !== null ||
      doorOpen ||
      trainPhase !== 'docked' ||
      isAlightingRef.current
    ) {
      return;
    }

    if (!autoPlayedRef.current) {
      autoPlayedRef.current = true;
      soundEngine.playAutoClear();
    }

    const timer = window.setTimeout(() => {
      handleBoardFromLane(autoClearSeq[0]);
    }, 290);
    return () => window.clearTimeout(timer);
  }, [
    autoClearSeq,
    seats.length,
    totalWaitingCount,
    screen,
    activeIntroModal,
    activePropMode,
    doorOpen,
    trainPhase,
    handleBoardFromLane,
  ]);

  const lanesRef = useRef(lanes);
  lanesRef.current = lanes;

  // Periodic VIP destination shift while waiting on platform
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      activeIntroModal !== null ||
      vipWaitingCount === 0 ||
      (autoClearSeq && autoClearSeq.length > 0)
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      const currLanes = lanesRef.current;
      let changed = false;
      let shiftedNotice: DestinationId | null = null;
      const nextLanes = currLanes.map((col) => col.map((p) => ({ ...p })));

      for (let c = 0; c < nextLanes.length; c++) {
        for (let r = 0; r < nextLanes[c].length; r++) {
          const p = nextLanes[c][r];
          if (!p.isVip || !p.destination) continue;
          const currSec = p.vipShiftSeconds ?? 6;
          if (currSec > 1) {
            nextLanes[c][r].vipShiftSeconds = currSec - 1;
            changed = true;
          } else {
            const currentDest = p.destination;
            const eligibleStops = routeStops.filter((s) => {
              if (s === currentDest) return false;
              if (!isEndless && !detourTriggered && currentLevel.detourRule) {
                return currentLevel.detourRule.newRouteStops.includes(s);
              }
              return true;
            });

            const swappableStops = eligibleStops.filter((stop) =>
              nextLanes.some((col) =>
                col.some(
                  (cand, idx) =>
                    idx >= 1 && !cand.isVip && cand.role !== 'hogger' && cand.destination === stop
                )
              )
            );
            const poolStops = swappableStops.length > 0 ? swappableStops : eligibleStops;

            const shiftReset = isEndless
              ? endlessWave >= 11
                ? 5
                : 6
              : currentLevel.id >= 61
                ? 5
                : 6;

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
              changed = true;
            } else {
              nextLanes[c][r].vipShiftSeconds = shiftReset;
              changed = true;
            }
          }
        }
      }

      if (changed) {
        setLanes(nextLanes);
      }

      if (shiftedNotice) {
        soundEngine.playPropUse();
        showBanner(
          `重要人物改变行程！新目的地：【${DESTINATIONS[shiftedNotice].name}】`,
          'amber'
        );
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    screen,
    activeIntroModal,
    vipWaitingCount,
    autoClearSeq,
    routeStops,
    isEndless,
    endlessWave,
    detourTriggered,
    currentLevel.detourRule,
    currentLevel.id,
    showBanner,
  ]);

  // Real-time Line-Cutter Auto-Advance (every 4 seconds while playing & unfrozen)
  const hasCutterWaiting = useMemo(
    () => lanes.some((col) => col.some((p, idx) => idx >= 1 && p.role === 'cutter')),
    [lanes]
  );

  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      activeIntroModal !== null ||
      trainPhase !== 'docked' ||
      doorOpen ||
      troublemakersFrozenSteps > 0 ||
      !hasCutterWaiting ||
      (autoClearSeq && autoClearSeq.length > 0)
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      const cutRes = stepCuttersForward(lanesRef.current);
      setLanes(cutRes.lanes);
      if (cutRes.someoneCut) {
        soundEngine.playTroublemakerAlert();
        showBanner('注意：插队者按耐不住往前挤了一位！', 'rose');
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [
    screen,
    activeIntroModal,
    trainPhase,
    doorOpen,
    troublemakersFrozenSteps,
    hasCutterWaiting,
    autoClearSeq,
    showBanner,
  ]);

  // Today's Tasks Action Handlers (Daily Check-in + Post-Check-In Ad + Milestones)
  const handleDailyCheckIn = useCallback(() => {
    const todayKey = getTodayDateKey();
    const curTask = normalizeDailyTaskForToday(saveRef.current.dailyTask, todayKey);
    if (curTask.checkedInToday) return;

    const rolledProp = PROP_KEYS[Math.floor(Math.random() * PROP_KEYS.length)];
    soundEngine.playCourierBonus(2);

    setSave(
      (prev) =>
        applyDailyTaskProgress(prev, {
          checkIn: true,
          rolledBonusProp: rolledProp,
        }).nextSave
    );
  }, []);

  const handleWatchCheckInAd = useCallback(() => {
    const todayKey = getTodayDateKey();
    const curTask = normalizeDailyTaskForToday(saveRef.current.dailyTask, todayKey);
    if (!curTask.checkedInToday || curTask.checkInAdClaimed) return;

    setDailyTaskModalOpen(false);
    setPreviousScreenBeforeAd('TITLE_MENU');
    setAdContext({
      kind: 'double_checkin',
      baseTickets: DAILY_TASK_CONFIG.checkInAdTickets,
      onComplete: () => {
        soundEngine.playCourierBonus(3);
        setSave(
          (prev) =>
            applyDailyTaskProgress(prev, {
              checkInAd: true,
            }).nextSave
        );
        setAdContext(null);
        setScreen('TITLE_MENU');
        setDailyTaskModalOpen(true);
      },
    });
    setScreen('SIMULATED_AD');
  }, []);

  const handleBuyProp = useCallback((propId: keyof PropCounts, price: number): boolean => {
    if (saveRef.current.tickets < price) return false;
    soundEngine.playCourierBonus(1);
    setSave((prev) => {
      const owned = prev.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };
      return {
        ...prev,
        tickets: prev.tickets - price,
        ownedProps: {
          ...owned,
          [propId]: (owned[propId] ?? 0) + 1,
        },
      };
    });
    return true;
  }, []);

  const handleBuyTrainModel = useCallback((modelId: TrainModelId, price: number): boolean => {
    if (saveRef.current.tickets < price) return false;
    soundEngine.playVictory();
    setSave((prev) => {
      const models = prev.unlockedTrainModels ?? ['classic_blue'];
      return {
        ...prev,
        tickets: prev.tickets - price,
        unlockedTrainModels: models.includes(modelId) ? models : [...models, modelId],
        equippedTrainModel: modelId,
      };
    });
    return true;
  }, []);

  const handleEquipTrainModel = useCallback((modelId: TrainModelId) => {
    soundEngine.playPropUse();
    setSave((prev) => ({
      ...prev,
      equippedTrainModel: modelId,
    }));
  }, []);

  const handleBuyDecoration = useCallback((decorId: TrainDecorId, price: number): boolean => {
    if (saveRef.current.tickets < price) return false;
    const decor = TRAIN_DECORATIONS[decorId];
    soundEngine.playCourierBonus(2);
    setSave((prev) => {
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
    return true;
  }, []);

  const handleToggleEquipDecoration = useCallback((decorId: TrainDecorId) => {
    const decor = TRAIN_DECORATIONS[decorId];
    soundEngine.playPropUse();
    setSave((prev) => {
      const current = { ...(prev.equippedDecorations ?? {}) };
      if (current[decor.slot] === decorId) {
        delete current[decor.slot];
      } else {
        current[decor.slot] = decorId;
      }
      return {
        ...prev,
        equippedDecorations: current,
      };
    });
  }, []);

  const isInActivePlay =
    screen === 'PLAYING' ||
    screen === 'PAUSED' ||
    screen === 'VICTORY' ||
    screen === 'GAME_OVER' ||
    screen === 'ENDLESS_OVER' ||
    (screen === 'SIMULATED_AD' && adContext !== null && previousScreenBeforeAd !== 'TITLE_MENU');

  return (
    <main className="min-h-screen w-full bg-[#12151C] flex items-center justify-center p-0 sm:p-4 lg:p-6">
      <div className="flex items-stretch justify-center gap-6 w-full max-w-5xl">
        {/* Centered 9:16 Vertical Portrait Handheld Game Stage */}
        <div className="relative w-full sm:w-[420px] h-screen sm:h-[780px] sm:max-h-[92vh] sm:rounded-md overflow-hidden sm:border-[4px] sm:border-[#0B0D11] sm:shadow-[0_12px_36px_rgba(0,0,0,0.65)] bg-[#1C222D] shrink-0">
          {screen === 'TITLE_MENU' && (
            <TitleMenu
              save={save}
              onStartContinue={() => startLevel(Math.min(TOTAL_LEVELS, save.unlockedLevel))}
              onOpenLevelSelect={() => setScreen('LEVEL_SELECT')}
              onStartEndless={startEndless}
              onOpenLeaderboard={() => setScreen('LEADERBOARD')}
              onOpenAchievements={(tab = 'medals') => {
                setAchievementsInitialTab(tab);
                setScreen('ACHIEVEMENTS');
              }}
              onOpenDailyTasks={() => setDailyTaskModalOpen(true)}
              onOpenShop={() => setScreen('SHOP')}
              onToggleMute={toggleMute}
            />
          )}

          {screen === 'SHOP' && (
            <ShopView
              save={save}
              onBuyProp={handleBuyProp}
              onBuyTrainModel={handleBuyTrainModel}
              onEquipTrainModel={handleEquipTrainModel}
              onBuyDecoration={handleBuyDecoration}
              onToggleEquipDecoration={handleToggleEquipDecoration}
              onBack={() => setScreen('TITLE_MENU')}
            />
          )}

          {screen === 'LEVEL_SELECT' && (
            <LevelSelect
              levels={levels}
              save={save}
              onSelectLevel={(id) => startLevel(id)}
              onBack={() => setScreen('TITLE_MENU')}
            />
          )}

          {screen === 'ACHIEVEMENTS' && (
            <AchievementsView
              save={save}
              initialTab={achievementsInitialTab}
              onBack={() => setScreen('TITLE_MENU')}
            />
          )}

          {screen === 'LEADERBOARD' && (
            <LeaderboardView
              save={save}
              onRenamePlayer={(playerName) =>
                setSave((prev) => ({ ...prev, playerName }))
              }
              onBack={() => setScreen('TITLE_MENU')}
            />
          )}

          {isInActivePlay && (
            <GameStage
              title={isEndless ? '末班地铁环线 · 无尽' : currentLevel.name}
              routeName={routeName}
              routeStops={routeStops}
              activeStopIndex={activeStopIndex}
              delivered={delivered}
              targetDelivered={isEndless ? null : currentLevel.targetDelivered}
              waveDelivered={isEndless ? waveDelivered : undefined}
              waveTarget={isEndless ? waveTarget : undefined}
              endlessWave={isEndless ? endlessWave : undefined}
              comboCount={comboCount}
              timeLeft={timeLeft}
              tickets={save.tickets}
              muted={save.muted}
              seats={seats}
              maxSeats={maxSeats}
              lanes={lanes}
              propsLeft={propsLeft}
              activePropMode={activePropMode}
              swapFirstPick={swapFirstPick}
              doorOpen={doorOpen}
              alightingDest={alightingDest}
              alightingCount={alightingCount}
              bannerFeedback={bannerFeedback}
              tutorialTip={!isEndless ? currentLevel.tutorialTip : undefined}
              detourRule={!isEndless ? currentLevel.detourRule : undefined}
              detourTriggered={detourTriggered}
              hintResult={hintResult}
              hasCourier={isEndless || currentLevel.hasCourier}
              hasNurse={isEndless || currentLevel.hasNurse}
              nurseBufferUsed={nurseBufferUsed}
              sameLaneStreak={sameLaneStreak}
              lastBoardedLane={lastBoardedLane}
              troublemakersFrozenSteps={troublemakersFrozenSteps}
              autoBoardingActive={Boolean(autoClearSeq && autoClearSeq.length > 0)}
              vipWaitingCount={vipWaitingCount}
              trainPhase={trainPhase}
              surgePool={surgePool}
              skippedStops={skippedStops}
              matchTimeBonus={!isEndless ? currentLevel.matchTimeBonus : undefined}
              trainModel={save.equippedTrainModel ?? 'classic_blue'}
              equippedDecorations={save.equippedDecorations}
              onToggleMute={toggleMute}
              onPause={() => {
                if (screen === 'PLAYING') setScreen('PAUSED');
              }}
              onBoardFromLane={handleBoardFromLane}
              onSelectForSwap={handleSelectForSwap}
              onSelectSeatToRemove={handleSelectSeatToRemove}
              onActivateProp={handleActivateProp}
              onCancelPropMode={() => {
                setActivePropMode(null);
                setSwapFirstPick(null);
              }}
            />
          )}

          {/* Modals inside the Portrait Frame */}
          {screen === 'TITLE_MENU' && dailyTaskModalOpen && (
            <CheckInModal
              save={save}
              onClose={() => setDailyTaskModalOpen(false)}
              onDailyCheckIn={handleDailyCheckIn}
              onWatchCheckInAd={handleWatchCheckInAd}
              onGoCampaign={() => startLevel(Math.min(TOTAL_LEVELS, save.unlockedLevel))}
              onGoEndless={startEndless}
            />
          )}

          {screen === 'PAUSED' && (
            <PauseModal
              levelTitle={isEndless ? `末班地铁环线 · 第 ${endlessWave} 站` : currentLevel.name}
              onResume={() => setScreen('PLAYING')}
              onRetry={() => (isEndless ? startEndless() : startLevel(currentLevel.id))}
              onExit={() => {
                clearPendingTimeouts();
                setScreen('TITLE_MENU');
              }}
            />
          )}

          {screen === 'VICTORY' && !isEndless && (
            <VictoryModal
              level={currentLevel}
              stars={victoryStars}
              delivered={delivered}
              timeLeft={timeLeft}
              ticketsEarned={victoryTickets}
              alreadyDoubled={alreadyDoubled}
              hasNextLevel={currentLevel.id < TOTAL_LEVELS}
              onWatchDoubleAd={handleWatchDoubleAd}
              onNextLevel={() => startLevel(currentLevel.id + 1)}
              onRetry={() => startLevel(currentLevel.id)}
              onExit={() => setScreen('LEVEL_SELECT')}
            />
          )}

          {(screen === 'GAME_OVER' || screen === 'ENDLESS_OVER') && (
            <FailModal
              isEndless={isEndless}
              vipFailed={vipFailed}
              reason={failReason}
              delivered={delivered}
              maxCombo={maxCombo}
              stopsCleared={stopsCleared}
              seatsSnapshot={seats}
              allowAdRevive={isEndless || currentLevel.allowSimulatedAd}
              reviveUsed={reviveUsed}
              onWatchReviveAd={handleWatchReviveAd}
              onRetry={() => (isEndless ? startEndless() : startLevel(currentLevel.id))}
              onExit={() => {
                if (isEndless) {
                  setScreen('TITLE_MENU');
                } else {
                  setScreen('LEVEL_SELECT');
                }
              }}
            />
          )}

          {screen === 'PLAYING' && activeIntroModal && (
            <MechanicIntroModal
              data={activeIntroModal}
              onConfirm={() => {
                setActiveIntroModal(null);
                triggerTrainArrival();
              }}
            />
          )}

          {screen === 'SIMULATED_AD' && adContext && (
            <SimulatedAdModal
              context={adContext}
              onCancel={() => {
                setAdContext(null);
                setScreen(previousScreenBeforeAd);
                if (previousScreenBeforeAd === 'TITLE_MENU') {
                  setDailyTaskModalOpen(true);
                }
              }}
            />
          )}
        </div>

        {/* Desktop Reference Guide Panel */}
        <DesktopSidePanel
          save={save}
          activeStops={isInActivePlay ? routeStops : undefined}
        />
      </div>
    </main>
  );
}
