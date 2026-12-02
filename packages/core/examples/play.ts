/**
 * Headless demo — plays a campaign level using the same hint solver the game ships.
 * No browser, no Cocos, no DOM: only the rules package.
 *
 *   node --import tsx packages/core/examples/play.ts 6
 *   node --import tsx packages/core/examples/play.ts 45
 */
import { createLevels } from '../src/data/levels';
import { findBestHintMove, getUsedSeats } from '../src/solver';
import { canBoardLane, createGame, reduce, type GameState } from '../src/engine';
import type { DestinationId } from '../src/types';

const levelId = Number(process.argv[2] ?? 6);
const levels = createLevels();
const level = levels.find((l) => l.id === levelId) ?? levels[5];

// Drop the timer so the demo always reaches an end; timers are covered by unit tests.
const demoLevel = { ...level, timerSeconds: null };

let { state } = createGame(demoLevel, { promoteVip: false, seed: levelId });
const log = (text: string) => console.log(text);

log(`▶ 第 ${levelId} 关 · ${level.name}`);
log(`  队列 ${state.lanes.length} 列 · 目标 ${state.level.targetDelivered} 人`);

function fallbackLane(s: GameState): number | null {
  const countDest = (d: DestinationId | null) =>
    s.seats.filter((p) => p.destination === d).length +
    s.lanes.flat().filter((p) => p.destination === d).length;

  const candidates = s.lanes
    .map((col, idx) => ({ col, idx }))
    .filter((x) => x.col.length > 0 && (x.col[0].frozenClicksLeft ?? 0) === 0);
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const aDest = a.col[0].destination;
    const bDest = b.col[0].destination;
    return countDest(bDest) % 3 - countDest(aDest) % 3;
  });
  return candidates[0].idx;
}

/** Two-ply safety: only move into a position that still has a safe follow-up. */
function existsSafeBoard(s: GameState): boolean {
  return s.lanes.some((_, lane) => {
    if (!canBoardLane(s, lane)) return false;
    return reduce(s, { type: 'board', lane }).state.status !== 'lost';
  });
}

function chooseSafeLane(s: GameState, preferred: number | null): number | null {
  const order = [
    ...(preferred !== null ? [preferred] : []),
    ...s.lanes.map((_, idx) => idx),
  ].filter((lane, idx, all) => all.indexOf(lane) === idx);

  for (const lane of order) {
    if (!canBoardLane(s, lane)) continue;
    const probe = reduce(s, { type: 'board', lane });
    if (probe.state.status === 'lost') continue;
    if (probe.state.status === 'won') return lane;
    if (existsSafeBoard(probe.state)) return lane;
  }
  return null;
}

/** Last resort: free a seat with 【请下车】, preferring the least useful passenger. */
function pickSeatToRemove(s: GameState): number | null {
  if (s.propsLeft.remove <= 0 || s.seats.length === 0) return null;
  const seats = s.seats;
  const hogger = seats.findIndex((x) => x.role === 'hogger');
  if (hogger >= 0) return hogger;
  let best = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  seats.forEach((seat, idx) => {
    const score = seats.filter((x) => x.destination === seat.destination).length;
    if (score < bestScore) {
      bestScore = score;
      best = idx;
    }
  });
  return best;
}

let steps = 0;
while (state.status === 'playing' && steps < 400) {
  steps += 1;
  const recommendation = findBestHintMove(
    state.seats,
    state.lanes,
    state.routeStops,
    state.maxSeats,
    state.skippedStops
  );

  let result;
  if (recommendation.type === 'remove' && state.propsLeft.remove > 0) {
    result = reduce(state, { type: 'removeSeat', seatIndex: recommendation.seatIndex ?? 0 });
  } else {
    const hintLane = recommendation.laneIndices?.[0];
    const preferred = hintLane !== undefined && state.lanes[hintLane]?.length ? hintLane : null;
    const lane = chooseSafeLane(state, preferred);
    if (lane === null) {
      const seat = pickSeatToRemove(state);
      if (seat === null) break;
      result = reduce(state, { type: 'removeSeat', seatIndex: seat });
    } else {
      result = reduce(state, { type: 'board', lane });
    }
  }

  state = result.state;
  for (const event of result.events) {
    if (event.type === 'alighted') {
      log(
        `  ✓ 到站 ${event.destination} ×3 · 连消 ${event.combo} · +${event.timeAdded}s` +
          ` · 已送达 ${state.delivered}/${state.level.targetDelivered}（座位 ${getUsedSeats(state.seats)}/${state.maxSeats}）`
      );
    } else if (event.type === 'rejected') {
      log(`  ✗ ${event.reason}`);
    } else if (event.type === 'bonus') {
      log(`  ★ ${event.message}`);
    }
  }
}

const status =
  state.status === 'won'
    ? `★ 通关！星级 ${state.stars} · 票根 +${state.ticketsEarned}`
    : state.status === 'lost'
      ? `✗ 失败：${state.failReason ?? '未知原因'}`
      : '✗ 演示机器人陷入僵局（这类关卡需要搭配【挤一挤】/【司机喊话】才能破局）';
log(status);
log(`  步数 ${steps}`);
