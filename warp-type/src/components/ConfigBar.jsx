export default function ConfigBar({ cfg, set }) {
  const btn = (k, v, label) => (
    <button
      key={String(v)}
      className={cfg[k] === v ? 'on' : ''}
      onClick={(e) => { set({ ...cfg, [k]: v }); e.currentTarget.blur(); }}
    >{label}</button>
  );
  return (
    <nav className="dock pbox">
      <div className="grp">
        {btn('mode', 'warp', 'warp')}
        {btn('mode', 'time', 'time')}
      </div>
      <div className="grp">
        {cfg.mode === 'time'
          ? [15, 30, 60, 120].map((x) => btn('time', x, x))
          : <span className="glbl">10›15›20›30›60›120</span>}
      </div>
      <div className="grp">
        <span className="glbl">shields</span>
        {[1, 3, 0].map((x) => btn('shields', x, x || '∞'))}
      </div>
      <div className="grp">
        {btn('list', 'english', 'english')}
        {btn('list', 'galactic', 'galactic')}
      </div>
      <div className="grp">
        <button className={cfg.sound ? 'on' : ''} onClick={(e) => { set({ ...cfg, sound: !cfg.sound }); e.currentTarget.blur(); }}>
          {cfg.sound ? 'sound on' : 'sound off'}
        </button>
      </div>
      <div className="grp keys">
        <span><kbd>tab</kbd> restart</span>
        <span><kbd>esc</kbd> / <kbd>shift</kbd>+<kbd>enter</kbd> stop</span>
      </div>
    </nav>
  );
}
