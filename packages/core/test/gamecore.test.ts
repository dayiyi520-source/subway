import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTrioElimination,
  createLoveyDoveyCouple,
  createPassengerModel,
  createSeatHogger,
  createSunglassesKid,
  createThermosUncle,
  dequeueFrontFromLanes,
  enqueueToShortestLane,
  enrichLanesWithSubclasses,
  evaluateTrioElimination,
  GameCore,
  getPassengerSeatUnits,
  getSeatedCapacityUsed,
  isPairedHandInHand,
  isPassengerFrozen,
  isSeatCapacityDeadlocked,
  LoveyDoveyCouplePassenger,
  PlatformBridge,
  QueueManager,
  resolveFrontBoardingGroup,
  SeatHoggerPassenger,
  SoundEffectName,
  stepCuttersForward,
  SunglassesKidPassenger,
  swapPassengersInQueues,
  thawFrozenQueueTickets,
  ThermosUnclePassenger,
  VoiceTriggerManager,
} from '../../../apps/web/src/core/GameCore';
import {
  CanvasLayoutSystem,
  ComboEffectOverlay,
  STAGE_ZONE_PERCENTS,
  VoiceBubbleComponent,
} from '../../../apps/web/src/canvas/CanvasApp';
import {
  ALL_PIXEL_ICON_IDS,
  drawPixelDecorPreview,
  drawPixelIcon,
} from '../../../apps/web/src/canvas/CanvasIcons';
import { drawNeonPixelHalo } from '../../../apps/web/src/canvas/CanvasPrimitives';
import { drawPixelTrainSidePreview } from '../../../apps/web/src/canvas/CanvasSprites';
import { HitRegionRegistry } from '../../../apps/web/src/canvas/HitRegionRegistry';
import type { StageVoiceAnchors } from '../../../apps/web/src/canvas/screens/GameStageRenderer';
import { WeChatPlatformAdapter } from '../../../apps/web/src/platform/PlatformAdapter';
import { TRAIN_DECORATION_LIST, TRAIN_MODEL_LIST } from '../src/data/cosmetics';
import { generateMorningRushBattleReport } from '../src/data/dialects';
import type {
  BannerAdPlacement,
  BroadcastDialect,
  InterstitialAdPlacement,
  RewardedAdPlacement,
  SaveData,
  ShareReportPayload,
} from '../src/types';

function createMockBridge() {
  const storage = new Map<string, string>();
  const sounds: SoundEffectName[] = [];
  const spoken: Array<{ text: string; dialect: BroadcastDialect }> = [];
  let muted = false;

  const bridge: PlatformBridge = {
    loadData: (k) => storage.get(k) ?? null,
    saveData: (k, v) => {
      storage.set(k, v);
    },
    playSound: (name) => {
      sounds.push(name);
    },
    setMuted: (m) => {
      muted = m;
    },
    speakLine: (text, dialect) => {
      spoken.push({ text, dialect });
    },
    syncCloudScore: (_save: SaveData) => {},
    vibrate: () => {},
  };

  return { bridge, storage, sounds, spoken, isMuted: () => muted };
}

test('GameCore boots cleanly without DOM and navigates screens', () => {
  const { bridge } = createMockBridge();
  const core = new GameCore(bridge);
  assert.equal(core.screen, 'TITLE_MENU');

  core.openShop();
  assert.equal(core.screen, 'SHOP');

  core.openTitleMenu();
  assert.equal(core.screen, 'TITLE_MENU');
});

test('GameCore plays campaign level 1 through arrival -> trio ejection -> victory', () => {
  const { bridge, sounds } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(1);
  assert.equal(core.screen, 'PLAYING');
  assert.equal(core.trainPhase, 'arriving');

  // Advance train arrival (0.55s)
  for (let i = 0; i < 8; i++) core.tick(0.1);
  assert.equal(core.trainPhase, 'docked');

  // Board passengers across available lanes until a trio matches
  let safety = 0;
  while (core.screen === 'PLAYING' && safety < 50) {
    safety++;
    if (core.trainPhase === 'departing') {
      core.tick(0.1);
      continue;
    }
    if (core.doorOpen) {
      core.tick(0.1);
      continue;
    }
    const playableIdx = core.lanes.findIndex((col) => core.canBoardLane(core.lanes.indexOf(col)));
    if (playableIdx >= 0) {
      core.boardFromLane(playableIdx);
    }
    core.tick(0.1);
  }

  assert.equal(core.screen, 'VICTORY');
  assert.ok(sounds.includes('arrive'));
  assert.ok(sounds.includes('alight'));
  assert.ok(sounds.includes('depart'));
  assert.ok(sounds.includes('victory'));
  assert.ok(core.save.unlockedLevel >= 2);
});

test('GameCore cycles dialects and toggles shop purchases cleanly', () => {
  const { bridge, spoken } = createMockBridge();
  const core = new GameCore(bridge);
  assert.equal(core.save.dialect, 'mandarin');

  core.cycleDialect();
  assert.equal(core.save.dialect, 'cantonese');
  assert.ok(spoken.length >= 1);

  const startTickets = core.save.tickets;
  assert.equal(core.buyProp('swap', 15, '挤一挤'), true);
  assert.equal(core.save.tickets, startTickets - 15);
  assert.equal(core.save.ownedProps?.swap, 1);

  core.dailyCheckIn();
  assert.equal(core.getDailyTaskSnapshot().state.checkedInToday, true);
  assert.equal(core.save.tickets, startTickets - 15 + 30);
});

test('Passenger Object Model enforces seat costs, frozen state, and hogger null destination', () => {
  const commuter = createPassengerModel('p1', 'park');
  const backpack = createPassengerModel('p2', 'campus', { profession: 'student', seatCost: 2 });
  const hogger = createPassengerModel('p3', 'beach', { role: 'hogger' });
  const frozen = createPassengerModel('p4', 'park', { frozenClicksLeft: 2 });
  const c1 = createPassengerModel('c1', 'beach', { profession: 'pupil', pairId: 'pair-a' });
  const c2 = createPassengerModel('c2', 'beach', { profession: 'pupil', pairId: 'pair-a' });

  assert.equal(getPassengerSeatUnits(commuter), 1);
  assert.equal(getPassengerSeatUnits(backpack), 2);
  assert.equal(hogger.destination, null);
  assert.equal(isPassengerFrozen(frozen), true);
  assert.equal(isPairedHandInHand(c1, c2), true);
  assert.equal(getSeatedCapacityUsed([commuter, backpack]), 3);
});

