// Phiên 20 phút: A (ôn → học → game), B (speaking/writing → xếp câu), C (thưởng).
import { h, clear, chip, icon } from '../ui.js';
import { state, save, getDay, planDayFor } from '../store.js';
import { PLAN14 } from '../../data/content.js';
import { award, finishQuest, coachSay } from '../core.js';
import { fmtClock } from '../dates.js';
import { review } from './review.js';
import { learn, todaysNewIds } from './learn.js';
import { GAMES, builder } from './games.js';
import { speaking } from './speaking.js';
import { writing } from './writing.js';
import { listen, part5 } from './listening.js';
import { eq, ct } from './skills.js';
import { dueIds } from '../srs.js';
import { finishScreen } from './common.js';

const MAINT = { A: 'reflex10', B: { speak: ['OP2'] }, C: { listen: 5, part5: 5 }, note: 'Giai đoạn duy trì.' };

export function planForToday() {
  const pd = planDayFor();
  return pd >= 1 && pd <= 14 ? PLAN14[pd] : MAINT;
}
export function sessionKind() {
  const n = getDay().sessions;
  return n === 0 ? 'A' : n === 1 ? 'B' : 'C';
}
export const KIND_LABEL = { A: 'Phiên A · ôn → học → game', B: 'Phiên B · Speaking/Writing', C: 'Phiên thưởng C · nghe + EQ/phản biện' };

function buildBlocks(kind, plan) {
  const b = [];
  if (kind === 'A') {
    const hasLeech = Object.values(state().srs).some((e) => e.lapses >= 3);
    b.push({ t: 'review', label: 'Ôn thẻ', leech: !!plan.leech && hasLeech });
    if (todaysNewIds().length) b.push({ t: 'learn', label: 'Học từ mới' });
    b.push({ t: 'game', g: plan.A, label: 'Game' });
  } else if (kind === 'B') {
    const P = plan.B || {};
    if (P.speak) b.push({ t: 'speak', ids: P.speak, label: 'Speaking' });
    if (P.write) b.push({ t: 'write', spec: P.write, label: 'Writing' });
    b.push({ t: 'builder', label: 'Xếp câu' });
  } else {
    const C = plan.C || {};
    if (C.listen) b.push({ t: 'listen', n: C.listen, label: 'Nghe' });
    if (C.part5) b.push({ t: 'part5', n: C.part5, label: 'Part 5' });
    if (C.eq) b.push({ t: 'eq', id: C.eq, label: 'EQ' });
    if (C.ct) b.push({ t: 'ct', k: C.ct, label: 'Phản biện' });
    b.push({ t: 'review', label: 'Ôn thẻ', limit: 8 });
  }
  return b;
}
const CT_BY = { 1: { mode: 'fallacy', n: 4 }, 2: { mode: 'prep' }, 3: { mode: 'socrates' } };

function run(b, host) {
  const e = { embedded: true };
  switch (b.t) {
    case 'review': return review(host, { ...e, limit: b.limit || 15, leechOnly: !!b.leech, title: b.leech ? 'Ôn thẻ khó' : 'Ôn thẻ' });
    case 'learn': return learn(host, e);
    case 'game': return GAMES[b.g].fn(host, e);
    case 'speak': return speaking(host, { ...e, ids: b.ids });
    case 'write': return writing(host, { ...e, ...b.spec });
    case 'builder': return builder(host, e);
    case 'listen': return listen(host, { ...e, n: b.n });
    case 'part5': return part5(host, { ...e, n: b.n });
    case 'eq': return eq(host, { ...e, id: b.id });
    case 'ct': return ct(host, { ...e, ...(CT_BY[b.k] || CT_BY[1]) });
  }
}

