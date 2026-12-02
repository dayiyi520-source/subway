import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, BookOpen, Lock, Snowflake, Star, Trophy, Zap } from 'lucide-react';
import { TOTAL_LEVELS } from '../data/levels';
import {
  CODEX_ENTRIES,
  codexRequirement,
  isCodexCollected,
  RARITY_META,
  ZONE_MEDAL_SPECS,
} from '../data/achievements';
import { CodexRarity, CodexRoleKey, Passenger, SaveData } from '../types/game';
import { PassengerPixelAvatar, ProfessionRoleBadge } from './PixelSprites';

export type MedalTier = 'locked' | 'silver' | 'gold';

export interface AchievementMedal {
  id: string;
  title: string;
  difficultyLabel: string;
  requirementText: string;
  progressText: string;
  tier: MedalTier;
  accentHex: string;
}



export function computeAchievementMedals(save: SaveData): AchievementMedal[] {
  const zoneMedals: AchievementMedal[] = ZONE_MEDAL_SPECS.map((spec) => {
    let clearedCount = 0;
    let zoneStars = 0;
    const totalInZone = spec.endId - spec.startId + 1;
    const maxStars = totalInZone * 3;

    for (let id = spec.startId; id <= spec.endId; id++) {
      const s = save.stars[id] ?? 0;
      if (s > 0 || id < save.unlockedLevel) {
        clearedCount += 1;
      }
      zoneStars += s;
    }

    const bossCleared =
      (save.stars[spec.endId] ?? 0) > 0 || save.unlockedLevel > spec.endId;
    const tier: MedalTier =
      zoneStars >= maxStars ? 'gold' : bossCleared ? 'silver' : 'locked';

    return {
      id: spec.id,
      title: spec.title,
      difficultyLabel: spec.difficultyLabel,
      requirementText:
        tier === 'gold'
          ? '本片区全 60★ 完美调度'
          : tier === 'silver'
            ? `已通关第 ${spec.endId} 关 · 集齐 ${maxStars}★ 升金章`
            : `通关第 ${spec.endId} 关解锁银章`,
      progressText: `${clearedCount}/${totalInZone} 关 · ★${zoneStars}/${maxStars}`,
      tier,
      accentHex: spec.accentHex,
    };
  });

  const overallBestCombo = Math.max(
    save.campaignBestCombo ?? 0,
    save.endlessBestCombo ?? 0
  );
  const comboTier: MedalTier =
    overallBestCombo >= 8 ? 'gold' : overallBestCombo >= 5 ? 'silver' : 'locked';

  const endlessTier: MedalTier =
    save.endlessBestStops >= 12
      ? 'gold'
      : save.endlessBestStops >= 5
        ? 'silver'
        : 'locked';

  return [
    ...zoneMedals,
    {
      id: 'combo_master',
      title: '黄金连消章',
      difficultyLabel: '全模式连击挑战',
      requirementText:
        comboTier === 'gold'
          ? '已达成 8 连消调度大师'
          : comboTier === 'silver'
            ? '再冲 8 连消升级金章'
            : '单局达成 5 连消解锁银章',
      progressText: `最高 ${overallBestCombo} / 目标 ${comboTier === 'silver' ? 8 : 5}`,
      tier: comboTier,
      accentHex: '#F59E0B',
    },
    {
      id: 'endless_guardian',
      title: '末班守夜章',
      difficultyLabel: '无尽环线耐力挑战',
      requirementText:
        endlessTier === 'gold'
          ? '无尽环线守护 12 站以上'
          : endlessTier === 'silver'
            ? '完成 12 站即可升级金章'
            : '无尽模式完成 5 站解锁银章',
      progressText: `最佳 ${save.endlessBestStops} / 目标 ${endlessTier === 'silver' ? 12 : 5} 站`,
      tier: endlessTier,
      accentHex: '#60A5FA',
    },
  ];
}






