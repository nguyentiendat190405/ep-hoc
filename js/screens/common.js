import { h, clear, icon, chip } from '../ui.js';
import { speak, ttsAvailable } from '../media.js';

// Màn tổng kết cuối mỗi hoạt động. Trả về Promise khi bấm tiếp tục.
export function finishScreen(root, { title, lines = [], label, embedded = false, extra = null }) {
  return new Promise((resolve) => {
    clear(root);
    root.append(h('div', { class: 'card hero' },
      h('div', { class: 'eyebrow', text: 'Xong' }), h('h2', { text: title }),
      h('div', { class: 'stack' }, lines.map((l) => h('p', { text: l }))), extra,
      h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: label || (embedded ? 'Tiếp tục' : 'Về trang chủ'), onclick: () => resolve(true) }))));
  });
}

export function speakBtn(text, lang = 'en-US', cls = '') {
  if (!ttsAvailable(lang)) return null;
  return h('button', { class: 'btn sm ' + cls, title: 'Nghe', onclick: (e) => { e.stopPropagation(); speak(text, lang); } }, icon('speaker', 15));
}

export function pageHead(eyebrow, title, right) {
  return h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'eyebrow', text: eyebrow }), h('h1', { text: title })), right || null);
}

// Chạy khi root còn gắn trong DOM.
export const alive = (root) => root.isConnected;

export function emptyCard(msg) {
  return h('div', { class: 'card' }, h('p', { class: 'muted', text: msg }));
}
export { chip };
