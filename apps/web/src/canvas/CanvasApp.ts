import { DIALECT_LABELS } from '../../../../packages/core/src/index';
import { ResourceManager } from '../assets/ResourceManager';
import { GameCore, PlatformBridge, VoiceBubblePrompt, type ComboPopupState } from '../core/GameCore';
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
  renderBattleReportModal,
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

export interface BubblePlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  tailDirection: 'down' | 'up';
  tailX: number;
  pivotX: number;
  pivotY: number;
}

/**
 * 语音触发视觉气泡组件 (`VoiceBubbleComponent`)：
 * 在触发方言语音时，于对应乘客或广播大喇叭附近弹出像素风气泡（如“后面别挤了！”），
 * 严禁上浮遮挡顶部车厢座位与乘客形象，伴随轻微下沉 + 渐隐消失动画，全程零 DOM 纯 Canvas 渲染。
 */
export class VoiceBubbleComponent {
  public static computeAnimation(bubble: VoiceBubblePrompt): VoiceBubbleAnimState {
    const maxTtl = Math.max(0.25, bubble.maxTtl || 2.8);
    const remaining = Math.max(0, bubble.ttl);
    const elapsed = Math.max(0, maxTtl - remaining);
    const progress = Math.max(0, Math.min(1, elapsed / maxTtl));

    // Quick crisp pixel pop-in (0 -> 0.16s)
    const popP = Math.max(0, Math.min(1, elapsed / 0.16));
    const scale = 0.84 + 0.16 * (1 - Math.pow(1 - popP, 2));

    // Gentle downward settle (~6px total) so bubbles never float upwards into the train carriage
    const riseY = progress === 0 ? 0 : progress * 6;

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

  public static computeBubblePlacement(
    target: VoiceAnchorPoint,
    bubbleW: number,
    bubbleH: number,
    riseY: number,
    stackLift: number,
    frame: Rect,
    stageLayout?: StageZoneLayout
  ): BubblePlacement {
    const trainCarriageRect = stageLayout?.bottomDispatchZone.trainCarriageRect;
    const minSafeY = trainCarriageRect
      ? trainCarriageRect.y + trainCarriageRect.h + 4
      : frame.y + 8;
    const maxSafeY = Math.max(minSafeY, frame.y + frame.h - bubbleH - 8);

    const preferredAboveY = Math.round(target.topY - bubbleH - 10 - stackLift + riseY);
    const fitsAboveWithoutCoveringCarriage = preferredAboveY >= minSafeY;

    const tailDirection: 'down' | 'up' = fitsAboveWithoutCoveringCarriage ? 'down' : 'up';
    const y = fitsAboveWithoutCoveringCarriage
      ? Math.min(maxSafeY, preferredAboveY)
      : Math.min(maxSafeY, Math.round(minSafeY + stackLift + riseY));

    const maxRightX = frame.x + frame.w - bubbleW - 8;

    const clampedX = Math.max(
      frame.x + 8,
      Math.min(maxRightX, Math.round(target.cx - bubbleW / 2))
    );
    const tailX = Math.max(
      clampedX + 12,
      Math.min(clampedX + bubbleW - 12, Math.round(target.cx))
    );

    return {
      x: clampedX,
      y,
      w: bubbleW,
      h: bubbleH,
      tailDirection,
      tailX,
      pivotX: clampedX + bubbleW / 2,
      pivotY: tailDirection === 'down' ? y + bubbleH : y,
    };
  }

  public activeBubbleRects: Rect[] = [];

  public clearActiveBounds(): void {
    this.activeBubbleRects = [];
  }

  public isPointInBubble(x: number, y: number): boolean {
    for (let i = 0; i < this.activeBubbleRects.length; i++) {
      const r = this.activeBubbleRects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return true;
      }
    }
    return false;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    bubbles: VoiceBubblePrompt[],
    anchors: StageVoiceAnchors,
    frame: Rect,
    clockTime: number,
    stageLayout?: StageZoneLayout
  ): void {
    this.activeBubbleRects = [];
    if (!bubbles || bubbles.length === 0) return;

    const usedSlots: Array<{ cx: number; y: number }> = [];

    // Cap visible bubbles to at most 1 latest prompt so screen never clutters
    const visibleBubbles = bubbles.slice(-1);
    for (const bubble of visibleBubbles) {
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
      ctx.font = fontSpec(10.5, 800);
      const maxBubbleW = Math.min(frame.w - 24, 240);
      const minBubbleW = 136;
      const lines = wrapTextLines(ctx, bubble.text, maxBubbleW - 18).slice(0, 2);
      let widestLine = ctx.measureText(speakerTag).width + 24;
      for (const ln of lines) {
        widestLine = Math.max(widestLine, ctx.measureText(ln).width);
      }
      const bubbleW = Math.max(minBubbleW, Math.min(maxBubbleW, Math.ceil(widestLine) + 20));
      const lineH = 13;
      const bubbleH = 20 + lines.length * lineH;

      let stackLift = 0;
      for (const prev of usedSlots) {
        if (Math.abs(prev.cx - target.cx) < 110 && Math.abs(prev.y - target.topY) < 60) {
          stackLift += bubbleH + 8;
        }
      }

      const placement = VoiceBubbleComponent.computeBubblePlacement(
        target,
        bubbleW,
        bubbleH,
        anim.riseY,
        stackLift,
        frame,
        stageLayout
      );
      usedSlots.push({ cx: target.cx, y: target.topY });

      ctx.globalAlpha = anim.alpha * 0.96;
      ctx.translate(placement.pivotX, placement.pivotY);
      ctx.scale(anim.scale, anim.scale);
      ctx.translate(-placement.pivotX, -placement.pivotY);

      const boxRect: Rect = {
        x: placement.x,
        y: placement.y,
        w: placement.w,
        h: placement.h,
      };
      this.activeBubbleRects.push(boxRect);
      const tailX = placement.tailX;

      // Pixel-style bubble shadow + stepped outline
      ctx.fillStyle = '#14161C';
      ctx.fillRect(boxRect.x + 2, boxRect.y + 3, boxRect.w, boxRect.h);
      ctx.fillStyle = bubbleBg;
      ctx.fillRect(boxRect.x, boxRect.y, boxRect.w, boxRect.h);
      ctx.strokeStyle = bubbleAccent;
      ctx.lineWidth = 2;
      ctx.strokeRect(boxRect.x + 1, boxRect.y + 1, boxRect.w - 2, boxRect.h - 2);
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1;
      ctx.strokeRect(boxRect.x, boxRect.y, boxRect.w, boxRect.h);

      if (placement.tailDirection === 'down') {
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
      } else {
        const ty = boxRect.y;
        ctx.fillStyle = '#14161C';
        ctx.fillRect(tailX - 5, ty - 3, 10, 3);
        ctx.fillRect(tailX - 3, ty - 6, 6, 3);
        ctx.fillRect(tailX - 1, ty - 9, 2, 3);
        ctx.fillStyle = bubbleAccent;
        ctx.fillRect(tailX - 4, ty - 2, 8, 3);
        ctx.fillRect(tailX - 2, ty - 5, 4, 3);
        ctx.fillStyle = bubbleBg;
        ctx.fillRect(tailX - 3, ty - 1, 6, 3);
        ctx.fillRect(tailX - 1, ty - 3, 2, 2);
      }

      // Pixel header strip + procedural speaker icon + pulsing sound pixel indicator
      ctx.fillStyle = bubbleAccent;
      ctx.fillRect(boxRect.x + 2, boxRect.y + 2, boxRect.w - 4, 15);
      drawPixelIcon(ctx, speakerIcon, boxRect.x + 11, boxRect.y + 9.5, 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(8.5, 800);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(speakerTag, boxRect.x + 20, boxRect.y + 9.5);

      const pulse = Math.sin(clockTime * 14) > 0;
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(boxRect.x + boxRect.w - 13, boxRect.y + (pulse ? 6 : 8), 2, pulse ? 7 : 3);
      ctx.fillRect(boxRect.x + boxRect.w - 9, boxRect.y + (pulse ? 8 : 5), 2, pulse ? 3 : 9);

      // Dialect text lines
      ctx.fillStyle = '#0F172A';
      ctx.font = fontSpec(10.5, 800);
      lines.forEach((line, idx) => {
        ctx.fillText(line, boxRect.x + 8, boxRect.y + 25 + idx * lineH);
      });

      ctx.restore();
    }
  }
}

export interface ComboPopupAnimState {
  elapsed: number;
  progress: number;
  scale: number;
  offsetY: number;
  alpha: number;
}

/**
 * 像素风连击消除特效组件 (`ComboEffectOverlay`)：
 * 在连续完成多次消除（combo >= 2）时，于屏幕中心绘制带有像素射线与霓虹描边的
 * 像素风 Combo 数字弹窗，并计算短暂衰减的像素级屏幕抖动偏移。
 */
export class ComboEffectOverlay {
  public static computeScreenShake(
    shakeTimeLeft: number,
    shakeIntensity: number,
    clockTime: number
  ): { x: number; y: number } {
    if (shakeTimeLeft <= 0 || shakeIntensity <= 0) {
      return { x: 0, y: 0 };
    }
    const decay = Math.min(1, shakeTimeLeft / 0.22);
    const mag = shakeIntensity * decay;
    const x = Math.round(Math.sin(clockTime * 78) * mag);
    const y = Math.round(Math.cos(clockTime * 64) * mag * 0.72);
    return { x, y };
  }

