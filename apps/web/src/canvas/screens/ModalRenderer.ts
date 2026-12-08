import {
  DAILY_TASK_CONFIG,
  formatChineseDate,
  getTodayDateKey,
  STREAK_MILESTONES,
  TOTAL_LEVELS,
} from '../../../../../packages/core/src/index';
import type { GameCore } from '../../core/GameCore';
import {
  drawHazardStripes,
  drawPixelBox,
  drawPixelButton,
  drawProgressBar,
  drawStar,
  drawTextEllipsis,
  fontSpec,
  wrapTextLines,
} from '../CanvasPrimitives';
import { drawPixelIcon, type PixelIconId } from '../CanvasIcons';
import { drawPixelPassenger } from '../CanvasSprites';
import type { HitRegionRegistry, Rect } from '../HitRegionRegistry';

/* ==================== 1. DAILY TASKS & STREAK MODAL ==================== */
export function renderCheckInModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.8)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('checkin-backdrop', frame, () => {});

  const modalW = Math.min(340, frame.w - 22);
  const modalH = Math.min(460, frame.h - 44);
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#1E2742', { borderColor: '#FACC15', borderWidth: 3, shadowOffset: 4 });

  const snap = core.getDailyTaskSnapshot();
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`每日站务值班 · ${snap.dateLabel}`, modalRect.x + 14, modalRect.y + 22);

  const closeRect: Rect = { x: modalRect.x + modalW - 38, y: modalRect.y + 8, w: 28, h: 26 };
  drawPixelButton(ctx, closeRect, '', '#DC2626', hits.activePressId === 'checkin-close', {
    icon: 'close',
    iconSize: 13,
  });
  hits.addButton('checkin-close', closeRect, () => core.closeDailyTasks());

  // Streak banner
  const streakRect: Rect = { x: modalRect.x + 12, y: modalRect.y + 42, w: modalW - 24, h: 38 };
  drawPixelBox(ctx, streakRect, '#263252', { shadowOffset: 1 });
  ctx.fillStyle = '#F8FAFC';
  ctx.font = fontSpec(11, 800);
  ctx.fillText(
    `连续全勤 ${snap.state.streakDays} 天（5天复古号 · 7天碧海号 · 15天霓虹号）`,
    streakRect.x + 10,
    streakRect.y + 19
  );

  // 3 Tasks
  const tY = modalRect.y + 90;
  const tasks: Array<{
    id: string;
    title: string;
    prog: string;
    reward: string;
    ratio: number;
    btnLabel: string;
    btnIcon?: PixelIconId;
    btnBg: string;
    disabled: boolean;
    onClick: () => void;
  }> = [
    {
      id: 't-checkin',
      title: '1. 每日站台打卡签到',
      prog: snap.state.checkedInToday ? '已完成' : '待打卡',
      reward: `+${DAILY_TASK_CONFIG.checkInTickets} 票根`,
      ratio: snap.state.checkedInToday ? 1 : 0,
      btnLabel: snap.state.checkedInToday
        ? snap.state.checkInAdClaimed
          ? '已双倍'
          : '+30双倍'
        : '立即打卡',
      btnIcon: snap.state.checkedInToday
        ? snap.state.checkInAdClaimed
          ? 'check'
          : 'tv_ad'
        : undefined,
      btnBg: snap.state.checkedInToday ? (snap.state.checkInAdClaimed ? '#475569' : '#D97706') : '#16A34A',
      disabled: snap.state.checkedInToday && snap.state.checkInAdClaimed,
      onClick: () => (snap.state.checkedInToday ? core.watchCheckInAd() : core.dailyCheckIn()),
    },
    {
      id: 't-deliver',
      title: `2. 今日累计送达 ${DAILY_TASK_CONFIG.deliverTarget} 位乘客`,
      prog: `${Math.min(snap.state.deliveredToday, DAILY_TASK_CONFIG.deliverTarget)}/${DAILY_TASK_CONFIG.deliverTarget}`,
      reward: `+${DAILY_TASK_CONFIG.deliverTickets} 票根`,
      ratio: snap.state.deliveredToday / DAILY_TASK_CONFIG.deliverTarget,
      btnLabel: snap.state.deliver40Claimed ? '已领奖' : '局内累计',
      btnIcon: snap.state.deliver40Claimed ? 'check' : undefined,
      btnBg: snap.state.deliver40Claimed ? '#059669' : '#334155',
      disabled: true,
      onClick: () => {},
    },
    {
      id: 't-endless',
      title: `3. 末班车无尽模式通关 ${DAILY_TASK_CONFIG.endlessClearTarget} 站`,
      prog: `${Math.min(snap.state.endlessClearsToday, DAILY_TASK_CONFIG.endlessClearTarget)}/${DAILY_TASK_CONFIG.endlessClearTarget}`,
      reward: `+${DAILY_TASK_CONFIG.endlessClearTickets} 票根`,
      ratio: snap.state.endlessClearsToday / DAILY_TASK_CONFIG.endlessClearTarget,
      btnLabel: snap.state.endless20Claimed ? '已领奖' : '末班挑战',
      btnIcon: snap.state.endless20Claimed ? 'check' : undefined,
      btnBg: snap.state.endless20Claimed ? '#059669' : '#2563EB',
      disabled: snap.state.endless20Claimed,
      onClick: () => {
        core.closeDailyTasks();
        core.startEndless();
      },
    },
  ];

  tasks.forEach((tk, idx) => {
    const ry = tY + idx * 78;
    const card: Rect = { x: modalRect.x + 12, y: ry, w: modalW - 24, h: 70 };
    drawPixelBox(ctx, card, '#222B44', { shadowOffset: 2 });

    ctx.fillStyle = '#F8FAFC';
    ctx.font = fontSpec(11.5, 800);
    ctx.textAlign = 'left';
    ctx.fillText(tk.title, card.x + 10, card.y + 18);

    ctx.fillStyle = '#FCD34D';
    ctx.font = fontSpec(10, 700, true);
    ctx.fillText(`${tk.prog} · 奖励 ${tk.reward}`, card.x + 10, card.y + 37);

    drawProgressBar(ctx, { x: card.x + 10, y: card.y + 48, w: card.w - 110, h: 10 }, tk.ratio, '#34D399');

    const btnR: Rect = { x: card.x + card.w - 90, y: card.y + 18, w: 80, h: 34 };
    drawPixelButton(ctx, btnR, tk.btnLabel, tk.btnBg, hits.activePressId === tk.id, {
      fontSize: 10.5,
      icon: tk.btnIcon,
      iconSize: 11,
      disabled: tk.disabled,
    });
    if (!tk.disabled) {
      hits.addButton(tk.id, btnR, tk.onClick);
    }
  });

  // Streak milestones summary at bottom
  const msY = modalRect.y + modalH - 96;
  ctx.fillStyle = '#94A3B8';
  ctx.font = fontSpec(10.5, 700);
  ctx.textAlign = 'left';
  ctx.fillText('全勤连胜里程碑（3项任务全完成计1天）：', modalRect.x + 14, msY);
  const msW = Math.floor((modalW - 24 - 12) / 3);
  STREAK_MILESTONES.forEach((ms, i) => {
    const claimed =
      ms.days === 5
        ? snap.state.milestone5Claimed
        : ms.days === 7
          ? snap.state.milestone7Claimed
          : snap.state.milestone15Claimed;
    const r: Rect = { x: modalRect.x + 12 + i * (msW + 6), y: msY + 14, w: msW, h: 52 };
    drawPixelBox(ctx, r, claimed ? '#065F46' : '#182036', {
      borderColor: claimed ? '#34D399' : '#334155',
      shadowOffset: 1,
    });
    ctx.fillStyle = '#FCD34D';
    ctx.font = fontSpec(11, 800);
    ctx.textAlign = 'center';
    ctx.fillText(`${ms.days}天奖励`, r.x + msW / 2, r.y + 18);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = fontSpec(9.5, 700);
    ctx.fillText(claimed ? '已解锁' : `+${ms.tickets}票+车`, r.x + msW / 2, r.y + 38);
  });
}

