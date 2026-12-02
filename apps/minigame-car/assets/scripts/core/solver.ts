/* AUTO-GENERATED from packages/core/src — do not edit here. */
import { DestinationId, HintRecommendation, Passenger } from './types';

export function getPassengerSeatCost(p: Passenger): 1 | 2 {
  return p.seatCost === 2 ? 2 : 1;
}

export function getUsedSeats(seats: Passenger[]): number {
  return seats.reduce((sum, p) => sum + getPassengerSeatCost(p), 0);
}

/**
 * Finds if there is a valid trio of matching destinations in the bus that is reachable on routeStops
 * and NOT currently skipped by Express Skip-Stop rules.
 */
export function findMatchableTrio(
  busSeats: Passenger[],
  routeStops: DestinationId[],
  skippedStops: DestinationId[] = []
): { destination: DestinationId; indices: number[] } | null {
  const skippedSet = new Set(skippedStops);
  for (const stop of routeStops) {
    if (skippedSet.has(stop)) continue;
    const indices: number[] = [];
    busSeats.forEach((p, idx) => {
      if (p.role !== 'hogger' && p.destination === stop) {
        indices.push(idx);
      }
    });
    if (indices.length >= 3) {
      return { destination: stop, indices: indices.slice(0, 3) };
    }
  }
  return null;
}

interface SeatToken {
  dest: DestinationId | null;
  cost: number;
}

function getSeatTokensCost(tokens: SeatToken[]): number {
  return tokens.reduce((sum, t) => sum + t.cost, 0);
}

/**
 * Lightweight bounded BFS lookahead solver to recommend a smart move for the Hint prop.
 * Understands 2-seat backpack students and hand-in-hand paired pupils.
 */
