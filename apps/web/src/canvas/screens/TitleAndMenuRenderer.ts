import {
  computeAchievementMedals,
  DESTINATIONS,
  STATION_NAMES_120,
  TOTAL_LEVELS,
  ZONE_META,
  getLevelTag,
} from '../../../../../packages/core/src/index';
import type { GameCore } from '../../core/GameCore';
import {
  drawPixelBox,
  drawPixelButton,
  drawStar,
  drawTextEllipsis,
  drawTicketIcon,
  fontSpec,
  wrapTextLines,
} from '../CanvasPrimitives';
import { drawPixelIcon, type PixelIconId } from '../CanvasIcons';
import { drawDestinationIcon, drawPixelPassenger } from '../CanvasSprites';
import type { HitRegionRegistry, Rect } from '../HitRegionRegistry';

export function renderTitleMenu(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number
): void {
  const { x: fx, y: fy, w: fw, h: fh } = frame;
  const pad = 12;
  const topY = fy + safeTop + 10;
  const bottomY = fy + fh - safeBottom - 10;

  const grad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  grad.addColorStop(0, '#2A3359');
  grad.addColorStop(0.5, '#222947');
  grad.addColorStop(1, '#1A1F36');
  ctx.fillStyle = grad;
  ctx.fillRect(fx, fy, fw, fh);

  const medals = computeAchievementMedals(core.save);
  const unlockedMedals = medals.filter((m) => m.tier !== 'locked').length;
  const totalStars = Object.values(core.save.stars).reduce((sum, s) => sum + s, 0);
  const bestCombo = Math.max(core.save.campaignBestCombo ?? 0, core.save.endlessBestCombo ?? 0);
  const nextLevel = Math.min(TOTAL_LEVELS, core.save.unlockedLevel);
  const daily = core.getDailyTaskSnapshot();

  const chipH = 26;
  const chipSpecs = [
    { label: `${core.save.tickets}`, color: '#FCD34D', kind: 'ticket' as const, w: 62 },
    { label: `${totalStars}/${TOTAL_LEVELS * 3}`, color: '#BAE6FD', kind: 'star' as const, w: 74 },
    { label: `${unlockedMedals}/${medals.length}`, color: '#6EE7B7', kind: 'medal' as const, w: 54 },
  ];
  let cx = fx + pad;
  for (const ch of chipSpecs) {
    drawPixelBox(ctx, { x: cx, y: topY, w: ch.w, h: chipH }, '#19203A', { shadowOffset: 2, radius: 2 });
    if (ch.kind === 'ticket') drawTicketIcon(ctx, cx + 12, topY + chipH / 2, 11);
    else if (ch.kind === 'star') drawStar(ctx, cx + 11, topY + chipH / 2, 5.5, true);
    else drawPixelIcon(ctx, 'medal', cx + 11, topY + chipH / 2, 12);
    ctx.fillStyle = ch.color;
    ctx.font = fontSpec(11, 800, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.label, cx + 21, topY + chipH / 2 + 0.5);
    cx += ch.w + 6;
  }

  const muteRect: Rect = { x: fx + fw - pad - 62, y: topY, w: 62, h: chipH };
  drawPixelButton(
    ctx,
    muteRect,
    core.save.muted ? '静音' : '声音',
    core.save.muted ? '#3F2737' : '#252D46',
    hits.activePressId === 'title-mute',
    {
      fontSize: 11,
      textColor: core.save.muted ? '#FDA4AF' : '#6EE7B7',
      icon: core.save.muted ? 'sound_off' : 'sound_on',
      iconSize: 12,
    }
  );
  hits.addButton('title-mute', muteRect, () => core.toggleMute());

  const plaqueW = Math.min(330, fw - pad * 2);
  const plaqueX = fx + (fw - plaqueW) / 2;
  const plaqueY = topY + chipH + 10;
  const plaqueH = 52;
  drawPixelBox(ctx, { x: plaqueX, y: plaqueY, w: plaqueW, h: plaqueH }, '#1F2C56', {
    borderWidth: 3,
    shadowOffset: 4,
    radius: 3,
  });
  ctx.fillStyle = '#FCD34D';
  for (const [rx, ry] of [
    [plaqueX + 6, plaqueY + 6],
    [plaqueX + plaqueW - 11, plaqueY + 6],
    [plaqueX + 6, plaqueY + plaqueH - 11],
    [plaqueX + plaqueW - 11, plaqueY + plaqueH - 11],
  ]) {
    ctx.fillRect(rx, ry, 5, 5);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = fontSpec(25, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('下一站，别挤了！', fx + fw / 2, plaqueY + 25);

  const subPillW = Math.min(256, fw - 44);
  const subPillX = fx + (fw - subPillW) / 2;
  const subPillY = plaqueY + plaqueH - 7;
  drawPixelBox(ctx, { x: subPillX, y: subPillY, w: subPillW, h: 20 }, '#D93B34', {
    borderWidth: 2,
    shadowOffset: 2,
    radius: 2,
  });
  ctx.fillStyle = '#FFFFFF';
  ctx.font = fontSpec(10.5, 800);
  ctx.fillText('早高峰大叔大喇叭发泄神器 · 凑齐三人喷射下车', fx + fw / 2, subPillY + 10.5);

  const bottomSecH = 48;
  const bottomSecY = bottomY - bottomSecH;
  const modeBtnH = 40;
  const modeBtnY = bottomSecY - 8 - modeBtnH;
  const playBtnH = 46;
  const playBtnY = modeBtnY - 8 - playBtnH;

  const heroY = subPillY + 26;
  const heroH = Math.max(124, playBtnY - heroY - 12);
  const heroRect: Rect = { x: fx + pad, y: heroY, w: fw - pad * 2, h: heroH };
  drawPixelBox(ctx, heroRect, '#141B30', { borderWidth: 3, shadowOffset: 4, radius: 3 });

  ctx.save();
  ctx.beginPath();
  ctx.rect(heroRect.x + 2, heroRect.y + 2, heroRect.w - 4, heroRect.h - 4);
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, heroRect.y, 0, heroRect.y + heroRect.h);
  skyGrad.addColorStop(0, '#1B254B');
  skyGrad.addColorStop(0.58, '#283663');
  skyGrad.addColorStop(1, '#1A2033');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h);

  const bldgs = [
    { x: 10, w: 36, h: 72, c: '#111830' },
    { x: 52, w: 46, h: 92, c: '#151E3B' },
    { x: 106, w: 34, h: 64, c: '#10162B' },
    { x: 152, w: 54, h: 105, c: '#162040' },
    { x: 214, w: 42, h: 78, c: '#121933' },
    { x: 266, w: 52, h: 96, c: '#172245' },
    { x: 322, w: 40, h: 68, c: '#111830' },
  ];
  const baseLineY = heroRect.y + heroRect.h * 0.68;
  for (const b of bldgs) {
    const bx = heroRect.x + (b.x / 360) * heroRect.w;
    const bw = (b.w / 360) * heroRect.w;
    const bh = Math.min(heroRect.h * 0.56, b.h * 0.72);
    ctx.fillStyle = b.c;
    ctx.fillRect(bx, baseLineY - bh, bw, bh);
    ctx.fillStyle = '#FCD34D';
    for (let wy = baseLineY - bh + 8; wy < baseLineY - 12; wy += 12) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 9) {
        if ((Math.floor(wx) + Math.floor(wy)) % 3 !== 0) {
          ctx.fillRect(wx, wy, 4, 5);
        }
      }
    }
  }

  const trackY = heroRect.y + heroRect.h * 0.56;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(heroRect.x, trackY, heroRect.w, 10);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(heroRect.x, trackY + 2, heroRect.w, 2);

  const cycle = (core.clockTime * 38) % (heroRect.w + 180);
  const trainX = heroRect.x - 160 + cycle;
  const trainY = trackY - 26;
  for (let car = 0; car < 2; car++) {
    const cxCar = trainX + car * 78;
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(cxCar, trainY, 74, 24);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(cxCar, trainY, 74, 6);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cxCar, trainY + 15, 74, 3);
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(cxCar + 8, trainY + 8, 12, 6);
    ctx.fillRect(cxCar + 26, trainY + 8, 18, 11);
    ctx.fillRect(cxCar + 50, trainY + 8, 12, 6);
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cxCar, trainY, 74, 24);
  }

  const platY = heroRect.y + heroRect.h * 0.68;
  ctx.fillStyle = '#334155';
  ctx.fillRect(heroRect.x, platY, heroRect.w, heroRect.h - (platY - heroRect.y));
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(heroRect.x, platY, heroRect.w, 3);

  const charY = platY + 18;
  drawPixelPassenger(
    ctx,
    { id: 't-uncle', destination: 'park', profession: 'inspector', role: 'normal' },
    heroRect.x + heroRect.w * 0.16,
    charY,
    30,
    core.clockTime
  );
  drawPixelPassenger(
    ctx,
    { id: 't-hogger', destination: null, profession: 'commuter', role: 'hogger' },
    heroRect.x + heroRect.w * 0.38,
    charY,
    28,
    core.clockTime
  );
  drawPixelPassenger(
    ctx,
    { id: 't-cutter', destination: 'beach', profession: 'commuter', role: 'cutter' },
    heroRect.x + heroRect.w * 0.56,
    charY,
    28,
    core.clockTime
  );
  drawPixelPassenger(
    ctx,
    { id: 't-couple1', destination: 'campus', profession: 'pupil', role: 'normal', pairId: 'p' },
    heroRect.x + heroRect.w * 0.74,
    charY,
    28,
    core.clockTime
  );
  drawPixelPassenger(
    ctx,
    { id: 't-couple2', destination: 'campus', profession: 'pupil', role: 'normal', pairId: 'p' },
    heroRect.x + heroRect.w * 0.85,
    charY,
    28,
    core.clockTime
  );

  drawPixelBox(
    ctx,
    { x: heroRect.x + 8, y: heroRect.y + 8, w: 120, h: 20 },
    'rgba(20, 25, 43, 0.92)',
    { borderWidth: 1, shadowOffset: 0, radius: 2 }
  );
  ctx.fillStyle = '#F1F5F9';
  ctx.font = fontSpec(10.5, 800, true);
  ctx.textAlign = 'left';
  ctx.fillText(`地铁进度 ${core.save.unlockedLevel}/${TOTAL_LEVELS} 关`, heroRect.x + 14, heroRect.y + 18.5);

  const footerGrad = ctx.createLinearGradient(0, heroRect.y + heroRect.h - 26, 0, heroRect.y + heroRect.h);
  footerGrad.addColorStop(0, 'rgba(13,17,29,0.2)');
  footerGrad.addColorStop(1, 'rgba(13,17,29,0.92)');
  ctx.fillStyle = footerGrad;
  ctx.fillRect(heroRect.x, heroRect.y + heroRect.h - 26, heroRect.w, 26);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = fontSpec(10.5, 700, true);
  ctx.fillText(`最高 ${bestCombo} 连消`, heroRect.x + 10, heroRect.y + heroRect.h - 11);
  ctx.textAlign = 'right';
  ctx.fillText(
    `末班车 ${core.save.endlessBestStops} 站 · ${core.save.endlessBestDelivered} 人`,
    heroRect.x + heroRect.w - 10,
    heroRect.y + heroRect.h - 11
  );

  ctx.restore();

  const playRect: Rect = { x: fx + pad, y: playBtnY, w: fw - pad * 2, h: playBtnH };
  drawPixelButton(
    ctx,
    playRect,
    `继续关卡 · 第 ${nextLevel} 关`,
    '#57B947',
    hits.activePressId === 'title-play',
    { fontSize: 15.5, icon: 'play', iconSize: 14 }
  );
  hits.addButton('title-play', playRect, () => core.startCampaignContinue());

  const halfW = Math.floor((fw - pad * 2 - 8) / 2);
  const selectRect: Rect = { x: fx + pad, y: modeBtnY, w: halfW, h: modeBtnH };
  drawPixelButton(
    ctx,
    selectRect,
    '地铁站选关',
    '#2B3558',
    hits.activePressId === 'title-select',
    { fontSize: 13, icon: 'train', iconSize: 14 }
  );
  hits.addButton('title-select', selectRect, () => core.openLevelSelect());

  const endlessRect: Rect = { x: fx + pad + halfW + 8, y: modeBtnY, w: halfW, h: modeBtnH };
  drawPixelButton(
    ctx,
    endlessRect,
    '末班车无尽',
    '#2563EB',
    hits.activePressId === 'title-endless',
    { fontSize: 13, icon: 'moon', iconSize: 14 }
  );
  hits.addButton('title-endless', endlessRect, () => core.startEndless());

  const gap4 = 6;
  const btn4W = Math.floor((fw - pad * 2 - gap4 * 3) / 4);
  const bottomItems: Array<{
    id: string;
    label: string;
    icon: PixelIconId;
    bg: string;
    dot: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'title-daily',
      label: daily.allCompleted ? '任务完成' : `任务 ${daily.completedCount}/3`,
      icon: 'gift',
      bg: daily.allCompleted ? '#0D9488' : '#E11D48',
      dot: !daily.allCompleted,
      onClick: () => core.openDailyTasks(),
    },
    {
      id: 'title-shop',
      label: '商店',
      icon: 'bag',
      bg: '#EA580C',
      dot: false,
      onClick: () => core.openShop(),
    },
    {
      id: 'title-rank',
      label: '排行',
      icon: 'crown',
      bg: '#D97706',
      dot: false,
      onClick: () => core.openLeaderboard(),
    },
    {
      id: 'title-ach',
      label: '成就',
      icon: 'medal',
      bg: '#7C3AED',
      dot: false,
      onClick: () => core.openAchievements('medals'),
    },
  ];

  bottomItems.forEach((b, i) => {
    const bx = fx + pad + i * (btn4W + gap4);
    const r: Rect = { x: bx, y: bottomSecY, w: btn4W, h: bottomSecH };
    drawPixelButton(ctx, r, '', b.bg, hits.activePressId === b.id, {
      fontSize: 13,
      subLabel: b.label,
      icon: b.icon,
      iconSize: 17,
    });
    if (b.dot) {
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 6, r.y + 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    hits.addButton(b.id, r, b.onClick);
  });
}

