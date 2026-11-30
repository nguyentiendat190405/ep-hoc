// EQ (tình huống rẽ nhánh), Phản biện (5 dạng) và Tiếng Trung.
import { h, clear, noPaste, chip, toast, icon } from '../ui.js';
import { state, save, todayKey, planDayFor } from '../store.js';
import { SOCRATES, CLASSIFY, VD_TOPICS } from '../../data/content.js';
import { EQ, PREP_TOPICS, FALLACY, ZH, recordEvidence, levelSample } from '../kho.js';
import { award } from '../core.js';
import { shuffle, sample, wordCount, pickOne, normalize } from '../text.js';
import { sfx, Recorder, saveRec, speak, ttsAvailable } from '../media.js';
import { finishScreen, pageHead, alive, speakBtn } from './common.js';
import { introduce } from '../srs.js';
import { review } from './review.js';

// ===================== EQ =====================
export async function eq(root, { id, embedded = false } = {}) {
  const sc = EQ.find((e) => e.id === id) || pickOne(EQ);
  let score = 0;
  const log = h('div', { class: 'chat' });
  clear(root);
  root.append(h('div', { class: 'row between' }, h('div', {}, h('div', { class: 'eyebrow', style: { color: 'var(--c-eq)' }, text: 'EQ · ' + (sc.lang === 'en' ? 'tiếng Anh' : 'tiếng Việt') }), h('h2', { text: sc.title })), chip(sc.id)), h('div', { class: 'card' }, log));
  for (const turn of sc.turns) {
    if (!alive(root)) return;
    log.append(h('div', { class: 'bubble', text: turn.m }));
    if (turn.free) {
      const fr = turn.free;
      const res = await new Promise((resolve) => {
        const ta = noPaste(h('textarea', { class: 'input', rows: 3, placeholder: fr.prompt }));
        const go = h('button', { class: 'btn accent', text: 'Gửi', onclick: () => {
          const txt = normalize(ta.value);
          if (wordCount(ta.value) < 3) { ta.focus(); return; }
          const miss = [];
          for (const f of fr.facts) { const alts = Array.isArray(f) ? f : [f]; if (!alts.some((a) => txt.includes(normalize(a)))) miss.push(alts[0]); }
          const got = fr.facts.length - miss.length;
          const pts = Math.round((2 * got) / fr.facts.length);
          box.remove(); resolve({ pts, miss, text: ta.value });
        } });
        const box = h('div', { class: 'stack', style: { marginTop: '12px' } }, h('div', { class: 'muted small', text: fr.prompt }), ta, h('div', { class: 'row end' }, go));
        log.append(box); ta.focus();
      });
      score += res.pts;
      res.pts >= 2 ? sfx.ok() : sfx.bad();
      log.append(h('div', { class: 'bubble me', text: res.text }), h('div', { class: 'fb s' + res.pts, text: `+${res.pts} · ` + (res.miss.length ? `Còn thiếu: ${res.miss.join(', ')}` : 'Đủ thông tin cần nói.') }));
      if (fr.reply) log.append(h('div', { class: 'bubble', text: fr.reply }));
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }
    const picked = await new Promise((resolve) => {
      const box = h('div', { class: 'stack', style: { marginTop: '12px' } }, h('div', { class: 'muted small', text: 'Bạn sẽ nói gì?' }));
      shuffle(turn.o).forEach((o) => box.append(h('button', { class: 'opt', text: o[0], onclick: () => { box.remove(); resolve(o); } })));
      log.append(box);
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    score += picked[1];
    picked[1] >= 2 ? sfx.ok() : picked[1] < 0 ? sfx.bad() : null;
    log.append(h('div', { class: 'bubble me', text: picked[0] }), h('div', { class: 'fb s' + (picked[1] < 0 ? 'm1' : picked[1]), text: `${picked[1] > 0 ? '+' : ''}${picked[1]} · ${picked[2]}` }));
    if (picked[3]) log.append(h('div', { class: 'bubble', text: picked[3] }));
    await new Promise((r) => setTimeout(r, 600));
  }
  const total = sc.turns.length * 2;
  const s = Math.max(0, score);
  const rank = s >= total ? 'Bậc thầy giữ chuyện' : s >= total / 2 ? 'Ổn' : 'Cụt';
  state().runs.eq.push({ id: sc.id, score, max: total, day: todayKey() });
  save('runs');
  recordEvidence(sc.id, s >= total / 2);
  award(10 * s);
  await finishScreen(root, { title: `${rank} · ${score}/${total}`, lines: ['Nguyên tắc rút ra: ' + sc.rule, `+${10 * s} XP.`], embedded });
  return { score };
}
export async function eqScreen(root, args) {
  if (args[0]) {
    const host = h('div'); root.append(host);
    await eq(host, { id: args.join('/') });
    if (root.isConnected) location.hash = '#/eq';
    return;
  }
  const best = {};
  for (const r of state().runs.eq) best[r.id] = Math.max(best[r.id] ?? -9, r.score);
  root.append(pageHead('EQ giao tiếp', 'Xử lý tình huống bất ngờ'), h('p', { class: 'muted', text: 'Mục tiêu: không để câu chuyện cụt. Công nhận → hỏi mở → đề nghị cụ thể.' }),
    h('div', { class: 'grid g2' }, EQ.map((e) => h('div', { class: 'card stack tab-c-eq' }, h('div', { class: 'row between' }, h('strong', { text: e.title }), chip(e.lang === 'en' ? 'EN' : 'VI')),
      h('div', { class: 'row between' }, best[e.id] !== undefined ? chip(`Tốt nhất ${best[e.id]}/4`, best[e.id] >= 4 ? 'good' : '') : h('span', { class: 'muted small', text: 'Chưa chơi' }), h('a', { class: 'btn accent', href: '#/eq/' + e.id, text: 'Chơi' }))))));
}

// ===================== Phản biện =====================
async function fallacyHunter(root, { n = 8, embedded = false } = {}) {
  const items = levelSample(FALLACY, Math.min(n, FALLACY.length));
  const names = [...new Set(FALLACY.map((f) => f.a))];
  let right = 0;
  for (let i = 0; i < items.length; i++) {
    if (!alive(root)) return;
    const f = items[i];
    await new Promise((resolve) => {
      clear(root);
      const opts = shuffle([f.a, ...sample(names.filter((x) => x !== f.a), 3)]);
      const body = h('div');
      const after = h('div', { class: 'hidden stack' });
      opts.forEach((o) => body.append(h('button', { class: 'opt', text: o, onclick: (ev) => pick(o, ev.currentTarget) })));
      function pick(o, btn) {
        body.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.textContent === f.a) b.classList.add('right'); });
        const ok = o === f.a;
        if (!ok) btn.classList.add('wrong');
        recordEvidence(f.id, ok);
        ok ? (right++, award(15), sfx.ok()) : sfx.bad();
        const rebut = noPaste(h('input', { class: 'input', placeholder: 'Viết 1 câu phản bác (≥ 8 từ, +10 XP). Có thể bỏ qua.' }));
        after.classList.remove('hidden');
        after.append(h('div', { class: 'card' }, h('div', { class: 'eyebrow', text: 'Vì sao' }), h('p', { text: f.why })), rebut,
          h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => { if (wordCount(rebut.value) >= 8) award(10); resolve(); } })));
      }
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Thợ săn ngụy biện · ${i + 1}/${items.length}` }), chip('Phản biện', '')),
        h('div', { class: 'card', style: { marginTop: '12px' } }, h('div', { class: 'prompt-box', text: '“' + f.q + '”' }), h('p', { class: 'muted', text: 'Đây là ngụy biện nào?' }), body), after);
    });
  }
  await finishScreen(root, { title: `Ngụy biện: ${right}/${items.length}`, lines: ['Lần sau nghe ai đó lập luận, hãy hỏi: “Họ đang tấn công lập luận hay tấn công con người?”'], embedded });
}

async function prepBuilder(root, { embedded = false } = {}) {
  const topic = pickOne(PREP_TOPICS);
  await new Promise((resolve) => {
    clear(root);
    const mins = { P1: 5, R: 8, E: 10, P2: 5 };
    const fields = [['P1', 'Point: quan điểm của bạn'], ['R', 'Reason: lý do'], ['E', 'Example: ví dụ cụ thể'], ['P2', 'Point: nhắc lại / kết']];
    const inputs = {};
    const msg = h('div', { class: 'small', style: { color: 'var(--danger)' } });
    const after = h('div', { class: 'hidden stack' });
    const grid = h('div', { class: 'stack' }, fields.map(([k, label]) => { inputs[k] = noPaste(h('textarea', { class: 'input', rows: 2, placeholder: `≥ ${mins[k]} từ` })); return h('label', { class: 'field' }, label, inputs[k]); }));
    const done = h('button', { class: 'btn accent', text: 'Nộp', onclick: () => {
      for (const [k, label] of fields) if (wordCount(inputs[k].value) < mins[k]) { msg.textContent = `Ô “${label}” cần ≥ ${mins[k]} từ.`; return; }
      done.classList.add('hidden'); award(40); sfx.ok();
      after.classList.remove('hidden');
      after.append(h('div', { class: 'eyebrow', text: 'Mẫu' }), h('div', { class: 'model-box', text: topic.model }), h('p', { class: 'muted', text: 'Giờ hãy đọc to câu trả lời của bạn trong 60 giây, như đang nói chuyện thật.' }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp tục', onclick: resolve })));
    } });
    root.append(h('div', { class: 'eyebrow', style: { color: 'var(--c-ct)' }, text: 'PREP · ' + (topic.lang === 'en' ? 'tiếng Anh' : 'tiếng Việt') }), h('h2', { text: topic.q }), grid, msg, h('div', { class: 'row end' }, done), after);
  });
  await finishScreen(root, { title: 'PREP xong', lines: ['Khung PREP dùng được cho mọi câu hỏi mở, từ vấn đáp tiếng Việt tới TOEIC Q11.'], embedded });
}

async function socrates(root, { embedded = false } = {}) {
  await new Promise((resolve) => {
    clear(root);
    const rows = [0, 1, 2].map(() => ({ sel: h('select', { class: 'input' }, h('option', { value: '', text: '— chọn loại câu hỏi —' }), SOCRATES.types.map(([k, l]) => h('option', { value: k, text: l }))), txt: noPaste(h('input', { class: 'input', placeholder: 'Viết câu hỏi của bạn…' })) }));
    const msg = h('div', { class: 'small', style: { color: 'var(--danger)' } });
    const after = h('div', { class: 'hidden stack' });
    const done = h('button', { class: 'btn accent', text: 'Nộp', onclick: () => {
      const types = rows.map((r) => r.sel.value);
      if (types.some((t) => !t)) { msg.textContent = 'Chọn loại cho cả 3 câu hỏi.'; return; }
      if (new Set(types).size < 3) { msg.textContent = 'Ba câu hỏi phải thuộc 3 loại khác nhau.'; return; }
      if (rows.some((r) => wordCount(r.txt.value) < 4)) { msg.textContent = 'Mỗi câu hỏi cần ≥ 4 từ.'; return; }
      done.classList.add('hidden'); award(40); sfx.ok();
      after.classList.remove('hidden');
      after.append(h('div', { class: 'eyebrow', text: 'Gợi ý cho mỗi loại' }), ...SOCRATES.types.map(([, l, ex]) => h('p', {}, h('strong', { text: l + ': ' }), ex)), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp tục', onclick: resolve })));
    } });
    root.append(h('div', { class: 'eyebrow', style: { color: 'var(--c-ct)' }, text: 'Hỏi kiểu Socrates' }), h('h2', { text: 'Luận điểm: ' + SOCRATES.claim }), h('p', { class: 'muted', text: 'Đừng phản bác ngay. Hãy đặt 3 câu hỏi thuộc 3 loại khác nhau để thử độ vững của luận điểm.' }),
      h('div', { class: 'stack' }, rows.map((r, i) => h('div', { class: 'card' }, h('strong', { text: 'Câu hỏi ' + (i + 1) }), r.sel, h('div', { style: { height: '8px' } }), r.txt))), msg, h('div', { class: 'row end' }, done), after);
  });
  await finishScreen(root, { title: 'Socrates xong', lines: ['Câu hỏi hay luôn mở ra suy nghĩ, không phải để thắng.'], embedded });
}

async function classify(root, { embedded = false } = {}) {
  let right = 0;
  for (const it of CLASSIFY) {
    if (!alive(root)) return;
    await new Promise((resolve) => {
      clear(root);
      const after = h('div');
      const chips = h('div', { class: 'chips' }, ['Sự thật', 'Ý kiến', 'Suy luận yếu'].map((c) => h('button', { class: 'btn', text: c, onclick: (e) => {
        chips.querySelectorAll('button').forEach((b) => (b.disabled = true));
        const ok = c === it.a;
        e.currentTarget.classList.add(ok ? 'accent' : 'danger');
        ok ? (right++, award(10), sfx.ok()) : sfx.bad();
        after.append(h('p', { text: ok ? 'Đúng.' : `Đáp án: ${it.a}` }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: resolve })));
      } })));
      root.append(h('div', { class: 'eyebrow', style: { color: 'var(--c-ct)' }, text: 'Sự thật · Ý kiến · Suy luận' }), h('div', { class: 'card' }, h('div', { class: 'prompt-box', text: it.s }), chips, after));
    });
  }
  await finishScreen(root, { title: `Phân loại: ${right}/${CLASSIFY.length}`, lines: ['Trước khi tranh luận, hãy hỏi: đây là sự thật hay ý kiến?'], embedded });
}

// Vấn đáp 60 giây bằng tiếng Việt (ghi âm).
async function vanDap(root, { embedded = false } = {}) {
  const topic = pickOne(VD_TOPICS);
  await new Promise((resolve) => {
    clear(root);
    const status = h('div', { class: 'sess-clock', text: '0:20' });
    const btn = h('div', { class: 'row gap center' });
    const after = h('div', { class: 'hidden stack' });
    const rec = new Recorder();
    let phase = 'prep', left = 20, timer, noMic = false;
    const tick = async () => {
      if (!root.isConnected) { clearInterval(timer); rec.cancel(); return; }
      left--; status.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')}`;
      if (left <= 0) phase === 'prep' ? begin() : stop();
    };
    async function begin() {
      clearInterval(timer); phase = 'speak'; left = 60; sfx.exam();
      try { await rec.start(); } catch (e) { noMic = true; toast('Không bật được micro. Hãy nói to và tự đánh giá.', 'bad'); }
      btn.replaceChildren(h('button', { class: 'btn danger', text: 'Dừng', onclick: stop }));
      status.textContent = '1:00'; timer = setInterval(tick, 1000);
    }
    async function stop() {
      if (phase === 'done') return; phase = 'done'; clearInterval(timer);
      const r = noMic ? null : await rec.stop();
      btn.replaceChildren();
      const checks = ['Có quan điểm rõ ngay câu đầu', 'Có lý do', 'Có ví dụ cụ thể', 'Có câu kết'].map(() => false);
      after.classList.remove('hidden');
      after.append(r ? h('audio', { controls: true, src: r.dataUrl, style: { width: '100%' } }) : h('p', { class: 'muted', text: 'Không có file ghi âm.' }),
        ...['Có quan điểm rõ ngay câu đầu', 'Có lý do', 'Có ví dụ cụ thể', 'Có câu kết'].map((t, i) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', onchange: (e) => (checks[i] = e.target.checked) }), t)),
        h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Lưu và tiếp tục', onclick: async () => {
          const n = checks.filter(Boolean).length;
          if (r) { const id = 'r_' + Date.now() + '_vd'; await saveRec(id, r.dataUrl); state().recIndex.push({ id, task: 'VD', step: 0, day: todayKey(), planDay: planDayFor(), dur: r.dur, checks: n, self: Math.max(1, Math.round(n * 3 / 4)), shadow: false }); save('recIndex'); }
          award(30); resolve();
        } })));
    }
    btn.append(h('button', { class: 'btn accent', text: 'Nói luôn', onclick: begin }));
    timer = setInterval(tick, 1000);
    root.append(h('div', { class: 'eyebrow', style: { color: 'var(--c-ct)' }, text: 'Vấn đáp 60 giây · tiếng Việt' }), h('h2', { text: topic }), h('p', { class: 'muted', text: 'Nói theo PREP: Quan điểm → Lý do → Ví dụ → Kết. 20 giây chuẩn bị, 60 giây nói.' }), h('div', { class: 'card', style: { textAlign: 'center' } }, status, btn), after);
  });
  await finishScreen(root, { title: 'Vấn đáp xong', lines: ['Nghe lại bản ghi mỗi tuần để thấy mình mạch lạc hơn.'], embedded });
}