export const PixelMedalIcon: React.FC<{ tier: MedalTier; accentHex: string }> = ({
  tier,
  accentHex,
}) => {
  const bodyColor =
    tier === 'gold' ? '#FBBF24' : tier === 'silver' ? '#CBD5E1' : '#334155';
  const rimColor =
    tier === 'gold' ? '#B45309' : tier === 'silver' ? '#64748B' : '#1E293B';
  const coreColor =
    tier === 'gold' ? '#FEF08A' : tier === 'silver' ? accentHex : '#475569';
  const ribbonLeft = tier === 'locked' ? '#334155' : '#DC2626';
  const ribbonRight = tier === 'locked' ? '#475569' : '#2563EB';

  return (
    <svg
      width={38}
      height={38}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Top Ribbon */}
      <rect x="4" y="1" width="3" height="4" fill={ribbonLeft} />
      <rect x="9" y="1" width="3" height="4" fill={ribbonRight} />
      <rect x="6" y="2" width="4" height="3" fill="#14161c" />
      <rect x="7" y="1" width="2" height="4" fill="#F8FAFC" />
      {/* Medal Outer Rim */}
      <rect x="4" y="5" width="8" height="10" fill="#14161c" />
      <rect x="3" y="6" width="10" height="8" fill="#14161c" />
      <rect x="4" y="6" width="8" height="8" fill={rimColor} />
      <rect x="5" y="7" width="6" height="6" fill={bodyColor} />
      {/* Inner Emblem */}
      <rect x="7" y="8" width="2" height="4" fill={coreColor} />
      <rect x="6" y="9" width="4" height="2" fill={coreColor} />
    </svg>
  );
};

interface AchievementsViewProps {
  save: SaveData;
  initialTab?: 'medals' | 'codex';
  onBack: () => void;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  save,
  initialTab = 'medals',
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'medals' | 'codex'>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'all' | CodexRarity>('all');

  const medals = useMemo(() => computeAchievementMedals(save), [save]);
  const unlockedMedalsCount = medals.filter((m) => m.tier !== 'locked').length;
  const goldMedalsCount = medals.filter((m) => m.tier === 'gold').length;

  const totalStars = useMemo(
    () => Object.values(save.stars).reduce((sum, s) => sum + s, 0),
    [save.stars]
  );

  const overallBestCombo = Math.max(
    save.campaignBestCombo ?? 0,
    save.endlessBestCombo ?? 0
  );

  const collectedCodexCount = useMemo(
    () =>
      CODEX_ENTRIES.filter((entry) => isCodexCollected(entry.rarity, save.codexStats?.[entry.key] ?? 0)).length,
    [save.codexStats]
  );

  const filteredCodex = useMemo(
    () =>
      rarityFilter === 'all'
        ? CODEX_ENTRIES
        : CODEX_ENTRIES.filter((entry) => entry.rarity === rarityFilter),
    [rarityFilter]
  );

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
            调度成就 · 荣誉与图鉴
          </h2>
        </div>
        <div className="flex items-center gap-1 text-xs font-extrabold text-amber-300 font-mono-num whitespace-nowrap shrink-0">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{totalStars}/{TOTAL_LEVELS * 3}</span>
        </div>
      </header>

      {/* Core Records Summary Strip */}
      <section className="px-3 pt-3 pb-2 bg-[#1A2036] border-b border-[#14161c] shrink-0">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#232B45] border-2 border-[#14161c] rounded-xs px-2 py-2 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-300">
              <Zap className="w-3 h-3 text-amber-300" />
              <span>最高连击</span>
            </div>
            <div className="mt-0.5 text-lg font-extrabold text-amber-300 font-mono-num leading-tight">
              {overallBestCombo} 连消
            </div>
            <div className="mt-0.5 text-[9.5px] text-slate-400 font-mono-num truncate">
              主线 {save.campaignBestCombo ?? 0} · 无尽 {save.endlessBestCombo ?? 0}
            </div>
          </div>

