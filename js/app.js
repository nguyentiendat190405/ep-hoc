import { load, state, watch, save, getDay } from './store.js';
import { reconcileStreak, levelProgress, titleFor, dailyGoal } from './core.js';
import { initRewardsUI, refreshPet, setPreviewPet } from './companion.js';
import { rewardsScreen } from './screens/rewards.js';
import { chatScreen } from './screens/chat.js';
import { focusScreen } from './screens/focus.js';
import { initFocus } from './focus.js';
import * as YT from './ytplayer.js';
import * as kho from './kho.js';
import { rebuildCards } from './srs.js';
import { applyPendingDisable } from './actions.js';
import { h, clear, icon, $, progress } from './ui.js';
import { home } from './screens/home.js';
import { session } from './screens/session.js';
import { learnScreen } from './screens/learn.js';
import { reviewScreen } from './screens/review.js';
import { gamesScreen } from './screens/games.js';
import { speakingScreen } from './screens/speaking.js';
import { writingScreen } from './screens/writing.js';
import { listeningScreen } from './screens/listening.js';
import { eqScreen, ctScreen, zhScreen } from './screens/skills.js';
import { khoScreen, mockScreen } from './screens/kho.js';
import { quickScreen, callScreen } from './screens/quick.js';
import { pathScreen } from './screens/path.js';
import { practiceScreen } from './screens/practice.js';
import { designScreen } from './screens/design.js';
import { donateScreen } from './screens/donate.js';
import { notesScreen, statsScreen, settingsScreen, onboardingScreen, lazyScreen, englishScreen } from './screens/misc.js';

const ROUTES = {
  home, session, learn: learnScreen, review: reviewScreen, games: gamesScreen,
  speaking: speakingScreen, writing: writingScreen, listening: listeningScreen,
  eq: eqScreen, ct: ctScreen, zh: zhScreen, notes: notesScreen, stats: statsScreen,
  settings: settingsScreen, onboarding: onboardingScreen, lazy: lazyScreen, en: englishScreen, donate: donateScreen, path: pathScreen, practice: practiceScreen, design: designScreen, kho: khoScreen, quick: quickScreen, call: callScreen, mock: mockScreen, rewards: rewardsScreen, chat: chatScreen, focus: focusScreen,
};
const NAV = [
  ['home', 'Hôm nay', 'home', ''], ['path', 'Lộ trình', 'map', 'tab-c-path'], ['practice', 'Luyện tập', 'target', 'tab-c-en'],
  ['design', 'Thiết kế tự học', 'sparkle', 'tab-c-eq'], ['focus', 'Focus', 'timer', 'tab-c-focus'], ['rewards', 'Phần thưởng', 'gift', 'tab-c-rw'], ['stats', 'Tiến độ', 'chart', 'tab-c-ct'], ['settings', 'Cài đặt', 'gear', ''],
];
const PARENT = { en: 'practice', ct: 'practice', eq: 'practice', zh: 'practice', games: 'practice', speaking: 'practice', writing: 'practice', listening: 'practice', review: 'practice', learn: 'practice', session: 'home', lazy: 'home', quick: 'home', call: 'home', notes: 'stats', chat: 'practice', kho: 'design', mock: 'path', donate: 'donate', onboarding: 'home' };

export function go(hash) { location.hash = hash; }
let token = 0;

function applyTheme() {
  const s = state().settings;
  document.documentElement.dataset.theme = s.theme === 'system' ? '' : s.theme;
  document.documentElement.dataset.motion = s.reduceMotion ? 'reduce' : '';
}

function navStats() {
  const st = state(), lp = levelProgress(st.profile.xp), d = getDay(), goal = dailyGoal(), earned = Math.min(goal, d.earned || 0);
  const rolls = st.rewards.rolls;
  return h('div', { id: 'nav-lv', class: 'nav-foot-in' },
    h('a', { class: 'nav-lv', href: '#/rewards', title: 'Phần thưởng' },
      h('div', { class: 'row between' }, h('strong', { text: `Lv ${lp.L}` }), h('span', { class: 'muted', text: titleFor(lp.L) })),
      progress(lp.pct),
      h('div', { class: 'row between muted' }, h('span', { text: lp.L >= 200 ? 'Cấp tối đa' : `${lp.into}/${lp.need} XP` }), rolls ? h('span', { class: 'chip acc', text: `${rolls} túi mù` }) : null)),
    h('div', { class: 'nav-lv' },
      h('div', { class: 'row between' }, h('span', { class: 'pill fire' }, icon('flame', 14), `${st.streak.current} ngày`), h('span', { class: 'small' + (earned >= goal ? '' : ' muted'), text: earned >= goal ? 'Đã giữ chuỗi' : `Hôm nay ${earned}/${goal} XP` })),
      progress((earned / goal) * 100, earned >= goal ? '' : 'bar-sun')));
}
export function refreshNavStats() { const el = document.getElementById('nav-lv'); if (el) el.replaceWith(navStats()); }

function renderNav(name) {
  name = PARENT[name] || name;
  const nav = clear($('#nav'));
  nav.append(h('div', { class: 'brand' }, h('span', { class: 'brand-mark' }, h('img', { src: 'icons/128.png', alt: '' })), h('span', {}, 'Ép ', h('b', { text: 'Học' }))));
  for (const [id, label, ico, cls] of NAV) nav.append(h('a', { class: `nav-item ${cls} ${name === id ? 'active' : ''}`, href: '#/' + id }, icon(ico, 17), label));
  nav.append(h('div', { class: 'nav-foot' }, navStats(),
    h('a', { class: `nav-coffee ${name === 'donate' ? 'active' : ''}`, href: '#/donate' }, icon('coffee', 15), 'Gửi cafe cho tác giả')));
}

async function route() {
  const my = ++token;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  let name = parts[0] || 'home';
  if (!state().profile.onboarded && name !== 'onboarding') { location.hash = '#/onboarding'; return; }
  if (!ROUTES[name]) name = 'home';
  window.scrollTo(0, 0);
  YT.detach();
  renderNav(name);
  const view = h('div', { class: 'route-in' });
  $('#view').replaceChildren(view);
  document.getElementById('shell').classList.toggle('focus', name === 'onboarding');
  setPreviewPet('');
  try {
    await ROUTES[name](view, parts.slice(1), () => my === token);
  } catch (e) {
    console.error(e);
    view.append(h('div', { class: 'card' }, h('h3', { text: 'Có lỗi xảy ra' }), h('p', { class: 'muted', text: String(e && e.message || e) }), h('a', { class: 'btn', href: '#/home', text: 'Về trang chủ' })));
  }
}

(async function boot() {
  await load();
  await kho.init();
  rebuildCards();
  await applyPendingDisable();
  const broke = reconcileStreak();
  getDay();
  await save('days', 'streak');
  applyTheme();
  state().__broke = broke;
  watch(() => { applyTheme(); renderNav((location.hash.replace(/^#\/?/, '').split('/')[0]) || 'home'); refreshPet(); });
  window.addEventListener('hashchange', route);
  initRewardsUI(refreshNavStats);
  initFocus();
  route();
})();
