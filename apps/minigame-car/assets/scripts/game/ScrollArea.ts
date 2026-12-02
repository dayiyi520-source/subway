import { EventTouch, Mask, Node, UITransform } from 'cc';

/**
 * Minimal drag-to-scroll viewport.
 *
 * The Web prototype relies on `overflow-y-auto` for the achievement medal wall
 * and the 20-entry codex. Cocos has no such primitive when you build the UI
 * from code, so we clip the content with a Mask and move it while dragging.
 *
 * The content node's anchor is pinned to its top edge, so `content.y` starts
 * at `viewHeight / 2` (content top aligned with the viewport top) and slides
 * down to `viewHeight / 2 - (contentHeight - viewHeight)`.
 */
export class ScrollArea {
  readonly view: Node;
  readonly content: Node;

  private readonly viewWidth: number;
  private readonly viewHeight: number;
  private contentHeight = 0;
  private dragging = false;
  private lastY = 0;

  constructor(parent: Node, width: number, height: number) {
    this.viewWidth = width;
    this.viewHeight = height;

    this.view = new Node('scrollArea');
    this.view.setParent(parent);
    this.view.addComponent(UITransform).setContentSize(width, height);
    const mask = this.view.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;

    this.content = new Node('scrollContent');
    this.content.setParent(this.view);
    const transform = this.content.addComponent(UITransform);
    transform.setContentSize(width, height);
    transform.setAnchorPoint(0.5, 1);
    this.content.setPosition(0, height / 2, 0);

    this.view.on(Node.EventType.TOUCH_START, this.onStart, this);
    this.view.on(Node.EventType.TOUCH_MOVE, this.onMove, this);
    this.view.on(Node.EventType.TOUCH_END, this.onEnd, this);
    this.view.on(Node.EventType.TOUCH_CANCEL, this.onEnd, this);
  }

  /** Clear the content and rewind the scroll position. */
  reset(): void {
    this.content.removeAllChildren();
    this.contentHeight = 0;
    this.content.setPosition(0, this.viewHeight / 2, 0);
  }

  /** Declare the laid-out content height so the scroll range is correct. */
  refresh(contentHeight: number): void {
    this.contentHeight = contentHeight;
    const transform = this.content.getComponent(UITransform);
    if (transform) {
      transform.setContentSize(this.viewWidth, Math.max(contentHeight, this.viewHeight));
    }
    this.clamp();
  }

  private clamp(): void {
    const maxY = this.viewHeight / 2;
    const minY = maxY - Math.max(0, this.contentHeight - this.viewHeight);
    const y = Math.min(maxY, Math.max(minY, this.content.position.y));
    this.content.setPosition(this.content.position.x, y, this.content.position.z);
  }

  private onStart(event: EventTouch): void {
    this.dragging = true;
    this.lastY = event.getUILocation().y;
  }

  private onMove(event: EventTouch): void {
    if (!this.dragging) return;
    const y = event.getUILocation().y;
    const delta = y - this.lastY;
    this.lastY = y;
    this.content.setPosition(
      this.content.position.x,
      this.content.position.y + delta,
      this.content.position.z
    );
    this.clamp();
  }

  private onEnd(): void {
    this.dragging = false;
  }
}
