/* AUTO-GENERATED from packages/core/src — do not edit here. */
import {
  DestinationId,
  LevelConfig,
  MatchTimeBonus,
  Passenger,
  ProfessionId,
  SkipStopRule,
  SpecialRole,
} from '../types';

export const TOTAL_LEVELS = 120;

let uidCounter = 1;
function makeP(
  destination: DestinationId | null,
  profession: ProfessionId = 'commuter',
  role: SpecialRole = 'normal',
  extra?: {
    seatCost?: 1 | 2;
    pairId?: string;
    cutterMovesLeft?: number;
    umbrellaHidden?: boolean;
    frozenClicksLeft?: number;
  }
): Passenger {
  return {
    id: `p_${uidCounter++}_${Math.random().toString(36).slice(2, 6)}`,
    destination,
    profession,
    role,
    seatCost: extra?.seatCost,
    pairId: extra?.pairId,
    cutterMovesLeft: extra?.cutterMovesLeft,
    umbrellaHidden: extra?.umbrellaHidden,
    frozenClicksLeft: extra?.frozenClicksLeft,
  };
}

const COMMON_FLAVOR_PROFS: ProfessionId[] = [
  'commuter',
  'delivery',
  'elder',
  'photographer',
  'runner',
  'musician',
  'shopper',
  'coder',
  'tourist',
];

export function getTimerForLevel(levelId: number): number | null {
  if (levelId <= 5) return null;
  if (levelId <= 15) return 105;
  if (levelId <= 30) return 90;
  if (levelId <= 45) return 75;
  if (levelId <= 60) return 60;
  if (levelId <= 75) return 45;
  return 30;
}

