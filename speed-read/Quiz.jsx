import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, shuffle } from '../kit/index.js';

const FEEDBACK_MS = 1000;

/** Prepare questions with shuffled options; `a` is remapped to the new index. */
export function prepareQuestions(questions) {
  return questions.map(({ q, o, a }) => {
    const order = shuffle(o.map((_, i) => i));
    return { q, o: order.map((i) => o[i]), a: order.indexOf(a) };
  });
}

/** Quiz state machine: answer(i) with 0–3; onDone(answers) after the last feedback. */
export function useQuiz(questions, onDone) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const timer = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => { setIdx(0); setPicked(null); setAnswers([]); return () => clearTimeout(timer.current); }, [questions]);

  const answer = useCallback((i) => {
    if (!questions || picked !== null || idx >= questions.length || i >= questions[idx].o.length) return;
    const ok = i === questions[idx].a;
    ok ? sfx.ok() : sfx.bad();
    setPicked(i);
    const next = [...answers, ok];
    setAnswers(next);
    timer.current = setTimeout(() => {
      setPicked(null);
      if (idx + 1 >= questions.length) doneRef.current?.(next);
      else setIdx(idx + 1);
    }, FEEDBACK_MS);
  }, [questions, picked, idx, answers]);

  return { idx, picked, answers, answer };
}

export default function Quiz({ questions, quiz }) {
  const { idx, picked, answers } = quiz;
  const item = questions[idx];
  if (!item) return null;
  return (
    <div className="sr-quiz" data-q={idx} data-answer={item.a} data-picked={picked ?? ''}>
      <div className="sr-quiz-head">
        <span className="gk-eyebrow">comprehension · {idx + 1} / {questions.length}</span>
        <div className="sr-quiz-dots">
          {questions.map((_, i) => <i key={i} className={i < answers.length ? (answers[i] ? 'ok' : 'bad') : i === idx ? 'cur' : ''} />)}
        </div>
      </div>
      <h2 className="sr-quiz-q" key={idx}>{item.q}</h2>
      <div className="sr-opts" key={`o${idx}`}>
        {item.o.map((o, i) => {
          let cls = '';
          if (picked !== null) {
            if (i === item.a) cls = 'is-right';
            else if (i === picked) cls = 'is-wrong';
            else cls = 'is-dim';
          }
          return (
            <button key={i} type="button" tabIndex={-1} className={`sr-opt ${cls}`} style={{ animationDelay: `${i * 50}ms` }}
              onMouseDown={(e) => e.preventDefault()} onClick={() => quiz.answer(i)}>
              <kbd>{i + 1}</kbd><span>{o}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
