# Warp Type

A pixel space typing test. Type the words on screen; every word you finish is an
obstacle your ship dodges, every wrong word is a hit.

Run the arcade from the repo root (`npm run dev`) and open `#/warp-type`.

## How it plays

- **Correct word**: the ship swerves or barrel-rolls past the obstacle. Every 5th clean word in a row fires a laser.
- **Wrong word**: the obstacle hits you and you lose a shield. No shields left = hull destroyed.
- **Warp mode**: survive checkpoints at 10 → 15 → 20 → 30 → 60 → 120 s. Each one raises a minimum pace; type slower than that and obstacles reach you anyway.
- **Time mode**: classic 15 / 30 / 60 / 120 s test.
- Live WPM, raw, accuracy, errors and combo in the side panel; results show a WPM graph and character breakdown.

## Keys

| key | action |
| --- | --- |
| `tab` | restart |
| `esc` / `shift+enter` | stop the run |
| `ctrl+backspace` | clear the current word |
| `enter` | next run (on results) |

## Files

- `useWarpGame.js`: Warp Type rules (shields, checkpoints, pace) on top of the shared `typing-core` session.
- `game/`: the canvas engine, sprites and pixel font.
- `components/`: canvas, stats panel, options dock, results.
