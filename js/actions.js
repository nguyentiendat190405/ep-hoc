// Các lối thoát có ma sát: vé khẩn cấp, ngày khó khăn, ngày lười, tắt cưỡng chế.
import { state, save, getDay, todayKey } from './store.js';
import { addDays, daysBetween } from './dates.js';
import { confirmTyped, toast } from './ui.js';
import { award } from './core.js';

export const TICKET_PHRASE = 'Tôi tự chọn mở khóa và chịu trách nhiệm với deadline của mình';
export const DISABLE_PHRASE = 'Tôi muốn tắt chế độ ép học và tự chịu trách nhiệm';

export function ticketsLeft() {
  return Math.max(0, 2 - getDay().emergencyUsed);
}
export async function useTicket() {
  if (ticketsLeft() <= 0) { toast('Hôm nay hết vé khẩn cấp.', 'bad'); return false; }
  const ok = await confirmTyped('Vé khẩn cấp: mở khóa 15 phút', TICKET_PHRASE, 60);
  if (!ok) return false;
  const st = state(), d = getDay();
  d.emergencyUsed++;
  st.lock.passUntil = Date.now() + 15 * 60e3;
  st.lock.emergencyLog.push({ ts: Date.now(), day: todayKey() });
  st.lock.emergencyLog = st.lock.emergencyLog.slice(-30);
  award(-30);
  await save('lock', 'days');
  toast('Đã mở 15 phút. Trừ 30 XP, streak không mất.');
  return true;
}
// Phiên nhanh 3 phút: làm xong thì mở khóa ngắn (tối đa 2 lần/ngày). Không tính là phiên nhiệm vụ.
export const quickLeft = () => Math.max(0, 2 - (getDay().quickUsed || 0));
export async function grantQuickPass() {
  const d = getDay();
  if (quickLeft() <= 0) return false;
  d.quickUsed = (d.quickUsed || 0) + 1;
  const mins = state().settings.miniPassMinutes || 10;
  state().lock.passUntil = Math.max(state().lock.passUntil || 0, Date.now() + mins * 60e3);
  await save('days', 'lock');
  return mins;
}
// Ngoại lệ cuộc gọi/nhắn việc thật: chỉ mở đúng 1 trang trong thời gian ngắn, phải ghi mục đích, tối đa 2 lần/ngày.
export const callsLeft = () => Math.max(0, 2 - (getDay().callUsed || 0));
export async function startCall(domain, task, minutes) {
  if (callsLeft() <= 0) { toast('Hôm nay hết lượt ngoại lệ cuộc gọi.', 'bad'); return false; }
  const d = getDay(), lk = state().lock;
  d.callUsed = (d.callUsed || 0) + 1;
  lk.callDomain = domain; lk.callTask = task; lk.callUntil = Date.now() + Math.min(30, Math.max(5, minutes)) * 60e3; lk.callPending = true;
  await save('days', 'lock');
  return true;
}
export async function finishCall(phrase) {
  const st = state();
  if (phrase && phrase.trim()) { st.notes.push({ id: 'n_' + Date.now(), itemId: 'call', deck: 'call', typed: phrase.trim(), own: st.lock.callTask, createdAt: Date.now() }); await save('notes'); }
  st.lock.callPending = false; st.lock.callUntil = 0; st.lock.callDomain = '';
  await save('lock');
}

function recentCount(list, n = 7) {
  const t = todayKey();
  return list.filter((d) => daysBetween(d, t) < n && daysBetween(d, t) >= 0).length;
}
export function canHardDay() { return recentCount(state().lock.hardDays) < 1; }
export function canLazyDay() { return recentCount(state().lock.lazyDays) < 2; }

export async function useHardDay() {
  if (!canHardDay()) { toast('Ngày khó khăn tối đa 1 lần mỗi 7 ngày.', 'bad'); return false; }
  const ok = await confirmTyped('Ngày khó khăn (ốm, tâm trạng tệ)', 'Hôm nay tôi nghỉ và sẽ quay lại vào ngày mai', 5);
  if (!ok) return false;
  const d = getDay();
  d.mode = 'hard';
  state().lock.hardDays.push(todayKey());
  await save('days', 'lock');
  toast('Nghỉ ngơi đi. Chuỗi được đóng băng, không mất.');
  return true;
}
export async function startLazyDay() {
  if (!canLazyDay()) { toast('Ngày lười tối đa 2 lần mỗi 7 ngày.', 'bad'); return false; }
  const d = getDay();
  d.mode = 'lazy';
  const l = state().lock.lazyDays;
  if (!l.includes(todayKey())) l.push(todayKey());
  await save('days', 'lock');
  return true;
}
export async function requestDisable() {
  const ok = await confirmTyped('Tắt chế độ ép học (có hiệu lực sau 5 phút)', DISABLE_PHRASE, 0);
  if (!ok) return false;
  state().settings.enforce.pendingDisableAt = Date.now() + 5 * 60e3;
  await save('settings');
  toast('Sẽ tắt sau 5 phút. Bạn có thể hủy trong Cài đặt.');
  return true;
}
export async function cancelDisable() {
  state().settings.enforce.pendingDisableAt = null;
  await save('settings');
}
// Áp dụng lệnh tắt đã tới hạn (gọi khi mở app/popup).
export async function applyPendingDisable() {
  const e = state().settings.enforce;
  if (e.pendingDisableAt && Date.now() >= e.pendingDisableAt) {
    e.enabled = false; e.pendingDisableAt = null;
    await save('settings');
  }
}
export { addDays };
