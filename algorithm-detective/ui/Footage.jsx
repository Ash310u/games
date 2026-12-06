import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

/**
 * Security footage: replays recorded frames of the culprit's run.
 * Controlled from the game's onKey through the imperative handle
 * (toggle / step), so it never listens to the keyboard itself.
 */
const Footage = forwardRef(function Footage({ data, big = false }, ref) {
  const { frames } = data;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const iRef = useRef(0);
  iRef.current = i;
  const ms = Math.max(70, Math.min(420, 15000 / frames.length));

  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => {
      if (iRef.current >= frames.length - 1) setPlaying(false);
      else setI(iRef.current + 1);
    }, i === 0 ? 700 : ms);
    return () => clearTimeout(t);
  }, [playing, i, ms, frames.length]);

  useImperativeHandle(ref, () => ({
    toggle() {
      if (iRef.current >= frames.length - 1) { setI(0); setPlaying(true); return; }
      setPlaying((p) => !p);
    },
    step(d) {
      setPlaying(false);
      setI(Math.max(0, Math.min(frames.length - 1, iRef.current + d)));
    },
  }), [frames.length]);

  const f = frames[i];
  return (
    <div className={`ad-foot${big ? ' big' : ''}`}>
      <div className="ad-foot-screen">
        <span className="ad-foot-rec">{playing ? '● REC' : '❚❚ PAUSED'}</span>
        <Screen data={data} f={f} />
      </div>
      <div className="ad-foot-msg">{f.msg || ' '}</div>
      <div className="ad-foot-bar">
        <span className="ad-foot-track"><i style={{ width: `${((i + 1) / frames.length) * 100}%` }} /></span>
        <span className="ad-foot-count">{i + 1}/{frames.length}</span>
      </div>
      {data.note && <div className="ad-foot-note">{data.note}</div>}
    </div>
  );
});
export default Footage;

function Screen({ data, f }) {
  switch (data.kind) {
    case 'bars': return <Bars f={f} frames={data.frames} />;
    case 'graph': return f.conn ? <ConnView f={f} pos={data.pos} /> : <GraphView f={f} data={data} />;
    case 'table': return <TableView f={f} data={data} />;
    case 'text': return <TextView f={f} />;
    case 'cache': return <CacheView f={f} />;
    case 'ds': return <DsView f={f} />;
    default: return null;
  }
}

