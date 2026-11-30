// Kho "Chat bạn bè": hồ sơ vùng, mục từ (kể cả tục/joke có nhãn mức), cảnh hội thoại, so sánh vùng, nguồn.
// Gói gốc nằm ở packs/chat-friends/*.jsonl. Người dùng có thể nhập thêm JSONL cùng cấu trúc (lưu IndexedDB).
import { getAllChat, putChat, deleteChat } from './idb.js';

export const LOCALES = []; export const LEX = []; export const SCN = []; export const CMP = []; export const SRC = [];
export let MANIFEST = {};
const DIR = 'packs/chat-friends/';

// Nhãn hiển thị ngắn cho từng hồ sơ.
export const LOCALE_TAG = {
  'en-US': { short: 'Mỹ', sub: 'English', lang: 'en-US', cjk: false, ico: 'US' },
  'en-GB': { short: 'Anh', sub: 'English', lang: 'en-GB', cjk: false, ico: 'UK' },
  'en-AU': { short: 'Úc', sub: 'English', lang: 'en-AU', cjk: false, ico: 'AU' },
  'en-SG': { short: 'Singapore', sub: 'Singlish', lang: 'en-GB', cjk: false, ico: 'SG' },
  'zh-CN': { short: 'Trung Quốc', sub: '简体', lang: 'zh-CN', cjk: true, ico: 'CN' },
  'zh-TW': { short: 'Đài Loan', sub: '繁體', lang: 'zh-TW', cjk: true, ico: 'TW' },
  'zh-SG': { short: 'Singapore', sub: '华语', lang: 'zh-CN', cjk: true, ico: 'SG' },
};
export const LEVEL_LABEL = ['Bình thường', 'Thô nhẹ', 'Tục rõ', 'Rất thô'];
export const INTENT_ORDER = ['mở lời', 'rủ hẹn', 'xác nhận', 'phản ứng', 'cảm xúc', 'trấn an', 'đời sống', 'trợ từ', 'sắc thái', 'joke', 'meme', 'chửi thề'];

async function readJsonl(name) {
  const res = await fetch(chrome.runtime.getURL(DIR + name));
  const txt = await res.text();
  return txt.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => JSON.parse(l));
}
const locOk = (k) => LOCALES.some((l) => l.localeKey === k);
export function validate(kind, r) {
  if (!r || typeof r !== 'object') return 'không phải đối tượng JSON';
  if (kind === 'lexicon') {
    if (!r.id || !r.term || !r.meaningVi) return 'thiếu id/term/meaningVi';
    if (!locOk(r.localeKey)) return 'localeKey lạ: ' + r.localeKey;
    if (!(r.explicitLevel >= 0 && r.explicitLevel <= 3)) return 'explicitLevel phải 0–3';
  } else if (kind === 'scenarios') {
    if (!r.id || !Array.isArray(r.turns) || r.turns.length < 2) return 'thiếu id/turns';
    if (!locOk(r.localeKey)) return 'localeKey lạ: ' + r.localeKey;
    const p = r.practice;
    if (!p || !Array.isArray(p.options) || p.options.length < 2 || !p.options.some((o) => o.isPreferred) || !p.feedbackVi) return 'practice thiếu options/isPreferred/feedbackVi';
  } else if (kind === 'comparisons') {
    if (!r.id || !r.prompt || !r.expectedVi || !r.lessSuitableVi) return 'thiếu id/prompt/expectedVi/lessSuitableVi';
    if (!Array.isArray(r.localeKeys) || !r.localeKeys.every(locOk)) return 'localeKeys lạ';
  } else return 'loại bản ghi không rõ';
  return '';
}
export function detectKind(r) {
  if (r && r.term !== undefined) return 'lexicon';
  if (r && r.turns !== undefined) return 'scenarios';
  if (r && r.prompt !== undefined) return 'comparisons';
  return '';
}
const TARGET = { lexicon: LEX, scenarios: SCN, comparisons: CMP };

let ready = null;
export function initChat() {
  if (ready) return ready;
  ready = (async () => {
    MANIFEST = await (await fetch(chrome.runtime.getURL(DIR + 'manifest.json'))).json();
    const [lo, lx, sc, cm, so] = await Promise.all(['locales', 'lexicon', 'scenarios', 'comparisons', 'sources'].map((k) => readJsonl(MANIFEST.files[k])));
    LOCALES.splice(0, LOCALES.length, ...lo); LEX.splice(0, LEX.length, ...lx); SCN.splice(0, SCN.length, ...sc); CMP.splice(0, CMP.length, ...cm); SRC.splice(0, SRC.length, ...so);
    try {
      for (const row of await getAllChat()) { if (!validate(row.kind, row.rec)) TARGET[row.kind].push({ ...row.rec, _extra: true }); }
    } catch (e) { console.warn('chat extra', e); }
  })();
  return ready;
}
// Nhập thêm từ file JSONL (mỗi dòng 1 bản ghi). Trả về thống kê và lỗi.
export async function importJsonl(text) {
  await initChat();
  const out = { added: { lexicon: 0, scenarios: 0, comparisons: 0 }, skipped: 0, errors: [] };
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    let r; try { r = JSON.parse(lines[i]); } catch (e) { out.errors.push(`Dòng ${i + 1}: không đọc được JSON`); continue; }
    const kind = detectKind(r);
    const err = validate(kind, r);
    if (err) { out.errors.push(`Dòng ${i + 1}: ${err}`); continue; }
    if (TARGET[kind].some((x) => x.id === r.id)) { out.skipped++; continue; }
    await putChat({ id: kind + ':' + r.id, kind, rec: r });
    TARGET[kind].push({ ...r, _extra: true });
    out.added[kind]++;
  }
  return out;
}
export async function removeExtras() {
  for (const [kind, arr] of Object.entries(TARGET)) {
    for (const r of arr.filter((x) => x._extra)) await deleteChat(kind + ':' + r.id);
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i]._extra) arr.splice(i, 1);
  }
}
export const sourcesOf = (localeKey) => { const l = LOCALES.find((x) => x.localeKey === localeKey); return l ? SRC.filter((s) => (l.regionalSourceIds || []).includes(s.id)) : []; };
