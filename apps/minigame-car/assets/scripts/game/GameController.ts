import { _decorator, Component } from 'cc';
import { createLevels, generateEndlessWave } from '../core/data/levels';
import { DESTINATIONS } from '../core/data/destinations';
import {
  createGame,
  getAutoClearPlan,
  reduce,
} from '../core/engine';
import type { GameAction, GameEvent, GameState } from '../core/engine';
import type { DestinationId, LevelConfig } from '../core/types';
import { AdService, createAdService } from './AdService';
import { track } from './Analytics';
import { AchievementsView } from './AchievementsView';
import { AudioManager } from './AudioManager';
import { DailyView } from './DailyView';
import { GameView } from './GameView';
import { HomeView } from './HomeView';
import { LevelSelectView } from './LevelSelectView';
import { SaveStore } from './SaveStore';
import { ShareService, createShareService } from './ShareService';
import { UiAssets } from './UiAssets';

const { ccclass } = _decorator;

// Station names come from packages/core so both builds call the same places
// the same thing.
const DEST_NAME: Record<DestinationId, string> = Object.fromEntries(
  (Object.keys(DESTINATIONS) as DestinationId[]).map((id) => [id, DESTINATIONS[id].name])
) as Record<DestinationId, string>;

const AUTO_CLEAR_INTERVAL = 0.29;
const REVIVE_SECONDS = 15;
/** wx.shareAppMessage has no reliable success callback. Require the player to wait
 *  this long after tapping share before the revive is granted (anti double-tap / no-share). */
const SHARE_REVIVE_COOLDOWN = 8;

/**
 * Entry point. Attach this component to the Canvas node and press Play.
 *
 * It owns the authoritative GameState and is the only place that calls
 * `reduce()`. GameView is a pure presentation layer driven by this class.
 */
@ccclass('GameController')
export class GameController extends Component {
  private view: GameView = null!;
  private homeView: HomeView = null!;
  private selectView: LevelSelectView = null!;
  private dailyView: DailyView = null!;
  private achievementsView: AchievementsView = null!;
  private save: SaveStore = null!;
  private ad: AdService = null!;
  private share: ShareService = null!;
  private levels: LevelConfig[] = [];
  private state: GameState | null = null;
  private levelId = 1;
  private inLevel = false;
  private isEndless = false;
  private endlessWave = 0;
  private endlessStops = 0;
  private endlessDelivered = 0;
  private endlessCombo = 0;
  private paused = false;
  private busy = false;
  private autoTimer = 0;
  private adLoading = false;
  private doubled = false;
  /** Seconds remaining before a pending share-revive may be granted. */
  private shareRevivePending = 0;

  onLoad(): void {
    AudioManager.instance.init(this.node);
    UiAssets.load();
    this.save = SaveStore.load();
    AudioManager.instance.setMuted(this.save.data.muted);
    this.ad = createAdService();
    this.share = createShareService();
    const checkIn = this.save.checkInToday();
    if (checkIn) {
      track('daily_checkin', { streak: checkIn.streak, tickets: checkIn.tickets });
    }
    this.levels = createLevels();

    this.view = this.node.addComponent(GameView);
    this.view.init({
      onAction: (action: GameAction) => this.dispatch(action),
      onRestart: () => {
        if (this.isEndless) this.startEndlessWave(this.endlessWave);
        else this.startLevel(this.levelId);
      },
      onNext: () => this.startLevel(Math.min(120, this.levelId + 1)),
      onSelect: () => this.openSelect(),
      onRevive: () => {
        void this.requestRevive();
      },
      onPause: () => this.pause(),
      onResume: () => this.resume(),
      onToggleMute: () => this.toggleMute(),
      onDouble: () => {
        void this.requestDouble();
      },
      onShare: () => {
        this.requestShareRevive();
      },
    });

    this.view.setMuteLabel(this.save.data.muted);

    this.homeView = new HomeView(this.save, {
      onContinue: () => this.startLevel(this.save.data.unlocked),
      onSelect: () => this.openSelect(),
      onEndless: () => this.startEndless(),
      onDaily: () => this.dailyView.show(),
      onRank: () => this.homeView.notice('排行榜开发中'),
      onAchievements: () => this.achievementsView.show(),
      onSound: () => this.toggleMute(),
    });
    this.homeView.setMuted(this.save.data.muted);
    this.homeView.build(this.node);

    this.selectView = new LevelSelectView(
      this.save,
      (id: number) => this.startLevel(id),
      () => this.openHome(),
      () => this.dailyView.show()
    );
    this.selectView.build(this.node);

    this.dailyView = new DailyView(this.save);
    this.dailyView.build(this.node);

    this.achievementsView = new AchievementsView(this.save, () => this.achievementsView.hide());
    this.achievementsView.build(this.node);

    this.openHome();

    if (checkIn) {
      this.homeView.notice(
        `每日签到 +${checkIn.tickets} 票根（连续 ${checkIn.streak} 天）`
      );
    }
  }

