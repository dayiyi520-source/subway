/**
 * WeChat friend-leaderboard bridge.
 *
 * Friend data may only be read inside the WeChat *open data context*, so this
 * module never calls getFriendCloudStorage itself. It does two things:
 *
 *   1. publish this player's best scores with wx.setUserCloudStorage
 *   2. ask the open data context for a ranked list, and hand the response to
 *      whoever subscribed (LeaderboardView).
 *
 * Everything degrades to a no-op outside WeChat, so Web preview / the Cocos
 * editor keep working. The KV keys match the Web prototype's
 * `syncScoreToWeChatCloud` so both ends describe the same numbers.
 */

import type { SaveStore } from './SaveStore';

export type RankCategory = 'delivered' | 'stars' | 'combo';

/** A single row as returned by the open data context (already sorted). */
export interface RankEntry {
  name: string;
  value: number;
  isSelf: boolean;
  rank: number;
}

export interface RankResponse {
  type: 'rankData';
  category: RankCategory;
  list: RankEntry[];
  selfRank: number;
  total: number;
  beatCount: number;
}

interface WxCloudLike {
  setUserCloudStorage?: (opts: {
    KVDataList: Array<{ key: string; value: string }>;
  }) => void;
  getOpenDataContext?: () => OpenDataContextLike | null;
}

interface OpenDataContextLike {
  postMessage: (msg: Record<string, unknown>) => void;
  onMessage?: (cb: (msg: unknown) => void) => void;
}

const CATEGORY_KEY: Record<RankCategory, string> = {
  delivered: 'endless_delivered',
  stars: 'total_stars',
  combo: 'best_combo',
};

function wxApi(): WxCloudLike | undefined {
  return (globalThis as unknown as { wx?: WxCloudLike }).wx;
}

/**
 * Tiny singleton so views and the controller share one message channel.
 */
export class CloudScore {
  private static _instance: CloudScore | null = null;

  static get instance(): CloudScore {
    if (!CloudScore._instance) CloudScore._instance = new CloudScore();
    return CloudScore._instance;
  }

  private context: OpenDataContextLike | null = null;
  private listener: ((data: RankResponse) => void) | null = null;
  private lastCategory: RankCategory = 'delivered';

  /** True only when a real WeChat open data context is available. */
  get supported(): boolean {
    return this.context !== null;
  }

  init(): void {
    if (this.context) return;
    const wx = wxApi();
    if (!wx || typeof wx.getOpenDataContext !== 'function') return;
    try {
      this.context = wx.getOpenDataContext() ?? null;
    } catch {
      this.context = null;
    }
    if (this.context && typeof this.context.onMessage === 'function') {
      this.context.onMessage((msg: unknown) => {
        if (!msg || typeof msg !== 'object') return;
        const data = msg as Partial<RankResponse>;
        if (data.type !== 'rankData' || !Array.isArray(data.list)) return;
        this.listener?.({
          type: 'rankData',
          category: (data.category as RankCategory) ?? this.lastCategory,
          list: data.list as RankEntry[],
          selfRank: Number(data.selfRank) || 0,
          total: Number(data.total) || 0,
          beatCount: Number(data.beatCount) || 0,
        });
      });
    }
  }

  onRank(listener: ((data: RankResponse) => void) | null): void {
    this.listener = listener;
  }

  /** Publish the player's personal bests. Safe to call on every score change. */
  sync(save: SaveStore): boolean {
    const wx = wxApi();
    if (!wx || typeof wx.setUserCloudStorage !== 'function') return false;
    try {
      wx.setUserCloudStorage({
        KVDataList: [
          { key: 'total_stars', value: String(save.totalStars()) },
          { key: 'unlocked_level', value: String(save.data.unlocked) },
          { key: 'endless_stops', value: String(save.data.endlessBestStops) },
          { key: 'endless_delivered', value: String(save.data.endlessBestDelivered) },
          {
            key: 'best_combo',
            value: String(Math.max(save.data.bestCombo, save.data.endlessBestCombo)),
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  /** Ask the open data context for a ranked list of the given category. */
  request(category: RankCategory, save: SaveStore): void {
    this.lastCategory = category;
    this.sync(save);
    if (!this.context) return;
    try {
      this.context.postMessage({
        type: 'requestRank',
        key: CATEGORY_KEY[category],
        category,
        self: {
          name: '我',
          total_stars: save.totalStars(),
          unlocked_level: save.data.unlocked,
          endless_stops: save.data.endlessBestStops,
          endless_delivered: save.data.endlessBestDelivered,
          best_combo: Math.max(save.data.bestCombo, save.data.endlessBestCombo),
        },
      });
    } catch {
      // ignore: the leaderboard UI falls back to a friendly message
    }
  }
}
