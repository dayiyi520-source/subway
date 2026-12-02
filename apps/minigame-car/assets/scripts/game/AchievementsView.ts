import { Color, Graphics, Label, Node, UITransform } from 'cc';
import type { EventTouch } from 'cc';
import {
  CODEX_ENTRIES,
  codexRequirement,
  isCodexCollected,
  RARITY_META,
  ZONE_MEDAL_SPECS,
} from '../core/data/achievements';
import type { CodexEntrySpec } from '../core/data/achievements';
import { DESTINATIONS } from '../core/data/destinations';
import { drawPixelRect } from './PixelStyle';
import { achievementsLayout, CONTENT_LEFT, CONTENT_W } from './AchievementsLayout';
import { safeTopInset } from './SafeArea';
import { ScrollArea } from './ScrollArea';
import { SPRITES } from './SpriteData';
import type { SaveStore } from './SaveStore';

/*
 * Layout follows apps/web/src/components/AchievementsView.tsx, scaled from the
 * 420px Web stage to the 750px Cocos design width (k = 750/420 = 1.786).
 * Every number below is the Web value multiplied by k, so both builds keep the
 * same proportions instead of eyeballing a second, drifting layout.
 *
 * Web px -> design px:  12 -> 21   10 -> 18   8 -> 14   4 -> 7   2 -> 4
 *                       14 -> 25   11 -> 20   10.5 -> 19  9.5 -> 17
 */
const K = 750 / 420;

const COLORS = {
  page: '#1C2338',
  header: '#232A42',
  summary: '#1A2036',
  card: '#232B45',
  track: '#141826',
  text: '#F4EFE6',
  dim: '#94A3B8',
  gold: '#FCD34D',
  emerald: '#6EE7B7',
  sky: '#7DD3FC',
  blue: '#2563EB',
  ink: '#14161C',
};



type Tier = 'gold' | 'silver' | 'locked';

interface Medal {
  id: string;
  title: string;
  difficultyLabel: string;
  requirementText: string;
  progressText: string;
  tier: Tier;
  accentHex: string;
}

interface TabButton {
  node: Node;
  bg: Graphics;
  label: Label;
  color: string;
  width: number;
  height: number;
}

/** Same thresholds and wording as the Web computeAchievementMedals(). */
function computeMedals(save: SaveStore): Medal[] {
  const zoneMedals: Medal[] = ZONE_MEDAL_SPECS.map((spec) => {
    let cleared = 0;
    let stars = 0;
    for (let id = spec.startId; id <= spec.endId; id++) {
      const s = save.starsOf(id);
      if (s > 0 || id < save.data.unlocked) cleared += 1;
      stars += s;
    }
    const bossCleared = save.starsOf(spec.endId) > 0 || save.data.unlocked > spec.endId;
    const tier: Tier = stars >= 60 ? 'gold' : bossCleared ? 'silver' : 'locked';
    const requirementText =
      tier === 'gold'
        ? '本片区全 60★ 完美调度'
        : tier === 'silver'
          ? `已通关第 ${spec.endId} 关 · 集齐 60★ 升金章`
          : `通关第 ${spec.endId} 关解锁银章`;
    return {
      id: spec.id,
      title: spec.title,
      difficultyLabel: spec.difficultyLabel,
      requirementText,
      progressText: `${cleared}/20 关 · ★${stars}/60`,
      tier,
      accentHex: spec.accentHex,
    };
  });

  const bestCombo = Math.max(save.data.bestCombo, save.data.endlessBestCombo);
  const comboTier: Tier = bestCombo >= 8 ? 'gold' : bestCombo >= 5 ? 'silver' : 'locked';
  const endlessTier: Tier =
    save.data.endlessBestStops >= 12 ? 'gold' : save.data.endlessBestStops >= 5 ? 'silver' : 'locked';

  return [
    ...zoneMedals,
    {
      id: 'combo_master',
      title: '黄金连消章',
      difficultyLabel: '全模式连击挑战',
      requirementText:
        comboTier === 'gold'
          ? '已达成 8 连消调度大师'
          : comboTier === 'silver'
            ? '再冲 8 连消升级金章'
            : '单局达成 5 连消解锁银章',
      progressText: `最高 ${bestCombo} / 目标 ${comboTier === 'silver' ? 8 : 5}`,
      tier: comboTier,
      accentHex: '#F59E0B',
    },
    {
      id: 'endless_guardian',
      title: '末班守夜章',
      difficultyLabel: '无尽环线耐力挑战',
      requirementText:
        endlessTier === 'gold'
          ? '无尽环线守护 12 站以上'
          : endlessTier === 'silver'
            ? '完成 12 站即可升级金章'
            : '无尽模式完成 5 站解锁银章',
      progressText: `最佳 ${save.data.endlessBestStops} / 目标 ${endlessTier === 'silver' ? 12 : 5} 站`,
      tier: endlessTier,
      accentHex: '#60A5FA',
    },
  ];
}

