/**
 * WeChat Mini Game open-data context for 《下一站，别挤了！》.
 *
 * This file runs in the isolated subdomain where wx.getFriendCloudStorage is
 * allowed. It does NOT draw a sharedCanvas: instead it reads friend scores,
 * merges the local player (sent by the main domain via postMessage), sorts,
 * and posts a compact rank list back. The main domain draws the list with
 * Cocos so the pixel-art style stays identical everywhere.
 *
 * KV keys mirror `syncScoreToWeChatCloud` in the Web prototype.
 */

const KEY_LABEL = {
  endless_delivered: '送达',
  total_stars: '星章',
  best_combo: '连消',
  endless_stops: '站数',
  unlocked_level: '关卡',
};

const ALL_KEYS = Object.keys(KEY_LABEL);

// WeChat exposes the open-data context object globally in the subdomain.
const odc =
  (typeof wx !== 'undefined' && typeof wx.getOpenDataContext === 'function'
    ? wx.getOpenDataContext()
    : null) || null;

function sanitizeName(name) {
  if (typeof name !== 'string' || name.length === 0) return '神秘乘客';
  // Trim to 12 chars and strip control characters so a nickname cannot break layout.
  return name.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 12);
}

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * getFriendCloudStorage returns every friend with their KVDataList. We only
 * need the requested key, but fetch all keys so one request serves every tab.
 */
function fetchFriends(key, category, self) {
  if (typeof wx === 'undefined' || typeof wx.getFriendCloudStorage !== 'function') {
    postRank([], key, category, 0, 0);
    return;
  }

  wx.getFriendCloudStorage({
    keyList: ALL_KEYS,
    success(res) {
      const rows = [];
      const friends = Array.isArray(res.data) ? res.data : [];
      for (const friend of friends) {
        const kv = {};
        const list = Array.isArray(friend.KVDataList) ? friend.KVDataList : [];
        for (const item of list) {
          if (item && typeof item.key === 'string') {
            kv[item.key] = toNumber(item.value);
          }
        }
        rows.push({
          name: sanitizeName(friend.nickname),
          isSelf: false,
          values: kv,
        });
      }

      // Merge the local player. The main domain is the authority for self data
      // because wx.getUserInfo is restricted inside the subdomain.
      if (self && typeof self === 'object') {
        rows.push({
          name: sanitizeName(self.name || '我'),
          isSelf: true,
          values: {
            total_stars: toNumber(self.total_stars),
            unlocked_level: toNumber(self.unlocked_level),
            endless_stops: toNumber(self.endless_stops),
            endless_delivered: toNumber(self.endless_delivered),
            best_combo: toNumber(self.best_combo),
          },
        });
      }

      // Keep only players who actually have a score on this board.
      const scored = rows.filter((row) => (row.values[key] || 0) > 0);
      scored.sort((a, b) => (b.values[key] || 0) - (a.values[key] || 0));

      let selfRank = 0;
      const list = scored.slice(0, 50).map((row, index) => {
        const rank = index + 1;
        if (row.isSelf) selfRank = rank;
        return {
          name: row.name,
          value: row.values[key] || 0,
          isSelf: !!row.isSelf,
          rank,
        };
      });

      postRank(list, key, category, selfRank, scored.length);
    },
    fail() {
      postRank([], key, category, 0, 0);
    },
  });
}

function postRank(list, key, category, selfRank, total) {
  // `postMessage` is a global provided to the open-data context.
  if (typeof postMessage !== 'function') return;
  try {
    postMessage({
      type: 'rankData',
      category: category || 'delivered',
      key,
      list,
      selfRank: Number(selfRank) || 0,
      total: Number(total) || 0,
      beatCount: Math.max(0, (Number(total) || 0) - (Number(selfRank) || 0)),
    });
  } catch (e) {
    // ignore
  }
}

if (odc && typeof odc.onMessage === 'function') {
  odc.onMessage(function (msg) {
    if (!msg || msg.type !== 'requestRank') return;
    const key = ALL_KEYS.indexOf(msg.key) >= 0 ? msg.key : 'endless_delivered';
    fetchFriends(key, msg.category, msg.self);
  });
}
