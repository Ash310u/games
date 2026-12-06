/**
 * The case files. Each case: a culprit (or a pool to pick from), the line-up
 * of suspects for the accusation box, the scene description, the key insight
 * shown when the case is closed, and look-alikes with a one-line "why not".
 *
 * Commissioner cases add:
 *   witness      { truths: [text], herrings: [{ text, alsoTrueOf: [ids], why, facts? }] }
 *                The statement shows one truth and one red herring: a line that
 *                is true of the culprit but just as true of the suspects in
 *                `alsoTrueOf` (and usually said about them). `facts`, when
 *                given, are measured facts the line rests on; the verifier
 *                checks they hold for the culprit and for every `alsoTrueOf`.
 *   experiments  the interrogation experiments on offer (ids from the domain's
 *                standard + extra lists), chosen so no single one names the culprit
 *   timing       sorting only: the input shape the timing lab measures (printed on the note)
 *   names        display names for suspects that need telling apart in this line-up
 */
export const RANKS = [
  { id: 'rookie', name: 'Rookie', mult: 1, blurb: 'classic sorts and searches' },
  { id: 'detective', name: 'Detective', mult: 2, blurb: 'graphs, counting sorts, two pointers' },
  { id: 'chief', name: 'Chief inspector', mult: 3, blurb: 'DP, string search, caches, hybrids' },
  { id: 'commissioner', name: 'Commissioner', mult: 4, blurb: 'look-alikes, unreliable witnesses, no easy tells' },
  { id: 'mixed', name: 'Mixed', mult: 0, blurb: 'any case from any desk' },
];

const ROOKIE_SORTS = ['bubble', 'insertion', 'selection', 'merge', 'quick', 'heap'];
const ALL_SORTS = ['bubble', 'insertion', 'selection', 'merge', 'quick', 'heap', 'shell', 'counting', 'radix', 'timsort'];
const SEARCHES = ['linear', 'binary', 'jump', 'interpolation', 'exponential'];
const TRAVERSALS = ['bfs', 'dfs', 'dijkstra', 'bellmanFord', 'prim', 'kahn'];
const SORT_SCENE = 'A shuffled list was found, hours later, perfectly sorted. Somebody did it.';

