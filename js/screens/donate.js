import { h } from '../ui.js';
import { pageHead } from './common.js';
import { REPO_URL, DONATE } from '../config.js';

export async function donateScreen(root) {
  root.append(pageHead('Cảm ơn bạn đã dùng Ép Học', 'Gửi cafe cho tác giả ☕'),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card stack hero' },
        h('h3', { text: 'Ép Học miễn phí, và sẽ luôn như vậy' }),
        h('p', { text: 'Extension này được làm ra để giúp những người dễ chán như mình học tới nơi tới chốn. Nếu nó giúp bạn học được nhiều hơn, bạn có thể mời tác giả một ly cafe để mình có thêm động lực cập nhật nội dung và tính năng.' }),
        h('p', { class: 'muted', text: 'Hoàn toàn tự nguyện. Không donate cũng không mất gì, mọi tính năng vẫn dùng đầy đủ.' }),
        h('p', { text: 'Chúc mọi người học tốt, dùng app vui vẻ và đạt mục tiêu của mình! 🎯' }),
        h('div', { class: 'row gap' },
          REPO_URL
            ? h('a', { class: 'btn accent', href: REPO_URL, target: '_blank', rel: 'noopener', text: '⭐ Cho repo 1 sao trên GitHub' })
            : h('span', { class: 'muted small', text: '⭐ Rảnh thì ghé GitHub của dự án và cho repo 1 sao nhé (liên kết sẽ được cập nhật sau).' }))),
      h('div', { class: 'card stack', style: { textAlign: 'center', alignItems: 'center' } },
        h('img', { src: DONATE.qr, alt: 'Mã QR donate MoMo', style: { display: 'block', width: '100%', maxWidth: '300px', margin: '0 auto', borderRadius: '14px' } }),
        h('strong', { text: DONATE.name }), h('div', { class: 'mono muted', text: DONATE.account }), h('div', { class: 'small muted', text: 'Quét bằng MoMo hoặc app ngân hàng bất kỳ (VietQR)' }))));
}
