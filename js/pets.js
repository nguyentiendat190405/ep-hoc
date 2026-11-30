// 10 thú cưng hiển thị + 1 thú cưng ẩn (chỉ nhận ở cấp tối đa). Tranh vẽ bằng SVG, không cần ảnh ngoài.
export const RARITY = {
  common: { label: 'Thường', color: '#B8743A', stars: 1, metal: 'Đồng' },
  uncommon: { label: 'Khá hiếm', color: '#AEB9C6', stars: 2, metal: 'Bạc' },
  rare: { label: 'Hiếm', color: '#F2B823', stars: 3, metal: 'Vàng' },
  epic: { label: 'Cực hiếm', color: '#6FD3FF', stars: 4, metal: 'Kim cương' },
  ultra: { label: 'Siêu hiếm', color: '#FF8FB1', stars: 5, metal: 'Cầu vồng' },
  cosmic: { label: 'Huyền thoại', color: '#B28DFF', stars: 7 },
};

export const PETS = [
  { id: 'dog', name: 'Cún Shiba', rarity: 'common', weight: 18, sound: 'Gâu gâu!', desc: 'Trung thành, thấy bạn học là vẫy đuôi tít mắt.', lines: ['Gâu! Học thêm một xíu nữa nha!', 'Tớ canh bài cho cậu đây.', 'Đi dạo sau khi học xong nhé?'] },
  { id: 'cat', name: 'Mèo xám', rarity: 'common', weight: 18, sound: 'Meo~', desc: 'Kiêu kỳ nhưng lén ngồi cạnh bàn học của bạn.', lines: ['Meo. Bài xong chưa, hoàng thượng đợi.', 'Tớ không nhắc đâu. Mà thôi, làm bài đi.', 'Cậu giỏi hơn cậu nghĩ đó.'] },
  { id: 'hamster', name: 'Hamster má phồng', rarity: 'common', weight: 14, sound: 'Chít chít!', desc: 'Nhét từ vựng đầy hai má để dành cho kỳ thi.', lines: ['Chít! Tớ trữ thêm từ mới đây.', 'Nhai từ vựng... nom nom.', 'Một thẻ nữa thôi, một thôi!'] },
  { id: 'owl', name: 'Cú mèo thông thái', rarity: 'common', weight: 12, sound: 'Hú hú!', desc: 'Thức khuya cùng bạn nhưng khuyên bạn đi ngủ đúng giờ.', lines: ['Hú! Ôn ngắt quãng mới nhớ lâu.', 'Ngủ đủ giấc cũng là học đấy.', 'Từ nào sai là từ đang thành thuộc.'] },
  { id: 'snake', name: 'Rắn lục tí hon', rarity: 'uncommon', weight: 10, sound: 'Xìiii~', desc: 'Không cắn ai cả. Chỉ cuộn tròn quanh chuỗi ngày học của bạn.', lines: ['Xìiii, giữ chuỗi nha cậu.', 'Chuỗi dài như tớ là đẹp nhất.', 'Bò từ từ nhưng chắc.'] },
  { id: 'fox', name: 'Cáo lửa', rarity: 'uncommon', weight: 8, sound: 'Kít kít!', desc: 'Lanh lợi, luôn tìm ra đường tắt (đúng, học đều).', lines: ['Mẹo của tớ: ôn trước khi quên.', 'Ê, câu này hay lắm, ghi lại đi.', 'Tinh ranh là biết học đúng cách.'] },
  { id: 'panda', name: 'Gấu trúc', rarity: 'rare', weight: 7, sound: 'Ục ục~', desc: 'Nhai tre, ngủ nhiều, nhưng học cực chăm khi bạn nhìn.', lines: ['Ục... xong bài tớ cho cậu ôm.', 'Tre ngon lắm. Từ mới cũng ngon.', 'Ngày mai tiếp, hôm nay đủ rồi.'] },
  { id: 'penguin', name: 'Cánh cụt quàng khăn', rarity: 'rare', weight: 6, sound: 'Cạc cạc!', desc: 'Lạnh vẫn đi đều từng bước, như điểm số của bạn.', lines: ['Cạc! Mỗi ngày một bước thôi.', 'Khăn đỏ này tớ dành cho người giữ chuỗi.', 'Trượt băng đến Lv tiếp theo nào!'] },
  { id: 'unicorn', name: 'Kỳ lân cầu vồng', rarity: 'epic', weight: 3.5, sound: 'Hí~ lấp lánh!', desc: 'Bờm bảy sắc. Nghe nói chỉ xuất hiện với người học đều.', lines: ['Hí! Phép màu là học mỗi ngày.', 'Lấp lánh, cậu đang tiến bộ đó.', 'Sừng của tớ sáng hơn khi cậu làm bài.'] },
  { id: 'dragon', name: 'Rồng Vàng', rarity: 'ultra', weight: 1.5, sound: 'Gầm gừ rực lửa!', desc: 'Huyền thoại. Ai gặp được rồng vàng sẽ thi đâu đậu đó.', lines: ['Gừ! Rồng vàng bảo hộ kỳ thi của cậu.', 'Lửa này chỉ đốt lười biếng thôi.', 'Cậu là người được rồng chọn.'] },
];
export const HIDDEN_PET = { id: 'cosmic', name: 'Phượng Hoàng Tinh Vân', rarity: 'cosmic', weight: 0, hidden: true, sound: 'Vút... lấp lánh vũ trụ!', desc: 'Chỉ một số ít người chạm tới cấp 200 mới gặp được. Mỗi chiếc lông là một vì sao đã được bạn học thuộc.', lines: ['Cậu đã đi đến tận cùng thiên hà.', 'Từ nay vũ trụ này là của cậu.', 'Cấp 200. Truyền thuyết vẫn đang học.'] };
export const ALL_PETS = [...PETS, HIDDEN_PET];
export const petById = (id) => ALL_PETS.find((p) => p.id === id);

