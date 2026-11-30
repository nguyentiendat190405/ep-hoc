import { load, state, getDay, save } from './store.js';
import { computeLock, focusBlock } from './lock.js';
import { remainingMs, fmt, MODES } from './focus.js';
import { reconcileStreak, levelFromXp, coachSay, daysLeft } from './core.js';
import { applyPendingDisable, useTicket, startLazyDay, useHardDay, ticketsLeft } from './actions.js';
import { fmtDay } from './dates.js';
import { h, icon, progress, clear } from './ui.js';

const root = document.getElementById('root');
let coach = '';

function openApp(hash) {
  chrome.tabs.create({ url: chrome.runtime.getURL('app.html') + hash });
  window.close();
}

function render() {
  const st = state(), s = st.settings, d = getDay();
  clear(root);
  if (!st.profile.onboarded) {
    root.append(h('div', { class: 'pop' }, h('h2', { text: 'Ép Học' }), h('p', { class: 'muted', text: 'Cài đặt lần đầu mất khoảng 3 phút.' }),
      h('button', { class: 'btn accent big full', text: 'Bắt đầu thiết lập', onclick: () => openApp('#/onboarding') })));
    return;
  }
  const lk = computeLock(st);
  const dl = daysLeft();
  const pct = Math.min(100, (d.sessions / Math.max(1, s.sessionsRequired)) * 100);
  const nextLabel = d.sessions >= s.sessionsRequired ? 'Phiên thưởng' : `Bắt đầu phiên ${d.sessions + 1} · ${s.sessionMinutes}'`;
  const left = lk.reason === 'pass' ? Math.ceil((lk.until - Date.now()) / 60000) : 0;
  root.append(h('div', { class: 'pop' },
    h('div', { class: 'row between' },
      h('strong', { class: 'brand', text: 'ÉP HỌC' }),
      h('div', { class: 'row gap' }, h('span', { class: 'chip warn' }, icon('flame', 14), ' ' + st.streak.current), h('span', { class: 'chip' }, 'Lv' + levelFromXp(st.profile.xp)))),
    h('div', { class: 'card countdown' },
      h('div', { class: 'big-num' + (dl <= 7 ? ' warn' : ''), text: String(dl) }),
      h('div', { class: 'muted', text: 'ngày tới kỳ thi · ' + fmtDay(s.examDate) })),
    h('div', { class: 'row between' }, h('span', { text: 'Nhiệm vụ hôm nay' }), h('span', { class: 'muted', text: `${d.sessions}/${s.sessionsRequired} phiên` })),
    progress(pct),
    h('p', { class: 'coach-line small', text: '“' + coach + '”' }),
    h('button', { class: 'btn accent big full', onclick: () => openApp('#/session') }, icon('play', 16), ' ' + nextLabel),
    h('div', { class: 'row center gap small' },
      h('button', { class: 'link', text: 'Ngày lười', onclick: async () => { if (await startLazyDay()) openApp('#/lazy'); } }), '·',
      h('button', { class: 'link', text: 'Ngày khó khăn', onclick: async () => { if (await useHardDay()) render(); } }), '·',
      h('button', { class: 'link', text: 'Mở app', onclick: () => openApp('#/home') })),
    (() => { const f = st.focus, run = f.status !== 'idle', fb = focusBlock(st, Date.now());
      return h('button', { class: 'btn full' + (run ? ' accent' : ''), onclick: () => openApp('#/focus') }, icon('timer', 16),
        run ? ` ${MODES[f.mode]} · ${fmt(remainingMs())}${f.status === 'paused' ? ' (tạm dừng)' : ''}${fb.on ? ' · đang chặn' : ''}` : ' Focus · Pomodoro'); })(),
    h('div', { class: 'lockbar ' + (lk.locked ? 'on' : '') },
      icon('lock', 14),
      h('span', { text: lk.locked ? ` Đang chặn ${s.enforce.blocklist.length} trang` : lk.reason === 'pass' ? ` Vé khẩn cấp còn ${left} phút` : lk.reason === 'off' ? ' Chưa bật chặn' : ' Đã mở khóa hôm nay' }),
      lk.locked && ticketsLeft() > 0 ? h('button', { class: 'link', text: ` · Vé KC (${ticketsLeft()})`, onclick: async () => { if (await useTicket()) render(); } }) : null)));
}

(async () => {
  await load();
  await applyPendingDisable();
  reconcileStreak();
  getDay();
  await save('days', 'streak');
  coach = coachSay(getDay().sessions >= state().settings.sessionsRequired ? 'done' : 'open');
  render();
})();
