// Nghe Part 2 (TTS đọc câu hỏi + 3 đáp án) và Part 5 (ngữ pháp).
import { h, clear, chip, progress, setProgress, icon } from '../ui.js';
import { LISTENING, PART5, recordEvidence, assetUrl, levelSample, userLevel, levelName } from '../kho.js';
import { award } from '../core.js';
import { speak, stopSpeaking, ttsAvailable, sfx } from '../media.js';
import { sample } from '../text.js';
import { finishScreen, pageHead, alive } from './common.js';

export async function listen(root, { n = 5, embedded = false } = {}) {
  const qs = levelSample(LISTENING, Math.min(n, LISTENING.length));
  const bar = progress(0);
  let right = 0, xp = 0;
  const hasTts = ttsAvailable('en-US');
  for (let i = 0; i < qs.length; i++) {
    if (!alive(root)) return;
    const q = qs[i];
    const ok = await new Promise((resolve) => {
      clear(root);
      let played = false, replays = 0, answered = false;
      const status = h('div', { class: 'muted', text: hasTts ? 'Bấm Nghe để phát câu hỏi và 3 đáp án.' : 'Máy chưa có giọng đọc tiếng Anh. Hãy đọc câu hỏi và đáp án bên dưới.' });
      const reveal = h('div', { class: 'hidden' });
      const optsBox = h('div');
      const letters = ['A', 'B', 'C'];
      const btns = q.o.map((o, k) => h('button', { class: 'opt', text: hasTts ? `${letters[k]}` : `${letters[k]}. ${o}`, onclick: () => choose(k) }));
      btns.forEach((b) => optsBox.append(b));
      async function play() {
        if (played) { replays++; award(-5); }
        played = true;
        status.textContent = 'Đang phát…';
        stopSpeaking();
        const url = q.audio ? await assetUrl(q.id, q.audio) : null;
        if (url) { await new Promise((res) => { const a = new Audio(url); a.onended = res; a.onerror = res; a.play().catch(res); }); }
        else {
          await speak(q.q, 'en-US', 0.9);
          await new Promise((r) => setTimeout(r, 900));
          for (let k = 0; k < 3; k++) { await speak(`${letters[k]}. ${q.o[k]}`, 'en-US', 0.9); await new Promise((r) => setTimeout(r, 350)); }
        }
        status.textContent = 'Chọn A, B hoặc C.';
      }
      function choose(k) {
        if (answered) return; answered = true; stopSpeaking();
        btns.forEach((b, j) => { b.disabled = true; b.textContent = `${letters[j]}. ${q.o[j]}`; });
        btns[q.a].classList.add('right');
        const good = k === q.a;
        recordEvidence(q.id, good, { hinted: replays > 0 });
        if (!good) btns[k].classList.add('wrong');
        good ? sfx.ok() : sfx.bad();
        if (good) xp += award(15);
        reveal.classList.remove('hidden');
        reveal.append(h('div', { class: 'card', style: { marginTop: '12px' } }, h('div', { class: 'eyebrow', text: 'Câu hỏi' }), h('p', { text: q.q }), h('div', { class: 'muted', text: 'Bẫy / mẹo: ' + q.trap }),
          h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => resolve(good) }))));
      }
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Nghe Part 2 · ${i + 1}/${qs.length}` }), chip('TOEIC L')), bar, h('div', { style: { height: '12px' } }),
        h('div', { class: 'card stack' }, h('div', { class: 'row gap' }, hasTts ? h('button', { class: 'btn accent', onclick: play }, icon('speaker'), ' Nghe') : null, status), optsBox), reveal);
      if (hasTts) play();
    });
    if (ok) right++;
    setProgress(bar, ((i + 1) / qs.length) * 100);
  }
  await finishScreen(root, { title: `Part 2: ${right}/${qs.length}`, lines: [`+${xp} XP.`], embedded });
  return { right };
}

export async function part5(root, { n = 5, embedded = false } = {}) {
  const qs = levelSample(PART5, Math.min(n, PART5.length));
  const bar = progress(0);
  let right = 0, xp = 0;
  for (let i = 0; i < qs.length; i++) {
    if (!alive(root)) return;
    const q = qs[i];
    const ok = await new Promise((resolve) => {
      clear(root);
      let answered = false;
      const letters = ['A', 'B', 'C', 'D'];
      const btns = q.o.map((o, k) => h('button', { class: 'opt', text: `${letters[k]}. ${o}`, onclick: () => choose(k) }));
      const reveal = h('div', { class: 'hidden' });
      function choose(k) {
        if (answered) return; answered = true;
        btns.forEach((b) => (b.disabled = true));
        btns[q.a].classList.add('right');
        const good = k === q.a;
        recordEvidence(q.id, good);
        if (!good) btns[k].classList.add('wrong');
        good ? sfx.ok() : sfx.bad();
        if (good) xp += award(15);
        reveal.classList.remove('hidden');
        reveal.append(h('div', { class: 'card', style: { marginTop: '12px' } }, h('div', { class: 'eyebrow', text: 'Giải thích' }), h('p', { text: q.why }),
          h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp', onclick: () => resolve(good) }))));
      }
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Part 5 · ${i + 1}/${qs.length}` }), chip('TOEIC R')), bar, h('div', { style: { height: '12px' } }),
        h('div', { class: 'card' }, h('div', { class: 'prompt-box', text: q.q }), btns), reveal);
    });
    if (ok) right++;
    setProgress(bar, ((i + 1) / qs.length) * 100);
  }
  await finishScreen(root, { title: `Part 5: ${right}/${qs.length}`, lines: [`+${xp} XP.`], embedded });
  return { right };
}

export async function listeningScreen(root, args) {
  const mode = args[0];
  if (mode === 'part2' || mode === 'part5') {
    const host = h('div'); root.append(pageHead('TOEIC Listening & Reading', mode === 'part2' ? 'Nghe Part 2' : 'Ngữ pháp Part 5'), host);
    const cnt = Number(args[1]) || (mode === 'part2' ? 10 : 12);
    await (mode === 'part2' ? listen(host, { n: cnt }) : part5(host, { n: cnt }));
    if (root.isConnected) location.hash = '#/listening';
    return;
  }
  root.append(pageHead('Tiếng Anh · TOEIC L&R', 'Luyện nghe và ngữ pháp'),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card stack' }, h('h3', { text: 'Part 2 · Hỏi–đáp (nghe)' }), h('p', { class: 'muted', text: `${LISTENING.length} câu trong kho, ưu tiên mức ${levelName(userLevel())}. Giọng đọc của trình duyệt, chữ ẩn tới khi bạn chọn.` }), h('div', { class: 'row gap wrap' }, [10, 20, 40].map((k, i) => h('a', { class: 'btn' + (i === 0 ? ' accent' : ''), href: '#/listening/part2/' + k, text: `${k} câu` })))),
      h('div', { class: 'card stack' }, h('h3', { text: 'Part 5 · Điền câu' }), h('p', { class: 'muted', text: `${PART5.length} câu trong kho kèm giải thích, ưu tiên mức ${levelName(userLevel())}. Chấm đúng sai ngay sau mỗi câu.` }), h('div', { class: 'row gap wrap' }, [12, 24, 48].map((k, i) => h('a', { class: 'btn' + (i === 0 ? ' accent' : ''), href: '#/listening/part5/' + k, text: `${k} câu` }))))),
    h('p', { class: 'muted small', style: { marginTop: '16px' }, text: 'Lưu ý: app không có audio đề thật. Hãy làm đề L&R chính thức (sách ETS) mỗi vài ngày và ghi điểm vào Thống kê → Nhật ký đề.' }));
}
