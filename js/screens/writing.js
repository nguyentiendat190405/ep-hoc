// Writing studio: 3 dạng của TOEIC Writing, có đồng hồ và đếm từ. Cấm dán.
import { h, clear, noPaste, chip, progress, setProgress } from '../ui.js';
import { state, save, todayKey } from '../store.js';
import { WRITE_CHECK } from '../../data/content.js';
import { EMAILS, ESSAYS, WP, TEMPLATES, rubricCriteria, recordEvidence } from '../kho.js';
const tplText = (ids) => ids.map((id) => (TEMPLATES.find((t) => t.id === id) || {}).t).filter(Boolean);
import { award } from '../core.js';
import { fmtClock } from '../dates.js';
import { containsWord, wordCount } from '../text.js';
import { sfx } from '../media.js';
import { finishScreen, pageHead, alive } from './common.js';

function clockEl(sec, root) {
  const el = h('span', { class: 'sess-clock', text: fmtClock(sec) });
  const t0 = Date.now();
  const iv = setInterval(() => {
    if (!root.isConnected) return clearInterval(iv);
    const left = sec - Math.round((Date.now() - t0) / 1000);
    el.textContent = (left < 0 ? '+' : '') + fmtClock(Math.abs(left));
    el.style.color = left <= 60 ? 'var(--danger)' : '';
  }, 1000);
  return { el, elapsed: () => Math.round((Date.now() - t0) / 1000), stop: () => clearInterval(iv) };
}
function store(task, promptId, text, seconds, checks, extra = {}) {
  state().writing.push({ id: 'w_' + Date.now(), task, promptId, text, words: wordCount(text), seconds, checks, day: todayKey(), ...extra });
  save('writing');
}
function checklistBox(rubric) {
  const crit = rubricCriteria(rubric, WRITE_CHECK);
  const checks = crit.map(() => false);
  const el = h('div', {}, crit.map((t, i) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', onchange: (e) => (checks[i] = e.target.checked) }), t)));
  return { el, checks };
}
const tplList = (list) => h('details', {}, h('summary', { class: 'muted', text: 'Template gợi ý' }), h('ul', {}, (list || []).map((t) => h('li', { class: 'small', text: t }))));

// ----- Q1–5 -----
async function wpSet(root) {
  const set = WP;
  await new Promise((resolve) => {
    clear(root);
    const clk = clockEl(8 * 60, root);
    const inputs = set.map(() => noPaste(h('input', { class: 'input', autocomplete: 'off', placeholder: 'Viết 1 câu…' })));
    const out = h('div', { class: 'stack' });
    const submit = h('button', { class: 'btn accent', text: 'Nộp 5 câu', onclick: () => grade() });
    function grade() {
      clk.stop(); submit.classList.add('hidden');
      let ok = 0;
      set.forEach((w, i) => {
        const t = inputs[i].value.trim();
        const hasWords = w.words.every((x) => containsWord(t, x));
        const oneSentence = (t.match(/[.!?]/g) || []).length <= 1 && /[.!?]$/.test(t);
        const enough = wordCount(t) >= 6;
        const good = hasWords && oneSentence && enough;
        if (good) ok++;
        store('wp', w.id, t, clk.elapsed(), [hasWords, oneSentence, enough]);
        recordEvidence(w.id, hasWords && oneSentence && enough);
        out.append(h('div', { class: 'card' }, h('div', { class: 'row gap' }, chip(good ? 'Đạt' : 'Chưa đạt', good ? 'good' : 'bad'), h('span', { class: 'small muted', text: `${hasWords ? '' : 'Thiếu từ cho sẵn. '}${oneSentence ? '' : 'Cần đúng 1 câu có dấu kết câu. '}${enough ? '' : 'Quá ngắn (≥ 6 từ).'}` })),
          h('div', { class: 'model-box', style: { marginTop: '8px' }, text: 'Mẫu: ' + w.model })));
      });
      award(25); sfx.ok();
      out.append(h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: `Tiếp tục (đạt ${ok}/5)`, onclick: resolve })));
    }
    root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: 'Writing Q1–5 · Viết 1 câu theo cảnh với 2 từ cho sẵn (8 phút cho cả 5 câu)' }), clk.el),
      tplList(tplText(['t29', 't30', 't31', 't32'])),
      h('div', { class: 'stack', style: { marginTop: '12px' } }, set.map((w, i) => h('div', { class: 'card' }, h('div', { class: 'row between' }, h('strong', { text: `Câu ${i + 1}` }), chip(w.words.join(' + '), 'acc')), h('p', { class: 'muted', text: w.scene }), inputs[i]))),
      h('div', { class: 'row end' }, submit), out);
  });
}

