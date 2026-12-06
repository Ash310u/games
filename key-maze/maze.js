// Pure maze logic: generation, shortest paths, letter assignment, level tuning.
import { rand, shuffle } from '../kit/index.js';

// Direction bits stored per cell in `open` (a set bit = passage that way).
export const N = 1, E = 2, S = 4, W = 8;
export const DIRS = [
  { bit: N, dx: 0, dy: -1, back: S },
  { bit: E, dx: 1, dy: 0, back: W },
  { bit: S, dx: 0, dy: 1, back: N },
  { bit: W, dx: -1, dy: 0, back: E },
];

// Uppercase, minus I and O (too easy to confuse with 1 / 0 / l).
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');

/** Perfect maze by recursive backtracking, then `extra` random walls knocked out to add loops. */
export function generateMaze(cols, rows, extra = 0) {
  const open = new Array(cols * rows).fill(0);
  const seen = new Uint8Array(cols * rows);
  const stack = [0];
  seen[0] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % cols, y = (c / cols) | 0;
    const options = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[rand(options.length)];
    const n = (y + d.dy) * cols + x + d.dx;
    open[c] |= d.bit;
    open[n] |= d.back;
    seen[n] = 1;
    stack.push(n);
  }
  // Knock out a few remaining interior walls (east or south of a cell) to create loops.
  for (let tries = 0, done = 0; done < extra && tries < extra * 30; tries++) {
    const c = rand(cols * rows);
    const x = c % cols, y = (c / cols) | 0;
    const d = rand(2) ? DIRS[1] : DIRS[2];
    if (x + d.dx >= cols || y + d.dy >= rows || open[c] & d.bit) continue;
    open[c] |= d.bit;
    open[(y + d.dy) * cols + x + d.dx] |= d.back;
    done++;
  }
  return { cols, rows, open, start: 0, goal: cols * rows - 1 };
}

/** Cells reachable in one step from `c`. */
export function neighbours(maze, c) {
  const { cols, open } = maze;
  const out = [];
  for (const d of DIRS) if (open[c] & d.bit) out.push(c + d.dx + d.dy * cols);
  return out;
}

/** The cell one step from `c` in direction `d`, or -1 if a wall is in the way. */
export function step(maze, c, d) {
  return maze.open[c] & d.bit ? c + d.dx + d.dy * maze.cols : -1;
}

/** BFS shortest path length (in moves) between two cells. */
export function shortestPath(maze, from, to) {
  const dist = new Int32Array(maze.open.length).fill(-1);
  const q = [from];
  dist[from] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === to) return dist[c];
    for (const n of neighbours(maze, c)) if (dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
  }
  return -1;
}

/**
 * A letter per cell such that every cell differs from its neighbours and from
 * anything two steps away. So from ANY tile the open neighbours carry distinct
 * letters and every typed move is unambiguous. Each cell has at most 4 + 12 = 16
 * such cells, fewer than the 24 letters, so the greedy pass can never get stuck.
 */
export function assignLetters(maze) {
  const letters = new Array(maze.open.length).fill(null);
  for (const c of shuffle(maze.open.map((_, i) => i))) {
    const taken = new Set();
    for (const n of neighbours(maze, c)) {
      taken.add(letters[n]);
      for (const m of neighbours(maze, n)) if (m !== c) taken.add(letters[m]);
    }
    const free = ALPHABET.filter((l) => !taken.has(l));
    letters[c] = free[rand(free.length)];
  }
  return letters;
}

/** Difficulty for level n (1-based). */
export function levelConfig(n) {
  const cols = Math.min(17, 5 + 2 * n);
  const rows = Math.min(11, 4 + n);
  return {
    cols,
    rows,
    extra: Math.round(cols * rows * 0.05),
    interval: Math.max(3.5, 8 - 0.75 * (n - 1)), // seconds between reshuffles
    pace: Math.max(0.85, 2 - 0.15 * (n - 1)), // seconds allowed per shortest-path step
  };
}