test('Queue Management Logic handles pairs, umbrella reveal, swap, shortest enqueue, thaw, and cutters', () => {
  const p1 = createPassengerModel('q1', 'park', { profession: 'pupil', pairId: 'ab' });
  const p2 = createPassengerModel('q2', 'beach', { profession: 'pupil', pairId: 'ab' });
  const p3 = createPassengerModel('q3', 'campus', { umbrellaHidden: true });
  const p4 = createPassengerModel('q4', 'nightmarket', { frozenClicksLeft: 1 });
  const p5 = createPassengerModel('q5', 'techpark', { role: 'cutter', cutterMovesLeft: 1 });

  // Hand-in-hand pair group
  const group = resolveFrontBoardingGroup([p1, p2, p3]);
  assert.ok(group);
  assert.equal(group.isPair, true);
  assert.equal(group.passengers.length, 2);
  assert.equal(group.seatCost, 2);

  // Dequeue front pair reveals umbrella on new front
  const deq = dequeueFrontFromLanes([[p1, p2, p3], [p4, p5]], 0, 2);
  assert.equal(deq.revealedUmbrella, true);
  assert.equal(deq.lanes[0][0].umbrellaHidden, false);

  // Enqueue onto shortest lane
  const extra = createPassengerModel('ex', 'park', { umbrellaHidden: true });
  const enq = enqueueToShortestLane(deq.lanes, extra);
  assert.equal(enq.targetLaneIdx, 0);
  assert.equal(enq.lanes[0][enq.lanes[0].length - 1].umbrellaHidden, false);

  // Thaw frozen queue tickets + anti-softlock guard
  const thawed = thawFrozenQueueTickets([[createPassengerModel('fr', 'park', { frozenClicksLeft: 3 })]]);
  assert.equal(thawed.thawedCount, 1);
  assert.equal(isPassengerFrozen(thawed.lanes[0][0]), false);

  // Swap two queued passengers and reveal front umbrella
  const swapped = swapPassengersInQueues(
    [[createPassengerModel('s0', 'park')], [createPassengerModel('s1', 'beach', { umbrellaHidden: true })]],
    { laneIdx: 0, posIdx: 0 },
    { laneIdx: 1, posIdx: 0 }
  );
  assert.ok(swapped);
  assert.equal(swapped.revealedUmbrellaCount, 1);
  assert.equal(swapped.lanes[0][0].umbrellaHidden, false);

  // Cutter steps forward over a hand-in-hand pair atomically
  const cutterStepped = stepCuttersForward([[p1, p2, p5]]);
  assert.equal(cutterStepped.someoneCut, true);
  assert.equal(cutterStepped.lanes[0][0].id, 'q5');
});

test('Trio Elimination Rules respect route order, skipped stops, hoggers, and seat deadlock', () => {
  const seats = [
    createPassengerModel('h', null, { role: 'hogger' }),
    createPassengerModel('b1', 'beach'),
    createPassengerModel('p1', 'park'),
    createPassengerModel('b2', 'beach'),
    createPassengerModel('p2', 'park'),
    createPassengerModel('p3', 'park'),
  ];

  // If 'park' is skipped, beach has only 2 -> null; when open, 'park' matches 3!
  assert.equal(evaluateTrioElimination(seats, ['park', 'beach'], ['park']), null);
  const match = evaluateTrioElimination(seats, ['park', 'beach'], []);
  assert.ok(match);
  assert.equal(match.destination, 'park');

  const applied = applyTrioElimination(seats, match);
  assert.equal(applied.matchedPassengers.length, 3);
  assert.equal(applied.remainingSeats.length, 3);

  // Deadlocked when capacity reached without matchable trio
  const deadlocked = isSeatCapacityDeadlocked(
    [
      createPassengerModel('d1', 'park', { profession: 'student', seatCost: 2 }),
      createPassengerModel('d2', 'park', { profession: 'student', seatCost: 2 }),
      createPassengerModel('d3', 'beach', { profession: 'student', seatCost: 2 }),
    ],
    6,
    ['park', 'beach'],
    []
  );
  assert.equal(deadlocked, true);
});

test('QueueManager manages multiple waiting queues and supports retrieving and moving passengers', () => {
  const q1 = createPassengerModel('m1', 'park');
  const q2 = createPassengerModel('m2', 'beach', { umbrellaHidden: true });
  const q3 = createPassengerModel('m3', 'campus', { frozenClicksLeft: 2 });
  const q4 = createPassengerModel('m4', 'nightmarket', { role: 'cutter', cutterMovesLeft: 1 });

  const qm = new QueueManager([
    [q1, q2],
    [q3],
    [q4],
  ]);

  assert.equal(qm.getLaneCount(), 3);
  assert.equal(qm.getTotalWaitingCount(), 4);
  assert.equal(qm.peekFrontPassenger(0)?.id, 'm1');
  assert.equal(qm.getPassengerAt(0, 1)?.id, 'm2');
  assert.deepEqual(qm.findPassengerPosition('m3'), { laneIdx: 1, posIdx: 0 });
  assert.equal(qm.hasPassenger((p) => p.role === 'cutter'), true);
  assert.equal(qm.countPassengers((p) => Boolean(p.umbrellaHidden)), 1);

  // Move m2 from lane 0 pos 1 to front of lane 1 (reveals umbrella on arrival at front)
  const moved = qm.movePassenger({ laneIdx: 0, posIdx: 1 }, { laneIdx: 1, posIdx: 0 });
  assert.ok(moved);
  assert.equal(moved.revealedUmbrella, true);
  assert.equal(qm.peekFrontPassenger(1)?.id, 'm2');
  assert.equal(qm.peekFrontPassenger(1)?.umbrellaHidden, false);

  // Dequeue front from lane 0 (takes m1)
  const dequeued = qm.dequeueFront(0);
  assert.ok(dequeued);
  assert.equal(dequeued.passengers[0].id, 'm1');
  assert.equal(qm.getLane(0).length, 0);

  // Enqueue onto shortest lane (now lane 0 is empty -> shortest)
  const addedExtra = createPassengerModel('m5', 'techpark');
  const targetIdx = qm.enqueueToShortest(addedExtra);
  assert.equal(targetIdx, 0);
  assert.equal(qm.peekFrontPassenger(0)?.id, 'm5');

  // Remove arbitrary passenger from lane 1
  const removed = qm.removePassengerAt({ laneIdx: 1, posIdx: 1 });
  assert.ok(removed);
  assert.equal(removed.removed.id, 'm3');

  // Swap front of lane 0 and lane 2
  const swapped = qm.swapPassengers({ laneIdx: 0, posIdx: 0 }, { laneIdx: 2, posIdx: 0 });
  assert.ok(swapped);
  assert.equal(qm.peekFrontPassenger(0)?.id, 'm4');
  assert.equal(qm.peekFrontPassenger(2)?.id, 'm5');

  // GameCore.queueManager stays in sync with core.lanes
  const { bridge } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(1);
  assert.equal(core.queueManager.getLaneCount(), core.lanes.length);
  assert.equal(core.queueManager.getTotalWaitingCount(), core.lanes.reduce((s, c) => s + c.length, 0));
});

