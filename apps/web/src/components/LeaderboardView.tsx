import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Crown, Edit3, Star, Trophy, Users, Zap } from 'lucide-react';
import { TOTAL_LEVELS } from '../data/levels';
import { SaveData } from '../types/game';
import { PassengerPixelAvatar } from './PixelSprites';
import { ProfessionId } from '../types/game';

export type RankBoardCategory = 'stars' | 'endless' | 'combo';
export type RankScope = 'global' | 'friends';

interface WeChatWxGlobal {
  wx?: {
    setUserCloudStorage?: (opts: {
      KVDataList: Array<{ key: string; value: string }>;
    }) => void;
    getOpenDataContext?: () => {
      postMessage: (msg: Record<string, unknown>) => void;
    };
  };
}

/**
 * WeChat Mini Game OpenData / Cloud Storage Sync Adapter.
 * Safely calls wx.setUserCloudStorage when running inside WeChat Mini Game runtime,
 * and no-ops cleanly in standalone browser previews.
 */
export function syncScoreToWeChatCloud(save: SaveData): boolean {
  const wxApi = (globalThis as unknown as WeChatWxGlobal).wx;
  if (!wxApi || typeof wxApi.setUserCloudStorage !== 'function') {
    return false;
  }
  const totalStars = Object.values(save.stars).reduce((sum, s) => sum + s, 0);
  const bestCombo = Math.max(save.campaignBestCombo ?? 0, save.endlessBestCombo ?? 0);
  try {
    wxApi.setUserCloudStorage({
      KVDataList: [
        { key: 'total_stars', value: String(totalStars) },
        { key: 'unlocked_level', value: String(save.unlockedLevel) },
        { key: 'endless_stops', value: String(save.endlessBestStops) },
        { key: 'endless_delivered', value: String(save.endlessBestDelivered) },
        { key: 'best_combo', value: String(bestCombo) },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

export interface RankDispatcherEntry {
  id: string;
  name: string;
  stationTitle: string;
  avatarProf: ProfessionId;
  stars: number;
  unlockedLevel: number;
  endlessStops: number;
  endlessDelivered: number;
  bestCombo: number;
  isFriend: boolean;
  isSelf?: boolean;
}

const STATION_RIVAL_ENTRIES: RankDispatcherEntry[] = [
  {
    id: 'r-lin',
    name: '虹桥老张',
    stationTitle: '6号线 · 首席调度',
    avatarProf: 'inspector',
    stars: 342,
    unlockedLevel: 118,
    endlessStops: 18,
    endlessDelivered: 420,
    bestCombo: 11,
    isFriend: true,
  },
  {
    id: 'r-song',
    name: '宋老师',
    stationTitle: '5号线 · 高峰之星',
    avatarProf: 'doctor',
    stars: 288,
    unlockedLevel: 98,
    endlessStops: 14,
    endlessDelivered: 318,
    bestCombo: 9,
    isFriend: true,
  },
  {
    id: 'r-zhou',
    name: '早班小周',
    stationTitle: '4号线 · 快车车长',
    avatarProf: 'courier',
    stars: 215,
    unlockedLevel: 76,
    endlessStops: 10,
    endlessDelivered: 225,
    bestCombo: 7,
    isFriend: true,
  },
  {
    id: 'r-chen',
    name: '陈站长',
    stationTitle: '3号线 · 枢钮值班',
    avatarProf: 'nurse',
    stars: 156,
    unlockedLevel: 54,
    endlessStops: 7,
    endlessDelivered: 144,
    bestCombo: 6,
    isFriend: false,
  },
  {
    id: 'r-linjie',
    name: '林姐',
    stationTitle: '2号线 · 科教调度',
    avatarProf: 'elder',
    stars: 96,
    unlockedLevel: 34,
    endlessStops: 5,
    endlessDelivered: 96,
    bestCombo: 5,
    isFriend: true,
  },
  {
    id: 'r-xiaowang',
    name: '实习小王',
    stationTitle: '1号线 · 见习站务',
    avatarProf: 'student',
    stars: 42,
    unlockedLevel: 16,
    endlessStops: 2,
    endlessDelivered: 39,
    bestCombo: 3,
    isFriend: true,
  },
  {
    id: 'r-azhe',
    name: '夜班阿哲',
    stationTitle: '1号线 · 通勤达人',
    avatarProf: 'coder',
    stars: 18,
    unlockedLevel: 7,
    endlessStops: 1,
    endlessDelivered: 18,
    bestCombo: 2,
    isFriend: false,
  },
];

interface LeaderboardViewProps {
  save: SaveData;
  onRenamePlayer: (name: string) => void;
  onBack: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  save,
  onRenamePlayer,
  onBack,
}) => {
  const [category, setCategory] = useState<RankBoardCategory>('stars');
  const [scope, setScope] = useState<RankScope>('friends');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(save.playerName || '站台调度员');

  const isWeChatRuntime = Boolean(
    (globalThis as unknown as WeChatWxGlobal).wx?.getOpenDataContext
  );

  const totalStars = useMemo(
    () => Object.values(save.stars).reduce((sum, s) => sum + s, 0),
    [save.stars]
  );
  const bestCombo = Math.max(save.campaignBestCombo ?? 0, save.endlessBestCombo ?? 0);

  const selfEntry: RankDispatcherEntry = useMemo(
    () => ({
      id: 'self',
      name: save.playerName?.trim() || '站台调度员',
      stationTitle: `${Math.min(6, Math.floor((Math.min(TOTAL_LEVELS, save.unlockedLevel) - 1) / 20) + 1)}号线 · 第${save.unlockedLevel}关`,
      avatarProf: 'inspector',
      stars: totalStars,
      unlockedLevel: save.unlockedLevel,
      endlessStops: save.endlessBestStops ?? 0,
      endlessDelivered: save.endlessBestDelivered ?? 0,
      bestCombo,
      isFriend: true,
      isSelf: true,
    }),
    [save.playerName, save.unlockedLevel, save.endlessBestStops, save.endlessBestDelivered, totalStars, bestCombo]
  );

  const rankedList = useMemo(() => {
    const basePool =
      scope === 'friends'
        ? STATION_RIVAL_ENTRIES.filter((r) => r.isFriend)
        : STATION_RIVAL_ENTRIES;
    const combined = [selfEntry, ...basePool];

    return combined.sort((a, b) => {
      if (category === 'stars') {
        if (b.stars !== a.stars) return b.stars - a.stars;
        return b.unlockedLevel - a.unlockedLevel;
      }
      if (category === 'endless') {
        if (b.endlessStops !== a.endlessStops) return b.endlessStops - a.endlessStops;
        return b.endlessDelivered - a.endlessDelivered;
      }
      if (b.bestCombo !== a.bestCombo) return b.bestCombo - a.bestCombo;
      return b.stars - a.stars;
    });
  }, [category, scope, selfEntry]);

  const selfRankIndex = rankedList.findIndex((item) => item.isSelf) + 1;

  const commitName = () => {
    const cleaned = draftName.trim().slice(0, 10) || '站台调度员';
    onRenamePlayer(cleaned);
    setDraftName(cleaned);
    setEditingName(false);
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#1C2338] text-[#F4EFE6] overflow-hidden">
      {/* Top Bar */}
      <header className="px-3 py-2.5 bg-[#232A42] border-b-2 border-[#14161c] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="pixel-btn px-2.5 py-1.5 rounded-xs bg-[#D9463E] hover:bg-[#EA544C] text-white text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <h2 className="text-sm font-extrabold text-amber-300 truncate">
            调度排行榜
          </h2>
        </div>

        {/* Scope Switch (好友榜 / 全城榜) */}
        <div className="flex items-center gap-1 p-0.5 bg-[#141826] border border-[#14161c] rounded-xs shrink-0">
          <button
            type="button"
            onClick={() => setScope('friends')}
            className={`px-2 py-1 rounded-xs text-[10.5px] font-extrabold whitespace-nowrap transition-colors ${
              scope === 'friends' ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            微信好友
          </button>
          <button
            type="button"
            onClick={() => setScope('global')}
            className={`px-2 py-1 rounded-xs text-[10.5px] font-extrabold whitespace-nowrap transition-colors ${
              scope === 'global' ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            全城榜单
          </button>
        </div>
      </header>

      {/* Category Filter Tabs + My Rank Card */}
      <section className="px-3 pt-2.5 pb-2 bg-[#171D2E] border-b-2 border-[#14161c] shrink-0 space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#121624] border-2 border-[#14161c] rounded-xs">
          {(
            [
              { id: 'stars', label: '星级总榜', icon: Star },
              { id: 'endless', label: '无尽环线', icon: Trophy },
              { id: 'combo', label: '最高连消', icon: Zap },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[34px] rounded-xs text-[11px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#57B947] text-white border border-[#14161c]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* My Pinned Card */}
        <div className="p-2.5 bg-[#252E4A] border-2 border-amber-300/80 rounded-xs shadow-[0_2px_0_#14161c]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xs bg-[#182035] border border-[#14161c] flex items-center justify-center font-mono-num text-sm font-extrabold text-amber-300 shrink-0">
                #{selfRankIndex}
              </div>
              <div className="min-w-0">
                {editingName ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={draftName}
                      maxLength={10}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitName();
                      }}
                      className="w-28 px-1.5 py-0.5 bg-[#121624] border border-amber-300 rounded-xs text-xs font-bold text-white outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={commitName}
                      className="p-1 bg-[#57B947] text-white rounded-xs border border-[#14161c]"
                      aria-label="保存昵称"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white truncate">
                      {selfEntry.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(selfEntry.name);
                        setEditingName(true);
                      }}
                      className="text-slate-300 hover:text-amber-300"
                      title="修改调度员昵称"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="text-[10px] text-slate-300 truncate">
                  {selfEntry.stationTitle}
                </div>
              </div>
            </div>

            <div className="text-right font-mono-num shrink-0">
              <div className="text-sm font-extrabold text-amber-300">
                {category === 'stars'
                  ? `★ ${selfEntry.stars}`
                  : category === 'endless'
                    ? `${selfEntry.endlessStops} 站`
                    : `${selfEntry.bestCombo} 连消`}
              </div>
              <div className="text-[10px] text-slate-300">
                {category === 'stars'
                  ? `第 ${selfEntry.unlockedLevel}/${TOTAL_LEVELS} 关`
                  : category === 'endless'
                    ? `送达 ${selfEntry.endlessDelivered} 人`
                    : `累计送达 ${save.totalDelivered ?? 0} 人`}
              </div>
            </div>
          </div>

          <div className="mt-2 pt-1.5 border-t border-slate-600/60 flex items-center justify-between text-[10px] text-slate-300">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3 text-sky-300" />
              <span>
                {isWeChatRuntime
                  ? '已连接微信开放数据域好友榜'
                  : '微信好友开放数据接口已预埋 · 当前为站务模拟排行'}
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Ranked List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {rankedList.map((entry, idx) => {
          const rank = idx + 1;
          const isTop1 = rank === 1;
          const isTop2 = rank === 2;
          const isTop3 = rank === 3;

          return (
            <div
              key={entry.id}
              className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xs border-2 border-[#14161c] shadow-[0_2px_0_#14161c] ${
                entry.isSelf
                  ? 'bg-[#213B34] border-emerald-400/80'
                  : isTop1
                    ? 'bg-[#2E271E]'
                    : 'bg-[#232B45]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-xs border border-[#14161c] flex items-center justify-center font-mono-num text-xs font-extrabold shrink-0 ${
                    isTop1
                      ? 'bg-amber-300 text-slate-950'
                      : isTop2
                        ? 'bg-slate-200 text-slate-950'
                        : isTop3
                          ? 'bg-orange-400 text-slate-950'
                          : 'bg-[#171D2E] text-slate-300'
                  }`}
                >
                  {isTop1 ? <Crown className="w-4 h-4" /> : rank}
                </div>

                <div className="w-9 h-9 rounded-xs bg-[#171D2E] border border-[#14161c] flex items-center justify-center shrink-0 overflow-hidden">
                  <PassengerPixelAvatar
                    passenger={{
                      id: `rank-${entry.id}`,
                      destination: 'park',
                      profession: entry.avatarProf,
                      role: 'normal',
                    }}
                    size={30}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white truncate">
                      {entry.name}
                    </span>
                    {entry.isSelf && (
                      <span className="text-[10px] font-extrabold text-emerald-300 shrink-0">
                        (我)
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-300 truncate">
                    {entry.stationTitle}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono-num shrink-0">
                <div
                  className={`text-sm font-extrabold ${
                    isTop1 ? 'text-amber-300' : 'text-sky-300'
                  }`}
                >
                  {category === 'stars'
                    ? `★ ${entry.stars}`
                    : category === 'endless'
                      ? `${entry.endlessStops} 站`
                      : `${entry.bestCombo} 连消`}
                </div>
                <div className="text-[10px] text-slate-400">
                  {category === 'stars'
                    ? `${entry.unlockedLevel}/${TOTAL_LEVELS}关`
                    : category === 'endless'
                      ? `${entry.endlessDelivered} 人`
                      : `★ ${entry.stars}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
