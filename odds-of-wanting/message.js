// Turns the typed message into a number the roll can chew on.
// Text → bytes (hex, binary) → word pieces → piece ids → one folded number.
// Nothing here is saved or sent anywhere; it all happens in the page.
const VOCAB = 50257; // ids land in a vocabulary-sized range
const PIECE = 4; // longest word piece, in characters
const MERSENNE = 2147483647n; // 2^31 - 1, a prime

const fmt = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const more = (list, keep) => (list.length > keep ? ' …' : '');

/** Words are split into short pieces; every punctuation mark is its own piece. */
export function tokenize(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
  return words.flatMap((w) => {
    const chars = [...w];
    const out = [];
    for (let i = 0; i < chars.length; i += PIECE) out.push((i ? '-' : '') + chars.slice(i, i + PIECE).join(''));
    return out;
  });
}

/** FNV-1a over the piece's bytes, squeezed into the vocabulary range. */
export function tokenId(piece) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(piece)) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  return h % VOCAB;
}

/**
 * The message's working: the steps to show and the number it boils down to.
 * Returns null when there is nothing typed.
 */
export function digest(message) {
  const text = message.trim();
  if (!text) return null;
  const bytes = [...new TextEncoder().encode(text)];
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0'));
  const bits = bytes.map((b) => b.toString(2).padStart(8, '0'));
  const ones = bits.join('').split('1').length - 1;
  const pieces = tokenize(text);
  const ids = pieces.map(tokenId);

  // Fold: start from the count of 1 bits, then push every id through in order.
  let value = BigInt(ones) + 7919n;
  for (const id of ids) value = (value * 131n + BigInt(id)) % MERSENNE;

  const steps = [
    { text: 'message → hex', value: hex.slice(0, 7).join(' ') + more(hex, 7) },
    { text: '→ binary', value: `${bits.slice(0, 2).join(' ')}${more(bits, 2)}`, tail: ` ${ones} ones` },
    { text: `tokenize → ${pieces.length} piece${pieces.length === 1 ? '' : 's'}`, value: pieces.slice(0, 3).join(' ') + more(pieces, 3) },
    { text: 'piece ids', value: ids.slice(0, 3).map(fmt).join(' · ') + more(ids, 3) },
    { text: 'fold ids + ones', value: fmt(value) },
  ];
  return { steps, value };
}
