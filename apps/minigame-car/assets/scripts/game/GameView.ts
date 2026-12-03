import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  Sprite,
  Tween,
  UIOpacity,
  UITransform,
  Vec3,
  tween,
} from 'cc';
import type { EventTouch } from 'cc';
import type { DestinationId, Passenger } from '../core/types';
import type { GameAction, GameState } from '../core/engine';
import { DESTINATIONS } from '../core/data/destinations';
import { getUsedSeats } from '../core/solver';
import { drawPixelRect, PIXEL } from './PixelStyle';
import { safeTopInset } from './SafeArea';
import { SPRITES } from './SpriteData';
import type { SpriteData } from './SpriteData';
import { UiAssets } from './UiAssets';

const { ccclass } = _decorator;

/* ------------------------------------------------------------------ */
/* Layout constants (design resolution 750 x 1334)                     */
/* ------------------------------------------------------------------ */
const TOP_Y = 612;
const SUB_Y = 552;
const ROUTE_Y = 440;
const SEAT_Y = 290;
const LANE_TOP = 116;
const PLATFORM_BAR_Y = 186;
const TOAST_Y = -450;
const PROPS_Y = -570;

const CARD_W = 150;
const CARD_H = 80;
const CARD_GAP = 8;
/** ▲ marker sits just above the front card, below the platform info bar. */
const FRONT_MARK_Y = LANE_TOP + CARD_H / 2 + 6;
const SEAT_W = 104;
const SEAT_H = 88;

// Station short names and colours come from packages/core (the same table the
// Web prototype uses) so the two builds can never disagree on a station's
// colour — colour is half of the station's shape+colour encoding.
const DEST_SHORT: Record<DestinationId, string> = Object.fromEntries(
  (Object.keys(DESTINATIONS) as DestinationId[]).map((id) => [id, DESTINATIONS[id].shortName])
) as Record<DestinationId, string>;

const DEST_COLOR: Record<DestinationId, string> = Object.fromEntries(
  (Object.keys(DESTINATIONS) as DestinationId[]).map((id) => [id, DESTINATIONS[id].hex])
) as Record<DestinationId, string>;

// Base palette aligned with the Web prototype (GameStage.tsx):
// stage #1C2338, panel #252D46, ink border #14161C.
const COLORS = {
  bg: '#1C2338',
  panel: '#252D46',
  card: '#2B3350',
  text: '#F4EFE6',
  dim: '#94A3B8',
  border: '#14161C',
  amber: '#F59E0B',
  teal: '#2DD4BF',
  rose: '#FB7185',
  blue: '#2B78E4',
  violet: '#7C4DFF',
  gold: '#F5C542',
};

function hex(value: string, alpha = 255): Color {
  const raw = value.replace('#', '');
  if (raw.length === 8) {
    const n = parseInt(raw.slice(0, 6), 16);
    const a = parseInt(raw.slice(6, 8), 16);
    return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, a);
  }
  const n = parseInt(raw, 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, alpha);
}

interface Card {
  node: Node;
  bg: Graphics;
  art: Graphics;
  badge: Graphics;
  badgeLabel: Label;
  status: Label;
  width: number;
  height: number;
}

interface Button {
  node: Node;
  bg: Graphics;
  label: Label;
  width: number;
  height: number;
  color: string;
  baseX: number;
  baseY: number;
}

interface Slot {
  lane: number;
  pos: number;
}

interface PropSlot {
  node: Node;
  fallback: Graphics;
  fallbackLabel: Label;
  sprite: Sprite;
  ring: Graphics;
  badge: Graphics;
  badgeLabel: Label;
}

const PROP_LABELS = ['挤一挤', '请下车', '司机喊话', '提示'];
const PROP_COLORS = ['#22C55E', '#F59E0B', '#2B78E4', '#7C4DFF'];
const PROP_UI_NAMES = ['prop_swap', 'prop_remove', 'prop_shout', 'prop_hint'] as const;

export interface GameViewHandlers {
  onAction: (action: GameAction) => void;
  onRestart: () => void;
  onNext: () => void;
  onSelect: () => void;
  onRevive: () => void;
  onPause: () => void;
  onResume: () => void;
  onToggleMute: () => void;
  onDouble: () => void;
  onShare: () => void;
  onShareScore: () => void;
}

@ccclass('GameView')
export class GameView extends Component {
  private onAction: (action: GameAction) => void = () => {};
  private onRestart: () => void = () => {};
  private onNext: () => void = () => {};
  private onSelect: () => void = () => {};
  private onRevive: () => void = () => {};
  private onPause: () => void = () => {};
  private onResume: () => void = () => {};
  private onToggleMute: () => void = () => {};
  private onDouble: () => void = () => {};
  private onShare: () => void = () => {};
  private onShareScore: () => void = () => {};

  private state: GameState | null = null;
  /** Our own container — must NOT wipe Canvas children (the Camera lives there). */
  private root: Node | null = null;

  private titleLabel: Label = null!;
  private timerLabel: Label = null!;
  private deliveredLabel: Label = null!;
  private ticketLabel: Label = null!;
  /** Persistent status strip: combo / surge pool / skip+detour notices. */
  private statusLabel: Label = null!;
  private progressG: Graphics = null!;
  private routeRoot: Node = null!;
  private routeKey = '';

  private laneNodes: Node[] = [];
  private cards = new Map<string, Card>();
  private seatCards: Card[] = [];

  private propSlots: PropSlot[] = [];
  private muted = false;

  private toastNode: Node = null!;
  private toastLabel: Label = null!;
  private toastTimer = 0;

  private floatLayer: Node | null = null;
  private seatOccupied: boolean[] = new Array(8).fill(false);
  private platformG: Graphics | null = null;
  private carriageRoot: Node | null = null;
  /** Inner container for the idle "bus-idle" breathing so it never fights
   *  the arrival/departure slide tween (which drives carriageRoot). */
  private idleRoot: Node | null = null;
  private carriageSprite: Sprite | null = null;
  private platformCarLabel: Label | null = null;
  private carriageHeader: Node | null = null;
  private routeLabel: Label | null = null;
  private seatCountLabel: Label | null = null;
  /** Green "doors open" light bands drawn over the carriage art. */
  private doorNode: Node | null = null;
  /** Layer for the destination alight banner (animate-alight-pop equivalent). */
  private bannerLayer: Node | null = null;
  /** Bobbing ▲ markers above each lane's front passenger. */
  private frontMarkers: Node[] = [];
  /** Step-driven idle animations (Web uses steps(2) keyframes). */
  private doorOpen = false;
  private idleTimer = 0;
  private idleOn = false;
  private bobTimer = 0;
  private bobOn = false;

  private overlay: Node = null!;
  /** Web's failed-run carriage snapshot (seats + ✕) drawn as pixel blocks. */
  private resultSeatsG: Graphics | null = null;
  private overlayTitle: Label = null!;
  private overlaySub: Label = null!;
  private overlayStars: Label = null!;
  private overlayInfo: Label = null!;
  private overlayPrimary: Button | null = null;
  private overlayRetry: Button | null = null;
  private overlaySelectBtn: Button | null = null;
  private overlayExtra: Button | null = null;
  private overlayShareScore: Button | null = null;
  private resultPrimaryMode: 'revive' | 'next' | 'select' | 'endless' = 'next';
  private extraMode: 'double' | 'share' | 'homeEndless' | 'none' = 'none';
  private endlessRestart: (() => void) | null = null;
  private endlessHome: (() => void) | null = null;
  private doubledUsed = false;

  private pauseLayer: Node | null = null;
  private muteButton: Button | null = null;

  private swapMode = false;
  private removeMode = false;
  private selectedId: string | null = null;
  private ticketsTotal = 0;
  /** Hint highlight (lanes to board / seat to remove), expires after a few seconds. */
  private hintLanes: number[] = [];
  private hintSeat: number | null = null;
  private hintTimer = 0;

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */

  init(handlers: GameViewHandlers): void {
    this.onAction = handlers.onAction;
    this.onRestart = handlers.onRestart;
    this.onNext = handlers.onNext;
    this.onSelect = handlers.onSelect;
    this.onRevive = handlers.onRevive;
    this.onPause = handlers.onPause;
    this.onResume = handlers.onResume;
    this.onToggleMute = handlers.onToggleMute;
    this.onDouble = handlers.onDouble;
    this.onShare = handlers.onShare;
    this.onShareScore = handlers.onShareScore;
    this.build();
  }

