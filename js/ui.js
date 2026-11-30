// Tiện ích dựng DOM. Nội dung người dùng luôn gán bằng textContent (an toàn XSS).
// append() bỏ qua null/false để viết điều kiện gọn hơn.
const _append = Element.prototype.append;
Element.prototype.append = function (...nodes) { return _append.apply(this, nodes.filter((x) => x !== null && x !== undefined && x !== false)); };

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Icon SVG tĩnh (chuỗi tin cậy, không có dữ liệu người dùng).
const ICONS = {
  flame: '<path d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-1-.5-2-1-3 3 1 5 4 5 7a7 7 0 0 1-14 0c0-6 5-8 7-13z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  home: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4zM20 4h-6v16a3 3 0 0 1 3-3h3z"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4a3 3 0 0 0-3 0zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  hanzi: '<path d="M4 6h16M12 3v18M6 12h12M7 18h10"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  gamepad: '<rect x="3" y="8" width="18" height="10" rx="4"/><path d="M8 11v4M6 13h4M16 12h.01M18 14h.01"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 3-3 6a3 3 0 0 1-6 1"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
  coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C9 8 7 6.5 8 5s4 0 4 3zM12 8c3 0 5-1.5 4-3s-4 0-4 3z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
};
export function icon(name, size = 18) {
  const wrap = document.createElement('span');
  wrap.className = 'ico';
  wrap.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  return wrap;
}

export function toast(msg, kind = '') {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div', { id: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast ' + kind, text: msg });
  box.append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3000);
}
export function floatXp(text, anchor) {
  const el = h('div', { class: 'floatxp', text });
  const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
  el.style.left = r.left + r.width / 2 + 'px';
  el.style.top = r.top + 'px';
  document.body.append(el);
  setTimeout(() => el.remove(), 700);
}

export function modal(title, body, actions = []) {
  return new Promise((resolve) => {
    const bg = h('div', { class: 'modal-bg' });
    const close = (v) => { bg.remove(); resolve(v); };
    const box = h('div', { class: 'modal card' },
      h('h3', { text: title }), body,
      h('div', { class: 'row end' }, actions.map((a) => h('button', { class: 'btn ' + (a.kind || ''), text: a.label, onclick: () => close(a.value) }))));
    bg.append(box);
    document.body.append(bg);
  });
}

// Bắt gõ đúng 1 câu (cấm dán) rồi mới đi tiếp.
export function noPaste(input) {
  const stop = (e) => e.preventDefault();
  input.addEventListener('paste', stop);
  input.addEventListener('drop', stop);
  input.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') e.preventDefault();
  });
  return input;
}
export function confirmTyped(title, phrase, waitSec = 0) {
  return new Promise((resolve) => {
    const input = noPaste(h('textarea', { class: 'input', rows: 2, placeholder: 'Gõ lại đúng câu trên…' }));
    const okBtn = h('button', { class: 'btn danger', text: 'Xác nhận', disabled: true });
    const info = h('div', { class: 'muted small' });
    const bg = h('div', { class: 'modal-bg' });
    let left = waitSec, ready = false;
    const refresh = () => {
      const typedOk = input.value.trim() === phrase;
      okBtn.disabled = !(typedOk && left <= 0);
      info.textContent = left > 0 ? `Chờ ${left} giây…` : typedOk ? 'Sẵn sàng.' : 'Chưa khớp câu xác nhận.';
    };
    input.addEventListener('input', refresh);
    const timer = setInterval(() => { if (left > 0) left--; refresh(); }, 1000);
    const done = (v) => { clearInterval(timer); bg.remove(); resolve(v); };
    okBtn.addEventListener('click', () => done(true));
    bg.append(h('div', { class: 'modal card' }, h('h3', { text: title }), h('blockquote', { text: phrase }), input, info,
      h('div', { class: 'row end' }, h('button', { class: 'btn', text: 'Hủy', onclick: () => done(false) }), okBtn)));
    document.body.append(bg);
    refresh();
    void ready;
  });
}

export function progress(pct, cls = '') {
  const bar = h('div', { class: 'bar-fill' });
  bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  return h('div', { class: 'bar ' + cls }, bar);
}
export function setProgress(el, pct) {
  el.firstChild.style.width = Math.max(0, Math.min(100, pct)) + '%';
}
export function chip(text, cls = '') { return h('span', { class: 'chip ' + cls, text }); }

// Đồng hồ đếm lùi; trả về {stop}.
export function countdown(sec, onTick, onEnd, anchor) {
  let left = sec, stopped = false;
  onTick && onTick(left);
  const id = setInterval(() => {
    if (stopped) return;
    if (anchor && !anchor.isConnected) { stopped = true; clearInterval(id); return; }
    left--;
    onTick && onTick(left);
    if (left <= 0) { clearInterval(id); stopped = true; onEnd && onEnd(); }
  }, 1000);
  return { stop() { stopped = true; clearInterval(id); }, left: () => left };
}
