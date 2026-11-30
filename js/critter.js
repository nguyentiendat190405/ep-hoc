// Thú cưng sống động: tự đi lại, leo tường, nhảy lên thẻ, ăn chữ, đuổi con trỏ, chơi bóng, ngủ, dỗi khi bị bỏ rơi.
// Không sửa DOM của trang: chữ bị "ăn" chỉ là lớp che tạm thời, tự trả lại sau vài giây.
import { h, icon } from './ui.js';
import { state } from './store.js';
import { petById, petSvg } from './pets.js';
import * as R from './rewards.js';

const S = 84;                      // kích thước hộp thú cưng (px)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const W = () => innerWidth, H = () => innerHeight;
const gY = () => H() - S - 2;
const route = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'home');
// Các màn đang làm bài có đồng hồ/đáp án: thú cưng chỉ đi dưới đáy, không ăn chữ, không leo lên thẻ.
const QUIET = new Set(['session', 'mock', 'games', 'learn', 'speaking', 'writing', 'listening', 'review', 'quick', 'call', 'lazy', 'onboarding', 'focus']);

// Tính cách từng con: tốc độ + trọng số hành động.
const BASE = { walk: 3, idle: 2, sleep: 1.2, chase: 1.6, ball: 1.4, climb: 1.2, plat: 1.4, eat: 1.4, ceil: 0.4 };
const TRAIT = {
  dog: { speed: 130, w: { ball: 4, chase: 3, walk: 3.5, sleep: 0.8 }, spec: null },
  cat: { speed: 105, w: { plat: 3.5, climb: 2.6, chase: 2.6, sleep: 2.4, ceil: 0.8, ball: 1 }, spec: null },
  hamster: { speed: 120, w: { eat: 3.6, walk: 3, climb: 0.6 }, spec: null },
  owl: { speed: 95, w: { plat: 3.2, sleep: 2, climb: 0.6, eat: 1, chase: 0.6 }, spec: 'fly' },
  snake: { speed: 70, w: { walk: 4, climb: 0.2, plat: 0.5, ceil: 0, eat: 1.2 }, spec: null },
  fox: { speed: 125, w: { chase: 3.6, plat: 2.4, climb: 1.4, eat: 1.6 }, spec: null },
  panda: { speed: 85, w: { eat: 3.4, sleep: 2.6, walk: 1.6, climb: 0.5, plat: 0.8 }, spec: 'roll' },
  penguin: { speed: 90, w: { walk: 2, climb: 0.3, plat: 0.6 }, spec: 'slide' },
  unicorn: { speed: 115, w: { walk: 3, plat: 2.2, chase: 2, climb: 0.8 }, spec: 'trail' },
  dragon: { speed: 110, w: { plat: 2.4, climb: 1.6, eat: 1.4 }, spec: 'fire' },
  cosmic: { speed: 120, w: { plat: 1.4, climb: 0.4, eat: 0.8 }, spec: 'fly' },
};
const LINES = {
  eat: ['Nom nom nom!', 'Chữ này ngon ghê.', 'Từ này hơi dai.', 'Cho tớ nếm thử nhé.', 'Ợ... no rồi.'],
  sulk: ['Hứ!', 'Cậu bỏ tớ lâu quá rồi.', 'Không thèm nói chuyện nữa.', 'Vuốt tớ đi rồi tớ tha.', 'Tớ dỗi rồi nha.'],
  refuse: ['Không thèm!', 'Hừ, chưa tha đâu.', 'Vuốt thêm đi...', 'Còn giận lắm.'],
  forgive: ['Thôi được, tha cho đó.', 'Hứ... nhưng mà thích lắm.', 'Làm lành nhé!'],
  climb: ['Tớ trèo cao hơn cậu rồi nè!', 'Nhìn từ trên này đẹp ghê.', 'Đừng nhìn xuống, hơi sợ.'],
  ball: ['Ném bóng đi!', 'Bóng của tớ!', 'Chơi nữa, chơi nữa!'],
  wake: ['Hửm? Tớ chỉ chợp mắt thôi mà.', 'Ngáp... dậy rồi.', 'Cậu đánh thức tớ à?'],
  drop: ['Chóng mặt quá!', 'Thả tớ xuống từ từ thôi!', 'Ối, quay mòng mòng.'],
  hungry: ['Tớ đói rồi...', 'Có bánh không cậu?', 'Bụng kêu ọt ọt.'],
  chase: ['Bắt được rồi!', 'Con trỏ của tớ!', 'Đừng chạy!'],
  pat: ['Hihi, thích quá.', 'Thêm nữa đi.', 'Cậu học giỏi lắm.', 'Mwah!'],
  fire: ['Phù phù!', 'Rực lửa!', 'Đốt hết lười biếng!'],
};

