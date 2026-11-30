export function normalize(s) {
  return String(s || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}
export function similarity(a, b) {
  const x = normalize(a), y = normalize(b);
  const mx = Math.max(x.length, y.length);
  if (!mx) return 1;
  return 1 - levenshtein(x, y) / mx;
}
export function wordCount(s) {
  const t = String(s || '').trim();
  return t ? t.split(/\s+/).length : 0;
}
// So khớp từ theo gốc: "approve" khớp "approved", "approves", "approving".
export function stemOf(w) {
  w = normalize(w).split(' ')[0];
  if (w.length > 4) w = w.replace(/(ing|ed|es|s|e|d|y)$/, '');
  return w;
}
export function containsWord(text, word) {
  const st = stemOf(word);
  return normalize(text).split(' ').some((t) => t.startsWith(st) && t.length <= word.length + 4);
}
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function sample(arr, n) {
  return shuffle(arr).slice(0, n);
}
export function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
// Gõ đúng: từ >=5 ký tự cho lệch 1 ký tự.
export function typedMatches(typed, answer) {
  const a = normalize(typed), b = normalize(answer);
  if (a === b) return true;
  return b.length >= 5 && levenshtein(a, b) <= 1;
}
