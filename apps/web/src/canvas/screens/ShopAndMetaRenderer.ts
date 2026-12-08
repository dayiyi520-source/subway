import {
  CODEX_REQUIREMENTS,
  computeAchievementMedals,
  isCodexCollected,
  METRO_CITIES,
  MetroCityName,
  RARITY_META,
  STATION_RIVAL_ENTRIES,
  TOTAL_LEVELS,
  TRAIN_DECORATION_LIST,
  TRAIN_DECORATIONS,
  TRAIN_MODEL_LIST,
  TRAIN_MODELS,
  TrainDecorSlot,
} from '../../../../../packages/core/src/index';
import type { GameCore, PreviewAnglePreset } from '../../core/GameCore';
import {
  drawPixelBox,
  drawPixelButton,
  drawStar,
  drawTextEllipsis,
  drawTicketIcon,
  fontSpec,
  wrapTextLines,
} from '../CanvasPrimitives';
import {
  drawPixelDecorPreview,
  drawPixelIcon,
  type PixelIconId,
} from '../CanvasIcons';
import {
  drawOverheadBadge,
  drawPixelMedal,
  drawPixelPassenger,
  drawPixelTrainSidePreview,
} from '../CanvasSprites';
import type { HitRegionRegistry, Rect } from '../HitRegionRegistry';

