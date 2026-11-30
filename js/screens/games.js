// Mini game ôn luyện: Phản xạ 10s, Đua 60s, Điền từ, Xếp câu.
import { h, clear, noPaste, progress, chip, icon } from '../ui.js';
import { state, save } from '../store.js';
import { card, introducedIds, markWrong, promote } from '../srs.js';
import { award, comboMult, noteCombo } from '../core.js';
import { shuffle, sample, typedMatches, stemOf, normalize } from '../text.js';
import { sfx } from '../media.js';
import { finishScreen, pageHead, alive } from './common.js';
import { VOCAB, PART5, CONVO, WP, recordEvidence } from '../kho.js';

function vocabPool() {
  const ids = introducedIds(['v']);
  return ids.length >= 4 ? ids : VOCAB.slice(0, 30).map((v) => v.id);
}
function mcqFor(id) {
  const c = card(id);
  const same = VOCAB.filter((v) => v.id !== id && v.pos === c.pos && v.vi !== c.back);
  const other = VOCAB.filter((v) => v.id !== id && v.vi !== c.back);
  const wrong = sample(same.length >= 3 ? same : same.concat(shuffle(other)), 3).map((v) => v.vi);
  const options = shuffle([c.back, ...wrong]);
  return { id, prompt: c.front, sub: c.pos, options, answer: options.indexOf(c.back) };
}
function p5ToQ(p) { return { id: p.id, p5: true, prompt: p.q, sub: 'Chọn đáp án đúng', options: p.o, answer: p.a, why: p.why }; }

function optButtons(q, onPick) {
  const wrap = h('div');
  const btns = q.options.map((o, i) => h('button', { class: 'opt', text: `${i + 1}. ${o}`, onclick: () => pick(i) }));
  let locked = false;
  function pick(i) {
    if (locked) return; locked = true;
    btns.forEach((b) => (b.disabled = true));
    btns[q.answer].classList.add('right');
    if (i !== q.answer && i >= 0) btns[i].classList.add('wrong');
    onPick(i === q.answer, i);
  }
  btns.forEach((b) => wrap.append(b));
  wrap.pick = pick;
  return wrap;
}
function timerBar() {
  const fill = h('div');
  return { el: h('div', { class: 'timer-bar' }, fill), fill };
}
function runTimer(t, sec, onTimeout) {
  const f = t.fill;
  f.style.transition = 'none'; f.style.transform = 'scaleX(1)'; void f.offsetWidth;
  f.style.transition = `transform ${sec}s linear`; f.style.transform = 'scaleX(0)';
  const t0 = performance.now();
  const id = setTimeout(onTimeout, sec * 1000);
  const left = () => Math.max(0, sec - (performance.now() - t0) / 1000);
  return { left, stop() { clearTimeout(id); const s = left() / sec; f.style.transition = 'none'; f.style.transform = `scaleX(${s})`; } };
}
function hud(score, combo) {
  const s = h('strong', { class: 'mono', text: '0' }), c = h('span', { class: 'combo', text: '' });
  return { el: h('div', { class: 'row between' }, h('span', {}, 'Điểm ', s), c),
    set(sc, cb) { s.textContent = sc; c.textContent = cb >= 2 ? `Combo ×${cb}` : ''; c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 150); } };
}
function saveHigh(name, score) {
  const hs = state().profile.highscores;
  const best = score > (hs[name] || 0);
  if (best) { hs[name] = score; save('profile'); }
  return best;
}

