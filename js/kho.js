// Kho tri thức: nạp gói lõi + gói đã nhập (IndexedDB), kiểm tra hợp lệ, dựng các bộ sưu tập cho app.
// Các mảng/đối tượng xuất ra được sửa tại chỗ (không gán lại) nên mọi nơi import vẫn thấy dữ liệu mới.
import { putPack, getAllPacks, putAsset, getAsset, deletePack } from './idb.js';
import { state, save } from './store.js';

export const KNOWN_FILES = ['objectives', 'lessons', 'items', 'rubrics', 'assessments', 'sources'];
export const ITEM_TYPES = ['vocab', 'phrase', 'zh', 'template', 'mcq', 'listen_qa', 'fallacy', 'write_wp', 'write_email', 'write_essay', 'speaking', 'dialogue', 'prep'];
const ASSET_EXT = ['mp3', 'wav', 'ogg', 'm4a', 'webm', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf'];

// ---- bộ sưu tập (dạng cũ để các màn học dùng lại) ----
export const VOCAB = [], ZH = [], CONVO = [], PART5 = [], LISTENING = [], FALLACY = [], WP = [], TEMPLATES = [], EQ = [], PREP_TOPICS = [];
export const SPEAKING = {}, EMAILS = {}, ESSAYS = {};
export const OBJECTIVES = [], LESSONS = [], ASSESSMENTS = [], SOURCES = [];
export const RUBRICS = {};
export const mode = { mock: false };
export const ITEM_META = {}; // id → {packId, type, objectives[], prov, reviewed, source}
export const PACKS = [];     // {manifest, builtin, enabled, files, counts, importedAt}

const clearAll = () => {
  for (const a of [VOCAB, ZH, CONVO, PART5, LISTENING, FALLACY, WP, TEMPLATES, EQ, PREP_TOPICS, OBJECTIVES, LESSONS, ASSESSMENTS, SOURCES]) a.length = 0;
  for (const o of [SPEAKING, EMAILS, ESSAYS, RUBRICS, ITEM_META]) for (const k of Object.keys(o)) delete o[k];
};
export const gid = (packId, id) => (packId === 'core' ? id : `${packId}/${id}`);
const resolveRef = (packId, ref) => (String(ref).includes('/') ? ref : gid(packId, ref));

// ---- đọc JSONL / JSON ----
export function parseJsonl(text, fileName) {
  const records = [], errors = [];
  String(text).replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
    const t = line.trim();
    if (!t || t.startsWith('//')) return;
    try { records.push(JSON.parse(t)); } catch (e) { errors.push(`${fileName}: dòng ${i + 1} không phải JSON hợp lệ (${e.message})`); }
  });
  return { records, errors };
}
function parseRecordsFile(text, name) {
  if (name.endsWith('.jsonl')) return parseJsonl(text, name);
  try {
    const o = JSON.parse(text);
    if (Array.isArray(o)) return { records: o, errors: [] };
    if (o && Array.isArray(o.records)) return { records: o.records, errors: [] };
    return { records: [], errors: [`${name}: cần là mảng JSON hoặc JSONL`] };
  } catch (e) { return { records: [], errors: [`${name}: JSON không hợp lệ (${e.message})`] }; }
}

