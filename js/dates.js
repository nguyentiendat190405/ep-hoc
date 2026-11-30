// Ngày học đổi lúc 04:00 sáng giờ địa phương. KHÔNG dùng toISOString (trả ngày UTC).
export const DAY_START_HOUR = 4;
const pad = (n) => String(n).padStart(2, '0');

export function ymd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function dayKey(now = Date.now(), dayOffset = 0) {
  return ymd(new Date(now - DAY_START_HOUR * 3600e3 + dayOffset * 86400e3));
}
export function parseDay(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(k, n) {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export function daysBetween(a, b) {
  return Math.round((parseDay(b) - parseDay(a)) / 86400e3);
}
export function fmtDay(k) {
  const d = parseDay(k);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
export function hoursLeftToday(now = Date.now()) {
  const d = new Date(now);
  const end = new Date(d);
  end.setHours(DAY_START_HOUR, 0, 0, 0);
  if (end <= d) end.setDate(end.getDate() + 1);
  return Math.max(1, Math.round((end - d) / 3600e3));
}
export function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${pad(sec % 60)}`;
}