let el = null, body = null, art = null, bubble = null, menu = null, ballEl = null, zzz = null, anger = null;
let id = '', gen = 0, preview = false, ctxLine = () => '', onChange = () => {};
let pos = { x: 160, y: 0 }, rot = 0, face = 1, surf = 'ground';
let mouse = { x: 0, y: 0, t: 0 };
let sulking = false, forgive = 0, sleeping = false, held = false;
let masks = [], moodTimer = 0, talkTimer = 0, bubbleTimer = 0, menuTimer = 0, running = false;

const mode = () => { const s = state().settings; if (s.reduceMotion) return 'calm'; return s.petActivity || 'normal'; };
const trait = () => TRAIT[id] || TRAIT.dog;
const quiet = () => QUIET.has(route());

/* ---------- vẽ ---------- */
function apply() {
  if (!el) return;
  el.style.transform = `translate(${pos.x}px,${pos.y}px)`;
  body.style.transform = `rotate(${rot}deg) scaleX(${face})`;
  const high = pos.y < 70;
  bubble.classList.toggle('below', high); menu.classList.toggle('below', high);
}
function setCls(c, on) { if (body) body.classList.toggle(c, !!on); }
function clampBubble() {
  if (!bubble || bubble.classList.contains('hidden')) return;
  bubble.style.setProperty('--sx', '0px');
  const r = bubble.getBoundingClientRect();
  const dx = r.left < 8 ? 8 - r.left : r.right > W() - 8 ? W() - 8 - r.right : 0;
  bubble.style.setProperty('--sx', dx + 'px');
}
export function say(text, ms = 3800) {
  if (!bubble || !text) return;
  bubble.textContent = text; bubble.classList.remove('hidden'); clampBubble();
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => bubble && bubble.classList.add('hidden'), ms);
}
export function hop() { if (!body) return; body.classList.remove('hop'); void body.offsetWidth; body.classList.add('hop'); setTimeout(() => body && body.classList.remove('hop'), 700); }
function hearts(n = 5) {
  if (!el) return;
  for (let i = 0; i < n; i++) {
    const s = h('span', { class: 'cr-heart' }, icon('heart', 16));
    s.style.setProperty('--dx', rnd(-34, 34) + 'px'); s.style.animationDelay = i * 90 + 'ms';
    el.append(s); setTimeout(() => s.remove(), 1500);
  }
}
function spark(x, y, color = '#FFD36B') {
  const s = h('span', { class: 'cr-spark' }); s.style.cssText = `left:${x}px;top:${y}px;background:${color}`;
  document.body.append(s); setTimeout(() => s.remove(), 900);
}
function crumbs(x, y) {
  for (let i = 0; i < 6; i++) { const s = h('span', { class: 'cr-crumb' }); s.style.cssText = `left:${x}px;top:${y}px;--dx:${rnd(-26, 26)}px;--dy:${rnd(10, 36)}px`; document.body.append(s); setTimeout(() => s.remove(), 700); }
}

