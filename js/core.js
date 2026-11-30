// XP, level, combo, streak, coach, nhiệm vụ ngày.
import { state, save, getDay, todayKey } from './store.js';
import { daysBetween, addDays, hoursLeftToday } from './dates.js';
import { COACH } from '../data/coach.js';
import { pickOne } from './text.js';
import { floatXp } from './ui.js';

export const MAX_LEVEL = 200;
export const TITLES = ['Tân binh', 'Học trò chăm', 'Thợ săn từ', 'Chiến binh Part 5', 'Thợ nói 45 giây', 'Cao thủ combo', 'Ứng viên 700', 'Sát thủ deadline', 'Người giữ chuỗi', 'Bậc thầy phản xạ', 'Phiên dịch tập sự', 'Dân chat quốc tế', 'Thám tử ngữ pháp', 'Cao thủ Speaking', 'Cây bút sắc sảo', 'Đại sứ ngoại ngữ', 'Thầy đồ hiện đại', 'Huyền thoại TOEIC', 'Đại kiện tướng', 'Bất bại'];

// Đường cong XP: chi phí lên cấp L→L+1 = 60 + 8L. Tổng tới cấp L = (L-1)(4L+60). Cấp 200 ≈ 171.000 XP.
export const xpForLevel = (L) => (L - 1) * (4 * L + 60);
export function levelFromXp(xp) {
  const x = Math.max(0, xp || 0);
  let L = Math.floor((-56 + Math.sqrt(3136 + 16 * (x + 60))) / 8);
  L = Math.max(1, Math.min(MAX_LEVEL, L));
  while (L < MAX_LEVEL && xpForLevel(L + 1) <= x) L++;
  while (L > 1 && xpForLevel(L) > x) L--;
  return L;
}
export const titleFor = (L) => (L >= MAX_LEVEL ? 'Thần Ép Học' : TITLES[Math.min(TITLES.length - 1, Math.floor((L - 1) / 10))]);
export function levelProgress(xp) {
  const L = levelFromXp(xp), lo = xpForLevel(L), hi = L >= MAX_LEVEL ? lo : xpForLevel(L + 1);
  return { L, into: xp - lo, need: Math.max(1, hi - lo), pct: L >= MAX_LEVEL ? 100 : Math.max(0, Math.min(100, ((xp - lo) / (hi - lo)) * 100)) };
}

// Sự kiện toàn cục: 'xp' (mọi lần cộng/trừ), 'levelup', 'streak' (ngày mới được tính vào chuỗi).
export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const dailyGoal = () => Math.max(10, Number(state().settings.dailyGoal) || 40);

export function award(n, anchor) {
  const p = state().profile;
  const d = getDay();
  const before = levelFromXp(p.xp);
  const delta = d.mode === 'lazy' && n > 0 ? Math.max(1, Math.round(n * 0.5)) : n;
  p.xp = Math.max(0, p.xp + delta);
  d.xp += delta;
  if (delta > 0) d.earned = (d.earned || 0) + delta;
  if (anchor || delta) floatXp((delta >= 0 ? '+' : '') + delta + ' XP', anchor);
  // Chuỗi tính khi đủ mục tiêu XP trong ngày (hoặc xong nhiệm vụ / bản tối thiểu).
  if (delta > 0 && (d.earned || 0) >= dailyGoal()) completeToday();
  save('profile', 'days');
  const after = levelFromXp(p.xp);
  emit('xp', { delta, xp: p.xp, before, after });
  if (after > before) emit('levelup', { from: before, to: after });
  return delta;
}
export const comboMult = (c) => 1 + 0.5 * Math.min(Math.floor(c / 5), 3);
export function noteCombo(c) {
  const p = state().profile;
  if (c > p.bestCombo) { p.bestCombo = c; save('profile'); }
}

// ---- Streak ----
export function reconcileStreak() {
  const s = state().streak, l = state().lock, today = todayKey();
  if (!s.lastDoneDay || s.current === 0) return false;
  const gap = daysBetween(s.lastDoneDay, today);
  if (gap <= 1) return false;
  let broke = false;
  for (let i = 1; i < gap; i++) {
    const d = addDays(s.lastDoneDay, i);
    if (l.hardDays.includes(d)) continue;
    if (s.freezes > 0) { s.freezes--; continue; }
    s.current = 0; broke = true; break;
  }
  if (!broke) {
    // Các ngày bị bỏ qua đều được che chắn: coi như vẫn giữ nhịp tới hôm qua.
    s.lastDoneDay = addDays(today, -1);
  }
  save('streak');
  return broke;
}
export const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];
export function completeToday() {
  const s = state().streak, today = todayKey();
  if (s.lastDoneDay === today) return false;
  s.current += 1;
  s.lastDoneDay = today;
  if (s.current > s.best) s.best = s.current;
  let gotFreeze = false;
  if (s.current % 7 === 0 && s.freezes < 2) { s.freezes++; gotFreeze = true; }
  getDay().streakDay = true;
  save('streak', 'days');
  emit('streak', { current: s.current, milestone: STREAK_MILESTONES.includes(s.current), gotFreeze });
  return true;
}
// Hoàn thành nhiệm vụ ngày (đủ phiên).
export function finishQuest() {
  const d = getDay();
  if (d.questDone) return false;
  d.questDone = true;
  completeToday();
  award(100 + 10 * Math.min(state().streak.current, 10));
  save('days');
  return true;
}

// ---- Nhiệm vụ ----
export function questInfo() {
  const d = getDay(), s = state().settings;
  return { done: d.sessions, need: s.sessionsRequired, questDone: d.questDone, mode: d.mode };
}
export function daysLeft() {
  const ex = state().settings.examDate;
  return ex ? Math.max(0, daysBetween(todayKey(), ex)) : 0;
}

// ---- Coach ----
export function coachLevel() {
  const st = state(), s = st.settings, today = todayKey();
  let lv = s.intensity === 'nhe' ? 'nhe' : s.intensity === 'gat' ? 'gat' : 'vua';
  const d = getDay();
  const absent = st.streak.lastDoneDay ? daysBetween(st.streak.lastDoneDay, today) >= 3 : false;
  const log = st.lock.emergencyLog;
  const yesterday = addDays(today, -1);
  const twoDays = log.some((e) => e.day === today) && log.some((e) => e.day === yesterday);
  if (d.mode === 'hard' || absent || twoDays) lv = 'nhe';
  return lv;
}
export function coachSay(ctx, extra = {}) {
  const st = state(), today = todayKey();
  const lv = coachLevel();
  const seen = st.profile.coachSeen;
  const all = COACH.filter((c) => c.ctx === ctx);
  let pool = all.filter((c) => c.lv === lv);
  if (!pool.length) pool = all.filter((c) => c.lv === 'nhe');
  const fresh = pool.filter((c) => !seen[c.id] || daysBetween(seen[c.id], today) > 3);
  const line = pickOne(fresh.length ? fresh : pool);
  if (!line) return '';
  seen[line.id] = today;
  const vars = {
    name: st.settings.name, days_left: daysLeft(), streak: st.streak.current, hours_left: hoursLeftToday(),
    site: '', combo: 0, n: getDay().emergencyUsed, ...extra,
  };
  return line.t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? '' : vars[k]));
}
