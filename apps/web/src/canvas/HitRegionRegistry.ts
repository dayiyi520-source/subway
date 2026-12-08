export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HitRegion {
  id: string;
  rect: Rect;
  onClick?: () => void;
  onDrag?: (dx: number, dy: number) => void;
  disabled?: boolean;
}

export interface ScrollZone {
  key: string;
  rect: Rect;
  maxScroll: number;
}

export interface PassThroughHitResult {
  hit: HitRegion | null;
  passedThroughOverlay: boolean;
}

export class HitRegionRegistry {
  private regions: HitRegion[] = [];
  private scrollZones: ScrollZone[] = [];

  public activePressId: string | null = null;
  private pointerDown = false;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private movedDist = 0;
  private activeScrollZone: ScrollZone | null = null;
  private activeDragRegion: HitRegion | null = null;

  public clear(): void {
    this.regions = [];
    this.scrollZones = [];
  }

  public addButton(
    id: string,
    rect: Rect,
    onClick: () => void,
    disabled = false
  ): void {
    this.regions.push({ id, rect, onClick, disabled });
  }

  public addDragArea(
    id: string,
    rect: Rect,
    onDrag: (dx: number, dy: number) => void
  ): void {
    this.regions.push({ id, rect, onDrag });
  }

  public addScrollZone(key: string, rect: Rect, contentHeight: number): void {
    this.scrollZones.push({
      key,
      rect,
      maxScroll: Math.max(0, contentHeight - rect.h),
    });
  }

  public getMaxScroll(key: string): number {
    const z = this.scrollZones.find((s) => s.key === key);
    return z ? z.maxScroll : 0;
  }

  private contains(r: Rect, x: number, y: number): boolean {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  public isPointInsideRects(x: number, y: number, rects?: readonly Rect[]): boolean {
    if (!rects || rects.length === 0) return false;
    for (let i = rects.length - 1; i >= 0; i--) {
      if (this.contains(rects[i], x, y)) {
        return true;
      }
    }
    return false;
  }

  private findTopHit(x: number, y: number): HitRegion | null {
    for (let i = this.regions.length - 1; i >= 0; i--) {
      const reg = this.regions[i];
      if (this.contains(reg.rect, x, y)) {
        return reg;
      }
    }
    return null;
  }

  /**
   * 点击穿透检测：即使指针落在广播气泡等非阻断浮层区域内，
   * 也优先穿透并识别下方实际可交互的乘客卡片或按钮区域。
   */
  public findHitWithPassThrough(
    x: number,
    y: number,
    passThroughRects?: readonly Rect[]
  ): PassThroughHitResult {
    const passedThroughOverlay = this.isPointInsideRects(x, y, passThroughRects);
    const hit = this.findTopHit(x, y);
    return { hit, passedThroughOverlay };
  }

  private findScrollZone(x: number, y: number): ScrollZone | null {
    for (let i = this.scrollZones.length - 1; i >= 0; i--) {
      if (this.contains(this.scrollZones[i].rect, x, y)) {
        return this.scrollZones[i];
      }
    }
    return null;
  }

  public handlePointerDown(x: number, y: number, passThroughRects?: readonly Rect[]): void {
    this.pointerDown = true;
    this.startX = x;
    this.startY = y;
    this.lastX = x;
    this.lastY = y;
    this.movedDist = 0;

    const { hit } = this.findHitWithPassThrough(x, y, passThroughRects);
    if (hit && !hit.disabled) {
      this.activePressId = hit.id;
      this.activeDragRegion = hit.onDrag ? hit : null;
    } else {
      this.activePressId = null;
      this.activeDragRegion = null;
    }
    this.activeScrollZone = this.activeDragRegion ? null : this.findScrollZone(x, y);
  }

  public handlePointerMove(
    x: number,
    y: number,
    scrollOffsets: Record<string, number>
  ): void {
    if (!this.pointerDown) return;
    const dx = x - this.lastX;
    const dy = y - this.lastY;
    this.lastX = x;
    this.lastY = y;
    this.movedDist += Math.hypot(dx, dy);

    if (this.activeDragRegion?.onDrag) {
      this.activeDragRegion.onDrag(dx, dy);
      return;
    }

    const cancelThreshold = this.activeScrollZone ? 8 : 24;
    if (this.movedDist > cancelThreshold) {
      this.activePressId = null;
    }

    if (this.activeScrollZone && this.movedDist > 4) {
      const key = this.activeScrollZone.key;
      const cur = scrollOffsets[key] ?? 0;
      scrollOffsets[key] = Math.max(
        0,
        Math.min(this.activeScrollZone.maxScroll, cur - dy)
      );
    }
  }

  public handlePointerUp(x: number, y: number, passThroughRects?: readonly Rect[]): void {
    if (!this.pointerDown) return;
    const tapTolerance = this.activeScrollZone || this.activeDragRegion ? 10 : 28;
    const wasTap = this.movedDist <= tapTolerance;
    const pressId = this.activePressId;

    this.pointerDown = false;
    this.activePressId = null;
    this.activeScrollZone = null;
    this.activeDragRegion = null;

    if (wasTap) {
      const { hit } = this.findHitWithPassThrough(x, y, passThroughRects);
      if (hit && !hit.disabled && hit.onClick && (!pressId || hit.id === pressId || hit.id.startsWith('board-lane-'))) {
        hit.onClick();
      } else if (pressId) {
        const prev = this.regions.find((r) => r.id === pressId && !r.disabled);
        prev?.onClick?.();
      }
    }
  }

  public handlePointerCancel(): void {
    this.pointerDown = false;
    this.activePressId = null;
    this.activeScrollZone = null;
    this.activeDragRegion = null;
  }

  public handleWheel(
    _dx: number,
    dy: number,
    x: number,
    y: number,
    scrollOffsets: Record<string, number>
  ): void {
    const zone = this.findScrollZone(x, y);
    if (!zone) return;
    const cur = scrollOffsets[zone.key] ?? 0;
    scrollOffsets[zone.key] = Math.max(0, Math.min(zone.maxScroll, cur + dy * 0.65));
  }
}
