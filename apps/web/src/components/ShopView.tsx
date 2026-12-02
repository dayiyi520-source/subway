import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  Lightbulb,
  Lock,
  Megaphone,
  Sparkles,
  Ticket,
  TrainFront,
  UserMinus,
} from 'lucide-react';
import {
  PROP_SHOP_ITEMS,
  TRAIN_DECORATION_LIST,
  TRAIN_DECORATIONS,
  TRAIN_MODEL_LIST,
  TRAIN_MODELS,
} from '../data/cosmetics';
import {
  PropCounts,
  SaveData,
  TrainDecorId,
  TrainDecorSlot,
  TrainModelId,
} from '../types/game';
import { PixelTrainPreview, TrainDecorIcon } from './PixelSprites';

interface ShopViewProps {
  save: SaveData;
  onBuyProp: (propId: keyof PropCounts, price: number) => boolean;
  onBuyTrainModel: (modelId: TrainModelId, price: number) => boolean;
  onEquipTrainModel: (modelId: TrainModelId) => void;
  onBuyDecoration: (decorId: TrainDecorId, price: number) => boolean;
  onToggleEquipDecoration: (decorId: TrainDecorId) => void;
  onBack: () => void;
}

const PROP_ICONS: Record<keyof PropCounts, React.ReactNode> = {
  swap: <ArrowUpDown className="w-5 h-5" />,
  remove: <UserMinus className="w-5 h-5" />,
  shout: <Megaphone className="w-5 h-5" />,
  hint: <Lightbulb className="w-5 h-5" />,
};

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  onBuyProp,
  onBuyTrainModel,
  onEquipTrainModel,
  onBuyDecoration,
  onToggleEquipDecoration,
  onBack,
}) => {
  const [tab, setTab] = useState<'props' | 'trains' | 'decors'>('props');
  const [slotFilter, setSlotFilter] = useState<'all' | TrainDecorSlot>('all');
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  const equippedModel: TrainModelId = save.equippedTrainModel ?? 'classic_blue';
  const unlockedModels = save.unlockedTrainModels ?? ['classic_blue'];
  const unlockedDecors = save.unlockedDecorations ?? [];
  const equippedDecors = save.equippedDecorations ?? {};
  const ownedProps: PropCounts = save.ownedProps ?? { swap: 0, remove: 0, shout: 0, hint: 0 };

  const flashToast = (text: string, ok: boolean) => {
    setToast({ text, ok });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 2000);
  };

  const filteredDecors =
    slotFilter === 'all'
      ? TRAIN_DECORATION_LIST
      : TRAIN_DECORATION_LIST.filter((d) => d.slot === slotFilter);

  return (
    <div className="flex flex-col h-full w-full bg-[#1C2338] text-[#F4EFE6] overflow-hidden">
      {/* Top Bar */}
      <header className="px-3 py-2 bg-[#161C2E] border-b-[3px] border-[#14161c] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="pixel-btn px-2.5 py-1 rounded-xs bg-[#D9463E] hover:bg-[#EA544C] text-white text-xs font-extrabold flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <h2 className="text-sm font-extrabold text-amber-300">站台商店 · 车库整备</h2>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-1 bg-[#252D46] border-2 border-[#14161c] rounded-xs text-xs font-extrabold text-amber-300 font-mono-num">
          <Ticket className="w-3.5 h-3.5 text-amber-400" />
          <span>{save.tickets}</span>
        </div>
      </header>

      {/* Live Equipped Metro Train Showcase Banner */}
      <section className="px-3 py-2.5 bg-gradient-to-b from-[#232C4B] to-[#1A2138] border-b-2 border-[#14161c] flex items-center justify-between gap-3 shrink-0">
        <div className="bg-[#121728] border-2 border-[#14161c] rounded-xs px-2.5 py-2 flex items-center justify-center">
          <PixelTrainPreview
            modelId={equippedModel}
            equippedDecorations={equippedDecors}
            width={92}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`px-1.5 py-0.5 rounded-xs text-[9px] font-extrabold ${TRAIN_MODELS[equippedModel].accentBadge}`}>
              {TRAIN_MODELS[equippedModel].rarityLabel}
            </span>
            <span className="text-xs font-extrabold text-white truncate">
              {TRAIN_MODELS[equippedModel].name}
            </span>
          </div>
          <p className="text-[10.5px] text-slate-300 mt-1 line-clamp-2">
            {TRAIN_MODELS[equippedModel].description}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(['roof', 'front', 'side'] as TrainDecorSlot[]).map((slot) => {
              const id = equippedDecors[slot];
              const slotName = slot === 'roof' ? '车顶' : slot === 'front' ? '车头' : '车身';
              return (
                <span
                  key={slot}
                  className="px-1.5 py-0.5 rounded-xs bg-[#14192B] border border-[#2C3759] text-[9px] font-bold text-slate-200"
                >
                  {slotName}：{id ? TRAIN_DECORATIONS[id].name : '未装'}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Tabs */}
      <div className="px-3 py-2 bg-[#1B2236] border-b-2 border-[#14161c] grid grid-cols-3 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setTab('props')}
          className={`pixel-btn min-h-[38px] rounded-xs text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap ${
            tab === 'props' ? 'bg-amber-400 text-slate-950' : 'bg-[#26304D] text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>关卡道具 (4)</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('trains')}
          className={`pixel-btn min-h-[38px] rounded-xs text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap ${
            tab === 'trains' ? 'bg-amber-400 text-slate-950' : 'bg-[#26304D] text-slate-200'
          }`}
        >
          <TrainFront className="w-3.5 h-3.5" />
          <span>地铁车型 ({unlockedModels.length}/{TRAIN_MODEL_LIST.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('decors')}
          className={`pixel-btn min-h-[38px] rounded-xs text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap ${
            tab === 'decors' ? 'bg-amber-400 text-slate-950' : 'bg-[#26304D] text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>形象装饰 ({unlockedDecors.length}/9)</span>
        </button>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`mx-3 mt-2 px-3 py-1.5 rounded-xs border-2 border-[#14161c] text-xs font-extrabold text-center shrink-0 ${
            toast.ok ? 'bg-emerald-500 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {tab === 'props' && (
          <>
            <div className="px-2.5 py-2 bg-[#161C2E] border border-[#14161c] rounded-xs text-[11px] text-slate-300 leading-snug">
              购买的库存道具会在进入任意关卡或末班车时自动补充到道具栏（优先消耗关卡自带次数，用完后消耗商店库存）。
            </div>

            {PROP_SHOP_ITEMS.map((item) => {
              const count = ownedProps[item.id] ?? 0;
              const canAfford = save.tickets >= item.price;

              return (
                <div
                  key={item.id}
                  className="pixel-box-sm bg-[#252E4A] rounded-xs p-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xs border-2 border-[#14161c] text-white flex items-center justify-center shrink-0 ${item.accentBg}`}
                    >
                      {PROP_ICONS[item.id]}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white">{item.name}</span>
                        <span className="px-1.5 py-0.5 rounded-xs bg-[#14192B] border border-[#14161c] text-[10px] font-mono-num font-extrabold text-emerald-300">
                          库存 {count}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">{item.shortDesc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      const ok = onBuyProp(item.id, item.price);
                      flashToast(
                        ok ? `已兑换【${item.name}】×1！` : '票根不足，先去跑几趟地铁吧！',
                        ok
                      );
                    }}
                    className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#57B947] hover:bg-[#65C954] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    <Ticket className="w-3.5 h-3.5 text-amber-200" />
                    <span className="font-mono-num">{item.price} 兑换</span>
                  </button>
                </div>
              );
            })}
          </>
        )}

        {tab === 'trains' && (
          <div className="space-y-2.5">
            {TRAIN_MODEL_LIST.map((m) => {
              const unlocked = unlockedModels.includes(m.id);
              const isEquipped = equippedModel === m.id;
              const canBuy = !unlocked && typeof m.shopPrice === 'number';
              const canAfford = canBuy && save.tickets >= (m.shopPrice ?? 0);

              return (
                <div
                  key={m.id}
                  className={`pixel-box-sm rounded-xs p-2.5 flex items-center justify-between gap-2.5 ${
                    isEquipped ? 'bg-[#2C3A61] ring-2 ring-amber-300' : 'bg-[#252E4A]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="bg-[#14192B] border-2 border-[#14161c] rounded-xs p-1.5 shrink-0">
                      <PixelTrainPreview modelId={m.id} width={68} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.5 rounded-xs text-[9px] font-extrabold ${m.accentBadge}`}>
                          {m.rarityLabel}
                        </span>
                        <span className="text-xs font-extrabold text-white truncate">{m.name}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-300 mt-0.5 line-clamp-2">{m.description}</p>
                      <div className="text-[10px] font-bold text-amber-300 mt-0.5">
                        获取方式：{m.unlockWay}
                      </div>
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={isEquipped}
                      onClick={() => {
                        onEquipTrainModel(m.id);
                        flashToast(`已换乘【${m.name}】！`, true);
                      }}
                      className={`pixel-btn px-3 min-h-[40px] rounded-xs text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap ${
                        isEquipped
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#2563EB] hover:bg-[#3B82F6] text-white'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>出勤中</span>
                        </>
                      ) : (
                        <span>装备</span>
                      )}
                    </button>
                  ) : canBuy ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        const ok = onBuyTrainModel(m.id, m.shopPrice!);
                        flashToast(
                          ok ? `已解锁并装备【${m.name}】！` : '票根不足！',
                          ok
                        );
                      }}
                      className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#D97706] hover:bg-[#F59E0B] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span className="font-mono-num">{m.shopPrice} 兑换</span>
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5 rounded-xs bg-[#192038] border border-[#14161c] text-[10.5px] font-extrabold text-slate-400 flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <Lock className="w-3 h-3" />
                      <span>活动解锁</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'decors' && (
          <>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: '全部 (9)' },
                  { id: 'roof', label: '车顶 (3)' },
                  { id: 'front', label: '车头 (3)' },
                  { id: 'side', label: '车身 (3)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSlotFilter(f.id)}
                  className={`px-2.5 py-1 rounded-xs border border-[#14161c] text-[10.5px] font-extrabold whitespace-nowrap ${
                    slotFilter === f.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-[#252E4A] text-slate-200 hover:bg-[#313D61]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredDecors.map((d) => {
                const unlocked = unlockedDecors.includes(d.id);
                const isEquipped = equippedDecors[d.slot] === d.id;
                const canAfford = save.tickets >= d.price;

                return (
                  <div
                    key={d.id}
                    className={`pixel-box-sm rounded-xs p-2.5 flex items-center justify-between gap-2.5 ${
                      isEquipped ? 'bg-[#2C3A61] ring-2 ring-amber-300' : 'bg-[#252E4A]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xs bg-[#14192B] border-2 border-[#14161c] flex items-center justify-center shrink-0">
                        <TrainDecorIcon decorId={d.id} size={28} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded-xs bg-[#14192B] border border-[#14161c] text-[9px] font-extrabold text-sky-300">
                            {d.slotLabel}
                          </span>
                          <span className="text-xs font-extrabold text-white truncate">{d.name}</span>
                        </div>
                        <p className="text-[10.5px] text-slate-300 mt-0.5">{d.description}</p>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleEquipDecoration(d.id);
                          flashToast(
                            isEquipped ? `已卸下【${d.name}】` : `已装上【${d.name}】！`,
                            true
                          );
                        }}
                        className={`pixel-btn px-3 min-h-[40px] rounded-xs text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap ${
                          isEquipped
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-[#2563EB] hover:bg-[#3B82F6] text-white'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已佩戴</span>
                          </>
                        ) : (
                          <span>佩戴</span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const ok = onBuyDecoration(d.id, d.price);
                          flashToast(
                            ok ? `已兑换并佩戴【${d.name}】！` : '票根不足！',
                            ok
                          );
                        }}
                        className="pixel-btn px-3 min-h-[40px] rounded-xs bg-[#57B947] hover:bg-[#65C954] text-white text-xs font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap"
                      >
                        <Ticket className="w-3.5 h-3.5 text-amber-200" />
                        <span className="font-mono-num">{d.price} 兑换</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
