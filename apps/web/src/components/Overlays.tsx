import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Compass,
  Crown,
  FastForward,
  Gift,
  Lock,
  Play,
  RotateCcw,
  ShoppingBag,
  Snowflake,
  Star,
  Ticket,
  TrainFront,
  Trophy,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DESTINATIONS, PROFESSIONS } from '../data/destinations';
import { getTodayDateKey } from '../data/dailyChallenge';
import { STATION_NAMES_120, TOTAL_LEVELS } from '../data/levels';
import { ZONE_META, getLevelTag } from '../data/zones';
import { AdRewardContext, DestinationId, LevelConfig, Passenger, SaveData } from '../types/game';
import {
  DestinationPixelIcon,
  OverheadDestinationBadge,
  PassengerPixelAvatar,
  ProfessionRoleBadge,
} from './PixelSprites';
import { computeAchievementMedals } from './AchievementsView';

/* ==================== TITLE MENU (METRO WECHAT MINIGAME HOME) ==================== */
interface TitleMenuProps {
  save: SaveData;
  onStartContinue: () => void;
  onOpenLevelSelect: () => void;
  onStartEndless: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: (initialTab?: 'medals' | 'codex') => void;
  onOpenDailyTasks: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  save,
  onStartContinue,
  onOpenLevelSelect,
  onStartEndless,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenDailyTasks,
  onOpenShop,
  onToggleMute,
}) => {
  const [imgError, setImgError] = useState(false);

  const nextLevel = Math.min(TOTAL_LEVELS, save.unlockedLevel);
  const medals = computeAchievementMedals(save);
  const unlockedMedals = medals.filter((m) => m.tier !== 'locked').length;
  const totalStars = Object.values(save.stars).reduce((sum, s) => sum + s, 0);
  const bestCombo = Math.max(save.campaignBestCombo ?? 0, save.endlessBestCombo ?? 0);

  const todayKey = getTodayDateKey();
  const taskRaw = save.dailyTask;
  const isTodayTask = taskRaw?.taskDate === todayKey;
  const task1Done = isTodayTask && Boolean(taskRaw?.checkedInToday);
  const task2Done = isTodayTask && ((taskRaw?.deliveredToday ?? 0) >= 40 || Boolean(taskRaw?.deliver40Claimed));
  const task3Done =
    isTodayTask && ((taskRaw?.endlessClearsToday ?? 0) >= 20 || Boolean(taskRaw?.endless20Claimed));
  const allCompletedToday =
    (isTodayTask && Boolean(taskRaw?.allCompletedToday)) || (task1Done && task2Done && task3Done);
  const tasksDoneCount = [task1Done, task2Done, task3Done].filter(Boolean).length;

  return (
    <div className="relative flex flex-col h-full w-full bg-gradient-to-b from-[#2A3359] via-[#222947] to-[#1A1F36] text-[#F4EFE6] px-3.5 py-3 justify-between overflow-y-auto">
      {/* Top Resource Strip + Top-Right Audio Control */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2 py-1 bg-[#19203A] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-amber-300 font-mono-num">
            <Ticket className="w-3.5 h-3.5 text-amber-400" />
            <span>{save.tickets}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 bg-[#19203A] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-sky-200 font-mono-num">
            <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span>{totalStars}/{TOTAL_LEVELS * 3}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 bg-[#19203A] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-emerald-300 font-mono-num">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            <span>{unlockedMedals}/{medals.length}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="pixel-btn px-2 py-1 bg-[#252D46] hover:bg-[#313B5C] text-slate-100 rounded-xs text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0"
          aria-label={save.muted ? '开启声音' : '静音'}
          title={save.muted ? '开启声音' : '关闭声音'}
        >
          {save.muted ? (
            <VolumeX className="w-3.5 h-3.5 text-rose-300" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
          )}
          <span>{save.muted ? '静音' : '声音'}</span>
        </button>
      </div>

      {/* Retro Metro Station Signboard Title Plaque */}
      <div className="mt-1.5 flex flex-col items-center shrink-0">
        <div className="relative w-full max-w-[330px] bg-[#1F2C56] border-[3px] border-[#14161c] shadow-[0_4px_0_#14161c] rounded-xs px-4 py-2 text-center">
          <span className="absolute top-1 left-1 w-2 h-2 bg-amber-300" aria-hidden="true" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-amber-300" aria-hidden="true" />
          <span className="absolute bottom-1 left-1 w-2 h-2 bg-amber-300" aria-hidden="true" />
          <span className="absolute bottom-1 right-1 w-2 h-2 bg-amber-300" aria-hidden="true" />

          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-white drop-shadow-[0_2px_0_#14161c]">
            下一站，别挤了！
          </h1>
        </div>
        <div className="-mt-1.5 z-10 px-3 py-0.5 bg-[#D93B34] border-2 border-[#14161c] rounded-xs text-[11px] font-extrabold text-white shadow-[0_2px_0_#14161c] whitespace-nowrap">
          同站三人凑齐，叮！地铁发车一趟
        </div>
      </div>

      {/* Framed Retro Pixel Metro Station Scene */}
      <div className="my-2 w-full rounded-xs overflow-hidden border-[3px] border-[#14161c] shadow-[0_4px_0_#14161c] bg-[#192038] relative shrink-0 aspect-[4/3]">
        {!imgError ? (
          <img
            src="/src/assets/images/title_metro_station_pixel_1796042506333.jpg"
            alt="复古像素风城市地铁站台与蓝黄列车"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#232D4B] to-[#161C30] p-4">
            <TrainFront className="w-12 h-12 text-amber-400 mb-2" />
            <span className="text-xs font-bold text-slate-300">复古城市地铁调度站</span>
          </div>
        )}

        <div className="absolute top-2 left-2 px-2 py-1 bg-[#14192B]/90 border border-[#14161c] rounded-xs text-[10.5px] font-extrabold text-slate-100 font-mono-num">
          地铁进度 {save.unlockedLevel}/{TOTAL_LEVELS} 关
        </div>

        <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-[#0D111D]/95 via-[#0D111D]/65 to-transparent flex items-center justify-between text-[10.5px] font-bold text-slate-100 font-mono-num">
          <span>最高 {bestCombo} 连消</span>
          <span>末班车 {save.endlessBestStops} 站 · {save.endlessBestDelivered} 人</span>
        </div>
      </div>

      {/* Primary Game Action Buttons Group */}
      <div className="flex flex-col gap-2 shrink-0">
        <button
          type="button"
          onClick={onStartContinue}
          className="pixel-btn w-full min-h-[46px] bg-[#57B947] hover:bg-[#65C954] text-white font-extrabold text-base rounded-xs flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>继续关卡 · 第 {nextLevel} 关</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="pixel-btn min-h-[42px] bg-[#2B3558] hover:bg-[#36426B] text-white font-bold text-xs rounded-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <TrainFront className="w-4 h-4 text-amber-300" />
            <span>地铁站</span>
          </button>

          <button
            type="button"
            onClick={onStartEndless}
            className="pixel-btn min-h-[42px] bg-[#2563EB] hover:bg-[#3B82F6] text-white font-bold text-xs rounded-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>末班车</span>
          </button>
        </div>
      </div>

      {/* Secondary Bottom Row (Today's Tasks, Shop, Rank, Achievements) */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenDailyTasks}
          className={`relative pixel-btn min-h-[46px] text-white rounded-xs flex flex-col items-center justify-center gap-0.5 p-1 whitespace-nowrap ${
            !allCompletedToday ? 'bg-[#E11D48] hover:bg-[#F43F5E]' : 'bg-[#0D9488] hover:bg-[#14B8A6]'
          }`}
        >
          {!allCompletedToday && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-300 border border-[#14161c]" />
          )}
          <Gift className="w-4 h-4 text-amber-200" />
          <span className="text-[10px] font-extrabold font-mono-num">
            {allCompletedToday ? '任务✓' : `今日任务 ${tasksDoneCount}/3`}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          className="pixel-btn min-h-[46px] bg-[#EA580C] hover:bg-[#F97316] text-white rounded-xs flex flex-col items-center justify-center gap-0.5 p-1 whitespace-nowrap"
        >
          <ShoppingBag className="w-4 h-4 text-amber-100" />
          <span className="text-[10px] font-extrabold">商店</span>
        </button>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="pixel-btn min-h-[46px] bg-[#D97706] hover:bg-[#F59E0B] text-white rounded-xs flex flex-col items-center justify-center gap-0.5 p-1 whitespace-nowrap"
        >
          <Crown className="w-4 h-4 text-amber-100" />
          <span className="text-[10px] font-extrabold">排行</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenAchievements('medals')}
          className="pixel-btn min-h-[46px] bg-[#7C3AED] hover:bg-[#8B5CF6] text-white rounded-xs flex flex-col items-center justify-center gap-0.5 p-1 whitespace-nowrap"
        >
          <Award className="w-4 h-4 text-amber-200" />
          <span className="text-[10px] font-extrabold">成就</span>
        </button>
      </div>
    </div>
  );
};

/* ==================== SEAMLESS 6-ZONE METRO TRACK LEVEL SELECT (1–120) ==================== */
interface LevelSelectProps {
  levels: LevelConfig[];
  save: SaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}




/** Continuous pixel-crisp metro railway SVG helpers */
interface RailLayerProps {
  d: string;
  active?: boolean;
  activeColor?: string;
}

const MetroRailStroke: React.FC<RailLayerProps> = ({
  d,
  active = false,
  activeColor = '#34D399',
}) => (
  <>
    {/* Dark railbed casing */}
    <path
      d={d}
      fill="none"
      stroke="#14161c"
      strokeWidth={18}
      strokeLinejoin="round"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
    {/* Ballast base */}
    <path
      d={d}
      fill="none"
      stroke={active ? '#1E3A5F' : '#262E42'}
      strokeWidth={13}
      strokeLinejoin="round"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
    {/* Wooden sleepers */}
    <path
      d={d}
      fill="none"
      stroke={active ? '#854D0E' : '#5C4636'}
      strokeWidth={11}
      strokeDasharray="3 7"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
    {/* Outer twin steel rail edge */}
    <path
      d={d}
      fill="none"
      stroke={active ? activeColor : '#94A3B8'}
      strokeWidth={7}
      strokeLinejoin="round"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
    {/* Inner dark trough separating the two parallel steel rails */}
    <path
      d={d}
      fill="none"
      stroke="#1E2538"
      strokeWidth={3}
      strokeLinejoin="round"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  </>
);

const ROW_HEIGHT = 96;
const NODE_CENTER_Y = 28;
const COL_X = [50, 150, 250] as const;

function getZoneNodePoint(indexInZone: number): { x: number; y: number } {
  const row = Math.floor(indexInZone / 3);
  const posInRow = indexInZone % 3;
  const isRtl = row % 2 === 1;
  const col = isRtl ? 2 - posInRow : posInRow;
  return {
    x: COL_X[col],
    y: NODE_CENTER_Y + row * ROW_HEIGHT,
  };
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  levels,
  save,
  onSelectLevel,
  onBack,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const zoneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const nodeRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const jumpToZone = (zoneIdx: number) => {
    zoneRefs.current[zoneIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToUnlocked = () => {
    const targetId = Math.min(TOTAL_LEVELS, save.unlockedLevel);
    nodeRefs.current[targetId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const renderNode = (lvl: LevelConfig) => {
    const unlocked = lvl.id <= save.unlockedLevel;
    const isCurrent = lvl.id === Math.min(TOTAL_LEVELS, save.unlockedLevel);
    const earnedStars = save.stars[lvl.id] ?? 0;
    const tag = getLevelTag(lvl.id);
    const isBoss = lvl.id % 10 === 0;

    return (
      <div
        key={lvl.id}
        ref={(el) => {
          nodeRefs.current[lvl.id] = el;
        }}
        className="relative z-10 flex flex-col items-center pt-1"
      >
        <div className="relative">
          <span
            className={`absolute -top-2 -right-2.5 z-20 px-1 py-[1px] text-[8.5px] font-extrabold border-2 border-[#14161c] rounded-xs shadow-xs ${tag.colorClass}`}
          >
            {tag.label}
          </span>

          <button
            type="button"
            disabled={!unlocked}
            onClick={() => onSelectLevel(lvl.id)}
            className={`pixel-btn w-12 h-12 rounded-xs flex items-center justify-center text-base font-extrabold font-mono-num ${
              !unlocked
                ? 'bg-[#3B4252] text-slate-400'
                : isBoss
                  ? 'bg-[#7C4DFF] text-white hover:bg-[#8E64FF]'
                  : 'bg-[#57B947] text-white hover:bg-[#65C954]'
            } ${isCurrent ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#14161c]' : ''}`}
            aria-label={`第 ${lvl.id} 关 ${STATION_NAMES_120[lvl.id] ?? ''}`}
          >
            {unlocked ? lvl.id : <Lock className="w-4 h-4" />}
          </button>
        </div>

        <span className="mt-1 px-1.5 py-[1px] rounded-xs bg-[#1C222E]/95 text-[9.5px] font-extrabold text-white whitespace-nowrap border border-[#14161c]">
          {STATION_NAMES_120[lvl.id] ?? `第${lvl.id}站`}
        </span>

        <div className="flex items-center gap-0.5 mt-0.5">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-3 h-3 ${
                s <= earnedStars
                  ? 'text-amber-400 fill-amber-400 drop-shadow-[0_1px_0_#14161c]'
                  : 'text-slate-700 fill-slate-700/80'
              }`}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full w-full bg-pixel-grass text-[#F4EFE6] overflow-hidden">
      {/* Top Dark Header */}
      <div className="px-3 py-2 bg-[#232A42] border-b-2 border-[#14161c] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="pixel-btn px-2.5 py-1 rounded-xs bg-[#D9463E] hover:bg-[#EA544C] text-white text-xs font-extrabold flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <h2 className="text-sm font-extrabold text-amber-300">全城轨交路线（1–{TOTAL_LEVELS}）</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={jumpToUnlocked}
            className="pixel-btn px-2 py-1 rounded-xs bg-[#2563EB] text-white text-[10px] font-extrabold flex items-center gap-1"
            title="定位到当前进度"
          >
            <Compass className="w-3 h-3" />
            <span>第{Math.min(TOTAL_LEVELS, save.unlockedLevel)}关</span>
          </button>
          <div className="flex items-center gap-1 text-xs font-mono-num font-bold text-amber-300">
            <Ticket className="w-3.5 h-3.5" />
            <span>{save.tickets}</span>
          </div>
        </div>
      </div>

      {/* Interactive Visual 6-Zone Metro Topology Map */}
      <div className="px-2.5 py-2 bg-[#161C2E] border-b-[3px] border-[#14161c] shrink-0">
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-300 mb-1.5 px-0.5">
          <span>六大片区轨交总览（点击站点定位线路）</span>
          <span className="text-amber-300 font-mono-num">
            当前 {Math.min(6, Math.floor((Math.min(TOTAL_LEVELS, save.unlockedLevel) - 1) / 20) + 1)}号线
          </span>
        </div>

        <div className="relative bg-[#1E253B] border-2 border-[#14161c] rounded-xs px-1.5 py-2">
          {/* Serpentine 2-row Chapter Track SVG: 1->2->3 (row0) -> 4->5->6 (row1 RTL) */}
          <svg
            viewBox="0 0 360 88"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {[
              { d: 'M 60 24 L 180 24', unlocked: save.unlockedLevel >= 21, color: ZONE_META[0].lineHex },
              { d: 'M 180 24 L 300 24', unlocked: save.unlockedLevel >= 41, color: ZONE_META[1].lineHex },
              { d: 'M 300 24 L 300 64', unlocked: save.unlockedLevel >= 61, color: ZONE_META[2].lineHex },
              { d: 'M 300 64 L 180 64', unlocked: save.unlockedLevel >= 81, color: ZONE_META[3].lineHex },
              { d: 'M 180 64 L 60 64', unlocked: save.unlockedLevel >= 101, color: ZONE_META[4].lineHex },
            ].map((seg, i) => (
              <g key={i}>
                <path
                  d={seg.d}
                  fill="none"
                  stroke="#14161c"
                  strokeWidth={8}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={seg.d}
                  fill="none"
                  stroke={seg.unlocked ? seg.color : '#3B455E'}
                  strokeWidth={4}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={seg.d}
                  fill="none"
                  stroke="#14161c"
                  strokeWidth={1.5}
                  strokeDasharray="3 5"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </svg>

          {/* Top Row: 1号线 -> 2号线 -> 3号线; Bottom Row (RTL): 6号线 <- 5号线 <- 4号线 */}
          <div className="relative z-10 grid grid-cols-3 gap-y-2 gap-x-1.5">
            {[ZONE_META[0], ZONE_META[1], ZONE_META[2], ZONE_META[5], ZONE_META[4], ZONE_META[3]].map(
              (z) => {
                const idx = z.zoneId - 1;
                const unlockedInZone = save.unlockedLevel >= z.startId;
                const currentZoneIdx = Math.min(
                  5,
                  Math.floor((Math.min(TOTAL_LEVELS, save.unlockedLevel) - 1) / 20)
                );
                const isCurrentZone = idx === currentZoneIdx;
                let zCleared = 0;
                for (let id = z.startId; id < z.startId + 20; id++) {
                  if ((save.stars[id] ?? 0) > 0) zCleared++;
                }

                return (
                  <button
                    key={z.zoneId}
                    type="button"
                    onClick={() => jumpToZone(idx)}
                    className={`relative flex items-center justify-between gap-1 px-2 py-1.5 rounded-xs border-2 border-[#14161c] text-left transition-transform active:translate-y-[1px] ${
                      isCurrentZone
                        ? 'bg-[#2C3960] ring-2 ring-amber-300'
                        : unlockedInZone
                          ? 'bg-[#252E4A] hover:bg-[#313D61]'
                          : 'bg-[#191F30] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-[#14161c] shrink-0"
                        style={{ backgroundColor: unlockedInZone ? z.lineHex : '#475569' }}
                      />
                      <span className="text-[10px] font-extrabold text-white whitespace-nowrap">
                        {z.lineCode}
                      </span>
                    </div>
                    <span className="text-[9px] font-mono-num font-bold text-slate-300 whitespace-nowrap">
                      {isCurrentZone ? '列车' : `${zCleared}/20`}
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Seamless Continuous Winding Metro Track Map */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-2.5 py-3">
        {ZONE_META.map((zone, zoneIdx) => {
          const zoneLevels = levels.slice(zoneIdx * 20, zoneIdx * 20 + 20);
          const clearedCount = zoneLevels.filter((l) => (save.stars[l.id] ?? 0) > 0).length;
          const totalStars = zoneLevels.reduce((acc, l) => acc + (save.stars[l.id] ?? 0), 0);

          const rows: Array<{
            items: LevelConfig[];
            isLastRow: boolean;
          }> = [
            { items: zoneLevels.slice(0, 3), isLastRow: false },
            { items: [...zoneLevels.slice(3, 6)].reverse(), isLastRow: false },
            { items: zoneLevels.slice(6, 9), isLastRow: false },
            { items: [...zoneLevels.slice(9, 12)].reverse(), isLastRow: false },
            { items: zoneLevels.slice(12, 15), isLastRow: false },
            { items: [...zoneLevels.slice(15, 18)].reverse(), isLastRow: false },
            { items: zoneLevels.slice(18, 20), isLastRow: true },
          ];

          const hasNextZone = zoneIdx < ZONE_META.length - 1;
          const totalZoneHeight = 7 * ROW_HEIGHT; // 672px exact

          // Build exact connected SVG segments for every single station pair i -> i+1
          const segments: Array<{ d: string; active: boolean; key: string }> = [];
          for (let i = 0; i < 19; i++) {
            const p1 = getZoneNodePoint(i);
            const p2 = getZoneNodePoint(i + 1);
            const levelId = zone.startId + i;
            segments.push({
              key: `seg-${levelId}`,
              d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
              active: levelId < save.unlockedLevel,
            });
          }
          if (hasNextZone) {
            const lastPt = getZoneNodePoint(19); // Level 20/40/60/80/100 at (150, 604)
            segments.push({
              key: `seg-exit-${zone.zoneId}`,
              d: `M ${lastPt.x} ${lastPt.y} L ${lastPt.x} ${totalZoneHeight}`,
              active: zone.startId + 19 < save.unlockedLevel,
            });
          }

          return (
            <div
              key={zone.zoneId}
              ref={(el) => {
                zoneRefs.current[zoneIdx] = el;
              }}
              className="relative"
            >
              {/* Zone Header + Seamless Inter-Zone Track Connector (84px for Zones 2-6) */}
              <div
                className={
                  zoneIdx > 0
                    ? 'relative h-[84px] flex flex-col justify-start'
                    : 'relative mb-2'
                }
              >
                {zoneIdx > 0 && (
                  <svg
                    viewBox="0 0 300 84"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none z-0"
                    aria-hidden="true"
                  >
                    <MetroRailStroke
                      d="M 150 0 L 150 62 L 50 62 L 50 84"
                      active={zone.startId - 1 < save.unlockedLevel}
                      activeColor={zone.lineHex}
                    />
                  </svg>
                )}

                {/* Zone Station Banner Plaque */}
                <div className="relative z-10 pixel-box-sm bg-[#252C44] px-2.5 py-2 rounded-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded-xs font-extrabold text-[10px] border border-[#14161c] shrink-0 ${zone.accentBg}`}
                    >
                      {zone.lineCode}
                    </span>
                    <span className="text-xs font-extrabold text-amber-300 truncate">{zone.title}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-200 font-mono-num whitespace-nowrap shrink-0">
                    {zone.subtitle} · {clearedCount}/20 · ★{totalStars}
                  </div>
                </div>
              </div>

              {/* 7-Row Exact SVG Continuous Metro Railway Grid */}
              <div className="relative" style={{ height: `${totalZoneHeight}px` }}>
                <svg
                  viewBox={`0 0 300 ${totalZoneHeight}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-0"
                  aria-hidden="true"
                >
                  {segments.map((seg) => (
                    <MetroRailStroke
                      key={seg.key}
                      d={seg.d}
                      active={seg.active}
                      activeColor={zone.lineHex}
                    />
                  ))}
                </svg>

                {rows.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    className="relative z-10 grid grid-cols-3 items-start"
                    style={{ height: `${ROW_HEIGHT}px` }}
                  >
                    {row.items.map((lvl) => (
                      <div key={lvl.id} className="flex justify-center">
                        {renderNode(lvl)}
                      </div>
                    ))}

                    {row.isLastRow && (
                      <div className="flex items-center justify-center pt-3">
                        <span className="px-1.5 py-0.5 rounded-xs bg-[#1E2538]/90 border border-[#14161c] text-[9px] font-bold text-amber-200 whitespace-nowrap">
                          {hasNextZone ? `↓ 换乘${zone.zoneId + 1}号线` : '★ 全线终点'}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== NEW MECHANIC INTRO CARD ==================== */
export interface MechanicIntroData {
  badge: string;
  badgeTone: 'helper' | 'hazard';
  title: string;
  previewKind:
    | 'timer_autoclear'
    | 'courier'
    | 'student_backpack'
    | 'vip'
    | 'nurse'
    | 'pupil_pair'
    | 'cutter'
    | 'hogger'
    | 'umbrella'
    | 'detour'
    | 'skip_stop'
    | 'sprint_bonus'
    | 'peak_surge'
    | 'frozen_ticket'
    | 'troublemakers'
    | 'rain_detour';
  bullets: string[];
}

export const MechanicIntroModal: React.FC<{
  data: MechanicIntroData;
  onConfirm: () => void;
}> = ({ data, onConfirm }) => {
  return (
    <div className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
      <div className="pixel-box w-full max-w-[330px] bg-[#F5ECD8] text-slate-900 rounded-xs overflow-hidden">
        <div className="bg-[#232A42] px-4 py-2 border-b-[3px] border-[#14161c] text-center">
          <span
            className={`text-xs font-extrabold tracking-wide ${
              data.badgeTone === 'helper' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {data.badge}
          </span>
        </div>

        <div className="p-4">
          <h3 className="text-xl font-extrabold text-center text-slate-900 mb-3">
            {data.title}
          </h3>

          {/* Visual Illustration Box */}
          <div className="bg-[#A3B1C2] border-2 border-[#14161c] rounded-xs p-3 mb-3 flex items-center justify-center gap-3">
            {data.previewKind === 'timer_autoclear' && (
              <>
                <div className="px-2.5 py-1.5 bg-[#252C44] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-amber-300 font-mono-num">
                  ⏱ 105s
                </div>
                <span className="text-base font-extrabold text-white">+</span>
                <div className="px-2.5 py-1.5 bg-emerald-400 border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-slate-950">
                  余≤6人自动上车
                </div>
              </>
            )}

            {data.previewKind === 'courier' && (
              <>
                <div className="flex flex-col items-center">
                  <PassengerPixelAvatar
                    passenger={{ id: 'i1', destination: 'park', profession: 'courier', role: 'normal' }}
                    size={42}
                  />
                  <span className="text-[10px] font-bold text-slate-900 mt-1">同列连上</span>
                </div>
                <span className="text-lg font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-amber-300 border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-slate-950">
                  +5 票根 · +2秒
                </div>
              </>
            )}

            {data.previewKind === 'student_backpack' && (
              <>
                <div className="flex flex-col items-center">
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'istud',
                      destination: 'campus',
                      profession: 'student',
                      role: 'normal',
                      seatCost: 2,
                    }}
                    size={42}
                  />
                  <ProfessionRoleBadge profession="student" seatCost={2} />
                </div>
                <span className="text-lg font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-sky-200 border-2 border-[#14161c] rounded-xs text-[11px] font-extrabold text-slate-950 text-center leading-tight">
                  <div>大背包占 2 个座位</div>
                  <div className="text-blue-700 mt-0.5">仍算 1 名同站乘客</div>
                </div>
              </>
            )}

            {data.previewKind === 'pupil_pair' && (
              <>
                <div className="flex items-center gap-1">
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'ipup1',
                      destination: 'campus',
                      profession: 'pupil',
                      role: 'normal',
                      pairId: 'demo',
                    }}
                    size={36}
                  />
                  <span className="text-xs font-extrabold text-amber-900 bg-yellow-300 px-1 rounded-xs border border-[#14161c]">
                    🤝
                  </span>
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'ipup2',
                      destination: 'campus',
                      profession: 'pupil',
                      role: 'normal',
                      pairId: 'demo',
                    }}
                    size={36}
                  />
                </div>
                <span className="text-lg font-extrabold text-white">→</span>
                <div className="px-2 py-1.5 bg-yellow-300 border-2 border-[#14161c] rounded-xs text-[11px] font-extrabold text-slate-950 text-center leading-tight">
                  <div>手拉手一起上车</div>
                  <div className="text-amber-900 mt-0.5">需车厢余 ≥ 2 座</div>
                </div>
              </>
            )}

            {data.previewKind === 'nurse' && (
              <>
                <div className="flex flex-col items-center">
                  <PassengerPixelAvatar
                    passenger={{ id: 'i2', destination: 'beach', profession: 'nurse', role: 'normal' }}
                    size={42}
                  />
                  <span className="text-[10px] font-bold text-slate-900 mt-1">在车护士</span>
                </div>
                <span className="text-lg font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-teal-300 border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-slate-950 text-center">
                  +10秒 · +1 爱心加座
                </div>
              </>
            )}

            {(data.previewKind === 'cutter' || data.previewKind === 'troublemakers') && (
              <>
                <div className="flex flex-col items-center">
                  <PassengerPixelAvatar
                    passenger={{ id: 'i3', destination: 'park', profession: 'commuter', role: 'cutter' }}
                    size={40}
                  />
                  <span className="text-[10px] font-extrabold text-rose-700 mt-1">插队者(喊话)</span>
                </div>
                {data.previewKind === 'troublemakers' && (
                  <div className="flex flex-col items-center">
                    <PassengerPixelAvatar
                      passenger={{ id: 'i4', destination: null, profession: 'commuter', role: 'hogger' }}
                      size={40}
                    />
                    <span className="text-[10px] font-extrabold text-slate-900 mt-1">赖座者(请下车)</span>
                  </div>
                )}
              </>
            )}

            {data.previewKind === 'hogger' && (
              <>
                <div className="flex flex-col items-center">
                  <OverheadDestinationBadge
                    passenger={{ id: 'ih1', destination: null, profession: 'commuter', role: 'hogger' }}
                  />
                  <PassengerPixelAvatar
                    passenger={{ id: 'ih1', destination: null, profession: 'commuter', role: 'hogger' }}
                    size={40}
                  />
                </div>
                <span className="text-lg font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-[#D98218] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-white">
                  用【请下车】清出
                </div>
              </>
            )}

            {(data.previewKind === 'umbrella' || data.previewKind === 'rain_detour') && (
              <>
                <div className="flex flex-col items-center">
                  <OverheadDestinationBadge
                    passenger={{
                      id: 'i5',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                      umbrellaHidden: true,
                    }}
                    compact
                  />
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'i5',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                      umbrellaHidden: true,
                    }}
                    size={40}
                  />
                </div>
                <span className="text-sm font-extrabold text-white">走到队首 →</span>
                <div className="flex flex-col items-center">
                  <OverheadDestinationBadge
                    passenger={{
                      id: 'i6',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                    }}
                    compact
                  />
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'i6',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                    }}
                    size={40}
                  />
                </div>
              </>
            )}

            {data.previewKind === 'detour' && (
              <div className="flex items-center gap-2 text-xs font-extrabold">
                <span className="px-2 py-1 bg-rose-600 text-white border-2 border-[#14161c] rounded-xs line-through">
                  公园
                </span>
                <span className="text-white text-base">→</span>
                <span className="px-2 py-1 bg-amber-300 text-slate-950 border-2 border-[#14161c] rounded-xs">
                  新增 科技园
                </span>
              </div>
            )}

            {data.previewKind === 'vip' && (
              <>
                <div className="flex flex-col items-center">
                  <OverheadDestinationBadge
                    passenger={{
                      id: 'ivip',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                      isVip: true,
                    }}
                    compact
                  />
                  <PassengerPixelAvatar
                    passenger={{
                      id: 'ivip',
                      destination: 'campus',
                      profession: 'commuter',
                      role: 'normal',
                      isVip: true,
                    }}
                    size={42}
                  />
                  <ProfessionRoleBadge profession="commuter" isVip />
                </div>
                <span className="text-base font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-amber-300 border-2 border-[#14161c] rounded-xs text-[11px] font-extrabold text-slate-950 text-center leading-tight">
                  <div>随机触发 5%→100%</div>
                  <div className="text-rose-700 mt-0.5">上车锁站 · 必接！</div>
                </div>
              </>
            )}

            {data.previewKind === 'skip_stop' && (
              <>
                <div className="px-2 py-1 bg-indigo-900 text-indigo-100 border-2 border-[#14161c] rounded-xs flex items-center gap-1 text-xs font-extrabold">
                  <FastForward className="w-4 h-4 text-amber-300" />
                  <span>暂跳站</span>
                </div>
                <span className="text-base font-extrabold text-white">→</span>
                <div className="px-2 py-1 bg-emerald-400 text-slate-950 border-2 border-[#14161c] rounded-xs text-xs font-extrabold">
                  区间后开放下车
                </div>
              </>
            )}

            {data.previewKind === 'sprint_bonus' && (
              <>
                <div className="px-2.5 py-1.5 bg-rose-600 text-white border-2 border-[#14161c] rounded-xs text-xs font-extrabold font-mono-num">
                  30s 极限
                </div>
                <span className="text-base font-extrabold text-white">→</span>
                <div className="px-2.5 py-1.5 bg-emerald-400 text-slate-950 border-2 border-[#14161c] rounded-xs text-xs font-extrabold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>消+2s / 连+3s</span>
                </div>
              </>
            )}

            {data.previewKind === 'peak_surge' && (
              <>
                <div className="px-2.5 py-1.5 bg-[#1D2842] text-sky-200 border-2 border-[#14161c] rounded-xs text-xs font-extrabold flex items-center gap-1">
                  <Users className="w-4 h-4 text-sky-300" />
                  <span>站外潮汐波次</span>
                </div>
                <span className="text-base font-extrabold text-white">→</span>
                <div className="px-2 py-1.5 bg-amber-300 text-slate-950 border-2 border-[#14161c] rounded-xs text-xs font-extrabold">
                  分批补入队尾
                </div>
              </>
            )}

            {data.previewKind === 'frozen_ticket' && (
              <>
                <div className="px-2 py-1 bg-cyan-300 text-slate-950 border-2 border-[#14161c] rounded-xs text-xs font-extrabold flex items-center gap-1">
                  <Snowflake className="w-4 h-4" />
                  <span>❄ 冻2</span>
                </div>
                <span className="text-sm font-extrabold text-white">旁列上车 →</span>
                <div className="px-2 py-1 bg-emerald-400 text-slate-950 border-2 border-[#14161c] rounded-xs text-xs font-extrabold">
                  破冰解锁
                </div>
              </>
            )}
          </div>

          <ul className="space-y-1.5 text-xs font-medium text-slate-800 mb-4">
            {data.bullets.map((line, i) => (
              <li key={i} className="flex items-start gap-1.5 leading-snug">
                <span className="text-amber-600 font-extrabold mt-0.5">●</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={onConfirm}
            className="pixel-btn w-full min-h-[46px] bg-[#57B947] hover:bg-[#65C954] text-white font-extrabold text-base rounded-xs"
          >
            知道了，开始！
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== PAUSE MODAL ==================== */
interface PauseModalProps {
  levelTitle: string;
  onResume: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelTitle,
  onResume,
  onRetry,
  onExit,
}) => (
  <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-5">
    <div className="pixel-box w-full max-w-xs bg-[#F5ECD8] text-slate-900 rounded-xs overflow-hidden">
      <div className="bg-[#232A42] text-amber-300 py-2.5 text-center border-b-[3px] border-[#14161c] font-extrabold text-base">
        调度暂停
      </div>
      <div className="p-5 text-center">
        <p className="text-xs font-bold text-slate-600">{levelTitle}</p>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn w-full min-h-[44px] bg-[#57B947] text-white font-extrabold text-sm rounded-xs"
          >
            继续发车
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="pixel-btn w-full min-h-[44px] bg-[#3B82F6] text-white font-bold text-sm rounded-xs"
          >
            重新开始本关
          </button>
          <button
            type="button"
            onClick={onExit}
            className="pixel-btn w-full min-h-[42px] bg-[#CBD5E1] text-slate-900 font-bold text-sm rounded-xs"
          >
            返回主菜单
          </button>
        </div>
      </div>
    </div>
  </div>
);

/* ==================== VICTORY MODAL ==================== */
interface VictoryModalProps {
  level: LevelConfig;
  stars: number;
  delivered: number;
  timeLeft: number | null;
  ticketsEarned: number;
  alreadyDoubled: boolean;
  hasNextLevel: boolean;
  onWatchDoubleAd: () => void;
  onNextLevel: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  level,
  stars,
  delivered,
  timeLeft,
  ticketsEarned,
  alreadyDoubled,
  hasNextLevel,
  onWatchDoubleAd,
  onNextLevel,
  onRetry,
  onExit,
}) => (
  <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
    <div className="pixel-box w-full max-w-xs bg-[#F5ECD8] text-slate-900 rounded-xs overflow-hidden">
      <div className="bg-[#232A42] py-2.5 text-center border-b-[3px] border-[#14161c] font-extrabold text-base text-emerald-400">
        调度完成！
      </div>

      <div className="p-5 text-center">
        <div className="flex justify-center gap-2 mb-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-8 h-8 ${
                s <= stars
                  ? 'text-amber-400 fill-amber-400 drop-shadow-[0_2px_0_#14161c]'
                  : 'text-slate-300 fill-slate-300'
              }`}
            />
          ))}
        </div>

        <p className="text-xs font-bold text-slate-600">{level.name}</p>

        <div className="mt-3 bg-[#EAE0CA] border-2 border-[#14161c] rounded-xs p-3 space-y-1.5 text-xs font-mono-num">
          <div className="flex justify-between">
            <span className="text-slate-600 font-bold">安全送达</span>
            <span className="font-extrabold text-slate-900">{delivered} 人</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 font-bold">剩余时间</span>
            <span className="font-extrabold text-slate-900">
              {timeLeft === null ? '教学不限时' : `${timeLeft} 秒`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 font-bold">获得票根</span>
            <span className="font-extrabold text-amber-700">+{ticketsEarned}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {level.allowSimulatedAd && !alreadyDoubled && (
            <button
              type="button"
              onClick={onWatchDoubleAd}
              className="pixel-btn w-full min-h-[44px] bg-[#2563EB] hover:bg-[#3B82F6] text-white font-extrabold text-xs rounded-xs flex items-center justify-center gap-1.5"
            >
              <Tv className="w-4 h-4" />
              <span>看模拟广告 · 票根翻倍 (+{ticketsEarned})</span>
            </button>
          )}

          {hasNextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="pixel-btn w-full min-h-[46px] bg-[#57B947] hover:bg-[#65C954] text-white font-extrabold text-sm rounded-xs"
            >
              前往下一关
            </button>
          ) : (
            <button
              type="button"
              onClick={onExit}
              className="pixel-btn w-full min-h-[46px] bg-[#57B947] hover:bg-[#65C954] text-white font-extrabold text-sm rounded-xs"
            >
              全部 {TOTAL_LEVELS} 关已通关！返回选关
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="pixel-btn min-h-[40px] bg-[#CBD5E1] text-slate-900 text-xs font-bold rounded-xs"
            >
              重玩本关
            </button>
            <button
              type="button"
              onClick={onExit}
              className="pixel-btn min-h-[40px] bg-[#64748B] text-white text-xs font-bold rounded-xs"
            >
              回选关
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* ==================== DIAGNOSTIC FAIL MODAL ==================== */
interface FailModalProps {
  isEndless: boolean;
  vipFailed?: boolean;
  reason: string;
  delivered: number;
  maxCombo: number;
  stopsCleared?: number;
  seatsSnapshot: Passenger[];
  allowAdRevive: boolean;
  reviveUsed: boolean;
  onWatchReviveAd: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export const FailModal: React.FC<FailModalProps> = ({
  isEndless,
  vipFailed = false,
  reason,
  delivered,
  maxCombo,
  stopsCleared,
  seatsSnapshot,
  allowAdRevive,
  reviveUsed,
  onWatchReviveAd,
  onRetry,
  onExit,
}) => (
  <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
    <div className="pixel-box w-full max-w-[330px] bg-[#F5ECD8] text-slate-900 rounded-xs overflow-hidden">
      <div className="bg-hazard-stripes py-2 px-3 border-b-[3px] border-[#14161c] flex items-center justify-center">
        <span className="px-3 py-0.5 bg-[#14161c] text-white text-base font-extrabold tracking-wide rounded-xs">
          {vipFailed ? '重要人物未上车！' : isEndless ? '末班车收班！' : '车厢挤爆了！'}
        </span>
      </div>

      <div className="p-4 text-center">
        {vipFailed && (
          <div className="mb-3 px-3 py-2 bg-amber-300 border-2 border-[#14161c] rounded-xs shadow-[0_2px_0_#14161c] text-left">
            <div className="text-[10px] font-extrabold text-amber-900 uppercase">
              ★ 重要人物现场语音
            </div>
            <div className="text-sm font-extrabold text-rose-700 mt-0.5 animate-pulse">
              「我还没有上车！」
            </div>
          </div>
        )}

        {seatsSnapshot.length > 0 && (
          <div className="mb-3 p-2 bg-[#B8C4D4] border-2 border-[#14161c] rounded-xs">
            <div className="flex items-center justify-center gap-1.5">
              {seatsSnapshot.slice(0, 6).map((p, idx) => (
                <div
                  key={`${p.id}-${idx}`}
                  className="relative flex flex-col items-center bg-[#DCE8F5] border border-[#14161c] px-1 py-1 rounded-xs"
                >
                  <OverheadDestinationBadge passenger={p} compact />
                  <PassengerPixelAvatar passenger={p} size={26} />
                  <span className="absolute inset-0 flex items-center justify-center text-rose-600 font-extrabold text-xl drop-shadow-[0_1px_0_#FFF] pointer-events-none">
                    ✕
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs font-bold text-slate-700 leading-relaxed">{reason}</p>

        <div className="mt-2.5 bg-[#EAE0CA] border-2 border-[#14161c] rounded-xs px-3 py-2 flex items-center justify-around text-xs font-mono-num">
          <span>
            送达 <strong className="text-slate-950">{delivered}</strong> 人
          </span>
          {isEndless && (
            <>
              <span>
                完成 <strong className="text-slate-950">{stopsCleared ?? 0}</strong> 站
              </span>
              <span>
                最佳 <strong className="text-emerald-700">{maxCombo}</strong> 连消
              </span>
            </>
          )}
        </div>

        <div className="mt-3.5 flex flex-col gap-2">
          {allowAdRevive && !reviveUsed && (
            <button
              type="button"
              onClick={onWatchReviveAd}
              className="pixel-btn w-full min-h-[46px] bg-[#57B947] hover:bg-[#65C954] text-white font-extrabold text-sm rounded-xs flex items-center justify-center gap-1.5"
            >
              <Tv className="w-4 h-4" />
              <span>看模拟广告 · 加开一趟车 (+15s并清出1座)</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="pixel-btn min-h-[42px] bg-[#CBD5E1] hover:bg-[#DCE4EE] text-slate-900 font-extrabold text-xs rounded-xs flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重新开始</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="pixel-btn min-h-[42px] bg-[#475569] hover:bg-[#58687F] text-white font-extrabold text-xs rounded-xs"
            >
              回选关
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* ==================== SIMULATED IAA REWARDED AD MODAL ==================== */
interface SimulatedAdModalProps {
  context: AdRewardContext;
  onCancel: () => void;
}

export const SimulatedAdModal: React.FC<SimulatedAdModalProps> = ({ context, onCancel }) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const ready = countdown <= 0;

  return (
    <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="pixel-box w-full max-w-xs bg-[#181C24] p-5 rounded-xs text-center text-[#F4EFE6]">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span>模拟激励广告位</span>
          <span className="font-mono-num text-amber-300">
            {ready ? '奖励已就绪' : `剩余 ${countdown} 秒`}
          </span>
        </div>

        <div className="p-4 bg-[#252C38] border-2 border-[#14161c] rounded-xs mb-4">
          <Award className="w-10 h-10 text-amber-400 mx-auto mb-2" />
          <div className="text-sm font-extrabold text-white">文明乘车 · 礼让出行</div>
          <p className="text-[11px] text-slate-300 mt-1">
            {context.kind === 'revive'
              ? '观看完毕可获得：停靠时间 +15秒，并请出 1 名占位乘客！'
              : context.kind === 'double_checkin'
                ? `观看完毕可获得：签到额外票根奖励（+${context.baseTickets ?? 30} 票根）！`
                : `观看完毕可获得：本关结算票根翻倍（+${context.baseTickets ?? 0}）！`}
          </p>
          <div className="mt-3 h-2 w-full bg-[#14161c] rounded-xs overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-700"
              style={{ width: `${((3 - countdown) / 3) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!ready}
            onClick={context.onComplete}
            className="pixel-btn w-full min-h-[44px] bg-[#57B947] text-white font-extrabold text-sm rounded-xs"
          >
            {ready ? '领取奖励并继续' : `请稍候 (${countdown}s)`}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-slate-400 hover:text-slate-200 py-1.5"
          >
            放弃奖励并返回
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== DESKTOP SIDE REFERENCE PANEL ==================== */
interface DesktopSidePanelProps {
  save: SaveData;
  activeStops?: DestinationId[];
}

export const DesktopSidePanel: React.FC<DesktopSidePanelProps> = ({ save, activeStops }) => {
  const destList = Object.values(DESTINATIONS);

  return (
    <aside className="hidden lg:flex flex-col w-[320px] gap-4 shrink-0 text-[#F4EFE6]">
      <div className="pixel-box bg-[#232B45] p-4 rounded-xs">
        <h2 className="text-base font-extrabold text-amber-300">调度员手册 · 120关版</h2>
        <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
          点击黄色方框站位的列首乘客上车；凑齐 3 名同站乘客后下车并推进轨道进度。第 76 关起进入 30 秒极速冲刺：每次下车 +2秒、连消 +3秒！
        </p>
        <div className="mt-3 pt-3 border-t border-slate-600/80 flex items-center justify-between text-xs font-mono-num text-slate-200">
          <span>累计票根：{save.tickets}</span>
          <span>已解锁：{save.unlockedLevel}/{TOTAL_LEVELS}</span>
        </div>
      </div>

      <div className="pixel-box bg-[#232B45] p-4 rounded-xs">
        <h3 className="text-xs font-extrabold text-slate-100 mb-2.5">
          站点双编码图鉴（形状 + 色彩）
        </h3>
        <div className="grid grid-cols-1 gap-1.5">
          {destList.map((d) => {
            const onRoute = activeStops ? activeStops.includes(d.id) : true;
            return (
              <div
                key={d.id}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xs bg-[#1A2036] border border-[#14161c] ${
                  onRoute ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-7 h-7 flex items-center justify-center rounded-sm border-2 border-[#14161c] ring-1 ring-inset ring-white/40 ${d.bgClass}`}
                  >
                    <DestinationPixelIcon destination={d.id} size={16} />
                  </span>
                  <span className="text-xs font-bold">{d.name}</span>
                </div>
                <span className="text-[11px] text-slate-400">{d.shapeLabel}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pixel-box bg-[#232B45] p-4 rounded-xs space-y-2">
        <h3 className="text-xs font-extrabold text-slate-100">分阶段玩法与随机 VIP</h3>
        <div className="text-[11px] text-slate-200 space-y-1.5 leading-snug">
          <div>
            <span className="font-bold text-amber-300">{PROFESSIONS.courier.name} / {PROFESSIONS.nurse.name} / 传说职业</span>
            <span className="mx-1 text-slate-500">·</span>
            <span>11关快递、14关背包学生(占2座)、21关护士、26关小学生(手拉手)，更有督察与孕妇乘员支援！</span>
          </div>
          <div>
            <span className="font-bold text-amber-300">★ VIP 随机触发（第 16 关起）</span>
            <span className="mx-1 text-slate-500">·</span>
            <span>基础 5% 概率；超过 5 关未触发升至 50%；超过 10 关未触发下关 100% 必出！</span>
          </div>
          <div>
            <span className="font-bold text-sky-300">跳站 / 潮汐 / 冻结</span>
            <span className="mx-1 text-slate-500">·</span>
            <span>第 61 关快车跳站，第 81 关高峰潮汐分波补员，第 101 关冻结车票需旁列解冻。</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
