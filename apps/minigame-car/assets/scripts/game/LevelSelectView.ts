import { Color, Graphics, Label, Node, UITransform } from 'cc';
import type { EventTouch } from 'cc';
import { STATION_NAMES_120 } from '../core/data/levels';
import { ZONE_META, getLevelTag } from '../core/data/zones';
import { drawPixelRect, PIXEL } from './PixelStyle';
import { safeTopInset } from './SafeArea';
import type { SaveStore } from './SaveStore';

/* Mirrors apps/web/src/components/Overlays.tsx LevelSelect:
   grass #5DA646 + 28px pixel grid, dark header #232A42, green nodes #57B947. */
const COLORS = {
  grass: '#5DA646',
  grassDark: '#4E9139',
  header: '#232A42',
  panel: '#232B45',
  text: '#F4EFE6',
  dim: '#94A3B8',
  gold: '#FCD34D',
  ink: '#14161C',
  node: '#57B947',
  boss: '#7C4DFF',
  locked: '#3B4252',
};


/** Mechanic chips copied from the Web getLevelTag(); timer labels keep the
 *  minigame's corrected real values (105s for levels 1..15, Web still says 90s). */

function hex(value: string, alpha = 255): Color {
  const n = parseInt(value.replace('#', ''), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

interface LineButton {
  bg: Graphics;
  label: Label;
  progress: Label;
}

/** Web serpentine layout: 7 rows x 3 columns, RTL on odd rows. */
const COL_X = [-220, 0, 220];
const ROW_H = 132;
const START_Y = 280;

function zoneNodePoint(indexInZone: number): { x: number; y: number } {
  const row = Math.floor(indexInZone / 3);
  const posInRow = indexInZone % 3;
  const col = row % 2 === 1 ? 2 - posInRow : posInRow;
  return { x: COL_X[col], y: START_Y - row * ROW_H };
}

/** Grass-map level select, rebuilt to match the Web prototype. */
export class LevelSelectView {
  private root: Node | null = null;
  private zone = 0;

  private coinLabel: Label | null = null;
  private badgeLabel: Label | null = null;
  private lineButtons: LineButton[] = [];
  private chapterRoot: Node | null = null;
  private chapterG: Graphics | null = null;
  private mapRoot: Node | null = null;

  constructor(
    private readonly save: SaveStore,
    private readonly onSelect: (levelId: number) => void,
    private readonly onHome: () => void,
    private readonly onDaily: () => void
  ) {}

  build(parent: Node): void {
    const root = new Node('LevelSelect');
    root.setParent(parent);
    root.addComponent(UITransform).setContentSize(750, 1334);
    root.on(
      Node.EventType.TOUCH_END,
      (event: EventTouch) => {
        event.propagationStopped = true;
      },
      this
    );
    this.root = root;

    // ---- pixel grass background + 28px diamond grid (Web .bg-pixel-grass) ----
    const bg = new Node('grass');
    bg.setParent(root);
    bg.addComponent(UITransform).setContentSize(750, 1334);
    const bgG = bg.addComponent(Graphics);
    bgG.fillColor = hex(COLORS.grass);
    bgG.rect(-375, -667, 750, 1334);
    bgG.fill();
    bgG.fillColor = hex('#FFFFFF', 16);
    for (let y = -660; y < 670; y += 28) {
      for (let x = -370; x < 375; x += 28) {
        const shift = (Math.floor((y + 660) / 28) % 2) * 14;
        bgG.rect(x + shift, y, 14, 14);
      }
    }
    bgG.fill();
    bgG.fillColor = hex('#000000', 14);
    for (let y = -660; y < 670; y += 56) {
      for (let x = -370; x < 375; x += 56) {
        bgG.rect(x, y, 28, 28);
      }
    }
    bgG.fill();

    const inset = safeTopInset();
    const headerY = 620 - inset;

    // ---- top header ----
    this.makeRect(root, 750, 84, COLORS.header, 0, headerY);
    const back = this.button(root, '返回', 110, 52, -300, headerY, '#D9463E');
    back.node.on(Node.EventType.TOUCH_END, () => this.onHome(), this);
    this.makeLabel(root, '地铁站选关', 24, COLORS.gold, -40, headerY, 320, 34);

    const badge = new Node('badge');
    badge.setParent(root);
    badge.setPosition(196, headerY);
    badge.addComponent(UITransform).setContentSize(112, 46);
    const badgeG = badge.addComponent(Graphics);
    drawPixelRect(badgeG, -56, -23, 112, 46, '#2B6BE4', { shadow: true, shadowOffset: 2 });
    this.badgeLabel = this.makeLabel(root, '', 17, '#FFFFFF', 196, headerY, 104, 28);

    this.drawCoin(root, 296, headerY);
    this.coinLabel = this.makeLabel(root, '', 18, COLORS.gold, 328, headerY, 74, 28);

    // ---- six line overview ----
    this.makeLabel(root, '六大片区轨交总览（点击站点定位线路）', 16, '#E8F5E2', 0, 556 - inset, 620, 26);
    for (let i = 0; i < 6; i++) {
      const x = (i % 3 - 1) * 240;
      const y = i < 3 ? 508 - inset : 450 - inset;
      const node = new Node('line');
      node.setParent(root);
      node.setPosition(x, y);
      node.addComponent(UITransform).setContentSize(230, 52);
      const bgg = node.addComponent(Graphics);
      const label = this.makeLabel(node, '', 18, COLORS.text, -28, 0, 100, 28);
      label.horizontalAlign = Label.HorizontalAlign.LEFT;
      const progress = this.makeLabel(node, '', 15, COLORS.dim, 82, 0, 78, 26);
      progress.horizontalAlign = Label.HorizontalAlign.RIGHT;
      node.on(Node.EventType.TOUCH_END, () => this.switchZone(i), this);
      this.lineButtons.push({ bg: bgg, label, progress });
    }

    // ---- chapter banner ----
    this.chapterRoot = new Node('chapter');
    this.chapterRoot.setParent(root);
    this.chapterRoot.setPosition(0, 382);
    this.chapterRoot.addComponent(UITransform).setContentSize(702, 68);
    this.chapterG = this.chapterRoot.addComponent(Graphics);

    // ---- map (rails + nodes) ----
    this.mapRoot = new Node('map');
    this.mapRoot.setParent(root);
    this.mapRoot.addComponent(UITransform).setContentSize(750, 1000);

    // ---- bottom ----
    const daily = this.button(root, '每日目标', 190, 56, -240, -630, '#7C4DFF');
    daily.node.on(Node.EventType.TOUCH_END, () => this.onDaily(), this);
    this.makeLabel(root, '点击站点开始调度', 16, '#E8F5E2', 130, -630, 320, 28);

    this.hide();
  }

  show(): void {
    if (!this.root) return;
    const unlocked = Math.min(120, this.save.data.unlocked);
    this.zone = Math.floor((unlocked - 1) / 20);
    this.root.active = true;
    this.refresh();
  }

  hide(): void {
    if (this.root) this.root.active = false;
  }

  private switchZone(idx: number): void {
    if (idx === this.zone) return;
    this.zone = idx;
    this.refresh();
  }

  private refresh(): void {
    if (!this.root) return;
    const unlocked = Math.min(120, this.save.data.unlocked);

    if (this.coinLabel) this.coinLabel.string = String(this.save.data.tickets);
    if (this.badgeLabel) this.badgeLabel.string = `第 ${unlocked} 关`;

    this.lineButtons.forEach((button, idx) => {
      const zone = ZONE_META[idx];
      const cleared = Math.max(0, Math.min(20, unlocked - zone.startId + 1));
      const active = idx === this.zone;
      const g = button.bg;
      g.clear();
      drawPixelRect(g, -115, -26, 230, 52, active ? '#23305A' : COLORS.panel, {
        shadow: true,
        shadowOffset: 2,
        border: active ? COLORS.gold : COLORS.ink,
        borderWidth: active ? 3 : 2,
      });
      g.fillColor = hex(zone.lineHex);
      g.rect(-108, -10, 12, 20);
      g.fill();

      button.label.string = zone.lineCode;
      button.label.color = hex(active ? COLORS.text : COLORS.dim);
      button.progress.string = `${cleared}/20`;
      button.progress.color = hex(active ? COLORS.gold : COLORS.dim);
    });

    this.renderChapter(unlocked);
    this.renderMap(unlocked);
  }

  private renderChapter(unlocked: number): void {
    if (!this.chapterRoot) return;
    this.chapterRoot.removeAllChildren();
    const zone = ZONE_META[this.zone];
    const cleared = Math.max(0, Math.min(20, unlocked - zone.startId + 1));
    let stars = 0;
    for (let i = 0; i < 20; i++) stars += this.save.starsOf(zone.startId + i);

    const g = this.chapterG;
    if (!g) return;
    g.clear();
    drawPixelRect(g, -351, -34, 702, 68, '#182140', { shadow: true, shadowOffset: 2 });

    const tag = new Node('zoneTag');
    tag.setParent(this.chapterRoot);
    tag.setPosition(-300, 0);
    tag.addComponent(UITransform).setContentSize(76, 38);
    const tagBg = tag.addComponent(Graphics);
    drawPixelRect(tagBg, -38, -19, 76, 38, zone.lineHex, { radius: 2 });
    this.makeLabel(tag, zone.lineCode, 15, '#0F172A', 0, 0, 70, 24);

    const title = this.makeLabel(this.chapterRoot, zone.title, 21, COLORS.text, -60, 12, 400, 28);
    title.horizontalAlign = Label.HorizontalAlign.LEFT;
    const subtitle = this.makeLabel(this.chapterRoot, zone.subtitle, 14, COLORS.dim, -60, -16, 400, 22);
    subtitle.horizontalAlign = Label.HorizontalAlign.LEFT;

    const right = this.makeLabel(
      this.chapterRoot,
      `${cleared}/20  ·  ★${stars}`,
      18,
      COLORS.gold,
      268,
      0,
      170,
      28
    );
    right.horizontalAlign = Label.HorizontalAlign.RIGHT;
  }

  private renderMap(unlocked: number): void {
    if (!this.mapRoot) return;
    this.mapRoot.removeAllChildren();

    const zone = ZONE_META[this.zone];
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 20; i++) points.push(zoneNodePoint(i));

    this.drawRail(points);

    for (let i = 0; i < 20; i++) {
      const levelId = zone.startId + i;
      if (levelId > 120) break;
      this.makeStationNode(levelId, zone.lineHex, points[i].x, points[i].y, unlocked);
    }
  }

  /** Web MetroRailStroke: ballast casing + sleepers + twin steel rails. */
  private drawRail(points: Array<{ x: number; y: number }>): void {
    if (!this.mapRoot) return;

    const layer = (width: number, color: string): Graphics => {
      const node = new Node('rail');
      node.setParent(this.mapRoot!);
      node.addComponent(UITransform).setContentSize(750, 1000);
      const g = node.addComponent(Graphics);
      g.lineJoin = Graphics.LineJoin.ROUND;
      g.lineCap = Graphics.LineCap.ROUND;
      g.lineWidth = width;
      g.strokeColor = hex(color);
      g.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
      g.stroke();
      return g;
    };

    layer(36, '#1E2538'); // dark railbed casing
    layer(28, '#3F4657'); // ballast

    // Sleepers + twin rails, drawn as short perpendicular segments per span.
    const detail = new Node('railDetail');
    detail.setParent(this.mapRoot);
    detail.addComponent(UITransform).setContentSize(750, 1000);
    const g = detail.addComponent(Graphics);
    g.lineCap = Graphics.LineCap.ROUND;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy * 9;
      const ny = ux * 9;

      // sleepers: short bars perpendicular to the span direction
      g.lineWidth = 4;
      g.strokeColor = hex('#8B5A2B');
      for (let d = 12; d < len - 12; d += 24) {
        const px = a.x + ux * d;
        const py = a.y + uy * d;
        g.moveTo(px - nx * 1.7, py - ny * 1.7);
        g.lineTo(px + nx * 1.7, py + ny * 1.7);
      }
      g.stroke();

      // twin steel rails (offset ±9px along the normal)
      g.lineWidth = 4;
      g.strokeColor = hex('#94A3B8');
      g.moveTo(a.x + nx, a.y + ny);
      g.lineTo(b.x + nx, b.y + ny);
      g.stroke();
      g.moveTo(a.x - nx, a.y - ny);
      g.lineTo(b.x - nx, b.y - ny);
      g.stroke();
    }
  }

  private makeStationNode(
    levelId: number,
    zoneColor: string,
    x: number,
    y: number,
    unlocked: number
  ): void {
    if (!this.mapRoot) return;
    const isUnlocked = levelId <= unlocked;
    const isCurrent = levelId === unlocked;
    const stars = this.save.starsOf(levelId);
    const tag = getLevelTag(levelId);
    const isBoss = levelId % 10 === 0;

    const node = new Node(`lv_${levelId}`);
    node.setParent(this.mapRoot);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(120, 130);

    // Web node: 48px square, pixel-btn hard drop, amber ring on current level.
    const fill = !isUnlocked ? COLORS.locked : isBoss ? COLORS.boss : COLORS.node;
    const g = node.addComponent(Graphics);
    drawPixelRect(g, -38, -38, 76, 76, fill, {
      shadow: true,
      shadowOffset: 3,
      border: isCurrent ? COLORS.gold : COLORS.ink,
      borderWidth: isCurrent ? 4 : 2,
    });

    this.makeLabel(
      node,
      isUnlocked ? String(levelId) : '锁',
      isUnlocked ? 28 : 20,
      isUnlocked ? '#FFFFFF' : '#94A3B8',
      0,
      2,
      70,
      38
    );

    // Mechanic chip at the top-right corner (Web: -top-2 -right-2.5).
    if (tag) {
      const tagNode = new Node('tag');
      tagNode.setParent(node);
      tagNode.setPosition(42, 40);
      tagNode.addComponent(UITransform).setContentSize(64, 22);
      const tg = tagNode.addComponent(Graphics);
      drawPixelRect(tg, -32, -11, 64, 22, tag.colorHex, { radius: 2, borderWidth: 2 });
      this.makeLabel(tagNode, tag.label, 12, tag.textHex, 0, 0, 60, 18);
    }

    // Station nameplate
    const namePlate = new Node('name');
    namePlate.setParent(node);
    namePlate.setPosition(0, -54);
    namePlate.addComponent(UITransform).setContentSize(136, 24);
    const ng = namePlate.addComponent(Graphics);
    drawPixelRect(ng, -68, -12, 136, 24, '#1C222E', { radius: 2, borderWidth: 1 });
    this.makeLabel(
      namePlate,
      STATION_NAMES_120[levelId] ?? `第 ${levelId} 站`,
      13,
      '#FFFFFF',
      0,
      0,
      130,
      20
    );

    // Three stars
    const starText = isUnlocked
      ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
      : '☆☆☆';
    this.makeLabel(node, starText, 17, stars > 0 ? COLORS.gold : '#3F4A5E', 0, -78, 110, 22);

    if (isUnlocked) {
      node.on(
        Node.EventType.TOUCH_END,
        () => {
          node.setPosition(x, y);
          this.onSelect(levelId);
        },
        this
      );
      node.on(Node.EventType.TOUCH_START, () => node.setPosition(x, y - 2), this);
      node.on(Node.EventType.TOUCH_CANCEL, () => node.setPosition(x, y), this);
    }
  }

  /* ------------------------------------------------------------------ */

  private drawCoin(parent: Node, x: number, y: number): void {
    const node = new Node('ticket');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(34, 26);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(COLORS.gold);
    g.roundRect(-16, -10, 32, 20, PIXEL.radius);
    g.fill();
    g.fillColor = hex(COLORS.header);
    g.circle(-16, 0, 4);
    g.fill();
    g.circle(16, 0, 4);
    g.fill();
    g.fillColor = hex('#B8860B');
    g.rect(-8, -2, 16, 2);
    g.fill();
    g.rect(-6, 3, 12, 2);
    g.fill();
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
    label.fontSize = size;
    label.lineHeight = Math.round(size * 1.3);
    label.color = hex(color);
    label.useSystemFont = true;
    label.isBold = size >= 14;
    label.enableWrapText = wrap;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = wrap ? Label.Overflow.CLAMP : Label.Overflow.SHRINK;
    return label;
  }

  private button(
    parent: Node,
    text: string,
    w: number,
    h: number,
    x: number,
    y: number,
    color: string
  ): { node: Node; label: Label } {
    const node = new Node('btn');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);

    const g = node.addComponent(Graphics);
    const paint = (pressed: boolean): void => {
      g.clear();
      drawPixelRect(g, -w / 2, -h / 2, w, h, color, {
        shadow: true,
        shadowOffset: pressed ? 1 : PIXEL.shadow,
      });
      node.setPosition(x, pressed ? y - 2 : y);
    };
    paint(false);
    node.on(Node.EventType.TOUCH_START, () => paint(true), this);
    node.on(Node.EventType.TOUCH_END, () => paint(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => paint(false), this);

    const label = this.makeLabel(node, text, 19, '#FFFFFF', 0, 0, w - 12, 28);
    return { node, label };
  }
}