  update(dt: number): void {
    // Background/foreground can hand us a huge dt; clamp so returning to the
    // game never instantly burns the timer or the share-revive cooldown.
    const step = Math.min(Math.max(dt, 0), 0.1);

    // Share-revive cooldown must tick even while the fail overlay is up
    // (state.status === 'lost'), so handle it before the gameplay guards.
    if (this.shareRevivePending > 0) {
      this.shareRevivePending -= step;
      if (this.shareRevivePending <= 0) {
        this.shareRevivePending = 0;
        this.grantShareRevive();
      }
    }
    if (!this.inLevel || this.paused) return;
    if (!this.state || this.state.status !== 'playing' || this.busy) return;

    const result = reduce(this.state, { type: 'tick', dt: step });
    if (result.state !== this.state) {
      this.state = result.state;
      const needsFullRender = result.events.some(
        (e) => e.type === 'vipShifted' || e.type === 'surgeArrived'
      );
      if (needsFullRender) this.view.render(this.state, true);
      else this.view.renderHudOnly(this.state);
      this.present(result.events);
    }

    this.tickAutoClear(dt);
  }

  /* ------------------------------------------------------------------ */
  /* Level flow                                                          */
  /* ------------------------------------------------------------------ */

  private startLevel(id: number): void {
    this.isEndless = false;
    const level = this.levels.find((l) => l.id === id) ?? this.levels[0];
    this.levelId = level.id;
    this.inLevel = true;
    this.paused = false;
    this.selectView.hide();
    this.homeView.hide();
    this.view.hidePause();
    this.busy = false;
    this.autoTimer = 0;
    this.view.setModes(false, false);
    this.view.hideResult();
    this.doubled = false;
    this.shareRevivePending = 0;
    this.view.resetDoubled();
    this.view.setTickets(this.save.data.tickets);

    const seed = (Date.now() ^ (level.id * 7919)) >>> 0;
    const created = createGame(level, {
      seed,
      vipMissedStreak: this.save.data.vipMissedStreak,
    });
    this.save.data.vipMissedStreak = created.state.vipMissedStreak;
    this.save.persist();
    this.state = created.state;
    this.recordCodex(this.state);

    this.view.render(this.state, true);
    this.view.playTrainArrive();
    this.view.toast(`第 ${level.id} 关 · ${level.name.replace(/^第 \d+ 关 · /, '')}`, 2.2);

    const tip = level.tutorialTip ?? level.subtitle;
    if (tip) {
      this.scheduleOnce(() => {
        if (this.inLevel && !this.paused && this.state?.status === 'playing') {
          this.view.toast(tip, 4.2);
        }
      }, 2.3);
    }

    this.present(created.events);
    track('level_start', { level: level.id });
  }

  private startEndless(): void {
    this.endlessWave = 1;
    this.endlessStops = 0;
    this.endlessDelivered = 0;
    this.endlessCombo = 0;
    this.startEndlessWave(1);
  }

  private endlessLevel(waveIndex: number): LevelConfig {
    const wave = generateEndlessWave(waveIndex);
    return {
      id: 1000 + waveIndex,
      name: `末班车 · 第 ${waveIndex} 波`,
      stageLabel: '',
      subtitle: '',
      routeName: wave.routeName,
      routeStops: wave.routeStops,
      timerSeconds: wave.timerBonus,
      targetDelivered: wave.targetInWave,
      lanes: wave.lanes,
      surgePool: wave.surgePool,
      surgeTriggerRemaining: wave.surgeTriggerRemaining,
      props: { swap: 2, remove: 2, shout: 2, hint: 3 },
      hasCourier: true,
      hasNurse: true,
      hasStudentBackpack: true,
      hasPupilPair: true,
      hasTroublemakers: true,
      vipEligible: true,
      allowSimulatedAd: true,
      skipStopRule: wave.skipStopRule,
    };
  }