/* ---------- chuyển động ---------- */
function tween(dur, fn, my) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (t) => { if (my !== gen) { res(false); return; } const k = Math.min(1, (t - t0) / Math.max(1, dur)); fn(k); apply(); if (k < 1) requestAnimationFrame(step); else res(true); };
    requestAnimationFrame(step);
  });
}
function setFace(dx, dy) {
  if (surf === 'left') { if (Math.abs(dy) > 1) face = dy < 0 ? -1 : 1; }
  else if (surf === 'right') { if (Math.abs(dy) > 1) face = dy < 0 ? 1 : -1; }
  else if (surf === 'ceil') { if (Math.abs(dx) > 1) face = dx > 0 ? -1 : 1; }
  else if (Math.abs(dx) > 1) face = dx > 0 ? 1 : -1;
}
const ROT = { ground: 0, plat: 0, air: 0, left: 90, right: -90, ceil: 180 };
async function setSurf(s, my) {
  surf = s; const to = ROT[s], from = rot; if (from === to) return true;
  return tween(220, (k) => { rot = from + (to - from) * k; }, my);
}
async function go(tx, ty, speed, my, o = {}) {
  const sx = pos.x, sy = pos.y, dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
  if (d < 2) return true;
  setFace(dx, dy); setCls('walk', true); let last = 0;
  const ok = await tween((d / speed) * 1000, (k) => {
    pos.x = sx + dx * k; pos.y = sy + dy * k;
    if (o.trail && k - last > 0.04) { last = k; spark(pos.x + S / 2 + rnd(-10, 10), pos.y + S - 10, pickOf(['#FF8FB1', '#FFD23F', '#6EE7B7', '#7C9CFF'])); }
  }, my);
  setCls('walk', false); return ok;
}
async function jump(tx, ty, my, hgt = 60) {
  const sx = pos.x, sy = pos.y, r0 = rot, d = Math.hypot(tx - sx, ty - sy);
  face = tx - sx > 1 ? 1 : tx - sx < -1 ? -1 : face; surf = 'air'; setCls('air', true);
  const ok = await tween(280 + d * 0.9, (k) => { pos.x = sx + (tx - sx) * k; pos.y = sy + (ty - sy) * k - Math.sin(Math.PI * k) * hgt; rot = r0 * (1 - k); }, my);
  setCls('air', false); rot = 0; return ok;
}
function land(kind = 'ground') { surf = kind; rot = 0; apply(); setCls('squash', true); setTimeout(() => setCls('squash', false), 340); }
async function fall(my) {
  const ty = gY(); if (pos.y >= ty - 1) { pos.y = ty; if (surf !== 'ground') land(); return true; }
  surf = 'air'; setCls('air', true); const r0 = rot; let vy = 0, last = performance.now(), n = 0;
  await new Promise((res) => {
    const step = (t) => {
      if (my !== gen) { res(); return; }
      const dt = Math.min(0.04, (t - last) / 1000); last = t; vy += 1900 * dt; pos.y += vy * dt; n++; rot = r0 * Math.max(0, 1 - n / 14);
      if (pos.y >= ty) { pos.y = ty; apply(); res(); return; } apply(); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  setCls('air', false); if (my === gen) land(); return my === gen;
}
async function toGround(my) { if (surf !== 'ground' || Math.abs(pos.y - gY()) > 2) await fall(my); }

/* ---------- chữ để ăn ---------- */
function bgOf(node) {
  for (let e = node; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (/gradient|url\(/.test(cs.backgroundImage)) return null;
    const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(',').map(Number); if (p.length < 4 || p[3] > 0.95) return cs.backgroundColor; }
  }
  return getComputedStyle(document.body).backgroundColor;
}
function findWord() {
  const root = document.getElementById('view'); if (!root) return null;
  const SKIP = 'button,input,textarea,select,script,style,.opt,.btn,.blur,.cr-mask,[data-no-eat],.hero-bold,.chip,.pill,.seg,svg,.reveal-bg,.modal,.tab,.nav-item,code,.mono';
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) { const p = n.parentElement; if (!p || n.nodeValue.trim().length < 5 || p.closest(SKIP)) return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; } });
  const nodes = []; let n, guard = 0;
  while ((n = tw.nextNode()) && guard++ < 500) { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width > 24 && b.top > 80 && b.bottom < H() - S - 24 && b.right < W()) nodes.push(n); }
  for (let t = 0; t < 10 && nodes.length; t++) {
    const node = nodes.splice(Math.floor(Math.random() * nodes.length), 1)[0];
    const words = [...node.nodeValue.matchAll(/\S{4,}/g)]; if (!words.length) continue;
    const w = pickOf(words), rg = document.createRange(); rg.setStart(node, w.index); rg.setEnd(node, w.index + w[0].length);
    const rc = rg.getClientRects()[0]; if (!rc || rc.width < 18 || rc.width > 220) continue;
    const bg = bgOf(node.parentElement); if (!bg) continue;
    return { rect: rc, bg };
  }
  return null;
}
function maskWord(rect, bg) {
  const m = h('div', { class: 'cr-mask' });
  m.style.cssText = `left:${rect.left - 2}px;top:${rect.top - 1}px;width:${rect.width + 4}px;height:${rect.height + 2}px;background:${bg}`;
  document.body.append(m); masks.push(m);
  setTimeout(() => dropMask(m), rnd(6000, 10000));
}
function dropMask(m) { const i = masks.indexOf(m); if (i < 0) return; masks.splice(i, 1); m.classList.add('out'); setTimeout(() => m.remove(), 500); }
function clearMasks() { masks.slice().forEach((m) => { m.remove(); }); masks = []; }

