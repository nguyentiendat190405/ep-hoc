// Chạy một câu của khóa học: choice, audio_fill, listening, speaking, writing, translation.
// Trả về {score: 0..1 | null, answer, review?}. score = null nghĩa là không tính vào bằng chứng.
import { h, clear, chip, noPaste, progress, setProgress, countdown } from '../ui.js';
import { sfx, speak, stopSpeaking, ttsAvailable, Recorder } from '../media.js';
import { assetUrl } from '../course.js';
import { normalize, wordCount } from '../text.js';

const PURPOSE = { practice: 'Luyện', check: 'Bài mới', mock: 'Thi thử' };
const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function langOf(it) {
  const a = it.stimulusAudio;
  return (a && a.lang) || (/[一-鿿]/.test(it.prompt || '') ? 'zh-CN' : 'en-US');
}
function assetsBlock(course, it, hidden) {
  const box = h('div', { class: 'stack' });
  for (const a of it.assets || []) {
    if (a.kind === 'image') box.append(h('img', { src: assetUrl(course.id, a.path), alt: a.label || '', style: { maxWidth: '100%', maxHeight: '220px', borderRadius: '14px', background: '#fff' } }));
    if (a.kind === 'audio') {
      const au = h('audio', { controls: true, src: assetUrl(course.id, a.path), style: { width: '100%' } });
      box.append(au);
      if (a.transcript) hidden.push({ label: 'Văn bản bài nghe', text: a.transcript });
    }
  }
  return box;
}
function supportBlock(it, hidden) {
  const s = it.support;
  if (!s) return null;
  const lines = [s.pinyin && `Pinyin: ${s.pinyin}`, s.transcript && `Văn bản: ${s.transcript}`, s.vi && `Nghĩa: ${s.vi}`].filter(Boolean);
  if (!lines.length) return null;
  if (it.hideSupport) { hidden.push({ label: 'Gợi ý', text: lines.join('\n') }); return null; }
  return h('div', { class: 'model-box small', text: lines.join('\n') });
}
const revealBox = (list) => list.map((x) => h('div', { class: 'model-box', style: { marginTop: '10px' } }, h('div', { class: 'eyebrow', text: x.label }), h('div', { text: x.text })));

// Rubric tự chấm: mỗi tiêu chí một hàng chọn mức. Trả về điểm 0..1.
function rubricUI(rubric, onDone) {
  const levels = (rubric && rubric.levels) || [{ value: 0, label: 'Chưa' }, { value: 1, label: 'Một phần' }, { value: 2, label: 'Đạt' }];
  const crit = (rubric && rubric.criteria) || [{ id: 'c', description: 'Bài làm đáp ứng yêu cầu của đề' }];
  const max = Math.max(...levels.map((l) => l.value)) || 1;
  const picks = {};
  const btn = h('button', { class: 'btn accent', text: 'Xong tự chấm', disabled: true, onclick: () => onDone(Object.values(picks).reduce((a, b) => a + b, 0) / (crit.length * max)) });
  const box = h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: 'Tự chấm theo tiêu chí' }),
    rubric && rubric.scoringNote ? h('div', { class: 'muted small', text: rubric.scoringNote }) : null);
  crit.forEach((c) => {
    const row = h('div', { class: 'card', style: { padding: '12px 14px' } }, h('div', { text: c.description }));
    const seg = h('div', { class: 'seg', style: { marginTop: '8px' } });
    levels.forEach((lv) => seg.append(h('button', { text: lv.label, onclick: (e) => { picks[c.id] = lv.value; [...seg.children].forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); btn.disabled = Object.keys(picks).length < crit.length; } })));
    row.append(seg); box.append(row);
  });
  box.append(h('div', { class: 'row end' }, btn));
  return box;
}

