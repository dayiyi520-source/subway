import { Color, Graphics, Label, Node, UITransform } from 'cc';
import type { EventTouch } from 'cc';
import type { SaveStore } from './SaveStore';

const COLORS = {
  panel: '#252D46',
  text: '#F4EFE6',
  dim: '#9AA8C0',
  amber: '#F59E0B',
  green: '#4ADE80',
};

function hex(value: string, alpha = 255): Color {
  const n = parseInt(value.replace('#', ''), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

/**
 * Standalone daily panel. Kept above every other layer so it can be opened
 * from the home screen without switching the background to the level select.
 */
export class DailyView {
  private root: Node | null = null;
  private body: Node | null = null;

  constructor(private readonly save: SaveStore) {}

  build(parent: Node): void {
    const root = new Node('Daily');
    root.setParent(parent);
    root.addComponent(UITransform).setContentSize(750, 1334);

    const mask = root.addComponent(Graphics);
    mask.fillColor = hex('#000000', 200);
    mask.rect(-375, -667, 750, 1334);
    mask.fill();

    const swallow = (event: EventTouch) => {
      event.propagationStopped = true;
    };
    root.on(Node.EventType.TOUCH_START, swallow, this);
    root.on(Node.EventType.TOUCH_END, swallow, this);

    this.makeRect(root, 620, 600, COLORS.panel, 0, 0);
    this.makeLabel(root, '每日目标', 44, COLORS.text, 0, 230, 500, 56);
    this.makeLabel(root, '签到与任务每天 0 点重置', 20, COLORS.dim, 0, 190, 520, 30);

    this.body = new Node('dailyBody');
    this.body.setParent(root);
    this.body.addComponent(UITransform).setContentSize(600, 380);

    const close = this.makeButton(root, '关闭', 240, 76, 0, -240, '#475569');
    close.on(Node.EventType.TOUCH_END, () => this.hide(), this);

    root.active = false;
    this.root = root;
  }

  show(): void {
    if (!this.root) return;
    this.renderBody();
    this.root.active = true;
  }

  hide(): void {
    if (this.root) this.root.active = false;
  }

  private renderBody(): void {
    if (!this.body) return;
    this.body.removeAllChildren();

    const snap = this.save.dailySnapshot();
    this.makeLabel(
      this.body,
      snap.checkedInToday
        ? `今日已签到 · 连续 ${snap.streak} 天`
        : '今日未签到（进入游戏自动签到）',
      24,
      snap.checkedInToday ? COLORS.amber : COLORS.dim,
      0,
      140,
      560,
      34
    );

    snap.tasks.forEach((task, idx) => {
      const y = 70 - idx * 92;
      const row = new Node('task');
      row.setParent(this.body!);
      row.setPosition(0, y);
      row.addComponent(UITransform).setContentSize(560, 76);
      const g = row.addComponent(Graphics);
      g.fillColor = hex('#232B38');
      g.roundRect(-280, -38, 560, 76, 3);
      g.fill();

      this.makeLabel(row, task.name, 24, COLORS.text, -190, 8, 300, 30);
      this.makeLabel(
        row,
        `${Math.min(task.progress, task.target)}/${task.target}  +${task.tickets} 票根`,
        20,
        task.claimed ? COLORS.green : COLORS.dim,
        -170,
        -18,
        340,
        26
      );
      this.makeLabel(
        row,
        task.claimed ? '已完成' : '进行中',
        22,
        task.claimed ? COLORS.green : COLORS.amber,
        190,
        -4,
        120,
        30
      );
    });
  }

  private makeRect(parent: Node, w: number, h: number, color: string, x: number, y: number): Node {
    const node = new Node('rect');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(color);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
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
    g.fillColor = hex(color);
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.fill();
    g.lineWidth = 2;
    g.strokeColor = hex('#14161C');
    g.roundRect(-w / 2, -h / 2, w, h, 3);
    g.stroke();

    const baseY = node.position.y;
    const sink = (down: boolean) => node.setPosition(node.position.x, down ? baseY - 2 : baseY);
    // Web .pixel-btn:active sinks 2px instead of scaling.
    node.on(Node.EventType.TOUCH_START, () => sink(true), this);
    node.on(Node.EventType.TOUCH_END, () => sink(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => sink(false), this);

    this.makeLabel(node, text, 24, '#FFFFFF', 0, 0, w - 16, 34);
    return node;
  }
}
