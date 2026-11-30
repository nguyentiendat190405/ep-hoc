// Hiệu ứng ăn mừng: pháo hoa, confetti, mưa tim, mưa vàng, sao băng, nụ hôn gió, cầu vồng.
// Canvas một lớp dùng chung; mọi hiệu ứng tự dọn sau khi xong và tôn trọng "Giảm hiệu ứng".
import { state } from './store.js';
import { h } from './ui.js';

const on = () => { const s = state() && state().settings; return !s || s.celebrations !== false; };
const reduced = () => { const s = state() && state().settings; return !!(s && s.reduceMotion); };
const rnd = (a, b) => a + Math.random() * (b - a);
const PAL = ['#FF5A4D', '#FFC93C', '#FCF2DD', '#FF8FB1', '#7BE0AD', '#6EC3FF', '#C792FF', '#FF9F43'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

let cv = null, cx = null, parts = [], raf = 0;
function ensure() {
  if (cv && cv.isConnected) return;
  cv = h('canvas', { class: 'fx-canvas' });
  cv.width = innerWidth; cv.height = innerHeight;
  document.body.append(cv);
  cx = cv.getContext('2d');
}
function heartPath(c, x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.55, y - s * 1.1, x, y - s * 0.55);
  c.bezierCurveTo(x + s * 0.55, y - s * 1.1, x + s, y - s * 0.4, x, y + s * 0.35); c.closePath();
}
function starPath(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
function tick() {
  if (!cv) return;
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const p of parts) {
    p.life++; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    const k = Math.max(0, 1 - p.life / p.max);
    cx.save(); cx.globalAlpha = p.fade ? k : 1; cx.fillStyle = p.color; cx.translate(p.x, p.y); cx.rotate(p.rot);
    if (p.shape === 'rect') cx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
    else if (p.shape === 'heart') { heartPath(cx, 0, 0, p.size); cx.fill(); }
    else if (p.shape === 'star') { starPath(cx, 0, 0, p.size); cx.fill(); }
    else if (p.shape === 'balloon') { cx.beginPath(); cx.ellipse(0, 0, p.size * 0.8, p.size, 0, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(-p.size * 0.3, -p.size * 0.35, p.size * 0.35, 3.6, 4.7); cx.stroke(); cx.strokeStyle = 'rgba(120,100,90,.6)'; cx.beginPath(); cx.moveTo(0, p.size); cx.quadraticCurveTo(6, p.size * 1.6, -2, p.size * 2.2); cx.stroke(); }
    else if (p.shape === 'petal') { cx.beginPath(); cx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, 7); cx.fill(); }
    else if (p.shape === 'coin') { cx.scale(Math.cos(p.life * 0.2), 1); cx.beginPath(); cx.arc(0, 0, p.size, 0, 7); cx.fill(); cx.fillStyle = '#B8860B'; cx.beginPath(); cx.arc(0, 0, p.size * 0.6, 0, 7); cx.fill(); }
    else { cx.beginPath(); cx.arc(0, 0, p.size, 0, 7); cx.fill(); }
    cx.restore();
  }
  parts = parts.filter((p) => p.life < p.max && p.y < cv.height + 60);
  if (parts.length || pending > 0) raf = requestAnimationFrame(tick);
  else { cv.remove(); cv = null; raf = 0; }
}
let pending = 0;
function add(list) { ensure(); parts.push(...list); if (!raf) raf = requestAnimationFrame(tick); }
function later(ms, fn) { pending++; setTimeout(() => { pending--; fn(); if (!raf && cv) raf = requestAnimationFrame(tick); }, ms); }
const P = (o) => ({ x: 0, y: 0, vx: 0, vy: 0, g: 0.12, drag: 0.99, life: 0, max: 90, size: 3, color: '#fff', shape: 'dot', rot: 0, vr: 0, fade: true, ...o });

function burst(x, y) {
  const col = pick(PAL), col2 = pick(PAL), n = 70, out = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + rnd(-0.05, 0.05), sp = rnd(2, 7.5);
    out.push(P({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.07, drag: 0.965, max: rnd(55, 95), size: rnd(1.6, 3.2), color: i % 3 ? col : col2 }));
  }
  add(out);
}
function banner(text, ms = 1800) {
  const b = h('div', { class: 'fx-banner', text });
  document.body.append(b); setTimeout(() => b.remove(), ms);
}

