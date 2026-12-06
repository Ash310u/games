// Shortcut packs. keys: strokes in keys.js notation; mac: optional Mac-specific keys.
//
// Left out on purpose because Chromium never hands them to a page (or handles
// them before the page can stop it): Ctrl+W, Ctrl+T, Ctrl+N, Ctrl+Tab,
// Ctrl+Shift+W/T/N/Q, Alt+D, Alt+←/→, F11, F12, Cmd+Q/H/M/W and Cmd+[ ].
// Readline's Ctrl+W, Ctrl+T, Ctrl+N and Alt+D are missing for that reason.

const i = (id, act, keys, tip, mac) => ({ id, act, keys, tip, mac });

const VIM = [
  i('dw', 'Delete to the start of the next word', ['d', 'w'], 'Operator + motion: d (delete) then w (word).'),
  i('ciw', 'Change the whole word under the cursor', ['c', 'i', 'w'], '"inner word" works from anywhere inside the word.'),
  i('gg', 'Jump to the first line of the file', ['g', 'g'], 'Prefix a count to jump to a line: 42gg.'),
  i('G', 'Jump to the last line of the file', ['G'], 'Shift+g. Pair it with gg to bounce between ends.'),
  i('dd', 'Delete the current line', ['d', 'd'], 'Doubling an operator acts on the whole line.'),
  i('yy', 'Yank (copy) the current line', ['y', 'y'], 'Paste it back with p, or 3yy for three lines.'),
  i('p', 'Put (paste) after the cursor', ['p'], 'Capital P puts before the cursor instead.'),
  i('u', 'Undo the last change', ['u'], 'Ctrl+R redoes it.'),
  i('redo', 'Redo the change you just undid', ['ctrl+r'], 'The opposite of u.'),
  i('indent', 'Indent the current line', ['>', '>'], '<< outdents. In visual mode a single > is enough.'),
  i('outdent', 'Outdent the current line', ['<', '<'], 'Use . to repeat it on the next lines.'),
  i('match', 'Jump to the matching bracket', ['%'], 'Works on (), [] and {} pairs.'),
  i('star', 'Search forward for the word under the cursor', ['*'], '# searches backward for it.'),
  i('zz', 'Scroll so the cursor line is centred', ['z', 'z'], 'zt puts it at the top, zb at the bottom.'),
  i('x', 'Delete the character under the cursor', ['x'], 'xp swaps two characters.'),
  i('A', 'Append at the end of the line', ['A'], 'I inserts at the first non-blank character.'),
  i('o', 'Open a new line below and insert', ['o'], 'Capital O opens the line above.'),
  i('O', 'Open a new line above and insert', ['O'], 'Lowercase o opens the line below.'),
  i('zero', 'Move to the very start of the line', ['0'], '^ stops at the first non-blank character instead.'),
  i('dollar', 'Move to the end of the line', ['$'], 'Same symbol as end-of-line in regex.'),
  i('caret', 'Move to the first non-blank character', ['^'], 'Also regex: ^ anchors the start.'),
  i('w', 'Move to the start of the next word', ['w'], 'W treats punctuation as part of the WORD.'),
  i('b', 'Move back to the start of the word', ['b'], 'e jumps to the end of the word.'),
  i('e', 'Move to the end of the word', ['e'], 'ge goes to the end of the previous word.'),
  i('ciq', 'Change the text inside double quotes', ['c', 'i', '"'], 'Jumps forward to the next quotes on the line.'),
  i('dip', 'Delete the text inside parentheses', ['d', 'i', '('], 'da( deletes the parentheses too.'),
  i('dot', 'Repeat the last change', ['.'], 'The most powerful key in Vim.'),
  i('J', 'Join the line below onto this one', ['J'], 'gJ joins without adding a space.'),
  i('tilde', 'Toggle the case of the character', ['~'], 'g~iw toggles the whole word.'),
  i('n', 'Jump to the next search match', ['n'], 'N goes the other way.'),
  i('N', 'Jump to the previous search match', ['N'], 'n goes forward again.'),
  i('D', 'Delete from the cursor to the end of the line', ['D'], 'Short for d$. C does the same and enters insert.'),
  i('yiw', 'Yank the word under the cursor', ['y', 'i', 'w'], 'viwp then replaces another word with it.'),
  i('halfdown', 'Scroll half a page down', ['ctrl+d'], 'Ctrl+U scrolls half a page up.'),
  i('halfup', 'Scroll half a page up', ['ctrl+u'], 'Ctrl+D scrolls half a page down.'),
  i('gUiw', 'Uppercase the word under the cursor', ['g', 'U', 'i', 'w'], 'guiw lowercases it.'),
  i('ZZ', 'Save and quit', ['Z', 'Z'], 'ZQ quits without saving.'),
];

