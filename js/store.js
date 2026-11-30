// Kho dữ liệu: mỗi mục một key top-level trong chrome.storage.local.
import { dayKey, addDays } from './dates.js';

export const SCHEMA = 1;
export const KEYS = ['schemaVersion', 'settings', 'profile', 'streak', 'days', 'srs', 'notes', 'writing', 'recIndex', 'runs', 'mockTests', 'lock', 'custom', 'evidence', 'courses', 'rewards', 'chat', 'focus'];

export const DEFAULT_BLOCKLIST = ['facebook.com', 'messenger.com', 'youtube.com', 'tiktok.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'threads.net'];

// Danh sách chặn riêng cho phiên Focus: mạng xã hội, video ngắn, Threads, Douyin, YouTube.
export const FOCUS_BLOCKLIST = [...DEFAULT_BLOCKLIST, 'threads.com', 'douyin.com', 'youtu.be'];

export function defaults() {
  const today = dayKey();
  return {
    schemaVersion: SCHEMA,
    settings: {
      name: 'Bạn', theme: 'system', intensity: 'vua', examType: 'LR', examDate: addDays(today, 14),
      targets: { LR: 700, S: 130, W: 130 },
      contract: '', sessionsRequired: 2, sessionMinutes: 20, breakMinutes: 5,
      enforce: { enabled: false, activeFrom: '07:00', activeTo: '23:30', blocklist: DEFAULT_BLOCKLIST.slice(), pendingDisableAt: null },
      ifThen: [], miniPassMinutes: 10, dailyGoal: 40, level: 'auto', petsEnabled: true, petActivity: 'normal', celebrations: true, chatSensitive: false, chatLocale: 'en-US', sound: true, reduceMotion: false, dev: { dayOffset: 0, showTools: false },
    },
    profile: { createdAt: Date.now(), sprintStart: today, xp: 0, bestCombo: 0, highscores: { reflex10: 0, race60: 0 }, onboarded: false, coachSeen: {}, course: '' },
    streak: { current: 0, best: 0, lastDoneDay: null, freezes: 0 },
    days: {}, srs: {}, notes: [], writing: [], recIndex: [],
    runs: { eq: [], ct: [], games: [] }, mockTests: [],
    lock: { passUntil: 0, emergencyLog: [], hardDays: [], lazyDays: [], callUntil: 0, callDomain: '', callTask: '', callPending: false },
    custom: [],
    evidence: { seen: {}, byObj: {}, mocks: [] },
    courses: {},
    rewards: { grantedLevel: 1, rolls: 0, pity: 0, totalRolls: 0, pets: {}, active: '', petNames: {}, history: [], eggs: {}, cosmicSeen: true, seenIntro: false, patDay: '', pats: 0, claimed: {}, treats: 3, mood: 80, aff: {}, patsToday: 0, fedCount: 0 },
    chat: { done: {}, seenLex: {}, quiz: { best: 0, runs: 0 }, xpGiven: {} },
    focus: {
      status: 'idle', mode: 'focus', endsAt: 0, remaining: 0, total: 0, cycle: 0, startedAt: 0, pauses: 0, pausedAt: 0,
      curTask: '', tasks: [], log: {}, links: [], lastLink: '', xp: { day: '', n: 0 },
      cfg: { focus: 25, short: 5, long: 15, every: 4, auto: true, block: true, chime: true, goalMin: 120, theme: 'rain', blocklist: FOCUS_BLOCKLIST.slice(), mix: {}, master: 0.8 },
    },
  };
}

function merge(base, over) {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
  return out;
}

let S = null;
export const state = () => S;

export async function load() {
  const stored = await chrome.storage.local.get(KEYS);
  const d = defaults();
  S = {};
  for (const k of KEYS) S[k] = merge(d[k], stored[k]);
  return S;
}
// Mỗi lần ghi kèm nhãn _w (id ngữ cảnh + số thứ tự) để bỏ qua tiếng vọng onChanged của chính mình.
const CTX = Math.random().toString(36).slice(2, 10);
let seq = 0;
export async function save(...keys) {
  if (!keys.length) keys = KEYS;
  const o = { _w: `${CTX}:${++seq}` };
  for (const k of keys) o[k] = S[k];
  await chrome.storage.local.set(o);
}
function replaceInPlace(k, nv) {
  const cur = S[k];
  if (cur && typeof cur === 'object' && nv && typeof nv === 'object') {
    if (Array.isArray(cur)) { cur.length = 0; cur.push(...nv); }
    else { for (const x of Object.keys(cur)) delete cur[x]; Object.assign(cur, nv); }
  } else S[k] = nv;
}

// Đồng bộ khi popup/service worker/tab khác ghi.
export function watch(cb) {
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local' || !S) return;
    if (ch._w && String(ch._w.newValue).startsWith(CTX + ':')) return; // ghi từ chính ngữ cảnh này
    let changed = false;
    for (const k of Object.keys(ch)) {
      if (!KEYS.includes(k)) continue;
      const nv = merge(defaults()[k], ch[k].newValue);
      if (JSON.stringify(nv) !== JSON.stringify(S[k])) { replaceInPlace(k, nv); changed = true; }
    }
    if (changed) cb();
  });
}

export const dayOffset = () => (S && S.settings.dev.dayOffset) || 0;
export const todayKey = () => dayKey(Date.now(), dayOffset());

export function getDay(k = todayKey()) {
  if (!S.days[k]) {
    S.days[k] = { planDay: planDayFor(k), sessions: 0, minutes: 0, xp: 0, mode: 'normal', questDone: false, minDone: false, newLearned: [], reviews: 0, correct: 0, emergencyUsed: 0, quickUsed: 0, callUsed: 0, blockedViews: 0, earned: 0, streakDay: false };
  }
  return S.days[k];
}
export function planDayFor(k = todayKey()) {
  const a = new Date(S.profile.sprintStart + 'T00:00:00'), b = new Date(k + 'T00:00:00');
  return Math.round((b - a) / 86400e3) + 1;
}
