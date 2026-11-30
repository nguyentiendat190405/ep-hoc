// Leitner đơn giản + dựng hàng đợi xen kẽ.
import { state, save, todayKey } from './store.js';
import { addDays } from './dates.js';
import { VOCAB, ZH, CONVO, userLevel } from './kho.js';
import { shuffle } from './text.js';

export const INTERVAL = { 0: 0, 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };

// Bản đồ thẻ: dựng lại mỗi khi kho đổi (id ổn định, có tiền tố gói nếu không phải gói lõi).
export const CARDS = {};
export function rebuildCards() {
  for (const k of Object.keys(CARDS)) delete CARDS[k];
  for (const v of VOCAB) CARDS[v.id] = { id: v.id, kind: 'v', front: v.w, pos: v.pos, back: v.vi, ex: v.ex, topic: v.topic || 'other' };
  for (const z of ZH) CARDS[z.id] = { id: z.id, kind: 'z', front: z.han, py: z.py, back: z.vi, topic: 'zh' };
  for (const c of CONVO) CARDS[c.id] = { id: c.id, kind: 'c', front: c.en, back: c.vi, topic: 'convo' };
}

export function customCards() {
  return state().custom.map((c) => ({ id: c.id, kind: 'v', front: c.front, pos: '', back: c.back, ex: c.ex || '', topic: 'mine' }));
}
export function card(id) {
  return CARDS[id] || customCards().find((c) => c.id === id);
}

export function introduce(id) {
  const s = state().srs, t = todayKey();
  if (s[id]) return;
  s[id] = { box: 0, due: t, seen: 0, correct: 0, lapses: 0, last: t };
  save('srs');
}
export const isIntroduced = (id) => !!state().srs[id];

export function introducedIds(kinds = ['v']) {
  return Object.keys(state().srs).filter((id) => { const c = card(id); return c && kinds.includes(c.kind); });
}
export function nextNewVocab(n) {
  const s = state().srs;
  // từ do người dùng nhập (gói khác lõi) được ưu tiên học trước
  const fresh = VOCAB.filter((v) => !s[v.id]);
  const ul = userLevel(), dist = (v) => Math.abs((v.level || ul) - ul);
  const core = fresh.filter((v) => v.packId === 'core').map((v, i) => [dist(v) * 1000 + i, v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  return [...fresh.filter((v) => v.packId !== 'core'), ...core].slice(0, n).map((v) => v.id);
}

export function dueIds(kinds, today = todayKey()) {
  const s = state().srs;
  return Object.keys(s).filter((id) => { const c = card(id); return c && kinds.includes(c.kind) && s[id].due <= today; });
}
export function buildQueue({ limit = 30, kinds = ['v', 'c'], leechOnly = false } = {}) {
  const s = state().srs;
  let ids = dueIds(kinds);
  if (leechOnly) ids = Object.keys(s).filter((id) => s[id].lapses >= 3 && kinds.includes((card(id) || {}).kind));
  ids = shuffle(ids).sort((a, b) => s[a].box - s[b].box || s[b].lapses - s[a].lapses);
  ids = ids.slice(0, limit);
  // xen kẽ: tránh 2 thẻ liền nhau cùng topic
  const out = [];
  const rest = ids.slice();
  while (rest.length) {
    const prev = out.length ? card(out[out.length - 1]).topic : null;
    let i = rest.findIndex((id) => card(id).topic !== prev);
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}
// g: 0 quên, 1 nhớ, 2 dễ
export function grade(id, g) {
  const e = state().srs[id];
  if (!e) return;
  const t = todayKey();
  e.seen++; e.last = t;
  if (g === 0) { e.box = 1; e.lapses++; e.due = addDays(t, INTERVAL[1]); }
  else {
    e.correct++;
    const was = e.box;
    e.box = Math.min(5, e.box + (g === 2 && e.box <= 2 ? 2 : 1));
    e.due = addDays(t, was === 5 ? 30 : INTERVAL[e.box]);
  }
  save('srs');
}
export function markWrong(id) { // game trả lời sai: ôn lại ngay hôm nay
  const e = state().srs[id];
  if (e) { e.due = todayKey(); save('srs'); }
}
export function promote(id) { // game sản sinh (cloze) trả lời đúng
  const e = state().srs[id];
  if (e) { e.box = Math.min(5, e.box + 1); e.correct++; e.due = addDays(todayKey(), INTERVAL[e.box]); save('srs'); }
}
export function stats() {
  const s = state().srs;
  const boxes = [0, 0, 0, 0, 0, 0];
  let mastered = 0, due = 0;
  const t = todayKey();
  for (const id of Object.keys(s)) {
    boxes[s[id].box]++;
    if (s[id].box >= 4) mastered++;
    if (s[id].due <= t) due++;
  }
  return { boxes, mastered, due, total: Object.keys(s).length };
}
