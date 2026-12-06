import {
  DESTINATIONS,
  DIALECT_LABELS,
  getPassengerSeatCost,
  getUsedSeats,
  PROFESSIONS,
  TRAIN_MODELS,
} from '../../../../../packages/core/src/index';
import type { StageZoneLayout } from '../CanvasApp';
import type { GameCore, Passenger } from '../../core/GameCore';
import {
  drawHazardStripes,
  drawNeonPixelHalo,
  drawPixelBox,
  drawPixelButton,
  drawProgressBar,
  drawTextEllipsis,
  drawTicketIcon,
  fontSpec,
} from '../CanvasPrimitives';
import { drawPixelDecorPreview, drawPixelIcon, type PixelIconId } from '../CanvasIcons';
import {
  drawDestinationIcon,
  drawOverheadBadge,
  drawPixelPassenger,
} from '../CanvasSprites';
import type { HitRegionRegistry, Rect } from '../HitRegionRegistry';

export interface VoiceAnchorPoint {
  cx: number;
  topY: number;
}

export interface StageVoiceAnchors {
  megaphone: VoiceAnchorPoint;
  byPassengerId: Map<string, VoiceAnchorPoint>;
  bySeatIndex: Map<number, VoiceAnchorPoint>;
  byLanePos: Map<string, VoiceAnchorPoint>;
}

function relRect(container: Rect, px: number, py: number, pw: number, ph: number): Rect {
  return {
    x: Math.round(container.x + container.w * px),
    y: Math.round(container.y + container.h * py),
    w: Math.max(1, Math.round(container.w * pw)),
    h: Math.max(1, Math.round(container.h * ph)),
  };
}

function relPoint(container: Rect, px: number, py: number): { x: number; y: number } {
  return {
    x: container.x + container.w * px,
    y: container.y + container.h * py,
  };
}

function buildFallbackLayout(frame: Rect, safeTop: number, safeBottom: number): StageZoneLayout {
  const safeFrame: Rect = {
    x: frame.x,
    y: frame.y + safeTop,
    w: frame.w,
    h: Math.max(360, frame.h - safeTop - safeBottom),
  };
  const topRect = relRect(safeFrame, 0, 0.0, 1, 0.135);
  const pauseRect = relRect(topRect, 0.021, 0.06, 0.072, 0.27);
  const progressLabelPt = relPoint(topRect, 0.979, 0.43);

  const trainDockRect = relRect(safeFrame, 0, 0.140, 1, 0.210);
  const dockPanelRect = relRect(trainDockRect, 0.016, 0.02, 0.968, 0.96);
  const trainCarriageRect = relRect(trainDockRect, 0.024, 0.04, 0.952, 0.92);

  const broadcastRect = relRect(safeFrame, 0, 0.355, 1, 0.075);
  const attendantBarRect = relRect(broadcastRect, 0.016, 0.04, 0.968, 0.92);

  const middleRect = relRect(safeFrame, 0, 0.435, 1, 0.365);
  const panelRect = relRect(middleRect, 0.024, 0.008, 0.952, 0.984);

  const bottomRect = relRect(safeFrame, 0, 0.805, 1, 0.185);
  const propsBarRect = relRect(bottomRect, 0.024, 0.08, 0.952, 0.84);
  const pGapPct = 0.018;
  const pBtnWPct = (1 - pGapPct * 3) / 4;

  return {
    safeFrame,
    topHeaderZone: {
      rect: topRect,
      headerBgRect: relRect(topRect, 0, 0, 1, 0.735),
      pauseRect,
      timerRect: relRect(topRect, 0.854, 0.06, 0.125, 0.27),
      muteRect: relRect(topRect, 0.773, 0.06, 0.070, 0.27),
      dialectRect: relRect(topRect, 0.618, 0.06, 0.144, 0.27),
      titleLeftX: Math.round(topRect.x + topRect.w * 0.106),
      titleCenterY: pauseRect.y + pauseRect.h * 0.5,
      stopsAreaRect: relRect(topRect, 0.021, 0.38, 0.705, 0.26),
      progressBarRect: relRect(topRect, 0.744, 0.525, 0.235, 0.105),
      progressLabelX: progressLabelPt.x,
      progressLabelY: progressLabelPt.y,
      tickerRect: relRect(topRect, 0.021, 0.765, 0.958, 0.22),
    },
    middleQueueZone: {
      rect: middleRect,
      panelRect,
      hazardRect: relRect(panelRect, 0.006, 0.008, 0.988, 0.028),
      subHeaderRect: relRect(panelRect, 0.018, 0.042, 0.964, 0.062),
      tracksAreaRect: relRect(panelRect, 0.018, 0.112, 0.964, 0.870),
    },
    bottomDispatchZone: {
      rect: bottomRect,
      dockPanelRect,
      trainCarriageRect,
      trainHeaderRect: relRect(trainCarriageRect, 0.006, 0.02, 0.910, 0.21),
      trainCabRect: relRect(trainCarriageRect, 0.920, 0.02, 0.074, 0.96),
      seatAreaRect: relRect(trainCarriageRect, 0.022, 0.26, 0.884, 0.68),
      attendantBarRect,
      evictBtnRect: relRect(attendantBarRect, 0.715, 0.10, 0.272, 0.80),
      propsBarRect,
      propRects: [0, 1, 2, 3].map((idx) =>
        relRect(propsBarRect, idx * (pBtnWPct + pGapPct), 0, pBtnWPct, 1)
      ),
    },
  };
}

