// Kho tri thức: chuẩn đầu ra, bài học, gói, nguồn, đề thi thử.
import { h, clear, chip, toast, progress, setProgress } from '../ui.js';
import { state, save, todayKey } from '../store.js';
import * as K from '../kho.js';
import { rebuildCards } from '../srs.js';
import { award } from '../core.js';
import { sfx, speak, stopSpeaking, ttsAvailable } from '../media.js';
import { sample } from '../text.js';
import { finishScreen, pageHead, alive } from './common.js';
import { speaking } from './speaking.js';
import { writing } from './writing.js';

const TABS = [['', 'Chuẩn đầu ra'], ['lessons', 'Bài học'], ['mock', 'Thi thử'], ['packs', 'Gói & nhập'], ['sources', 'Nguồn']];
const SKILL = { vocab: 'Từ vựng', speaking: 'Nói', writing: 'Viết', reading: 'Đọc', listening: 'Nghe', ct: 'Phản biện', eq: 'EQ', chinese: 'Tiếng Trung' };
const PROV = { 'ai-draft': 'AI soạn, chưa rà soát', 'self-authored': 'Tự biên soạn', official: 'Nguồn chính thức', licensed: 'Có giấy phép', 'human-reviewed': 'Đã rà soát' };
const provChip = (p, reviewed) => chip((PROV[p] || p || 'chưa rõ nguồn') + (reviewed ? ' · đã duyệt' : ''), reviewed ? 'ok' : 'warn');

function tabs(cur) {
  return h('div', { class: 'row gap', style: { flexWrap: 'wrap', marginBottom: '14px' } }, TABS.map(([k, label]) => h('a', { class: 'btn sm' + (cur === k ? ' accent' : ''), href: '#/kho' + (k ? '/' + k : ''), text: label })));
}
const ev = (slot, key) => (slot[key][0] ? `${slot[key][1]}/${slot[key][0]}` : '—');

