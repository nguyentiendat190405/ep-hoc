// Thú cưng đồng hành, thông báo lên cấp/chuỗi và cầu nối giữa sự kiện XP với phần thưởng.
import { h, icon, toast } from './ui.js';
import { state, getDay } from './store.js';
import { bus, levelFromXp, levelProgress, dailyGoal, titleFor } from './core.js';
import { petById, petSvg, HIDDEN_PET } from './pets.js';
import { syncRolls, activePetId, petName, MILESTONE_LEVELS, dailyGift } from './rewards.js';
import { milestone, banner, kiss, fireworks, confetti } from './fx.js';
import { revealOverlay } from './petcard.js';
import { save } from './store.js';

import * as CR from './critter.js';
let previewId = '';
const curPet = () => previewId || activePetId();
export function setPreviewPet(id) { previewId = id || ''; refreshPet(); }

function ctxLine() {
  const st = state(), r = st.rewards, d = getDay(), left = Math.max(0, dailyGoal() - (d.earned || 0));
  const pool = [];
  if (r.rolls > 0) pool.push(`Cậu có ${r.rolls} túi mù chưa xé kìa! Vào mục Phần thưởng đi.`);
  if (left > 0) pool.push(`Còn ${left} XP nữa là giữ được chuỗi hôm nay.`);
  else pool.push(`Hôm nay đã giữ chuỗi rồi. Giỏi quá!`);
  if (st.streak.current >= 3) pool.push(`Chuỗi ${st.streak.current} ngày rồi, đừng để đứt nha.`);
  const p = petById(curPet());
  if (p) pool.push(...p.lines, ...p.lines);
  return pool[Math.floor(Math.random() * pool.length)];
}
const say = (t, ms) => CR.say(t, ms);
const hop = () => CR.hop();

export function refreshPet() {
  const s = state().settings, id = curPet();
  const shell = document.getElementById('shell');
  const show = (previewId || s.petsEnabled !== false) && id && !(shell && shell.classList.contains('focus'));
  if (!show) { CR.unmount(); return; }
  CR.mount(id, { preview: !!previewId, ctx: ctxLine, changed: () => onChangeCb && onChangeCb() });
}
let onChangeCb = null;

function levelToast(from, to, got) {
  const old = document.querySelector('.lvl-toast'); if (old) old.remove();
  const bx = h('div', { class: 'lvl-toast' },
    h('div', { class: 'lt-badge' }, icon('bolt', 20)),
    h('div', { class: 'lt-txt' }, h('strong', { text: `Lên cấp ${to}!` }), h('div', { class: 'small', text: `${titleFor(to)}${got ? ` · +${got} túi mù` : ''}` })),
    got ? h('a', { class: 'btn sun sm', href: '#/rewards', text: 'Xé túi', onclick: () => bx.remove() }) : null,
    h('button', { class: 'link', 'aria-label': 'Đóng', text: '×', onclick: () => bx.remove() }));
  document.body.append(bx);
  setTimeout(() => bx.classList.add('out'), 7000); setTimeout(() => bx.remove(), 7500);
  void from;
}

async function onLevelUp(e) {
  const { from, to } = e.detail;
  const res = await syncRolls();
  levelToast(from, to, res.granted);
  hop(); say(`Lên cấp ${to} rồi! ${res.granted ? 'Có túi mù mới đó.' : ''}`);
  const hit = MILESTONE_LEVELS.filter((m) => m > from && m <= to).pop();
  if (hit) milestone(`Cột mốc Lv ${hit}!`, hit >= 50);
  else if (state().settings.celebrations !== false && !state().settings.reduceMotion) fireworks(3);
  if (res.cosmic) ceremony();
  refreshPet();
}
function ceremony() {
  setTimeout(async () => {
    await revealOverlay(HIDDEN_PET, { title: 'CẤP 200 · HUYỀN THOẠI', sub: 'Bạn đã chạm tới cấp tối đa. Phần thưởng cuối cùng đã tìm đến bạn.', fx: () => { milestone('CẤP 200!', true); setTimeout(() => { kiss(); confetti(); }, 1200); } });
    state().rewards.cosmicSeen = true; save('rewards'); refreshPet();
  }, 900);
}
function onStreak(e) {
  const { current, milestone: ms, gotFreeze } = e.detail;
  const gift = dailyGift();
  const r = state().rewards, key = 's' + current; let bonus = 0;
  if (ms && !(r.claimed || {})[key]) { r.claimed = r.claimed || {}; r.claimed[key] = 1; r.rolls++; bonus = 1; save('rewards'); }
  toast(`Chuỗi ${current} ngày! +${gift} bánh thưởng${bonus ? ', +1 túi mù' : ''}${gotFreeze ? ', +1 băng giữ chuỗi' : ''}.`, 'good');
  hop(); say(`Chuỗi ${current} ngày rồi nha!`);
  if (ms) milestone(`Chuỗi ${current} ngày!`, current >= 30);
}

export function initRewardsUI(onXp) {
  onChangeCb = () => onXp && onXp();
  bus.addEventListener('xp', (e) => { if (e.detail.delta > 0) hop(); onXp && onXp(e.detail); });
  bus.addEventListener('rewards', () => onXp && onXp());
  bus.addEventListener('levelup', onLevelUp);
  bus.addEventListener('streak', onStreak);
  syncRolls().then((res) => { if (res.granted) levelToast(0, res.level, res.granted); if (res.cosmic || state().rewards.cosmicSeen === false) ceremony(); refreshPet(); });
  refreshPet();
  void levelFromXp; void levelProgress; void banner;
}
