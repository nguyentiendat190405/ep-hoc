// Bộ máy Pomodoro: chạy theo mốc thời gian (endsAt) nên vẫn đúng khi đóng/mở lại tab.
import { state, save, todayKey } from './store.js';
import { award, bus } from './core.js';
import { toast, confirmTyped } from './ui.js';
import * as FA from './focusaudio.js';

export const F = () => state().focus;
export const CFG = () => state().focus.cfg;
export const MODES = { focus: 'Tập trung', short: 'Nghỉ ngắn', long: 'Nghỉ dài' };
export const PAUSE_LIMIT = 15 * 60e3;        // tạm dừng quá 15 phút thì coi như bỏ phiên
export const XP_CAP_PER_DAY = 90;
const listeners = new Set();
export const onFocus = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((f) => { try { f(); } catch (e) { /* */ } });

export const minutesOf = (mode) => (mode === 'focus' ? CFG().focus : mode === 'short' ? CFG().short : CFG().long);
export function remainingMs(now = Date.now()) {
  const f = F();
  if (f.status === 'running') return Math.max(0, f.endsAt - now);
  if (f.status === 'paused') return f.remaining;
  return minutesOf(f.mode) * 60e3;
}
export const totalMs = () => (F().status === 'idle' ? minutesOf(F().mode) * 60e3 : F().total);
export const fmt = (ms) => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export function setMode(mode) { const f = F(); if (f.status !== 'idle') return false; f.mode = mode; save('focus'); emit(); return true; }
export async function start() {
  const f = F(), ms = minutesOf(f.mode) * 60e3;
  FA.pauseAll(false);
  f.status = 'running'; f.total = ms; f.endsAt = Date.now() + ms; f.remaining = ms; f.startedAt = Date.now(); f.pauses = 0; f.pausedAt = 0;
  await save('focus'); emit();
}
export async function pause() { const f = F(); if (f.status !== 'running') return; f.remaining = Math.max(0, f.endsAt - Date.now()); f.status = 'paused'; f.pausedAt = Date.now(); f.pauses = (f.pauses || 0) + 1; await save('focus'); emit(); }
export async function resume() { const f = F(); if (f.status !== 'paused') return; f.status = 'running'; f.endsAt = Date.now() + f.remaining; f.pausedAt = 0; await save('focus'); emit(); }
export async function skip() { const f = F(); if (f.status === 'idle') return; await complete(true); }
export async function stopEarly() {
  const f = F();
  if (f.status === 'idle') return true;
  if (f.mode === 'focus') {
    const ok = await confirmTyped('Dừng phiên Focus sớm?', 'Tôi dừng focus sớm và chấp nhận mất phiên này', 8);
    if (!ok) return false;
  }
  f.status = 'idle'; f.remaining = 0; f.endsAt = 0; f.pausedAt = 0; await save('focus'); emit(); return true;
}
function nextModeAfter(mode) {
  const f = F();
  if (mode === 'focus') return f.cycle % Math.max(1, CFG().every) === 0 ? 'long' : 'short';
  return 'focus';
}
function logToday(min) {
  const f = F(), k = todayKey(); const e = f.log[k] || (f.log[k] = { min: 0, sessions: 0 });
  e.min += min; e.sessions += 1;
  const keys = Object.keys(f.log).sort(); while (keys.length > 120) delete f.log[keys.shift()];
}
export async function complete(skipped = false) {
  const f = F(), was = f.mode, totalMin = Math.round(f.total / 60e3);
  let msg = '';
  if (was === 'focus' && !skipped) {
    f.cycle++;
    logToday(totalMin);
    const k = todayKey(); if (f.xp.day !== k) f.xp = { day: k, n: 0 };
    const gain = Math.max(0, Math.min(totalMin, XP_CAP_PER_DAY - f.xp.n));
    if (gain > 0) { f.xp.n += gain; award(gain); }
    const t = f.tasks.find((x) => x.id === f.curTask);
    if (t) { t.done = (t.done || 0) + 1; }
    msg = gain > 0 ? `Xong ${totalMin} phút tập trung! +${gain} XP` : `Xong ${totalMin} phút tập trung! (đã đủ XP Focus hôm nay)`;
  } else if (was !== 'focus' && !skipped) msg = 'Hết giờ nghỉ. Vào việc nào!';
  const next = skipped && was === 'focus' ? (f.cycle % Math.max(1, CFG().every) === 0 ? 'long' : 'short') : nextModeAfter(was);
  f.mode = next; f.status = 'idle'; f.endsAt = 0; f.remaining = 0; f.pausedAt = 0; f.pauses = 0;
  await save('focus');
  if (msg) { toast(msg, 'good'); if (CFG().chime) FA.chime(was === 'focus' ? 'end' : 'start'); bus.dispatchEvent(new Event('rewards')); }
  emit();
  if (CFG().auto && !skipped) setTimeout(() => { if (F().status === 'idle') start(); }, 1200);
}
// Gọi mỗi giây: hết giờ thì chuyển pha; tạm dừng quá lâu thì bỏ phiên.
export function tick() {
  const f = F(), now = Date.now();
  if (f.status === 'running' && f.endsAt <= now) { complete(false); return; }
  if (f.status === 'paused' && f.mode === 'focus' && f.pausedAt && now - f.pausedAt > PAUSE_LIMIT) {
    f.status = 'idle'; f.remaining = 0; f.pausedAt = 0; save('focus'); toast('Tạm dừng quá 15 phút, phiên Focus đã bị hủy.', 'bad'); emit();
  }
  if (f.status !== 'idle') document.title = `${fmt(remainingMs(now))} · ${f.status === 'paused' ? 'Tạm dừng' : MODES[f.mode]} · Ép Học`;
  else if (document.title.includes('·') && /^\d\d:\d\d/.test(document.title)) document.title = 'Ép Học';
  emit();
}
let timer = 0;
export function initFocus() {
  if (timer) return;
  timer = setInterval(tick, 1000); tick();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}