export function fireworks(n = 9) {
  for (let i = 0; i < n; i++) later(i * 380, () => burst(rnd(innerWidth * 0.15, innerWidth * 0.85), rnd(innerHeight * 0.12, innerHeight * 0.5)));
}
export function confetti() {
  const out = [];
  for (let i = 0; i < 160; i++) out.push(P({ x: rnd(0, innerWidth), y: rnd(-innerHeight * 0.4, -10), vx: rnd(-1.5, 1.5), vy: rnd(1, 4), g: 0.05, drag: 0.995, max: 260, size: rnd(6, 11), color: pick(PAL), shape: 'rect', rot: rnd(0, 6), vr: rnd(-0.2, 0.2), fade: false }));
  add(out);
}
export function heartsRain() {
  const out = [];
  for (let i = 0; i < 46; i++) out.push(P({ x: rnd(0, innerWidth), y: innerHeight + rnd(0, 300), vx: rnd(-0.6, 0.6), vy: rnd(-5, -2.5), g: -0.01, drag: 0.998, max: 280, size: rnd(9, 20), color: pick(['#FF5A7D', '#FF8FB1', '#FF3B6B', '#FFC2D4']), shape: 'heart', vr: rnd(-0.03, 0.03) }));
  add(out);
}
export function coinRain() {
  const out = [];
  for (let i = 0; i < 90; i++) out.push(P({ x: rnd(0, innerWidth), y: rnd(-innerHeight * 0.6, -10), vy: rnd(2, 5), g: 0.12, drag: 0.998, max: 320, size: rnd(7, 12), color: '#FFC93C', shape: 'coin', fade: false }));
  add(out);
}
export function starsRain() {
  const out = [];
  for (let i = 0; i < 26; i++) {
    const x = rnd(innerWidth * 0.3, innerWidth * 1.1), y = rnd(-80, innerHeight * 0.3);
    for (let t = 0; t < 8; t++) out.push(P({ x: x - t * 9, y: y - t * 9, vx: -6, vy: 6, g: 0, drag: 1, max: 40 + t * 3, size: 3.5 - t * 0.3, color: t ? '#FFE9A6' : '#fff', shape: t ? 'dot' : 'star' }));
  }
  add(out);
}
export function balloons() {
  const out = [], cols = ['#FF5A7D', '#FFC93C', '#6EC3FF', '#7BE0AD', '#C792FF', '#FF9F43'];
  for (let i = 0; i < 34; i++) out.push(P({ x: rnd(20, innerWidth - 20), y: innerHeight + rnd(20, 400), vx: rnd(-0.4, 0.4), vy: rnd(-3.4, -1.6), g: -0.004, drag: 0.999, max: 420, size: rnd(14, 24), color: pick(cols), shape: 'balloon', fade: false }));
  add(out);
}
export function sakura() {
  const out = [];
  for (let i = 0; i < 120; i++) out.push(P({ x: rnd(0, innerWidth * 1.1), y: rnd(-innerHeight * 0.5, -10), vx: rnd(-2.2, -0.4), vy: rnd(1, 2.6), g: 0.004, drag: 0.999, max: 380, size: rnd(4, 8), color: pick(['#FFC2D4', '#FFB0C8', '#FFD9E4', '#FF9DBB']), shape: 'petal', rot: rnd(0, 6), vr: rnd(-0.1, 0.1), fade: false }));
  add(out);
}
export function snow() {
  const out = [];
  for (let i = 0; i < 170; i++) out.push(P({ x: rnd(0, innerWidth), y: rnd(-innerHeight * 0.6, -10), vx: rnd(-0.5, 0.5), vy: rnd(0.8, 2.2), g: 0.002, drag: 0.999, max: 420, size: rnd(1.6, 4.2), color: '#FFFFFF', fade: false }));
  add(out);
}
export function aurora() {
  const w = h('div', { class: 'fx-aurora' }); document.body.append(w); setTimeout(() => w.remove(), 4200);
  const out = []; for (let i = 0; i < 40; i++) out.push(P({ x: rnd(0, innerWidth), y: rnd(0, innerHeight * 0.6), vx: rnd(-0.2, 0.2), vy: rnd(-0.3, 0.3), g: 0, drag: 1, max: rnd(80, 200), size: rnd(1.5, 3.5), color: '#FFFFFF', shape: 'star' }));
  add(out);
}
const KISS_SVG = `<svg viewBox="0 0 120 120" width="100%" height="100%"><circle cx="60" cy="60" r="52" fill="#FFCF4A" stroke="#E0A31B" stroke-width="3"/><ellipse cx="34" cy="74" rx="9" ry="6" fill="#FF8FA0" opacity=".7"/><ellipse cx="86" cy="74" rx="9" ry="6" fill="#FF8FA0" opacity=".7"/><path d="M33 52q8-8 16 0" fill="none" stroke="#6B3B00" stroke-width="5" stroke-linecap="round"/><circle cx="82" cy="53" r="6" fill="#6B3B00"/><path d="M55 80c0-6 5-8 9-6 5-2 9 1 8 6-1 4-6 6-8.5 8-2.5-2-8.5-4-8.5-8z" fill="#E8344E"/><path d="M57 80h13" stroke="#B01E36" stroke-width="2" stroke-linecap="round"/></svg>`;
export function kiss() {
  const wrap = h('div', { class: 'fx-kiss' });
  const face = h('div', { class: 'fx-kiss-face' }); face.innerHTML = KISS_SVG;
  wrap.append(face);
  const n = reduced() ? 0 : 14;
  for (let i = 0; i < n; i++) {
    const hh = h('span', { class: 'fx-heart' });
    hh.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="#FF4D79"/></svg>';
    hh.style.setProperty('--dx', rnd(60, 380) + 'px'); hh.style.setProperty('--dy', rnd(-260, 40) + 'px'); hh.style.setProperty('--r', rnd(-40, 40) + 'deg'); hh.style.animationDelay = i * 90 + 'ms';
    wrap.append(hh);
  }
  document.body.append(wrap); setTimeout(() => wrap.remove(), 3200);
}
export function rainbow() {
  const colors = ['#E5484D', '#FF9F43', '#FFD23F', '#3DD68C', '#4DA8FF', '#7C5CFF'];
  const w = h('div', { class: 'fx-rainbow' });
  w.innerHTML = '<svg viewBox="0 0 400 220" width="100%"><g fill="none" stroke-linecap="round" stroke-width="16">' + colors.map((c, i) => `<path class="arc" style="animation-delay:${i * 0.12}s" d="M${30 + i * 17} 210a${170 - i * 17} ${170 - i * 17} 0 0 1 ${340 - i * 34} 0" stroke="${c}" pathLength="1"/>`).join('') + '</g></svg>';
  document.body.append(w); setTimeout(() => w.remove(), 3600);
}

