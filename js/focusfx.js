// 5 theme động vẽ bằng canvas, nhẹ (30 khung/giây, tự dừng khi tab ẩn hoặc bật "giảm chuyển động").
export const THEMES = [
  { id: 'rain', name: 'Mưa đêm', c1: '#0b1426', c2: '#22385f', dot: '#5E8BD6' },
  { id: 'cafe', name: 'Quán cafe', c1: '#25130a', c2: '#6b3b1c', dot: '#E0A06A' },
  { id: 'forest', name: 'Rừng sương', c1: '#07201d', c2: '#2c6b57', dot: '#58C49B' },
  { id: 'sunset', name: 'Hoàng hôn', c1: '#2a1650', c2: '#ff8a5c', dot: '#FF8FB1' },
  { id: 'space', name: 'Vũ trụ', c1: '#05060f', c2: '#241a52', dot: '#9B8CFF' },
];
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
function grad(cx, w, h, stops) { const g = cx.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); cx.fillStyle = g; cx.fillRect(0, 0, w, h); }
function glow(cx, x, y, r, color, a = 1) { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0)); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); }

const DRAW = {
  rain: {
    init(W, H) {
      return { bokeh: Array.from({ length: 16 }, () => ({ x: rnd(0, W), y: rnd(H * 0.55, H * 0.95), r: rnd(18, 60), c: ['255,200,120', '120,170,255', '255,130,160', '150,255,210'][Math.floor(rnd(0, 4))], p: rnd(0, 6) })),
        streaks: Array.from({ length: 110 }, () => ({ x: rnd(0, W), y: rnd(0, H), l: rnd(10, 26), v: rnd(700, 1100) })), drops: [], flash: 0, nextFlash: rnd(18, 40) };
    },
    draw(cx, W, H, t, dt, s) {
      grad(cx, W, H, [[0, '#0a1222'], [0.6, '#1a2b4c'], [1, '#2a3f66']]);
      for (const b of s.bokeh) glow(cx, b.x, b.y, b.r * (1 + 0.08 * Math.sin(t + b.p)), `rgba(${b.c},A)`, 0.22 + 0.08 * Math.sin(t * 0.7 + b.p));
      cx.fillStyle = 'rgba(8,12,24,.55)'; cx.fillRect(0, H * 0.9, W, H * 0.1);
      cx.strokeStyle = 'rgba(190,210,255,.35)'; cx.lineWidth = 1.2; cx.beginPath();
      for (const r of s.streaks) { r.y += r.v * dt; r.x -= r.v * dt * 0.12; if (r.y > H) { r.y = -r.l; r.x = rnd(0, W + 120); } cx.moveTo(r.x, r.y); cx.lineTo(r.x + r.l * 0.12, r.y + r.l); }
      cx.stroke();
      if (Math.random() < dt * 4) s.drops.push({ x: rnd(0, W), y: rnd(0, H * 0.6), r: rnd(2, 4.6), v: rnd(12, 40), life: 0 });
      s.drops = s.drops.filter((d) => d.y < H + 20 && d.life < 9);
      for (const d of s.drops) { d.life += dt; d.y += d.v * dt * (0.4 + Math.random()); cx.fillStyle = 'rgba(215,230,255,.35)'; cx.beginPath(); cx.ellipse(d.x, d.y, d.r * 0.7, d.r, 0, 0, TAU); cx.fill(); cx.strokeStyle = 'rgba(215,230,255,.12)'; cx.beginPath(); cx.moveTo(d.x, d.y - d.r); cx.lineTo(d.x, d.y - d.r - d.v * 0.9); cx.stroke(); }
      s.nextFlash -= dt; if (s.nextFlash < 0) { s.flash = 1; s.nextFlash = rnd(20, 50); }
      if (s.flash > 0) { cx.fillStyle = `rgba(200,220,255,${s.flash * 0.18})`; cx.fillRect(0, 0, W, H); s.flash = Math.max(0, s.flash - dt * 2.2); }
    },
  },
  cafe: {
    init(W, H) { return { bokeh: Array.from({ length: 22 }, () => ({ x: rnd(0, W), y: rnd(0, H * 0.75), r: rnd(14, 70), v: rnd(4, 14), p: rnd(0, 6), c: ['255,190,110', '255,150,80', '255,225,170'][Math.floor(rnd(0, 3))] })), steam: Array.from({ length: 26 }, (_, i) => ({ k: i / 26, sp: rnd(0.12, 0.22), ph: rnd(0, 6) })) }; },
    draw(cx, W, H, t, dt, s) {
      grad(cx, W, H, [[0, '#1f0f07'], [0.55, '#4c2813'], [1, '#6e3d1d']]);
      const sh = cx.createLinearGradient(W * 0.1, 0, W * 0.6, H); sh.addColorStop(0, 'rgba(255,214,150,.20)'); sh.addColorStop(1, 'rgba(255,214,150,0)');
      cx.fillStyle = sh; cx.beginPath(); cx.moveTo(W * 0.05, 0); cx.lineTo(W * 0.3, 0); cx.lineTo(W * 0.75, H); cx.lineTo(W * 0.35, H); cx.fill();
      for (const b of s.bokeh) { b.x += b.v * dt * 0.4; b.y -= b.v * dt * 0.2; if (b.x > W + 80) b.x = -80; if (b.y < -80) b.y = H + 40; glow(cx, b.x, b.y, b.r, `rgba(${b.c},A)`, 0.2 + 0.1 * Math.sin(t * 0.8 + b.p)); }
      const cx0 = W * (W > 760 ? 0.84 : 0.5), base = H * 0.86; // bàn + tách
      cx.fillStyle = '#2b160b'; cx.fillRect(0, base, W, H - base);
      cx.fillStyle = '#f3e6d3'; cx.beginPath(); cx.moveTo(cx0 - 46, base - 56); cx.lineTo(cx0 + 46, base - 56); cx.quadraticCurveTo(cx0 + 40, base, cx0, base); cx.quadraticCurveTo(cx0 - 40, base, cx0 - 46, base - 56); cx.fill();
      cx.strokeStyle = '#f3e6d3'; cx.lineWidth = 7; cx.beginPath(); cx.arc(cx0 + 50, base - 34, 15, -1.2, 1.3); cx.stroke();
      cx.fillStyle = '#5b2f14'; cx.beginPath(); cx.ellipse(cx0, base - 56, 46, 9, 0, 0, TAU); cx.fill();
      for (const p of s.steam) { p.k += p.sp * dt; if (p.k > 1) p.k = 0; const y = base - 64 - p.k * 150, x = cx0 + Math.sin(t * 1.3 + p.ph + p.k * 7) * (10 + p.k * 22) + (p.ph - 3) * 2; glow(cx, x, y, 16 + p.k * 28, 'rgba(255,245,230,A)', 0.20 * (1 - p.k)); }
    },
  },
  forest: {
    init(W, H) { return { fly: Array.from({ length: 30 }, () => ({ x: rnd(0, W), y: rnd(H * 0.3, H * 0.95), a: rnd(0, 6), s: rnd(8, 26), p: rnd(0, 6) })), mist: Array.from({ length: 7 }, (_, i) => ({ x: rnd(0, W), y: H * (0.35 + i * 0.08), w: rnd(W * 0.5, W * 0.9), v: rnd(5, 16) * (i % 2 ? 1 : -1) })), trees: [0, 1, 2].map((L) => Array.from({ length: 14 + L * 4 }, (_, i) => ({ x: (i / (14 + L * 4)) * 1.15, h: rnd(0.18, 0.42) * (1 + L * 0.0) })) ) }; },
    draw(cx, W, H, t, dt, s) {
      grad(cx, W, H, [[0, '#08201d'], [0.5, '#154b3e'], [1, '#2d7a60']]);
      glow(cx, W * 0.75, H * 0.18, H * 0.5, 'rgba(210,255,230,A)', 0.2);
      const cols = ['#0d3a31', '#0a2e27', '#06201b'];
      s.trees.forEach((layer, L) => {
        cx.fillStyle = cols[L]; const off = Math.sin(t * 0.05 + L) * 12 * (L + 1), base = H * (0.78 + L * 0.07);
        cx.beginPath(); cx.moveTo(-20, H);
        layer.forEach((tr) => { const x = tr.x * W + off, hh = tr.h * H * (1 + L * 0.25), w = 26 + L * 16; cx.lineTo(x - w, base); cx.lineTo(x, base - hh); cx.lineTo(x + w, base); });
        cx.lineTo(W + 20, H); cx.fill();
      });
      for (const m of s.mist) { m.x += m.v * dt; if (m.x > W + m.w) m.x = -m.w; if (m.x < -m.w) m.x = W + m.w; const g = cx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.w * 0.5); g.addColorStop(0, 'rgba(220,255,240,.13)'); g.addColorStop(1, 'rgba(220,255,240,0)'); cx.save(); cx.translate(0, 0); cx.scale(1, 0.28); cx.fillStyle = g; cx.beginPath(); cx.arc(m.x, m.y / 0.28, m.w * 0.5, 0, TAU); cx.fill(); cx.restore(); }
      for (const f of s.fly) { f.a += dt * 0.6; f.x += Math.cos(f.a + f.p) * 14 * dt; f.y += Math.sin(f.a * 1.3) * 10 * dt; if (f.x < -20) f.x = W + 10; if (f.x > W + 20) f.x = -10; glow(cx, f.x, f.y, f.s, 'rgba(210,255,120,A)', 0.35 + 0.35 * Math.sin(t * 2 + f.p)); }
    },
  },
  sunset: {
    init(W, H) { return { clouds: Array.from({ length: 7 }, () => ({ x: rnd(0, W), y: rnd(H * 0.1, H * 0.5), w: rnd(120, 300), v: rnd(6, 20) })), stars: Array.from({ length: 50 }, () => ({ x: rnd(0, W), y: rnd(0, H * 0.4), p: rnd(0, 6) })), birds: [] }; },
    draw(cx, W, H, t, dt, s) {
      grad(cx, W, H, [[0, '#24124b'], [0.35, '#7c3a8c'], [0.62, '#ff6f8e'], [0.85, '#ffb36b'], [1, '#ffd59a']]);
      for (const st of s.stars) { cx.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(t * 2 + st.p)})`; cx.fillRect(st.x, st.y, 1.6, 1.6); }
      const sy = H * 0.72 + Math.sin(t * 0.05) * 4; const sx = W * (W > 760 ? 0.8 : 0.5); glow(cx, sx, sy, H * 0.55, 'rgba(255,210,140,A)', 0.45); cx.fillStyle = '#fff1c9'; cx.beginPath(); cx.arc(sx, sy, H * 0.1, 0, TAU); cx.fill();
      for (const c of s.clouds) { c.x += c.v * dt; if (c.x > W + c.w) c.x = -c.w; cx.fillStyle = 'rgba(255,200,215,.28)'; for (let i = 0; i < 4; i++) { cx.beginPath(); cx.ellipse(c.x + i * c.w * 0.22, c.y + Math.sin(i * 2) * 8, c.w * 0.22, c.w * 0.07, 0, 0, TAU); cx.fill(); } }
      cx.fillStyle = '#25122f'; cx.beginPath(); cx.moveTo(0, H); let x = 0; while (x <= W + 30) { const h = H * (0.1 + 0.12 * Math.abs(Math.sin(x * 0.011) * Math.cos(x * 0.004))); cx.lineTo(x, H - h); x += 24; } cx.lineTo(W, H); cx.fill();
      if (Math.random() < dt * 0.12) s.birds.push({ x: -20, y: rnd(H * 0.15, H * 0.45), v: rnd(60, 100), p: 0 });
      s.birds = s.birds.filter((b) => b.x < W + 30);
      cx.strokeStyle = 'rgba(40,18,50,.7)'; cx.lineWidth = 1.6; for (const b of s.birds) { b.x += b.v * dt; b.p += dt * 8; const f = Math.sin(b.p) * 5; cx.beginPath(); cx.moveTo(b.x - 8, b.y - f); cx.quadraticCurveTo(b.x - 3, b.y + 2, b.x, b.y); cx.quadraticCurveTo(b.x + 3, b.y + 2, b.x + 8, b.y - f); cx.stroke(); }
    },
  },
  space: {
    init(W, H) { return { stars: [0, 1, 2].map((L) => Array.from({ length: 50 + L * 40 }, () => ({ x: rnd(0, W), y: rnd(0, H), p: rnd(0, 6), r: rnd(0.4, 1.2 + L * 0.5) }))), comets: [], neb: [[0.25, 0.3, 'rgba(120,80,255,A)'], [0.75, 0.65, 'rgba(255,90,160,A)'], [0.5, 0.2, 'rgba(70,140,255,A)']] }; },
    draw(cx, W, H, t, dt, s) {
      grad(cx, W, H, [[0, '#04050d'], [1, '#150f33']]);
      s.neb.forEach(([x, y, c], i) => glow(cx, W * x + Math.sin(t * 0.07 + i) * 30, H * y + Math.cos(t * 0.06 + i) * 20, Math.max(W, H) * 0.42, c, 0.16));
      s.stars.forEach((layer, L) => layer.forEach((st) => { st.x -= (3 + L * 5) * dt; if (st.x < -4) st.x = W + 4; cx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * Math.abs(Math.sin(t * (0.6 + L * 0.3) + st.p))})`; cx.beginPath(); cx.arc(st.x, st.y, st.r, 0, TAU); cx.fill(); }));
      const px = W * 0.84, py = H * 0.78, pr = Math.min(W, H) * 0.13; // hành tinh có vành đai
      const pg = cx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr); pg.addColorStop(0, '#ffd3a0'); pg.addColorStop(1, '#8a3f6b'); cx.fillStyle = pg; cx.beginPath(); cx.arc(px, py, pr, 0, TAU); cx.fill();
      cx.strokeStyle = 'rgba(255,230,200,.55)'; cx.lineWidth = 6; cx.beginPath(); cx.ellipse(px, py, pr * 1.7, pr * 0.42, -0.35, 0, TAU); cx.stroke();
      if (Math.random() < dt * 0.25) s.comets.push({ x: rnd(W * 0.3, W), y: rnd(0, H * 0.4), vx: -rnd(500, 800), vy: rnd(160, 300), l: 1 });
      s.comets = s.comets.filter((c) => c.l > 0);
      for (const c of s.comets) { c.x += c.vx * dt; c.y += c.vy * dt; c.l -= dt * 1.1; cx.strokeStyle = `rgba(255,255,255,${c.l})`; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(c.x, c.y); cx.lineTo(c.x - c.vx * 0.12, c.y - c.vy * 0.12); cx.stroke(); }
    },
  },
};

export function startTheme(canvas, id, { still = false } = {}) {
  const th = DRAW[id] || DRAW.rain, cx = canvas.getContext('2d');
  let W = 0, H = 0, s = null, raf = 0, last = performance.now(), acc = 0, t = 0, alive = true;
  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(200, r.height); canvas.width = W * dpr; canvas.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); s = th.init(W, H); };
  size(); const ro = new ResizeObserver(() => { if (alive) size(); }); ro.observe(canvas);
  const frame = (now) => {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt; if (acc < 1 / 30) return; const d = acc; acc = 0; t += d; th.draw(cx, W, H, t, d, s);
  };
  th.draw(cx, W, H, 0, 0.016, s);
  if (!still) raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); };
}