  private startEndlessWave(waveIndex: number): void {
    this.isEndless = true;
    this.endlessWave = waveIndex;
    this.inLevel = true;
    this.paused = false;
    this.busy = false;
    this.autoTimer = 0;
    this.selectView.hide();
    this.homeView.hide();
    this.view.hidePause();
    this.view.hideResult();
    this.doubled = false;
    this.shareRevivePending = 0;
    this.view.resetDoubled();
    this.view.setModes(false, false);
    this.view.setTickets(this.save.data.tickets);

    const level = this.endlessLevel(waveIndex);
    this.levelId = level.id;
    const seed = (Date.now() ^ (waveIndex * 7919)) >>> 0;
    const created = createGame(level, {
      seed,
      vipMissedStreak: this.save.data.vipMissedStreak,
    });
    this.save.data.vipMissedStreak = created.state.vipMissedStreak;
    this.save.persist();
    this.state = created.state;
    this.recordCodex(this.state);

    this.view.render(this.state, true);
    this.view.playTrainArrive();
    this.view.toast(
      `末班车 · 第 ${waveIndex} 波 · 限时 ${level.timerSeconds ?? 60} 秒`,
      2.4
    );
    this.present(created.events);
    track('endless_wave_start', { wave: waveIndex });
  }

  private handleEndlessWaveClear(): void {
    if (!this.state) return;

    this.endlessStops += 1;
    this.endlessDelivered += this.state.delivered;
    this.endlessCombo = Math.max(this.endlessCombo, this.state.maxCombo);

    this.save.addTickets(15);
    this.save.noteDelivered(this.state.delivered);
    this.save.noteEndlessRun(
      this.endlessStops,
      this.endlessDelivered,
      this.endlessCombo
    );
    this.view.setTickets(this.save.data.tickets);
    this.view.toast(`到达终点站！+15 票根 · 已过 ${this.endlessStops} 站`, 2.6);
    track('endless_wave_clear', {
      wave: this.endlessWave,
      stops: this.endlessStops,
    });

    this.busy = true;
    this.scheduleOnce(() => {
      this.view.playTrainDepart(() => {
        this.busy = false;
        this.startEndlessWave(this.endlessWave + 1);
      });
    }, 0.6);
  }

  private finishEndless(): void {
    if (!this.state) return;

    const totalDelivered = this.endlessDelivered + this.state.delivered;
    const combo = Math.max(this.endlessCombo, this.state.maxCombo);

    this.save.noteDelivered(this.state.delivered);
    this.save.noteEndlessRun(this.endlessStops, totalDelivered, combo);
    this.view.showEndlessResult(
      this.endlessStops,
      totalDelivered,
      combo,
      () => this.startEndless(),
      () => this.openHome()
    );
    track('endless_over', {
      stops: this.endlessStops,
      delivered: totalDelivered,
    });
  }

  private recordCodex(state: GameState): void {
    const keys: string[] = [];
    const collect = (p: import('../core/types').Passenger) => {
      if (p.isVip) keys.push('vip');
      if (p.role === 'cutter') keys.push('cutter');
      if (p.role === 'hogger') keys.push('hogger');
      if (p.frozenClicksLeft) keys.push('frozen');
      if (p.umbrellaHidden) keys.push('umbrella');
      if (p.pairId) keys.push('pupil');
      if (p.seatCost === 2) keys.push('student');
      keys.push(p.profession);
    };
    for (const p of state.seats) collect(p);
    for (const lane of state.lanes) for (const p of lane) collect(p);
    for (const p of state.surgePool) collect(p);
    this.save.noteCodex(keys);
  }

  private openHome(): void {
    this.isEndless = false;
    this.inLevel = false;
    this.paused = false;
    this.busy = false;
    this.state = null;
    this.shareRevivePending = 0;
    this.view.hidePause();
    this.view.hideResult();
    this.selectView.hide();
    this.homeView.show();
    this.view.setTickets(this.save.data.tickets);
  }

  private openSelect(): void {
    if (this.isEndless && this.state) {
      this.save.noteEndlessRun(
        this.endlessStops,
        this.endlessDelivered + this.state.delivered,
        Math.max(this.endlessCombo, this.state.maxCombo)
      );
    }
    this.isEndless = false;
    this.inLevel = false;
    this.paused = false;
    this.busy = false;
    this.shareRevivePending = 0;
    this.view.hidePause();
    this.state = null;
    this.view.hideResult();
    this.homeView.hide();
    this.selectView.show();
  }

  private pause(): void {
    if (!this.inLevel || this.paused) return;
    if (!this.state || this.state.status !== 'playing') return;
    this.paused = true;
    this.view.showPause(AudioManager.instance.isMuted());
    track('pause', { level: this.levelId });
  }