          <div className="bg-[#232B45] border-2 border-[#14161c] rounded-xs px-2 py-2 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-300">
              <Award className="w-3 h-3 text-emerald-300" />
              <span>难度勋章</span>
            </div>
            <div className="mt-0.5 text-lg font-extrabold text-emerald-300 font-mono-num leading-tight">
              {unlockedMedalsCount}/{medals.length}
            </div>
            <div className="mt-0.5 text-[9.5px] text-slate-400 font-mono-num truncate">
              金章 {goldMedalsCount} · 银章 {unlockedMedalsCount - goldMedalsCount}
            </div>
          </div>

          <div className="bg-[#232B45] border-2 border-[#14161c] rounded-xs px-2 py-2 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-300">
              <BookOpen className="w-3 h-3 text-sky-300" />
              <span>职业图鉴</span>
            </div>
            <div className="mt-0.5 text-lg font-extrabold text-sky-300 font-mono-num leading-tight">
              {collectedCodexCount}/{CODEX_ENTRIES.length}
            </div>
            <div className="mt-0.5 text-[9.5px] text-slate-400 font-mono-num truncate">
              送达 {save.totalDelivered ?? 0} 人
            </div>
          </div>
        </div>

        {/* Segmented Control */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 p-1 bg-[#141826] border-2 border-[#14161c] rounded-xs">
          <button
            type="button"
            onClick={() => setActiveTab('medals')}
            className={`min-h-[38px] rounded-xs text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'medals'
                ? 'bg-[#2563EB] text-white border border-[#14161c]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            <span>难度勋章墙 ({unlockedMedalsCount}/{medals.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('codex')}
            className={`min-h-[38px] rounded-xs text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'codex'
                ? 'bg-[#2563EB] text-white border border-[#14161c]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-300" />
            <span>特殊职业图鉴 ({collectedCodexCount}/{CODEX_ENTRIES.length})</span>
          </button>
        </div>
      </section>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {activeTab === 'medals' ? (
          <div className="grid grid-cols-1 gap-2.5 pb-4">
            {medals.map((medal) => {
              const isGold = medal.tier === 'gold';
              const isSilver = medal.tier === 'silver';
              const isLocked = medal.tier === 'locked';

              return (
                <div
                  key={medal.id}
                  className={`flex items-center gap-3 p-2.5 rounded-xs border-2 border-[#14161c] shadow-[0_2px_0_#14161c] ${
                    isGold
                      ? 'bg-[#2D271E]'
                      : isSilver
                        ? 'bg-[#252E47]'
                        : 'bg-[#1F2538]/90'
                  }`}
                >
                  <div className="relative flex items-center justify-center w-12 h-12 rounded-xs bg-[#161B2A] border border-[#14161c] shrink-0">
                    <PixelMedalIcon tier={medal.tier} accentHex={medal.accentHex} />
                    {isLocked && (
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute bottom-1 right-1" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-extrabold truncate ${
                          isGold
                            ? 'text-amber-300'
                            : isSilver
                              ? 'text-slate-100'
                              : 'text-slate-400'
                        }`}
                      >
                        {medal.title}
                      </span>
                      <span
                        className={`text-[10.5px] font-extrabold font-mono-num whitespace-nowrap shrink-0 ${
                          isGold
                            ? 'text-amber-300'
                            : isSilver
                              ? 'text-emerald-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {isGold ? '金章已达成' : isSilver ? '银章已获' : '未获得'}
                      </span>
                    </div>

                    <div className="mt-0.5 text-[11px] text-slate-300 truncate">
                      {medal.difficultyLabel}
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] font-mono-num">
                      <span className="text-slate-400 truncate">{medal.requirementText}</span>
                      <span
                        className={`font-bold shrink-0 ${
                          isLocked ? 'text-slate-400' : 'text-sky-300'
                        }`}
                      >
                        {medal.progressText}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5 pb-4">
            {/* Rarity Filter Strip (20 Entries: 3 传说 + 5 稀有 + 12 普通) */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'all', label: '全部 20', activeCls: 'bg-[#2563EB] text-white' },
                  { id: 'legendary', label: '传说 3', activeCls: 'bg-amber-300 text-slate-950' },
                  { id: 'rare', label: '稀有 5', activeCls: 'bg-violet-400 text-white' },
                  { id: 'common', label: '普通 12', activeCls: 'bg-emerald-400 text-slate-950' },
                ] as const
              ).map((tab) => {
                const isActive = rarityFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRarityFilter(tab.id)}
                    className={`min-h-[32px] px-1.5 rounded-xs border-2 border-[#14161c] text-[10.5px] font-extrabold whitespace-nowrap transition-colors ${
                      isActive
                        ? tab.activeCls
                        : 'bg-[#232B45] text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {filteredCodex.map((entry) => {
              const count = save.codexStats?.[entry.key] ?? 0;
              const collected = isCodexCollected(entry.rarity, count);
              const needed = codexRequirement(entry.rarity);
              const rarityStyle = RARITY_META[entry.rarity];

              return (
                <div
                  key={entry.key}
                  className="flex items-start gap-3 p-2.5 rounded-xs border-2 border-[#14161c] shadow-[0_2px_0_#14161c]"
                  style={{ backgroundColor: collected ? rarityStyle.cardBgHex : '#1D2336' }}
                >
                  {/* Pixel Character Portrait Box */}
                  <div className="relative flex flex-col items-center justify-center w-16 h-16 rounded-xs bg-[#171D2E] border border-[#14161c] shrink-0 py-1 gap-0.5">
                    <div className={collected ? '' : 'opacity-45 grayscale'}>
                      <PassengerPixelAvatar passenger={entry.samplePassenger} size={36} />
                    </div>
                    {entry.badgeType === 'profession' && (
                      <div className="scale-90">
                        <ProfessionRoleBadge
                          profession={entry.samplePassenger.profession}
                          isVip={entry.samplePassenger.isVip}
                          role={entry.samplePassenger.role}
                          seatCost={entry.samplePassenger.seatCost}
                        />
                      </div>
                    )}
                    {entry.badgeType === 'cutter' && (
                      <span className="mt-0.5 text-[8.5px] font-extrabold text-rose-300">
                        插队
                      </span>
                    )}
                    {entry.badgeType === 'umbrella' && (
                      <span className="mt-0.5 text-[8.5px] font-extrabold text-slate-300">
                        打伞 ?
                      </span>
                    )}
                    {entry.badgeType === 'frozen' && (
                      <span className="mt-0.5 inline-flex items-center gap-0.5 text-[8.5px] font-extrabold text-cyan-300">
                        <Snowflake className="w-2.5 h-2.5" />
                        <span>冻票</span>
                      </span>
                    )}
                    {entry.badgeType === 'flavor' && (
                      <span className="mt-0.5 text-[8.5px] font-extrabold text-emerald-300 whitespace-nowrap">
                        {entry.flavorTag ?? '普通'}
                      </span>
                    )}
                  </div>

                  {/* Codex Metadata & Mechanics */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="px-1 py-[1px] rounded-xs border border-[#14161c] text-[9px] font-extrabold shrink-0"
                style={{ backgroundColor: rarityStyle.chipHex, color: rarityStyle.textHex }}
                        >
                          {rarityStyle.label}
                        </span>
                        <span className="text-sm font-extrabold text-[#F4EFE6] truncate">
                          {entry.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10.5px] font-extrabold font-mono-num whitespace-nowrap shrink-0 ${
                          collected ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {collected ? `已收录 · ${count} 次` : `待收录 ${count}/${needed}`}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-amber-300/90">
                      <span className="whitespace-nowrap">{entry.rankLabel}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300 truncate">{entry.unlockHint}</span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-200 leading-relaxed">
                      {entry.mechanicDesc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