test('VoiceTriggerManager triggers dialect text bubble prompts without AI synthesis', () => {
  const { bridge, spoken } = createMockBridge();
  const vm = new VoiceTriggerManager(bridge);

  const elimBubble = vm.triggerEliminationQuote('mandarin', 1, 5.0);
  assert.ok(elimBubble.text.length > 0);
  assert.equal(elimBubble.dialect, 'mandarin');
  // Pure text bubble without AI TTS call
  assert.equal(spoken.length, 0);

  const uncleBubble = vm.triggerSubclassQuote('thermos_uncle', 'sichuan');
  assert.equal(uncleBubble.speaker, 'thermos_uncle');
  assert.ok(uncleBubble.text.includes('保温杯') || uncleBubble.text.includes('大爷'));

  // GameCore connects VoiceTriggerManager during trio elimination
  const core = new GameCore(bridge);
  core.startLevel(1);
  for (let i = 0; i < 8; i++) core.tick(0.1);
  assert.equal(core.activeVoiceBubble, null);
  for (let i = 0; i < 4; i++) {
    const idx = core.lanes.findIndex((c, li) => c.length > 0 && core.canBoardLane(li));
    if (idx >= 0) core.boardFromLane(idx);
  }
  assert.ok(core.activeVoiceBubble !== null);
});

test('Passenger subclasses (ThermosUncle, SunglassesKid, LoveyDoveyCouple) expose unique movement attributes and enrich lanes', () => {
  const uncle = createThermosUncle('u1', 'park');
  assert.ok(uncle instanceof ThermosUnclePassenger);
  assert.equal(uncle.subclassType, 'thermos_uncle');
  assert.equal(uncle.moveSpeed, 0.6);
  assert.ok(uncle.takeSip().includes('枸杞浓茶'));

  const kid = createSunglassesKid('k1', 'beach', { role: 'cutter' });
  assert.ok(kid instanceof SunglassesKidPassenger);
  assert.equal(kid.subclassType, 'sunglasses_kid');
  assert.equal(kid.moveSpeed, 1.6);
  assert.ok(kid.dash().includes('戴墨镜'));

  const [c1, c2] = createLoveyDoveyCouple('cp', 'campus');
  assert.ok(c1 instanceof LoveyDoveyCouplePassenger);
  assert.ok(c2 instanceof LoveyDoveyCouplePassenger);
  assert.equal(c1.subclassType, 'lovey_dovey_couple');
  assert.equal(c1.pairId, c2.pairId);
  assert.equal(isPairedHandInHand(c1, c2), true);

  const enriched = enrichLanesWithSubclasses(
    [
      [createPassengerModel('a1', 'park'), createPassengerModel('a2', 'park')],
      [createPassengerModel('b1', 'park'), createPassengerModel('b2', 'park')],
    ],
    1
  );
  const flat = enriched.flat();
  assert.ok(flat.some((p) => p.subclassType === 'thermos_uncle' && p.moveSpeed === 0.6));
  assert.ok(flat.some((p) => p.subclassType === 'sunglasses_kid' && p.moveSpeed === 1.6));
});

test('QueueManager cut-in behavior inserts generated passengers at random queue positions and triggers warning SFX', () => {
  const [cp1, cp2] = createLoveyDoveyCouple('pair', 'campus');
  const qm = new QueueManager([
    [createPassengerModel('p1', 'park'), cp1, cp2],
    [createPassengerModel('p2', 'beach'), createPassengerModel('p3', 'park')],
  ]);

  // Cut-in probability = 1 -> inserts at random position inside existing queue (and does not split pairId!)
  const cutRes = qm.spawnPassengerWithCutIn(createSunglassesKid('kid-cut', 'techpark'), {
    cutInChance: 1.0,
    targetLaneIdx: 0,
    randomFn: () => 0.1,
  });
  assert.equal(cutRes.didCutIn, true);
  assert.equal(cutRes.laneIdx, 0);
  assert.equal(cutRes.posIdx, 0);
  assert.equal(qm.peekFrontPassenger(0)?.id, 'kid-cut');
  // Pair remained adjacent
  assert.equal(isPairedHandInHand(qm.getLane(0)[2], qm.getLane(0)[3]), true);

  // Cut-in probability = 0 -> appends to shortest queue tail
  const normalRes = qm.spawnPassengerWithCutIn(createPassengerModel('tail-p', 'park'), {
    cutInChance: 0,
  });
  assert.equal(normalRes.didCutIn, false);
  assert.equal(normalRes.laneIdx, 1);

  // GameCore.spawnPassengerWithCutIn triggers 'cut_in' warning SFX & cutInAlert
  const { bridge, sounds } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(1);
  const spawned = core.spawnPassengerWithCutIn(createSunglassesKid('kid-alert', 'park'), {
    cutInChance: 1.0,
    randomFn: () => 0.0,
  });
  assert.equal(spawned.didCutIn, true);
  assert.ok(sounds.includes('cut_in'));
  assert.ok(core.cutInAlert !== null);
  assert.equal(core.cutInAlert?.passengerId, 'kid-alert');
});

