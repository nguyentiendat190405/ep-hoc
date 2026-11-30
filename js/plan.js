// Nhãn việc cần làm cụ thể (dùng ở trang chặn và popup).
export const KIND_LABEL = { A: 'Phiên A · ôn → học → game', B: 'Phiên B · Speaking/Writing', C: 'Phiên thưởng C · nghe + EQ/phản biện' };
export function nextTask(st, day) {
  const n = (day && day.sessions) || 0;
  const kind = n === 0 ? 'A' : n === 1 ? 'B' : 'C';
  const need = Math.max(0, st.settings.sessionsRequired - n);
  return { kind, label: KIND_LABEL[kind], minutes: st.settings.sessionMinutes, need };
}