// ----- Email -----
async function emailTask(root, id) {
  const E = EMAILS[id];
  await new Promise((resolve) => {
    clear(root);
    const clk = clockEl(10 * 60, root);
    const area = noPaste(h('textarea', { class: 'input', rows: 10, placeholder: 'Viết email trả lời…' }));
    const wc = h('span', { class: 'mono muted', text: '0 từ (mục tiêu 80–150)' });
    area.addEventListener('input', () => { const n = wordCount(area.value); wc.textContent = `${n} từ (mục tiêu 80–150)`; wc.style.color = n >= 80 && n <= 170 ? 'var(--success)' : ''; });
    const chk = checklistBox(E.rubric);
    const after = h('div', { class: 'hidden stack' });
    const submit = h('button', { class: 'btn accent', text: 'Nộp bài', onclick: () => {
      if (wordCount(area.value) < 20) return alert_('Viết ít nhất 20 từ rồi hãy nộp.');
      clk.stop(); area.disabled = true; submit.classList.add('hidden');
      store('email', id, area.value, clk.elapsed(), chk.checks);
      recordEvidence(id, chk.checks.filter(Boolean).length >= Math.ceil(chk.checks.length * 0.67));
      award(40); sfx.ok();
      after.classList.remove('hidden');
    } });
    const warn = h('div', { class: 'small', style: { color: 'var(--danger)' } });
    function alert_(m) { warn.textContent = m; }
    after.append(h('div', { class: 'eyebrow', text: 'Mẫu đáp án' }), h('div', { class: 'model-box', text: E.model }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp tục', onclick: resolve })));
    root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: E.label + ' · 10 phút' }), clk.el),
      h('div', { class: 'card stack', style: { marginTop: '12px' } }, h('div', { class: 'muted small', text: `From: ${E.from}\nSubject: ${E.subject}` }), h('div', { class: 'prompt-box', text: E.body }), h('strong', { text: E.task })),
      tplList(E.templates && E.templates.length ? E.templates : tplText(['t33', 't34', 't35', 't36', 't37'])), h('div', { style: { height: '10px' } }), area, h('div', { class: 'row between' }, wc), warn,
      h('div', { class: 'eyebrow', text: 'Tự kiểm' }), chk.el, h('div', { class: 'row end' }, submit), after);
  });
}

// ----- Essay -----
async function essayTask(root, id) {
  const E = ESSAYS[id];
  await new Promise((resolve) => {
    clear(root);
    const clk = clockEl(30 * 60, root);
    const outline = noPaste(h('textarea', { class: 'input', rows: 3, placeholder: '3 phút đầu: dàn ý (quan điểm, 2 lý do, phản biện, kết)…' }));
    const area = noPaste(h('textarea', { class: 'input', rows: 16, placeholder: 'Viết bài luận (≥ 300 từ)…' }));
    const bar = progress(0);
    const wc = h('span', { class: 'mono muted', text: '0 / 300 từ' });
    area.addEventListener('input', () => { const n = wordCount(area.value); wc.textContent = `${n} / 300 từ`; setProgress(bar, (n / 300) * 100); });
    const chk = checklistBox(E.rubric);
    const after = h('div', { class: 'hidden stack' });
    const warn = h('div', { class: 'small', style: { color: 'var(--danger)' } });
    const submit = h('button', { class: 'btn accent', text: 'Nộp bài', onclick: () => {
      if (wordCount(area.value) < 50) { warn.textContent = 'Viết ít nhất 50 từ rồi hãy nộp.'; return; }
      clk.stop(); area.disabled = true; outline.disabled = true; submit.classList.add('hidden');
      store('essay', id, area.value, clk.elapsed(), chk.checks, { outline: outline.value });
      recordEvidence(id, chk.checks.filter(Boolean).length >= Math.ceil(chk.checks.length * 0.67));
      award(80); sfx.ok(); after.classList.remove('hidden');
    } });
    after.append(h('div', { class: 'eyebrow', text: 'Dàn ý mẫu' }), h('div', { class: 'model-box', text: E.outline }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp tục', onclick: resolve })));
    root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: E.label + ' · 30 phút: 3’ dàn ý, 22’ viết, 5’ soát' }), clk.el),
      h('div', { class: 'card', style: { marginTop: '12px' } }, h('div', { class: 'prompt-box', text: E.q })),
      tplList(E.templates && E.templates.length ? E.templates : tplText(['t38', 't39', 't40', 't41', 't42', 't43', 't44'])), h('div', { style: { height: '10px' } }), outline, h('div', { style: { height: '8px' } }), area, bar, h('div', { class: 'row between' }, wc), warn,
      h('div', { class: 'eyebrow', text: 'Tự kiểm' }), chk.el, h('div', { class: 'row end' }, submit), after);
  });
}

export async function writing(root, spec = {}) {
  const { embedded = false } = spec;
  if (spec.wp) { await wpSet(root); if (!alive(root)) return; }
  if (spec.email) { await emailTask(root, spec.email); if (!alive(root)) return; }
  if (spec.essay) { await essayTask(root, spec.essay); if (!alive(root)) return; }
  await finishScreen(root, { title: 'Writing xong', lines: ['Bài viết đã được lưu. Hãy đọc lại mẫu và sửa 1 lỗi bạn hay mắc nhất.'], embedded });
}

export async function writingScreen(root, args) {
  const a = args[0];
  const run = async (spec) => {
    const host = h('div'); clear(root); root.append(pageHead('Writing', 'Writing studio'), host);
    await writing(host, spec);
    if (root.isConnected) location.hash = '#/writing';
  };
  if (a === 'wp') return run({ wp: true });
  if (EMAILS[a]) return run({ email: a });
  if (ESSAYS[a]) return run({ essay: a });
  root.append(pageHead('Tiếng Anh · TOEIC Writing', 'Writing studio'),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card stack' }, h('h3', { text: 'Q1–5 · Viết câu theo cảnh' }), h('p', { class: 'muted', text: '5 câu, 8 phút, mỗi câu có 2 từ cho sẵn.' }), h('a', { class: 'btn accent', href: '#/writing/wp', text: 'Luyện' })),
      ...Object.values(EMAILS).map((e) => h('div', { class: 'card stack' }, h('h3', { text: e.subject }), h('p', { class: 'muted', text: e.task }), h('a', { class: 'btn accent', href: '#/writing/' + e.id, text: 'Luyện email (10 phút)' }))),
      ...Object.values(ESSAYS).map((e) => h('div', { class: 'card stack' }, h('h3', { text: 'Luận ' + e.id }), h('p', { class: 'muted', text: e.q }), h('a', { class: 'btn accent', href: '#/writing/' + e.id, text: 'Viết luận (30 phút)' })))));
}