/* ==================== 2. MECHANIC INTRO MODAL ==================== */
export function renderMechanicIntroModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  const intro = core.activeIntroModal;
  if (!intro) return;

  ctx.fillStyle = 'rgba(10, 14, 26, 0.8)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('intro-backdrop', frame, () => {});

  const modalW = Math.min(332, frame.w - 26);
  const modalH = 290;
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#1E2742', {
    borderColor: intro.badgeTone === 'hazard' ? '#F87171' : '#34D399',
    borderWidth: 3,
    shadowOffset: 4,
  });

  // Badge pill
  drawPixelBox(
    ctx,
    { x: modalRect.x + 16, y: modalRect.y + 14, w: 146, h: 22 },
    intro.badgeTone === 'hazard' ? '#991B1B' : '#065F46',
    { shadowOffset: 1 }
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.font = fontSpec(10.5, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(intro.badge, modalRect.x + 89, modalRect.y + 25.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(16, 800);
  ctx.fillText(intro.title, modalRect.x + 16, modalRect.y + 58);

  let by = modalRect.y + 84;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = fontSpec(12, 600);
  for (const b of intro.bullets) {
    const lines = wrapTextLines(ctx, `• ${b}`, modalW - 36);
    for (const ln of lines) {
      ctx.fillText(ln, modalRect.x + 16, by);
      by += 18;
    }
    by += 4;
  }

  const okRect: Rect = { x: modalRect.x + 20, y: modalRect.y + modalH - 54, w: modalW - 40, h: 40 };
  drawPixelButton(ctx, okRect, '收到！发车进站', '#16A34A', hits.activePressId === 'intro-ok', {
    fontSize: 14,
    iconRight: 'play',
    iconSize: 12,
  });
  hits.addButton('intro-ok', okRect, () => core.confirmIntroModal());
}

/* ==================== 3. PAUSE MODAL ==================== */
export function renderPauseModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.8)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('pause-backdrop', frame, () => {});

  const modalW = Math.min(296, frame.w - 36);
  const modalH = 248;
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#1E2742', { borderColor: '#38BDF8', borderWidth: 3, shadowOffset: 4 });

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(17, 800);
  ctx.textAlign = 'center';
  ctx.fillText('列车临时停靠暂停', modalRect.x + modalW / 2, modalRect.y + 32);

  const btns: Array<{ id: string; label: string; icon: PixelIconId; bg: string; fn: () => void }> = [
    { id: 'pause-resume', label: '继续调度', icon: 'play', bg: '#16A34A', fn: () => core.resumeGame() },
    { id: 'pause-retry', label: '重新发车', icon: 'retry', bg: '#2563EB', fn: () => core.retryLevel() },
    { id: 'pause-menu', label: '返回大厅', icon: 'home', bg: '#475569', fn: () => core.openTitleMenu() },
  ];
  btns.forEach((b, idx) => {
    const r: Rect = { x: modalRect.x + 24, y: modalRect.y + 66 + idx * 54, w: modalW - 48, h: 42 };
    drawPixelButton(ctx, r, b.label, b.bg, hits.activePressId === b.id, {
      fontSize: 14,
      icon: b.icon,
      iconSize: 14,
    });
    hits.addButton(b.id, r, b.fn);
  });
}

