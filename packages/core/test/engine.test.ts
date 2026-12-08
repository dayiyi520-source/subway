import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { DestinationId, LevelConfig, Passenger } from '../src/types';
import { createLevels } from '../src/data/levels';
import { getPassengerSeatCost, getUsedSeats } from '../src/solver';
import {
  canBoardLane,
  createGame,
  getAutoClearPlan,
  reduce,
  type GameState,
} from '../src/engine';

let uid = 0;
function p(dest: DestinationId | null, extra: Partial<Passenger> = {}): Passenger {
  return {
    id: `t_${uid++}`,
    destination: dest,
    profession: 'commuter',
    role: 'normal',
    ...extra,
  };
}

function level(over: Partial<LevelConfig> = {}): LevelConfig {
  return {
    id: 6,
    name: 'test',
    stageLabel: 'test',
    subtitle: '',
    routeName: 'test',
    routeStops: ['park'],
    timerSeconds: null,
    targetDelivered: 3,
    lanes: [],
    props: { swap: 0, remove: 0, shout: 0, hint: 0 },
    hasCourier: false,
    hasNurse: false,
    hasTroublemakers: false,
    allowSimulatedAd: false,
    ...over,
  };
}

function board(state: GameState, lane: number) {
  return reduce(state, { type: 'board', lane });
}

function assertInvariants(state: GameState) {
  const used = getUsedSeats(state.seats);
  assert.ok(used <= state.maxSeats, `used ${used} > max ${state.maxSeats}`);
  const ids = [
    ...state.seats.map((x) => x.id),
    ...state.lanes.flat().map((x) => x.id),
    ...state.surgePool.map((x) => x.id),
  ];
  assert.equal(new Set(ids).size, ids.length, 'duplicated passenger ids');
  assert.ok(state.delivered <= state.level.targetDelivered, 'delivered over target');
  if (state.timeLeft !== null) assert.ok(state.timeLeft >= 0, 'negative timer');
}

test('boards three matching passengers and wins with 3 stars', () => {
  const lv = level({
    lanes: [[p('park'), p('park'), p('park')]],
    targetDelivered: 3,
  });
  let { state } = createGame(lv, { promoteVip: false });
  ({ state } = board(state, 0));
  ({ state } = board(state, 0));
  const third = board(state, 0);

  assert.equal(third.state.status, 'won');
  assert.equal(third.state.delivered, 3);
  assert.equal(third.state.stars, 3);
  assert.equal(third.state.ticketsEarned, 25); // 10 + 3*5
  assert.ok(third.events.some((e) => e.type === 'victory'));
});

test('hand-in-hand pupils board together and need 2 seats', () => {
  const pairA = p('beach', { pairId: 'x', profession: 'pupil' });
  const pairB = p('beach', { pairId: 'x', profession: 'pupil' });
  const lv = level({
    lanes: [[pairA, pairB, p('park'), p('park'), p('park')]],
    routeStops: ['beach', 'park'],
    targetDelivered: 6,
  });
  const start = createGame(lv, { promoteVip: false });
  const first = board(start.state, 0);
  assert.equal(first.state.seats.length, 2);
  assert.ok(first.events.find((e) => e.type === 'boarded' && e.pair));
});

