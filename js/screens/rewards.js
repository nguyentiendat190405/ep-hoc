// Phần thưởng: xé túi mù, bộ sưu tập thú cưng, bất ngờ đã mở, cài đặt thú cưng.
import { h, clear, icon, toast, progress, modal } from '../ui.js';
import { state, save } from '../store.js';
import { levelProgress, titleFor, MAX_LEVEL, bus } from '../core.js';
import { PETS, HIDDEN_PET, RARITY, petById, petSvg } from '../pets.js';
import { PITY, PET_RATE, EGG_RATE, MILESTONE_LEVELS, rollOnce, setActive, renamePet, syncRolls, ownedCount, petName, devSetLevel, newSim, rollDemo, getMood, getTreats, heartsOf, affOf, AFF_STEPS } from '../rewards.js';
import { EGGS, playEgg, fireworks, confetti, kiss, heartsRain, banner } from '../fx.js';
import { petCardEl, revealOverlay } from '../petcard.js';
import { refreshPet, setPreviewPet } from '../companion.js';
import * as CR from '../critter.js';
import { sfx } from '../media.js';
import { pageHead } from './common.js';

const BAG = `<svg viewBox="0 0 200 220" width="100%" height="100%" aria-hidden="true">
<defs><linearGradient id="bgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9483E"/><stop offset="1" stop-color="#8C241E"/></linearGradient><radialGradient id="bgB" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6D6"/><stop offset="1" stop-color="#FFC93C" stop-opacity="0"/></radialGradient></defs>
<circle class="burst" cx="100" cy="90" r="90" fill="url(#bgB)"/>
<g class="bag-body"><path d="M44 82h112l14 112q2 18-16 18H46q-18 0-16-18z" fill="url(#bgA)"/><path d="M44 82h112" stroke="#6B1A15" stroke-width="3"/>
<path d="M62 110c0 40 0 60 8 92M138 110c0 40 0 60-8 92" stroke="#fff" stroke-opacity=".12" stroke-width="10" stroke-linecap="round" fill="none"/>
<circle cx="100" cy="148" r="30" fill="#FCF2DD"/><text x="100" y="161" text-anchor="middle" font-family="Inter,system-ui" font-weight="800" font-size="42" fill="#A22E27">?</text>
<path d="M150 118l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM42 176l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFC93C"/></g>
<g class="bag-top"><path d="M44 82 36 52l20 10 14-18 14 18 16-22 16 22 14-18 14 18 20-10-8 30z" fill="#E5584C"/><path d="M44 82 36 52l20 10 14-18 14 18 16-22 16 22 14-18 14 18 20-10-8 30z" fill="none" stroke="#6B1A15" stroke-width="3" stroke-linejoin="round"/>
<path d="M82 54c0-14 36-14 36 0" fill="none" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/></g></svg>`;
const CLOUD = `<svg viewBox="0 0 160 120" width="150" height="112" aria-hidden="true"><path d="M40 92a26 26 0 0 1 4-52 34 34 0 0 1 66-6 28 28 0 0 1 8 58z" fill="#CFC3B4"/><circle cx="62" cy="68" r="4" fill="#5B4A44"/><circle cx="96" cy="68" r="4" fill="#5B4A44"/><path d="M68 84q12-8 24 0" fill="none" stroke="#5B4A44" stroke-width="3.5" stroke-linecap="round"/><path d="M60 98v10M80 100v12M100 98v10" stroke="#8FB7DB" stroke-width="3.5" stroke-linecap="round"/></svg>`;

const rankOf = (p) => ['common', 'uncommon', 'rare', 'epic', 'ultra', 'cosmic'].indexOf(p.rarity);

