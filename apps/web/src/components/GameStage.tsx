import React from 'react';
import {
  ArrowUpDown,
  Clock,
  Lightbulb,
  Megaphone,
  Pause,
  Ticket,
  UserMinus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DESTINATIONS } from '../data/destinations';
import {
  DestinationId,
  DetourRule,
  HintRecommendation,
  MatchTimeBonus,
  Passenger,
  PropCounts,
  PropType,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
} from '../types/game';
import {
  OverheadDestinationBadge,
  PassengerPixelAvatar,
  PixelSubwayView,
  ProfessionRoleBadge,
} from './PixelSprites';
import { RouteProgressBar } from './RouteProgressBar';

interface GameStageProps {
  title: string;
  subtitle?: string;
  routeName: string;
  routeStops: DestinationId[];
  activeStopIndex: number;
  delivered: number;
  targetDelivered: number | null;
  waveDelivered?: number;
  waveTarget?: number;
  endlessWave?: number;
  comboCount: number;
  timeLeft: number | null;
  tickets: number;
  muted: boolean;
  seats: Passenger[];
  maxSeats: number;
  lanes: Passenger[][];
  propsLeft: PropCounts;
  activePropMode: 'swap' | 'remove' | null;
  swapFirstPick: { laneIdx: number; posIdx: number } | null;
  doorOpen: boolean;
  alightingDest: DestinationId | null;
  alightingCount: number;
  bannerFeedback: { text: string; tone: 'emerald' | 'amber' | 'teal' | 'rose' } | null;
  tutorialTip?: string;
  detourRule?: DetourRule;
  detourTriggered: boolean;
  hintResult: HintRecommendation | null;
  hasCourier: boolean;
  hasNurse: boolean;
  nurseBufferUsed: boolean;
  sameLaneStreak: number;
  lastBoardedLane: number | null;
  troublemakersFrozenSteps: number;
  autoBoardingActive?: boolean;
  vipWaitingCount?: number;
  trainPhase?: 'arriving' | 'docked' | 'departing';
  surgePool?: Passenger[];
  skippedStops?: DestinationId[];
  matchTimeBonus?: MatchTimeBonus;
  trainModel?: TrainModelId;
  equippedDecorations?: Partial<Record<TrainDecorSlot, TrainDecorId>>;
  onToggleMute: () => void;
  onPause: () => void;
  onBoardFromLane: (laneIdx: number) => void;
  onSelectForSwap: (laneIdx: number, posIdx: number) => void;
  onSelectSeatToRemove: (seatIdx: number) => void;
  onActivateProp: (prop: Exclude<PropType, 'pause'>) => void;
  onCancelPropMode: () => void;
}

