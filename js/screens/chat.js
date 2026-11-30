// Chat bạn bè: học nhắn tin/nói chuyện kiểu bạn bè thật ở Mỹ, Anh, Úc, Singapore, Trung Quốc, Đài Loan.
import { h, clear, icon, toast, modal, progress, setProgress, chip, noPaste } from '../ui.js';
import { state, save, todayKey } from '../store.js';
import { award } from '../core.js';
import { introduce, rebuildCards } from '../srs.js';
import { similarity } from '../text.js';
import { sfx } from '../media.js';
import { speakBtn, pageHead, finishScreen } from './common.js';
import { initChat, LOCALES, LEX, SCN, CMP, SRC, LOCALE_TAG, LEVEL_LABEL, INTENT_ORDER, MANIFEST, sourcesOf, importJsonl, removeExtras } from '../chat.js';

const S = () => state().settings;
const C = () => state().chat;
const sens = () => !!S().chatSensitive;
const curLoc = () => (LOCALE_TAG[S().chatLocale] ? S().chatLocale : 'en-US');
const okLevel = (r) => sens() || (r.explicitLevel || 0) < 2;
const lvClass = ['', 'warn', 'bad', 'bad'];
const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const CHANNEL = { dm: 'Nhắn riêng', group: 'Nhóm chat', voice: 'Gọi thoại' };
const norm = (t) => String(t || '').normalize('NFC').toLowerCase().replace(/[.,!?;:"'“”‘’()\-–—，。！？；：、…~]/g, ' ').replace(/\s+/g, ' ').trim();
const sim = (a, b) => similarity(norm(a), norm(b));

// Mẹo theo hồ sơ (tóm từ bảng khảo sát trong HUONG_DAN).
const TIPS = {
  'en-US': ['Rủ bằng “I’m down”, xin lỗi nhẹ “my bad”, hỏi “you good?” khi bạn có vẻ cần giúp.', 'Giọng chat đổi theo nhóm. “Finna” gắn với African American English. Dấu chấm ở lượt đáp rất ngắn có thể làm câu nghe lạnh hơn.'],
  'en-GB': ['“You alright?” nhiều khi chỉ là chào. Rủ bằng “Fancy a coffee?”, cảm ơn bằng “cheers”.', 'Nói giảm và hài khô lệ thuộc lượt trước. “Taking the piss” có thể chỉ chọc quê, cũng có thể là phản đối việc quá đáng.'],
  'en-AU': ['Hỏi “keen?”, hẹn “this arvo”, đáp “no worries”.', 'Nghe cả phần sau “yeah nah”. “Good on ya” có thể chân thành hoặc trêu. Đừng dồn mọi dấu hiệu địa phương vào một câu.'],
  'en-SG': ['Mở bằng tiếng Anh thân mật. Nhận ra “can?” để xác nhận và các từ đời sống như “chope” (giữ chỗ).', '“Meh” cuối câu có thể là nghi hoặc. “Lah/leh/lor” đổi sắc thái theo người nói. Đừng gắn cùng một trợ từ vào mọi lượt để diễn vai.'],
  'zh-CN': ['Nhắn “在吗？” kèm lý do. Tập “行啊”, “约几点”, “到了给你发消息” để chốt hẹn.', 'Đọc emoji theo người và tình huống. “YYDS”, “班味儿” là tầng meme có mốc thời gian, không phải lời đáp trung tính cho mọi người.'],
  'zh-TW': ['Tập “欸”, “真假”, “好喔” qua từng lượt; dùng “捷運”, “超商” khi hẹn.', '“ㄏㄏ” hay “笑死” có thể cười cùng hoặc cười nhạo. “已讀不回” chỉ mô tả trạng thái, ý định phải hỏi hoặc chờ thêm bối cảnh.'],
  'zh-SG': ['Hẹn ở “熟食中心”, hỏi “在这里吃还是打包”, báo “我到 MRT 了” nếu cả hai quen.', 'Có hai cách luyện: Hoa ngữ đời thường và chat có chuyển mã sang Anh. Nhìn từ vựng địa phương và người đối thoại trước khi xen Anh.'],
};
const RUBRIC = [
  ['Trúng ý', 'Có trả lời đúng việc vừa hỏi hoặc cảm xúc vừa nêu.'],
  ['Hợp quan hệ', 'Mức thân và đối tượng của câu đùa (nếu có) phù hợp.'],
  ['Rõ ở lượt kế', 'Có giờ, nơi, cách xác nhận hoặc câu hỏi tiếp khi cần.'],
  ['Tự nhiên theo kênh', 'Gọn như tin nhắn; nếu là gọi thoại thì nói ra được.'],
];

function giveXp(key, n, anchor) { const g = C().xpGiven; if (g[key]) return 0; g[key] = todayKey(); save('chat'); return award(n, anchor); }

// ---------------- Định tuyến con ----------------
export async function chatScreen(root, parts) {
  await initChat();
  const sub = parts[0] || '';
  if (sub === 'scene') return sceneView(root, parts[1]);
  if (sub === 'lex') return lexView(root, parts[1] || '');
  if (sub === 'quiz') return quizView(root);
  if (sub === 'compare') return compareView(root);
  if (sub === 'guide') return guideView(root);
  return hubView(root);
}

function backBar(title, extra) {
  return h('div', { class: 'page-head' }, h('div', {}, h('a', { class: 'link', href: '#/chat', text: '← Chat bạn bè' }), h('h1', { text: title })), extra || null);
}
function sensitiveToggle(after) {
  const on = sens();
  return h('button', { class: 'btn sm' + (on ? ' accent' : ''), title: 'Nội dung thô tục để nhận diện, không khuyến khích dùng', onclick: async () => {
    if (!on) {
      const v = await modal('Bật nội dung thô tục (18+)?', h('div', { class: 'stack' },
        h('p', { text: 'Phần này giải thích tiếng chửi và câu đùa thô để bạn hiểu khi gặp, không để khuyến khích dùng.' }),
        h('p', { class: 'muted small', text: 'Dùng sai ngữ cảnh có thể làm mất lòng hoặc gây xung đột. Kho không chứa từ miệt thị chủng tộc hay nhóm người. Nên chỉ dùng nếu bạn từ 18 tuổi trở lên.' })),
      [{ label: 'Thôi', value: false }, { label: 'Tôi hiểu, bật', kind: 'accent', value: true }]);
      if (!v) return;
    }
    S().chatSensitive = !on; await save('settings'); after();
  } }, icon('lock', 14), on ? 'Đang hiện nội dung thô tục' : 'Nội dung thô tục: ẩn');
}

// ---------------- Trang chính ----------------
function hubView(root) {
  const lk = curLoc(), loc = LOCALES.find((l) => l.localeKey === lk), tag = LOCALE_TAG[lk], tips = TIPS[lk] || [];
  const scenes = SCN.filter((x) => x.localeKey === lk && okLevel(x));
  const lex = LEX.filter((x) => x.localeKey === lk && okLevel(x));
  const hidden = LEX.filter((x) => x.localeKey === lk).length - lex.length;
  const done = scenes.filter((x) => C().done[x.id]).length, learned = lex.filter((x) => C().seenLex[x.id]).length;
  const cmps = CMP.filter((x) => x.localeKeys.includes(lk) && okLevel(x));
  const reload = () => { clear(root); hubView(root); };

  const chips = h('div', { class: 'loc-row' }, LOCALES.map((l) => { const t = LOCALE_TAG[l.localeKey]; return h('button', { class: 'loc-chip' + (l.localeKey === lk ? ' on' : ''), onclick: async () => { S().chatLocale = l.localeKey; await save('settings'); reload(); } }, h('span', { class: 'loc-ico', text: t.ico }), h('span', {}, h('b', { text: t.short }), h('small', { text: t.sub }))); }));

  const sceneList = h('div', { class: 'stack' }, scenes.map((x) => {
    const d = C().done[x.id];
    return h('a', { class: 'scene-row', href: '#/chat/scene/' + x.id },
      h('div', { class: 'scene-ico' + (d ? ' done' : '') }, icon(d ? 'check' : 'chat', 18)),
      h('div', { style: { flex: 1, minWidth: 0 } }, h('strong', { text: x.titleVi }), h('div', { class: 'small muted', text: `${x.relationshipVi} · ${CHANNEL[x.channel] || x.channel}` })),
      x.explicitLevel >= 2 ? chip('Có tục', 'bad') : null, icon('play', 14));
  }));

  root.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'eyebrow', text: 'Nhắn tin như người bản xứ' }), h('h1', { text: 'Chat bạn bè' }), h('p', { class: 'muted', style: { margin: '4px 0 0', maxWidth: '620px' }, text: 'Học cách nhắn, nói và đùa như bạn bè thật ở từng nơi: đời thường, tự nhiên, không văn vở.' })), sensitiveToggle(reload)),
    chips,
    h('div', { class: 'card hero-bold loc-hero' },
      h('div', { class: 'row between wrap' }, h('div', {}, h('div', { class: 'eyebrow', style: { color: 'rgba(255,255,255,.75)' }, text: `${tag.sub} · ${loc ? loc.languageTag : lk}` }), h('h2', { style: { margin: '2px 0 0' }, text: loc ? loc.displayNameVi : tag.short })), h('div', { class: 'row gap' }, chip(`${done}/${scenes.length} cảnh`), chip(`${learned}/${lex.length} cụm`))),
      h('div', { class: 'grid g2', style: { marginTop: '14px' } },
        h('div', { class: 'loc-note' }, h('b', { text: 'Chào hỏi và xưng hô' }), h('p', { text: loc ? loc.greetingAndAddressVi : '' })),
        h('div', { class: 'loc-note' }, h('b', { text: 'Nhắn khác nói' }), h('p', { text: loc ? loc.speechVsTextVi : '' })),
        h('div', { class: 'loc-note' }, h('b', { text: 'Bắt đầu thế nào' }), h('p', { text: tips[0] || '' })),
        h('div', { class: 'loc-note' }, h('b', { text: 'Điều cần để ý' }), h('p', { text: tips[1] || (loc ? loc.variationVi : '') })))),
    h('div', { style: { height: '18px' } }),
    h('div', { class: 'grid g3' },
      tile('chat', 'Nhập vai chat', `${scenes.length} cảnh, chọn câu hoặc tự viết`, '#/chat/scene/' + (scenes.find((x) => !C().done[x.id]) || scenes[0] || {}).id, 'var(--c-chat)'),
      tile('book', 'Từ và cách nói', `${lex.length} mục, kèm ví dụ và cách nói nhẹ hơn`, '#/chat/lex', 'var(--c-en)'),
      tile('target', 'Đố nhanh', '10 câu, chấm đúng sai ngay', '#/chat/quiz', 'var(--accent)'),
      tile('flame', 'Joke và chửi thề', 'Hiểu để khỏi bị bất ngờ, có nhãn mức độ', '#/chat/lex/joke', 'var(--c-zh)'),
      tile('globe', 'So sánh giữa các vùng', `${cmps.length} cặp dễ hiểu lầm`, '#/chat/compare', 'var(--c-ct)'),
      tile('sparkle', 'Bài học văn hóa chat', 'Cách đùa, hỏi lại, chấm câu trả lời', '#/chat/guide', 'var(--c-eq)')),
    h('h2', { style: { margin: '26px 0 12px' }, text: 'Cảnh hội thoại' }), sceneList,
    hidden > 0 ? h('div', { class: 'card row between', style: { marginTop: '16px' } }, h('div', {}, h('strong', { text: `${hidden} mục thô tục đang ẩn` }), h('div', { class: 'small muted', text: 'Bật nội dung thô tục (18+) nếu muốn học nhận diện chúng.' }))) : null,
    srcBox(lk));
}
const tile = (ico, t, s, href, tint) => h('a', { class: 'tile-link', href, style: { '--tab': tint } }, h('div', { class: 't-ico' }, icon(ico, 22)), h('strong', { text: t }), h('span', { class: 's', text: s }));
function srcBox(lk) {
  const list = sourcesOf(lk);
  return h('details', { class: 'card', style: { marginTop: '16px' } }, h('summary', { text: `Nguồn đọc nền (${list.length})` }),
    h('div', { class: 'stack small', style: { marginTop: '10px' } }, h('p', { class: 'muted', text: `Nội dung là khảo sát tài liệu công khai, trạng thái duyệt: ${MANIFEST.reviewStatus === 'native_review_pending' ? 'chưa có người bản ngữ duyệt' : MANIFEST.reviewStatus}. Nhãn là khuyến nghị học theo ngữ cảnh, không phải kết luận một cụm thuộc riêng một nước.` }),
      list.map((s) => h('div', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.title }), h('span', { class: 'muted', text: ` · ${s.publisher} · ${s.scopeVi}` })))));
}

