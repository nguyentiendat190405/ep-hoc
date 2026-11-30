// Thiết kế tự học: tải file mẫu → nhờ AI chuẩn hoá danh sách từ → tải lên để học.
import { h, clear, chip, icon, toast } from '../ui.js';
import * as K from '../kho.js';
import { rebuildCards } from '../srs.js';
import { readXlsx, parseCsv, tableToItems } from '../xlsx.js';
import { pageHead } from './common.js';

const PROMPT = `Mình gửi kèm file Excel mẫu "Ep-Hoc-Mau-Tu-Vung.xlsx" (sheet "Từ vựng" là nơi điền, sheet "Ví dụ" là mẫu đã điền, sheet "Hướng dẫn" nêu quy tắc).

Danh sách từ mình muốn học:
[DÁN DANH SÁCH TỪ CỦA BẠN VÀO ĐÂY]

Hãy làm đúng các bước sau:
1. Điền toàn bộ từ vào sheet "Từ vựng", mỗi từ một dòng. Giữ nguyên tên cột, thứ tự cột và tên sheet. Không thêm hay xoá cột, không gộp ô, không dùng công thức.
2. Cột "Ngôn ngữ" chỉ ghi EN (tiếng Anh) hoặc ZH (tiếng Trung).
3. "Nghĩa tiếng Việt": ngắn gọn, đúng nghĩa phổ biến nhất. Nếu mình đã cho sẵn nghĩa thì giữ nguyên.
4. "Câu ví dụ": một câu ngắn (tối đa 12 từ), tự nhiên, có chứa đúng từ đó.
5. Với tiếng Trung: "Từ / cụm từ" là chữ Hán giản thể, "Phiên âm / Pinyin" là pinyin có dấu thanh (ví dụ: míngtiān).
6. "Loại từ" dùng một trong: n, v, adj, adv, prep, conj, pron, phrase, other. "Chủ đề" là một nhãn ngắn (ví dụ: Công việc).
7. Không để trống các cột bắt buộc: Từ / cụm từ, Nghĩa tiếng Việt, Ngôn ngữ.
8. Trả về file .xlsx để mình tải xuống (không trả bảng dạng chữ). Nếu không tạo được file, hãy trả bảng CSV với đúng các cột như file mẫu.`;

const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'bo-tu';

function buildRaw(name, items) {
  const packId = `my-${slug(name)}-${Date.now().toString(36).slice(-4)}`;
  const recs = items.map((r, i) => {
    const id = 'u' + String(i + 1).padStart(4, '0');
    return r.lang === 'ZH'
      ? { id, type: 'zh', han: r.w, py: r.py, tone: '', vi: r.vi }
      : { id, type: 'vocab', w: r.w, pos: r.pos, vi: r.vi, ex: r.ex, topic: r.topic || 'mine' };
  });
  return { manifest: { packId, title: name, version: '1.0.0', schemaVersion: 1, standardId: 'custom', license: 'user', provenance: 'user', reviewed: true, description: 'Bộ từ do bạn tự nhập từ file Excel.' }, files: { items: recs }, assets: {}, errors: [], warnings: [] };
}