function getStarThresholds(timerSeconds: number | null): [number, number] | undefined {
  if (timerSeconds === null) return undefined;
  if (timerSeconds >= 100) return [42, 20];
  if (timerSeconds >= 85) return [36, 16];
  if (timerSeconds >= 70) return [30, 14];
  if (timerSeconds >= 55) return [24, 11];
  if (timerSeconds >= 40) return [18, 8];
  return [14, 6];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ExtendedLevelSpec {
  id: number;
  name: string;
  stageLabel: string;
  subtitle: string;
  routeName: string;
  routeStops: DestinationId[];
  stopTrios: Partial<Record<DestinationId, number>>;
  laneCount?: 3 | 4;
  courierCount: number;
  nurseCount: number;
  backpackStudentCount?: number;
  pupilPairCount?: number;
  inspectorCount?: number;
  doctorCount?: number;
  cutterCount: number;
  hoggerCount: number;
  umbrellaCount: number;
  frozenCount?: number;
  usePeakSurge?: boolean;
  initialPlatformCap?: number; // If Peak Surge enabled, max initial passengers shown on platform
  props: { swap: number; remove: number; shout: number; hint: number };
  tutorialTip?: string;
  detourRule?: {
    triggerAtDelivered: number;
    newRouteStops: DestinationId[];
    message: string;
  };
  skipStopRule?: SkipStopRule;
  matchTimeBonus?: MatchTimeBonus;
}

function buildStructuredLevel(spec: ExtendedLevelSpec): LevelConfig {
  const rand = mulberry32(spec.id * 977 + 131);
  const timerSeconds = getTimerForLevel(spec.id);
  const laneCount = spec.laneCount ?? 4;

  const droppedStops = spec.detourRule
    ? spec.routeStops.filter((s) => !spec.detourRule!.newRouteStops.includes(s))
    : [];
  const addedStops = spec.detourRule
    ? spec.detourRule.newRouteStops.filter((s) => !spec.routeStops.includes(s))
    : [];
  const initiallySkipped = spec.skipStopRule?.phases[0]?.skippedStops ?? [];

  const frontPool: Passenger[] = [];
  const mainPool: Passenger[] = [];
  const latePool: Passenger[] = [];

  (Object.keys(spec.stopTrios) as DestinationId[]).forEach((dest) => {
    const trioCount = spec.stopTrios[dest] ?? 0;
    for (let i = 0; i < trioCount * 3; i++) {
      const baseProf: ProfessionId =
        COMMON_FLAVOR_PROFS[Math.floor(rand() * COMMON_FLAVOR_PROFS.length)];
      const passenger = makeP(dest, baseProf);
      if (droppedStops.includes(dest)) {
        frontPool.push(passenger);
      } else if (addedStops.includes(dest) || initiallySkipped.includes(dest)) {
        latePool.push(passenger);
      } else {
        mainPool.push(passenger);
      }
    }
  });

  const shuffle = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };

  shuffle(frontPool);
  shuffle(mainPool);
  shuffle(latePool);

  // Assign Special Professions across all eligible valid passengers
  const allValid = [...frontPool, ...mainPool, ...latePool];
  shuffle(allValid);
  let cursor = 0;
  for (let i = 0; i < spec.courierCount && cursor < allValid.length; i++, cursor++) {
    allValid[cursor].profession = 'courier';
  }
  for (let i = 0; i < spec.nurseCount && cursor < allValid.length; i++, cursor++) {
    allValid[cursor].profession = 'nurse';
  }
  for (let i = 0; i < (spec.inspectorCount ?? 0) && cursor < allValid.length; i++, cursor++) {
    allValid[cursor].profession = 'inspector';
  }
  for (let i = 0; i < (spec.doctorCount ?? 0) && cursor < allValid.length; i++, cursor++) {
    allValid[cursor].profession = 'doctor';
  }
  for (let i = 0; i < (spec.backpackStudentCount ?? 0) && cursor < allValid.length; i++, cursor++) {
    allValid[cursor].profession = 'student';
    allValid[cursor].seatCost = 2;
  }

  // Ordered sequence from front to tail
  const ordered = [...frontPool, ...mainPool, ...latePool];
  const totalValid = ordered.length;

  let initialOnPlatform = ordered;
  let surgePool: Passenger[] | undefined;
  let surgeTriggerRemaining: number | undefined;

  if (spec.usePeakSurge && ordered.length > (spec.initialPlatformCap ?? 18)) {
    const cap = spec.initialPlatformCap ?? 18;
    initialOnPlatform = ordered.slice(0, cap);
    surgePool = ordered.slice(cap);
    surgeTriggerRemaining = Math.max(8, Math.floor(cap * 0.65));
  }

  // Extract hand-in-hand pupil pairs from initialOnPlatform (same destination, normal 1-seat passengers)
  const pupilPairsToInsert: Array<[Passenger, Passenger]> = [];
  const workingPlatform = [...initialOnPlatform];
  const targetPairs = spec.pupilPairCount ?? 0;
  for (let pIdx = 0; pIdx < targetPairs; pIdx++) {
    // Find a destination appearing at least twice among non-special 1-seat passengers on platform
    const destBuckets = new Map<DestinationId, number[]>();
    workingPlatform.forEach((p, idx) => {
      if (
        p.destination &&
        p.role === 'normal' &&
        p.seatCost !== 2 &&
        !p.pairId &&
        !initiallySkipped.includes(p.destination) &&
        !droppedStops.includes(p.destination) &&
        p.profession !== 'courier' &&
        p.profession !== 'nurse' &&
        p.profession !== 'inspector' &&
        p.profession !== 'doctor'
      ) {
        const list = destBuckets.get(p.destination) ?? [];
        list.push(idx);
        destBuckets.set(p.destination, list);
      }
    });
    const chosenBucket = Array.from(destBuckets.values()).find((b) => b.length >= 2);
    if (!chosenBucket) break;
    const idxA = chosenBucket[0];
    const idxB = chosenBucket[1];
    const pid = `pair_${spec.id}_${pIdx}_${uidCounter++}`;
    const pA: Passenger = { ...workingPlatform[idxA], profession: 'pupil', seatCost: 1, pairId: pid };
    const pB: Passenger = { ...workingPlatform[idxB], profession: 'pupil', seatCost: 1, pairId: pid };
    // Remove higher index first
    workingPlatform.splice(Math.max(idxA, idxB), 1);
    workingPlatform.splice(Math.min(idxA, idxB), 1);
    pupilPairsToInsert.push([pA, pB]);
  }

  // Distribute remaining initialOnPlatform across lanes cleanly
  const lanes: Passenger[][] = Array.from({ length: laneCount }, () => []);
  workingPlatform.forEach((p, idx) => {
    lanes[(idx + Math.floor(rand() * 2)) % laneCount].push(p);
  });

  // Balance lane lengths slightly if random offset caused empty/over-long lane
  lanes.sort((a, b) => b.length - a.length);
  while (lanes[lanes.length - 1].length === 0 && lanes[0].length > 1) {
    const moved = lanes[0].pop()!;
    lanes[lanes.length - 1].push(moved);
  }

  // Insert each hand-in-hand pupil pair consecutively into a lane (row 0 or row 1)
  pupilPairsToInsert.forEach(([pA, pB], idx) => {
    const colIdx = (idx * 2 + (spec.id % laneCount)) % laneCount;
    const insertAt = Math.min(lanes[colIdx].length, idx === 0 ? 0 : 1);
    lanes[colIdx].splice(insertAt, 0, pA, pB);
  });

  // Assign Cutters at row >= 2 on non-hogger, non-paired, non-backpack normal passengers
  let cuttersPlaced = 0;
  for (let c = 0; c < laneCount && cuttersPlaced < spec.cutterCount; c++) {
    const col = lanes[(c + 1) % laneCount];
    for (let r = 2; r < col.length; r++) {
      const cand = col[r];
      if (cand.role === 'normal' && !cand.pairId && cand.seatCost !== 2) {
        col[r] = { ...cand, role: 'cutter', cutterMovesLeft: 3 + (cuttersPlaced % 2) };
        cuttersPlaced++;
        break;
      }
    }
  }

  // Assign Umbrellas at row >= 1 (never on paired pupils)
  let umbrellasPlaced = 0;
  for (let r = 1; r < 6 && umbrellasPlaced < spec.umbrellaCount; r++) {
    for (let c = 0; c < laneCount && umbrellasPlaced < spec.umbrellaCount; c++) {
      const col = lanes[(c + r) % laneCount];
      const cand = col[r];
      if (cand && cand.role === 'normal' && !cand.umbrellaHidden && !cand.pairId) {
        col[r] = { ...cand, umbrellaHidden: true };
        umbrellasPlaced++;
      }
    }
  }

  // Assign Frozen Tickets at row >= 1 on distinct lanes (never blocking all row-0 fronts or paired pupils)
  let frozenPlaced = 0;
  const targetFrozen = spec.frozenCount ?? 0;
  for (let r = 1; r < 5 && frozenPlaced < targetFrozen; r++) {
    for (let c = 0; c < laneCount && frozenPlaced < targetFrozen; c++) {
      const col = lanes[(c + spec.id + r) % laneCount];
      const cand = col[r];
      if (cand && cand.role === 'normal' && !cand.umbrellaHidden && !cand.frozenClicksLeft && !cand.pairId) {
        col[r] = {
          ...cand,
          frozenClicksLeft: r === 1 ? 2 : 3,
        };
        frozenPlaced++;
      }
    }
  }

  // Insert Hoggers at row 1..2 of distinct columns (avoid putting on row 0 or splitting a pupil pair!)
  for (let h = 0; h < spec.hoggerCount; h++) {
    const colIdx = (h * 2 + (spec.id % 2)) % laneCount;
    let insertRow = Math.min(lanes[colIdx].length, 1 + (h % 2));
    if (
      insertRow > 0 &&
      lanes[colIdx][insertRow - 1]?.pairId &&
      lanes[colIdx][insertRow]?.pairId === lanes[colIdx][insertRow - 1]?.pairId
    ) {
      insertRow = Math.min(lanes[colIdx].length, insertRow + 1);
    }
    lanes[colIdx].splice(insertRow, 0, makeP(null, 'commuter', 'hogger'));
  }

  return {
    id: spec.id,
    name: spec.name,
    stageLabel: spec.stageLabel,
    subtitle: spec.subtitle,
    routeName: spec.routeName,
    routeStops: spec.routeStops,
    timerSeconds,
    targetDelivered: totalValid,
    lanes,
    surgePool,
    surgeTriggerRemaining,
    props: spec.props,
    hasCourier: spec.courierCount > 0,
    hasNurse: spec.nurseCount > 0,
    hasStudentBackpack: (spec.backpackStudentCount ?? 0) > 0,
    hasPupilPair: pupilPairsToInsert.length > 0,
    hasTroublemakers: spec.cutterCount > 0 || spec.hoggerCount > 0,
    vipEligible: spec.id >= 16,
    allowSimulatedAd: spec.id >= 4,
    tutorialTip: spec.tutorialTip,
    detourRule: spec.detourRule,
    skipStopRule: spec.skipStopRule,
    matchTimeBonus:
      spec.matchTimeBonus ?? (spec.id >= 76 ? { baseSeconds: 2, comboSeconds: 3 } : undefined),
    starTimeThresholds: getStarThresholds(timerSeconds),
  };
}