export const CT_MODES = {
  fallacy: { label: 'Thợ săn ngụy biện', desc: 'Nhận ra lập luận sai, rồi viết 1 câu phản bác.', fn: fallacyHunter },
  prep: { label: 'PREP builder', desc: 'Dựng câu trả lời có cấu trúc: Quan điểm, Lý do, Ví dụ, Kết.', fn: prepBuilder },
  socrates: { label: 'Hỏi kiểu Socrates', desc: 'Đặt 3 câu hỏi thuộc 3 loại khác nhau cho một luận điểm.', fn: socrates },
  classify: { label: 'Sự thật · Ý kiến · Suy luận', desc: 'Phân loại nhanh 5 phát biểu.', fn: classify },
  vandap: { label: 'Vấn đáp 60 giây', desc: 'Nói tiếng Việt có cấu trúc, ghi âm và tự chấm.', fn: vanDap },
};
export async function ct(root, { mode = 'fallacy', ...rest } = {}) {
  return CT_MODES[mode].fn(root, rest);
}
export async function ctScreen(root, args) {
  const m = args[0];
  if (m && CT_MODES[m]) {
    const host = h('div'); root.append(host);
    await CT_MODES[m].fn(host, {});
    if (root.isConnected) location.hash = '#/ct';
    return;
  }
  root.append(pageHead('Tư duy phản biện', 'Luyện tư duy phản biện'),
    h('div', { class: 'grid g2' }, Object.entries(CT_MODES).map(([id, M]) => h('div', { class: 'card stack tab-c-ct' }, h('h3', { text: M.label }), h('p', { class: 'muted', text: M.desc }), h('div', { class: 'row end' }, h('a', { class: 'btn accent', href: '#/ct/' + id, text: 'Bắt đầu' }))))));
}

