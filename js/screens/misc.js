// Sổ tay, Thống kê, Cài đặt, Onboarding, Ngày lười, Trang Tiếng Anh.
import { h, clear, noPaste, chip, toast, icon, progress } from '../ui.js';
import { state, save, getDay, todayKey, defaults, DEFAULT_BLOCKLIST } from '../store.js';
import { addDays, fmtDay, daysBetween } from '../dates.js';
import { stats as srsStats, introduce, card } from '../srs.js';
import { CONVO } from '../kho.js';
import { COACH } from '../../data/coach.js';
import { award, completeToday } from '../core.js';
import { requestDisable, cancelDisable, startLazyDay } from '../actions.js';
import { Recorder, sfx } from '../media.js';
import { pageHead, finishScreen } from './common.js';
import { review } from './review.js';
import { refreshPet } from '../companion.js';

// ============ Trang Tiếng Anh ============
export async function englishScreen(root) {
  const s = state().srs;
  const fresh = CONVO.filter((c) => !s[c.id]).slice(0, 5);
  const tile = (t, d, href, extra) => h('div', { class: 'card stack tab-c-en' }, h('h3', { text: t }), h('p', { class: 'muted', text: d }), h('div', { class: 'row end gap' }, extra || null, h('a', { class: 'btn accent', href, text: 'Mở' })));
  root.append(pageHead('Tiếng Anh', 'TOEIC và giao tiếp'),
    h('div', { class: 'grid g2' },
      tile('Học từ mới', 'Cổng chép bài: gõ lại câu mẫu và tự đặt câu.', '#/learn'),
      tile('Ôn thẻ từ vựng', 'Thẻ đến hạn theo lặp lại ngắt quãng.', '#/review'),
      tile('Speaking studio', 'Ghi âm theo đúng thời gian thi, tự chấm, xem mẫu.', '#/speaking'),
      tile('Writing studio', 'Viết câu theo cảnh, email, luận 30 phút.', '#/writing'),
      tile('Nghe Part 2 và ngữ pháp Part 5', 'Luyện phản xạ nghe và điền câu.', '#/listening'),
      tile('Nói chuyện với bạn Mỹ và phỏng vấn', 'Thẻ câu giao tiếp: chào hỏi, hỏi lại, kết thúc cuộc trò chuyện, phỏng vấn.', '#/review/convo', fresh.length ? h('button', { class: 'btn', text: `Thêm ${fresh.length} thẻ mới`, onclick: () => { fresh.forEach((c) => introduce(c.id)); toast(`Đã thêm ${fresh.length} thẻ giao tiếp.`); location.hash = '#/review/convo'; } }) : null)));
}

// ============ Sổ tay ============
export async function notesScreen(root) {
  const st = state();
  const q = h('input', { class: 'input', placeholder: 'Tìm trong ghi chú…' });
  const list = h('div', { class: 'stack' });
  const draw = () => {
    clear(list);
    const t = q.value.trim().toLowerCase();
    const arr = st.notes.slice().reverse().filter((n) => !t || (n.typed + ' ' + n.own + ' ' + ((card(n.itemId) || {}).front || '')).toLowerCase().includes(t));
    if (!arr.length) list.append(h('div', { class: 'card muted', text: 'Chưa có ghi chú. Ghi chú tự tạo khi bạn qua cổng chép bài.' }));
    arr.slice(0, 80).forEach((n) => { const c = card(n.itemId); list.append(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('strong', { text: c ? c.front : n.itemId }), h('span', { class: 'muted small', text: c ? c.back : '' })), h('p', { class: 'small', style: { margin: '6px 0 0' }, text: 'Câu của bạn: ' + n.own }))); });
  };
  q.addEventListener('input', draw);
  const f = noPaste(h('input', { class: 'input', placeholder: 'Từ / cụm (tiếng Anh)' })), b = h('input', { class: 'input', placeholder: 'Nghĩa tiếng Việt' }), ex = h('input', { class: 'input', placeholder: 'Câu ví dụ (không bắt buộc)' });
  const add = h('button', { class: 'btn accent', text: 'Thêm thẻ của tôi', onclick: () => {
    if (!f.value.trim() || !b.value.trim()) return toast('Cần có từ và nghĩa.', 'bad');
    const id = 'u' + Date.now();
    st.custom.push({ id, front: f.value.trim(), back: b.value.trim(), ex: ex.value.trim() });
    introduce(id); save('custom'); f.value = b.value = ex.value = ''; toast('Đã thêm vào hộp ôn.');
  } });
  root.append(pageHead('Sổ tay', 'Ghi chú của bạn'), h('div', { class: 'card stack' }, h('strong', { text: 'Thêm thẻ riêng' }), f, b, ex, h('div', { class: 'row end' }, add)), h('div', { style: { height: '14px' } }), q, h('div', { style: { height: '12px' } }), list);
  draw();
}