export const STATION_NAMES_120: Record<number, string> = {
  1: '槐树街站', 2: '梧桐巷站', 3: '人民路站', 4: '杏花村站', 5: '中山公园站',
  6: '菜市场站', 7: '青年路站', 8: '体育馆站', 9: '文化宫站', 10: '老街站',
  11: '快递中心站', 12: '包裹集散站', 13: '物流北门站', 14: '仓配枢纽站', 15: '老城南门站',
  16: '迎宾大道站', 17: '礼宾广场站', 18: '双星立交站', 19: '滨江长廊站', 20: '枢纽换乘站',
  21: '东门换乘厅', 22: '市一医院站', 23: '健康路站', 24: '医学院南站', 25: '仁爱中心站',
  26: '大学城北站', 27: '图书馆站', 28: '科技学园站', 29: '实验楼站', 30: '科教总站',
  31: '早高峰广场', 32: '换乘大厅站', 33: '安检北口站', 34: '扶梯通道站', 35: '秩序示范站',
  36: '十字路口站', 37: '北站换乘口', 38: '南广场站', 39: '地下通道站', 40: '信号切换口',
  41: 'CBD 东站', 42: '金融街站', 43: '会展中心站', 44: '双子塔站', 45: '国贸南站',
  46: '雨巷站台', 47: '地下雨廊站', 48: '积水隧道口', 49: '雷雨东站', 50: '雨幕广场站',
  51: '施工西路站', 52: '折返区间站', 53: '临时支线站', 54: '检修高架站', 55: '双改立交站',
  56: '霓虹夜市站', 57: '软件园北站', 58: '商业总汇站', 59: '跨区调度站', 60: '暴雨总站',
  61: '快线始发站', 62: '虹桥快车站', 63: '直达东站', 64: '越站西口站', 65: '大站快行站',
  66: '区间调度站', 67: '空港联络站', 68: '高速立交站', 69: '城西快轨站', 70: '快线中枢站',
  71: '高架三站台', 72: '干线直通站', 73: '穿城快车站', 74: '分流特快站', 75: '极速换乘站',
  76: '冲刺北站', 77: '秒表月台站', 78: '连消快轨站', 79: '双倍激流站', 80: '高架总枢纽',
  81: '早潮北广场', 82: '人潮东口站', 83: '百万人流站', 84: '潮汐中继站', 85: '巨流枢纽站',
  86: '晚潮南站', 87: '站外补给口', 88: '地铁长龙站', 89: '闸机激涌站', 90: '大客流中心',
  91: '千人换乘厅', 92: '黄金时段站', 93: '全城通勤站', 94: '双波涌动站', 95: '潮汐大桥站',
  96: '跨江高架站', 97: '环线急涌站', 98: '夜市人潮站', 99: '压哨总汇站', 100: '环线大动脉',
  101: '寒霜北站', 102: '冰晶月台站', 103: '破冰站口', 104: '雪夜廊桥站', 105: '冬日暖车站',
  106: '冻票检验口', 107: '风雪南站', 108: '冰雪立交站', 109: '银装快线站', 110: '极寒换乘站',
  111: '全规融合站', 112: '霜雨双线站', 113: '冰潮总汇站', 114: '子夜快车站', 115: '黎明前站台',
  116: '星夜环廊站', 117: '终极快轨口', 118: '控制总枢站', 119: '黎明总站', 120: '中央星海总站',
};

