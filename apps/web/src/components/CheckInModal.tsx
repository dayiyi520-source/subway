import React from 'react';
import {
  Check,
  Gift,
  Play,
  Sparkles,
  Ticket,
  Tv,
  Users,
  TrainFront,
  X,
} from 'lucide-react';
import {
  DAILY_TASK_CONFIG,
  STREAK_MILESTONES,
  TRAIN_MODELS,
} from '../data/cosmetics';
import { formatChineseDate, getTodayDateKey } from '../data/dailyChallenge';
import { DailyTaskState, PropCounts, SaveData } from '../types/game';
import { PixelTrainPreview } from './PixelSprites';

interface CheckInModalProps {
  save: SaveData;
  onClose: () => void;
  onDailyCheckIn: () => void;
  onWatchCheckInAd: () => void;
  onGoCampaign: () => void;
  onGoEndless: () => void;
}

const PROP_NAMES: Record<keyof PropCounts, string> = {
  swap: '挤一挤',
  remove: '请下车',
  shout: '司机喊话',
  hint: '提示',
};

const PixelFlameIcon: React.FC = () => (
  <svg
    viewBox="0 0 36 42"
    className="w-10 h-11 shrink-0 drop-shadow-[0_2px_0_rgba(20,22,28,0.18)]"
    aria-hidden="true"
  >
    <path
      d="M18 2 C22 9, 32 16, 32 27 C32 35, 25.8 40, 18 40 C10.2 40, 4 35, 4 27 C4 19, 9.5 13.5, 13.5 9.5 C15 8, 16.8 5, 18 2 Z"
      fill="#F97316"
    />
    <path
      d="M18.2 14 C21.5 19, 25 23, 25 28.5 C25 33.2, 21.8 36.2, 18 36.2 C14.2 36.2, 11 33.2, 11 28.5 C11 23.5, 15.2 18.5, 18.2 14 Z"
      fill="#FDE047"
    />
  </svg>
);