/* ==================== 1. SHOP + 3D TRAIN PREVIEW ==================== */
export function renderShop(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number
): void {
  const { x: fx, y: fy, w: fw, h: fh } = frame;
  const topY = fy + safeTop;
  const bottomY = fy + fh - safeBottom;

  ctx.fillStyle = '#181E32';
  ctx.fillRect(fx, fy, fw, fh);

  // Header
  const headerH = 44;
  ctx.fillStyle = '#232B45';
  ctx.fillRect(fx, topY, fw, headerH);
  ctx.fillStyle = '#14161C';
  ctx.fillRect(fx, topY + headerH - 2, fw, 2);

  const backRect: Rect = { x: fx + 10, y: topY + 8, w: 58, h: 28 };
  drawPixelButton(ctx, backRect, '返回', '#D9463E', hits.activePressId === 'shop-back', {
    fontSize: 11.5,
    icon: 'back',
    iconSize: 11,
  });
  hits.addButton('shop-back', backRect, () => core.openTitleMenu());

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('车厢商店', fx + 76, topY + 22);

  drawTicketIcon(ctx, fx + fw - 52, topY + 22, 11);
  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(12, 800, true);
  ctx.fillText(`${core.save.tickets}`, fx + fw - 42, topY + 22.5);

  // Sub-tabs
  const tabY = topY + headerH + 8;
  const tabs: Array<{ id: 'trains' | 'decors'; label: string; icon: PixelIconId }> = [
    { id: 'trains', label: '列车涂装', icon: 'train' },
    { id: 'decors', label: '车体配饰', icon: 'sparkle' },
  ];
  const tGap = 8;
  const tW = Math.floor((fw - 20 - tGap) / 2);
  tabs.forEach((t, idx) => {
    const r: Rect = { x: fx + 10 + idx * (tW + tGap), y: tabY, w: tW, h: 30 };
    drawPixelButton(
      ctx,
      r,
      t.label,
      core.shopTab === t.id ? '#EA580C' : '#26304D',
      hits.activePressId === `shop-tab-${t.id}`,
      { fontSize: 11.5, icon: t.icon, iconSize: 12 }
    );
    hits.addButton(`shop-tab-${t.id}`, r, () => {
      core.shopTab = t.id as any;
      core.scrollOffsets.SHOP = 0;
    });
  });

  // Equipped train quick-preview banner (metro tunnel viewport + active decorations)
  const equippedId = core.save.equippedTrainModel ?? 'classic_blue';
  const equippedMeta = TRAIN_MODELS[equippedId];
  const equippedDecors = core.save.equippedDecorations ?? {};
  const bannerY = tabY + 38;
  const bannerRect: Rect = { x: fx + 10, y: bannerY, w: fw - 20, h: 88 };
  drawPixelBox(ctx, bannerRect, '#202A45', { borderColor: '#38BDF8', shadowOffset: 2 });

  const tunnelBox: Rect = { x: bannerRect.x + 8, y: bannerRect.y + 8, w: 132, h: 72 };
  drawPixelBox(ctx, tunnelBox, '#0F172A', { borderColor: '#334155', borderWidth: 1.5, shadowOffset: 0, radius: 2 });
  // Subtle station tile wall stripes behind train
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(tunnelBox.x + 4, tunnelBox.y + 8, tunnelBox.w - 8, 2);
  ctx.fillRect(tunnelBox.x + 4, tunnelBox.y + 22, tunnelBox.w - 8, 2);
  drawPixelTrainSidePreview(
    ctx,
    equippedId,
    equippedDecors,
    tunnelBox.x + 8,
    tunnelBox.y + 15,
    116,
    core.clockTime
  );

  const bTextX = bannerRect.x + 148;
  const bTextW = Math.max(80, bannerRect.w - 156);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = fontSpec(12.5, 800);
  ctx.textAlign = 'left';
  drawTextEllipsis(
    ctx,
    `当前座驾：${equippedMeta.name}`,
    bTextX,
    bannerRect.y + 22,
    bTextW
  );

  const slotSummaries: Array<{ label: string; id?: keyof typeof TRAIN_DECORATIONS }> = [
    { label: '顶', id: equippedDecors.roof },
    { label: '头', id: equippedDecors.front },
    { label: '侧', id: equippedDecors.side },
  ];
  const activeNames = slotSummaries
    .filter((s) => s.id && TRAIN_DECORATIONS[s.id])
    .map((s) => `${s.label}:${TRAIN_DECORATIONS[s.id!]!.name.slice(0, 4)}`);
  ctx.fillStyle = activeNames.length > 0 ? '#FCD34D' : '#94A3B8';
  ctx.font = fontSpec(10, 700);
  drawTextEllipsis(
    ctx,
    activeNames.length > 0 ? activeNames.join(' · ') : '配饰槽：未装配（前往“车体配饰”选购）',
    bTextX,
    bannerRect.y + 44,
    bTextW
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = fontSpec(9.5, 600);
  drawTextEllipsis(
    ctx,
    `${equippedMeta.rarityLabel}级 · 涂装与配饰实时生效于关卡底部车厢`,
    bTextX,
    bannerRect.y + 66,
    bTextW
  );

  // Scrollable content area
  const listY = bannerY + 96;
  const listH = bottomY - listY - 8;
  const listRect: Rect = { x: fx, y: listY, w: fw, h: listH };

  ctx.save();
  ctx.beginPath();
  ctx.rect(listRect.x, listRect.y, listRect.w, listRect.h);
  ctx.clip();

  if (core.shopTab === 'trains') {
    const rowH = 122;
    const totalH = TRAIN_MODEL_LIST.length * (rowH + 8) + 12;
    hits.addScrollZone('SHOP', listRect, totalH);
    const scrollY = Math.max(0, Math.min(Math.max(0, totalH - listH), core.scrollOffsets.SHOP ?? 0));
    core.scrollOffsets.SHOP = scrollY;

    TRAIN_MODEL_LIST.forEach((m, idx) => {
      const cy = listY + 6 + idx * (rowH + 8) - scrollY;
      if (cy + rowH < listY || cy > listY + listH) return;
      const cardRect: Rect = { x: fx + 10, y: cy, w: fw - 20, h: rowH };
      const unlocked = (core.save.unlockedTrainModels ?? ['classic_blue']).includes(m.id);
      const equipped = (core.save.equippedTrainModel ?? 'classic_blue') === m.id;

      drawPixelBox(ctx, cardRect, equipped ? '#263558' : '#242C45', {
        borderColor: equipped ? '#FACC15' : '#14161C',
        borderWidth: 2,
        shadowOffset: 2,
      });

      // Larger animated pixel side-view display box with track headroom
      const previewArea: Rect = { x: cardRect.x + 8, y: cardRect.y + 11, w: 124, h: 100 };
      drawPixelBox(ctx, previewArea, '#0F172A', {
        borderColor: equipped ? '#38BDF8' : '#334155',
        borderWidth: 1.5,
        shadowOffset: 1,
      });
      drawPixelTrainSidePreview(
        ctx,
        m.id,
        core.save.equippedDecorations,
        previewArea.x + 6,
        previewArea.y + 22,
        112,
        core.clockTime
      );
      ctx.fillStyle = equipped ? '#34D399' : unlocked ? '#38BDF8' : '#94A3B8';
      ctx.font = fontSpec(9.5, 800);
      ctx.textAlign = 'center';
      if (equipped) {
        drawPixelIcon(ctx, 'check', previewArea.x + 34, previewArea.y + 87, 9);
        ctx.fillText('当前座驾', previewArea.x + 66, previewArea.y + 87);
      } else {
        ctx.fillText(unlocked ? '已解锁' : '未解锁', previewArea.x + 62, previewArea.y + 87);
      }

      const tx = cardRect.x + 140;
      const tw = Math.max(80, cardRect.w - 150);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FCD34D';
      ctx.font = fontSpec(13, 800);
      drawTextEllipsis(ctx, `${m.name} [${m.rarityLabel}]`, tx, cardRect.y + 22, tw);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = fontSpec(10, 600);
      wrapTextLines(ctx, m.description, tw)
        .slice(0, 2)
        .forEach((ln, li) => ctx.fillText(ln, tx, cardRect.y + 42 + li * 14));

      ctx.fillStyle = '#94A3B8';
      ctx.font = fontSpec(9.5, 700);
      drawTextEllipsis(ctx, m.unlockWay, tx, cardRect.y + 80, Math.max(60, tw - 84));

      const actionRect: Rect = { x: cardRect.x + cardRect.w - 86, y: cardRect.y + 78, w: 76, h: 33 };
      if (equipped) {
        drawPixelButton(ctx, actionRect, '已装备', '#059669', false, {
          fontSize: 10.5,
          icon: 'check',
          iconSize: 11,
        });
      } else if (unlocked) {
        drawPixelButton(ctx, actionRect, '换乘此车', '#2563EB', hits.activePressId === `equip-${m.id}`, {
          fontSize: 10.5,
        });
        hits.addButton(`equip-${m.id}`, actionRect, () => core.equipTrainModel(m.id));
      } else if (m.shopPrice) {
        const canBuy = core.save.tickets >= m.shopPrice;
        drawPixelButton(
          ctx,
          actionRect,
          `${m.shopPrice}`,
          canBuy ? '#EA580C' : '#475569',
          hits.activePressId === `buy-train-${m.id}`,
          { fontSize: 10.5, icon: 'ticket', iconSize: 11, disabled: !canBuy }
        );
        if (canBuy) {
          hits.addButton(`buy-train-${m.id}`, actionRect, () => core.buyTrainModel(m.id, m.shopPrice!));
        }
      } else {
        drawPixelButton(ctx, actionRect, '任务解锁', '#475569', false, { fontSize: 10, disabled: true });
      }
    });
  } else {
    // Decors tab with slot filters
    const filterH = 28;
    const slots: Array<{ id: 'all' | TrainDecorSlot; label: string }> = [
      { id: 'all', label: '全部' },
      { id: 'roof', label: '车顶' },
      { id: 'front', label: '车头' },
      { id: 'side', label: '车身' },
    ];
    const fW = Math.floor((fw - 20 - 15) / 4);
    slots.forEach((s, idx) => {
      const r: Rect = { x: fx + 10 + idx * (fW + 5), y: listY + 2, w: fW, h: filterH };
      drawPixelButton(
        ctx,
        r,
        s.label,
        core.shopSlotFilter === s.id ? '#2563EB' : '#26304D',
        hits.activePressId === `decor-filter-${s.id}`,
        { fontSize: 10.5 }
      );
      hits.addButton(`decor-filter-${s.id}`, r, () => {
        core.shopSlotFilter = s.id;
        core.scrollOffsets.SHOP = 0;
      });
    });

    const filtered =
      core.shopSlotFilter === 'all'
        ? TRAIN_DECORATION_LIST
        : TRAIN_DECORATION_LIST.filter((d) => d.slot === core.shopSlotFilter);

    const rowH = 80;
    const totalH = 38 + filtered.length * (rowH + 8) + 12;
    hits.addScrollZone('SHOP', listRect, totalH);
    const scrollY = Math.max(0, Math.min(Math.max(0, totalH - listH), core.scrollOffsets.SHOP ?? 0));
    core.scrollOffsets.SHOP = scrollY;

    filtered.forEach((d, idx) => {
      const cy = listY + 38 + idx * (rowH + 8) - scrollY;
      if (cy + rowH < listY + 32 || cy > listY + listH) return;
      const cardRect: Rect = { x: fx + 10, y: cy, w: fw - 20, h: rowH };
      const unlocked = (core.save.unlockedDecorations ?? []).includes(d.id);
      const equipped = core.save.equippedDecorations?.[d.slot] === d.id;

      drawPixelBox(ctx, cardRect, equipped ? '#263558' : '#242C45', {
        borderColor: equipped ? '#FACC15' : '#14161C',
        shadowOffset: 2,
      });
      drawPixelBox(ctx, { x: cardRect.x + 10, y: cardRect.y + 15, w: 50, h: 50 }, '#0F172A', {
        borderColor: d.accentColor,
        borderWidth: 2,
        shadowOffset: 1,
      });
      drawPixelDecorPreview(ctx, d.id, cardRect.x + 35, cardRect.y + 40, 34);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = fontSpec(12.5, 800);
      ctx.fillText(`${d.name} · ${d.slotLabel}`, cardRect.x + 70, cardRect.y + 26);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = fontSpec(10, 600);
      drawTextEllipsis(ctx, d.description, cardRect.x + 70, cardRect.y + 50, cardRect.w - 158);

      const actRect: Rect = { x: cardRect.x + cardRect.w - 82, y: cardRect.y + 22, w: 72, h: 36 };
      if (unlocked) {
        drawPixelButton(
          ctx,
          actRect,
          equipped ? '卸下' : '装上',
          equipped ? '#475569' : '#059669',
          hits.activePressId === `eq-dec-${d.id}`,
          { fontSize: 11 }
        );
        hits.addButton(`eq-dec-${d.id}`, actRect, () => core.toggleEquipDecoration(d.id));
      } else {
        const canBuy = core.save.tickets >= d.price;
        drawPixelButton(
          ctx,
          actRect,
          `${d.price}`,
          canBuy ? '#EA580C' : '#475569',
          hits.activePressId === `buy-dec-${d.id}`,
          { fontSize: 11, icon: 'ticket', iconSize: 11, disabled: !canBuy }
        );
        if (canBuy) {
          hits.addButton(`buy-dec-${d.id}`, actRect, () => core.buyDecoration(d.id, d.price));
        }
      }
    });
  }

  ctx.restore();
}



/* ==================== 2. ACHIEVEMENTS & CODEX ==================== */
export function renderAchievements(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number
): void {
  const { x: fx, y: fy, w: fw, h: fh } = frame;
  const topY = fy + safeTop;
  const bottomY = fy + fh - safeBottom;

  ctx.fillStyle = '#181E32';
  ctx.fillRect(fx, fy, fw, fh);

  const headerH = 44;
  ctx.fillStyle = '#232B45';
  ctx.fillRect(fx, topY, fw, headerH);
  ctx.fillStyle = '#14161C';
  ctx.fillRect(fx, topY + headerH - 2, fw, 2);

  const backRect: Rect = { x: fx + 10, y: topY + 8, w: 58, h: 28 };
  drawPixelButton(ctx, backRect, '返回', '#D9463E', hits.activePressId === 'ach-back', {
    fontSize: 11.5,
    icon: 'back',
    iconSize: 11,
  });
  hits.addButton('ach-back', backRect, () => core.openTitleMenu());

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('地铁勋章馆 & 乘客图鉴', fx + 76, topY + 22);

  // Two tabs
  const tabY = topY + headerH + 8;
  const halfW = Math.floor((fw - 26) / 2);
  const tab1: Rect = { x: fx + 10, y: tabY, w: halfW, h: 30 };
  const tab2: Rect = { x: fx + 16 + halfW, y: tabY, w: halfW, h: 30 };
  drawPixelButton(
    ctx,
    tab1,
    '荣誉勋章',
    core.achievementsTab === 'medals' ? '#7C3AED' : '#26304D',
    hits.activePressId === 'ach-t1',
    { fontSize: 12, icon: 'medal', iconSize: 13 }
  );
  drawPixelButton(
    ctx,
    tab2,
    '乘客图鉴 (20)',
    core.achievementsTab === 'codex' ? '#7C3AED' : '#26304D',
    hits.activePressId === 'ach-t2',
    { fontSize: 12, icon: 'book', iconSize: 13 }
  );
  hits.addButton('ach-t1', tab1, () => {
    core.achievementsTab = 'medals';
    core.scrollOffsets.ACHIEVEMENTS = 0;
  });
  hits.addButton('ach-t2', tab2, () => {
    core.achievementsTab = 'codex';
    core.scrollOffsets.ACHIEVEMENTS = 0;
  });

  const listY = tabY + 38;
  const listH = bottomY - listY - 8;
  const listRect: Rect = { x: fx, y: listY, w: fw, h: listH };

  ctx.save();
  ctx.beginPath();
  ctx.rect(listRect.x, listRect.y, listRect.w, listRect.h);
  ctx.clip();

  if (core.achievementsTab === 'medals') {
    const medals = computeAchievementMedals(core.save);
    const rowH = 82;
    const totalH = medals.length * (rowH + 8) + 12;
    hits.addScrollZone('ACHIEVEMENTS', listRect, totalH);
    const scrollY = Math.max(0, Math.min(Math.max(0, totalH - listH), core.scrollOffsets.ACHIEVEMENTS ?? 0));
    core.scrollOffsets.ACHIEVEMENTS = scrollY;

    medals.forEach((m, idx) => {
      const cy = listY + 6 + idx * (rowH + 8) - scrollY;
      if (cy + rowH < listY || cy > listY + listH) return;
      const cardRect: Rect = { x: fx + 10, y: cy, w: fw - 20, h: rowH };
      drawPixelBox(ctx, cardRect, m.tier === 'locked' ? '#1E2538' : '#262F4D', {
        borderColor: m.tier === 'gold' ? '#FACC15' : m.tier === 'silver' ? '#CBD5E1' : '#14161C',
        shadowOffset: 2,
      });

      drawPixelMedal(ctx, m.tier, m.accentHex, cardRect.x + 32, cardRect.y + 41, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = m.tier === 'gold' ? '#FCD34D' : m.tier === 'silver' ? '#F8FAFC' : '#94A3B8';
      ctx.font = fontSpec(13, 800);
      ctx.fillText(m.title, cardRect.x + 62, cardRect.y + 20);

      ctx.fillStyle = '#94A3B8';
      ctx.font = fontSpec(10, 700);
      ctx.fillText(m.difficultyLabel, cardRect.x + 62, cardRect.y + 39);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = fontSpec(10, 600);
      drawTextEllipsis(ctx, m.requirementText, cardRect.x + 62, cardRect.y + 58, cardRect.w - 150);

      ctx.textAlign = 'right';
      ctx.fillStyle = m.accentHex;
      ctx.font = fontSpec(10.5, 800, true);
      ctx.fillText(m.progressText, cardRect.x + cardRect.w - 12, cardRect.y + 20);
    });
  } else {
    // Codex tab with rarity filters
    const filterItems: Array<{ id: 'all' | 'legendary' | 'rare' | 'common'; label: string }> = [
      { id: 'all', label: '全部' },
      { id: 'legendary', label: '传说' },
      { id: 'rare', label: '稀有' },
      { id: 'common', label: '普通' },
    ];
    const fW = Math.floor((fw - 20 - 15) / 4);
    filterItems.forEach((f, idx) => {
      const r: Rect = { x: fx + 10 + idx * (fW + 5), y: listY + 2, w: fW, h: 28 };
      drawPixelButton(
        ctx,
        r,
        f.label,
        core.achievementsRarityFilter === f.id ? '#2563EB' : '#26304D',
        hits.activePressId === `codex-f-${f.id}`,
        { fontSize: 10.5 }
      );
      hits.addButton(`codex-f-${f.id}`, r, () => {
        core.achievementsRarityFilter = f.id;
        core.scrollOffsets.ACHIEVEMENTS = 0;
      });
    });

    const entries = core.getCodexEntriesFiltered();
    const rowH = 88;
    const totalH = 38 + entries.length * (rowH + 8) + 12;
    hits.addScrollZone('ACHIEVEMENTS', listRect, totalH);
    const scrollY = Math.max(0, Math.min(Math.max(0, totalH - listH), core.scrollOffsets.ACHIEVEMENTS ?? 0));
    core.scrollOffsets.ACHIEVEMENTS = scrollY;

    entries.forEach((entry, idx) => {
      const cy = listY + 38 + idx * (rowH + 8) - scrollY;
      if (cy + rowH < listY + 32 || cy > listY + listH) return;
      const metCount = core.save.codexStats?.[entry.key] ?? 0;
      const collected = isCodexCollected(entry.rarity, metCount);
      const req = CODEX_REQUIREMENTS[entry.rarity];
      const meta = RARITY_META[entry.rarity];

      const cardRect: Rect = { x: fx + 10, y: cy, w: fw - 20, h: rowH };
      drawPixelBox(ctx, cardRect, collected ? meta.cardBgHex : '#1A2033', { shadowOffset: 2 });

      drawOverheadBadge(ctx, entry.samplePassenger, cardRect.x + 30, cardRect.y + 18, true);
      drawPixelPassenger(ctx, entry.samplePassenger, cardRect.x + 30, cardRect.y + 54, 34, core.clockTime);

      // Rarity chip
      drawPixelBox(ctx, { x: cardRect.x + 56, y: cardRect.y + 10, w: 36, h: 17 }, meta.chipHex, {
        borderWidth: 1,
        shadowOffset: 0,
      });
      ctx.fillStyle = meta.textHex;
      ctx.font = fontSpec(9, 800);
      ctx.textAlign = 'center';
      ctx.fillText(meta.label, cardRect.x + 74, cardRect.y + 19);

      ctx.textAlign = 'left';
      ctx.fillStyle = collected ? '#F8FAFC' : '#94A3B8';
      ctx.font = fontSpec(12.5, 800);
      ctx.fillText(entry.title, cardRect.x + 98, cardRect.y + 19);

      ctx.fillStyle = collected ? '#34D399' : '#94A3B8';
      ctx.font = fontSpec(10, 800, true);
      ctx.textAlign = 'right';
      if (collected) {
        drawPixelIcon(ctx, 'check', cardRect.x + cardRect.w - 46, cardRect.y + 19, 10);
        ctx.fillText('已收录', cardRect.x + cardRect.w - 10, cardRect.y + 19);
      } else {
        ctx.fillText(
          `遭遇 ${Math.min(metCount, req)}/${req}`,
          cardRect.x + cardRect.w - 10,
          cardRect.y + 19
        );
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = fontSpec(10, 600);
      wrapTextLines(ctx, entry.mechanicDesc, cardRect.w - 72)
        .slice(0, 2)
        .forEach((ln, li) => ctx.fillText(ln, cardRect.x + 56, cardRect.y + 42 + li * 14));
    });
  }

  ctx.restore();
}

/* ==================== 3. LEADERBOARD ==================== */
export function renderLeaderboard(
  ctx: CanvasRenderingContext2D,
  core: GameCore,
  hits: HitRegionRegistry,
  frame: Rect,
  safeTop: number,
  safeBottom: number,
  onStartNameEdit: () => void
): void {
  const { x: fx, y: fy, w: fw, h: fh } = frame;
  const topY = fy + safeTop;
  const bottomY = fy + fh - safeBottom;

  ctx.fillStyle = '#181E32';
  ctx.fillRect(fx, fy, fw, fh);

  const headerH = 44;
  ctx.fillStyle = '#232B45';
  ctx.fillRect(fx, topY, fw, headerH);
  ctx.fillStyle = '#14161C';
  ctx.fillRect(fx, topY + headerH - 2, fw, 2);

  const backRect: Rect = { x: fx + 10, y: topY + 8, w: 58, h: 28 };
  drawPixelButton(ctx, backRect, '返回', '#D9463E', hits.activePressId === 'lb-back', {
    fontSize: 11.5,
    icon: 'back',
    iconSize: 11,
  });
  hits.addButton('lb-back', backRect, () => core.openTitleMenu());

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(14, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('站务调度排行榜', fx + 76, topY + 22);

  // Category tabs (Stars, Endless, Combo, City League)
  const catY = topY + headerH + 8;
  const cats: Array<{ id: 'stars' | 'endless' | 'combo' | 'city'; label: string; icon: PixelIconId }> = [
    { id: 'stars', label: '总星数', icon: 'star' },
    { id: 'endless', label: '末班站数', icon: 'moon' },
    { id: 'combo', label: '最高连消', icon: 'lightning' },
    { id: 'city', label: '城市赛', icon: 'trophy' },
  ];
  const cW = Math.floor((fw - 20 - 9) / 4);
  cats.forEach((c, idx) => {
    const r: Rect = { x: fx + 10 + idx * (cW + 3), y: catY, w: cW, h: 28 };
    drawPixelButton(
      ctx,
      r,
      c.label,
      core.leaderboardCategory === c.id ? '#D97706' : '#26304D',
      hits.activePressId === `lb-cat-${c.id}`,
      { fontSize: 10, icon: c.icon, iconSize: 10 }
    );
    hits.addButton(`lb-cat-${c.id}`, r, () => {
      core.leaderboardCategory = c.id;
      core.scrollOffsets.LEADERBOARD = 0;
    });
  });

  // Self Card with Contribution or Stats
  const selfY = catY + 36;
  const selfRect: Rect = { x: fx + 10, y: selfY, w: fw - 20, h: core.leaderboardCategory === 'city' ? 88 : 68 };
  drawPixelBox(ctx, selfRect, '#263558', { borderColor: '#FACC15', borderWidth: 2, shadowOffset: 2 });
  const totalStars = Object.values(core.save.stars).reduce((s, v) => s + v, 0);
  const bestCombo = Math.max(core.save.campaignBestCombo ?? 0, core.save.endlessBestCombo ?? 0);
  const playerCity = core.save.playerCity || '重庆地铁环线';
  const myContribution = totalStars * 10 + core.save.endlessBestDelivered;
  const now = new Date();
  const isCityClosed = now.getHours() === 23 && now.getMinutes() >= 50;

  ctx.fillStyle = '#FCD34D';
  ctx.font = fontSpec(13, 800);
  ctx.textAlign = 'left';
  ctx.fillText(`我 · ${core.save.playerName || '站台调度员'}`, selfRect.x + 12, selfRect.y + 18);

  if (core.leaderboardCategory === 'city') {
    ctx.fillStyle = '#93C5FD';
    ctx.font = fontSpec(10.5, 700);
    ctx.fillText(`城市赛区：【${playerCity}】 · 个人贡献值：${myContribution} 人`, selfRect.x + 12, selfRect.y + 36);

    if (isCityClosed) {
      ctx.fillStyle = '#EF4444';
      ctx.font = fontSpec(10, 800);
      ctx.fillText('【城市榜已于23:50收榜，次日00:00重置开赛】', selfRect.x + 12, selfRect.y + 60);
    } else {
      const cycleCityR: Rect = { x: selfRect.x + 12, y: selfRect.y + 54, w: 96, h: 26 };
      drawPixelButton(ctx, cycleCityR, '切换赛区(每日1次)', '#0284C7', hits.activePressId === 'lb-cycle-city', {
        fontSize: 9,
        icon: 'retry',
        iconSize: 9,
      });
      hits.addButton('lb-cycle-city', cycleCityR, () => core.cyclePlayerCity());

      ctx.fillStyle = '#F43F5E';
      ctx.font = fontSpec(9.5, 700);
      ctx.fillText('你所在的城市还差 14 站超过北京地铁1号线，去帮一把！', selfRect.x + 112, selfRect.y + 67);
    }
  } else {
    drawStar(ctx, selfRect.x + 17, selfRect.y + 45.5, 5, true);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = fontSpec(10.5, 700, true);
    ctx.fillText(
      `${totalStars}/${TOTAL_LEVELS * 3} · 末班 ${core.save.endlessBestStops}站 · ${bestCombo}连消`,
      selfRect.x + 26,
      selfRect.y + 46
    );
  }

  // Sorted list
  const selfEntry = {
    id: 'self',
    name: core.save.playerName || '站台调度员',
    stationTitle:
      core.leaderboardCategory === 'city'
        ? `${playerCity} · 首席主力`
        : `${Math.min(6, Math.floor((core.save.unlockedLevel - 1) / 20) + 1)}号线 · 第${core.save.unlockedLevel}关`,
    avatarProf: 'inspector' as const,
    stars: totalStars,
    unlockedLevel: core.save.unlockedLevel,
    endlessStops: core.save.endlessBestStops,
    endlessDelivered: core.save.endlessBestDelivered,
    bestCombo,
    isFriend: true,
    isSelf: true,
  };

  const cityRivals = [
    { id: 'c-1', name: '北京地铁1号线', stationTitle: '京城老铁 · 枢纽战神', avatarProf: 'inspector' as const, stars: 360, unlockedLevel: 120, endlessStops: 22, endlessDelivered: 510, bestCombo: 12, isFriend: false },
    { id: 'c-2', name: '上海地铁2号线', stationTitle: '魔都小陆 · 东西大动脉', avatarProf: 'doctor' as const, stars: 338, unlockedLevel: 115, endlessStops: 19, endlessDelivered: 440, bestCombo: 11, isFriend: true },
    { id: 'c-3', name: '广州地铁3号线', stationTitle: '羊城阿标 · 机场快线', avatarProf: 'courier' as const, stars: 295, unlockedLevel: 102, endlessStops: 16, endlessDelivered: 380, bestCombo: 9, isFriend: true },
    { id: 'c-4', name: '深圳地铁11号线', stationTitle: '鹏城鹏哥 · 商务干线', avatarProf: 'coder' as const, stars: 270, unlockedLevel: 92, endlessStops: 14, endlessDelivered: 320, bestCombo: 8, isFriend: false },
    { id: 'c-5', name: '成都地铁2号线', stationTitle: '蓉城川妹 · 东西枢纽', avatarProf: 'nurse' as const, stars: 245, unlockedLevel: 84, endlessStops: 12, endlessDelivered: 290, bestCombo: 8, isFriend: true },
    { id: 'c-6', name: '杭州地铁1号线', stationTitle: '杭城阿杭 · 湖滨风景线', avatarProf: 'runner' as const, stars: 210, unlockedLevel: 72, endlessStops: 10, endlessDelivered: 240, bestCombo: 7, isFriend: false },
  ];

  const basePool =
    core.leaderboardCategory === 'city'
      ? cityRivals
      : STATION_RIVAL_ENTRIES;

  const rows = [selfEntry, ...basePool].sort((a, b) => {
    if (core.leaderboardCategory === 'stars' || core.leaderboardCategory === 'city') return b.stars - a.stars;
    if (core.leaderboardCategory === 'endless') return b.endlessStops - a.endlessStops;
    return b.bestCombo - a.bestCombo;
  });

  const listY = (core.leaderboardCategory === 'city' ? selfY + 96 : selfY + 76);
  const listH = bottomY - listY - 8;
  const listRect: Rect = { x: fx, y: listY, w: fw, h: listH };

  ctx.save();
  ctx.beginPath();
  ctx.rect(listRect.x, listRect.y, listRect.w, listRect.h);
  ctx.clip();

  const rowH = 62;
  const totalH = rows.length * (rowH + 6) + 10;
  hits.addScrollZone('LEADERBOARD', listRect, totalH);
  const scrollY = Math.max(0, Math.min(Math.max(0, totalH - listH), core.scrollOffsets.LEADERBOARD ?? 0));
  core.scrollOffsets.LEADERBOARD = scrollY;

  rows.forEach((row, idx) => {
    const cy = listY + 4 + idx * (rowH + 6) - scrollY;
    if (cy + rowH < listY || cy > listY + listH) return;
    const cardRect: Rect = { x: fx + 10, y: cy, w: fw - 20, h: rowH };
    const isSelf = (row as any).isSelf;
    drawPixelBox(ctx, cardRect, isSelf ? '#2A3A63' : '#212940', {
      borderColor: isSelf ? '#FACC15' : '#14161C',
      shadowOffset: 2,
    });

    const rankNum = idx + 1;
    ctx.fillStyle = rankNum === 1 ? '#FACC15' : rankNum === 2 ? '#E2E8F0' : rankNum === 3 ? '#FDBA74' : '#94A3B8';
    ctx.font = fontSpec(15, 800, true);
    ctx.textAlign = 'center';
    ctx.fillText(`#${rankNum}`, cardRect.x + 22, cardRect.y + 31);

    drawPixelPassenger(
      ctx,
      { id: row.id, destination: null, profession: row.avatarProf, role: 'normal' },
      cardRect.x + 54,
      cardRect.y + 32,
      30,
      core.clockTime
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = isSelf ? '#FCD34D' : '#F8FAFC';
    ctx.font = fontSpec(12.5, 800);
    ctx.fillText(row.name, cardRect.x + 78, cardRect.y + 22);
    ctx.fillStyle = '#94A3B8';
    ctx.font = fontSpec(10, 600);
    ctx.fillText(row.stationTitle, cardRect.x + 78, cardRect.y + 42);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#34D399';
    ctx.font = fontSpec(13, 800, true);
    if (core.leaderboardCategory === 'stars') {
      const valStr = `${row.stars}`;
      const numW = ctx.measureText(valStr).width;
      drawStar(ctx, cardRect.x + cardRect.w - 18 - numW, cardRect.y + 30.5, 5.5, true);
      ctx.fillText(valStr, cardRect.x + cardRect.w - 12, cardRect.y + 31);
    } else {
      const valStr =
        core.leaderboardCategory === 'endless'
          ? `${row.endlessStops} 站`
          : `${row.bestCombo} 连消`;
      ctx.fillText(valStr, cardRect.x + cardRect.w - 12, cardRect.y + 31);
    }
  });

  ctx.restore();
}
