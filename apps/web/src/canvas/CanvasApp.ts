import { DIALECT_LABELS } from '../../../../packages/core/src/index';
import { ResourceManager } from '../assets/ResourceManager';
import { GameCore, PlatformBridge, VoiceBubblePrompt } from '../core/GameCore';
import type { IPlatformAdapter } from '../platform/PlatformAdapter';
import { drawNeonPixelHalo, drawPixelBox, fontSpec, wrapTextLines } from './CanvasPrimitives';
import { drawPixelIcon, type PixelIconId } from './CanvasIcons';
import { drawOverheadBadge, drawPixelPassenger } from './CanvasSprites';
import { HitRegionRegistry, Rect } from './HitRegionRegistry';
import {
  renderGameStage,
  type StageVoiceAnchors,
  type VoiceAnchorPoint,
} from './screens/GameStageRenderer';
import {
  renderCheckInModal,
  renderFailModal,
  renderMechanicIntroModal,
  renderPauseModal,
  renderSimulatedAdModal,
  renderVictoryModal,
} from './screens/ModalRenderer';
import {
  renderAchievements,
  renderLeaderboard,
  renderShop,
} from './screens/ShopAndMetaRenderer';
import {
  renderDesktopSidePanel,
  renderLevelSelect,
  renderTitleMenu,
} from './screens/TitleAndMenuRenderer';

export interface TopHeaderZoneLayout {
  rect: Rect;
  headerBgRect: Rect;
  pauseRect: Rect;
  timerRect: Rect;
  muteRect: Rect;
  dialectRect: Rect;
  titleLeftX: number;
  titleCenterY: number;
  stopsAreaRect: Rect;
  progressBarRect: Rect;
  progressLabelX: number;
  progressLabelY: number;
  tickerRect: Rect;
}

export interface MiddleQueueZoneLayout {
  rect: Rect;
  panelRect: Rect;
  hazardRect: Rect;
  subHeaderRect: Rect;
  tracksAreaRect: Rect;
}

export interface BottomDispatchZoneLayout {
  rect: Rect;
  dockPanelRect: Rect;
  trainCarriageRect: Rect;
  trainHeaderRect: Rect;
  trainCabRect: Rect;
  seatAreaRect: Rect;
  attendantBarRect: Rect;
  evictBtnRect: Rect;
  propsBarRect: Rect;
  propRects: Rect[];
}

export interface StageZoneLayout {
  safeFrame: Rect;
  topHeaderZone: TopHeaderZoneLayout;
  middleQueueZone: MiddleQueueZoneLayout;
  bottomDispatchZone: BottomDispatchZoneLayout;
}

/** 固定四分区相对百分比配置（顶部信息栏 / 顶部列车车厢 / 中部队列区 / 底部站务与道具区） */
export const STAGE_ZONE_PERCENTS = {
  topHeader: { py: 0.0, ph: 0.135 },
  trainDock: { py: 0.140, ph: 0.210 },
  broadcastBar: { py: 0.355, ph: 0.075 },
  middleQueue: { py: 0.435, ph: 0.365 },
  bottomProps: { py: 0.805, ph: 0.185 },
} as const;

/**
 * 相对百分比布局系统 (`CanvasLayoutSystem`)：
 * 所有游戏界面元素全部通过父容器的相对百分比坐标计算，
 * 确保在不同竖屏纵横比（375x667、刘海屏、全面屏、桌面预览）下层级分明、互不挤压。
 */
export class CanvasLayoutSystem {
  public static relRect(container: Rect, px: number, py: number, pw: number, ph: number): Rect {
    return {
      x: Math.round(container.x + container.w * px),
      y: Math.round(container.y + container.h * py),
      w: Math.max(1, Math.round(container.w * pw)),
      h: Math.max(1, Math.round(container.h * ph)),
    };
  }

  public static relPoint(container: Rect, px: number, py: number): { x: number; y: number } {
    return {
      x: container.x + container.w * px,
      y: container.y + container.h * py,
    };
  }

