import { load, state, watch, getDay } from './store.js';
import { computeLock, focusBlock } from './lock.js';
import { coachSay, daysLeft } from './core.js';
import { useTicket, useHardDay, ticketsLeft } from './actions.js';
import { chip, icon, clear, h } from './ui.js';
import { fmtClock } from './dates.js';
import { nextTask } from './plan.js';
import { save } from './store.js';

const q = new URLSearchParams(location.search);
const domain = q.get('d') || 'trang này';

async function main() {
  await load();
  const st = state();
  document.documentElement.dataset.theme = st.settings.theme === 'system' ? '' : st.settings.theme;
  document.getElementById('orb').append(icon('lock', 44));

  const render = () => {
    const lk = computeLock(st);
    const d = getDay();
    document.getElementById('title').textContent = lk.locked ? `${domain} đang bị khóa` : `${domain} đã mở`;
    document.getElementById('coach').textContent = lk.locked ? coachSay('blocked', { site: domain }) : coachSay('done');
    const c = st.settings.contract;
    document.getElementById('contract').textContent = c ? `Hợp đồng của bạn: “${c}”` : '';
    const meta = clear(document.getElementById('meta'));
    meta.append(chip(`Còn ${daysLeft()} ngày`), chip(`Nhiệm vụ ${d.sessions}/${st.settings.sessionsRequired} phiên`));
    if (lk.reason === 'pass') meta.append(chip(`Vé còn ${fmtClock((lk.until - Date.now()) / 1000)}`, 'warn'));
    const learn = document.getElementById('learn');
    if (!lk.locked && domain !== 'trang này') { learn.textContent = `Mở lại ${domain}`; learn.href = `https://${domain}`; learn.classList.remove('accent'); }
    const nt = nextTask(st, d);
    if (lk.locked) document.getElementById('learn').textContent = `Làm ${nt.label} (~${nt.minutes} phút)`;
    document.getElementById('ticket').textContent = `Vé khẩn cấp (còn ${ticketsLeft()})`;
    const it = st.settings.ifThen[0];
    document.getElementById('ifthen').textContent = it ? `Nếu–Thì của bạn: nếu ${it.if} → ${it.then}` : '';
    // Focus: đang trong phiên tập trung thì ưu tiên thông điệp của Focus
    const fb = focusBlock(st, Date.now());
    const fh = document.getElementById('fhint');
    const isYt = /(^|\.)(youtube\.com|youtu\.be)$/.test(domain);
    if (fb.on) {
      const mins = Math.max(1, Math.ceil((fb.until - Date.now()) / 60000));
      const paused = st.focus.status === 'paused';
      meta.append(chip(paused ? 'Focus đang tạm dừng' : `Focus còn ${mins} phút`, 'warn'));
      if (!lk.locked) {
        document.getElementById('title').textContent = `${domain} đang bị chặn trong lúc Focus`;
        document.getElementById('coach').textContent = paused ? 'Tạm dừng không mở được trang giải trí. Tiếp tục tập trung nhé.' : `Còn khoảng ${mins} phút nữa là xong phiên. Cố lên, xong rồi mới được giải lao.`;
        learn.textContent = 'Về trang Focus'; learn.href = 'app.html#/focus';
        for (const id of ['game', 'ticket', 'hard']) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
        const tr = document.getElementById('ticket'); if (tr && tr.parentElement) tr.parentElement.classList.add('hidden');
      }
      fh.classList.remove('hidden');
      fh.textContent = isYt ? 'Muốn nghe nhạc học bài? Copy link YouTube rồi dán vào trang Focus, nhạc sẽ phát ngay trong đó.' : 'Trang này bị chặn tới khi hết phiên Focus.';
    } else fh.classList.add('hidden');
  };
  getDay().blockedViews = (getDay().blockedViews || 0) + 1; save('days');
  render();
  setInterval(render, 5000);
  watch(render);
  document.getElementById('ticket').addEventListener('click', async () => { if (await useTicket()) render(); });
  document.getElementById('hard').addEventListener('click', async () => { if (await useHardDay()) render(); });
}
main();
void h;
