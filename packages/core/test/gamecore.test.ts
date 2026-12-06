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
import type { StageVoiceAnchors } from '../../../apps/web/src/canvas/screens/GameStageRenderer';
import { TRAIN_DECORATION_LIST, TRAIN_MODEL_LIST } from '../src/data/cosmetics';
import type { BroadcastDialect, SaveData } from '../src/types';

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

  // Ordinary 'remove' prop (请下车) cannot remove the hogger
  const prevRemoveCount = core.propsLeft.remove;
  core.activateProp('remove');
  core.selectSeatToRemove(0);
  assert.equal(core.getSeatedHoggerCount(), 1);
  assert.equal(core.propsLeft.remove, prevRemoveCount);
  assert.ok(sounds.includes('fail'));

  // Clicking Broadcast Eviction skill ('广播驱逐') evicts the hogger + triggers megaphone shockwaves & blast animation!
  const prevEvictCount = core.broadcastEvictLeft;
  const evicted = core.activateBroadcastEvict();
  assert.equal(evicted, true);
  assert.equal(core.getSeatedHoggerCount(), 0);
  assert.equal(core.seats.length, 0);
  assert.equal(hoggerInCore.evictedByBroadcast, true);
  assert.equal(core.broadcastEvictLeft, prevEvictCount - 1);
  assert.ok(sounds.includes('hogger_evict'));
  assert.equal(core.broadcastShockwaves.length, 3);
  assert.ok(core.evictedHoggerBlast !== null);
  assert.equal(core.evictedHoggerBlast?.passenger.id, 'seat-hog-1');

  // Tick through blast animation duration (0.95s) -> FX decay cleanly
  for (let i = 0; i < 12; i++) core.tick(0.1);
  assert.equal(core.evictedHoggerBlast, null);
  assert.equal(core.broadcastShockwaves.length, 0);
});

test('VoiceBubbleComponent anchors dialect bubbles to passenger or megaphone and animates slow rise + fade-out', () => {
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
    megaphone: { cx: 66, topY: 320 },
    byPassengerId: new Map([['u-42', { cx: 148, topY: 190 }]]),
    bySeatIndex: new Map([[1, { cx: 148, topY: 190 }]]),
    byLanePos: new Map([['0:0', { cx: 88, topY: 420 }]]),
  };

  assert.deepEqual(VoiceBubbleComponent.resolveAnchor(megaphoneBubble, anchors), { cx: 66, topY: 320 });
  assert.deepEqual(VoiceBubbleComponent.resolveAnchor(passengerBubble, anchors), { cx: 148, topY: 190 });

  // Animation rises upward and fades out as ttl decreases
  const startAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl });
  const midAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl * 0.5 });
  const endAnim = VoiceBubbleComponent.computeAnimation({ ...megaphoneBubble, ttl: megaphoneBubble.maxTtl * 0.1 });

  assert.equal(startAnim.riseY, 0);
  assert.ok(midAnim.riseY < startAnim.riseY);
  assert.ok(endAnim.riseY < midAnim.riseY);
  assert.equal(midAnim.alpha, 1);
  assert.ok(endAnim.alpha < midAnim.alpha);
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



