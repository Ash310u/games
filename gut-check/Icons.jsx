// Small hand-drawn icons, one per event.
const paths = {
  count: <g fill="currentColor" stroke="none"><circle cx="5" cy="6" r="2" /><circle cx="13" cy="4" r="2" /><circle cx="17" cy="11" r="2" /><circle cx="8" cy="13" r="2" /><circle cx="14" cy="18" r="2" /><circle cx="4" cy="18" r="2" /></g>,
  track: <g><path d="M2 18 Q8 -4 14 10" strokeDasharray="2 3" /><circle cx="16" cy="14" r="3" fill="currentColor" /></g>,
  angle: <g><path d="M3 18 H19 M3 18 L15 4" /><path d="M10 18 A7 7 0 0 0 8 12.5" strokeWidth="1.5" /></g>,
  tempo: <path d="M4 16 V6 M9 18 V4 M14 16 V6 M19 13 V9" />,
  split: <path d="M2 11 H20 M13 4 V18" />,
};

export default function EventIcon({ id }) {
  return (
    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      {paths[id]}
    </svg>
  );
}
