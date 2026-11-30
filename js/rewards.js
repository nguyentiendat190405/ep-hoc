// Động cơ phần thưởng: mỗi lần lên cấp được 1 túi mù. Xé túi ra thú cưng, hiệu ứng bất ngờ hoặc "may mắn lần sau".
// Bảo hiểm: tối đa 20 lượt xé sẽ chắc chắn có 1 thú cưng. Thú cưng ẩn chỉ được trao ở cấp tối đa.
import { state, save } from './store.js';
import { levelFromXp, xpForLevel, MAX_LEVEL, bus } from './core.js';
import { PETS, HIDDEN_PET, petById } from './pets.js';
import { EGGS } from './fx.js';

export const PITY = 20;
export const PET_RATE = 0.10;   // xác suất ra thú cưng mỗi lượt (chưa tính bảo hiểm)
export const EGG_RATE = 0.40;   // xác suất ra hiệu ứng bất ngờ trong các lượt không ra thú
export const MILESTONE_LEVELS = [5, 10, 25, 50, 75, 100, 150];

const R = () => state().rewards;
function rand() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }

// Cấp phát túi mù còn thiếu (an toàn khi gọi nhiều lần; dùng được cả khi XP đến từ cửa sổ khác).
export async function syncRolls() {
  const r = R(), L = levelFromXp(state().profile.xp);
  let granted = 0, cosmic = false;
  if (L > r.grantedLevel) {
    granted = L - r.grantedLevel;
    for (let l = r.grantedLevel + 1; l <= L; l++) if (MILESTONE_LEVELS.includes(l) || l === MAX_LEVEL) granted++; // cột mốc: +1 túi thưởng
    r.rolls += granted; r.grantedLevel = L;
  }
  if (L >= MAX_LEVEL && !r.pets[HIDDEN_PET.id]) { r.pets[HIDDEN_PET.id] = 1; r.cosmicSeen = false; cosmic = true; if (!r.active) r.active = HIDDEN_PET.id; }
  if (granted || cosmic) { await save('rewards'); bus.dispatchEvent(new Event('rewards')); }
  return { granted, cosmic, level: L };
}

// ---------- chăm sóc: bánh thưởng, tâm trạng, độ thân thiết ----------
export const AFF_STEPS = [5, 15, 35, 70, 120];
export const TREAT_BY_RARITY = { common: 1, uncommon: 2, rare: 3, epic: 5, ultra: 8, cosmic: 10 };
let dirtyT = 0;
function lazySave() { clearTimeout(dirtyT); dirtyT = setTimeout(() => save('rewards'), 4000); }
export const getTreats = () => R().treats || 0;
export const getMood = () => (R().mood == null ? 80 : R().mood);
export function addMood(n) { const r = R(); r.mood = Math.max(0, Math.min(100, getMood() + n)); lazySave(); return r.mood; }
export const affOf = (id) => (R().aff || {})[id] || 0;
export function addAff(id, n) { const r = R(); r.aff = r.aff || {}; r.aff[id] = (r.aff[id] || 0) + n; lazySave(); }
export const heartsOf = (id, count = 0) => Math.max(bondOf(count), AFF_STEPS.filter((t) => affOf(id) >= t).length);
export function giveTreats(n) { const r = R(); r.treats = (r.treats || 0) + n; lazySave(); bus.dispatchEvent(new Event('rewards')); return r.treats; }
export function feed(id) {
  const r = R(); if ((r.treats || 0) < 1) return false;
  r.treats--; addMood(25); addAff(id, 3); r.fedCount = (r.fedCount || 0) + 1; lazySave(); bus.dispatchEvent(new Event('rewards')); return true;
}
// Vuốt ve: mỗi ngày chỉ cộng tối đa 10 điểm thân thiết, nhưng luôn cộng tâm trạng.
export function patPet(id) {
  const r = R(), today = new Date().toDateString(); if (r.patDay !== today) { r.patDay = today; r.patsToday = 0; }
  r.pats = (r.pats || 0) + 1; r.patsToday = (r.patsToday || 0) + 1;
  addMood(8); let gained = 0; if (r.patsToday <= 10) { addAff(id, 1); gained = 1; }
  lazySave(); return { gained };
}
export function forgive(id) { addMood(30 - getMood() + 25); addAff(id, 2); }
export function dailyGift() { // quà khi giữ được chuỗi trong ngày
  const r = R(); const n = 2; r.treats = (r.treats || 0) + n; addMood(10); lazySave(); bus.dispatchEvent(new Event('rewards')); return n;
}
export const bondOf = (count) => (count >= 11 ? 5 : count >= 7 ? 4 : count >= 4 ? 3 : count >= 2 ? 2 : count >= 1 ? 1 : 0);
export const ownedCount = () => PETS.filter((p) => R().pets[p.id]).length;
export const activePetId = () => { const r = R(); return r.active && r.pets[r.active] ? r.active : ''; };
export async function setActive(id) { const r = R(); if (r.pets[id]) { r.active = id; await save('rewards'); } }
export async function renamePet(id, name) { R().petNames[id] = String(name || '').trim().slice(0, 16); await save('rewards'); }
export const petName = (id) => R().petNames[id] || (petById(id) || {}).name || id;

