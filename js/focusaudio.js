// Âm thanh tập trung, tự sinh bằng WebAudio (không cần tải file, chạy offline).
// Một bộ máy duy nhất sống suốt phiên làm việc nên chuyển màn hình vẫn nghe tiếp.
let ctx = null, master = null, analyser = null;
const lanes = {};            // id -> { gain, stop() }
const levels = {};           // id -> 0..1
let masterVol = 0.8, noiseBuf = null, lofiStyle = 0;

export const SOUNDS = [
  { id: 'lofi', name: 'Lofi chill', hint: 'Nhạc nền êm, có nhịp trống nhẹ' },
  { id: 'rain', name: 'Mưa rơi', hint: 'Mưa đều trên mái' },
  { id: 'cafe', name: 'Quán cafe', hint: 'Tiếng người rì rầm, lách cách ly tách' },
  { id: 'fire', name: 'Lò sưởi', hint: 'Củi nổ tí tách' },
  { id: 'waves', name: 'Sóng biển', hint: 'Sóng vỗ lên xuống' },
  { id: 'forest', name: 'Rừng chim hót', hint: 'Gió nhẹ và tiếng chim' },
  { id: 'wind', name: 'Gió', hint: 'Gió thổi đều' },
  { id: 'keys', name: 'Gõ bàn phím', hint: 'Tiếng gõ phím cơ' },
  { id: 'brown', name: 'Tiếng ồn nâu', hint: 'Chặn tạp âm, dễ vào tập trung' },
];
export const LOFI_STYLES = ['Chill (74 BPM)', 'Jazzy (84 BPM)', 'Buồn ngủ (64 BPM)'];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = masterVol;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  analyser = ctx.createAnalyser(); analyser.fftSize = 512;
  master.connect(comp); comp.connect(ctx.destination); comp.connect(analyser);
  // nhiễu: 6 giây, lặp
  const len = ctx.sampleRate * 6; noiseBuf = { white: ctx.createBuffer(1, len, ctx.sampleRate), pink: ctx.createBuffer(1, len, ctx.sampleRate), brown: ctx.createBuffer(1, len, ctx.sampleRate) };
  const w = noiseBuf.white.getChannelData(0), p = noiseBuf.pink.getChannelData(0), b = noiseBuf.brown.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const x = Math.random() * 2 - 1; w[i] = x;
    b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852; b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
    p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
    last = (last + 0.02 * x) / 1.02; b[i] = last * 3.5;
  }
  return ctx;
}
const noiseSrc = (kind) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf[kind]; s.loop = true; s.loopStart = 0; s.start(0, Math.random() * 5); return s; };
const filt = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
function lfo(rate, depth, target, shape = 'sine') { const o = ctx.createOscillator(); o.type = shape; o.frequency.value = rate; const g = gain(depth); o.connect(g); g.connect(target); o.start(); return o; }
function burst(dest, t, { dur = 0.02, f = 3000, q = 1, type = 'bandpass', v = 0.5, kind = 'white' } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf[kind]; const fl = filt(type, f, q), g = gain(0);
  s.connect(fl); fl.connect(g); g.connect(dest);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.start(t, Math.random() * 5, dur + 0.05); s.stop(t + dur + 0.06);
}
function tone(dest, t, f, { dur = 0.4, type = 'sine', v = 0.2, a = 0.005, slide = 0 } = {}) {
  const o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
// trình lập lịch ngẫu nhiên: gọi fn(t) với khoảng cách ngẫu nhiên
function scheduler(fn, minGap, maxGap) {
  let next = ctx.currentTime + 0.1, alive = true;
  const id = setInterval(() => { if (!alive) return; while (next < ctx.currentTime + 0.4) { fn(next); next += rnd(minGap, maxGap); } }, 120);
  return () => { alive = false; clearInterval(id); };
}

const BUILD = {
  rain(out) {
    const a = noiseSrc('pink'), f1 = filt('highpass', 500), f2 = filt('lowpass', 8000), g1 = gain(0.9);
    a.connect(f1); f1.connect(f2); f2.connect(g1); g1.connect(out);
    const b = noiseSrc('white'), f3 = filt('bandpass', 5200, 0.5), g2 = gain(0.16); b.connect(f3); f3.connect(g2); g2.connect(out);
    const c = noiseSrc('brown'), f4 = filt('lowpass', 300), g3 = gain(0.35); c.connect(f4); f4.connect(g3); g3.connect(out);
    const l = lfo(0.12, 0.12, g1.gain);
    const stop = scheduler((t) => burst(out, t, { dur: rnd(0.012, 0.03), f: rnd(2500, 6500), q: 2, v: rnd(0.04, 0.14) }), 0.03, 0.14);
    return () => { stop(); [a, b, c, l].forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); };
  },
  cafe(out) {
    const nodes = [], stops = [];
    for (const [fr, q, v, rate] of [[320, 0.8, 0.55, 0.13], [720, 0.9, 0.5, 0.21], [1350, 1.1, 0.32, 0.17], [2300, 1.2, 0.14, 0.29]]) {
      const s = noiseSrc('pink'), fl = filt('bandpass', fr, q), g = gain(v); s.connect(fl); fl.connect(g); g.connect(out);
      nodes.push(s, lfo(rate, v * 0.7, g.gain), lfo(rate * 0.43, fr * 0.2, fl.frequency));
    }
    stops.push(scheduler((t) => { const f0 = rnd(2600, 4200); tone(out, t, f0, { dur: 0.35, v: 0.05, type: 'sine' }); tone(out, t + 0.011, f0 * 1.51, { dur: 0.25, v: 0.03 }); }, 3, 9));
    stops.push(scheduler((t) => burst(out, t, { dur: rnd(0.25, 0.6), f: rnd(5500, 8000), q: 0.8, v: 0.05, type: 'highpass' }), 14, 30));
    stops.push(scheduler((t) => { const f0 = rnd(180, 340); tone(out, t, f0, { dur: rnd(0.12, 0.3), v: 0.02, type: 'sawtooth', slide: rnd(0.8, 1.3) }); }, 1.2, 4)); // "ừ ờ" xa xa
    return () => { stops.forEach((x) => x()); nodes.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); };
  },
  fire(out) {
    const a = noiseSrc('brown'), f = filt('lowpass', 900), g = gain(0.7); a.connect(f); f.connect(g); g.connect(out);
    const b = noiseSrc('pink'), f2 = filt('bandpass', 1400, 0.4), g2 = gain(0.1); b.connect(f2); f2.connect(g2); g2.connect(out);
    const l = lfo(0.35, 0.18, g.gain);
    const stop = scheduler((t) => { const big = Math.random() < 0.12; burst(out, t, { dur: big ? rnd(0.03, 0.07) : rnd(0.004, 0.014), f: rnd(1800, big ? 3800 : 7000), q: 1.4, v: big ? rnd(0.25, 0.4) : rnd(0.05, 0.2) }); }, 0.04, 0.38);
    return () => { stop(); [a, b, l].forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); };
  },
  waves(out) {
    const a = noiseSrc('pink'), f = filt('lowpass', 900, 0.6), g = gain(0.5); a.connect(f); f.connect(g); g.connect(out);
    const l1 = lfo(0.11, 650, f.frequency), l2 = lfo(0.11, 0.3, g.gain);
    const b = noiseSrc('white'), f2 = filt('highpass', 4500), g2 = gain(0.0); b.connect(f2); f2.connect(g2); g2.connect(out); const l3 = lfo(0.11, 0.05, g2.gain);
    return () => [a, b, l1, l2, l3].forEach((n) => { try { n.stop(); } catch (e) { /* */ } });
  },
  forest(out) {
    const a = noiseSrc('pink'), f = filt('bandpass', 500, 0.4), g = gain(0.22); a.connect(f); f.connect(g); g.connect(out); const l = lfo(0.07, 0.1, g.gain);
    const stop = scheduler((t) => {
      const n = Math.floor(rnd(2, 6)), base = rnd(2200, 4800), kind = Math.random();
      for (let i = 0; i < n; i++) tone(out, t + i * (kind < 0.5 ? 0.12 : 0.2), base * (1 + (i % 2) * 0.18), { dur: 0.1, v: 0.045, slide: kind < 0.5 ? 1.35 : 0.8, type: 'sine' });
    }, 1.8, 6.5);
    return () => { stop(); [a, l].forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); };
  },
  wind(out) {
    const a = noiseSrc('pink'), f = filt('bandpass', 600, 0.9), g = gain(0.7); a.connect(f); f.connect(g); g.connect(out);
    const l1 = lfo(0.08, 300, f.frequency), l2 = lfo(0.05, 0.35, g.gain);
    return () => [a, l1, l2].forEach((n) => { try { n.stop(); } catch (e) { /* */ } });
  },
  keys(out) {
    let stopBurst = null;
    const stop = scheduler((t) => {
      const n = Math.floor(rnd(4, 14)); let tt = t;
      for (let i = 0; i < n; i++) { burst(out, tt, { dur: 0.018, f: rnd(1800, 3200), q: 2.5, v: rnd(0.1, 0.25) }); burst(out, tt + 0.006, { dur: 0.03, f: rnd(300, 600), q: 1, v: rnd(0.08, 0.16), kind: 'brown' }); tt += rnd(0.07, 0.22); }
    }, 1.5, 4.5);
    stopBurst = stop; return () => stopBurst();
  },
  brown(out) {
    const a = noiseSrc('brown'), g = gain(0.8); a.connect(g); g.connect(out);
    return () => { try { a.stop(); } catch (e) { /* */ } };
  },
  lofi(out) { return buildLofi(out); },
};

