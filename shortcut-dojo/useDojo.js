import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { sfx, useBest } from '../kit/index.js';
import { IS_MAC, eventCaps, isModifierOnly, matches, parseStroke } from './keys.js';
import { PACKS, SESSION_SIZE, hintKeyFor, keysOf } from './packs.js';
import { MAX_BOX, boxOf, loadBoxes, masteryPct, pickSession, saveBox } from './mastery.js';

const PACK_KEY = 'shortcut-dojo_pack';
const REQUEUE_GAP = 3; // a missed item comes back after this many others
const MAX_RETRIES = 2; // ...at most this many times, so a session always ends
const NEXT_DELAY = 900; // pause on a correct answer to read the tip
const DRILL_DELAY = 550;
export const TIME_MIN_ACC = 80; // best time only counts at this accuracy or better

const bare = (e) => !e.ctrlKey && !e.metaKey && !e.altKey;

/** Best accuracy (higher) and best session time (lower) for every pack. */
function usePackBests() {
  const v = { acc: useBest('shortcut-dojo-vim-acc'), time: useBest('shortcut-dojo-vim-time', { lowerIsBetter: true }) };
  const c = { acc: useBest('shortcut-dojo-vscode-acc'), time: useBest('shortcut-dojo-vscode-time', { lowerIsBetter: true }) };
  const t = { acc: useBest('shortcut-dojo-terminal-acc'), time: useBest('shortcut-dojo-terminal-time', { lowerIsBetter: true }) };
  return { vim: v, vscode: c, terminal: t };
}

export function useDojo() {
  const [boxes, setBoxes] = useState(loadBoxes);
  const [packIdx, setPackIdx] = useState(() => {
    const n = Number(localStorage.getItem(PACK_KEY));
    return n >= 0 && n < PACKS.length ? n : 0;
  });
  const [phase, setPhase] = useState('ready');
  const [, force] = useReducer((x) => x + 1, 0);
  const bests = usePackBests();
  const s = useRef(null); // the running session (mutable, read during render)
  const timer = useRef(0);

  const selectPack = useCallback((i) => {
    setPackIdx(i);
    localStorage.setItem(PACK_KEY, String(i));
    sfx.step();
  }, []);

  const showCard = () => {
    const S = s.current;
    const { item, attempt } = S.queue[S.idx];
    S.card = {
      item, attempt,
      strokes: keysOf(item, IS_MAC).map(parseStroke),
      pos: 0, pressed: [], hint: 0, status: 'ask',
      drillPos: 0, drillMiss: 0,
      box: boxOf(loadBoxes(), S.pack.id, item.id),
      shownAt: performance.now(),
    };
  };

  const updateBox = (id, box) => {
    saveBox(s.current.pack.id, id, box);
    setBoxes(loadBoxes());
  };

  const start = () => {
    clearTimeout(timer.current);
    const pack = PACKS[packIdx];
    const items = pickSession(pack, boxes, SESSION_SIZE);
    s.current = {
      pack, packIdx,
      hintKey: hintKeyFor(pack),
      queue: items.map((item) => ({ item, attempt: 0 })),
      order: items.map((it) => it.id),
      results: {},
      idx: 0, clean: 0, hinted: 0, missed: 0, times: [],
      startAt: performance.now(),
      masteryBefore: masteryPct(boxes, pack),
    };
    showCard();
    setPhase('playing');
    sfx.pop();
  };

  const finish = () => {
    const S = s.current;
    const secs = Math.round((performance.now() - S.startAt) / 100) / 10;
    const acc = Math.round((S.clean / S.order.length) * 100);
    const b = bests[S.pack.id];
    const newAcc = b.acc[1](acc);
    // Only reasonably clean runs count for time, or skipping everything would win.
    const newTime = acc >= TIME_MIN_ACC ? b.time[1](secs) : false;
    const fastest = S.times.length ? Math.min(...S.times) : null;
    S.result = { secs, acc, newAcc, newTime, fastest, masteryAfter: masteryPct(loadBoxes(), S.pack) };
    S.card = null;
    setPhase('over');
    if (acc >= 60) sfx.win(); else sfx.lose();
  };

  const advance = () => {
    clearTimeout(timer.current);
    const S = s.current;
    S.idx += 1;
    if (S.idx >= S.queue.length) finish();
    else { showCard(); force(); }
  };

  const correct = () => {
    const S = s.current;
    const c = S.card;
    c.status = 'ok';
    c.time = (performance.now() - c.shownAt) / 1000;
    if (c.attempt === 0) {
      if (c.hint) { S.results[c.item.id] = 'hinted'; S.hinted += 1; }
      else {
        S.results[c.item.id] = 'clean'; S.clean += 1; S.times.push(c.time);
        c.newBox = Math.min(MAX_BOX, c.box + 1);
        updateBox(c.item.id, c.newBox);
      }
    }
    sfx.ok();
    timer.current = setTimeout(advance, NEXT_DELAY);
  };

  const miss = () => {
    const S = s.current;
    const c = S.card;
    c.status = 'miss';
    if (c.attempt === 0) {
      S.results[c.item.id] = 'missed'; S.missed += 1;
      c.newBox = 0;
      updateBox(c.item.id, 0);
    }
    if (c.attempt < MAX_RETRIES) {
      const at = Math.min(S.queue.length, S.idx + 1 + REQUEUE_GAP);
      S.queue.splice(at, 0, { item: c.item, attempt: c.attempt + 1 });
      c.requeued = true;
    }
    sfx.bad();
  };

  /** After a miss the player performs the right keys once to lock them in. */
  const drill = (e) => {
    const c = s.current.card;
    if (matches(c.strokes[c.drillPos], e)) {
      c.drillPos += 1;
      if (c.drillPos === c.strokes.length) {
        c.status = 'drilled';
        sfx.ok();
        timer.current = setTimeout(advance, DRILL_DELAY);
      } else sfx.tick();
    } else {
      c.drillPos = 0;
      c.drillMiss += 1;
      sfx.bad();
    }
  };

  const onKey = (e) => {
    if (phase !== 'playing') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      else if (bare(e) && /^[1-9]$/.test(e.key) && Number(e.key) <= PACKS.length) {
        e.preventDefault();
        selectPack(Number(e.key) - 1);
      }
      return;
    }
    if (isModifierOnly(e)) return;
    e.preventDefault(); // every combo belongs to the dojo while playing
    if (e.repeat || e.key === 'Escape' || e.key === 'Tab') return;
    const S = s.current;
    const c = S.card;
    const enter = bare(e) && e.key === 'Enter';

    if (c.status === 'ok' || c.status === 'drilled') {
      if (enter) advance();
      return;
    }
    if (c.status === 'miss') {
      if (enter) advance(); else { drill(e); force(); }
      return;
    }
    // asking
    if (enter) { miss(); force(); return; } // "I don't know"
    if (bare(e) && e.key === S.hintKey) {
      if (c.hint <= c.pos) { c.hint = c.pos + 1; sfx.step(); force(); }
      return;
    }
    const ok = matches(c.strokes[c.pos], e);
    c.pressed.push({ caps: eventCaps(e), ok });
    if (!ok) miss();
    else if (++c.pos === c.strokes.length) correct();
    else sfx.tick();
    force();
  };

  // Session clock for the stat chip.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = setInterval(force, 250);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { phase, packIdx, selectPack, boxes, bests, session: s.current, start, onKey };
}