test('SeatHoggerPassenger resists normal trio elimination and remove prop until Broadcast Eviction skill is used', () => {
  const hogger = createSeatHogger('hog-1');
  assert.ok(hogger instanceof SeatHoggerPassenger);
  assert.equal(hogger.role, 'hogger');
  assert.equal(hogger.subclassType, 'seat_hogger');
  assert.equal(hogger.destination, null);
  assert.equal(hogger.canNormalEliminate, false);
  assert.equal(hogger.requiresBroadcastEviction, true);

  // enrichLanesWithSubclasses upgrades hogger role into SeatHoggerPassenger
  const enriched = enrichLanesWithSubclasses(
    [[createPassengerModel('raw-hog', null, { role: 'hogger' })]],
    12
  );
  assert.ok(enriched[0][0] instanceof SeatHoggerPassenger);

  // applyTrioElimination never removes a SeatHoggerPassenger even if an index mistakenly points to it
  const seatsWithHogger = [
    hogger,
    createPassengerModel('p1', 'park'),
    createPassengerModel('p2', 'park'),
    createPassengerModel('p3', 'park'),
  ];
  const applied = applyTrioElimination(seatsWithHogger, {
    destination: 'park',
    indices: [0, 1, 2, 3],
  });
  assert.equal(applied.matchedPassengers.length, 3);
  assert.equal(applied.remainingSeats.length, 1);
  assert.equal(applied.remainingSeats[0].id, 'hog-1');

  // GameCore gameplay flow on Level 12 (first hogger level)
  const { bridge, sounds } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(12);
  core.confirmIntroModal();
  for (let i = 0; i < 8; i++) core.tick(0.1);
  assert.equal(core.trainPhase, 'docked');

  // Place a SeatHoggerPassenger + 3 matching passengers into train seats
  const hoggerInCore = createSeatHogger('seat-hog-1');
  core.seats = [
    hoggerInCore,
    createPassengerModel('m1', core.routeStops[0]),
    createPassengerModel('m2', core.routeStops[0]),
  ];
  core.queueManager.setLanes([
    [createPassengerModel('m3', core.routeStops[0]), createPassengerModel('extra', core.routeStops[0])],
    [createPassengerModel('m4', core.routeStops[0]), createPassengerModel('m5', core.routeStops[0])],
  ]);

  // Boarding m3 triggers trio elimination -> m1, m2, m3 alight, but hogger stays seated!
  core.boardFromLane(0);
  for (let i = 0; i < 4; i++) core.tick(0.1);
  assert.equal(core.getSeatedHoggerCount(), 1);
  assert.equal(core.seats[0].id, 'seat-hog-1');

  // Direction A: Using 'remove' prop (请下车) on a seated hogger consumes 1 charge and triggers broadcast blast eviction!
  const prevRemoveCount = core.propsLeft.remove;
  core.activateProp('remove');
  core.selectSeatToRemove(0);
  assert.equal(core.getSeatedHoggerCount(), 0);
  assert.equal(core.seats.length, 0);
  assert.equal(hoggerInCore.evictedByBroadcast, true);
  assert.equal(core.propsLeft.remove, prevRemoveCount - 1);
  assert.ok(sounds.includes('hogger_evict'));
  assert.equal(core.broadcastShockwaves.length, 3);
  assert.ok(core.evictedHoggerBlast !== null);
  assert.equal(core.evictedHoggerBlast?.passenger.id, 'seat-hog-1');

  // Tick through blast animation duration (0.95s) -> FX decay cleanly
  for (let i = 0; i < 12; i++) core.tick(0.1);
  assert.equal(core.evictedHoggerBlast, null);
  assert.equal(core.broadcastShockwaves.length, 0);

  // Upgraded revive: kicks ALL seated hoggers, ensures >= 3 free seats, and adds +25 seconds
  core.seats = [
    createSeatHogger('rev-hog-1'),
    createSeatHogger('rev-hog-2'),
    createPassengerModel('rev-n1', core.routeStops[0]),
    createPassengerModel('rev-n2', core.routeStops[1] ?? core.routeStops[0]),
    createPassengerModel('rev-n3', core.routeStops[2] ?? core.routeStops[0]),
    createPassengerModel('rev-n4', core.routeStops[0]),
  ];
  core.timeLeft = 0;
  core.screen = 'GAME_OVER';
  core.watchReviveAd();
  core.adCountdown = 0;
  core.completeAd();
  assert.equal(core.screen, 'PLAYING');
  assert.equal(core.reviveUsed, true);
  assert.equal(core.getSeatedHoggerCount(), 0);
  assert.ok(core.maxSeats - getSeatedCapacityUsed(core.seats) >= 3);
  assert.equal(core.timeLeft, 25);
});

test('VoiceBubbleComponent anchors dialect bubbles without blocking top train carriage and supports immediate dismissal', () => {
  const { bridge } = createMockBridge();
  const vm = new VoiceTriggerManager(bridge);

  // Megaphone broadcast bubble
  const megaphoneBubble = vm.triggerEliminationQuote('mandarin', 1, 1.0);
  assert.equal(megaphoneBubble.anchor.kind, 'megaphone');
  assert.ok(megaphoneBubble.maxTtl > 0);

  // Passenger-targeted bubble
  const passengerBubble = vm.triggerSubclassQuote('thermos_uncle', 'sichuan', {
    kind: 'passenger',
    passengerId: 'u-42',
    seatIndex: 1,
  });
  assert.equal(passengerBubble.anchor.kind, 'passenger');

  const anchors: StageVoiceAnchors = {
    megaphone: { cx: 66, topY: 237 },
    byPassengerId: new Map([['u-42', { cx: 148, topY: 165 }]]),
    bySeatIndex: new Map([[1, { cx: 148, topY: 165 }]]),
    byLanePos: new Map([['0:0', { cx: 88, topY: 325 }]]),
  };

  assert.deepEqual(VoiceBubbleComponent.resolveAnchor(megaphoneBubble, anchors), { cx: 66, topY: 237 });
  assert.deepEqual(VoiceBubbleComponent.resolveAnchor(passengerBubble, anchors), { cx: 148, topY: 165 });

  // Animation settles downward gently (never upward into carriage) and fades out
  const startAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl });
  const midAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl * 0.5 });
  const endAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl * 0.1 });

  assert.equal(startAnim.riseY, 0);
  assert.ok(midAnim.riseY >= startAnim.riseY);
  assert.ok(endAnim.riseY >= midAnim.riseY);
  assert.equal(midAnim.alpha, 1);
  assert.ok(endAnim.alpha < midAnim.alpha);

  // Placement never overlaps the top train carriage
  const frame = { x: 0, y: 0, w: 375, h: 667 };
  const layout = CanvasLayoutSystem.computeStageLayout(frame, 0, 0);
  const carriageBottom =
    layout.bottomDispatchZone.trainCarriageRect.y + layout.bottomDispatchZone.trainCarriageRect.h;

  const megaphonePlacement = VoiceBubbleComponent.computeBubblePlacement(
    anchors.megaphone,
    180,
    42,
    midAnim.riseY,
    0,
    frame,
    layout
  );
  assert.ok(megaphonePlacement.y >= carriageBottom + 4);
  assert.equal(megaphonePlacement.tailDirection, 'up');

  const seatedPlacement = VoiceBubbleComponent.computeBubblePlacement(
    anchors.bySeatIndex.get(1)!,
    180,
    42,
    midAnim.riseY,
    0,
    frame,
    layout
  );
  assert.ok(seatedPlacement.y >= carriageBottom + 4);
  assert.equal(seatedPlacement.tailDirection, 'up');

  // GameCore caps activeVoiceBubbles to 1 and dismissVoiceBubbles clears immediately
  const core = new GameCore(bridge);
  core.startLevel(1);
  core.confirmIntroModal();
  for (let i = 0; i < 8; i++) core.tick(0.1);
  core.broadcastUncle('combo', { force: true });
  core.broadcastUncle('combo', { force: true });
  assert.equal(core.getActiveVoiceBubbles().length, 1);
  core.dismissVoiceBubbles();
  assert.equal(core.getActiveVoiceBubbles().length, 0);
  assert.equal(core.activeVoiceBubble, null);
});