/* ---------- hành động ---------- */
const ACT = {
  async idle(my) { setCls('idle', true); if (Math.random() < 0.4) face = -face; await wait(rnd(1600, 3600)); setCls('idle', false); },
  async walk(my) {
    await toGround(my); const sp = trait().speed * (mode() === 'wild' ? 1.25 : 1);
    const tx = clamp(pos.x + rnd(-380, 380), 4, W() - S - 4);
    await go(tx, gY(), sp, my, { trail: trait().spec === 'trail' });
  },
  async sleep(my) {
    await toGround(my); sleeping = true; setCls('sleep', true); zzz.classList.remove('hidden');
    await wait(rnd(9000, 16000));
    // dậy nếu chưa bị đánh thức
    if (my === gen) wakeUp(false);
  },
  async chase(my) {
    if (Date.now() - mouse.t > 7000) return ACT.walk(my);
    await toGround(my); const t0 = Date.now(), sp = trait().speed * 1.4;
    say(pickOf(LINES.chase), 1800);
    while (my === gen && Date.now() - t0 < 5200) {
      const tx = clamp(mouse.x - S / 2, 0, W() - S);
      if (Math.abs(tx - pos.x) < 34) { await jump(tx, clamp(mouse.y - S * 0.6, 50, gY()), my, 40); await wait(350); break; }
      await go(pos.x + Math.sign(tx - pos.x) * Math.min(90, Math.abs(tx - pos.x)), gY(), sp, my);
    }
  },
  async ball(my) {
    await toGround(my); ballEl = h('div', { class: 'cr-ball' }); ballEl.innerHTML = '<svg viewBox="0 0 30 30" width="26" height="26"><circle cx="15" cy="15" r="13" fill="#FF5A4D"/><path d="M4 12q11 6 22 0M4 19q11-6 22 0" stroke="#fff" stroke-width="2.4" fill="none"/><circle cx="15" cy="15" r="13" fill="none" stroke="#B3342C" stroke-width="1.6"/></svg>';
    document.body.append(ballEl);
    let bx = clamp(pos.x + (Math.random() < 0.5 ? -1 : 1) * rnd(160, 340), 20, W() - 50), by = H() - 32;
    ballEl.style.transform = `translate(${bx}px,${by}px)`;
    say(pickOf(LINES.ball), 2200);
    for (let i = 0; i < 4 && my === gen; i++) {
      const side = bx > pos.x ? -1 : 1;
      await go(clamp(bx + side * S * 0.55 - S / 2 + S / 2, 0, W() - S), gY(), trait().speed * 1.5, my);
      if (my !== gen) break;
      const nx = clamp(bx + (side * -1) * rnd(160, 340), 24, W() - 50), sx = bx;
      hop();
      await tween(650, (k) => { const px = sx + (nx - sx) * k, py = by - Math.sin(Math.PI * k) * 90; ballEl.style.transform = `translate(${px}px,${py}px) rotate(${k * 720}deg)`; }, my);
      bx = nx;
    }
    if (ballEl) { ballEl.remove(); ballEl = null; }
    if (my === gen && !preview) R.addMood(6);
  },
  async climb(my) {
    await toGround(my); const side = pos.x < W() / 2 ? 'left' : 'right', wx = side === 'left' ? 0 : W() - S;
    await go(wx, gY(), trait().speed, my); if (my !== gen) return;
    await setSurf(side, my); if (my !== gen) return;
    const top = rnd(H() * 0.12, H() * 0.55), goCeil = mode() !== 'calm' && (TRAIT[id].w.ceil ?? BASE.ceil) > 0 && Math.random() < 0.3;
    await go(wx, goCeil ? 0 : top, trait().speed * 0.75, my);
    if (my !== gen) return; setCls('hang', true); say(pickOf(LINES.climb), 2600);
    if (goCeil) {
      await setSurf('ceil', my); await wait(300);
      await go(clamp(pos.x + (side === 'left' ? 1 : -1) * rnd(160, 520), 0, W() - S), 0, trait().speed * 0.8, my);
    } else await wait(rnd(900, 2200));
    setCls('hang', false); if (my !== gen) return;
    if (Math.random() < 0.55 || goCeil) { await fall(my); }
    else { await go(wx, gY(), trait().speed * 0.8, my); await setSurf('ground', my); }
  },
  async plat(my) {
    if (quiet()) return ACT.walk(my);
    const list = [...document.querySelectorAll('#view .card, #view .course-card, #view .tile-link')].map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 170 && r.top > S + 70 && r.top < H() - 150 && r.left >= 0 && r.right <= W());
    if (!list.length) return ACT.climb(my);
    await toGround(my); const r = pickOf(list);
    const tx = clamp(r.left + rnd(10, Math.max(12, r.width - S - 10)), r.left, r.right - S), ty = r.top - S + 10;
    await jump(tx, ty, my, 90 + Math.max(0, gY() - ty) * 0.18); if (my !== gen) return; land('plat');
    setCls('idle', true); if (Math.random() < 0.6) say(pickOf(petById(id).lines), 3200);
    const stay = rnd(3000, 7000), t0 = Date.now();
    while (my === gen && Date.now() - t0 < stay) { await wait(500); if (Math.random() < 0.2) { face = -face; apply(); } }
    setCls('idle', false); if (my !== gen) return;
    await jump(clamp(tx + rnd(-140, 140), 0, W() - S), gY(), my, 50); if (my === gen) land();
  },
  async eat(my) {
    if (quiet()) return ACT.walk(my);
    const count = Math.round(rnd(1, mode() === 'wild' ? 4 : 3)); let any = false;
    for (let i = 0; i < count && my === gen; i++) {
      const w = findWord(); if (!w) break;
      const r = w.rect, tx = clamp(r.left + r.width / 2 - S / 2, 0, W() - S), ty = clamp(r.bottom - S * 0.32, 60, gY());
      if (!any) await toGround(my);
      await jump(tx, ty, my, 70 + Math.abs(pos.y - ty) * 0.15); if (my !== gen) break; surf = 'plat';
      setCls('chew', true); crumbs(r.left + r.width / 2, r.top + r.height / 2); maskWord(r, w.bg);
      await wait(rnd(800, 1300)); setCls('chew', false); any = true;
    }
    if (my !== gen) return;
    if (any) say(pickOf(LINES.eat), 2400); else say('Chẳng có chữ nào để ăn...', 2200);
    await wait(500);
  },
  async roll(my) { await toGround(my); const dir = Math.random() < 0.5 ? -1 : 1, sx = pos.x, tx = clamp(sx + dir * rnd(180, 360), 0, W() - S), r0 = 0; face = dir; setCls('rolling', true); await tween(Math.abs(tx - sx) * 4.2, (k) => { pos.x = sx + (tx - sx) * k; rot = r0 + dir * 360 * 1.6 * k; }, my); rot = 0; apply(); setCls('rolling', false); },
  async slide(my) { await toGround(my); const dir = Math.random() < 0.5 ? -1 : 1, tx = clamp(pos.x + dir * rnd(240, 520), 0, W() - S); face = dir; setCls('sliding', true); await go(tx, gY(), 300, my); setCls('sliding', false); },
  async fire(my) {
    await toGround(my); const f = h('div', { class: 'cr-fire' }); f.innerHTML = '<svg viewBox="0 0 60 40" width="64" height="42"><path d="M0 20C14 6 30 2 58 8 44 14 40 20 58 26 30 38 14 34 0 20z" fill="#FF7A1A"/><path d="M4 20C16 12 30 10 48 14 40 18 38 22 48 26 30 32 14 28 4 20z" fill="#FFD23F"/></svg>';
    f.style.cssText = `left:${face > 0 ? S - 12 : -52}px;top:${S * 0.42}px;${face < 0 ? 'transform:scaleX(-1)' : ''}`; el.append(f); say(pickOf(LINES.fire), 1600); setCls('chew', true);
    await wait(1100); setCls('chew', false); f.remove();
  },
  async fly(my) {
    const mp = mode() === 'calm'; if (mp) return ACT.walk(my);
    const sx = pos.x, sy = pos.y, tx = clamp(sx + (Math.random() < 0.5 ? -1 : 1) * rnd(300, 700), 0, W() - S), ty = rnd(H() * 0.18, H() * 0.5), cy = rnd(40, H() * 0.3);
    face = tx > sx ? 1 : -1; surf = 'air'; setCls('flying', true); let last = 0;
    await tween(1900, (k) => {
      const u = 1 - k; pos.x = sx + (tx - sx) * k; pos.y = u * u * sy + 2 * u * k * cy + k * k * ty; rot = Math.sin(k * 6) * 6;
      if (id === 'cosmic' && k - last > 0.03) { last = k; spark(pos.x + S / 2 + rnd(-14, 14), pos.y + S / 2 + rnd(-8, 20), pickOf(['#FFE27A', '#FF8FB1', '#B28DFF'])); }
    }, my);
    setCls('flying', false); rot = 0; if (my === gen) await fall(my);
  },
};
async function sulkTick(my) { setCls('sulk', true); await wait(rnd(5000, 9000)); if (my === gen && sulking && Math.random() < 0.7) say(pickOf(LINES.sulk), 3000); }

