// Phiên nhanh 3 phút và ngoại lệ cuộc gọi/việc thật.
import { h, clear, chip, toast, noPaste } from '../ui.js';
import { state } from '../store.js';
import { review } from './review.js';
import { reflex10 } from './games.js';
import { dueIds } from '../srs.js';
import { grantQuickPass, quickLeft, startCall, finishCall, callsLeft } from '../actions.js';
import { pageHead, finishScreen } from './common.js';
import { wordCount } from '../text.js';

export async function quickScreen(root) {
  root.append(pageHead('Phiên nhanh', '3 phút để mở khóa tạm'));
  const host = h('div'); root.append(host);
  if (quickLeft() <= 0) { host.append(h('div', { class: 'card stack' }, h('p', { text: 'Hôm nay bạn đã dùng hết 2 lượt phiên nhanh.' }), h('a', { class: 'btn accent', href: '#/session', text: 'Làm phiên nhiệm vụ' }))); return; }
  await new Promise((res) => host.append(h('div', { class: 'card hero stack' }, h('p', { text: `Ôn nhanh vài thẻ (hoặc 1 game 10 giây). Xong sẽ mở khóa ${state().settings.miniPassMinutes || 10} phút. Phiên nhanh không thay cho nhiệm vụ trong ngày.` }), h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Làm ngay', onclick: res })))));
  clear(host);
  if (dueIds(['v', 'c']).length >= 3) await review(host, { limit: 6, embedded: true, title: 'Phiên nhanh' });
  else await reflex10(host, { embedded: true });
  if (!root.isConnected) return;
  const mins = await grantQuickPass();
  await finishScreen(host, { title: mins ? `Đã mở khóa ${mins} phút` : 'Xong', lines: ['Dùng thời gian này cho việc cần thiết rồi quay lại nhiệm vụ.'] });
  if (root.isConnected) location.hash = '#/home';
}

export async function callScreen(root) {
  const st = state(), lk = st.lock;
  root.append(pageHead('Ngoại lệ', 'Cuộc gọi / việc thật'));
  const host = h('div'); root.append(host);
  if (lk.callPending && Date.now() >= lk.callUntil) {
    const inp = noPaste(h('input', { class: 'input', placeholder: 'Câu/cụm từ tiếng Anh bạn bí lúc gọi (có thể bỏ trống)' }));
    host.append(h('div', { class: 'card stack' }, h('h3', { text: 'Cuộc gọi xong rồi?' }), h('p', { class: 'muted', text: `Việc: ${lk.callTask}. Ghi lại 1 chỗ bạn bí để lần sau nói được.` }), inp,
      h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Lưu và đóng', onclick: async () => { await finishCall(inp.value); toast('Đã lưu vào Sổ tay'); location.hash = '#/home'; } }))));
    return;
  }
  if (lk.callPending) { host.append(h('div', { class: 'card stack' }, h('p', { text: `Đang mở ${lk.callDomain} đến ${new Date(lk.callUntil).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.` }), h('button', { class: 'btn', text: 'Kết thúc sớm', onclick: async () => { await finishCall(''); location.hash = '#/home'; } }))); return; }
  if (callsLeft() <= 0) { host.append(h('div', { class: 'card', text: 'Hôm nay đã dùng hết 2 lượt ngoại lệ.' })); return; }
  const sel = h('select', { class: 'input' }, st.settings.enforce.blocklist.map((d) => h('option', { value: d, text: d })));
  const why = noPaste(h('input', { class: 'input', placeholder: 'Bạn cần làm gì? (vd: gọi hẹn lịch phỏng vấn với anh A)' }));
  const dur = h('select', { class: 'input' }, [10, 20, 30].map((m) => h('option', { value: m, text: `${m} phút` })));
  const go = h('button', { class: 'btn accent', text: 'Mở trang này', onclick: async () => {
    if (wordCount(why.value) < 4) { toast('Hãy ghi rõ việc cần làm (≥ 4 từ).', 'bad'); return; }
    if (await startCall(sel.value, why.value.trim(), Number(dur.value))) { chrome.tabs.create({ url: `https://${sel.value}` }); location.hash = '#/home'; }
  } });
  host.append(h('div', { class: 'card stack' }, h('p', { class: 'muted', text: 'Chỉ dành cho việc thật (gọi, nhắn việc quan trọng). Chỉ mở đúng 1 trang, tối đa 30 phút, 2 lần/ngày. Lướt giải trí không thuộc diện này.' }), h('label', { text: 'Trang cần mở' }), sel, h('label', { text: 'Mục đích' }), why, h('label', { text: 'Trong bao lâu' }), dur, h('div', { class: 'row end' }, go)));
}