test('All procedural pixel icons and decor previews render geometry cleanly with zero emoji icons in Canvas/Core', async () => {
  let fillRectCount = 0;
  const mockCtx = {
    fillStyle: '',
    save: () => {},
    restore: () => {},
    translate: () => {},
    fillRect: () => {
      fillRectCount += 1;
    },
  } as unknown as CanvasRenderingContext2D;

  for (const iconId of ALL_PIXEL_ICON_IDS) {
    const before = fillRectCount;
    drawPixelIcon(mockCtx, iconId, 32, 32, 16);
    assert.ok(fillRectCount > before, `Expected procedural pixel rects for icon ${iconId}`);
  }

  for (const decor of TRAIN_DECORATION_LIST) {
    const before = fillRectCount;
    drawPixelDecorPreview(mockCtx, decor.id, 32, 32, 24);
    assert.ok(fillRectCount > before, `Expected procedural pixel rects for decor ${decor.id}`);
  }

  const mockTrainCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: () => {},
    restore: () => {},
    translate: () => {},
    fillRect: () => {
      fillRectCount += 1;
    },
    strokeRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    closePath: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    arc: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
  } as unknown as CanvasRenderingContext2D;

  for (const model of TRAIN_MODEL_LIST) {
    const before = fillRectCount;
    drawPixelTrainSidePreview(
      mockTrainCtx,
      model.id,
      { roof: 'roof_cat_ears', front: 'front_dragon', side: 'side_neon' },
      10,
      20,
      112,
      1.5
    );
    assert.ok(fillRectCount > before, `Expected procedural pixel rects for train model ${model.id}`);
  }

  const fs = await import('node:fs');
  const path = await import('node:path');
  const filesToCheck = [
    path.resolve('apps/web/src/canvas/CanvasApp.ts'),
    path.resolve('apps/web/src/canvas/CanvasPrimitives.ts'),
    path.resolve('apps/web/src/canvas/CanvasSprites.ts'),
    path.resolve('apps/web/src/canvas/CanvasIcons.ts'),
    path.resolve('apps/web/src/canvas/screens/TitleAndMenuRenderer.ts'),
    path.resolve('apps/web/src/canvas/screens/GameStageRenderer.ts'),
    path.resolve('apps/web/src/canvas/screens/ShopAndMetaRenderer.ts'),
    path.resolve('apps/web/src/canvas/screens/ModalRenderer.ts'),
    path.resolve('apps/web/src/core/GameCore.ts'),
    path.resolve('packages/core/src/data/dialects.ts'),
    path.resolve('packages/core/src/data/levels.ts'),
    path.resolve('packages/core/src/engine.ts'),
  ];
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{FE0F}]/u;
  for (const f of filesToCheck) {
    const content = fs.readFileSync(f, 'utf8');
    assert.equal(emojiRe.test(content), false, `Found residual emoji/symbol icon in ${f}`);
  }
});

test('CanvasLayoutSystem divides stage into non-overlapping percentage zones across resolutions', () => {
  const viewports = [
    { frame: { x: 0, y: 0, w: 375, h: 667 }, safeTop: 0, safeBottom: 0 },
    { frame: { x: 0, y: 0, w: 375, h: 812 }, safeTop: 44, safeBottom: 34 },
    { frame: { x: 0, y: 0, w: 360, h: 640 }, safeTop: 0, safeBottom: 0 },
    { frame: { x: 120, y: 12, w: 420, h: 780 }, safeTop: 0, safeBottom: 0 },
  ];

  assert.ok(
    STAGE_ZONE_PERCENTS.topHeader.ph +
      STAGE_ZONE_PERCENTS.trainDock.ph +
      STAGE_ZONE_PERCENTS.middleQueue.ph +
      STAGE_ZONE_PERCENTS.bottomProps.ph <
      1.0
  );

  for (const vp of viewports) {
    const layout = CanvasLayoutSystem.computeStageLayout(vp.frame, vp.safeTop, vp.safeBottom);
    const { safeFrame, topHeaderZone, middleQueueZone, bottomDispatchZone } = layout;

    // Strictly ordered non-overlapping vertical zones
    assert.ok(topHeaderZone.rect.y >= safeFrame.y);
    assert.ok(topHeaderZone.rect.y + topHeaderZone.rect.h <= bottomDispatchZone.trainCarriageRect.y);
    assert.ok(bottomDispatchZone.trainCarriageRect.y + bottomDispatchZone.trainCarriageRect.h <= bottomDispatchZone.attendantBarRect.y);
    assert.ok(bottomDispatchZone.attendantBarRect.y + bottomDispatchZone.attendantBarRect.h <= middleQueueZone.rect.y);
    assert.ok(middleQueueZone.rect.y + middleQueueZone.rect.h <= bottomDispatchZone.propsBarRect.y);
    assert.ok(bottomDispatchZone.propsBarRect.y + bottomDispatchZone.propsBarRect.h <= safeFrame.y + safeFrame.h);

    // Top row buttons stay horizontally ordered without overlap
    assert.ok(topHeaderZone.pauseRect.x + topHeaderZone.pauseRect.w < topHeaderZone.dialectRect.x);
    assert.ok(topHeaderZone.dialectRect.x + topHeaderZone.dialectRect.w < topHeaderZone.muteRect.x);
    assert.ok(topHeaderZone.muteRect.x + topHeaderZone.muteRect.w < topHeaderZone.timerRect.x);

    // Top-train layout: hazard stripe at top, queue tracks extending downward
    assert.ok(
      middleQueueZone.hazardRect.y + middleQueueZone.hazardRect.h <=
        middleQueueZone.subHeaderRect.y
    );
    assert.ok(
      middleQueueZone.subHeaderRect.y + middleQueueZone.subHeaderRect.h <=
        middleQueueZone.tracksAreaRect.y
    );

    // Sub-zones stack cleanly
    assert.ok(
      bottomDispatchZone.attendantBarRect.y + bottomDispatchZone.attendantBarRect.h <=
        middleQueueZone.rect.y
    );
    assert.ok(
      middleQueueZone.rect.y + middleQueueZone.rect.h <=
        bottomDispatchZone.propsBarRect.y
    );
    assert.equal(bottomDispatchZone.propRects.length, 4);
    for (let i = 0; i < 3; i++) {
      const a = bottomDispatchZone.propRects[i];
      const b = bottomDispatchZone.propRects[i + 1];
      assert.ok(a.x + a.w < b.x);
    }
  }
});