// ===================== Tiếng Trung =====================
const stripTone = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'u');
const TONE_LABEL = { 1: '1 ˉ', 2: '2 ˊ', 3: '3 ˇ', 4: '4 ˋ', 0: 'nhẹ' };

async function toneGame(root, { embedded = false, n = 8 } = {}) {
  const items = sample(ZH.filter((z) => z.id !== 'z45' && /^[\d-]+$/.test(z.tone) && Array.from(z.han).length === z.tone.split('-').length), n);
  let right = 0;
  for (let i = 0; i < items.length; i++) {
    if (!alive(root)) return;
    const z = items[i];
    const want = z.tone.split('-').map(Number);
    const chars = Array.from(z.han);
    await new Promise((resolve) => {
      clear(root);
      const chosen = [];
      const fb = h('div', { class: 'small', style: { minHeight: '22px' } });
      const rows = chars.map((ch, k) => {
        const btns = [1, 2, 3, 4, 0].map((t) => h('button', { class: 'btn', text: TONE_LABEL[t], onclick: () => { chosen[k] = t; btns.forEach((b) => b.classList.remove('accent')); btns[[1, 2, 3, 4, 0].indexOf(t)].classList.add('accent'); } }));
        return h('div', { class: 'card' }, h('div', { class: 'han word', style: { fontSize: '44px', textAlign: 'center' }, text: ch }), h('div', { class: 'tone-btns' }, btns));
      });
      const submit = h('button', { class: 'btn accent', text: 'Kiểm tra', onclick: () => {
        if (chosen.filter((x) => x !== undefined).length < chars.length) { fb.textContent = 'Chọn thanh cho mọi chữ.'; return; }
        const ok = want.every((t, k) => chosen[k] === t);
        submit.classList.add('hidden');
        recordEvidence(f.id, ok);
        ok ? (right++, award(15), sfx.ok()) : sfx.bad();
        fb.textContent = (ok ? 'Đúng! ' : 'Chưa đúng. ') + `${z.han} · ${z.py} · ${z.vi}` + (z.id === 'z09' ? ' (gốc 不 là bù, biến thành bú trước thanh 4)' : '') + (z.id === 'z07' ? ' (3+3 → đọc 2+3: ní hǎo)' : '');
        root.append(h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: resolve })));
      } });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Thanh điệu · ${i + 1}/${items.length}` }), chip('Tiếng Trung')),
        h('div', { class: 'card stack tab-c-zh', style: { textAlign: 'center' } }, h('div', { class: 'big-num', style: { fontSize: '30px' }, text: stripTone(z.py) }), h('div', { class: 'muted', text: 'nghĩa: ' + z.vi }), speakBtn(z.han, 'zh-CN') || h('span')),
        h('div', { class: 'stack', style: { marginTop: '12px' } }, rows), fb, h('div', { class: 'row end' }, submit));
    });
  }
  await finishScreen(root, { title: `Thanh điệu: ${right}/${items.length}`, lines: ['Mẹo: thanh 1 giữ cao đều, thanh 2 lên như hỏi “hả?”, thanh 3 xuống thấp, thanh 4 rơi dứt khoát.'], embedded });
}

const PINYIN = [
  ['Thanh mẫu (phụ âm)', 'b p m f · d t n l · g k h · j q x · zh ch sh r · z c s'],
  ['Vận mẫu (nguyên âm)', 'a o e i u ü · ai ei ao ou · an en ang eng ong · ia ie iao iu ian in iang ing · ua uo uai ui uan un uang · üe üan ün'],
  ['Bẫy cho người Việt', 'b/p, d/t, g/k khác nhau ở bật hơi (p, t, k bật hơi mạnh). zh/ch/sh cong lưỡi; z/c/s không cong. j/q/x đặt mặt lưỡi; q bật hơi. ü tròn môi như “uy” nhưng giữ môi; e đọc gần “ơ”.'],
  ['4 thanh so với tiếng Việt (để nhớ)', 'Thanh 1 ≈ ngang, cao và giữ đều · thanh 2 ≈ sắc · thanh 3 ≈ hỏi (thấp, hơi xuống) · thanh 4 ≈ rơi mạnh từ cao xuống.'],
  ['Biến điệu', '3+3 → 2+3 (你好 đọc ní hǎo). 不 đọc bú trước thanh 4 (不是 bú shì).'],
];

export async function zhScreen(root, args) {
  const mode = args[0];
  if (mode === 'tones') { const host = h('div'); root.append(host); await toneGame(host, {}); if (root.isConnected) location.hash = '#/zh'; return; }
  if (mode === 'cards') {
    const host = h('div'); root.append(pageHead('Tiếng Trung', 'Ôn thẻ HSK1'), host);
    await review(host, { limit: 20, kinds: ['z'], title: 'Thẻ HSK1' });
    if (root.isConnected) location.hash = '#/zh';
    return;
  }
  const s = state().srs;
  const learned = ZH.filter((z) => s[z.id]).length;
  const d = state().days[todayKey()] || {};
  const rewardLocked = planDayFor() <= 14 && !d.questDone && state().settings.enforce.enabled;
  root.append(pageHead('Tiếng Trung', '中文 · HSK1 nền tảng'), h('p', { class: 'muted', text: `Đã học ${learned}/${ZH.length} thẻ. Trong 14 ngày TOEIC, tiếng Trung là phần thưởng sau khi xong nhiệm vụ ngày.` }));
  if (rewardLocked) { root.append(h('div', { class: 'card hero' }, icon('lock'), ' Hoàn thành nhiệm vụ hôm nay để mở khóa tiếng Trung. Mỗi ngày tối đa 5 phút.')); }
  root.append(h('div', { class: 'grid g2', style: rewardLocked ? { opacity: .45, pointerEvents: 'none', marginTop: '14px' } : { marginTop: '14px' } },
    h('div', { class: 'card stack tab-c-zh' }, h('h3', { text: 'Học 5 từ mới' }), h('p', { class: 'muted', text: 'Thêm 5 thẻ HSK1 vào hộp ôn, rồi ôn ngay.' }), h('button', { class: 'btn accent', text: 'Thêm 5 từ và ôn', onclick: () => {
      const fresh = ZH.filter((z) => !s[z.id] && z.id !== 'z45').slice(0, 5);
      if (!fresh.length) return toast('Bạn đã học hết thẻ HSK1 có sẵn.');
      fresh.forEach((z) => introduce(z.id)); location.hash = '#/zh/cards';
    } })),
    h('div', { class: 'card stack tab-c-zh' }, h('h3', { text: 'Ôn thẻ HSK1' }), h('p', { class: 'muted', text: 'Thẻ đến hạn theo lặp lại ngắt quãng.' }), h('a', { class: 'btn accent', href: '#/zh/cards', text: 'Ôn thẻ' })),
    h('div', { class: 'card stack tab-c-zh' }, h('h3', { text: 'Game thanh điệu' }), h('p', { class: 'muted', text: 'Nhìn pinyin không dấu, chọn đúng thanh cho từng chữ.' }), h('a', { class: 'btn accent', href: '#/zh/tones', text: 'Chơi' }))));
  root.append(h('div', { style: { height: '20px' } }), h('h2', { text: 'Bảng pinyin rút gọn' }), h('div', { class: 'stack' }, PINYIN.map(([t, b]) => h('div', { class: 'card' }, h('strong', { text: t }), h('p', { class: 'muted', style: { marginBottom: 0 }, text: b })))));
}
void speak; void ttsAvailable;