function choose() {
  const m = mode(), t = trait(), w = { ...BASE, ...t.w };
  if (m === 'calm') return pickOf(['walk', 'idle', 'idle', 'sleep']);
  if (m === 'wild') { w.idle = 0.6; w.eat *= 1.5; w.climb *= 1.4; w.plat *= 1.3; }
  if (quiet()) { for (const k of ['eat', 'plat', 'climb', 'ceil']) w[k] = 0; }
  if (t.spec) w[t.spec] = (w[t.spec] || 0) + (t.spec === 'fly' ? 1.1 : 1.4);
  const hr = new Date().getHours(); if (hr >= 23 || hr < 5) w.sleep *= 4;
  if (R.getMood() > 70) { w.chase *= 1.4; w.ball *= 1.4; }
  if (R.getMood() < 55 && R.getTreats() > 0 && !preview) w.beg = 2.4;
  w.ceil = 0; // trần chỉ đến từ 'climb'
  const tot = Object.values(w).reduce((a, b) => a + b, 0); let x = Math.random() * tot;
  for (const [k, v] of Object.entries(w)) { x -= v; if (x <= 0) return k; }
  return 'walk';
}
ACT.beg = async (my) => { await toGround(my); say(pickOf(LINES.hungry), 4200); showMenu(); await wait(4200); };