// ---------- Phản xạ 10 giây ----------
export async function reflex10(root, { embedded = false, n = 15 } = {}) {
  const pool = vocabPool();
  const s = state().srs;
  const low = pool.filter((id) => !s[id] || s[id].box <= 2), high = pool.filter((id) => s[id] && s[id].box >= 3);
  const ids = [];
  while (ids.length < n) {
    const src = Math.random() < 0.7 && low.length ? low : high.length ? high : low.length ? low : pool;
    ids.push(src[Math.floor(Math.random() * src.length)]);
  }
  let score = 0, combo = 0, right = 0;
  const H = hud();
  for (let i = 0; i < ids.length; i++) {
    if (!alive(root)) return;
    const q = mcqFor(ids[i]);
    const ok = await new Promise((resolve) => {
      clear(root);
      const tb = timerBar();
      const opts = optButtons(q, (good) => {
        tm.stop();
        if (good) {
          combo++; noteCombo(combo); sfx.ok();
          score += Math.round((10 + Math.ceil(tm.left())) * comboMult(combo));
        } else { combo = 0; sfx.bad(); markWrong(q.id); }
        H.set(score, combo);
        setTimeout(() => resolve(good), 700);
      });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Phản xạ 10 giây · ${i + 1}/${n}` }), chip('Phản xạ')),
        H.el, h('div', { style: { height: '10px' } }), tb.el,
        h('div', { class: 'card', style: { marginTop: '14px', textAlign: 'center' } }, h('div', { class: 'word', text: q.prompt }), h('div', { class: 'pos', text: q.sub })),
        opts);
      H.set(score, combo);
      const tm = runTimer(tb, 10, () => opts.pick(-1));
      const key = (e) => { if (!root.isConnected) return document.removeEventListener('keydown', key); if (/^[1-4]$/.test(e.key)) opts.pick(Number(e.key) - 1); };
      document.addEventListener('keydown', key);
      setTimeout(() => document.removeEventListener('keydown', key), 10500);
    });
    if (ok) right++;
  }
  const xp = right * 8;
  award(xp);
  const best = saveHigh('reflex10', score);
  await finishScreen(root, { title: `Phản xạ: ${score} điểm`, lines: [`Đúng ${right}/${n}. +${xp} XP.` + (best ? ' Kỷ lục mới!' : '')], embedded });
  return { score, right };
}

// ---------- Đua 60 giây ----------
export async function race60(root, { embedded = false } = {}) {
  const pool = vocabPool();
  let time = 60, score = 0, combo = 0, right = 0;
  const H = hud();
  const clock = h('span', { class: 'sess-clock', text: '60' });
  let stopped = false;
  const iv = setInterval(() => { if (!root.isConnected) { stopped = true; clearInterval(iv); return; } time -= 0.1; clock.textContent = Math.max(0, Math.ceil(time)); if (time <= 0) { stopped = true; clearInterval(iv); } }, 100);
  while (!stopped) {
    const q = Math.random() < 0.6 ? mcqFor(pool[Math.floor(Math.random() * pool.length)]) : p5ToQ(PART5[Math.floor(Math.random() * PART5.length)]);
    await new Promise((resolve) => {
      clear(root);
      const opts = optButtons(q, (good) => {
        if (good) { combo++; noteCombo(combo); right++; score += Math.round(10 * comboMult(combo)); if (combo % 5 === 0) time += 2; sfx.ok(); }
        else { combo = 0; time -= 5; sfx.bad(); if (!q.p5) markWrong(q.id); }
        H.set(score, combo);
        setTimeout(resolve, good ? 250 : 650);
      });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: 'Đua 60 giây' }), clock), H.el,
        h('div', { class: 'card', style: { marginTop: '14px', textAlign: 'center' } }, h('div', { class: q.p5 ? 'prompt-box' : 'word', text: q.prompt }), h('div', { class: 'pos', text: q.sub })), opts);
      H.set(score, combo);
      const key = (e) => { if (!root.isConnected || stopped) return document.removeEventListener('keydown', key); if (/^[1-4]$/.test(e.key)) { opts.pick(Number(e.key) - 1); document.removeEventListener('keydown', key); } };
      document.addEventListener('keydown', key);
      const chk = setInterval(() => { if (stopped || !root.isConnected) { clearInterval(chk); document.removeEventListener('keydown', key); resolve(); } }, 200);
    });
    if (!root.isConnected) return;
  }
  const xp = right * 6;
  award(xp);
  const best = saveHigh('race60', score);
  await finishScreen(root, { title: `Đua 60s: ${score} điểm`, lines: [`Đúng ${right} câu. +${xp} XP.` + (best ? ' Kỷ lục mới!' : '')], embedded });
  return { score, right };
}

// ---------- Điền từ ----------
export async function cloze(root, { embedded = false, n = 10 } = {}) {
  const pool = shuffle(vocabPool()).map(card).filter((c) => /^[A-Za-z]+$/.test(c.front) && c.ex);
  const items = [];
  for (const c of pool) {
    const re = new RegExp(`\\b(${stemOf(c.front).replace(/[^a-z]/g, '')}[a-z]*)\\b`, 'i');
    const m = c.ex.match(re);
    if (m) items.push({ c, token: m[1], sentence: c.ex.replace(m[1], '_____') });
    if (items.length >= n) break;
  }
  let right = 0;
  for (let i = 0; i < items.length; i++) {
    if (!alive(root)) return;
    const it = items[i];
    const ok = await new Promise((resolve) => {
      clear(root);
      let hints = 1, tries = 0, over = false;
      const mask = () => it.token.slice(0, hints) + ' _'.repeat(Math.max(0, it.token.length - hints)).trim();
      const hintTxt = h('div', { class: 'mono', style: { fontSize: '20px', letterSpacing: '.1em' }, text: mask() });
      const input = noPaste(h('input', { class: 'input', placeholder: 'Gõ từ còn thiếu…', autocomplete: 'off' }));
      const msg = h('div', { class: 'small', style: { minHeight: '20px', marginTop: '8px' } });
      const submit = () => {
        if (over) return;
        const good = typedMatches(input.value, it.token) || typedMatches(input.value, it.c.front);
        if (good) { over = true; sfx.ok(); promote(it.c.id); award(Math.max(5, 15 - (hints - 1) * 5), input); msg.textContent = `Đúng! ${it.c.ex}`; setTimeout(() => resolve(true), 900); }
        else { tries++; sfx.bad(); if (tries >= 2) { over = true; markWrong(it.c.id); msg.textContent = `Đáp án: ${it.token}`; setTimeout(() => resolve(false), 1400); } else msg.textContent = 'Chưa đúng, thử lại (còn 1 lần).'; }
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) submit(); });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Điền từ · ${i + 1}/${items.length}` }), chip('Sản sinh')),
        h('div', { class: 'card stack', style: { marginTop: '12px' } },
          h('div', { class: 'prompt-box', text: it.sentence }), h('div', { class: 'muted', text: 'Nghĩa: ' + it.c.back }), hintTxt, input, msg,
          h('div', { class: 'row between' },
            h('button', { class: 'btn sm', text: 'Gợi ý chữ (−5)', onclick: () => { if (hints < it.token.length) { hints++; hintTxt.textContent = mask(); } } }),
            h('button', { class: 'btn accent', text: 'Kiểm tra', onclick: submit }))));
      input.focus();
    });
    if (ok) right++;
  }
  await finishScreen(root, { title: 'Điền từ xong', lines: [items.length ? `Đúng ${right}/${items.length}.` : 'Chưa có đủ từ đã học để chơi. Hãy học từ mới trước.'], embedded });
  return { right };
}