  render(state: GameState, _force: boolean): void {
    this.state = state;
    this.renderHud(state);
    this.renderRoute(state);
    this.renderSeats(state);
    this.renderLanes(state);
    this.renderProps(state);
  }

  /** Cheap per-frame update: only text that changes every tick. */
  renderHudOnly(state: GameState): void {
    this.state = state;
    this.renderHud(state);
  }

  hideResult(): void {
    if (this.overlay) this.overlay.active = false;
  }

  /** Total account tickets shown in the top bar (persisted across levels). */
  setTickets(total: number): void {
    this.ticketsTotal = total;
    if (this.ticketLabel) this.ticketLabel.string = String(total);
  }

  setModes(swap: boolean, remove: boolean): void {
    this.swapMode = swap;
    this.removeMode = remove;
    this.selectedId = null;
  }

  toast(message: string, seconds = 1.9): void {
    if (!this.toastLabel) return;
    this.toastLabel.string = message;
    this.toastNode.active = true;
    this.toastTimer = seconds;
  }

  /** Highlight the moves recommended by the Hint prop (lane outline + seat ring). */
  showHint(rec: { laneIndices?: number[]; seatIndex?: number }): void {
    this.hintLanes = rec.laneIndices ?? [];
    this.hintSeat = rec.seatIndex ?? null;
    this.hintTimer = 6;
    if (this.state) this.render(this.state, false);
  }