export async function session(root) {
  const st = state(), s = st.settings, d = getDay();
  // đang nghỉ giữa phiên?
  if (d.lastEnd && Date.now() < d.lastEnd + s.breakMinutes * 60e3 && d.sessions > 0 && d.sessions < 9) {
    const skip = await breakScreen(root, d.lastEnd + s.breakMinutes * 60e3);
    if (!root.isConnected) return;
    void skip;
  }
  const kind = sessionKind();
  const plan = planForToday();
  const blocks = buildBlocks(kind, plan);
  const t0 = Date.now();
  const clock = h('span', { class: 'sess-clock', text: fmtClock(s.sessionMinutes * 60) });
  const steps = h('div', { class: 'steps' }, blocks.map(() => h('div', { class: 'step' })));
  const content = h('div');
  clear(root);
  root.append(h('div', { class: 'sess-top' }, clock, steps, chip(KIND_LABEL[kind].split(' · ')[0])), plan.note && kind === 'A' ? h('p', { class: 'muted small', text: plan.note }) : null, content);
  const iv = setInterval(() => {
    if (!root.isConnected) return clearInterval(iv);
    const left = s.sessionMinutes * 60 - Math.round((Date.now() - t0) / 1000);
    clock.textContent = (left < 0 ? '+' : '') + fmtClock(Math.abs(left));
    clock.style.color = left < 120 ? (left < 0 ? 'var(--danger)' : 'var(--warn)') : '';
  }, 1000);

  for (let i = 0; i < blocks.length; i++) {
    steps.children[i].classList.add('now');
    const host = h('div'); clear(content); content.append(host);
    await run(blocks[i], host);
    if (!root.isConnected) { clearInterval(iv); return; }
    steps.children[i].classList.remove('now'); steps.children[i].classList.add('done');
  }
  clearInterval(iv);
  const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
  d.sessions++; d.minutes += mins; d.lastEnd = Date.now();
  award(50);
  const questNow = d.sessions >= s.sessionsRequired ? finishQuest() : false;
  await save('days');
  clear(root);
  const line = coachSay(questNow ? 'done' : 'combo', { combo: st.profile.bestCombo });
  await finishScreen(root, {
    title: questNow ? 'Nhiệm vụ hôm nay xong! Trang đã được mở khóa.' : `Xong phiên ${d.sessions}`,
    lines: [`${mins} phút · +50 XP` + (questNow ? ' · +thưởng nhiệm vụ' : ''), '“' + line + '”', d.sessions < s.sessionsRequired ? `Còn ${s.sessionsRequired - d.sessions} phiên bắt buộc. Nghỉ ${s.breakMinutes} phút rồi làm tiếp.` : 'Bạn có thể làm thêm phiên thưởng nếu còn sức.'],
    label: d.sessions < s.sessionsRequired ? 'Nghỉ giữa phiên' : 'Về trang chủ',
  });
  if (!root.isConnected) return;
  if (d.sessions < s.sessionsRequired) return session(root);
  location.hash = '#/home';
}

function breakScreen(root, until) {
  return new Promise((resolve) => {
    clear(root);
    const clk = h('div', { class: 'big-num mono' });
    const btn = h('button', { class: 'btn accent big', text: 'Tiếp phiên kế', disabled: true, onclick: () => { clearInterval(iv); resolve(); } });
    const skipBtn = h('button', { class: 'link hidden', text: 'Bỏ qua nghỉ', onclick: () => { clearInterval(iv); resolve(); } });
    const firstEnd = getDay().lastEnd;
    const iv = setInterval(() => {
      if (!root.isConnected) { clearInterval(iv); return resolve(); }
      const left = Math.round((until - Date.now()) / 1000);
      clk.textContent = fmtClock(left);
      if (left <= 0) { btn.disabled = false; clk.textContent = '0:00'; }
      if (Date.now() - firstEnd > 3 * 60e3) skipBtn.classList.remove('hidden');
    }, 500);
    root.append(h('div', { class: 'card hero stack', style: { textAlign: 'center' } }, h('div', { class: 'eyebrow', text: 'Nghỉ giữa phiên' }), clk,
      h('p', { class: 'muted', text: 'Đứng dậy, uống nước, nhìn ra xa. Não cần nghỉ để ghi nhớ.' }), btn, skipBtn));
  });
}
void icon;
