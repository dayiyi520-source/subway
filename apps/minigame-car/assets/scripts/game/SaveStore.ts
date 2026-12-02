import { readItem, writeItem } from './Storage';

export interface SaveData {
  /** Highest unlocked level, 1..120. */
  unlocked: number;
  stars: Record<string, number>;
  tickets: number;
  muted: boolean;
  /** Consecutive levels without a random VIP (drives the pity timer). */
  vipMissedStreak: number;
  bestCombo: number;
  totalDelivered: number;
  /** encounter counters for the codex (profession / role keys) */
  codexStats: Record<string, number>;
  endlessBestStops: number;
  endlessBestDelivered: number;
  endlessBestCombo: number;

  // --- daily loop ---
  lastCheckIn: string;
  checkInStreak: number;
  tasksDate: string;
  taskWins: number;
  taskThreeStars: number;
  taskAds: number;
  /** bitmask: 1 = win 3 levels, 2 = one 3-star clear, 4 = watch one ad */
  taskClaimed: number;
  /** dateKey of the last day a share-revive was claimed; resets the daily cap */
  shareReviveDate: string;
  /** number of share-revives claimed on shareReviveDate */
  shareReviveCount: number;
}

const KEY = 'next_stop_dont_squeeze_save_v2';
const MAX_LEVEL = 120;
/** Daily cap for the share-based revive. Share callbacks aren't verifiable on WeChat,
 *  so the cooldown + cap are the only real anti-abuse levers we have. */
export const MAX_SHARE_REVIVES_PER_DAY = 2;

const DEFAULT_SAVE: SaveData = {
  unlocked: 1,
  stars: {},
  tickets: 20,
  muted: false,
  vipMissedStreak: 0,
  bestCombo: 0,
  totalDelivered: 0,
  codexStats: {},
  endlessBestStops: 0,
  endlessBestDelivered: 0,
  endlessBestCombo: 0,
  lastCheckIn: '',
  checkInStreak: 0,
  tasksDate: '',
  taskWins: 0,
  taskThreeStars: 0,
  taskAds: 0,
  taskClaimed: 0,
  shareReviveDate: '',
  shareReviveCount: 0,
};

const TASK_DEFS = [
  { bit: 1, name: '通关 3 次', tickets: 30, done: (d: SaveData) => d.taskWins >= 3 },
  { bit: 2, name: '拿到 1 次三星', tickets: 20, done: (d: SaveData) => d.taskThreeStars >= 1 },
  { bit: 4, name: '看 1 次广告', tickets: 10, done: (d: SaveData) => d.taskAds >= 1 },
];

function dateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export class SaveStore {
  data: SaveData;

  private constructor(data: SaveData) {
    this.data = data;
  }

  static load(): SaveStore {
    const raw = readItem(KEY);
    if (!raw) return new SaveStore({ ...DEFAULT_SAVE, stars: {} });

    try {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const stars: Record<string, number> = {};
      for (const [id, value] of Object.entries(parsed.stars ?? {})) {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) stars[id] = Math.min(3, Math.max(1, Math.round(n)));
      }
      return new SaveStore({
        unlocked: Math.min(MAX_LEVEL, Math.max(1, Number(parsed.unlocked) || 1)),
        stars,
        tickets: Math.max(0, Number(parsed.tickets) || 0),
        muted: Boolean(parsed.muted),
        vipMissedStreak: Math.max(0, Number(parsed.vipMissedStreak) || 0),
        bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
        totalDelivered: Math.max(0, Number(parsed.totalDelivered) || 0),
        codexStats: { ...(parsed.codexStats ?? {}) },
        endlessBestStops: Math.max(0, Number(parsed.endlessBestStops) || 0),
        endlessBestDelivered: Math.max(0, Number(parsed.endlessBestDelivered) || 0),
        endlessBestCombo: Math.max(0, Number(parsed.endlessBestCombo) || 0),
        lastCheckIn: String(parsed.lastCheckIn ?? ''),
        checkInStreak: Math.max(0, Number(parsed.checkInStreak) || 0),
        tasksDate: String(parsed.tasksDate ?? ''),
        taskWins: Math.max(0, Number(parsed.taskWins) || 0),
        taskThreeStars: Math.max(0, Number(parsed.taskThreeStars) || 0),
        taskAds: Math.max(0, Number(parsed.taskAds) || 0),
        taskClaimed: Math.max(0, Number(parsed.taskClaimed) || 0),
        shareReviveDate: String(parsed.shareReviveDate ?? ''),
        shareReviveCount: Math.max(0, Number(parsed.shareReviveCount) || 0),
      });
    } catch {
      return new SaveStore({ ...DEFAULT_SAVE, stars: {} });
    }
  }

  persist(): void {
    try {
      writeItem(KEY, JSON.stringify(this.data));
    } catch {
      // storage can fail in private mode; the session keeps working in memory
    }
  }

  isUnlocked(levelId: number): boolean {
    return levelId >= 1 && levelId <= this.data.unlocked;
  }

  starsOf(levelId: number): number {
    return this.data.stars[String(levelId)] ?? 0;
  }

  /** Records a win: unlocks the next level, keeps the best stars, adds tickets. */
  recordWin(levelId: number, stars: number, tickets: number, combo = 0): void {
    this.data.unlocked = Math.max(
      this.data.unlocked,
      Math.min(MAX_LEVEL, levelId + 1)
    );
    const key = String(levelId);
    this.data.stars[key] = Math.max(this.data.stars[key] ?? 0, stars);
    this.data.bestCombo = Math.max(this.data.bestCombo, combo);
    this.data.tickets += Math.max(0, tickets);
    this.persist();
  }

  addTickets(amount: number): void {
    this.data.tickets = Math.max(0, this.data.tickets + amount);
    this.persist();
  }

  setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.persist();
  }

  totalStars(): number {
    return Object.values(this.data.stars).reduce((sum, n) => sum + n, 0);
  }

  noteDelivered(count: number): void {
    if (count <= 0) return;
    this.data.totalDelivered += count;
    this.persist();
  }

  noteCodex(keys: string[]): void {
    if (keys.length === 0) return;
    for (const key of new Set(keys)) {
      this.data.codexStats[key] = (this.data.codexStats[key] ?? 0) + 1;
    }
    this.persist();
  }

  codexCount(key: string): number {
    return this.data.codexStats[key] ?? 0;
  }

  noteEndlessRun(stops: number, delivered: number, combo: number): void {
    this.data.endlessBestStops = Math.max(this.data.endlessBestStops, stops);
    this.data.endlessBestDelivered = Math.max(this.data.endlessBestDelivered, delivered);
    this.data.endlessBestCombo = Math.max(this.data.endlessBestCombo, combo);
    this.data.bestCombo = Math.max(this.data.bestCombo, combo);
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* Daily loop                                                          */
  /* ------------------------------------------------------------------ */

  /** Returns the reward when today's check-in is new, otherwise null. */
  checkInToday(): { tickets: number; streak: number } | null {
    const today = dateKey();
    if (this.data.lastCheckIn === today) return null;

    const yesterday = dateKey(new Date(Date.now() - 86400000));
    const streak = this.data.lastCheckIn === yesterday ? this.data.checkInStreak + 1 : 1;
    const tickets = 20 + Math.min(streak, 7) * 5;

    this.data.lastCheckIn = today;
    this.data.checkInStreak = streak;
    this.data.tickets += tickets;
    this.persist();
    return { tickets, streak };
  }

  noteWin(stars: number): void {
    this.ensureTasksToday();
    this.data.taskWins += 1;
    if (stars >= 3) this.data.taskThreeStars += 1;
    this.persist();
  }

  noteAd(): void {
    this.ensureTasksToday();
    this.data.taskAds += 1;
    this.persist();
  }

  /** Grants any newly completed daily task. Returns the claimed tasks. */
  claimTasks(): Array<{ name: string; tickets: number }> {
    this.ensureTasksToday();
    const claimed: Array<{ name: string; tickets: number }> = [];
    for (const task of TASK_DEFS) {
      if ((this.data.taskClaimed & task.bit) !== 0) continue;
      if (!task.done(this.data)) continue;
      this.data.taskClaimed |= task.bit;
      this.data.tickets += task.tickets;
      claimed.push({ name: task.name, tickets: task.tickets });
    }
    if (claimed.length > 0) this.persist();
    return claimed;
  }

  tasksDone(): number {
    this.ensureTasksToday();
    return TASK_DEFS.filter((task) => task.done(this.data)).length;
  }

  dailySnapshot(): {
    streak: number;
    checkedInToday: boolean;
    tasks: Array<{
      name: string;
      progress: number;
      target: number;
      tickets: number;
      claimed: boolean;
    }>;
  } {
    this.ensureTasksToday();
    return {
      streak: this.data.checkInStreak,
      checkedInToday: this.data.lastCheckIn === dateKey(),
      tasks: TASK_DEFS.map((task) => ({
        name: task.name,
        progress:
          task.bit === 1
            ? this.data.taskWins
            : task.bit === 2
              ? this.data.taskThreeStars
              : this.data.taskAds,
        target: task.bit === 1 ? 3 : 1,
        tickets: task.tickets,
        claimed: (this.data.taskClaimed & task.bit) !== 0,
      })),
    };
  }

  /* ------------------------------------------------------------------ */
  /* Share revive (daily cap — the only verifiable anti-abuse lever)    */
  /* ------------------------------------------------------------------ */

  /** How many share-revives are still available today. */
  shareRevivesLeft(): number {
    if (this.data.shareReviveDate !== dateKey()) return MAX_SHARE_REVIVES_PER_DAY;
    return Math.max(0, MAX_SHARE_REVIVES_PER_DAY - this.data.shareReviveCount);
  }

  /** Consume one share-revive for today. Call only after the cooldown has elapsed. */
  useShareRevive(): boolean {
    if (this.shareRevivesLeft() <= 0) return false;
    if (this.data.shareReviveDate !== dateKey()) {
      this.data.shareReviveDate = dateKey();
      this.data.shareReviveCount = 0;
    }
    this.data.shareReviveCount += 1;
    this.persist();
    return true;
  }

  private ensureTasksToday(): void {
    const today = dateKey();
    if (this.data.tasksDate === today) return;
    this.data.tasksDate = today;
    this.data.taskWins = 0;
    this.data.taskThreeStars = 0;
    this.data.taskAds = 0;
    this.data.taskClaimed = 0;
    this.persist();
  }
}