function resetTransient() {
  ['walk', 'chew', 'air', 'hang', 'rolling', 'sliding', 'flying', 'idle', 'squash', 'hop'].forEach((c) => setCls(c, false));
  if (ballEl) { ballEl.remove(); ballEl = null; }
  if (el) el.querySelectorAll('.cr-fire').forEach((n) => n.remove());
  if (!held && surf !== 'left' && surf !== 'right' && surf !== 'ceil') { rot = 0; apply(); }
}
function wakeUp(say_ = true) { if (!sleeping) return; sleeping = false; setCls('sleep', false); zzz.classList.add('hidden'); if (say_) say(pickOf(LINES.wake), 2400); }
function interrupt(startDelay = 600) { gen++; resetTransient(); startBrain(startDelay); }

async function brain(my, delay) {
  await wait(delay);
  while (my === gen && running) {
    if (held) { await wait(250); continue; }
    if (sulking) { await toGround(my); await sulkTick(my); continue; }
    const a = choose();
    try { await ACT[a](my); } catch (e) { /* bỏ qua */ }
    if (my !== gen) break;
    resetTransient(); await toGround(my); if (my !== gen) break;
    await wait(rnd(600, 2000) * (mode() === 'wild' ? 0.5 : mode() === 'calm' ? 1.6 : 1));
  }
}
function startBrain(delay = 1500) { const my = gen; brain(my, delay); }