/* ==================== 4. VICTORY MODAL ==================== */
function getReportTonePalette(tone: 'gold' | 'emerald' | 'rose' | 'sky'): {
  border: string;
  badgeBg: string;
  badgeText: string;
  titleColor: string;
} {
  if (tone === 'gold') {
    return { border: '#FACC15', badgeBg: '#B45309', badgeText: '#FEF08A', titleColor: '#FDE047' };
  }
  if (tone === 'rose') {
    return { border: '#FB7185', badgeBg: '#9F1239', badgeText: '#FFE4E6', titleColor: '#FDA4AF' };
  }
  if (tone === 'sky') {
    return { border: '#38BDF8', badgeBg: '#0369A1', badgeText: '#E0F2FE', titleColor: '#7DD3FC' };
  }
  return { border: '#34D399', badgeBg: '#065F46', badgeText: '#D1FAE5', titleColor: '#6EE7B7' };
}

export function renderVictoryModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.84)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('vic-backdrop', frame, () => {});

  const report = core.morningBattleReport;
  const showDoubleBtn = !core.alreadyDoubled;
  const modalW = Math.min(334, frame.w - 22);
  const modalH = Math.min(showDoubleBtn ? 378 : 332, frame.h - 24);
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#1E293B', { borderColor: '#34D399', borderWidth: 3, shadowOffset: 4 });

  ctx.fillStyle = '#34D399';
  ctx.font = fontSpec(17, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`第 ${core.currentLevelId} 关准点抵达！`, modalRect.x + modalW / 2, modalRect.y + 24);

  for (let s = 1; s <= 3; s++) {
    drawStar(ctx, modalRect.x + modalW / 2 + (s - 2) * 32, modalRect.y + 54, 12, s <= core.victoryStars);
  }

  const rewardText = `本趟奖励：+${core.victoryTickets} 票根 · 最高 ${core.maxCombo} 连消`;
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(12.5, 800, true);
  const rTextW = ctx.measureText(rewardText).width;
  const rStartX = modalRect.x + (modalW - (13 + 5 + rTextW)) / 2;
  drawPixelIcon(ctx, 'ticket', rStartX + 6.5, modalRect.y + 82, 12);
  ctx.textAlign = 'left';
  ctx.fillText(rewardText, rStartX + 18, modalRect.y + 82.5);
  ctx.textAlign = 'center';

  // 早高峰情绪成就战报卡
  const cardRect: Rect = { x: modalRect.x + 14, y: modalRect.y + 98, w: modalW - 28, h: 108 };
  if (report) {
    const pal = getReportTonePalette(report.accentTone);
    drawPixelBox(ctx, cardRect, '#0F172A', {
      borderColor: pal.border,
      borderWidth: 2,
      shadowOffset: 2,
      radius: 2,
    });

    // Top row: Emotion badge + Persona Title + Poster hint
    const badgeW = Math.min(82, Math.max(60, report.achievementBadge.length * 12 + 16));
    const badgeRect: Rect = { x: cardRect.x + 8, y: cardRect.y + 8, w: badgeW, h: 18 };
    drawPixelBox(ctx, badgeRect, pal.badgeBg, { borderColor: pal.border, borderWidth: 1, shadowOffset: 0, radius: 2 });
    ctx.fillStyle = pal.badgeText;
    ctx.font = fontSpec(9.5, 800);
    ctx.textAlign = 'center';
    ctx.fillText(report.achievementBadge, badgeRect.x + badgeW / 2, badgeRect.y + 9.5);

    ctx.fillStyle = pal.titleColor;
    ctx.font = fontSpec(12, 800);
    ctx.textAlign = 'left';
    drawTextEllipsis(
      ctx,
      `「${report.personaTitle}」`,
      badgeRect.x + badgeW + 6,
      cardRect.y + 17,
      cardRect.w - badgeW - 22
    );

    // Middle summary line
    ctx.fillStyle = '#E2E8F0';
    ctx.font = fontSpec(10.5, 700);
    const sumLines = wrapTextLines(ctx, report.summaryLine, cardRect.w - 18).slice(0, 2);
    sumLines.forEach((ln, idx) => {
      ctx.fillText(ln, cardRect.x + 9, cardRect.y + 39 + idx * 14);
    });

    // Bottom dialect quote strip
    const quoteStrip: Rect = { x: cardRect.x + 7, y: cardRect.y + 72, w: cardRect.w - 14, h: 28 };
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(quoteStrip.x, quoteStrip.y, quoteStrip.w, quoteStrip.h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(quoteStrip.x, quoteStrip.y, quoteStrip.w, quoteStrip.h);
    drawPixelIcon(ctx, 'megaphone', quoteStrip.x + 12, quoteStrip.y + 14, 11);
    ctx.fillStyle = '#FEF08A';
    ctx.font = fontSpec(9.5, 700);
    drawTextEllipsis(
      ctx,
      `${report.dialectLabel}：「${report.dialectQuote}」`,
      quoteStrip.x + 22,
      quoteStrip.y + 14.5,
      quoteStrip.w - 28
    );

    hits.addButton('vic-report-card', cardRect, () => core.openShareReportModal());
  }

  let curY = modalRect.y + 216;
  if (showDoubleBtn) {
    const dblRect: Rect = { x: modalRect.x + 16, y: curY, w: modalW - 32, h: 38 };
    drawPixelButton(
      ctx,
      dblRect,
      `看激励视频 · 票根翻倍 (+${core.victoryTickets})`,
      '#D97706',
      hits.activePressId === 'vic-double',
      { fontSize: 11.5, icon: 'tv_ad', iconSize: 13 }
    );
    hits.addButton('vic-double', dblRect, () => core.watchDoubleVictoryAd());
    curY += 46;
  }

  // Primary row: Share Battle Report + Next Level
  const shareW = Math.floor((modalW - 38) * 0.44);
  const nextW = modalW - 38 - shareW;
  const shareRect: Rect = { x: modalRect.x + 16, y: curY, w: shareW, h: 42 };
  const nextRect: Rect = { x: shareRect.x + shareW + 6, y: curY, w: nextW, h: 42 };
  drawPixelButton(
    ctx,
    shareRect,
    core.shareReportBonusClaimed ? '晒调度战报' : '晒战报 +5票',
    '#0284C7',
    hits.activePressId === 'vic-share',
    { fontSize: 11.5, icon: 'share', iconSize: 12 }
  );
  hits.addButton('vic-share', shareRect, () => core.openShareReportModal());

  const hasNext = core.currentLevelId < TOTAL_LEVELS;
  drawPixelButton(
    ctx,
    nextRect,
    hasNext ? `下一关 (第${core.currentLevelId + 1}关)` : '120关圆满通关',
    '#16A34A',
    hits.activePressId === 'vic-next',
    { fontSize: 12.5, icon: hasNext ? 'play' : 'trophy', iconSize: 12 }
  );
  hits.addButton('vic-next', nextRect, () => (hasNext ? core.nextCampaignLevel() : core.openLevelSelect()));
  curY += 50;

  const halfW = Math.floor((modalW - 40) / 2);
  const retryR: Rect = { x: modalRect.x + 16, y: curY, w: halfW, h: 34 };
  const menuR: Rect = { x: modalRect.x + 24 + halfW, y: curY, w: halfW, h: 34 };
  drawPixelButton(ctx, retryR, '重玩本关', '#2563EB', hits.activePressId === 'vic-retry', {
    fontSize: 11.5,
    icon: 'retry',
    iconSize: 12,
  });
  drawPixelButton(ctx, menuR, '返回大厅', '#475569', hits.activePressId === 'vic-menu', {
    fontSize: 11.5,
    icon: 'home',
    iconSize: 12,
  });
  hits.addButton('vic-retry', retryR, () => core.retryLevel());
  hits.addButton('vic-menu', menuR, () => core.openTitleMenu());
}