const ALL_DESTS: DestinationId[] = ['park', 'beach', 'campus', 'nightmarket', 'techpark'];

function pickRouteStops(id: number, count: number): DestinationId[] {
  const offset = id % ALL_DESTS.length;
  const list: DestinationId[] = [];
  for (let i = 0; i < count; i++) {
    list.push(ALL_DESTS[(offset + i) % ALL_DESTS.length]);
  }
  return list;
}

function buildStopTrios(stops: DestinationId[], totalTrios: number, seed: number): Partial<Record<DestinationId, number>> {
  const result: Partial<Record<DestinationId, number>> = {};
  stops.forEach((s) => {
    result[s] = 1;
  });
  let remaining = totalTrios - stops.length;
  let idx = seed % stops.length;
  while (remaining > 0) {
    const s = stops[idx % stops.length];
    result[s] = (result[s] ?? 0) + 1;
    remaining--;
    idx++;
  }
  return result;
}

export function createLevels(): LevelConfig[] {
  const levels: LevelConfig[] = [];

  // ==================== LV 1–5: TUTORIAL (No timer, no auto-clear, pure core rules) ====================
  levels.push(
    {
      id: 1,
      name: `第 1 关 · ${STATION_NAMES_120[1]}`,
      stageLabel: '新手教学 1/5',
      subtitle: '点击队首乘客上车，凑齐 3 位同目的地乘客到站下车',
      routeName: '1号线 · 教学',
      routeStops: ['park'],
      timerSeconds: null,
      targetDelivered: 6,
      lanes: [
        [makeP('park', 'commuter'), makeP('park', 'runner'), makeP('park', 'shopper')],
        [makeP('park', 'tourist'), makeP('park', 'commuter'), makeP('park', 'elder')],
      ],
      props: { swap: 0, remove: 0, shout: 0, hint: 99 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: false,
      tutorialTip: '点击任意队列最前方的乘客上车！凑满 3 位【中央公园】乘客，列车后门就会打开下车。',
    },
    {
      id: 2,
      name: `第 2 关 · ${STATION_NAMES_120[2]}`,
      stageLabel: '新手教学 2/5',
      subtitle: '观察两列队首，优先凑齐同一目的地',
      routeName: '1号线 · 教学',
      routeStops: ['park', 'beach'],
      timerSeconds: null,
      targetDelivered: 6,
      lanes: [
        [makeP('park', 'tourist'), makeP('beach', 'commuter'), makeP('park', 'runner')],
        [makeP('beach', 'shopper'), makeP('park', 'elder'), makeP('beach', 'photographer')],
      ],
      props: { swap: 0, remove: 0, shout: 0, hint: 99 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: false,
      tutorialTip: '只有每列最前面的乘客能上车！观察后排乘客，避免车厢内站满杂乱目的地。',
    },
    {
      id: 3,
      name: `第 3 关 · ${STATION_NAMES_120[3]}`,
      stageLabel: '新手教学 3/5',
      subtitle: '车厢只有 6 个座位，提前规划上车顺序并试用【挤一挤】',
      routeName: '1号线 · 教学',
      routeStops: ['park', 'beach', 'campus'],
      timerSeconds: null,
      targetDelivered: 9,
      lanes: [
        [makeP('park', 'commuter'), makeP('campus', 'coder'), makeP('beach', 'tourist')],
        [makeP('beach', 'delivery'), makeP('park', 'runner'), makeP('campus', 'musician')],
        [makeP('park', 'shopper'), makeP('beach', 'commuter'), makeP('campus', 'elder')],
      ],
      props: { swap: 1, remove: 0, shout: 0, hint: 99 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: false,
      tutorialTip: '如果 6 个座位坐满却凑不成 3 人组就会堵死！本关赠送【挤一挤】可交换两名候车乘客。',
    },
    {
      id: 4,
      name: `第 4 关 · ${STATION_NAMES_120[4]}`,
      stageLabel: '新手教学 4/5',
      subtitle: '三列多波次乘客进站，尝试用【请下车】腾空座位',
      routeName: '1号线 · 教学',
      routeStops: ['park', 'beach', 'campus'],
      timerSeconds: null,
      targetDelivered: 12,
      lanes: [
        [makeP('park', 'commuter'), makeP('beach', 'tourist'), makeP('park', 'delivery'), makeP('campus', 'coder')],
        [makeP('park', 'elder'), makeP('campus', 'musician'), makeP('beach', 'runner'), makeP('park', 'photographer')],
        [makeP('beach', 'shopper'), makeP('park', 'commuter'), makeP('campus', 'commuter'), makeP('park', 'tourist')],
      ],
      props: { swap: 1, remove: 1, shout: 0, hint: 99 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: true,
      tutorialTip: '如果不小心让错误乘客先上了车，可以点击【请下车】把他请回队列重新排队（无时间压力）。',
    },
    {
      id: 5,
      name: `第 5 关 · ${STATION_NAMES_120[5]}`,
      stageLabel: '新手教学 5/5 · 毕业',
      subtitle: '四列换乘站台毕业考核：不限时，独立规划四站路线',
      routeName: '1号线 · 毕业',
      routeStops: ['park', 'beach', 'campus', 'nightmarket'],
      timerSeconds: null,
      targetDelivered: 12,
      lanes: [
        [makeP('beach', 'tourist'), makeP('campus', 'coder'), makeP('nightmarket', 'musician')],
        [makeP('campus', 'photographer'), makeP('park', 'elder'), makeP('beach', 'runner')],
        [makeP('nightmarket', 'delivery'), makeP('park', 'shopper'), makeP('campus', 'commuter')],
        [makeP('park', 'commuter'), makeP('nightmarket', 'tourist'), makeP('beach', 'delivery')],
      ],
      props: { swap: 2, remove: 1, shout: 0, hint: 5 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: true,
      tutorialTip: '教学最后一关：前 5 关均不限时且不触发自动上车，从第 6 关起将迎来正式计时调度！',
    }
  );

  // ==================== LV 6–120: STAGED MECHANICS + EXACT TIMERS ====================
  for (let id = 6; id <= TOTAL_LEVELS; id++) {
    const station = STATION_NAMES_120[id] ?? `第 ${id} 站`;
    const zoneIdx = Math.ceil(id / 20);
    const zoneNames = [
      '老城慢生活线',
      '科教医卫环线',
      '商贸枢纽干线',
      '极速快线走廊',
      '潮汐高架专线',
      '冰雪子夜大环',
    ];
    const stationName = station.endsWith('站') ? station.slice(0, -1) : station;
    const routeName = `${zoneIdx}号线 · ${stationName}`;
    const isBoss = id % 20 === 0 || id % 10 === 0;

    // 1. Progressive Crowd Size & Lanes (rebalanced for satisfying challenge from Lv 6 onward)
    let totalTrios = 5; // 15
    let laneCount: 3 | 4 = 4;
    if (id <= 8) {
      totalTrios = id === 6 ? 5 : 6; // 15 -> 18
      laneCount = 3;
    } else if (id <= 15) {
      totalTrios = id <= 11 ? 7 : 8; // 21 -> 24
      laneCount = 4;
    } else if (id <= 24) {
      totalTrios = id <= 19 ? 8 : 9; // 24 -> 27
    } else if (id <= 35) {
      totalTrios = id <= 29 ? 9 : 10; // 27 -> 30
    } else if (id <= 45) {
      totalTrios = id <= 40 ? 10 : 11; // 30 -> 33
    } else if (id <= 60) {
      totalTrios = id <= 52 ? 11 : 12; // 33 -> 36
    } else if (id <= 75) {
      totalTrios = id <= 67 ? 11 : 12; // 33 -> 36
    } else if (id <= 90) {
      totalTrios = id <= 80 ? 11 : id <= 85 ? 12 : 13; // 33 -> 39
    } else if (id <= 105) {
      totalTrios = id <= 98 ? 13 : 14; // 39 -> 42
    } else {
      totalTrios = id <= 114 ? 14 : 16; // 42 -> 48
    }

    // 2. Stops selection (earlier 4-5 stops to sharpen planning)
    const stopCount = id <= 9 ? 3 : id <= 19 ? 4 : 5;
    let routeStops = pickRouteStops(id, stopCount);

    // 3. Staggered Mechanics Unlocks (every 10-15 levels)
    const courierUnlocked = id >= 11;
    const backpackUnlocked = id >= 14;
    const nurseUnlocked = id >= 21;
    const pupilUnlocked = id >= 26;
    const cutterUnlocked = id >= 31;
    const inspectorUnlocked = id >= 36;
    const hoggerUnlocked = id >= 41;
    const umbrellaUnlocked = id >= 46;
    const detourUnlocked = id >= 51;
    const doctorUnlocked = id >= 56;
    const skipStopUnlocked = id >= 61;
    const peakSurgeUnlocked = id >= 81;
    const frozenUnlocked = id >= 101;

    const courierCount = courierUnlocked ? Math.min(8, 3 + Math.floor((id - 11) / 16)) : 0;
    const backpackStudentCount = backpackUnlocked
      ? id === 14
        ? 2
        : id >= 45
          ? 3
          : 2
      : 0;
    const nurseCount = nurseUnlocked ? Math.min(4, 2 + Math.floor((id - 21) / 25)) : 0;
    const pupilPairCount = pupilUnlocked
      ? id === 26
        ? 1
        : id >= 60 && id % 2 === 0
          ? 2
          : 1
      : 0;
    const inspectorCount = inspectorUnlocked && (id === 36 || id % 5 === 1) ? 1 : 0;
    const doctorCount = doctorUnlocked && (id === 56 || id % 6 === 2) ? 1 : 0;
    const cutterCount = cutterUnlocked
      ? id === 31
        ? 1
        : id % 3 === 0 || id >= 90
          ? 2
          : 1
      : 0;
    const hoggerCount = hoggerUnlocked
      ? id === 41
        ? 1
        : id >= 95 && isBoss
          ? 2
          : id % 2 === 1
            ? 1
            : 2
      : 0;
    const umbrellaCount = umbrellaUnlocked
      ? Math.min(5, 2 + Math.floor((id - 46) / 20))
      : 0;
    const frozenCount = frozenUnlocked
      ? Math.min(4, 1 + Math.floor((id - 101) / 6))
      : 0;

    // 4. Optional Detour Rule (from Lv 51+)
    let detourRule: ExtendedLevelSpec['detourRule'];
    if (detourUnlocked && (id === 51 || id % 7 === 4 || (id >= 110 && isBoss))) {
      routeStops = ['park', 'beach', 'campus', 'nightmarket'];
      detourRule = {
        triggerAtDelivered: Math.max(6, Math.floor((totalTrios * 3) / 3)),
        newRouteStops: ['beach', 'campus', 'nightmarket', 'techpark'],
        message: '突发调度改道：前方跳停【公园】，新增直达【科技园】！',
      };
    }

    // 5. Optional Express Skip-Stop Rule (from Lv 61+, skip on detour levels to keep rules clean)
    let skipStopRule: SkipStopRule | undefined;
    if (skipStopUnlocked && !detourRule && (id === 61 || (id <= 80 && id % 2 === 1) || id % 4 === 1 || id === 120)) {
      const targetSkip = routeStops[routeStops.length - 1];
      const secondSkip = routeStops[0];
      const openAt = Math.min(12, Math.max(6, Math.floor((totalTrios * 3) * 0.35 / 3) * 3));
      skipStopRule = {
        phases: [
          {
            minDelivered: 0,
            skippedStops: [targetSkip],
            message: `快车跳站生效：当前暂不停靠【${targetSkip === 'park' ? '公园' : targetSkip === 'beach' ? '海滩' : targetSkip === 'campus' ? '大学城' : targetSkip === 'nightmarket' ? '夜市' : '科技园'}】`,
          },
          ...(id >= 70 && routeStops.length >= 4
            ? [
                {
                  minDelivered: openAt,
                  skippedStops: [secondSkip],
                  message: `快车区间切换：开放前站停靠，暂跳【${secondSkip === 'park' ? '公园' : secondSkip === 'beach' ? '海滩' : secondSkip === 'campus' ? '大学城' : secondSkip === 'nightmarket' ? '夜市' : '科技园'}】`,
                },
                {
                  minDelivered: Math.min(totalTrios * 3 - 6, openAt + 6),
                  skippedStops: [],
                  message: '快车减速进站：全线所有站点现已开放停靠！',
                },
              ]
            : [
                {
                  minDelivered: openAt,
                  skippedStops: [],
                  message: '快车转普通站停靠：全线站点现已开放下车！',
                },
              ]),
        ],
      };
    }

    // 6. Stop Trios distribution
    const fullStopPool = detourRule
      ? (['park', 'beach', 'campus', 'nightmarket', 'techpark'] as DestinationId[])
      : routeStops;
    const stopTrios = buildStopTrios(fullStopPool, totalTrios, id);

    // 7. Props budget matched to level hazards
    const props = {
      swap: id <= 20 ? 2 : id <= 60 ? 3 : 4,
      remove: hoggerUnlocked ? Math.max(2, hoggerCount + 1) : 1,
      shout: cutterUnlocked ? Math.max(2, cutterCount) : 0,
      hint: id <= 15 ? 3 : 4,
    };

    // Subtitle describing the highlight of the level
    const highlights: string[] = [];
    if (id === 6) highlights.push('开启105秒计时与余≤6人自动上车');
    else if (id === 11) highlights.push('快递员同列连送+5票根/+2秒');
    else if (id === 14) highlights.push('新乘客：背包学生占用2个座位');
    else if (id === 16) highlights.push('随机重要人物（VIP）系统解锁');
    else if (id === 21) highlights.push('护士应急缓冲：停靠时间 +5 秒');
    else if (id === 26) highlights.push('新乘客：小学生手拉手一起上车');
    else if (id === 31) highlights.push('插队者出没，善用【司机喊话】');
    else if (id === 36) highlights.push('传说督察登场：上车+4秒');
    else if (id === 41) highlights.push('赖座者占座，需用【请下车】清障');
    else if (id === 46) highlights.push('雨天打伞遮挡队列中后段站牌');
    else if (id === 51) highlights.push('临时改道切换停靠车站');
    else if (id === 56) highlights.push('孕妇乘客登场：临时加座 +1');
    else if (id === 61) highlights.push('新机制：快车跳站区间运行');
    else if (id === 76) highlights.push('30秒极限冲刺：三人下车+2s / 连消+3s');
    else if (id === 81) highlights.push('新机制：高峰潮汐站外分波补员');
    else if (id === 101) highlights.push('新机制：冻结车票需周围上车解冻');
    else {
      if (skipStopRule) highlights.push('快车跳站');
      if (peakSurgeUnlocked) highlights.push('高峰潮汐');
      if (frozenCount > 0) highlights.push('冻结车票');
      if (detourRule) highlights.push('临时改道');
      if (hoggerCount > 0) highlights.push('赖座整治');
      else if (cutterCount > 0) highlights.push('防插队');
      if (backpackStudentCount > 0 && highlights.length < 2) highlights.push('背包占2座');
      if (pupilPairCount > 0 && highlights.length < 2) highlights.push('手拉手');
      if (highlights.length === 0) {
        highlights.push(`${totalTrios * 3} 名乘客 · ${zoneNames[zoneIdx - 1]}`);
      }
    }

    levels.push(
      buildStructuredLevel({
        id,
        name: `第 ${id} 关 · ${station}`,
        stageLabel: `${zoneNames[zoneIdx - 1]} ${((id - 1) % 20) + 1}/20${isBoss ? ' · 枢纽站' : ''}`,
        subtitle: highlights.join(' · '),
        routeName,
        routeStops,
        stopTrios,
        laneCount,
        courierCount,
        nurseCount,
        backpackStudentCount,
        pupilPairCount,
        inspectorCount,
        doctorCount,
        cutterCount,
        hoggerCount,
        umbrellaCount,
        frozenCount,
        usePeakSurge: peakSurgeUnlocked,
        initialPlatformCap: peakSurgeUnlocked ? (id >= 105 ? 20 : 18) : undefined,
        props,
        detourRule,
        skipStopRule,
        tutorialTip:
          id === 6
            ? '第 6 关起启用 105 秒停靠计时，且当车内+站台总剩余 ≤6 人并可清空时，将自动按序接驳上车！'
            : undefined,
      })
    );
  }

  return levels;
}

const ALL_DESTINATIONS: DestinationId[] = ['park', 'beach', 'campus', 'nightmarket', 'techpark'];
const ENDLESS_SPECIAL_PROFS: ProfessionId[] = ['courier', 'nurse', ...COMMON_FLAVOR_PROFS];

export function generateEndlessWave(waveIndex: number): {
  routeStops: DestinationId[];
  lanes: Passenger[][];
  surgePool: Passenger[];
  surgeTriggerRemaining?: number;
  skipStopRule?: SkipStopRule;
  targetInWave: number;
  timerBonus: number;
  routeName: string;
} {
  const stopCount = waveIndex === 1 ? (Math.random() < 0.5 ? 3 : 4) : Math.random() < 0.35 ? 5 : 4;
  const shuffledDests = [...ALL_DESTINATIONS].sort(() => Math.random() - 0.5);
  const routeStops = shuffledDests.slice(0, stopCount);

  const totalTrios = waveIndex <= 10 ? (waveIndex === 1 ? 5 : 6) : 5;
  const pool: Passenger[] = [];

  const allowCutters = Math.random() < 0.5;
  const allowUmbrellas = Math.random() < 0.45;
  const allowFrozen = Math.random() < 0.4;
  const allowHogger = Math.random() < 0.4;
  const allowBackpack = Math.random() < 0.45;
  const allowPupilPair = Math.random() < 0.45;
  const allowInspector = Math.random() < 0.2;
  const allowDoctor = Math.random() < 0.16;
  const allowSkipStop = stopCount >= 4 && Math.random() < 0.3;
  const allowSurge = totalTrios >= 6 && Math.random() < 0.3;

  let skipStopRule: SkipStopRule | undefined;
  let skippedFirstStop: DestinationId | null = null;
  if (allowSkipStop) {
    skippedFirstStop = routeStops[routeStops.length - 1];
    const openAt = Math.max(6, Math.floor((totalTrios * 3) / 3));
    const stopLabel =
      skippedFirstStop === 'park'
        ? '公园'
        : skippedFirstStop === 'beach'
          ? '海滩'
          : skippedFirstStop === 'campus'
            ? '大学城'
            : skippedFirstStop === 'nightmarket'
              ? '夜市'
              : '科技园';
    skipStopRule = {
      phases: [
        {
          minDelivered: 0,
          skippedStops: [skippedFirstStop],
          message: `快车跳站生效：暂不停靠【${stopLabel}】`,
        },
        {
          minDelivered: openAt,
          skippedStops: [],
          message: `快车减速进站：全线所有站点现已开放！`,
        },
      ],
    };
  }

  const frontPool: Passenger[] = [];
  const latePool: Passenger[] = [];

  let backpackLeft = allowBackpack ? (Math.random() < 0.5 ? 2 : 1) : 0;
  let inspectorLeft = allowInspector ? 1 : 0;
  let doctorLeft = allowDoctor ? 1 : 0;

  for (let t = 0; t < totalTrios; t++) {
    const dest = routeStops[t % routeStops.length];
    for (let k = 0; k < 3; k++) {
      let prof = ENDLESS_SPECIAL_PROFS[Math.floor(Math.random() * ENDLESS_SPECIAL_PROFS.length)];
      let seatCost: 1 | 2 | undefined;
      const isCutter = allowCutters && t === totalTrios - 1 && k === 1;
      const isUmbrella = allowUmbrellas && k === 2 && Math.random() < 0.45;
      const isFrozen = allowFrozen && t === 0 && k === 2 && Math.random() < 0.65;

      if (!isCutter && !isUmbrella && !isFrozen) {
        if (inspectorLeft > 0 && t === 1 && k === 0) {
          prof = 'inspector';
          inspectorLeft--;
        } else if (doctorLeft > 0 && t === 1 && k === 1) {
          prof = 'doctor';
          doctorLeft--;
        } else if (backpackLeft > 0 && k === 0) {
          prof = 'student';
          seatCost = 2;
          backpackLeft--;
        }
      }

      const p = makeP(dest, prof, isCutter ? 'cutter' : 'normal', {
        seatCost,
        cutterMovesLeft: isCutter ? 3 : undefined,
        umbrellaHidden: isUmbrella,
        frozenClicksLeft: isFrozen ? 2 : undefined,
      });
      if (skippedFirstStop && dest === skippedFirstStop) {
        latePool.push(p);
      } else {
        frontPool.push(p);
      }
    }
  }

  const shuffleArr = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };
  shuffleArr(frontPool);
  shuffleArr(latePool);
  pool.push(...frontPool, ...latePool);

  let initialOnPlatform = pool;
  let surgePool: Passenger[] = [];
  let surgeTriggerRemaining: number | undefined;
  if (allowSurge && pool.length > 14) {
    initialOnPlatform = pool.slice(0, 14);
    surgePool = pool.slice(14);
    surgeTriggerRemaining = 8;
  }

  // Extract 1 hand-in-hand pupil pair from initialOnPlatform when rolled
  let pupilPair: [Passenger, Passenger] | null = null;
  if (allowPupilPair) {
    const destBuckets = new Map<DestinationId, number[]>();
    initialOnPlatform.forEach((p, idx) => {
      if (
        p.destination &&
        p.role === 'normal' &&
        p.seatCost !== 2 &&
        !p.umbrellaHidden &&
        !p.frozenClicksLeft &&
        p.destination !== skippedFirstStop &&
        p.profession !== 'inspector' &&
        p.profession !== 'doctor'
      ) {
        const list = destBuckets.get(p.destination) ?? [];
        list.push(idx);
        destBuckets.set(p.destination, list);
      }
    });
    const bucket = Array.from(destBuckets.values()).find((b) => b.length >= 2);
    if (bucket) {
      const [iA, iB] = bucket;
      const pid = `epair_${waveIndex}_${uidCounter++}`;
      pupilPair = [
        { ...initialOnPlatform[iA], profession: 'pupil', seatCost: 1, pairId: pid },
        { ...initialOnPlatform[iB], profession: 'pupil', seatCost: 1, pairId: pid },
      ];
      initialOnPlatform = initialOnPlatform.filter((_, idx) => idx !== iA && idx !== iB);
    }
  }

  const laneCount = waveIndex === 1 && initialOnPlatform.length <= 15 ? 3 : 4;
  const lanes: Passenger[][] = Array.from({ length: laneCount }, () => []);
  initialOnPlatform.forEach((p, idx) => {
    lanes[idx % laneCount].push(p);
  });

  if (pupilPair) {
    const colIdx = waveIndex % laneCount;
    lanes[colIdx].splice(0, 0, pupilPair[0], pupilPair[1]);
  }

  if (allowHogger) {
    const colIdx = (waveIndex + 1) % laneCount;
    let insertRow = Math.min(lanes[colIdx].length, 1);
    if (
      insertRow > 0 &&
      lanes[colIdx][insertRow - 1]?.pairId &&
      lanes[colIdx][insertRow]?.pairId === lanes[colIdx][insertRow - 1]?.pairId
    ) {
      insertRow = Math.min(lanes[colIdx].length, insertRow + 1);
    }
    lanes[colIdx].splice(insertRow, 0, makeP(null, 'commuter', 'hogger'));
  }

  // Never block row-0 with umbrella or frozen on initial draw
  lanes.forEach((lane) => {
    if (lane[0]?.umbrellaHidden) {
      lane[0] = { ...lane[0], umbrellaHidden: false };
    }
    if (lane[0]?.frozenClicksLeft) {
      lane[0] = { ...lane[0], frozenClicksLeft: undefined };
    }
  });

  return {
    routeStops,
    lanes,
    surgePool,
    surgeTriggerRemaining,
    skipStopRule,
    targetInWave: totalTrios * 3,
    timerBonus: waveIndex <= 10 ? 60 : 30,
    routeName: `环线第 ${waveIndex} 站`,
  };
}