export function renderGameStage(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number,
  layoutArg?: StageZoneLayout
): StageVoiceAnchors {
  const layout = layoutArg ?? buildFallbackLayout(frame, safeTop, safeBottom);
  const { x: fx, y: fy, w: fw, h: fh } = frame;

  // Background metro station backdrop
  const bg = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  bg.addColorStop(0, '#161E34');
  bg.addColorStop(0.5, '#1B2540');
  bg.addColorStop(1, '#101524');
  ctx.fillStyle = bg;
  ctx.fillRect(fx, fy, fw, fh);

  // Subtle screen shake offset for combo ejection / shout / hogger eviction
  let shakeX = 0;
  let shakeY = 0;
  if (core.shakeTimeLeft > 0) {
    const mag = core.shakeIntensity * Math.min(1, core.shakeTimeLeft / 0.2);
    shakeX = Math.sin(core.clockTime * 72) * mag;
    shakeY = Math.cos(core.clockTime * 59) * mag * 0.7;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();
  ctx.translate(shakeX, shakeY);

  const { topHeaderZone, middleQueueZone, bottomDispatchZone } = layout;

  const defaultMegaAnchor = relPoint(bottomDispatchZone.attendantBarRect, 0.16, 0.15);
  const voiceAnchors: StageVoiceAnchors = {
    megaphone: { cx: defaultMegaAnchor.x + shakeX, topY: defaultMegaAnchor.y + shakeY },
    byPassengerId: new Map(),
    bySeatIndex: new Map(),
    byLanePos: new Map(),
  };

  /* ==================== 1. 顶部信息栏 (TOP HEADER ZONE: 0% - 15.5%) ==================== */
  const hdrBg = topHeaderZone.headerBgRect;
  ctx.fillStyle = '#182036';
  ctx.fillRect(hdrBg.x, hdrBg.y, hdrBg.w, hdrBg.h);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(hdrBg.x, hdrBg.y + hdrBg.h - 2, hdrBg.w, 2);

  // Row 1: Pause | Stage Title | Ticket Box | Dialect | Mute | Timer
  drawPixelButton(
    ctx,
    topHeaderZone.pauseRect,
    '',
    '#334155',
    hits.activePressId === 'hud-pause',
    {
      icon: 'pause',
      iconSize: Math.max(10, Math.round(topHeaderZone.pauseRect.h * 0.48)),
    }
  );
  hits.addButton('hud-pause', topHeaderZone.pauseRect, () => core.pauseGame());

  const timerRect = topHeaderZone.timerRect;
  const isUrgent = core.timeLeft !== null && core.timeLeft <= 10;
  drawPixelBox(ctx, timerRect, isUrgent ? '#7F1D1D' : '#1E293B', {
    borderColor: isUrgent ? '#F87171' : '#14161C',
    shadowOffset: 1,
    radius: 2,
  });
  ctx.fillStyle = isUrgent ? '#FCA5A5' : '#F8FAFC';
  ctx.font = fontSpec(11, 800, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    core.timeLeft === null ? '∞教学' : `${core.timeLeft}s`,
    timerRect.x + timerRect.w / 2,
    timerRect.y + timerRect.h / 2 + 0.5
  );

  drawPixelButton(
    ctx,
    topHeaderZone.muteRect,
    '',
    core.save.muted ? '#4C1D30' : '#263252',
    hits.activePressId === 'hud-mute',
    {
      icon: core.save.muted ? 'sound_off' : 'sound_on',
      iconSize: Math.max(11, Math.round(topHeaderZone.muteRect.h * 0.5)),
    }
  );
  hits.addButton('hud-mute', topHeaderZone.muteRect, () => core.toggleMute());

  const dialect = core.save.dialect ?? 'mandarin';
  drawPixelButton(
    ctx,
    topHeaderZone.dialectRect,
    DIALECT_LABELS[dialect],
    '#1E3A8A',
    hits.activePressId === 'hud-dialect',
    {
      fontSize: 9.5,
      textColor: '#FEF08A',
      icon: 'megaphone',
      iconSize: Math.max(9, Math.round(topHeaderZone.dialectRect.h * 0.40)),
    }
  );
  hits.addButton('hud-dialect', topHeaderZone.dialectRect, () => core.cycleDialect());

  // Dynamically sized Tickets Box anchored cleanly left of dialectRect
  const tickStr = `${core.save.tickets}`;
  ctx.font = fontSpec(10, 800, true);
  const tickNumW = ctx.measureText(tickStr).width;
  const minTickW = Math.round(topHeaderZone.rect.w * 0.115);
  const tickW = Math.max(minTickW, Math.ceil(tickNumW) + 21);
  const tickGap = Math.max(3, Math.round(topHeaderZone.rect.w * 0.010));
  const tickX = topHeaderZone.dialectRect.x - tickW - tickGap;
  const titleX = topHeaderZone.titleLeftX;
  const titleMaxW = Math.max(40, tickX - titleX - tickGap);

  if (tickX > titleX + 40) {
    const tickBox: Rect = {
      x: tickX,
      y: topHeaderZone.pauseRect.y,
      w: tickW,
      h: topHeaderZone.pauseRect.h,
    };
    drawPixelBox(ctx, tickBox, '#0F172A', {
      borderColor: '#475569',
      shadowOffset: 1,
      radius: 2,
    });
    drawTicketIcon(ctx, tickBox.x + 9, tickBox.y + tickBox.h / 2, 10);
    ctx.fillStyle = '#FCD34D';
    ctx.font = fontSpec(10, 800, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tickStr, tickBox.x + 16, tickBox.y + tickBox.h / 2 + 0.5);
  }

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(11, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const stageTitle = core.isEndless
    ? `无尽 第${core.endlessWave}站`
    : `第${core.currentLevelId}关·${core.routeName}`;
  drawTextEllipsis(ctx, stageTitle, titleX, topHeaderZone.titleCenterY + 0.5, titleMaxW);

  // Row 2: Percentage-spaced Route Stop Chips + Delivery Progress
  const stopsArea = topHeaderZone.stopsAreaRect;
  const stopCount = Math.max(1, core.routeStops.length);
  const stopGapPct = 0.014;
  const chipWPct = Math.min(0.20, (1 - stopGapPct * (stopCount - 1)) / stopCount);
  core.routeStops.forEach((stopId, idx) => {
    const d = DESTINATIONS[stopId];
    const isSkipped = core.skippedStops.includes(stopId);
    const isActive = idx === core.activeStopIndex && !isSkipped;
    const sr = relRect(stopsArea, idx * (chipWPct + stopGapPct), 0, chipWPct, 0.92);
    drawPixelBox(ctx, sr, isSkipped ? '#334155' : d.hex, {
      borderColor: isActive ? '#FACC15' : '#14161C',
      borderWidth: isActive ? 2 : 1.5,
      shadowOffset: 1,
      radius: 2,
      highlightTop: isSkipped ? undefined : 'rgba(255,255,255,0.22)',
    });
    if (isSkipped) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = fontSpec(9, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('跳站', sr.x + sr.w / 2, sr.y + sr.h / 2 + 0.5);
    } else {
      const iconPt = relPoint(sr, 0.21, 0.5);
      const labelPt = relPoint(sr, 0.35, 0.52);
      drawDestinationIcon(ctx, stopId, iconPt.x, iconPt.y, Math.min(10, Math.round(sr.h * 0.46)));
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(9.5, 800);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.shortName, labelPt.x, labelPt.y, Math.max(14, sr.w * 0.60));
    }
    if (isActive) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sr.x + Math.round(sr.w * 0.12), sr.y + sr.h + 1, Math.round(sr.w * 0.76), 2);
    }
  });

  const curDel = core.isEndless ? core.waveDelivered : core.delivered;
  const targetDel = core.isEndless ? core.waveTarget : core.currentLevel.targetDelivered;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = fontSpec(9.5, 800, true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    core.isEndless ? `${core.stopsCleared}站·${curDel}/${targetDel}` : `送达 ${curDel}/${targetDel}`,
    topHeaderZone.progressLabelX,
    topHeaderZone.progressLabelY
  );
  drawProgressBar(
    ctx,
    topHeaderZone.progressBarRect,
    curDel / Math.max(1, targetDel),
    '#34D399'
  );

  // Row 3: Compact Notice / Live Station Ticker Bar (inside Top Header Zone)
  const tickerRect = topHeaderZone.tickerRect;
  if (core.activePropMode) {
    drawPixelBox(ctx, tickerRect, '#7C2D12', { borderColor: '#FB923C', shadowOffset: 1, radius: 2 });
    const iconPt = relPoint(tickerRect, 0.035, 0.5);
    drawPixelIcon(
      ctx,
      core.activePropMode === 'swap' ? 'swap' : 'door_exit',
      iconPt.x,
      iconPt.y,
      Math.min(12, Math.round(tickerRect.h * 0.55))
    );
    ctx.fillStyle = '#FEF3C7';
    ctx.font = fontSpec(10, 800);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextEllipsis(
      ctx,
      core.activePropMode === 'swap'
        ? core.swapFirstPick
          ? '请再点击第 2 位候车乘客完成换位'
          : '【挤一挤】点击中部队列任意第 1 位乘客'
        : '【请下车】点击底部列车乘客请下车（霸座用广播）',
      tickerRect.x + tickerRect.w * 0.075,
      tickerRect.y + tickerRect.h * 0.52,
      tickerRect.w * 0.76
    );
    const cancelRect = relRect(tickerRect, 0.855, 0.10, 0.132, 0.80);
    drawPixelButton(ctx, cancelRect, '取消', '#475569', hits.activePressId === 'prop-cancel', {
      fontSize: 9.5,
    });
    hits.addButton('prop-cancel', cancelRect, () => core.cancelPropMode());
  } else if (core.bannerFeedback) {
    const toneBg =
      core.bannerFeedback.tone === 'emerald'
        ? '#065F46'
        : core.bannerFeedback.tone === 'teal'
          ? '#115E59'
          : core.bannerFeedback.tone === 'rose'
            ? '#7F1D1D'
            : '#78350F';
    const toneBorder =
      core.bannerFeedback.tone === 'emerald'
        ? '#34D399'
        : core.bannerFeedback.tone === 'teal'
          ? '#2DD4BF'
          : core.bannerFeedback.tone === 'rose'
            ? '#F87171'
            : '#FBBF24';
    drawPixelBox(ctx, tickerRect, toneBg, {
      borderColor: toneBorder,
      shadowOffset: 1,
      radius: 2,
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(10, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextEllipsis(
      ctx,
      core.bannerFeedback.text,
      tickerRect.x + tickerRect.w * 0.5,
      tickerRect.y + tickerRect.h * 0.52,
      tickerRect.w * 0.92,
      'center'
    );
  } else if (core.hintResult) {
    const fastStrobe = Math.sin(core.clockTime * 28) > 0;
    drawPixelBox(ctx, tickerRect, '#4C1D95', {
      borderColor: fastStrobe ? '#F5D0FE' : '#C084FC',
      borderWidth: 2,
      shadowOffset: 2,
      radius: 2,
    });
    const iconPt = relPoint(tickerRect, 0.035, 0.5);
    drawPixelIcon(ctx, 'bulb', iconPt.x, iconPt.y, 11);
    ctx.fillStyle = fastStrobe ? '#FFFFFF' : '#FEF08A';
    ctx.font = fontSpec(10, 800);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextEllipsis(
      ctx,
      core.hintResult.message,
      tickerRect.x + tickerRect.w * 0.075,
      tickerRect.y + tickerRect.h * 0.52,
      tickerRect.w * 0.89,
      'left'
    );
  } else if (core.currentLevel.tutorialTip && !core.isEndless) {
    drawPixelBox(ctx, tickerRect, '#1E293B', {
      borderColor: '#38BDF8',
      shadowOffset: 1,
      radius: 2,
    });
    ctx.fillStyle = '#BAE6FD';
    ctx.font = fontSpec(9.5, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextEllipsis(
      ctx,
      core.currentLevel.tutorialTip,
      tickerRect.x + tickerRect.w * 0.5,
      tickerRect.y + tickerRect.h * 0.52,
      tickerRect.w * 0.92,
      'center'
    );
  } else {
    const activeStopId = core.routeStops[core.activeStopIndex] ?? core.routeStops[0];
    const activeStop = activeStopId ? DESTINATIONS[activeStopId] : null;
    drawPixelBox(ctx, tickerRect, '#131B2E', {
      borderColor: '#334155',
      borderWidth: 1,
      shadowOffset: 0,
      radius: 2,
    });
    if (activeStop) {
      const badgeBox = relRect(tickerRect, 0.018, 0.18, 0.042, 0.64);
      ctx.fillStyle = activeStop.hex;
      ctx.fillRect(badgeBox.x, badgeBox.y, badgeBox.w, badgeBox.h);
      drawDestinationIcon(
        ctx,
        activeStop.id,
        badgeBox.x + badgeBox.w / 2,
        badgeBox.y + badgeBox.h / 2,
        Math.min(10, badgeBox.h - 2)
      );
    }
    ctx.fillStyle = '#CBD5E1';
    ctx.font = fontSpec(9.5, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const statusText = activeStop
      ? `停靠【${activeStop.name}】· 点击中部黄框首排进底部调度槽`
      : '点击中部黄框首排乘客进底部调度槽，凑齐3人即喷射';
    drawTextEllipsis(
      ctx,
      statusText,
      tickerRect.x + tickerRect.w * 0.075,
      tickerRect.y + tickerRect.h * 0.52,
      tickerRect.w * 0.90,
      'left'
    );
  }

  /* ==================== 3. 中部队列区 (MIDDLE QUEUE ZONE: 40.5% - 80%) ==================== */
  const lanesPanel = middleQueueZone.panelRect;
  drawPixelBox(ctx, lanesPanel, '#222C45', { borderWidth: 2, shadowOffset: 3, radius: 3 });

  const subHdr = middleQueueZone.subHeaderRect;
  ctx.fillStyle = '#93C5FD';
  ctx.font = fontSpec(9.5, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('站台候车队列 · 从上至下排队进顶端车厢', subHdr.x + 2, subHdr.y + subHdr.h * 0.5);

  const waitingTotal = core.lanes.reduce((sum, col) => sum + col.length, 0);
  if (core.surgePool.length > 0) {
    const surgePill = relRect(subHdr, 0.72, 0.05, 0.28, 0.90);
    drawPixelBox(ctx, surgePill, '#0369A1', { borderColor: '#38BDF8', shadowOffset: 1, radius: 2 });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(9, 800, true);
    ctx.textAlign = 'center';
    ctx.fillText(`潮汐后备 ${core.surgePool.length}`, surgePill.x + surgePill.w / 2, surgePill.y + surgePill.h * 0.52);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = fontSpec(9, 700, true);
    ctx.textAlign = 'right';
    ctx.fillText(`候车 ${waitingTotal}人`, subHdr.x + subHdr.w - 2, subHdr.y + subHdr.h * 0.5);
  }

  // Safety yellow-black hazard stripe at TOP edge of platform queue zone facing the train above
  drawHazardStripes(ctx, middleQueueZone.hazardRect, '#FACC15', '#1E293B');

  const tracksArea = middleQueueZone.tracksAreaRect;
  const laneCount = Math.max(1, core.lanes.length);
  const laneGapPct = 0.016;
  const colWPct = (1 - laneGapPct * (laneCount - 1)) / laneCount;
  const hasAnyOverflow = core.lanes.some((c) => c.length > 5);
  const approxRowPx = 46;
  const footerRatio = hasAnyOverflow ? 0.08 : 0.015;
  const maxShowPerCol = Math.max(3, Math.min(5, Math.floor((tracksArea.h * (1 - footerRatio)) / approxRowPx)));
  const finalHasOverflow = core.lanes.some((c) => c.length > maxShowPerCol);

  core.lanes.forEach((col, laneIdx) => {
    const trackRect = relRect(tracksArea, laneIdx * (colWPct + laneGapPct), 0, colWPct, 1);

    ctx.fillStyle = '#172035';
    ctx.fillRect(trackRect.x, trackRect.y, trackRect.w, trackRect.h);
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1;
    ctx.strokeRect(trackRect.x, trackRect.y, trackRect.w, trackRect.h);

    const gateW = Math.min(26, Math.max(16, Math.round(trackRect.w * 0.28)));
    const gateRect: Rect = {
      x: Math.round(trackRect.x + trackRect.w / 2 - gateW / 2),
      y: middleQueueZone.hazardRect.y - 1,
      w: gateW,
      h: middleQueueZone.hazardRect.h + 2,
    };
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(gateRect.x, gateRect.y, gateRect.w, gateRect.h);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1;
    ctx.strokeRect(gateRect.x, gateRect.y, gateRect.w, gateRect.h);
    drawDownPixelChevron(
      ctx,
      gateRect.x + gateRect.w / 2,
      gateRect.y + gateRect.h / 2,
      col.length > 0 ? '#FACC15' : '#475569'
    );

    const isHintLane =
      core.hintResult?.laneIndices?.includes(laneIdx) ||
      (core.hintResult?.type === 'board' && core.hintResult.laneIndices?.[0] === laneIdx);
    const boardable = core.canBoardLane(laneIdx);

    const cardsArea = relRect(
      trackRect,
      0.038,
      finalHasOverflow ? 0.014 : 0.014,
      0.924,
      finalHasOverflow ? 0.90 : 0.972
    );
    const visibleCount = Math.min(col.length, maxShowPerCol);
    const rowHPct = 1 / Math.max(3, maxShowPerCol);
    const cardGapPct = rowHPct * 0.075;

    // 队列自上而下延伸：posIdx=0（可上车首排）在最顶部紧贴安全线，后续向下排
    for (let posIdx = 0; posIdx < visibleCount; posIdx++) {
      const p = col[posIdx];
      const rowSlot = posIdx;
      const cardRect = relRect(cardsArea, 0, rowSlot * rowHPct, 1, rowHPct - cardGapPct);
      const isFront = posIdx === 0;
      const isSwapPick =
        core.swapFirstPick?.laneIdx === laneIdx && core.swapFirstPick?.posIdx === posIdx;
      const isSwapMode = core.activePropMode === 'swap';
      const canPairWithNext =
        isFront &&
        p.pairId &&
        col[1]?.pairId === p.pairId &&
        !(p.frozenClicksLeft ?? 0) &&
        !(col[1]?.frozenClicksLeft ?? 0);

      let cardBg = isFront ? '#FEF9C3' : '#334155';
      if (p.role === 'hogger') cardBg = isFront ? '#7F1D1D' : '#451A1A';
      else if (p.isVip) cardBg = isFront ? '#FEF08A' : '#422006';
      else if ((p.frozenClicksLeft ?? 0) > 0) cardBg = '#164E63';
      else if (p.subclassType === 'lovey_dovey_couple') cardBg = isFront ? '#FCE7F3' : '#4A1936';
      else if (p.subclassType === 'sunglasses_kid') cardBg = isFront ? '#FFEDD5' : '#432010';
      else if (p.subclassType === 'thermos_uncle') cardBg = isFront ? '#FEF3C7' : '#3F2E18';

      const isCutInAlert =
        core.cutInAlert !== null &&
        (core.cutInAlert.passengerId === p.id ||
          (core.cutInAlert.laneIdx === laneIdx && core.cutInAlert.posIdx === posIdx));
      const alertBlink = isCutInAlert && Math.sin(core.clockTime * 16) > 0;

      drawPixelBox(ctx, cardRect, cardBg, {
        borderColor: isCutInAlert
          ? (alertBlink ? '#EF4444' : '#FACC15')
          : isSwapPick
            ? '#34D399'
            : isHintLane && isFront
              ? '#C084FC'
              : isFront && boardable
                ? '#FACC15'
                : '#14161C',
        borderWidth: isCutInAlert || isSwapPick || (isHintLane && isFront) ? 2.5 : isFront ? 2 : 1,
        shadowOffset: isFront ? 2 : 1,
        radius: 2,
      });

      if (isHintLane && isFront) {
        let hintStepTag = '建议上车';
        if (core.hintResult?.type === 'board' && core.hintResult.laneIndices) {
          const stepIdx = core.hintResult.laneIndices.indexOf(laneIdx);
          if (stepIdx === 0) {
            hintStepTag = core.hintResult.laneIndices.length > 1 ? '第1步·上车' : '建议上车';
          } else if (stepIdx > 0) {
            hintStepTag = `第${stepIdx + 1}步·上车`;
          }
        } else if (core.hintResult?.type === 'swap') {
          hintStepTag = '建议换位';
        }
        drawNeonPixelHalo(ctx, cardRect, core.clockTime, {
          theme: 'purple',
          tag: hintStepTag,
          showPointer: true,
        });
      } else if (isSwapPick) {
        drawNeonPixelHalo(ctx, cardRect, core.clockTime, {
          theme: 'emerald',
          tag: '已选中',
          showPointer: true,
        });
      }

      if (isCutInAlert) {
        const cutRect = relRect(cardRect, 0.03, -0.10, 0.45, 0.27);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(cutRect.x, cutRect.y, cutRect.w, cutRect.h);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1;
        ctx.strokeRect(cutRect.x, cutRect.y, cutRect.w, cutRect.h);
        drawPixelIcon(ctx, 'lightning', cutRect.x + cutRect.w * 0.22, cutRect.y + cutRect.h * 0.5, 9);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = fontSpec(7.5, 800);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('插队', cutRect.x + cutRect.w * 0.38, cutRect.y + cutRect.h * 0.52);
      }

      if (canPairWithNext) {
        const bracketRect = relRect(cardRect, 0.93, 0.5, 0.055, 1.08);
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(bracketRect.x, bracketRect.y, bracketRect.w, bracketRect.h);
        ctx.fillRect(bracketRect.x - 3, bracketRect.y, 4, 2);
        ctx.fillRect(bracketRect.x - 3, bracketRect.y + bracketRect.h - 2, 4, 2);
      }

      const spritePt = relPoint(cardRect, 0.27, 0.53);
      const badgePt = relPoint(cardRect, 0.82, 0.23);
      const spriteSize = Math.min(cardRect.h * 0.80, cardRect.w * 0.44);
      drawPixelPassenger(ctx, p, spritePt.x, spritePt.y, spriteSize, core.clockTime);
      drawOverheadBadge(ctx, p, badgePt.x, badgePt.y, true);

      const tagIcon: PixelIconId | null =
        (p.frozenClicksLeft ?? 0) > 0
          ? 'snowflake'
          : p.subclassType === 'thermos_uncle'
            ? 'thermos'
            : p.subclassType === 'sunglasses_kid'
              ? 'sunglasses'
              : p.subclassType === 'lovey_dovey_couple'
                ? 'heart'
                : null;
      const tagText =
        (p.frozenClicksLeft ?? 0) > 0
          ? `冻${p.frozenClicksLeft}`
          : p.isVip
            ? `VIP${p.vipShiftSeconds ?? 5}s`
            : p.role === 'hogger' || p.subclassType === 'seat_hogger'
              ? '霸座'
              : p.subclassType === 'thermos_uncle'
                ? '大爷'
                : p.subclassType === 'sunglasses_kid'
                  ? p.role === 'cutter'
                    ? `挤${p.cutterMovesLeft ?? 2}`
                    : '熊孩'
                  : p.subclassType === 'lovey_dovey_couple'
                    ? '情侣'
                    : p.role === 'cutter'
                      ? `挤${p.cutterMovesLeft ?? 3}`
                      : getPassengerSeatCost(p) === 2
                        ? '占2座'
                        : p.pairId
                          ? '牵手'
                          : SHORT_PROFESSION_LABELS[p.profession] ?? PROFESSIONS[p.profession].name.slice(0, 2);

      const tagAnchor = relPoint(cardRect, 0.945, 0.82);
      ctx.fillStyle = isFront && p.role !== 'hogger' && !(p.frozenClicksLeft ?? 0) ? '#1E293B' : '#E2E8F0';
      ctx.font = fontSpec(8.5, 800);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, tagAnchor.x, tagAnchor.y);
      if (tagIcon) {
        const tagW = ctx.measureText(tagText).width;
        drawPixelIcon(ctx, tagIcon, tagAnchor.x - tagW - 5.5, tagAnchor.y, 8);
      }

      const laneAnchor: VoiceAnchorPoint = {
        cx: spritePt.x + shakeX,
        topY: cardRect.y + shakeY,
      };
      voiceAnchors.byPassengerId.set(p.id, laneAnchor);
      voiceAnchors.byLanePos.set(`${laneIdx}:${posIdx}`, laneAnchor);

      if (isSwapMode) {
        hits.addButton(`swap-${laneIdx}-${posIdx}`, cardRect, () => core.selectForSwap(laneIdx, posIdx));
      } else if (isFront) {
        hits.addButton(`board-lane-${laneIdx}`, cardRect, () => core.boardFromLane(laneIdx));
      }
    }

    if (col.length > visibleCount) {
      const bottomOverflowPt = relPoint(trackRect, 0.5, 0.955);
      ctx.fillStyle = '#94A3B8';
      ctx.font = fontSpec(9.5, 800, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${col.length - visibleCount} 排队`, bottomOverflowPt.x, bottomOverflowPt.y);
    }

    if (col.length === 0) {
      const emptyPt = relPoint(trackRect, 0.5, 0.5);
      ctx.fillStyle = '#475569';
      ctx.font = fontSpec(10, 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('空道', emptyPt.x, emptyPt.y);
    }
  });

  /* ==================== 3. 底部调度槽区 (BOTTOM DISPATCH ZONE: 62.5% - 98.5%) ==================== */
  drawPixelBox(ctx, bottomDispatchZone.dockPanelRect, '#131A2C', {
    borderColor: '#2B3654',
    borderWidth: 1.5,
    shadowOffset: 2,
    radius: 4,
  });

  // 3A. 列车调度槽 (Train Carriage Slots)
  const trainRect = bottomDispatchZone.trainCarriageRect;
  const seatAreaRect = bottomDispatchZone.seatAreaRect;
  const trainSlide = core.getTrainSlideOffset() * fw;
  const modelId = core.save.equippedTrainModel ?? 'classic_blue';
  const model = TRAIN_MODELS[modelId] ?? TRAIN_MODELS.classic_blue;
  const decors = core.save.equippedDecorations ?? {};
  const usedSeatUnits = getUsedSeats(core.seats);

  ctx.save();
  ctx.translate(trainSlide, 0);

  // Subtle rail line underneath live train carriage
  ctx.fillStyle = '#0B1120';
  ctx.fillRect(trainRect.x + 2, trainRect.y + trainRect.h + 1, trainRect.w - 4, 3);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(trainRect.x + 6, trainRect.y + trainRect.h + 2, trainRect.w - 12, 1);

  // Model-specific roof silhouette details behind/above carriage hull
  if (modelId === 'retro_dawn') {
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.8;
    const px = trainRect.x + trainRect.w * 0.28;
    const py = trainRect.y + 1;
    ctx.beginPath();
    ctx.moveTo(px - 10, py);
    ctx.lineTo(px, py - 7);
    ctx.lineTo(px + 10, py);
    ctx.moveTo(px - 7, py - 7);
    ctx.lineTo(px + 7, py - 7);
    ctx.stroke();
  } else if (modelId === 'sakura_tram') {
    const sky = relRect(trainRect, 0.14, -0.025, 0.62, 0.035);
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(sky.x, sky.y, sky.w, sky.h);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(sky.x + 6, sky.y + 1, Math.max(8, sky.w - 12), Math.max(1, sky.h - 2));
  }

  drawPixelBox(ctx, trainRect, model.bodyBg, {
    borderWidth: 2.5,
    shadowOffset: 3,
    radius: 4,
  });

  // Header strip & driver cab (percentage coordinates)
  const tHdr = bottomDispatchZone.trainHeaderRect;
  const tCab = bottomDispatchZone.trainCabRect;
  ctx.fillStyle = model.headerBg;
  ctx.fillRect(tHdr.x, tHdr.y, trainRect.w - 4, tHdr.h);
  ctx.fillStyle = model.cabBg;
  ctx.fillRect(tCab.x, tCab.y, tCab.w, tCab.h);
  const cabWin = relRect(tCab, 0.18, 0.08, 0.64, 0.18);
  ctx.fillStyle = model.windowBg;
  ctx.fillRect(cabWin.x, cabWin.y, cabWin.w, cabWin.h);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(cabWin.x + 2, cabWin.y + 2, Math.max(2, cabWin.w * 0.35), Math.max(2, cabWin.h * 0.35));

  // Model-specific live carriage liveries & signature headlights
  ctx.fillStyle = model.stripeColor;
  ctx.fillRect(trainRect.x + 3, trainRect.y + trainRect.h - 6, trainRect.w - 6, 3);

  if (modelId === 'retro_dawn') {
    // Brass round cyclops lamp on cab
    const lamp = relRect(tCab, 0.24, 0.68, 0.52, 0.12);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(lamp.x, lamp.y, lamp.w, lamp.h);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(lamp.x + 2, lamp.y + 2, Math.max(2, lamp.w - 4), Math.max(2, lamp.h - 4));
  } else if (modelId === 'sakura_tram') {
    // Cherry petals dotted along header rim
    ctx.fillStyle = '#F9A8D4';
    for (const pxPct of [0.38, 0.50, 0.62, 0.72]) {
      ctx.fillRect(Math.round(tHdr.x + tHdr.w * pxPct), tHdr.y + tHdr.h - 4, 4, 3);
    }
  } else if (modelId === 'ocean_express') {
    ctx.fillStyle = '#FFFFFF';
    for (const pxPct of [0.36, 0.48, 0.60]) {
      ctx.fillRect(Math.round(tHdr.x + tHdr.w * pxPct), tHdr.y + tHdr.h - 4, 14, 2);
    }
    ctx.fillStyle = '#67E8F9';
    ctx.fillRect(tCab.x + 4, tCab.y + tCab.h * 0.74, tCab.w - 8, 4);
  } else if (modelId === 'midnight_gold') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(tCab.x, tCab.y + 2, 2, tCab.h - 4);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.beginPath();
    ctx.moveTo(tCab.x + tCab.w - 1, tCab.y + tCab.h * 0.74);
    ctx.lineTo(tCab.x + tCab.w + 18, tCab.y + tCab.h * 0.58);
    ctx.lineTo(tCab.x + tCab.w + 18, tCab.y + tCab.h * 0.92);
    ctx.closePath();
    ctx.fill();
  } else if (modelId === 'neon_night') {
    const pulse = Math.sin(core.clockTime * 6) > 0;
    ctx.fillStyle = pulse ? '#22D3EE' : '#F472B6';
    ctx.fillRect(trainRect.x + 2, trainRect.y + trainRect.h - 3, trainRect.w - 4, 3);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
    ctx.fillRect(trainRect.x + 4, trainRect.y + trainRect.h, trainRect.w - 8, 4);
  } else if (modelId === 'starlight_bullet') {
    ctx.fillStyle = '#FEF08A';
    for (const pxPct of [0.38, 0.47, 0.58, 0.69]) {
      ctx.fillRect(Math.round(tHdr.x + tHdr.w * pxPct), tHdr.y + 4, 3, 3);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tCab.x + 4, tCab.y + tCab.h * 0.74, tCab.w - 8, 4);
  } else {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(tCab.x + 4, tCab.y + tCab.h * 0.74, tCab.w - 8, 4);
  }

  if (core.strobeTimeLeft > 0) {
    ctx.fillStyle =
      Math.sin(core.clockTime * 28) > 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.3)';
    ctx.fillRect(trainRect.x + 2, trainRect.y + 2, trainRect.w - 4, trainRect.h - 4);
  }

  // Prominent Equipped Decorations on Live Gameplay Train
  if (decors.side === 'side_neon') {
    const pulse = Math.sin(core.clockTime * 6) > 0;
    const sStripe = relRect(trainRect, 0.02, 0.94, 0.89, 0.05);
    ctx.fillStyle = pulse ? '#22D3EE' : '#A855F7';
    ctx.fillRect(sStripe.x, sStripe.y, sStripe.w, sStripe.h);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.38)';
    ctx.fillRect(sStripe.x, sStripe.y + sStripe.h, sStripe.w, 4);
  } else if (decors.side === 'side_cherry') {
    for (const rx of [0.14, 0.36, 0.58, 0.78]) {
      drawPixelDecorPreview(
        ctx,
        'side_cherry',
        trainRect.x + trainRect.w * rx,
        trainRect.y + trainRect.h - 4,
        14
      );
    }
  } else if (decors.side === 'side_banner') {
    const sBanner = relRect(trainRect, 0.03, 0.935, 0.87, 0.055);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(sBanner.x, sBanner.y, sBanner.w, sBanner.h);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(sBanner.x + 2, sBanner.y + 1, sBanner.w - 4, Math.max(2, sBanner.h - 2));
    drawPixelDecorPreview(
      ctx,
      'side_banner',
      trainRect.x + trainRect.w * 0.46,
      sBanner.y + sBanner.h / 2,
      16
    );
  }

  if (decors.front) {
    const mountPt = relPoint(tCab, 0.5, 0.52);
    const mountSz = Math.max(16, Math.min(24, Math.round(tCab.w * 0.92)));
    drawPixelBox(
      ctx,
      {
        x: Math.round(mountPt.x - mountSz * 0.58),
        y: Math.round(mountPt.y - mountSz * 0.58),
        w: Math.round(mountSz * 1.16),
        h: Math.round(mountSz * 1.16),
      },
      '#0F172A',
      { borderColor: '#FACC15', borderWidth: 1.5, shadowOffset: 1, radius: 2 }
    );
    drawPixelDecorPreview(ctx, decors.front, mountPt.x, mountPt.y, mountSz);
  }

  if (decors.roof === 'roof_cat_ears') {
    drawPixelDecorPreview(ctx, 'roof_cat_ears', trainRect.x + trainRect.w * 0.22, trainRect.y - 3, 22);
    drawPixelDecorPreview(ctx, 'roof_cat_ears', trainRect.x + trainRect.w * 0.72, trainRect.y - 3, 22);
  } else if (decors.roof === 'roof_beacon') {
    const flash = Math.sin(core.clockTime * 8) > 0;
    const bx = trainRect.x + trainRect.w * 0.48;
    const by = trainRect.y - 3;
    if (flash) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    drawPixelDecorPreview(ctx, 'roof_beacon', bx, by, 20);
  } else if (decors.roof === 'roof_lantern') {
    const sway = Math.sin(core.clockTime * 3.5) * 1.5;
    drawPixelDecorPreview(ctx, 'roof_lantern', trainRect.x + trainRect.w * 0.18 + sway, trainRect.y - 2, 20);
    drawPixelDecorPreview(ctx, 'roof_lantern', trainRect.x + trainRect.w * 0.78 - sway, trainRect.y - 2, 20);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = fontSpec(10.5, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${model.name} · 调度槽位`, tHdr.x + tHdr.w * 0.025, tHdr.y + tHdr.h * 0.52);
  ctx.fillStyle = usedSeatUnits >= core.maxSeats ? '#FCA5A5' : '#FEF08A';
  ctx.font = fontSpec(10.5, 800, true);
  ctx.textAlign = 'right';
  ctx.fillText(
    `${usedSeatUnits}/${core.maxSeats} 座${core.troublemakersFrozenSteps > 0 ? ` · 定身${core.troublemakersFrozenSteps}` : ''}`,
    tHdr.x + tHdr.w - 6,
    tHdr.y + tHdr.h * 0.52
  );

  // Seats Grid Container
  ctx.fillStyle = model.seatGridBg;
  ctx.fillRect(seatAreaRect.x, seatAreaRect.y, seatAreaRect.w, seatAreaRect.h);
  ctx.strokeStyle = '#14161C';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(seatAreaRect.x, seatAreaRect.y, seatAreaRect.w, seatAreaRect.h);

  if (core.doorOpen && core.alightingDest) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
    ctx.fillRect(seatAreaRect.x, seatAreaRect.y, seatAreaRect.w, seatAreaRect.h);
  }

  const maxSeats = Math.max(1, core.maxSeats);
  const slotGapPct = 0.013;
  const unitWPct = (1 - slotGapPct * (maxSeats + 1)) / maxSeats;
  let unitCursor = 0;

  for (let u = 0; u < maxSeats; u++) {
    const emptySlot = relRect(
      seatAreaRect,
      slotGapPct + u * (unitWPct + slotGapPct),
      0.08,
      unitWPct,
      0.84
    );
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(emptySlot.x, emptySlot.y, emptySlot.w, emptySlot.h);
    ctx.strokeStyle = 'rgba(20, 22, 28, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(emptySlot.x, emptySlot.y, emptySlot.w, emptySlot.h);
  }

  core.seats.forEach((p, seatIdx) => {
    const cost = getPassengerSeatCost(p);
    const sr = relRect(
      seatAreaRect,
      slotGapPct + unitCursor * (unitWPct + slotGapPct),
      0.06,
      cost * unitWPct + (cost - 1) * slotGapPct,
      0.88
    );
    const isAlighting = core.alightingIndices.includes(seatIdx);
    const isRemovable = core.activePropMode === 'remove';
    const isHogger = p.role === 'hogger';

    drawPixelBox(
      ctx,
      sr,
      isAlighting ? '#DCFCE7' : isHogger ? '#451A1A' : '#F8FAFC',
      {
        borderColor: isHogger
          ? '#EF4444'
          : isRemovable
            ? '#FB923C'
            : isAlighting
              ? '#10B981'
              : '#14161C',
        borderWidth: isHogger || isRemovable ? 2.5 : 1.5,
        shadowOffset: 1,
        radius: 2,
      }
    );

    const floatY = isAlighting ? -sr.h * 0.42 * Math.sin(core.alightProgress * Math.PI) : 0;
    const badgePt = relPoint(sr, 0.5, 0.16);
    const spritePt = relPoint(sr, 0.5, 0.62);
    drawOverheadBadge(ctx, p, badgePt.x, badgePt.y + floatY, true);
    drawPixelPassenger(
      ctx,
      p,
      spritePt.x,
      spritePt.y + floatY,
      Math.min(sr.h * 0.62, sr.w * 0.86),
      core.clockTime
    );

    if (isHogger) {
      const strip = relRect(sr, 0.04, 0.83, 0.92, 0.15);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(strip.x, strip.y, strip.w, strip.h);
      ctx.fillStyle = '#FEF08A';
      ctx.font = fontSpec(7.5, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('需广播', strip.x + strip.w / 2, strip.y + strip.h / 2 + 0.5);
    } else if (cost === 2) {
      const strip = relRect(sr, 0.04, 0.83, 0.92, 0.15);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(strip.x, strip.y, strip.w, strip.h);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(8, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('占2座', strip.x + strip.w / 2, strip.y + strip.h / 2 + 0.5);
    }

    const seatAnchor: VoiceAnchorPoint = {
      cx: sr.x + sr.w / 2 + trainSlide + shakeX,
      topY: sr.y + shakeY,
    };
    voiceAnchors.byPassengerId.set(p.id, seatAnchor);
    voiceAnchors.bySeatIndex.set(seatIdx, seatAnchor);

    if (isRemovable) {
      hits.addButton(`seat-remove-${seatIdx}`, sr, () => core.selectSeatToRemove(seatIdx));
    }

    unitCursor += cost;
  });

  // Ejection particles
  for (const pt of core.ejectParticles) {
    const px = trainRect.x + pt.x * trainRect.w;
    const py = trainRect.y + pt.y * trainRect.h;
    ctx.save();
    ctx.globalAlpha = clamp01(pt.life / pt.maxLife);
    if (pt.kind === 'passenger') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size);
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();
  }

  // Combo burst stamp
  if (core.comboStamp) {
    const stampRect = relRect(trainRect, 0.18, -0.04, 0.64, 0.22);
    drawPixelBox(ctx, stampRect, '#DC2626', { borderColor: '#FACC15', borderWidth: 2, shadowOffset: 2 });
    ctx.fillStyle = '#FEF08A';
    ctx.font = fontSpec(11.5, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(core.comboStamp.text, stampRect.x + stampRect.w / 2, stampRect.y + stampRect.h / 2 + 0.5);
  }

  ctx.restore(); // end train slide

  // 3B. 站务广播驱逐条 (Attendant Megaphone Bar)
  const uncleRect = bottomDispatchZone.attendantBarRect;
  const evictRect = bottomDispatchZone.evictBtnRect;
  drawPixelBox(ctx, uncleRect, '#1E293B', { borderColor: '#475569', shadowOffset: 2, radius: 3 });

  const seatedHoggerCount = core.getSeatedHoggerCount();
  const evictReady = seatedHoggerCount > 0 && core.broadcastEvictLeft > 0;
  const evictPulse = evictReady && Math.sin(core.clockTime * 9) > 0;
  const evictDisabled = core.broadcastEvictLeft <= 0;

  drawPixelButton(
    ctx,
    evictRect,
    '广播驱逐',
    evictReady ? (evictPulse ? '#EF4444' : '#DC2626') : '#334155',
    hits.activePressId === 'skill-broadcast-evict',
    {
      fontSize: 10,
      icon: 'megaphone',
      iconSize: 11,
      subLabel:
        core.broadcastEvictLeft <= 0
          ? '次数已尽'
          : seatedHoggerCount > 0
            ? `驱逐×${seatedHoggerCount} (剩${core.broadcastEvictLeft})`
            : `待命 · 剩${core.broadcastEvictLeft}`,
      disabled: evictDisabled,
      ringColor: evictReady ? '#FACC15' : undefined,
    }
  );
  if (!evictDisabled || seatedHoggerCount > 0) {
    hits.addButton('skill-broadcast-evict', evictRect, () => core.activateBroadcastEvict());
  }

  const portraitPt = relPoint(uncleRect, 0.062, 0.54);
  drawPixelPassenger(
    ctx,
    { id: 'hud-uncle', destination: null, profession: 'inspector', role: 'normal' },
    portraitPt.x,
    portraitPt.y,
    Math.min(30, uncleRect.h * 0.72),
    core.clockTime
  );

  const megaAnchorPt = relPoint(uncleRect, 0.16, 0.0);
  voiceAnchors.megaphone = {
    cx: megaAnchorPt.x + shakeX,
    topY: megaAnchorPt.y + shakeY,
  };

  const megaIconPt = relPoint(uncleRect, 0.135, 0.30);
  const labelPt = relPoint(uncleRect, 0.160, 0.30);
  const quotePt = relPoint(uncleRect, 0.120, 0.70);
  const quoteText =
    core.activeVoiceBubble?.text ??
    core.attendantQuote?.text ??
    '站务大叔：点击中部黄框首排进调度槽，凑齐三人立刻喷射下车！';
  drawPixelIcon(ctx, 'megaphone', megaIconPt.x, megaIconPt.y, 11);
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(9.5, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${DIALECT_LABELS[dialect]}广播`, labelPt.x, labelPt.y);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = fontSpec(10.5, 700);
  drawTextEllipsis(
    ctx,
    quoteText,
    quotePt.x,
    quotePt.y,
    Math.max(60, evictRect.x - quotePt.x - 8)
  );

  // 3C. 底部道具调度槽 (Bottom 4 Props Bar)
  const propSpecs: Array<{
    id: 'swap' | 'remove' | 'shout' | 'hint';
    label: string;
    icon: PixelIconId;
    bg: string;
    count: number;
    disabled: boolean;
  }> = [
    {
      id: 'swap',
      label: '挤一挤',
      icon: 'swap',
      bg: '#16A34A',
      count: core.propsLeft.swap,
      disabled: core.propsLeft.swap <= 0,
    },
    {
      id: 'remove',
      label: '请下车',
      icon: 'door_exit',
      bg: '#EA580C',
      count: core.propsLeft.remove,
      disabled: core.propsLeft.remove <= 0 || core.seats.length === 0,
    },
    {
      id: 'shout',
      label: '司机喊话',
      icon: 'megaphone',
      bg: '#2563EB',
      count: core.propsLeft.shout,
      disabled: core.propsLeft.shout <= 0,
    },
    {
      id: 'hint',
      label: '提示',
      icon: 'bulb',
      bg: '#7C3AED',
      count: core.propsLeft.hint,
      disabled: core.propsLeft.hint <= 0,
    },
  ];

  propSpecs.forEach((ps, idx) => {
    const pr = bottomDispatchZone.propRects[idx];
    const isActive = core.activePropMode === ps.id;
    const isPressed = hits.activePressId === `prop-${ps.id}` && !ps.disabled;
    const dy = isPressed ? 2 : 0;
    const drawPr: Rect = { x: pr.x, y: pr.y + dy, w: pr.w, h: pr.h };
    const countStr = ps.count >= 50 ? '∞ 免费' : `剩 ${ps.count}`;

    ctx.save();
    if (ps.disabled) ctx.globalAlpha = 0.52;

    drawPixelBox(ctx, drawPr, '#1B253E', {
      borderColor: isActive ? '#FACC15' : ps.bg,
      borderWidth: isActive ? 2.5 : 2,
      shadowOffset: ps.disabled ? 1 : isPressed ? 1 : 3,
      radius: 3,
    });
    // Colored top header strip matching prop theme
    ctx.fillStyle = ps.bg;
    ctx.fillRect(drawPr.x + 2, drawPr.y + 2, Math.max(4, drawPr.w - 4), 4);

    // Dark recessed frame with large, instantly readable procedural prop icon
    const badgeH = Math.max(20, Math.round(drawPr.h * 0.44));
    const badgeW = Math.min(drawPr.w - 14, Math.round(badgeH * 1.45));
    const badgeRect: Rect = {
      x: Math.round(drawPr.x + (drawPr.w - badgeW) / 2),
      y: drawPr.y + 8,
      w: badgeW,
      h: badgeH,
    };
    drawPixelBox(ctx, badgeRect, '#0F172A', {
      borderColor: ps.bg,
      borderWidth: 1.5,
      shadowOffset: 0,
      radius: 2,
    });
    drawPixelIcon(
      ctx,
      ps.icon,
      badgeRect.x + badgeRect.w / 2,
      badgeRect.y + badgeRect.h / 2,
      Math.max(16, Math.min(24, badgeH - 4))
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(10, 800);
    ctx.fillText(ps.label, drawPr.x + drawPr.w / 2, drawPr.y + drawPr.h * 0.72, drawPr.w - 6);

    ctx.fillStyle = ps.count >= 50 ? '#34D399' : '#CBD5E1';
    ctx.font = fontSpec(8.5, 700, true);
    ctx.fillText(countStr, drawPr.x + drawPr.w / 2, drawPr.y + drawPr.h * 0.90, drawPr.w - 6);

    ctx.restore();
    if (!ps.disabled) {
      hits.addButton(`prop-${ps.id}`, pr, () => core.activateProp(ps.id));
    }
  });

  /* ==================== 4. BROADCAST EVICT MEGAPHONE SHOCKWAVES & HOGGER BLAST ==================== */
  if (core.broadcastShockwaves.length > 0) {
    const megaCx = evictRect.x + evictRect.w * 0.18;
    const megaCy = evictRect.y + evictRect.h * 0.5;

    const blast = core.evictedHoggerBlast;
    const bMax = Math.max(1, blast?.maxSeatsSnapshot ?? core.maxSeats);
    const bUnitWPct = (1 - slotGapPct * (bMax + 1)) / bMax;
    const targetCx = blast
      ? seatAreaRect.x +
        seatAreaRect.w *
          (slotGapPct +
            blast.seatUnitStart * (bUnitWPct + slotGapPct) +
            (blast.seatCost * bUnitWPct + (blast.seatCost - 1) * slotGapPct) * 0.5) +
        trainSlide
      : trainRect.x + trainRect.w * 0.45 + trainSlide;
    const targetCy = seatAreaRect.y + seatAreaRect.h * 0.52;
    const aimAngle = Math.atan2(targetCy - megaCy, targetCx - megaCx);

    ctx.save();
    for (const wave of core.broadcastShockwaves) {
      if (wave.age < 0) continue;
      const p = clamp01(wave.age / wave.duration);
      const radius = 10 + (wave.maxRadius - 10) * (1 - Math.pow(1 - p, 2.2));
      const alpha = (1 - p) * 0.85;

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = Math.max(1.5, 5.5 * (1 - p));
      ctx.beginPath();
      ctx.arc(megaCx, megaCy, radius, 0, Math.PI * 2);
      ctx.stroke();

      if (radius > 26) {
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = Math.max(1, 2.5 * (1 - p));
        ctx.strokeStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(megaCx, megaCy, radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(2, 6 * (1 - p));
      ctx.beginPath();
      ctx.arc(megaCx, megaCy, radius * 0.88, aimAngle - 0.52, aimAngle + 0.52);
      ctx.stroke();
    }

    const firstWave = core.broadcastShockwaves[0];
    if (firstWave && firstWave.age >= 0 && firstWave.age < 0.35) {
      const flareScale = 1 + Math.sin((firstWave.age / 0.35) * Math.PI) * 0.65;
      ctx.globalAlpha = 1 - firstWave.age / 0.35;
      ctx.translate(megaCx, megaCy);
      ctx.scale(flareScale, flareScale);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(10, -11);
      ctx.lineTo(10, 11);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (core.evictedHoggerBlast) {
    const blast = core.evictedHoggerBlast;
    const bMax = Math.max(1, blast.maxSeatsSnapshot);
    const bUnitWPct = (1 - slotGapPct * (bMax + 1)) / bMax;
    const blastRect = relRect(
      seatAreaRect,
      slotGapPct + blast.seatUnitStart * (bUnitWPct + slotGapPct),
      0.06,
      blast.seatCost * bUnitWPct + (blast.seatCost - 1) * slotGapPct,
      0.88
    );
    const originX = blastRect.x + blastRect.w / 2 + trainSlide;
    const originY = blastRect.y + blastRect.h * 0.62;

    const isShakingPhase = blast.age < blast.shakePhaseDuration;
    const blastDuration = Math.max(0.1, blast.duration - blast.shakePhaseDuration);
    const u = isShakingPhase ? 0 : clamp01((blast.age - blast.shakePhaseDuration) / blastDuration);

    let drawX = originX;
    let drawY = originY;
    let rot = 0;
    let scale = 1;

    if (isShakingPhase) {
      const quakeAmp = 7.5 + (blast.age / blast.shakePhaseDuration) * 4.5;
      drawX += Math.sin(blast.age * 165) * quakeAmp;
      drawY += Math.cos(blast.age * 210) * (quakeAmp * 0.65);
      rot = Math.sin(blast.age * 145) * 0.34;
      scale = 1.08 + Math.sin(blast.age * 95) * 0.14;
    } else {
      const accel = u * u * 1.4 + u * 0.38;
      drawX += blast.dirX * fw * 0.88 * accel + Math.sin(blast.age * 85) * 4 * (1 - u);
      drawY += blast.dirY * fh * 0.98 * accel;
      rot = u * Math.PI * 5.5 * (blast.dirX >= 0 ? 1 : -1);
      scale = 1.15 + Math.sin(Math.min(1, u * 1.5) * Math.PI) * 0.55 - u * 0.25;
    }

    ctx.save();

    if (blast.age >= blast.shakePhaseDuration * 0.65 && blast.age < blast.shakePhaseDuration + 0.36) {
      const boomT = (blast.age - blast.shakePhaseDuration * 0.65) / 0.44;
      const boomAlpha = clamp01(1 - boomT);
      const boomR = 16 + boomT * 28;
      ctx.save();
      ctx.globalAlpha = boomAlpha;
      ctx.translate(originX, originY - 6);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const spikes = 10;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? boomR : boomR * 0.52;
        const a = (i * Math.PI) / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#991B1B';
      ctx.font = fontSpec(13, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('轰!!', 0, 1);
      ctx.restore();
    }

    if (!isShakingPhase) {
      for (let t = 1; t <= 5; t++) {
        const prevU = Math.max(0, u - t * 0.055);
        const prevAccel = prevU * prevU * 1.4 + prevU * 0.38;
        const tx = originX + blast.dirX * fw * 0.88 * prevAccel;
        const ty = originY + blast.dirY * fh * 0.98 * prevAccel;
        ctx.globalAlpha = Math.max(0, (1 - u) * (0.55 - t * 0.09));
        ctx.fillStyle = t % 2 === 0 ? '#FCA5A5' : '#E2E8F0';
        const puffSize = Math.max(4, 15 - t * 2);
        ctx.fillRect(tx - puffSize / 2, ty - puffSize / 2, puffSize, puffSize);
      }
    }

    ctx.globalAlpha = isShakingPhase ? 1 : clamp01(1.15 - u * 0.9);
    ctx.translate(drawX, drawY);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    if (isShakingPhase) {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(-19, -22, 38, 42);
      ctx.fillStyle = '#FEF08A';
      ctx.font = fontSpec(11, 800);
      ctx.textAlign = 'center';
      ctx.fillText('!?', 0, -27);
    }

    drawOverheadBadge(ctx, blast.passenger, 0, -21, true);
    drawPixelPassenger(ctx, blast.passenger, 0, 2, 34, core.clockTime);
    ctx.restore();
  }

  ctx.restore();
  return voiceAnchors;
}

function drawDownPixelChevron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);
  ctx.fillStyle = color;
  ctx.fillRect(sx - 4, sy - 3, 8, 2);
  ctx.fillRect(sx - 3, sy - 1, 6, 2);
  ctx.fillRect(sx - 1, sy + 1, 2, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

const SHORT_PROFESSION_LABELS: Record<string, string> = {
  inspector: '督察',
  doctor: '孕妇',
  courier: '快递',
  nurse: '护士',
  pupil: '情侣',
  student: '考研',
  commuter: '打工',
  delivery: '骑手',
  elder: '长者',
  photographer: '记者',
  runner: '跑者',
  musician: '音乐',
  shopper: '主妇',
  coder: '程序',
  tourist: '游客',
};

export type { Passenger };