let uidN = 0;
const eye = (x, y, r = 4.6) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#2B1A17"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.36}" fill="#fff"/></g>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.6" fill="#FF8FA0" opacity=".55"/>`;

const ART = {
  dog: () => `<path class="tail" d="M84 98C106 100 112 70 96 61" stroke="#E08A36" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M84 98C102 98 106 74 96 66" stroke="#FFF3DE" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>
<ellipse cx="60" cy="96" rx="25" ry="19" fill="#EC9A45"/><ellipse cx="60" cy="100" rx="14" ry="14" fill="#FFF3DE"/>
<ellipse cx="46" cy="111" rx="10" ry="6" fill="#FFF3DE"/><ellipse cx="74" cy="111" rx="10" ry="6" fill="#FFF3DE"/><path d="M43 112v-3M47 112v-3M71 112v-3M75 112v-3" stroke="#E4B78A" stroke-width="1.4" stroke-linecap="round"/>
<g class="head"><path d="M27 50C22 34 23 18 31 8c3-3 6-2 9 0l14 20z" fill="#D9792E"/><path d="M93 50C98 34 97 18 89 8c-3-3-6-2-9 0L66 28z" fill="#D9792E"/>
<path d="M33 40c-1-9 0-17 3-22l11 13z" fill="#FFD9B8"/><path d="M87 40c1-9 0-17-3-22L73 31z" fill="#FFD9B8"/>
<path d="M24 58C24 36 40 24 60 24s36 12 36 34c0 18-16 28-36 28S24 76 24 58z" fill="#EC9A45"/>
<path d="M60 46C50 40 34 50 32 64c0 10 12 18 28 18s28-8 28-18C86 50 70 40 60 46z" fill="#FFF3DE"/>
<ellipse cx="46" cy="42" rx="4.2" ry="3" fill="#FFF3DE"/><ellipse cx="74" cy="42" rx="4.2" ry="3" fill="#FFF3DE"/>
<g class="eye"><ellipse cx="46" cy="54" rx="5.4" ry="6.2" fill="#2B1A17"/><circle cx="48" cy="51.5" r="2.1" fill="#fff"/><circle cx="44.4" cy="56.6" r="1" fill="#fff"/></g><g class="eye"><ellipse cx="74" cy="54" rx="5.4" ry="6.2" fill="#2B1A17"/><circle cx="76" cy="51.5" r="2.1" fill="#fff"/><circle cx="72.4" cy="56.6" r="1" fill="#fff"/></g>
<path d="M55 63q5-4 10 0 0 5-5 6-5-1-5-6z" fill="#2B1A17"/><circle cx="58" cy="63" r="1.2" fill="#fff" opacity=".7"/>
<path d="M60 69v3M60 72q-5 5-10 1M60 72q5 5 10 1" stroke="#2B1A17" stroke-width="2" fill="none" stroke-linecap="round"/><path class="tongue" d="M56 74.5q4 10 8 0z" fill="#FF7E93"/>${blush(37, 64)}${blush(83, 64)}</g>`,
  cat: () => `<path class="tail" d="M82 102C112 104 120 72 100 62" stroke="#7F8CA8" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M104 70v0M98 82l8-2M104 94l7-5" stroke="#5E6B88" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="60" cy="96" rx="24" ry="19" fill="#94A1BC"/><ellipse cx="60" cy="101" rx="13" ry="13" fill="#EEF1F8"/><path d="M40 92v8M36 96v7M80 92v8M84 96v7" stroke="#7F8CA8" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="47" cy="111" rx="9.5" ry="6" fill="#EEF1F8"/><ellipse cx="73" cy="111" rx="9.5" ry="6" fill="#EEF1F8"/><path d="M44 113v-3M48 113v-3M70 113v-3M74 113v-3" stroke="#C7CEDF" stroke-width="1.4" stroke-linecap="round"/>
<g class="head"><path d="M28 50C24 32 25 18 29 11c2-3 5-3 8-1l18 17z" fill="#94A1BC"/><path d="M92 50c4-18 3-32-1-39-2-3-5-3-8-1L65 27z" fill="#94A1BC"/><path d="M33 40c-1-8 0-14 2-18l12 11z" fill="#FFB4C4"/><path d="M87 40c1-8 0-14-2-18L73 33z" fill="#FFB4C4"/>
<path d="M22 60c-2-4 0-8 4-9 0 0-2 10 2 15-3 0-5-2-6-6zM98 60c2-4 0-8-4-9 0 0 2 10-2 15 3 0 5-2 6-6z" fill="#94A1BC"/>
<ellipse cx="60" cy="56" rx="35" ry="28" fill="#94A1BC"/><path d="M60 29v10M50 31l2 8M70 31l-2 8" stroke="#6F7C98" stroke-width="3.2" stroke-linecap="round"/><path d="M26 54l8 1M26 61l8-1M94 54l-8 1M94 61l-8-1" stroke="#6F7C98" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="60" cy="67" rx="14" ry="9.5" fill="#EEF1F8"/>
<g class="eye"><ellipse cx="45" cy="55" rx="6.4" ry="7.2" fill="#2B1A17"/><circle cx="47.4" cy="52" r="2.5" fill="#fff"/><circle cx="43" cy="58.4" r="1.2" fill="#fff"/></g><g class="eye"><ellipse cx="75" cy="55" rx="6.4" ry="7.2" fill="#2B1A17"/><circle cx="77.4" cy="52" r="2.5" fill="#fff"/><circle cx="73" cy="58.4" r="1.2" fill="#fff"/></g>
<path d="M56.5 62.5h7l-3.5 4z" fill="#FF8FA0"/><path d="M60 66.5v2.5M60 69q-3.5 4-7.5 1M60 69q3.5 4 7.5 1" stroke="#2B1A17" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M30 66h-15M31 71l-14 5M90 66h15M89 71l14 5" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".95"/>${blush(37, 66)}${blush(83, 66)}</g>`,
  hamster: () => `<ellipse cx="60" cy="76" rx="42" ry="38" fill="#F0C98C"/><ellipse cx="60" cy="88" rx="30" ry="25" fill="#FFF4DE"/>
<circle cx="32" cy="42" r="12" fill="#E3A95E"/><circle cx="88" cy="42" r="12" fill="#E3A95E"/><circle cx="32" cy="42" r="6.5" fill="#FFB4C4"/><circle cx="88" cy="42" r="6.5" fill="#FFB4C4"/>
<path d="M30 70q8-22 30-22t30 22" fill="#E3A95E" opacity=".55"/>
<g class="head">${eye(45, 66, 5)}${eye(75, 66, 5)}<ellipse cx="60" cy="75" rx="4.5" ry="3.3" fill="#E58A8A"/><path d="M60 78v3M54 82q6 5 12 0" stroke="#2B1A17" stroke-width="2.2" fill="none" stroke-linecap="round"/>${blush(34, 78)}${blush(86, 78)}</g>
<ellipse cx="47" cy="102" rx="9" ry="6" fill="#E3A95E"/><ellipse cx="73" cy="102" rx="9" ry="6" fill="#E3A95E"/><ellipse cx="60" cy="98" rx="7" ry="4.5" fill="#6B8F3C"/>`,
  owl: () => `<ellipse cx="60" cy="68" rx="38" ry="42" fill="#A27A53"/><ellipse cx="60" cy="82" rx="25" ry="26" fill="#EBD3AE"/>
<path d="M30 30 40 46 52 36zM90 30 80 46 68 36z" fill="#7F5B38"/>
<g class="wing"><path d="M24 66q-12 20 8 38 4-24 2-38z" fill="#7F5B38"/><path d="M96 66q12 20-8 38-4-24-2-38z" fill="#7F5B38"/></g>
<circle cx="46" cy="54" r="15" fill="#fff"/><circle cx="74" cy="54" r="15" fill="#fff"/><circle cx="46" cy="54" r="15" fill="none" stroke="#7F5B38" stroke-width="3"/><circle cx="74" cy="54" r="15" fill="none" stroke="#7F5B38" stroke-width="3"/>
<g class="head">${eye(46, 55, 7)}${eye(74, 55, 7)}</g><path d="M54 62h12l-6 11z" fill="#F29A2E"/>
<path d="M48 84q4 4 8 0M60 90q4 4 8 0M48 96q4 4 8 0M64 98q4 4 8 0" stroke="#C9A877" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M46 108v6M52 108v6M68 108v6M74 108v6" stroke="#F29A2E" stroke-width="4" stroke-linecap="round"/>`,
  snake: () => `<path class="body-s" d="M28 104C6 104 8 82 38 82H82C112 82 110 60 80 60H46C22 60 26 38 52 38" fill="none" stroke="#3FA85E" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M28 104C6 104 8 82 38 82H82C112 82 110 60 80 60H46C22 60 26 38 52 38" fill="none" stroke="#9BE0A8" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 14" opacity=".9"/>
<g class="head"><ellipse cx="66" cy="32" rx="22" ry="19" fill="#3FA85E"/><ellipse cx="66" cy="38" rx="14" ry="9" fill="#C9F0D0"/>${eye(57, 28, 4.8)}${eye(75, 28, 4.8)}<path d="M62 41q4 3 8 0" stroke="#2B1A17" stroke-width="2" fill="none" stroke-linecap="round"/><path class="tongue" d="M66 48v9m0 0-4 4m4-4 4 4" stroke="#E8344E" stroke-width="2.4" fill="none" stroke-linecap="round"/>${blush(50, 36)}${blush(82, 36)}</g>`,
  fox: () => `<path class="tail" d="M88 92q36-6 22-46-16 14-30 30z" fill="#F2762E"/><path d="M104 56q8 8 4 20-10 4-18 2z" fill="#fff"/>
<ellipse cx="58" cy="90" rx="26" ry="22" fill="#F2762E"/><ellipse cx="58" cy="96" rx="14" ry="12" fill="#FFF1E0"/><ellipse cx="44" cy="110" rx="9" ry="5" fill="#4A2A1C"/><ellipse cx="70" cy="110" rx="9" ry="5" fill="#4A2A1C"/>
<g class="head"><path d="M28 44 26 8 52 28z" fill="#F2762E"/><path d="M88 44 90 8 64 28z" fill="#F2762E"/><path d="M30 34 29 14 43 27z" fill="#4A2A1C"/><path d="M86 34 87 14 73 27z" fill="#4A2A1C"/>
<path d="M26 54Q58 20 90 54Q96 70 58 78 20 70 26 54z" fill="#F2762E"/><path d="M26 56Q40 74 58 74 76 74 90 56 78 78 58 80 38 78 26 56z" fill="#FFF1E0"/><path d="M58 78 34 64Q58 82 82 64z" fill="#FFF1E0"/>
${eye(45, 54)}${eye(71, 54)}<ellipse cx="58" cy="66" rx="4.5" ry="3.4" fill="#2B1A17"/>${blush(36, 64)}${blush(80, 64)}</g>`,
  panda: () => `<ellipse cx="60" cy="92" rx="31" ry="25" fill="#fff" stroke="#E4E4E4" stroke-width="1.5"/>
<ellipse cx="36" cy="108" rx="12" ry="8.5" fill="#2B2B33"/><ellipse cx="84" cy="108" rx="12" ry="8.5" fill="#2B2B33"/><ellipse cx="36" cy="110" rx="5" ry="3.4" fill="#4A4A55"/><ellipse cx="84" cy="110" rx="5" ry="3.4" fill="#4A4A55"/>
<path d="M97 112L102 54" stroke="#6BBF7A" stroke-width="7" stroke-linecap="round"/><path d="M96 96h8M98 78h8" stroke="#4E9D5E" stroke-width="2" stroke-linecap="round"/><path d="M102 56q12-4 14-14-12 2-14 14zM101 66q-12-2-16-12 12 0 16 12z" fill="#8DD59B"/>
<ellipse cx="30" cy="86" rx="11" ry="17" fill="#2B2B33" transform="rotate(14 30 86)"/><ellipse cx="88" cy="82" rx="11" ry="15" fill="#2B2B33" transform="rotate(-24 88 82)"/>
<g class="head"><circle cx="31" cy="26" r="13" fill="#2B2B33"/><circle cx="89" cy="26" r="13" fill="#2B2B33"/><circle cx="31" cy="26" r="6" fill="#4A4A55"/><circle cx="89" cy="26" r="6" fill="#4A4A55"/>
<ellipse cx="60" cy="50" rx="35" ry="31" fill="#fff" stroke="#E4E4E4" stroke-width="1.5"/>
<ellipse cx="43" cy="50" rx="9.5" ry="12" fill="#2B2B33" transform="rotate(22 43 50)"/><ellipse cx="77" cy="50" rx="9.5" ry="12" fill="#2B2B33" transform="rotate(-22 77 50)"/>
<g class="eye"><circle cx="44" cy="49" r="4.6" fill="#fff"/><circle cx="44.6" cy="49.6" r="3.2" fill="#2B1A17"/><circle cx="45.6" cy="48.4" r="1.2" fill="#fff"/></g><g class="eye"><circle cx="76" cy="49" r="4.6" fill="#fff"/><circle cx="75.4" cy="49.6" r="3.2" fill="#2B1A17"/><circle cx="76.4" cy="48.4" r="1.2" fill="#fff"/></g>
<path d="M54.5 60q5.5-3.5 11 0 -1 5.5-5.5 5.5t-5.5-5.5z" fill="#2B2B33"/><circle cx="58" cy="61" r="1.1" fill="#fff" opacity=".6"/><path d="M60 66v3M60 69q-4 4-8 1M60 69q4 4 8 1" stroke="#2B2B33" stroke-width="2" fill="none" stroke-linecap="round"/>${blush(36, 64)}${blush(84, 64)}</g>`,
  penguin: () => `<ellipse cx="60" cy="72" rx="34" ry="42" fill="#2D4A6E"/><ellipse cx="60" cy="80" rx="23" ry="32" fill="#F4F7FB"/>
<g class="wing"><ellipse cx="26" cy="76" rx="8" ry="20" fill="#24405F" transform="rotate(12 26 76)"/><ellipse cx="94" cy="76" rx="8" ry="20" fill="#24405F" transform="rotate(-12 94 76)"/></g>
<ellipse cx="46" cy="112" rx="11" ry="5" fill="#F29A2E"/><ellipse cx="74" cy="112" rx="11" ry="5" fill="#F29A2E"/>
<g class="head"><circle cx="45" cy="46" r="10" fill="#fff"/><circle cx="75" cy="46" r="10" fill="#fff"/>${eye(46, 47, 4.4)}${eye(74, 47, 4.4)}<path d="M52 54h16l-8 10z" fill="#F29A2E"/>${blush(37, 56)}${blush(83, 56)}</g>
<path d="M32 62q28 12 56 0v9q-28 12-56 0z" fill="#E5483D"/><path d="M76 68l6 22-9-1z" fill="#C83428"/>`,
  unicorn: (u) => `<defs><linearGradient id="mn${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8FB1"/><stop offset=".35" stop-color="#FFD23F"/><stop offset=".65" stop-color="#6EE7B7"/><stop offset="1" stop-color="#7C9CFF"/></linearGradient></defs>
<path class="tail" d="M88 92q30 4 22 28-4-14-26-16z" fill="url(#mn${u})"/>
<ellipse cx="58" cy="90" rx="28" ry="22" fill="#FDF7FF"/><rect x="38" y="100" width="9" height="14" rx="4" fill="#FDF7FF"/><rect x="66" y="100" width="9" height="14" rx="4" fill="#FDF7FF"/><rect x="38" y="110" width="9" height="5" rx="2" fill="#E3B8F0"/><rect x="66" y="110" width="9" height="5" rx="2" fill="#E3B8F0"/>
<g class="head"><path d="M32 30q-14 14-8 34 6-10 14-14zM40 22q-16 10-14 30 8-8 16-10z" fill="url(#mn${u})"/><path d="M52 26 60 2 66 26z" fill="#FFD23F"/><path d="M55 20l9 0M54 14l10 0" stroke="#E0A31B" stroke-width="1.4"/>
<ellipse cx="62" cy="52" rx="29" ry="27" fill="#FDF7FF"/><path d="M42 30 44 16 54 28zM70 28 78 16 80 32z" fill="#FDF7FF"/><path d="M45 24 46 20 50 26z" fill="#FFB4D0"/>
<ellipse cx="62" cy="66" rx="17" ry="11" fill="#F6E2FA"/>${eye(50, 52, 4.8)}${eye(75, 52, 4.8)}<circle cx="57" cy="66" r="1.8" fill="#C97CA4"/><circle cx="68" cy="66" r="1.8" fill="#C97CA4"/><path d="M57 72q5 4 10 0" stroke="#C97CA4" stroke-width="2" fill="none" stroke-linecap="round"/>${blush(42, 62)}${blush(82, 62)}</g>
<path class="spark" d="M100 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM14 90l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#FFD23F"/>`,
  dragon: (u) => `<defs><linearGradient id="gd${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#F0A81C"/></linearGradient></defs>
<path class="tail" d="M90 94q28 6 24-22-8 8-22 8z" fill="#F0A81C"/><path d="M104 74l8-8-1 12z" fill="#E5483D"/>
<g class="wing"><path d="M36 74C22 64 8 46 3 22c14 4 22 12 28 24-1-12 1-22 6-30 6 12 10 28 9 50z" fill="#F7B93A" stroke="#D88C10" stroke-width="2" stroke-linejoin="round"/><path d="M36 70 12 34M37 66 30 38" stroke="#D88C10" stroke-width="1.6" stroke-linecap="round"/>
<g transform="translate(120 0) scale(-1 1)"><path d="M36 74C22 64 8 46 3 22c14 4 22 12 28 24-1-12 1-22 6-30 6 12 10 28 9 50z" fill="#F7B93A" stroke="#D88C10" stroke-width="2" stroke-linejoin="round"/><path d="M36 70 12 34M37 66 30 38" stroke="#D88C10" stroke-width="1.6" stroke-linecap="round"/></g></g>
<ellipse cx="60" cy="88" rx="30" ry="25" fill="url(#gd${u})"/><ellipse cx="60" cy="94" rx="18" ry="16" fill="#FFF3C4"/><path d="M52 84h16M50 92h20M52 100h16" stroke="#F0C45A" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="44" cy="110" rx="10" ry="5.5" fill="#F0A81C"/><ellipse cx="76" cy="110" rx="10" ry="5.5" fill="#F0A81C"/>
<path d="M44 66l-3-12 8 8zM60 62v-14l5 12zM76 66l3-12-8 8z" fill="#E5483D"/>
<g class="head"><path d="M36 30Q22 22 24 4Q40 8 48 24z" fill="#FFF3C4" stroke="#D88C10" stroke-width="1.8" stroke-linejoin="round"/><path d="M84 30Q98 22 96 4Q80 8 72 24z" fill="#FFF3C4" stroke="#D88C10" stroke-width="1.8" stroke-linejoin="round"/><circle cx="60" cy="50" r="30" fill="url(#gd${u})"/>
<ellipse cx="60" cy="62" rx="20" ry="14" fill="#FFF3C4"/><circle cx="53" cy="62" r="2.2" fill="#B9770E"/><circle cx="67" cy="62" r="2.2" fill="#B9770E"/><path d="M52 68q8 6 16 0" stroke="#B9770E" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<path d="M32 56q-12-2-16 6M88 56q12-2 16 6" stroke="#F0A81C" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M40 40q5-6 10-2M70 38q5-4 10 2" stroke="#B9770E" stroke-width="2.4" fill="none" stroke-linecap="round"/>
${eye(47, 49, 5)}${eye(73, 49, 5)}${blush(38, 60)}${blush(82, 60)}</g>
<path class="spark" d="M14 20l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM104 96l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#FFF"/>`,
  cosmic: (u) => `<defs><radialGradient id="cg${u}" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#8B5CFF" stop-opacity=".55"/><stop offset="1" stop-color="#1B1055" stop-opacity="0"/></radialGradient>
<linearGradient id="cf${u}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF3D81"/><stop offset=".55" stop-color="#FF9F43"/><stop offset="1" stop-color="#FFE27A"/></linearGradient>
<linearGradient id="cb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B3FD6"/><stop offset="1" stop-color="#241466"/></linearGradient>
<path id="fe${u}" d="M0 0C-7-8-8-28 0-46 8-28 7-8 0 0z"/></defs>
<circle cx="60" cy="62" r="58" fill="url(#cg${u})"/><g transform="translate(60 60) scale(.84) translate(-60 -62)">
<g class="orbit"><ellipse cx="60" cy="66" rx="56" ry="14" fill="none" stroke="#B9A0FF" stroke-width="1.2" stroke-dasharray="2 5" opacity=".85"/><circle cx="116" cy="66" r="3.2" fill="#FFE27A"/></g>
<g class="tail"><g transform="translate(60 88)"><use href="#fe${u}" transform="rotate(205) scale(1.05)" fill="#FF3D81"/><use href="#fe${u}" transform="rotate(155) scale(1.05)" fill="#FF3D81"/><use href="#fe${u}" transform="rotate(180) scale(1.25)" fill="url(#cf${u})"/><use href="#fe${u}" transform="rotate(180) scale(.8)" fill="#FFE27A" opacity=".85"/><circle cx="0" cy="43" r="3" fill="#fff"/></g></g>
<g class="wing"><g transform="translate(46 66)"><use href="#fe${u}" transform="rotate(-128) scale(.85)" fill="#FF3D81"/><use href="#fe${u}" transform="rotate(-106) scale(1)" fill="#FF6B6B"/><use href="#fe${u}" transform="rotate(-84) scale(1.08)" fill="#FF9F43"/><use href="#fe${u}" transform="rotate(-62) scale(1)" fill="#FFB84D"/><use href="#fe${u}" transform="rotate(-40) scale(.85)" fill="#FFD36B"/>
<use href="#fe${u}" transform="rotate(-84) scale(.62)" fill="#FFE27A"/><use href="#fe${u}" transform="rotate(-106) scale(.55)" fill="#FFC6A0"/><use href="#fe${u}" transform="rotate(-62) scale(.55)" fill="#FFF1A8"/></g>
<g transform="translate(74 66)"><use href="#fe${u}" transform="rotate(128) scale(.85)" fill="#FF3D81"/><use href="#fe${u}" transform="rotate(106) scale(1)" fill="#FF6B6B"/><use href="#fe${u}" transform="rotate(84) scale(1.08)" fill="#FF9F43"/><use href="#fe${u}" transform="rotate(62) scale(1)" fill="#FFB84D"/><use href="#fe${u}" transform="rotate(40) scale(.85)" fill="#FFD36B"/>
<use href="#fe${u}" transform="rotate(84) scale(.62)" fill="#FFE27A"/><use href="#fe${u}" transform="rotate(106) scale(.55)" fill="#FFC6A0"/><use href="#fe${u}" transform="rotate(62) scale(.55)" fill="#FFF1A8"/></g></g>
<ellipse cx="60" cy="74" rx="22" ry="27" fill="url(#cb${u})"/><ellipse cx="60" cy="80" rx="12" ry="17" fill="#8B6BFF" opacity=".45"/><g fill="#fff"><circle cx="52" cy="78" r="1.3"/><circle cx="67" cy="72" r="1"/><circle cx="60" cy="90" r="1.2"/><circle cx="68" cy="84" r="1.1"/><circle cx="51" cy="68" r="1"/></g><path d="M52 78 60 90 68 84 67 72z" fill="none" stroke="#C8B4FF" stroke-width=".8" opacity=".9"/>
<g class="head"><path d="M60 6 56 22h8zM48 12 52 26 43 22zM72 12 68 26 77 22z" fill="url(#cf${u})"/><circle cx="60" cy="40" r="21" fill="#4B2FC0"/><circle cx="60" cy="40" r="21" fill="none" stroke="#FFE27A" stroke-width="1.5" opacity=".7"/>
<path d="M55 49h10l-5 9z" fill="#FFC93C"/>
<g class="eye"><ellipse cx="50" cy="39" rx="5.4" ry="6.4" fill="#fff"/><circle cx="50.8" cy="39.6" r="3.8" fill="#1B1055"/><circle cx="52.2" cy="37.4" r="1.4" fill="#fff"/></g><g class="eye"><ellipse cx="70" cy="39" rx="5.4" ry="6.4" fill="#fff"/><circle cx="69.2" cy="39.6" r="3.8" fill="#1B1055"/><circle cx="70.6" cy="37.4" r="1.4" fill="#fff"/></g>${blush(42, 48)}${blush(78, 48)}</g>
</g><path class="spark" d="M10 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM106 10l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6zM104 104l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z" fill="#FFE27A"/>`,
};

export function petSvg(id, { size = 120, cls = '' } = {}) {
  const f = ART[id];
  if (!f) return '';
  const u = ++uidN;
  return `<svg class="pet-svg pet-${id} ${cls}" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${(petById(id) || {}).name || id}">${f(u)}</svg>`;
}
export const silhouette = (id, size = 120) => petSvg(id, { size, cls: 'sil' });