function pickPet() {
  const total = PETS.reduce((a, p) => a + p.weight, 0);
  let x = rand() * total;
  for (const p of PETS) { x -= p.weight; if (x <= 0) return p; }
  return PETS[0];
}

// Xé một túi. Trạng thái được lưu TRƯỚC khi hiện hiệu ứng nên tải lại trang không đổi được kết quả.
export async function rollOnce() {
  const r = R();
  if (r.rolls <= 0) return null;
  r.rolls--; r.totalRolls++;
  const forced = r.pity >= PITY - 1;
  let res;
  if (forced || rand() < PET_RATE) {
    const pet = pickPet();
    const isNew = !r.pets[pet.id];
    r.pets[pet.id] = (r.pets[pet.id] || 0) + 1;
    if (!r.active) r.active = pet.id;
    r.pity = 0;
    res = { type: 'pet', pet, isNew, forced, count: r.pets[pet.id] };
    if (!isNew) { res.treats = TREAT_BY_RARITY[pet.rarity] || 1; r.treats = (r.treats || 0) + res.treats; }
  } else {
    r.pity++;
    if (rand() < EGG_RATE) {
      const egg = EGGS[Math.floor(rand() * EGGS.length)];
      r.eggs[egg.id] = (r.eggs[egg.id] || 0) + 1;
      res = { type: 'egg', egg, treats: 1 }; r.treats = (r.treats || 0) + 1;
    } else { res = { type: 'luck', treats: 1 }; r.treats = (r.treats || 0) + 1; }
  }
  res.pityLeft = PITY - r.pity;
  r.history.unshift({ t: Date.now(), type: res.type, id: res.pet ? res.pet.id : res.egg ? res.egg.id : '' });
  if (r.history.length > 40) r.history.length = 40;
  await save('rewards');
  bus.dispatchEvent(new Event('rewards'));
  return res;
}

// Công cụ thử cho nhà phát triển: đặt cấp (cấp quyền túi mù và thú ẩn đúng như thật).
export async function devSetLevel(L) {
  L = Math.max(1, Math.min(MAX_LEVEL, Math.round(L)));
  const p = state().profile, before = levelFromXp(p.xp);
  p.xp = xpForLevel(L);
  await save('profile');
  bus.dispatchEvent(new CustomEvent('xp', { detail: { delta: 0, xp: p.xp, before, after: L } }));
  if (L > before) bus.dispatchEvent(new CustomEvent('levelup', { detail: { from: before, to: L } }));
  return L;
}

// Chế độ xem thử: xé túi vô hạn trên trạng thái tạm, KHÔNG đụng dữ liệu thật.
// force: '' (ngẫu nhiên) | 'pet:<id>' | 'egg:<id>' | 'luck'
export const newSim = () => ({ pity: 0, total: 0, pets: {}, eggs: {} });
export function rollDemo(sim, force = '') {
  sim.total++;
  const pets = [...PETS, HIDDEN_PET];
  const givePet = (pet, forced) => { const isNew = !sim.pets[pet.id]; sim.pets[pet.id] = (sim.pets[pet.id] || 0) + 1; sim.pity = 0; return { type: 'pet', pet, isNew, forced, count: sim.pets[pet.id] }; };
  let res;
  if (force.startsWith('pet:')) res = givePet(pets.find((p) => p.id === force.slice(4)) || PETS[0], false);
  else if (force === 'egg') { const egg = EGGS[Math.floor(rand() * EGGS.length)]; sim.eggs[egg.id] = (sim.eggs[egg.id] || 0) + 1; sim.pity++; res = { type: 'egg', egg }; }
  else if (force.startsWith('egg:')) { const egg = EGGS.find((e) => e.id === force.slice(4)) || EGGS[0]; sim.eggs[egg.id] = (sim.eggs[egg.id] || 0) + 1; sim.pity++; res = { type: 'egg', egg }; }
  else if (force === 'luck') { sim.pity++; res = { type: 'luck' }; }
  else {
    const forced = sim.pity >= PITY - 1;
    if (forced || rand() < PET_RATE) res = givePet(pickPet(), forced);
    else { sim.pity++; if (rand() < EGG_RATE) { const egg = EGGS[Math.floor(rand() * EGGS.length)]; sim.eggs[egg.id] = (sim.eggs[egg.id] || 0) + 1; res = { type: 'egg', egg }; } else res = { type: 'luck' }; }
  }
  res.pityLeft = PITY - sim.pity; res.demo = true;
  return res;
}