// ============ Thống kê ============
function svg(tag, attrs = {}) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; }
export async function statsScreen(root) {
  const st = state(), sr = srsStats();
  const keys = Array.from({ length: 14 }, (_, i) => addDays(todayKey(), i - 13));
  const xps = keys.map((k) => (st.days[k] || {}).xp || 0), mx = Math.max(10, ...xps);
  const bars = h('div', { class: 'bars', style: { marginBottom: '28px' } }, keys.map((k, i) => { const b = h('div', { title: `${fmtDay(k)}: ${xps[i]} XP` }, h('span', { text: k.slice(8) })); b.style.height = Math.max(3, (xps[i] / mx) * 100) + '%'; return b; }));
  let rev = 0, cor = 0;
  Object.values(st.days).forEach((d) => { rev += d.reviews || 0; cor += d.correct || 0; });
  const boxes = h('div', { class: 'stack' }, sr.boxes.map((n, i) => h('div', { class: 'row gap' }, h('span', { class: 'mono', style: { width: '56px' }, text: 'Hộp ' + i }), progress(sr.total ? (n / sr.total) * 100 : 0), h('span', { class: 'mono muted', text: String(n) }))));

  // nhật ký đề
  const type = h('select', { class: 'input' }, h('option', { value: 'LR', text: 'L&R (Nghe + Đọc)' }), h('option', { value: 'SW', text: 'S&W (Nói + Viết)' }));
  const a = h('input', { class: 'input', type: 'number', placeholder: 'Nghe / Nói' }), b = h('input', { class: 'input', type: 'number', placeholder: 'Đọc / Viết' }), note = h('input', { class: 'input', placeholder: 'Ghi chú (vd: Part 7 hết giờ)' });
  const chart = h('div');
  const drawChart = () => {
    clear(chart);
    const m = st.mockTests; if (!m.length) { chart.append(h('p', { class: 'muted', text: 'Chưa có điểm đề thật.' })); return; }
    const W = 520, H = 160, pts = m.map((x, i) => [i, (x.type === 'LR' ? x.L + x.R : x.L + x.R)]);
    const top = Math.max(...pts.map((p) => p[1]), 1), el = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%' });
    const X = (i) => 20 + (pts.length === 1 ? 240 : (i / (pts.length - 1)) * (W - 40)), Y = (v) => H - 20 - (v / top) * (H - 40);
    el.append(svg('polyline', { points: pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 3 }));
    pts.forEach((p) => { el.append(svg('circle', { cx: X(p[0]), cy: Y(p[1]), r: 5, fill: 'var(--accent)' })); const t = svg('text', { x: X(p[0]), y: Y(p[1]) - 10, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 12 }); t.textContent = p[1]; el.append(t); });
    chart.append(el);
  };
  const addTest = h('button', { class: 'btn accent', text: 'Ghi điểm', onclick: () => { if (!a.value || !b.value) return toast('Nhập đủ 2 điểm.', 'bad'); st.mockTests.push({ day: todayKey(), type: type.value, L: Number(a.value), R: Number(b.value), note: note.value }); save('mockTests'); a.value = b.value = note.value = ''; drawChart(); } });
  const hist = st.lock.emergencyLog.length;
  const blockedViews = Object.values(st.days).reduce((n, d) => n + (d.blockedViews || 0), 0);
  root.append(pageHead('Thống kê', 'Tiến độ của bạn', h('div', { class: 'row gap' }, h('a', { class: 'btn', href: '#/notes', text: 'Sổ tay' }), h('a', { class: 'btn', href: '#/path', text: 'Lộ trình' }))),
    h('div', { class: 'grid g4' },
      h('div', { class: 'card stat' }, h('div', { class: 'n', text: String(st.streak.current) }), h('div', { class: 'l', text: 'Chuỗi hiện tại' })),
      h('div', { class: 'card stat' }, h('div', { class: 'n', text: rev ? Math.round((cor / rev) * 100) + '%' : '—' }), h('div', { class: 'l', text: 'Độ chính xác' })),
      h('div', { class: 'card stat' }, h('div', { class: 'n', text: String(sr.total) }), h('div', { class: 'l', text: 'Thẻ đã học' })),
      h('div', { class: 'card stat' }, h('div', { class: 'n', text: String(hist) }), h('div', { class: 'l', text: 'Vé khẩn cấp đã dùng' })),
      h('div', { class: 'card stat' }, h('div', { class: 'n', text: String(blockedViews) }), h('div', { class: 'l', text: 'Lần bị trang chặn chặn lại' }))),
    h('div', { style: { height: '14px' } }), h('div', { class: 'card' }, h('strong', { text: 'XP 14 ngày gần nhất' }), h('div', { style: { height: '10px' } }), bars),
    h('div', { style: { height: '14px' } }), h('div', { class: 'grid g2' }, h('div', { class: 'card stack' }, h('strong', { text: 'Thẻ theo hộp' }), boxes),
      h('div', { class: 'card stack' }, h('strong', { text: 'Nhật ký đề thật' }), h('div', { class: 'grid g2' }, type, h('div')), h('div', { class: 'grid g2' }, a, b), note, h('div', { class: 'row end' }, addTest), chart)));
  drawChart();
}