export async function designScreen(root) {
  root.append(pageHead('Thiết kế tự học', 'Học đúng những từ bạn đang cần'),
    h('p', { class: 'muted', style: { maxWidth: '680px' }, text: 'Bạn có sẵn danh sách từ cần học (từ đề thi, từ công việc, từ bài giảng)? Chỉ cần bốn bước bên dưới. Ép Học sẽ biến danh sách đó thành thẻ ôn, game và bài học có chép bài như các từ có sẵn.' }));
  const mine = h('div', { class: 'stack' });
  const steps = h('div', { class: 'stepper' });
  root.append(steps);

  const step = (n, title, ...body) => h('div', { class: 'card step-card' }, h('div', { class: 'step-num', text: String(n) }), h('div', { class: 'stack' }, h('h3', { style: { margin: 0 }, text: title }), ...body));

  // 1. tải mẫu
  steps.append(step(1, 'Tải file Excel mẫu',
    h('p', { class: 'muted', style: { margin: 0 }, text: 'File có sẵn các cột chuẩn, ô chọn EN/ZH, một sheet ví dụ và hướng dẫn ngắn.' }),
    h('div', { class: 'row gap wrap' }, h('a', { class: 'btn accent', href: 'templates/Ep-Hoc-Mau-Tu-Vung.xlsx', download: 'Ep-Hoc-Mau-Tu-Vung.xlsx' }, icon('download', 16), 'Tải file mẫu (.xlsx)'))));

  // 2. nhờ AI
  const ta = h('textarea', { class: 'input promptbox', rows: 9, spellcheck: 'false' }); ta.value = PROMPT;
  steps.append(step(2, 'Nhờ Gemini hoặc ChatGPT điền giúp',
    h('p', { class: 'muted', style: { margin: 0 }, text: 'Mở Gemini hoặc ChatGPT, đính kèm file mẫu ở bước 1, rồi dán lời nhắn dưới đây (nhớ thay phần trong ngoặc vuông bằng danh sách của bạn). AI sẽ trả về một file .xlsx đã điền đủ.' }),
    ta,
    h('div', { class: 'row gap wrap' },
      h('button', { class: 'btn sun', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast('Đã sao chép lời nhắn'); } catch (e) { ta.select(); document.execCommand('copy'); toast('Đã sao chép lời nhắn'); } } }, icon('copy', 16), 'Sao chép lời nhắn'),
      h('a', { class: 'btn', href: 'https://gemini.google.com/app', target: '_blank', rel: 'noopener', text: 'Mở Gemini' }),
      h('a', { class: 'btn', href: 'https://chatgpt.com/', target: '_blank', rel: 'noopener', text: 'Mở ChatGPT' })),
    h('div', { class: 'small muted', text: 'Mẹo: kiểm tra nhanh vài dòng đầu của file AI trả về. AI đôi khi dịch nghĩa sai hoặc đặt câu chưa tự nhiên.' })));

  // 3. tải lên
  const out = h('div', { class: 'stack' });
  const file = h('input', { type: 'file', accept: '.xlsx,.csv,.tsv,.txt', id: 'xlsxFile' });
  steps.append(step(3, 'Tải file kết quả lên',
    h('div', { class: 'dropzone' }, h('div', { class: 'row center gap', style: { marginBottom: '10px' } }, icon('upload', 20), h('strong', { text: 'Chọn file .xlsx (hoặc .csv) AI đã trả về' })), file),
    out));

  file.addEventListener('change', async () => {
    clear(out);
    const f = file.files[0]; if (!f) return;
    try {
      const data = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer()) : parseCsv(await f.text());
      const { items, errors, rowsOut } = tableToItems(data.rows);
      if (!rowsOut.length) { out.append(h('div', { class: 'card', style: { borderColor: 'var(--danger)' } }, h('strong', { text: 'Không đọc được từ nào' }), h('ul', { class: 'small' }, (errors.length ? errors : ['File không có dòng dữ liệu.']).map((e) => h('li', { text: e }))))); return; }
      const nameIn = h('input', { class: 'input', value: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 40) || 'Bộ từ của tôi' });
      const table = h('table', {}, h('thead', {}, h('tr', {}, ['#', 'Từ', 'Loại', 'Nghĩa', 'Ví dụ', 'Pinyin', 'NN', ''].map((t) => h('th', { text: t })))),
        h('tbody', {}, rowsOut.slice(0, 200).map((r) => h('tr', { class: r.err ? 'bad' : '' }, [r.n, r.w, r.pos, r.vi, r.ex, r.py, r.lang, r.err].map((t) => h('td', { text: String(t ?? '') }))))));
      const add = h('button', { class: 'btn accent big', disabled: !items.length, text: `Thêm ${items.length} từ vào bộ học`, onclick: async () => {
        add.disabled = true;
        const res = await K.importPack(buildRaw(nameIn.value.trim() || 'Bộ từ của tôi', items));
        if (!res.ok) { toast('Không thêm được: ' + res.report.errors[0], 'bad'); add.disabled = false; return; }
        rebuildCards(); toast(`Đã thêm ${items.length} từ`);
        clear(out); renderMine();
        out.append(h('div', { class: 'card hero stack' }, h('h3', { text: 'Xong! Từ của bạn đã vào hàng học' }), h('p', { class: 'muted', style: { margin: 0 }, text: 'Từ của bạn được ưu tiên xuất hiện trước trong phần "Học từ mới".' }), h('div', { class: 'row gap' }, h('a', { class: 'btn accent', href: '#/learn', text: 'Học từ mới ngay' }), h('a', { class: 'btn', href: '#/review', text: 'Ôn thẻ' }))));
      } });
      out.append(h('div', { class: 'row gap wrap' }, chip(`${items.length} từ hợp lệ`, 'good'), errors.length ? chip(`${errors.length} dòng lỗi (sẽ bị bỏ qua)`, 'bad') : null, chip(`Sheet: ${data.sheet}`)),
        h('div', { class: 'preview' }, table),
        h('label', { class: 'field', style: { marginTop: '4px' } }, 'Tên bộ từ', nameIn), h('div', { class: 'row' }, add));
    } catch (e) {
      out.append(h('div', { class: 'card', style: { borderColor: 'var(--danger)' } }, h('strong', { text: 'Không mở được file' }), h('p', { class: 'small', text: String(e.message || e) })));
    }
  });

  // 4. học
  steps.append(step(4, 'Học các từ của bạn', h('p', { class: 'muted', style: { margin: 0 }, text: 'Từ của bạn đi qua cùng quy trình với từ có sẵn: chép bài, ôn ngắt quãng, game. Các bộ đã thêm hiện ở dưới.' })));
  root.append(h('h2', { style: { marginTop: '30px' }, text: 'Bộ từ của tôi' }), mine);

  function renderMine() {
    clear(mine);
    const mineP = K.PACKS.filter((p) => !p.builtin && p.manifest.standardId === 'custom' && p.manifest.license === 'user');
    if (!mineP.length) mine.append(h('div', { class: 'card muted', text: 'Chưa có bộ từ nào. Làm theo 4 bước phía trên để thêm.' }));
    for (const p of mineP) {
      const n = (p.files.items || []).length;
      mine.append(h('div', { class: 'card row between' }, h('div', {}, h('strong', { text: p.manifest.title }), h('div', { class: 'small muted', text: `${n} mục${p.enabled ? '' : ' · đang tắt'}` })),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn sm', text: p.enabled ? 'Tạm tắt' : 'Bật lại', onclick: async () => { await K.setPackEnabled(p.manifest.packId, !p.enabled); rebuildCards(); renderMine(); } }),
          h('button', { class: 'btn sm', text: 'Xoá', onclick: async () => { if (!confirm(`Xoá bộ "${p.manifest.title}"? Tiến độ ôn của các thẻ vẫn nằm trong máy.`)) return; await K.removePack(p.manifest.packId); rebuildCards(); renderMine(); } }))));
    }
  }
  renderMine();

  // nâng cao
  const adv = h('details', { class: 'card', style: { marginTop: '26px' } }, h('summary', { class: 'muted', style: { cursor: 'pointer' }, text: 'Nâng cao: nhập gói JSON/JSONL (dành cho người soạn nội dung)' }));
  const advOut = h('div', { class: 'stack' });
  const advFile = h('input', { type: 'file', multiple: true, id: 'packFiles', accept: '.json,.jsonl,.mp3,.wav,.ogg,.m4a,.png,.jpg,.svg' });
  advFile.addEventListener('change', async () => {
    clear(advOut);
    const raw = await K.readFiles([...advFile.files]);
    const r = await K.importPack(raw, { replace: true });
    const rep = r.report;
    advOut.append(h('div', { class: 'card' }, h('strong', { text: r.ok ? `Đã nhập "${raw.manifest.title}" (${rep.summary.total} câu)` : 'Chưa nhập được' }),
      h('ul', { class: 'small' }, [...rep.errors, ...rep.warnings].slice(0, 30).map((e) => h('li', { text: e })))));
    if (r.ok) { rebuildCards(); }
  });
  adv.append(h('p', { class: 'small muted', text: 'Chọn manifest.json cùng các tệp .jsonl của gói (xem docs/PACK_FORMAT.md trong thư mục extension).' }), advFile, advOut);
  root.append(adv);
}
