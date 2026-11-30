// Đọc .xlsx trong trình duyệt, không cần thư viện: giải nén zip bằng DecompressionStream, đọc XML.
const dec = new TextDecoder();
async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Không phải tệp .xlsx hợp lệ (không đọc được cấu trúc zip).');
  const n = v.getUint16(eocd + 10, true); let p = v.getUint32(eocd + 16, true);
  const files = {};
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, off };
    p += 46 + nlen + elen + clen;
  }
  const read = async (name) => {
    const f = files[name]; if (!f) return null;
    const lh = f.off, nl = v.getUint16(lh + 26, true), el = v.getUint16(lh + 28, true);
    const data = u8.subarray(lh + 30 + nl + el, lh + 30 + nl + el + f.csize);
    const raw = f.method === 0 ? data : await inflateRaw(data);
    return dec.decode(raw);
  };
  return { names: Object.keys(files), read };
}
const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
const colIdx = (ref) => { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const txt = (el) => Array.from(el.getElementsByTagName('t')).map((t) => t.textContent).join('');

// Trả về {sheet, rows: string[][]} của sheet cần tìm (ưu tiên tên chứa "vựng"/"vocab", rồi sheet đầu).
export async function readXlsx(buf, prefer = /v[uự]ng|vocab|word/i) {
  const z = await unzip(buf);
  const wb = xml(await z.read('xl/workbook.xml'));
  const rels = xml(await z.read('xl/_rels/workbook.xml.rels'));
  const relMap = {};
  for (const r of rels.getElementsByTagName('Relationship')) relMap[r.getAttribute('Id')] = r.getAttribute('Target');
  const sheets = Array.from(wb.getElementsByTagName('sheet')).map((s) => ({ name: s.getAttribute('name'), target: relMap[s.getAttribute('r:id')] || relMap[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] }));
  if (!sheets.length) throw new Error('Tệp không có sheet nào.');
  const pick = sheets.find((s) => prefer.test(s.name) && !/v[ií] d[uụ]|example|h[uư][oớ]ng d/i.test(s.name)) || sheets[0];
  let path = pick.target.replace(/^\//, ''); if (!path.startsWith('xl/')) path = 'xl/' + path;
  const shared = [];
  const ss = await z.read('xl/sharedStrings.xml');
  if (ss) for (const si of xml(ss).getElementsByTagName('si')) shared.push(txt(si));
  const doc = xml(await z.read(path));
  const rows = [];
  for (const row of doc.getElementsByTagName('row')) {
    const arr = [];
    for (const c of row.getElementsByTagName('c')) {
      const i = colIdx(c.getAttribute('r')), t = c.getAttribute('t');
      let val = '';
      if (t === 's') val = shared[Number(c.getElementsByTagName('v')[0]?.textContent)] ?? '';
      else if (t === 'inlineStr') val = txt(c);
      else { const vv = c.getElementsByTagName('v')[0]; val = vv ? vv.textContent : ''; }
      arr[i] = String(val ?? '').trim();
    }
    const r = Math.max(0, Number(row.getAttribute('r')) - 1);
    rows[r] = Array.from(arr, (x) => x ?? '');
  }
  return { sheet: pick.name, sheets: sheets.map((s) => s.name), rows: Array.from(rows, (r) => r || []) };
}

export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = (first.match(/\t/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell.trim()); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return { sheet: 'CSV', sheets: ['CSV'], rows };
}

const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const COLS = {
  w: ['tu cum tu', 'tu vung', 'tu', 'word', 'english', 'tieng anh', 'han', 'chu han', 'term'],
  pos: ['loai tu', 'pos', 'part of speech', 'type'],
  vi: ['nghia tieng viet', 'nghia', 'meaning', 'vietnamese', 'tieng viet'],
  ex: ['cau vi du', 'vi du', 'example', 'sentence'],
  py: ['phien am pinyin', 'phien am', 'pinyin', 'pronunciation'],
  topic: ['chu de', 'topic', 'category'],
  lang: ['ngon ngu', 'language', 'lang'],
};
// Chuyển bảng thô thành danh sách mục + báo lỗi theo dòng.
export function tableToItems(rows) {
  const hdrIdx = rows.findIndex((r) => r.some((c) => c) && r.map(fold).some((c) => COLS.vi.includes(c) || c === 'nghia'));
  if (hdrIdx < 0) return { items: [], errors: ['Không tìm thấy dòng tiêu đề. Hãy giữ nguyên các cột của file mẫu (cần có cột "Nghĩa tiếng Việt").'], rowsOut: [] };
  const hdr = rows[hdrIdx].map(fold);
  const col = {};
  for (const [k, names] of Object.entries(COLS)) { const i = hdr.findIndex((c) => names.includes(c)); if (i >= 0) col[k] = i; }
  if (col.w === undefined) return { items: [], errors: ['Thiếu cột "Từ / cụm từ".'], rowsOut: [] };
  if (col.vi === undefined) return { items: [], errors: ['Thiếu cột "Nghĩa tiếng Việt".'], rowsOut: [] };
  const items = [], errors = [], rowsOut = [];
  const seen = new Set();
  for (let r = hdrIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const g = (k) => (col[k] !== undefined ? String(row[col[k]] || '').trim() : '');
    if (!row.some((c) => String(c || '').trim())) continue;
    const w = g('w'), vi = g('vi'), py = g('py'), lang0 = g('lang').toUpperCase();
    const isZh = lang0.startsWith('Z') || lang0 === 'CN' || /[一-鿿]/.test(w);
    const out = { n: r + 1, w, vi, ex: g('ex'), py, pos: g('pos'), topic: g('topic'), lang: isZh ? 'ZH' : 'EN', err: '' };
    if (!w) out.err = 'Thiếu từ';
    else if (!vi) out.err = 'Thiếu nghĩa tiếng Việt';
    else if (isZh && !py) out.err = 'Tiếng Trung cần pinyin';
    else if (seen.has(w.toLowerCase())) out.err = 'Trùng từ ở dòng trên';
    seen.add(w.toLowerCase());
    rowsOut.push(out);
    if (out.err) { errors.push(`Dòng ${r + 1}: ${out.err}${w ? ` (${w})` : ''}`); continue; }
    items.push(out);
  }
  return { items, errors, rowsOut };
}