test('drawNeonPixelHalo renders pulsing neon glow bloom, brackets, and pointer tag for hint moves', () => {
  let fillRectCalls = 0;
  let strokeRectCalls = 0;
  let textDrawn = '';

  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineDashOffset: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    fill: () => {
      fillRectCalls += 1;
    },
    stroke: () => {
      strokeRectCalls += 1;
    },
    fillRect: () => {
      fillRectCalls += 1;
    },
    strokeRect: () => {
      strokeRectCalls += 1;
    },
    setLineDash: () => {},
    fillText: (str: string) => {
      textDrawn = str;
    },
  } as unknown as CanvasRenderingContext2D;

  const targetRect = { x: 100, y: 150, w: 60, h: 80 };

  // 1. Purple theme with step tag
  drawNeonPixelHalo(mockCtx, targetRect, 1.25, {
    theme: 'purple',
    tag: '第1步·上车',
    showPointer: true,
  });

  assert.ok(fillRectCalls > 8, 'Expected glow bloom, brackets, arrow, and tag fills');
  assert.ok(strokeRectCalls > 2, 'Expected neon border and laser dash strokes');
  assert.equal(textDrawn, '第1步·上车');

  // 2. Cyan theme for swap
  const beforeSwap = fillRectCalls;
  drawNeonPixelHalo(mockCtx, targetRect, 2.5, {
    theme: 'cyan',
    tag: '建议换位',
    showPointer: true,
  });
  assert.ok(fillRectCalls > beforeSwap);
  assert.equal(textDrawn, '建议换位');
});

test('HitRegionRegistry supports bubble click-through priority and rapid boarding never drops clicks during transitions', () => {
  const hits = new HitRegionRegistry();
  let boardedLane = -1;
  hits.addButton('board-lane-0', { x: 10, y: 290, w: 85, h: 220 }, () => {
    boardedLane = 0;
  });

  const bubbleRects = [{ x: 12, y: 250, w: 180, h: 56 }];
  // Point (40, 295) overlaps BOTH the broadcast bubble AND the underlying passenger lane
  const probe = hits.findHitWithPassThrough(40, 295, bubbleRects);
  assert.equal(probe.passedThroughOverlay, true);
  assert.equal(probe.hit?.id, 'board-lane-0');

  // Slight finger drift (15px) during tap still registers cleanly
  hits.handlePointerDown(40, 295, bubbleRects);
  hits.handlePointerMove(40, 310, {});
  hits.handlePointerUp(40, 310, bubbleRects);
  assert.equal(boardedLane, 0);

  // Rapid boardFromLane during arriving or pendingMatch flushes immediately without dropping click
  const { bridge } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(1);
  core.confirmIntroModal();
  assert.equal(core.trainPhase, 'arriving');
  const firstLaneIdx = core.lanes.findIndex((c) => c.length > 0);
  const expectedPassengerId = core.lanes[firstLaneIdx][0].id;
  core.boardFromLane(firstLaneIdx);
  assert.equal(core.trainPhase, 'docked');
  assert.ok(core.seats.some((s) => s.id === expectedPassengerId));
});

test('Consecutive timed eliminations trigger comboStreak, center ComboEffectOverlay popup, and damped screen shake', () => {
  const { bridge, sounds } = createMockBridge();
  const core = new GameCore(bridge);
  core.startLevel(1);
  core.confirmIntroModal();
  for (let i = 0; i < 6; i++) core.tick(0.1);

  const destA = core.routeStops[0];
  const destB = core.routeStops[1] ?? destA;

  // Set up two consecutive single-trio eliminations across separate boarding actions
  core.seats = [
    createPassengerModel('s-a1', destA, 'worker', { status: 'SEATED' }),
    createPassengerModel('s-a2', destA, 'worker', { status: 'SEATED' }),
    createPassengerModel('s-b1', destB, 'student', { status: 'SEATED' }),
    createPassengerModel('s-b2', destB, 'student', { status: 'SEATED' }),
  ];
  const lanes = core.queueManager.getAllLanes();
  lanes[0] = [createPassengerModel('q-a3', destA, 'worker', { status: 'QUEUED' })];
  lanes[1] = [createPassengerModel('q-b3', destB, 'student', { status: 'QUEUED' })];

  // 1st elimination -> comboStreak = 1, no combo popup yet
  core.boardFromLane(0);
  assert.equal(core.comboStreak, 1);
  assert.equal(core.comboPopup, null);
  for (let i = 0; i < 4; i++) core.tick(0.1);

  // 2nd elimination within combo window -> comboStreak = 2, triggers Combo popup & screen shake
  core.boardFromLane(1);
  assert.equal(core.comboStreak, 2);
  assert.ok(core.comboPopup !== null);
  assert.equal(core.comboPopup?.combo, 2);
  assert.ok(core.shakeTimeLeft > 0);
  assert.ok(core.shakeIntensity > 0);
  assert.ok(sounds.includes('combo'));

  // Screen shake calculation returns non-zero damped offset during active shake, and zero when expired
  const shakeActive = ComboEffectOverlay.computeScreenShake(core.shakeTimeLeft, core.shakeIntensity, 0.35);
  assert.ok(shakeActive.x !== 0 || shakeActive.y !== 0);
  assert.deepEqual(ComboEffectOverlay.computeScreenShake(0, core.shakeIntensity, 0.35), { x: 0, y: 0 });

  // Animation overshoots cleanly on pop-in and fades out cleanly near expiration
  const animStart = ComboEffectOverlay.computeAnimation({
    combo: 3,
    ttl: 1.05,
    maxTtl: 1.15,
    destination: destA,
  });
  assert.ok(animStart.scale > 1.0);
  const animEnd = ComboEffectOverlay.computeAnimation({
    combo: 3,
    ttl: 0.05,
    maxTtl: 1.15,
    destination: destA,
  });
  assert.ok(animEnd.alpha < 0.3);

  // Render draws pixel combo popup centered at frame with expected x2 & COMBO labels
  const drawnTexts: string[] = [];
  let fillRectCount = 0;
  let translatedTo: [number, number] | null = null;
  const mockCtx = {
    fillStyle: '',
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    save: () => {},
    restore: () => {},
    translate: (x: number, y: number) => {
      translatedTo = [x, y];
    },
    scale: () => {},
    fillRect: () => {
      fillRectCount += 1;
    },
    fillText: (txt: string) => {
      drawnTexts.push(txt);
    },
  } as unknown as CanvasRenderingContext2D;

  const overlay = new ComboEffectOverlay();
  const frame = { x: 0, y: 0, w: 375, h: 667 };
  overlay.render(mockCtx, core.comboPopup, frame, 1.2);
  assert.ok(fillRectCount >= 10);
  assert.ok(drawnTexts.includes('x2'));
  assert.ok(drawnTexts.includes('COMBO'));
  assert.ok(translatedTo !== null);
  assert.equal(translatedTo![0], 188);

  // Ticking past TTL clears comboPopup and shake cleanly
  for (let i = 0; i < 15; i++) core.tick(0.1);
  assert.equal(core.comboPopup, null);
  assert.equal(core.shakeTimeLeft, 0);
});

