// Học từ mới: mỗi từ qua 3 chặng, MỖI CHẶNG CHẤM ĐÚNG/SAI NGAY:
//  1) chọn nghĩa  2) gõ lại câu mẫu từ trí nhớ (chấm % giống)  3) tự đặt câu (chấm 3 điều kiện).
import { h, clear, noPaste, progress, setProgress, chip, icon } from '../ui.js';
import { state, save, getDay, planDayFor } from '../store.js';
import { card, introduce, nextNewVocab, CARDS } from '../srs.js';
import { award } from '../core.js';
import { similarity, normalize, containsWord, wordCount, shuffle } from '../text.js';
import { sfx } from '../media.js';
import { finishScreen, speakBtn, pageHead, alive } from './common.js';

export function newWordsQuota() {
  const pd = planDayFor();
  if (pd <= 10) return 12;
  if (pd <= 14) return 0;
  return 5;
}
export function todaysNewIds() {
  const d = getDay();
  const remaining = Math.max(0, newWordsQuota() - d.newLearned.length);
  return nextNewVocab(remaining);
}

export async function learn(root, { embedded = false, extra = 0 } = {}) {
  const ids = extra ? nextNewVocab(extra) : todaysNewIds();
  if (!ids.length) {
    const more = nextNewVocab(10).length;
    const go = await finishScreen(root, { title: extra ? 'Hết từ mới trong kho' : 'Hôm nay không còn từ mới', lines: [extra ? 'Bạn đã học hết từ mới trong kho hiện có. Thêm từ của riêng bạn ở mục Thiết kế tự học, hoặc ôn thẻ.' : 'Bạn đã học đủ từ mới theo kế hoạch hôm nay. Muốn học nhanh hơn thì học thêm, hoặc chuyển sang ôn thẻ.'], embedded, label: more && !extra ? 'Học thêm 10 từ' : undefined });
    if (more && !extra && go) return learn(root, { embedded, extra: 10 });
    return { n: 0 };
  }
  const bar = progress(0);
  const res = [];
  for (const id of ids) {
    if (!alive(root)) return { n: res.length };
    res.push(await oneWord(root, card(id), res.length + 1, ids.length, bar));
    setProgress(bar, (res.length / ids.length) * 100);
  }
  const n = res.length, pts = res.reduce((a, r) => a + r.pts, 0), max = n * 3;
  const first = res.filter((r) => r.pts === 3).length;
  const xp = res.reduce((a, r) => a + r.xp, 0);
  await finishScreen(root, {
    title: `Đã học ${n} từ mới`,
    lines: [`Chấm đúng ${pts}/${max} chặng (${Math.round((pts / max) * 100)}%). ${first} từ đạt tuyệt đối. Tổng ${xp} XP.`, 'Các từ này đã vào hộp ôn. Từ làm sai nhiều sẽ gặp lại sớm hơn.'],
    extra: h('div', { class: 'stack small' }, res.map((r) => h('div', { class: 'row between hist-row' }, h('span', { text: r.word }), h('span', { class: 'row gap' }, ...[0, 1, 2].map((i) => chip(['Nghĩa', 'Câu mẫu', 'Câu mình'][i], r.marks[i] ? 'good' : 'bad')))))),
    embedded,
  });
  return { n };
}

const mark = (ok, text, detail) => h('div', { class: 'card fb ' + (ok ? 'good' : 'bad'), style: { marginTop: '12px' } },
  h('div', { class: 'row gap' }, icon(ok ? 'check' : 'lock', 18), h('strong', { text })), detail ? h('div', { class: 'small', style: { marginTop: '6px' } }, detail) : null);

// So khớp theo từ để chỉ ra chỗ sai.
function diffLine(typed, target) {
  const tw = normalize(target).split(' '), uw = normalize(typed).split(' ');
  const set = new Set(tw);
  return h('div', { class: 'diff' }, ...uw.map((w) => h('span', { class: set.has(w) ? 'dok' : 'dbad', text: w + ' ' })));
}

