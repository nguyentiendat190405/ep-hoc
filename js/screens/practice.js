// Trung tâm luyện tập: gom mọi hoạt động luyện kỹ năng vào một chỗ.
import { h, icon } from '../ui.js';
import { pageHead } from './common.js';
import { dueIds } from '../srs.js';

const GROUPS = [
  ['Tiếng Anh', 'var(--c-en)', [
    ['book', 'Học từ mới', 'Chọn nghĩa, gõ lại câu, tự đặt câu: chấm ngay từng chặng', '#/learn'],
    ['sparkle', 'Học thêm 10 từ', 'Học vượt chỉ tiêu hôm nay khi bạn còn hứng', '#/learn/more'],
    ['layers', 'Ôn thẻ', 'Lặp lại ngắt quãng các từ đã học', '#/review'],
    ['mic', 'Speaking', 'Ghi âm theo dạng đề TOEIC', '#/speaking'],
    ['pen', 'Writing', 'Câu, email, bài luận có bấm giờ', '#/writing'],
    ['ear', 'Nghe và ngữ pháp', 'Part 2 và Part 5', '#/listening']]],
  ['Chat như bạn bè', 'var(--c-chat)', [['chat', 'Chat bạn bè', 'Mỹ, Anh, Úc, Singapore, Trung Quốc, Đài Loan: nhắn tin, slang, joke', '#/chat'], ['flame', 'Joke và chửi thề', 'Hiểu để khỏi bị bất ngờ, có nhãn mức độ', '#/chat/lex/joke']]],
  ['Tư duy và giao tiếp', 'var(--c-ct)', [
    ['brain', 'Phản biện', 'Thợ săn ngụy biện, PREP, vấn đáp 60 giây', '#/ct'],
    ['heart', 'EQ giao tiếp', 'Giữ câu chuyện không bị cụt', '#/eq']]],
  ['Tiếng Trung', 'var(--c-zh)', [['hanzi', 'Tiếng Trung nền tảng', 'Chữ, pinyin, thanh điệu', '#/zh']]],
  ['Giải lao có ích', 'var(--accent)', [['gamepad', 'Mini game', 'Phản xạ, đua 60 giây, điền từ, xếp câu', '#/games']]],
];
export async function practiceScreen(root) {
  const due = dueIds(['v', 'c']).length;
  root.append(pageHead('Luyện tập', 'Chọn một kỹ năng để rèn'), due ? h('div', { class: 'card row between', style: { marginBottom: '20px' } }, h('div', {}, h('strong', { text: `${due} thẻ đang chờ ôn` }), h('div', { class: 'small muted', text: 'Ôn trước, học mới sau cho nhớ lâu.' })), h('a', { class: 'btn accent', href: '#/review', text: 'Ôn ngay' })) : null);
  for (const [title, tint, tiles] of GROUPS) {
    root.append(h('h2', { style: { margin: '26px 0 12px' }, text: title }),
      h('div', { class: 'grid g3', style: { '--tab': tint } }, tiles.map(([ic, t, s, href]) => h('a', { class: 'tile-link', href, style: { '--tab': tint } }, h('div', { class: 't-ico' }, icon(ic, 22)), h('strong', { text: t }), h('span', { class: 's', text: s })))));
  }
}