// ============ Cài đặt ============
export async function settingsScreen(root) {
  const st = state(), s = st.settings;
  const field = (label, el) => h('label', { class: 'field' }, label, el);
  const text = (k, ph) => { const i = h('input', { class: 'input', value: s[k], placeholder: ph }); i.addEventListener('change', () => { s[k] = i.value; save('settings'); }); return i; };
  const num = (get, set, min, max) => { const i = h('input', { class: 'input', type: 'number', min, max, value: get() }); i.addEventListener('change', () => { set(Math.min(max, Math.max(min, Number(i.value) || min))); save('settings'); }); return i; };
  const intensityDesc = { nhe: 'Nhẹ: khích lệ, ấm áp.', vua: 'Vừa: châm chọc vui, tự giễu.', gat: 'Gắt: thẳng như ruột ngựa, nhưng chỉ chê hành vi.' };
  const exLine = (lv) => (COACH.find((c) => c.lv === lv && c.ctx === 'blocked') || {}).t || '';
  const intBox = h('div', { class: 'stack' });
  const drawInt = () => { clear(intBox); intBox.append(h('div', { class: 'row gap' }, ['nhe', 'vua', 'gat'].map((k) => h('button', { class: 'btn' + (s.intensity === k ? ' accent' : ''), text: { nhe: 'Nhẹ', vua: 'Vừa', gat: 'Gắt' }[k], onclick: () => { s.intensity = k; save('settings'); drawInt(); } }))), h('p', { class: 'muted small', text: intensityDesc[s.intensity] }), h('blockquote', { text: exLine(s.intensity).replace('{site}', 'facebook.com') })); };
  drawInt();

  // chặn
  const e = s.enforce;
  const listBox = h('div', { class: 'row gap wrap' });
  const drawList = () => { clear(listBox); e.blocklist.forEach((d) => listBox.append(h('span', { class: 'chip' }, d, h('button', { class: 'link', text: ' ×', onclick: () => { e.blocklist = e.blocklist.filter((x) => x !== d); save('settings'); drawList(); } })))); };
  drawList();
  const newDom = h('input', { class: 'input', placeholder: 'vd: zing.vn' });
  const addDom = h('button', { class: 'btn', text: 'Thêm', onclick: async () => {
    const d = newDom.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) || e.blocklist.includes(d)) return toast('Tên miền không hợp lệ hoặc đã có.', 'bad');
    let ok = false; try { ok = await chrome.permissions.request({ origins: [`*://*.${d}/*`] }); } catch (x) { /* */ }
    e.blocklist.push(d); save('settings'); drawList(); newDom.value = '';
    toast(ok ? 'Đã thêm (chặn có trang thông báo).' : 'Đã thêm (chặn kiểu lỗi trình duyệt vì chưa cấp quyền).');
  } });
  const enforceBox = h('div', { class: 'stack' });
  const drawEnf = () => {
    clear(enforceBox);
    const on = e.enabled;
    enforceBox.append(
      h('div', { class: 'row between' }, h('strong', { text: on ? 'Chế độ ép học: ĐANG BẬT' : 'Chế độ ép học: đang tắt' }),
        on ? h('button', { class: 'btn danger', text: 'Tắt (có hiệu lực sau 5 phút)', onclick: async () => { if (await requestDisable()) drawEnf(); } })
           : h('button', { class: 'btn accent', text: 'Bật chặn', onclick: () => { e.enabled = true; e.pendingDisableAt = null; save('settings'); drawEnf(); } })),
      e.pendingDisableAt ? h('div', { class: 'row between' }, h('span', { class: 'chip warn', text: `Sẽ tắt lúc ${new Date(e.pendingDisableAt).toLocaleTimeString()}` }), h('button', { class: 'btn sm', text: 'Hủy lệnh tắt', onclick: async () => { await cancelDisable(); drawEnf(); } })) : null);
  };
  drawEnf();
  const ift = h('div', { class: 'stack' });
  const drawIf = () => { clear(ift); s.ifThen.forEach((x, i) => ift.append(h('div', { class: 'row between' }, h('span', { text: `Nếu ${x.if} → ${x.then}` }), h('button', { class: 'link', text: 'Xóa', onclick: () => { s.ifThen.splice(i, 1); save('settings'); drawIf(); } })))); const a = h('input', { class: 'input', placeholder: 'Nếu… (vd: 21:00 mà chưa học)' }), b = h('input', { class: 'input', placeholder: 'Thì… (vd: mở app làm 5 thẻ)' }); if (s.ifThen.length < 5) ift.append(h('div', { class: 'grid g2' }, a, b), h('button', { class: 'btn sm', text: 'Thêm Nếu–Thì', onclick: () => { if (a.value && b.value) { s.ifThen.push({ id: 'it' + Date.now(), if: a.value, then: b.value }); save('settings'); drawIf(); } } })); };
  drawIf();

  const theme = h('select', { class: 'input' }, ['system', 'dark', 'light'].map((v) => h('option', { value: v, selected: s.theme === v ? true : null, text: { system: 'Theo hệ thống', dark: 'Tối', light: 'Sáng' }[v] })));
  theme.addEventListener('change', () => { s.theme = theme.value; save('settings'); document.documentElement.dataset.theme = s.theme === 'system' ? '' : s.theme; });
  const chk = (label, k) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: s[k] ? true : null, onchange: (ev) => { s[k] = ev.target.checked; save('settings'); document.documentElement.dataset.motion = s.reduceMotion ? 'reduce' : ''; refreshPet(); } }), label);

  const exportAll = async () => { const all = await chrome.storage.local.get(null); const blob = new Blob([JSON.stringify(all)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `ep-hoc-backup-${todayKey()}.json` }); document.body.append(a); a.click(); a.remove(); };
  const importAll = h('input', { type: 'file', accept: 'application/json', class: 'hidden', onchange: async (ev) => { const f = ev.target.files[0]; if (!f) return; try { const obj = JSON.parse(await f.text()); if (typeof obj !== 'object' || !obj.settings) throw new Error('File không đúng định dạng'); await chrome.storage.local.set(obj); toast('Đã nhập. Đang tải lại…'); setTimeout(() => location.reload(), 600); } catch (x) { toast('Lỗi nhập: ' + x.message, 'bad'); } } });
  const dbg = h('details', {}, h('summary', { class: 'muted small', text: 'Debug (ẩn)' }), field('Lệch ngày (dev.dayOffset, để test chuỗi/khóa)', num(() => s.dev.dayOffset, (v) => (s.dev.dayOffset = v), -30, 30)), h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: s.dev.showTools ? true : null, onchange: (ev) => { s.dev.showTools = ev.target.checked; save('settings'); } }), 'Công cụ nhà phát triển ở mục Phần thưởng: chế độ xem thử túi mù (xé vô hạn, ép kết quả) và đặt cấp'));

  root.append(pageHead('Cài đặt', 'Cài đặt'),
    h('div', { class: 'card' }, h('h3', { text: 'Hồ sơ và mục tiêu' }),
      h('div', { class: 'grid g2' }, field('Tên', text('name')), field('Ngày thi', (() => { const i = h('input', { class: 'input', type: 'date', value: s.examDate }); i.addEventListener('change', () => { if (i.value) { s.examDate = i.value; save('settings'); } }); return i; })())),
      h('div', { class: 'grid g3' }, field('Mục tiêu L&R', num(() => s.targets.LR, (v) => (s.targets.LR = v), 10, 990)), field('Mục tiêu Speaking', num(() => s.targets.S, (v) => (s.targets.S = v), 0, 200)), field('Mục tiêu Writing', num(() => s.targets.W, (v) => (s.targets.W = v), 0, 200))),
      field('Hợp đồng với chính mình', (() => { const i = noPaste(h('textarea', { class: 'input', rows: 2, text: s.contract })); i.addEventListener('change', () => { s.contract = i.value; save('settings'); }); return i; })())),
    h('div', { style: { height: '14px' } }),
    h('div', { class: 'card stack' }, h('h3', { text: 'Giọng coach' }), intBox),
    h('div', { style: { height: '14px' } }),
    h('div', { class: 'card stack' }, h('h3', { text: 'Nhịp học' }),
      h('div', { class: 'grid g3' }, field('Số phiên bắt buộc/ngày (1–4)', num(() => s.sessionsRequired, (v) => (s.sessionsRequired = v), 1, 4)), field('Phút mỗi phiên', num(() => s.sessionMinutes, (v) => (s.sessionMinutes = v), 10, 60)), field('Phút nghỉ giữa phiên', num(() => s.breakMinutes, (v) => (s.breakMinutes = v), 1, 30))),
      field('Trình độ luyện tập', (() => { const i = h('select', { class: 'input' }, [['auto', 'Tự động theo điểm mục tiêu'], ['1', 'Cơ bản'], ['2', 'Trung cấp'], ['3', 'Nâng cao']].map(([v, t]) => h('option', { value: v, text: t }))); i.value = String(s.level || 'auto'); i.addEventListener('change', () => { s.level = i.value; save('settings'); }); return i; })()),
      field('Mục tiêu XP mỗi ngày để giữ chuỗi (10–300)', num(() => s.dailyGoal, (v) => (s.dailyGoal = v), 10, 300)), h('p', { class: 'muted small', style: { margin: 0 }, text: 'Chuỗi ngày được tính khi bạn kiếm đủ XP này, hoặc hoàn thành nhiệm vụ ngày. Không cần làm đủ mọi phiên.' }),
      h('strong', { text: 'Nếu–Thì (tối đa 5)' }), ift),
    h('div', { style: { height: '14px' } }),
    h('div', { class: 'card stack' }, h('h3', { text: 'Chặn trang gây xao nhãng' }), enforceBox,
      h('div', { class: 'grid g2' }, field('Bắt đầu chặn lúc', (() => { const i = h('input', { class: 'input', type: 'time', value: e.activeFrom }); i.addEventListener('change', () => { e.activeFrom = i.value; save('settings'); }); return i; })()), field('Ngừng chặn lúc', (() => { const i = h('input', { class: 'input', type: 'time', value: e.activeTo }); i.addEventListener('change', () => { e.activeTo = i.value; save('settings'); }); return i; })())),
      h('strong', { text: 'Danh sách chặn' }), listBox, h('div', { class: 'row gap' }, newDom, addDom),
      h('p', { class: 'muted small', text: 'Bạn luôn có lối thoát: vé khẩn cấp (15 phút, tối đa 2/ngày), ngày khó khăn (1 lần/7 ngày), tắt chế độ ép học (sau 5 phút), và tắt extension ở chrome://extensions. Đây là hợp đồng với chính bạn, không phải nhà tù. Lưu ý: gỡ extension sẽ xóa sạch dữ liệu, hãy xuất bản sao lưu trước.' })),
    h('div', { style: { height: '14px' } }),
    h('div', { class: 'card stack' }, h('h3', { text: 'Giao diện và dữ liệu' }), field('Giao diện', theme), chk('Âm thanh', 'sound'), chk('Giảm hiệu ứng chuyển động', 'reduceMotion'), chk('Hiện thú cưng trong ứng dụng', 'petsEnabled'), chk('Hiệu ứng ăn mừng (pháo hoa, nụ hôn gió…)', 'celebrations'),
      h('div', { class: 'row gap' }, h('button', { class: 'btn', text: 'Xuất sao lưu (JSON)', onclick: exportAll }), h('button', { class: 'btn', text: 'Nhập sao lưu', onclick: () => importAll.click() }), importAll), dbg));
}

