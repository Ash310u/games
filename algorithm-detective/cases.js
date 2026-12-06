/**
 * The case files. Each case: a culprit (or a pool to pick from), the line-up
 * of suspects for the accusation box, the scene description, the key insight
 * shown when the case is closed, and look-alikes with a one-line "why not".
 */
export const RANKS = [
  { id: 'rookie', name: 'Rookie', mult: 1, blurb: 'classic sorts and searches' },
  { id: 'detective', name: 'Detective', mult: 2, blurb: 'graphs, counting sorts, two pointers' },
  { id: 'chief', name: 'Chief inspector', mult: 3, blurb: 'DP, string search, caches, hybrids' },
  { id: 'mixed', name: 'Mixed', mult: 0, blurb: 'any case from any desk' },
];

const ROOKIE_SORTS = ['bubble', 'insertion', 'selection', 'merge', 'quick', 'heap'];
const ALL_SORTS = ['bubble', 'insertion', 'selection', 'merge', 'quick', 'heap', 'shell', 'counting', 'radix', 'timsort'];
const SEARCHES = ['linear', 'binary', 'jump', 'interpolation', 'exponential'];
const TRAVERSALS = ['bfs', 'dfs', 'dijkstra', 'bellmanFord', 'prim', 'kahn'];
const SORT_SCENE = 'A shuffled list was found, hours later, perfectly sorted. Somebody did it.';

