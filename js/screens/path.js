// Lộ trình: danh sách khóa, chặng, bài học, bài kiểm tra.
import { h, clear, chip, icon, toast } from '../ui.js';
import { state, save } from '../store.js';
import * as C from '../course.js';
import { award } from '../core.js';
import { runSet, revealBox } from './runner.js';
import { pageHead, finishScreen } from './common.js';

const DIST = { reference_only: 'Chỉ tham khảo, mở ở trang gốc', open_access: 'Truy cập mở' };
const COVER = { local_plus_external: 'Học trong app + tài liệu ngoài', external_depth_gap: 'Cần thêm tài liệu ngoài để học sâu', local: 'Học trong app' };
const LV = ['Chưa luyện', 'Đã luyện', 'Làm được trên bài mới'];

function dots(course, objIds) {
  return h('span', { class: 'obj-dots', title: objIds.map((o) => `${(course.objectives[o] || {}).title || o}: ${LV[C.objectiveLevel(course, o)]}`).join('\n') },
    objIds.map((o) => h('i', { class: ['', 'p', 'f'][C.objectiveLevel(course, o)] })));
}

// ---------- danh sách khóa ----------
export async function pathScreen(root, args) {
  if (args[0] && C.COURSE_IDS.includes(args[0])) return courseScreen(root, args);
  const act = C.activeCourseId();
  root.append(pageHead('Lộ trình học', 'Chọn khóa và học theo chặng'),
    h('p', { class: 'muted', style: { maxWidth: '640px' }, text: 'Mỗi khóa chia thành chặng nhỏ: học một bài, làm bài luyện, rồi làm bài mới để biết mình thật sự làm được chưa. Không có quy đổi sang điểm thi, vì bộ câu tự soạn chưa đủ để làm việc đó.' }));
  const list = h('div', { class: 'stack' });
  root.append(list);
  for (const id of C.COURSE_IDS) {
    const c = await C.loadCourse(id), m = C.COURSE_META[id], pg = C.courseProgress(c);
    const ring = h('div', { class: 'ring', style: { '--p': pg.pct, '--tint': m.tint }, 'data-t': pg.pct + '%' });
    list.append(h('a', { class: 'course-card', href: '#/path/' + id, style: { '--tint': m.tint } }, ring,
      h('div', { style: { flex: 1 } }, h('div', { class: 'row gap' }, h('strong', { style: { fontSize: '18px' }, text: c.manifest.title }), id === act ? chip('Đang học', 'acc') : null),
        h('div', { class: 'muted', text: m.blurb }), h('div', { class: 'small muted', text: `${c.stages.length} chặng · ${pg.done}/${pg.total} bài học` })),
      icon('play', 18)));
  }
}