/* ==================== 5. FAIL / ENDLESS OVER MODAL ==================== */
export function renderFailModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.86)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('fail-backdrop', frame, () => {});

  const report = core.morningBattleReport;
  const showRevive = !core.reviveUsed;
  const modalW = Math.min(334, frame.w - 22);
  const modalH = Math.min(showRevive ? 344 : 292, frame.h - 24);
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#1F1B2E', {
    borderColor: core.vipFailed ? '#FACC15' : '#EF4444',
    borderWidth: 3,
    shadowOffset: 4,
  });

  ctx.fillStyle = core.vipFailed ? '#FCD34D' : '#F87171';
  ctx.font = fontSpec(17, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    core.isEndless ? `末班车停运 · 通关 ${core.stopsCleared} 站` : '早高峰调度受阻！',
    modalRect.x + modalW / 2,
    modalRect.y + 26
  );

  ctx.fillStyle = '#E2E8F0';
  ctx.font = fontSpec(11, 600);
  const reasonLines = wrapTextLines(ctx, core.failReason || '列车未能准点发车！', modalW - 32);
  reasonLines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, modalRect.x + modalW / 2, modalRect.y + 52 + idx * 15);
  });

  // Compact 早高峰抗压战报 strip
  if (report) {
    const pal = getReportTonePalette(report.accentTone);
    const stripR: Rect = { x: modalRect.x + 14, y: modalRect.y + 84, w: modalW - 28, h: 66 };
    drawPixelBox(ctx, stripR, '#14192D', {
      borderColor: pal.border,
      borderWidth: 1.5,
      shadowOffset: 1,
      radius: 2,
    });

    const badgeW = Math.min(80, Math.max(58, report.achievementBadge.length * 12 + 14));
    const badgeR: Rect = { x: stripR.x + 8, y: stripR.y + 8, w: badgeW, h: 17 };
    drawPixelBox(ctx, badgeR, pal.badgeBg, { borderColor: pal.border, borderWidth: 1, shadowOffset: 0, radius: 2 });
    ctx.fillStyle = pal.badgeText;
    ctx.font = fontSpec(9, 800);
    ctx.textAlign = 'center';
    ctx.fillText(report.achievementBadge, badgeR.x + badgeW / 2, badgeR.y + 9);

    ctx.fillStyle = pal.titleColor;
    ctx.font = fontSpec(11.5, 800);
    ctx.textAlign = 'left';
    drawTextEllipsis(ctx, `「${report.personaTitle}」`, badgeR.x + badgeW + 6, stripR.y + 17, stripR.w - badgeW - 20);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = fontSpec(10, 600);
    drawTextEllipsis(
      ctx,
      `${report.dialectLabel}：「${report.dialectQuote}」`,
      stripR.x + 8,
      stripR.y + 44,
      stripR.w - 16
    );
    hits.addButton('fail-report-card', stripR, () => core.openShareReportModal());
  }

  let curY = modalRect.y + 162;
  if (showRevive) {
    const reviveR: Rect = { x: modalRect.x + 16, y: curY, w: modalW - 32, h: 48 };
    drawPixelButton(
      ctx,
      reviveR,
      '看广告找大叔复活翻盘！',
      '#EA580C',
      hits.activePressId === 'fail-revive',
      { fontSize: 13, icon: 'megaphone', iconSize: 13, subLabel: '踢飞全部霸座 · 至少腾3空位 · 延停25秒' }
    );
    hits.addButton('fail-revive', reviveR, () => core.watchReviveAd());
    curY += 56;
  }

  const retryR: Rect = { x: modalRect.x + 16, y: curY, w: modalW - 32, h: 38 };
  drawPixelButton(ctx, retryR, '再试一次', '#2563EB', hits.activePressId === 'fail-retry', {
    fontSize: 13.5,
    icon: 'retry',
    iconSize: 13,
  });
  hits.addButton('fail-retry', retryR, () => core.retryLevel());
  curY += 46;

  const shareW = Math.floor((modalW - 38) * 0.46);
  const menuW = modalW - 38 - shareW;
  const shareR: Rect = { x: modalRect.x + 16, y: curY, w: shareW, h: 34 };
  const menuR: Rect = { x: shareR.x + shareW + 6, y: curY, w: menuW, h: 34 };
  drawPixelButton(ctx, shareR, '晒受阻战报', '#0284C7', hits.activePressId === 'fail-share', {
    fontSize: 11.5,
    icon: 'share',
    iconSize: 12,
  });
  drawPixelButton(ctx, menuR, '返回大厅', '#475569', hits.activePressId === 'fail-menu', {
    fontSize: 11.5,
    icon: 'home',
    iconSize: 12,
  });
  hits.addButton('fail-share', shareR, () => core.openShareReportModal());
  hits.addButton('fail-menu', menuR, () => core.openTitleMenu());
}

