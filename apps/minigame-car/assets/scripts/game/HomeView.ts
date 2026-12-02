import { Color, Graphics, Label, LabelOutline, Node, Sprite, UITransform } from 'cc';
import { safeTopInset } from './SafeArea';
import type { SaveStore } from './SaveStore';
import { UiAssets } from './UiAssets';

const COLORS = {
  bg: '#1C2338',
  plate: '#232A42',
  plateDark: '#0F1524',
  text: '#F4EFE6',
  dim: '#9AA8C0',
  gold: '#F5C542',
  red: '#C0392B',
  green: '#3FBF4A',
  blue: '#2B6BE4',
  violet: '#7C4DFF',
  orange: '#E08A00',
  crimson: '#D33A4A',
  slate: '#475569',
  ink: '#14161C',
};

function hex(value: string, alpha = 255): Color {
  const raw = value.replace('#', '');
  const n = parseInt(raw, 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

export interface HomeHandlers {
  onContinue: () => void;
  onSelect: () => void;
  onEndless: () => void;
  onDaily: () => void;
  onRank: () => void;
  onAchievements: () => void;
  onSound: () => void;
}

/**
 * Home screen following the reference layout:
 * top currency bar / title plate / metro hero with stats / continue / secondary / bottom icons.
 */
export class HomeView {
  private root: Node | null = null;
  private heroSprite: Sprite | null = null;
  private heroPlaceholder: Node | null = null;

  private coinLabel: Label | null = null;
  private starLabel: Label | null = null;
  private progressLabel: Label | null = null;
  private comboLabel: Label | null = null;
  private endlessLabel: Label | null = null;
  private continueLabel: Label | null = null;
  private soundLabel: Label | null = null;
  private noticeLabel: Label | null = null;

  constructor(
    private readonly save: SaveStore,
    private readonly handlers: HomeHandlers
  ) {}

  build(parent: Node): void {
    const root = new Node('Home');
    root.setParent(parent);
    root.addComponent(UITransform).setContentSize(750, 1334);
    this.root = root;

    this.makeRect(root, 750, 1334, COLORS.bg, 0, 0);

    // ---- top currency bar (safe-area aware) ----
    const topY = 612 - safeTopInset();
    this.plate(root, 230, 50, -245, topY, COLORS.plate, COLORS.ink);
    this.drawCoin(root, -340, topY);
    this.coinLabel = this.makeLabel(root, '0', 24, COLORS.gold, -255, topY, 120, 34);

    this.plate(root, 230, 50, 25, topY, COLORS.plate, COLORS.ink);
    this.makeLabel(root, '★', 26, COLORS.gold, -60, topY, 40, 34);
    this.starLabel = this.makeLabel(root, '0/360', 24, COLORS.text, 40, topY, 150, 34);

    // ---- title plate ----
    this.plate(root, 620, 110, 0, 505, COLORS.plate, COLORS.ink);
    this.studs(root, 620, 110, 0, 505);
    const title = this.makeLabel(root, '下一站，别挤了！', 56, COLORS.text, 0, 510, 580, 76);
    title.isBold = true;
    const outline = title.node.addComponent(LabelOutline);
    outline.color = hex(COLORS.ink);
    outline.width = 4;

    this.plate(root, 560, 46, 0, 432, COLORS.red, COLORS.ink);
    this.makeLabel(root, '同站三人凑齐，叮！地铁发车一趟', 21, '#FFFFFF', 0, 432, 540, 30);

    // ---- hero ----
    const heroW = 718;
    const heroH = 536;
    const heroY = 100;
    this.heroPlaceholder = this.makeRect(root, heroW, heroH, '#232B38', 0, heroY);

    const heroNode = new Node('hero');
    heroNode.setParent(root);
    heroNode.setPosition(0, heroY);
    heroNode.addComponent(UITransform).setContentSize(heroW, heroH);
    const sprite = heroNode.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = Sprite.Type.SIMPLE;
    heroNode.active = false;
    this.heroSprite = sprite;

    // hero overlays
    this.plate(root, 300, 44, -200, 330, COLORS.plateDark, COLORS.gold, 220);
    this.progressLabel = this.makeLabel(root, '', 20, COLORS.gold, -200, 330, 280, 28);

    this.plate(root, 230, 40, -235, -110, COLORS.plateDark, COLORS.ink, 200);
    this.comboLabel = this.makeLabel(root, '', 18, COLORS.text, -235, -110, 214, 26);

    this.plate(root, 270, 40, 215, -110, COLORS.plateDark, COLORS.ink, 200);
    this.endlessLabel = this.makeLabel(root, '', 18, COLORS.text, 215, -110, 254, 26);

    // ---- continue ----
    const cont = this.button(root, '', 700, 86, 0, -235, COLORS.green);
    this.drawPlay(cont.g, -280, 0);
    cont.node.on(Node.EventType.TOUCH_END, () => this.handlers.onContinue(), this);
    cont.label.node.setPosition(20, 0);
    this.continueLabel = cont.label;

    // ---- secondary row ----
    const mode = this.button(root, '末班车模式', 340, 74, 180, -335, COLORS.blue);
    mode.node.on(Node.EventType.TOUCH_END, () => this.handlers.onEndless(), this);

    const select = this.button(root, '地铁站选关', 340, 74, -180, -335, '#2A2440');
    select.node.on(Node.EventType.TOUCH_END, () => this.handlers.onSelect(), this);

    // ---- bottom icons ----
    this.iconButton(root, '排行', COLORS.orange, -270, -470, 'rank', () => this.handlers.onRank());
    this.iconButton(root, '成就', COLORS.violet, -90, -470, 'medal', () => this.handlers.onAchievements());
    this.iconButton(root, '签到 +15', COLORS.crimson, 90, -470, 'gift', () => this.handlers.onDaily());
    const sound = this.iconButton(root, '声音', COLORS.slate, 270, -470, 'sound', () =>
      this.handlers.onSound()
    );
    this.soundLabel = sound.label;

    this.noticeLabel = this.makeLabel(root, '', 18, COLORS.gold, 0, -585, 700, 30);
    this.noticeLabel.node.active = false;

    this.makeLabel(root, 'v0.1 · 像素地铁调度原型', 14, '#4A5568', 0, -632, 400, 22);

    UiAssets.onReady(() => this.applyHero());
    this.hide();
  }

  show(): void {
    if (!this.root) return;
    this.root.active = true;
    this.noticeLabel && (this.noticeLabel.node.active = false);
    this.refresh();
  }

  hide(): void {
    if (this.root) this.root.active = false;
  }

  setMuted(muted: boolean): void {
    if (this.soundLabel) this.soundLabel.string = muted ? '声音 关' : '声音';
  }

  notice(text: string): void {
    if (!this.noticeLabel) return;
    this.noticeLabel.string = text;
    this.noticeLabel.node.active = true;
  }

  refresh(): void {
    const unlocked = Math.min(120, this.save.data.unlocked);

    if (this.coinLabel) this.coinLabel.string = String(this.save.data.tickets);
    if (this.starLabel) this.starLabel.string = `${this.save.totalStars()}/360`;
    // Match Web: unlocked is the highest reachable level, so show it directly
    // (a fresh save reads 1/120, consistent with the level-select's 1/20).
    if (this.progressLabel) this.progressLabel.string = `地铁进度 ${unlocked}/120 关`;
    if (this.comboLabel) this.comboLabel.string = `最高 ${this.save.data.bestCombo} 连消`;
    if (this.endlessLabel) {
      this.endlessLabel.string =
        `末班车 ${this.save.data.endlessBestStops} 站 · ${this.save.data.endlessBestDelivered} 人`;
    }
    if (this.continueLabel) this.continueLabel.string = `继续关卡 · 第 ${unlocked} 关`;

    this.applyHero();
  }

  private applyHero(): void {
    if (!this.root || !this.heroSprite) return;
    const frame = UiAssets.get('hero_metro');
    if (!frame) return;
    this.heroSprite.spriteFrame = frame;
    this.heroSprite.node.active = true;
    if (this.heroPlaceholder) this.heroPlaceholder.active = false;
  }

  /* ------------------------------------------------------------------ */
  /* drawing helpers                                                     */
  /* ------------------------------------------------------------------ */

  private plate(
    parent: Node,
    w: number,
    h: number,
    x: number,
    y: number,
    fill: string,
    border: string,
    alpha = 255
  ): void {
    const node = new Node('plate');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(fill, alpha);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.fill();
    g.lineWidth = 3;
    g.strokeColor = hex(border);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.stroke();
  }

  private studs(parent: Node, w: number, h: number, x: number, y: number): void {
    const g = new Node('studs');
    g.setParent(parent);
    g.addComponent(UITransform).setContentSize(w, h);
    const gfx = g.addComponent(Graphics);
    gfx.fillColor = hex(COLORS.gold);
    const dx = w / 2 - 18;
    const dy = h / 2 - 18;
    for (const sx of [-dx, dx]) {
      for (const sy of [-dy, dy]) {
        gfx.rect(x + sx - 7, y + sy - 7, 14, 14);
      }
    }
    gfx.fill();
  }

  private drawCoin(parent: Node, x: number, y: number): void {
    const node = new Node('ticket');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(40, 32);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(COLORS.gold);
    g.roundRect(-18, -11, 36, 22, 3);
    g.fill();
    g.fillColor = hex(COLORS.plate);
    g.circle(-18, 0, 4);
    g.fill();
    g.circle(18, 0, 4);
    g.fill();
    g.fillColor = hex('#B8860B');
    g.rect(-9, -2, 18, 2);
    g.fill();
    g.rect(-7, 3, 14, 2);
    g.fill();
  }

  private drawPlay(g: Graphics, x: number, y: number): void {
    g.moveTo(x - 12, y + 16);
    g.lineTo(x - 12, y - 16);
    g.lineTo(x + 16, y);
    g.close();
    g.fillColor = hex('#0B3B12');
    g.fill();
  }

  private drawIcon(g: Graphics, kind: string, x: number, y: number): void {
    g.fillColor = hex('#FFFFFF');
    if (kind === 'rank') {
      g.rect(x - 22, y - 4, 12, 20);
      g.rect(x - 6, y - 14, 12, 30);
      g.rect(x + 10, y - 8, 12, 24);
      g.fill();
      return;
    }
    if (kind === 'medal') {
      g.circle(x, y + 4, 13);
      g.fill();
      g.rect(x - 9, y - 22, 8, 16);
      g.rect(x + 1, y - 22, 8, 16);
      g.fill();
      return;
    }
    if (kind === 'gift') {
      g.rect(x - 18, y - 16, 36, 22);
      g.rect(x - 22, y + 4, 44, 10);
      g.rect(x - 4, y - 22, 8, 14);
      g.fill();
      return;
    }
    // sound
    g.moveTo(x - 18, y + 8);
    g.lineTo(x - 8, y + 8);
    g.lineTo(x + 2, y + 20);
    g.lineTo(x + 2, y - 20);
    g.lineTo(x - 8, y - 8);
    g.lineTo(x - 18, y - 8);
    g.close();
    g.fill();
    g.lineWidth = 3;
    g.strokeColor = hex('#FFFFFF');
    g.arc(x + 4, y, 18, -0.9, 0.9, false);
    g.stroke();
  }

  private iconButton(
    parent: Node,
    text: string,
    color: string,
    x: number,
    y: number,
    icon: string,
    onClick: () => void
  ): { node: Node; label: Label } {
    const node = new Node('iconBtn');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(166, 86);

    const g = node.addComponent(Graphics);
    g.fillColor = hex(color);
    g.roundRect(-83, -43, 166, 86, 3);
    g.fill();
    g.lineWidth = 3;
    g.strokeColor = hex(COLORS.ink);
    g.roundRect(-83, -43, 166, 86, 3);
    g.stroke();
    this.drawIcon(g, icon, 0, 16);

    const baseY = node.position.y;
    const sink = (down: boolean) => node.setPosition(node.position.x, down ? baseY - 2 : baseY);
    // Web .pixel-btn:active sinks 2px instead of scaling.
    node.on(Node.EventType.TOUCH_START, () => sink(true), this);
    node.on(Node.EventType.TOUCH_END, () => sink(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => sink(false), this);
    node.on(Node.EventType.TOUCH_END, onClick, this);

    const label = this.makeLabel(node, text, 20, '#FFFFFF', 0, -26, 150, 26);
    return { node, label };
  }

  private button(
    parent: Node,
    text: string,
    w: number,
    h: number,
    x: number,
    y: number,
    color: string
  ): { node: Node; label: Label; g: Graphics } {
    const node = new Node('btn');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);

    const g = node.addComponent(Graphics);
    g.fillColor = hex(color);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.fill();
    g.lineWidth = 4;
    g.strokeColor = hex(COLORS.ink);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.stroke();

    const baseY = node.position.y;
    const sink = (down: boolean) => node.setPosition(node.position.x, down ? baseY - 2 : baseY);
    // Web .pixel-btn:active sinks 2px instead of scaling.
    node.on(Node.EventType.TOUCH_START, () => sink(true), this);
    node.on(Node.EventType.TOUCH_END, () => sink(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => sink(false), this);

    const label = this.makeLabel(node, text, 28, '#FFFFFF', 0, 0, w - 120, 40);
    return { node, label, g };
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
    height: number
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
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    return label;
  }
}
