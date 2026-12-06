/**
 * Deterministic, platform-agnostic game rules for 《下一站，别挤了！》
 *
 * This module contains ZERO DOM / browser / WeChat API usage. It is safe to run
 * in a Web page, in Cocos Creator, in Node.js tests, or on a server.
 *
 * Usage:
 *   const { state, events } = createGame(level, { rng: Math.random });
 *   const r = reduce(state, { type: 'board', lane: 0 });
 *   r.events.forEach(present);   // play sounds / banners / animations
 *   const t = reduce(r.state, { type: 'tick', dt: 1 });
 *
 * Design notes:
 * - `reduce` never mutates the input state; it returns a new snapshot.
 * - All side effects (sound, animation, ads, storage) are the caller's job and
 *   are described by the returned `events`.
 * - The caller decides WHEN to tick (pause during intros / animations), which
 *   keeps timing logic out of the rules and matches the original Web behaviour.
 */
import {
  DestinationId,
  HintRecommendation,
  LevelConfig,
  Passenger,
  PropCounts,
} from './types';
import {
  findAutoClearSequence,
  findBestHintMove,
  findMatchableTrio,
  getPassengerSeatCost,
  getUsedSeats,
} from './solver';

export type GameStatus = 'playing' | 'won' | 'lost';

export interface SlotRef {
  lane: number;
  pos: number;
}

/** How "combo" is counted when a trio alights.
 *  - `chain`: consecutive alights inside one boarding action (intended design).
 *  - `legacy`: cumulative trios for the whole level (current Web prototype behaviour,
 *    makes every trio after the first award the combo bonus on Lv76+).
 */
export type ComboMode = 'chain' | 'legacy';

export interface GameState {
  readonly level: LevelConfig;
  status: GameStatus;
  failReason: string | null;

  seats: Passenger[];
  lanes: Passenger[][];
  surgePool: Passenger[];
  surgeTriggerRemaining?: number;

  routeStops: DestinationId[];
  skippedStops: DestinationId[];
  skipPhaseIdx: number;
  activeStopIndex: number;

  /** null = untimed tutorial level. */
  timeLeft: number | null;
  maxSeats: number;

  delivered: number;
  combo: number;
  maxCombo: number;
  ticketsEarned: number;
  stars: number | null;

  propsLeft: PropCounts;
  frozenSteps: number;

  nurseBufferUsed: boolean;
  doctorBufferUsed: boolean;
  detourTriggered: boolean;
  reviveUsed: boolean;

  lastBoardedLane: number | null;
  sameLaneStreak: number;
  lastBoardedWasCourier: boolean;

  comboMode: ComboMode;

  /** Persistent PRNG state so a run can be replayed / tested deterministically. */
  rngState: number;
  /** Consecutive levels without a random VIP (persist this in the player save). */
  vipMissedStreak: number;
}

export type GameEvent =
  | { type: 'vipSpawned'; message: string }
  | { type: 'boarded'; lane: number; passengers: Passenger[]; pair: boolean }
  | { type: 'rejected'; reason: string }
  | {
      type: 'alighted';
      destination: DestinationId;
      passengers: Passenger[];
      /** Seat indexes (before removal) so the view can animate exactly those seats. */
      seatIndices: number[];
      /** Seats right before removal — lets the view show the boarding before the clear. */
      seatsBeforeAlight: Passenger[];
      combo: number;
      tickets: number;
      timeAdded: number;
      remainingTime: number | null;
    }
  | { type: 'thawed' }
  | { type: 'cutterMoved'; lane: number }
  | { type: 'surgeArrived'; count: number }
  | { type: 'detour'; message: string }
  | { type: 'skipPhase'; message: string; skipped: DestinationId[] }
  | { type: 'vipShifted'; destination: DestinationId }
  | { type: 'vipBoarded'; destination: DestinationId }
  | {
      type: 'bonus';
      kind: 'courier' | 'nurse' | 'doctor' | 'inspector' | 'profession';
      message: string;
      seconds?: number;
      tickets?: number;
    }
  | {
      type: 'propUsed';
      prop: 'swap' | 'remove' | 'shout' | 'hint';
      recommendation?: HintRecommendation;
    }
  | { type: 'revived'; clearedCount: number; message: string }
  | { type: 'victory'; stars: number; tickets: number }
  | { type: 'failed'; reason: string };

export type GameAction =
  | { type: 'board'; lane: number }
  | { type: 'swap'; from: SlotRef; to: SlotRef }
  | { type: 'removeSeat'; seatIndex: number }
  | { type: 'shout' }
  | { type: 'hint' }
  | { type: 'tick'; dt: number }
  | { type: 'revive'; seconds?: number };

export interface CreateGameOptions {
  rng?: () => number;
  /** Consecutive levels the player failed to meet a random VIP. */
  vipMissedStreak?: number;
  /** Set false to disable the random VIP roll (tests / scripted tutorials). */
  promoteVip?: boolean;
  comboMode?: ComboMode;
  maxSeats?: number;
  /** Seed for the VIP roll + destination shifts. Random when omitted. */
  seed?: number;
}

