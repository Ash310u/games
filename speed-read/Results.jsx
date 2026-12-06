import { useEffect, useRef } from 'react';
import { STYLES } from './logic.js';

/** Results card: numbers on the left, the passage with "where you slowed down" on the right. */
export default function Results({ session, result, best, bestCeiling, onAgain }) {
  const { style, words } = session;
  const ceiling = style === 'ceiling';
  const { marks, newBest } = result;
  const paused = new Set(marks.paused), rewound = new Set(marks.rewound), slowed = new Set(marks.slowed);
  // ceiling runs end on the word where Enter was pressed
  const shownWords = ceiling && !result.completed ? words.slice(0, result.pos + 1) : words;
  const total = paused.size + slowed.size + (marks.rewound.length ? 1 : 0);

  const textRef = useRef(null);
  useEffect(() => {
    const box = textRef.current, el = box?.querySelector('.m-ceil');
    if (el) box.scrollTop = el.offsetTop - box.clientHeight / 2; // box is the offsetParent
  }, []);

  const paras = [];
  shownWords.forEach((t, i) => {
    let cls = '';
    if (ceiling && !result.completed && i === shownWords.length - 1) cls = 'm-ceil';
    else if (paused.has(i)) cls = 'm-pause';
    else if (slowed.has(i)) cls = 'm-slow';
    else if (rewound.has(i)) cls = 'm-rewind';
    (paras[t.p] ??= []).push(cls ? <mark key={i} className={cls}>{t.w}</mark> : t.w);
  });

  const eyebrow = newBest ? 'new best!' : ceiling ? 'ceiling found' : 'session complete';
  const styleName = STYLES.find((s) => s.id === style).name;

  return (
    <div className="gk-overlay sr-overlay">
      <div className="sr-card sr-results" data-new-best={newBest ? 1 : 0} data-eff={result.eff ?? ''} data-ceiling={result.ceiling ?? ''} data-comp={result.comp ?? ''}>
        <div className="sr-res-main">
          <div className={`gk-eyebrow ${newBest ? 'sr-glow' : ''}`}>{eyebrow}</div>
          <h2 className="gk-card-title">{ceiling ? 'Your reading ceiling' : session.passages[0].title}</h2>
          {ceiling ? (
            <>
              <div className="sr-res-big"><b>{result.ceiling}</b><span>wpm ceiling</span></div>
              <div className="sr-res-row">
                <div><b>{shownWords.length}</b><span>words read</span></div>
                <div><b>{bestCeiling ?? result.ceiling}</b><span>best ceiling</span></div>
              </div>
              <p className="sr-res-note">
                {result.completed ? 'You read every passage without calling it. Impressive.' : `Try practising Flash a little below ${result.ceiling} wpm, around ${Math.max(100, Math.round(result.ceiling * 0.85 / 25) * 25)}.`}
              </p>
            </>
          ) : (
            <>
              <div className="sr-res-big"><b>{result.eff}</b><span>effective wpm</span></div>
              <div className="sr-res-row">
                <div><b>{result.wpm}</b><span>wpm</span></div>
                <div className={result.comp >= 67 ? 'good' : 'bad'}><b>{result.comp}%</b><span>comprehension</span></div>
                <div><b>{best ?? result.eff}</b><span>best</span></div>
              </div>
              <div className="sr-res-answers">
                {result.answers.map((ok, i) => <i key={i} className={ok ? 'ok' : 'bad'}>{ok ? '✓' : '✗'}</i>)}
                <span>{styleName} · {result.answers.filter(Boolean).length}/{result.answers.length} correct</span>
              </div>
            </>
          )}
          <button type="button" className="gk-action" onClick={(e) => { e.currentTarget.blur(); onAgain(); }}>Press Enter to practise again</button>
        </div>

        <div className="sr-res-side">
          <div className="sr-label">where you slowed down</div>
          <div className="sr-legend">
            <span><i className="m-pause" />paused</span>
            <span><i className="m-rewind" />rewound</span>
            {ceiling ? <span><i className="m-ceil" />too fast</span> : <span><i className="m-slow" />slowed ↓</span>}
          </div>
          <div className="sr-res-text" ref={textRef}>
            {paras.map((ws, p) => ws && <p key={p}>{ws.flatMap((w, i) => (i ? [' ', w] : [w]))}</p>)}
          </div>
          {total === 0 && <div className="sr-res-smooth">Smooth read: no pauses, rewinds or slow-downs.</div>}
        </div>
      </div>
    </div>
  );
}