/* ---------- tương tác ---------- */
function menuBtn(label, fn) { return h('button', { class: 'cr-mb', onclick: (e) => { e.stopPropagation(); hideMenu(); fn(); } }, label); }
function showMenu() {
  if (!menu) return; menu.replaceChildren(
    preview ? null : menuBtn(`Cho ăn (${R.getTreats()})`, () => feed()),
    menuBtn('Chơi bóng', () => cmd('ball')),
    menuBtn(sleeping ? 'Đánh thức' : 'Đi ngủ', () => cmd(sleeping ? 'wake' : 'sleep')));
  menu.classList.remove('hidden'); clearTimeout(menuTimer); menuTimer = setTimeout(hideMenu, 5000);
}
function hideMenu() { if (menu) menu.classList.add('hidden'); }
export function feed() {
  if (preview) { say('Đang xem thử, chưa ăn được nè.'); return false; }
  if (!R.feed(id)) { say('Hết bánh rồi. Học bài, giữ chuỗi hoặc xé túi mù để có thêm.', 3600); return false; }
  wakeUp(false);
  if (sulking) { sulking = false; forgive = 0; setCls('sulk', false); say(pickOf(LINES.forgive), 3000); } else say(pickOf(['Ngon quá!', 'Nom nom, cảm ơn cậu!', 'Bánh này ngon nhất!']), 2800);
  hearts(6); gen++; resetTransient(); setCls('chew', true); setTimeout(() => setCls('chew', false), 1100); startBrain(1400); onChange(); return true;
}
export function cmd(name) {
  if (!el) return;
  if (name === 'wake') { wakeUp(); interrupt(800); return; }
  if (name === 'sleep') { gen++; resetTransient(); const my = gen; (async () => { await toGround(my); ACT.sleep(my).then(() => { if (my === gen) startBrain(1000); }); })(); return; }
  if (name === 'ball') { sulking = false; setCls('sulk', false); gen++; resetTransient(); const my = gen; ACT.ball(my).then(() => { if (my === gen) startBrain(1200); }); return; }
}
function pat() {
  clearTimeout(menuTimer); const wasSleep = sleeping; wakeUp(!wasSleep ? false : true);
  if (sulking && !preview) {
    forgive++; gen++; resetTransient(); setCls('shake', true); setTimeout(() => setCls('shake', false), 500);
    if (forgive >= 3) { sulking = false; forgive = 0; setCls('sulk', false); R.forgive(id); say(pickOf(LINES.forgive), 3000); hearts(7); hop(); } else say(pickOf(LINES.refuse), 2200);
    startBrain(1500); return;
  }
  gen++; resetTransient(); hop(); hearts(5);
  const g = preview ? null : R.patPet(id);
  say(`${petById(id).sound} ${pickOf(Math.random() < 0.5 ? LINES.pat : [ctxLine() || LINES.pat[0]])}`, 3600);
  showMenu(); startBrain(2200); onChange(g);
}

function bindPointer() {
  let down = null;
  body.addEventListener('pointerdown', (e) => {
    e.preventDefault(); body.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, moved: false, ox: e.clientX - pos.x, oy: e.clientY - pos.y, lx: e.clientX, v: 0 };
  });
  body.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; held = true; gen++; resetTransient(); wakeUp(false); surf = 'air'; rot = 0; setCls('held', true); hideMenu(); }
    if (down.moved) { pos.x = clamp(e.clientX - down.ox, 0, W() - S); pos.y = clamp(e.clientY - down.oy, 0, H() - S); rot = clamp((e.clientX - down.lx) * 1.4, -25, 25) * 0.6; down.lx = e.clientX; apply(); }
  });
  const up = () => {
    if (!down) return; const d = down; down = null;
    if (!d.moved) { pat(); return; }
    held = false; setCls('held', false); rot = 0; apply();
    const my = ++gen; (async () => { await fall(my); if (my !== gen) return; setCls('dizzy', true); say(pickOf(LINES.drop), 2600); await wait(1500); setCls('dizzy', false); startBrain(500); })();
  };
  body.addEventListener('pointerup', up); body.addEventListener('pointercancel', up);
}