export const EGGS = [
  { id: 'fireworks', name: 'Pháo hoa', say: 'Pháo hoa chúc mừng bạn!', run: () => fireworks(10) },
  { id: 'kiss', name: 'Nụ hôn gió', say: 'Mwah! Nụ hôn gió gửi tặng bạn.', run: () => { kiss(); heartsRain(); } },
  { id: 'confetti', name: 'Mưa confetti', say: 'Confetti bay khắp nơi!', run: () => confetti() },
  { id: 'hearts', name: 'Mưa trái tim', say: 'Cả bầu trời toàn trái tim.', run: () => heartsRain() },
  { id: 'rainbow', name: 'Cầu vồng', say: 'Sau cơn mưa là cầu vồng.', run: () => { rainbow(); confetti(); } },
  { id: 'stars', name: 'Sao băng', say: 'Ước đi, sao băng đang bay!', run: () => starsRain() },
  { id: 'coins', name: 'Mưa vàng', say: 'Mưa vàng rơi xuống, hốt đi!', run: () => coinRain() },
  { id: 'balloons', name: 'Bóng bay', say: 'Bay lên nào, bóng bay đủ màu!', run: () => balloons() },
  { id: 'sakura', name: 'Hoa anh đào', say: 'Cánh hoa rơi như mơ.', run: () => { sakura(); } },
  { id: 'snow', name: 'Tuyết rơi', say: 'Tuyết rơi giữa mùa thi.', run: () => snow() },
  { id: 'aurora', name: 'Cực quang', say: 'Cực quang chỉ dành cho người kiên trì.', run: () => aurora() },
];
export function playEgg(id) {
  if (!on()) return;
  const e = EGGS.find((x) => x.id === id) || EGGS[0];
  if (reduced()) { banner(e.say); return; }
  e.run();
}
// Cột mốc lớn: pháo hoa + nụ hôn gió + chữ chúc mừng.
export function milestone(text, big = false) {
  if (!on()) return;
  if (reduced()) { banner(text, 2600); return; }
  banner(text, 3200);
  fireworks(big ? 16 : 8);
  if (big) { kiss(); setTimeout(confetti, 700); }
}
export { banner };
