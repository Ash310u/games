// Key strokes: parsing the pack notation, matching KeyboardEvents, and labels.
//
// Notation: a single character ('d', 'G', '%') is a plain key compared by e.key
// (shift allowed, it is what makes 'G'). Anything else is a combo like
// 'mod+shift+p' compared by physical key (e.code), so Alt/Option and Shift
// never change what the key is. 'mod' is Ctrl, or Cmd on a Mac.

export const IS_MAC = typeof navigator !== 'undefined'
  && /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');

const CODE_KEYS = {
  Backquote: '`', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Period: '.',
  Comma: ',', Minus: '-', Equal: '=', Semicolon: ';', Quote: "'", Enter: 'enter', NumpadEnter: 'enter',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Backspace: 'backspace',
  Space: 'space', Tab: 'tab', Delete: 'delete', Escape: 'esc',
};

/** Physical key name for an event: 'p', '7', '`', 'up', 'f2'... */
function codeKey(e) {
  const c = e.code || '';
  if (/^Key[A-Z]$/.test(c)) return c.slice(3).toLowerCase();
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^F\d{1,2}$/.test(c)) return c.toLowerCase();
  return CODE_KEYS[c] ?? (e.key || '').toLowerCase();
}

export function parseStroke(s) {
  if (s.length === 1) return { char: s };
  const parts = s.split('+');
  const key = parts.pop();
  const has = (m) => parts.includes(m);
  return { key, mod: has('mod'), ctrl: has('ctrl'), shift: has('shift'), alt: has('alt') };
}

/** Does the keydown event perform this stroke? */
export function matches(stroke, e) {
  if (stroke.char) return !e.ctrlKey && !e.metaKey && !e.altKey && e.key === stroke.char;
  if (stroke.mod) {
    if (e.ctrlKey === e.metaKey) return false; // need exactly one of Ctrl / Cmd
  } else if (e.ctrlKey !== stroke.ctrl || e.metaKey) {
    return false;
  }
  return e.shiftKey === stroke.shift && e.altKey === stroke.alt && codeKey(e) === stroke.key;
}

/** Keys that never count as a stroke on their own. */
export const isModifierOnly = (e) => ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Fn', 'OS', 'Hyper', 'Super'].includes(e.key);

const MOD_LABEL = IS_MAC
  ? { ctrl: '⌃', alt: '⌥', shift: '⇧', mod: '⌘', meta: '⌘' }
  : { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', mod: 'Ctrl', meta: 'Win' };
// Display order follows each platform's convention.
const MOD_ORDER = IS_MAC ? ['ctrl', 'alt', 'shift', 'mod'] : ['ctrl', 'mod', 'shift', 'alt'];
const KEY_LABEL = {
  up: '↑', down: '↓', left: '←', right: '→', space: 'Space', tab: 'Tab', esc: 'Esc',
  enter: IS_MAC ? '⏎' : 'Enter', backspace: IS_MAC ? '⌫' : 'Backspace', delete: 'Del',
};
const keyLabel = (k) => KEY_LABEL[k] ?? (/^f\d+$/.test(k) ? k.toUpperCase() : k.length === 1 ? k.toUpperCase() : k);

/** Keycap labels for one stroke, e.g. ['Ctrl', 'Shift', 'P'] or ['G']. */
export function strokeCaps(stroke) {
  if (stroke.char) return [stroke.char === ' ' ? 'Space' : stroke.char];
  return [...MOD_ORDER.filter((m) => stroke[m]).map((m) => MOD_LABEL[m]), keyLabel(stroke.key)];
}

/** Keycap labels for what the player actually pressed. */
export function eventCaps(e) {
  if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) return [e.key === ' ' ? 'Space' : e.key];
  const mods = { ctrl: e.ctrlKey, mod: false, meta: e.metaKey, shift: e.shiftKey, alt: e.altKey };
  const order = IS_MAC ? ['ctrl', 'alt', 'shift', 'meta'] : ['ctrl', 'meta', 'shift', 'alt'];
  return [...order.filter((m) => mods[m]).map((m) => MOD_LABEL[m]), keyLabel(codeKey(e))];
}

/** Plain text version of a key sequence, e.g. "Ctrl+K Ctrl+S" or "ciw". */
export function seqText(strokes) {
  if (strokes.every((s) => s.char)) return strokes.map((s) => s.char).join('');
  return strokes.map((s) => strokeCaps(s).join(IS_MAC ? '' : '+')).join(' ');
}