// files: mảng File (từ ô chọn tệp). Trả về gói thô để kiểm tra.
export async function readFiles(files) {
  const raw = { manifest: null, files: {}, assets: {}, errors: [], warnings: [] };
  for (const f of files) {
    const name = f.name.toLowerCase();
    const ext = name.split('.').pop();
    const base = name.replace(/\.(jsonl|json)$/, '');
    if (ASSET_EXT.includes(ext)) {
      const rel = (f.webkitRelativePath || '').split('/assets/')[1] || f.name;
      raw.assets['assets/' + rel] = f;
      continue;
    }
    if (ext !== 'json' && ext !== 'jsonl') { raw.warnings.push(`Bỏ qua tệp không hỗ trợ: ${f.name}`); continue; }
    const text = await f.text();
    if (base === 'manifest') {
      try { raw.manifest = JSON.parse(text); } catch (e) { raw.errors.push(`manifest.json không hợp lệ: ${e.message}`); }
    } else if (KNOWN_FILES.includes(base)) {
      const r = parseRecordsFile(text, f.name);
      raw.files[base] = (raw.files[base] || []).concat(r.records);
      raw.errors.push(...r.errors);
    } else if (ext === 'json') {
      let o; try { o = JSON.parse(text); } catch (e) { raw.errors.push(`${f.name}: JSON không hợp lệ (${e.message})`); continue; }
      if (o && !Array.isArray(o) && o.manifest) { // gói gộp một tệp
        raw.manifest = o.manifest;
        for (const k of KNOWN_FILES) if (Array.isArray(o[k])) raw.files[k] = (raw.files[k] || []).concat(o[k]);
      } else if (Array.isArray(o)) { raw.files.items = (raw.files.items || []).concat(o); }
      else raw.warnings.push(`Không nhận diện được ${f.name}`);
    } else raw.warnings.push(`Không nhận diện được ${f.name}`);
  }
  return raw;
}

