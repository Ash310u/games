import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, shuffle, sfx, tone } from '../kit/index.js';
import { CHOICES, LANGS, SNIPPETS, langById } from './snippets.js';
import {
  createRun, typeChar, typeTab, backspace, elapsed, finalize, summarize, saveResult, loadHistory, wpmOf, accOf,
} from './engine.js';
import CodePanel from './CodePanel.jsx';
import { LangPicker, TroubleList, TroubleChips } from './parts.jsx';
import './code-typing.css';

const ACCENT = '#38bdf8';
const SESSION = 3;
const PREFS_KEY = 'code_typing_prefs';

const readPrefs = () => {
  try { return { lang: 'js', strict: true, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch { return { lang: 'js', strict: true }; }
};

/** Pick the session's snippets (no repeats until a language's bag runs out), shortest first. */
function pickSession(lang, bags) {
  const draw = (id) => {
    if (!bags[id]?.length) bags[id] = shuffle(SNIPPETS[id]);
    return bags[id].pop();
  };
  const langs = lang === 'mixed' ? shuffle(LANGS.map((l) => l.id)).slice(0, SESSION) : Array(SESSION).fill(lang);
  return langs.map(draw).sort((a, b) => a.code.length - b.code.length);
}

const fmtTime = (ms) => {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const pct = (x) => `${Math.round(x * 100)}%`;

export default function CodeTyping({ backHref }) {
  const [prefs, setPrefs] = useState(readPrefs);
  const [phase, setPhase] = useState('idle'); // idle | play | done (snippet result) | over
  const [, redraw] = useReducer((x) => x + 1, 0);
  const runRef = useRef(null);
  const sessRef = useRef({ snippets: [], idx: 0, results: [] });
  const bagsRef = useRef({});
  const panelRef = useRef(null);
  const [overInfo, setOverInfo] = useState(null);
  const [history, setHistory] = useState(loadHistory);

  // One useBest per language (CHOICES is constant, so the hook order is stable).
  const bestHooks = CHOICES.map((l) => [l.id, useBest(`code-typing-${l.id}`)]); // eslint-disable-line react-hooks/rules-of-hooks
  const bests = Object.fromEntries(bestHooks.map(([id, [b]]) => [id, b]));
  const records = Object.fromEntries(bestHooks.map(([id, [, r]]) => [id, r]));
  const recordRef = useRef(records);
  recordRef.current = records;

  useEffect(() => { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }, [prefs]);

  // Idle demo: show a snippet of the chosen language behind the start card.
  if (phase === 'idle' && (!runRef.current || runRef.current.demoFor !== prefs.lang)) {
    const id = prefs.lang === 'mixed' ? 'rs' : prefs.lang;
    runRef.current = { ...createRun(SNIPPETS[id][0]), demoFor: prefs.lang };
  }

  // Clock for live stats while a snippet is being typed.
  const run = runRef.current;
  const ticking = phase === 'play' && !!run?.startAt && !run?.endAt;
  useEffect(() => {
    if (!ticking) return undefined;
    const t = setInterval(redraw, 250);
    return () => clearInterval(t);
  }, [ticking]);

  const startSnippet = useCallback((idx) => {
    const s = sessRef.current;
    s.idx = idx;
    runRef.current = createRun(s.snippets[idx]);
    setPhase('play');
    redraw();
  }, []);

  const start = useCallback(() => {
    sessRef.current = { snippets: pickSession(prefs.lang, bagsRef.current), idx: 0, results: [] };
    setOverInfo(null);
    startSnippet(0);
  }, [prefs.lang, startSnippet]);

  const endSession = useCallback(() => {
    const s = sessRef.current;
    if (!s.results.length) { runRef.current = null; setPhase('idle'); return; }
    const sum = summarize(s.results);
    const score = Math.round(sum.wpm);
    const complete = s.results.length === s.snippets.length;
    const newBest = complete && sum.acc >= 0.8 ? recordRef.current[prefs.lang](score) : false;
    setOverInfo({ sum, score, newBest, complete, results: s.results, lang: prefs.lang });
    setHistory(loadHistory());
    setPhase('over');
    if (newBest) sfx.win(); else sfx.ok();
  }, [prefs.lang]);

  const completeSnippet = useCallback(() => {
    const res = finalize(runRef.current);
    const s = sessRef.current;
    s.results.push(res);
    saveResult(res);
    if (s.results.length >= s.snippets.length) { endSession(); return; }
    sfx.ok();
    setPhase('done');
  }, [endSession]);

  const shake = () => {
    const el = panelRef.current;
    if (!el) return;
    el.classList.remove('ct-shake');
    void el.offsetWidth;
    el.classList.add('ct-shake');
  };

  const choose = (id) => setPrefs((p) => ({ ...p, lang: id }));
  const pick = (id) => { choose(id); sfx.step(); };
  const toggleStrict = () => { setPrefs((p) => ({ ...p, strict: !p.strict })); sfx.step(); };

  const menuKey = (e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= CHOICES.length) { e.preventDefault(); choose(CHOICES[n - 1].id); sfx.step(); return true; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const i = CHOICES.findIndex((l) => l.id === prefs.lang);
      choose(CHOICES[(i + (e.key === 'ArrowRight' ? 1 : CHOICES.length - 1)) % CHOICES.length].id);
      sfx.step();
      return true;
    }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleStrict(); return true; }
    return false;
  };

  const onKey = (e) => {
    if (phase === 'idle' || phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); return; }
      menuKey(e);
      return;
    }
    if (phase === 'done') {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) endSession(); else startSnippet(sessRef.current.idx + 1);
      }
      return;
    }
    const r = runRef.current;
    if (!r || r.endAt) return;
    if (e.metaKey || e.altKey) return;
    const now = performance.now();
    let res = null;
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); endSession(); return; }
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (backspace(r, e.ctrlKey)) redraw();
      return;
    }
    if (e.ctrlKey) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      res = typeTab(r, prefs.strict, now);
      if (res === 'nope') { tone(240, 0.05, 'square', 0.02); shake(); return; }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      res = typeChar(r, '\n', prefs.strict, now);
    } else if (e.key.length === 1) {
      e.preventDefault();
      res = typeChar(r, e.key, prefs.strict, now);
    } else {
      return;
    }
    if (res === 'ok') sfx.tick();
    else if (res === 'bad' || res === 'miss') { tone(190, 0.09, 'square', 0.035, 120); if (res === 'miss') shake(); }
    else if (res === 'blocked') { tone(150, 0.06, 'square', 0.03); shake(); }
    redraw();
    if (res === 'done') completeSnippet();
  };

  // Live stats.
  const sess = sessRef.current;
  const playing = phase === 'play' || phase === 'done';
  const ms = playing && run ? elapsed(run, performance.now()) : 0;
  const liveWpm = ms > 1500 ? Math.round(wpmOf(run.correct, ms)) : null;
  const liveAcc = playing && run?.keys ? accOf(run.keys, run.errors) : null;
  const lang = langById(prefs.lang);
  const stats = [
    { label: 'lang', value: lang.short },
    { label: 'snippet', value: playing ? `${sess.idx + 1}/${sess.snippets.length}` : '–' },
    { label: 'wpm', value: liveWpm ?? '–', tone: 'accent' },
    { label: 'accuracy', value: liveAcc == null ? '–' : pct(liveAcc), tone: liveAcc != null && liveAcc < 0.9 ? 'bad' : undefined },
    { label: 'time', value: playing ? fmtTime(ms) : '–' },
    { label: 'best', value: bests[prefs.lang] ?? '–' },
  ];
  const hints = phase === 'play' || phase === 'done'
    ? [
      <><kbd>Enter</kbd> newline (indent auto-fills)</>,
      <><kbd>Tab</kbd> indentation, where expected</>,
      <><kbd>Backspace</kbd> fix · <kbd>Ctrl</kbd>+<kbd>⌫</kbd> word</>,
      <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>,
    ]
    : [
      <><kbd>1</kbd>–<kbd>8</kbd> / <kbd>←</kbd><kbd>→</kbd> language</>,
      <><kbd>M</kbd> strict / forgiving</>,
      <><kbd>Enter</kbd> start</>,
    ];

  const last = sess.results[sess.results.length - 1];
  const { totals } = history;

  return (
    <GameShell title="Code Typing" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="ct-root">
      {run && (
        <div className={`ct-board ct-ph-${phase}`} data-phase={phase}>
          <CodePanel
            run={run} panelRef={panelRef} strict={prefs.strict} demo={phase === 'idle'}
            index={playing ? sess.idx : 0} total={playing ? sess.snippets.length : 0}
          />
          {phase === 'play' && !run.startAt && <div className="ct-ready">start typing; the clock starts on your first key</div>}
          {phase === 'play' && run.startAt > 0 && prefs.strict && run.bad > 0 && (
            <div className="ct-ready ct-warn">fix the red character with <kbd>Backspace</kbd></div>
          )}
        </div>
      )}

      {phase === 'idle' && (
        <Overlay
          eyebrow="real code · real symbols"
          title="Code Typing"
          text="Type short, real snippets exactly as written. Three per session, shortest first."
          bullets={[
            'Brackets, quotes and operators all count. Mistakes turn red.',
            'Strict mode: fix mistakes with Backspace before going on. Forgiving: keep going.',
            'Enter for new lines; leading indentation fills itself in.',
            'Results show which symbols slowed you down, tracked across sessions.',
          ]}
          onAction={start}
        >
          <LangPicker value={prefs.lang} bests={bests} onPick={pick} />
          <div className="ct-modeline">
            <span className="ct-modebtn" role="button" onClick={toggleStrict}>
              <kbd>M</kbd> mode: <b className={prefs.strict ? 'strict' : 'forgiving'}>{prefs.strict ? 'strict' : 'forgiving'}</b>
            </span>
            {totals.snippets > 0 && <span> · {totals.snippets} snippets typed, avg {Math.round(wpmOf(totals.correct, totals.ms))} wpm</span>}
          </div>
          <TroubleChips chars={history.chars} />
        </Overlay>
      )}

      {phase === 'done' && last && (
        <Overlay
          eyebrow={`snippet ${sess.idx + 1}/${sess.snippets.length} done`}
          title={last.title}
          stats={[
            { label: 'wpm', value: Math.round(last.wpm), big: true },
            { label: 'accuracy', value: pct(last.acc) },
            { label: 'time', value: fmtTime(last.ms) },
            { label: 'errors', value: last.errors },
          ]}
          action="Press Enter for the next snippet"
          onAction={() => startSnippet(sess.idx + 1)}
        >
          <TroubleList chars={last.chars} limit={4} title="trouble symbols" />
        </Overlay>
      )}

      {phase === 'over' && overInfo && (
        <Overlay
          eyebrow={overInfo.newBest ? 'new best!' : overInfo.complete ? 'session complete' : 'session ended early'}
          title={`${langById(overInfo.lang).label} · ${overInfo.results.length} snippet${overInfo.results.length > 1 ? 's' : ''}`}
          stats={[
            { label: 'wpm', value: overInfo.score, big: true },
            { label: 'accuracy', value: pct(overInfo.sum.acc) },
            { label: 'time', value: fmtTime(overInfo.sum.ms) },
            { label: `best ${langById(overInfo.lang).short}`, value: bests[overInfo.lang] ?? '–' },
          ]}
          action="Press Enter to play again"
          onAction={start}
        >
          {!overInfo.newBest && overInfo.complete && overInfo.sum.acc < 0.8 && (
            <p className="ct-note">best wpm only counts with 80%+ accuracy</p>
          )}
          <div className="ct-results">
            {overInfo.results.map((r, i) => (
              <div className="ct-rrow" key={i} style={{ '--ct-lang': langById(r.lang).color }}>
                <span className="ct-rfile">{r.title}</span>
                <b>{Math.round(r.wpm)} wpm</b>
                <span>{pct(r.acc)}</span>
              </div>
            ))}
          </div>
          <TroubleList chars={overInfo.sum.chars} limit={4} title="trouble symbols this session" />
          <TroubleChips chars={history.chars} />
          <LangPicker value={prefs.lang} bests={bests} onPick={pick} compact />
        </Overlay>
      )}
    </GameShell>
  );
}