// commissioner line-ups: close relatives, every one of them a plausible way to do the job
const QUADRATIC_SORTS = ['bubble', 'cocktail', 'insertion', 'binsertion', 'gnome', 'selection', 'doubleSelection'];
const SORTED_SEARCHES = ['binary', 'ternary', 'fibonacci', 'exponential', 'interpolation', 'jump'];
const PATTERN_SEARCHES = ['naiveSearch', 'kmp', 'rabinKarp', 'horspool', 'boyerMoore', 'zalgo'];
const STRING_SCORES = ['edit', 'damerau', 'indel', 'lcs', 'lcsubstr', 'hamming'];
const SORT_LINEUP_SCENE = 'A list went into the back room shuffled and came out in perfect order. Everyone in the line-up sorts lists for a living.';
const SEARCH_LINEUP_SCENE = 'A value was looked up in a long sorted ledger, and found. Everyone in the line-up knows their way around a sorted ledger.';
const STRDP_LINEUP_SCENE = 'Two signatures were compared and the report gave a single number. Six scoring methods could have produced it.';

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

  // ---------------- commissioner ----------------
  {
    id: 'hard-binsertion', rank: 'commissioner', title: 'The Long Night', culprit: 'binsertion',
    suspects: ['insertion', 'binsertion', 'gnome', 'merge', 'heap', 'shell', 'timsort'],
    scene: SORT_LINEUP_SCENE,
    timing: 'sorted', experiments: ['random', 'equal', 'turtle', 'wide', 'halfway'],
    witness: {
      truths: [
        'It took one newcomer at a time and made room for it among those already in order.',
        'It never needed a second list to work in.',
      ],
      herrings: [
        { text: 'It kept cutting what it was looking at in half.', alsoTrueOf: ['merge', 'timsort'], why: 'It halves its search range to find each newcomer’s slot. Halving is what everyone remembers about merge sort, which halves the list itself (and Timsort binary-searches inside its short runs too).' },
        { text: 'Equal keys came out in the order they went in.', alsoTrueOf: ['insertion', 'gnome', 'merge', 'timsort'], facts: { 'fp:stable': true }, why: 'Its search stops after the last equal key, so ties keep their order. Stability is the calling card of merge sort and plain insertion sort.' },
      ],
    },
    insight: 'Binary insertion sort: binary-search the sorted front for each newcomer’s slot (about log n comparisons), then shift everything after it one place right. The comparisons add up to n log n, so even sorted input measures n log n rather than linear; on random input the shifting still makes it quadratic. In place, iterative, stable.',
    lookalikes: [
      { id: 'insertion', why: 'Finds the slot by walking, so sorted input costs it one look per item: linear, not n log n.' },
      { id: 'timsort', why: 'Same fingerprints, and it uses binary insertion inside short runs, but it merges runs through a buffer: n log n on random keys, linear on sorted ones.' },
      { id: 'merge', why: 'n log n on sorted input too, but recursive, with an n-sized buffer, and still n log n on random keys.' },
      { id: 'shell', why: 'In place, iterative and n log n on sorted input, but unstable, and it stays near n log n on random keys.' },
    ],
  },
  {
    id: 'hard-cocktail', rank: 'commissioner', title: 'Rain on Canal Street', culprit: 'cocktail', suspects: QUADRATIC_SORTS,
    scene: SORT_LINEUP_SCENE,
    timing: 'turtle', experiments: ['random', 'sorted', 'equal', 'wide', 'halfway'],
    witness: {
      truths: [
        'It only ever swapped next-door neighbours.',
        'It quit the moment it got through a sweep without a single swap.',
      ],
      herrings: [
        { text: 'Each time it swept to the right, the biggest one left drifted to the end.', alsoTrueOf: ['bubble'], why: 'True of every forward sweep, and word for word what witnesses say about bubble sort. The sweeps back to the left, doing the same for the smallest, went unmentioned.' },
        { text: 'A small value stranded at the far end did not hold it up.', alsoTrueOf: ['insertion', 'gnome'], facts: { 'x:turtle': 'n' }, why: 'One sweep back to the left carries the straggler home. Shrugging off a single misplaced item is what insertion sort is known for; its nearest relative, bubble sort, needs n passes.' },
      ],
    },
    insight: 'Cocktail shaker sort is bubble sort that turns round: a neighbour-swapping pass to the right parks the largest, a pass back to the left parks the smallest, and a clean pass ends it. Quadratic on random input, linear on sorted input, stable, in place. The pass back is why a lone small value at the far end costs one sweep, not n, and why both ends are settled when you stop it halfway.',
    lookalikes: [
      { id: 'bubble', why: 'One direction only: the stranded small value crawls home one slot per pass (quadratic), and halfway through only the back end is settled.' },
      { id: 'insertion', why: 'Same growth on every input offered, but it builds an ordered front that is not final: stopped halfway, neither end is settled.' },
      { id: 'gnome', why: 'Insertion sort without the inner loop: the same ordered-but-not-final front when stopped halfway.' },
      { id: 'doubleSelection', why: 'Also settles both ends at once, but by scanning for the extremes: never adaptive, and unstable.' },
    ],
  },
  {
    id: 'hard-gnome', rank: 'commissioner', title: 'A Quiet Tuesday', culprit: 'gnome', suspects: QUADRATIC_SORTS,
    scene: SORT_LINEUP_SCENE,
    timing: 'sorted', experiments: ['random', 'equal', 'turtle', 'looks', 'halfway'],
    witness: {
      truths: [
        'It only ever swapped next-door neighbours.',
        'It never looked further than the item right beside the one it was holding.',
      ],
      herrings: [
        { text: 'The front of the list was always in order; only the back was a mess.', alsoTrueOf: ['insertion', 'binsertion'], facts: { 'x:halfway': 'front in order, not final' }, why: 'It grows the same ordered front as insertion sort, one item at a time. That picture is the standard description of insertion sort.' },
        { text: 'It was at its fastest when the list was already sorted.', alsoTrueOf: ['insertion', 'bubble', 'cocktail'], facts: { 'x:sorted': 'n' }, why: 'On sorted input it just walks to the end: n − 1 comparisons. So do three others in the line-up, and the line is usually said of insertion sort.' },
      ],
    },
    insight: 'Gnome sort: one position and no inner loop. If the pair at the position is in order, step right; otherwise swap and step left. It makes exactly the swaps insertion sort makes, but after dragging an item back it walks forward again over ground it has just fixed, so it spends about two comparisons per swap where insertion sort spends one.',
    lookalikes: [
      { id: 'insertion', why: 'Identical growth, fingerprints, swaps and halfway picture. Only the count gives it away: one comparison per swap, not two.' },
      { id: 'bubble', why: 'Two looks per move as well, but a stranded small value costs it n passes, and it settles the back end first.' },
      { id: 'cocktail', why: 'Linear on the same easy inputs, but stopped halfway it has both ends settled, and it averages a look and a half per move.' },
      { id: 'binsertion', why: 'The same ordered front, but it finds slots by binary search: far fewer looks than moves, n log n on sorted input.' },
    ],
  },
  {
    id: 'hard-hoare', rank: 'commissioner', title: 'The Blue Envelope', culprit: 'quickHoare',
    suspects: ['merge', 'timsort', 'quick', 'quickHoare', 'heap', 'shell'],
    names: { quick: 'Quicksort (Lomuto partition)' },
    scene: SORT_LINEUP_SCENE,
    timing: 'equal', experiments: ['random', 'sorted', 'reversed', 'turtle', 'halfway'],
    witness: {
      truths: [
        'It worked in place, but its call stack grew while it worked.',
        'It chose one value by chance and measured everything else against it.',
      ],
      herrings: [
        { text: 'Sorted, reversed or random: it took roughly the same time on all of them.', alsoTrueOf: ['merge', 'heap', 'shell', 'quick'], facts: { 'x:sorted': 'nlogn', 'x:reversed': 'nlogn', 'x:random': 'nlogn' }, why: 'A random pivot makes the input order irrelevant. Indifference to order is the stock description of merge sort and heap sort.' },
        { text: 'It kept splitting the problem into two parts and dealing with each part the same way.', alsoTrueOf: ['merge', 'quick'], why: 'Any quicksort recurses on two parts, but "split in two and recurse" is how people describe merge sort.' },
      ],
    },
    insight: 'Quicksort with Hoare’s partition: a random pivot value, one pointer closing in from each end, a swap whenever both are stuck, and a split where they cross. In place, recursive (about log n deep), unstable, n log n on average. Unlike the Lomuto version, equal keys do not hurt it: with every key equal the pointers meet in the middle, so every split is even and the lab measures n log n.',
    lookalikes: [
      { id: 'quick', why: 'Same fingerprints, memory and halfway picture, but all-equal keys make every one of its splits lopsided: quadratic.' },
      { id: 'merge', why: 'n log n on equal keys too, but stable, with an n-sized buffer.' },
      { id: 'shell', why: 'n log n on equal keys and in place, but it never calls itself.' },
      { id: 'heap', why: 'In place and unstable, but iterative, and all-equal keys make it linear.' },
    ],
  },
  {
    id: 'hard-ternary', rank: 'commissioner', title: 'Room 409', culprit: 'ternary', suspects: SORTED_SEARCHES,
    scene: SEARCH_LINEUP_SCENE,
    experiments: ['front', 'missing', 'skewed', 'unsorted', 'first', 'grow'],
    witness: {
      truths: [
        'It never used the values to aim, only whether the target was smaller or larger.',
        'What it threw away each round was more than what it kept.',
      ],
      herrings: [
        { text: 'Doubling the list cost it only a look or so more.', alsoTrueOf: ['binary', 'fibonacci', 'exponential'], facts: { growth: 'log' }, why: 'Any search that discards a fixed share of the range each round is logarithmic. "One more look per doubling" is the signature line of binary search.' },
        { text: 'On a shuffled list it lost track of things it should have found.', alsoTrueOf: ['binary', 'fibonacci', 'exponential', 'interpolation', 'jump'], facts: { 'x:unsorted': 'missed some' }, why: 'Every suspect in this line-up relies on the order. It is the line witnesses always give about binary search.' },
      ],
    },
    insight: 'Ternary search probes one third and two thirds of the way through the range and keeps the third that can still hold the target. A round discards two thirds but can cost two probes, so it is logarithmic like binary search (and a little slower). Its first look lands a third of the way in, and moves when the list grows.',
    lookalikes: [
      { id: 'binary', why: 'Same growth, fingerprints and probe counts; its first look is dead centre.' },
      { id: 'fibonacci', why: 'Also starts off-centre, but its probe spots come from Fibonacci numbers: 500 extra items did not move its first look.' },
      { id: 'exponential', why: 'Same fingerprints, but it starts at the very front and a target there costs it a few probes, not a dozen.' },
      { id: 'jump', why: 'Same fingerprints, but √n growth and dozens of probes for a missing target.' },
    ],
  },
  {
    id: 'hard-fibonacci', rank: 'commissioner', title: 'Smoke in the Stairwell', culprit: 'fibonacci', suspects: SORTED_SEARCHES,
    scene: SEARCH_LINEUP_SCENE,
    experiments: ['front', 'missing', 'skewed', 'unsorted', 'first', 'grow'],
    witness: {
      truths: [
        'It never used the values to aim, only whether the target was smaller or larger.',
        'It took one look at a time and never cut the stretch into equal parts.',
      ],
      herrings: [
        { text: 'When it chose where to look first, it did not care that the list had grown.', alsoTrueOf: ['exponential', 'interpolation'], facts: { 'x:grow': 'same slot' }, why: 'Its first stride is set by the Fibonacci number just above n, so 1,000 or 1,500 items give the same first probe. Starting from a fixed place is what galloping (exponential) search is known for.' },
        { text: 'Doubling the list cost it only a look or so more.', alsoTrueOf: ['binary', 'ternary', 'exponential'], facts: { growth: 'log' }, why: 'Shrinking the range by a fixed ratio each probe is logarithmic. "One more look per doubling" is the signature line of binary search.' },
      ],
    },
    insight: 'Fibonacci search splits the range at Fibonacci offsets (about 62% / 38%), finding each next spot with additions and subtractions only. One probe per round, logarithmic, order-only. Because the offsets come from the Fibonacci number just above n, growing the list from 1,000 to 1,500 items leaves the first probe exactly where it was.',
    lookalikes: [
      { id: 'ternary', why: 'Also starts off-centre (a third of the way in), but that spot is computed from the length, so it moved when the list grew.' },
      { id: 'binary', why: 'Same growth, fingerprints and probe counts; its first look is dead centre.' },
      { id: 'exponential', why: 'Its first look ignores the length too, but it is slot 0, and a target near the front costs it a few probes.' },
      { id: 'interpolation', why: 'Starts at a fixed slot as well, but it aims by value: a fingerprint mismatch.' },
    ],
  },
  {
    id: 'hard-exponential', rank: 'commissioner', title: 'The Borrowed Coat', culprit: 'exponential',
    suspects: ['linear', 'binary', 'jump', 'interpolation', 'exponential', 'ternary', 'fibonacci'],
    scene: SEARCH_LINEUP_SCENE,
    experiments: ['front', 'missing', 'unsorted', 'grow'],
    witness: {
      truths: [
        'A target near the front cost it next to nothing.',
        'It only ever asked whether the target was smaller or larger than what it was looking at.',
      ],
      herrings: [
        { text: 'It finished the job by going for the middle of a stretch and throwing half of it away.', alsoTrueOf: ['binary'], why: 'After galloping past the target it binary-searches the last gap. The halving is real, but it is only the second act.' },
        { text: 'It started at the very first slot and worked outwards from there.', alsoTrueOf: ['linear', 'interpolation'], facts: { 'x:first': 'the front' }, why: 'Its first probe is slot 0, then 1, 2, 4, 8… Starting at the first slot is the whole method of linear search.' },
      ],
    },
    insight: 'Exponential (galloping) search probes slots 1, 2, 4, 8… until it overshoots, then binary-searches the last gap. Finding position i costs about 2·log i probes: almost free near the front, logarithmic overall, and it uses the order alone. No single clue separates it here: interpolation search needs the fingerprints, the halving searches need the near-the-front test, and jump search needs a third.',
    lookalikes: [
      { id: 'binary', why: 'Same fingerprints and growth, but a target in the first three slots still costs it about a dozen probes.' },
      { id: 'interpolation', why: 'Cheap near the front and logarithmic here too, but it aims by value: a fingerprint mismatch.' },
      { id: 'jump', why: 'Same fingerprints and cheap near the front, but it grows like √n and a missing target costs it dozens of probes.' },
      { id: 'fibonacci', why: 'Same fingerprints and a first look that ignores the length, but a target near the front costs it about a dozen probes.' },
    ],
  },
  {
    id: 'hard-boyer-moore', rank: 'commissioner', title: 'Nobody Saw a Thing', culprit: 'boyerMoore', suspects: PATTERN_SEARCHES,
    scene: 'Every occurrence of a phrase was found in a long ransom note. Six methods could have found them.',
    witness: {
      truths: [
        'It studied the phrase before it read a word of the note.',
        'It did not read the note strictly left to right.',
      ],
      herrings: [
        { text: 'On ordinary text it skipped far more letters than it read.', alsoTrueOf: ['horspool'], facts: { 'x:english': 'skims' }, why: 'Both leap by the bad-character rule on varied text. The skipping is Horspool’s whole act; here it is only half of it.' },
        { text: 'When the phrase was on every line, it ended up checking every window in full.', alsoTrueOf: ['rabinKarp', 'naiveSearch', 'horspool'], facts: { 'x:everywhere': 'grinds' }, why: 'Without the Galil refinement it re-reads a whole window after each match. That is the well-known weakness of Rabin–Karp.' },
      ],
    },
    insight: 'Boyer–Moore compares each window right to left and, on a mismatch, slides by the larger of two rules: the bad-character rule (line the offending text letter up with its last occurrence in the pattern) and the good-suffix rule (line the matched tail up with the next place it occurs). Sublinear on varied text. The good-suffix rule is what rescues it on "baa…a", where Horspool, with one rule, grinds.',
    lookalikes: [
      { id: 'horspool', why: 'Identical fingerprints and the same skimming, but with only the bad-character rule it shifts by one on "baa…a" and re-reads 15 letters every time.' },
      { id: 'kmp', why: 'Steady on "baa…a" too, but it reads left to right, never backs up, and never skims.' },
      { id: 'zalgo', why: 'Left to right, never backs up in the text.' },
      { id: 'rabinKarp', why: 'Grinds when the pattern is everywhere as well, but it hashes windows and builds no table.' },
    ],
  },
  {
    id: 'hard-z', rank: 'commissioner', title: 'The Harbour Job', culprit: 'zalgo', suspects: PATTERN_SEARCHES,
    scene: 'Every occurrence of a phrase was found in a long ransom note. Six methods could have found them.',
    witness: {
      truths: [
        'Its finger on the text never moved backwards.',
        'Nasty repetitive text did not slow it down.',
      ],
      herrings: [
        { text: 'Before reading the text, it studied the pattern for repeats of its own beginning.', alsoTrueOf: ['kmp'], why: 'Its array over the pattern records exactly that. It is also, word for word, the textbook description of KMP’s border table.' },
        { text: 'A longer phrase barely changed how much scratch paper it used.', alsoTrueOf: ['naiveSearch', 'rabinKarp', 'horspool', 'boyerMoore'], facts: { space: '1' }, why: 'Its scratch paper is one number per position of pattern + text, so it is sized by the text and a longer pattern hardly shows. Flat memory is what the table-free searchers are known for.' },
      ],
    },
    insight: 'The Z-algorithm computes, for every position of pattern + separator + text, how much of the string starting there matches the very beginning (the pattern). A text position that scores m is a match. Inside a stretch it has already matched it copies earlier answers instead of comparing, so the text pointer never backs up: O(n + m). Its array covers the text as well, which is why the memory report hardly reacts to the pattern length.',
    lookalikes: [
      { id: 'kmp', why: 'Same fingerprints and steady on every input, but all it stores is a table as long as the pattern, and the memory report shows it growing with m.' },
      { id: 'naiveSearch', why: 'Flat memory too, but it backs up in the text and grinds on "aaa…ab".' },
      { id: 'boyerMoore', why: 'Flat-looking memory, but it reads windows right to left and skims varied text.' },
      { id: 'rabinKarp', why: 'Flat memory, but it hashes, and grinds when the pattern is everywhere.' },
    ],
  },
  {
    id: 'hard-clock', rank: 'commissioner', title: 'A Cold Cup of Coffee', culprit: 'clock',
    suspects: ['lru', 'fifo', 'lfu', 'mru', 'clock', 'lifo'],
    scene: 'A tiny cache sat in front of a slow database. Six policies could have decided who got evicted.',
    experiments: ['loop', 'hot', 'scan', 'regular', 'order'],
    witness: {
      truths: [
        'Being used again could save an item from being thrown out.',
        'It did a little bookkeeping on every hit.',
      ],
      herrings: [
        { text: 'A one-off flood of strangers pushed all the regulars out.', alsoTrueOf: ['lru', 'fifo'], facts: { 'fp:scanResistant': false }, why: 'A long enough scan clears every mark and evicts everyone. It is the classic complaint about LRU.' },
        { text: 'When nobody had been used a second time, it threw out whoever had arrived first.', alsoTrueOf: ['fifo', 'lru', 'lfu'], why: 'With no marks set, the hand evicts in arrival order. That sentence is the definition of FIFO.' },
      ],
    },
    insight: 'CLOCK (second chance) approximates LRU with one "used" mark per slot. A hit sets the mark. To evict, a hand sweeps the ring of slots: a marked item loses its mark and is spared, the first unmarked one goes (newcomers start unmarked here). It knows whether an item was used, not when: after A B C D were all used again, the hand cleared every mark and evicted A, where true LRU evicts D, the stalest.',
    lookalikes: [
      { id: 'lru', why: 'Same fingerprints and hit rates, but it remembers the exact order of use: in the D C B A test it evicted D.' },
      { id: 'fifo', why: 'Evicted A in that test too, but it ignores hits entirely: a regular among strangers keeps getting thrown out.' },
      { id: 'mru', why: 'Evicted A as well, as the most recently used, and that same habit gives it a 0% hit rate on the regular.' },
      { id: 'lfu', why: 'Counts uses, so a flood of strangers cannot flush its regulars.' },
    ],
  },
  {
    id: 'hard-damerau', rank: 'commissioner', title: 'The Thirteenth Floor', culprit: 'damerau', suspects: STRING_SCORES,
    scene: STRDP_LINEUP_SCENE,
    experiments: ['identical', 'empty', 'shifted', 'scattered', 'swaps'],
    witness: {
      truths: [
        'It counted the fewest slips needed to turn one word into the other.',
        'Two identical words scored exactly zero.',
      ],
      herrings: [
        { text: 'Its cells weighed up inserting, deleting and substituting a letter.', alsoTrueOf: ['edit'], why: 'All three moves are there, and the sentence is the signature of plain Levenshtein distance. The witness missed the fourth move: swapping two neighbouring letters.' },
        { text: 'Its first row read 0, 1, 2, 3…', alsoTrueOf: ['edit', 'indel'], facts: { 'x:empty': 'full' }, why: 'All three distance tables start from "turning a prefix into nothing costs its length". It is the line usually quoted for Levenshtein.' },
      ],
    },
    insight: 'Damerau–Levenshtein (optimal string alignment) is Levenshtein’s table with a fourth move: when the last two letters of each word are the same pair the other way round, a cell may also take the value two rows up and two columns back, plus one. A swapped pair costs 1, not 2, so "stakeout" vs "satkeuot" scores 2 where Levenshtein says 4.',
    lookalikes: [
      { id: 'edit', why: 'Same table, same fingerprints, same answers until letters are swapped: the two-swaps test costs it 4.' },
      { id: 'indel', why: 'Same fingerprints, but with no substitution a swapped pair costs it 2 and each blotted letter 2.' },
      { id: 'lcsubstr', why: 'Also answers 2 on the two-swaps test, but that is the longest shared run ("ke"), and it never looks up or left.' },
      { id: 'hamming', why: 'Counts mismatched positions: 4 on the two-swaps test, and it refuses unequal lengths.' },
    ],
  },
  {
    id: 'hard-edit', rank: 'commissioner', title: 'Pale Morning', culprit: 'edit', suspects: STRING_SCORES,
    scene: STRDP_LINEUP_SCENE,
    experiments: ['identical', 'empty', 'shifted', 'scattered', 'swaps'],
    witness: {
      truths: [
        'It counted the fewest slips needed to turn one word into the other.',
        'It filled in a grid, one cell for every pair of positions.',
      ],
      herrings: [
        { text: 'Blot two letters of a word and it scored exactly two.', alsoTrueOf: ['hamming', 'damerau'], facts: { 'x:scattered': 'tiny' }, why: 'Each blot is one substitution. Counting the positions that disagree is the whole method of Hamming distance, and it gives the same 2.' },
        { text: 'Two identical words scored exactly zero.', alsoTrueOf: ['damerau', 'indel', 'hamming'], facts: { 'x:identical': 'zero' }, why: 'Every distance in the line-up says zero for identical words. Only the two similarity scores say otherwise.' },
      ],
    },
    insight: 'Plain Levenshtein distance: insert, delete or substitute, each costing 1. Three near-twins sit in this line-up. Damerau adds a swap move, so swapped neighbours cost it 1, not 2. Indel distance has no substitution, so a changed letter costs it 2. Hamming distance agrees whenever the lengths match and nothing shifts. It takes the swap test, the blotted-letters test and one more clue to rule out all three.',
    lookalikes: [
      { id: 'damerau', why: 'Same table and fingerprints; only swapped neighbours tell them apart: it scores the two-swaps test 2, not 4.' },
      { id: 'indel', why: 'Same fingerprints, and 4 on the two-swaps test as well, but two blotted letters cost it 4, not 2.' },
      { id: 'hamming', why: 'The same 4 and 2 on both of those tests, but it is linear, keeps no table and refuses unequal lengths.' },
      { id: 'lcs', why: 'Same table shape, but it maximizes: identical words score their full length.' },
    ],
  },
];

/** Lookup helpers */
export const CASE_BY_ID = Object.fromEntries(CASES.map((c) => [c.id, c]));
export const casesForRank = (rank) => (rank === 'mixed' ? CASES : CASES.filter((c) => c.rank === rank));
