// Hàm thuần: dùng chung cho service worker, app, popup và trang chặn.
import { dayKey } from './dates.js';

export function toMin(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
}
export function inWindow(now, from, to) {
  const d = new Date(now);
  const m = d.getHours() * 60 + d.getMinutes();
  const a = toMin(from), b = toMin(to);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
export function enforcementOn(settings, now = Date.now()) {
  const e = (settings && settings.enforce) || {};
  return !!e.enabled && !(e.pendingDisableAt && now >= e.pendingDisableAt);
}
export function computeLock(state, now = Date.now()) {
  const s = state.settings;
  if (!s || !enforcementOn(s, now)) return { locked: false, reason: 'off' };
  const e = s.enforce;
  const key = dayKey(now, (s.dev && s.dev.dayOffset) || 0);
  const t = (state.days && state.days[key]) || {};
  if (!inWindow(now, e.activeFrom, e.activeTo)) return { locked: false, reason: 'offhours' };
  if (t.mode === 'hard') return { locked: false, reason: 'hard' };
  if (t.questDone) return { locked: false, reason: 'done' };
  if (t.mode === 'lazy' && t.minDone) return { locked: false, reason: 'lazydone' };
  const pass = (state.lock && state.lock.passUntil) || 0;
  if (now < pass) return { locked: false, reason: 'pass', until: pass };
  const cu = (state.lock && state.lock.callUntil) || 0;
  if (now < cu && state.lock.callDomain) return { locked: true, reason: 'quest', exempt: state.lock.callDomain, callUntil: cu };
  return { locked: true, reason: 'quest' };
}

// Chặn trong lúc đang Focus (pha tập trung đang chạy và bật chặn).
export function focusBlock(state, now = Date.now()) {
  const f = state && state.focus;
  if (!f || !f.cfg || !f.cfg.block) return { on: false };
  if (f.status === 'running' && f.mode === 'focus' && f.endsAt > now) return { on: true, until: f.endsAt, list: f.cfg.blocklist || [] };
  // tạm dừng vẫn chặn (tối đa 15 phút), muốn thoát phải dừng sớm và gõ câu xác nhận
  if (f.status === 'paused' && f.mode === 'focus' && f.pausedAt && now < f.pausedAt + 15 * 60e3) return { on: true, until: f.pausedAt + 15 * 60e3, list: f.cfg.blocklist || [] };
  return { on: false };
}
