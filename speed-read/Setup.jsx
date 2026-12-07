import { PASSAGES, PRESETS, STYLES } from './logic.js';

const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const styleName = (id) => STYLES.find((s) => s.id === id)?.name ?? id;

/** Start screen: speed, reading style, passage, plus the practice log. */
export default function Setup({ settings, update, log, best, bestCeiling, onStart }) {
  const { wpm, style, passage } = settings;
  const ceiling = style === 'ceiling';
  const pIdx = PASSAGES.findIndex((p) => p.id === passage);
  // same cycle as the P / O keys: random, then each passage in turn
  const step = (d) => {
    const n = PASSAGES.length + 1;
    const next = (((pIdx + 1) + d) % n + n) % n - 1;
    update({ passage: next < 0 ? null : PASSAGES[next].id });
  };

  return (
    <div className="gk-overlay sr-overlay">
      <div className="sr-card sr-setup" data-wpm={wpm} data-style={style} data-passage={passage ?? 'random'}>
        <div className="sr-setup-main">
          <div className="gk-eyebrow">practice room</div>
          <h2 className="gk-card-title">Speed Read</h2>
          <p className="gk-card-text">Read a short passage at a set pace, answer three questions, see how much stuck.</p>

          <section className="sr-field">
            <div className="sr-label">speed <span><kbd>1</kbd>–<kbd>5</kbd> presets · <kbd>←</kbd><kbd>→</kbd> ±25</span></div>
            <div className="sr-speed-row">
              <div className="sr-big-wpm"><b key={ceiling ? 'c' : wpm}>{ceiling ? 200 : wpm}</b><span>wpm</span></div>
              {ceiling ? <div className="sr-ceil-note">Starts at 200, +20 every 25 words. Press <kbd>Enter</kbd> when it gets too fast.</div> : (
                <div className="sr-presets">
                  {PRESETS.map((p, i) => (
                    <button key={p} type="button" tabIndex={-1} className={`sr-preset ${p === wpm ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => update({ wpm: p })}>
                      <kbd>{i + 1}</kbd>{p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="sr-field">
            <div className="sr-label">style <span><kbd>↑</kbd><kbd>↓</kbd> or letter</span></div>
            <div className="sr-styles">
              {STYLES.map((s) => (
                <button key={s.id} type="button" tabIndex={-1} className={`sr-style ${s.id === style ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => update({ style: s.id })}>
                  <kbd>{s.key.toUpperCase()}</kbd>
                  <b>{s.name}</b>
                  <span>{s.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="sr-field">
            <div className="sr-label">passage <span>
              <button type="button" tabIndex={-1} className="sr-pbtn" onMouseDown={(e) => e.preventDefault()} onClick={() => step(1)}><kbd>P</kbd> next</button> ·
              <button type="button" tabIndex={-1} className="sr-pbtn" onMouseDown={(e) => e.preventDefault()} onClick={() => step(-1)}><kbd>O</kbd> previous</button> ·
              <button type="button" tabIndex={-1} className="sr-pbtn" onMouseDown={(e) => e.preventDefault()} onClick={() => update({ passage: null })}><kbd>R</kbd> random</button>
            </span></div>
            <div className="sr-passage">
              {passage ? (
                <><span className={`sr-tag t-${PASSAGES[pIdx].tag}`}>{PASSAGES[pIdx].tag}</span><b>{PASSAGES[pIdx].title}</b><em>{pIdx + 1}/{PASSAGES.length}</em></>
              ) : (
                <><span className="sr-tag">any</span><b>Random passage</b><em>{PASSAGES.length} texts</em></>
              )}
            </div>
          </section>

          <button type="button" className="gk-action" onClick={(e) => { e.currentTarget.blur(); onStart(); }}>Press Enter to start</button>
        </div>

        <aside className="sr-setup-side">
          <div className="sr-bests">
            <div><b>{best ?? '–'}</b><span>best effective wpm</span></div>
            <div><b>{bestCeiling ?? '–'}</b><span>best ceiling</span></div>
          </div>
          <div className="sr-label">how it works</div>
          <ul className="gk-bullets sr-how">
            <li><kbd>Space</kbd> pause, <kbd>←</kbd> rewind 5 words, <kbd>↑</kbd><kbd>↓</kbd> change speed while reading.</li>
            <li>Then answer 3 questions with <kbd>1</kbd>–<kbd>4</kbd>.</li>
            <li>Effective wpm = speed × comprehension.</li>
          </ul>
          <div className="sr-label">practice log</div>
          {log.length === 0 ? <div className="sr-log-empty">No sessions yet. Your last {8} will show here.</div> : (
            <ol className="sr-log">
              {log.map((e) => (
                <li key={e.t}>
                  <span className="sr-log-d">{fmtDate(e.t)}</span>
                  <span className="sr-log-s">{styleName(e.style)}</span>
                  {e.style === 'ceiling'
                    ? <b className="sr-log-v">{e.ceiling}<small> ceiling</small></b>
                    : <b className="sr-log-v">{e.eff}<small> eff · {e.comp}%</small></b>}
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
