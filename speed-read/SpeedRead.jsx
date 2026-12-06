import { useCallback, useMemo, useState } from 'react';
import { GameShell, pick, sfx, useBest } from '../kit/index.js';
import { addLog, buildChunks, buildSession, clampWpm, loadLog, PASSAGES, PRESETS, STEP_WPM, STYLES } from './logic.js';
import useReader from './useReader.js';
import Reader from './Reader.jsx';
import Setup from './Setup.jsx';
import Quiz, { prepareQuestions, useQuiz } from './Quiz.jsx';
import Results from './Results.jsx';
import './speed-read.css';

const SETTINGS_KEY = 'speed-read_settings';
const DEFAULTS = { wpm: 300, style: 'flash', passage: null };
const loadSettings = () => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return DEFAULTS; }
};

export default function SpeedRead({ backHref }) {
  const [phase, setPhase] = useState('setup'); // setup | reading | quiz | results
  const [settings, setSettings] = useState(loadSettings);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [result, setResult] = useState(null);
  const [log, setLog] = useState(loadLog);
  const [best, recordBest] = useBest('speed-read');
  const [bestCeiling, recordCeiling] = useBest('speed-read-ceiling');

  const update = useCallback((patch) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
    sfx.tick();
  }, []);

  const start = useCallback(() => {
    const passage = PASSAGES.find((p) => p.id === settings.passage) ?? pick(PASSAGES);
    const s = buildSession(passage, settings.style);
    if (settings.style === 'chunks') s.chunkStarts = buildChunks(s.words);
    setSession({ ...s, style: settings.style, startWpm: settings.wpm });
    setResult(null);
    setPhase('reading');
  }, [settings]);

  const finishSession = useCallback((r, answers) => {
    const entry = { t: Date.now(), style: session.style, title: session.passages[0].title };
    let res;
    if (session.style === 'ceiling') {
      res = { ...r, newBest: recordCeiling(r.ceiling) };
      entry.ceiling = r.ceiling;
      res.newBest ? sfx.win() : sfx.ok();
    } else {
      const correct = answers.filter(Boolean).length;
      const comp = Math.round((correct / answers.length) * 100);
      const eff = Math.round((r.avgWpm * correct) / answers.length);
      res = { ...r, answers, comp, eff, wpm: r.avgWpm, newBest: eff > 0 && recordBest(eff) };
      Object.assign(entry, { wpm: r.avgWpm, comp, eff });
      res.newBest ? sfx.win() : comp >= 67 ? sfx.ok() : sfx.lose();
    }
    setLog(addLog(entry));
    setResult(res);
    setPhase('results');
  }, [session, recordBest, recordCeiling]);

  const onReadDone = useCallback((r) => {
    if (session.style === 'ceiling') { finishSession(r); return; }
    setResult(r);
    setQuestions(prepareQuestions(session.passages[0].questions));
    setPhase('quiz');
  }, [session, finishSession]);

  const reader = useReader(phase === 'reading' ? session : null, onReadDone);
  const quiz = useQuiz(questions, (answers) => finishSession(result, answers));

  const onKey = useCallback((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    const kl = k.toLowerCase();
    if (phase === 'setup') {
      if (k === 'Enter') { e.preventDefault(); start(); return; }
      const preset = '12345'.indexOf(k);
      if (preset >= 0) { e.preventDefault(); update({ wpm: PRESETS[preset] }); return; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        update({ wpm: clampWpm(settings.wpm + (k === 'ArrowRight' ? STEP_WPM : -STEP_WPM)) });
        return;
      }
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault();
        const i = STYLES.findIndex((s) => s.id === settings.style);
        update({ style: STYLES[(i + (k === 'ArrowDown' ? 1 : STYLES.length - 1)) % STYLES.length].id });
        return;
      }
      const st = STYLES.find((s) => s.key === kl);
      if (st) { e.preventDefault(); update({ style: st.id }); return; }
      if (kl === 'p' || kl === 'o') {
        e.preventDefault();
        const i = PASSAGES.findIndex((p) => p.id === settings.passage); // -1 = random
        const n = PASSAGES.length + 1; // cycle includes "random"
        const next = (((i + 1) + (kl === 'p' ? 1 : -1)) % n + n) % n - 1;
        update({ passage: next < 0 ? null : PASSAGES[next].id });
        return;
      }
      if (kl === 'r') { e.preventDefault(); update({ passage: null }); }
      return;
    }
    if (phase === 'reading') {
      if (k === ' ') { e.preventDefault(); if (!e.repeat) reader.togglePause(); }
      else if (k === 'ArrowLeft') { e.preventDefault(); reader.rewind(); }
      else if (k === 'ArrowUp') { e.preventDefault(); reader.changeSpeed(1); }
      else if (k === 'ArrowDown') { e.preventDefault(); reader.changeSpeed(-1); }
      else if (k === 'Enter') { e.preventDefault(); if (reader.ceiling && !e.repeat) reader.markCeiling(); }
      return;
    }
    if (phase === 'quiz') {
      const i = '1234'.indexOf(k);
      if (i >= 0) { e.preventDefault(); if (!e.repeat) quiz.answer(i); }
      return;
    }
    if (phase === 'results' && k === 'Enter') { e.preventDefault(); if (!e.repeat) setPhase('setup'); }
  }, [phase, settings, start, update, reader, quiz]);

  const stats = useMemo(() => {
    if (phase === 'reading') {
      return [
        { label: 'wpm', value: reader.wpm, tone: 'accent' },
        { label: 'progress', value: `${Math.round((reader.pos / session.words.length) * 100)}%` },
        { label: reader.ceiling ? 'best ceiling' : 'best eff', value: (reader.ceiling ? bestCeiling : best) ?? '–' },
      ];
    }
    if (phase === 'quiz') {
      return [
        { label: 'wpm', value: result?.avgWpm ?? '–' },
        { label: 'correct', value: `${quiz.answers.filter(Boolean).length}/${quiz.answers.length}`, tone: 'accent' },
        { label: 'best eff', value: best ?? '–' },
      ];
    }
    return [
      { label: 'best eff wpm', value: best ?? '–', tone: 'accent' },
      { label: 'best ceiling', value: bestCeiling ?? '–' },
      { label: 'sessions', value: log.length },
    ];
  }, [phase, reader.wpm, reader.pos, reader.ceiling, session, result, quiz.answers, best, bestCeiling, log.length]);

  const hints = {
    setup: [<><kbd>1</kbd>–<kbd>5</kbd> speed preset</>, <><kbd>←</kbd><kbd>→</kbd> ±25 wpm</>, <><kbd>↑</kbd><kbd>↓</kbd> style</>, <><kbd>P</kbd> passage</>, <><kbd>Enter</kbd> start</>],
    reading: reader.ceiling
      ? [<><kbd>Enter</kbd> too fast!</>, <><kbd>Space</kbd> pause</>, <><kbd>←</kbd> rewind 5 words</>]
      : [<><kbd>Space</kbd> pause / resume</>, <><kbd>←</kbd> rewind 5 words</>, <><kbd>↑</kbd><kbd>↓</kbd> speed</>],
    quiz: [<><kbd>1</kbd>–<kbd>4</kbd> answer</>],
    results: [<><kbd>Enter</kbd> practise again</>],
  }[phase];

  return (
    <GameShell title="Speed Read" accent="#fb923c" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="sr-root">
      <div className="sr-stage" data-phase={phase}>
        {phase === 'reading' && <Reader session={session} reader={reader} />}
        {phase === 'quiz' && questions && <Quiz questions={questions} quiz={quiz} />}
        {phase === 'setup' && <Setup settings={settings} update={update} log={log} best={best} bestCeiling={bestCeiling} onStart={start} />}
        {phase === 'results' && result && <Results session={session} result={result} best={best} bestCeiling={bestCeiling} onAgain={() => setPhase('setup')} />}
      </div>
    </GameShell>
  );
}