const VSCODE = [
  i('quickopen', 'Quick Open a file by name', ['mod+p'], 'Type @ after it to jump to a symbol.'),
  i('palette', 'Open the Command Palette', ['mod+shift+p'], 'Every command lives here; F1 also works.'),
  i('nextmatch', 'Add the next match of the selection as a cursor', ['mod+d'], 'Ctrl+K Ctrl+D skips the current match.'),
  i('comment', 'Toggle a line comment', ['mod+/'], 'Shift+Alt+A toggles a block comment.'),
  i('lineup', 'Move the line up', ['alt+up'], 'Works on a whole selection of lines too.'),
  i('linedown', 'Move the line down', ['alt+down'], 'Alt+↑ moves it back up.'),
  i('copydown', 'Copy the line down', ['shift+alt+down'], 'Shift+Alt+↑ copies it upward.'),
  i('copyup', 'Copy the line up', ['shift+alt+up'], 'Shift+Alt+↓ copies it downward.'),
  i('delline', 'Delete the line', ['mod+shift+k'], 'No need to select it first.'),
  i('sidebar', 'Toggle the sidebar', ['mod+b'], 'More room for code when you need it.'),
  i('terminal', 'Toggle the integrated terminal', ['ctrl+`'], 'Ctrl+Shift+` opens a new terminal.'),
  i('selectall', 'Select every occurrence of the selection', ['mod+shift+l'], 'Then type once to edit them all.'),
  i('find', 'Find in the file', ['mod+f'], 'F3 / Shift+F3 step through matches.'),
  i('search', 'Search across all files', ['mod+shift+f'], 'Supports regex and include/exclude globs.'),
  i('gotoline', 'Go to a line number', ['mod+g'], 'Or type : in Quick Open.', ['ctrl+g']),
  i('symbol', 'Go to a symbol in the file', ['mod+shift+o'], 'Type : after @ to group symbols by kind.'),
  i('linebelow', 'Insert a new line below, wherever the cursor is', ['mod+enter'], 'Add Shift to insert above.'),
  i('lineabove', 'Insert a new line above', ['mod+shift+enter'], 'Without Shift it goes below.'),
  i('split', 'Split the editor', ['mod+\\'], 'Ctrl+1/2/3 focus each group.'),
  i('rename', 'Rename the symbol everywhere', ['f2'], 'Safer than find-and-replace.'),
  i('shortcuts', 'Open the keyboard shortcuts editor', ['mod+k', 'mod+s'], 'A chord: press the two combos one after the other.'),
  i('zen', 'Toggle Zen mode', ['mod+k', 'z'], 'Chord: release the keys, then press Z.'),
  i('bracket', 'Jump to the matching bracket', ['mod+shift+\\'], 'Like % in Vim.'),
  i('panel', 'Toggle the bottom panel', ['mod+j'], 'Problems, output and terminal live there.'),
  i('explorer', 'Show the file explorer', ['mod+shift+e'], 'Press it again to jump back to the editor.'),
  i('extensions', 'Show the extensions view', ['mod+shift+x'], 'Search the marketplace right there.'),
  i('scm', 'Show source control', ['ctrl+shift+g'], 'Stage, commit and diff without leaving the editor.'),
  i('format', 'Format the document', ['shift+alt+f'], 'On Linux VS Code it is Ctrl+Shift+I.'),
  i('selline', 'Select the current line', ['mod+l'], 'Press again to extend to the next line.'),
];

