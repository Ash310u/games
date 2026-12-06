// Pure typing-test maths shared by every game. Monkeytype-compatible:
// wpm counts characters of correctly typed words (plus their spaces) / 5 per minute.

export function liveStats(st, now = performance.now()) {
  const end = st.status === 'done' ? st.end : now;
  const secs = st.status === 'idle' ? 0 : Math.max(0.001, (end - st.start) / 1000);
  let correct = 0, raw = 0;
  for (let i = 0; i < st.history.length; i++) {
    const w = st.words[i], inp = st.history[i];
    raw += inp.length + 1;
    if (inp === w) correct += w.length + 1;
  }
  const w = st.words[st.wi] || '';
  let p = 0;
  while (p < st.input.length && st.input[p] === w[p]) p++;
  if (p === st.input.length) correct += p;
  raw += st.input.length;
  const mins = secs / 60;
  const keys = st.correctKeys + st.wrongKeys;
  return {
    secs,
    wpm: secs < 1 ? 0 : correct / 5 / mins,
    raw: secs < 1 ? 0 : raw / 5 / mins,
    acc: keys ? (100 * st.correctKeys) / keys : 100,
  };
}

// correct / incorrect / extra / missed characters across the whole run
export function charBreakdown(st) {
  const r = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
  const all = [...st.history, st.input];
  all.forEach((inp, i) => {
    const w = st.words[i];
    if (i === all.length - 1 && !inp) return;
    const n = Math.max(w.length, inp.length);
    for (let j = 0; j < n; j++) {
      if (j >= w.length) r.extra++;
      else if (j >= inp.length) { if (i < all.length - 1) r.missed++; }
      else if (inp[j] === w[j]) r.correct++;
      else r.incorrect++;
    }
  });
  return r;
}

// Fractional position in the word stream: finished words + share of the current one.
export function wordProgress(st, cap = 0.85) {
  const w = st.words[st.wi] || 'x';
  return st.wi + (Math.min(st.input.length, w.length) / w.length) * cap;
}