  public static computeStageLayout(
    frame: Rect,
    safeTop: number,
    safeBottom: number
  ): StageZoneLayout {
    const safeFrame: Rect = {
      x: frame.x,
      y: frame.y + safeTop,
      w: frame.w,
      h: Math.max(360, frame.h - safeTop - safeBottom),
    };

    // 1. 顶部信息栏
    const topRect = this.relRect(
      safeFrame,
      0,
      STAGE_ZONE_PERCENTS.topHeader.py,
      1,
      STAGE_ZONE_PERCENTS.topHeader.ph
    );
    const headerBgRect = this.relRect(topRect, 0, 0, 1, 0.735);
    const pauseRect = this.relRect(topRect, 0.021, 0.06, 0.072, 0.27);
    const timerRect = this.relRect(topRect, 0.854, 0.06, 0.125, 0.27);
    const muteRect = this.relRect(topRect, 0.773, 0.06, 0.070, 0.27);
    const dialectRect = this.relRect(topRect, 0.618, 0.06, 0.144, 0.27);
    const stopsAreaRect = this.relRect(topRect, 0.021, 0.38, 0.705, 0.26);
    const progressBarRect = this.relRect(topRect, 0.744, 0.525, 0.235, 0.105);
    const progressLabelPt = this.relPoint(topRect, 0.979, 0.43);
    const tickerRect = this.relRect(topRect, 0.021, 0.765, 0.958, 0.22);

    // 2. 顶部列车调度槽区 — 地铁车厢停靠在屏幕顶部
    const trainDockRect = this.relRect(
      safeFrame,
      0,
      STAGE_ZONE_PERCENTS.trainDock.py,
      1,
      STAGE_ZONE_PERCENTS.trainDock.ph
    );
    const dockPanelRect = this.relRect(trainDockRect, 0.016, 0.02, 0.968, 0.96);
    const trainCarriageRect = this.relRect(trainDockRect, 0.024, 0.04, 0.952, 0.92);
    const trainHeaderRect = this.relRect(trainCarriageRect, 0.006, 0.02, 0.910, 0.21);
    const trainCabRect = this.relRect(trainCarriageRect, 0.920, 0.02, 0.074, 0.96);
    const seatAreaRect = this.relRect(trainCarriageRect, 0.022, 0.26, 0.884, 0.68);

    // 3. 关卡广播条 (放在地铁车厢和隔离线中间)
    const broadcastRect = this.relRect(
      safeFrame,
      0,
      STAGE_ZONE_PERCENTS.broadcastBar.py,
      1,
      STAGE_ZONE_PERCENTS.broadcastBar.ph
    );
    const attendantBarRect = this.relRect(broadcastRect, 0.016, 0.04, 0.968, 0.92);
    const evictBtnRect = this.relRect(attendantBarRect, 0.715, 0.10, 0.272, 0.80);

    // 4. 中部队列区 — 乘客队列从隔离线向下延伸
    const middleRect = this.relRect(
      safeFrame,
      0,
      STAGE_ZONE_PERCENTS.middleQueue.py,
      1,
      STAGE_ZONE_PERCENTS.middleQueue.ph
    );
    const panelRect = this.relRect(middleRect, 0.024, 0.008, 0.952, 0.984);
    const hazardRect = this.relRect(panelRect, 0.006, 0.008, 0.988, 0.028);
    const subHeaderRect = this.relRect(panelRect, 0.018, 0.042, 0.964, 0.062);
    const tracksAreaRect = this.relRect(panelRect, 0.018, 0.112, 0.964, 0.870);

    // 5. 底部道具区
    const bottomRect = this.relRect(
      safeFrame,
      0,
      STAGE_ZONE_PERCENTS.bottomProps.py,
      1,
      STAGE_ZONE_PERCENTS.bottomProps.ph
    );
    const propsBarRect = this.relRect(bottomRect, 0.024, 0.08, 0.952, 0.84);

    const pGapPct = 0.018;
    const pBtnWPct = (1 - pGapPct * 3) / 4;
    const propRects: Rect[] = [0, 1, 2, 3].map((idx) =>
      this.relRect(propsBarRect, idx * (pBtnWPct + pGapPct), 0, pBtnWPct, 1)
    );

    return {
      safeFrame,
      topHeaderZone: {
        rect: topRect,
        headerBgRect,
        pauseRect,
        timerRect,
        muteRect,
        dialectRect,
        titleLeftX: Math.round(topRect.x + topRect.w * 0.106),
        titleCenterY: pauseRect.y + pauseRect.h * 0.5,
        stopsAreaRect,
        progressBarRect,
        progressLabelX: progressLabelPt.x,
        progressLabelY: progressLabelPt.y,
        tickerRect,
      },
      middleQueueZone: {
        rect: middleRect,
        panelRect,
        hazardRect,
        subHeaderRect,
        tracksAreaRect,
      },
      bottomDispatchZone: {
        rect: bottomRect,
        dockPanelRect,
        trainCarriageRect,
        trainHeaderRect,
        trainCabRect,
        seatAreaRect,
        attendantBarRect,
        evictBtnRect,
        propsBarRect,
        propRects,
      },
    };
  }
}