/* ==================== 5B. MORNING RUSH BATTLE REPORT SHARE POSTER ==================== */
export function renderBattleReportModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  const report = core.morningBattleReport;
  if (!report) return;

  ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('report-backdrop', frame, () => {});

  const pal = getReportTonePalette(report.accentTone);
  const modalW = Math.min(342, frame.w - 20);
  const modalH = Math.min(454, frame.h - 24);
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };

  drawPixelBox(ctx, modalRect, '#18223A', {
    borderColor: pal.border,
    borderWidth: 3,
    shadowOffset: 5,
    radius: 3,
  });

  // Top retro metro ticket hazard header
  drawHazardStripes(
    ctx,
    { x: modalRect.x + 4, y: modalRect.y + 4, w: modalW - 8, h: 7 },
    '#FACC15',
    '#0F172A'
  );

  const dateStr = formatChineseDate(getTodayDateKey());
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(13.5, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`今日地铁调度战报 · ${dateStr}`, modalRect.x + 14, modalRect.y + 28);

  const closeR: Rect = { x: modalRect.x + modalW - 38, y: modalRect.y + 15, w: 26, h: 24 };
  drawPixelButton(ctx, closeR, '', '#DC2626', hits.activePressId === 'report-close', {
    icon: 'close',
    iconSize: 12,
  });
  hits.addButton('report-close', closeR, () => core.closeShareReportModal());

  // Ticket stub notches on left & right edges
  ctx.fillStyle = '#060A14';
  ctx.fillRect(modalRect.x - 2, modalRect.y + 132, 7, 14);
  ctx.fillRect(modalRect.x + modalW - 5, modalRect.y + 132, 7, 14);

  // Persona Stamp & Summary Headline Card
  const heroRect: Rect = { x: modalRect.x + 14, y: modalRect.y + 46, w: modalW - 28, h: 94 };
  drawPixelBox(ctx, heroRect, '#0F172A', {
    borderColor: pal.border,
    borderWidth: 2,
    shadowOffset: 2,
    radius: 2,
  });

  const badgeW = Math.min(92, Math.max(66, report.achievementBadge.length * 12 + 18));
  const badgeR: Rect = { x: heroRect.x + 10, y: heroRect.y + 10, w: badgeW, h: 20 };
  drawPixelBox(ctx, badgeR, pal.badgeBg, { borderColor: pal.border, borderWidth: 1.5, shadowOffset: 0, radius: 2 });
  ctx.fillStyle = pal.badgeText;
  ctx.font = fontSpec(10, 800);
  ctx.textAlign = 'center';
  ctx.fillText(report.achievementBadge, badgeR.x + badgeW / 2, badgeR.y + 10.5);

  const lineChipR: Rect = { x: heroRect.x + heroRect.w - 78, y: heroRect.y + 10, w: 68, h: 20 };
  drawPixelBox(ctx, lineChipR, '#1E293B', { borderColor: '#475569', borderWidth: 1, shadowOffset: 0, radius: 2 });
  ctx.fillStyle = '#93C5FD';
  ctx.font = fontSpec(9.5, 800);
  ctx.fillText(report.lineTag, lineChipR.x + 34, lineChipR.y + 10.5);

  ctx.fillStyle = pal.titleColor;
  ctx.font = fontSpec(16, 800);
  ctx.textAlign = 'center';
  drawTextEllipsis(ctx, `「${report.personaTitle}」`, heroRect.x + heroRect.w / 2, heroRect.y + 45, heroRect.w - 18);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = fontSpec(11, 700);
  const heroLines = wrapTextLines(ctx, report.summaryLine, heroRect.w - 20).slice(0, 2);
  heroLines.forEach((ln, idx) => {
    ctx.fillText(ln, heroRect.x + heroRect.w / 2, heroRect.y + 66 + idx * 14);
  });

  // 3-Column Pixel Stat Boxes
  const statY = modalRect.y + 150;
  const statGap = 6;
  const statW = Math.floor((modalW - 28 - statGap * 2) / 3);
  report.stats.forEach((st, idx) => {
    const sr: Rect = { x: modalRect.x + 14 + idx * (statW + statGap), y: statY, w: statW, h: 52 };
    drawPixelBox(ctx, sr, '#222E4D', { borderColor: '#334155', shadowOffset: 1, radius: 2 });
    ctx.fillStyle = '#94A3B8';
    ctx.font = fontSpec(9.5, 700);
    ctx.textAlign = 'center';
    ctx.fillText(st.label, sr.x + statW / 2, sr.y + 16);
    ctx.fillStyle = '#FDE047';
    ctx.font = fontSpec(14, 800, true);
    ctx.fillText(st.value, sr.x + statW / 2, sr.y + 36);
  });

  // Attendant Uncle Portrait + Dialect Golden Quote Card
  const quoteBox: Rect = { x: modalRect.x + 14, y: modalRect.y + 212, w: modalW - 28, h: 112 };
  drawPixelBox(ctx, quoteBox, '#1E293B', { borderColor: '#475569', shadowOffset: 2, radius: 2 });

  const portraitBox: Rect = { x: quoteBox.x + 10, y: quoteBox.y + 16, w: 54, h: 66 };
  drawPixelBox(ctx, portraitBox, '#0F172A', { borderColor: '#334155', shadowOffset: 0, radius: 2 });
  drawPixelPassenger(
    ctx,
    { id: 'report-uncle', destination: null, profession: 'inspector', role: 'normal' },
    portraitBox.x + portraitBox.w / 2,
    portraitBox.y + portraitBox.h * 0.56,
    40,
    core.clockTime
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = fontSpec(8.5, 700);
  ctx.textAlign = 'center';
  ctx.fillText('站务大叔', quoteBox.x + 37, quoteBox.y + 94);

  const speechX = quoteBox.x + 74;
  const speechW = quoteBox.w - 84;
  drawPixelIcon(ctx, 'megaphone', speechX + 7, quoteBox.y + 20, 12);
  ctx.fillStyle = '#FACC15';
  ctx.font = fontSpec(10.5, 800);
  ctx.textAlign = 'left';
  ctx.fillText(`${report.dialectLabel}金句`, speechX + 18, quoteBox.y + 20.5);

  const switchDiaR: Rect = { x: quoteBox.x + quoteBox.w - 76, y: quoteBox.y + 10, w: 66, h: 21 };
  drawPixelButton(ctx, switchDiaR, '换方言', '#1D4ED8', hits.activePressId === 'report-dialect', {
    fontSize: 9.5,
  });
  hits.addButton('report-dialect', switchDiaR, () => core.cycleReportDialect());

  ctx.fillStyle = '#FEF9C3';
  ctx.font = fontSpec(11.5, 700);
  const qLines = wrapTextLines(ctx, `「${report.dialectQuote}」`, speechW).slice(0, 3);
  qLines.forEach((ln, idx) => {
    ctx.fillText(ln, speechX, quoteBox.y + 45 + idx * 17);
  });

  // Footer: Player Name + Viral WeChat Share CTA + Back
  const playerName = core.save.playerName?.trim() || '站台调度员';
  ctx.fillStyle = '#94A3B8';
  ctx.font = fontSpec(9.5, 700);
  ctx.textAlign = 'center';
  ctx.fillText(
    `调度员：${playerName} · 下一站不许挤！`,
    modalRect.x + modalW / 2,
    modalRect.y + modalH - 106
  );

  const shareBtnR: Rect = { x: modalRect.x + 16, y: modalRect.y + modalH - 92, w: modalW - 32, h: 44 };
  drawPixelButton(
    ctx,
    shareBtnR,
    '转发微信好友炫耀战报',
    '#16A34A',
    hits.activePressId === 'report-share-now',
    {
      fontSize: 13.5,
      icon: 'share',
      iconSize: 14,
      subLabel: core.shareReportBonusClaimed
        ? '已领分享奖励 · 一键生成朋友圈/群聊战报'
        : '首次分享本局战报立赠 +5 票根',
    }
  );
  hits.addButton('report-share-now', shareBtnR, () => {
    void core.triggerShareBattleReport();
  });

  const backR: Rect = { x: modalRect.x + 16, y: modalRect.y + modalH - 42, w: modalW - 32, h: 32 };
  drawPixelButton(ctx, backR, '返回结算', '#475569', hits.activePressId === 'report-back', {
    fontSize: 11.5,
    icon: 'back',
    iconSize: 11,
  });
  hits.addButton('report-back', backR, () => core.closeShareReportModal());
}