// ---------------- Nhập vai ----------------
function bubble(t, me, lang, ch) {
  const b = h('div', { class: 'bub ' + (me ? 'me' : 'fr') }, h('span', { class: 'bub-t', text: t.text }), speakBtn(t.text, lang, 'bub-sp'));
  if (ch === 'voice') b.prepend(icon('mic', 13));
  return b;
}
async function sceneView(root, id) {
  const lk0 = curLoc();
  let sc = SCN.find((x) => x.id === id);
  if (!sc) { root.append(backBar('Không tìm thấy cảnh'), h('p', { class: 'muted', text: 'Hãy chọn một cảnh trong trang Chat bạn bè.' })); return; }
  if (!okLevel(sc)) { root.append(backBar(sc.titleVi), h('div', { class: 'card' }, h('p', { text: 'Cảnh này có từ thô tục. Hãy bật nội dung thô tục (18+) ở trang Chat bạn bè nếu muốn xem.' }))); return; }
  void lk0;
  const tag = LOCALE_TAG[sc.localeKey], p = sc.practice, ri = p.replyTurnIndex, lang = tag.lang;
  const siblings = SCN.filter((x) => x.localeKey === sc.localeKey && okLevel(x)), idx = siblings.findIndex((x) => x.id === sc.id);
  const next = siblings[idx + 1];
  const win = h('div', { class: 'chat-win' });
  const head = h('div', { class: 'chat-head' }, h('div', { class: 'avatar', text: 'B' }), h('div', {}, h('strong', { text: sc.relationshipVi }), h('div', { class: 'small muted', text: `${tag.short} · ${tag.sub} · ${CHANNEL[sc.channel] || sc.channel}` })));
  const msgs = h('div', { class: 'chat-msgs' }), act = h('div', { class: 'stack' }), fb = h('div'), act2 = h('div', { class: 'stack' });
  win.append(head, msgs);
  root.append(backBar(sc.titleVi, h('span', { class: 'chip', text: `Cảnh ${idx + 1}/${siblings.length}` })),
    h('div', { class: 'grid g2 chat-grid' },
      h('div', {}, win),
      h('div', { class: 'stack' },
        h('div', { class: 'card stack' }, h('div', { class: 'eyebrow', text: 'Tình huống' }), h('p', { style: { margin: 0 }, text: sc.contextVi }), h('div', { class: 'goal' }, icon('flag', 15), h('span', {}, h('b', { text: 'Mục tiêu: ' }), p.goalVi)),
          sc.channel === 'voice' ? h('p', { class: 'small muted', style: { margin: 0 }, text: 'Cảnh gọi thoại: hãy đọc nguyên chữ thay vì viết tắt, dùng giọng và khoảng ngừng để hỏi lại.' }) : null),
        act, fb, act2)));

  const reduce = S().reduceMotion;
  for (let i = 0; i < ri; i++) {
    const t = sc.turns[i];
    msgs.append(bubble(t, t.speaker === p.replyingAs, lang, sc.channel));
    if (!reduce) await new Promise((r) => setTimeout(r, 260));
    if (!root.isConnected) return;
  }
  const slot = h('div', { class: 'bub me ghost', text: 'Lượt của bạn…' }); msgs.append(slot);

  // Bước 1: chọn câu, chấm ngay.
  let tries = 0, settled = false;
  const opts = shuffle(p.options);
  const optBtns = opts.map((o) => h('button', { class: 'opt', onclick: () => pick(o, btn(o)) }, h('span', { text: o.text })));
  const btn = (o) => optBtns[opts.indexOf(o)];
  act.append(h('div', { class: 'card stack' }, h('strong', { text: 'Bạn sẽ đáp thế nào?' }), h('div', { class: 'opts' }, optBtns), h('p', { class: 'small muted', style: { margin: 0 }, text: 'Chọn câu nghe giống bạn bè nhắn nhất. Một câu đúng ngữ pháp vẫn có thể quá cứng.' })));
  function pick(o, b) {
    if (settled) return;
    tries++;
    if (o.isPreferred) {
      settled = true; b.classList.add('right'); optBtns.forEach((x) => (x.disabled = true)); sfx.ok();
      const first = tries === 1;
      slot.replaceWith(bubble({ text: o.text }, true, lang, sc.channel));
      const got = giveXp('scene:' + sc.id, first ? 20 : 8, b);
      const prev = C().done[sc.id];
      C().done[sc.id] = { first: prev ? prev.first || first : first, t: Date.now() }; save('chat');
      clear(fb).append(h('div', { class: 'card fb good' }, h('div', { class: 'row gap' }, icon('check', 18), h('strong', { text: first ? 'Chuẩn! Đúng ngay lần đầu.' : 'Đúng rồi.' }), got ? chip(`+${got} XP`, 'good') : null), h('p', { style: { margin: '8px 0 0' }, text: p.feedbackVi })));
      writeStep();
    } else {
      b.classList.add('wrong'); b.disabled = true; sfx.bad();
      clear(fb).append(h('div', { class: 'card fb bad' }, h('div', { class: 'row gap' }, icon('lock', 18), h('strong', { text: 'Chưa hợp lắm.' })), h('p', { style: { margin: '8px 0 0' }, text: 'Thử lại: câu nào giống bạn bè nhắn nhau hơn? Đọc lại mục tiêu ở trên.' })));
    }
  }

  // Bước 2: tự viết lại, chấm theo 4 tiêu chí.
  function writeStep() {
    const ta = noPaste(h('textarea', { class: 'input', rows: 2, placeholder: 'Tự viết lại bằng lời của bạn (không cần slang)…' }));
    const out = h('div', { class: 'stack' });
    const rubric = RUBRIC.map(([n, d]) => { const sel = h('select', { class: 'input rb-sel', 'aria-label': n }, h('option', { value: '0', text: '0 · chưa' }), h('option', { value: '1', text: '1 · tạm' }), h('option', { value: '2', text: '2 · tốt' })); sel.value = '1'; return { n, d, sel }; });
    const grade = () => {
      const v = ta.value.trim();
      if (!v) { toast('Hãy viết một câu trả lời trước.', 'bad'); return; }
      const best = Math.max(...[...p.acceptableReplies, p.options.find((x) => x.isPreferred).text].map((a) => sim(v, a)));
      const cjkNeed = tag.cjk, hasCjk = /[一-鿿]/.test(v), hasLatin = /[A-Za-z]/.test(v);
      const langOk = cjkNeed ? hasCjk : hasLatin;
      const short = v.length <= (cjkNeed ? 40 : 120);
      clear(out).append(
        h('div', { class: 'card stack' }, h('strong', { text: 'Máy chấm sơ bộ' }),
          h('div', { class: 'row gap wrap' }, chip(`Giống câu mẫu ${Math.round(best * 100)}%`, best >= 0.7 ? 'good' : ''), chip(langOk ? 'Đúng ngôn ngữ' : cjkNeed ? 'Nên viết bằng chữ Hoa' : 'Nên viết bằng tiếng Anh', langOk ? 'good' : 'warn'), chip(short ? 'Đủ gọn như tin nhắn' : 'Hơi dài so với tin nhắn', short ? 'good' : 'warn')),
          h('p', { class: 'small muted', style: { margin: 0 }, text: best >= 0.7 ? 'Rất sát câu mẫu.' : 'Khác câu mẫu không có nghĩa là sai. Hãy tự chấm theo ý và giọng bên dưới.' }),
          h('div', { class: 'small' }, h('b', { text: 'Câu chấp nhận được: ' }), p.acceptableReplies.join('  ·  '))),
        h('div', { class: 'card stack' }, h('strong', { text: 'Tự chấm 4 tiêu chí (0–2)' }), ...rubric.map((r) => h('div', { class: 'rb-row' }, h('div', {}, h('b', { text: r.n }), h('div', { class: 'small muted', text: r.d })), r.sel)),
          h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Chốt điểm', onclick: finalize }))));
    };
    const finalize = (ev) => {
      const total = rubric.reduce((a, r) => a + Number(r.sel.value), 0);
      const got = giveXp('scene-write:' + sc.id, 4 + total, ev.target);
      sfx.ok();
      clear(out).append(h('div', { class: 'card fb ' + (total >= 6 ? 'good' : '') }, h('div', { class: 'row gap' }, h('strong', { text: `${total}/8 điểm tự chấm` }), got ? chip(`+${got} XP`, 'good') : null), h('p', { style: { margin: '8px 0 0' }, text: total >= 6 ? 'Tốt. Câu của bạn đủ ý, hợp quan hệ và tự nhiên.' : 'Thử viết gọn hơn và nêu giờ, nơi hoặc câu hỏi tiếp để người kia dễ nối.' })));
    };
    act2.append(h('div', { class: 'card stack' }, h('strong', { text: 'Thử tự viết' }), ta, h('div', { class: 'row end' }, h('button', { class: 'btn', text: 'Chấm câu của tôi', onclick: grade })), out),
      h('div', { class: 'row between' }, h('a', { class: 'btn', href: '#/chat', text: 'Về danh sách' }), next ? h('a', { class: 'btn accent', href: '#/chat/scene/' + next.id, text: 'Cảnh tiếp theo' }) : h('a', { class: 'btn accent', href: '#/chat/quiz', text: 'Làm đố nhanh' })));
  }
}

// ---------------- Từ và cách nói ----------------
const FILTERS = [['all', 'Tất cả'], ['use', 'Dùng được'], ['rec', 'Chỉ nhận diện'], ['joke', 'Joke'], ['swear', 'Chửi thề'], ['meme', 'Meme'], ['todo', 'Chưa thuộc']];
function lexView(root, f0) {
  let lk = curLoc(), filter = FILTERS.some((x) => x[0] === f0) ? f0 : 'all', q = '';
  const list = h('div', { class: 'grid g2 lex-grid' }), count = h('span', { class: 'small muted' });
  const draw = () => {
    clear(list);
    const base = LEX.filter((x) => x.localeKey === lk);
    let items = base.filter(okLevel);
    const hid = base.length - items.length;
    if (filter === 'use') items = items.filter((x) => x.learnerMode === 'practice');
    if (filter === 'rec') items = items.filter((x) => x.learnerMode === 'recognize');
    if (filter === 'joke') items = items.filter((x) => x.intentVi === 'joke');
    if (filter === 'swear') items = items.filter((x) => x.intentVi === 'chửi thề' || x.register === 'vulgar' || x.explicitLevel >= 1);
    if (filter === 'meme') items = items.filter((x) => x.intentVi === 'meme' || x.trendStatus);
    if (filter === 'todo') items = items.filter((x) => !C().seenLex[x.id]);
    if (q) { const t = norm(q); items = items.filter((x) => norm(x.term + ' ' + x.meaningVi + ' ' + (x.pronunciationGuide || '')).includes(t)); }
    items.sort((a, b) => INTENT_ORDER.indexOf(a.intentVi) - INTENT_ORDER.indexOf(b.intentVi));
    count.textContent = `${items.length} mục`;
    if ((filter === 'swear' || filter === 'all') && hid > 0 && !sens()) list.append(h('div', { class: 'card', style: { gridColumn: '1 / -1' } }, h('strong', { text: `${hid} mục thô tục đang ẩn` }), h('p', { class: 'small muted', style: { margin: '4px 0 0' }, text: 'Bấm nút “Nội dung thô tục” phía trên để học nhận diện.' })));
    if (!items.length && !hid) list.append(h('p', { class: 'muted', text: 'Không có mục nào khớp.' }));
    items.forEach((x) => list.append(lexCard(x, draw)));
  };
  const seg = h('div', { class: 'seg' });
  const drawSeg = () => { clear(seg).append(...FILTERS.map(([k, l]) => h('button', { class: filter === k ? 'on' : '', text: l, onclick: () => { filter = k; drawSeg(); draw(); } }))); };
  const locSel = h('select', { class: 'input', 'aria-label': 'Vùng' }, LOCALES.map((l) => h('option', { value: l.localeKey, text: `${LOCALE_TAG[l.localeKey].short} · ${LOCALE_TAG[l.localeKey].sub}`, selected: l.localeKey === lk ? true : null })));
  locSel.addEventListener('change', async () => { lk = locSel.value; S().chatLocale = lk; await save('settings'); draw(); });
  const search = h('input', { class: 'input', placeholder: 'Tìm cụm hoặc nghĩa…', 'aria-label': 'Tìm' }); search.addEventListener('input', () => { q = search.value; draw(); });
  root.append(backBar('Từ và cách nói', sensitiveToggle(() => { clear(root); lexView(root, filter); })),
    h('div', { class: 'row gap wrap', style: { marginBottom: '14px' } }, locSel, search, count), seg,
    h('div', { style: { height: '14px' } }), list,
    h('p', { class: 'small muted', style: { marginTop: '16px' }, text: 'Mẹo: mục “Chỉ nhận diện” là để bạn hiểu khi gặp, không cần dùng. Mục có nhãn thô tục: có thể chuyển sang cách nói nhẹ hơn ở dòng “Nói nhẹ hơn”.' }));
  drawSeg(); draw();
}
function saveBtn(x, gate) {
  if (gate && !sens()) return null;
  const id = 'lex-' + x.id, has = () => state().custom.some((c) => c.id === id);
  const b = h('button', { class: 'btn sm', text: has() ? 'Đã trong thẻ ôn ✓' : 'Lưu vào thẻ ôn', onclick: () => {
    if (has()) { toast('Từ này đã có trong thẻ ôn của bạn.', ''); return; }
    state().custom.push({ id, front: x.term, back: x.meaningVi, ex: x.example || '' }); save('custom'); introduce(id); rebuildCards(); sfx.ok(); b.textContent = 'Đã trong thẻ ôn ✓'; toast('Đã thêm vào thẻ ôn. Từ này sẽ xuất hiện khi đến hạn.', 'good');
  } });
  return b;
}
function lexCard(x, redraw) {
  const tag = LOCALE_TAG[x.localeKey], lv = x.explicitLevel || 0, gate = lv >= 2;
  let shown = !gate;
  const exEl = h('div', { class: 'lex-ex' + (gate ? ' blur' : '') }, h('span', { text: x.example }), speakBtn(x.example, tag.lang));
  const termEl = h('div', { class: 'lex-term' + (gate ? ' blur' : ''), text: x.term, onclick: () => { if (gate) { shown = true; termEl.classList.remove('blur'); exEl.classList.remove('blur'); hint.remove(); } } });
  const hint = gate ? h('div', { class: 'small muted', text: 'Bấm vào chữ để xem' }) : null;
  const known = !!C().seenLex[x.id];
  return h('div', { class: 'card lex-card' + (known ? ' known' : '') },
    h('div', { class: 'row between wrap' }, h('div', { class: 'row gap wrap' }, chip(x.intentVi), chip(x.learnerMode === 'practice' ? 'Dùng được' : 'Chỉ nhận diện', x.learnerMode === 'practice' ? 'good' : ''), lv ? chip(LEVEL_LABEL[lv], lvClass[lv]) : null, x.trendStatus ? chip('Meme có mốc ' + (x.attestedYear || ''), 'warn') : null, x._extra ? chip('Bạn nhập', '') : null),
      h('div', { class: 'row gap' }, speakBtn(x.term, tag.lang))),
    termEl, hint, x.pronunciationGuide ? h('div', { class: 'small muted mono', text: x.pronunciationGuide }) : null,
    h('p', { class: 'lex-mean', text: x.meaningVi }),
    h('p', { class: 'small muted', style: { margin: 0 }, text: x.contextVi }),
    exEl,
    x.saferAlternative ? h('div', { class: 'small' }, h('b', { text: 'Nói nhẹ hơn: ' }), x.saferAlternative) : null,
    x.trendStatus ? h('div', { class: 'small muted', text: 'Từ trend có thể đã cũ: kiểm tra lại với người dùng thật trước khi dùng.' }) : null,
    h('div', { class: 'row end gap', style: { marginTop: '6px' } }, saveBtn(x, gate), h('button', { class: 'btn sm' + (known ? '' : ' accent'), text: known ? 'Đã hiểu ✓' : 'Đã hiểu', onclick: (e) => {
      if (known) { delete C().seenLex[x.id]; save('chat'); redraw(); return; }
      C().seenLex[x.id] = todayKey(); giveXp('lex:' + x.id, 2, e.target); save('chat'); sfx.ok(); redraw();
    } })));
  void shown;
}

// ---------------- Đố nhanh ----------------
function buildQuiz(scope, n = 10) {
  const keys = scope === 'all' ? LOCALES.map((l) => l.localeKey) : [scope];
  const qs = [];
  for (const lk of shuffle(keys)) {
    const lex = LEX.filter((x) => x.localeKey === lk && okLevel(x));
    const pool = shuffle(lex);
    for (const x of pool.slice(0, 4)) {
      const others = shuffle(lex.filter((y) => y.id !== x.id && y.meaningVi !== x.meaningVi)).slice(0, 3);
      if (others.length < 2) continue;
      qs.push({ k: 'term', lang: LOCALE_TAG[lk].lang, q: `“${x.term}” nghĩa là gì?`, sub: x.example, tag: lk, opts: shuffle([{ t: x.meaningVi, ok: true }, ...others.map((y) => ({ t: y.meaningVi, ok: false }))]), why: `${x.meaningVi} ${x.contextVi}` });
    }
    for (const x of pool.slice(4, 6)) {
      const others = shuffle(lex.filter((y) => y.id !== x.id && y.term !== x.term)).slice(0, 3);
      if (others.length < 2) continue;
      qs.push({ k: 'rev', lang: LOCALE_TAG[lk].lang, q: `Cách nói nào gần nghĩa: “${x.meaningVi}”?`, sub: '', tag: lk, opts: shuffle([{ t: x.term, ok: true }, ...others.map((y) => ({ t: y.term, ok: false }))]), why: `“${x.term}”: ${x.contextVi} Ví dụ: ${x.example}` });
    }
    const sc = SCN.filter((x) => x.localeKey === lk && okLevel(x));
    for (const s of shuffle(sc).slice(0, 2)) {
      const ri = s.practice.replyTurnIndex, good = s.practice.options.find((o) => o.isPreferred), bad = s.practice.options.filter((o) => !o.isPreferred);
      const other = shuffle(SCN.filter((y) => y.localeKey === lk && y.id !== s.id && okLevel(y))).map((y) => y.practice.options.find((o) => o.isPreferred)).slice(0, 1);
      qs.push({ k: 'scene', lang: LOCALE_TAG[lk].lang, q: 'Câu nào hợp để đáp ở lượt cuối?', turns: s.turns.slice(0, ri), meAs: s.practice.replyingAs, tag: lk, opts: shuffle([{ t: good.text, ok: true }, ...bad.map((o) => ({ t: o.text, ok: false })), ...other.map((o) => ({ t: o.text, ok: false }))]), why: s.practice.feedbackVi });
    }
    for (const c of CMP.filter((x) => x.localeKeys.includes(lk) && okLevel(x)).slice(0, 2)) {
      qs.push({ k: 'cmp', lang: LOCALE_TAG[lk].lang, q: c.prompt, sub: 'Cách đọc nào hợp lý hơn?', tag: lk, opts: shuffle([{ t: c.expectedVi, ok: true }, { t: c.lessSuitableVi, ok: false }]), why: c.feedbackVi });
    }
  }
  const seen = new Set();
  return shuffle(qs).filter((x) => (seen.has(x.q) ? false : (seen.add(x.q), true))).slice(0, n);
}
async function quizView(root) {
  let scope = curLoc();
  const host = h('div');
  const start = async () => {
    const qs = buildQuiz(scope);
    if (qs.length < 3) { clear(host).append(h('div', { class: 'card' }, h('p', { text: 'Chưa đủ nội dung để ra đề cho vùng này.' }))); return; }
    let right = 0; const wrong = [];
    const bar = progress(0);
    for (let i = 0; i < qs.length; i++) {
      if (!root.isConnected) return;
      const ok = await askOne(host, qs[i], i + 1, qs.length, bar);
      if (ok) right++; else wrong.push(qs[i]);
      setProgress(bar, ((i + 1) / qs.length) * 100);
    }
    const dk = 'quizday:' + todayKey(), used = Number(C().xpGiven[dk]) || 0, want = Math.min(right * 4, Math.max(0, 40 - used));
    let xp = 0; if (want > 0) { xp = award(want); C().xpGiven[dk] = used + want; }
    C().quiz.runs++; C().quiz.best = Math.max(C().quiz.best, right); save('chat');
    await finishScreen(host, { title: `${right}/${qs.length} câu đúng`, lines: [xp ? `+${xp} XP (tối đa 40 XP mỗi ngày từ đố nhanh)` : 'Hôm nay bạn đã đạt trần XP đố nhanh (40). Luyện thêm vẫn giúp nhớ lâu.', wrong.length ? 'Câu sai: ' + wrong.map((w) => w.q).slice(0, 3).join(' · ') : 'Không sai câu nào. Giỏi lắm!'], label: 'Làm lượt nữa' });
    clear(host); start();
  };
  const locSel = h('select', { class: 'input', 'aria-label': 'Phạm vi' }, h('option', { value: 'all', text: 'Tất cả vùng' }), LOCALES.map((l) => h('option', { value: l.localeKey, text: `${LOCALE_TAG[l.localeKey].short} · ${LOCALE_TAG[l.localeKey].sub}`, selected: l.localeKey === scope ? true : null })));
  locSel.addEventListener('change', () => { scope = locSel.value; clear(host); start(); });
  root.append(backBar('Đố nhanh', locSel), host);
  start();
}
function askOne(host, q, i, n, bar) {
  return new Promise((resolve) => {
    clear(host);
    const fb = h('div'), opts = [];
    let done = false;
    const next = h('button', { class: 'btn accent hidden', text: i === n ? 'Xem kết quả' : 'Câu tiếp', onclick: () => resolve(ok0) });
    let ok0 = false;
    q.opts.forEach((o) => {
      const b = h('button', { class: 'opt', onclick: () => {
        if (done) return; done = true; ok0 = o.ok;
        opts.forEach((x, k) => { x.disabled = true; if (q.opts[k].ok) x.classList.add('right'); });
        if (!o.ok) b.classList.add('wrong');
        o.ok ? sfx.ok() : sfx.bad();
        fb.append(h('div', { class: 'card fb ' + (o.ok ? 'good' : 'bad') }, h('div', { class: 'row gap' }, icon(o.ok ? 'check' : 'lock', 18), h('strong', { text: o.ok ? 'Đúng!' : 'Chưa đúng.' })), h('p', { style: { margin: '8px 0 0' }, text: q.why })));
        next.classList.remove('hidden'); next.focus();
      } }, h('span', { text: o.t }));
      opts.push(b);
    });
    host.append(h('div', { class: 'row between' }, h('span', { class: 'muted', text: `Câu ${i}/${n} · ${LOCALE_TAG[q.tag].short}` }), h('span', { class: 'chip', text: { term: 'Nghĩa của cụm', rev: 'Chọn cụm', scene: 'Tình huống', cmp: 'So sánh vùng' }[q.k] })), bar, h('div', { style: { height: '12px' } }),
      h('div', { class: 'card stack' },
        q.k === 'scene' ? h('div', { class: 'chat-msgs mini' }, q.turns.map((t) => bubble(t, t.speaker === q.meAs, q.lang))) : null,
        h('h3', { style: { margin: 0 }, text: q.q }), q.sub ? h('div', { class: 'lex-ex' }, h('span', { text: q.sub }), q.k === 'term' ? speakBtn(q.sub, q.lang) : null) : null,
        h('div', { class: 'opts' }, opts), fb, h('div', { class: 'row end' }, next)));
  });
}

// ---------------- So sánh vùng ----------------
function compareView(root) {
  const lk = curLoc();
  const items = CMP.filter((x) => x.localeKeys.includes(lk) && okLevel(x));
  const rest = CMP.filter((x) => !x.localeKeys.includes(lk) && okLevel(x));
  const card = (c) => {
    const out = h('div', { class: 'hidden stack' }, h('div', { class: 'cmp-good' }, h('b', { text: 'Cách đọc hợp lý: ' }), c.expectedVi), h('div', { class: 'cmp-bad' }, h('b', { text: 'Dễ hiểu sai: ' }), c.lessSuitableVi), h('p', { class: 'small', style: { margin: 0 }, text: c.feedbackVi }));
    const gate = c.explicitLevel >= 2;
    const pr = h('div', { class: 'lex-term cmp-prompt' + (gate ? ' blur' : ''), text: c.prompt });
    return h('div', { class: 'card stack' }, h('div', { class: 'row gap wrap' }, c.localeKeys.map((k) => chip(LOCALE_TAG[k].short + ' · ' + LOCALE_TAG[k].sub)), c.explicitLevel ? chip(LEVEL_LABEL[c.explicitLevel], lvClass[c.explicitLevel]) : null), h('strong', { text: c.titleVi }), pr, out,
      h('button', { class: 'btn sm', text: 'Xem cách đọc', onclick: (e) => { out.classList.remove('hidden'); pr.classList.remove('blur'); e.target.remove(); giveXp('cmp:' + c.id, 3, pr); } }));
  };
  root.append(backBar('So sánh giữa các vùng', sensitiveToggle(() => { clear(root); compareView(root); })),
    h('p', { class: 'muted', text: 'Cùng một chữ có thể khác nghĩa theo vùng, cụm và tình huống. Địa phương giúp đoán, nhưng đừng kết luận chỉ từ quốc gia.' }),
    h('div', { class: 'grid g2' }, items.map(card)), rest.length ? h('h2', { style: { margin: '24px 0 12px' }, text: 'Các vùng khác' }) : null, rest.length ? h('div', { class: 'grid g2' }, rest.map(card)) : null);
}

// ---------------- Bài học văn hóa + nhập thêm ----------------
function guideView(root) {
  const lesson = (n, t, p) => h('div', { class: 'card step-card' }, h('div', { class: 'step-num', text: String(n) }), h('div', {}, h('h3', { text: t }), h('p', { class: 'muted', style: { margin: 0 }, text: p })));
  const ladder = [['V1 · Thô nhẹ', 'bloody, walao, 唬爛 (tùy cách nói)', 'Hiểu sắc thái. Có thể đổi sang từ nhẹ hơn nếu không hợp cảnh.'], ['V2 · Tục rõ', 'wtf, shit, taking the piss, 卧槽, 幹 (cảm thán)', 'Nhận ra ai hoặc chuyện gì là đối tượng. Viết tắt không làm câu lịch sự hơn.'], ['V3 · Rất thô hoặc tấn công người', 'fuck off, wanker, cunt, CB/KNN, 傻逼, 衝三小', 'Chỉ học để hiểu. Khi nhập vai, hãy đáp vào tình huống, hỏi lại hoặc đặt giới hạn.']];
  const imp = h('input', { type: 'file', accept: '.jsonl,.json,.txt', multiple: true, class: 'hidden' });
  const log = h('div', { class: 'small stack' });
  imp.addEventListener('change', async () => {
    clear(log);
    for (const f of imp.files) {
      const r = await importJsonl(await f.text());
      log.append(h('div', {}, h('b', { text: f.name + ': ' }), `thêm ${r.added.lexicon} cụm, ${r.added.scenarios} cảnh, ${r.added.comparisons} so sánh${r.skipped ? `, bỏ qua ${r.skipped} trùng` : ''}${r.errors.length ? `, ${r.errors.length} lỗi` : ''}.`), ...r.errors.slice(0, 5).map((e) => h('div', { class: 'muted', text: e })));
    }
    imp.value = '';
  });
  root.append(backBar('Bài học văn hóa chat'),
    h('p', { class: 'muted', text: 'Năm thói quen giúp bạn nhắn như bạn bè thay vì như sách giáo khoa.' }),
    h('div', { class: 'stack' },
      lesson(1, 'Chọn hồ sơ, quan hệ và kênh', 'DM một người, nhóm chat và gọi thoại có áp lực khác nhau. Khi nói, đọc nguyên “right now” thay vì “rn”. Trong nhóm, thêm tên người bạn đáp hoặc nhắc rõ việc nào.'),
      lesson(2, 'Đọc tình huống và hai lượt đầu', 'Nối bằng mục đích giao tiếp: báo trễ kèm giờ tới, từ chối kèm đề xuất ngày khác, công nhận cảm xúc trước khi đưa lời khuyên.'),
      lesson(3, 'Chấm theo ý, giọng và mức thân', 'Một câu thân mật phổ thông vẫn đạt điểm tối đa dù không có slang địa phương. Không ai chấm bạn vì thiếu slang hay sai dấu chấm.'),
      lesson(4, 'Joke: ai hoặc chuyện gì là đối tượng?', 'Dễ đùa nhất: gọi lại chi tiết hai người vừa chia sẻ, phóng đại việc vô hại, tự trào. “My cat just joined my work call” mời nối chuyện; “Your coworkers must hate you” là phán xét người vừa kể. Lỡ đùa quá đà: nói cụ thể câu nào, nhận tác động, đổi cách nói (“My bad. I shouldn’t have joked about it”).'),
      lesson(5, 'Khi mơ hồ, hỏi lại cụ thể', '“Would you rather stick with the original plan?” hữu ích hơn việc gán người kia đang giận. Cùng một chữ, emoji hay khoảng chờ có thể đổi nghĩa theo người và chủ đề.')),
    h('h2', { style: { margin: '26px 0 12px' }, text: 'Thang nhãn cho chửi thề và joke' }),
    h('div', { class: 'stack' }, ladder.map(([a, b, c]) => h('div', { class: 'card' }, h('div', { class: 'row gap wrap' }, chip(a, a.startsWith('V1') ? 'warn' : 'bad'), h('code', { text: b })), h('p', { class: 'small muted', style: { margin: '8px 0 0' }, text: c })))),
    h('p', { class: 'small muted', text: 'Đây là nhãn thực hành của ứng dụng, không phải bảng xếp hạng mức thô tục giữa các quốc gia.' }),
    h('h2', { style: { margin: '26px 0 12px' }, text: 'Nhập thêm kiến thức' }),
    h('div', { class: 'card stack' }, h('p', { class: 'muted', style: { margin: 0 }, text: `Bạn có thể nhập thêm file .jsonl cùng cấu trúc (lexicon, scenarios, comparisons) để mở rộng kho. Kho gốc: ${MANIFEST.counts ? `${MANIFEST.counts.lexicon} cụm, ${MANIFEST.counts.scenarios} cảnh, ${MANIFEST.counts.comparisons} so sánh` : ''}. Bản ${MANIFEST.version}, trạng thái: ${MANIFEST.reviewStatus}.` }),
      h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => imp.click() }, icon('upload', 15), 'Nhập file JSONL'), imp, h('button', { class: 'btn', text: 'Xóa phần đã nhập thêm', onclick: async () => { await removeExtras(); toast('Đã xóa nội dung nhập thêm.'); } })), log),
    h('details', { class: 'card', style: { marginTop: '14px' } }, h('summary', { text: `Toàn bộ nguồn (${SRC.length})` }), h('div', { class: 'stack small', style: { marginTop: '10px' } }, SRC.map((s) => h('div', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.title }), h('span', { class: 'muted', text: ` · ${s.publisher}` }))))));
}