// ---------- một khóa ----------
async function courseScreen(root, args) {
  const id = args[0], sub = args[1];
  const c = await C.loadCourse(id);
  if (sub === 'lesson') return lessonScreen(root, c, args.slice(2).join('/'));
  if (sub === 'test') return testScreen(root, c, args.slice(2).join('/'));
  const m = C.COURSE_META[id], p = C.prog(id), pg = C.courseProgress(c), cur = C.currentStage(c);
  const nx = C.nextLesson(c);
  root.append(h('div', { class: 'page-head' }, h('div', {}, h('a', { class: 'link small', href: '#/path', text: '← Tất cả khóa' }), h('h1', { text: c.manifest.title })),
    h('div', { class: 'row gap' }, chip(`${pg.done}/${pg.total} bài`), state().profile.course === id ? chip('Đang học', 'acc') : h('button', { class: 'btn sm', text: 'Chọn làm khóa chính', onclick: async () => { state().profile.course = id; await save('profile'); toast('Đã chọn làm khóa chính'); location.reload(); } }))));
  root.append(h('div', { class: 'card hero-bold stack' }, h('div', { class: 'eyebrow', style: { color: 'rgba(255,255,255,.8)' }, text: nx ? 'Bài tiếp theo' : 'Đã xong tất cả bài học' }),
    nx ? h('h2', { text: nx.lesson.title }) : h('h2', { text: 'Bạn đã đi hết lộ trình. Hãy làm các bài kiểm tra bên dưới để rà lại.' }),
    nx && nx.stage ? h('div', { class: 'small muted', text: nx.stage.title }) : null,
    nx ? h('div', { class: 'row' }, h('a', { class: 'btn sun big', href: `#/path/${id}/lesson/${nx.lesson.id}`, text: 'Học tiếp' })) : null));
  if (id === 'ielts') {
    root.append(h('div', { class: 'card row between', style: { marginTop: '16px' } }, h('div', {}, h('strong', { text: 'Hình thức thi' }), h('div', { class: 'muted small', text: 'Chọn để chỉ hiện các câu đúng hình thức của bạn.' })),
      h('div', { class: 'seg' }, ['academic', 'general_training'].map((t) => h('button', { class: p.track === t ? 'on' : '', text: t === 'academic' ? 'Academic' : 'General Training', onclick: () => { p.track = t; save('courses'); location.reload(); } })))));
  }
  const honest = c.manifest.coverage ? h('details', { class: 'card', style: { marginTop: '16px' } }, h('summary', { class: 'muted small', text: 'Phạm vi và mức độ tin cậy của khóa' }),
    h('p', { class: 'small', text: c.manifest.coverage }), h('p', { class: 'small muted', text: 'Câu hỏi và bài học do biên soạn riêng, đang chờ biên tập chuyên môn. Đây không phải đề thi chính thức, nên app không hiển thị điểm quy đổi hay kết luận "đạt".' })) : null;
  root.append(honest);

  const tl = h('div', { style: { marginTop: '22px' } });
  c.stages.forEach((s, i) => {
    const st = C.stageStats(c, s), isCur = s.id === cur.id;
    const body = h('div', { class: 'stack' });
    const det = h('details', { class: 'card', open: isCur ? true : undefined });
    det.append(h('summary', { style: { cursor: 'pointer', listStyle: 'none' } }, h('div', { class: 'row between' }, h('div', {}, h('strong', { style: { fontSize: '17px' }, text: s.title }), h('div', { class: 'small muted', text: `${st.done}/${st.total} bài · ${st.checks}/${st.checkTotal} kiểm tra` })), chip(st.complete ? 'Xong' : isCur ? 'Đang học' : 'Sắp tới', st.complete ? 'good' : isCur ? 'acc' : ''))), body);
    if (s.exitTask) body.append(h('div', { class: 'model-box', style: { marginTop: '12px' } }, h('div', { class: 'eyebrow', text: 'Nhiệm vụ cuối chặng' }), h('div', { text: s.exitTask })));
    body.append(h('div', { class: 'stack' }, (s.lessonIds || []).map((lid) => { const l = c.lessons[lid]; if (!l) return null; return h('a', { class: 'lesson-row', href: `#/path/${id}/lesson/${lid}` }, h('span', { class: 'dot ' + (p.lessons[lid] ? 'done' : '') }, p.lessons[lid] ? icon('check', 13) : null), h('span', { style: { flex: 1 }, text: l.title }), dots(c, l.objectiveIds || [])); })));
    const mat = s.materials;
    if (mat) {
      const links = (mat.sourceIds || []).map((sid) => c.sources[sid]).filter(Boolean);
      body.append(h('div', { class: 'card', style: { background: 'var(--surface-2)', boxShadow: 'none' } }, h('div', { class: 'eyebrow', text: 'Tài liệu nên học cùng' }),
        mat.instructionsVi ? h('p', { class: 'small', style: { margin: '6px 0' }, text: mat.instructionsVi }) : null,
        h('div', { class: 'small muted', text: COVER[mat.coverage] || mat.coverage || '' }),
        h('ul', { class: 'small' }, links.map((src) => h('li', {}, src.url ? h('a', { href: src.url, target: '_blank', rel: 'noopener', text: src.title }) : h('span', { text: src.title }), h('span', { class: 'muted', text: ` · ${src.publisher || ''}${src.distribution ? ' · ' + (DIST[src.distribution] || src.distribution) : ''}` }))))));
    }
    if ((s.assessmentIds || []).length) body.append(h('div', { class: 'row gap wrap' }, s.assessmentIds.map((aid) => { const a = c.assessments[aid]; if (!a) return null; return h('a', { class: 'btn sm' + (p.tests[aid] ? '' : ' accent'), href: `#/path/${id}/test/${aid}`, text: (p.tests[aid] ? '✓ ' : '') + (a.title || 'Kiểm tra') }); })));
    tl.append(h('div', { class: 'stage' }, h('div', {}, h('div', { class: 'stage-no ' + (st.complete ? 'done' : isCur ? 'now' : '') }, st.complete ? icon('check', 20) : String(i + 1)), i < c.stages.length - 1 ? h('div', { class: 'stage-line', style: { height: '100%' } }) : null), det));
  });
  root.append(tl);

  if (c.extraLessons.length) root.append(h('h2', { style: { marginTop: '28px' }, text: 'Bài học nâng cao' }), h('div', { class: 'stack' }, c.extraLessons.map((l) => h('a', { class: 'lesson-row', href: `#/path/${id}/lesson/${l.id}` }, h('span', { class: 'dot ' + (p.lessons[l.id] ? 'done' : '') }, p.lessons[l.id] ? icon('check', 13) : null), h('span', { style: { flex: 1 }, text: l.title }), dots(c, l.objectiveIds || [])))));
  if (c.extraAssessments.length) root.append(h('h2', { style: { marginTop: '28px' }, text: 'Kiểm tra theo kỹ năng' }), h('div', { class: 'row gap wrap' }, c.extraAssessments.map((a) => h('a', { class: 'btn sm', href: `#/path/${id}/test/${a.id}`, text: (p.tests[a.id] ? '✓ ' : '') + a.title }))));
  void m;
}