export interface GameResult {
  state: GameState;
  events: GameEvent[];
}

const BASE_SEATS = 6;
const SHOUT_FREEZE_STEPS = 4;

/** mulberry32 — tiny deterministic PRNG, no dependencies. */
function nextRandom(holder: { rngState: number }): number {
  let a = holder.rngState >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  holder.rngState = a;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function clonePassenger(p: Passenger): Passenger {
  return { ...p };
}

function cloneLanes(lanes: Passenger[][]): Passenger[][] {
  return lanes.map((col) => col.map(clonePassenger));
}

function reject(state: GameState, reason: string): GameResult {
  return { state, events: [{ type: 'rejected', reason }] };
}

/* -------------------------------------------------------------------------- */
/* VIP spawning & shifting                                                    */
/* -------------------------------------------------------------------------- */

export interface VipPromotionResult {
  lanes: Passenger[][];
  promoted: boolean;
  vipMissedStreak: number;
  message: string | null;
}

/**
 * Random VIP roll, performed once when a level starts (Lv15+ only).
 * 3% base / 50% after 7 missed levels / 100% after 12 missed levels.
 */
export function maybePromoteVip(
  level: LevelConfig,
  lanes: Passenger[][],
  options: { rng: () => number; vipMissedStreak: number; dropStops?: DestinationId[] }
): VipPromotionResult {
  if (!level.vipEligible || level.id < 15) {
    return { lanes, promoted: false, vipMissedStreak: options.vipMissedStreak, message: null };
  }
  const missed = options.vipMissedStreak;
  const chance = missed > 12 ? 1 : missed > 7 ? 0.5 : 0.03;
  if (options.rng() >= chance) {
    return {
      lanes,
      promoted: false,
      vipMissedStreak: missed + 1,
      message: null,
    };
  }

  const dropped = options.dropStops ?? [];
  const initialSkipped = level.skipStopRule?.phases[0]?.skippedStops ?? [];
  const preferred: SlotRef[] = [];
  const fallback: SlotRef[] = [];

  for (let c = 0; c < lanes.length; c++) {
    for (let r = 0; r < lanes[c].length; r++) {
      const p = lanes[c][r];
      if (p.role !== 'normal' || p.umbrellaHidden || p.frozenClicksLeft || !p.destination) {
        continue;
      }
      if (dropped.includes(p.destination)) continue;
      fallback.push({ lane: c, pos: r });
      if (r >= 1 && r <= 3 && !initialSkipped.includes(p.destination)) {
        preferred.push({ lane: c, pos: r });
      }
    }
  }

  const pool = preferred.length > 0 ? preferred : fallback;
  if (pool.length === 0) {
    return { lanes, promoted: false, vipMissedStreak: missed + 1, message: null };
  }

  const next = cloneLanes(lanes);
  const slot = pool[Math.floor(options.rng() * pool.length)];
  const original = next[slot.lane][slot.pos];
  next[slot.lane][slot.pos] = {
    ...original,
    profession: 'commuter',
    isVip: true,
    vipShiftSeconds: level.id >= 61 ? 5 : 6,
  };

  return {
    lanes: next,
    promoted: true,
    vipMissedStreak: 0,
    message: `站台警报！大人物微服视察（触发率 ${Math.round(chance * 100)}%）：上车前会乱改站牌，千万别落下了！`,
  };
}

/* -------------------------------------------------------------------------- */
/* Create                                                                     */
/* -------------------------------------------------------------------------- */

export function createGame(level: LevelConfig, options: CreateGameOptions = {}): GameResult {
  const holder = { rngState: (options.seed ?? Math.floor(Math.random() * 0xffffffff)) >>> 0 };
  const rng = options.rng ?? (() => nextRandom(holder));
  const comboMode = options.comboMode ?? 'chain';
  const events: GameEvent[] = [];

  let lanes = cloneLanes(level.lanes);
  let vipMissedStreak = options.vipMissedStreak ?? 0;

  if (options.promoteVip !== false) {
    const dropped = level.detourRule
      ? level.routeStops.filter((s) => !level.detourRule!.newRouteStops.includes(s))
      : [];
    const vip = maybePromoteVip(level, lanes, { rng, vipMissedStreak, dropStops: dropped });
    lanes = vip.lanes;
    vipMissedStreak = vip.vipMissedStreak;
    if (vip.message) events.push({ type: 'vipSpawned', message: vip.message });
  }

  const skipPhase0 = level.skipStopRule?.phases[0]?.skippedStops ?? [];

  const state: GameState = {
    level,
    status: 'playing',
    failReason: null,
    seats: [],
    lanes,
    surgePool: (level.surgePool ?? []).map(clonePassenger),
    surgeTriggerRemaining: level.surgeTriggerRemaining,
    routeStops: [...level.routeStops],
    skippedStops: [...skipPhase0],
    skipPhaseIdx: 0,
    activeStopIndex: 0,
    timeLeft: level.timerSeconds,
    maxSeats: options.maxSeats ?? BASE_SEATS,
    delivered: 0,
    combo: 0,
    maxCombo: 0,
    ticketsEarned: 0,
    stars: null,
    propsLeft: { ...level.props },
    frozenSteps: 0,
    nurseBufferUsed: false,
    doctorBufferUsed: false,
    detourTriggered: false,
    reviveUsed: false,
    lastBoardedLane: null,
    sameLaneStreak: 0,
    lastBoardedWasCourier: false,
    comboMode,
    rngState: holder.rngState,
    vipMissedStreak,
  };

  return { state, events };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function anyVipWaiting(state: GameState): boolean {
  return (
    state.lanes.some((col) => col.some((p) => p.isVip)) ||
    state.surgePool.some((p) => p.isVip)
  );
}

function shortestLaneIndex(lanes: Passenger[][]): number {
  let idx = 0;
  for (let i = 1; i < lanes.length; i++) {
    if (lanes[i].length < lanes[idx].length) idx = i;
  }
  return idx;
}

/** Refill the platform from the Peak-Surge waiting pool. Returns the number added. */
function replenishSurge(state: GameState): number {
  if (state.surgePool.length === 0) return 0;
  const totalWaiting = state.lanes.reduce((sum, col) => sum + col.length, 0);
  const triggerAt = state.surgeTriggerRemaining ?? 11;
  const hasEmptyLane = state.lanes.some((col) => col.length === 0);
  if (totalWaiting > triggerAt && !hasEmptyLane) return 0;

  const batchSize = Math.min(state.lanes.length, state.surgePool.length);
  const batch = state.surgePool.slice(0, batchSize);
  state.surgePool = state.surgePool.slice(batchSize).map(clonePassenger);
  for (const p of batch) {
    state.lanes[shortestLaneIndex(state.lanes)].push(clonePassenger(p));
  }
  return batchSize;
}

/** VIP destination swaps can break trio parity; rebalance one platform passenger. */
function rebalanceParity(state: GameState): void {
  const counts: Partial<Record<DestinationId, number>> = {};
  const count = (list: Passenger[]) => {
    for (const p of list) {
      if (p.role !== 'hogger' && p.destination) {
        counts[p.destination] = (counts[p.destination] ?? 0) + 1;
      }
    }
  };
  count(state.seats);
  state.lanes.forEach(count);
  count(state.surgePool);

  const overDest = (Object.keys(counts) as DestinationId[]).find((d) => (counts[d] ?? 0) % 3 === 1);
  const underDest = (Object.keys(counts) as DestinationId[]).find((d) => (counts[d] ?? 0) % 3 === 2);
  if (!overDest || !underDest) return;

  for (const col of state.lanes) {
    for (let idx = col.length - 1; idx >= 1; idx--) {
      const cand = col[idx];
      if (!cand.isVip && !cand.pairId && cand.role !== 'hogger' && cand.destination === overDest) {
        col[idx] = { ...cand, destination: underDest };
        return;
      }
    }
  }
}

/**
 * When a detour drops a stop, passengers bound for it can never alight once
 * routeStops is swapped — an unwinnable leftover. Retarget every still-present
 * passenger (seats / platform / surge pool) from a dropped stop to a newly
 * added stop, preserving trio counts. Must be called after routeStops is replaced.
 */
function retargetDroppedPassengers(state: GameState): void {
  const next = new Set(state.routeStops);
  const added = state.routeStops.filter((s) => !state.level.routeStops.includes(s));
  if (added.length === 0) return;
  const remap = (p: Passenger): Passenger => {
    if (!p.destination || next.has(p.destination)) return p;
    return { ...p, destination: added[0] };
  };
  state.seats = state.seats.map(remap);
  state.lanes = state.lanes.map((col) => col.map(remap));
  state.surgePool = state.surgePool.map(remap);
}

/** Advance the highlighted stop to the next one that still has passengers. */
function refreshActiveStop(state: GameState): void {
  const wants = (d: DestinationId) =>
    state.seats.some((p) => p.role !== 'hogger' && p.destination === d) ||
    state.lanes.some((col) => col.some((p) => p.destination === d)) ||
    state.surgePool.some((p) => p.destination === d);

  const idx = state.routeStops.findIndex((d) => !state.skippedStops.includes(d) && wants(d));
  if (idx >= 0) state.activeStopIndex = idx;
}

function fail(state: GameState, reason: string, events: GameEvent[]): void {
  if (state.status !== 'playing') return;
  const message = anyVipWaiting(state)
    ? `${reason}（重要人物未上车，大喊：「我还没有上车！」）`
    : reason;
  state.status = 'lost';
  state.failReason = message;
  events.push({ type: 'failed', reason: message });
}

function computeStars(state: GameState): number {
  if (state.level.starTimeThresholds && state.timeLeft !== null) {
    const [threeStar, twoStar] = state.level.starTimeThresholds;
    if (state.timeLeft < twoStar) return 1;
    if (state.timeLeft < threeStar) return 2;
    return 3;
  }
  return state.reviveUsed ? 2 : 3;
}

/* -------------------------------------------------------------------------- */
/* Alighting / chained matches                                                */
/* -------------------------------------------------------------------------- */

function resolveMatches(state: GameState, events: GameEvent[]): void {
  while (state.status === 'playing') {
    const match = findMatchableTrio(state.seats, state.routeStops, state.skippedStops);
    if (!match) break;

    const indexSet = new Set(match.indices);
    const seatsBefore = state.seats.slice();
    const matched = state.seats.filter((_, idx) => indexSet.has(idx));
    state.seats = state.seats.filter((_, idx) => !indexSet.has(idx));
    state.delivered += 3;
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    const professionTickets =
      matched.filter((p) => p.profession === 'delivery').length * 2 +
      matched.filter((p) => p.profession === 'elder').length * 3;
    const photographerSeconds = matched.filter((p) => p.profession === 'photographer').length;

    let timeAdded = 0;
    const bonus = state.level.matchTimeBonus;
    if (bonus) timeAdded += state.combo >= 2 ? bonus.comboSeconds : bonus.baseSeconds;
    timeAdded += photographerSeconds;

    state.ticketsEarned += professionTickets;
    if (timeAdded > 0 && state.timeLeft !== null) state.timeLeft += timeAdded;

    events.push({
      type: 'alighted',
      destination: match.destination,
      passengers: matched,
      seatIndices: [...match.indices],
      seatsBeforeAlight: seatsBefore,
      combo: state.combo,
      tickets: professionTickets,
      timeAdded,
      remainingTime: state.timeLeft,
    });

    if (professionTickets > 0) {
      events.push({
        type: 'bonus',
        kind: 'profession',
        message: `早高峰难得这么配合！额外 +${professionTickets} 票根`,
        tickets: professionTickets,
      });
    }

    // Peak-surge refill after seats free up.
    const added = replenishSurge(state);
    if (added > 0) events.push({ type: 'surgeArrived', count: added });

    // Temporary detour (Lv51+).
    const detour = state.level.detourRule;
    if (detour && !state.detourTriggered && state.delivered >= detour.triggerAtDelivered) {
      state.routeStops = [...detour.newRouteStops];
      retargetDroppedPassengers(state);
      state.detourTriggered = true;
      events.push({ type: 'detour', message: detour.message });
    }

    // Express skip-stop phase advance.
    const phases = state.level.skipStopRule?.phases;
    if (phases) {
      let bestIdx = state.skipPhaseIdx;
      for (let i = state.skipPhaseIdx + 1; i < phases.length; i++) {
        if (state.delivered >= phases[i].minDelivered) bestIdx = i;
      }
      if (bestIdx > state.skipPhaseIdx) {
        state.skipPhaseIdx = bestIdx;
        state.skippedStops = [...phases[bestIdx].skippedStops];
        events.push({
          type: 'skipPhase',
          message: phases[bestIdx].message,
          skipped: [...state.skippedStops],
        });
      }
    }

    refreshActiveStop(state);

    // Victory.
    if (state.delivered >= state.level.targetDelivered) {
      if (anyVipWaiting(state)) {
        fail(state, '人都送够了，可大人物还在站台干瞪眼呢！', events);
        return;
      }
      const stars = computeStars(state);
      const reward = 10 + stars * 5;
      state.stars = stars;
      state.ticketsEarned += reward;
      state.status = 'won';
      events.push({ type: 'victory', stars, tickets: reward });
      return;
    }
  }

  if (state.status === 'playing') checkBuffersAndDeadlock(state, events);
}

/**
 * Called when no trio can alight right now:
 * nurse / doctor emergency buffers, then the seat-deadlock loss check.
 */
function checkBuffersAndDeadlock(state: GameState, events: GameEvent[]): void {
  const used = getUsedSeats(state.seats);

  if (
    state.level.hasNurse &&
    !state.nurseBufferUsed &&
    state.seats.some((p) => p.profession === 'nurse') &&
    used >= 5
  ) {
    state.nurseBufferUsed = true;
    if (state.timeLeft !== null) state.timeLeft += 5;
    events.push({
      type: 'bonus',
      kind: 'nurse',
      message: '救护小姐姐急诊救场：停靠时间 +5 秒！',
      seconds: 5,
    });
  }

  if (
    !state.doctorBufferUsed &&
    state.seats.some((p) => p.profession === 'doctor') &&
    used >= 5
  ) {
    state.doctorBufferUsed = true;
    state.maxSeats = Math.min(8, state.maxSeats + 1);
    events.push({
      type: 'bonus',
      kind: 'doctor',
      message: '大家往里挤一挤照顾准妈妈：临时加座 +1！',
    });
  }

  if (getUsedSeats(state.seats) >= state.maxSeats) {
    fail(state, '车厢座位已满，彻底堵死！大喇叭喊破喉咙也凑不齐三人组了！', events);
  }
}

/* -------------------------------------------------------------------------- */
/* Boarding                                                                   */
/* -------------------------------------------------------------------------- */

function board(state: GameState, laneIdx: number): GameResult {
  if (state.status !== 'playing') return reject(state, '本趟已经收班了');

  const lane = state.lanes[laneIdx];
  if (!lane || lane.length === 0) return reject(state, '这排早就走空了，别点空气！');

  const first = lane[0];
  if ((first.frozenClicksLeft ?? 0) > 0) {
    return reject(state, '这位车票冻得梆硬，先叫隔壁排上车帮他捂热！');
  }

  const second = lane[1];
  const isPair = Boolean(
    first.pairId &&
      second?.pairId === first.pairId &&
      (second.frozenClicksLeft ?? 0) === 0
  );
  const boarding = isPair ? [first, second] : [first];
  const boardingCost = boarding.reduce((sum, p) => sum + getPassengerSeatCost(p), 0);
  const usedBefore = getUsedSeats(state.seats);

  if (usedBefore + boardingCost > state.maxSeats) {
    return reject(
      state,
      isPair
        ? '后面别挤了！小情侣手拉手死活不撒手，得留够 2 个空座！'
        : boardingCost === 2
          ? '那位背双肩大包的往里缩缩！占 2 个座，当前空位不够！'
          : '车厢早满了！往里走走——后面别往上挤了！'
    );
  }

  const s: GameState = {
    ...state,
    seats: state.seats.map(clonePassenger),
    lanes: cloneLanes(state.lanes),
    surgePool: state.surgePool.map(clonePassenger),
    propsLeft: { ...state.propsLeft },
    routeStops: [...state.routeStops],
    skippedStops: [...state.skippedStops],
  };
  const events: GameEvent[] = [];
  if (s.comboMode === 'chain') s.combo = 0;

  const boarded = boarding.map((p) => ({
    ...p,
    umbrellaHidden: false,
    frozenClicksLeft: undefined,
  }));
  s.lanes[laneIdx] = s.lanes[laneIdx].slice(boarded.length);
  // Keep same-destination passengers adjacent inside the carriage.
  for (const passenger of boarded) {
    if (passenger.role === 'hogger') {
      s.seats.push(passenger);
      continue;
    }
    let insertAt = -1;
    for (let i = s.seats.length - 1; i >= 0; i--) {
      const seat = s.seats[i];
      if (seat.role !== 'hogger' && seat.destination === passenger.destination) {
        insertAt = i + 1;
        break;
      }
    }
    if (insertAt >= 0) s.seats.splice(insertAt, 0, passenger);
    else s.seats.push(passenger);
  }

  // Reveal the new front passenger's destination if they were under an umbrella.
  if (s.lanes[laneIdx][0]?.umbrellaHidden) {
    s.lanes[laneIdx][0] = { ...s.lanes[laneIdx][0], umbrellaHidden: false };
  }

  // Frozen tickets thaw one click per boarding.
  let thawed = false;
  s.lanes = s.lanes.map((col) =>
    col.map((p) => {
      const left = p.frozenClicksLeft ?? 0;
      if (left > 0) {
        const nextLeft = left - 1;
        if (nextLeft <= 0) {
          thawed = true;
          return { ...p, frozenClicksLeft: undefined };
        }
        return { ...p, frozenClicksLeft: nextLeft };
      }
      return p;
    })
  );

  // Anti-softlock: never let every non-empty front be frozen.
  const nonEmpty = s.lanes.filter((c) => c.length > 0);
  if (nonEmpty.length > 0 && nonEmpty.every((c) => (c[0].frozenClicksLeft ?? 0) > 0)) {
    let bestLane = -1;
    let minVal = Number.MAX_SAFE_INTEGER;
    s.lanes.forEach((col, idx) => {
      if (col.length > 0 && (col[0].frozenClicksLeft ?? Number.MAX_SAFE_INTEGER) < minVal) {
        minVal = col[0].frozenClicksLeft ?? Number.MAX_SAFE_INTEGER;
        bestLane = idx;
      }
    });
    if (bestLane >= 0) {
      s.lanes[bestLane][0] = { ...s.lanes[bestLane][0], frozenClicksLeft: undefined };
      thawed = true;
    }
  }
  if (thawed) events.push({ type: 'thawed' });

  // Line cutters advance every few boardings unless frozen by the driver shout.
  if (s.frozenSteps > 0) {
    s.frozenSteps -= 1;
  } else {
    let movedLane = -1;
    s.lanes = s.lanes.map((col, lane) => {
      for (let i = 1; i < col.length; i++) {
        const p = col[i];
        if (p.role !== 'cutter') continue;
        const left = (p.cutterMovesLeft ?? 3) - 1;
        if (left <= 0) {
          const mover = { ...p, cutterMovesLeft: 3, umbrellaHidden: false };
          col[i] = col[i - 1];
          col[i - 1] = mover;
          movedLane = lane;
        } else {
          col[i] = { ...p, cutterMovesLeft: left };
        }
      }
      return col;
    });
    if (movedLane >= 0) events.push({ type: 'cutterMoved', lane: movedLane });
  }

  // Peak surge refill.
  const surgeAdded = replenishSurge(s);
  if (surgeAdded > 0) events.push({ type: 'surgeArrived', count: surgeAdded });

  // VIP destination parity guard.
  const boardedVip = boarded.find((p) => p.isVip && p.destination);
  if (boardedVip) rebalanceParity(s);

  // Inspector: +4s on boarding.
  const inspector = boarded.some((p) => p.profession === 'inspector');
  if (inspector && s.timeLeft !== null) s.timeLeft += 4;

  // Courier consecutive same-lane bonus.
  const newStreak = s.lastBoardedLane === laneIdx ? s.sameLaneStreak + 1 : 1;
  const courierOnBoard = boarded.some((p) => p.profession === 'courier');
  const involvesCourier =
    courierOnBoard || (s.lastBoardedLane === laneIdx && s.lastBoardedWasCourier);
  s.lastBoardedLane = laneIdx;
  s.sameLaneStreak = newStreak;
  s.lastBoardedWasCourier = courierOnBoard;

  if (s.level.hasCourier && newStreak >= 2 && involvesCourier && boarded.every((p) => p.role !== 'hogger')) {
    s.ticketsEarned += 5;
    if (s.timeLeft !== null) s.timeLeft += 2;
    events.push({
      type: 'bonus',
      kind: 'courier',
      message: '快递小哥一路风驰电掣连送！+5 票根 +2 秒',
      tickets: 5,
      seconds: 2,
    });
  }

  events.push({ type: 'boarded', lane: laneIdx, passengers: boarded, pair: isPair });

  if (boardedVip?.destination) {
    events.push({ type: 'vipBoarded', destination: boardedVip.destination });
  } else if (inspector) {
    events.push({
      type: 'bonus',
      kind: 'inspector',
      message: '调度督察拎大喇叭上车镇场！停靠时间 +4 秒',
      seconds: 4,
    });
  }

  resolveMatches(s, events);
  return { state: s, events };
}

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

function swapPassengers(state: GameState, from: SlotRef, to: SlotRef): GameResult {
  if (state.status !== 'playing') return reject(state, '本局已结束');
  if (state.propsLeft.swap <= 0) return reject(state, '【挤一挤】用光了，站台挤不动啦！');
  const a = state.lanes[from?.lane]?.[from?.pos];
  const b = state.lanes[to?.lane]?.[to?.pos];
  if (!a || !b) return reject(state, '请选择两位候车乘客');
  if (from.lane === to.lane && from.pos === to.pos) return reject(state, '请选择两位不同的乘客');

  const s: GameState = {
    ...state,
    lanes: cloneLanes(state.lanes),
    propsLeft: { ...state.propsLeft, swap: state.propsLeft.swap - 1 },
  };
  const pA = { ...s.lanes[from.lane][from.pos] };
  const pB = { ...s.lanes[to.lane][to.pos] };
  // A passenger moved into the front position shows their destination.
  if (to.pos === 0) pA.umbrellaHidden = false;
  if (from.pos === 0) pB.umbrellaHidden = false;

  s.lanes[from.lane][from.pos] = pB;
  s.lanes[to.lane][to.pos] = pA;

  return { state: s, events: [{ type: 'propUsed', prop: 'swap' }] };
}

function removeSeat(state: GameState, seatIndex: number): GameResult {
  if (state.status !== 'playing') return reject(state, '本趟已经收班了');
  if (state.propsLeft.remove <= 0) return reject(state, '【请下车】用光了，大叔嗓子喊哑了！');
  const target = state.seats[seatIndex];
  if (!target) return reject(state, '先点一位赖在车厢里的乘客！');

  const s: GameState = {
    ...state,
    seats: state.seats.filter((_, idx) => idx !== seatIndex).map(clonePassenger),
    lanes: cloneLanes(state.lanes),
    propsLeft: { ...state.propsLeft, remove: state.propsLeft.remove - 1 },
  };

  if (target.role !== 'hogger') {
    s.lanes[shortestLaneIndex(s.lanes)].push({ ...target, umbrellaHidden: false });
  }

  return { state: s, events: [{ type: 'propUsed', prop: 'remove' }] };
}

function shout(state: GameState): GameResult {
  if (state.status !== 'playing') return reject(state, '本趟已经收班了');
  if (state.propsLeft.shout <= 0) return reject(state, '【司机喊话】用光了，大喇叭没电啦！');
  const s: GameState = {
    ...state,
    frozenSteps: SHOUT_FREEZE_STEPS,
    propsLeft: { ...state.propsLeft, shout: state.propsLeft.shout - 1 },
  };
  return { state: s, events: [{ type: 'propUsed', prop: 'shout' }] };
}

function hint(state: GameState): GameResult {
  if (state.status !== 'playing') return reject(state, '本局已结束');
  if (state.propsLeft.hint <= 0) return reject(state, '【提示】道具已用完');

  const s: GameState = {
    ...state,
    lanes: state.lanes.map((col) =>
      col.map((p, idx) => (idx < 4 && p.umbrellaHidden ? { ...p, umbrellaHidden: false } : p))
    ),
    propsLeft: { ...state.propsLeft },
  };
  // Tutorial levels ship with 99 hints; don't burn those.
  if (s.propsLeft.hint < 50) s.propsLeft.hint -= 1;

  const recommendation = findBestHintMove(
    s.seats,
    s.lanes,
    s.routeStops,
    s.maxSeats,
    s.skippedStops
  );
  return { state: s, events: [{ type: 'propUsed', prop: 'hint', recommendation }] };
}

/* -------------------------------------------------------------------------- */
/* Tick: timer + VIP destination shifting                                     */
/* -------------------------------------------------------------------------- */

function tick(state: GameState, dt: number): GameResult {
  if (state.status !== 'playing' || dt <= 0) return { state, events: [] };
  const events: GameEvent[] = [];
  let s: GameState = state;

  if (s.timeLeft !== null) {
    const nextTime = s.timeLeft - dt;
    s = { ...s, timeLeft: nextTime };
    if (nextTime <= 0) {
      s.timeLeft = 0;
      fail(s, '「嘀——车门关闭！」早高峰到点准时发车，这趟没挤上去！', events);
      return { state: s, events };
    }
  }

  const vipWaiting = s.lanes.some((col) => col.some((p) => p.isVip));
  if (!vipWaiting) return { state: s, events };

  const shiftSeconds = s.level.id >= 61 ? 5 : 6;
  const lanes = cloneLanes(s.lanes);
  let shifted: DestinationId | null = null;

  for (let c = 0; c < lanes.length; c++) {
    for (let r = 0; r < lanes[c].length; r++) {
      const p = lanes[c][r];
      if (!p.isVip || !p.destination) continue;
      const curr = p.vipShiftSeconds ?? 6;
      if (curr > dt) {
        lanes[c][r] = { ...p, vipShiftSeconds: curr - dt };
        continue;
      }

      const eligible = s.routeStops.filter((stop) => {
        if (stop === p.destination) return false;
        if (!s.detourTriggered && s.level.detourRule) {
          return s.level.detourRule.newRouteStops.includes(stop);
        }
        return true;
      });

      const swappable = eligible.filter((stop) =>
        lanes.some((col) =>
          col.some(
            (cand, idx) =>
              idx >= 1 && !cand.isVip && cand.role !== 'hogger' && cand.destination === stop
          )
        )
      );
      const pool = swappable.length > 0 ? swappable : eligible;

      if (pool.length === 0) {
        lanes[c][r] = { ...p, vipShiftSeconds: shiftSeconds };
        continue;
      }

      const newDest = pool[Math.floor(nextRandom(s) * pool.length)];
      lanes[c][r] = { ...p, destination: newDest, vipShiftSeconds: shiftSeconds };
      shifted = newDest;

      // Swap an existing waiting passenger to the old destination to preserve trio parity.
      let swapped = false;
      for (let sc = 0; sc < lanes.length && !swapped; sc++) {
        for (let sr = lanes[sc].length - 1; sr >= 1; sr--) {
          const cand = lanes[sc][sr];
          if (!cand.isVip && cand.role !== 'hogger' && cand.destination === newDest) {
            lanes[sc][sr] = { ...cand, destination: p.destination };
            swapped = true;
            break;
          }
        }
      }
    }
  }

  s = { ...s, lanes };
  if (shifted) events.push({ type: 'vipShifted', destination: shifted });
  return { state: s, events };
}

/* -------------------------------------------------------------------------- */
/* Revive (rewarded ad)                                                       */
/* -------------------------------------------------------------------------- */

function pickReviveEvictIndex(state: GameState): number {
  // Always kick a hogger first so wasted deadweight disappears permanently.
  const hoggerIdx = state.seats.findIndex((p) => p.role === 'hogger');
  if (hoggerIdx >= 0) return hoggerIdx;

  // Otherwise return the least-matchable normal passenger back to the shortest lane.
  const skippedSet = new Set(state.skippedStops);
  const openSet = new Set(state.routeStops.filter((stop) => !skippedSet.has(stop)));
  let bestIdx = state.seats.length - 1;
  let lowestScore = Number.POSITIVE_INFINITY;

  for (let i = state.seats.length - 1; i >= 0; i--) {
    const p = state.seats[i];
    const sameCount = state.seats.filter(
      (x) => x.role !== 'hogger' && x.destination === p.destination
    ).length;
    const isOpen = p.destination !== null && openSet.has(p.destination) ? 10 : 0;
    const vipBonus = p.isVip ? 3 : 0;
    const score = sameCount + isOpen + vipBonus;
    if (score < lowestScore) {
      lowestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function revive(state: GameState, seconds: number): GameResult {
  if (state.status !== 'lost') return reject(state, '当前无需复活');

  const s: GameState = {
    ...state,
    status: 'playing',
    failReason: null,
    reviveUsed: true,
    combo: 0,
    timeLeft: state.timeLeft !== null ? Math.max(seconds, state.timeLeft + seconds) : null,
    seats: state.seats.map(clonePassenger),
    lanes: cloneLanes(state.lanes),
    surgePool: state.surgePool.map(clonePassenger),
    propsLeft: { ...state.propsLeft },
    routeStops: [...state.routeStops],
    skippedStops: [...state.skippedStops],
  };

  let clearedCount = 0;
  // Bonus kick: if a hogger is hogging a seat even on timeout, clear them immediately.
  const firstHogger = s.seats.findIndex((p) => p.role === 'hogger');
  if (firstHogger >= 0) {
    s.seats.splice(firstHogger, 1);
    clearedCount += 1;
  }

  // Ensure at least 2 free seat units AND at least one immediately boardable lane so
  // reviving from a seat-full deadlock never softlocks back into an unplayable carriage.
  const hasWaiting = s.lanes.some((col) => col.length > 0);
  while (s.seats.length > 0) {
    const freeUnits = s.maxSeats - getUsedSeats(s.seats);
    const canBoardAny = !hasWaiting || s.lanes.some((_, idx) => canBoardLane(s, idx));
    if (freeUnits >= 2 && (canBoardAny || clearedCount >= 2)) break;

    const evictIdx = pickReviveEvictIndex(s);
    const [removed] = s.seats.splice(evictIdx, 1);
    if (removed && removed.role !== 'hogger') {
      s.lanes[shortestLaneIndex(s.lanes)].push({ ...removed, umbrellaHidden: false });
    }
    clearedCount += 1;
  }

  const message =
    clearedCount > 0
      ? `站务大叔紧急疏通车厢！清出 ${clearedCount} 人并加时 +${seconds} 秒，快往上塞！`
      : `站务大叔吹哨延停！加时 +${seconds} 秒，抓紧调度！`;

  return { state: s, events: [{ type: 'revived', clearedCount, message }] };
}

/* -------------------------------------------------------------------------- */
/* Reduce                                                                     */
/* -------------------------------------------------------------------------- */

export function reduce(state: GameState, action: GameAction): GameResult {
  switch (action.type) {
    case 'board':
      return board(state, action.lane);
    case 'swap':
      return swapPassengers(state, action.from, action.to);
    case 'removeSeat':
      return removeSeat(state, action.seatIndex);
    case 'shout':
      return shout(state);
    case 'hint':
      return hint(state);
    case 'tick':
      return tick(state, action.dt);
    case 'revive':
      return revive(state, action.seconds ?? 15);
    default:
      return reject(state, '未知操作');
  }
}

/* -------------------------------------------------------------------------- */
/* Read-only helpers for the presentation layer                               */
/* -------------------------------------------------------------------------- */

/** Auto-clear sequence for the last 6 passengers (Lv3+). Returns null when unavailable. */
export function getAutoClearPlan(state: GameState): number[] | null {
  if (state.status !== 'playing' || state.level.id <= 2) return null;
  return findAutoClearSequence(
    state.seats,
    state.lanes,
    state.routeStops,
    state.maxSeats,
    state.skippedStops,
    state.surgePool.length
  );
}

/** Remaining passengers (seats + platform + surge pool). */
export function getRemainingCount(state: GameState): number {
  const waiting =
    state.lanes.reduce((sum, col) => sum + col.length, 0) + state.surgePool.length;
  return state.seats.length + waiting;
}

export function getVipWaitingCount(state: GameState): number {
  return (
    state.lanes.reduce((sum, col) => sum + col.filter((p) => p.isVip).length, 0) +
    state.surgePool.filter((p) => p.isVip).length
  );
}

/** Can the player board this lane right now? Useful for greying out UI. */
export function canBoardLane(state: GameState, laneIdx: number): boolean {
  const lane = state.lanes[laneIdx];
  if (!lane || lane.length === 0) return false;
  const first = lane[0];
  if ((first.frozenClicksLeft ?? 0) > 0) return false;
  const second = lane[1];
  const isPair = Boolean(
    first.pairId && second?.pairId === first.pairId && (second.frozenClicksLeft ?? 0) === 0
  );
  const cost = isPair
    ? getPassengerSeatCost(first) + getPassengerSeatCost(second)
    : getPassengerSeatCost(first);
  return getUsedSeats(state.seats) + cost <= state.maxSeats;
}