export const CASES = [
  // ---------------- rookie ----------------
  {
    id: 'bubble', rank: 'rookie', title: 'Pass After Pass', culprit: 'bubble', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'Only neighbour swaps, whole passes, an early exit on a clean pass: quadratic in general, linear on sorted data, and stable. A small value at the far end (a "turtle") crawls home one slot per pass.',
    lookalikes: [
      { id: 'insertion', why: 'Also quadratic, stable and adaptive, but a turtle costs it one quick insertion, not n passes.' },
      { id: 'selection', why: 'Never adaptive: a sorted list still costs it n²/2 comparisons, and its long swaps break stability.' },
      { id: 'merge', why: 'n log n growth (×2.2 per doubling) and a second array the size of the input.' },
    ],
  },
  {
    id: 'insertion', rank: 'rookie', title: 'The Sorted Alibi', culprit: 'insertion', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'Linear on sorted input, quadratic on random, in place and stable: each newcomer slides left into an always-sorted prefix. One misplaced item costs just one insertion.',
    lookalikes: [
      { id: 'bubble', why: 'Same complexity table, but the "smallest moved to the end" test exposes it: n passes instead of one insertion.' },
      { id: 'selection', why: 'Not adaptive: sorted input costs exactly as much as random.' },
      { id: 'heap', why: 'n log n and unstable; sorted input does not help it.' },
    ],
  },
  {
    id: 'selection', rank: 'rookie', title: 'The Patient Picker', culprit: 'selection', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'Exactly n(n−1)/2 comparisons whatever the input, at most n−1 swaps, in place. The long-distance swap of the minimum can jump an item past its equal twin, so it is unstable.',
    lookalikes: [
      { id: 'insertion', why: 'Same quadratic growth, but stable and nearly free on sorted input.' },
      { id: 'bubble', why: 'Stable, and stops early on sorted data.' },
      { id: 'heap', why: 'Also unstable, in place and not adaptive, but n log n: ×2.2 per doubling, not ×4.' },
    ],
  },
  {
    id: 'merge', rank: 'rookie', title: 'Half a Clue', culprit: 'merge', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'Split in half, sort each half recursively, merge: n log n every time, recursion log n deep, a buffer as big as the input, and stable because ties take the left item first.',
    lookalikes: [
      { id: 'quick', why: 'Also recursive and n log n, but in place, unstable, and wrecked by all-equal keys (Lomuto partition).' },
      { id: 'heap', why: 'n log n and in place, but iterative and unstable.' },
      { id: 'insertion', why: 'Quadratic: ×4 every time n doubles.' },
    ],
  },
  {
    id: 'quick', rank: 'rookie', title: 'A Random Betrayal', culprit: 'quick', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'This is quicksort with a random pivot and Lomuto partitioning: n log n on average, in place with a ~log n call stack, unstable. Because "≤ pivot" all go left, all-equal keys make every split lopsided: n² and an n-deep stack.',
    lookalikes: [
      { id: 'merge', why: 'Recursive n log n too, but stable, needs an n-sized buffer and shrugs at equal keys.' },
      { id: 'heap', why: 'In place and unstable, but iterative, and all-equal keys make it faster, not slower.' },
      { id: 'selection', why: 'Quadratic on every input, not just on ties.' },
    ],
  },
  {
    id: 'heap', rank: 'rookie', title: 'King of the Hill', culprit: 'heap', suspects: ROOKIE_SORTS,
    scene: SORT_SCENE,
    insight: 'Build a max-heap, then repeatedly swap the top to the end and sift down: n log n guaranteed, O(1) extra space, no recursion, unstable, not adaptive.',
    lookalikes: [
      { id: 'quick', why: 'Also in place and unstable, but recursive (its stack grows ~log n).' },
      { id: 'merge', why: 'Same n log n, but stable and needs an n-sized buffer.' },
      { id: 'selection', why: 'Also picks the extreme each round, but by scanning: quadratic.' },
    ],
  },
  {
    id: 'linear', rank: 'rookie', title: 'Door to Door', culprit: 'linear', suspects: SEARCHES,
    scene: 'Someone went looking for a value in a list and found it. The question is how.',
    insight: 'Check slot 0, 1, 2…: work grows linearly with n, the order of the list does not matter, and a missing target costs a look at every item.',
    lookalikes: [
      { id: 'binary', why: 'Logarithmic (one extra probe per doubling) and lost on shuffled lists.' },
      { id: 'jump', why: 'Grows like √n (×1.4 per doubling) and needs sorted data.' },
      { id: 'interpolation', why: 'Aims by value, needs sorted data, and is usually done in a few probes.' },
    ],
  },
  {
    id: 'binary', rank: 'rookie', title: 'Split Decision', culprit: 'binary', suspects: SEARCHES,
    scene: 'Someone went looking for a value in a list and found it. The question is how.',
    insight: 'Probe the middle, discard half: about log₂ n probes, so doubling n costs one more look. It depends on the list being sorted and only uses the order, never the values themselves.',
    lookalikes: [
      { id: 'exponential', why: 'Also logarithmic, but targets near the front cost it only a few probes (it gallops 1, 2, 4, 8…).' },
      { id: 'interpolation', why: 'Guesses positions from the values: different numbers, different probes; ruined by lopsided values.' },
      { id: 'linear', why: 'Linear growth and works on shuffled lists.' },
    ],
  },

  // ---------------- detective ----------------
  {
    id: 'counting', rank: 'detective', title: 'The Tally Man', culprit: 'counting', suspects: ['counting', 'radix', 'merge', 'quick', 'heap', 'insertion'],
    scene: SORT_SCENE,
    insight: 'No comparisons at all: tally each key, prefix-sum the tallies, place items from the back into an output array. O(n + k) time and space, stable. Large key ranges (big k) are its weakness.',
    lookalikes: [
      { id: 'radix', why: 'Also comparison-free and stable, but huge keys only add a few digit passes.' },
      { id: 'merge', why: 'Stable with an n-sized buffer too, but it compares keys: n log n.' },
      { id: 'heap', why: 'Comparison-based, in place, unstable.' },
    ],
  },
  {
    id: 'radix', rank: 'detective', title: 'Digit by Digit', culprit: 'radix', suspects: ['counting', 'radix', 'merge', 'quick', 'heap', 'insertion'],
    scene: SORT_SCENE,
    insight: 'LSD radix sort: a stable counting pass per digit, ones first. O(d·(n + 10)) with a buffer of n; never compares keys. Bigger keys mean more passes, not a bigger table.',
    lookalikes: [
      { id: 'counting', why: 'Comparison-free too, but keys up to a million make it allocate a million counters.' },
      { id: 'merge', why: 'Compares keys and is n log n.' },
      { id: 'quick', why: 'Compares keys, in place, unstable.' },
    ],
  },
  {
    id: 'bfs', rank: 'detective', title: 'The Neighbour Who Knew Too Much', culprit: 'bfs', suspects: TRAVERSALS,
    scene: 'Every house in town reachable from the station was visited, one after another. Who planned the route?',
    insight: 'A FIFO queue makes the visit order go layer by layer: all nodes 1 hop away, then 2 hops… O(V + E), no recursion, weights ignored.',
    lookalikes: [
      { id: 'dfs', why: 'Also O(V + E) and weight-blind, but recursive and dives deep before going wide.' },
      { id: 'dijkstra', why: 'Layers by weighted distance using a heap; the weights change its order.' },
      { id: 'prim', why: 'Grows outward with a heap too, but by cheapest edge, so weights matter.' },
    ],
  },
  {
    id: 'dfs', rank: 'detective', title: 'Down the Rabbit Hole', culprit: 'dfs', suspects: TRAVERSALS,
    scene: 'Every house in town reachable from the station was visited, one after another. Who planned the route?',
    insight: 'Recursive depth-first: follow one edge as far as possible, backtrack at dead ends. O(V + E) time, but the call stack can get as deep as the graph is long.',
    lookalikes: [
      { id: 'bfs', why: 'Same O(V + E), but iterative with a queue and visits in hop-distance layers.' },
      { id: 'dijkstra', why: 'Uses a heap and the weights; no recursion.' },
      { id: 'kahn', why: 'Needs a DAG and stalls on cycles.' },
    ],
  },
  {
    id: 'dijkstra', rank: 'detective', title: 'The Shortest Way Home', culprit: 'dijkstra', suspects: TRAVERSALS,
    scene: 'Someone worked out how far every address is from the station, by road, with tolls.',
    insight: 'Dijkstra settles the closest unsettled node each time, using a binary heap: O((V + E) log V). Once settled, a node is final, which is exactly why one negative edge can make it wrong.',
    lookalikes: [
      { id: 'bellmanFord', why: 'Same answers, handles negative edges, but V−1 full rounds: quadratic here.' },
      { id: 'prim', why: 'Same heap-driven shape, but it builds a cheapest tree, and negative weights do not bother it.' },
      { id: 'bfs', why: 'Shortest paths only when every edge costs the same; ignores weights.' },
    ],
  },
  {
    id: 'kahn', rank: 'detective', title: 'Order of Operations', culprit: 'kahn', suspects: ['kahn', 'bfs', 'dfs', 'dijkstra', 'prim'],
    scene: 'A list of tasks with "must happen before" arrows was turned into a schedule. Who wrote it?',
    insight: "Kahn's algorithm repeatedly outputs a node with no incoming arrows left: O(V + E), iterative. A cycle means some nodes never reach zero, so it stalls; disconnected pieces are no problem.",
    lookalikes: [
      { id: 'bfs', why: 'Also uses a queue, but from one start node: it never leaves the first island and happily circles a cycle.' },
      { id: 'dfs', why: 'Recursive; can produce a topological order in reverse postorder, but does not stall on cycles.' },
      { id: 'dijkstra', why: 'Needs weights and a heap.' },
    ],
  },
  {
    id: 'kruskal', rank: 'detective', title: 'The Cheapest Bridges', culprit: 'kruskal', suspects: ['kruskal', 'prim', 'dijkstra', 'bfs', 'unionFind'],
    scene: 'Every island ended up connected by the cheapest possible set of bridges.',
    insight: 'Sort all edges by weight, add each edge whose ends are in different union-find sets: O(E log E). It grows a forest, so separate islands each get their own tree.',
    lookalikes: [
      { id: 'prim', why: 'Same total weight, but grows one tree from a start node with a heap, so a second island is never reached.' },
      { id: 'unionFind', why: 'Its helper, not the culprit: union-find alone ignores weights.' },
      { id: 'dijkstra', why: 'Shortest paths, not a cheapest tree; a negative edge breaks it.' },
    ],
  },
  {
    id: 'prim', rank: 'detective', title: 'The Growing Empire', culprit: 'prim', suspects: ['kruskal', 'prim', 'dijkstra', 'bfs', 'unionFind'],
    scene: 'Every island ended up connected by the cheapest possible set of bridges.',
    insight: "Prim's algorithm grows one tree from a start node, always adding the cheapest edge leaving it (lazy binary heap): O(E log V). It never jumps to a disconnected island.",
    lookalikes: [
      { id: 'kruskal', why: 'Same tree weight, but sorts all edges first and spans every island.' },
      { id: 'dijkstra', why: 'Same heap shape, but minimizes distance from the start, and a negative edge fools it.' },
      { id: 'bfs', why: 'Ignores weights entirely.' },
    ],
  },
  {
    id: 'unionFind', rank: 'detective', title: 'Who Knows Whom', culprit: 'unionFind', suspects: ['unionFind', 'quickFind', 'bfsPerQuery', 'bfs', 'kruskal'],
    scene: 'Introductions kept arriving ("A knows B"), interleaved with questions ("is A connected to C?"). Every answer was right.',
    insight: 'Union-find with union by rank and path compression: each operation costs nearly O(1) (inverse Ackermann), so the whole workload grows linearly.',
    lookalikes: [
      { id: 'quickFind', why: 'Instant queries but every union relabels all n nodes: quadratic overall.' },
      { id: 'bfsPerQuery', why: 'Searches the graph again for every question: quadratic overall.' },
      { id: 'kruskal', why: 'Uses union-find, but sorts weighted edges to build a tree.' },
    ],
  },
  {
    id: 'twoPointer', rank: 'detective', title: 'Meet in the Middle', culprit: 'twoPointer', suspects: ['twoPointer', 'brutePairs', 'binaryPairs', 'hashPairs'],
    scene: 'In a sorted list, someone found two values adding up to the target sum.',
    insight: 'One pointer at each end; too small moves the left one right, too big moves the right one left. O(n), O(1) memory, each item read once, but it relies on the order.',
    lookalikes: [
      { id: 'hashPairs', why: 'Also linear, but needs a set as big as the input and works on shuffled lists.' },
      { id: 'binaryPairs', why: 'Binary-searches a partner for each item: n log n.' },
      { id: 'brutePairs', why: 'Tries every pair: quadratic.' },
    ],
  },
  {
    id: 'pairs-hash', rank: 'detective', title: 'The Little Black Book', culprit: 'hashPairs', suspects: ['twoPointer', 'brutePairs', 'binaryPairs', 'hashPairs'],
    scene: 'In a list of numbers, someone found two values adding up to the target sum.',
    insight: 'One pass, remembering every value in a hash set and asking for the complement: O(n) time but O(n) memory, and the order of the list is irrelevant.',
    lookalikes: [
      { id: 'twoPointer', why: 'Linear too, but O(1) memory and lost on shuffled lists.' },
      { id: 'brutePairs', why: 'Works on any order, but quadratic.' },
      { id: 'binaryPairs', why: 'n log n and needs sorted data.' },
    ],
  },

  // ---------------- chief inspector ----------------
  {
    id: 'knap01', rank: 'chief', title: "The Burglar's Bag", culprit: 'knap01', suspects: ['knap01', 'knapUnbounded', 'knapGreedy', 'knapBrute'],
    scene: 'A burglar left with the most valuable haul that fit in the bag. Each item could only be taken once.',
    insight: '0/1 knapsack DP: dp[i][c] = max(skip, take once from the row above). O(n·W) time and space: linear in items for a fixed bag, but "pseudo-polynomial", since doubling the capacity doubles the work.',
    lookalikes: [
      { id: 'knapUnbounded', why: 'Same table, but "take" reads the same row, so an item can be taken again.' },
      { id: 'knapGreedy', why: 'Fast (a sort) but falls for the ratio trap.' },
      { id: 'knapBrute', why: 'Always optimal, but tries 2ⁿ subsets.' },
    ],
  },
  {
    id: 'edit', rank: 'chief', title: 'Forged Signatures', culprit: 'edit', suspects: ['edit', 'lcs', 'lcsubstr', 'hamming'],
    scene: 'Two signatures were compared and given a single score. Which method produced it?',
    insight: 'Levenshtein distance: each cell is the minimum of insert, delete and substitute (diagonal + 0/1). O(n·m) time and table; identical strings score 0, an empty string scores the other length.',
    lookalikes: [
      { id: 'lcs', why: 'Same table shape, but maximizes shared letters: identical strings score their full length.' },
      { id: 'hamming', why: 'Linear, no table, and refuses strings of different lengths.' },
      { id: 'lcsubstr', why: 'Only looks diagonally; any mismatch resets the streak.' },
    ],
  },
  {
    id: 'lcs', rank: 'chief', title: 'Common Ground', culprit: 'lcs', suspects: ['edit', 'lcs', 'lcsubstr', 'hamming'],
    scene: 'Two signatures were compared and given a single score. Which method produced it?',
    insight: 'Longest common subsequence: match → diagonal + 1, otherwise max(up, left). O(n·m); gaps are allowed, so blotting every third letter still leaves most of the word in common.',
    lookalikes: [
      { id: 'lcsubstr', why: 'Same max-based table, but contiguous only: blotted letters break the streak.' },
      { id: 'edit', why: 'Minimizes edits; identical strings score 0.' },
      { id: 'hamming', why: 'Position by position, equal lengths only.' },
    ],
  },
  {
    id: 'kmp', rank: 'chief', title: 'Déjà Vu', culprit: 'kmp', suspects: ['kmp', 'rabinKarp', 'naiveSearch', 'horspool'],
    scene: 'Every occurrence of a phrase was found in a long ransom note.',
    insight: 'Knuth–Morris–Pratt precomputes, for each prefix of the pattern, its longest proper border. On a mismatch it falls back in the pattern, never in the text: O(n + m) even on nasty repetitive input.',
    lookalikes: [
      { id: 'rabinKarp', why: 'Also linear on ordinary text, but hashes windows and must re-verify each one when the pattern is everywhere.' },
      { id: 'naiveSearch', why: 'Restarts at every shift: n·m on "aaa…ab".' },
      { id: 'horspool', why: 'Right-to-left with skips: sublinear on English-like text, n·m on "baa…a".' },
    ],
  },
  {
    id: 'rabinKarp', rank: 'chief', title: 'Fingerprints on the Glass', culprit: 'rabinKarp', suspects: ['kmp', 'rabinKarp', 'naiveSearch', 'horspool'],
    scene: 'Every occurrence of a phrase was found in a long ransom note.',
    insight: 'Rabin–Karp rolls a polynomial hash across the text and only compares letters when hashes agree: expected O(n + m), O(1) memory; O(n·m) when nearly every window really matches.',
    lookalikes: [
      { id: 'kmp', why: 'Linear even when the pattern is everywhere; builds a table, never hashes.' },
      { id: 'naiveSearch', why: 'No hashing: compares letters at every shift.' },
      { id: 'horspool', why: 'Compares right to left and skips by a bad-character table.' },
    ],
  },
  {
    id: 'lru', rank: 'chief', title: 'Short-Term Memory', culprit: 'lru', suspects: ['lru', 'fifo', 'lfu', 'mru'],
    scene: 'A tiny cache sat in front of a slow database. Somebody decided who got evicted.',
    insight: 'Least recently used: every hit refreshes an item, the stalest one goes. O(1) per request with a hash map + ordered list. It is a stack algorithm (no Belady anomaly), but a one-off scan flushes it and a loop of k+1 keys misses every time.',
    lookalikes: [
      { id: 'fifo', why: 'Evicts the oldest arrival even if it was just used; shows Belady’s anomaly.' },
      { id: 'lfu', why: 'Counts popularity, so a scan of strangers cannot flush the regulars.' },
      { id: 'mru', why: 'Evicts the newest: great on loops, terrible on regulars.' },
    ],
  },
  {
    id: 'stackqueue', rank: 'chief', title: 'Order in the Court', culprits: ['stack', 'queue'], suspects: ['stack', 'queue', 'priorityQueue'],
    scene: 'Witnesses were let into a waiting room and called out one by one. Somebody decided the order.',
    insight: 'Stacks give back the newest item (LIFO), queues the oldest (FIFO), both in O(1); a priority queue returns the smallest in O(log n).',
    lookalikes: [
      { id: 'stack', why: 'Last in, first out.' },
      { id: 'queue', why: 'First in, first out.' },
      { id: 'priorityQueue', why: 'Smallest first, regardless of arrival: ×2.2 per doubling from its heap.' },
    ],
  },
  {
    id: 'timsort', rank: 'chief', title: 'Running Late', culprit: 'timsort', suspects: ['timsort', 'merge', 'insertion', 'quick', 'heap', 'shell'],
    scene: SORT_SCENE,
    insight: 'A Timsort-style hybrid: find natural runs (flipping strictly descending ones), extend short runs with binary insertion sort, merge runs under stack invariants using a buffer of the smaller run. Stable, iterative, n log n, linear on sorted data.',
    lookalikes: [
      { id: 'merge', why: 'Also stable n log n with a buffer, but recursive and not adaptive.' },
      { id: 'insertion', why: 'Adaptive and stable, but quadratic on random data.' },
      { id: 'shell', why: 'In place and iterative, but unstable.' },
    ],
  },
];

/** Lookup helpers */
export const CASE_BY_ID = Object.fromEntries(CASES.map((c) => [c.id, c]));
export const casesForRank = (rank) => (rank === 'mixed' ? CASES : CASES.filter((c) => c.rank === rank));
