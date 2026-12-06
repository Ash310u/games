import { useEffect, useMemo, useRef } from 'react';
import { tokenize } from './highlight.js';
import './preview.css';

const CODE = [
  'async function fetchUser(id) {',
  '  const res = await fetch(`/u/${id}`);',
  '  if (!res.ok) throw Error(res.status);',
  '  return res.json();',
  '}',
].join('\n');
const TOKS = tokenize(CODE, 'js');
const LINES = (() => {
  const out = [];
  let start = 0;
  for (const t of CODE.split('\n')) { out.push({ start, text: t }); start += t.length + 1; }
  return out;
})();
const SLIP = CODE.indexOf('${'); // one typo here, then fixed with Backspace
const STEP = 27;
const STILL_POS = CODE.indexOf('if');

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Scripted timeline: [delayMs, pos, badAt]. Leading indentation is auto-filled after a newline. */
function buildScript() {
  const out = [];
  let pos = 0;
  while (pos < CODE.length) {
    if (pos === SLIP) {
      out.push([STEP + 80, pos + 1, pos]);
      out.push([420, pos, -1]);
    }
    const c = CODE[pos++];
    if (c === '\n') while (CODE[pos] === ' ') pos++;
    const jitter = ((pos * 37) % 5) * 9;
    out.push([STEP + jitter + (/[^\w\s]/.test(c) ? 30 : 0), pos, -1]);
  }
  out.push([1800, -1, -1]); // result card
  return out;
}
const SCRIPT = buildScript();

function lineCol(pos) {
  let l = 0;
  while (l + 1 < LINES.length && LINES[l + 1].start <= pos) l++;
  return [l, pos - LINES[l].start];
}

export default function Preview({ active }) {
  const reduced = useMemo(reducedMotion, []);
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const chars = el.querySelectorAll('.pv-ct-c');
    const caret = el.querySelector('.pv-ct-caret');
    const hl = el.querySelector('.pv-ct-hl');
    const gutter = el.querySelectorAll('.pv-ct-gutter i');
    const wpm = el.querySelector('.pv-ct-wpm b');
    const bar = el.querySelector('.pv-ct-bar i');

    const paint = (pos, bad) => {
      chars.forEach((c, i) => { c.dataset.s = i === bad ? '2' : i < pos ? '1' : '0'; });
      const [l, col] = lineCol(Math.max(0, pos));
      caret.style.transform = `translate(${col}ch, ${l * 1.7}em)`;
      hl.style.transform = `translateY(${l * 1.7}em)`;
      gutter.forEach((g, i) => g.classList.toggle('on', i === l));
      bar.style.transform = `scaleX(${pos / CODE.length})`;
      wpm.textContent = pos > 12 ? String(Math.round(58 + (pos / CODE.length) * 16)) : '–';
    };

    if (reduced || !active) {
      if (reduced) { paint(STILL_POS, -1); el.dataset.done = ''; }
      return undefined;
    }
    let i = 0, timer = 0;
    const reset = () => { el.dataset.done = ''; paint(0, -1); };
    // Each step waits its delay, then paints; the final step shows the result card for its delay.
    const tick = () => {
      if (i >= SCRIPT.length) { i = 0; reset(); }
      const [delay, pos, bad] = SCRIPT[i];
      if (pos < 0) {
        el.dataset.done = '1';
        i++;
        timer = setTimeout(tick, delay);
        return;
      }
      timer = setTimeout(() => { i++; paint(pos, bad); tick(); }, delay);
    };
    reset();
    tick();
    return () => clearTimeout(timer);
  }, [active, reduced]);

  return (
    <div className={`pv-ct-root${active && !reduced ? '' : ' pv-ct-paused'}`} ref={root}>
      <div className="pv-ct-stats">
        <span className="pv-ct-wpm"><b>–</b> wpm</span>
        <span className="pv-ct-mode">strict</span>
      </div>
      <div className="pv-ct-editor">
        <div className="pv-ct-tabs">
          <span className="pv-ct-tab"><em>JS</em>fetch_user.js</span>
        </div>
        <div className="pv-ct-bar"><i /></div>
        <div className="pv-ct-body">
          <div className="pv-ct-gutter">{LINES.map((_, n) => <i key={n}>{n + 1}</i>)}</div>
          <div className="pv-ct-code">
            <div className="pv-ct-hl" />
            {LINES.map((l, n) => (
              <div className="pv-ct-line" key={n}>
                {[...l.text].map((ch, k) => (
                  <span key={k} className={`pv-ct-c pv-ct-t-${TOKS[l.start + k] || 'ws'}`} data-s="0">{ch}</span>
                ))}
              </div>
            ))}
            <div className="pv-ct-caret"><i /></div>
          </div>
        </div>
      </div>
      <div className="pv-ct-result">
        <div className="pv-ct-big"><b>74</b><span>wpm</span></div>
        <div className="pv-ct-acc"><b>98%</b><span>accuracy</span></div>
        <div className="pv-ct-trouble"><span>trouble</span><code>${'{'}</code><code>`</code><code>.</code></div>
      </div>
    </div>
  );
}