  private clearHint(): void {
    if (this.hintLanes.length === 0 && this.hintSeat === null) return;
    this.hintLanes = [];
    this.hintSeat = null;
    if (this.state) this.render(this.state, false);
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0 && this.toastNode) this.toastNode.active = false;
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.clearHint();
    }

    // Web: .animate-bus-idle = bus-idle 1.4s steps(2) infinite, ±1px, paused
    // while the doors are open. Design px ≈ 1.8x the 420px Web stage => ±2px.
    this.idleTimer += dt;
    if (this.idleTimer >= 0.7) {
      this.idleTimer -= 0.7;
      this.idleOn = !this.idleOn;
      if (this.idleRoot && !this.doorOpen) {
        this.idleRoot.setPosition(0, this.idleOn ? -2 : 0, 0);
      }
    }

    // Web: .animate-front-bob = front-bob 0.85s steps(2) infinite, ±2.5px.
    this.bobTimer += dt;
    if (this.bobTimer >= 0.425) {
      this.bobTimer -= 0.425;
      this.bobOn = !this.bobOn;
      const markerY = FRONT_MARK_Y;
      for (const marker of this.frontMarkers) {
        if (marker && marker.active) {
          marker.setPosition(0, this.bobOn ? markerY - 5 : markerY, 0);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Build                                                               */
  /* ------------------------------------------------------------------ */

  private build(): void {
    if (this.root) this.root.destroy();
    this.root = new Node('GameRoot');
    this.root.setParent(this.node);
    this.root.addComponent(UITransform).setContentSize(750, 1334);

    this.cards.clear();
    this.seatCards = [];
    this.laneNodes = [];
    this.frontMarkers = [];
    this.propSlots = [];
    this.routeKey = '';
    this.doorOpen = false;
    this.idleTimer = 0;
    this.idleOn = false;
    this.bobTimer = 0;
    this.bobOn = false;

    this.makeRect(this.root, 750, 1334, COLORS.bg, 0, 0);

    const platform = new Node('platform');
    platform.setParent(this.root);
    platform.addComponent(UITransform).setContentSize(750, 1334);
    this.platformG = platform.addComponent(Graphics);

    // ---- top row (shifted down by safe-area inset to clear notch/capsule) ----
    const topY = TOP_Y - safeTopInset();
    const pauseButton = this.makeButton(this.root, '暂停', 100, 50, -300, topY, '#D33A4A');
    pauseButton.node.on(Node.EventType.TOUCH_END, () => this.onPause(), this);

    this.panel(400, 52, -20, topY);
    this.titleLabel = this.makeLabel(this.root, '', 20, COLORS.gold, -20, topY, 380, 32);

    this.panel(130, 52, 285, topY);
    const clock = new Node('clock');
    clock.setParent(this.root);
    clock.setPosition(240, topY);
    clock.addComponent(UITransform).setContentSize(26, 26);
    const clockG = clock.addComponent(Graphics);
    clockG.lineWidth = 3;
    clockG.strokeColor = hex('#D7DEEA');
    clockG.circle(0, 0, 10);
    clockG.stroke();
    clockG.moveTo(0, 0);
    clockG.lineTo(0, 6);
    clockG.moveTo(0, 0);
    clockG.lineTo(5, 0);
    clockG.stroke();
    this.timerLabel = this.makeLabel(this.root, '不限时', 20, COLORS.text, 288, topY, 110, 32);

    // ---- second row ----
    this.panel(702, 52, 0, SUB_Y);
    this.deliveredLabel = this.makeLabel(this.root, '', 18, COLORS.text, -240, SUB_Y, 220, 28);
    this.deliveredLabel.horizontalAlign = Label.HorizontalAlign.LEFT;

    const progressNode = new Node('progress');
    progressNode.setParent(this.root);
    progressNode.setPosition(30, SUB_Y);
    progressNode.addComponent(UITransform).setContentSize(250, 18);
    this.progressG = progressNode.addComponent(Graphics);

    this.drawTicket(this.root, 205, SUB_Y);
    this.ticketLabel = this.makeLabel(this.root, '0', 18, COLORS.gold, 275, SUB_Y, 110, 26);

    // ---- persistent status strip (combo / surge / skip / detour) ----
    this.statusLabel = this.makeLabel(this.root, '', 17, COLORS.teal, 0, 513, 700, 24, true);

    // ---- route panel ----
    this.panel(702, 120, 0, ROUTE_Y);
    this.drawRouteTrain(-322, ROUTE_Y + 10);

    this.routeRoot = new Node('route');
    this.routeRoot.setParent(this.root);
    this.routeRoot.setPosition(0, ROUTE_Y);
    this.routeRoot.addComponent(UITransform).setContentSize(702, 120);

    // ---- platform bar ----
    this.panel(702, 40, 0, PLATFORM_BAR_Y);
    const railIcon = new Node('railIcon');
    railIcon.setParent(this.root);
    railIcon.setPosition(-330, PLATFORM_BAR_Y);
    railIcon.addComponent(UITransform).setContentSize(30, 30);
    const railG = railIcon.addComponent(Graphics);
    railG.fillColor = hex('#1E3A5F');
    railG.circle(0, 0, 15);
    railG.fill();
    railG.fillColor = hex('#D7DEEA');
    railG.rect(-6, -9, 12, 18);
    railG.fill();
    this.makeLabel(this.root, '铁', 15, '#D7DEEA', -330, PLATFORM_BAR_Y, 24, 20);

    this.makeLabel(this.root, '地铁候车站台', 15, COLORS.dim, -210, PLATFORM_BAR_Y, 200, 22)
      .horizontalAlign = Label.HorizontalAlign.LEFT;

    const bar = new Node('platformBar');
    bar.setParent(this.root);
    bar.setPosition(-40, PLATFORM_BAR_Y);
    bar.addComponent(UITransform).setContentSize(160, 10);
    const barG = bar.addComponent(Graphics);
    barG.fillColor = hex('#8B5A2B');
    barG.roundRect(-80, -5, 160, 10, 4);
    barG.fill();
    barG.lineWidth = 2;
    barG.strokeColor = hex('#0B0D11');
    barG.roundRect(-80, -5, 160, 10, 4);
    barG.stroke();

    this.panel(150, 28, 288, PLATFORM_BAR_Y, '#0F1524', PIXEL.ink);
    this.platformCarLabel = this.makeLabel(this.root, '0/6', 14, '#D7DEEA', 275, PLATFORM_BAR_Y, 130, 20);

    // Lanes. Each gets the Web's yellow front-of-queue ▲ marker (front-bob).
    const markerY = FRONT_MARK_Y;
    for (let i = 0; i < 4; i++) {
      const lane = new Node(`lane_${i}`);
      lane.setParent(this.root);
      lane.setPosition(this.laneX(i, 4), 0);
      const t = lane.addComponent(UITransform);
      t.setContentSize(164, 680);
      lane.on(Node.EventType.TOUCH_END, () => this.onLaneTap(i), this);
      this.laneNodes.push(lane);

      const marker = new Node('frontMark');
      marker.setParent(lane);
      marker.setPosition(0, markerY);
      marker.addComponent(UITransform).setContentSize(26, 20);
      const mg = marker.addComponent(Graphics);
      mg.fillColor = hex(COLORS.amber);
      mg.moveTo(0, 10);
      mg.lineTo(-10, -8);
      mg.lineTo(10, -8);
      mg.lineTo(0, 10);
      mg.fill();
      mg.lineWidth = 2;
      mg.strokeColor = hex(PIXEL.ink);
      mg.moveTo(0, 10);
      mg.lineTo(-10, -8);
      mg.lineTo(10, -8);
      mg.lineTo(0, 10);
      mg.stroke();
      this.frontMarkers.push(marker);
    }

    // Carriage group (slides in/out as a whole). The inner `idleRoot` owns the
    // `bus-idle` breathing so it never fights the arrival/departure slide.
    const carriageRoot = new Node('carriageRoot');
    carriageRoot.setParent(this.root);
    carriageRoot.addComponent(UITransform).setContentSize(750, 1334);
    this.carriageRoot = carriageRoot;

    const idleRoot = new Node('idleRoot');
    idleRoot.setParent(carriageRoot);
    idleRoot.addComponent(UITransform).setContentSize(750, 1334);
    this.idleRoot = idleRoot;

    // "Doors open" glow: Web slides two door panels apart over 200ms. The
    // sliced carriage art has baked doors, so we overlay light seams instead.
    const doorNode = new Node('doorGlow');
    doorNode.setParent(idleRoot);
    doorNode.setPosition(0, SEAT_Y);
    doorNode.addComponent(UITransform).setContentSize(750, 155);
    const doorG = doorNode.addComponent(Graphics);
    doorG.fillColor = hex('#34D399', 55);
    doorG.rect(-375, -77, 750, 155);
    doorG.fill();
    doorG.fillColor = hex('#A7F3D0', 220);
    doorG.rect(-262, -70, 9, 140);
    doorG.fill();
    doorG.rect(253, -70, 9, 140);
    doorG.fill();
    doorNode.addComponent(UIOpacity).opacity = 0;
    doorNode.active = false;
    this.doorNode = doorNode;

    // Destination alight banner layer (animate-alight-pop equivalent).
    const bannerLayer = new Node('bannerLayer');
    bannerLayer.setParent(this.root);
    bannerLayer.addComponent(UITransform).setContentSize(750, 1334);
    this.bannerLayer = bannerLayer;

    // Carriage background sliced from the concept art (empty car).
    const carNode = new Node('carriageBg');
    carNode.setParent(idleRoot);
    carNode.setPosition(0, SEAT_Y);
    carNode.addComponent(UITransform).setContentSize(750, 155);
    const carSprite = carNode.addComponent(Sprite);
    carSprite.sizeMode = Sprite.SizeMode.CUSTOM;
    carSprite.type = Sprite.Type.SIMPLE;
    carNode.active = false;
    this.carriageSprite = carSprite;

    const header = new Node('carriageHeader');
    header.setParent(idleRoot);
    header.setPosition(0, SEAT_Y + 64);
    // Full 750 width so the baked route/count text in carriage_bg.png is fully
    // covered by our live label — a 700px bar left 25px of stale text on each side.
    header.addComponent(UITransform).setContentSize(750, 26);
    const headerBg = header.addComponent(Graphics);
    headerBg.fillColor = hex('#2E6FD6');
    headerBg.rect(-375, -13, 750, 26);
    headerBg.fill();
    headerBg.lineWidth = 2;
    headerBg.strokeColor = hex('#0B0D11');
    headerBg.rect(-375, -13, 750, 26);
    headerBg.stroke();
    this.routeLabel = this.makeLabel(header, '', 16, '#FFFFFF', -160, 0, 360, 22);
    this.routeLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    this.seatCountLabel = this.makeLabel(header, '', 16, '#FFFFFF', 290, 0, 90, 22);
    this.seatCountLabel.horizontalAlign = Label.HorizontalAlign.RIGHT;
    header.active = false;
    this.carriageHeader = header;

    UiAssets.onReady(() => this.applyCarriageSkin());

    // Seats (up to 8, hidden when not used)
    for (let i = 0; i < 8; i++) {
      const card = this.makeCard(idleRoot, SEAT_W, SEAT_H, () => this.onSeatTap(i));
      card.node.active = false;
      this.seatCards.push(card);
    }

    this.seatOccupied = new Array(8).fill(false);
    this.floatLayer = new Node('floatLayer');
    this.floatLayer.setParent(this.root);
    this.floatLayer.addComponent(UITransform).setContentSize(750, 1334);

    // Props: 4 slots skinned with the concept-art buttons.
    for (let i = 0; i < 4; i++) {
      const node = new Node(`prop_${i}`);
      node.setParent(this.root);
      node.setPosition((i - 1.5) * 160, PROPS_Y);
      node.addComponent(UITransform).setContentSize(120, 126);

      const fallback = node.addComponent(Graphics);
      fallback.fillColor = hex(PROP_COLORS[i]);
      fallback.roundRect(-60, -63, 120, 126, PIXEL.radius);
      fallback.fill();
      fallback.lineWidth = 3;
      fallback.strokeColor = hex('#0B0D11');
      fallback.roundRect(-60, -63, 120, 126, PIXEL.radius);
      fallback.stroke();

      const fallbackLabel = this.makeLabel(node, PROP_LABELS[i], 15, '#FFFFFF', 0, -40, 108, 22);

      const skinNode = new Node('skin');
      skinNode.setParent(node);
      skinNode.addComponent(UITransform).setContentSize(120, 126);
      const sprite = skinNode.addComponent(Sprite);
      sprite.sizeMode = Sprite.SizeMode.CUSTOM;
      sprite.type = Sprite.Type.SIMPLE;
      skinNode.active = false;

      const ringNode = new Node('ring');
      ringNode.setParent(node);
      ringNode.addComponent(UITransform).setContentSize(124, 130);
      const ring = ringNode.addComponent(Graphics);
      ring.lineWidth = 4;
      ring.strokeColor = hex(COLORS.amber);
      ring.roundRect(-62, -65, 124, 130, PIXEL.radius);
      ring.stroke();
      ringNode.active = false;

      const badgeNode = new Node('badge');
      badgeNode.setParent(node);
      badgeNode.setPosition(38, 46);
      badgeNode.addComponent(UITransform).setContentSize(38, 38);
      const badge = badgeNode.addComponent(Graphics);
      const badgeLabel = this.makeLabel(node, '', 13, '#FFFFFF', 38, 46, 34, 18);

      node.on(Node.EventType.TOUCH_END, () => this.onPropTap(i), this);
      this.propSlots.push({
        node,
        fallback,
        fallbackLabel,
        sprite,
        ring,
        badge,
        badgeLabel,
      });
    }
    UiAssets.onReady(() => this.applyPropSkin());

    // Toast
    this.toastNode = new Node('toast');
    this.toastNode.setParent(this.root);
    this.toastNode.setPosition(0, TOAST_Y);
    const toastTransform = this.toastNode.addComponent(UITransform);
    toastTransform.setContentSize(660, 84);
    const toastBg = this.toastNode.addComponent(Graphics);
    toastBg.fillColor = hex('#111827', 235);
    toastBg.roundRect(-330, -42, 660, 84, PIXEL.radius);
    toastBg.fill();
    this.toastLabel = this.makeLabel(this.toastNode, '', 22, COLORS.text, 0, 0, 636, 76, true);
    this.toastNode.active = false;

    this.buildOverlay();
  }

  private buildOverlay(): void {
    this.overlay = new Node('overlay');
    this.overlay.setParent(this.root);
    const transform = this.overlay.addComponent(UITransform);
    transform.setContentSize(750, 1334);
    const mask = this.overlay.addComponent(Graphics);
    mask.fillColor = hex('#000000', 190);
    mask.rect(-375, -667, 750, 1334);
    mask.fill();
    const swallow = (event: EventTouch) => {
      event.propagationStopped = true;
    };
    this.overlay.on(Node.EventType.TOUCH_START, swallow, this);
    this.overlay.on(Node.EventType.TOUCH_END, swallow, this);

    // Pixel panel: 3px ink border + 4px hard drop, matching Web's .pixel-box.
    const panelNode = new Node('resultPanel');
    panelNode.setParent(this.overlay);
    panelNode.addComponent(UITransform).setContentSize(640, 700);
    const panelG = panelNode.addComponent(Graphics);
    drawPixelRect(panelG, -310, -350, 620, 680, COLORS.panel, {
      shadow: true,
      borderWidth: 3,
    });

    this.overlayTitle = this.makeLabel(this.overlay, '通关！', 52, COLORS.text, 0, 214, 560, 70);
    this.overlayStars = this.makeLabel(this.overlay, '★★★', 46, COLORS.amber, 0, 142, 400, 60);
    this.overlayInfo = this.makeLabel(this.overlay, '', 24, COLORS.text, 0, 66, 540, 76, true);
    this.overlaySub = this.makeLabel(this.overlay, '', 22, COLORS.dim, 0, 8, 540, 48, true);

    // Failed-run snapshot row (Web Overlays.tsx:1296-1313).
    const snapshot = new Node('resultSeats');
    snapshot.setParent(this.overlay);
    snapshot.setPosition(0, -46);
    snapshot.addComponent(UITransform).setContentSize(560, 40);
    this.resultSeatsG = snapshot.addComponent(Graphics);

    this.overlayPrimary = this.makeButton(this.overlay, '下一关', 320, 88, 0, -116, '#059669');
    this.overlayPrimary.node.on(Node.EventType.TOUCH_END, () => this.onPrimary(), this);

    this.overlayRetry = this.makeButton(this.overlay, '重玩', 150, 70, -160, -210, COLORS.blue);
    this.overlayRetry.node.on(Node.EventType.TOUCH_END, () => this.onRestart(), this);

    this.overlaySelectBtn = this.makeButton(this.overlay, '选关', 150, 70, 0, -210, '#475569');
    this.overlaySelectBtn.node.on(Node.EventType.TOUCH_END, () => this.onSelect(), this);

    this.overlayExtra = this.makeButton(this.overlay, '票根 ×2', 150, 70, 160, -210, '#D97706');
    this.overlayExtra.node.on(Node.EventType.TOUCH_END, () => this.onExtra(), this);

    // Share brag card — available on every result (win / fail / endless).
    this.overlayShareScore = this.makeButton(
      this.overlay,
      '分享战绩 · 叫好友来挑战',
      460,
      72,
      0,
      -292,
      '#2563EB'
    );
    this.overlayShareScore.node.on(Node.EventType.TOUCH_END, () => this.onShareScore(), this);

    this.overlay.active = false;

    this.buildPauseLayer();
  }

  private buildPauseLayer(): void {
    const layer = new Node('pauseLayer');
    layer.setParent(this.root);
    layer.addComponent(UITransform).setContentSize(750, 1334);
    const mask = layer.addComponent(Graphics);
    mask.fillColor = hex('#000000', 200);
    mask.rect(-375, -667, 750, 1334);
    mask.fill();

    const swallow = (event: EventTouch) => {
      event.propagationStopped = true;
    };
    layer.on(Node.EventType.TOUCH_START, swallow, this);
    layer.on(Node.EventType.TOUCH_END, swallow, this);

    this.makeRect(layer, 560, 560, COLORS.panel, 0, 0);
    this.makeLabel(layer, '暂停', 48, COLORS.text, 0, 210, 400, 60);

    const resume = this.makeButton(layer, '继续调度', 380, 84, 0, 110, '#059669');
    resume.node.on(Node.EventType.TOUCH_END, () => this.onResume(), this);

    const restart = this.makeButton(layer, '重新开始', 380, 76, 0, 10, COLORS.blue);
    restart.node.on(Node.EventType.TOUCH_END, () => this.onRestart(), this);

    const select = this.makeButton(layer, '返回选关', 380, 76, 0, -86, '#475569');
    select.node.on(Node.EventType.TOUCH_END, () => this.onSelect(), this);

    this.muteButton = this.makeButton(layer, '音效：开', 380, 70, 0, -182, '#334155');
    this.muteButton.node.on(Node.EventType.TOUCH_END, () => this.onToggleMute(), this);

    layer.active = false;
    this.pauseLayer = layer;
  }

  showPause(muted: boolean): void {
    if (!this.pauseLayer) return;
    this.pauseLayer.active = true;
    this.setMuteLabel(muted);
  }

  hidePause(): void {
    if (this.pauseLayer) this.pauseLayer.active = false;
  }

  setMuteLabel(muted: boolean): void {
    this.muted = muted;
    if (this.muteButton) this.muteButton.label.string = `音效：${muted ? '关' : '开'}`;
    if (this.propSlots.length > 0 && this.state) this.renderProps(this.state);
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  private renderHud(state: GameState): void {
    if (!this.timerLabel) return;

    this.titleLabel.string = state.level.name;
    this.timerLabel.string =
      state.timeLeft === null ? '不限时' : `${Math.ceil(state.timeLeft)} 秒`;
    this.timerLabel.color =
      state.timeLeft !== null && state.timeLeft <= 10 ? hex(COLORS.rose) : hex(COLORS.text);

    this.deliveredLabel.string = `已送达 ${state.delivered}/${state.level.targetDelivered}`;
    this.ticketLabel.string = String(this.ticketsTotal);
    this.drawProgress(state);
    this.renderStatusStrip(state);
  }

  /** Combo / tidal surge / skip-stop & detour notices — always visible. */
  private renderStatusStrip(state: GameState): void {
    if (!this.statusLabel) return;
    const parts: string[] = [];
    if (state.combo >= 2) parts.push(`连消 ×${state.combo}`);
    if (state.surgePool.length > 0) parts.push(`潮汐待入 ${state.surgePool.length} 人`);
    if (state.skippedStops.length > 0) {
      const names = state.skippedStops.map((s) => DEST_SHORT[s]).join('/');
      parts.push(`跳站：${names}`);
    }
    if (state.level.detourRule && state.detourTriggered) parts.push('已改道');
    else if (state.level.detourRule) parts.push('即将改道');
    this.statusLabel.string = parts.join('　·　');
    // Web highlights the combo chip in amber (GameStage.tsx:177-181).
    this.statusLabel.color = hex(state.combo >= 2 ? COLORS.amber : COLORS.teal);
  }

  private drawProgress(state: GameState): void {
    const g = this.progressG;
    if (!g) return;
    g.clear();

    const trios = Math.max(1, Math.ceil(state.level.targetDelivered / 3));
    const filled = Math.floor(state.delivered / 3);
    const totalW = 250;
    const gap = 3;
    const segW = (totalW - gap * (trios - 1)) / trios;

    for (let i = 0; i < trios; i++) {
      g.fillColor = i < filled ? hex('#3FBF4A') : hex('#2A3347');
      g.rect(-125 + i * (segW + gap), -8, Math.max(2, segW), 16);
      g.fill();
    }
  }

  private renderRoute(state: GameState): void {
    const stops = state.routeStops;
    const counts: Record<string, number> = {};
    for (const p of state.seats) {
      if (p.role !== 'hogger' && p.destination) {
        counts[p.destination] = (counts[p.destination] ?? 0) + 1;
      }
    }
    for (const lane of state.lanes) {
      for (const p of lane) {
        if (p.role !== 'hogger' && p.destination) {
          counts[p.destination] = (counts[p.destination] ?? 0) + 1;
        }
      }
    }
    for (const p of state.surgePool) {
      if (p.role !== 'hogger' && p.destination) {
        counts[p.destination] = (counts[p.destination] ?? 0) + 1;
      }
    }

    const key =
      stops.join(',') +
      '|' +
      state.skippedStops.join(',') +
      '|' +
      state.activeStopIndex +
      '|' +
      stops.map((dest) => counts[dest] ?? 0).join(',');

    if (key === this.routeKey) return;
    this.routeKey = key;

    this.routeRoot.removeAllChildren();
    const spacing = 130;
    const xs = stops.map((_, idx) => (idx - (stops.length - 1) / 2) * spacing);

    const lineNode = new Node('line');
    lineNode.setParent(this.routeRoot);
    lineNode.addComponent(UITransform).setContentSize(720, 84);
    const lineG = lineNode.addComponent(Graphics);
    lineG.lineWidth = 6;
    lineG.strokeColor = hex('#2A3347');
    lineG.moveTo(-300, 10);
    lineG.lineTo(300, 10);
    lineG.stroke();

    stops.forEach((dest, idx) => {
      const skipped = state.skippedStops.includes(dest);
      const active = idx === state.activeStopIndex && !skipped;
      const x = xs[idx];

      const node = new Node(`stop_${dest}`);
      node.setParent(this.routeRoot);
      node.setPosition(x, 0);
      node.addComponent(UITransform).setContentSize(120, 84);

      const g = node.addComponent(Graphics);
      g.fillColor = skipped ? hex('#2A3240') : hex(DEST_COLOR[dest]);
      g.circle(0, 10, 26);
      g.fill();
      g.lineWidth = active ? 4 : 2;
      g.strokeColor = active ? hex(COLORS.amber) : hex('#0B0D11');
      g.circle(0, 10, 26);
      g.stroke();

      this.makeLabel(node, skipped ? '✕' : DEST_SHORT[dest], 14, '#FFFFFF', 0, 10, 48, 22);
      this.makeLabel(
        node,
        `${DEST_SHORT[dest]}(${counts[dest] ?? 0})`,
        14,
        skipped ? COLORS.dim : COLORS.text,
        0,
        -34,
        120,
        20
      );
    });
  }

  private applyCarriageSkin(): void {
    const frame = UiAssets.get('carriage_bg');
    if (!frame || !this.carriageSprite) return;
    this.carriageSprite.spriteFrame = frame;
    this.carriageSprite.node.active = true;
    if (this.carriageHeader) this.carriageHeader.active = true;
    if (this.state) this.renderSeats(this.state);
  }

  private renderSeats(state: GameState): void {
    const maxSeats = state.maxSeats;
    // Keep all seats inside the 750-wide design area even when nurses/doctors
    // expand capacity to 7 or 8. 112px is the roomy default; compress as needed,
    // and shrink the cards by the same ratio so they don't overlap.
    const spacing = Math.min(112, 660 / maxSeats);
    const seatScale = Math.min(1, spacing / 112);
    const usedSeats = getUsedSeats(state.seats);
    if (this.routeLabel) this.routeLabel.string = state.level.routeName;
    if (this.seatCountLabel) {
      this.seatCountLabel.string = `${usedSeats}/${maxSeats}`;
    }
    if (this.platformCarLabel) {
      this.platformCarLabel.string = `${usedSeats}/${maxSeats}`;
    }
    this.seatCards.forEach((card, idx) => {
      const visible = idx < maxSeats;
      card.node.active = visible;
      if (!visible) return;
      card.node.setPosition((idx - (maxSeats - 1) / 2) * spacing, SEAT_Y);
      const opacity = card.node.getComponent(UIOpacity);
      if (opacity) opacity.opacity = 255;
      const passenger = state.seats[idx];
      if (passenger) {
        if (!this.seatOccupied[idx]) {
          Tween.stopAllByTarget(card.node);
          card.node.setScale(seatScale * 0.8, seatScale * 0.8, 1);
          tween(card.node)
            .to(0.14, { scale: new Vec3(seatScale, seatScale, 1) }, { easing: 'backOut' })
            .start();
        } else {
          card.node.setScale(seatScale, seatScale, 1);
        }
        this.applyCard(card, passenger, idx === 0, false, true, idx === this.hintSeat);
      } else {
        card.node.setScale(seatScale, seatScale, 1);
        this.drawEmptyCard(card);
      }
      this.seatOccupied[idx] = Boolean(passenger);
    });
  }

  private renderLanes(state: GameState): void {
    this.drawPlatform(state.lanes.length);
    const alive = new Set<string>();

    // Re-layout lanes for the current lane count (3 lanes in early levels, 4 later).
    this.laneNodes.forEach((node, idx) => {
      const used = idx < state.lanes.length;
      node.active = used;
      if (used) node.setPosition(this.laneX(idx, state.lanes.length), 0);
      // Web draws a yellow站位框 + ▲ above the front passenger. Show the
      // marker only when that queue actually has someone to board.
      const marker = this.frontMarkers[idx];
      if (marker) marker.active = used && state.lanes[idx].length > 0;
    });

    state.lanes.forEach((lane, laneIdx) => {
      const parent = this.laneNodes[laneIdx];
      if (!parent) return;
      lane.forEach((passenger, pos) => {
        alive.add(passenger.id);
        const targetY = LANE_TOP - pos * (CARD_H + CARD_GAP);
        let card = this.cards.get(passenger.id);
        if (!card) {
          card = this.makeCard(parent, CARD_W, CARD_H, () => this.onCardTap(passenger.id));
          this.cards.set(passenger.id, card);
          card.node.setPosition(0, targetY);
          card.node.setScale(0.8, 0.8, 1);
          tween(card.node).to(0.13, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        } else {
          if (card.node.parent !== parent) {
            card.node.setParent(parent);
            card.node.setPosition(0, targetY);
          } else if (Math.abs(card.node.position.y - targetY) > 0.5) {
            Tween.stopAllByTarget(card.node);
            card.node.setScale(1, 1, 1);
            tween(card.node)
              .to(0.12, { position: new Vec3(0, targetY, 0) }, { easing: 'quadOut' })
              .start();
          }
        }
        this.applyCard(
          card,
          passenger,
          pos === 0,
          passenger.id === this.selectedId,
          false,
          pos === 0 && this.hintLanes.includes(laneIdx)
        );
      });
    });

    for (const [id, card] of this.cards) {
      if (!alive.has(id)) {
        card.node.destroy();
        this.cards.delete(id);
      }
    }
  }

  private renderProps(state: GameState): void {
    const counts = [state.propsLeft.swap, state.propsLeft.remove, state.propsLeft.shout, state.propsLeft.hint];
    const active = [this.swapMode, this.removeMode, false, false];

    this.propSlots.forEach((slot, idx) => {
      const count = counts[idx];
      const enabled = count > 0;

      slot.fallbackLabel.string = `${PROP_LABELS[idx]} ${count}`;
      slot.fallbackLabel.color = enabled ? hex('#FFFFFF') : hex('#6B7280');
      slot.ring.node.active = active[idx];

      slot.badge.node.active = true;
      this.drawBadge(
        slot.badge,
        slot.badgeLabel,
        String(count),
        count > 0 ? '#DC2626' : '#475569'
      );
    });
  }

  private drawBadge(g: Graphics, label: Label, text: string, color: string): void {
    g.clear();
    g.fillColor = hex(color);
    g.circle(0, 0, 20);
    g.fill();
    g.lineWidth = 2;
    g.strokeColor = hex('#FFFFFF');
    g.circle(0, 0, 20);
    g.stroke();
    label.string = text;
  }

  private applyPropSkin(): void {
    this.propSlots.forEach((slot, idx) => {
      const frame = UiAssets.get(PROP_UI_NAMES[idx]);
      if (!frame) return;
      slot.sprite.spriteFrame = frame;
      slot.sprite.node.active = true;
      slot.fallback.clear();
      slot.fallbackLabel.node.active = false;
    });
    this.renderPropsIfPossible();
  }

  private renderPropsIfPossible(): void {
    if (this.state) this.renderProps(this.state);
  }

  private onPropTap(idx: number): void {
    if (!this.state || this.state.status !== 'playing') return;
    if (idx === 0) this.toggleSwap();
    else if (idx === 1) this.toggleRemove();
    else if (idx === 2) this.onAction({ type: 'shout' });
    else this.onAction({ type: 'hint' });
  }

  /* ------------------------------------------------------------------ */
  /* Cards & buttons                                                     */
  /* ------------------------------------------------------------------ */

  private applyCard(
    card: Card,
    passenger: Passenger,
    front: boolean,
    selected: boolean,
    compact = false,
    highlight = false
  ): void {
    const dest = passenger.destination;
    const icons = this.statusIcons(passenger);

    card.bg.clear();
    card.art.clear();
    card.badge.clear();
    card.badgeLabel.string = '';

    // Lane cards get a pixel panel; seat cards sit directly on the carriage window.
    if (!compact) {
      const accented = selected || highlight;
      drawPixelRect(
        card.bg,
        -card.width / 2,
        -card.height / 2,
        card.width,
        card.height,
        COLORS.card,
        {
          // Web marks the front of each queue with an amber站位框; the ▲ marker
          // above the lane reinforces it (front-bob).
          border: accented || front ? COLORS.amber : COLORS.border,
          borderWidth: accented ? 4 : front ? 3 : PIXEL.borderWidth,
        }
      );
    }

    // Seat cards: draw an amber ring around the recommended seat.
    if (compact && highlight) {
      card.bg.lineWidth = 4;
      card.bg.strokeColor = hex(COLORS.amber);
      card.bg.roundRect(-card.width / 2, -card.height / 2, card.width, card.height, PIXEL.radius);
      card.bg.stroke();
    }

    // The passenger's profession sprite is always the main visual — including
    // inside the carriage, where the destination is only a small corner icon.
    // The 'doctor' profession renders as the pregnant passenger; its art is
    // exported from Web PixelSprites as prof_doctor.
    const professionSprite = `prof_${passenger.profession}`;
    const avatarName =
      passenger.role === 'hogger'
        ? 'role_hogger'
        : passenger.role === 'cutter'
          ? 'role_cutter'
          : passenger.umbrellaHidden
            ? 'role_umbrella'
            : professionSprite;
    const avatar = SPRITES[avatarName] ?? SPRITES.prof_commuter;
    this.drawSprite(card.art, avatar, compact ? -24 : -48, 6, 3);

    const destIcon = dest ? SPRITES[`dest_${dest}`] : undefined;
    if (destIcon) this.drawSprite(card.art, destIcon, compact ? 27 : -12, 20, 2);

    card.status.fontSize = compact ? 12 : 15;
    card.status.node.setPosition(0, compact ? -32 : -card.height / 2 + 12);
    const statusTransform = card.status.node.getComponent(UITransform);
    if (statusTransform) {
      statusTransform.setContentSize(compact ? 96 : card.width - 12, compact ? 18 : 20);
    }
    // Destination name removed on purpose: this row is reserved for identity.
    card.status.string = icons;
    card.status.color = hex('#CBD5E1');
  }

  private drawPlatform(laneCount: number): void {
    const g = this.platformG;
    if (!g || laneCount <= 0) return;

    g.clear();
    g.fillColor = hex('#464B5C');
    g.rect(-375, -520, 750, 730);
    g.fill();

    g.lineWidth = 1;
    g.strokeColor = hex('#14161C', 45);
    for (let y = -510; y <= 210; y += 20) {
      g.moveTo(-375, y);
      g.lineTo(375, y);
    }

    // Dashed lane dividers aligned with the queue columns.
    const laneWidth = 172;
    for (let i = 0; i <= laneCount; i++) {
      const x = (i - laneCount / 2) * laneWidth;
      for (let y = -520; y < 210; y += 26) {
        g.moveTo(x, y);
        g.lineTo(x, y + 13);
      }
    }
    g.stroke();
  }

  /** Draw an exported pixel sprite using batched rectangle fills. */
  private drawSprite(g: Graphics, data: SpriteData, cx: number, cy: number, scale: number): void {
    const x0 = cx - (data.w * scale) / 2;
    const top = cy + (data.h * scale) / 2;

    const groups = new Map<string, SpriteData['rects']>();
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
      for (const r of rects) {
        g.rect(
          x0 + r.x * scale,
          top - (r.y + r.h) * scale,
          r.w * scale,
          r.h * scale
        );
      }
      g.fill();
    }
  }

  private drawEmptyCard(card: Card): void {
    // Empty windows of the carriage art show through.
    card.bg.clear();
    card.art.clear();
    card.badge.clear();
    card.badgeLabel.string = '';
    card.status.string = '';
  }

  private statusIcons(passenger: Passenger): string {
    const parts: string[] = [];
    if (passenger.isVip) parts.push('★');
    if (passenger.frozenClicksLeft) parts.push(`冻${passenger.frozenClicksLeft}`);
    if (passenger.seatCost === 2) parts.push('2座');
    if (passenger.pairId) parts.push('手拉手');
    if (passenger.role === 'cutter') parts.push('插队');
    if (passenger.umbrellaHidden) parts.push('伞');
    if (passenger.role === 'hogger') parts.push('赖座');
    return parts.join(' ');
  }

  private makeCard(parent: Node, width: number, height: number, onClick: () => void): Card {
    const node = new Node('card');
    node.setParent(parent);
    const transform = node.addComponent(UITransform);
    transform.setContentSize(width, height);
    // Seat cards fade out during the trio-clear dissolve animation.
    node.addComponent(UIOpacity);

    const bgNode = new Node('bg');
    bgNode.setParent(node);
    bgNode.addComponent(UITransform).setContentSize(width, height);
    const bg = bgNode.addComponent(Graphics);

    const artNode = new Node('art');
    artNode.setParent(node);
    artNode.addComponent(UITransform).setContentSize(width, height);
    const art = artNode.addComponent(Graphics);

    const badgeNode = new Node('badge');
    badgeNode.setParent(node);
    badgeNode.setPosition(-width / 2 + 30, 0);
    badgeNode.addComponent(UITransform).setContentSize(44, 44);
    const badge = badgeNode.addComponent(Graphics);

    const badgeLabel = this.makeLabel(node, '', 18, '#FFFFFF', -width / 2 + 30, 0, 44, 24);
    const status = this.makeLabel(node, '', 15, '#CBD5E1', 0, -height / 2 + 12, width - 12, 20);

    // Cards sit inside lanes that also listen for taps: stop bubbling,
    // otherwise one tap would both select/board the card AND board the lane.
    node.on(
      Node.EventType.TOUCH_END,
      (event: EventTouch) => {
        event.propagationStopped = true;
        onClick();
      },
      this
    );
    return { node, bg, art, badge, badgeLabel, status, width, height };
  }

  private makeButton(
    parent: Node,
    text: string,
    width: number,
    height: number,
    x: number,
    y: number,
    color: string
  ): Button {
    const node = new Node(`btn_${text}`);
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(width, height);
    const bg = node.addComponent(Graphics);
    const button: Button = {
      node,
      bg,
      label: null!,
      width,
      height,
      color,
      baseX: x,
      baseY: y,
    };

    // Web .pixel-btn:active — translateY(2px) + hard shadow 3px -> 1px over
    // 90ms. We repaint the shadow and sink the whole button by 2 design px.
    const paint = (pressed: boolean, active = false): void => {
      bg.clear();
      drawPixelRect(bg, -width / 2, -height / 2, width, height, button.color, {
        shadow: true,
        shadowOffset: pressed ? 1 : PIXEL.shadow,
        border: active ? COLORS.amber : PIXEL.ink,
        borderWidth: active ? 4 : PIXEL.borderWidth,
      });
      node.setPosition(x, pressed ? y - 2 : y);
    };
    paint(false);

    node.on(Node.EventType.TOUCH_START, () => paint(true), this);
    node.on(Node.EventType.TOUCH_END, () => paint(false), this);
    node.on(Node.EventType.TOUCH_CANCEL, () => paint(false), this);

    button.label = this.makeLabel(node, text, 24, '#FFFFFF', 0, 0, width - 16, 34);
    return button;
  }

  private redrawButton(button: Button, color: string, active: boolean): void {
    button.color = color;
    const g = button.bg;
    g.clear();
    drawPixelRect(g, -button.width / 2, -button.height / 2, button.width, button.height, color, {
      shadow: true,
      border: active ? COLORS.amber : PIXEL.ink,
      borderWidth: active ? 4 : PIXEL.borderWidth,
    });
    button.node.setPosition(button.baseX, button.baseY);
  }

  private panel(
    w: number,
    h: number,
    x: number,
    y: number,
    fill = COLORS.panel,
    border = PIXEL.ink
  ): Node {
    const node = new Node('panel');
    node.setParent(this.root);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    const g = node.addComponent(Graphics);
    drawPixelRect(g, -w / 2, -h / 2, w, h, fill, {
      border,
      alpha: 245,
      shadow: true,
    });
    return node;
  }

  private drawTicket(parent: Node, x: number, y: number): void {
    const node = new Node('ticket');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(34, 26);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(COLORS.gold);
    g.roundRect(-16, -10, 32, 20, 4);
    g.fill();
    g.fillColor = hex(COLORS.panel);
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

  private drawRouteTrain(x: number, y: number): void {
    const node = new Node('trainIcon');
    node.setParent(this.root);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(56, 34);
    const g = node.addComponent(Graphics);
    g.fillColor = hex('#2E6FD6');
    g.roundRect(-26, -12, 52, 24, 5);
    g.fill();
    g.fillColor = hex('#F5C542');
    g.rect(-26, -6, 52, 4);
    g.fill();
    g.fillColor = hex('#9CC3F5');
    g.rect(-18, 2, 12, 8);
    g.fill();
    g.rect(-2, 2, 12, 8);
    g.fill();
    g.fillColor = hex('#0B0D11');
    g.circle(-14, -14, 5);
    g.fill();
    g.circle(14, -14, 5);
    g.fill();
  }

  private makeRect(parent: Node, width: number, height: number, color: string, x: number, y: number): Node {
    const node = new Node('rect');
    node.setParent(parent);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(width, height);
    const g = node.addComponent(Graphics);
    g.fillColor = hex(color);
    g.rect(-width / 2, -height / 2, width, height);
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
    // Web body text is font-extrabold (800); bold the readable-size labels.
    label.isBold = size >= 16;
    label.enableWrapText = wrap;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    // Long text wraps and clips instead of shrinking to an unreadable size.
    label.overflow = wrap ? Label.Overflow.CLAMP : Label.Overflow.SHRINK;
    return label;
  }

  playTrainArrive(): void {
    if (!this.carriageRoot) return;
    Tween.stopAllByTarget(this.carriageRoot);
    // Web index.css:139-152 / 185-187 — train-arrive slides in from the RIGHT
    // (translateX(108%) -> 0) over 0.62s easeOutQuint. The old version slid in
    // from the left, which read as the train going backwards.
    this.carriageRoot.setPosition(820, 0, 0);
    tween(this.carriageRoot)
      .to(0.62, { position: new Vec3(0, 0, 0) }, { easing: 'quadOut' })
      .start();
  }

  playTrainDepart(done: () => void): void {
    if (!this.carriageRoot) {
      done();
      return;
    }
    Tween.stopAllByTarget(this.carriageRoot);
    // Web index.css:154-167 — 0 -> +1.5% -> -114% over 0.62s easeInQuart.
    tween(this.carriageRoot)
      .to(0.12, { position: new Vec3(18, 0, 0) }, { easing: 'quadOut' })
      .to(0.5, { position: new Vec3(-820, 0, 0) }, { easing: 'quadIn' })
      .call(done)
      .start();
  }

  /**
   * Trio-clear choreography matched to the Web prototype (App.tsx 668-681):
   *   1) doors open + "抵达【目的地】· 下车 3 人！" banner (alight-pop 0.45s)
   *   2) matched seats are marked, then dissolve (lift 18px / scale 0.9 / fade)
   *   3) ONE combined combo + time + ticket float (the old code spawned three
   *      identical floats per seat, which read as visual noise)
   *   4) doors close, caller repaints the final state
   * Web holds the seats for ~230ms before removing them; we hold 0.42s so the
   * banner stays legible on a phone.
   */
  playAlightSequence(
    beforeSeats: Passenger[],
    finalState: GameState,
    seatIndices: number[],
    combo: number,
    timeAdded: number,
    destination: DestinationId | null,
    tickets: number,
    done: () => void
  ): void {
    const intermediate: GameState = {
      ...finalState,
      seats: beforeSeats.map((p) => ({ ...p })),
    };
    this.render(intermediate, true);

    this.setDoorOpen(true);
    this.showAlightBanner(destination, 3);
    this.highlightSeats(seatIndices);

    this.scheduleOnce(() => {
      this.dissolveSeats(seatIndices);
      this.spawnComboFloats(combo, timeAdded, tickets, finalState.maxSeats);
    }, 0.23);

    // Web holds the seats for ~230ms; we add a short dissolve, so the whole
    // lock is 0.54s — long enough to read the banner without dragging tempo.
    this.scheduleOnce(() => {
      this.setDoorOpen(false);
      done();
    }, 0.54);
  }

  /** Web: doorOpen + .animate-alight-pop (0.45s ease-out forwards). */
  private setDoorOpen(open: boolean): void {
    this.doorOpen = open;
    if (!this.doorNode) return;
    const opacity = this.doorNode.getComponent(UIOpacity);
    if (!opacity) return;
    Tween.stopAllByTarget(opacity);
    if (open) {
      this.doorNode.active = true;
      opacity.opacity = 0;
      tween(opacity).to(0.2, { opacity: 255 }).start();
    } else {
      tween(opacity)
        .to(0.18, { opacity: 0 })
        .call(() => {
          if (this.doorNode) this.doorNode.active = false;
        })
        .start();
      if (this.idleRoot) this.idleRoot.setPosition(0, this.idleOn ? -2 : 0, 0);
    }
  }

  private showAlightBanner(dest: DestinationId | null, count: number): void {
    if (!this.bannerLayer) return;
    const name = dest ? DEST_SHORT[dest] : '';
    const text = dest ? `抵达【${name}】· 下车 ${count} 人！` : `下车 ${count} 人！`;

    const node = new Node('alightBanner');
    node.setParent(this.bannerLayer);
    const startY = SEAT_Y + 56;
    node.setPosition(0, startY);
    node.addComponent(UITransform).setContentSize(460, 56);

    const bg = node.addComponent(Graphics);
    drawPixelRect(bg, -230, -28, 460, 56, '#10B981', { shadow: true });

    const labelNode = new Node('label');
    labelNode.setParent(node);
    labelNode.addComponent(UITransform).setContentSize(440, 50);
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = 24;
    label.lineHeight = 30;
    label.color = hex('#0F172A');
    label.useSystemFont = true;
    label.isBold = true;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;

    const opacity = node.addComponent(UIOpacity);
    // alight-pop: 0% (y0,s1) -> 65% (y-10,s1.08) -> 100% (y-18,s0.9,opacity0)
    tween(node)
      .to(0.29, { position: new Vec3(0, startY - 10, 0), scale: new Vec3(1.08, 1.08, 1) }, { easing: 'quadOut' })
      .to(0.16, { position: new Vec3(0, startY - 18, 0), scale: new Vec3(0.9, 0.9, 1) })
      .start();
    tween(opacity)
      .delay(0.29)
      .to(0.16, { opacity: 0 })
      .call(() => node.destroy())
      .start();
  }

  /** Amber outline on the three seats about to alight; cleared by the repaint. */
  private highlightSeats(indices: number[]): void {
    for (const idx of indices) {
      const card = this.seatCards[idx];
      if (!card || !card.node.active) continue;
      const g = card.bg;
      g.lineWidth = 4;
      g.strokeColor = hex(COLORS.amber);
      g.roundRect(-card.width / 2, -card.height / 2, card.width, card.height, PIXEL.radius);
      g.stroke();
    }
  }

  /** Seats lift, shrink and fade instead of vanishing instantly. */
  private dissolveSeats(indices: number[]): void {
    for (const idx of indices) {
      const card = this.seatCards[idx];
      if (!card || !card.node.active) continue;
      const opacity = card.node.getComponent(UIOpacity);
      const baseX = card.node.position.x;
      const endScale = card.node.scale.x * 0.9;
      Tween.stopAllByTarget(card.node);
      if (opacity) Tween.stopAllByTarget(opacity);
      tween(card.node)
        .to(
          0.28,
          { position: new Vec3(baseX, SEAT_Y + 18, 0), scale: new Vec3(endScale, endScale, 1) },
          { easing: 'quadOut' }
        )
        .start();
      if (opacity) tween(opacity).to(0.28, { opacity: 0 }, { easing: 'quadIn' }).start();
    }
  }

  /** One readable float instead of three duplicate ones. */
  private spawnComboFloats(combo: number, timeAdded: number, tickets: number, _maxSeats: number): void {
    const parts: string[] = [combo >= 2 ? `连消 ×${combo}` : '三人下车'];
    if (timeAdded > 0) parts.push(`+${timeAdded}s`);
    if (tickets > 0) parts.push(`票根 +${tickets}`);
    this.scheduleOnce(() => {
      this.spawnFloat(parts.join(' · '), 0, SEAT_Y + 62, combo >= 2 ? '#FCD34D' : '#86EFAC');
    }, 0.2);
  }

  private spawnFloat(text: string, x: number, y: number, color: string): void {
    if (!this.floatLayer) return;
    const node = new Node('float');
    node.setParent(this.floatLayer);
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(240, 46);

    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = 28;
    label.lineHeight = 34;
    label.color = hex(color);
    label.useSystemFont = true;
    label.enableWrapText = false;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;

    const opacity = node.addComponent(UIOpacity);
    tween(node).by(0.62, { position: new Vec3(0, 84, 0) }, { easing: 'quadOut' }).start();
    tween(opacity)
      .delay(0.12)
      .to(0.5, { opacity: 0 })
      .call(() => node.destroy())
      .start();
  }

  /* ------------------------------------------------------------------ */
  /* Input                                                               */
  /* ------------------------------------------------------------------ */

  private onLaneTap(lane: number): void {
    if (!this.state || this.state.status !== 'playing') return;
    if (this.swapMode) {
      this.toast('请点选两位要换位的乘客');
      return;
    }
    this.onAction({ type: 'board', lane });
  }

  private onCardTap(id: string): void {
    if (!this.state || this.state.status !== 'playing') return;
    const slot = this.locate(id);
    if (!slot) return;

    if (this.swapMode) {
      if (!this.selectedId) {
        this.selectedId = id;
      } else if (this.selectedId === id) {
        this.selectedId = null;
      } else {
        const from = this.locate(this.selectedId);
        this.selectedId = null;
        this.swapMode = false;
        if (from) this.onAction({ type: 'swap', from, to: slot });
      }
      this.render(this.state, false);
      return;
    }

    if (slot.pos !== 0) {
      this.toast('只能点每列的队首乘客');
      return;
    }
    this.onAction({ type: 'board', lane: slot.lane });
  }

  private onSeatTap(index: number): void {
    if (!this.state || this.state.status !== 'playing') return;
    if (!this.removeMode) {
      this.toast('先点【请下车】再选择座位');
      return;
    }
    this.onAction({ type: 'removeSeat', seatIndex: index });
    this.removeMode = false;
    this.render(this.state, false);
  }

  private toggleSwap(): void {
    if (!this.state) return;
    this.swapMode = !this.swapMode;
    this.removeMode = false;
    this.selectedId = null;
    this.render(this.state, false);
  }

  private toggleRemove(): void {
    if (!this.state) return;
    this.removeMode = !this.removeMode;
    this.swapMode = false;
    this.selectedId = null;
    this.render(this.state, false);
  }

  private locate(id: string): Slot | null {
    if (!this.state) return null;
    for (let lane = 0; lane < this.state.lanes.length; lane++) {
      const pos = this.state.lanes[lane].findIndex((p) => p.id === id);
      if (pos >= 0) return { lane, pos };
    }
    return null;
  }

  private countVip(state: GameState): number {
    return (
      state.lanes.reduce((sum, lane) => sum + lane.filter((p) => p.isVip).length, 0) +
      state.surgePool.filter((p) => p.isVip).length
    );
  }

  private laneX(index: number, total: number): number {
    return (index - (total - 1) / 2) * 172;
  }

  /* ------------------------------------------------------------------ */
  /* Result overlay                                                      */
  /* ------------------------------------------------------------------ */

  /** Web Overlays.tsx:1296-1313 — snapshot of the stranded carriage. */
  private drawResultSeats(state: GameState | null): void {
    const g = this.resultSeatsG;
    if (!g) return;
    g.clear();
    if (!state) return;
    const max = Math.min(8, state.maxSeats);
    const size = 34;
    const gap = 8;
    const totalW = max * size + (max - 1) * gap;
    const startX = -totalW / 2;
    for (let i = 0; i < max; i++) {
      const p = state.seats[i];
      const x = startX + i * (size + gap);
      const fill = p && p.destination ? DEST_COLOR[p.destination] : '#334155';
      drawPixelRect(g, x, -17, size, size, fill, { radius: 2, borderWidth: 2 });
      if (p) {
        // ✕ over a stranded passenger
        g.lineWidth = 3;
        g.strokeColor = hex('#FFFFFF');
        g.moveTo(x + 8, -9);
        g.lineTo(x + size - 8, 9);
        g.stroke();
        g.moveTo(x + size - 8, -9);
        g.lineTo(x + 8, 9);
        g.stroke();
      }
    }
  }

  showEndlessResult(
    stops: number,
    delivered: number,
    combo: number,
    restart: () => void,
    home: () => void
  ): void {
    this.overlay.active = true;
    this.drawResultSeats(null);
    this.overlayTitle.string = '末班车结束';
    this.overlayTitle.color = hex(COLORS.rose);
    this.overlayStars.string = '—';
    this.overlayInfo.string = `到达 ${stops} 站 · 送达 ${delivered} 人`;
    this.overlaySub.string = `最高连消 ${combo}`;

    this.endlessRestart = restart;
    this.endlessHome = home;
    this.resultPrimaryMode = 'endless';
    if (this.overlayPrimary) {
      this.overlayPrimary.label.string = '再来一局';
      this.redrawButton(this.overlayPrimary, '#059669', false);
      this.overlayPrimary.node.active = true;
    }
    this.extraMode = 'homeEndless';
    if (this.overlayExtra) {
      this.overlayExtra.label.string = '返回首页';
      this.redrawButton(this.overlayExtra, '#475569', false);
      this.overlayExtra.node.active = true;
    }
    if (this.overlayRetry) this.overlayRetry.node.active = false;
    if (this.overlaySelectBtn) this.overlaySelectBtn.node.active = false;
    if (this.overlayShareScore) this.overlayShareScore.node.active = true;
  }

  showResult(state: GameState, victory: boolean, note?: string): void {
    this.endlessRestart = null;
    this.endlessHome = null;
    this.overlay.active = true;
    this.overlayTitle.string = victory ? '通关！' : '调度失败';
    this.overlayTitle.color = hex(victory ? COLORS.amber : COLORS.rose);

    if (victory) {
      const stars = state.stars ?? 1;
      this.overlayStars.string = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      // Web's victory detail: delivered / time left / tickets, three lines.
      const timeText =
        state.timeLeft === null ? '不限时' : `剩余 ${Math.ceil(state.timeLeft)} 秒`;
      this.overlayInfo.string = `送达 ${state.delivered}/${state.level.targetDelivered} 人 · ${timeText}`;
      this.overlaySub.string =
        `票根 +${state.ticketsEarned} · 第 ${state.level.id} 关完成` +
        (note ? ` · ${note}` : '');
      this.drawResultSeats(null);
      if (state.level.id < 120) {
        this.resultPrimaryMode = 'next';
        this.setPrimary('下一关', '#059669');
      } else {
        this.resultPrimaryMode = 'select';
        this.setPrimary('返回选关', '#475569');
      }
    } else {
      this.overlayStars.string = '—';
      this.overlayInfo.string = state.failReason ?? '未完成调度';
      this.overlaySub.string = '车厢已满 · 看广告可续 15 秒';
      this.drawResultSeats(state);
      this.resultPrimaryMode = 'revive';
      this.setPrimary('看广告 +15 秒', '#D97706');
    }

    if (this.overlayPrimary) this.overlayPrimary.node.active = true;
    if (this.overlayRetry) this.overlayRetry.node.active = true;
    if (this.overlaySelectBtn) this.overlaySelectBtn.node.active = true;
    if (this.overlayShareScore) this.overlayShareScore.node.active = true;

    if (this.overlayExtra) {
      if (victory && !this.doubledUsed) {
        this.extraMode = 'double';
        this.overlayExtra.label.string = '票根 ×2';
        this.overlayExtra.node.active = true;
        this.redrawButton(this.overlayExtra, '#D97706', false);
      } else if (!victory) {
        this.extraMode = 'share';
        this.overlayExtra.label.string = '好友助力';
        this.overlayExtra.node.active = true;
        this.redrawButton(this.overlayExtra, '#7C3AED', false);
      } else {
        this.extraMode = 'none';
        this.overlayExtra.node.active = false;
      }
    }
  }

  markDoubled(): void {
    this.doubledUsed = true;
    if (this.overlayExtra) this.overlayExtra.node.active = false;
  }

  resetDoubled(): void {
    this.doubledUsed = false;
  }

  private onExtra(): void {
    if (this.extraMode === 'double') this.onDouble();
    else if (this.extraMode === 'share') this.onShare();
    else if (this.extraMode === 'homeEndless') this.endlessHome?.();
  }

  private setPrimary(text: string, color: string): void {
    if (!this.overlayPrimary) return;
    this.overlayPrimary.label.string = text;
    this.redrawButton(this.overlayPrimary, color, false);
  }

  private onPrimary(): void {
    if (this.resultPrimaryMode === 'revive') this.onRevive();
    else if (this.resultPrimaryMode === 'next') this.onNext();
    else if (this.resultPrimaryMode === 'endless') this.endlessRestart?.();
    else this.onSelect();
  }
}