/* ---------- tâm trạng ---------- */
function moodTick() {
  if (document.hidden || !el || preview) return;
  R.addMood(mode() === 'wild' ? -1.4 : -1);
  const m = R.getMood();
  if (m < 30 && !sulking && !sleeping && !held && mode() !== 'calm') {
    sulking = true; forgive = 0; gen++; resetTransient(); setCls('sulk', true); say(pickOf(LINES.sulk), 3600); startBrain(400); onChange();
  }
  if (m >= 30 && sulking && false) { sulking = false; }
}
function mouseTrack(e) { mouse = { x: e.clientX, y: e.clientY, t: Date.now() }; }
function onScroll() { if (surf === 'plat' && !held) interrupt(300); if (masks.length) clearMasks(); }
function onResize() { if (!el) return; pos.x = clamp(pos.x, 0, W() - S); if (surf === 'ground') pos.y = gY(); else pos.y = clamp(pos.y, 0, H() - S); if (surf === 'right') pos.x = W() - S; apply(); }
function onHash() { if (!el) return; clearMasks(); if (surf !== 'ground') interrupt(500); }

/* ---------- vòng đời ---------- */
export function mount(petId, { preview: pv = false, ctx = () => '', changed = () => {} } = {}) {
  if (el && id === petId && preview === pv) return;
  unmount();
  id = petId; preview = pv; ctxLine = ctx; onChange = changed; running = true; gen++;
  art = h('div', { class: 'cr-art' }); art.innerHTML = petSvg(id, { size: S });
  anger = h('div', { class: 'cr-anger' }, icon('bolt', 18));
  body = h('div', { class: `cr-body pet-${id}`, title: petById(id).name, role: 'button', 'aria-label': 'Thú cưng ' + petById(id).name }, art, anger, h('div', { class: 'cr-stars' }, '✦ ✦ ✦'));
  zzz = h('div', { class: 'cr-zzz hidden' }, 'Z z z');
  bubble = h('div', { class: 'cr-bubble hidden' }); menu = h('div', { class: 'cr-menu hidden' });
  el = h('div', { class: 'critter' }, bubble, menu, zzz, body);
  document.body.append(el);
  pos = { x: rnd(120, Math.max(130, W() - 200)), y: -S }; rot = 0; face = 1; surf = 'air'; sulking = false; sleeping = false; held = false;
  bindPointer(); apply();
  const my = gen;
  // thả từ trên xuống khi xuất hiện
  (async () => { await fall(my); if (my !== gen) return; hop();
    if (!preview) { const m = R.getMood(); if (m < 30 && mode() !== 'calm') { sulking = true; setCls('sulk', true); say(pickOf(LINES.sulk), 3600); } else say(m > 70 ? 'Tớ ở đây rồi nè!' : ctxLine() || 'Chào cậu!', 3200); }
    else say(petById(id).sound, 2600);
    startBrain(1800); })();
  addEventListener('mousemove', mouseTrack, { passive: true }); addEventListener('scroll', onScroll, { passive: true, capture: true }); addEventListener('resize', onResize); addEventListener('hashchange', onHash);
  moodTimer = setInterval(moodTick, 20000);
  talkTimer = setInterval(() => { if (!document.hidden && !sleeping && !held && Math.random() < 0.5 && bubble.classList.contains('hidden')) say(Math.random() < 0.5 ? pickOf(petById(id).lines) : ctxLine(), 4000); }, 45000);
  document.addEventListener('pointerdown', outside, true);
}
function outside(e) { if (menu && !menu.classList.contains('hidden') && !el.contains(e.target)) hideMenu(); }
export function unmount() {
  running = false; gen++; clearInterval(moodTimer); clearInterval(talkTimer); clearTimeout(bubbleTimer); clearTimeout(menuTimer);
  removeEventListener('mousemove', mouseTrack); removeEventListener('scroll', onScroll, { capture: true }); removeEventListener('resize', onResize); removeEventListener('hashchange', onHash); document.removeEventListener('pointerdown', outside, true);
  clearMasks(); if (ballEl) { ballEl.remove(); ballEl = null; } if (el) { el.remove(); } el = body = art = bubble = menu = zzz = anger = null; id = '';
}
export const critterId = () => id;
export const isMounted = () => !!el;
export const isSulking = () => sulking;
// Công cụ thử: chạy ngay một hành động (dùng cho kiểm thử và "Xem thử").
export function act(name) { if (!el || !ACT[name]) return false; sulking = false; setCls('sulk', false); wakeUp(false); gen++; resetTransient(); const my = gen; ACT[name](my).catch(() => {}).then(() => { if (my === gen) { resetTransient(); startBrain(1200); } }); return true; }
