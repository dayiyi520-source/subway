/**
 * Zone (metro line) metadata + per-level mechanic tags — SINGLE SOURCE OF TRUTH.
 *
 * Extracted from apps/web/src/components/Overlays.tsx so the Web prototype and
 * the Cocos build label the same lines and the same levels the same way.
 *
 * NOTE: the timer labels here use the *real* per-level budget (Lv1-2 untimed,
 * Lv3-5 75s, Lv6-30 60s, Lv31-45 55s, Lv46-60 50s, Lv61-75 45s, Lv76+ 30s).
 */

export interface ZoneMeta {
  zoneId: number;
  lineCode: string;
  lineHex: string;
  title: string;
  subtitle: string;
  /** Tailwind class used by the Web prototype. */
  accentBg: string;
  startId: number;
}

export const ZONE_META: ZoneMeta[] = [
  { zoneId: 1, lineCode: '1号线', lineHex: '#10B981', title: '第一片区 · 老城早高峰线', subtitle: '速通 · 熊孩情侣 · 大爷VIP', accentBg: 'bg-emerald-400 text-slate-950', startId: 1 },
  { zoneId: 2, lineCode: '2号线', lineHex: '#14B8A6', title: '第二片区 · 科教医卫环线', subtitle: '加座 · 改道 · 快车跳站', accentBg: 'bg-teal-300 text-slate-950', startId: 21 },
  { zoneId: 3, lineCode: '3号线', lineHex: '#F59E0B', title: '第三片区 · 商贸枢纽干线', subtitle: '早高峰潮汐 · 商贸大客流', accentBg: 'bg-amber-300 text-slate-950', startId: 41 },
  { zoneId: 4, lineCode: '4号线', lineHex: '#38BDF8', title: '第四片区 · 极速快线走廊', subtitle: '30秒连消续命 · 冻票初现', accentBg: 'bg-sky-300 text-slate-950', startId: 61 },
  { zoneId: 5, lineCode: '5号线', lineHex: '#FB7185', title: '第五片区 · 潮汐高架专线', subtitle: '高架潮汐 · 全员极限周转', accentBg: 'bg-rose-400 text-white', startId: 81 },
  { zoneId: 6, lineCode: '6号线', lineHex: '#A78BFA', title: '第六片区 · 冰雪子夜大环', subtitle: '冻结车票 · 终极融合', accentBg: 'bg-violet-400 text-white', startId: 101 },
];

export interface LevelTag {
  label: string;
  /** Tailwind class used by the Web prototype. */
  colorClass: string;
  /** Background colour for platforms that cannot use CSS classes. */
  colorHex: string;
  /** Text colour that reads on the chip. */
  textHex: string;
}

const TAG_SPECS: Array<{ id: number; label: string; cls: string }> = [
  { id: 3, label: '计时', cls: 'bg-[#F59E0B] text-slate-950' },
  { id: 5, label: '背包', cls: 'bg-sky-300 text-slate-950' },
  { id: 6, label: '连消', cls: 'bg-[#F59E0B] text-slate-950' },
  { id: 7, label: '熊孩', cls: 'bg-[#EF4444] text-white' },
  { id: 8, label: '快递', cls: 'bg-[#F59E0B] text-slate-950' },
  { id: 9, label: '情侣', cls: 'bg-yellow-300 text-slate-950' },
  { id: 12, label: '大爷', cls: 'bg-[#EF4444] text-white' },
  { id: 14, label: '护士', cls: 'bg-[#14B8A6] text-slate-950' },
  { id: 15, label: 'VIP', cls: 'bg-amber-300 text-slate-950' },
  { id: 18, label: '督察', cls: 'bg-sky-400 text-slate-950' },
  { id: 21, label: '孕妇', cls: 'bg-rose-300 text-slate-950' },
  { id: 26, label: '改道', cls: 'bg-[#EF4444] text-white' },
  { id: 35, label: '跳站', cls: 'bg-[#3B82F6] text-white' },
  { id: 55, label: '潮汐', cls: 'bg-[#0EA5E9] text-white' },
  { id: 76, label: '30s', cls: 'bg-[#EF4444] text-white' },
  { id: 80, label: '冰冻', cls: 'bg-cyan-300 text-slate-950' },
  { id: 120, label: '终章', cls: 'bg-[#7C4DFF] text-white' },
];

/** Tailwind palette entries used by the level tags. */
const NAMED_COLORS: Record<string, string> = {
  'sky-300': '#7DD3FC',
  'sky-400': '#38BDF8',
  'amber-300': '#FCD34D',
  'yellow-300': '#FDE047',
  'rose-300': '#FDA4AF',
  'cyan-300': '#67E8F9',
  'slate-950': '#020617',
};

/** Resolve a Tailwind colour token (bg-[#ABCDEF] or bg-sky-300) to a hex. */
function colorOf(cls: string, kind: 'bg' | 'text'): string {
  const hexMatch = cls.match(new RegExp(`${kind}-\\[(#[0-9A-Fa-f]{6})\\]`));
  if (hexMatch) return hexMatch[1];
  for (const key of Object.keys(NAMED_COLORS)) {
    if (cls.includes(`${kind}-${key}`)) return NAMED_COLORS[key];
  }
  if (cls.includes('text-white')) return '#FFFFFF';
  throw new Error(`unparsed colour in "${cls}"`);
}

function tag(label: string, cls: string): LevelTag {
  return { label, colorClass: cls, colorHex: colorOf(cls, 'bg'), textHex: colorOf(cls, 'text') };
}

/** Mechanic chip shown on a level node. Every level 1..120 has one. */
export function getLevelTag(id: number): LevelTag {
  if (id <= 2) return tag('教学', 'bg-[#4CAF50] text-white');
  const special = TAG_SPECS.find((s) => s.id === id);
  if (special) return tag(special.label, special.cls);
  if (id % 20 === 0 || id % 10 === 0 || id === 15) return tag('压轴', 'bg-[#7C4DFF] text-white');
  if (id <= 5) return tag('75s', 'bg-[#4CAF50] text-white');
  if (id <= 30) return tag('60s', 'bg-[#F59E0B] text-slate-950');
  if (id <= 45) return tag('55s', 'bg-[#F59E0B] text-slate-950');
  if (id <= 60) return tag('50s', 'bg-[#F59E0B] text-slate-950');
  if (id <= 75) return tag('45s', 'bg-[#EF4444] text-white');
  return tag('极速', 'bg-[#EF4444] text-white');
}
