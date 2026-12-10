export const NAME = 'The Odds of Wanting';

/** Which way a split leans. */
export function lean(yes) {
  if (yes === 50) return 'tie';
  return yes > 50 ? 'yes' : 'no';
}

/** Plain text result for the clipboard. */
export function shareText(question, yes, url) {
  const q = question.trim();
  return [NAME, q && `"${q}"`, `YES ${yes}% · NO ${100 - yes}%`, url].filter(Boolean).join('\n');
}