// ---------- Xếp câu ----------
export async function builder(root, { embedded = false, n = 8 } = {}) {
  const pool = [
    ...CONVO.map((c) => c.en).filter((s) => !s.includes('___')),
    ...WP.map((w) => w.model),
    ...VOCAB.map((v) => v.ex).filter((s) => s.split(' ').length <= 10),
  ];
  const sentences = sample(pool, n);
  let pts = 0;
  for (let i = 0; i < sentences.length; i++) {
    if (!alive(root)) return;
    const words = sentences[i].split(/\s+/);
    await new Promise((resolve) => {
      clear(root);
      const order = shuffle(words.map((w, k) => ({ w, k })));
      const target = [];
      let wrong = 0;
      const line = h('div', { class: 'answer-line' });
      const tiles = h('div', { class: 'chips' });
      order.forEach((t) => {
        const b = h('button', { class: 'tile', text: t.w });
        b.addEventListener('click', () => {
          const need = words[target.length];
          if (t.w === need) {
            target.push(t.w); b.classList.add('used'); sfx.ok();
            line.append(h('span', { class: 'tile', text: t.w }));
            if (target.length === words.length) { const p = wrong === 0 ? 20 : wrong <= 2 ? 10 : 5; pts += p; award(p, line); setTimeout(resolve, 700); }
          } else { wrong++; sfx.bad(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 350); }
        });
        tiles.append(b);
      });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Xếp câu · ${i + 1}/${sentences.length}` }), chip('Ghép đúng thứ tự')), h('div', { style: { height: '12px' } }), line, tiles);
    });
  }
  await finishScreen(root, { title: 'Xếp câu xong', lines: [`+${pts} XP.`], embedded });
  return { pts };
}

export const GAMES = {
  reflex10: { label: 'Phản xạ 10 giây', desc: 'Trắc nghiệm nhanh, thanh thời gian co lại. Combo nhân điểm.', fn: reflex10 },
  race60: { label: 'Đua 60 giây', desc: 'Từ vựng và Part 5. Đúng cộng giờ, sai trừ 5 giây.', fn: race60 },
  cloze: { label: 'Điền từ', desc: 'Che từ đích trong câu ví dụ, bạn gõ lại.', fn: cloze },
  builder: { label: 'Xếp câu', desc: 'Ghép các mảnh thành câu tiếng Anh đúng thứ tự.', fn: builder },
};

export async function gamesScreen(root, args) {
  const g = args[0];
  if (g && GAMES[g]) {
    root.append(pageHead('Mini game', GAMES[g].label));
    const host = h('div'); root.append(host);
    await GAMES[g].fn(host, {});
    if (root.isConnected) location.hash = '#/games';
    return;
  }
  const hs = state().profile.highscores;
  root.append(pageHead('Ôn luyện', 'Mini game'),
    h('div', { class: 'grid g2' }, Object.entries(GAMES).map(([id, G]) =>
      h('div', { class: 'card stack' }, h('h3', {}, icon('gamepad'), ' ' + G.label), h('p', { class: 'muted', text: G.desc }),
        h('div', { class: 'row between' }, hs[id] ? chip('Kỷ lục ' + hs[id], 'warn') : h('span'), h('a', { class: 'btn accent', href: '#/games/' + id, text: 'Chơi' }))))));
}
void normalize;