function oneWord(root, c, idx, total, bar) {
  return new Promise((resolve) => {
    clear(root);
    const t0 = Date.now();
    const result = { word: c.front, pts: 0, xp: 0, marks: [false, false, false] };
    const timeLeft = h('span', { class: 'mono muted' });
    const stage = h('div', { class: 'stack' });
    const exBox = h('div', { class: 'prompt-box', text: c.ex });
    const meanEl = h('strong', { text: c.back });
    const nextBtn = h('button', { class: 'btn accent big hidden', text: idx === total ? 'Xong từ cuối' : 'Từ tiếp theo', onclick: () => finishWord() });
    const gain = (n, anchor) => { result.xp += award(n, anchor); };

    const iv = setInterval(() => {
      if (!root.isConnected) { clearInterval(iv); return resolve(result); }
      const s = 5 - Math.floor((Date.now() - t0) / 1000);
      if (s > 0) timeLeft.textContent = `Đọc kỹ… ${s}s`;
      else { timeLeft.textContent = ''; clearInterval(iv); startBtn.disabled = false; }
    }, 250);

    const startBtn = h('button', { class: 'btn accent', text: 'Đã đọc → Kiểm tra nghĩa', disabled: true, onclick: () => stepMeaning() });
    stage.append(startBtn);

    // ---- Chặng 1: chọn nghĩa ----
    function stepMeaning() {
      clear(stage); meanEl.textContent = '•••';
      const pool = shuffle(Object.values(CARDS).filter((x) => x.kind === 'v' && x.id !== c.id && x.back !== c.back)).slice(0, 3);
      const opts = shuffle([{ t: c.back, ok: true }, ...pool.map((x) => ({ t: x.back, ok: false }))]);
      const fb = h('div'); let done = false; const btns = [];
      const q = h('div', { class: 'card stack' }, h('strong', { text: `Chặng 1/3 · “${c.front}” nghĩa là gì?` }),
        h('div', { class: 'opts' }, opts.map((o, i) => { const b = h('button', { class: 'opt', onclick: () => {
          if (done) return;
          if (o.ok) { done = true; b.classList.add('right'); sfx.ok(); result.marks[0] = true; result.pts++; gain(4, b); btns.forEach((x) => (x.disabled = true)); meanEl.textContent = c.back; clear(fb).append(mark(true, 'Đúng rồi!', `${c.front} = ${c.back}`)); setTimeout(stepRecall, 900); }
          else { b.classList.add('wrong'); b.disabled = true; sfx.bad(); misses++; clear(fb).append(mark(false, 'Chưa đúng, thử lại.', misses >= 2 ? 'Gợi ý: nhìn lại ví dụ bên trên.' : null)); if (misses >= 2) { done = true; btns.forEach((x, k) => { x.disabled = true; if (opts[k].ok) x.classList.add('right'); }); meanEl.textContent = c.back; clear(fb).append(mark(false, 'Đáp án: ' + c.back, 'Từ này sẽ quay lại sớm trong lần ôn.')); setTimeout(stepRecall, 1500); } }
        } }, h('span', { text: o.t })); btns.push(b); return b; })), fb);
      let misses = 0;
      stage.append(q);
    }

    // ---- Chặng 2: gõ lại câu mẫu ----
    function stepRecall() {
      clear(stage);
      exBox.textContent = '••• Câu ví dụ đã được che •••';
      const typed = noPaste(h('input', { class: 'input', placeholder: 'Gõ lại câu ví dụ từ trí nhớ…', autocomplete: 'off' }));
      const fb = h('div'); let tries = 0, peeks = 0;
      const peekBtn = h('button', { class: 'btn sm', text: 'Nhìn lại (−5 XP)', onclick: () => { peeks++; award(-5); result.xp -= 5; const old = exBox.textContent; exBox.textContent = c.ex; peekBtn.disabled = true; setTimeout(() => { exBox.textContent = old; peekBtn.disabled = false; }, 3000); } });
      const check = h('button', { class: 'btn accent', text: 'Chấm', onclick: () => grade() });
      typed.addEventListener('keydown', (e) => { if (e.key === 'Enter') grade(); });
      function grade() {
        if (!typed.value.trim()) return;
        tries++;
        const s = similarity(typed.value, c.ex), pct = Math.round(s * 100);
        if (s >= 0.9) {
          sfx.ok(); typed.disabled = check.disabled = peekBtn.disabled = true;
          if (tries === 1 && !peeks) { result.marks[1] = true; result.pts++; gain(6, check); } else gain(2, check);
          clear(fb).append(mark(true, `Đúng! Giống ${pct}%`, tries === 1 && !peeks ? 'Nhớ hoàn hảo, nhận đủ XP.' : 'Đã đạt, nhưng không nhận đủ XP vì phải thử lại hoặc nhìn lại.'));
          setTimeout(stepOwn, 1100);
        } else if (tries >= 3) {
          sfx.bad(); typed.disabled = check.disabled = true;
          clear(fb).append(mark(false, `Chưa đạt (${pct}%). Đáp án:`, h('div', {}, h('div', { class: 'ans', text: c.ex }), diffLine(typed.value, c.ex))));
          setTimeout(stepOwn, 2600);
        } else {
          sfx.bad();
          clear(fb).append(mark(false, `Chưa đủ giống: ${pct}% (cần ≥ 90%)`, h('div', {}, diffLine(typed.value, c.ex), h('div', { class: 'muted', text: 'Chữ đỏ là từ không có trong câu mẫu. Còn ' + (3 - tries) + ' lần thử.' }))));
        }
      }
      stage.append(h('div', { class: 'card stack' }, h('strong', { text: 'Chặng 2/3 · Gõ lại câu mẫu' }), exBox, typed, h('div', { class: 'row between' }, peekBtn, check), fb));
      typed.focus();
    }

    // ---- Chặng 3: tự đặt câu ----
    function stepOwn() {
      clear(stage);
      exBox.textContent = c.ex;
      const own = noPaste(h('input', { class: 'input', placeholder: `Tự đặt 1 câu có từ “${c.front}”`, autocomplete: 'off' }));
      const fb = h('div'); let tries = 0;
      const check = h('button', { class: 'btn accent', text: 'Chấm', onclick: () => grade() });
      own.addEventListener('keydown', (e) => { if (e.key === 'Enter') grade(); });
      const rule = (ok, t) => h('div', { class: 'row gap small' }, icon(ok ? 'check' : 'lock', 14), h('span', { style: { color: ok ? 'var(--success)' : 'var(--danger)' }, text: t }));
      function grade() {
        const o = own.value.trim(); if (!o) return;
        tries++;
        const r1 = wordCount(o) >= 5, r2 = containsWord(o, c.front), r3 = similarity(o, c.ex) < 0.8;
        const all = r1 && r2 && r3;
        const list = h('div', { class: 'stack' }, rule(r2, `Có chứa từ “${c.front}”`), rule(r1, 'Ít nhất 5 từ'), rule(r3, 'Khác câu mẫu'));
        if (all) {
          sfx.ok(); own.disabled = check.disabled = true; result.marks[2] = true; result.pts++; gain(5, check);
          state().notes.push({ id: 'n_' + Date.now(), itemId: c.id, deck: 'vocab', typed: '', own: o, createdAt: Date.now() }); save('notes');
          clear(fb).append(mark(true, 'Câu của bạn đạt cả 3 điều kiện!', list)); finishLater(900);
        } else {
          sfx.bad(); clear(fb).append(mark(false, tries >= 3 ? 'Chưa đạt. Chuyển sang từ tiếp, bạn sẽ gặp lại từ này khi ôn.' : 'Chưa đạt, sửa lại nhé.', list));
          if (tries >= 3) { own.disabled = check.disabled = true; finishLater(1800); }
        }
      }
      stage.append(h('div', { class: 'card stack' }, h('strong', { text: 'Chặng 3/3 · Tự đặt câu' }), exBox, own, h('div', { class: 'row end' }, check), fb));
      own.focus();
    }
    let ended = false;
    function finishLater(ms) { setTimeout(() => { if (!ended) { nextBtn.classList.remove('hidden'); nextBtn.focus(); } }, ms); }
    function finishWord() {
      if (ended) return; ended = true; clearInterval(iv);
      introduce(c.id); getDay().newLearned.push(c.id);
      // sai chặng nghĩa: cho gặp lại sớm
      const s = state().srs[c.id]; if (s && result.pts < 2) { s.lapses = (s.lapses || 0) + 1; }
      save('srs', 'days');
      resolve(result);
    }

    root.append(
      h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Từ mới ${idx}/${total}` }), timeLeft), bar,
      h('div', { style: { height: '14px' } }),
      h('div', { class: 'card stack' },
        h('div', { class: 'row between' }, h('div', { class: 'word', text: c.front }), speakBtn(c.front)),
        h('div', { class: 'row gap' }, chip(c.pos), h('span', { class: 'muted', text: 'Nghĩa:' }), meanEl),
        exBox, speakBtn(c.ex) ? h('div', {}, speakBtn(c.ex)) : null),
      stage, h('div', { class: 'row end' }, nextBtn));
  });
}

export async function learnScreen(root, parts) {
  root.append(pageHead('Học từ mới', 'Học từ mới: chấm đúng sai từng chặng'));
  const host = h('div'); root.append(host);
  await learn(host, { extra: parts && parts[0] === 'more' ? 10 : 0 });
  if (root.isConnected) location.hash = '#/home';
}
