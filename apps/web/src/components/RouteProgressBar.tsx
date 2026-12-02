import React, { useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, FastForward, Users, Zap } from 'lucide-react';
import { DESTINATIONS } from '../data/destinations';
import { DestinationId, DetourRule, MatchTimeBonus, Passenger } from '../types/game';
import { DestinationPixelIcon } from './PixelSprites';

interface RouteProgressBarProps {
  routeName: string;
  routeStops: DestinationId[];
  activeStopIndex: number;
  delivered: number;
  targetDelivered: number | null;
  waveDelivered?: number;
  waveTarget?: number;
  lanes: Passenger[][];
  seats: Passenger[];
  surgePool?: Passenger[];
  skippedStops?: DestinationId[];
  hasCourier: boolean;
  hasNurse: boolean;
  nurseBufferUsed: boolean;
  sameLaneStreak: number;
  lastBoardedLane: number | null;
  detourRule?: DetourRule;
  detourTriggered: boolean;
  matchTimeBonus?: MatchTimeBonus;
}

/** Crisp tiny blue/silver pixel mini subway train with pantograph and headlight */
const PixelMiniSubwayIcon: React.FC = () => (
  <div className="flex items-center gap-0.5 pointer-events-none">
    <span className="w-1 h-1 bg-sky-300 rounded-none" />
    <span className="w-1 h-1 bg-sky-400/70 rounded-none" />
    <svg
      width="24"
      height="14"
      viewBox="0 0 20 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="drop-shadow-[0_2px_0_#14161c]"
    >
      <rect x="6" y="0" width="4" height="1" fill="#94A3B8" />
      <rect x="7" y="1" width="2" height="1" fill="#CBD5E1" />
      <rect x="1" y="2" width="17" height="7" fill="#E2E8F0" />
      <rect x="0" y="4" width="1" height="4" fill="#14161c" />
      <rect x="18" y="3" width="1" height="5" fill="#14161c" />
      <rect x="1" y="1" width="17" height="1" fill="#14161c" />
      <rect x="1" y="9" width="17" height="1" fill="#14161c" />
      <rect x="2" y="3" width="3" height="3" fill="#38BDF8" />
      <rect x="6" y="3" width="3" height="3" fill="#38BDF8" />
      <rect x="10" y="3" width="3" height="3" fill="#38BDF8" />
      <rect x="14" y="3" width="3" height="3" fill="#BAE6FD" />
      <rect x="1" y="7" width="16" height="1" fill="#2563EB" />
      <rect x="17" y="7" width="1" height="2" fill="#FDE047" />
      <rect x="3" y="9" width="3" height="2" fill="#14161c" />
      <rect x="12" y="9" width="3" height="2" fill="#14161c" />
    </svg>
  </div>
);

/** Crisp pixel checkmark inside green corner badge */
const PixelCornerCheck: React.FC = () => (
  <svg width="8" height="8" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="6" y="1" width="1" height="2" fill="#FFFFFF" />
    <rect x="5" y="2" width="1" height="2" fill="#FFFFFF" />
    <rect x="4" y="3" width="1" height="2" fill="#FFFFFF" />
    <rect x="3" y="4" width="1" height="2" fill="#FFFFFF" />
    <rect x="2" y="3" width="1" height="2" fill="#FFFFFF" />
    <rect x="1" y="2" width="1" height="2" fill="#FFFFFF" />
  </svg>
);

export const RouteProgressBar: React.FC<RouteProgressBarProps> = ({
  routeName,
  routeStops,
  activeStopIndex,
  delivered,
  targetDelivered,
  waveDelivered = 0,
  waveTarget = 12,
  lanes,
  seats,
  surgePool = [],
  skippedStops = [],
  hasCourier,
  hasNurse,
  nurseBufferUsed,
  sameLaneStreak,
  lastBoardedLane,
  detourRule,
  detourTriggered,
  matchTimeBonus,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stopRefs = useRef<(HTMLDivElement | null)[]>([]);

  const remainingByStop = useMemo(() => {
    const counts: Record<string, number> = {};
    routeStops.forEach((s) => {
      counts[s] = 0;
    });
    lanes.forEach((col) => {
      col.forEach((p) => {
        if (p.destination && counts[p.destination] !== undefined) {
          counts[p.destination] += 1;
        }
      });
    });
    seats.forEach((p) => {
      if (p.destination && counts[p.destination] !== undefined) {
        counts[p.destination] += 1;
      }
    });
    surgePool.forEach((p) => {
      if (p.destination && counts[p.destination] !== undefined) {
        counts[p.destination] += 1;
      }
    });
    return counts;
  }, [lanes, routeStops, seats, surgePool]);

  const totalGoal = targetDelivered !== null ? targetDelivered : Math.max(1, waveTarget);
  const currentProgressCount = targetDelivered !== null ? delivered : waveDelivered;
  const progressRatio = Math.min(1, Math.max(0, currentProgressCount / totalGoal));
  const progressPercent = Math.round(progressRatio * 100);

  const skippedSet = useMemo(() => new Set(skippedStops), [skippedStops]);

  const stopStates = useMemo(() => {
    return routeStops.map((stopId, idx) => {
      const rem = remainingByStop[stopId] ?? 0;
      const isSkipped = skippedSet.has(stopId);
      const isPassed = currentProgressCount > 0 && rem === 0;
      const isCurrent = !isPassed && !isSkipped && idx === activeStopIndex;
      return {
        stopId,
        remaining: rem,
        isSkipped,
        status: isPassed
          ? ('passed' as const)
          : isSkipped
            ? ('skipped' as const)
            : isCurrent
              ? ('current' as const)
              : ('remaining' as const),
      };
    });
  }, [activeStopIndex, currentProgressCount, remainingByStop, routeStops, skippedSet]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeEl = stopRefs.current[activeStopIndex];
    if (!container || !activeEl) return;

    const targetLeft =
      activeEl.offsetLeft - container.clientWidth / 2 + activeEl.clientWidth / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [activeStopIndex, progressPercent, routeStops.length]);

  const showTelemetryLine =
    hasCourier || hasNurse || matchTimeBonus || surgePool.length > 0 || skippedStops.length > 0;

  return (
    <section
      className="px-2.5 pt-1.5 pb-1.5 bg-[#232B45] border-b-[3px] border-[#14161c] shrink-0"
      aria-label="地铁线路进度条"
    >
      {/* Compact Telemetry Line */}
      {showTelemetryLine && (
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-300 mb-1 px-0.5 gap-2">
          <span className="text-amber-300 font-mono-num truncate">{routeName}</span>
          <div className="flex items-center gap-2 shrink-0">
            {matchTimeBonus && (
              <span className="inline-flex items-center gap-0.5 text-emerald-300 font-mono-num">
                <Zap className="w-3 h-3" />
                消+{matchTimeBonus.baseSeconds}s/连+{matchTimeBonus.comboSeconds}s
              </span>
            )}
            {surgePool.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-sky-300 font-mono-num">
                <Users className="w-3 h-3" />
                潮汐+{surgePool.length}
              </span>
            )}
            {hasCourier && (
              <span className="text-amber-300 font-mono-num">
                快递 {sameLaneStreak > 0 && lastBoardedLane !== null ? `L${lastBoardedLane + 1}×${sameLaneStreak}` : '就绪'}
              </span>
            )}
            {hasNurse && (
              <span className={nurseBufferUsed ? 'text-slate-400' : 'text-teal-300'}>
                护士：{nurseBufferUsed ? '已用' : '待命'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Gliding Pixel Subway Track + Circular Station Medallions */}
      <div
        ref={scrollContainerRef}
        className="relative overflow-x-auto pt-3 pb-0.5 px-2 bg-[#1A2036] border-2 border-[#111524] rounded-xs scroll-smooth"
      >
        <div className="relative min-w-full">
          {/* Top Rail with Gliding Pixel Mini-Subway */}
          <div className="relative h-1.5 bg-[#2F3A59] rounded-full mx-5 mb-1">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
            <div
              className="absolute -top-3 -translate-x-1/2 transition-all duration-500 ease-out z-20"
              style={{ left: `${progressPercent}%` }}
            >
              <PixelMiniSubwayIcon />
            </div>
          </div>

          {/* Horizontal Colored Station Connectors + Circular Badges */}
          <div className="relative flex items-start justify-between gap-1 pt-1">
            <div className="absolute top-4 left-6 right-6 h-1 bg-[#384366] z-0" />

            {stopStates.map(({ stopId, remaining, status }, idx) => {
              const meta = DESTINATIONS[stopId];

              return (
                <div
                  key={`${stopId}-${idx}`}
                  ref={(el) => {
                    stopRefs.current[idx] = el;
                  }}
                  className="relative z-10 flex-1 min-w-[52px] flex flex-col items-center text-center"
                >
                  <div className="relative">
                    <div
                      className={`w-7 h-7 rounded-sm border-2 flex items-center justify-center shadow-[0_2px_0_#14161c] transition-transform duration-300 ${
                        meta.bgClass
                      } ${
                        status === 'current'
                          ? 'border-amber-300 ring-2 ring-amber-300/75 scale-110'
                          : status === 'skipped'
                            ? 'border-rose-400 opacity-45 grayscale-[40%]'
                            : status === 'passed'
                              ? 'border-emerald-300 opacity-90'
                              : 'border-[#14161c] ring-1 ring-inset ring-white/40 opacity-90'
                      }`}
                    >
                      <DestinationPixelIcon destination={stopId} size={16} />
                    </div>

                    {status === 'passed' && (
                      <span
                        className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-[#14161c] flex items-center justify-center shadow-xs"
                        title="已过站点"
                      >
                        <PixelCornerCheck />
                      </span>
                    )}

                    {status === 'skipped' && (
                      <span
                        className="absolute -top-1.5 -right-2 px-1 bg-rose-600 text-white border border-[#14161c] text-[7px] font-extrabold rounded-xs leading-tight shadow-xs"
                        title="快车暂不停靠"
                      >
                        跳站
                      </span>
                    )}
                  </div>

                  <div
                    className={`mt-1 text-[10px] leading-tight font-bold whitespace-nowrap ${
                      status === 'passed'
                        ? 'text-emerald-300'
                        : status === 'skipped'
                          ? 'text-rose-300 line-through decoration-rose-400'
                          : status === 'current'
                            ? 'text-amber-300'
                            : 'text-slate-200'
                    }`}
                  >
                    {meta.shortName}
                    {status !== 'passed' && (
                      <span className="ml-0.5 text-[9px] font-mono-num text-slate-400 no-underline">
                        ({remaining})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Skip-Stop Notice */}
      {skippedStops.length > 0 && (
        <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-indigo-950/90 border border-indigo-400/70 text-[10px] text-indigo-200">
          <FastForward className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">
            快车跳站中：暂不停靠【
            {skippedStops.map((s) => DESTINATIONS[s].shortName).join('、')}
            】（请先送走开放站点）
          </span>
        </div>
      )}

      {/* Detour Telegraph Notice */}
      {detourRule && !detourTriggered && (
        <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-amber-950/90 border border-amber-500/70 text-[10px] text-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">
            改道预告：送达 {detourRule.triggerAtDelivered} 人后改停【科技园】（不再停公园）
          </span>
        </div>
      )}
    </section>
  );
};