/** The exported sprite table is keyed by the profession id (see export-sprites.tsx). */
function spriteFor(entry: CodexEntrySpec): string {
  const p = entry.samplePassenger;
  if (p.role === 'cutter') return 'role_cutter';
  if (p.role === 'hogger') return 'role_hogger';
  if (p.umbrellaHidden) return 'role_umbrella';
  return `prof_${p.profession}`;
}

function hex(value: string, alpha = 255): Color {
  const n = parseInt(value.replace('#', ''), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

/** Achievements screen — mirrors the Web prototype's structure and data. */
export class AchievementsView {
  private root: Node | null = null;
  private scroll: ScrollArea | null = null;
  private medalsTab: TabButton | null = null;
  private codexTab: TabButton | null = null;
  private tab: 'medals' | 'codex' = 'medals';
  private rarity: 'all' | 'legendary' | 'rare' | 'common' = 'all';
  private starLabel: Label | null = null;
  private summaryValues: Label[] = [];
  private summarySubs: Label[] = [];

  constructor(
    private readonly save: SaveStore,
    private readonly onClose: () => void
  ) {}

  build(parent: Node): void {
    const root = new Node('Achievements');
    root.setParent(parent);
    root.addComponent(UITransform).setContentSize(750, 1334);
    const swallow = (event: EventTouch) => {
      event.propagationStopped = true;
    };
    root.on(Node.EventType.TOUCH_START, swallow, this);
    root.on(Node.EventType.TOUCH_END, swallow, this);
    this.root = root;

    this.makeRect(root, 750, 1334, COLORS.page, 0, 0);

    const L = achievementsLayout(safeTopInset());
    const headerH = L.header.top - L.header.bottom;
    const headerY = (L.header.top + L.header.bottom) / 2;

    // ---- header: Web px-3 py-2.5 bg-[#232A42] ----
    this.makeRect(root, 750, headerH, COLORS.header, 0, headerY);

    const back = this.makeButton(
      root,
      '返回',
      62 * K,
      28 * K,
      CONTENT_LEFT + 31 * K,
      headerY,
      '#D9463E'
    );
    back.node.on(Node.EventType.TOUCH_END, () => this.onClose(), this);
    const title = this.makeLabel(root, '调度成就 · 荣誉与图鉴', 14 * K, COLORS.gold, 20, headerY, 340, 30);
    title.horizontalAlign = Label.HorizontalAlign.LEFT;
    this.starLabel = this.makeLabel(root, '', 12 * K, COLORS.gold, 300, headerY, 130, 28);

    // ---- summary strip: Web px-3 pt-3 pb-2 bg-[#1A2036] ----
    const cardW = L.summaryCardW;
    const cardH = L.summaryCardH;
    const sectionH = L.summary.top - L.summary.bottom;
    const summaryCenter = (L.summary.top + L.summary.bottom) / 2;
    this.makeRect(root, 750, sectionH, COLORS.summary, 0, summaryCenter);

    const summaryLabels = ['最高连击', '难度勋章', '职业图鉴'];
    const summaryColors = [COLORS.gold, COLORS.emerald, COLORS.sky];
    for (let i = 0; i < 3; i++) {
      const x = CONTENT_LEFT + cardW / 2 + i * (cardW + 8 * K);
      const card = new Node('summary');
      card.setParent(root);
      card.setPosition(x, (L.summaryCards.top + L.summaryCards.bottom) / 2);
      card.addComponent(UITransform).setContentSize(cardW, cardH);
      const g = card.addComponent(Graphics);
      drawPixelRect(g, -cardW / 2, -cardH / 2, cardW, cardH, COLORS.card, {
        border: COLORS.ink,
        borderWidth: 2,
      });
      this.makeLabel(card, summaryLabels[i], 10 * K, COLORS.dim, 0, cardH / 2 - 16, cardW - 12, 20);
      this.summaryValues.push(this.makeLabel(card, '', 18 * K, summaryColors[i], 0, 2, cardW - 10, 40));
      this.summarySubs.push(
        this.makeLabel(card, '', 9.5 * K, COLORS.dim, 0, -cardH / 2 + 15, cardW - 10, 20)
      );
    }

    // ---- segmented control: Web grid-cols-2 gap-1.5 p-1 bg-[#141826] ----
    const trackH = L.tabTrackH;
    const trackCenter = (L.tabTrack.top + L.tabTrack.bottom) / 2;
    const tabW = L.tabW;
    this.makeRect(root, CONTENT_W, trackH, COLORS.track, 0, trackCenter);

    this.medalsTab = this.makeButton(
      root,
      '难度勋章墙',
      tabW,
      38 * K,
      -tabW / 2 - 3 * K,
      trackCenter,
      COLORS.blue
    );
    this.medalsTab.node.on(Node.EventType.TOUCH_END, () => this.switchTab('medals'), this);
    this.codexTab = this.makeButton(
      root,
      '特殊职业图鉴',
      tabW,
      38 * K,
      tabW / 2 + 3 * K,
      trackCenter,
      COLORS.track
    );
    this.codexTab.node.on(Node.EventType.TOUCH_END, () => this.switchTab('codex'), this);

    // ---- scrollable content: Web flex-1 overflow-y-auto p-3 ----
    // The viewport starts *below* the tab track (Web: the track sits inside the
    // summary section, the scroll area follows it).
    const contentTop = L.content.top;
    const contentH = L.contentH;
    this.scroll = new ScrollArea(root, CONTENT_W, contentH);
    this.scroll.view.setPosition(0, contentTop - contentH / 2, 0);

    root.active = false;
  }

  show(): void {
    if (!this.root) return;
    this.root.active = true;
    this.tab = 'medals';
    this.rarity = 'all';
    this.refresh();
  }

  hide(): void {
    if (this.root) this.root.active = false;
  }

  private switchTab(tab: 'medals' | 'codex'): void {
    if (this.tab === tab) return;
    this.tab = tab;
    this.refresh();
  }

  private refresh(): void {
    if (!this.scroll) return;

    const medals = computeMedals(this.save);
    const unlockedMedals = medals.filter((m) => m.tier !== 'locked').length;
    const goldMedals = medals.filter((m) => m.tier === 'gold').length;
    const collected = CODEX_ENTRIES.filter((e) => isCodexCollected(e.rarity, this.save.codexCount(e.key))).length;
    const bestCombo = Math.max(this.save.data.bestCombo, this.save.data.endlessBestCombo);

    if (this.starLabel) this.starLabel.string = `★ ${this.save.totalStars()}/360`;
    const values = [`${bestCombo} 连消`, `${unlockedMedals}/8`, `${collected}/20`];
    const subs = [
      `主线 ${this.save.data.bestCombo} · 无尽 ${this.save.data.endlessBestCombo}`,
      `金章 ${goldMedals} · 银章 ${unlockedMedals - goldMedals}`,
      `送达 ${this.save.data.totalDelivered} 人`,
    ];
    this.summaryValues.forEach((label, i) => (label.string = values[i]));
    this.summarySubs.forEach((label, i) => (label.string = subs[i]));

    this.paintTab(this.medalsTab, this.tab === 'medals', COLORS.blue, `难度勋章墙 (${unlockedMedals}/8)`);
    this.paintTab(this.codexTab, this.tab === 'codex', COLORS.blue, `特殊职业图鉴 (${collected}/20)`);

    this.scroll.reset();
    if (this.tab === 'medals') {
      this.renderMedals(medals);
    } else {
      this.renderCodex();
    }
  }

  private paintTab(tab: TabButton | null, active: boolean, color: string, text: string): void {
    if (!tab) return;
    tab.color = color;
    tab.bg.clear();
    drawPixelRect(tab.bg, -tab.width / 2, -tab.height / 2, tab.width, tab.height, color, {
      border: active ? COLORS.ink : '#3A4557',
      borderWidth: active ? 3 : 2,
    });
    tab.label.string = text;
    tab.label.color = hex(COLORS.text);
  }

  /** Web renders one full-width card per medal: icon | title/tier/difficulty/requirement | progress. */
  private renderMedals(medals: Medal[]): void {
    const scroll = this.scroll;
    if (!scroll) return;
    const cardH = 58 * K;
    const gap = 10 * K;
    const content = scroll.content;

    medals.forEach((medal, idx) => {
      const y = -(idx * (cardH + gap)) - cardH / 2;
      const node = new Node('medal');
      node.setParent(content);
      node.setPosition(0, y, 0);
      node.addComponent(UITransform).setContentSize(CONTENT_W, cardH);

      const bg = medal.tier === 'gold' ? '#2D271E' : medal.tier === 'silver' ? '#252E47' : '#1F2538';
      const g = node.addComponent(Graphics);
      drawPixelRect(g, -CONTENT_W / 2, -cardH / 2, CONTENT_W, cardH, bg, {
        shadow: true,
        shadowOffset: 2,
      });

      // Portrait box (Web w-12 h-12)
      const iconSize = 48 * K;
      const icon = new Node('icon');
      icon.setParent(node);
      icon.setPosition(CONTENT_LEFT + 9 * K + iconSize / 2, 0, 0);
      icon.addComponent(UITransform).setContentSize(iconSize, iconSize);
      const ig = icon.addComponent(Graphics);
      drawPixelRect(ig, -iconSize / 2, -iconSize / 2, iconSize, iconSize, '#161B2A', {
        borderWidth: 2,
      });
      // The medal badge is the Web's own pixel sprite (exported by
      // export-sprites), not a hand-drawn circle.
      const medalSprite =
        SPRITES[
          medal.tier === 'gold'
            ? 'medal_gold'
            : medal.tier === 'silver'
              ? 'medal_silver'
              : 'medal_locked'
        ];
      if (medalSprite) this.drawSprite(ig, medalSprite, 0, 0, (38 * K) / 16);

      const textLeft = CONTENT_LEFT + 9 * K + iconSize + 12 * K;
      const textW = CONTENT_W - (textLeft - CONTENT_LEFT) - 10 * K;
      const centerX = textLeft + textW / 2;

      const titleColor =
        medal.tier === 'gold' ? COLORS.gold : medal.tier === 'silver' ? '#F1F5F9' : '#64748B';
      const title = this.makeLabel(
        node,
        medal.title,
        14 * K,
        titleColor,
        centerX,
        cardH / 2 - 17,
        textW,
        26
      );
      title.horizontalAlign = Label.HorizontalAlign.LEFT;

      const statusText =
        medal.tier === 'gold' ? '金章已达成' : medal.tier === 'silver' ? '银章已获' : '未获得';
      const statusColor =
        medal.tier === 'gold' ? COLORS.gold : medal.tier === 'silver' ? COLORS.emerald : '#64748B';
      const status = this.makeLabel(
        node,
        statusText,
        10.5 * K,
        statusColor,
        centerX,
        cardH / 2 - 17,
        textW,
        24
      );
      status.horizontalAlign = Label.HorizontalAlign.RIGHT;

      const diff = this.makeLabel(
        node,
        medal.difficultyLabel,
        11 * K,
        '#CBD5E1',
        centerX,
        2,
        textW,
        22
      );
      diff.horizontalAlign = Label.HorizontalAlign.LEFT;

      const req = this.makeLabel(
        node,
        medal.requirementText,
        10.5 * K,
        COLORS.dim,
        centerX,
        -cardH / 2 + 16,
        textW,
        20
      );
      req.horizontalAlign = Label.HorizontalAlign.LEFT;

      const progress = this.makeLabel(
        node,
        medal.progressText,
        10.5 * K,
        medal.tier === 'locked' ? COLORS.dim : COLORS.sky,
        centerX,
        -cardH / 2 + 16,
        textW,
        20
      );
      progress.horizontalAlign = Label.HorizontalAlign.RIGHT;
    });

    scroll.refresh(medals.length * (cardH + gap));
  }

  /** Web renders one full-width card per codex entry plus a rarity filter row. */
  private renderCodex(): void {
    const scroll = this.scroll;
    if (!scroll) return;
    const content = scroll.content;

    const filters: Array<{
      id: 'all' | 'legendary' | 'rare' | 'common';
      label: string;
      color: string;
    }> = [
      { id: 'all', label: `全部 ${CODEX_ENTRIES.length}`, color: COLORS.blue },
      { id: 'legendary', label: '传说 3', color: '#FCD34D' },
      { id: 'rare', label: '稀有 5', color: '#A78BFA' },
      { id: 'common', label: '普通 12', color: '#34D399' },
    ];
    const chipW = (CONTENT_W - 3 * 6 * K) / 4;
    const chipH = 32 * K;
    filters.forEach((f, i) => {
      const x = CONTENT_LEFT + chipW / 2 + i * (chipW + 6 * K);
      const node = new Node('filter');
      node.setParent(content);
      node.setPosition(x, -chipH / 2, 0);
      node.addComponent(UITransform).setContentSize(chipW, chipH);
      const active = this.rarity === f.id;
      const g = node.addComponent(Graphics);
      drawPixelRect(
        g,
        -chipW / 2,
        -chipH / 2,
        chipW,
        chipH,
        active ? f.color : COLORS.card,
        { border: COLORS.ink, borderWidth: 2 }
      );
      const label = this.makeLabel(node, f.label, 10.5 * K, COLORS.text, 0, 0, chipW - 6, chipH - 6);
      if (active && f.color === '#FCD34D') label.color = hex('#0F172A');
      node.on(
        Node.EventType.TOUCH_END,
        () => {
          this.rarity = f.id;
          this.refresh();
        },
        this
      );
    });

    const entries = CODEX_ENTRIES.filter((e) => this.rarity === 'all' || e.rarity === this.rarity);
    const cardH = 72 * K;
    const gap = 10 * K;
    const listTop = -(chipH + 10 * K);

    entries.forEach((entry, idx) => {
      const y = listTop - (idx * (cardH + gap)) - cardH / 2;
      const count = this.save.codexCount(entry.key);
      const collected = isCodexCollected(entry.rarity, count);
      const needed = codexRequirement(entry.rarity);
      const meta = RARITY_META[entry.rarity];

      const node = new Node('codex');
      node.setParent(content);
      node.setPosition(0, y, 0);
      node.addComponent(UITransform).setContentSize(CONTENT_W, cardH);

      const g = node.addComponent(Graphics);
      drawPixelRect(
        g,
        -CONTENT_W / 2,
        -cardH / 2,
        CONTENT_W,
        cardH,
        collected ? meta.cardBgHex : '#1D2336',
        { shadow: true, shadowOffset: 2, border: COLORS.ink, borderWidth: 2 }
      );

      // Portrait box (Web w-14 h-16)
      const boxW = 56 * K;
      const boxH = 64 * K;
      const art = new Node('art');
      art.setParent(node);
      art.setPosition(CONTENT_LEFT + 9 * K + boxW / 2, 0, 0);
      art.addComponent(UITransform).setContentSize(boxW, boxH);
      const ag = art.addComponent(Graphics);
      drawPixelRect(ag, -boxW / 2, -boxH / 2, boxW, boxH, '#171D2E', { borderWidth: 2 });
      const sprite = SPRITES[spriteFor(entry)];
      if (sprite) this.drawSprite(ag, sprite, 0, 4, 2.2);
      if (!collected) {
        ag.fillColor = hex('#0B0D11', 150);
        ag.rect(-boxW / 2, -boxH / 2, boxW, boxH);
        ag.fill();
      }

      const textLeft = CONTENT_LEFT + 9 * K + boxW + 12 * K;
      const textW = CONTENT_W - (textLeft - CONTENT_LEFT) - 10 * K;
      const centerX = textLeft + textW / 2;

      // Rarity chip + title (row 1)
      const chipW = 40 * K;
      const chip = new Node('chip');
      chip.setParent(node);
      chip.setPosition(textLeft + chipW / 2, cardH / 2 - 18, 0);
      chip.addComponent(UITransform).setContentSize(chipW, 20);
      const cg = chip.addComponent(Graphics);
      drawPixelRect(cg, -chipW / 2, -10, chipW, 20, meta.chipHex, { border: COLORS.ink, borderWidth: 1 });
      this.makeLabel(chip, meta.label, 9 * K, meta.textHex, 0, 0, chipW, 18);

      const title = this.makeLabel(
        node,
        entry.title,
        14 * K,
        COLORS.text,
        textLeft + chipW + 6 + (textW - chipW - 6) / 2,
        cardH / 2 - 18,
        textW - chipW - 6,
        24
      );
      title.horizontalAlign = Label.HorizontalAlign.LEFT;

      const state = this.makeLabel(
        node,
        collected ? `已收录 · ${count} 次` : `待收录 ${count}/${needed}`,
        10.5 * K,
        collected ? COLORS.emerald : '#64748B',
        centerX,
        cardH / 2 - 18,
        textW,
        22
      );
      state.horizontalAlign = Label.HorizontalAlign.RIGHT;

      // rank · unlock hint (row 2). The two labels used to overlap: the rank
      // box ran to textLeft+125 while the hint box started at textLeft+65.
      const rankW = 175;
      const rank = this.makeLabel(
        node,
        entry.rankLabel,
        10.5 * K,
        COLORS.gold,
        textLeft + rankW / 2,
        6,
        rankW,
        20
      );
      rank.horizontalAlign = Label.HorizontalAlign.LEFT;
      const hintX = textLeft + rankW + 8;
      const hintW = textW - rankW - 8;
      const hint = this.makeLabel(node, entry.unlockHint, 10.5 * K, '#CBD5E1', hintX + hintW / 2, 6, hintW, 20);
      hint.horizontalAlign = Label.HorizontalAlign.LEFT;

      // mechanic description (row 3)
      const desc = this.makeLabel(
        node,
        entry.mechanicDesc,
        11 * K,
        '#E2E8F0',
        centerX,
        -cardH / 2 + 22,
        textW,
        38,
        true
      );
      desc.horizontalAlign = Label.HorizontalAlign.LEFT;

      // The station this passenger is heading to (Web shows a destination badge).
      const dest = entry.samplePassenger.destination;
      if (dest) {
        const destSprite = SPRITES[`dest_${dest}`];
        if (destSprite) {
          const badge = new Node('destBadge');
          badge.setParent(node);
          badge.setPosition(CONTENT_LEFT + 9 * K + boxW - 18, -boxH / 2 + 18, 0);
          badge.addComponent(UITransform).setContentSize(28, 28);
          const bg = badge.addComponent(Graphics);
          bg.fillColor = hex(DESTINATIONS[dest].hex);
          bg.circle(0, 0, 13);
          bg.fill();
          bg.lineWidth = 2;
          bg.strokeColor = hex('#FFFFFF');
          bg.circle(0, 0, 13);
          bg.stroke();
          this.drawSprite(bg, destSprite, 0, 0, 2);
        }
      }
    });

    scroll.refresh(-listTop + entries.length * (cardH + gap));
  }

  private drawSprite(
    g: Graphics,
    data: { w: number; h: number; rects: Array<{ x: number; y: number; w: number; h: number; c: string }> },
    cx: number,
    cy: number,
    scale: number
  ): void {
    const x0 = cx - (data.w * scale) / 2;
    const top = cy + (data.h * scale) / 2;
    const groups = new Map<string, typeof data.rects>();
    for (const rect of data.rects) {
      let list = groups.get(rect.c);
      if (!list) {
        list = [];
        groups.set(rect.c, list);
      }
      list.push(rect);
    }
    for (const [color, rects] of groups) {
      g.fillColor = hex(color);
      for (const rect of rects) {
        g.rect(x0 + rect.x * scale, top - (rect.y + rect.h) * scale, rect.w * scale, rect.h * scale);
      }
      g.fill();
    }
  }

  private makeRect(parent: Node, w: number, h: number, color: string, x: number, y: number): Node {
    const node = new Node('rect');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(color);
    g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    return node;
  }

  private makeLabel(
    parent: Node,
    text: string,
    size: number,
    color: string,
    x: number,
    y: number,
    width: number,
    height: number,
    wrap = false
  ): Label {
    const node = new Node('label');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(width, height);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = Math.round(size);
    label.lineHeight = Math.round(size * 1.3);
    label.color = hex(color);
    label.useSystemFont = true;
    label.isBold = size >= 16;
    label.enableWrapText = wrap;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = wrap ? Label.Overflow.CLAMP : Label.Overflow.SHRINK;
    return label;
  }

  private makeButton(
    parent: Node,
    text: string,
    w: number,
    h: number,
    x: number,
    y: number,
    color: string,
    fontSize = 12
  ): TabButton {
    const node = new Node('btn');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const bg = node.addComponent(Graphics);
    const button: TabButton = {
      node,
      bg,
      label: null!,
      color,
      width: w,
      height: h,
    };

    // Web .pixel-btn:active — sink 2px, hard drop 4px -> 1px.
    const paint = (pressed: boolean): void => {
      bg.clear();
      drawPixelRect(bg, -w / 2, -h / 2, w, h, button.color, {
        shadow: true,
        shadowOffset: pressed ? 1 : 2,
      });
      node.setPosition(x, pressed ? y - 2 : y);
    };
    paint(false);
    node.on(Node.EventType.TOUCH_START, () => paint(true), this);
    node.on(Node.EventType.TOUCH_END, () => paint(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => paint(false), this);

    button.label = this.makeLabel(node, text, fontSize * K, COLORS.text, 0, 0, w - 10, h - 8);
    return button;
  }
}
