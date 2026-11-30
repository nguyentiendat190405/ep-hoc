// Thẻ thú cưng (khung theo độ hiếm) và màn hình lộ thẻ khi xé túi.
import { h, icon } from './ui.js';
import { RARITY, petById, petSvg } from './pets.js';
import { heartsOf } from './rewards.js';
import { state } from './store.js';

export function stars(n) {
  const w = h('span', { class: 'pc-stars' });
  for (let i = 0; i < n; i++) w.append(icon('star', 13));
  return w;
}
export function petCardEl(pet, { count = 1, size = 150, mini = false, locked = false } = {}) {
  if (typeof pet === 'string') pet = petById(pet);
  const R = RARITY[pet.rarity];
  const art = h('div', { class: 'pc-art' });
  art.innerHTML = petSvg(pet.id, { size, cls: locked ? 'sil' : '' });
  const card = h('div', { class: `pcard r-${pet.rarity}${mini ? ' mini' : ''}${locked ? ' locked' : ''}`, style: { '--rc': R.color } },
    h('div', { class: 'pc-foil' }),
    pet.rarity === 'cosmic' ? h('div', { class: 'pc-stars-bg' }) : null,
    h('div', { class: 'pc-top' }, h('span', { class: 'pc-rar', text: locked ? '???' : R.label }, !locked && !mini && R.metal ? h('span', { class: 'pc-metal', text: R.metal }) : null), locked ? null : stars(Math.min(R.stars, 5))),
    art,
    h('div', { class: 'pc-name', text: locked ? 'Chưa mở khóa' : (state().rewards.petNames[pet.id] || pet.name) }),
    mini || locked ? null : h('div', { class: 'pc-desc', text: pet.desc }),
    locked || mini ? null : h('div', { class: 'pc-bond' }, ...Array.from({ length: 5 }, (_, i) => h('span', { class: 'bh' + (i < heartsOf(pet.id, count) ? ' on' : '') }, icon('heart', 13))), h('span', { class: 'small', text: ` ×${count}` })),
    pet.rarity === 'cosmic' && !locked ? h('div', { class: 'pc-ribbon', text: '7+ VIP PRO ULTRA MAX' }) : null);
  return card;
}

// Lớp phủ toàn màn hình: thẻ lật ra. Trả về promise khi người dùng đóng.
export function revealOverlay(pet, { title = '', sub = '', fx, count } = {}) {
  return new Promise((resolve) => {
    const card = petCardEl(pet, { count: count || Math.max(1, state().rewards.pets[pet.id] || 1), size: 190 });
    const bg = h('div', { class: 'reveal-bg' });
    const close = () => { bg.classList.add('out'); setTimeout(() => { bg.remove(); resolve(); }, 220); };
    bg.append(h('div', { class: 'reveal-box' },
      title ? h('div', { class: 'reveal-title', text: title }) : null,
      h('div', { class: 'flip' }, h('div', { class: 'flip-in' }, card)),
      h('div', { class: 'reveal-sound', text: pet.sound }), sub ? h('div', { class: 'muted small', text: sub }) : null,
      h('button', { class: 'btn accent big', text: 'Tuyệt vời', onclick: close })));
    document.body.append(bg);
    if (fx) fx();
  });
}