// ============ Onboarding ============
export async function onboardingScreen(root) {
  const st = state(), s = st.settings;
  const draft = { name: '', examDate: s.examDate, examType: 'LR', target: 700, contract: '', intensity: 'vua', sessions: 2, block: DEFAULT_BLOCKLIST.slice(), enforce: true, from: '07:00', to: '23:30', ifs: [] };
  const PRESETS = [['21:00 mà chưa học', 'mở app làm 5 thẻ'], ['định mở TikTok', 'làm 1 ván Phản xạ 10s trước'], ['chán giữa phiên', 'chuyển sang Đua 60s'], ['ngủ dậy muộn', 'làm phiên A ngay sau bữa sáng']];
  let step = 0;
  const wrap = h('div', { class: 'stack' });
  const msg = h('div', { class: 'small', style: { color: 'var(--danger)', minHeight: '20px' } });
  const render = () => {
    clear(wrap); msg.textContent = '';
    const steps = [
      () => [h('h2', { text: 'Bạn là ai và thi khi nào?' }),
        h('label', { class: 'field' }, 'Tên bạn', (() => { const i = h('input', { class: 'input', value: draft.name }); i.oninput = () => (draft.name = i.value); return i; })()),
        h('label', { class: 'field' }, 'Ngày thi', (() => { const i = h('input', { class: 'input', type: 'date', value: draft.examDate }); i.oninput = () => (draft.examDate = i.value); return i; })()),
        h('label', { class: 'field' }, 'Loại thi', (() => { const i = h('select', { class: 'input' }, h('option', { value: 'LR', text: 'TOEIC Listening & Reading' }), h('option', { value: 'SW', text: 'TOEIC Speaking & Writing' }), h('option', { value: 'both', text: 'Cả hai' })); i.value = draft.examType; i.onchange = () => (draft.examType = i.value); return i; })()),
        h('label', { class: 'field' }, 'Điểm mục tiêu L&R', (() => { const i = h('input', { class: 'input', type: 'number', value: draft.target }); i.oninput = () => (draft.target = Number(i.value) || 700); return i; })())],
      () => [h('h2', { text: 'Hợp đồng với chính mình' }), h('p', { class: 'muted', text: 'Viết 1 câu: nếu không đạt thì chuyện gì xảy ra? Gõ tay, không dán được. Câu này sẽ xuất hiện khi bạn định lướt mạng.' }),
        (() => { const i = noPaste(h('textarea', { class: 'input', rows: 3, placeholder: 'Nếu không có TOEIC 700 tôi trễ ra trường 1 năm.' })); i.value = draft.contract; i.oninput = () => (draft.contract = i.value); return i; })()],
      () => [h('h2', { text: 'Mức gắt và số phiên mỗi ngày' }),
        h('div', { class: 'row gap' }, ['nhe', 'vua', 'gat'].map((k) => h('button', { class: 'btn' + (draft.intensity === k ? ' accent' : ''), text: { nhe: 'Nhẹ', vua: 'Vừa', gat: 'Gắt' }[k], onclick: () => { draft.intensity = k; render(); } }))),
        h('blockquote', { text: ((COACH.find((c) => c.lv === draft.intensity && c.ctx === 'blocked') || {}).t || '').replace('{site}', 'facebook.com') }),
        h('label', { class: 'field' }, 'Số phiên 20 phút bắt buộc mỗi ngày (khuyên 2)', (() => { const i = h('input', { class: 'input', type: 'number', min: 1, max: 4, value: draft.sessions }); i.oninput = () => (draft.sessions = Math.min(4, Math.max(1, Number(i.value) || 2))); return i; })())],
      () => [h('h2', { text: 'Chặn trang gây xao nhãng' }), h('p', { class: 'muted', text: 'Chỉ chặn trang chính, chỉ trong khung giờ này, và chỉ tới khi bạn xong nhiệm vụ ngày. Luôn có vé khẩn cấp và ngày khó khăn.' }),
        h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: draft.enforce ? true : null, onchange: (e) => (draft.enforce = e.target.checked) }), 'Bật chặn ngay sau khi thiết lập'),
        h('div', { class: 'row gap wrap' }, DEFAULT_BLOCKLIST.map((d) => h('label', { class: 'chip' }, h('input', { type: 'checkbox', checked: draft.block.includes(d) ? true : null, onchange: (e) => { draft.block = e.target.checked ? [...draft.block, d] : draft.block.filter((x) => x !== d); } }), ' ' + d))),
        h('div', { class: 'grid g2' }, h('label', { class: 'field' }, 'Từ', (() => { const i = h('input', { class: 'input', type: 'time', value: draft.from }); i.onchange = () => (draft.from = i.value); return i; })()), h('label', { class: 'field' }, 'Đến', (() => { const i = h('input', { class: 'input', type: 'time', value: draft.to }); i.onchange = () => (draft.to = i.value); return i; })()))],
      () => [h('h2', { text: 'Câu “Nếu – Thì” cho ngày lười' }), h('p', { class: 'muted', text: 'Chuẩn bị trước cho lúc bạn lười. Chọn ít nhất 1.' }),
        ...PRESETS.map(([a, b]) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: draft.ifs.some((x) => x.if === a) ? true : null, onchange: (e) => { draft.ifs = e.target.checked ? [...draft.ifs, { id: 'it' + draft.ifs.length, if: a, then: b }] : draft.ifs.filter((x) => x.if !== a); } }), `Nếu ${a} → ${b}`))],
    ];
    wrap.append(h('div', { class: 'row between' }, h('span', { class: 'eyebrow', text: `Bước ${step + 1}/${steps.length}` }), progress(((step + 1) / steps.length) * 100)), ...steps[step](), msg,
      h('div', { class: 'row end' }, step > 0 ? h('button', { class: 'btn', text: 'Quay lại', onclick: () => { step--; render(); } }) : null,
        h('button', { class: 'btn accent', text: step === steps.length - 1 ? 'Hoàn tất' : 'Tiếp', onclick: next })));
  };
  async function next() {
    if (step === 0 && (!draft.examDate || daysBetween(todayKeyLocal(), draft.examDate) < 0)) { msg.textContent = 'Ngày thi phải là hôm nay hoặc về sau.'; return; }
    if (step === 1 && draft.contract.trim().length < 10) { msg.textContent = 'Hãy viết hợp đồng dài hơn một chút (≥ 10 ký tự).'; return; }
    if (step === 3 && !draft.block.length) draft.enforce = false;
    if (step < 4) { step++; render(); return; }
    if (!draft.ifs.length) { msg.textContent = 'Chọn ít nhất 1 câu Nếu–Thì.'; return; }
    s.name = draft.name.trim() || 'Bạn'; s.examDate = draft.examDate; s.examType = draft.examType; s.targets.LR = draft.target;
    s.contract = draft.contract.trim(); s.intensity = draft.intensity; s.sessionsRequired = draft.sessions;
    s.ifThen = draft.ifs; s.enforce.blocklist = draft.block; s.enforce.activeFrom = draft.from; s.enforce.activeTo = draft.to; s.enforce.enabled = draft.enforce;
    st.profile.onboarded = true; st.profile.sprintStart = todayKeyLocal(); st.profile.createdAt = Date.now();
    getDay();
    await save('settings', 'profile', 'days');
    toast('Xong. Ngày 1 bắt đầu.');
    location.hash = '#/home';
  }
  root.append(h('div', { class: 'card stack' }, h('div', { class: 'brand', style: { padding: 0 } }, 'ÉP ', h('b', { text: 'HỌC' })), wrap));
  render();
}
const todayKeyLocal = () => todayKey();

