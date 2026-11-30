// Speaking studio: chạy đúng thời gian phòng thi, ghi âm, tự chấm bằng checklist, rồi mới mở mẫu đáp án.
import { h, clear, toast, chip, icon, progress, setProgress } from '../ui.js';
import { state, save, getDay, todayKey, planDayFor } from '../store.js';
import { SPEAK_CHECK } from '../../data/content.js';
import { SPEAKING, rubricCriteria, recordEvidence } from '../kho.js';
import { Recorder, saveRec, loadRec, sfx, speak } from '../media.js';
import { award } from '../core.js';
import { fmtClock, fmtDay } from '../dates.js';
import { finishScreen, pageHead, speakBtn, alive } from './common.js';


function runStep(root, prompt, step, k, total, noMicRef) {
  return new Promise((resolve) => {
    clear(root);
    const clock = h('div', { class: 'sess-clock' });
    const status = h('div', { class: 'eyebrow' });
    const bar = progress(100);
    const tplIds = prompt.templates || [];
    const tplBox = h('details', {}, h('summary', { class: 'muted', text: 'Gợi ý template (bấm để mở)' }),
      h('ul', {}, tplIds.map((id) => h('li', { class: 'small', text: id }))));
    const btnRow = h('div', { class: 'row gap center', style: { marginTop: '14px' } });
    const rec = new Recorder();
    let phase = 'prep', left = step.prep, speakStart = 0, timer = null, recorded = null;

    root.append(
      h('div', { class: 'row between' }, h('span', { class: 'muted', text: `${prompt.label} · phần ${k + 1}/${total}` }), chip(prompt.id)),
      prompt.intro ? h('p', { class: 'muted', text: prompt.intro }) : null,
      prompt.info ? h('div', { class: 'prompt-box mono', style: { fontSize: '14px', marginBottom: '10px' }, text: prompt.info }) : null,
      h('div', { class: 'prompt-box', text: step.text }), h('div', { style: { height: '10px' } }), tplBox,
      h('div', { class: 'card', style: { marginTop: '14px', textAlign: 'center' } }, status, clock, bar), btnRow);

    const tick = () => {
      if (!root.isConnected) { clearInterval(timer); rec.cancel(); return; }
      left--;
      if (phase === 'prep') { clock.textContent = fmtClock(left); setProgress(bar, (left / step.prep) * 100); if (left <= 0) beginSpeak(); }
      else { clock.textContent = `${fmtClock(speakLeft())} `; setProgress(bar, (speakLeft() / step.speak) * 100); if (speakLeft() <= 0) stop(); }
    };
    const speakLeft = () => Math.max(0, step.speak - Math.round((Date.now() - speakStart) / 1000));
    function startPrep() {
      phase = 'prep'; left = step.prep;
      status.textContent = 'Chuẩn bị'; clock.textContent = fmtClock(left);
      btnRow.replaceChildren(h('button', { class: 'btn accent', text: 'Nói luôn', onclick: beginSpeak }));
      timer = setInterval(tick, 1000);
    }
    async function beginSpeak() {
      if (phase === 'speak') return;
      phase = 'speak';
      clearInterval(timer);
      sfx.exam();
      status.innerHTML = '';
      status.append(h('span', { class: 'rec-dot' }), ' ĐANG GHI');
      speakStart = Date.now();
      if (!noMicRef.off) {
        try { await rec.start(); }
        catch (e) { noMicRef.off = true; toast('Không bật được micro. Bạn vẫn luyện nói được, nhưng sẽ không có file ghi âm.', 'bad'); }
      }
      speakStart = Date.now();
      clock.textContent = fmtClock(step.speak);
      btnRow.replaceChildren(h('button', { class: 'btn danger', text: 'Dừng', onclick: stop }));
      timer = setInterval(tick, 1000);
    }
    async function stop() {
      if (phase === 'done') return;
      phase = 'done'; clearInterval(timer);
      btnRow.replaceChildren(h('span', { class: 'muted', text: 'Đang lưu…' }));
      recorded = noMicRef.off ? null : await rec.stop();
      const dur = Math.round((Date.now() - speakStart) / 1000);
      resolve({ recorded, dur: recorded ? recorded.dur : dur });
    }
    startPrep();
  });
}

