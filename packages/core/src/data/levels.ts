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
  if (levelId <= 2) return null;
  if (levelId <= 5) return 75;
  if (levelId <= 30) return 60;
  if (levelId <= 45) return 55;
  if (levelId <= 60) return 50;
  if (levelId <= 75) return 45;
  return 30;
}

function getStarThresholds(timerSeconds: number | null): [number, number] | undefined {
  if (timerSeconds === null) return undefined;
  if (timerSeconds >= 70) return [30, 14];
  if (timerSeconds >= 55) return [24, 11];
  if (timerSeconds >= 45) return [18, 8];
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
    vipEligible: spec.id >= 15,
    allowSimulatedAd: spec.id >= 3,
    tutorialTip: spec.tutorialTip,
    detourRule: spec.detourRule,
    skipStopRule: spec.skipStopRule,
    matchTimeBonus:
      spec.matchTimeBonus ?? (spec.id >= 6 ? { baseSeconds: 2, comboSeconds: 3 } : undefined),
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

  // ==================== LV 1–2: FAST ONBOARDING (No timer, instant dopamine) ====================
  levels.push(
    {
      id: 1,
      name: `第 1 关 · ${STATION_NAMES_120[1]}`,
      stageLabel: '早高峰上岗 1/2',
      subtitle: '站务大叔第一课：点队首上车，凑齐 3 个直接开闸放人！',
      routeName: '1号线 · 岗前热身',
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
      tutorialTip: '大叔拿起大喇叭：点任意队列最前面上车！凑满 3 个去【中央公园】的，直接开门喷射下车！',
    },
    {
      id: 2,
      name: `第 2 关 · ${STATION_NAMES_120[2]}`,
      stageLabel: '早高峰上岗 2/2',
      subtitle: '两列九人双站分流：别把 6 个座全塞杂了，优先凑同一站！',
      routeName: '1号线 · 岗前热身',
      routeStops: ['park', 'beach'],
      timerSeconds: null,
      targetDelivered: 9,
      lanes: [
        [makeP('park', 'tourist'), makeP('beach', 'commuter'), makeP('park', 'runner'), makeP('park', 'delivery'), makeP('beach', 'coder')],
        [makeP('park', 'shopper'), makeP('park', 'elder'), makeP('beach', 'photographer'), makeP('park', 'commuter')],
      ],
      props: { swap: 1, remove: 0, shout: 0, hint: 99 },
      hasCourier: false,
      hasNurse: false,
      hasTroublemakers: false,
      vipEligible: false,
      allowSimulatedAd: false,
      tutorialTip: '盯紧队首颜色！6 个座一旦塞满又凑不出 3 个同站就彻底堵死，毕业后下关立刻进早高峰计时！',
    }
  );

  // ==================== LV 3–120: FRONT-LOADED FUN (70% OF MECHANICS IN LV 1–15) ====================
  for (let id = 3; id <= TOTAL_LEVELS; id++) {
    const station = STATION_NAMES_120[id] ?? `第 ${id} 站`;
    const zoneIdx = Math.ceil(id / 20);
    const zoneNames = [
      '老城早高峰线',
      '科教医卫环线',
      '商贸枢纽干线',
      '极速快线走廊',
      '潮汐高架专线',
      '冰雪子夜大环',
    ];
    const stationName = station.endsWith('站') ? station.slice(0, -1) : station;
    const routeName = `${zoneIdx}号线 · ${stationName}`;
    const isBoss = id % 20 === 0 || id % 10 === 0 || id === 15;

    // 1. Progressive Crowd Size & Lanes
    let totalTrios = 5;
    let laneCount: 3 | 4 = 4;
    if (id <= 4) {
      totalTrios = id === 3 ? 4 : 5; // 12 -> 15
      laneCount = 3;
    } else if (id <= 7) {
      totalTrios = id === 5 ? 5 : 6; // 15 -> 18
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

    // 2. Stops selection
    const stopCount = id <= 9 ? 3 : id <= 19 ? 4 : 5;
    let routeStops = pickRouteStops(id, stopCount);

    // 3. Front-loaded Mechanics Unlocks (70% experienced by Lv 15)
    const backpackUnlocked = id >= 5;
    const cutterUnlocked = id >= 7;
    const courierUnlocked = id >= 8;
    const pupilUnlocked = id >= 9;
    const hoggerUnlocked = id >= 12;
    const nurseUnlocked = id >= 14;
    const umbrellaUnlocked = id >= 15;
    const inspectorUnlocked = id >= 18;
    const doctorUnlocked = id >= 21;
    const detourUnlocked = id >= 26;
    const skipStopUnlocked = id >= 35;
    const peakSurgeUnlocked = id >= 55;
    const frozenUnlocked = id >= 80;

    const courierCount = courierUnlocked ? Math.min(8, 3 + Math.floor((id - 8) / 16)) : 0;
    const backpackStudentCount = backpackUnlocked
      ? id === 5 || id === 10
        ? id === 10 ? 1 : 2
        : id >= 45
          ? 3
          : 2
      : 0;
    const nurseCount = nurseUnlocked ? Math.min(4, 2 + Math.floor((id - 14) / 25)) : 0;
    const pupilPairCount = pupilUnlocked
      ? id === 9
        ? 1
        : id === 10 || (id >= 40 && id % 2 === 0)
          ? 2
          : 1
      : 0;
    const inspectorCount = inspectorUnlocked && (id === 18 || id % 5 === 1) ? 1 : 0;
    const doctorCount = doctorUnlocked && (id === 21 || id % 6 === 2) ? 1 : 0;
    const cutterCount = cutterUnlocked
      ? id === 7 || id === 10
        ? 1
        : id % 3 === 0 || id >= 70
          ? 2
          : 1
      : 0;
    const hoggerCount = hoggerUnlocked
      ? id === 12 || id === 15
        ? 1
        : id >= 80 && isBoss
          ? 2
          : id % 2 === 1
            ? 1
            : 2
      : 0;
    const umbrellaCount = umbrellaUnlocked
      ? id === 15
        ? 2
        : Math.min(5, 2 + Math.floor((id - 15) / 20))
      : 0;
    const frozenCount = frozenUnlocked
      ? Math.min(4, 1 + Math.floor((id - 80) / 8))
      : 0;

    // 4. Optional Detour Rule (from Lv 26+)
    let detourRule: ExtendedLevelSpec['detourRule'];
    if (detourUnlocked && (id === 26 || id % 7 === 4 || (id >= 100 && isBoss))) {
      routeStops = ['park', 'beach', 'campus', 'nightmarket'];
      detourRule = {
        triggerAtDelivered: Math.max(6, Math.floor((totalTrios * 3) / 3)),
        newRouteStops: ['beach', 'campus', 'nightmarket', 'techpark'],
        message: '站务突发改道通知：前方甩站跳停【公园】，新增直达【科技园】！',
      };
    }

    // 5. Optional Express Skip-Stop Rule (from Lv 35+, skip on detour levels)
    let skipStopRule: SkipStopRule | undefined;
    if (skipStopUnlocked && !detourRule && (id === 35 || (id <= 80 && id % 3 === 2) || id % 4 === 1 || id === 120)) {
      const targetSkip = routeStops[routeStops.length - 1];
      const secondSkip = routeStops[0];
      const openAt = Math.min(12, Math.max(6, Math.floor((totalTrios * 3) * 0.35 / 3) * 3));
      skipStopRule = {
        phases: [
          {
            minDelivered: 0,
            skippedStops: [targetSkip],
            message: `早高峰大站快车：当前暂不停靠【${targetSkip === 'park' ? '公园' : targetSkip === 'beach' ? '海滩' : targetSkip === 'campus' ? '大学城' : targetSkip === 'nightmarket' ? '夜市' : '科技园'}】`,
          },
          ...(id >= 50 && routeStops.length >= 4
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
      swap: id <= 15 ? 2 : id <= 60 ? 3 : 4,
      remove: hoggerUnlocked ? Math.max(2, hoggerCount + 1) : id === 4 ? 2 : 1,
      shout: cutterUnlocked ? Math.max(2, cutterCount) : 0,
      hint: id <= 15 ? 3 : 4,
    };

    // Subtitle describing the highlight of the level
    const highlights: string[] = [];
    if (id === 3) highlights.push('正式开启 75 秒倒计时 · 试用【挤一挤】');
    else if (id === 4) highlights.push('乱上车堵死？用【请下车】救场');
    else if (id === 5) highlights.push('新阻碍：考研大背包一人强占 2 座');
    else if (id === 6) highlights.push('60 秒早高峰！消 3 人 +2s / 连消 +3s');
    else if (id === 7) highlights.push('熊孩子乱挤插队！大叔快拿【司机喊话】定住他');
    else if (id === 8) highlights.push('金牌快递小哥同列连送 +5票根/+2s');
    else if (id === 9) highlights.push('手拉手小情侣登场：必须一次留够 2 个空座');
    else if (id === 10) highlights.push('早高峰小高潮：双对情侣+熊孩子，留心车厢余座！');
    else if (id === 12) highlights.push('霸座者占座不消！用【请下车】触发广播轰飞');
    else if (id === 14) highlights.push('急诊白衣护士：车厢紧迫时自动 +5 秒');
    else if (id === 15) highlights.push('枢纽小 Boss：雨天打伞盲盒 + 大人物 VIP 变站');
    else if (id === 18) highlights.push('站务督察拿大喇叭上车：立刻 +4 秒');
    else if (id === 21) highlights.push('准妈妈优先照顾：危急时刻临时 +1 座');
    else if (id === 26) highlights.push('临时突发改道：甩掉旧站换新终点');
    else if (id === 35) highlights.push('大站快车跳站：先送当前开放站点');
    else if (id === 55) highlights.push('早高峰大客流潮汐：站外分波狂涌补员');
    else if (id === 76) highlights.push('30 秒地狱冲刺：疯狂连消续命 +2s/+3s');
    else if (id === 80) highlights.push('寒霜冻票乘客：靠隔壁排上车捂热解冻');
    else {
      if (skipStopRule) highlights.push('快车跳站');
      if (peakSurgeUnlocked) highlights.push('高峰潮汐');
      if (frozenCount > 0) highlights.push('冻结车票');
      if (detourRule) highlights.push('临时改道');
      if (hoggerCount > 0) highlights.push('专治霸座大爷');
      else if (cutterCount > 0) highlights.push('专治插队熊孩');
      if (backpackStudentCount > 0 && highlights.length < 2) highlights.push('大背包占2座');
      if (pupilPairCount > 0 && highlights.length < 2) highlights.push('手拉手情侣');
      if (highlights.length === 0) {
        highlights.push(`${totalTrios * 3} 名乘客 · ${zoneNames[zoneIdx - 1]}`);
      }
    }

    const tipMap: Record<number, string> = {
      3: '第 3 关正式开启早高峰倒计时（75 秒），卡住时用【挤一挤】调换站台两人位置，剩 ≤6 人还会自动清场！',
      6: '第 6 关起进入 60 秒紧凑节奏：每次凑齐三人下车立刻 +2 秒，触发连消再 +3 秒，越快越赚时间！',
      7: '遇到戴墨镜往前硬挤的熊孩子别慌，点底部【司机喊话】拿大喇叭定住全员插队者 4 回合！',
      12: '穿人字拖拿保温杯的大爷没有目的地，上了车就赖着不走！快点【请下车】把他请下车厢！',
      15: '第 15 关迎来雨天打伞盲盒，同时解锁随机大人物 VIP（候车会偷偷改站牌，千万别落站台）！',
    };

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
        initialPlatformCap: peakSurgeUnlocked ? (id >= 100 ? 20 : 18) : undefined,
        props,
        detourRule,
        skipStopRule,
        tutorialTip: tipMap[id],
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