// ---------- bài học ----------
async function lessonScreen(root, c, lid) {
  const l = c.lessons[lid];
  if (!l) return root.append(h('div', { class: 'card', text: 'Không tìm thấy bài học.' }));
  const back = `#/path/${c.id}`;
  const practice = C.lessonPractice(c, l), check = C.lessonCheck(c, l);
  const srcs = (l.sourceIds || []).map((s) => c.sources[s]).filter(Boolean);
  root.append(h('div', { class: 'page-head' }, h('div', {}, h('a', { class: 'link small', href: back, text: '← ' + c.manifest.title }), h('h1', { text: l.title }))));
  const body = h('div', { class: 'stack' });
  root.append(body);
  body.append(h('div', { class: 'card stack' }, h('div', { class: 'eyebrow', text: 'Bài học' }), h('p', { style: { fontSize: '17px', margin: 0 }, text: l.explanationVi }),
    l.workedExample ? h('div', { class: 'model-box' }, h('div', { class: 'eyebrow', text: 'Ví dụ' }), h('div', { text: l.workedExample })) : null,
    (l.studySteps || []).length ? h('div', {}, h('div', { class: 'eyebrow', text: 'Cách học' }), h('ol', {}, l.studySteps.map((s) => h('li', { text: s })))) : null,
    srcs.length ? h('div', { class: 'small muted' }, 'Nguồn tham khảo: ', srcs.map((s, i) => [i ? ' · ' : '', s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener', text: s.title }) : s.title])) : null));
  const go = h('div', { class: 'row gap wrap' });
  body.append(go);
  async function runPractice() {
    const res = await runSet(root, c, practice, { mode: 'practice', onItem: (it, r) => C.recordItem(c, it, r.score, 'practice') });
    if (!res) return;
    C.markLesson(c, lid); award(20);
    clear(root);
    const host = h('div'); root.append(host);
    await finishScreen(host, { title: 'Xong bài luyện', lines: ['Kế tiếp: làm bài mới để biết mình có làm được khi không còn gợi ý.'], label: check.length ? 'Làm bài mới' : 'Về lộ trình' });
    check.length ? runCheck() : (location.hash = back);
  }
  async function runCheck() {
    const res = await runSet(root, c, check, { mode: 'check', onItem: (it, r) => C.recordItem(c, it, r.score, 'check') });
    if (!res) return;
    const scored = res.filter((r) => r.score !== null);
    const good = scored.filter((r) => r.score >= 0.67).length;
    award(15 * good);
    clear(root);
    const host = h('div'); root.append(host);
    await finishScreen(host, { title: scored.length ? `Bài mới: ${good}/${scored.length}` : 'Xong bài mới', lines: [good === scored.length && scored.length ? 'Bạn làm được kỹ năng này khi không còn gợi ý.' : 'Chưa chắc tay. Đọc lại bài học, sửa 1 lỗi rồi làm lại vào ngày mai.', 'Kết quả được ghi theo mục tiêu của bài, không quy đổi điểm thi.'], label: 'Về lộ trình' });
    location.hash = back;
  }
  go.append(practice.length ? h('button', { class: 'btn accent big', text: `Làm bài luyện (${practice.length} câu)`, onclick: runPractice }) : null, check.length ? h('button', { class: 'btn big', text: 'Làm bài mới ngay', onclick: runCheck }) : null,
    !practice.length ? h('button', { class: 'btn', text: 'Đánh dấu đã đọc', onclick: () => { C.markLesson(c, lid); location.hash = back; } }) : null);
}

// ---------- bài kiểm tra ----------
async function testScreen(root, c, aid) {
  const a = c.assessments[aid];
  const back = `#/path/${c.id}`;
  if (!a) return root.append(h('div', { class: 'card', text: 'Không tìm thấy bài kiểm tra.' }));
  const items = a.itemIds.map((i) => c.items[i]).filter((it) => it && C.itemFits(c, it));
  root.append(pageHead('Kiểm tra', a.title));
  const host = h('div'); root.append(host);
  await new Promise((res) => host.append(h('div', { class: 'card hero stack' }, h('p', { text: `${items.length} câu. Không báo đúng/sai từng câu, kết quả và lời giải hiện ở cuối. Kết quả báo theo mục tiêu, không quy đổi điểm thi.` }), a.official === false ? h('p', { class: 'muted small', text: 'Đây là bài tự soạn, không phải đề thi chính thức.' }) : null, h('div', { class: 'row end' }, h('button', { class: 'btn accent', text: 'Bắt đầu', onclick: res })))));
  const res = await runSet(host, c, items, { defer: true, onItem: (it, r) => C.recordItem(c, it, r.score, it.purpose === 'mock' ? 'mock' : 'check') });
  if (!res) return;
  const p = C.prog(c.id);
  const scored = res.filter((r) => r.score !== null), good = scored.filter((r) => r.score >= 0.67).length;
  p.tests[aid] = { day: new Date().toISOString().slice(0, 10), good, total: scored.length };
  await save('courses'); award(30);
  clear(host);
  host.append(h('div', { class: 'card hero stack' }, h('div', { class: 'eyebrow', text: 'Kết quả' }), h('h2', { text: scored.length ? `${good}/${scored.length} câu đạt` : 'Đã hoàn thành' }), h('p', { class: 'muted', text: 'Xem lại từng câu bên dưới. Câu tự luận dùng điểm tự chấm theo tiêu chí.' })),
    ...res.map((r, i) => h('div', { class: 'card stack', style: { marginTop: '12px' } }, h('div', { class: 'row between' }, h('strong', { text: `Câu ${i + 1}` }), r.score === null ? chip('Không tính') : chip(r.score >= 0.67 ? 'Đạt' : 'Chưa đạt', r.score >= 0.67 ? 'good' : 'bad')),
      h('div', { class: 'prompt-box', style: { fontSize: '15px' }, text: r.item.prompt }),
      r.review && r.review.picked !== undefined && !r.review.self ? h('div', { class: 'small', text: `Bạn chọn: ${r.review.picked}${r.review.right !== undefined ? ` · Đáp án: ${r.review.right}` : ''}` }) : null,
      ...(r.review ? revealBox(r.review.exp || []) : []))),
    h('div', { class: 'row end' }, h('a', { class: 'btn accent', href: back, text: 'Về lộ trình' })));
}