/**
 * 渲染图层 (`RenderLayer`)：封装基于 Canvas API 的百分比分区渲染逻辑，
 * 将 GameCore 中的候车队列与车厢调度槽状态实时反映到画布上。
 */
export class RenderLayer {
  /** 渲染中部队列区多列候车队列及其中排队的乘客（全百分比定位）。 */
  public static renderWaitingQueues(
    ctx: CanvasRenderingContext2D,
    core: GameCore,
    hits: HitRegionRegistry,
    tracksAreaRect: Rect
  ): void {
    const lanes = core.queueManager.getAllLanes();
    const laneCount = Math.max(1, lanes.length);
    const laneGapPct = 0.016;
    const colWPct = (1 - laneGapPct * (laneCount - 1)) / laneCount;
    const hasOverflow = lanes.some((c) => c.length > 5);
    const approxRowPx = 46;
    const footerRatio = hasOverflow ? 0.08 : 0.015;
    const maxShowPerCol = Math.max(3, Math.min(5, Math.floor((tracksAreaRect.h * (1 - footerRatio)) / approxRowPx)));
    const finalHasOverflow = lanes.some((c) => c.length > maxShowPerCol);

    lanes.forEach((col, laneIdx) => {
      const trackRect = CanvasLayoutSystem.relRect(
        tracksAreaRect,
        laneIdx * (colWPct + laneGapPct),
        0,
        colWPct,
        1
      );

      ctx.fillStyle = '#172035';
      ctx.fillRect(trackRect.x, trackRect.y, trackRect.w, trackRect.h);
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1;
      ctx.strokeRect(trackRect.x, trackRect.y, trackRect.w, trackRect.h);

      const isHintLane =
        core.hintResult?.laneIndices?.includes(laneIdx) ||
        (core.hintResult?.type === 'board' && core.hintResult.laneIndices?.[0] === laneIdx);
      const boardable = core.canBoardLane(laneIdx);

      const cardsArea = CanvasLayoutSystem.relRect(
        trackRect,
        0.038,
        finalHasOverflow ? 0.086 : 0.014,
        0.924,
        finalHasOverflow ? 0.90 : 0.972
      );
      const visibleCount = Math.min(col.length, maxShowPerCol);
      const rowHPct = 1 / Math.max(3, maxShowPerCol);
      const cardGapPct = rowHPct * 0.075;

      // 队列方向自上而下：posIdx=0（可上车首排）固定站在最顶部紧贴安全线与列车
      for (let posIdx = 0; posIdx < visibleCount; posIdx++) {
        const p = col[posIdx];
        const rowSlot = posIdx;
        const cardRect = CanvasLayoutSystem.relRect(
          cardsArea,
          0,
          rowSlot * rowHPct,
          1,
          rowHPct - cardGapPct
        );
        const isFront = posIdx === 0;
        const isSwapPick =
          core.swapFirstPick?.laneIdx === laneIdx && core.swapFirstPick?.posIdx === posIdx;
        const isSwapMode = core.activePropMode === 'swap';

        let cardBg = isFront ? '#FEF9C3' : '#334155';
        if (p.role === 'hogger') cardBg = isFront ? '#7F1D1D' : '#451A1A';
        else if (p.isVip) cardBg = isFront ? '#FEF08A' : '#422006';
        else if ((p.frozenClicksLeft ?? 0) > 0) cardBg = '#164E63';

        drawPixelBox(ctx, cardRect, cardBg, {
          borderColor: isSwapPick
            ? '#34D399'
            : isHintLane && isFront
              ? '#C084FC'
              : isFront && boardable
                ? '#FACC15'
                : '#14161C',
          borderWidth: isSwapPick || (isHintLane && isFront) ? 2.5 : isFront ? 2 : 1,
          shadowOffset: isFront ? 2 : 1,
          radius: 2,
        });

        // 提示道具/搜索的高频闪烁霓虹像素光圈与动态发光边框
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

        const spritePt = CanvasLayoutSystem.relPoint(cardRect, 0.27, 0.53);
        const badgePt = CanvasLayoutSystem.relPoint(cardRect, 0.82, 0.24);
        drawPixelPassenger(
          ctx,
          p,
          spritePt.x,
          spritePt.y,
          Math.min(cardRect.h * 0.82, cardRect.w * 0.44),
          core.clockTime
        );

        drawOverheadBadge(ctx, p, badgePt.x, badgePt.y, true);

        if (isSwapMode) {
          hits.addButton(`swap-${laneIdx}-${posIdx}`, cardRect, () => core.selectForSwap(laneIdx, posIdx));
        } else if (isFront) {
          hits.addButton(`board-lane-${laneIdx}`, cardRect, () => core.boardFromLane(laneIdx));
        }
      }

      if (col.length > visibleCount) {
        const bottomOverflowPt = CanvasLayoutSystem.relPoint(trackRect, 0.5, 0.955);
        ctx.fillStyle = '#94A3B8';
        ctx.font = fontSpec(9.5, 800, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+${col.length - visibleCount} 排队`, bottomOverflowPt.x, bottomOverflowPt.y);
      }
    });
  }

  /** 渲染底部调度槽区（seats）中的乘客（全百分比定位）。 */
  public static renderSeatedPassengers(
    ctx: CanvasRenderingContext2D,
    core: GameCore,
    hits: HitRegionRegistry,
    seatAreaRect: Rect
  ): void {
    const seats = core.seats;
    const maxSeats = Math.max(1, core.maxSeats);
    const slotGapPct = 0.013;
    const unitWPct = (1 - slotGapPct * (maxSeats + 1)) / maxSeats;
    let unitCursor = 0;

    for (let u = 0; u < maxSeats; u++) {
      const slotRect = CanvasLayoutSystem.relRect(
        seatAreaRect,
        slotGapPct + u * (unitWPct + slotGapPct),
        0.08,
        unitWPct,
        0.84
      );
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(slotRect.x, slotRect.y, slotRect.w, slotRect.h);
      ctx.strokeStyle = 'rgba(20, 22, 28, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(slotRect.x, slotRect.y, slotRect.w, slotRect.h);
    }

    seats.forEach((p, seatIdx) => {
      const cost = p.seatCost ?? 1;
      const sr = CanvasLayoutSystem.relRect(
        seatAreaRect,
        slotGapPct + unitCursor * (unitWPct + slotGapPct),
        0.06,
        cost * unitWPct + (cost - 1) * slotGapPct,
        0.88
      );
      const isAlighting = core.alightingIndices.includes(seatIdx);
      const isRemovable = core.activePropMode === 'remove';
      const isHogger = p.role === 'hogger' || p.subclassType === 'seat_hogger';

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

      const floatY = isAlighting ? -sr.h * 0.42 : 0;
      const badgePt = CanvasLayoutSystem.relPoint(sr, 0.5, 0.16);
      const spritePt = CanvasLayoutSystem.relPoint(sr, 0.5, 0.62);
      drawOverheadBadge(ctx, p, badgePt.x, badgePt.y + floatY, true);
      drawPixelPassenger(
        ctx,
        p,
        spritePt.x,
        spritePt.y + floatY,
        Math.min(sr.h * 0.62, sr.w * 0.85),
        core.clockTime
      );

      if (isRemovable) {
        hits.addButton(`seat-remove-${seatIdx}`, sr, () => core.selectSeatToRemove(seatIdx));
      }

      if (core.hintResult?.type === 'remove' && core.hintResult.seatIndex === seatIdx) {
        drawNeonPixelHalo(ctx, sr, core.clockTime, {
          theme: 'gold',
          tag: '建议请下车',
          showPointer: true,
        });
      }

      unitCursor += cost;
    });
  }
}

export interface VoiceBubbleAnimState {
  elapsed: number;
  progress: number;
  riseY: number;
  scale: number;
  alpha: number;
}

/**
 * 语音触发视觉气泡组件 (`VoiceBubbleComponent`)：
 * 在触发方言语音时，于对应乘客或广播大喇叭上方弹出像素风气泡（如“后面别挤了！”），
 * 并伴随缓慢上升 + 渐隐消失动画，全程零 DOM 纯 Canvas 渲染。
 */
export class VoiceBubbleComponent {
  public static computeAnimation(bubble: VoiceBubblePrompt): VoiceBubbleAnimState {
    const maxTtl = Math.max(0.25, bubble.maxTtl || 2.8);
    const remaining = Math.max(0, bubble.ttl);
    const elapsed = Math.max(0, maxTtl - remaining);
    const progress = Math.max(0, Math.min(1, elapsed / maxTtl));

    // Quick crisp pixel pop-in (0 -> 0.16s)
    const popP = Math.max(0, Math.min(1, elapsed / 0.16));
    const scale = 0.82 + 0.18 * (1 - Math.pow(1 - popP, 2));

    // Gentle upward float across full lifetime (~30px total)
    const riseY = progress === 0 ? 0 : -progress * 30;

    // Quick fade-in, hold solid, then smooth fade-out over the final 35%
    const alpha =
      progress <= 0.65
        ? Math.max(0.15, Math.min(1, elapsed / 0.08))
        : Math.max(0, Math.min(1, (1 - progress) / 0.35));

    return { elapsed, progress, riseY, scale, alpha };
  }

  public static resolveAnchor(
    bubble: VoiceBubblePrompt,
    anchors: StageVoiceAnchors
  ): VoiceAnchorPoint {
    if (bubble.anchor?.kind === 'passenger') {
      if (bubble.anchor.passengerId) {
        const byId = anchors.byPassengerId.get(bubble.anchor.passengerId);
        if (byId) return byId;
      }
      if (bubble.anchor.laneIdx !== undefined && bubble.anchor.posIdx !== undefined) {
        const byLane = anchors.byLanePos.get(
          `${bubble.anchor.laneIdx}:${bubble.anchor.posIdx}`
        );
        if (byLane) return byLane;
      }
      if (bubble.anchor.seatIndex !== undefined && bubble.anchor.seatIndex >= 0) {
        const bySeat = anchors.bySeatIndex.get(bubble.anchor.seatIndex);
        if (bySeat) return bySeat;
      }
    }
    return anchors.megaphone;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    bubbles: VoiceBubblePrompt[],
    anchors: StageVoiceAnchors,
    frame: Rect,
    clockTime: number
  ): void {
    if (!bubbles || bubbles.length === 0) return;

    const usedSlots: Array<{ cx: number; y: number }> = [];

    for (const bubble of bubbles) {
      if (bubble.ttl <= 0) continue;
      const anim = VoiceBubbleComponent.computeAnimation(bubble);
      if (anim.alpha <= 0.01) continue;

      const target = VoiceBubbleComponent.resolveAnchor(bubble, anchors);

      const bubbleBg =
        bubble.tone === 'emerald'
          ? '#ECFDF5'
          : bubble.tone === 'rose'
            ? '#FFF1F2'
            : bubble.tone === 'teal'
              ? '#F0FDFA'
              : '#FFFBEB';
      const bubbleAccent =
        bubble.tone === 'emerald'
          ? '#059669'
          : bubble.tone === 'rose'
            ? '#E11D48'
            : bubble.tone === 'teal'
              ? '#0D9488'
              : '#D97706';

      const speakerIcon: PixelIconId =
        bubble.speaker === 'thermos_uncle'
          ? 'thermos'
          : bubble.speaker === 'sunglasses_kid'
            ? 'sunglasses'
            : bubble.speaker === 'couple'
              ? 'heart'
              : 'megaphone';
      const speakerTag =
        bubble.speaker === 'thermos_uncle'
          ? '保温杯大爷'
          : bubble.speaker === 'sunglasses_kid'
            ? '墨镜熊孩子'
            : bubble.speaker === 'couple'
              ? '腻歪小情侣'
              : `${DIALECT_LABELS[bubble.dialect] ?? '方言'}广播`;

      ctx.save();
      ctx.font = fontSpec(11, 800);
      const maxBubbleW = Math.min(frame.w - 24, 248);
      const minBubbleW = 138;
      const lines = wrapTextLines(ctx, bubble.text, maxBubbleW - 18).slice(0, 3);
      let widestLine = ctx.measureText(speakerTag).width + 24;
      for (const ln of lines) {
        widestLine = Math.max(widestLine, ctx.measureText(ln).width);
      }
      const bubbleW = Math.max(minBubbleW, Math.min(maxBubbleW, Math.ceil(widestLine) + 22));
      const lineH = 14;
      const bubbleH = 22 + lines.length * lineH;

      // Stack upward gently if another active bubble sits right at the same anchor
      let stackLift = 0;
      for (const prev of usedSlots) {
        if (Math.abs(prev.cx - target.cx) < 110 && Math.abs(prev.y - target.topY) < 60) {
          stackLift += bubbleH + 8;
        }
      }

      const clampedX = Math.max(
        frame.x + 8,
        Math.min(frame.x + frame.w - bubbleW - 8, Math.round(target.cx - bubbleW / 2))
      );
      const baseBubbleY = Math.max(
        frame.y + 8,
        Math.round(target.topY - bubbleH - 12 - stackLift + anim.riseY)
      );
      usedSlots.push({ cx: target.cx, y: target.topY });

      const tailX = Math.max(
        clampedX + 12,
        Math.min(clampedX + bubbleW - 12, Math.round(target.cx))
      );
      const pivotX = clampedX + bubbleW / 2;
      const pivotY = baseBubbleY + bubbleH;

      ctx.globalAlpha = anim.alpha;
      ctx.translate(pivotX, pivotY);
      ctx.scale(anim.scale, anim.scale);
      ctx.translate(-pivotX, -pivotY);

      const boxRect: Rect = { x: clampedX, y: baseBubbleY, w: bubbleW, h: bubbleH };

      // Pixel-style bubble shadow + stepped outline
      ctx.fillStyle = '#14161C';
      ctx.fillRect(boxRect.x + 2, boxRect.y + 3, boxRect.w, boxRect.h);
      ctx.fillStyle = bubbleBg;
      ctx.fillRect(boxRect.x, boxRect.y, boxRect.w, boxRect.h);
      ctx.strokeStyle = bubbleAccent;
      ctx.lineWidth = 2;
      ctx.strokeRect(boxRect.x + 1, boxRect.y + 1, boxRect.w - 2, boxRect.h - 2);
      // Outer pixel corner dark border
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1;
      ctx.strokeRect(boxRect.x, boxRect.y, boxRect.w, boxRect.h);

      // Stepped pixel pointer tail pointing down at speaker / megaphone
      const ty = boxRect.y + boxRect.h;
      ctx.fillStyle = '#14161C';
      ctx.fillRect(tailX - 5, ty, 10, 3);
      ctx.fillRect(tailX - 3, ty + 3, 6, 3);
      ctx.fillRect(tailX - 1, ty + 6, 2, 3);
      ctx.fillStyle = bubbleAccent;
      ctx.fillRect(tailX - 4, ty - 1, 8, 3);
      ctx.fillRect(tailX - 2, ty + 2, 4, 3);
      ctx.fillStyle = bubbleBg;
      ctx.fillRect(tailX - 3, ty - 2, 6, 3);
      ctx.fillRect(tailX - 1, ty + 1, 2, 2);

      // Pixel header strip + procedural speaker icon + pulsing sound pixel indicator
      ctx.fillStyle = bubbleAccent;
      ctx.fillRect(boxRect.x + 2, boxRect.y + 2, boxRect.w - 4, 15);
      drawPixelIcon(ctx, speakerIcon, boxRect.x + 11, boxRect.y + 9.5, 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(8.5, 800);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(speakerTag, boxRect.x + 20, boxRect.y + 9.5);

      // Tiny pixel sound wave bars on top-right of bubble header
      const pulse = Math.sin(clockTime * 14) > 0;
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(boxRect.x + boxRect.w - 13, boxRect.y + (pulse ? 6 : 8), 2, pulse ? 7 : 3);
      ctx.fillRect(boxRect.x + boxRect.w - 9, boxRect.y + (pulse ? 8 : 5), 2, pulse ? 3 : 9);

      // Dialect text lines
      ctx.fillStyle = '#0F172A';
      ctx.font = fontSpec(11, 800);
      lines.forEach((line, idx) => {
        ctx.fillText(line, boxRect.x + 8, boxRect.y + 26 + idx * lineH);
      });

      ctx.restore();
    }
  }
}

/**
 * Pure-Canvas Game Entry Point (`CanvasApp`).
 * Zero DOM dependencies inside rendering or gameplay logic — runs on Web Canvas and WeChat Mini Game alike.
 */
export class CanvasApp {
  private platform: IPlatformAdapter;
  private resources: ResourceManager;
  public readonly core: GameCore;
  private hits = new HitRegionRegistry();
  private voiceBubbleComponent = new VoiceBubbleComponent();

  private lastTimestamp = 0;
  private started = false;

  constructor(platform: IPlatformAdapter) {
    this.platform = platform;
    this.resources = new ResourceManager(platform);

    const bridge: PlatformBridge = {
      loadData: (k) => this.platform.loadData(k),
      saveData: (k, v) => this.platform.saveData(k, v),
      playSound: (name, combo) => this.platform.playSound(name, combo),
      setMuted: (m) => this.platform.setMuted(m),
      speakLine: (text, dialect) => this.platform.speakLine(text, dialect),
      syncCloudScore: (save) => this.platform.syncCloudScore(save),
      vibrate: (kind) => this.platform.vibrate(kind),
    };

    this.core = new GameCore(bridge);
    this.bindInput();
  }

  private bindInput(): void {
    this.platform.onTouchStart((pt) => {
      this.hits.handlePointerDown(pt.x, pt.y);
    });
    this.platform.onTouchMove((pt) => {
      this.hits.handlePointerMove(pt.x, pt.y, this.core.scrollOffsets);
    });
    this.platform.onTouchEnd((pt) => {
      this.hits.handlePointerUp(pt.x, pt.y);
    });
    this.platform.onScrollWheel((dx, dy, pt) => {
      this.hits.handleWheel(dx, dy, pt.x, pt.y, this.core.scrollOffsets);
    });
  }

  public start(): void {
    if (this.started) return;
    this.started = true;
    this.resources.preloadAll().catch(() => {});

    const step = (ts: number) => {
      const dt = this.lastTimestamp > 0 ? (ts - this.lastTimestamp) / 1000 : 1 / 60;
      this.lastTimestamp = ts;
      this.core.tick(dt);
      this.render();
      this.platform.requestFrame(step);
    };
    this.platform.requestFrame(step);
  }

  private startLeaderboardNameEdit(): void {
    this.core.editingName = true;
    this.core.draftName = this.core.save.playerName || '站台调度员';
    this.platform.startTextInput(
      this.core.draftName,
      10,
      (val) => {
        this.core.draftName = val;
      },
      (finalVal) => {
        this.core.setPlayerNickname(finalVal);
      }
    );
  }

  private render(): void {
    const m = this.platform.getCanvas();
    const { ctx, logicalWidth, logicalHeight, frameX, frameY, frameWidth, frameHeight, dpr } = m;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Outer desktop letterbox backdrop
    ctx.fillStyle = '#0D111D';
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    const frame: Rect = { x: frameX, y: frameY, w: frameWidth, h: frameHeight };
    if (m.isWideDesktop) {
      drawPixelBox(
        ctx,
        { x: frameX - 4, y: frameY - 4, w: frameWidth + 8, h: frameHeight + 8 },
        '#141A2C',
        { borderColor: '#334155', borderWidth: 3, shadowOffset: 6 }
      );
    }

    this.hits.clear();

    const screen = this.core.screen;
    if (screen === 'TITLE_MENU') {
      renderTitleMenu(ctx, this.core, this.hits, frame, m.safeTop, m.safeBottom);
    } else if (screen === 'LEVEL_SELECT') {
      renderLevelSelect(ctx, this.core, this.hits, frame, m.safeTop, m.safeBottom);
    } else if (screen === 'SHOP') {
      renderShop(ctx, this.core, this.hits, frame, m.safeTop, m.safeBottom);
    } else if (screen === 'ACHIEVEMENTS') {
      renderAchievements(ctx, this.core, this.hits, frame, m.safeTop, m.safeBottom);
    } else if (screen === 'LEADERBOARD') {
      renderLeaderboard(ctx, this.core, this.hits, frame, m.safeTop, m.safeBottom, () =>
        this.startLeaderboardNameEdit()
      );
    } else {
      const stageLayout = CanvasLayoutSystem.computeStageLayout(frame, m.safeTop, m.safeBottom);
      const voiceAnchors = renderGameStage(
        ctx,
        this.core,
        this.hits,
        frame,
        m.safeTop,
        m.safeBottom,
        stageLayout
      );
      if (screen === 'PLAYING' && !this.core.activeIntroModal) {
        this.voiceBubbleComponent.render(
          ctx,
          this.core.getActiveVoiceBubbles(),
          voiceAnchors,
          frame,
          this.core.clockTime
        );
      }
      if (this.core.activeIntroModal && screen === 'PLAYING') {
        renderMechanicIntroModal(ctx, this.core, this.hits, frame);
      }
      if (screen === 'PAUSED') {
        renderPauseModal(ctx, this.core, this.hits, frame);
      } else if (screen === 'VICTORY') {
        renderVictoryModal(ctx, this.core, this.hits, frame);
      } else if (screen === 'GAME_OVER' || screen === 'ENDLESS_OVER') {
        renderFailModal(ctx, this.core, this.hits, frame);
      } else if (screen === 'SIMULATED_AD') {
        renderSimulatedAdModal(ctx, this.core, this.hits, frame);
      }
    }

    if (this.core.dailyTaskModalOpen) {
      renderCheckInModal(ctx, this.core, this.hits, frame);
    }

    // Toast Notification (relative percentage positioning inside safe frame)
    if (this.core.toast) {
      const safeToastContainer: Rect = {
        x: frameX,
        y: frameY + m.safeTop,
        w: frameWidth,
        h: Math.max(360, frameHeight - m.safeTop - m.safeBottom),
      };
      const tr = CanvasLayoutSystem.relRect(safeToastContainer, 0.12, 0.085, 0.76, 0.050);
      drawPixelBox(ctx, tr, this.core.toast.ok ? '#065F46' : '#7F1D1D', {
        borderColor: this.core.toast.ok ? '#34D399' : '#F87171',
        shadowOffset: 2,
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(11.5, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.core.toast.text, tr.x + tr.w / 2, tr.y + tr.h / 2 + 0.5, tr.w - 14);
    }

    // Wide-desktop side guide panel (relative gap)
    if (m.isWideDesktop && logicalWidth >= frameWidth + 320) {
      const sideRect: Rect = {
        x: frameX + frameWidth + Math.round(frameWidth * 0.06),
        y: frameY,
        w: 296,
        h: frameHeight,
      };
      renderDesktopSidePanel(ctx, this.core, sideRect);
    }

    ctx.restore();
  }
}