// ----- việc cần làm -----
export function addTask(text, est = 1) {
  const f = F(), t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: String(text).trim().slice(0, 120), est: Math.max(1, Math.min(12, est | 0 || 1)), done: 0, fin: false };
  if (!t.t) return null; f.tasks.push(t); if (!f.curTask) f.curTask = t.id; save('focus'); emit(); return t;
}
export function toggleTask(id) {
  const f = F(), t = f.tasks.find((x) => x.id === id); if (!t) return;
  t.fin = !t.fin;
  if (t.fin) { if (!t.xp) { t.xp = 1; const k = todayKey(); if (f.xp.day !== k) f.xp = { day: k, n: 0 }; if (f.xp.n < XP_CAP_PER_DAY) { f.xp.n += 3; award(3); } } if (f.curTask === id) f.curTask = (f.tasks.find((x) => !x.fin && x.id !== id) || {}).id || ''; }
  save('focus'); emit();
}
export function setCurrent(id) { F().curTask = id; save('focus'); emit(); }
export function removeTask(id) { const f = F(); f.tasks = f.tasks.filter((x) => x.id !== id); if (f.curTask === id) f.curTask = (f.tasks.find((x) => !x.fin) || {}).id || ''; save('focus'); emit(); }
export function clearDone() { const f = F(); f.tasks = f.tasks.filter((x) => !x.fin); save('focus'); emit(); }

// ----- thống kê -----
export function lastDays(n = 7) {
  const out = [], f = F(); const base = new Date(todayKey() + 'T00:00:00');
  for (let i = n - 1; i >= 0; i--) { const d = new Date(base); d.setDate(d.getDate() - i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); out.push({ k, wd: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()], min: (f.log[k] || {}).min || 0, sessions: (f.log[k] || {}).sessions || 0 }); }
  return out;
}
export const todayMin = () => (F().log[todayKey()] || {}).min || 0;
