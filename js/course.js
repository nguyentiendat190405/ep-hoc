// Lộ trình học: nạp khóa (chặng, bài học, câu hỏi, rubric, đề kiểm tra) từ packs/courses/<id>/.
import { state, save, todayKey } from './store.js';

export const COURSE_IDS = ['toeic-sw', 'toeic-lr', 'ielts', 'hsk2', 'hsk3'];
export const COURSE_META = {
  'toeic-sw': { short: 'TOEIC Nói–Viết', tint: '#A22E27', icon: 'mic', blurb: 'Từ nhập môn đến Speaking 11 câu, Writing 8 câu.' },
  'toeic-lr': { short: 'TOEIC Nghe–Đọc', tint: '#3B82F6', icon: 'ear', blurb: 'Part 1–7, tăng dần độ dài và tốc độ.' },
  ielts: { short: 'IELTS', tint: '#EC4899', icon: 'globe', blurb: 'Bốn kỹ năng, chọn Academic hoặc General Training.' },
  hsk2: { short: 'HSK hệ cũ 1–6', tint: '#F97316', icon: 'hanzi', blurb: 'Giáo trình và đề theo cấp 1–6.' },
  hsk3: { short: 'HSK 3.0', tint: '#EF4444', icon: 'hanzi', blurb: 'Cấp 1–9 theo đề cương 2025-11.' },
};

const cache = {};
async function readJsonl(url) {
  const t = await (await fetch(url)).text();
  return t.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}
const idx = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
export const assetUrl = (courseId, path) => chrome.runtime.getURL(`packs/courses/${courseId}/${path}`);

export async function loadCourse(id) {
  if (cache[id]) return cache[id];
  const base = chrome.runtime.getURL(`packs/courses/${id}/`);
  const manifest = await (await fetch(base + 'manifest.json')).json();
  const [stages, lessons, items, objectives, rubrics, assessments, sources] = await Promise.all(
    ['curriculum', 'lessons', 'items', 'objectives', 'rubrics', 'assessments', 'sources'].map((n) => readJsonl(base + n + '.jsonl')));
  const c = { id, manifest, meta: COURSE_META[id], stages, lessonList: lessons, lessons: idx(lessons), itemList: items, items: idx(items), objectives: idx(objectives), rubrics: idx(rubrics), assessments: idx(assessments), assessmentList: assessments, sources: idx(sources) };
  const inStage = new Set(stages.flatMap((s) => s.lessonIds || []));
  c.extraLessons = lessons.filter((l) => !inStage.has(l.id));
  const inStageA = new Set(stages.flatMap((s) => s.assessmentIds || []));
  c.extraAssessments = assessments.filter((a) => !inStageA.has(a.id));
  cache[id] = c;
  return c;
}

// ---- tiến độ ----
export const prog = (id) => {
  const all = state().courses;
  if (!all[id]) all[id] = { lessons: {}, items: {}, tests: {}, track: 'academic' };
  return all[id];
};
export function recordItem(course, item, score, mode) { // score 0..1 hoặc null (không tính)
  const p = prog(course.id);
  const e = (p.items[item.id] = p.items[item.id] || { n: 0, best: 0, last: 0, mode });
  e.n++; e.last = score; e.best = Math.max(e.best, score ?? 0); e.mode = mode; e.day = todayKey();
  if (score !== null && score !== undefined) { const f = (e.hist = e.hist || []); f.push(score >= 0.67 ? 1 : 0); if (f.length > 10) f.shift(); }
  save('courses');
}
export function markLesson(course, lessonId) { prog(course.id).lessons[lessonId] = Date.now(); save('courses'); }

export function trackOf(course) { return course.id === 'ielts' ? prog('ielts').track : null; }
export function itemFits(course, it) {
  const t = trackOf(course);
  if (!t) return true;
  return !it.track || it.track === 'shared' || it.track === t;
}
export function itemsFor(course, objIds, purpose) {
  return course.itemList.filter((it) => it.purpose === purpose && itemFits(course, it) && (it.objectiveIds || []).some((o) => objIds.includes(o)));
}
export function lessonPractice(course, lesson) {
  const ids = (lesson.practiceItemIds || []).map((i) => course.items[i]).filter(Boolean);
  return ids.filter((it) => itemFits(course, it));
}
export function lessonCheck(course, lesson) { return itemsFor(course, lesson.objectiveIds || [], 'check').slice(0, 3); }

// 0 chưa, 1 đã luyện, 2 làm được trên bài mới
export function objectiveLevel(course, objId) {
  const p = prog(course.id);
  let lv = 0;
  for (const it of course.itemList) {
    if (!(it.objectiveIds || []).includes(objId)) continue;
    const e = p.items[it.id];
    if (!e) continue;
    if (it.purpose === 'practice') lv = Math.max(lv, 1);
    else if ((it.purpose === 'check' || it.purpose === 'mock') && e.best >= 0.67) lv = 2;
    else lv = Math.max(lv, 1);
  }
  return lv;
}
export function stageStats(course, stage) {
  const p = prog(course.id);
  const lessons = stage.lessonIds || [];
  const done = lessons.filter((l) => p.lessons[l]).length;
  const checks = (stage.assessmentIds || []).filter((a) => p.tests[a]).length;
  const total = lessons.length + (stage.assessmentIds || []).length;
  return { done, total: lessons.length, checks, checkTotal: (stage.assessmentIds || []).length, pct: total ? Math.round(((done + checks) / total) * 100) : 0, complete: done === lessons.length && checks === (stage.assessmentIds || []).length };
}
export function currentStage(course) {
  for (const s of course.stages) if (!stageStats(course, s).complete) return s;
  return course.stages[course.stages.length - 1];
}
export function nextLesson(course) {
  const p = prog(course.id);
  for (const s of course.stages) for (const l of s.lessonIds || []) if (!p.lessons[l]) return { stage: s, lesson: course.lessons[l] };
  for (const l of course.extraLessons) if (!p.lessons[l.id]) return { stage: null, lesson: l };
  return null;
}
export function courseProgress(course) {
  const p = prog(course.id);
  const all = [...course.stages.flatMap((s) => s.lessonIds || []), ...course.extraLessons.map((l) => l.id)];
  const done = all.filter((l) => p.lessons[l]).length;
  return { done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 0 };
}
export function defaultCourse() {
  const t = state().settings.examType;
  return t === 'LR' ? 'toeic-lr' : 'toeic-sw';
}
export const activeCourseId = () => state().profile.course || defaultCourse();