export function runItem(root, course, it, ctx = {}) {
  const defer = !!ctx.defer;
  const hidden = [];
  return new Promise((resolve) => {
    clear(root);
    const head = h('div', { class: 'row between' }, h('div', { class: 'row gap' }, chip(PURPOSE[it.purpose] || it.purpose, it.purpose === 'practice' ? '' : 'acc'), ctx.label ? h('span', { class: 'muted small', text: ctx.label }) : null), ctx.right || null);
    const lang = langOf(it);
    const rubric = it.rubricId ? course.rubrics[it.rubricId] : null;
    const finish = (r) => resolve(r);
    const audioMode = it.promptMode === 'audio';
    const promptEl = h('div', { class: 'prompt-box', text: audioMode ? 'Nghe câu hỏi (chữ được ẩn như trong đề)' : it.prompt });
    const stim = it.stimulus ? h('div', { class: 'prompt-box', style: { background: 'var(--surface)', border: '1.5px solid var(--border)', fontSize: '16px' }, text: it.stimulus }) : null;
    const assets = assetsBlock(course, it, hidden);
    const sup = supportBlock(it, hidden);
    const listenRow = h('div', { class: 'row gap wrap' });
    let canListen = true;
    if (it.stimulusAudio && it.stimulusAudio.kind === 'tts') {
      canListen = !it.stimulusAudio.requiresLocalVoice || ttsAvailable(lang);
      if (canListen) listenRow.append(h('button', { class: 'btn sm', text: 'Nghe', onclick: () => speak(it.stimulusAudio.text, lang, 0.9) }));
      else { listenRow.append(h('span', { class: 'muted small', text: 'Máy chưa có giọng đọc này nên bài chuyển sang luyện đọc, không tính vào kết quả nghe.' })); hidden.length = 0; }
      if (!canListen) hidden.push({ label: 'Văn bản bài nghe', text: it.stimulusAudio.text });
      else if (!it.hideSupport) hidden.push({ label: 'Văn bản bài nghe', text: it.stimulusAudio.text });
    }
    if (audioMode) listenRow.append(h('button', { class: 'btn sm accent', text: 'Nghe câu hỏi', onclick: () => speak(it.prompt, 'en-US', 0.9) }));

    const shell = (...body) => root.append(head, h('div', { style: { height: '12px' } }), h('div', { class: 'card stack' }, promptEl, listenRow, stim, assets, sup, ...body));

    // ---------- choice ----------
    if (it.type === 'choice') {
      const opts = h('div');
      const after = h('div', { class: 'stack' });
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      let done = false;
      const btns = it.options.map((o, k) => h('button', { class: 'opt', text: String(o).trim() === letters[k] ? letters[k] : `${letters[k]}. ${o}`, onclick: () => pick(k) }));
      btns.forEach((b) => opts.append(b));
      function pick(k) {
        if (done) return; done = true;
        const ok = k === it.answerIndex;
        const exp = [it.explanationVi && { label: 'Giải thích', text: it.explanationVi }, it.explanationZh && { label: '解释', text: it.explanationZh }, ...hidden].filter(Boolean);
        if (defer) { btns.forEach((b) => (b.disabled = true)); return setTimeout(() => finish({ score: ok ? 1 : 0, answer: it.options[k], review: { ok, exp, picked: it.options[k], right: it.options[it.answerIndex] } }), 250); }
        btns.forEach((b) => (b.disabled = true)); btns[it.answerIndex].classList.add('right');
        if (!ok) btns[k].classList.add('wrong');
        ok ? sfx.ok() : sfx.bad();
        after.append(...revealBox(exp), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => finish({ score: ok ? 1 : 0, answer: it.options[k] }) })));
      }
      shell(opts, after);
      return;
    }

    // ---------- audio_fill ----------
    if (it.type === 'audio_fill') {
      const input = noPaste(h('input', { class: 'input', placeholder: `Điền đáp án (tối đa ${it.maxWords || 3} từ)` }));
      const after = h('div', { class: 'stack' });
      const go = h('button', { class: 'btn accent', text: 'Kiểm tra', onclick: () => {
        const ok = (it.acceptedAnswers || []).some((a) => normalize(a) === normalize(input.value));
        const exp = [it.explanationVi && { label: 'Giải thích', text: it.explanationVi }, { label: 'Đáp án chấp nhận', text: (it.acceptedAnswers || []).join(' / ') }, ...hidden];
        go.disabled = true; input.disabled = true;
        if (defer) return finish({ score: ok ? 1 : 0, answer: input.value, review: { ok, exp, picked: input.value, right: (it.acceptedAnswers || [])[0] } });
        ok ? sfx.ok() : sfx.bad();
        after.append(h('div', { class: 'chip ' + (ok ? 'good' : 'bad'), text: ok ? 'Đúng' : 'Chưa đúng' }), ...revealBox(exp), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => finish({ score: ok ? 1 : 0, answer: input.value }) })));
      } });
      shell(input, h('div', { class: 'row end' }, go), after);
      return;
    }

    // ---------- speaking ----------
    if (it.type === 'speaking') {
      const prep = (it.timing && it.timing.prepareSeconds) || 0, resp = (it.timing && it.timing.responseSeconds) || 45;
      const clock = h('div', { class: 'sess-clock', text: '' });
      const status = h('div', { class: 'muted', text: prep ? `Chuẩn bị ${prep} giây rồi nói ${resp} giây.` : `Bạn có ${resp} giây để nói.` });
      const ctl = h('div', { class: 'row gap' });
      const after = h('div', { class: 'stack' });
      const rec = new Recorder(); let micOk = true, timer = null;
      const go = h('button', { class: 'btn accent big', text: prep ? 'Bắt đầu chuẩn bị' : 'Bắt đầu nói', onclick: () => { go.remove(); prep ? doPrep() : doSpeak(); } });
      ctl.append(go);
      function doPrep() {
        status.textContent = 'Chuẩn bị…';
        timer = countdown(prep, (l) => (clock.textContent = fmt(l)), () => { sfx.beep && sfx.beep(); doSpeak(); }, root);
        ctl.append(h('button', { class: 'btn sm', text: 'Nói luôn', onclick: () => { timer.stop(); doSpeak(); } }));
      }
      async function doSpeak() {
        ctl.innerHTML = '';
        status.textContent = 'Đang ghi âm… nói rõ và đủ ý.';
        try { await rec.start(); } catch (e) { micOk = false; status.textContent = 'Không dùng được micro: bạn hãy nói thành tiếng rồi tự chấm.'; }
        const stop = h('button', { class: 'btn danger', text: 'Dừng', onclick: () => { t2.stop(); end(); } });
        ctl.append(h('span', { class: 'rec-dot' }), stop);
        const t2 = countdown(resp, (l) => (clock.textContent = fmt(l)), end, root);
      }
      let ended = false;
      async function end() {
        if (ended) return; ended = true; ctl.innerHTML = ''; clock.textContent = '';
        const r = micOk ? await rec.stop() : null;
        status.textContent = 'Xong phần nói.';
        if (r) after.append(h('audio', { controls: true, src: r.dataUrl, style: { width: '100%' } }));
        const exp = [it.feedbackVi && { label: 'Gợi ý hoàn thiện', text: it.feedbackVi }, it.responseFocus && { label: 'Trọng tâm', text: Array.isArray(it.responseFocus) ? it.responseFocus.join('; ') : String(it.responseFocus) }, it.feedbackExample && { label: 'Mẫu tham khảo (tự soạn, chưa chấm điểm)', text: it.feedbackExample }, ...hidden].filter(Boolean);
        after.append(rubricUI(rubric, (score) => {
          if (defer) return finish({ score, answer: '(ghi âm)', review: { self: true, score, exp } });
          after.append(...revealBox(exp), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => finish({ score, answer: '(ghi âm)' }) })));
        }));
      }
      shell(clock, status, ctl, after);
      return;
    }

    // ---------- writing / translation / listening (tự luận) ----------
    const lim = it.sharedTimeLimitSeconds || (it.timing && it.timing.responseSeconds) || it.recommendedSeconds || 0;
    const target = it.minWords ? `${it.minWords}+ từ` : it.recommendedCharacters ? `${it.recommendedCharacters[0]}–${it.recommendedCharacters[1]} chữ` : '';
    const area = noPaste(h('textarea', { class: 'input', rows: 8, placeholder: it.type === 'translation' ? 'Nhập bản dịch…' : it.type === 'listening' ? 'Ghi lại ý chính bạn nghe được…' : 'Viết câu trả lời…' }));
    const wc = h('span', { class: 'mono muted', text: target ? `0 · mục tiêu ${target}` : '0' });
    area.addEventListener('input', () => { const n = /[一-鿿]/.test(area.value) ? Array.from(area.value.replace(/\s/g, '')).length : wordCount(area.value); wc.textContent = target ? `${n} · mục tiêu ${target}` : String(n); });
    const clock = h('span', { class: 'mono muted', text: lim ? fmt(lim) : '' });
    if (lim) countdown(lim, (l) => (clock.textContent = fmt(l)), null, root);
    const after = h('div', { class: 'stack' });
    const submit = h('button', { class: 'btn accent', text: 'Nộp và tự chấm', onclick: () => {
      if (!area.value.trim()) { area.focus(); return; }
      submit.disabled = true; area.disabled = true; stim && stim.classList.remove('hidden');
      const exp = [it.feedbackVi && { label: 'Gợi ý hoàn thiện', text: it.feedbackVi }, it.responseFocus && { label: 'Trọng tâm', text: Array.isArray(it.responseFocus) ? it.responseFocus.join('; ') : String(it.responseFocus) }, it.feedbackExample && { label: 'Mẫu tham khảo (tự soạn, chưa chấm điểm)', text: it.feedbackExample }, ...hidden].filter(Boolean);
      after.append(rubricUI(rubric, (score) => {
        const sc = canListen || it.type !== 'listening' ? score : null;
        if (defer) return finish({ score: sc, answer: area.value, review: { self: true, score, exp, picked: area.value } });
        after.append(...revealBox(exp), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => finish({ score: sc, answer: area.value }) })));
      }));
    } });
    if (it.hideStimulusDuringResponse && stim) {
      stim.classList.add('hidden');
      const show = h('div', { class: 'stack' }, h('button', { class: 'btn', text: 'Hiện bài đọc', onclick: (e) => { stim.classList.remove('hidden'); e.currentTarget.remove(); setTimeout(() => stim.classList.add('hidden'), 60000); } }), h('div', { class: 'muted small', text: 'Đề yêu cầu viết lại khi không nhìn bài đọc. Bài đọc tự ẩn sau 60 giây.' }));
      shell(show, area, h('div', { class: 'row between' }, wc, clock), h('div', { class: 'row end' }, submit), after);
    } else shell(area, h('div', { class: 'row between' }, wc, clock), h('div', { class: 'row end' }, submit), after);
  });
}

// Chạy một danh sách câu liên tiếp. defer=true cho bài kiểm tra: không báo đúng/sai từng câu.
export async function runSet(root, course, items, { defer = false, mode = 'practice', onItem = null } = {}) {
  const bar = progress(0);
  const results = [];
  for (let i = 0; i < items.length; i++) {
    if (!root.isConnected) return null;
    const host = h('div');
    clear(root); root.append(bar, h('div', { style: { height: '14px' } }), host);
    const r = await runItem(host, course, items[i], { defer, label: `${i + 1}/${items.length}` });
    results.push({ item: items[i], ...r });
    onItem && onItem(items[i], r);
    setProgress(bar, ((i + 1) / items.length) * 100);
  }
  stopSpeaking();
  return results;
}
export { revealBox };