export async function rewardsScreen(root) {
  const st = state(), r = st.rewards, s = st.settings;
  await syncRolls();
  const top = h('div'), stage = h('div'), collection = h('div'), eggBox = h('div'), hist = h('div'), setBox = h('div');
  let previewing = '', busy = false, demo = false, sim = newSim(), force = '';
  const allPets = [...PETS, HIDDEN_PET];

  // ---------- đầu trang: cấp, XP, túi ----------
  const drawTop = () => {
    if (demo) { clear(top).append(h('div', { class: 'card hero-bold rw-top demo-top' }, h('div', { class: 'rw-lvl' }, h('div', { class: 'big-lvl', text: '∞' }), h('div', { class: 'small', text: 'XEM THỬ' })), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'eyebrow', style: { color: 'rgba(255,255,255,.75)' }, text: 'Chế độ xem thử' }), h('h2', { style: { margin: '2px 0 6px' }, text: 'Túi mù không giới hạn, mọi thứ đã mở khóa' }), h('div', { class: 'small', text: 'Xé thoải mái, chọn trước kết quả muốn xem. Không tốn túi, không lưu gì vào bộ sưu tập thật của bạn.' })), h('div', { class: 'rw-bags' }, h('div', { class: 'big-lvl', text: String(sim.total) }), h('div', { class: 'small', text: 'ĐÃ XÉ THỬ' })))); return; }
    const lp = levelProgress(st.profile.xp);
    clear(top).append(h('div', { class: 'card hero-bold rw-top' },
      h('div', { class: 'rw-lvl' }, h('div', { class: 'big-lvl', text: String(lp.L) }), h('div', { class: 'small', text: 'CẤP' })),
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('div', { class: 'eyebrow', style: { color: 'rgba(255,255,255,.75)' }, text: titleFor(lp.L) }),
        h('h2', { style: { margin: '2px 0 8px' }, text: lp.L >= MAX_LEVEL ? 'Cấp tối đa' : `${lp.into.toLocaleString('vi')} / ${lp.need.toLocaleString('vi')} XP tới cấp ${lp.L + 1}` }),
        progress(lp.pct, 'bar-light'),
        h('div', { class: 'small', style: { marginTop: '8px' }, text: `Tổng ${st.profile.xp.toLocaleString('vi')} XP · mỗi lần lên cấp được 1 túi mù` })),
      h('div', { class: 'rw-bags' }, h('div', { class: 'big-lvl', text: String(r.rolls) }), h('div', { class: 'small', text: 'TÚI MÙ' })),
      h('div', { class: 'rw-bags' }, h('div', { class: 'big-lvl', text: String(getTreats()) }), h('div', { class: 'small', text: 'BÁNH' }))));
  };

  // ---------- sân khấu xé túi ----------
  const msg = h('div', { class: 'rw-msg' });
  const bagEl = h('div', { class: 'bag' }); bagEl.innerHTML = BAG;
  const openBtn = h('button', { class: 'btn sun big', onclick: () => openBag() });
  const allBtn = h('button', { class: 'btn', onclick: () => openAll() });
  const pityBar = progress(0, 'bar-sun');
  const pityTxt = h('div', { class: 'small muted' });
  const stageBox = h('div', { class: 'rw-stage' });
  const drawPity = () => {
    const got = Math.min(PITY, demo ? sim.pity : r.pity);
    pityBar.firstChild.style.width = (got / PITY) * 100 + '%';
    pityTxt.textContent = `Bảo hiểm: ${got}/${PITY} lượt. Tối đa ${PITY - got} lượt nữa chắc chắn có 1 thú cưng.`;
  };
  const drawButtons = () => {
    if (demo) { openBtn.textContent = 'Xé túi thử'; openBtn.disabled = busy; allBtn.textContent = 'Xé thử 10 lần'; allBtn.disabled = busy; allBtn.classList.remove('hidden'); return; }
    openBtn.textContent = r.rolls ? `Xé túi mù (${r.rolls})` : 'Hết túi · lên cấp để nhận thêm';
    openBtn.disabled = busy || !r.rolls;
    allBtn.textContent = `Xé hết (${r.rolls})`; allBtn.disabled = busy || r.rolls < 2; allBtn.classList.toggle('hidden', r.rolls < 2);
  };
  const resetStage = () => { clear(stageBox).append(bagEl); bagEl.className = 'bag' + (demo || r.rolls ? ' ready' : ' empty'); };
  const refresh = () => { drawTop(); drawPity(); drawButtons(); drawDemoBar(); drawCollection(); drawEggs(); drawHist(); drawCare(); };

  async function openBag() {
    if (busy || (!demo && !r.rolls)) return;
    busy = true; drawButtons(); msg.textContent = '';
    resetStage();
    bagEl.className = 'bag shake'; sfx.shake();
    const resP = demo ? Promise.resolve(rollDemo(sim, force)) : rollOnce();
    await wait(950);
    bagEl.className = 'bag tear'; sfx.tear();
    await wait(520);
    const res = await resP;
    await showResult(res);
    busy = false; refresh();
  }
  async function showResult(res) {
    clear(stageBox);
    if (res.type === 'pet') {
      const p = res.pet, rk = rankOf(p);
      const card = petCardEl(p, { count: res.count || r.pets[p.id], size: 150 });
      card.classList.add('pop');
      stageBox.append(card);
      msg.innerHTML = '';
      msg.append(h('strong', { text: res.isNew ? `Thú cưng mới: ${p.name}!` : `Lại gặp ${p.name}! Độ thân thiết tăng.` }),
        res.forced ? h('div', { class: 'small muted', text: 'Bảo hiểm đã kích hoạt: đủ 20 lượt nên chắc chắn có thú cưng.' }) : null,
        h('div', { class: 'small muted', text: p.sound }),
        res.treats ? h('div', { class: 'small', style: { color: 'var(--accent-text)' }, text: `Trùng thú cưng: nhận ${res.treats} bánh thưởng để cho thú ăn.` }) : null);
      if (rk >= 4) { sfx.big(); fireworks(10); confetti(); } else if (rk >= 3) { sfx.big(); confetti(); } else sfx.win();
      if (rk >= 3 && !s.celebrations) banner(p.name);
      if (!demo) refreshPet();
    } else if (res.type === 'egg') {
      sfx.win();
      stageBox.append(h('div', { class: 'rw-egg' }, h('div', { class: 'egg-ico' }, icon('sparkle', 54)), h('div', { class: 'egg-name', text: res.egg.name })));
      msg.innerHTML = '';
      msg.append(h('strong', { text: 'Bất ngờ! ' + res.egg.say }), h('div', { class: 'small muted', text: demo ? 'Một bất ngờ (xem thử).' : 'Chưa trúng thú cưng lần này, nhưng bất ngờ vẫn được tính. +1 bánh thưởng.' }));
      playEgg(res.egg.id);
    } else {
      sfx.luck();
      const c = h('div', { class: 'rw-luck' }); c.innerHTML = CLOUD; stageBox.append(c);
      msg.innerHTML = '';
      msg.append(h('strong', { text: 'Chúc bạn may mắn lần sau!' }), h('div', { class: 'small muted', text: `Còn ${res.pityLeft} lượt nữa là chắc chắn có thú cưng.${demo ? '' : ' Nhận 1 bánh an ủi.'}` }));
    }
  }
  async function openAll() {
    if (busy || (!demo && r.rolls < 2)) return;
    busy = true; drawButtons();
    const n = demo ? 10 : r.rolls, out = { pets: [], eggs: 0, luck: 0, best: null, eggBest: null };
    for (let i = 0; i < n; i++) {
      const res = demo ? rollDemo(sim, force) : await rollOnce(); if (!res) break;
      if (res.type === 'pet') { out.pets.push(res); if (!out.best || rankOf(res.pet) > rankOf(out.best.pet)) out.best = res; }
      else if (res.type === 'egg') { out.eggs++; out.eggBest = res.egg; } else out.luck++;
    }
    clear(stageBox);
    const sum = h('div', { class: 'rw-sum' },
      h('strong', { text: `Đã xé ${n} túi` }),
      h('div', { class: 'small muted', text: `${out.pets.length} thú cưng · ${out.eggs} bất ngờ · ${out.luck} lượt may mắn lần sau` }),
      out.pets.length ? h('div', { class: 'row gap wrap', style: { justifyContent: 'center', marginTop: '10px' } }, out.pets.map((x) => h('span', { class: 'chip', style: { borderColor: RARITY[x.pet.rarity].color }, text: (x.isNew ? 'Mới · ' : '') + x.pet.name }))) : null);
    stageBox.append(sum);
    msg.textContent = '';
    sfx.win();
    busy = false; refresh(); if (!demo) refreshPet();
    if (out.best) await revealOverlay(out.best.pet, { count: out.best.count, title: out.best.isNew ? 'Thú cưng mới!' : 'Gặp lại bạn cũ!', fx: () => { if (rankOf(out.best.pet) >= 3) { fireworks(8); confetti(); } } });
    else if (out.eggBest) playEgg(out.eggBest.id);
  }

  // ---------- thanh chế độ xem thử ----------
  const demoBar = h('div', { class: 'card stack demo-bar' });
  const devOn = !!(s.dev && s.dev.showTools); // chế độ xem thử chỉ dành cho nhà phát triển (Cài đặt → Debug)
  const drawDemoBar = () => {
    if (!devOn) { demo = false; clear(demoBar); demoBar.className = 'hidden'; return; }
    const sel = h('select', { class: 'input', 'aria-label': 'Chọn trước kết quả' },
      h('option', { value: '', text: 'Ngẫu nhiên đúng tỉ lệ thật' }),
      h('optgroup', { label: 'Ép ra thú cưng' }, allPets.map((p) => h('option', { value: 'pet:' + p.id, text: `${p.name} · ${RARITY[p.rarity].label}`, selected: force === 'pet:' + p.id ? true : null }))),
      h('option', { value: 'egg', text: 'Ép ra một bất ngờ ngẫu nhiên', selected: force === 'egg' ? true : null }),
      h('option', { value: 'luck', text: 'Chúc bạn may mắn lần sau', selected: force === 'luck' ? true : null }));
    sel.value = force; sel.addEventListener('change', () => { force = sel.value; });
    clear(demoBar).append(
      h('div', { class: 'row between wrap gap', style: { alignItems: 'center' } },
        h('div', { style: { flex: '1 1 220px' } }, h('strong', { text: demo ? 'Đang ở chế độ xem thử' : 'Muốn xem hết hệ thống túi mù?' }), h('div', { class: 'small muted', text: demo ? 'Dữ liệu thật của bạn được giữ nguyên.' : 'Bật xem thử để xé vô hạn, thấy mọi thú cưng (cả pet ẩn cấp 200) và mọi bất ngờ, không ảnh hưởng tiến độ thật.' })),
        demo ? h('label', { class: 'field', style: { flex: '2 1 280px', margin: 0 } }, 'Chọn trước kết quả của lần xé', sel) : null,
        h('button', { class: demo ? 'btn' : 'btn accent', text: demo ? 'Thoát xem thử' : 'Bật xem thử', onclick: () => { demo = !demo; sim = newSim(); force = ''; previewing = ''; setPreviewPet(''); resetStage(); msg.textContent = ''; refresh(); } })),
      demo ? h('div', { class: 'small muted', text: 'Gợi ý: "Phượng Hoàng Tinh Vân" là thẻ pet ẩn, "Rồng Vàng" là thẻ cầu vồng. Để "Ngẫu nhiên" và xé 20+ lần để thấy bảo hiểm 20 lượt.' }) : null);
  };

  // ---------- bộ sưu tập ----------
  const drawCollection = () => {
    if (demo) {
      clear(collection).append(
        h('div', { class: 'row between' }, h('h2', { text: `Tất cả thú cưng · ${allPets.length}/${allPets.length} (xem thử)` }), h('span', { class: 'small muted', text: 'Bấm để xem thẻ phóng to và hiệu ứng lộ thẻ' })),
        h('div', { class: 'pet-grid' }, allPets.map((p) => h('div', { class: 'stack', style: { alignItems: 'stretch', gap: '6px' } }, h('button', { class: 'pet-tile' + (p.hidden ? ' cosmic-tile' : ''), onclick: () => revealOverlay(p, { count: 12, title: p.hidden ? 'Thú cưng ẩn · chỉ có ở cấp 200' : RARITY[p.rarity].label, sub: p.desc, fx: () => { if (rankOf(p) >= 4) { fireworks(10); confetti(); } else if (rankOf(p) >= 3) confetti(); } }) }, petCardEl(p, { count: sim.pets[p.id] || 1, size: 96, mini: true })), h('button', { class: 'btn sm' + (previewing === p.id ? ' accent' : ''), text: previewing === p.id ? 'Đang đồng hành thử' : 'Cho đi theo thử', onclick: () => { previewing = previewing === p.id ? '' : p.id; setPreviewPet(previewing); if (previewing) toast(`${p.name} đang đồng hành ở góc phải màn hình. Bấm vào để vuốt ve.`, 'good'); drawCollection(); } })))));
      return;
    }
    const own = PETS.filter((p) => r.pets[p.id]).length;
    clear(collection).append(
      h('div', { class: 'row between' }, h('h2', { text: `Bộ sưu tập · ${own}/${PETS.length}` }), h('span', { class: 'small muted', text: 'Bấm vào thú cưng để chọn bạn đồng hành' })),
      h('div', { class: 'pet-grid' },
        ...PETS.map((p) => { const have = !!r.pets[p.id]; const t = h('button', { class: 'pet-tile' + (r.active === p.id ? ' active' : ''), onclick: () => have ? petDetail(p) : toast('Chưa có thú cưng này. Hãy xé túi mù để gặp nó!', '') }, petCardEl(p, { count: r.pets[p.id] || 0, size: 96, mini: true, locked: !have }), r.active === p.id ? h('span', { class: 'chip acc pet-on', text: 'Đang đồng hành' }) : null, have && r.pets[p.id] > 1 ? h('span', { class: 'chip pet-x', text: '×' + r.pets[p.id] }) : null); return t; }),
        r.pets[HIDDEN_PET.id] ? h('button', { class: 'pet-tile cosmic-tile' + (r.active === HIDDEN_PET.id ? ' active' : ''), onclick: () => petDetail(HIDDEN_PET) }, petCardEl(HIDDEN_PET, { count: 1, size: 96, mini: true }), r.active === HIDDEN_PET.id ? h('span', { class: 'chip acc pet-on', text: 'Đang đồng hành' }) : null) : null));
  };
  async function petDetail(p) {
    const nameIn = h('input', { class: 'input', value: petName(p.id), maxlength: 16, 'aria-label': 'Tên thú cưng' });
    const body = h('div', { class: 'stack', style: { alignItems: 'center' } }, petCardEl(p, { count: r.pets[p.id] || 1, size: 170 }), h('label', { class: 'field', style: { width: '100%' } }, 'Đặt tên', nameIn));
    const v = await modal(petName(p.id), body, [{ label: 'Đóng', value: 'x' }, { label: r.active === p.id ? 'Đang đồng hành' : 'Chọn đồng hành', kind: 'accent', value: 'pick' }]);
    if (nameIn.value.trim() && nameIn.value.trim() !== petName(p.id)) await renamePet(p.id, nameIn.value);
    if (v === 'pick') { await setActive(p.id); if (s.petsEnabled === false) { s.petsEnabled = true; await save('settings'); } }
    refreshPet(); refresh(); drawSettings();
  }

  // ---------- bất ngờ đã mở ----------
  const drawEggs = () => {
    if (demo) { clear(eggBox).append(h('h2', { text: 'Bất ngờ' }), h('p', { class: 'small muted', text: 'Danh sách hiệu ứng là bí mật. Ép "một bất ngờ ngẫu nhiên" ở ô chọn phía trên để xem thử, hoặc xé thử ngẫu nhiên.' }), h('button', { class: 'btn sm', text: 'Chạy thử một bất ngờ ngẫu nhiên', onclick: () => playEgg(EGGS[Math.floor(Math.random() * EGGS.length)].id) })); return; }
    const seen = EGGS.filter((e) => r.eggs[e.id]);
    clear(eggBox).append(h('div', { class: 'row between' }, h('h2', { text: 'Bất ngờ đã gặp' }), seen.length ? h('span', { class: 'small muted', text: 'Bấm để xem lại' }) : null),
      seen.length ? h('div', { class: 'egg-row' }, seen.map((e) => h('button', { class: 'egg-chip', title: e.say, onclick: () => playEgg(e.id) }, icon('sparkle', 16), h('span', { text: e.name }), h('b', { text: '×' + r.eggs[e.id] })))) : h('p', { class: 'muted small', text: 'Chưa gặp bất ngờ nào.' }),
      h('p', { class: 'small muted', style: { marginTop: '10px' }, text: 'Vẫn còn những bất ngờ khác đang chờ bạn trong túi mù, mốc cấp và chuỗi ngày học. Bí mật nhé.' }));
  };
  const drawHist = () => {
    if (demo) { clear(hist).append(h('h2', { text: 'Bảng thống kê xem thử' }), h('div', { class: 'stack small' }, h('div', { class: 'row between hist-row' }, h('span', { text: 'Đã xé thử' }), h('b', { text: String(sim.total) })), h('div', { class: 'row between hist-row' }, h('span', { text: 'Thú cưng đã gặp' }), h('b', { text: `${Object.keys(sim.pets).length}/${allPets.length}` })), h('div', { class: 'row between hist-row' }, h('span', { text: 'Tổng lượt ra thú cưng' }), h('b', { text: String(Object.values(sim.pets).reduce((a, b) => a + b, 0)) })), h('button', { class: 'btn sm', text: 'Làm mới thống kê thử', onclick: () => { sim = newSim(); refresh(); } }))); return; }
    clear(hist).append(h('h2', { text: 'Lượt xé gần đây' }), r.history.length ? h('div', { class: 'stack small' }, r.history.slice(0, 8).map((x) => h('div', { class: 'row between hist-row' }, h('span', { text: x.type === 'pet' ? `Thú cưng · ${(petById(x.id) || {}).name || ''}` : x.type === 'egg' ? `Bất ngờ · ${(EGGS.find((e) => e.id === x.id) || {}).name || ''}` : 'May mắn lần sau' }), h('span', { class: 'muted', text: new Date(x.t).toLocaleString('vi', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) })))) : h('p', { class: 'muted small', text: 'Chưa xé túi nào.' }));
  };

  // ---------- cài đặt + tỉ lệ + cột mốc ----------
  const careBox = h('div'), extraBox = h('div', { class: 'stack', style: { marginTop: '14px' } });
  const drawCare = () => {
    const id = r.active && r.pets[r.active] ? r.active : '';
    if (demo) { clear(careBox); return; }
    if (!id) { clear(careBox).append(h('div', { class: 'card stack' }, h('h3', { text: 'Chăm thú cưng' }), h('p', { class: 'muted small', text: 'Chưa có thú cưng đồng hành. Xé túi mù để gặp bạn đồng hành đầu tiên!' }))); return; }
    const p = [...PETS, HIDDEN_PET].find((x) => x.id === id), mood = Math.round(getMood()), aff = affOf(id), hearts = heartsOf(id, r.pets[id] || 1);
    const next = AFF_STEPS.find((t) => aff < t), prev = [0, ...AFF_STEPS].filter((t) => t <= aff).pop();
    const moodTxt = mood >= 70 ? 'Vui vẻ' : mood >= 45 ? 'Bình thường' : mood >= 30 ? 'Hơi buồn' : 'Đang dỗi';
    const art = h('div', { class: 'care-art' }); art.innerHTML = petSvg(id, { size: 64 });
    clear(careBox).append(h('div', { class: 'card stack' }, h('h3', { text: 'Chăm thú cưng' }),
      h('div', { class: 'row gap', style: { alignItems: 'center' } }, art, h('div', { style: { flex: 1, minWidth: 0 } }, h('strong', { text: petName(id) }), h('div', { class: 'small muted', text: `Tâm trạng: ${moodTxt}` }), progress(mood, mood < 30 ? 'bar-warn' : 'bar-sun'))),
      h('div', { class: 'row between small' }, h('span', { class: 'muted', text: 'Độ thân thiết' }), h('span', { class: 'care-hearts' }, ...Array.from({ length: 5 }, (_, i) => h('span', { class: 'bh' + (i < hearts ? ' on' : '') }, icon('heart', 14))))),
      next ? h('div', { class: 'small muted', text: `Còn ${next - aff} điểm thân thiết nữa để thêm 1 tim. Vuốt ve (tối đa 10 điểm/ngày), cho ăn và chơi bóng đều tăng thân thiết.` }) : h('div', { class: 'small muted', text: 'Hai bạn thân nhau hết cỡ rồi.' }),
      void prev,
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn accent sm', text: `Cho ăn (${getTreats()})`, onclick: () => { if (!CR.isMounted()) { toast('Hãy bật "Hiện thú cưng trong ứng dụng" để cho ăn.', ''); return; } CR.feed(); setTimeout(() => { drawCare(); drawTop(); }, 200); } }),
        h('button', { class: 'btn sm', text: 'Chơi bóng', onclick: () => { if (CR.isMounted()) CR.cmd('ball'); else toast('Hãy bật "Hiện thú cưng trong ứng dụng" trước.', ''); } }),
        h('button', { class: 'btn sm', text: 'Đi ngủ', onclick: () => { if (CR.isMounted()) CR.cmd('sleep'); } })),
      h('p', { class: 'small muted', text: 'Nguồn bánh: giữ chuỗi mỗi ngày (+2), lượt xé "may mắn lần sau" hoặc ra bất ngờ (+1), trùng thú cưng (1 đến 10 tùy độ hiếm). Bỏ bê lâu thì thú cưng sẽ dỗi, cần vuốt ve vài lần hoặc cho ăn để làm lành.' })));
  };
  const drawSettings = () => {
    const chk = (label, k, note) => h('label', { class: 'check-item' }, h('input', { type: 'checkbox', checked: s[k] !== false ? true : null, onchange: async (e) => { s[k] = e.target.checked; await save('settings'); refreshPet(); } }), h('span', {}, label, note ? h('div', { class: 'small muted', text: note }) : null));
    const owned = [...PETS, HIDDEN_PET].filter((p) => r.pets[p.id]);
    const sel = h('select', { class: 'input', 'aria-label': 'Thú cưng đồng hành' }, h('option', { value: '', text: 'Không chọn' }), owned.map((p) => h('option', { value: p.id, text: petName(p.id), selected: r.active === p.id ? true : null })));
    sel.addEventListener('change', async () => { r.active = sel.value; await save('rewards'); refreshPet(); refresh(); });
    const lp = levelProgress(st.profile.xp).L;
    const odds = PETS.map((p) => ({ p, pct: (p.weight / PETS.reduce((a, x) => a + x.weight, 0)) * 100 }));
    clear(setBox).append(
      h('div', { class: 'card stack' }, h('h3', { text: 'Cài đặt phần thưởng' }),
        chk('Hiện thú cưng trong ứng dụng', 'petsEnabled', 'Thú cưng ngồi góc màn hình, bấm vào để vuốt ve và nghe nhắc nhở.'),
        chk('Hiệu ứng ăn mừng', 'celebrations', 'Tắt nếu bạn thấy rối mắt. Bất ngờ vẫn được ghi nhận, chỉ không bật hiệu ứng.'),
        h('label', { class: 'field' }, 'Thú cưng đồng hành', sel),
        h('label', { class: 'field' }, 'Độ quậy của thú cưng', (() => { const a = h('select', { class: 'input', 'aria-label': 'Độ quậy' }, [['calm', 'Yên lặng: chỉ đi dạo, ngủ'], ['normal', 'Vừa: leo trèo, ăn chữ, đuổi chuột'], ['wild', 'Siêu quậy: làm đủ trò liên tục']].map(([v, t]) => h('option', { value: v, text: t, selected: (s.petActivity || 'normal') === v ? true : null }))); a.addEventListener('change', async () => { s.petActivity = a.value; await save('settings'); refreshPet(); }); return a; })()),
        h('p', { class: 'small muted', text: 'Khi đang làm bài có đồng hồ (phiên học, game, nghe, nói, viết), thú cưng chỉ đi dưới đáy màn hình, không ăn chữ.' })),
    );
    clear(extraBox).append(
      h('div', { class: 'card stack' }, h('h3', { text: 'Cột mốc' }),
        h('div', { class: 'ms-row' }, MILESTONE_LEVELS.map((m) => h('span', { class: 'chip' + (lp >= m ? ' good' : ''), text: `Lv ${m}${lp >= m ? ' ✓' : ''}` })), h('span', { class: 'chip' + (lp >= MAX_LEVEL ? ' good' : ''), text: `Lv ${MAX_LEVEL}` })),
        h('p', { class: 'small muted', text: 'Mỗi cột mốc có một màn ăn mừng riêng, và cột mốc còn tặng thêm 1 túi mù. Chuỗi ngày học (3, 7, 14, 30, 100…) cũng có. Có gì thì bí mật.' })),
      h('div', { style: { height: '14px' } }),
      h('details', { class: 'card' }, h('summary', { text: 'Tỉ lệ minh bạch' }),
        h('div', { class: 'stack small', style: { marginTop: '10px' } },
          h('p', { class: 'muted', text: `Mỗi lượt xé: khoảng ${Math.round(PET_RATE * 100)}% ra thú cưng; trong các lượt còn lại ${Math.round(EGG_RATE * 100)}% ra hiệu ứng bất ngờ, phần còn lại là “may mắn lần sau”. Sau ${PITY} lượt liên tiếp chưa có thú cưng thì lượt thứ ${PITY} chắc chắn có. Khi ra thú cưng, xác suất từng loại:` }),
          ...odds.map(({ p, pct }) => h('div', { class: 'row between' }, h('span', {}, h('span', { class: 'dotc', style: { background: RARITY[p.rarity].color } }), ' ' + p.name + ' · ' + RARITY[p.rarity].label), h('span', { class: 'mono', text: pct.toFixed(1) + '%' }))))),
      s.dev && s.dev.showTools ? devBox() : null);
  };
  function devBox() {
    const lv = h('input', { class: 'input', type: 'number', min: 1, max: MAX_LEVEL, value: levelProgress(st.profile.xp).L });
    return h('div', { class: 'card stack', style: { marginTop: '14px' } }, h('h3', { text: 'Công cụ thử (nhà phát triển)' }),
      h('p', { class: 'muted small', text: 'Đặt cấp để thử túi mù. Cấp 200 sẽ kích hoạt phần thưởng cuối.' }), h('div', { class: 'row gap' }, lv, h('button', { class: 'btn', text: 'Đặt cấp', onclick: async () => { await devSetLevel(Number(lv.value) || 1); await wait(150); await syncRolls(); refresh(); refreshPet(); } }), h('button', { class: 'btn', text: '+1 túi', onclick: async () => { r.rolls++; await save('rewards'); refresh(); } })));
  }

  root.append(pageHead('Phần thưởng', 'Túi mù và thú cưng', h('a', { class: 'btn', href: '#/stats', text: 'Xem tiến độ' })), top,
    h('div', { style: { height: '16px' } }),
    demoBar, devOn ? h('div', { style: { height: '16px' } }) : null,
    h('div', { class: 'grid g2 rw-grid' },
      h('div', {}, h('div', { class: 'card rw-stage-card' }, stageBox, msg, h('div', { class: 'row gap center', style: { marginTop: '10px' } }, openBtn, allBtn), h('div', { class: 'stack', style: { marginTop: '14px' } }, pityBar, pityTxt)), extraBox),
      h('div', {}, careBox, h('div', { style: { height: '14px' } }), setBox)),
    h('div', { style: { height: '22px' } }), collection, h('div', { style: { height: '22px' } }),
    h('div', { class: 'grid g2' }, h('div', { class: 'card stack' }, eggBox), h('div', { class: 'card stack' }, hist)));
  resetStage(); refresh(); drawSettings();
  const onRw = () => { if (root.isConnected) { drawTop(); drawCare(); } }; bus.addEventListener('rewards', onRw);

  // cập nhật số liệu nếu lên cấp trong lúc đang xem màn này
  const onUp = async () => { await syncRolls(); if (root.isConnected) refresh(); };
  bus.addEventListener('levelup', onUp);
  void kiss; void heartsRain;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