  private resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.view.hidePause();
  }

  private toggleMute(): void {
    const muted = !AudioManager.instance.isMuted();
    AudioManager.instance.setMuted(muted);
    this.save.setMuted(muted);
    this.view.setMuteLabel(muted);
    track('mute', { muted: muted ? 1 : 0 });
  }

  private async requestRevive(): Promise<void> {
    if (this.adLoading) return;
    if (!this.state || this.state.status !== 'lost') return;

    this.adLoading = true;
    track('revive_click', { level: this.levelId });
    this.view.toast('广告加载中…');
    const completed = await this.ad.showRewarded('revive');
    this.adLoading = false;

    if (!completed) {
      this.view.toast('需要看完广告才能复活');
      track('revive_cancel', { level: this.levelId });
      return;
    }

    this.noteAdAndClaim();
    this.applyRevive('广告');
  }

  private async requestDouble(): Promise<void> {
    if (this.adLoading || this.doubled) return;
    if (!this.state || this.state.status !== 'won') return;

    this.adLoading = true;
    track('double_tickets_click', { level: this.levelId });
    this.view.toast('广告加载中…');
    const completed = await this.ad.showRewarded('double_tickets');
    this.adLoading = false;

    if (!completed) {
      this.view.toast('看完广告才能翻倍');
      track('double_tickets_cancel', { level: this.levelId });
      return;
    }
    if (!this.state || this.state.status !== 'won') return;

    this.doubled = true;
    this.save.addTickets(this.state.ticketsEarned);
    this.view.setTickets(this.save.data.tickets);
    this.view.markDoubled();
    this.view.toast(`票根 ×2：+${this.state.ticketsEarned}`, 2.6);
    track('double_tickets', {
      level: this.levelId,
      amount: this.state.ticketsEarned,
    });
    this.noteAdAndClaim();
  }

  /**
   * Share-based revive. WeChat gives no reliable callback for shareAppMessage,
   * so we never trust share()'s return value. Instead: fire the share, then make
   * the player wait SHARE_REVIVE_COOLDOWN seconds before the revive is granted,
   * with a persisted daily cap. Re-tapping during the wait is ignored.
   */
  private requestShareRevive(): void {
    if (this.shareRevivePending > 0) {
      this.view.toast(`分享已发起，请等待 ${Math.ceil(this.shareRevivePending)} 秒`);
      return;
    }
    if (!this.state || this.state.status !== 'lost') return;
    if (this.save.shareRevivesLeft() <= 0) {
      this.view.toast('今日好友助力次数已用完，明天再来吧');
      return;
    }

    // Fire-and-forget: do not branch on the resolved value.
    void this.share.share('我在《下一站，别挤了！》卡关了，帮我看看这队怎么排？');
    this.shareRevivePending = SHARE_REVIVE_COOLDOWN;
    this.view.toast(`分享已发起，${SHARE_REVIVE_COOLDOWN} 秒后自动助力复活`, SHARE_REVIVE_COOLDOWN);
    track('share_revive_request', { level: this.levelId });
  }

  /** Called by update() once the cooldown elapses. */
  private grantShareRevive(): void {
    if (!this.state || this.state.status !== 'lost' || !this.inLevel) return;
    if (!this.save.useShareRevive()) {
      this.view.toast('今日好友助力次数已用完');
      return;
    }
    this.view.setTickets(this.save.data.tickets);
    track('share_revive', { level: this.levelId });
    this.applyRevive('好友助力');
  }

  private applyRevive(source: string): void {
    if (!this.state || this.state.status !== 'lost') return;

    const result = reduce(this.state, { type: 'revive', seconds: REVIVE_SECONDS });
    if (result.state === this.state) return;

    this.state = result.state;
    this.view.hideResult();
    this.view.render(this.state, true);
    this.view.toast(`${source}复活成功！+${REVIVE_SECONDS} 秒`);
    track('revive_success', { level: this.levelId, source });
  }

  private noteAdAndClaim(): void {
    this.save.noteAd();
    this.claimDailyTasks();
  }

  private claimDailyTasks(showToast = true): string | null {
    const claimed = this.save.claimTasks();
    if (claimed.length === 0) return null;

    this.view.setTickets(this.save.data.tickets);
    const text = claimed.map((task) => `${task.name} +${task.tickets}`).join(' · ');
    if (showToast) this.view.toast(`每日任务完成：${text}`, 3);
    track('daily_task_claim', { count: claimed.length });
    return text;
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  private dispatch(action: GameAction): void {
    if (!this.inLevel || this.paused) return;
    if (!this.state || this.state.status !== 'playing' || this.busy) return;

    const result = reduce(this.state, action);
    this.state = result.state;
    const alighted = result.events.some((e) => e.type === 'alighted');

    if (alighted) {
      // Door animation window: stop ticking and lock input, then repaint.
      this.busy = true;
      const seatIndices: number[] = [];
      let combo = 1;
      let timeAdded = 0;
      let tickets = 0;
      let destination: DestinationId | null = null;
      for (const event of result.events) {
        if (event.type !== 'alighted') continue;
        for (const idx of event.seatIndices) seatIndices.push(idx);
        combo = Math.max(combo, event.combo);
        timeAdded += event.timeAdded;
        tickets += event.tickets;
        destination = event.destination;
      }
      const firstAlight = result.events.find((e) => e.type === 'alighted');
      const beforeSeats =
        firstAlight && firstAlight.type === 'alighted' ? firstAlight.seatsBeforeAlight : [];
      this.view.playAlightSequence(
        beforeSeats,
        result.state,
        seatIndices,
        combo,
        timeAdded,
        destination,
        tickets,
        () => {
          this.busy = false;
          this.view.render(this.state!, true);
        }
      );
    } else {
      this.view.render(this.state, false);
    }

    this.present(result.events);
  }

  /* ------------------------------------------------------------------ */
  /* Events -> presentation                                              */
  /* ------------------------------------------------------------------ */

  private present(events: GameEvent[]): void {
    if (!this.state) return;

    for (const event of events) {
      switch (event.type) {
        case 'boarded':
          AudioManager.instance.play('board');
          break;
        case 'vipSpawned':
          this.view.toast(event.message);
          break;
        case 'alighted':
          // The alight banner + combo float in GameView now carry this message;
          // duplicating it as a toast made three overlapping texts on one tap.
          AudioManager.instance.play(event.combo >= 2 ? 'combo' : 'alight');
          AudioManager.instance.vibrate('light');
          break;
        case 'thawed':
          AudioManager.instance.play('thaw');
          this.view.toast('❄ 车票已解冻');
          break;
        case 'cutterMoved':
          this.view.toast('注意：插队者往前挤了一位！');
          break;
        case 'surgeArrived':
          AudioManager.instance.play('surge');
          this.view.toast(`高峰潮汐涌入 +${event.count} 人`);
          break;
        case 'detour':
          this.view.toast(event.message);
          break;
        case 'skipPhase':
          this.view.toast(event.message);
          break;
        case 'vipShifted':
          this.view.toast(`★ 重要人物改变行程：${DEST_NAME[event.destination]}`);
          break;
        case 'vipBoarded':
          this.view.toast(`★ 重要人物已上车（${DEST_NAME[event.destination]}）`);
          break;
        case 'bonus':
          this.view.toast(event.message);
          break;
        case 'propUsed':
          AudioManager.instance.play('prop');
          if (event.recommendation) {
            this.view.toast(event.recommendation.message);
            this.view.showHint(event.recommendation);
          }
          break;
        case 'rejected':
          AudioManager.instance.play('click');
          this.view.toast(event.reason);
          break;
        case 'victory':
          if (this.isEndless) {
            this.handleEndlessWaveClear();
            break;
          }
          this.save.recordWin(
            this.state.level.id,
            this.state.stars ?? 1,
            this.state.ticketsEarned,
            this.state.maxCombo
          );
          this.view.setTickets(this.save.data.tickets);
          this.save.noteWin(this.state.stars ?? 1);
          const taskNote = this.claimDailyTasks(false);
          track('level_win', {
            level: this.state.level.id,
            stars: this.state.stars ?? 1,
          });
          AudioManager.instance.play('victory');
          AudioManager.instance.vibrate('heavy');
          this.scheduleOnce(() => {
            this.view.playTrainDepart(() => {
              if (this.state) {
                this.view.showResult(this.state, true, taskNote ?? undefined);
              }
            });
          }, 0.5);
          break;
        case 'failed':
          if (this.isEndless) {
            track('endless_over', { stops: this.endlessStops });
            AudioManager.instance.play('fail');
            AudioManager.instance.vibrate('heavy');
            this.finishEndless();
            break;
          }
          track('level_fail', { level: this.state.level.id });
          AudioManager.instance.play('fail');
          AudioManager.instance.vibrate('heavy');
          this.view.showResult(this.state, false);
          break;
        default:
          break;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Auto clear (last 6 passengers)                                      */
  /* ------------------------------------------------------------------ */

  private tickAutoClear(dt: number): void {
    if (!this.state || this.state.status !== 'playing') return;
    const plan = getAutoClearPlan(this.state);
    if (!plan || plan.length === 0) {
      this.autoTimer = 0;
      return;
    }
    this.autoTimer += dt;
    if (this.autoTimer >= AUTO_CLEAR_INTERVAL) {
      this.autoTimer = 0;
      this.dispatch({ type: 'board', lane: plan[0] });
    }
  }
}
