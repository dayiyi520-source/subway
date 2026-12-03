import { Color, Graphics, Label, Node, UITransform } from 'cc';
import type { EventTouch } from 'cc';
import { CloudScore } from './CloudScore';
import type { RankCategory, RankEntry, RankResponse } from './CloudScore';
import { drawPixelRect } from './PixelStyle';
import type { SaveStore } from './SaveStore';
import { ScrollArea } from './ScrollArea';
import { safeTopInset } from './SafeArea';

const COLORS = {
  ink: '#14161C',
  panel: '#252D46',
  panelAlt: '#1B2236',
  row: '#2F3855',
  rowSelf: '#3A5A40',
  text: '#F4EFE6',
  dim: '#9AA8C0',
  amber: '#FCD34D',
  green: '#6EE7B7',
  blue: '#7DD3FC',
  gold: '#FBBF24',
  silver: '#CBD5E1',
  bronze: '#D97706',
};

const TABS: Array<{ key: RankCategory; label: string }> = [
  { key: 'delivered', label: '送达榜' },
  { key: 'stars', label: '星章榜' },
  { key: 'combo', label: '连消榜' },
];

const UNIT: Record<RankCategory, string> = {
  delivered: '人',
  stars: '★',
  combo: '连',
};

function hex(value: string, alpha = 255): Color {
  const n = parseInt(value.replace('#', ''), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

/**
 * Friend leaderboard overlay.
 *
 * The ranked rows come from CloudScore (which relays the open-data context's
 * response). In a browser / editor there is no WeChat runtime, so we show a
 * clear "open in WeChat" hint instead of fake data — real friends only exist
 * inside WeChat.
 */
export class LeaderboardView {
  private root: Node | null = null;
  private body: Node | null = null;
  private scroll: ScrollArea | null = null;
  private tabNodes: Node[] = [];
  private summary: Label | null = null;
  private category: RankCategory = 'delivered';
  private selfRank = 0;
  private total = 0;

  constructor(
    private readonly save: SaveStore,
    private readonly onClose: () => void
  ) {}

  build(parent: Node): void {
    const root = new Node('Leaderboard');
    root.setParent(parent);
    root.addComponent(UITransform).setContentSize(750, 1334);

    const mask = root.addComponent(Graphics);
    mask.fillColor = hex('#000000', 210);
    mask.rect(-375, -667, 750, 1334);
    mask.fill();

    const swallow = (event: EventTouch) => {
      event.propagationStopped = true;
    };
    root.on(Node.EventType.TOUCH_START, swallow, this);
    root.on(Node.EventType.TOUCH_END, swallow, this);

    const top = safeTopInset();
    const panel = new Node('panel');
    panel.setParent(root);
    panel.setPosition(0, -top / 2);
    panel.addComponent(UITransform).setContentSize(690, 1120);
    const pg = panel.addComponent(Graphics);
    drawPixelRect(pg, -345, -560, 690, 1120, COLORS.panel, { shadow: true });

    this.makeLabel(panel, '好友排行榜', 46, COLORS.text, 0, 500, 500, 60);
    this.makeLabel(
      panel,
      '和好友同台竞技 · 看看谁更会挤地铁',
      20,
      COLORS.dim,
      0,
      458,
      560,
      32
    );

    const close = this.makeButton(panel, '返回', 180, 66, 0, -505, '#475569');
    close.on(Node.EventType.TOUCH_END, () => this.onClose(), this);

    // Category tabs
    TABS.forEach((tab, index) => {
      const x = (index - 1) * 210;
      const node = this.makeButton(panel, tab.label, 196, 68, x, 400, COLORS.panelAlt);
      node.on(
        Node.EventType.TOUCH_END,
        () => {
          this.category = tab.key;
          this.request();
          this.refreshTabs();
        },
        this
      );
      this.tabNodes.push(node);
    });

    // Summary banner ("您已超越 N 位好友…")
    this.summary = this.makeLabel(
      panel,
      '',
      24,
      COLORS.green,
      0,
      328,
      600,
      48
    );

    // Scrollable list area
    this.body = new Node('rankBody');
    this.body.setParent(panel);
    this.body.setPosition(0, -40);
    this.body.addComponent(UITransform).setContentSize(620, 700);

    this.scroll = new ScrollArea(this.body, 620, 700);

    // Subscribe once; the response handler renders into the scroll area.
    CloudScore.instance.onRank((data: RankResponse) => this.onRankData(data));

    root.active = false;
    this.root = root;
  }

  show(): void {
    if (!this.root) return;
    this.root.active = true;
    this.refreshTabs();
    this.request();
  }

  hide(): void {
    if (this.root) this.root.active = false;
  }

  private request(): void {
    this.summary!.string = '正在读取好友榜单…';
    this.renderRows(null);
    CloudScore.instance.request(this.category, this.save);
    // No WeChat context (browser preview / editor): the open-data context will
    // never reply, so surface the hint instead of hanging on "loading".
    if (!CloudScore.instance.supported) {
      this.summary!.string = '排行榜需在微信小游戏中查看';
      this.renderRows([]);
    }
  }

  private refreshTabs(): void {
    this.tabNodes.forEach((node, index) => {
      const g = node.getComponent(Graphics);
      if (!g) return;
      const active = TABS[index].key === this.category;
      g.clear();
      drawPixelRect(
        g,
        -98,
        -34,
        196,
        68,
        active ? COLORS.blue : COLORS.panelAlt,
        { shadow: false }
      );
      const label = node.getComponentInChildren(Label);
      if (label) label.color = active ? hex(COLORS.ink) : hex(COLORS.text);
    });
  }

  private onRankData(data: RankResponse): void {
    if (!this.root || !this.root.active) return;
    if (data.category !== this.category) return;
    this.selfRank = data.selfRank;
    this.total = data.total;

    if (data.total === 0 || data.list.length === 0) {
      this.summary!.string = '还没有好友上榜 · 快邀请好友来玩吧';
      this.renderRows([]);
      return;
    }

    if (data.selfRank > 0) {
      this.summary!.string = `您已超越 ${Math.max(0, data.total - data.selfRank)} 位好友 · 当前第 ${data.selfRank} 名`;
    } else {
      this.summary!.string = `好友榜共 ${data.total} 人 · 加油冲榜！`;
    }
    this.renderRows(data.list);
  }

  private renderRows(list: RankEntry[] | null): void {
    if (!this.scroll) return;
    this.scroll.reset();
    if (!list) return;

    const content = this.scroll.content;
    if (list.length === 0) {
      this.makeLabel(
        content,
        '好友数据需在微信小游戏中授权后显示',
        22,
        COLORS.dim,
        0,
        -120,
        580,
        40
      );
      this.scroll.refresh(700);
      return;
    }

    const rowHeight = 84;
    list.forEach((entry, index) => {
      const y = -index * rowHeight - 8;
      this.makeRow(content, entry, y, rowHeight - 8);
    });
    this.scroll.refresh(list.length * rowHeight + 24);
  }

  private makeRow(parent: Node, entry: RankEntry, y: number, height: number): void {
    const row = new Node(`rank_${entry.rank}`);
    row.setParent(parent);
    row.setPosition(0, y);
    row.addComponent(UITransform).setContentSize(600, height);
    const g = row.addComponent(Graphics);
    const fill = entry.isSelf ? COLORS.rowSelf : COLORS.row;
    drawPixelRect(g, -300, -height / 2, 600, height, fill, { shadow: false });

    // Rank medal / number
    const medalColor =
      entry.rank === 1 ? COLORS.gold : entry.rank === 2 ? COLORS.silver : entry.rank === 3 ? COLORS.bronze : COLORS.dim;
    this.makeLabel(
      row,
      entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : String(entry.rank),
      entry.rank <= 3 ? 34 : 28,
      medalColor,
      -250,
      0,
      70,
      height - 8
    );

    const name = entry.isSelf ? `${entry.name}（我）` : entry.name;
    this.makeLabel(row, name, 26, entry.isSelf ? COLORS.green : COLORS.text, -30, 0, 350, height - 8, 'left');

    this.makeLabel(
      row,
      `${entry.value}${UNIT[this.category]}`,
      28,
      entry.rank === 1 ? COLORS.amber : COLORS.text,
      240,
      0,
      110,
      height - 8
    );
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
    align: 'left' | 'center' = 'center'
  ): Label {
    const node = new Node('label');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(width, height);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = size;
    label.lineHeight = Math.round(size * 1.3);
    label.color = hex(color);
    label.useSystemFont = true;
    label.isBold = label.fontSize >= 16;
    label.enableWrapText = false;
    label.horizontalAlign =
      align === 'left' ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    return label;
  }

  private makeButton(
    parent: Node,
    text: string,
    w: number,
    h: number,
    x: number,
    y: number,
    color: string
  ): Node {
    const node = new Node('btn');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    drawPixelRect(g, -w / 2, -h / 2, w, h, color, { shadow: true });
    const baseY = node.position.y;
    const sink = (down: boolean) => node.setPosition(node.position.x, down ? baseY - 2 : baseY);
    node.on(Node.EventType.TOUCH_START, () => sink(true), this);
    node.on(Node.EventType.TOUCH_END, () => sink(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => sink(false), this);
    this.makeLabel(node, text, 26, '#FFFFFF', 0, 0, w - 16, 36);
    return node;
  }
}
