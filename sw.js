// Service worker: tính trạng thái khóa và áp luật chặn (declarativeNetRequest).
import { computeLock, focusBlock } from './js/lock.js';
import { dayKey } from './js/dates.js';

const DEFAULT_LIST = ['facebook.com', 'messenger.com', 'youtube.com', 'tiktok.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'threads.net'];
const BASE_ID = 1000; // id luật động của Ép Học bắt đầu từ 1000, không đụng luật khác

async function readState() {
  const s = await chrome.storage.local.get(['settings', 'days', 'lock', 'focus']);
  return { settings: s.settings || null, days: s.days || {}, lock: s.lock || { passUntil: 0 }, focus: s.focus || null };
}
const ruleKey = (r) => `${r.condition.requestDomains[0]}|${r.action.type}`;

// Chỉ thêm/xoá luật khác với hiện tại, không xoá hết rồi thêm lại.
async function applyRules(wantedDomains, exempt) {
  const existing = (await chrome.declarativeNetRequest.getDynamicRules()).filter((r) => r.id >= BASE_ID);
  const want = [];
  for (const d of wantedDomains) {
    if (exempt && (d === exempt || d.endsWith('.' + exempt) || exempt.endsWith('.' + d))) continue;
    let hasPerm = false;
    try { hasPerm = await chrome.permissions.contains({ origins: [`*://*.${d}/*`] }); } catch (e) { /* */ }
    const action = hasPerm ? { type: 'redirect', redirect: { extensionPath: `/blocked.html?d=${encodeURIComponent(d)}` } } : { type: 'block' };
    want.push({ priority: 1, action, condition: { requestDomains: [d], resourceTypes: ['main_frame'] } });
  }
  const have = new Map(existing.map((r) => [ruleKey(r), r]));
  const wantKeys = new Set(want.map(ruleKey));
  const removeRuleIds = existing.filter((r) => !wantKeys.has(ruleKey(r))).map((r) => r.id);
  const used = new Set(existing.filter((r) => wantKeys.has(ruleKey(r))).map((r) => r.id));
  let next = BASE_ID;
  const addRules = [];
  for (const r of want) {
    if (have.has(ruleKey(r))) continue;
    while (used.has(next) || existing.some((e) => e.id === next && !removeRuleIds.includes(e.id))) next++;
    used.add(next); addRules.push({ ...r, id: next });
  }
  if (removeRuleIds.length || addRules.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

async function kickTabs(domains) {
  for (const d of domains) {
    try {
      const tabs = await chrome.tabs.query({ url: `*://*.${d}/*` });
      for (const t of tabs) chrome.tabs.update(t.id, { url: chrome.runtime.getURL(`blocked.html?d=${encodeURIComponent(d)}`) });
    } catch (e) { /* thiếu quyền host cho domain này: bỏ qua */ }
  }
}

async function doRefresh() {
  const st = await readState();
  if (!st.settings) { // chưa có cài đặt: dọn sạch luật và huy hiệu
    await applyRules([], null);
    await chrome.action.setBadgeText({ text: '' });
    return;
  }
  const now = Date.now();
  const lk = computeLock(st, now);
  const list = (st.settings.enforce && st.settings.enforce.blocklist) || DEFAULT_LIST;
  const fb = focusBlock(st, now);
  const wanted = [...new Set([...(lk.locked ? list : []), ...(fb.on ? fb.list : [])])];
  if (fb.on) chrome.alarms.create('focus-end', { when: fb.until + 800 }); else chrome.alarms.clear('focus-end');
  const prev = (await chrome.storage.session.get('blockedSet')).blockedSet || [];
  const exempt = fb.on ? null : lk.exempt; // đang Focus thì không có ngoại lệ cuộc gọi
  const active = wanted.filter((d) => !(exempt && (d === exempt || d.endsWith('.' + exempt) || exempt.endsWith('.' + d))));
  await applyRules(wanted, exempt);
  const fresh = active.filter((d) => !prev.includes(d)); // chỉ đá tab của trang vừa bị chặn
  if (fresh.length) await kickTabs(fresh);
  await chrome.storage.session.set({ blockedSet: active });

  const key = dayKey(now, (st.settings.dev && st.settings.dev.dayOffset) || 0);
  const day = st.days[key] || { sessions: 0 };
  const left = Math.max(0, st.settings.sessionsRequired - (day.sessions || 0));
  if (lk.locked) {
    await chrome.action.setBadgeText({ text: String(left || '!') });
    await chrome.action.setBadgeBackgroundColor({ color: '#FF6B5E' });
  } else if (fb.on) {
    await chrome.action.setBadgeText({ text: Math.max(1, Math.ceil((fb.until - now) / 60000)) + 'm' });
    await chrome.action.setBadgeBackgroundColor({ color: '#2E9E6B' });
  } else await chrome.action.setBadgeText({ text: '' });
}
// Tuần tự hoá: các lần refresh không chạy chồng nhau.
let chain = Promise.resolve();
function refresh() { chain = chain.then(doRefresh).catch((e) => console.warn('refresh', e)); return chain; }

function ensureAlarm() {
  chrome.alarms.get('tick', (a) => { if (!a) chrome.alarms.create('tick', { periodInMinutes: 1 }); });
}
chrome.runtime.onInstalled.addListener(() => { ensureAlarm(); refresh(); });
chrome.runtime.onStartup.addListener(() => { ensureAlarm(); refresh(); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'tick' || a.name === 'focus-end') refresh(); });
chrome.storage.onChanged.addListener((ch, area) => {
  if (area === 'local' && (ch.settings || ch.days || ch.lock || ch.focus)) refresh();
});
chrome.permissions.onAdded.addListener(() => refresh());
chrome.permissions.onRemoved.addListener(() => refresh());

// Khung nhúng YouTube trong trang Focus cần có Referer https hợp lệ; trang extension không tự gửi.
// Dùng tên miền chromiumapp.org riêng của extension (không giả mạo trang nào).
async function ensureEmbedRule() {
  try {
    const want = { id: 900, priority: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'referer', operation: 'set', value: `https://${chrome.runtime.id}.chromiumapp.org/` }] }, condition: { urlFilter: '||youtube.com/embed/', resourceTypes: ['sub_frame'], initiatorDomains: [chrome.runtime.id] } };
    const have = (await chrome.declarativeNetRequest.getDynamicRules()).find((r) => r.id === 900);
    if (!have || JSON.stringify(have.action) !== JSON.stringify(want.action)) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [900], addRules: [want] });
  } catch (e) { console.warn('embed rule', e); }
}
ensureEmbedRule();