// ----- lofi tự sinh -----
const PROGS = [
  [[60, 64, 67, 71, 74], [57, 60, 64, 67, 71], [62, 65, 69, 72, 76], [55, 59, 62, 65, 69]],      // Cmaj9 Am9 Dm9 G13
  [[65, 69, 72, 76, 79], [64, 67, 71, 74, 78], [62, 65, 69, 72, 76], [67, 71, 74, 77, 81]],      // Fmaj9 Em9 Dm9 G9
  [[57, 60, 64, 67, 71], [62, 65, 69, 72, 76], [64, 68, 71, 74, 78], [57, 61, 64, 67, 71]],      // Am9 Dm9 E7 Amaj
  [[62, 65, 69, 72, 76], [55, 58, 62, 65, 69], [60, 64, 67, 71, 74], [57, 60, 64, 67, 71]],
];
const STYLE = [{ bpm: 74, swing: 0.16, drums: 1, mel: 0.35 }, { bpm: 84, swing: 0.22, drums: 1, mel: 0.55 }, { bpm: 64, swing: 0.1, drums: 0.35, mel: 0.25 }];
function buildLofi(out) {
  const bus = gain(0.9), lp = filt('lowpass', 4600, 0.5), wob = ctx.createOscillator(), wobG = gain(7);
  bus.connect(lp); lp.connect(out); wob.frequency.value = 0.45; wob.connect(wobG); wob.start();
  // vang
  const rev = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.4); }
  rev.buffer = ir; const send = gain(0.28); lp.connect(send); send.connect(rev); rev.connect(out);
  // đĩa than
  const hiss = noiseSrc('white'), hf = filt('highpass', 5200), hg = gain(0.012); hiss.connect(hf); hf.connect(hg); hg.connect(out);
  const stopPop = scheduler((t) => burst(out, t, { dur: 0.006, f: rnd(1500, 6000), q: 1, v: rnd(0.03, 0.12) }), 0.15, 1.6);
  const st = STYLE[lofiStyle] || STYLE[0], prog = pick(PROGS), sixteenth = 60 / st.bpm / 4;
  let step = 0, next = ctx.currentTime + 0.15, bar = 0; const pent = [0, 3, 5, 7, 10];
  const keyBase = pick([0, 0, 2, -2]);
  const rhodes = (t, notes, len) => notes.forEach((m, i) => {
    const f = mtof(m + keyBase), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = gain(0), fl = filt('lowpass', 1500, 0.4), tr = gain(1);
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 1.004; wobG.connect(o.detune); wobG.connect(o2.detune);
    const tt = t + i * rnd(0.012, 0.04), v = 0.065 / (1 + i * 0.35);
    g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(v, tt + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.35, tt + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, tt + len);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(tr); tr.connect(bus); o.start(tt); o2.start(tt); o.stop(tt + len + 0.1); o2.stop(tt + len + 0.1);
  });
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.3) {
      const s16 = step % 16, chord = prog[bar % 4], t = next + ((s16 % 2) ? sixteenth * st.swing : 0);
      if (s16 === 0) rhodes(t, chord, sixteenth * 14);
      if (s16 === 10 && Math.random() < 0.6) rhodes(t, chord.slice(0, 4).map((m) => m + 0), sixteenth * 5);
      if (s16 === 0 || s16 === 6 || (s16 === 10 && Math.random() < 0.5)) tone(bus, t, mtof(chord[0] - 24 + keyBase), { dur: sixteenth * 5, v: 0.2, type: 'sine', a: 0.01 });
      if (st.drums) {
        if (s16 === 0 || s16 === 10 || (s16 === 7 && Math.random() < 0.3)) tone(bus, t, 130, { dur: 0.18, v: 0.34 * st.drums, slide: 0.32 });
        if (s16 === 4 || s16 === 12) { burst(bus, t, { dur: 0.13, f: 1700, q: 0.6, v: 0.16 * st.drums }); tone(bus, t, 190, { dur: 0.08, v: 0.08 * st.drums, type: 'triangle' }); }
        if (s16 % 2 === 0) burst(bus, t, { dur: 0.03 + (s16 % 4 === 2 ? 0.02 : 0), f: 8500, q: 0.8, type: 'highpass', v: rnd(0.03, 0.08) * st.drums });
      }
      if (Math.random() < st.mel * 0.14 && s16 % 2 === 0) {
        const m = chord[0] + 12 + pick(pent) + (Math.random() < 0.3 ? 12 : 0) + keyBase;
        tone(bus, t, mtof(m), { dur: sixteenth * rnd(2, 5), v: 0.05, type: 'triangle', a: 0.01 }); tone(bus, t + sixteenth * 3, mtof(m), { dur: 0.4, v: 0.016, type: 'triangle' });
      }
      next += sixteenth; step++; if (step % 16 === 0) bar++;
    }
  }, 40);
  return () => { clearInterval(timer); stopPop(); [wob, hiss].forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); };
}

