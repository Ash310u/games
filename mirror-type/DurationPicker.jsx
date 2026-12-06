export const DURATIONS = { 1: 30, 2: 60 };

/** 30s / 60s switch, also bound to keys 1 and 2. */
export default function DurationPicker({ duration, onPick }) {
  return (
    <div className="mt-durs">
      {Object.entries(DURATIONS).map(([k, d]) => (
        <button key={k} className={d === duration ? 'on' : ''} onClick={(e) => { e.currentTarget.blur(); onPick(d); }}>
          <kbd>{k}</kbd> {d}s
        </button>
      ))}
    </div>
  );
}
