import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, tone, useSound } from '../kit/index.js';
import { roll } from './calc.js';
import { NAME, lean, shareText } from './copy.js';
import { loadRolls, saveRoll } from './storage.js';
import RedButton from './RedButton.jsx';
import Tape from './Tape.jsx';
import Side from './Side.jsx';
import './odds-of-wanting.css';

const STEP_MS = 150;
const SPIN_MS = 70;

/** The Odds of Wanting: one red button that answers with a yes / no split. */
export default function OddsOfWanting({ backHref }) {
  const [sound, setSound] = useSound();
  const [phase, setPhase] = useState('idle'); // idle | calc | done
  const [run, setRun] = useState(null);
  const [shown, setShown] = useState(0);
  const [spin, setSpin] = useState(null);
  const [rolls, setRolls] = useState(loadRolls);
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  // The latest text, readable from the press handler without re-creating it.
  const asked = useRef('');
  asked.current = question;

  const press = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    tone(140, 0.09, 'square', 0.05, 70);
    setRun(roll(asked.current));
    setShown(0);
    setCopied(false);
    setPhase('calc');
  }, []);

  // While it calculates: reveal one line at a time and keep both numbers spinning.
  useEffect(() => {
    if (phase !== 'calc') return undefined;
    const step = setInterval(() => setShown((n) => n + 1), STEP_MS);
    const flick = setInterval(() => setSpin(Math.floor(Math.random() * 101)), SPIN_MS);
    return () => { clearInterval(step); clearInterval(flick); };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'calc' || !run || shown === 0) return;
    if (shown < run.steps.length) { sfx.tick(); return; }
    setRolls(saveRoll(run.yes));
    setPhase('done');
    busy.current = false;
    sfx.win();
  }, [shown, phase, run]);

  const share = useCallback(async () => {
    if (phase !== 'done') return;
    const text = shareText(question, run.yes, window.location.href);
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); }
  }, [phase, question, run]);

  // Enter rolls from anywhere; Space and S only when you are not typing the question.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = e.target instanceof HTMLInputElement;
      if (e.key === 'Enter' || (e.key === ' ' && !typing)) { e.preventDefault(); press(); }
      else if (!typing && e.key.toLowerCase() === 's') share();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, share]);

  const done = phase === 'done';
  const yes = done ? run.yes : phase === 'calc' ? spin : null;
  const no = yes === null ? null : 100 - yes;
  const side = done ? lean(run.yes) : null;
  const state = (kind) => (!side ? phase : side === 'tie' ? 'tie' : side === kind ? 'win' : 'lose');

  return (
    <div className="odw-root">
      <header className="odw-head">
        {backHref ? <a className="odw-back" href={backHref}>← games</a> : <span />}
        <h1 className="odw-logo"><span>{NAME}</span></h1>
        <button
          type="button" className="odw-sound"
          onClick={(e) => { setSound(!sound); e.currentTarget.blur(); }}
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
        >{sound ? 'sound on' : 'sound off'}</button>
      </header>

      <main className="odw-main">
        <label className="odw-q">
          <small>your message · it gets mixed into the roll</small>
          <input
            type="text" value={question} maxLength={70} placeholder="type it here…"
            onChange={(e) => setQuestion(e.target.value)}
            autoComplete="off" spellCheck="false" enterKeyHint="go"
          />
        </label>

        <div className="odw-board">
          <Side kind="yes" value={yes} state={state('yes')} />
          <div className="odw-mid">
            <Tape steps={run?.steps} shown={shown} result={done ? { yes: run.yes, no: run.no, count: rolls.count } : null} />
            <RedButton down={phase === 'calc'} onPress={press} />
            <p className="odw-keys">click, tap or <kbd>Enter</kbd> / <kbd>Space</kbd></p>
          </div>
          <Side kind="no" value={no} state={state('no')} />
        </div>

        <footer className="odw-foot">
          <button type="button" className="odw-share" onClick={share} disabled={!done}>
            {copied ? 'copied!' : <>share <kbd>S</kbd></>}
          </button>
          <div className="odw-last">
            <span>last rolls</span>
            {rolls.last.length === 0 && <i className="none">none yet</i>}
            {rolls.last.map((y, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <i key={`${rolls.count}-${i}`} className={lean(y)}>{y >= 50 ? `Y ${y}` : `N ${100 - y}`}</i>
            ))}
          </div>
        </footer>
      </main>
    </div>
  );
}
