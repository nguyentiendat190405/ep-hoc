import { h, clear, noPaste, progress, setProgress, icon, chip } from '../ui.js';
import { state, getDay, save } from '../store.js';
import { card, buildQueue, grade } from '../srs.js';
import { award } from '../core.js';
import { typedMatches } from '../text.js';
import { sfx } from '../media.js';
import { finishScreen, speakBtn, pageHead, alive } from './common.js';

const CAP = 3;

export async function review(root, { limit = 15, kinds = ['v', 'c'], leechOnly = false, embedded = false, title = 'Ôn thẻ' } = {}) {
  const queue = buildQueue({ limit, kinds, leechOnly });
  if (!queue.length) {
    await finishScreen(root, { title: 'Không có thẻ đến hạn', lines: ['Hôm nay chưa có gì cần ôn. Học từ mới để có thẻ mà ôn.'], embedded });
    return { n: 0, correct: 0 };
  }
  const total = queue.length;
  const graded = new Set();
  const retries = {};
  let done = 0, correct = 0, xp = 0;
  const bar = progress(0);
  while (queue.length && alive(root)) {
    const id = queue.shift();
    const c = card(id);
    if (!c) continue;
    const e = state().srs[id];
    const g = await ask(root, c, e, bar, `${title} · ${done + 1}/${total}`);
    if (g === null) break; // rời màn
    const first = !graded.has(id);
    if (first) { graded.add(id); grade(id, g); done++; }
    if (g > 0) { correct++; xp += award(g === 2 ? 6 : 5); } else { xp += award(1); retries[id] = (retries[id] || 0) + 1; if (retries[id] <= CAP) queue.splice(Math.min(3, queue.length), 0, id); }
    const d = getDay();
    d.reviews++; if (g > 0) d.correct++;
    setProgress(bar, (done / total) * 100);
  }
  save('days');
  if (!alive(root)) return { n: done, correct };
  await finishScreen(root, { title: `${title}: xong`, lines: [`${correct}/${done} thẻ nhớ được. +${xp} XP.`], embedded });
  return { n: done, correct };
}

function ask(root, c, e, bar, head) {
  return new Promise((resolve) => {
    clear(root);
    const production = c.kind === 'v' && e.box >= 3;
    const reverse = c.kind === 'c' && e.box >= 3;
    const front = production ? c.back : reverse ? c.back : c.front;
    const lang = reverse || production ? 'vi' : c.kind === 'z' ? 'zh-CN' : 'en-US';
    const gradeRow = h('div', { class: 'row gap center hidden', style: { marginTop: '14px' } });
    let revealed = false;
    const answerText = production ? c.front : reverse ? c.front : c.back;

    const frontFace = h('div', { class: 'face' },
      h('div', { class: 'eyebrow', text: production ? 'Gõ từ tiếng Anh' : reverse ? 'Nói câu này bằng tiếng Anh' : 'Nhớ nghĩa' }),
      h('div', { class: 'word' + (c.kind === 'z' ? ' han' : ''), style: c.kind === 'c' || production ? { fontSize: '26px' } : null, text: front }),
      !production && !reverse && c.pos ? h('div', { class: 'pos', text: c.pos }) : null,
      !production && !reverse ? speakBtn(c.kind === 'z' ? c.front : c.front, c.kind === 'z' ? 'zh-CN' : 'en-US') : null);
    const backBits = [h('div', { class: 'word', style: { fontSize: c.kind === 'c' ? '24px' : '34px' }, text: production || reverse ? c.front : c.back })];
    if (c.kind === 'z') backBits.push(h('div', { class: 'muted', text: c.py }));
    if (c.ex) backBits.push(h('div', { class: 'muted', text: '“' + c.ex + '”' }));
    if (production) backBits.push(h('div', { class: 'muted', text: c.back }));
    const backFace = h('div', { class: 'face back' }, ...backBits, !reverse || true ? speakBtn(c.kind === 'z' ? c.front : c.front, c.kind === 'z' ? 'zh-CN' : 'en-US') : null);
    const flip = h('div', { class: 'flip' }, h('div', { class: 'flip-inner' }, frontFace, backFace));

    const cleanup = () => document.removeEventListener('keydown', onKey);
    const finish = (g) => { cleanup(); resolve(g); };
    const reveal = () => { revealed = true; flip.classList.add('on'); };

    let input = null, checkBtn = null;
    if (production) {
      input = noPaste(h('input', { class: 'input', placeholder: 'Gõ rồi nhấn Enter…', autocomplete: 'off', style: { marginTop: '14px' } }));
      checkBtn = h('button', { class: 'btn accent', text: 'Kiểm tra', onclick: () => check() });
    }
    const check = () => {
      if (revealed) return;
      const ok = typedMatches(input.value, c.front);
      reveal(); input.disabled = true; checkBtn.classList.add('hidden');
      ok ? sfx.ok() : sfx.bad();
      gradeRow.classList.remove('hidden');
      gradeRow.replaceChildren(h('button', { class: 'btn accent', text: ok ? 'Đúng. Tiếp (Enter)' : 'Sai. Tiếp (Enter)', onclick: () => finish(ok ? 1 : 0) }));
      pending = ok ? 1 : 0;
    };
    let pending = null;
    const showGrades = () => {
      reveal();
      gradeRow.classList.remove('hidden');
      gradeRow.replaceChildren(
        h('button', { class: 'btn', text: '1 · Quên', onclick: () => finish(0) }),
        h('button', { class: 'btn accent', text: '2 · Nhớ', onclick: () => finish(1) }),
        h('button', { class: 'btn', text: '3 · Dễ', onclick: () => finish(2) }));
    };
    function onKey(ev) {
      if (ev.isComposing) return;
      if (production) {
        if (ev.key === 'Enter') { ev.preventDefault(); revealed ? finish(pending) : check(); }
        return;
      }
      if (ev.target && /input|textarea/i.test(ev.target.tagName)) return;
      if (ev.code === 'Space') { ev.preventDefault(); if (!revealed) showGrades(); }
      else if (revealed && ev.key === '1') finish(0);
      else if (revealed && ev.key === '2') finish(1);
      else if (revealed && ev.key === '3') finish(2);
    }
    document.addEventListener('keydown', onKey);

    root.append(
      h('div', { class: 'row between' }, h('span', { class: 'muted', text: head }), chip(`Hộp ${e.box}`), ),
      bar,
      h('div', { style: { height: '16px' } }),
      flip,
      production ? h('div', {}, input, h('div', { class: 'row end' }, checkBtn)) : h('div', { class: 'row center', style: { marginTop: '14px' } }, h('button', { class: 'btn', text: 'Lật thẻ (Space)', onclick: showGrades })),
      gradeRow);
    if (input) input.focus();
    // rời màn → hủy
    const watcher = setInterval(() => { if (!root.isConnected) { clearInterval(watcher); cleanup(); resolve(null); } }, 700);
  });
}

export async function reviewScreen(root, args = []) {
  const convo = args[0] === 'convo';
  root.append(pageHead('Ôn thẻ', convo ? 'Ôn câu giao tiếp' : 'Ôn thẻ đến hạn'));
  const host = h('div'); root.append(host);
  await review(host, { limit: 40, kinds: convo ? ['c'] : ['v', 'c'], title: convo ? 'Giao tiếp' : 'Ôn thẻ' });
  if (root.isConnected) location.hash = '#/home';
}
void icon;