const TERMINAL = [
  i('home', 'Move to the start of the line', ['ctrl+a'], 'In tmux the prefix is often Ctrl+A too, so press it twice.'),
  i('end', 'Move to the end of the line', ['ctrl+e'], 'A for the start, E for the end.'),
  i('killback', 'Cut everything before the cursor', ['ctrl+u'], 'Handy for wiping a mistyped password.'),
  i('killfwd', 'Cut everything after the cursor', ['ctrl+k'], 'Ctrl+Y pastes it back.'),
  i('rsearch', 'Search back through command history', ['ctrl+r'], 'Press Ctrl+R again to step to older matches.'),
  i('wordback', 'Move back one word', ['alt+b'], 'On macOS enable "Use Option as Meta".'),
  i('wordfwd', 'Move forward one word', ['alt+f'], 'Alt+B goes back a word.'),
  i('clear', 'Clear the screen', ['ctrl+l'], 'Keeps the line you are typing.'),
  i('yank', 'Paste the last cut text', ['ctrl+y'], 'Alt+Y then cycles through older cuts.'),
  i('interrupt', 'Interrupt the running command', ['ctrl+c'], 'Sends SIGINT. Also abandons the current line.'),
  i('eof', 'Send end-of-input (or exit an empty shell)', ['ctrl+d'], 'On a non-empty line it deletes the character.'),
  i('suspend', 'Suspend the running job', ['ctrl+z'], 'fg brings it back, bg keeps it running.'),
  i('charback', 'Move back one character', ['ctrl+b'], 'Same as ←, without leaving home row.'),
  i('charfwd', 'Move forward one character', ['ctrl+f'], 'Same as →.'),
  i('prev', 'Previous command in history', ['ctrl+p'], 'Same as ↑.'),
  i('lastarg', 'Insert the last argument of the previous command', ['alt+.'], 'Press again to go further back.'),
  i('editor', 'Edit the command in $EDITOR', ['ctrl+x', 'ctrl+e'], 'A chord. Save and quit to run it.'),
  i('wordrub', 'Delete the word before the cursor', ['alt+backspace'], 'Stops at punctuation, unlike Ctrl+W.'),
  i('bs', 'Delete the character before the cursor', ['ctrl+h'], 'The classic Backspace control code.'),
  i('abort', 'Cancel a history search', ['ctrl+g'], 'Leaves the line as it was before Ctrl+R.'),
  i('bangbang', 'Repeat the last command (history expansion)', ['!', '!'], 'sudo !! reruns it as root.'),
];

export const PACKS = [
  { id: 'vim', name: 'Vim', sub: 'normal mode', items: VIM },
  { id: 'vscode', name: 'VS Code', sub: 'editor', items: VSCODE },
  { id: 'terminal', name: 'Terminal', sub: 'readline', items: TERMINAL },
];

export const SESSION_SIZE = 15;

/** The key sequence to perform on this platform, as strokes in notation. */
export const keysOf = (item, isMac) => (isMac && item.mac) || item.keys;

/** Tip text; VS Code tips name Cmd/Option/Shift symbols on a Mac (Ctrl+` stays Ctrl). */
export function tipOf(pack, item, isMac) {
  if (!isMac || pack.id !== 'vscode') return item.tip;
  return item.tip.replace(/Ctrl\+(?!`)/g, '⌘').replace(/Shift\+/g, '⇧').replace(/Alt\+/g, '⌥');
}

/** A hint key that is never part of the pack's answers. */
export function hintKeyFor(pack) {
  const used = new Set(pack.items.flatMap((it) => [...it.keys, ...(it.mac ?? [])]));
  return ['?', 'h', 'q'].find((k) => !used.has(k));
}
