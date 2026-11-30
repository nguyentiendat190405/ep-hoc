import { h, icon, chip, progress } from '../ui.js';
import { state, getDay, todayKey, planDayFor } from '../store.js';
import { computeLock } from '../lock.js';
import { levelFromXp, levelProgress, dailyGoal, coachSay, daysLeft } from '../core.js';
import { stats as srsStats } from '../srs.js';
import { addDays, fmtDay } from '../dates.js';
import { planForToday, sessionKind, KIND_LABEL } from './session.js';
import { useTicket, ticketsLeft, quickLeft, callsLeft } from '../actions.js';
import * as C from '../course.js';

export async function home(root) {
  const st = state(), s = st.settings, d = getDay();
  const lk = computeLock(st);
  const L = levelFromXp(st.profile.xp);
  const sr = srsStats();
  const pd = planDayFor();
  const plan = planForToday();
  const kind = sessionKind();
  const nextLabel = d.questDone ? 'Làm phiên thưởng' : `Bắt đầu phiên ${kind}`;

  const sessRow = (i, label) => {
    const done = d.sessions > i, now = d.sessions === i;
    return h('div', { class: 'task-row' }, h('span', { class: 'dot ' + (done ? 'done' : now ? 'now' : '') }, done ? icon('check', 13) : null), h('span', { style: { opacity: done ? .7 : 1 }, text: label }));
  };
  const grid = h('div', { class: 'daygrid' });
  for (let i = 0; i < 14; i++) {
    const k = addDays(st.profile.sprintStart, i), x = st.days[k];
    grid.append(h('div', { class: 'daycell' + (x && (x.questDone || x.minDone || x.streakDay) ? ' on' : '') + (k === todayKey() ? ' today' : ''), text: String(i + 1), title: fmtDay(k) }));
  }
  const lp = levelProgress(st.profile.xp), goal = dailyGoal(), earned = Math.min(goal, d.earned || 0);
  const stat = (ico, tint, n, l) => h('div', { class: 'card stat', style: { '--tint': tint } }, h('div', { class: 'stat-ico' }, icon(ico, 20)), h('div', { class: 'n', text: String(n) }), h('div', { class: 'l', text: l }));

  // thẻ lộ trình
  let pathCard = null;
  try {
    const cid = C.activeCourseId(), c = await C.loadCourse(cid), pg = C.courseProgress(c), nx = C.nextLesson(c), m = C.COURSE_META[cid];
    pathCard = h('a', { class: 'course-card', href: nx ? `#/path/${cid}/lesson/${nx.lesson.id}` : `#/path/${cid}`, style: { '--tint': m.tint } },
      h('div', { class: 'ring', style: { '--p': pg.pct, '--tint': m.tint }, 'data-t': pg.pct + '%' }),
      h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'eyebrow', style: { '--tab': m.tint }, text: 'Lộ trình · ' + m.short }), h('strong', { style: { fontSize: '17px', display: 'block' }, text: nx ? nx.lesson.title : 'Đã xong tất cả bài học' }), h('div', { class: 'small muted', text: `${pg.done}/${pg.total} bài học` })),
      h('span', { class: 'btn sm accent', text: nx ? 'Học tiếp' : 'Xem' }));
  } catch (e) { console.warn('course card', e); }

  root.append(
    h('div', { class: 'page-head' },
      h('div', {}, h('div', { class: 'eyebrow', text: pd >= 1 && pd <= 14 ? `Ngày ${pd}/14 · còn ${daysLeft()} ngày tới kỳ thi` : `Còn ${daysLeft()} ngày tới kỳ thi` }), h('h1', { text: `Chào ${s.name}` })),
      h('div', { class: 'row gap' }, h('span', { class: 'pill fire' }, icon('flame', 15), `${st.streak.current} ngày`), h('span', { class: 'pill xp' }, icon('bolt', 15), `${st.profile.xp} XP · Lv${L}`))),
    st.__broke ? h('div', { class: 'card', style: { borderColor: 'var(--warn)', marginBottom: '16px' } }, h('p', { class: 'muted', style: { margin: 0 }, text: coachSay('comeback') })) : null,
    h('div', { class: 'card hero-bold' },
      h('div', { class: 'row between' }, h('h2', { text: 'Nhiệm vụ hôm nay' }), chip(`${d.sessions}/${s.sessionsRequired} phiên`)),
      sessRow(0, KIND_LABEL.A), s.sessionsRequired >= 2 ? sessRow(1, KIND_LABEL.B) : null, sessRow(Math.max(2, s.sessionsRequired), KIND_LABEL.C + ' (thưởng)'),
      plan && plan.note ? h('p', { class: 'small muted', style: { marginTop: '8px' }, text: 'Hôm nay: ' + plan.note }) : null,
      h('p', { class: 'coach-line', style: { margin: '10px 0 16px' }, text: '“' + coachSay(d.questDone ? 'done' : new Date().getHours() >= 20 ? 'evening' : 'open') + '”' }),
      h('div', { class: 'row gap wrap' },
        h('a', { class: 'btn sun big', href: '#/session' }, icon('play', 16), nextLabel),
        h('a', { class: 'btn', href: '#/lazy', text: 'Ngày lười' }),
        lk.locked && quickLeft() > 0 ? h('a', { class: 'btn', href: '#/quick', text: `Phiên nhanh 3 phút` }) : null,
        s.enforce.enabled && callsLeft() > 0 || st.lock.callPending ? h('a', { class: 'btn', href: '#/call', text: st.lock.callPending ? 'Cuộc gọi đang mở' : 'Cuộc gọi / việc thật' }) : null)),
    h('div', { style: { height: '16px' } }), pathCard,
    h('div', { style: { height: '16px' } }),
    h('div', { class: 'grid g2' },
      h('a', { class: 'course-card', href: '#/chat', style: { '--tint': 'var(--c-chat)' } }, h('div', { class: 'stat-ico', style: { '--tint': 'var(--c-chat)', margin: 0 } }, icon('chat', 22)), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'eyebrow', style: { '--tab': 'var(--c-chat)' }, text: 'Mới · Chat bạn bè' }), h('strong', { style: { fontSize: '16px', display: 'block' }, text: 'Nhắn tin như bạn bè thật' }), h('div', { class: 'small muted', text: 'Mỹ, Anh, Úc, Singapore, Trung, Đài Loan' }))),
      h('a', { class: 'course-card', href: '#/rewards', style: { '--tint': 'var(--c-rw)' } }, h('div', { class: 'stat-ico', style: { '--tint': 'var(--c-rw)', margin: 0 } }, icon('gift', 22)), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'eyebrow', style: { '--tab': 'var(--c-rw)' }, text: 'Phần thưởng' }), h('strong', { style: { fontSize: '16px', display: 'block' }, text: st.rewards.rolls ? `${st.rewards.rolls} túi mù đang chờ bạn` : 'Lên cấp để nhận túi mù' }), h('div', { class: 'small muted', text: `${Object.keys(st.rewards.pets).filter((k) => k !== 'cosmic').length}/10 thú cưng đã sưu tầm` })))),
    h('div', { style: { height: '16px' } }),
    h('a', { class: 'course-card', href: '#/focus', style: { '--tint': 'var(--c-focus)' } }, h('div', { class: 'stat-ico', style: { '--tint': 'var(--c-focus)', margin: 0 } }, icon('timer', 22)), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'eyebrow', style: { '--tab': 'var(--c-focus)' }, text: 'Mới · Focus' }), h('strong', { style: { fontSize: '16px', display: 'block' }, text: (st.focus || {}).status && st.focus.status !== 'idle' ? 'Đang trong phiên Focus' : 'Học theo Pomodoro, có nhạc lofi' }), h('div', { class: 'small muted', text: `Hôm nay ${((st.focus.log || {})[todayKey()] || {}).min || 0} phút tập trung · chặn mạng xã hội, nghe nhạc YouTube ngay trong Focus` }))),
    h('div', { style: { height: '16px' } }),
    h('div', { class: 'grid g4' }, stat('layers', '#A22E27', sr.due, 'Thẻ cần ôn'), stat('check', '#12A85F', `${sr.mastered}/${sr.total}`, 'Đã thuộc / đã học'), stat('bolt', '#F79009', st.profile.bestCombo, 'Combo kỷ lục'), stat('flame', '#FF6B2B', st.streak.best, 'Chuỗi dài nhất')),
    h('div', { style: { height: '16px' } }),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card stack' }, h('div', { class: 'row between' }, h('strong', { text: 'Chuỗi 14 ngày' }), h('span', { class: 'small muted', text: L >= 200 ? 'Cấp tối đa' : `Lv${L} → Lv${L + 1}: ${lp.into}/${lp.need} XP` })), grid, progress(lp.pct),
        h('div', { class: 'row between small' }, h('span', { class: earned >= goal ? '' : 'muted', text: earned >= goal ? 'Hôm nay đã giữ chuỗi' : `Mục tiêu giữ chuỗi hôm nay: ${earned}/${goal} XP` }), h('a', { href: '#/rewards', text: st.rewards.rolls ? `${st.rewards.rolls} túi mù đang chờ` : 'Phần thưởng' })), progress((earned / goal) * 100, earned >= goal ? '' : 'bar-sun'),
        s.ifThen.length ? h('div', { class: 'small muted' }, h('strong', { text: 'Nếu–Thì: ' }), s.ifThen.map((x) => `nếu ${x.if} → ${x.then}`).join(' · ')) : null),
      h('div', { class: 'card stack' }, h('strong', { text: 'Game 1 phút' }),
        h('div', { class: 'row gap wrap' }, h('a', { class: 'btn sm', href: '#/games/reflex10', text: 'Phản xạ 10s' }), h('a', { class: 'btn sm', href: '#/games/race60', text: 'Đua 60s' }), h('a', { class: 'btn sm', href: '#/games/cloze', text: 'Điền từ' }), h('a', { class: 'btn sm', href: '#/games/builder', text: 'Xếp câu' })),
        h('div', { class: 'row gap small muted' }, icon('lock', 14), h('span', { text: lk.locked ? `Đang chặn ${s.enforce.blocklist.length} trang` : lk.reason === 'off' ? 'Chặn đang tắt' : lk.reason === 'pass' ? 'Vé khẩn cấp đang mở' : 'Hôm nay đã mở khóa' }),
          lk.locked && ticketsLeft() > 0 ? h('button', { class: 'link', text: `Vé khẩn cấp (${ticketsLeft()})`, onclick: () => useTicket() }) : null))));
}