// ============ Ngày lười ============
export async function lazyScreen(root) {
  const d = getDay();
  if (d.mode !== 'lazy' && !(await startLazyDay())) { location.hash = '#/home'; return; }
  root.append(pageHead('Ngày lười', 'Bản mini: 5 thẻ + 1 lần nói 30 giây'), h('p', { class: 'coach-line', text: 'Ngày mệt thì làm bản mini. Vậy là đủ để giữ chuỗi và mở khóa.' }));
  const host = h('div'); root.append(host);
  await review(host, { limit: 5, embedded: true, title: 'Mini · ôn thẻ' });
  if (!root.isConnected) return;
  // ghi âm 30 giây tự do
  await new Promise((resolve) => {
    clear(host);
    const rec = new Recorder();
    let left = 30, iv, started = false, noMic = false;
    const clk = h('div', { class: 'big-num mono', text: '0:30' });
    const btn = h('button', { class: 'btn accent big', text: 'Bắt đầu nói 30 giây', onclick: begin });
    async function begin() {
      started = true; btn.disabled = true;
      try { await rec.start(); } catch (e) { noMic = true; toast('Không bật được micro, nhưng vẫn tính nếu bạn nói to.', 'bad'); }
      sfx.exam();
      iv = setInterval(() => { left--; clk.textContent = `0:${String(Math.max(0, left)).padStart(2, '0')}`; if (left <= 0) end(); }, 1000);
      btn.textContent = 'Xong sớm'; btn.disabled = false; btn.onclick = end;
    }
    async function end() { clearInterval(iv); if (!noMic && started) await rec.stop(); resolve(); }
    host.append(h('div', { class: 'card hero stack', style: { textAlign: 'center' } }, h('h2', { text: 'Nói bất cứ điều gì bằng tiếng Anh' }), h('p', { class: 'muted', text: 'Ví dụ: Hôm nay bạn đã làm gì? Nói sai cũng được, miễn là nói.' }), clk, btn));
  });
  d.minDone = true; completeToday(); award(20); await save('days');
  await finishScreen(root, { title: 'Giữ chuỗi thành công', lines: ['Trang chặn đã mở khóa hôm nay. Mai quay lại bản đầy đủ nhé.'] });
  location.hash = '#/home';
}
void icon; void defaults; void chip;