function objectivesView(root) {
  const rec = K.recommend();
  if (rec) root.append(h('div', { class: 'card hero stack' }, h('div', { class: 'eyebrow', text: 'Nên luyện tiếp' }), h('h3', { text: rec.obj.desc }), h('p', { class: 'muted', text: 'Lý do: ' + rec.why }), h('div', { class: 'row' }, h('a', { class: 'btn accent', href: K.routeForObjective(rec.obj.id), text: 'Luyện ngay' }))));
  root.append(h('p', { class: 'muted small', text: 'Ba loại kết quả được tách riêng: "Có gợi ý/làm lại" (luyện tập), "Bài mới" (câu chưa từng làm, không gợi ý) và "Thi thử" (đủ giờ, không gợi ý). Chỉ "Bài mới" và "Thi thử" mới phản ánh năng lực thật. Ép Học không quy đổi sang điểm TOEIC/HSK vì chưa có bảng quy đổi hợp lệ.' }));
  const grid = h('div', { class: 'grid g2', style: { marginTop: '12px' } });
  for (const o of K.OBJECTIVES) {
    const { slot, items } = K.objectiveStats(o.id), ls = K.lessonsFor(o.id);
    grid.append(h('div', { class: 'card stack' },
      h('div', { class: 'row between' }, chip(SKILL[o.skill] || o.skill), chip(o.standard || '')),
      h('strong', { text: o.desc }), o.assess ? h('div', { class: 'muted small', text: 'Cách đo: ' + o.assess }) : null,
      h('div', { class: 'row gap small' }, h('span', { text: `Luyện tập ${ev(slot, 'practice')}` }), h('span', { text: `Bài mới ${ev(slot, 'fresh')}` }), h('span', { text: `Thi thử ${ev(slot, 'mock')}` })),
      h('div', { class: 'muted small', text: `${items.length} câu trong kho` + (ls.length ? ` · ${ls.length} bài học` : '') }),
      h('div', { class: 'row gap' }, items.length ? h('a', { class: 'btn sm accent', href: K.routeForObjective(o.id), text: 'Luyện' }) : null, ...ls.map((l) => h('a', { class: 'btn sm', href: '#/kho/lesson/' + l.id, text: 'Bài: ' + l.title })))));
  }
  root.append(grid);
}
function lessonsView(root) {
  if (!K.LESSONS.length) return root.append(h('div', { class: 'card', text: 'Chưa có bài học.' }));
  root.append(h('div', { class: 'grid g2' }, K.LESSONS.map((l) => h('div', { class: 'card stack' }, h('strong', { text: l.title }), h('div', { class: 'muted small', text: l.objectives.join(', ') }), h('a', { class: 'btn sm accent', href: '#/kho/lesson/' + l.id, text: 'Đọc' })))));
}
function lessonView(root, id) {
  const l = K.LESSONS.find((x) => x.id === id);
  if (!l) return root.append(h('div', { class: 'card', text: 'Không tìm thấy bài học.' }));
  const list = (title, arr) => (arr && arr.length ? h('div', { class: 'stack' }, h('div', { class: 'eyebrow', text: title }), h('ul', {}, arr.map((x) => h('li', { text: x })))) : null);
  const src = K.SOURCES.find((s) => s.id === (l.source && (String(l.source).includes('/') ? l.source : K.gid(l.packId, l.source))));
  root.append(h('div', { class: 'card stack' }, h('h2', { text: l.title }), list('Nội dung', l.body), list('Ví dụ', l.examples), list('Lỗi hay gặp', l.pitfalls), src ? h('div', { class: 'muted small', text: 'Nguồn: ' + src.title }) : null,
    h('div', { class: 'row gap' }, ...l.objectives.map((o) => h('a', { class: 'btn sm accent', href: K.routeForObjective(o), text: 'Luyện chuẩn này' })), h('a', { class: 'btn sm', href: '#/kho/lessons', text: 'Quay lại' }))));
}
function sourcesView(root) {
  root.append(h('p', { class: 'muted small', text: 'Nội dung có nguồn chính thức nên là liên kết tham khảo, trừ khi bạn có giấy phép sử dụng lại.' }),
    h('div', { class: 'stack' }, K.SOURCES.map((s) => h('div', { class: 'card stack' }, h('strong', { text: s.title }), h('div', { class: 'muted small', text: [s.publisher, s.license].filter(Boolean).join(' · ') }), s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener', text: s.url }) : null))));
}

function reportBox(rep) {
  const box = h('div', { class: 'stack' });
  if (rep.errors.length) box.append(h('div', { class: 'card', style: { borderColor: 'var(--danger)' } }, h('strong', { text: `${rep.errors.length} lỗi (gói chưa được nhập)` }), h('ul', { class: 'small' }, rep.errors.slice(0, 40).map((e) => h('li', { text: e })))));
  if (rep.warnings.length) box.append(h('div', { class: 'card' }, h('strong', { text: `${rep.warnings.length} cảnh báo` }), h('ul', { class: 'small' }, rep.warnings.slice(0, 40).map((e) => h('li', { text: e })))));
  const c = rep.summary.counts;
  box.append(h('div', { class: 'muted small', text: `${rep.summary.total} câu: ` + (Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ') || 'không có') + ` · ${rep.summary.assets} tệp đính kèm` }));
  return box;
}
function packsView(root) {
  for (const p of K.PACKS) {
    const m = p.manifest;
    root.append(h('div', { class: 'card stack' },
      h('div', { class: 'row between' }, h('strong', { text: m.title }), h('div', { class: 'row gap' }, chip('v' + m.version), chip(`${m.standardId || '—'}${m.standardVersion ? ' · ' + m.standardVersion : ''}`), provChip(m.provenance, m.reviewed))),
      m.description ? h('div', { class: 'muted small', text: m.description }) : null,
      h('div', { class: 'small', text: `ID: ${m.packId} · giấy phép: ${m.license || 'chưa khai báo'} · ` + (Object.entries(p.counts || {}).map(([k, v]) => `${k} ${v}`).join(', ') || '0 câu') }),
      p.builtin ? h('div', { class: 'muted small', text: 'Gói đi kèm extension.' }) : h('div', { class: 'row gap' },
        h('button', { class: 'btn sm', text: p.enabled ? 'Tạm tắt' : 'Bật lại', onclick: async () => { await K.setPackEnabled(m.packId, !p.enabled); rebuildCards(); location.reload(); } }),
        h('button', { class: 'btn sm', text: 'Xoá gói', onclick: async () => { if (!confirm(`Xoá gói "${m.title}"? Tiến độ học các thẻ của gói vẫn được giữ trong máy.`)) return; await K.removePack(m.packId); rebuildCards(); location.reload(); } }))));
  }
  const out = h('div', { class: 'stack' });
  const file = h('input', { type: 'file', multiple: true, accept: '.json,.jsonl,.mp3,.wav,.ogg,.m4a,.webm,.png,.jpg,.jpeg,.webp,.gif,.pdf', id: 'packFiles' });
  const dir = h('input', { type: 'file', webkitdirectory: true, id: 'packDir' });
  async function run(files, replace = false) {
    clear(out); if (!files.length) return;
    const raw = await K.readFiles(files);
    const r = await K.importPack(raw, { replace });
    if (r.needConfirm) {
      out.append(h('div', { class: 'card stack' }, h('strong', { text: `Gói "${r.old.packId}" đã có (v${r.old.version}). Thay bằng gói mới (v${raw.manifest.version})?` }), h('button', { class: 'btn accent', text: 'Thay thế', onclick: () => run(files, true) })), reportBox(r.report));
      return;
    }
    if (r.ok) { rebuildCards(); toast('Đã nhập gói'); out.append(h('div', { class: 'card', text: `Đã nhập "${raw.manifest.title}" (${r.report.summary.total} câu).` }), reportBox(r.report), h('button', { class: 'btn', text: 'Tải lại', onclick: () => location.reload() })); }
    else out.append(reportBox(r.report));
  }
  file.addEventListener('change', () => run([...file.files]));
  dir.addEventListener('change', () => run([...dir.files]));
  root.append(h('div', { class: 'card stack', style: { marginTop: '14px' } }, h('h3', { text: 'Nhập gói tri thức' }),
    h('p', { class: 'muted small', text: 'Chọn manifest.json cùng các tệp .jsonl (objectives, lessons, items, rubrics, assessments, sources) và tệp âm thanh/ảnh nếu có. Hoặc chọn cả thư mục gói. Gói được kiểm tra trước khi lưu; gói lỗi sẽ không được nhập. Dữ liệu chỉ nằm trong trình duyệt của bạn.' }),
    h('label', { class: 'small' }, 'Chọn tệp: ', file), h('label', { class: 'small' }, 'Hoặc chọn thư mục: ', dir), out));
}

// ---------- Thi thử ----------
function mockView(root) {
  if (!K.ASSESSMENTS.length) return root.append(h('div', { class: 'card', text: 'Chưa có đề thi thử nào.' }));
  const hist = state().evidence.mocks;
  root.append(h('p', { class: 'muted small', text: 'Thi thử: có đồng hồ, không gợi ý, không nghe lại. Kết quả báo số câu đúng hoặc điểm rubric tự chấm, không quy đổi thành điểm thi thật.' }),
    h('div', { class: 'grid g2' }, K.ASSESSMENTS.map((a) => {
      const last = [...hist].reverse().find((x) => x.id === a.id);
      return h('div', { class: 'card stack' }, h('strong', { text: a.title }), a.note ? h('div', { class: 'muted small', text: a.note }) : null,
        last ? h('div', { class: 'small', text: `Lần gần nhất (${last.day}): ${last.summary}` }) : h('div', { class: 'small muted', text: 'Chưa làm lần nào.' }),
        h('a', { class: 'btn accent', href: '#/mock/' + encodeURIComponent(a.id), text: 'Bắt đầu thi thử' }));
    })));
}
function timerEl(sec, onEnd) {
  const el = h('span', { class: 'mono', text: '' }); let left = sec;
  const fmt = () => { el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
  fmt();
  const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); left--; fmt(); if (left <= 0) { clearInterval(t); onEnd(); } }, 1000);
  return { el, stop: () => clearInterval(t) };
}
async function runMcqSection(root, a, sec, idx) {
  const items = sec.itemIds.map((id) => (sec.type === 'listen' ? K.LISTENING : K.PART5).find((q) => q.id === id)).filter(Boolean);
  let right = 0, done = false;
  const bar = progress(0);
  let expired = false;
  const timer = sec.seconds ? timerEl(sec.seconds, () => { expired = true; }) : null;
  for (let i = 0; i < items.length && !expired; i++) {
    if (!alive(root)) return null;
    const q = items[i];
    const k = await new Promise((resolve) => {
      clear(root);
      let played = sec.type !== 'listen';
      const letters = ['A', 'B', 'C', 'D'];
      const opts = h('div', { class: sec.type === 'listen' ? 'hidden' : '' });
      q.o.forEach((o, j) => opts.append(h('button', { class: 'opt', text: sec.type === 'listen' ? letters[j] : `${letters[j]}. ${o}`, onclick: () => { stopSpeaking(); resolve(j); } })));
      const play = h('button', { class: 'btn accent', text: 'Nghe (chỉ 1 lần)', onclick: async () => {
        if (played) return; played = true; play.disabled = true; play.textContent = 'Đang phát…';
        const url = q.audio ? await K.assetUrl(q.id, q.audio) : null;
        if (url) await new Promise((res) => { const au = new Audio(url); au.onended = res; au.onerror = res; au.play().catch(res); });
        else if (ttsAvailable('en-US')) { await speak(q.q, 'en-US', 0.9); await new Promise((r) => setTimeout(r, 800)); for (let j = 0; j < q.o.length; j++) { await speak(`${letters[j]}. ${q.o[j]}`, 'en-US', 0.9); await new Promise((r) => setTimeout(r, 300)); } }
        else { play.textContent = 'Máy không có giọng đọc: đọc câu hỏi bên dưới'; }
        opts.classList.remove('hidden'); play.classList.add('hidden');
        opts.querySelectorAll('button').forEach((b, j) => (b.textContent = `${letters[j]}. ${q.o[j]}`));
      } });
      root.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `${a.title} · phần ${idx + 1} · câu ${i + 1}/${items.length}` }), timer ? timer.el : null), bar, h('div', { class: 'card', style: { marginTop: '12px' } },
        sec.type === 'listen' ? play : h('div', { class: 'prompt-box', text: q.q }), opts, sec.type === 'listen' && !ttsAvailable('en-US') && !q.audio ? h('div', { class: 'muted small', text: q.q }) : null));
      if (sec.type === 'listen' && !ttsAvailable('en-US') && !q.audio) opts.classList.remove('hidden');
    });
    const ok = k === q.a; if (ok) right++;
    K.recordEvidence(q.id, ok, { mock: true });
    setProgress(bar, ((i + 1) / items.length) * 100);
  }
  if (timer) timer.stop();
  return { type: sec.type, right, total: items.length };
}
export async function mockScreen(root, args) {
  const a = K.ASSESSMENTS.find((x) => x.id === decodeURIComponent(args[0] || ''));
  if (!a) { root.append(pageHead('Thi thử', 'Không tìm thấy đề'), h('a', { class: 'btn', href: '#/kho/mock', text: 'Quay lại' })); return; }
  clear(root);
  await new Promise((res) => root.append(h('div', { class: 'card hero stack' }, h('div', { class: 'eyebrow', text: 'Thi thử' }), h('h2', { text: a.title }), h('p', { class: 'muted', text: 'Không gợi ý, không làm lại. Hãy ngồi yên và làm như thi thật.' }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Bắt đầu', onclick: res })))));
  K.mode.mock = true;
  const results = [];
  try {
    for (let i = 0; i < a.sections.length; i++) {
      const sec = a.sections[i];
      if (!alive(root)) return;
      if (sec.type === 'listen' || sec.type === 'mcq') { const r = await runMcqSection(root, a, sec, i); if (!r) return; results.push(r); }
      else if (sec.type === 'speaking') { const host = h('div'); clear(root); root.append(host); await speaking(host, { ids: sec.itemIds.filter((id) => K.SPEAKING[id]), embedded: true }); results.push({ type: 'speaking', total: sec.itemIds.length, self: true }); }
      else if (sec.type === 'writing') { for (const id of sec.itemIds) { const host = h('div'); clear(root); root.append(host); await writing(host, K.EMAILS[id] ? { email: id, embedded: true } : K.ESSAYS[id] ? { essay: id, embedded: true } : { wp: true, embedded: true }); } results.push({ type: 'writing', total: sec.itemIds.length, self: true }); }
    }
  } finally { K.mode.mock = false; }
  let right = 0, total = 0;
  for (const r of results) if (!r.self) { right += r.right; total += r.total; }
  const pct = total ? Math.round((right / total) * 100) : null;
  const lines = results.filter((r) => !r.self).map((r) => `${r.type === 'listen' ? 'Nghe' : 'Đọc'}: ${r.right}/${r.total} câu đúng`);
  if (results.some((r) => r.self)) lines.push('Phần Nói/Viết: xem bản ghi trong Sổ tay và đối chiếu mẫu đáp án. Rubric tự chấm đã được ghi vào chuẩn đầu ra.');
  if (a.pass && a.pass.percent && pct !== null) lines.push(pct >= a.pass.percent ? `Đạt ngưỡng ${a.pass.percent}% của đề này.` : `Chưa đạt ngưỡng ${a.pass.percent}% của đề này.`);
  lines.push(a.note || 'Kết quả không quy đổi sang điểm thi thật.');
  const summary = total ? `${right}/${total} câu đúng` : 'đã làm phần tự chấm';
  state().evidence.mocks.push({ id: a.id, day: todayKey(), results, summary }); save('evidence');
  award(40);
  await finishScreen(root, { title: total ? `Thi thử: ${right}/${total}` : 'Thi thử xong', lines });
  if (root.isConnected) location.hash = '#/kho/mock';
}

export async function khoScreen(root, args) {
  const tab = args[0] || '';
  root.append(pageHead('Kho tri thức', 'Nguồn nội dung & chuẩn đầu ra'), tabs(tab === 'lesson' ? 'lessons' : tab));
  const body = h('div'); root.append(body);
  if (tab === '') objectivesView(body);
  else if (tab === 'lessons') lessonsView(body);
  else if (tab === 'lesson') lessonView(body, decodeURIComponent(args.slice(1).join('/')));
  else if (tab === 'mock') mockView(body);
  else if (tab === 'packs') packsView(body);
  else if (tab === 'sources') sourcesView(body);
}
