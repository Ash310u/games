# games for developers

**Your agents are busy. Play something.**

Small keyboard games for the minutes between prompts: while the swarm runs,
CI spins or the diff renders. Typing, memory and pattern puzzles you can finish
before the next prompt comes back.

Built by [@ash310u](https://github.com/ash310u). React + Vite, no backend; best
scores stay in your browser.

## Run

```bash
npm install
npm run dev
```

Open the printed URL.

| page | what's there |
| --- | --- |
| `/` | landing page with every game |
| `/games` | all games with tag filters |
| `/games/<slug>` | one game, e.g. `/games/echo-grid` |

## Deploy

`npm run build` makes a static site in `dist/`.

- **Vercel**: works as is (`vercel.json` sends every path to the app).
- **GitHub Pages / other static hosts**: the build also writes `dist/404.html`,
  so `/games/...` paths load the app. Serve it from the domain root (a custom
  domain or a `<user>.github.io` repo); for a project sub-path, set `base` in
  `vite.config.js`.

## Games

| game | what it is |
| --- | --- |
| [`warp-type`](warp-type) | A pixel space typing test. Every word you type is an obstacle your ship dodges. |
| [`gut-check`](gut-check) | A daily set of five perception tests with one score: count, track, angle, tempo, split. Drawn in the sketchbook style. |
| [`odds-of-wanting`](odds-of-wanting) | One red button. Ask a yes or no question, press it, and watch a chain of prime arithmetic roll a YES / NO split. |
| [`echo-grid`](echo-grid) | Lights flash in a sequence; repeat it from memory while the grid grows from 3×3 to 9×9. |
| [`ghost-keys`](ghost-keys) | A word flashes and vanishes; type it from memory. |
| [`cipher-rush`](cipher-rush) | Words scrambled with a secret letter key; crack the pattern and type the real word. |
| [`next-in-line`](next-in-line) | Sequences with a hidden rule; type what comes next. |
| [`word-chain`](word-chain) | Each word starts with the last letter of the one before, against a shrinking timer. |
| [`constellation`](constellation) | Numbered stars flash, then go blank; connect them in order from memory. |
| [`key-pop`](key-pop) | Hit each letter before its ring closes. |
| [`mirror-type`](mirror-type) | A typing test with mirrored, flipped and upside-down text. |
| [`color-clash`](color-clash) | Type the ink colour, not the word. |
| [`key-maze`](key-maze) | Type a neighbour tile's letter to move through a maze. |

Early prototypes of the first idea are in [`typestrike/`](typestrike) (plain HTML pages, open them directly).

## Layout

```
index.js          registry: every game (lazy-loaded)
app/              the site: landing page, games page, routing, card previews
kit/              shared game frame: layout, overlays, best scores, sounds
typing-core/      shared typing engine + UI, reused by every typing game
<slug>/           one folder per game (+ Preview.jsx for its card)
```

### kit

- `<GameShell>`: full-page frame with back link, title, live stats, sound
  toggle, a centred stage and key hints. All keyboard input arrives through its
  `onKey` prop, routed through a hidden focused input so keyboard-shortcut
  extensions like Vimium don't hijack keys.
- `<Overlay>`: start and game-over cards.
- `useBest`, `useRaf`, `useTextInput`, `rand`, `pick`, `shuffle`.
- `sfx`, `tone`, `useSound`: shared sounds and the global sound toggle.

### typing-core

- `useTypingSession(options)`: Monkeytype-style word stream (input, keystrokes,
  timing, per-second samples, results). Games hook in with `onStart`, `onChar`,
  `onWord`, `onTick`, `onFinish`, `initState` and `onRestart`.
- `liveStats`, `charBreakdown`, `wordProgress`: wpm / raw / accuracy maths.
- `LISTS`, `genWords`: word lists.
- `<TypingTape>`, `<WpmChart>`, `<KeySink>`, `tone`.

## Adding a game

1. Create `<slug>/index.js` with a default-exported React component. It gets a
   `backHref` prop; wrap it in the kit's `GameShell` for the shared look.
2. Add an entry to `GAMES` in `index.js`, an accent colour in `app/meta.js`,
   and a `Preview.jsx` for its card (registered in `app/previews.js`).
3. Scope the game's CSS under its own class prefix.

## License

[MIT](LICENSE) © 2026 [ash310u](https://github.com/ash310u). Use it, fork it, learn from it;
just keep the copyright notice.

Third-party pieces keep their own licenses: the Press Start 2P, VT323, Inter,
Geist Mono, Patrick Hand, Permanent Marker and Silkscreen fonts are under the
SIL Open Font License, and the Word Chain dictionary
(`an-array-of-english-words`) is MIT.