  public static computeAnimation(popup: ComboPopupState): ComboPopupAnimState {
    const maxTtl = Math.max(0.3, popup.maxTtl || 1.15);
    const remaining = Math.max(0, popup.ttl);
    const elapsed = Math.max(0, maxTtl - remaining);
    const progress = Math.max(0, Math.min(1, elapsed / maxTtl));

    // Elastic pixel pop-in: 0 -> 0.14s overshoots to 1.26x, 0.14s -> 0.28s settles to 1.0x
    let scale = 1;
    if (elapsed < 0.14) {
      const p = elapsed / 0.14;
      scale = 0.65 + 0.61 * (1 - Math.pow(1 - p, 2));
    } else if (elapsed < 0.28) {
      const p = (elapsed - 0.14) / 0.14;
      scale = 1.26 - 0.26 * p;
    } else {
      scale = 1 + Math.sin(elapsed * 18) * 0.025;
    }

    // Gentle upward float + crisp fade-out in final 30%
    const offsetY = -Math.round(progress * 18);
    const alpha =
      progress <= 0.7
        ? Math.min(1, Math.max(0.35, elapsed / 0.06))
        : Math.max(0, Math.min(1, (1 - progress) / 0.3));

    return { elapsed, progress, scale, offsetY, alpha };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    popup: ComboPopupState | null,
    frame: Rect,
    clockTime: number
  ): void {
    if (!popup || popup.ttl <= 0 || popup.combo < 2) return;
    const anim = ComboEffectOverlay.computeAnimation(popup);
    if (anim.alpha <= 0.02) return;

    const tier = popup.combo >= 4 ? 'hyper' : popup.combo === 3 ? 'super' : 'double';
    const primary = tier === 'hyper' ? '#38BDF8' : tier === 'super' ? '#FB7185' : '#FACC15';
    const accent = tier === 'hyper' ? '#A855F7' : tier === 'super' ? '#EA580C' : '#D97706';
    const plateBg = tier === 'hyper' ? '#1E1B4B' : tier === 'super' ? '#450A0A' : '#1E293B';
    const numColor = tier === 'hyper' ? '#E0F2FE' : tier === 'super' ? '#FFE4E6' : '#FEF08A';
    const titleText =
      popup.combo >= 4 ? '超级连击' : popup.combo === 3 ? '三连狂飙' : '连击消除';

    const cx = Math.round(frame.x + frame.w * 0.5);
    const cy = Math.round(frame.y + frame.h * 0.45 + anim.offsetY);
    const boxW = Math.min(Math.round(frame.w * 0.58), 216);
    const boxH = 74;

    ctx.save();
    ctx.globalAlpha = anim.alpha;
    ctx.translate(cx, cy);
    ctx.scale(anim.scale, anim.scale);

    // 1. Radiating pixel sparks / starbursts around center popup
    const sparkCount = 8;
    const pulseShift = (Math.sin(clockTime * 22) + 1) * 3;
    for (let i = 0; i < sparkCount; i++) {
      const angle = (Math.PI * 2 * i) / sparkCount + anim.elapsed * 0.8;
      const distX = Math.cos(angle) * (boxW * 0.54 + 10 + pulseShift);
      const distY = Math.sin(angle) * (boxH * 0.56 + 8 + pulseShift);
      const sz = i % 2 === 0 ? 5 : 3;
      ctx.fillStyle = i % 2 === 0 ? primary : '#FFFFFF';
      ctx.fillRect(Math.round(distX - sz / 2), Math.round(distY - sz / 2), sz, sz);
    }

    // 2. Stepped pixel drop-shadow & double neon frame
    const bx = Math.round(-boxW / 2);
    const by = Math.round(-boxH / 2);

    ctx.fillStyle = '#090D16';
    ctx.fillRect(bx + 4, by + 5, boxW, boxH);

    // Outer neon border + inner pixel plate
    ctx.fillStyle = primary;
    ctx.fillRect(bx - 2, by - 2, boxW + 4, boxH + 4);
    ctx.fillStyle = '#14161C';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = plateBg;
    ctx.fillRect(bx + 2, by + 2, boxW - 4, boxH - 4);

    // Corner pixel rivets
    ctx.fillStyle = primary;
    ctx.fillRect(bx + 4, by + 4, 4, 4);
    ctx.fillRect(bx + boxW - 8, by + 4, 4, 4);
    ctx.fillRect(bx + 4, by + boxH - 8, 4, 4);
    ctx.fillRect(bx + boxW - 8, by + boxH - 8, 4, 4);

    // Top accent ribbon strip
    const ribbonW = Math.round(boxW * 0.62);
    const ribbonH = 18;
    const rx = Math.round(-ribbonW / 2);
    const ry = by - 9;
    ctx.fillStyle = '#14161C';
    ctx.fillRect(rx - 1, ry - 1, ribbonW + 2, ribbonH + 2);
    ctx.fillStyle = accent;
    ctx.fillRect(rx, ry, ribbonW, ribbonH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(10, 800, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText, 0, ry + ribbonH * 0.5 + 0.5);

    // Main pixel COMBO label + giant stepped-outline number
    const numStr = `x${popup.combo}`;
    ctx.font = fontSpec(30, 800, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const numY = -2;
    ctx.fillStyle = '#14161C';
    ctx.fillText(numStr, -2, numY);
    ctx.fillText(numStr, 2, numY);
    ctx.fillText(numStr, 0, numY - 2);
    ctx.fillText(numStr, 0, numY + 2);
    ctx.fillStyle = numColor;
    ctx.fillText(numStr, 0, numY);

    ctx.font = fontSpec(10.5, 800, true);
    ctx.fillStyle = primary;
    ctx.fillText('COMBO', 0, by + boxH - 13);

    ctx.restore();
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
  private comboEffectOverlay = new ComboEffectOverlay();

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
      hasRealRewardedAd: (placement) => this.platform.hasRealRewardedAd(placement),
      showRewardedAd: (placement) => this.platform.showRewardedAd(placement),
      showBannerAd: (placement) => this.platform.showBannerAd(placement),
      hideBannerAd: () => this.platform.hideBannerAd(),
      showInterstitialAd: (placement) => this.platform.showInterstitialAd(placement),
      shareBattleReport: (payload) => this.platform.shareBattleReport(payload),
    };

    this.core = new GameCore(bridge);
    this.bindInput();
  }

  private bindInput(): void {
    this.platform.onTouchStart((pt) => {
      const bubbleBounds = this.voiceBubbleComponent.activeBubbleRects;
      const clickedOnBubble = this.voiceBubbleComponent.isPointInBubble(pt.x, pt.y);
      // 点击穿透检测：优先识别广播气泡下方对应的乘客卡片或按钮交互区
      this.hits.handlePointerDown(pt.x, pt.y, bubbleBounds);
      if (this.core.screen === 'PLAYING' || clickedOnBubble) {
        this.core.dismissVoiceBubbles();
        this.voiceBubbleComponent.clearActiveBounds();
      }
    });
    this.platform.onTouchMove((pt) => {
      this.hits.handlePointerMove(pt.x, pt.y, this.core.scrollOffsets);
    });
    this.platform.onTouchEnd((pt) => {
      this.hits.handlePointerUp(pt.x, pt.y, this.voiceBubbleComponent.activeBubbleRects);
    });
    this.platform.onTouchCancel(() => {
      this.hits.handlePointerCancel();
    });
    this.platform.onScrollWheel((dx, dy, pt) => {
      this.hits.handleWheel(dx, dy, pt.x, pt.y, this.core.scrollOffsets);
    });
  }

  public start(): void {
    if (this.started) return;
    this.started = true;
    this.resources.preloadAll().catch(() => {});
    if (this.core.screen === 'TITLE_MENU') {
      this.platform.showBannerAd('menu_bottom');
    }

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
      const shake = ComboEffectOverlay.computeScreenShake(
        this.core.shakeTimeLeft,
        this.core.shakeIntensity,
        this.core.clockTime
      );

      ctx.save();
      ctx.beginPath();
      ctx.rect(frame.x, frame.y, frame.w, frame.h);
      ctx.clip();
      ctx.translate(shake.x, shake.y);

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
          this.core.clockTime,
          stageLayout
        );
      }

      ctx.restore();

      if (screen === 'PLAYING' && !this.core.activeIntroModal) {
        this.comboEffectOverlay.render(ctx, this.core.comboPopup, frame, this.core.clockTime);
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

    if (this.core.shareReportModalOpen) {
      renderBattleReportModal(ctx, this.core, this.hits, frame);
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
