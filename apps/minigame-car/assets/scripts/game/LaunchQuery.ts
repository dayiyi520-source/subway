/**
 * Launch query parser for share cards.
 *
 * A friend taps a shared card with `query: ?from=friend&mode=challenge&level=12`
 * or `?from=friend&mode=help&level=12`. WeChat delivers that query through
 * wx.getLaunchOptionsSync() (cold start) and wx.onShow (warm start).
 *
 * The main domain reads it once at startup and stores a pending intent. The
 * controller consumes the intent after the home screen is up, so a challenge
 * drops the player straight into the shared level and a help request shows a
 * "好友请你帮忙" banner (the existing share-revive mechanic covers the boost).
 */

export type FriendIntentMode = 'challenge' | 'help';

export interface FriendIntent {
  mode: FriendIntentMode;
  level: number;
  from: string;
}

interface WxLaunchLike {
  getLaunchOptionsSync?: () => { query?: Record<string, string | undefined> };
  onShow?: (cb: (res: { query?: Record<string, string | undefined> }) => void) => void;
}

function wxApi(): WxLaunchLike | undefined {
  return (globalThis as unknown as { wx?: WxLaunchLike }).wx;
}

function parseQuery(query: Record<string, string | undefined> | undefined): FriendIntent | null {
  if (!query || query.from !== 'friend') return null;
  const level = Number(query.level);
  const validLevel = Number.isFinite(level) && level >= 1 && level <= 120 ? Math.floor(level) : 1;
  const mode: FriendIntentMode = query.mode === 'help' ? 'help' : 'challenge';
  return { mode, level: validLevel, from: query.from };
}

/** Read the cold-start query. Returns null outside WeChat / for normal launches. */
export function readLaunchIntent(): FriendIntent | null {
  const wx = wxApi();
  if (!wx || typeof wx.getLaunchOptionsSync !== 'function') return null;
  try {
    return parseQuery(wx.getLaunchOptionsSync().query);
  } catch {
    return null;
  }
}

/**
 * Subscribe to warm-start queries (friend taps a card while the game is open).
 * Returns an unsubscribe function.
 */
export function onFriendIntent(handler: (intent: FriendIntent) => void): () => void {
  const wx = wxApi();
  if (!wx || typeof wx.onShow !== 'function') return () => {};
  const cb = (res: { query?: Record<string, string | undefined> }) => {
    const intent = parseQuery(res.query);
    if (intent) handler(intent);
  };
  try {
    wx.onShow(cb);
  } catch {
    return () => {};
  }
  return () => {
    // WeChat has no offShow in all bases; no-op unsubscribe is acceptable here.
  };
}

/** Build the query string for a shared card. */
export function buildShareQuery(mode: FriendIntentMode, level: number): string {
  return `from=friend&mode=${mode}&level=${level}`;
}
