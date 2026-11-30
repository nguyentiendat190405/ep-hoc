// Focus: Pomodoro + việc cần làm + âm thanh + nhạc YouTube + 5 theme động. Chặn mạng xã hội trong lúc tập trung.
import { h, clear, icon, toast, modal } from '../ui.js';
import { state, save, FOCUS_BLOCKLIST } from '../store.js';
import { pageHead } from './common.js';
import * as FO from '../focus.js';
import * as FA from '../focusaudio.js';
import * as YT from '../ytplayer.js';
import { THEMES, startTheme } from '../focusfx.js';

const put = (el, ...kids) => { el.replaceChildren(...kids.flat().filter(Boolean)); return el; };
const RING = 2 * Math.PI * 118;
const PRESETS = [[25, 5, 15, '25 / 5'], [50, 10, 20, '50 / 10'], [90, 20, 30, '90 / 20'], [15, 3, 10, '15 / 3']];
let saveT = 0;
const lazySave = () => { clearTimeout(saveT); saveT = setTimeout(() => save('focus'), 500); };

export async function focusScreen(root) {
  const f = FO.F(), cfg = FO.CFG(), st = state();
  let stopTheme = null, full = false;
  const unsub = [];

  /* ---------- cảnh chính ---------- */
  const canvas = h('canvas', { class: 'fs-bg' });
  const timeEl = h('div', { class: 'fs-time' }), labelEl = h('div', { class: 'fs-label' }), taskEl = h('div', { class: 'fs-task' }), cycleEl = h('div', { class: 'fs-cycle' }), blockEl = h('div', { class: 'fs-block' });
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('class', 'fs-ring'); ring.setAttribute('viewBox', '0 0 260 260'); ring.setAttribute('width', '260'); ring.setAttribute('height', '260');
  ring.innerHTML = `<circle cx="130" cy="130" r="118" fill="rgba(0,0,0,.28)" stroke="rgba(255,255,255,.18)" stroke-width="8"/><circle id="fs-arc" cx="130" cy="130" r="118" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${RING}" stroke-dashoffset="0" transform="rotate(-90 130 130)"/>`;
  const arc = ring.querySelector('#fs-arc');
  const tabs = h('div', { class: 'fs-tabs' }, Object.entries(FO.MODES).map(([k, v]) => h('button', { class: 'fs-tab', 'data-m': k, text: v, onclick: () => { if (!FO.setMode(k)) toast('Đang chạy, hãy dừng hoặc bỏ qua trước khi đổi chế độ.', ''); } })));
  const ctrl = h('div', { class: 'fs-ctrl' });
  const dots = h('div', { class: 'fs-dots' }, THEMES.map((t) => h('button', { class: 'fs-dot', 'data-t': t.id, title: t.name, style: { background: `linear-gradient(135deg, ${t.c2}, ${t.dot})` }, onclick: () => setTheme(t.id) })));
  const quick = h('div', { class: 'fs-quick' });
  const fsBtn = h('button', { class: 'fs-icon', title: 'Toàn màn hình (Esc để thoát)', onclick: () => toggleFull() }, icon('expand', 16));
  const scene = h('section', { class: 'fscene' }, canvas,
    h('div', { class: 'fs-top' }, tabs, h('div', { class: 'row gap', style: { alignItems: 'center' } }, dots, fsBtn)),
    h('div', { class: 'fs-mid' }, h('div', { class: 'fs-ringwrap' }, ring, h('div', { class: 'fs-center' }, labelEl, timeEl, cycleEl)), taskEl, ctrl, blockEl),
    h('div', { class: 'fs-bottom' }, quick));

  function setTheme(id) {
    cfg.theme = id; save('focus'); if (stopTheme) stopTheme(); stopTheme = startTheme(canvas, id, { still: !!st.settings.reduceMotion });
    dots.querySelectorAll('.fs-dot').forEach((d) => d.classList.toggle('on', d.dataset.t === id));
    scene.dataset.theme = id;
  }
  function toggleFull(on = !full) {
    full = on; scene.classList.toggle('fs-full', full); document.body.classList.toggle('fs-lock', full);
    fsBtn.replaceChildren(icon(full ? 'x' : 'expand', 16)); fsBtn.title = full ? 'Thoát toàn màn hình' : 'Toàn màn hình (Esc để thoát)';
    if (full) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  const onKey = (e) => { if (e.key === 'Escape' && full) toggleFull(false); };
  document.addEventListener('keydown', onKey);

  const btn = (label, cls, fn, ico) => h('button', { class: 'btn ' + cls, onclick: fn }, ico ? icon(ico, 16) : null, label);
  function paint() {
    if (!root.isConnected) { cleanup(); return; }
    const now = Date.now(), rem = FO.remainingMs(now), tot = FO.totalMs() || 1;
    timeEl.textContent = FO.fmt(rem);
    arc.setAttribute('stroke-dashoffset', String(f.status === 'idle' ? 0 : RING * (1 - rem / tot)));
    labelEl.textContent = f.status === 'paused' ? 'Tạm dừng' : FO.MODES[f.mode];
    cycleEl.textContent = `Phiên ${(f.cycle % Math.max(1, cfg.every)) + (f.mode === 'focus' ? 1 : 0)}/${cfg.every}`;
    const t = f.tasks.find((x) => x.id === f.curTask);
    taskEl.textContent = t ? `Đang làm: ${t.t}` : f.mode === 'focus' ? 'Chưa chọn việc. Thêm việc ở bên dưới nhé.' : (f.mode === 'long' ? 'Nghỉ dài: đứng dậy đi lại, uống nước.' : 'Nghỉ ngắn: nhìn xa 20 giây, vươn vai.');
    tabs.querySelectorAll('.fs-tab').forEach((b) => { b.classList.toggle('on', b.dataset.m === f.mode); b.disabled = f.status !== 'idle' && b.dataset.m !== f.mode; });
    const blocking = f.mode === 'focus' && f.status !== 'idle' && cfg.block;
    blockEl.textContent = blocking ? `Đang chặn ${cfg.blocklist.length} trang giải trí cho tới khi hết giờ.` : (f.mode === 'focus' && cfg.block ? `Bắt đầu để chặn ${cfg.blocklist.length} trang giải trí.` : '');
    scene.classList.toggle('running', f.status === 'running'); scene.classList.toggle('is-break', f.mode !== 'focus');
    const sig = f.status + f.mode;
    if (ctrl.dataset.sig !== sig) {
      ctrl.dataset.sig = sig;
      put(ctrl, 
        f.status === 'idle' ? btn('Bắt đầu', 'accent big', () => start(), 'play') : null,
        f.status === 'running' ? btn('Tạm dừng', 'big', () => FO.pause(), 'pause') : null,
        f.status === 'paused' ? btn('Tiếp tục', 'accent big', () => FO.resume(), 'play') : null,
        f.status !== 'idle' ? btn('Bỏ qua', 'ghost', () => FO.skip()) : null,
        f.status !== 'idle' ? btn('Dừng', 'ghost', () => FO.stopEarly()) : null);
    }
  }
  async function start() { FA.pauseAll(false); await FO.start(); paintQuick(); }
  function paintQuick() {
    const lv = FA.getLevels();
    put(quick, ...['lofi', 'rain', 'cafe', 'fire', 'waves'].map((id) => { const s = FA.SOUNDS.find((x) => x.id === id); return h('button', { class: 'fs-pill' + (lv[id] > 0 ? ' on' : ''), text: s.name, onclick: () => { toggleSound(id); } }); }));
  }
  function toggleSound(id) { const lv = FA.getLevels()[id] || 0; const v = lv > 0 ? 0 : (cfg.mix[id] || 0.6); setSound(id, v); }
  function setSound(id, v) { if (v > 0) cfg.mix[id] = v; FA.setMaster(cfg.master); FA.setLevel(id, v); lazySave(); paintQuick(); paintSounds(); }

  /* ---------- việc cần làm ---------- */
  const taskBox = h('div', { class: 'card stack' });
  const tin = h('input', { class: 'input', placeholder: 'Việc cần làm (ví dụ: Làm 20 câu Part 5)', maxlength: '120' }), est = h('input', { class: 'input fs-est', type: 'number', min: '1', max: '12', value: '2', 'aria-label': 'Số pomodoro dự kiến' });
  const addTask = () => { if (FO.addTask(tin.value, +est.value || 1)) { tin.value = ''; tin.focus(); } };
  tin.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTask(); });
  function paintTasks() {
    const open = f.tasks.filter((t) => !t.fin).length, done = f.tasks.length - open;
    put(taskBox, 
      h('div', { class: 'row between' }, h('h3', { text: 'Việc cần làm' }), h('span', { class: 'small muted', text: `${open} đang chờ · ${done} xong` })),
      h('div', { class: 'row gap' }, tin, est, h('button', { class: 'btn accent', onclick: addTask, title: 'Thêm việc' }, icon('plus', 16))),
      f.tasks.length ? h('div', { class: 'fs-tasks' }, f.tasks.map((t) => h('div', { class: 'fs-trow' + (t.fin ? ' fin' : '') + (f.curTask === t.id ? ' cur' : '') },
        h('input', { type: 'checkbox', checked: t.fin ? true : null, 'aria-label': 'Xong', onchange: () => FO.toggleTask(t.id) }),
        h('button', { class: 'fs-tname', title: 'Đặt làm việc hiện tại', onclick: () => FO.setCurrent(t.id), text: t.t }),
        h('span', { class: 'fs-tcount', text: `${t.done || 0}/${t.est}` }),
        h('button', { class: 'fs-del', title: 'Xóa', 'aria-label': 'Xóa việc', onclick: () => FO.removeTask(t.id) }, '×'))))
        : h('p', { class: 'muted small', text: 'Chưa có việc nào. Mỗi phiên tập trung xong sẽ tính cho việc đang chọn (số "đã làm/dự kiến" là số pomodoro).' }),
      done ? h('div', { class: 'row end' }, h('button', { class: 'btn sm', text: 'Xóa việc đã xong', onclick: () => FO.clearDone() })) : null,
      h('p', { class: 'small muted', text: 'Hoàn thành việc +3 XP (XP Focus tối đa 90/ngày).' }));
  }

  /* ---------- âm thanh ---------- */
  const soundBox = h('div', { class: 'card stack' });
  function paintSounds() {
    const lv = FA.getLevels();
    const master = h('input', { type: 'range', min: '0', max: '100', value: String(Math.round(cfg.master * 100)), 'aria-label': 'Âm lượng chung', oninput: (e) => { cfg.master = +e.target.value / 100; FA.setMaster(cfg.master); lazySave(); } });
    const style = h('select', { class: 'input', 'aria-label': 'Kiểu lofi' }, FA.LOFI_STYLES.map((s, i) => h('option', { value: String(i), text: s })));
    style.value = String(cfg.lofiStyle || 0); style.addEventListener('change', () => { cfg.lofiStyle = +style.value; FA.setLofiStyle(+style.value); lazySave(); });
    soundBox.replaceChildren(
      h('div', { class: 'row between' }, h('h3', {}, icon('music', 16), ' Âm thanh tập trung'), h('button', { class: 'btn sm', text: 'Tắt hết', onclick: () => { FA.stopAll(); paintSounds(); paintQuick(); } })),
      h('p', { class: 'small muted', text: 'Trộn nhiều âm thanh cùng lúc. Âm thanh được tạo ngay trong máy, không cần mạng, và vẫn phát khi bạn chuyển sang màn khác.' }),
      h('div', { class: 'fs-sounds' }, FA.SOUNDS.map((s) => {
        const v = Math.round((lv[s.id] || 0) * 100);
        const row = h('div', { class: 'fs-srow' + (v ? ' on' : '') },
          h('button', { class: 'fs-sbtn', title: s.hint, onclick: () => toggleSound(s.id) }, h('span', { class: 'fs-sname', text: s.name }), h('span', { class: 'small muted', text: s.hint })),
          h('input', { type: 'range', min: '0', max: '100', value: String(v), 'aria-label': s.name, oninput: (e) => { const val = +e.target.value / 100; row.classList.toggle('on', val > 0); if (val > 0) cfg.mix[s.id] = val; FA.setMaster(cfg.master); FA.setLevel(s.id, val); lazySave(); paintQuick(); } }));
        return row;
      })),
      h('label', { class: 'field' }, 'Kiểu nhạc lofi', style),
      h('label', { class: 'field' }, 'Âm lượng chung', master));
  }

  /* ---------- YouTube ---------- */
  const ytBox = h('div', { class: 'card stack' }), slot = h('div', { class: 'yt-slot' }, h('div', { class: 'yt-empty' }, icon('music', 28), h('p', { text: 'Dán link YouTube để nghe nhạc học bài ngay tại đây.' })));
  const yin = h('input', { class: 'input', placeholder: 'Dán link YouTube (video hoặc playlist)', 'aria-label': 'Link YouTube' }), yname = h('input', { class: 'input', placeholder: 'Tên (tùy chọn) để lưu lại', maxlength: '60', 'aria-label': 'Tên' }), ymsg = h('div', { class: 'small muted' });
  function playLink(url, name = '') {
    const p = YT.parseYouTube(url);
    if (!p) { ymsg.textContent = 'Link chưa đúng. Hãy dán link từ youtube.com hoặc youtu.be (video hoặc playlist).'; ymsg.className = 'small'; ymsg.style.color = 'var(--bad, #E5484D)'; return null; }
    ymsg.style.color = ''; ymsg.className = 'small muted'; ymsg.textContent = 'Đang phát. Nếu khung đen hoặc báo lỗi, link có thể bị chủ video tắt nhúng: thử video khác.';
    f.lastLink = url; lazySave(); slot.classList.add('on'); YT.play(p, name); return p;
  }
  function paintYt() {
    yin.value = yin.value || '';
    put(ytBox, 
      h('div', { class: 'row between' }, h('h3', {}, icon('play', 16), ' Nhạc YouTube'), YT.isPlaying() ? h('button', { class: 'btn sm', text: 'Tắt', onclick: () => { YT.stop(); slot.classList.remove('on'); paintYt(); } }) : null),
      h('p', { class: 'small muted', text: 'Trong lúc Focus, YouTube bị chặn ở mọi tab. Bạn chỉ cần copy link rồi dán vào đây để nghe, không cần mở YouTube.' }),
      h('div', { class: 'row gap' }, yin, h('button', { class: 'btn accent', text: 'Phát', onclick: () => { playLink(yin.value); paintYt(); } })),
      h('div', { class: 'row gap' }, yname, h('button', { class: 'btn', text: 'Lưu link', onclick: () => {
        const p = YT.parseYouTube(yin.value); if (!p) { toast('Dán link YouTube hợp lệ trước đã.', 'bad'); return; }
        if (f.links.some((l) => l.key === p.key)) { toast('Link này đã lưu rồi.', ''); return; }
        f.links.push({ id: 'y' + Date.now().toString(36), key: p.key, url: yin.value.trim(), title: yname.value.trim() || (p.kind === 'playlist' ? 'Playlist' : 'Video ' + p.id) }); yname.value = ''; lazySave(); paintYt(); } })),
      ymsg, slot,
      f.links.length ? h('div', { class: 'stack' }, h('div', { class: 'small muted', text: 'Danh sách đã lưu' }), f.links.map((l) => h('div', { class: 'fs-link' },
        h('button', { class: 'fs-lname', title: l.url, onclick: () => { yin.value = l.url; playLink(l.url, l.title); paintYt(); }, text: l.title }),
        h('button', { class: 'fs-del', 'aria-label': 'Xóa', onclick: () => { f.links = f.links.filter((x) => x.id !== l.id); lazySave(); paintYt(); } }, '×')))) : null);
    if (YT.isPlaying()) slot.classList.add('on');
  }

  /* ---------- thống kê ---------- */
  const statBox = h('div', { class: 'card stack' });
  function paintStats() {
    const days = FO.lastDays(7), max = Math.max(60, ...days.map((d) => d.min)), today = FO.todayMin(), goal = cfg.goalMin, pct = Math.min(100, (today / goal) * 100);
    const total = days.reduce((a, d) => a + d.min, 0), ses = days.reduce((a, d) => a + d.sessions, 0);
    put(statBox, 
      h('div', { class: 'row between' }, h('h3', { text: 'Thống kê Focus' }), h('span', { class: 'small muted', text: `Mục tiêu ${cfg.goalMin} phút/ngày` })),
      h('div', { class: 'fs-today' }, h('strong', { class: 'fs-big', text: String(today) }), h('span', { class: 'muted', text: ' phút hôm nay' })),
      h('div', { class: 'bar bar-sun' }, h('div', { class: 'bar-fill', style: { width: pct + '%' } })),
      h('div', { class: 'fs-bars' }, days.map((d) => h('div', { class: 'fs-bcol', title: `${d.k}: ${d.min} phút` }, h('div', { class: 'fs-bar', style: { height: Math.max(3, (d.min / max) * 80) + 'px' } }), h('span', { class: 'small muted', text: d.wd })))),
      h('div', { class: 'row between small muted' }, h('span', { text: `7 ngày: ${total} phút` }), h('span', { text: `${ses} phiên` })));
  }

  /* ---------- cài đặt ---------- */
  async function openSettings() {
    const inputs = {};
    const num = (key, label, min, max) => h('label', { class: 'field' }, label, inputs[key] = h('input', { class: 'input', type: 'number', min: String(min), max: String(max), value: String(cfg[key]), onchange: (e) => { cfg[key] = Math.max(min, Math.min(max, +e.target.value || cfg[key])); e.target.value = cfg[key]; save('focus'); paint(); } }));
    const chk = (key, label, note) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: cfg[key] ? true : null, onchange: (e) => { cfg[key] = e.target.checked; save('focus'); paint(); } }), h('span', {}, label, note ? h('small', { class: 'muted', text: note }) : null));
    const list = h('div', { class: 'row gap wrap fs-chips' });
    const dom = h('input', { class: 'input', placeholder: 'Thêm trang cần chặn, ví dụ: zalo.me' });
    const drawList = () => { put(list, ...cfg.blocklist.map((d) => h('span', { class: 'chip fs-chip' }, d, h('button', { 'aria-label': 'Bỏ ' + d, onclick: () => { cfg.blocklist = cfg.blocklist.filter((x) => x !== d); save('focus'); drawList(); paint(); } }, '×')))); };
    drawList();
    const addDom = () => { const v = dom.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]; if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)) { toast('Tên miền chưa đúng (ví dụ: zalo.me).', 'bad'); return; } if (!cfg.blocklist.includes(v)) cfg.blocklist.push(v); dom.value = ''; save('focus'); drawList(); paint(); };
    dom.addEventListener('keydown', (e) => { if (e.key === 'Enter') addDom(); });
    const body = h('div', { class: 'stack fs-set' },
      h('div', {}, h('div', { class: 'small muted', text: 'Chọn nhanh' }), h('div', { class: 'row gap wrap', style: { marginTop: '6px' } }, PRESETS.map(([a, b, c, l]) => h('button', { class: 'btn sm', text: l, onclick: () => { Object.assign(cfg, { focus: a, short: b, long: c }); for (const k of ['focus', 'short', 'long']) if (inputs[k]) inputs[k].value = String(cfg[k]); save('focus'); paint(); toast(`Đã đặt ${a} phút tập trung, nghỉ ${b}/${c} phút.`, 'good'); } })))),
      h('div', { class: 'grid g2' }, num('focus', 'Tập trung (phút)', 1, 180), num('short', 'Nghỉ ngắn (phút)', 1, 60), num('long', 'Nghỉ dài (phút)', 1, 90), num('every', 'Nghỉ dài sau mấy phiên', 2, 10)),
      num('goalMin', 'Mục tiêu mỗi ngày (phút)', 10, 720),
      chk('auto', 'Tự chuyển pha tiếp theo', 'Hết giờ tập trung thì tự bắt đầu giờ nghỉ và ngược lại.'),
      chk('chime', 'Chuông báo hết giờ'),
      chk('block', 'Chặn trang giải trí khi đang tập trung', 'Áp dụng cho phiên Tập trung. Giờ nghỉ không bị chặn. Tạm dừng vẫn bị chặn, muốn thoát sớm phải gõ câu xác nhận.'),
      h('div', {}, h('div', { class: 'small muted', text: 'Trang bị chặn khi Focus' }), list, h('div', { class: 'row gap', style: { marginTop: '8px' } }, dom, h('button', { class: 'btn', text: 'Thêm', onclick: addDom }), h('button', { class: 'btn ghost', text: 'Mặc định', onclick: () => { cfg.blocklist = FOCUS_BLOCKLIST.slice(); save('focus'); drawList(); paint(); } }))),
      h('p', { class: 'small muted', text: 'YouTube nằm trong danh sách chặn, nhưng khung phát trong trang Focus vẫn chạy bình thường.' }));
    await modal('Cài đặt Focus', body, [{ label: 'Xong', kind: 'accent', value: true }]);
  }

  /* ---------- lắp ráp ---------- */
  root.append(
    pageHead('Tập trung', 'Focus', h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: openSettings }, icon('gear', 16), ' Cài đặt Focus'))),
    scene,
    h('div', { class: 'grid g2 fs-grid' }, taskBox, h('div', { class: 'stack' }, ytBox)),
    h('div', { class: 'grid g2 fs-grid' }, soundBox, statBox));
  setTheme(THEMES.some((t) => t.id === cfg.theme) ? cfg.theme : 'rain');
  YT.attach(slot);
  paintTasks(); paintSounds(); paintQuick(); paintYt(); paintStats(); paint();
  let lastTasks = JSON.stringify(f.tasks) + f.curTask, lastMin = FO.todayMin();
  unsub.push(FO.onFocus(() => {
    paint();
    const sig = JSON.stringify(f.tasks) + f.curTask; if (sig !== lastTasks) { lastTasks = sig; paintTasks(); }
    const m = FO.todayMin(); if (m !== lastMin) { lastMin = m; paintStats(); }
  }));
  function cleanup() { unsub.forEach((u) => u()); unsub.length = 0; if (stopTheme) { stopTheme(); stopTheme = null; } document.removeEventListener('keydown', onKey); if (full) { document.body.classList.remove('fs-lock'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }
}