/* ==================== 6. SIMULATED REWARDED AD MODAL ==================== */
export function renderSimulatedAdModal(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect
): void {
  ctx.fillStyle = 'rgba(5, 8, 16, 0.94)';
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  hits.addButton('ad-backdrop', frame, () => {});

  const modalW = Math.min(316, frame.w - 30);
  const modalH = 260;
  const modalRect: Rect = {
    x: frame.x + (frame.w - modalW) / 2,
    y: frame.y + (frame.h - modalH) / 2,
    w: modalW,
    h: modalH,
  };
  drawPixelBox(ctx, modalRect, '#161F36', { borderColor: '#FACC15', borderWidth: 3, shadowOffset: 4 });

  const adTitle = '激励视频播放中（小游戏接入位）';
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14.5, 800);
  const adTw = ctx.measureText(adTitle).width;
  const adStartX = modalRect.x + (modalW - (15 + 5 + adTw)) / 2;
  drawPixelIcon(ctx, 'tv_ad', adStartX + 7.5, modalRect.y + 34, 14);
  ctx.textAlign = 'left';
  ctx.fillText(adTitle, adStartX + 20, modalRect.y + 34);
  ctx.textAlign = 'center';

  const desc =
    core.adContext?.kind === 'revive'
      ? '完成后踢飞全部霸座、清出至少 3 空位并延停 +25 秒！'
      : core.adContext?.kind === 'prop_refill'
        ? `完成后立刻${core.adContext.rewardSummary ?? '免费补给 1 次道具'}！`
        : core.adContext?.kind === 'double_tickets'
          ? `完成后立刻双倍领取 +${core.adContext.baseTickets ?? 15} 票根！`
          : '完成后立刻翻倍领取 +30 票根！';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = fontSpec(11.5, 600);
  ctx.fillText(desc, modalRect.x + modalW / 2, modalRect.y + 82);

  ctx.fillStyle = '#38BDF8';
  ctx.font = fontSpec(28, 800, true);
  if (core.adCountdown > 0) {
    ctx.fillText(`${core.adCountdown}s`, modalRect.x + modalW / 2, modalRect.y + 132);
  } else {
    const rdyTxt = '已就绪';
    const rdyW = ctx.measureText(rdyTxt).width;
    const rdyStart = modalRect.x + (modalW - (rdyW + 24)) / 2;
    ctx.textAlign = 'left';
    ctx.fillText(rdyTxt, rdyStart, modalRect.y + 132);
    drawPixelIcon(ctx, 'check', rdyStart + rdyW + 13, modalRect.y + 132, 20);
    ctx.textAlign = 'center';
  }

  const claimR: Rect = { x: modalRect.x + 22, y: modalRect.y + 174, w: modalW - 44, h: 40 };
  const ready = core.adCountdown <= 0;
  drawPixelButton(
    ctx,
    claimR,
    ready ? '领取奖励并返回' : `等待倒计时 (${core.adCountdown}s)...`,
    ready ? '#16A34A' : '#475569',
    hits.activePressId === 'ad-claim',
    { fontSize: 13, iconRight: ready ? 'play' : undefined, iconSize: 12, disabled: !ready }
  );
  if (ready) {
    hits.addButton('ad-claim', claimR, () => core.completeAd());
  }

  const cancelR: Rect = { x: modalRect.x + modalW - 76, y: modalRect.y + 222, w: 62, h: 26 };
  drawPixelButton(ctx, cancelR, '放弃', '#475569', hits.activePressId === 'ad-cancel', { fontSize: 10.5 });
  hits.addButton('ad-cancel', cancelR, () => core.cancelAd());
}