/* ---------- API ---------- */
export function setLevel(id, v) {
  levels[id] = v;
  if (!BUILD[id]) return;
  if (v > 0.001) {
    if (!ensure()) return;
    if (!lanes[id]) { const g = gain(0); g.connect(master); const stop = BUILD[id](g); lanes[id] = { gain: g, stop }; }
    lanes[id].gain.gain.setTargetAtTime(v * (id === 'lofi' ? 0.9 : 1), ctx.currentTime, 0.15);
  } else if (lanes[id]) {
    const l = lanes[id]; delete lanes[id]; l.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => { try { l.stop(); l.gain.disconnect(); } catch (e) { /* */ } }, 600);
  }
}
export function setMaster(v) { masterVol = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
export function setLofiStyle(n) { lofiStyle = n; if (lanes.lofi) { const v = levels.lofi; setLevel('lofi', 0); setTimeout(() => setLevel('lofi', v), 700); } }
export const getLevels = () => ({ ...levels });
export const anyPlaying = () => Object.keys(lanes).length > 0;
export function stopAll() { for (const id of Object.keys(lanes)) setLevel(id, 0); }
export function pauseAll(on) { if (!ctx) return; if (on) ctx.suspend(); else ctx.resume(); }
export function chime(kind = 'end') {
  if (!ensure()) return; const t = ctx.currentTime + 0.02, out = master, notes = kind === 'end' ? [880, 1108.7, 1318.5] : [1318.5, 987.8];
  notes.forEach((f, i) => { tone(out, t + i * 0.18, f, { dur: 1.6, v: 0.16, type: 'sine', a: 0.01 }); tone(out, t + i * 0.18, f * 2.01, { dur: 0.9, v: 0.04, type: 'sine' }); });
}
export function debugRms() { if (!analyser) return 0; const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length); }
export const debugState = () => ({ ctx: ctx && ctx.state, lanes: Object.keys(lanes) });
