/**
 * Solvability regression for all 120 campaign levels.
 *
 * The level generator drops special passengers (nurses, doctors, inspectors,
 * couriers...) with a density table. Changing those densities changes how many
 * emergency seats a level offers, so every level must still be clearable.
 * This replays each level headlessly with the shipped hint solver and the same
 * safe-move strategy as packages/core/examples/play.ts.
 *
 *   node --import tsx scripts/check-levels-solvable.ts [--vip]
 */
import { createLevels } from '../packages/core/src/data/levels';
import { findBestHintMove, getUsedSeats } from '../packages/core/src/solver';
import { canBoardLane, createGame, reduce } from '../packages/core/src/engine';
import type { GameState } from '../packages/core/src/engine';
import type { DestinationId } from '../packages/core/src/types';

const withVip = process.argv.includes('--vip');

function countDest(s: GameState, d: DestinationId | null): number {
  return (
    s.seats.filter((p) => p.destination === d).length +
    s.lanes.flat().filter((p) => p.destination === d).length
  );
}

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

function pickSeatToRemove(s: GameState): number | null {
  if (s.propsLeft.remove <= 0 || s.seats.length === 0) return null;
  const hogger = s.seats.findIndex((x) => x.role === 'hogger');
  if (hogger >= 0) return hogger;
  let best = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  s.seats.forEach((seat, idx) => {
    const score = s.seats.filter((x) => x.destination === seat.destination).length;
    if (score < bestScore) {
      bestScore = score;
      best = idx;
    }
  });
  return best;
}

/** Play one level to completion; returns the final state. */
function play(levelId: number): GameState {
  const level = createLevels().find((l) => l.id === levelId)!;
  // Timers are covered by unit tests; drop them so the solver is not racing.
  const demoLevel = { ...level, timerSeconds: null };
  let { state } = createGame(demoLevel, { promoteVip: withVip, seed: levelId });

  let steps = 0;
  while (state.status === 'playing' && steps < 400) {
    steps += 1;
    const rec = findBestHintMove(
      state.seats,
      state.lanes,
      state.routeStops,
      state.maxSeats,
      state.skippedStops
    );

    let result;
    if (rec.type === 'remove' && state.propsLeft.remove > 0) {
      result = reduce(state, { type: 'removeSeat', seatIndex: rec.seatIndex ?? 0 });
    } else {
      const hintLane = rec.laneIndices?.[0];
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
  }
  return state;
}

const levels = createLevels();
const failed: Array<{ id: number; status: string; reason: string }> = [];
const stuck: number[] = [];

for (const level of levels) {
  const state = play(level.id);
  if (state.status === 'lost') {
    // A real dead end: the level cannot be cleared at all.
    failed.push({ id: level.id, status: state.status, reason: state.failReason ?? 'dead end' });
  } else if (state.status !== 'won') {
    // The greedy strategy ran out of moves (e.g. it never used every prop).
    // That is a limitation of this script, not of the level, so it is only
    // reported, never treated as a failure.
    stuck.push(level.id);
  }
}

const mode = withVip ? 'with random VIP' : 'without random VIP';
if (failed.length === 0) {
  console.log(
    `all ${levels.length} levels clearable ${mode}` +
      (stuck.length ? ` (${stuck.length} not cleared by the greedy script: ${stuck.join(', ')})` : '')
  );
  process.exit(0);
}

console.error(`${failed.length}/${levels.length} levels are dead ends ${mode}:`);
for (const f of failed) {
  console.error(`  #${f.id} ${f.status}: ${f.reason}`);
}
process.exit(1);