test('backpack student costs 2 seats and is rejected when only 1 seat is free', () => {
  const lv = level({
    routeStops: ['park', 'beach', 'campus', 'nightmarket', 'techpark'],
    targetDelivered: 6,
    lanes: [
      [p('park')],
      [p('beach')],
      [p('campus')],
      [p('nightmarket')],
      [p('techpark')],
      [p('park', { profession: 'student', seatCost: 2 })],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  for (let lane = 0; lane < 5; lane++) ({ state } = board(state, lane));
  assert.equal(getUsedSeats(state.seats), 5);

  const rejected = board(state, 5);
  assert.ok(rejected.events.some((e) => e.type === 'rejected'));
  assert.equal(rejected.state.seats.length, 5);
  assert.equal(getPassengerSeatCost({ ...p('park'), seatCost: 2 }), 2);
});

test('frozen ticket thaws after another passenger boards', () => {
  const lv = level({
    routeStops: ['park', 'beach'],
    targetDelivered: 6,
    lanes: [
      [p('park', { frozenClicksLeft: 2 }), p('park'), p('park'), p('park')],
      [p('beach'), p('beach'), p('beach')],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  assert.equal(canBoardLane(state, 0), false);

  ({ state } = board(state, 1)); // thaw 2 -> 1
  assert.equal(state.lanes[0][0].frozenClicksLeft, 1);
  const second = board(state, 1); // thaw 1 -> 0
  assert.equal(second.state.lanes[0][0].frozenClicksLeft, undefined);
  assert.ok(second.events.some((e) => e.type === 'thawed'));
  assert.equal(canBoardLane(second.state, 0), true);
});

test('swap prop exchanges two passengers and consumes one charge', () => {
  const lv = level({
    routeStops: ['park', 'beach'],
    targetDelivered: 6,
    props: { swap: 1, remove: 0, shout: 0, hint: 0 },
    lanes: [[p('park'), p('beach')], [p('park'), p('park')]],
  });
  const { state } = createGame(lv, { promoteVip: false });
  const r = reduce(state, {
    type: 'swap',
    from: { lane: 0, pos: 1 },
    to: { lane: 0, pos: 0 },
  });
  assert.equal(r.state.lanes[0][0].destination, 'beach');
  assert.equal(r.state.lanes[0][1].destination, 'park');
  assert.equal(r.state.propsLeft.swap, 0);
});

test('filling all seats without a trio loses the level', () => {
  const lv = level({
    routeStops: ['park', 'beach', 'campus'],
    targetDelivered: 6,
    lanes: [[p('park')], [p('park')], [p('beach')], [p('beach')], [p('campus')], [p('campus')]],
  });
  let { state } = createGame(lv, { promoteVip: false });
  for (let lane = 0; lane < 6; lane++) ({ state } = board(state, lane));
  assert.equal(state.status, 'lost');
  assert.match(state.failReason ?? '', /座位已满/);
});

test('random VIP is guaranteed after more than 12 missed levels', () => {
  const lv = level({
    id: 16,
    vipEligible: true,
    routeStops: ['park', 'beach'],
    targetDelivered: 6,
    lanes: [[p('park'), p('park'), p('park')], [p('beach'), p('beach'), p('beach')]],
  });
  const { state } = createGame(lv, { vipMissedStreak: 13, seed: 42 });
  const vips = state.lanes.flat().filter((x) => x.isVip);
  assert.equal(vips.length, 1);
  assert.equal(state.vipMissedStreak, 0);
});

test('VIP changes destination on the platform and keeps trio parity', () => {
  const lv = level({
    id: 20,
    vipEligible: true,
    routeStops: ['park', 'beach'],
    targetDelivered: 6,
    timerSeconds: 60,
    lanes: [
      [p('park'), p('park', { isVip: true, vipShiftSeconds: 6 })],
      [p('beach'), p('beach'), p('beach')],
    ],
  });
  const start = createGame(lv, { promoteVip: false, seed: 7 });
  const r = reduce(start.state, { type: 'tick', dt: 7 });
  assert.ok(r.events.some((e) => e.type === 'vipShifted'));
  const vip = r.state.lanes.flat().find((x) => x.isVip)!;
  assert.notEqual(vip.destination, 'park');
});

test('skip-stop phases unlock a stop only after enough deliveries', () => {
  const lv = level({
    routeStops: ['park', 'beach'],
    targetDelivered: 6,
    skipStopRule: {
      phases: [
        { minDelivered: 0, skippedStops: ['park'], message: 'skip park' },
        { minDelivered: 3, skippedStops: [], message: 'open park' },
      ],
    },
    lanes: [[p('beach'), p('beach'), p('beach')], [p('park'), p('park'), p('park')]],
  });
  let { state } = createGame(lv, { promoteVip: false });
  for (let i = 0; i < 3; i++) ({ state } = board(state, 0));
  assert.equal(state.delivered, 3);
  assert.deepEqual(state.skippedStops, []);

  for (let i = 0; i < 3; i++) ({ state } = board(state, 1));
  assert.equal(state.delivered, 6);
  assert.equal(state.status, 'won');
});

test('auto clear plan exists for the last few passengers', () => {
  const lv = level({
    routeStops: ['park'],
    targetDelivered: 6,
    lanes: [[p('park')]],
  });
  const { state } = createGame(lv, { promoteVip: false });
  const withSeats: GameState = {
    ...state,
    seats: [p('park'), p('park')],
  };
  assert.deepEqual(getAutoClearPlan(withSeats), [0]);
});

test('all 120 campaign levels are structurally valid and survive random play', () => {
  const levels = createLevels();
  assert.equal(levels.length, 120);

  for (const lv of levels) {
    const destCount: Record<string, number> = {};
    const all = [...lv.lanes.flat(), ...(lv.surgePool ?? [])];
    for (const pass of all) {
      if (pass.role === 'hogger' || !pass.destination) continue;
      destCount[pass.destination] = (destCount[pass.destination] ?? 0) + 1;
    }
    for (const [dest, count] of Object.entries(destCount)) {
      assert.equal(count % 3, 0, `L${lv.id} ${dest} count ${count}`);
    }
    assert.equal(
      all.filter((x) => x.role !== 'hogger').length,
      lv.targetDelivered,
      `L${lv.id} target mismatch`
    );

    let { state } = createGame(lv, { promoteVip: false, seed: lv.id });
    for (let step = 0; step < 400; step++) {
      if (state.status !== 'playing') break;
      const candidates = state.lanes
        .map((col, idx) => (col.length > 0 && canBoardLane(state, idx) ? idx : -1))
        .filter((idx) => idx >= 0);
      if (candidates.length === 0) {
        ({ state } = reduce(state, { type: 'tick', dt: 1 }));
        continue;
      }
      const lane = candidates[step % candidates.length];
      ({ state } = board(state, lane));
      assertInvariants(state);
    }
  }
});

test('nurse gives +5 seconds but no extra seat', () => {
  const lv = level({
    timerSeconds: 60,
    hasNurse: true,
    routeStops: ['park', 'beach', 'campus', 'nightmarket', 'techpark'],
    targetDelivered: 18,
    lanes: [
      [p('park')],
      [p('beach')],
      [p('campus')],
      [p('nightmarket', { profession: 'nurse' })],
      [p('techpark')],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  for (let lane = 0; lane < 5; lane++) ({ state } = board(state, lane));
  assert.equal(state.maxSeats, 6);
  assert.ok(state.timeLeft !== null && Math.abs(state.timeLeft - 65) < 0.001);
});

test('pregnant passenger adds one temporary seat and no time', () => {
  const lv = level({
    timerSeconds: 60,
    routeStops: ['park', 'beach', 'campus', 'nightmarket', 'techpark'],
    targetDelivered: 18,
    lanes: [
      [p('park')],
      [p('beach')],
      [p('campus')],
      [p('nightmarket', { profession: 'doctor' })],
      [p('techpark')],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  for (let lane = 0; lane < 5; lane++) ({ state } = board(state, lane));
  assert.equal(state.maxSeats, 7);
  assert.ok(state.timeLeft !== null && Math.abs(state.timeLeft - 60) < 0.001);
});

test('revive from seat-full deadlock unclogs seats, preserves parity, and allows immediate boarding', () => {
  const lv = level({
    id: 10,
    timerSeconds: 60,
    routeStops: ['park', 'beach', 'campus'],
    targetDelivered: 9,
    lanes: [
      [p('park'), p('park')],
      [p('park')],
      [p('beach'), p('beach')],
      [p('beach')],
      [p('campus'), p('campus')],
      [p('campus')],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  // Fill all 6 seats without forming a trio: 2 park, 2 beach, 2 campus -> deadlock
  ({ state } = board(state, 0));
  ({ state } = board(state, 0));
  ({ state } = board(state, 2));
  ({ state } = board(state, 2));
  ({ state } = board(state, 4));
  ({ state } = board(state, 4));
  assert.equal(state.status, 'lost');

  const revived = reduce(state, { type: 'revive', seconds: 15 });
  assert.equal(revived.state.status, 'playing');
  assert.equal(revived.state.reviveUsed, true);
  assert.ok(revived.state.maxSeats - getUsedSeats(revived.state.seats) >= 2);
  assert.ok(revived.events.some((e) => e.type === 'revived' && e.clearedCount >= 2));
  assert.ok(revived.state.timeLeft !== null && revived.state.timeLeft >= 75);

  // Returned passengers preserve trio parity (9 total across seats + lanes)
  const totalWaitingAndSeated =
    revived.state.seats.length + revived.state.lanes.flat().length;
  assert.equal(totalWaitingAndSeated, 9);

  // Immediately playable
  const boardableLane = revived.state.lanes.findIndex((_, idx) => canBoardLane(revived.state, idx));
  assert.ok(boardableLane >= 0);
  const next = board(revived.state, boardableLane);
  assert.ok(!next.events.some((e) => e.type === 'rejected'));
});

test('revive kicks all seat hoggers permanently, clears at least 3 free seats, and adds 25 seconds', () => {
  const pairA = p('park', { pairId: 'p1', profession: 'pupil' });
  const pairB = p('park', { pairId: 'p1', profession: 'pupil' });
  const lv = level({
    id: 12,
    timerSeconds: 60,
    routeStops: ['park', 'beach', 'campus'],
    targetDelivered: 9,
    lanes: [
      [p(null, { role: 'hogger' }), pairA, pairB],
      [p(null, { role: 'hogger' })],
      [p('beach')],
      [p('beach')],
      [p('campus')],
      [p('campus')],
    ],
  });
  let { state } = createGame(lv, { promoteVip: false });
  ({ state } = board(state, 0)); // hogger 1 boards
  ({ state } = board(state, 1)); // hogger 2 boards
  ({ state } = board(state, 2));
  ({ state } = board(state, 3));
  ({ state } = board(state, 4));
  ({ state } = board(state, 5));
  assert.equal(state.status, 'lost');

  const prevTime = state.timeLeft ?? 0;
  const revived = reduce(state, { type: 'revive' });
  assert.equal(revived.state.status, 'playing');
  assert.ok(!revived.state.seats.some((x) => x.role === 'hogger'));
  assert.ok(revived.state.maxSeats - getUsedSeats(revived.state.seats) >= 3);
  assert.equal(revived.state.timeLeft, Math.max(25, prevTime + 25));
  // Hand-in-hand pair on lane 0 can now board immediately
  assert.equal(canBoardLane(revived.state, 0), true);
});

test('Lv1-15 fast onboarding and front-loaded mechanics curve match spec', () => {
  const levels = createLevels();
  const byId = (id: number) => levels.find((l) => l.id === id)!;

  assert.equal(byId(1).timerSeconds, null);
  assert.equal(byId(1).targetDelivered, 6);
  assert.equal(byId(2).timerSeconds, null);
  assert.equal(byId(2).targetDelivered, 9);

  assert.equal(byId(3).timerSeconds, 75);
  assert.ok(byId(3).props.swap >= 1);
  assert.ok(byId(5).lanes.flat().some((x) => x.seatCost === 2));

  assert.equal(byId(6).timerSeconds, 60);
  assert.deepEqual(byId(6).matchTimeBonus, { baseSeconds: 2, comboSeconds: 3 });

  assert.ok(byId(7).lanes.flat().some((x) => x.role === 'cutter'));
  assert.ok(byId(7).props.shout >= 1);

  assert.ok(byId(9).lanes.flat().some((x) => Boolean(x.pairId)));
  assert.ok(byId(10).lanes.flat().some((x) => Boolean(x.pairId)));

  assert.ok(byId(12).lanes.flat().some((x) => x.role === 'hogger'));
  assert.ok(byId(12).props.remove >= 2);

  assert.ok(byId(15).lanes.flat().some((x) => Boolean(x.umbrellaHidden)));
  assert.equal(byId(15).vipEligible, true);
});