async function reviewItem(root, prompt, results, embedded) {
  return new Promise((resolve) => {
    clear(root);
    const crit = rubricCriteria(prompt.rubric, SPEAK_CHECK);
    const checks = crit.map(() => false);
    const modelBox = h('div', { class: 'hidden stack' });
    const players = h('div', { class: 'stack' });
    results.forEach((r, k) => {
      if (r.recorded) players.append(h('div', {}, h('div', { class: 'muted small', text: `Bản ghi phần ${k + 1} (${r.dur}s)` }), h('audio', { controls: true, src: r.recorded.dataUrl, style: { width: '100%' } })));
    });
    if (!players.children.length) players.append(h('p', { class: 'muted', text: 'Không có file ghi âm (micro chưa bật).' }));
    const confirmBtn = h('button', { class: 'btn accent', text: 'Tôi đã tự chấm xong → xem mẫu đáp án', onclick: () => reveal() });
    let self = 0;
    const list = h('div', {}, crit.map((t, i) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', onchange: (e) => (checks[i] = e.target.checked) }), t)));

    let revealed = false;
    async function reveal() {
      if (revealed) return;
      revealed = true;
      const n = checks.filter(Boolean).length;
      self = n <= 1 ? 1 : n <= 4 ? 2 : 3;
      recordEvidence(prompt.id, n >= Math.ceil(crit.length * 0.67));
      confirmBtn.classList.add('hidden'); list.querySelectorAll('input').forEach((i) => (i.disabled = true));
      // lưu
      const d = getDay();
      let xp = 0;
      for (let k = 0; k < results.length; k++) {
        const r = results[k];
        if (!r.recorded) continue;
        const id = `r_${Date.now()}_${k}`;
        await saveRec(id, r.recorded.dataUrl);
        state().recIndex.push({ id, task: prompt.id, step: k, day: todayKey(), planDay: planDayFor(), dur: r.dur, checks: n, self, shadow: false });
      }
      xp += award(30);
      await save('recIndex');
      void d;
      modelBox.classList.remove('hidden');
      modelBox.append(h('div', { class: 'eyebrow', text: 'Mẫu đáp án' }), h('div', { class: 'model-box', text: prompt.model }),
        h('div', { class: 'row gap' }, speakBtn(prompt.model, 'en-US') || h('span'), h('button', { class: 'btn', onclick: () => shadow(), text: 'Shadowing: đọc theo mẫu và ghi âm (+15 XP)' })),
        h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Tiếp tục', onclick: () => resolve({ self, xp }) })));
    }
    async function shadow() {
      const rec = new Recorder();
      try { await rec.start(); } catch (e) { toast('Không bật được micro.', 'bad'); return; }
      const stopBtn = h('button', { class: 'btn danger', text: 'Dừng shadowing' });
      const note = h('div', { class: 'row gap' }, h('span', { class: 'rec-dot' }), 'Đang ghi… đọc theo mẫu phía trên', stopBtn);
      modelBox.insertBefore(note, modelBox.lastChild);
      stopBtn.onclick = async () => {
        const r = await rec.stop(); note.remove();
        if (r) { const id = `r_${Date.now()}_s`; await saveRec(id, r.dataUrl); state().recIndex.push({ id, task: prompt.id, step: 0, day: todayKey(), planDay: planDayFor(), dur: r.dur, checks: 0, self: 0, shadow: true }); save('recIndex'); award(15); toast('Đã lưu bản shadowing.'); }
      };
    }
    root.append(h('div', { class: 'card stack' }, h('h2', { text: `${prompt.label}: nghe lại và tự chấm` }), players,
      h('div', { class: 'eyebrow', text: 'Checklist tự chấm (mỗi mục 1 điểm)' }), list, confirmBtn, modelBox));
  });
}

export async function speaking(root, { ids, embedded = false } = {}) {
  const noMic = { off: false };
  let total = 0;
  for (const id of ids) {
    if (!alive(root)) return;
    const p = SPEAKING[id];
    if (!p) continue;
    const results = [];
    // màn giới thiệu ngắn
    await new Promise((resolve) => {
      clear(root);
      root.append(h('div', { class: 'card hero stack' }, h('div', { class: 'eyebrow', text: p.label }), h('h2', { text: 'Sẵn sàng như trong phòng thi' }),
        h('p', { class: 'muted', text: 'Bạn sẽ có thời gian chuẩn bị, sau đó nghe tiếng bíp và nói. Ghi âm bắt đầu tự động. Không tạm dừng.' }),
        h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Bắt đầu', onclick: resolve }))));
    });
    for (let k = 0; k < p.steps.length; k++) {
      if (!alive(root)) return;
      results.push(await runStep(root, p, p.steps[k], k, p.steps.length, noMic));
    }
    const r = await reviewItem(root, p, results, embedded);
    total += r.xp;
  }
  await finishScreen(root, { title: 'Speaking xong', lines: ['Mỗi bản ghi đã được lưu trong mục Hành trình. Ngày 14, bạn sẽ nghe lại bản ngày 1 để thấy mình khác đi.'], embedded });
  return { total };
}

// ---------- Màn #/speaking ----------
export async function speakingScreen(root, args) {
  if (args[0] && SPEAKING[args[0]]) {
    const host = h('div'); root.append(pageHead('Speaking', SPEAKING[args[0]].label), host);
    await speaking(host, { ids: [args[0]] });
    if (root.isConnected) location.hash = '#/speaking';
    return;
  }
  root.append(pageHead('Tiếng Anh · TOEIC Speaking', 'Speaking studio'));
  root.append(h('div', { class: 'grid g2' }, Object.values(SPEAKING).map((p) =>
    h('div', { class: 'card stack' }, h('div', { class: 'eyebrow', text: p.id }), h('strong', { text: p.label }),
      h('div', { class: 'muted small', text: p.steps[0].text.slice(0, 90) + (p.steps[0].text.length > 90 ? '…' : '') }),
      h('div', { class: 'row end' }, h('a', { class: 'btn accent', href: '#/speaking/' + p.id, text: 'Luyện' }))))));
  root.append(h('div', { style: { height: '24px' } }), h('h2', { text: 'Hành trình: nghe lại chính mình' }), await journey());
}

async function journey() {
  const idx = state().recIndex.filter((r) => !r.shadow);
  const box = h('div', { class: 'stack' });
  if (!idx.length) { box.append(h('div', { class: 'card muted', text: 'Chưa có bản ghi nào. Luyện một câu rồi quay lại đây.' })); return box; }
  const groups = {};
  for (const r of idx) (groups[r.task + ':' + r.step] ||= []).push(r);
  for (const [key, list] of Object.entries(groups)) {
    list.sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
    const first = list[0], last = list[list.length - 1];
    const body = h('div', { class: 'stack' });
    const card = h('div', { class: 'card' }, h('div', { class: 'row between' }, h('strong', { text: `${key.split(':')[0]} · ${(SPEAKING[first.task] || {}).label || ''}` }), chip(`${list.length} bản ghi`)), body);
    if (list.length >= 2) {
      body.append(h('button', { class: 'btn sm', text: 'So sánh lần đầu ↔ gần nhất', onclick: async () => {
        body.replaceChildren(h('p', { class: 'muted', text: 'Đang tải…' }));
        const [a, b] = await Promise.all([loadRec(first.id), loadRec(last.id)]);
        body.replaceChildren(
          h('div', { class: 'grid g2' },
            h('div', {}, h('div', { class: 'muted small', text: `Lần đầu · ${fmtDay(first.day)} · tự chấm ${first.self}/3` }), a ? h('audio', { controls: true, src: a, style: { width: '100%' } }) : h('span', { text: 'Không còn file' })),
            h('div', {}, h('div', { class: 'muted small', text: `Gần nhất · ${fmtDay(last.day)} · tự chấm ${last.self}/3` }), b ? h('audio', { controls: true, src: b, style: { width: '100%' } }) : h('span', { text: 'Không còn file' }))));
      } }));
    } else {
      body.append(h('button', { class: 'btn sm', text: 'Nghe lại', onclick: async () => { const a = await loadRec(first.id); body.replaceChildren(a ? h('audio', { controls: true, src: a, style: { width: '100%' } }) : h('span', { text: 'Không còn file' })); } }));
    }
    box.append(card);
  }
  return box;
}
void icon; void speak;
