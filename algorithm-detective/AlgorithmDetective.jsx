import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useTextInput, sfx, tone } from '../kit/index.js';
import { makeRng } from './engine/tracer.js';
import { ALGOS } from './algos/registry.js';
import { RANKS, CASE_BY_ID } from './cases.js';
import { DOMAINS, factsFrom, experimentsFor, labOpts } from './evidence/index.js';
import {
  SHIFT_LENGTH, MAX_WRONG, KINDS, loadSolved, recordSolved, rankProgress, nextCaseId, openCase,
  board, suggest, resolve, pointsFor, starsAfterCost, rankOf, suspectName,
} from './logic.js';
import CaseFile from './ui/CaseFile.jsx';
import Pinboard from './ui/Pinboard.jsx';
import Accuse from './ui/Accuse.jsx';
import Report from './ui/Report.jsx';
import './algorithm-detective.css';

const ACCENT = '#e11d48';
const STAMP_MS = 1500;
const Rating = ({ n }) => <span className="ad-rating">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? '' : 'off'}>★</i>)}</span>;
const titleOf = (id) => CASE_BY_ID[id]?.title ?? id;
const thud = () => { tone(90, 0.18, 'sine', 0.12, 50); tone(220, 0.05, 'square', 0.03, 120); };

export default function AlgorithmDetective({ backHref }) {
  const [g, setG] = useState({ phase: 'start', rank: 0 });
  const gRef = useRef(g);
  gRef.current = g;
  const [solved, setSolved] = useState(loadSolved);
  const [best, recordBest] = useBest('algorithm-detective');
  const [sel, setSel] = useState(0);
  const selRef = useRef(0);
  selRef.current = sel;
  const footRef = useRef(null);
  const timers = useRef([]);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /** Update the current case (ignored if the case changed in the meantime). */
  const patchCase = useCallback((cs0, fn) => {
    setG((p) => (p.cs && p.cs.seed === cs0.seed ? { ...p, cs: fn(p.cs) } : p));
  }, []);

  const accuseRef = useRef(null);
  const input = useTextInput({ onSubmit: (v) => accuseRef.current(v), maxLength: 32, allow: /^[a-z'\- ]$/i, submitKeys: ['Enter'], onChange: () => setSel(0) });
  const clearInput = input.clear;

  const cs = g.cs;
  const struck = useMemo(() => (cs ? board(cs) : {}), [cs]);
  const domain = cs ? DOMAINS[ALGOS[cs.culprit].domain] : null;
  const experiments = cs ? experimentsFor(cs.def, domain) : [];
  const sugg = useMemo(() => (cs && g.phase === 'case' ? suggest(cs, input.value, struck) : []), [cs, g.phase, input.value, struck]);

  // ---------------------------------------------------------------- flow
  const dealCase = useCallback((session) => {
    const id = nextCaseId(session.rank, session.lastId);
    const c = openCase(id);
    clearInput();
    setSel(0);
    setG((p) => ({ ...p, phase: 'case', session: { ...session, n: session.n + 1, lastId: id }, cs: c, zoom: null, chooser: false, msg: null, shake: 0, stamp: null }));
  }, [clearInput]);

  const startShift = useCallback((rankIdx) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    dealCase({ rank: RANKS[rankIdx].id, n: 0, score: 0, results: [], lastId: null });
  }, [dealCase]);

  const finishShift = useCallback(() => {
    const s = gRef.current.session;
    const newBest = s.score > 0 && recordBest(s.score);
    setG((p) => ({ ...p, phase: 'summary', newBest }));
    if (s.results.some((r) => r.solved)) sfx.win(); else sfx.lose();
  }, [recordBest]);

  const close = useCallback((c, result) => {
    const pts = result === 'solved' ? pointsFor(c.def, c.stars) : 0;
    const res = { id: c.def.id, solved: result === 'solved', stars: result === 'solved' ? c.stars : 0, clues: c.clues, pts };
    if (result === 'solved') setSolved(recordSolved(c.def.id, c.stars));
    setG((p) => ({
      ...p, phase: 'closing', chooser: false, zoom: null, msg: null,
      stamp: result === 'solved' ? 'CASE CLOSED' : 'COLD CASE',
      cs: { ...c, result },
      session: { ...p.session, score: p.session.score + pts, results: [...p.session.results, res] },
    }));
    later(thud, 160);
    if (result === 'solved') later(sfx.win, 420); else later(sfx.lose, 380);
    later(() => setG((p) => ({ ...p, phase: 'report' })), STAMP_MS);
  }, [later]);

  // ---------------------------------------------------------------- evidence
  const pay = (c) => ({ ...c, stars: starsAfterCost(c.stars), clues: c.clues + 1 });

  const openEvidence = useCallback((kind, viaNote = false) => {
    const p = gRef.current;
    if (p.phase !== 'case') return;
    const c = p.cs;
    if (kind === 'interrogation' && !viaNote) { setG((q) => ({ ...q, chooser: !q.chooser, zoom: null })); sfx.step(); return; }
    if (c.opened[kind]) { setG((q) => ({ ...q, zoom: q.zoom === kind ? null : kind, chooser: false })); sfx.step(); return; }
    const algo = ALGOS[c.culprit];
    const dom = DOMAINS[algo.domain];
    const step = { kind };
    const instant = kind === 'witness';
    setG((q) => ({ ...q, chooser: false, zoom: null, cs: { ...pay(q.cs), opened: { ...q.cs.opened, [kind]: instant ? { data: true } : { pending: true } }, trail: [...q.cs.trail, step] } }));
    sfx.pop();
    if (instant) return;
    // heavier measurements run after the note is pinned, so the board stays snappy
    later(() => {
      const opts = labOpts(c.def);
      const data = kind === 'footage' ? dom.footage(algo, makeRng(c.seed), opts) : dom[kind](algo, opts);
      patchCase(c, (x) => ({
        ...x,
        opened: { ...x.opened, [kind]: { data } },
        trail: x.trail.map((s) => (s === step ? { ...s, facts: factsFrom(kind, data) } : s)),
      }));
      tone(700, 0.04, 'triangle', 0.03);
    }, 60);
  }, [later, patchCase]);

  const pickExperiment = useCallback((i) => {
    const p = gRef.current;
    if (p.phase !== 'case' || !p.chooser) return;
    const c = p.cs;
    const algo = ALGOS[c.culprit];
    const dom = DOMAINS[algo.domain];
    const x = experimentsFor(c.def, dom)[i];
    if (!x) return;
    const prev = c.experiments.find((r) => r.id === x.id);
    if (prev) { // re-show an earlier result for free
      setG((q) => ({ ...q, chooser: false, cs: { ...q.cs, experiments: [...q.cs.experiments.filter((r) => r !== prev), prev] } }));
      sfx.step();
      return;
    }
    const step = { kind: 'interrogation', exp: x.id };
    setG((q) => ({ ...q, chooser: false, zoom: null, cs: { ...pay(q.cs), opened: { ...q.cs.opened, interrogation: q.cs.opened.interrogation ?? { pending: true } }, trail: [...q.cs.trail, step] } }));
    sfx.pop();
    later(() => {
      const data = dom.interrogate(algo, x.id, labOpts(c.def));
      patchCase(c, (q) => ({
        ...q,
        opened: { ...q.opened, interrogation: { data: true } },
        experiments: [...q.experiments, { id: x.id, data }],
        trail: q.trail.map((s) => (s === step ? { ...s, facts: factsFrom('interrogation', data, x.id) } : s)),
      }));
      tone(700, 0.04, 'triangle', 0.03);
    }, 60);
  }, [later, patchCase]);

  // ---------------------------------------------------------------- accusing
  const accuse = useCallback((text, pickedId) => {
    const p = gRef.current;
    if (p.phase !== 'case') return;
    const c = p.cs;
    const list = suggest(c, text, board(c));
    const exact = resolve(c, text);
    const id = pickedId ?? (selRef.current === 0 && exact ? exact : list[selRef.current]?.id ?? exact);
    if (!id) {
      setG((q) => ({ ...q, msg: { tone: 'warn', text: 'no one by that name in the line-up' } }));
      sfx.step();
      return;
    }
    clearInput();
    setSel(0);
    if (id === c.culprit) { close(c, 'solved'); return; }
    const wrong = c.wrong + 1;
    const next = { ...c, wrong, stars: starsAfterCost(c.stars), accused: [...c.accused, id] };
    if (wrong >= MAX_WRONG) { close(next, 'failed'); return; }
    setG((q) => ({ ...q, cs: next, shake: (q.shake ?? 0) + 1, msg: { tone: 'bad', text: `${suspectName(c.def, id)} has an alibi. −1★ (${MAX_WRONG - wrong} accusation${MAX_WRONG - wrong > 1 ? 's' : ''} left)` } }));
    sfx.bad();
  }, [clearInput, close]);
  accuseRef.current = accuse;

  // ---------------------------------------------------------------- keys
  const onKey = useCallback((e) => {
    const p = gRef.current;
    const k = e.key;
    if (p.phase === 'start') {
      if (/^[1-9]$/.test(k) && Number(k) <= RANKS.length) { e.preventDefault(); setG((q) => ({ ...q, rank: Number(k) - 1 })); sfx.step(); }
      else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); setG((q) => ({ ...q, rank: (q.rank + (k === 'ArrowDown' ? 1 : RANKS.length - 1)) % RANKS.length })); sfx.step(); }
      else if (k === 'Enter') { e.preventDefault(); startShift(p.rank); }
      return;
    }
    if (p.phase === 'summary') {
      if (k === 'Enter') { e.preventDefault(); startShift(p.rank); }
      else if (k === 'Backspace') { e.preventDefault(); setG((q) => ({ ...q, phase: 'start' })); }
      return;
    }
    if (p.phase === 'report') {
      if (k === 'Enter') {
        e.preventDefault();
        if (e.shiftKey || p.session.n >= SHIFT_LENGTH) finishShift(); else dealCase(p.session);
      }
      return;
    }
    if (p.phase !== 'case') { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }

    // --- investigating ---
    if (/^[1-9]$/.test(k)) {
      e.preventDefault();
      const n = Number(k);
      if (p.chooser && n <= experimentsFor(p.cs.def, DOMAINS[ALGOS[p.cs.culprit].domain]).length) { pickExperiment(n - 1); return; }
      if (n <= 6) openEvidence(KINDS[n - 1]);
      return;
    }
    const empty = !input.value;
    if (k === ' ' && empty) { e.preventDefault(); footRef.current?.toggle(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); footRef.current?.step(k === 'ArrowLeft' ? -1 : 1); return; }
    const list = suggest(p.cs, input.value, board(p.cs));
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      if (list.length) setSel((s) => (s + (k === 'ArrowUp' ? 1 : list.length - 1)) % list.length);
      return;
    }
    if (k === 'Tab') { e.preventDefault(); if (list[selRef.current]) input.setValue(list[selRef.current].name.toLowerCase()); return; }
    if (k === 'Backspace' && empty) {
      e.preventDefault();
      if (p.chooser || p.zoom) setG((q) => ({ ...q, chooser: false, zoom: null }));
      return;
    }
    if (input.handleKey(e)) {
      if (k.length === 1) sfx.tick();
      if (p.msg) setG((q) => ({ ...q, msg: null }));
    }
  }, [dealCase, finishShift, input, openEvidence, pickExperiment, startShift]);

  // ---------------------------------------------------------------- render
  const session = g.session;
  const inCase = cs && ['case', 'closing', 'report'].includes(g.phase);
  const standing = cs ? cs.def.suspects.filter((s) => !struck[s]).length : 0;
  const prog = rankProgress(solved);

  const stats = [
    { label: 'case', value: inCase ? `${session.n}/${SHIFT_LENGTH}` : '–' },
    { label: 'desk', value: inCase ? rankOf(cs.def.rank).name.split(' ')[0] : '–' },
    { label: 'clues', value: inCase ? cs.clues : '–' },
    { label: 'rating', value: inCase ? <Rating n={cs.result === 'failed' ? 0 : cs.stars} /> : '–' },
    { label: 'score', value: session?.score ?? 0, tone: 'accent' },
    { label: 'best', value: best ?? '–' },
  ];
  const hints = g.phase === 'case' ? [
    <><kbd>1</kbd>–<kbd>6</kbd> evidence (digits never type)</>,
    <><kbd>a–z</kbd> name · <kbd>↑</kbd><kbd>↓</kbd> pick · <kbd>Tab</kbd> complete · <kbd>Enter</kbd> accuse</>,
    <><kbd>Space</kbd> (empty box) / <kbd>←</kbd><kbd>→</kbd> footage</>,
    <><kbd>Backspace</kbd> close zoom</>,
  ] : g.phase === 'report' ? [
    <><kbd>Enter</kbd> next case</>, <><kbd>Shift</kbd>+<kbd>Enter</kbd> end the shift</>,
  ] : g.phase === 'summary' ? [
    <><kbd>Enter</kbd> new shift</>, <><kbd>Backspace</kbd> change desk</>,
  ] : [<><kbd>1</kbd>–<kbd>{RANKS.length}</kbd> / <kbd>↑</kbd><kbd>↓</kbd> choose a desk</>, <><kbd>Enter</kbd> start the shift</>];

  return (
    <GameShell title="Algorithm Detective" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="ad-root">
      {inCase && (
        <div className={`ad-desk ad-ph-${g.phase}`} data-phase={g.phase} data-culprit={import.meta.env.DEV ? ALGOS[cs.culprit].name : undefined}>
          <CaseFile cs={cs} struck={struck} onOpen={openEvidence} stamp={g.stamp} />
          <div className="ad-right">
            <Pinboard cs={cs} experiments={experiments} zoom={g.zoom} chooser={g.chooser} footRef={footRef} onOpen={openEvidence} onPick={pickExperiment} />
            <Accuse
              value={input.value} sugg={sugg} sel={sel} left={standing} total={cs.def.suspects.length}
              pays={pointsFor(cs.def, cs.stars)} msg={g.msg} shake={g.shake}
              onPick={(id) => accuse(suspectName(cs.def, id), id)}
            />
            {g.phase === 'report' && (
              <Report cs={cs} struck={struck} experiments={experiments} points={session.results[session.results.length - 1]?.pts ?? 0}
                onNext={() => (session.n >= SHIFT_LENGTH ? finishShift() : dealCase(session))} />
            )}
          </div>
        </div>
      )}

      {g.phase === 'start' && (
        <Overlay
          eyebrow="noir · algorithms · deduction"
          title="Algorithm Detective"
          text="An unknown algorithm processed some data. Open evidence, strike suspects off, name the culprit."
          bullets={[
            'Evidence 1–6: witness, footage, timing lab, memory, fingerprints, interrogation. All measured from real runs.',
            'Every clue costs a star (5★ max, never below 1★). A wrong accusation costs one too; three and the case goes cold.',
            'Type a name and press Enter. Struck-off suspects are crossed out in the line-up.',
            `A shift is ${SHIFT_LENGTH} cases. Points = stars × 100 × desk multiplier.`,
          ]}
          onAction={() => startShift(g.rank)}
        >
          <div className="ad-ranks">
            {RANKS.map((r, i) => (
              <button key={r.id} className={`ad-rank${g.rank === i ? ' sel' : ''}`} onClick={(e) => { e.currentTarget.blur(); setG((q) => ({ ...q, rank: i })); }}>
                <kbd>{i + 1}</kbd>
                <span className="ad-rank-name">{r.name}<small>{r.blurb}{r.mult ? ` · ×${r.mult}` : ''}</small></span>
                <span className="ad-rank-prog">
                  <i style={{ width: `${(prog[r.id].solved / prog[r.id].total) * 100}%` }} />
                  <b>{prog[r.id].solved}/{prog[r.id].total}</b>
                </span>
              </button>
            ))}
          </div>
        </Overlay>
      )}

      {g.phase === 'summary' && (
        <Overlay
          eyebrow={g.newBest ? 'new best!' : 'end of shift'}
          title="Shift report"
          text={`${RANKS[g.rank].name} desk · best ${best ?? session.score}`}
          stats={[
            { label: 'detective score', value: session.score, big: true },
            { label: 'cases solved', value: `${session.results.filter((r) => r.solved).length}/${session.results.length}` },
            { label: 'average stars', value: session.results.length ? (session.results.reduce((s, r) => s + r.stars, 0) / session.results.length).toFixed(1) : '0' },
            { label: 'clues used', value: session.results.reduce((s, r) => s + r.clues, 0) },
          ]}
          action="Press Enter to play again"
          onAction={() => startShift(g.rank)}
        >
          <div className="ad-summary-list">
            {session.results.map((r, i) => (
              <div key={i} className={r.solved ? '' : 'cold'}>
                <span>{titleOf(r.id)}</span>
                <b>{r.solved ? '★'.repeat(r.stars) : 'cold case'}</b>
              </div>
            ))}
          </div>
        </Overlay>
      )}
    </GameShell>
  );
}
