// Trình phát YouTube nằm ngay trong Ép Học. YouTube bị chặn ở mọi tab khác khi đang Focus,
// nhưng khung nhúng (iframe) ở đây vẫn chạy vì luật chặn chỉ áp cho trang chính.
import { h, icon } from './ui.js';

const ID = /^[\w-]{11}$/;
export function parseYouTube(input) {
  let s = String(input || '').trim(); if (!s) return null;
  if (!/^https?:\/\//i.test(s)) { if (ID.test(s)) s = 'https://www.youtube.com/watch?v=' + s; else s = 'https://' + s; }
  let u; try { u = new URL(s); } catch (e) { return null; }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id = '', list = u.searchParams.get('list') || '';
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const p = u.pathname.split('/').filter(Boolean);
    if (p[0] === 'watch') id = u.searchParams.get('v') || '';
    else if (['shorts', 'live', 'embed', 'v'].includes(p[0])) id = p[1] || '';
    else if (p[0] === 'playlist') id = '';
  } else return null;
  if (id && !ID.test(id)) id = '';
  if (list && !/^[\w-]{10,60}$/.test(list)) list = '';
  if (!id && !list) return null;
  let start = 0; const t = u.searchParams.get('t') || u.searchParams.get('start');
  if (t) { const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); if (m) start = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); }
  const key = id ? 'v:' + id + (list ? ':' + list : '') : 'l:' + list;
  return { id, list, start, key, kind: id ? 'video' : 'playlist' };
}
export function embedUrl(p) {
  const q = new URLSearchParams({ autoplay: '1', rel: '0', modestbranding: '1', playsinline: '1' });
  if (p.start) q.set('start', String(p.start));
  if (p.id) { if (p.list) q.set('list', p.list); return `https://www.youtube.com/embed/${p.id}?${q}`; }
  q.set('list', p.list); return `https://www.youtube.com/embed/videoseries?${q}`;
}

let dock = null, frameBox = null, titleEl = null, cur = null, slot = null, raf = 0, mini = true;
function ensureDock() {
  if (dock) return;
  titleEl = h('span', { class: 'ytd-title', text: 'YouTube' });
  frameBox = h('div', { class: 'ytd-frame' });
  dock = h('div', { class: 'yt-dock hidden', 'aria-label': 'Trình phát YouTube' },
    h('div', { class: 'ytd-bar' }, icon('play', 12), titleEl,
      h('button', { class: 'ytd-x', title: 'Mở trang Focus', onclick: () => { location.hash = '#/focus'; } }, icon('timer', 12)),
      h('button', { class: 'ytd-x', title: 'Tắt trình phát', onclick: () => stop() }, '×')),
    frameBox);
  document.body.append(dock);
}
export function play(parsed, title = '') {
  ensureDock(); cur = parsed;
  frameBox.replaceChildren(h('iframe', { src: embedUrl(parsed), allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: 'true', referrerpolicy: 'strict-origin-when-cross-origin', title: 'YouTube', loading: 'eager' }));
  titleEl.textContent = title || (parsed.kind === 'playlist' ? 'Danh sách phát' : 'Đang phát');
  dock.classList.remove('hidden'); layout();
}
export function stop() { if (!dock) return; frameBox.replaceChildren(); dock.classList.add('hidden'); cur = null; stopLoop(); document.dispatchEvent(new Event('yt-stop')); }
export const current = () => cur;
export const isPlaying = () => !!cur;

function layout() {
  if (!dock || !cur) return;
  if (slot && slot.isConnected) {
    const r = slot.getBoundingClientRect();
    dock.classList.remove('mini'); dock.classList.add('docked');
    Object.assign(dock.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto' });
  } else {
    dock.classList.add('mini'); dock.classList.remove('docked');
    Object.assign(dock.style, { left: '', top: '', width: '', height: '', right: '16px', bottom: '110px' });
  }
}
function loop() { layout(); raf = requestAnimationFrame(loop); }
function stopLoop() { cancelAnimationFrame(raf); raf = 0; }
// Trang Focus gọi attach(slotEl) để đặt trình phát vào đúng khung; rời trang thì detach(): thu nhỏ ở góc.
export function attach(el) { slot = el; if (cur && !raf) loop(); }
export function detach() { slot = null; stopLoop(); layout(); }
void mini;
