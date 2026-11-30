// Âm thanh (WebAudio), đọc (TTS) và ghi âm (MediaRecorder).
import { state } from './store.js';

let ctx = null;
export function beep(freq = 880, ms = 80) {
  try {
    if (state() && state().settings.sound === false) return;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.value = 0.08;
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + ms / 1000);
  } catch (e) { /* bỏ qua */ }
}
const seq = (notes, step = 90, ms = 110) => notes.forEach((f, i) => setTimeout(() => beep(f, ms), i * step));
export const sfx = {
  ok: () => beep(880, 80), bad: () => beep(220, 120), exam: () => beep(1000, 300),
  shake: () => seq([300, 340, 300, 360, 300], 120, 70),
  tear: () => seq([180, 140, 520], 70, 90),
  win: () => seq([523, 659, 784, 1047], 110, 140),
  big: () => seq([523, 659, 784, 1047, 1319, 1568], 100, 170),
  luck: () => seq([392, 330, 262], 140, 130),
  level: () => seq([659, 784, 988, 1319], 90, 130),
};

// ---- TTS ----
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.addEventListener('voiceschanged', loadVoices);
}
export function pickVoice(lang) {
  const cands = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2)));
  const exact = cands.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
  const pool = exact.length ? exact : cands;
  return pool.find((v) => v.localService) || pool[0] || null;
}
export function ttsAvailable(lang = 'en-US') {
  return 'speechSynthesis' in window && (voices.length === 0 || !!pickVoice(lang));
}
export function speak(text, lang = 'en-US', rate = 0.95) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = rate;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 3000 + (String(text).length * 110) / rate); // dự phòng nếu trình duyệt không bắn sự kiện kết thúc
    speechSynthesis.speak(u);
  });
}
export function stopSpeaking() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }

// ---- Ghi âm ----
export class Recorder {
  constructor() { this.stream = null; this.mr = null; this.chunks = []; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
    this.mr = new MediaRecorder(this.stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
    this.chunks = [];
    this.mr.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.t0 = Date.now();
    this.mr.start();
  }
  stop() {
    return new Promise((resolve) => {
      if (!this.mr || this.mr.state === 'inactive') return resolve(null);
      this.mr.onstop = async () => {
        this.stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(this.chunks, { type: this.mr.mimeType || 'audio/webm' });
        const dataUrl = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
        resolve({ dataUrl, dur: Math.round((Date.now() - this.t0) / 1000) });
      };
      this.mr.stop();
    });
  }
  cancel() {
    try { this.mr && this.mr.state !== 'inactive' && this.mr.stop(); } catch (e) { /* */ }
    this.stream && this.stream.getTracks().forEach((t) => t.stop());
  }
}
export async function saveRec(id, dataUrl) { await chrome.storage.local.set({ ['rec:' + id]: dataUrl }); }
export async function loadRec(id) { const o = await chrome.storage.local.get('rec:' + id); return o['rec:' + id] || null; }