export function findBestHintMove(
  busSeats: Passenger[],
  lanes: Passenger[][],
  routeStops: DestinationId[],
  maxCapacity: number,
  skippedStops: DestinationId[] = []
): HintRecommendation {
  const skippedSet = new Set(skippedStops);
  const openStops = routeStops.filter((s) => !skippedSet.has(s));

  // 1. If there is a hogger sitting on the bus occupying crucial space (>= 4 used seats), recommend Remove
  const hoggerIdx = busSeats.findIndex((p) => p.role === 'hogger');
  if (hoggerIdx !== -1 && getUsedSeats(busSeats) >= 4) {
    return {
      type: 'remove',
      seatIndex: hoggerIdx,
      message: '建议先对车上的【赖座者】使用【请下车】，腾出宝贵座位！',
    };
  }

  // 2. Bounded BFS up to depth 5 to reach any open-stop trio match without overflowing maxCapacity
  interface SearchNode {
    seats: SeatToken[];
    laneOffsets: number[];
    moves: number[];
  }

  const startNode: SearchNode = {
    seats: busSeats.map((p) => ({
      dest: p.role === 'hogger' ? null : p.destination,
      cost: getPassengerSeatCost(p),
    })),
    laneOffsets: lanes.map(() => 0),
    moves: [],
  };

  const queue: SearchNode[] = [startNode];
  const visited = new Set<string>();
  const maxDepth = 5;

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.moves.length >= maxDepth) continue;

    const currUsed = getSeatTokensCost(curr.seats);

    for (let l = 0; l < lanes.length; l++) {
      const offset = curr.laneOffsets[l];
      if (offset >= lanes[l].length) continue;

      const candidate = lanes[l][offset];
      // Respect frozen ticket lock
      if ((candidate.frozenClicksLeft ?? 0) > curr.moves.length) continue;

      const partner = lanes[l][offset + 1];
      const isPair = Boolean(
        candidate.pairId &&
          partner?.pairId === candidate.pairId &&
          (partner.frozenClicksLeft ?? 0) <= curr.moves.length
      );
      const addedPassengers = isPair ? [candidate, partner] : [candidate];
      const addedCost = addedPassengers.reduce((s, p) => s + getPassengerSeatCost(p), 0);

      if (currUsed + addedCost > maxCapacity) continue;

      const nextSeats: SeatToken[] = [
        ...curr.seats,
        ...addedPassengers.map((p) => ({
          dest: p.role === 'hogger' ? null : p.destination,
          cost: getPassengerSeatCost(p),
        })),
      ];
      const nextOffsets = [...curr.laneOffsets];
      nextOffsets[l] = offset + addedPassengers.length;
      const nextMoves = [...curr.moves, l];

      let matchedDest: DestinationId | null = null;
      for (const stop of openStops) {
        const count = nextSeats.filter((t) => t.dest === stop).length;
        if (count >= 3) {
          matchedDest = stop;
          break;
        }
      }

      if (matchedDest) {
        return {
          type: 'board',
          laneIndices: nextMoves,
          message:
            nextMoves.length === 1
              ? `点击第 ${nextMoves[0] + 1} 列队首，立刻凑齐三人下车！`
              : `按顺序点击第 ${nextMoves.map((idx) => idx + 1).join(' → ')} 列队首即可凑齐下车！`,
        };
      }

      if (getSeatTokensCost(nextSeats) < maxCapacity) {
        const key = `${nextOffsets.join(',')}|${nextSeats.map((s) => `${s.dest}:${s.cost}`).join(',')}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            seats: nextSeats,
            laneOffsets: nextOffsets,
            moves: nextMoves,
          });
        }
      }
    }
  }

  // 3. Fallback guidance
  const hasCutter = lanes.some((l) => l.some((p) => p.role === 'cutter'));
  if (hasCutter) {
    return {
      type: 'shout',
      message: '场上存在插队者或阻塞，可考虑使用【司机喊话】或【挤一挤】调整队形！',
    };
  }

  const usedNow = getUsedSeats(busSeats);
  const clickableOpenLane = lanes.findIndex((l) => {
    if (l.length === 0 || (l[0].frozenClicksLeft ?? 0) > 0) return false;
    const isPair = Boolean(
      l[0].pairId && l[1]?.pairId === l[0].pairId && (l[1].frozenClicksLeft ?? 0) === 0
    );
    const cost = getPassengerSeatCost(l[0]) + (isPair ? getPassengerSeatCost(l[1]) : 0);
    return (
      usedNow + cost <= maxCapacity &&
      l[0].destination !== null &&
      !skippedSet.has(l[0].destination)
    );
  });
  const firstUnfrozenLane = lanes.findIndex((l) => {
    if (l.length === 0 || (l[0].frozenClicksLeft ?? 0) > 0) return false;
    const isPair = Boolean(
      l[0].pairId && l[1]?.pairId === l[0].pairId && (l[1].frozenClicksLeft ?? 0) === 0
    );
    const cost = getPassengerSeatCost(l[0]) + (isPair ? getPassengerSeatCost(l[1]) : 0);
    return usedNow + cost <= maxCapacity;
  });

  if (usedNow >= maxCapacity - 1) {
    return {
      type: 'swap',
      message: '车厢空位紧张，建议使用【挤一挤】或【请下车】调整队列与座位！',
    };
  }

  const pick = clickableOpenLane >= 0 ? clickableOpenLane : firstUnfrozenLane;
  return {
    type: 'board',
    laneIndices: pick >= 0 ? [pick] : [],
    message:
      pick >= 0
        ? `优先让第 ${pick + 1} 列队首上车推进队列。`
        : '继续观察队首乘客占位数与快车停靠状态。',
  };
}

/**
 * Checks if the total remaining active passengers (already on train + waiting in lanes) is <= 6
 * and can all board, match trios, and exit cleanly without leaving anyone behind or deadlocking.
 */
export function findAutoClearSequence(
  busSeats: Passenger[],
  lanes: Passenger[][],
  routeStops: DestinationId[],
  maxCapacity: number,
  skippedStops: DestinationId[] = [],
  surgeRemaining: number = 0
): number[] | null {
  if (surgeRemaining > 0 || skippedStops.length > 0) return null;

  const totalWaiting = lanes.reduce((sum, col) => sum + col.length, 0);
  const totalActivePassengers = busSeats.length + totalWaiting;
  if (totalWaiting === 0 || totalActivePassengers > 6) return null;

  const hasSeatBlocker = busSeats.some((p) => p.role === 'hogger');
  const hasLaneBlocker = lanes.some((col) =>
    col.some(
      (p) =>
        p.role === 'hogger' ||
        p.role === 'cutter' ||
        p.umbrellaHidden ||
        (p.frozenClicksLeft ?? 0) > 0
    )
  );
  if (hasSeatBlocker || hasLaneBlocker) return null;

  interface AutoNode {
    seats: SeatToken[];
    offsets: number[];
    moves: number[];
  }

  const startSeats: SeatToken[] = busSeats.map((p) => ({
    dest: p.role === 'hogger' ? null : p.destination,
    cost: getPassengerSeatCost(p),
  }));
  const startOffsets = lanes.map(() => 0);
  const visited = new Set<string>();

  function dfs(node: AutoNode): number[] | null {
    let allEmpty = true;
    for (let i = 0; i < lanes.length; i++) {
      if (node.offsets[i] < lanes[i].length) {
        allEmpty = false;
        break;
      }
    }
    if (allEmpty) {
      return node.seats.length === 0 ? node.moves : null;
    }

    const key = `${node.offsets.join(',')}|${node.seats.map((s) => `${s.dest}:${s.cost}`).join(',')}`;
    if (visited.has(key)) return null;
    visited.add(key);

    const currUsed = getSeatTokensCost(node.seats);

    for (let l = 0; l < lanes.length; l++) {
      const off = node.offsets[l];
      if (off >= lanes[l].length) continue;

      const cand = lanes[l][off];
      const partner = lanes[l][off + 1];
      const isPair = Boolean(cand.pairId && partner?.pairId === cand.pairId);
      const boardingGroup = isPair ? [cand, partner] : [cand];
      const boardingCost = boardingGroup.reduce((s, p) => s + getPassengerSeatCost(p), 0);

      if (currUsed + boardingCost > maxCapacity) continue;

      let nextSeats: SeatToken[] = [
        ...node.seats,
        ...boardingGroup.map((p) => ({
          dest: p.destination,
          cost: getPassengerSeatCost(p),
        })),
      ];

      let changed = true;
      while (changed) {
        changed = false;
        for (const stop of routeStops) {
          const idxs: number[] = [];
          nextSeats.forEach((t, i) => {
            if (t.dest === stop) idxs.push(i);
          });
          if (idxs.length >= 3) {
            const removeSet = new Set(idxs.slice(0, 3));
            nextSeats = nextSeats.filter((_, i) => !removeSet.has(i));
            changed = true;
            break;
          }
        }
      }

      const nextOffsets = [...node.offsets];
      nextOffsets[l] = off + boardingGroup.length;
      const stillMore = nextOffsets.some((o, i) => o < lanes[i].length);
      if (stillMore && getSeatTokensCost(nextSeats) >= maxCapacity) continue;

      const res = dfs({
        seats: nextSeats,
        offsets: nextOffsets,
        moves: [...node.moves, l],
      });
      if (res) return res;
    }

    return null;
  }

  return dfs({ seats: startSeats, offsets: startOffsets, moves: [] });
}