export const CheckInModal: React.FC<CheckInModalProps> = ({
  save,
  onClose,
  onDailyCheckIn,
  onWatchCheckInAd,
  onGoCampaign,
  onGoEndless,
}) => {
  const todayKey = getTodayDateKey();
  const rawTask = save.dailyTask;
  const isSameDay = rawTask?.taskDate === todayKey;

  const state: DailyTaskState = {
    taskDate: todayKey,
    checkedInToday: isSameDay ? Boolean(rawTask?.checkedInToday) : false,
    checkInAdClaimed: isSameDay ? Boolean(rawTask?.checkInAdClaimed) : false,
    deliveredToday: isSameDay ? rawTask?.deliveredToday ?? 0 : 0,
    deliver40Claimed: isSameDay ? Boolean(rawTask?.deliver40Claimed) : false,
    endlessClearsToday: isSameDay ? rawTask?.endlessClearsToday ?? 0 : 0,
    endless20Claimed: isSameDay ? Boolean(rawTask?.endless20Claimed) : false,
    allCompletedToday: isSameDay ? Boolean(rawTask?.allCompletedToday) : false,
    todayBonusProp: isSameDay ? rawTask?.todayBonusProp : undefined,
    streakDays: rawTask?.streakDays ?? 0,
    lastFullCompleteDate: rawTask?.lastFullCompleteDate,
    milestone5Claimed: rawTask?.milestone5Claimed,
    milestone7Claimed: rawTask?.milestone7Claimed,
    milestone15Claimed: rawTask?.milestone15Claimed,
  };

  const task1Done = state.checkedInToday;
  const task2Count = Math.min(DAILY_TASK_CONFIG.deliverTarget, state.deliveredToday);
  const task2Done = task2Count >= DAILY_TASK_CONFIG.deliverTarget || state.deliver40Claimed;
  const task3Count = Math.min(DAILY_TASK_CONFIG.endlessClearTarget, state.endlessClearsToday);
  const task3Done =
    task3Count >= DAILY_TASK_CONFIG.endlessClearTarget || state.endless20Claimed;
  const completedCount = [task1Done, task2Done, task3Done].filter(Boolean).length;
  const allCompleted = state.allCompletedToday || (task1Done && task2Done && task3Done);

  const nextMilestone = STREAK_MILESTONES.find((m) => state.streakDays < m.days);

  return (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5">
      <div className="pixel-box w-full max-w-[388px] max-h-[94%] bg-[#F7EEDB] text-slate-900 rounded-xs flex flex-col overflow-hidden">
        {/* Diagonal Navy Header Bar */}
        <div className="relative h-9 bg-navy-stripes border-b-[3px] border-[#14161c] flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold tracking-wide text-amber-300">
              今日任务
            </span>
            {!allCompleted && (
              <span className="px-1.5 py-0.5 rounded-xs bg-[#252D46] border border-[#14161c] text-[10px] font-extrabold text-slate-100 font-mono-num">
                {completedCount}/3
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-6 h-6 rounded-xs bg-[#2B3558] hover:bg-[#3E4C7A] text-white border border-[#14161c] flex items-center justify-center"
            aria-label="关闭今日任务界面"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {allCompleted ? (
          /* ==================== FIGURE 2 STYLE COMPLETION VIEW ==================== */
          <div className="flex flex-col justify-between bg-[#F7EEDB]">
            <div className="px-5 pt-7 pb-6 flex flex-col items-center text-center">
              <h2 className="text-[28px] font-extrabold tracking-wider text-[#1E3A5F] leading-tight">
                今日任务完成！
              </h2>
              <p className="mt-1.5 text-[15px] font-bold text-[#5C6F84] font-mono-num">
                {formatChineseDate(todayKey)}
              </p>

              <div className="mt-6 mb-2 flex items-center justify-center gap-2.5">
                <PixelFlameIcon />
                <span className="text-[28px] font-extrabold tracking-wide text-[#EF4444] font-mono-num leading-none">
                  连续{Math.max(1, state.streakDays)}天
                </span>
              </div>
            </div>

            <div className="bg-[#EFE5CE] border-t-2 border-[#E3D4B4] px-4 py-4 flex flex-col items-center text-center gap-2.5">
              <div className="text-[15px] font-extrabold text-[#4D5D73]">
                明天再来，连续天数接着涨
              </div>

              <div className="w-full px-3 py-2 bg-[#FAF5E9] border border-[#D4C3A1] rounded-xs flex flex-col gap-1 text-[11px] font-bold text-slate-700">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 font-extrabold">
                  <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    今日全勤额外礼：
                    {state.todayBonusProp
                      ? `随机道具【${PROP_NAMES[state.todayBonusProp]}】×1`
                      : '随机道具 ×1'}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-600 font-mono-num">
                  {nextMilestone
                    ? `再连续 ${nextMilestone.days - state.streakDays} 天（满 ${nextMilestone.days} 天）解锁【${TRAIN_MODELS[nextMilestone.trainModel].name}】`
                    : '已解锁全部 5/7/15 天连续车型奖励！'}
                </div>
              </div>

              {state.checkedInToday && !state.checkInAdClaimed && (
                <button
                  type="button"
                  onClick={onWatchCheckInAd}
                  className="pixel-btn w-full min-h-[42px] bg-[#2D7CE8] hover:bg-[#3B8BF5] text-white font-extrabold text-xs rounded-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Tv className="w-4 h-4" />
                  <span>看广告再领 +{DAILY_TASK_CONFIG.checkInAdTickets} 票根</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* ==================== ACTIVE 3 DAILY TASKS VIEW ==================== */
          <div className="flex-1 overflow-y-auto px-3 py-2.5 flex flex-col gap-2.5">
            <div className="text-center">
              <h2 className="text-[22px] font-extrabold tracking-wide text-[#252C44] leading-tight">
                今日任务
              </h2>
              <p className="text-[11px] font-bold text-slate-600 mt-0.5 font-mono-num">
                完成全部 3 项额外得随机道具 ×1 · 当前连续 {state.streakDays} 天
              </p>
            </div>

            {/* Task 1: 今日签到 + 签到后看广告再领 */}
            <div
              className={`p-2.5 rounded-xs border-2 border-[#14161c] flex flex-col gap-2 ${
                task1Done ? 'bg-[#ECFDF5]' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-xs bg-amber-400 border border-[#14161c] text-slate-950 flex items-center justify-center shrink-0">
                      <Ticket className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[13px] font-extrabold text-slate-900">
                      今日签到
                    </span>
                    <span className="text-[11px] font-extrabold text-amber-700 font-mono-num">
                      +{DAILY_TASK_CONFIG.checkInTickets} 票根
                    </span>
                  </div>
                  <p className="text-[10.5px] font-bold text-slate-600 mt-0.5 pl-6.5">
                    {state.checkedInToday
                      ? state.checkInAdClaimed
                        ? '今日签到与广告额外票根均已领取'
                        : '签到成功！可看 1 次广告再领票根'
                      : '每日登录站台打卡领票根'}
                  </p>
                </div>

                {!state.checkedInToday ? (
                  <button
                    type="button"
                    onClick={onDailyCheckIn}
                    className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#57B947] hover:bg-[#65C954] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>签到领 +{DAILY_TASK_CONFIG.checkInTickets}</span>
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-xs bg-emerald-600 text-white border border-[#14161c] text-[11px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>已签到</span>
                  </span>
                )}
              </div>

              {state.checkedInToday && !state.checkInAdClaimed && (
                <button
                  type="button"
                  onClick={onWatchCheckInAd}
                  className="pixel-btn w-full min-h-[38px] bg-[#2D7CE8] hover:bg-[#3B8BF5] text-white font-extrabold text-xs rounded-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>看广告再领 +{DAILY_TASK_CONFIG.checkInAdTickets} 票根</span>
                </button>
              )}
            </div>

            {/* Task 2: 送达 40 位乘客 */}
            <div
              className={`p-2.5 rounded-xs border-2 border-[#14161c] flex items-center justify-between gap-2.5 ${
                task2Done ? 'bg-[#ECFDF5]' : 'bg-white'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-xs bg-emerald-500 border border-[#14161c] text-white flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[13px] font-extrabold text-slate-900">
                    送达 {DAILY_TASK_CONFIG.deliverTarget} 位乘客
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-700 font-mono-num">
                    +{DAILY_TASK_CONFIG.deliverTickets} 票根
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[#E5DEC9] border border-[#14161c] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{
                        width: `${Math.min(100, (task2Count / DAILY_TASK_CONFIG.deliverTarget) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-700 font-mono-num shrink-0">
                    {task2Count}/{DAILY_TASK_CONFIG.deliverTarget}
                  </span>
                </div>
              </div>

              {task2Done ? (
                <span className="px-2.5 py-1 rounded-xs bg-emerald-600 text-white border border-[#14161c] text-[11px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span>已完成</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onGoCampaign}
                  className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#2B3558] hover:bg-[#3B4876] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>去载客</span>
                </button>
              )}
            </div>

            {/* Task 3: 末班车关卡通关 20 次 */}
            <div
              className={`p-2.5 rounded-xs border-2 border-[#14161c] flex items-center justify-between gap-2.5 ${
                task3Done ? 'bg-[#ECFDF5]' : 'bg-white'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-xs bg-blue-600 border border-[#14161c] text-white flex items-center justify-center shrink-0">
                    <TrainFront className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[13px] font-extrabold text-slate-900">
                    末班车关卡通关 {DAILY_TASK_CONFIG.endlessClearTarget} 次
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-700 font-mono-num">
                    +{DAILY_TASK_CONFIG.endlessClearTickets} 票根
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[#E5DEC9] border border-[#14161c] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{
                        width: `${Math.min(100, (task3Count / DAILY_TASK_CONFIG.endlessClearTarget) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-700 font-mono-num shrink-0">
                    {task3Count}/{DAILY_TASK_CONFIG.endlessClearTarget}
                  </span>
                </div>
              </div>

              {task3Done ? (
                <span className="px-2.5 py-1 rounded-xs bg-emerald-600 text-white border border-[#14161c] text-[11px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span>已完成</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onGoEndless}
                  className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>末班车</span>
                </button>
              )}
            </div>

            {/* All-Complete Random Prop + 5/7/15-Day Train Model Milestone Strip */}
            <div className="bg-[#EFE3CA] border-2 border-[#14161c] rounded-xs px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#252C44]">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>连续完成今日任务 · 车型里程碑</span>
                </span>
                <span className="text-emerald-800">全勤+随机道具×1</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {STREAK_MILESTONES.map((ms) => {
                  const reached =
                    ms.days === 5
                      ? Boolean(state.milestone5Claimed) || state.streakDays >= 5
                      : ms.days === 7
                        ? Boolean(state.milestone7Claimed) || state.streakDays >= 7
                        : Boolean(state.milestone15Claimed) || state.streakDays >= 15;
                  return (
                    <div
                      key={ms.days}
                      className={`px-1.5 py-1.5 rounded-xs border flex flex-col items-center text-center leading-tight ${
                        reached
                          ? 'bg-emerald-100 border-emerald-600 text-emerald-950'
                          : 'bg-[#FAF5E9] border-[#B8A88A] text-slate-800'
                      }`}
                    >
                      <div className="text-[10.5px] font-extrabold font-mono-num">
                        连{ms.days}天 {reached ? '✓' : ''}
                      </div>
                      <div className="my-1">
                        <PixelTrainPreview modelId={ms.trainModel} width={52} />
                      </div>
                      <div className="text-[9.5px] font-extrabold text-slate-900 truncate w-full">
                        {TRAIN_MODELS[ms.trainModel].name}
                      </div>
                      <div className="text-[8.5px] font-bold text-amber-800 mt-0.5">
                        +{ms.tickets}票根
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