test('WeChatPlatformAdapter IAA APIs invoke wx rewarded, banner, and interstitial ads cleanly', async () => {
  let closeHandler: ((res?: { isEnded?: boolean }) => void) | null = null;
  let errorHandler: ((err: { errCode?: number; errMsg?: string }) => void) | null = null;
  let bannerShown = 0;
  let bannerHidden = 0;
  let interstitialShown = 0;

  const fakeWx = {
    createCanvas: () =>
      ({
        width: 0,
        height: 0,
        getContext: () => ({}) as CanvasRenderingContext2D,
      }) as unknown as HTMLCanvasElement,
    getSystemInfoSync: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
    createRewardedVideoAd: () => ({
      load: async () => {},
      show: async () => {},
      onLoad: () => {},
      onError: (cb: (err: { errCode?: number; errMsg?: string }) => void) => {
        errorHandler = cb;
      },
      offError: () => {
        errorHandler = null;
      },
      onClose: (cb: (res?: { isEnded?: boolean }) => void) => {
        closeHandler = cb;
      },
      offClose: () => {
        closeHandler = null;
      },
    }),
    createBannerAd: () => ({
      style: { left: 0, top: 0, width: 320 },
      show: async () => {
        bannerShown += 1;
      },
      hide: () => {
        bannerHidden += 1;
      },
      destroy: () => {},
    }),
    createInterstitialAd: () => ({
      show: async () => {
        interstitialShown += 1;
      },
    }),
  };

  const adapter = new WeChatPlatformAdapter(fakeWx, {
    rewarded: { revive: 'adunit-revive-1', prop_refill: 'adunit-prop-1' },
    banner: { menu_bottom: 'adunit-banner-1' },
    interstitial: { next_level: 'adunit-inter-1' },
  });

  assert.equal(adapter.hasRealRewardedAd('revive'), true);
  assert.equal(adapter.hasRealRewardedAd('double_victory'), false);

  // Completed rewarded video
  const rewardPromise = adapter.showRewardedAd('revive');
  assert.ok(closeHandler !== null);
  closeHandler!({ isEnded: true });
  const resOk = await rewardPromise;
  assert.deepEqual(resOk, { supported: true, rewarded: true, cancelled: false });

  // Cancelled early
  const cancelPromise = adapter.showRewardedAd('prop_refill');
  closeHandler!({ isEnded: false });
  const resCancel = await cancelPromise;
  assert.deepEqual(resCancel, { supported: true, rewarded: false, cancelled: true });

  // Error path
  const errPromise = adapter.showRewardedAd('revive');
  errorHandler!({ errCode: 1004, errMsg: 'no_ad' });
  const resErr = await errPromise;
  assert.equal(resErr.supported, true);
  assert.equal(resErr.rewarded, false);
  assert.equal(resErr.error, 'no_ad');

  // Banner & Interstitial
  adapter.showBannerAd('menu_bottom');
  assert.equal(bannerShown, 1);
  adapter.hideBannerAd();
  assert.equal(bannerHidden, 1);
  const shownInter = await adapter.showInterstitialAd('next_level');
  assert.equal(shownInter, true);
  assert.equal(interstitialShown, 1);
});

test('GameCore IAA orchestrates real ads, simulated fallback, prop_refill, banners, and Lv6+ interstitials', async () => {
  const { bridge: baseBridge } = createMockBridge();
  const bannersShown: BannerAdPlacement[] = [];
  let bannerHideCount = 0;
  const interstitialCalls: InterstitialAdPlacement[] = [];
  const rewardedPlacements: RewardedAdPlacement[] = [];
  let nextRewardOutcome = true;

  const core = new GameCore({
    ...baseBridge,
    hasRealRewardedAd: (placement) => placement !== 'double_checkin',
    showRewardedAd: async (placement) => {
      rewardedPlacements.push(placement);
      return nextRewardOutcome
        ? { supported: true, rewarded: true, cancelled: false }
        : { supported: true, rewarded: false, cancelled: true };
    },
    showBannerAd: (p) => bannersShown.push(p),
    hideBannerAd: () => {
      bannerHideCount += 1;
    },
    showInterstitialAd: async (p) => {
      interstitialCalls.push(p);
      return true;
    },
  });

  // Navigation triggers banner show/hide
  core.openLevelSelect();
  assert.equal(bannersShown[bannersShown.length - 1], 'level_select_bottom');

  core.startLevel(6);
  core.confirmIntroModal();
  assert.ok(bannerHideCount >= 1);

  // Depleted prop -> prop_refill real ad grants +1 immediately
  core.propsLeft = { ...core.propsLeft, swap: 0 };
  nextRewardOutcome = true;
  core.watchPropRefillAd('swap');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(rewardedPlacements[rewardedPlacements.length - 1], 'prop_refill');
  assert.equal(core.propsLeft.swap, 1);
  assert.equal(core.screen, 'PLAYING');

  // Cancelled ad does not grant reward
  core.propsLeft = { ...core.propsLeft, shout: 0 };
  nextRewardOutcome = false;
  core.watchPropRefillAd('shout');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(core.propsLeft.shout, 0);
  assert.ok(core.toast?.text.includes('完整观看'));

  // Placement without real adUnitId ('double_checkin') gracefully falls back to SIMULATED_AD
  core.dailyCheckIn();
  core.watchCheckInAd();
  assert.equal(core.screen, 'SIMULATED_AD');
  core.adCountdown = 0;
  core.completeAd();
  assert.equal(core.screen, 'TITLE_MENU');

  // Interstitial only triggers on Lv >= 6 with 90s cooldown
  core.startLevel(2);
  core.nextCampaignLevel();
  assert.equal(interstitialCalls.length, 0);

  core.clockTime = 120;
  core.startLevel(6);
  core.nextCampaignLevel();
  assert.equal(interstitialCalls.length, 1);
  core.nextCampaignLevel(); // within 90s cooldown -> skipped
  assert.equal(interstitialCalls.length, 1);
});