export function renderLevelSelect(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number
): void {
  const { x: fx, y: fy, w: fw, h: fh } = frame;
  const topY = fy + safeTop;
  const headerH = 44;

  ctx.fillStyle = '#2A4329';
  ctx.fillRect(fx, fy, fw, fh);

  ctx.fillStyle = '#232A42';
  ctx.fillRect(fx, topY, fw, headerH);
  ctx.fillStyle = '#14161C';
  ctx.fillRect(fx, topY + headerH - 2, fw, 2);

  const backRect: Rect = { x: fx + 10, y: topY + 8, w: 58, h: 28 };
  drawPixelButton(ctx, backRect, '返回', '#D9463E', hits.activePressId === 'ls-back', {
    fontSize: 11.5,
    icon: 'back',
    iconSize: 11,
  });
  hits.addButton('ls-back', backRect, () => core.openTitleMenu());

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(13.5, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawTextEllipsis(ctx, `全城轨交路线（1–${TOTAL_LEVELS}）`, fx + 74, topY + 22, fw - 205);

  const jumpRect: Rect = { x: fx + fw - 122, y: topY + 9, w: 62, h: 26 };
  const targetCur = Math.min(TOTAL_LEVELS, core.save.unlockedLevel);
  drawPixelButton(ctx, jumpRect, `第${targetCur}关`, '#2563EB', hits.activePressId === 'ls-jump', {
    fontSize: 10.5,
    mono: true,
  });
  hits.addButton('ls-jump', jumpRect, () => {
    const zIdx = Math.floor((targetCur - 1) / 20);
    const rowInZone = Math.floor(((targetCur - 1) % 20) / 3);
    core.scrollOffsets.LEVEL_SELECT = Math.max(0, zIdx * 760 + rowInZone * 96 - 120);
  });

  drawTicketIcon(ctx, fx + fw - 44, topY + 22, 11);
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(11.5, 800, true);
  ctx.textAlign = 'left';
  ctx.fillText(`${core.save.tickets}`, fx + fw - 35, topY + 22.5);

  const topoY = topY + headerH;
  const topoH = 92;
  ctx.fillStyle = '#161C2E';
  ctx.fillRect(fx, topoY, fw, topoH);
  ctx.fillStyle = '#14161C';
  ctx.fillRect(fx, topoY + topoH - 2, fw, 2);

  const currentZoneIdx = Math.min(5, Math.floor((targetCur - 1) / 20));
  ctx.fillStyle = '#CBD5E1';
  ctx.font = fontSpec(10, 700);
  ctx.textAlign = 'left';
  ctx.fillText('六大片区轨交总览（点击跳转）', fx + 10, topoY + 12);
  ctx.fillStyle = '#FCD34D';
  ctx.textAlign = 'right';
  ctx.fillText(`当前 ${currentZoneIdx + 1}号线`, fx + fw - 10, topoY + 12);

  const topoGrid = [ZONE_META[0], ZONE_META[1], ZONE_META[2], ZONE_META[5], ZONE_META[4], ZONE_META[3]];
  const cellGap = 6;
  const cellW = Math.floor((fw - 20 - cellGap * 2) / 3);
  const cellH = 28;
  topoGrid.forEach((z, gridIdx) => {
    const col = gridIdx % 3;
    const row = Math.floor(gridIdx / 3);
    const zx = fx + 10 + col * (cellW + cellGap);
    const zy = topoY + 22 + row * (cellH + 6);
    const idx = z.zoneId - 1;
    const unlocked = core.save.unlockedLevel >= z.startId;
    const isCur = idx === currentZoneIdx;
    let cleared = 0;
    for (let id = z.startId; id < z.startId + 20; id++) {
      if ((core.save.stars[id] ?? 0) > 0) cleared++;
    }
    const r: Rect = { x: zx, y: zy, w: cellW, h: cellH };
    drawPixelBox(ctx, r, isCur ? '#2C3960' : unlocked ? '#252E4A' : '#191F30', {
      borderColor: isCur ? '#FCD34D' : '#14161C',
      shadowOffset: 1,
      radius: 2,
    });
    ctx.fillStyle = unlocked ? z.lineHex : '#475569';
    ctx.fillRect(zx + 6, zy + 9, 8, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(10, 800);
    ctx.textAlign = 'left';
    ctx.fillText(z.lineCode, zx + 18, zy + 14.5);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = fontSpec(9.5, 700, true);
    ctx.textAlign = 'right';
    ctx.fillText(isCur ? '列车' : `${cleared}/20`, zx + cellW - 6, zy + 14.5);

    hits.addButton(`ls-zone-${z.zoneId}`, r, () => {
      core.scrollOffsets.LEVEL_SELECT = idx * 760;
    });
  });

  const listY = topoY + topoH;
  const listH = fy + fh - safeBottom - listY;
  const listRect: Rect = { x: fx, y: listY, w: fw, h: listH };

  const ROW_H = 96;
  const ZONE_BANNER_H = 54;
  const ZONE_BLOCK_H = ZONE_BANNER_H + 7 * ROW_H + 14;
  const totalContentH = ZONE_META.length * ZONE_BLOCK_H + 20;

  hits.addScrollZone('LEVEL_SELECT', listRect, totalContentH);
  const scrollY = Math.max(0, Math.min(Math.max(0, totalContentH - listH), core.scrollOffsets.LEVEL_SELECT ?? 0));
  core.scrollOffsets.LEVEL_SELECT = scrollY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(listRect.x, listRect.y, listRect.w, listRect.h);
  ctx.clip();

  const colXs = [fx + fw * 0.2, fx + fw * 0.5, fx + fw * 0.8];

  ZONE_META.forEach((zone, zoneIdx) => {
    const zoneTop = listY + 10 + zoneIdx * ZONE_BLOCK_H - scrollY;
    if (zoneTop + ZONE_BLOCK_H < listY - 40 || zoneTop > listY + listH + 40) {
      return;
    }

    const zoneLevels = core.levels.slice(zoneIdx * 20, zoneIdx * 20 + 20);
    const clearedCount = zoneLevels.filter((l) => (core.save.stars[l.id] ?? 0) > 0).length;
    const totalZoneStars = zoneLevels.reduce((acc, l) => acc + (core.save.stars[l.id] ?? 0), 0);

    const bannerRect: Rect = { x: fx + 10, y: zoneTop, w: fw - 20, h: 42 };
    drawPixelBox(ctx, bannerRect, '#252C44', { borderWidth: 2, shadowOffset: 2 });
    drawPixelBox(ctx, { x: bannerRect.x + 8, y: bannerRect.y + 9, w: 46, h: 22 }, zone.lineHex, {
      borderWidth: 1.5,
      shadowOffset: 0,
    });
    ctx.fillStyle = '#0F172A';
    ctx.font = fontSpec(10, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(zone.lineCode, bannerRect.x + 31, bannerRect.y + 20.5);

    ctx.fillStyle = '#FCD34D';
    ctx.font = fontSpec(11.5, 800);
    ctx.textAlign = 'left';
    drawTextEllipsis(ctx, zone.title, bannerRect.x + 60, bannerRect.y + 14, bannerRect.w - 135);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = fontSpec(9.5, 700, true);
    drawTextEllipsis(ctx, `${zone.subtitle} · ${clearedCount}/20 · ${totalZoneStars}星`, bannerRect.x + 60, bannerRect.y + 30, bannerRect.w - 70);

    const gridTop = zoneTop + ZONE_BANNER_H;
    const nodePos = (i: number) => {
      const row = Math.floor(i / 3);
      const pos = i % 3;
      const col = row % 2 === 1 ? 2 - pos : pos;
      return { x: colXs[col], y: gridTop + 34 + row * ROW_H };
    };

    for (let i = 0; i < 19; i++) {
      const p1 = nodePos(i);
      const p2 = nodePos(i + 1);
      const active = zone.startId + i < core.save.unlockedLevel;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = active ? zone.lineHex : '#64748B';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = '#1E2538';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    zoneLevels.forEach((lvl, idx) => {
      const pt = nodePos(idx);
      if (pt.y < listY - 40 || pt.y > listY + listH + 40) return;

      const unlocked = lvl.id <= core.save.unlockedLevel;
      const isCurrent = lvl.id === targetCur;
      const earnedStars = core.save.stars[lvl.id] ?? 0;
      const tag = getLevelTag(lvl.id);
      const isBoss = lvl.id % 10 === 0;

      const nodeRect: Rect = { x: pt.x - 24, y: pt.y - 24, w: 48, h: 48 };
      drawPixelButton(
        ctx,
        nodeRect,
        unlocked ? `${lvl.id}` : '',
        !unlocked ? '#3B4252' : isBoss ? '#7C4DFF' : '#57B947',
        hits.activePressId === `ls-lvl-${lvl.id}`,
        {
          fontSize: 16,
          mono: true,
          disabled: !unlocked,
          ringColor: isCurrent ? '#FCD34D' : undefined,
          icon: unlocked ? undefined : 'lock',
          iconSize: 18,
        }
      );

      const tagW = Math.max(26, tag.label.length * 10 + 8);
      ctx.fillStyle = tag.colorHex;
      ctx.fillRect(pt.x + 6, pt.y - 29, tagW, 14);
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pt.x + 6, pt.y - 29, tagW, 14);
      ctx.fillStyle = tag.textHex;
      ctx.font = fontSpec(8.5, 800);
      ctx.textAlign = 'center';
      ctx.fillText(tag.label, pt.x + 6 + tagW / 2, pt.y - 21.5);

      const stName = STATION_NAMES_120[lvl.id] ?? `第${lvl.id}站`;
      ctx.fillStyle = 'rgba(28,34,46,0.94)';
      ctx.fillRect(pt.x - 32, pt.y + 27, 64, 15);
      ctx.strokeStyle = '#14161C';
      ctx.lineWidth = 1;
      ctx.strokeRect(pt.x - 32, pt.y + 27, 64, 15);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = fontSpec(9, 800);
      drawTextEllipsis(ctx, stName, pt.x, pt.y + 34.5, 58, 'center');

      for (let s = 1; s <= 3; s++) {
        drawStar(ctx, pt.x + (s - 2) * 12, pt.y + 49, 4.5, s <= earnedStars);
      }

      if (unlocked) {
        hits.addButton(`ls-lvl-${lvl.id}`, { x: nodeRect.x, y: nodeRect.y, w: nodeRect.w, h: nodeRect.h + 18 }, () =>
          core.startLevel(lvl.id)
        );
      }
    });
  });

  ctx.restore();
}

export function renderDesktopSidePanel(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  panelRect: Rect
): void {
  const { x: px, y: py, w: pw } = panelRect;

  const c1: Rect = { x: px, y: py, w: pw, h: 162 };
  drawPixelBox(ctx, c1, '#232B45', { borderWidth: 3, shadowOffset: 4 });
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('站务大叔调度手册 · 120关版', px + 14, py + 14);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = fontSpec(11.5, 600);
  const manualLines = wrapTextLines(
    ctx,
    '你是手握大喇叭的早高峰站务大叔！点击黄色站位列首乘客上车；凑齐3名同站乘客立刻刷卡「喷射下车」！第6关起进入60s紧凑早高峰：每次下车+2秒，连消+3秒！',
    pw - 28
  );
  manualLines.forEach((line, idx) => {
    ctx.fillText(line, px + 14, py + 40 + idx * 17);
  });

  ctx.fillStyle = '#475569';
  ctx.fillRect(px + 14, py + 124, pw - 28, 1);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = fontSpec(11.5, 700, true);
  ctx.fillText(`累计票根：${core.save.tickets}`, px + 14, py + 134);
  ctx.textAlign = 'right';
  ctx.fillText(`已解锁：${core.save.unlockedLevel}/${TOTAL_LEVELS}`, px + pw - 14, py + 134);

  const c2: Rect = { x: px, y: py + 178, w: pw, h: 228 };
  drawPixelBox(ctx, c2, '#232B45', { borderWidth: 3, shadowOffset: 4 });
  ctx.fillStyle = '#F1F5F9';
  ctx.font = fontSpec(12, 800);
  ctx.textAlign = 'left';
  ctx.fillText('站点双编码图鉴（形状 + 色彩）', px + 14, c2.y + 12);

  Object.values(DESTINATIONS).forEach((d, idx) => {
    const ry = c2.y + 38 + idx * 36;
    drawPixelBox(ctx, { x: px + 14, y: ry, w: pw - 28, h: 30 }, '#1A2036', {
      borderWidth: 1.5,
      shadowOffset: 0,
    });
    ctx.fillStyle = d.hex;
    ctx.fillRect(px + 20, ry + 4, 22, 22);
    ctx.strokeStyle = '#14161C';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 20, ry + 4, 22, 22);
    drawDestinationIcon(ctx, d.id, px + 31, ry + 15, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fontSpec(11.5, 700);
    ctx.textBaseline = 'middle';
    ctx.fillText(d.name, px + 50, ry + 15.5);
    ctx.fillStyle = '#94A3B8';
    ctx.font = fontSpec(11, 600);
    ctx.textAlign = 'right';
    ctx.fillText(d.shapeLabel, px + pw - 22, ry + 15.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  });

  const c3: Rect = { x: px, y: c2.y + c2.h + 16, w: pw, h: 170 };
  drawPixelBox(ctx, c3, '#232B45', { borderWidth: 3, shadowOffset: 4 });
  ctx.fillStyle = '#F1F5F9';
  ctx.font = fontSpec(12, 800);
  ctx.fillText('早高峰狠角色与随机 VIP', px + 14, c3.y + 12);

  ctx.font = fontSpec(11, 600);
  const notes = [
    '• 5关大背包、7关熊孩子、9关小情侣、12关大爷、15关打伞+VIP',
    '• VIP 随机概率：5% -> 50%(超5关) -> 100%(超10关)',
    '• 支持普通话/粤语/川渝/东北话大喇叭实时切方言！',
    '• 零 DOM 纯 Canvas 架构 · 微信小游戏直出就绪',
  ];
  let ny = c3.y + 38;
  for (const n of notes) {
    ctx.fillStyle = '#CBD5E1';
    for (const ln of wrapTextLines(ctx, n, pw - 28)) {
      ctx.fillText(ln, px + 14, ny);
      ny += 16;
    }
    ny += 4;
  }
}