function Bars({ f, frames }) {
  const max = Math.max(...f.a, ...(f.aux ?? []).filter((x) => x != null), 1);
  const hasAux = frames.some((x) => x.aux);
  const hl = new Map(f.hl ?? []);
  const auxHl = new Map(f.auxHl ?? []);
  const done = new Set(f.done ?? []);
  const [lo, hi] = f.range ?? [0, f.a.length - 1];
  const ptr = f.ptr ?? [];
  return (
    <div className="ad-bars">
      {(f.target != null || f.sum != null) && (
        <div className="ad-bars-tag">{f.sum != null ? `target sum ${f.sum}` : `looking for ${f.target}`}{f.set ? ` · set {${f.set.join(', ')}}` : ''}</div>
      )}
      <div className={`ad-bars-row${hasAux ? '' : ' tall'}`}>
        {f.a.map((v, i) => (
          <div key={i} className={`ad-bar ${hl.get(i) ?? (done.has(i) ? 'done' : '')}${f.range && (i < lo || i > hi) ? ' out' : ''}${f.target === v ? ' tgt' : ''}`}>
            <i style={{ height: `${(v / max) * 100}%` }} />
            <b>{v}</b>
            {ptr.includes(i) && <em>{ptr[0] === i ? 'L' : 'R'}</em>}
          </div>
        ))}
      </div>
      {hasAux && (
        <div className="ad-bars-aux">
          <span>buffer</span>
          {f.a.map((_, i) => {
            const v = f.aux?.[i];
            return (
              <div key={i} className={`ad-bar mini ${auxHl.get(i) ?? ''}`}>
                {v != null && <i style={{ height: `${(v / max) * 100}%` }} />}
                {v != null && <b>{v}</b>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const NODE_CLS = ['', 'front', 'done', 'cur'];
const EDGE_CLS = ['', 'look', 'used', 'dead'];

function GraphView({ f, data }) {
  const { pos, edges, directed, weighted } = data;
  const hot = new Set(f.hot ?? []);
  return (
    <div className="ad-graph">
      <svg viewBox="-4 -4 108 108" preserveAspectRatio="xMidYMid meet">
        <defs>
          <marker id="ad-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
        {edges.map(([u, v, w], k) => {
          const [x1, y1] = pos[u], [x2, y2] = pos[v];
          const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
          const r = 6.5;
          return (
            <g key={k} className={`ad-edge ${EDGE_CLS[f.edge?.[k] ?? 0]}`}>
              <line x1={x1 + (dx / L) * r} y1={y1 + (dy / L) * r} x2={x2 - (dx / L) * r} y2={y2 - (dy / L) * r} markerEnd={directed ? 'url(#ad-arrow)' : undefined} />
              {weighted && <text x={(x1 + x2) / 2 + (dy / L) * 3.5} y={(y1 + y2) / 2 - (dx / L) * 3.5 + 1.5}>{w}</text>}
            </g>
          );
        })}
        {pos.map(([x, y], u) => (
          <g key={u} className={`ad-node ${NODE_CLS[f.node?.[u] ?? 0]}${hot.has(u) ? ' hot' : ''}`}>
            <circle cx={x} cy={y} r="6" />
            <text x={x} y={y + 2}>{u}</text>
            {f.order?.[u] > 0 && <text className="ad-node-ord" x={x + 6} y={y - 5}>#{f.order[u]}</text>}
            {f.label?.[u] && <text className="ad-node-lab" x={x} y={y + 12}>{f.label[u]}</text>}
          </g>
        ))}
      </svg>
      {f.side && <div className="ad-graph-side"><b>{f.side.title}:</b> {f.side.items.length ? f.side.items.join('  ') : '—'}</div>}
    </div>
  );
}

const GROUP = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
function ConnView({ f, pos }) {
  const roots = f.root ? [...new Set(f.root)] : [];
  const hot = new Set(f.hot ?? []);
  return (
    <div className="ad-graph">
      <svg viewBox="-4 -4 108 108" preserveAspectRatio="xMidYMid meet">
        {f.links.map(([u, v], k) => (
          <line key={k} className="ad-link" x1={pos[u][0]} y1={pos[u][1]} x2={pos[v][0]} y2={pos[v][1]} />
        ))}
        {pos.map(([x, y], u) => (
          <g key={u} className={`ad-node${hot.has(u) ? ' hot' : ''}`}>
            <circle cx={x} cy={y} r="6" style={f.root ? { fill: GROUP[roots.indexOf(f.root[u]) % GROUP.length], stroke: '#2b2118' } : undefined} />
            <text x={x} y={y + 2} style={f.root ? { fill: '#fff' } : undefined}>{u}</text>
            {f.root && <text className="ad-node-lab" x={x} y={y + 12}>→{f.root[u]}</text>}
          </g>
        ))}
      </svg>
      <div className="ad-graph-side">
        {f.kind === 'q' ? <><b>question:</b> {f.hot[0]} ~ {f.hot[1]}? <b className={f.ans ? 'yes' : 'no'}>{f.ans ? 'YES' : 'NO'}</b></> : <><b>introduction:</b> {f.hot[0]} meets {f.hot[1]}</>}
      </div>
    </div>
  );
}

function TableView({ f, data }) {
  const deps = new Set((f.deps ?? []).map(([i, j]) => `${i},${j}`));
  if (f.ham) return <div className="ad-tab-ham">{f.table[0].map((v, j) => <span key={j} className={f.cur[1] === j ? 'cur' : ''}>{v ?? '·'}</span>)}</div>;
  return (
    <div className="ad-tab-wrap">
      {data.colTitle && <div className="ad-tab-title">{data.colTitle} →</div>}
      <table className="ad-tab">
        <thead>
          <tr><th />{data.cols.map((c, j) => <th key={j}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {f.table.map((row, i) => (
            <tr key={i}>
              <th>{data.rows[i]}</th>
              {row.map((v, j) => {
                const cur = f.cur && f.cur[0] === i && f.cur[1] === j;
                return <td key={j} className={cur ? 'cur' : deps.has(`${i},${j}`) ? 'dep' : v == null ? 'empty' : ''}>{v ?? ''}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TextView({ f }) {
  const found = new Set();
  (f.found ?? []).forEach((s) => { for (let k = 0; k < f.pat.length; k++) found.add(s + k); });
  const cmpAt = f.j >= 0 ? f.shift + f.j : -1;
  return (
    <div className="ad-text">
      <div className="ad-text-row">
        {[...f.text].map((c, i) => (
          <span key={i} className={`${i === cmpAt ? (f.ok ? 'ok' : 'bad') : ''}${found.has(i) ? ' found' : ''}${i >= f.shift && i < f.shift + f.pat.length ? ' win' : ''}`}>{c}</span>
        ))}
      </div>
      <div className="ad-text-row pat" style={{ '--shift': f.shift }}>
        {[...f.pat].map((c, j) => <span key={j} className={j === f.j ? (f.ok ? 'ok' : 'bad') : ''}>{c}</span>)}
      </div>
      {f.fail && <div className="ad-text-extra">border table: {f.fail.join(' ')}</div>}
      {f.hashP != null && <div className="ad-text-extra">window hash <b>{f.hashT}</b> · pattern hash <b>{f.hashP}</b></div>}
      {f.skip && <div className="ad-text-extra">skip table: {Object.entries(f.skip).map(([k, v]) => `${k}:${v}`).join(' ')} · other: {f.pat.length}</div>}
    </div>
  );
}

const letter = (x) => String.fromCharCode(65 + x);
function CacheView({ f }) {
  return (
    <div className="ad-cache">
      <div className="ad-cache-reqs">
        {f.reqs.map((x, i) => <span key={i} className={i === f.time ? 'cur' : i < f.time ? 'past' : ''}>{letter(x)}</span>)}
      </div>
      <div className="ad-cache-slots">
        {f.frames.map((x, i) => (
          <div key={i} className={`ad-cache-slot${x === f.req ? (f.hit ? ' hit' : ' new') : ''}`}>
            <b>{x == null ? '·' : letter(x)}</b>
            <small>{f.meta[i]}</small>
          </div>
        ))}
      </div>
      <div className="ad-cache-res">
        <b className={f.hit ? 'yes' : 'no'}>{f.hit ? 'HIT' : 'MISS'}</b>
        {f.victim != null && <span> · evicted {letter(f.victim)}</span>}
        <span className="ad-cache-tally"> · hits {f.hits} / misses {f.misses}</span>
      </div>
    </div>
  );
}

function DsView({ f }) {
  return (
    <div className="ad-ds">
      <div className="ad-ds-label">waiting room</div>
      <div className="ad-ds-room">
        {f.items.length ? f.items.map((x, i) => <span key={`${i}-${x}`} className={f.op === 'push' && x === f.x && i === f.items.lastIndexOf(f.x) ? 'new' : ''}>{x}</span>) : <em>empty</em>}
      </div>
      <div className="ad-ds-label">called out, in order</div>
      <div className="ad-ds-out">
        {f.out.map((x, i) => <span key={i} className={i === f.out.length - 1 && f.op === 'pop' ? 'new' : ''}>{x}</span>)}
      </div>
    </div>
  );
}