// ---- kiểm tra ----
const isStr = (x) => typeof x === 'string' && x.trim().length > 0;
const isStrArr = (x, min, max) => Array.isArray(x) && x.length >= min && x.length <= max && x.every(isStr);
const SEMVER = /^\d+(\.\d+){0,2}([-+][\w.]+)?$/;
export function cmpVer(a, b) {
  const pa = String(a).split(/[.+-]/).map(Number), pb = String(b).split(/[.+-]/).map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
function checkItem(it, E) {
  const at = `items: ${it.id || '(thiếu id)'}`;
  const need = (...fs) => fs.forEach((f) => { if (it[f] === undefined || it[f] === null || it[f] === '') E.push(`${at} (${it.type}) thiếu trường "${f}"`); });
  switch (it.type) {
    case 'vocab': need('w', 'vi'); break;
    case 'phrase': need('en', 'vi'); break;
    case 'zh': need('han', 'py', 'vi'); break;
    case 'template': need('t'); break;
    case 'mcq':
      need('q'); if (!isStrArr(it.o, 2, 6)) E.push(`${at} "o" cần 2–6 đáp án chuỗi`);
      else if (!Number.isInteger(it.a) || it.a < 0 || it.a >= it.o.length) E.push(`${at} "a" phải là chỉ số đáp án đúng trong "o" (bắt đầu từ 0)`);
      break;
    case 'listen_qa':
      if (!it.audio) need('q');
      if (!isStrArr(it.o, 3, 3)) E.push(`${at} "o" cần đúng 3 đáp án`);
      else if (!Number.isInteger(it.a) || it.a < 0 || it.a > 2) E.push(`${at} "a" phải là 0, 1 hoặc 2`);
      break;
    case 'fallacy': need('q', 'a', 'why'); break;
    case 'write_wp': need('scene', 'model'); if (!isStrArr(it.words, 2, 2)) E.push(`${at} "words" cần đúng 2 từ`); break;
    case 'write_email': need('from', 'subject', 'body', 'task'); break;
    case 'write_essay': need('q'); break;
    case 'prep': need('q'); break;
    case 'speaking':
      need('kind', 'label');
      if (!['RA', 'DP', 'QA', 'INFO', 'OP', 'OTHER'].includes(it.kind)) E.push(`${at} "kind" phải là RA, DP, QA, INFO, OP hoặc OTHER`);
      if (!Array.isArray(it.steps) || !it.steps.length || it.steps.some((s) => !isStr(s.text) || !(s.speak > 0) || !(s.prep >= 0))) E.push(`${at} "steps" cần mảng {prep, speak, text}`);
      break;
    case 'dialogue':
      need('title');
      if (!Array.isArray(it.turns) || !it.turns.length) { E.push(`${at} "turns" rỗng`); break; }
      it.turns.forEach((t, i) => {
        if (!isStr(t.m)) E.push(`${at} turns[${i}] thiếu "m"`);
        if (t.free) { if (!isStr(t.free.prompt) || !Array.isArray(t.free.facts) || !t.free.facts.length) E.push(`${at} turns[${i}].free cần "prompt" và "facts"`); }
        else if (!Array.isArray(t.o) || t.o.length < 2 || t.o.some((o) => !Array.isArray(o) || !isStr(o[0]) || typeof o[1] !== 'number' || !isStr(o[2]))) E.push(`${at} turns[${i}].o cần mảng [lời, điểm, phản hồi(, lời đáp của nhân vật)]`);
      });
      break;
    default: E.push(`${at} loại "${it.type}" chưa hỗ trợ (hỗ trợ: ${ITEM_TYPES.join(', ')})`);
  }
}
export function validatePack(raw, { builtin = false } = {}) {
  const E = [...raw.errors], W = [...raw.warnings];
  const m = raw.manifest;
  if (!m) E.push('Thiếu manifest.json');
  else {
    if (!/^[a-z0-9][a-z0-9_-]{1,40}$/.test(m.packId || '')) E.push('manifest.packId cần chữ thường/số/gạch, 2–41 ký tự');
    if (m.packId === 'core' && !builtin) E.push('packId "core" dành riêng cho gói lõi');
    if (!isStr(m.title)) E.push('manifest.title bắt buộc');
    if (!SEMVER.test(String(m.version || ''))) E.push('manifest.version cần dạng 1.0.0');
    if (m.schemaVersion !== 1) E.push('manifest.schemaVersion phải bằng 1 (phiên bản schema app hỗ trợ)');
    if (!m.standardId) W.push('manifest chưa có standardId (vd "toeic", "hsk", "ielts")');
    if (!m.license) W.push('manifest chưa khai báo license');
  }
  const f = raw.files;
  const seen = (arr, label) => { const s = new Set(); (arr || []).forEach((r) => { if (!isStr(r.id)) E.push(`${label}: có bản ghi thiếu "id"`); else if (s.has(r.id)) E.push(`${label}: id trùng "${r.id}"`); s.add(r.id); }); return s; };
  const objIds = seen(f.objectives, 'objectives'), srcIds = seen(f.sources, 'sources'), rubIds = seen(f.rubrics, 'rubrics'), itemIds = seen(f.items, 'items');
  seen(f.lessons, 'lessons'); seen(f.assessments, 'assessments');
  for (const it of f.items || []) {
    if (!ITEM_TYPES.includes(it.type)) { E.push(`items: ${it.id} loại "${it.type}" chưa hỗ trợ`); continue; }
    checkItem(it, E);
    for (const o of it.objectives || []) if (!String(o).includes('/') && !objIds.has(o) && !builtin) W.push(`items: ${it.id} trỏ tới chuẩn "${o}" chưa có trong gói`);
    if (it.source && !srcIds.has(it.source)) W.push(`items: ${it.id} trỏ tới nguồn "${it.source}" chưa có trong sources`);
    if (it.rubric && !rubIds.has(it.rubric) && !String(it.rubric).includes('/')) W.push(`items: ${it.id} trỏ tới rubric "${it.rubric}" chưa có`);
    for (const k of ['audio', 'image']) if (it[k] && !builtin && !raw.assets[it[k]] && !raw.assets['assets/' + String(it[k]).split('/').pop()]) W.push(`items: ${it.id} cần tệp "${it[k]}" nhưng bạn chưa chọn kèm`);
  }
  for (const a of f.assessments || []) for (const s of a.sections || []) for (const id of s.itemIds || []) if (!itemIds.has(id) && !String(id).includes('/') && !builtin) W.push(`assessments: ${a.id} trỏ tới câu "${id}" không có trong gói (có thể nằm ở gói khác)`);
  for (const r of f.rubrics || []) if (!Array.isArray(r.criteria) || !r.criteria.length) E.push(`rubrics: ${r.id} cần "criteria"`);
  const counts = {}, prov = {};
  for (const it of f.items || []) { counts[it.type] = (counts[it.type] || 0) + 1; const p = it.provenance || (m && m.provenance) || 'unknown'; prov[p] = (prov[p] || 0) + 1; }
  const unreviewed = (f.items || []).filter((it) => !(it.reviewed ?? (m && m.reviewed))).length;
  if (unreviewed) W.push(`${unreviewed} câu chưa đánh dấu "reviewed": true (chưa có người chuyên môn rà soát)`);
  if (['ai-draft', 'unknown'].includes('x')) W.push('');
  return { errors: E, warnings: W.filter(Boolean), summary: { counts, prov, total: (f.items || []).length, assets: Object.keys(raw.assets).length } };
}

// ---- IO ----
async function loadBuiltin(packId) {
  const base = chrome.runtime.getURL(`packs/${packId}/`);
  const manifest = await (await fetch(base + 'manifest.json')).json();
  const files = {};
  for (const fn of manifest.files || []) {
    const name = fn.replace(/\.(jsonl|json)$/, '');
    const text = await (await fetch(base + fn)).text();
    files[name] = parseRecordsFile(text, fn).records;
  }
  return { manifest, builtin: true, enabled: true, files, importedAt: 0 };
}

export async function init() {
  const core = await loadBuiltin('core');
  let stored = [];
  try { stored = (await getAllPacks()).sort((a, b) => a.importedAt - b.importedAt); } catch (e) { console.warn('IndexedDB lỗi', e); }
  PACKS.length = 0;
  PACKS.push(core, ...stored.map((p) => ({ ...p, builtin: false })));
  rebuild();
}

export function rebuild() {
  clearAll();
  for (const pack of PACKS) {
    pack.counts = {};
    if (!pack.enabled) continue;
    const pid = pack.manifest.packId, f = pack.files;
    const prov0 = pack.manifest.provenance || 'unknown', rev0 = !!pack.manifest.reviewed;
    for (const o of f.objectives || []) OBJECTIVES.push({ ...o, id: gid(pid, o.id), packId: pid });
    for (const l of f.lessons || []) LESSONS.push({ ...l, id: gid(pid, l.id), packId: pid, objectives: (l.objectives || []).map((x) => resolveRef(pid, x)) });
    for (const r of f.rubrics || []) RUBRICS[gid(pid, r.id)] = { ...r, id: gid(pid, r.id), packId: pid };
    for (const s of f.sources || []) SOURCES.push({ ...s, id: gid(pid, s.id), packId: pid });
    for (const a of f.assessments || []) ASSESSMENTS.push({ ...a, id: gid(pid, a.id), packId: pid, sections: (a.sections || []).map((s) => ({ ...s, itemIds: (s.itemIds || []).map((x) => resolveRef(pid, x)) })) });
    const tplMap = {};
    for (const it of f.items || []) if (it.type === 'template') tplMap[it.id] = it.t;
    const tpls = (arr) => (arr || []).map((x) => tplMap[x] ?? x);
    for (const it of f.items || []) {
      const id = gid(pid, it.id);
      pack.counts[it.type] = (pack.counts[it.type] || 0) + 1;
      const common = { id, packId: pid, level: Number(it.level) || 0, rubric: it.rubric ? resolveRef(pid, it.rubric) : null, audio: it.audio || null, image: it.image || null };
      ITEM_META[id] = { packId: pid, type: it.type, objectives: (it.objectives || []).map((x) => resolveRef(pid, x)), prov: it.provenance || prov0, reviewed: it.reviewed ?? rev0, source: it.source ? resolveRef(pid, it.source) : null };
      switch (it.type) {
        case 'vocab': VOCAB.push({ ...common, w: it.w, pos: it.pos || '', vi: it.vi, ex: it.ex || `${it.w} = ${it.vi}`, topic: it.topic || 'other' }); break;
        case 'phrase': CONVO.push({ ...common, en: it.en, vi: it.vi }); break;
        case 'zh': ZH.push({ ...common, han: it.han, py: it.py, tone: it.tone || '', vi: it.vi }); break;
        case 'template': TEMPLATES.push({ id, t: it.t }); break;
        case 'mcq': PART5.push({ ...common, q: it.q, o: it.o, a: it.a, why: it.why || '', part: it.part || 0 }); break;
        case 'listen_qa': LISTENING.push({ ...common, q: it.q || '', o: it.o, a: it.a, trap: it.trap || '' }); break;
        case 'fallacy': FALLACY.push({ ...common, q: it.q, a: it.a, why: it.why }); break;
        case 'write_wp': WP.push({ ...common, scene: it.scene, words: it.words, model: it.model }); break;
        case 'write_email': EMAILS[id] = { ...common, label: it.label || 'Trả lời email', from: it.from, subject: it.subject, body: it.body, task: it.task, model: it.model || '', templates: tpls(it.templates) }; break;
        case 'write_essay': ESSAYS[id] = { ...common, label: it.label || 'Viết luận', q: it.q, outline: it.outline || '', templates: tpls(it.templates) }; break;
        case 'speaking': SPEAKING[id] = { ...common, type: it.kind, label: it.label, intro: it.intro, info: it.info, steps: it.steps, model: it.model || '', templates: tpls(it.templates) }; break;
        case 'dialogue': EQ.push({ ...common, lang: it.lang || 'vi', title: it.title, rule: it.rule || '', turns: it.turns }); break;
        case 'prep': PREP_TOPICS.push({ ...common, lang: it.lang || 'vi', q: it.q, model: it.model || '' }); break;
      }
    }
  }
}

// ---- trình độ luyện tập (1 cơ bản · 2 trung cấp · 3 nâng cao) ----
export function userLevel() {
  const s = state().settings;
  if (s.level && s.level !== 'auto') return Number(s.level) || 2;
  const t = (s.targets && s.targets.LR) || 600;
  return t >= 750 ? 3 : t >= 550 ? 2 : 1;
}
// Lấy n phần tử, ưu tiên mức gần trình độ hiện tại (mức 0 = trung tính), vẫn trộn ngẫu nhiên.
export function levelSample(arr, n) {
  const ul = userLevel();
  return arr.map((x) => [Math.abs((x.level || ul) - ul) + Math.random() * 1.3, x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((p) => p[1]);
}
export function levelName(l) { return ({ 1: 'Cơ bản', 2: 'Trung cấp', 3: 'Nâng cao' })[l] || 'Tự động'; }

// ---- nhập / quản lý gói ----
export async function importPack(raw, { replace = false } = {}) {
  const rep = validatePack(raw);
  if (rep.errors.length) return { ok: false, report: rep };
  const m = raw.manifest;
  const old = PACKS.find((p) => p.manifest.packId === m.packId);
  if (old && !replace) return { ok: false, needConfirm: true, old: old.manifest, report: rep };
  const rec = { packId: m.packId, manifest: m, files: raw.files, enabled: old ? old.enabled : true, importedAt: Date.now() };
  await putPack(rec);
  for (const [path, file] of Object.entries(raw.assets)) await putAsset(`${m.packId}/${path}`, file);
  await init();
  return { ok: true, report: rep };
}
export async function removePack(packId) { await deletePack(packId); await init(); }
export async function setPackEnabled(packId, enabled) {
  const p = PACKS.find((x) => x.manifest.packId === packId && !x.builtin);
  if (!p) return;
  await putPack({ packId, manifest: p.manifest, files: p.files, enabled, importedAt: p.importedAt });
  p.enabled = enabled; rebuild();
}

// Đường dẫn tài nguyên (âm thanh/ảnh) của một câu → URL dùng được.
const urlCache = {};
export async function assetUrl(itemId, relPath) {
  const meta = ITEM_META[itemId];
  if (!meta || !relPath) return null;
  const pack = PACKS.find((p) => p.manifest.packId === meta.packId);
  const path = String(relPath).replace(/^\.\//, '');
  if (pack && pack.builtin) return chrome.runtime.getURL(`packs/${meta.packId}/${path}`);
  const keys = [`${meta.packId}/${path}`, `${meta.packId}/assets/${path.split('/').pop()}`];
  for (const k of keys) {
    if (urlCache[k]) return urlCache[k];
    const blob = await getAsset(k);
    if (blob) return (urlCache[k] = URL.createObjectURL(blob));
  }
  return null;
}

// ---- Chuẩn đầu ra và bằng chứng ----
export function recordEvidence(itemId, ok, { hinted = false, mock = false } = {}) {
  const m = ITEM_META[itemId];
  if (!m || !m.objectives.length) return;
  const ev = state().evidence;
  const n = ev.seen[itemId] || 0;
  const kind = mock || mode.mock ? 'mock' : hinted || n > 0 ? 'practice' : 'fresh';
  ev.seen[itemId] = n + 1;
  for (const obj of m.objectives) {
    const slot = (ev.byObj[obj] = ev.byObj[obj] || { practice: [0, 0], fresh: [0, 0], mock: [0, 0] });
    slot[kind][0]++; if (ok) slot[kind][1]++;
  }
  save('evidence');
}
export function objectiveStats(objId) {
  const slot = state().evidence.byObj[objId] || { practice: [0, 0], fresh: [0, 0], mock: [0, 0] };
  const items = Object.keys(ITEM_META).filter((id) => ITEM_META[id].objectives.includes(objId));
  return { slot, items };
}
export function lessonsFor(objId) { return LESSONS.filter((l) => l.objectives.includes(objId)); }
// Chuẩn đầu ra nên luyện tiếp: chưa có bằng chứng trên bài mới thì ưu tiên, rồi tới tỉ lệ đúng thấp nhất.
export function recommend() {
  let best = null;
  for (const o of OBJECTIVES) {
    const { slot, items } = objectiveStats(o.id);
    if (!items.length || o.skill === 'chinese') continue;
    const fresh = slot.fresh, total = slot.practice[0] + slot.fresh[0] + slot.mock[0];
    const acc = fresh[0] ? fresh[1] / fresh[0] : null;
    const score = acc === null ? (total ? 0.4 : 0.5) : acc; // thấp = cần luyện hơn
    const why = acc === null ? (total ? 'chưa có kết quả trên bài mới' : 'chưa luyện lần nào') : `đúng ${fresh[1]}/${fresh[0]} trên bài mới`;
    if (!best || score < best.score) best = { obj: o, score, why, items };
  }
  return best;
}
// Màn nên mở để luyện một chuẩn (dựa trên loại câu đầu tiên).
export function routeForObjective(objId) {
  const first = Object.keys(ITEM_META).find((id) => ITEM_META[id].objectives.includes(objId));
  const t = first && ITEM_META[first].type;
  return ({ vocab: '#/learn', phrase: '#/review/convo', zh: '#/zh', mcq: '#/listening/part5', listen_qa: '#/listening/part2', fallacy: '#/ct/fallacy', prep: '#/ct/prep', write_wp: '#/writing/wp', write_email: '#/writing', write_essay: '#/writing', speaking: '#/speaking', dialogue: '#/eq' })[t] || '#/kho';
}
export function rubricCriteria(ref, fallback) {
  const r = ref && RUBRICS[ref];
  return r ? r.criteria.map((c) => c.text) : fallback;
}