test('Lv1-5 visual decluttering and metro-farce micro-performance physics/tags behave cleanly', () => {
  const { bridge } = createMockBridge();
  const core = new GameCore(bridge);

  // Lv1-2 warmup & Lv1-5 onboarding flags
  core.startLevel(1);
  core.confirmIntroModal();
  for (let i = 0; i < 6; i++) core.tick(0.1);
  assert.equal(core.isWarmupLevel(), true);
  assert.equal(core.isEarlyOnboardingLevel(), true);

  // Lv1 routine single boarding suppresses noisy floating bubble & comic spam
  const destA = core.routeStops[0];
  core.seats = [];
  core.queueManager.getAllLanes()[0] = [
    createPassengerModel('lv1-p1', destA, 'commuter', { status: 'QUEUED' }),
    createPassengerModel('lv1-p2', destA, 'commuter', { status: 'QUEUED' }),
  ];
  core.boardFromLane(0);
  assert.equal(core.activeVoiceBubble, null);
  assert.equal(core.floatingComicTags.length, 0);
  assert.ok(core.seatBoardAnims['lv1-p1'] > 0);
  assert.ok(core.laneStepAnims[0] > 0);

  // Spring-damper carriageBounce settles cleanly over time
  for (let i = 0; i < 12; i++) core.tick(0.1);
  assert.equal(core.carriageBounce, 0);
  assert.equal(Object.keys(core.seatBoardAnims).length, 0);

  // Lv6 disables early onboarding decluttering and plays full micro-performance tags + shout wave
  core.startLevel(6);
  core.confirmIntroModal();
  for (let i = 0; i < 6; i++) core.tick(0.1);
  assert.equal(core.isWarmupLevel(), false);
  assert.equal(core.isEarlyOnboardingLevel(), false);

  const d6 = core.routeStops[0];
  core.seats = [
    createPassengerModel('lv6-s1', d6, 'worker', { status: 'SEATED' }),
    createPassengerModel('lv6-s2', d6, 'worker', { status: 'SEATED' }),
  ];
  core.queueManager.getAllLanes()[0] = [
    createPassengerModel('lv6-q3', d6, 'worker', { status: 'QUEUED' }),
  ];
  core.boardFromLane(0);
  assert.ok(core.floatingComicTags.some((t) => t.text.includes('喷射')));
  assert.ok(core.impactFlashAlpha > 0);
  assert.ok(core.ejectParticles.some((pt) => pt.kind === 'passenger'));

  for (let i = 0; i < 6; i++) core.tick(0.1);

  core.propsLeft = { ...core.propsLeft, shout: 2 };
  core.activateProp('shout');
  assert.ok(core.shoutWaveEffect !== null);
  assert.ok(core.floatingComicTags.some((t) => t.text.includes('定!')));

  for (let i = 0; i < 12; i++) core.tick(0.1);
  assert.equal(core.shoutWaveEffect, null);
  assert.equal(core.floatingComicTags.length, 0);
});

test('Morning Rush emotional achievements, battle report dialect quotes, and WeChat share hook work end-to-end', async () => {
  // 1. Pure report generator covers clutch win, hogger eviction, and combo personas
  const clutchReport = generateMorningRushBattleReport({
    outcome: 'victory',
    isEndless: false,
    levelId: 20,
    routeName: '1号线 · 枢纽换乘',
    delivered: 24,
    stopsCleared: 0,
    maxCombo: 6,
    hoggersEvicted: 3,
    cuttersStopped: 1,
    propsUsedCount: 2,
    endTimeLeft: 3,
    victoryStars: 1,
    reviveUsed: false,
    dialect: 'cantonese',
  });
  assert.equal(clutchReport.mood, 'clutch');
  assert.equal(clutchReport.achievementBadge, '丝血绝杀');
  assert.ok(clutchReport.personaTitle.includes('1号线'));
  assert.equal(clutchReport.dialectLabel, '粤语');

  const evictReport = generateMorningRushBattleReport({
    outcome: 'victory',
    isEndless: false,
    levelId: 12,
    routeName: '1号线 · 市区通勤',
    delivered: 18,
    stopsCleared: 0,
    maxCombo: 2,
    hoggersEvicted: 4,
    cuttersStopped: 0,
    propsUsedCount: 2,
    endTimeLeft: 18,
    victoryStars: 3,
    reviveUsed: false,
    dialect: 'mandarin',
  });
  assert.equal(evictReport.mood, 'evict');
  assert.ok(evictReport.summaryLine.includes('劝退 4 位霸座'));
  assert.ok(evictReport.personaTitle.includes('铁面站长'));

  // 2. GameCore generates battle report on victory, supports dialect cycling, and grants one-time share +5 tickets
  const { bridge } = createMockBridge();
  const sharedPayloads: ShareReportPayload[] = [];
  const core = new GameCore({
    ...bridge,
    shareBattleReport: async (payload) => {
      sharedPayloads.push(payload);
      return { shared: true, channel: 'wechat' };
    },
  });

  core.startLevel(15);
  core.confirmIntroModal();
  for (let i = 0; i < 6; i++) core.tick(0.1);

  const d15 = core.routeStops[0];
  core.seats = [
    createSeatHogger('hog-rep-1'),
    createPassengerModel('rep-s1', d15, 'worker', { status: 'SEATED' }),
    createPassengerModel('rep-s2', d15, 'worker', { status: 'SEATED' }),
  ];
  core.propsLeft = { ...core.propsLeft, remove: 2 };
  core.activateProp('remove');
  core.selectSeatToRemove(0);
  assert.equal(core.matchHoggersEvicted, 1);

  core.delivered = core.currentLevel.targetDelivered - 1;
  core.queueManager.getAllLanes().forEach((col, i) => {
    col.length = 0;
    if (i === 0) col.push(createPassengerModel('rep-last', d15, 'worker', { status: 'QUEUED' }));
  });
  core.surgePool = [];
  core.boardFromLane(0);
  for (let i = 0; i < 12; i++) core.tick(0.1);

  assert.equal(core.screen, 'VICTORY');
  assert.ok(core.morningBattleReport !== null);
  assert.equal(core.morningBattleReport?.mood, 'evict');

  core.openShareReportModal();
  assert.equal(core.shareReportModalOpen, true);
  const initialDialect = core.morningBattleReport?.dialect;
  core.cycleReportDialect();
  assert.notEqual(core.morningBattleReport?.dialect, initialDialect);

  const ticketsBeforeShare = core.save.tickets;
  await core.triggerShareBattleReport();
  assert.equal(sharedPayloads.length, 1);
  assert.equal(core.save.tickets, ticketsBeforeShare + 5);
  await core.triggerShareBattleReport();
  assert.equal(core.save.tickets, ticketsBeforeShare + 5); // bonus only once per match

  // 3. WeChatPlatformAdapter shareBattleReport snapshots canvas & invokes wx.shareAppMessage
  let sharedWxMsg: { title: string; imageUrl?: string; query?: string } | null = null;
  const fakeWx = {
    createCanvas: () =>
      ({
        width: 750,
        height: 1334,
        getContext: () => ({}) as CanvasRenderingContext2D,
        toTempFilePathSync: () => 'wxfile://temp_report.png',
      }) as unknown as HTMLCanvasElement,
    getSystemInfoSync: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
    shareAppMessage: (opts: { title: string; imageUrl?: string; query?: string }) => {
      sharedWxMsg = opts;
    },
  };
  const wxAdapter = new WeChatPlatformAdapter(fakeWx);
  const wxShareRes = await wxAdapter.shareBattleReport({
    title: '获封1号线铁面站长',
    query: 'from=report',
    copyText: '战报测试',
  });
  assert.deepEqual(wxShareRes, { shared: true, channel: 'wechat' });
  assert.equal(sharedWxMsg?.imageUrl, 'wxfile://temp_report.png');
  assert.equal(sharedWxMsg?.title, '获封1号线铁面站长');
});

