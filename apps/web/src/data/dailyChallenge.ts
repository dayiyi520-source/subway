export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(todayKey: string = getTodayDateKey()): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getTodayDateKey(dt);
}

export function formatChineseDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}