export const GameStage: React.FC<GameStageProps> = ({
  title,
  routeName,
  routeStops,
  activeStopIndex,
  delivered,
  targetDelivered,
  waveDelivered,
  waveTarget,
  endlessWave,
  comboCount,
  timeLeft,
  tickets,
  muted,
  seats,
  maxSeats,
  lanes,
  propsLeft,
  activePropMode,
  swapFirstPick,
  doorOpen,
  alightingDest,
  alightingCount,
  bannerFeedback,
  tutorialTip,
  detourRule,
  detourTriggered,
  hintResult,
  hasCourier,
  hasNurse,
  nurseBufferUsed,
  sameLaneStreak,
  lastBoardedLane,
  troublemakersFrozenSteps,
  autoBoardingActive = false,
  vipWaitingCount = 0,
  trainPhase = 'docked',
  surgePool = [],
  skippedStops = [],
  matchTimeBonus,
  trainModel,
  equippedDecorations,
  onToggleMute,
  onPause,
  onBoardFromLane,
  onSelectForSwap,
  onSelectSeatToRemove,
  onActivateProp,
  onCancelPropMode,
}) => {
  const currentStop = routeStops[activeStopIndex] ?? routeStops[0];
  const isUrgentTime = timeLeft !== null && timeLeft <= 12;
  const isRainy =
    Boolean(detourRule) ||
    lanes.some((col) => col.some((p) => p.umbrellaHidden)) ||
    (endlessWave !== undefined && endlessWave >= 4);
  const skippedSet = new Set(skippedStops);
  const hasAnyTroublemakerOnPlatform = lanes.some((l) =>
    l.some((p) => p.role === 'cutter' || p.role === 'hogger')
  );
  const totalWaitingCount =
    lanes.reduce((sum, col) => sum + col.length, 0) + surgePool.length;

  // Segmented green pixel bar (10 blocks)
  const totalGoal = targetDelivered !== null ? targetDelivered : Math.max(1, waveTarget ?? 12);
  const currentProg = targetDelivered !== null ? delivered : waveDelivered ?? 0;
  const filledSegments = Math.min(10, Math.round((currentProg / totalGoal) * 10));

  // Map hint lane sequence to step numbers for each lane head
  const laneHintSteps = new Map<number, number[]>();
  if (hintResult?.type === 'board' && hintResult.laneIndices) {
    hintResult.laneIndices.forEach((laneIdx, stepIdx) => {
      const existing = laneHintSteps.get(laneIdx) ?? [];
      existing.push(stepIdx + 1);
      laneHintSteps.set(laneIdx, existing);
    });
  }

  return (
    <div className="relative flex flex-col h-full w-full bg-[#1C2338] text-[#F4EFE6] select-none overflow-hidden">
      {/* Subtle Rain Streaks Overlay on Rainy Night Levels */}
      {isRainy && <div className="absolute inset-0 rain-overlay pointer-events-none z-30 opacity-60" />}

      {/* LAYER 1: TWO-ROW PIXEL TOP HUD */}
      <header className="px-2.5 pt-2 pb-1.5 bg-[#1B2136] border-b-2 border-[#111524] shrink-0 space-y-1.5 z-10">
        {/* Row 1: Pause + Level Title Plaque + Timer */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onPause}
              className="pixel-btn h-8 px-2.5 flex items-center gap-1 rounded-xs bg-[#2B3350] text-white hover:bg-[#374266] text-xs font-extrabold shrink-0"
              aria-label="暂停游戏"
            >
              <Pause className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>暂停</span>
            </button>

            <div className="flex-1 min-w-0 px-2.5 h-8 flex items-center bg-[#252D46] border-2 border-[#111524] rounded-xs">
              <span className="text-xs font-extrabold text-amber-300 truncate">{title}</span>
              {comboCount >= 2 && (
                <span className="ml-auto pl-1.5 text-[11px] font-extrabold text-emerald-400 shrink-0 font-mono-num">
                  连消×{comboCount}
                </span>
              )}
            </div>
          </div>

          <div
            className={`h-8 px-2.5 flex items-center gap-1 rounded-xs border-2 border-[#111524] font-mono-num text-xs font-extrabold shrink-0 ${
              timeLeft === null
                ? 'bg-[#252D46] text-slate-300'
                : isUrgentTime
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-[#252D46] text-amber-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{timeLeft === null ? '不限时' : `${timeLeft}s`}</span>
          </div>
        </div>

        {/* Row 2: Segmented Delivery Bar + Tickets + Audio Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0 h-8 px-2.5 flex items-center justify-between gap-2 bg-[#252D46] border-2 border-[#111524] rounded-xs">
            <span className="text-[11px] font-bold text-slate-200 font-mono-num whitespace-nowrap">
              已送达 {delivered}
              {targetDelivered !== null ? `/${targetDelivered}` : '人'}
            </span>
            {/* 10-block Segmented Pixel Progress Meter */}
            <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={`w-2 h-3 border border-[#111524] ${
                    i < filledSegments ? 'bg-emerald-400' : 'bg-[#141826]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="h-8 px-2.5 flex items-center gap-1 bg-[#252D46] border-2 border-[#111524] rounded-xs font-mono-num text-xs font-extrabold text-amber-300">
              <Ticket className="w-3.5 h-3.5 shrink-0" />
              <span>{tickets}</span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="pixel-btn w-8 h-8 flex items-center justify-center rounded-xs bg-[#2563EB] text-white hover:bg-[#3B82F6]"
              aria-label={muted ? '开启音效' : '关闭音效'}
              title={muted ? '开启音效' : '关闭音效'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* LAYER 2: ROUTE PROGRESS BAR */}
      <RouteProgressBar
        routeName={routeName}
        routeStops={routeStops}
        activeStopIndex={activeStopIndex}
        delivered={delivered}
        targetDelivered={targetDelivered}
        waveDelivered={waveDelivered}
        waveTarget={waveTarget}
        lanes={lanes}
        seats={seats}
        surgePool={surgePool}
        skippedStops={skippedStops}
        hasCourier={hasCourier}
        hasNurse={hasNurse}
        nurseBufferUsed={nurseBufferUsed}
        sameLaneStreak={sameLaneStreak}
        lastBoardedLane={lastBoardedLane}
        detourRule={detourRule}
        detourTriggered={detourTriggered}
        matchTimeBonus={matchTimeBonus}
      />

      {/* LAYER 3: SIDE-VIEW SUBWAY TRAIN & PLATFORM */}
      <section className="shrink-0 relative z-10">
        <PixelSubwayView
          routeName={routeName}
          currentStopName={DESTINATIONS[currentStop]?.shortName ?? '地铁'}
          seats={seats}
          maxSeats={maxSeats}
          waitingCount={totalWaitingCount}
          doorOpen={doorOpen}
          alightingDest={alightingDest}
          alightingCount={alightingCount}
          removeMode={activePropMode === 'remove'}
          recommendedRemoveSeat={
            hintResult?.type === 'remove' ? hintResult.seatIndex : undefined
          }
          isRainy={isRainy}
          trainPhase={trainPhase}
          trainModel={trainModel}
          equippedDecorations={equippedDecorations}
          onSeatClick={onSelectSeatToRemove}
        />
      </section>

      {/* LAYER 4: PLATFORM QUEUE ZONE */}
      <section className="flex-1 min-h-0 px-2.5 py-2 bg-platform-pavement flex flex-col justify-between overflow-y-auto relative z-10">
        {/* Contextual Banner / Hint / Tutorial Line */}
        {(activePropMode || bannerFeedback || hintResult || tutorialTip || troublemakersFrozenSteps > 0 || autoBoardingActive || vipWaitingCount > 0) && (
          <div className="mb-1.5 space-y-1 shrink-0">
            {autoBoardingActive && (
              <div className="px-2.5 py-1 rounded-xs bg-emerald-400 text-slate-950 border-2 border-[#14161c] text-[11px] font-extrabold text-center animate-pulse">
                车内+站台仅剩 ≤6 人且可清空 · 自动有序上车中...
              </div>
            )}
            {activePropMode && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xs bg-amber-400 text-slate-950 border-2 border-[#14161c] text-xs font-extrabold">
                <span>
                  {activePropMode === 'swap'
                    ? swapFirstPick
                      ? '挤一挤：请点击第二名候车乘客完成换位'
                      : '挤一挤：请点击第一名要交换的候车乘客'
                    : '请下车：点击车厢内任意乘客将其请下车'}
                </span>
                <button
                  type="button"
                  onClick={onCancelPropMode}
                  className="px-2 py-0.5 bg-[#14161c] text-white rounded-xs text-[10px] shrink-0"
                >
                  取消
                </button>
              </div>
            )}

            {bannerFeedback && (
              <div
                className={`px-2.5 py-1 rounded-xs border-2 border-[#14161c] text-[11px] font-extrabold text-center shadow-[0_2px_0_#14161c] ${
                  bannerFeedback.tone === 'emerald'
                    ? 'bg-emerald-400 text-slate-950'
                    : bannerFeedback.tone === 'teal'
                      ? 'bg-teal-300 text-slate-950'
                      : bannerFeedback.tone === 'rose'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-300 text-slate-950'
                }`}
              >
                {bannerFeedback.text}
              </div>
            )}

            {!bannerFeedback && hintResult && (
              <div className="px-2.5 py-1 rounded-xs bg-amber-300 text-slate-950 border-2 border-[#14161c] text-[11px] font-bold flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>{hintResult.message}</span>
              </div>
            )}

            {!bannerFeedback && !hintResult && tutorialTip && (
              <div className="px-2.5 py-1 rounded-xs bg-[#232A3D]/95 text-slate-100 border border-[#14161c] text-[11px] leading-snug">
                {tutorialTip}
              </div>
            )}

            {troublemakersFrozenSteps > 0 && (
              <div className="text-center text-[10px] font-extrabold text-sky-300">
                司机喊话生效中：插队者已冻结（剩余 {troublemakersFrozenSteps} 步）
              </div>
            )}

            {vipWaitingCount > 0 && !autoBoardingActive && (
              <div className="text-center text-[10px] font-extrabold text-amber-300">
                ★ 重要人物正在候车（必须接上车，否则发车失败）
              </div>
            )}
          </div>
        )}

        {/* Queue Lanes with Vertical Dashed Dividers & Yellow Front Standing Brackets */}
        <div
          className={`grid flex-1 items-stretch ${
            lanes.length === 2
              ? 'grid-cols-2 max-w-[260px] mx-auto w-full'
              : lanes.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-4'
          }`}
        >
          {lanes.map((lane, laneIdx) => {
            const visiblePassengers = lane.slice(0, 4);
            const stepsForLane = laneHintSteps.get(laneIdx);

            return (
              <div
                key={laneIdx}
                className={`flex flex-col items-center justify-between px-1 py-1 ${
                  laneIdx < lanes.length - 1 ? 'border-r-2 border-dashed border-slate-500/45' : ''
                }`}
              >
                <div className="w-full flex flex-col items-center gap-1">
                  {/* Hint Sequence Pill */}
                  {stepsForLane && (
                    <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 text-[10px] font-extrabold rounded-xs border border-[#14161c]">
                      荐第 {stepsForLane.join(',')} 步
                    </span>
                  )}

                  {visiblePassengers.length === 0 ? (
                    <div className="w-full h-16 mt-2 flex items-center justify-center border border-dashed border-slate-400/40 rounded-xs text-[10px] text-slate-400">
                      空列
                    </div>
                  ) : (
                    visiblePassengers.map((passenger, posIdx) => {
                      const isFront = posIdx === 0;
                      const isFrozen = (passenger.frozenClicksLeft ?? 0) > 0;
                      const isSkippedStop =
                        !passenger.umbrellaHidden &&
                        passenger.destination !== null &&
                        skippedSet.has(passenger.destination);
                      const isSwapSelected =
                        swapFirstPick?.laneIdx === laneIdx &&
                        swapFirstPick?.posIdx === posIdx;
                      const canClick =
                        activePropMode === 'swap' ||
                        (activePropMode === null && isFront && !isFrozen);

                      const hasPairNext = Boolean(
                        passenger.pairId && visiblePassengers[posIdx + 1]?.pairId === passenger.pairId
                      );

                      return (
                        <React.Fragment key={passenger.id}>
                          <button
                            type="button"
                            disabled={!canClick}
                            onClick={() => {
                              if (activePropMode === 'swap') {
                                onSelectForSwap(laneIdx, posIdx);
                              } else if (isFront && !isFrozen && activePropMode === null) {
                                onBoardFromLane(laneIdx);
                              }
                            }}
                            className={`relative w-full flex flex-col items-center rounded-xs transition-transform ${
                              isFront ? 'py-1 px-1' : 'py-0.5 px-1'
                            } ${
                              isSwapSelected
                                ? 'bg-amber-300/90 text-slate-950 ring-2 ring-white scale-105'
                                : activePropMode === 'swap'
                                  ? 'bg-slate-700/70 hover:bg-slate-600/80 border border-amber-400 cursor-pointer'
                                  : isFrozen
                                    ? 'bg-cyan-950/65 border-2 border-cyan-300/85 opacity-90 cursor-not-allowed'
                                    : isFront
                                      ? 'bg-[#222B45]/95 border-2 border-amber-400 shadow-[0_2px_0_#14161c] cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5'
                                      : 'bg-[#1D2336]/55 border border-[#14161c]/45 opacity-95 cursor-default'
                            } ${passenger.isVip && !isSwapSelected ? 'ring-1 ring-amber-300' : ''} ${
                              passenger.pairId && !isSwapSelected ? 'ring-1 ring-yellow-300/75' : ''
                            } ${
                              stepsForLane && isFront && !isFrozen
                                ? 'ring-2 ring-amber-300 bg-amber-400/25'
                                : ''
                            }`}
                          >
                            {/* Frozen Ticket Lock Tag */}
                            {isFrozen && (
                              <span className="mb-0.5 px-1 bg-cyan-300 text-slate-950 text-[8.5px] font-extrabold rounded-xs border border-[#14161c] z-10 font-mono-num">
                                ❄ 冻{passenger.frozenClicksLeft}
                              </span>
                            )}

                            {/* Skipped Stop Indicator */}
                            {isSkippedStop && !isFrozen && (
                              <span className="mb-0.5 px-1 bg-indigo-900/95 text-indigo-200 text-[8px] font-bold rounded-xs border border-indigo-400 z-10">
                                跳站
                              </span>
                            )}

                            {/* Cutter Countdown Tag */}
                            {passenger.role === 'cutter' && (
                              <span className="mb-0.5 px-1 bg-rose-600 text-white text-[9px] font-bold rounded-xs border border-[#14161c] z-10">
                                {troublemakersFrozenSteps > 0
                                  ? '冻结'
                                  : `插队${passenger.cutterMovesLeft ?? 2}`}
                              </span>
                            )}

                            {/* VIP Shift Countdown Tag */}
                            {passenger.isVip && (
                              <span className="mb-0.5 px-1 bg-amber-300 text-slate-950 text-[8px] font-extrabold rounded-xs border border-[#14161c] z-10 font-mono-num">
                                变站 {passenger.vipShiftSeconds ?? 6}s
                              </span>
                            )}

                            {/* Overhead Destination Token (Icon + Short Station Name) */}
                            <div className="z-10 mb-0.5">
                              <OverheadDestinationBadge passenger={passenger} />
                            </div>

                            {/* Pixel Character Sprite */}
                            <div className="relative z-10">
                              <PassengerPixelAvatar passenger={passenger} size={isFront ? 38 : 32} />
                            </div>

                            {/* Special Profession / Role Badge */}
                            {!passenger.umbrellaHidden &&
                              (passenger.isVip ||
                                passenger.role === 'hogger' ||
                                passenger.profession === 'inspector' ||
                                passenger.profession === 'doctor' ||
                                passenger.profession === 'courier' ||
                                passenger.profession === 'nurse' ||
                                passenger.profession === 'pupil' ||
                                (passenger.profession === 'student' && passenger.seatCost === 2)) && (
                                <div className="relative z-10 mt-0.5">
                                  <ProfessionRoleBadge
                                    profession={passenger.profession}
                                    isVip={passenger.isVip}
                                    role={passenger.role}
                                    seatCost={passenger.seatCost}
                                    umbrellaHidden={passenger.umbrellaHidden}
                                  />
                                </div>
                              )}

                            {/* Front Boarding Indicator */}
                            {isFront && !activePropMode && !isFrozen && (
                              <span className="text-[8.5px] font-extrabold text-amber-300 leading-none mt-0.5 animate-front-bob">
                                ▲ 点此上车
                              </span>
                            )}
                          </button>

                          {hasPairNext && (
                            <div className="px-1.5 py-[1px] -my-0.5 z-20 bg-yellow-300 text-slate-950 border border-[#14161c] rounded-xs text-[8px] font-extrabold leading-none shadow-xs">
                              🤝 手拉手同乘
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                {/* Remaining Count below lane */}
                <div className="mt-1 px-1.5 py-0.5 rounded-xs bg-[#1C222E]/85 border border-[#14161c] font-mono-num text-[10px] font-bold text-slate-200">
                  余 {lane.length}
                </div>
              </div>
            );
          })}
        </div>

        {/* Peak Surge Reserve Strip */}
        {surgePool.length > 0 && (
          <div className="mt-1 px-2 py-0.5 rounded-xs bg-[#1D2842]/95 border border-sky-400/60 text-[10px] font-bold text-sky-200 text-center font-mono-num">
            高峰潮汐 · 站外候车波次剩余 +{surgePool.length} 人（队伍缩短时自动补入队尾）
          </div>
        )}
      </section>

      {/* LAYER 5: VIBRANT PIXEL PROP TOOLBAR */}
      <footer className="px-2.5 py-2 bg-[#1A2033] border-t-[3px] border-[#111524] shrink-0 z-10">
        <div className="grid grid-cols-4 gap-2">
          {/* 挤一挤 (Green) */}
          <button
            type="button"
            disabled={propsLeft.swap <= 0}
            onClick={() => onActivateProp('swap')}
            className={`relative pixel-btn min-h-[50px] flex flex-col items-center justify-center rounded-sm px-1 py-1 text-white ${
              activePropMode === 'swap'
                ? 'bg-[#65D454] ring-2 ring-white text-slate-950'
                : 'bg-[#4DAF3E] hover:bg-[#5BC24A]'
            }`}
          >
            <ArrowUpDown className="w-4 h-4 mb-0.5" />
            <span className="text-[11px] font-extrabold whitespace-nowrap">挤一挤</span>
            {propsLeft.swap > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-white text-[10px] font-mono-num font-extrabold flex items-center justify-center">
                {propsLeft.swap}
              </span>
            )}
          </button>

          {/* 请下车 (Amber) */}
          <button
            type="button"
            disabled={propsLeft.remove <= 0 || seats.length === 0}
            onClick={() => onActivateProp('remove')}
            className={`relative pixel-btn min-h-[50px] flex flex-col items-center justify-center rounded-sm px-1 py-1 text-white ${
              activePropMode === 'remove'
                ? 'bg-[#FBBF24] ring-2 ring-white text-slate-950'
                : 'bg-[#D98218] hover:bg-[#EB9322]'
            }`}
          >
            <UserMinus className="w-4 h-4 mb-0.5" />
            <span className="text-[11px] font-extrabold whitespace-nowrap">请下车</span>
            {propsLeft.remove > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-white text-[10px] font-mono-num font-extrabold flex items-center justify-center">
                {propsLeft.remove}
              </span>
            )}
          </button>

          {/* 司机喊话 (Blue) */}
          <button
            type="button"
            disabled={propsLeft.shout <= 0 || !hasAnyTroublemakerOnPlatform}
            onClick={() => onActivateProp('shout')}
            className="relative pixel-btn min-h-[50px] flex flex-col items-center justify-center rounded-sm px-1 py-1 bg-[#2B78E4] hover:bg-[#3A89F5] text-white"
          >
            <Megaphone className="w-4 h-4 mb-0.5" />
            <span className="text-[11px] font-extrabold whitespace-nowrap">司机喊话</span>
            {propsLeft.shout > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-white text-[10px] font-mono-num font-extrabold flex items-center justify-center">
                {propsLeft.shout}
              </span>
            )}
          </button>

          {/* 提示 (Purple) */}
          <button
            type="button"
            disabled={propsLeft.hint <= 0}
            onClick={() => onActivateProp('hint')}
            className="relative pixel-btn min-h-[50px] flex flex-col items-center justify-center rounded-sm px-1 py-1 bg-[#7C4DFF] hover:bg-[#8E64FF] text-white"
          >
            <Lightbulb className="w-4 h-4 mb-0.5" />
            <span className="text-[11px] font-extrabold whitespace-nowrap">提示</span>
            {propsLeft.hint > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-white text-[10px] font-mono-num font-extrabold flex items-center justify-center">
                {propsLeft.hint >= 50 ? '∞' : propsLeft.hint}
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
