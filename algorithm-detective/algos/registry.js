/**
 * Every suspect: display name, accepted aliases, domain, the instrumented
 * implementation, its textbook complexity row and witness statements.
 * Measured facts (what each evidence verdict says about it) live in facts.js.
 */
import * as S from './sorting.js';
import * as F from './searching.js';
import * as G from './graphs.js';
import * as D from './dp.js';
import * as T from './strings.js';
import * as C from './caches.js';

const cx = (best, avg, worst, space, stable = '—') => ({ best, avg, worst, space, stable });

const list = [
  // ---------- sorting ----------
  {
    id: 'bubble', name: 'Bubble sort', aliases: ['bubble', 'bubblesort', 'sinking sort'], domain: 'sort', run: S.bubbleSort,
    cx: cx('n', 'n²', 'n²', '1', 'yes'),
    witness: [
      'It only ever compared next-door neighbours.',
      'It walked the whole line again and again, and quit early on a pass with nothing to swap.',
      'After every pass, the biggest one left had drifted to the end, like a bubble rising.',
      'A small value stuck at the far end took forever to get home: one step per pass.',
    ],
  },
  {
    id: 'insertion', name: 'Insertion sort', aliases: ['insertion', 'insertionsort', 'insert sort'], domain: 'sort', run: S.insertionSort,
    cx: cx('n', 'n²', 'n²', '1', 'yes'),
    witness: [
      'It was fastest when the list was already sorted.',
      'It took one new item at a time and slid it left until it fit, like sorting a hand of cards.',
      'The front of the list was always in order; only the back was a mess.',
      'Reversed input was its nightmare: every newcomer walked all the way to the front.',
    ],
  },
  {
    id: 'selection', name: 'Selection sort', aliases: ['selection', 'selectionsort', 'select sort'], domain: 'sort', run: S.selectionSort,
    cx: cx('n²', 'n²', 'n²', '1', 'no'),
    witness: [
      'It scanned everything that was left, every single time, even when the list was already sorted.',
      'It swapped rarely: at most once per position.',
      'Each round it hunted down the smallest remaining item and put it next in line.',
      'Whatever the input looked like, it took exactly the same number of comparisons.',
    ],
  },
  {
    id: 'merge', name: 'Merge sort', aliases: ['merge', 'mergesort', 'top down merge sort'], domain: 'sort', run: S.mergeSort,
    cx: cx('n log n', 'n log n', 'n log n', 'n', 'yes'),
    witness: [
      'It kept splitting the problem in half until the pieces were trivial.',
      'It needed a second array as big as the input to do its work.',
      'It zipped two already-sorted halves together, always taking the smaller front item.',
      'Sorted, reversed or random: it took roughly the same time on all of them.',
    ],
  },
  {
    id: 'quick', name: 'Quicksort', aliases: ['quick', 'quicksort', 'quick sort', 'lomuto quicksort', 'randomized quicksort'], domain: 'sort', run: S.quickSort,
    cx: cx('n log n', 'n log n', 'n²', 'log n', 'no'),
    witness: [
      'It picked one item at random and split everyone else into "smaller or equal" and "bigger".',
      'It worked in place, but its call stack grew while it worked.',
      'A list where every key was the same brought it to its knees.',
      'Each round, one chosen item landed in its final spot and never moved again.',
    ],
  },
  {
    id: 'heap', name: 'Heap sort', aliases: ['heap', 'heapsort', 'heap sort'], domain: 'sort', run: S.heapSort,
    cx: cx('n log n', 'n log n', 'n log n', '1', 'no'),
    witness: [
      'It first arranged the list into a tree where every parent outranks its children.',
      'Then it kept swapping the top of the tree to the end and repairing the tree.',
      'It never used extra memory and never called itself.',
      'Already-sorted input did not make it any faster.',
    ],
  },
  {
    id: 'shell', name: 'Shell sort', aliases: ['shell', 'shellsort', 'shell sort'], domain: 'sort', run: S.shellSort,
    cx: cx('n log n', '≈ n^1.3', 'n^1.5', '1', 'no'),
    witness: ['It compared items far apart first, then closer and closer together.', 'It finished with an ordinary insertion sort pass.'],
  },
  {
    id: 'counting', name: 'Counting sort', aliases: ['counting', 'countingsort', 'counting sort', 'tally sort'], domain: 'sort', run: S.countingSort,
    cx: cx('n + k', 'n + k', 'n + k', 'n + k', 'yes'),
    witness: [
      'It never compared two keys with each other.',
      'It tallied how many of each key there were, then worked out where each one belonged.',
      'Give it huge key values and it asked for an enormous scratch pad.',
      'It filled a second, output array from the back, so equal keys kept their order.',
    ],
  },
  {
    id: 'radix', name: 'Radix sort', aliases: ['radix', 'radixsort', 'lsd radix sort', 'radix sort lsd'], domain: 'sort', run: S.radixSort,
    cx: cx('d·(n + b)', 'd·(n + b)', 'd·(n + b)', 'n + b', 'yes'),
    witness: [
      'It looked at the last digit first, then the next one, and so on.',
      'It never compared two keys; it dropped them into ten buckets per pass.',
      'Bigger numbers meant more passes, not more memory.',
      'After each pass the list looked half-sorted in a strange way: by the ones digit, then by the last two digits…',
    ],
  },
  {
    id: 'timsort', name: 'Timsort', aliases: ['timsort', 'tim sort', 'hybrid sort', 'natural merge sort'], domain: 'sort', run: S.timSort,
    cx: cx('n', 'n log n', 'n log n', 'n', 'yes'),
    witness: [
      'It went looking for stretches that were already in order and kept them.',
      'Short stretches got tidied with insertion, then neighbours were merged.',
      'A descending stretch was simply flipped around.',
      'Hand it a sorted list and it was done after one walk through it.',
    ],
  },

  // ---------- searching ----------
  {
    id: 'linear', name: 'Linear search', aliases: ['linear', 'linear search', 'sequential search', 'linearsearch'], domain: 'search', run: F.linearSearch,
    cx: cx('1', 'n', 'n', '1'),
    witness: [
      'It knocked on every door in order, starting with the first.',
      'It did not care whether the list was sorted.',
      'When the target was missing it checked every single item before giving up.',
    ],
  },
  {
    id: 'binary', name: 'Binary search', aliases: ['binary', 'binary search', 'binarysearch', 'bisection', 'half interval search'], domain: 'search', run: F.binarySearch,
    cx: cx('1', 'log n', 'log n', '1'),
    witness: [
      'It always went straight for the middle.',
      'It kept throwing away half of what was left.',
      'On a shuffled list it lost track of things it should have found.',
      'Doubling the list only cost it one more look.',
    ],
  },
  {
    id: 'jump', name: 'Jump search', aliases: ['jump', 'jump search', 'block search'], domain: 'search', run: F.jumpSearch,
    cx: cx('1', '√n', '√n', '1'),
    witness: ['It leapt ahead in fixed strides, then walked back through one block.'],
  },
  {
    id: 'interpolation', name: 'Interpolation search', aliases: ['interpolation', 'interpolation search'], domain: 'search', run: F.interpolationSearch,
    cx: cx('1', 'log log n', 'n', '1'),
    witness: ['It guessed where the value should be from the numbers themselves, like opening a phone book near "S".'],
  },
  {
    id: 'exponential', name: 'Exponential search', aliases: ['exponential', 'exponential search', 'galloping search', 'doubling search'], domain: 'search', run: F.exponentialSearch,
    cx: cx('1', 'log i', 'log n', '1'),
    witness: ['It checked slots 1, 2, 4, 8… then searched inside the last gap.'],
  },

  // ---------- pair sum ----------
  {
    id: 'twoPointer', name: 'Two-pointer technique', aliases: ['two pointer', 'two pointers', 'two-pointer', 'twopointer', 'two pointer technique'], domain: 'pairsum', run: F.twoPointer,
    cx: cx('1', 'n', 'n', '1'),
    witness: [
      'It started with one finger on each end of the list.',
      'Too small? the left finger moved right. Too big? the right finger moved left.',
      'It never looked at the same item twice.',
      'It relied on the list being sorted; shuffled, it walked straight past the answer.',
    ],
  },
  { id: 'brutePairs', name: 'Brute-force pair check', aliases: ['brute force', 'brute-force', 'nested loops', 'all pairs', 'brute force pairs'], domain: 'pairsum', run: F.bruteForcePairs, cx: cx('1', 'n²', 'n²', '1'), witness: ['It tried every pair, one after another.'] },
  { id: 'binaryPairs', name: 'Binary search per element', aliases: ['binary search per element', 'binary search pairs', 'search for complement'], domain: 'pairsum', run: F.binarySearchPairs, cx: cx('log n', 'n log n', 'n log n', '1'), witness: ['For each item it binary-searched for the missing partner.'] },
  { id: 'hashPairs', name: 'Hash set lookup', aliases: ['hash set', 'hashset', 'hash table', 'hash map', 'hashing', 'complement hash'], domain: 'pairsum', run: F.hashSetPairs, cx: cx('1', 'n', 'n', 'n'), witness: [
    'It remembered every value it had seen, in a little black book.',
    'For each new value it asked the book: have I met your partner yet?',
    'It did not care what order the list was in.',
    'It read each item exactly once, but the book kept growing.',
  ] },

  // ---------- graphs ----------
  {
    id: 'bfs', name: 'Breadth-first search', aliases: ['bfs', 'breadth first search', 'breadth-first search', 'breadth first'], domain: 'graph', kind: 'trav', run: G.bfs,
    cx: cx('V + E', 'V + E', 'V + E', 'V'),
    witness: [
      'It visited every neighbour before going any deeper.',
      'It spread out in rings: everyone one step away, then everyone two steps away…',
      'It kept a waiting line: first to be discovered, first to be visited.',
      'Edge weights meant nothing to it.',
    ],
  },
  {
    id: 'dfs', name: 'Depth-first search', aliases: ['dfs', 'depth first search', 'depth-first search', 'depth first'], domain: 'graph', kind: 'trav', run: G.dfs,
    cx: cx('V + E', 'V + E', 'V + E', 'V'),
    witness: [
      'It ran down one corridor as far as it could before turning back.',
      'It only backtracked when it hit a dead end.',
      'On a long chain, its call stack went all the way to the bottom.',
      'Edge weights meant nothing to it.',
    ],
  },
  {
    id: 'dijkstra', name: "Dijkstra's algorithm", aliases: ['dijkstra', 'dijkstras', 'dijkstra algorithm', "dijkstra's", 'shortest path'], domain: 'graph', kind: 'sp', run: G.dijkstra,
    cx: cx('(V+E) log V', '(V+E) log V', '(V+E) log V', 'V'),
    witness: [
      'It always went next to the closest place it had not finished yet.',
      'Once it declared a distance final, it never reconsidered.',
      'It kept its to-do list in a priority queue.',
      'A single negative toll fooled it completely.',
    ],
  },
  { id: 'bellmanFord', name: 'Bellman–Ford', aliases: ['bellman ford', 'bellman-ford', 'bellmanford', 'bellman'], domain: 'graph', kind: 'sp', run: G.bellmanFord, cx: cx('V·E', 'V·E', 'V·E', 'V'), witness: ['It relaxed every edge, then did it again, V−1 times.'] },
  {
    id: 'kahn', name: "Topological sort (Kahn's algorithm)", aliases: ['topological sort', 'topo sort', 'topological', 'kahn', 'kahns', "kahn's algorithm", 'toposort'], domain: 'graph', kind: 'topo', run: G.kahn,
    cx: cx('V + E', 'V + E', 'V + E', 'V'),
    witness: [
      'It only let a task start once everything it depended on was done.',
      'It counted, for each node, how many arrows still pointed at it.',
      'Faced with a loop of dependencies, it simply stalled.',
      'Its output was a to-do list, not distances.',
    ],
  },
  {
    id: 'kruskal', name: "Kruskal's algorithm", aliases: ['kruskal', 'kruskals', "kruskal's", 'kruskal mst'], domain: 'graph', kind: 'mst', run: G.kruskal,
    cx: cx('E log E', 'E log E', 'E log E', 'V + E'),
    witness: [
      'It lined up every road by price before building anything.',
      'It took the cheapest road that did not close a loop, over and over.',
      'It built in several places at once and the pieces joined up later.',
      'It asked a union-find "are these two already connected?" for every road.',
    ],
  },
  {
    id: 'prim', name: "Prim's algorithm", aliases: ['prim', 'prims', "prim's", 'prim mst', 'jarnik'], domain: 'graph', kind: 'mst', run: G.prim,
    cx: cx('E log V', 'E log V', 'E log V', 'V + E'),
    witness: [
      'It grew a single empire outward from one starting city.',
      'Each step it bought the cheapest road leading out of its territory.',
      'It kept candidate roads in a priority queue.',
      'Two islands? It never left the first one.',
    ],
  },
  {
    id: 'unionFind', name: 'Union-find', aliases: ['union find', 'union-find', 'disjoint set', 'disjoint set union', 'dsu', 'unionfind'], domain: 'graph', kind: 'conn', run: G.unionFindConn,
    cx: cx('α(n)', 'α(n)', 'α(n)', 'n'),
    witness: [
      'Everyone pointed to a boss, and bosses pointed to bigger bosses.',
      'Two people were connected exactly when they had the same top boss.',
      'Every time it climbed a chain of bosses, it shortened the chain for next time.',
      'Its cost per question barely grew no matter how big the town.',
    ],
  },
  { id: 'quickFind', name: 'Quick-find', aliases: ['quick find', 'quick-find', 'quickfind', 'eager union find'], domain: 'graph', kind: 'conn', run: G.quickFind, cx: cx('1 / n', 'n per union', 'n per union', 'n'), witness: ['Every merge relabelled the entire town.'] },
  { id: 'bfsPerQuery', name: 'BFS per query', aliases: ['bfs per query', 'search per query', 'graph search per query'], domain: 'graph', kind: 'conn', run: G.bfsPerQuery, cx: cx('V + E', 'V + E per query', 'V + E per query', 'V + E'), witness: ['It searched the whole map again for every single question.'] },

  // ---------- knapsack ----------
  {
    id: 'knap01', name: '0/1 knapsack (DP)', aliases: ['knapsack', '0/1 knapsack', '01 knapsack', 'knapsack dp', 'zero one knapsack', '0-1 knapsack'], domain: 'knap', run: D.knapsack01,
    cx: cx('n·W', 'n·W', 'n·W', 'n·W'),
    witness: [
      'It filled a grid: one row per item, one column per possible bag size.',
      'Every cell asked: is it better to leave this item, or take it once?',
      'It never took the same item twice.',
      'A bigger bag meant more columns, and more work.',
    ],
  },
  { id: 'knapUnbounded', name: 'Unbounded knapsack (DP)', aliases: ['unbounded knapsack', 'complete knapsack', 'knapsack with repetition'], domain: 'knap', run: D.knapsackUnbounded, cx: cx('n·W', 'n·W', 'n·W', 'n·W'), witness: ['It happily took the same item again and again.'] },
  { id: 'knapGreedy', name: 'Greedy by value/weight', aliases: ['greedy', 'greedy knapsack', 'value per weight', 'fractional greedy'], domain: 'knap', run: D.knapsackGreedy, cx: cx('n log n', 'n log n', 'n log n', 'n'), witness: ['It grabbed the best value-per-kilo item first and never looked back.'] },
  { id: 'knapBrute', name: 'Brute-force subsets', aliases: ['brute force knapsack', 'all subsets', 'exhaustive search', 'brute force subsets'], domain: 'knap', run: D.knapsackBrute, cx: cx('2ⁿ', '2ⁿ', '2ⁿ', 'n'), witness: ['It tried every possible combination.'] },

  // ---------- two-string DP ----------
  {
    id: 'edit', name: 'Edit distance (Levenshtein)', aliases: ['edit distance', 'levenshtein', 'levenshtein distance', 'editdistance'], domain: 'strdp', run: D.editDistance,
    cx: cx('n·m', 'n·m', 'n·m', 'n·m'),
    witness: [
      'It counted the fewest typos needed to turn one word into the other.',
      'Every cell took the cheapest of three moves: insert, delete or substitute.',
      'Its first row read 0, 1, 2, 3…',
      'Two identical words scored exactly zero.',
    ],
  },
  {
    id: 'lcs', name: 'Longest common subsequence', aliases: ['lcs', 'longest common subsequence', 'common subsequence'], domain: 'strdp', run: D.lcs,
    cx: cx('n·m', 'n·m', 'n·m', 'n·m'),
    witness: [
      'It was hunting for letters both words share, in the same order, gaps allowed.',
      'On a match it went diagonal and added one; otherwise it kept the better of up or left.',
      'Its edges were all zeros.',
      'It scored higher the more alike the words were.',
    ],
  },
  { id: 'lcsubstr', name: 'Longest common substring', aliases: ['longest common substring', 'common substring', 'lcsubstring'], domain: 'strdp', run: D.longestCommonSubstring, cx: cx('n·m', 'n·m', 'n·m', 'n·m'), witness: ['Any mismatch reset its streak to zero.'] },
  { id: 'hamming', name: 'Hamming distance', aliases: ['hamming', 'hamming distance'], domain: 'strdp', run: D.hamming, cx: cx('n', 'n', 'n', '1'), witness: ['It compared position by position and refused unequal lengths.'] },

  // ---------- pattern search ----------
  {
    id: 'kmp', name: 'Knuth–Morris–Pratt', aliases: ['kmp', 'knuth morris pratt', 'knuth-morris-pratt'], domain: 'string', run: T.kmpSearch,
    cx: cx('n + m', 'n + m', 'n + m', 'm'),
    witness: [
      'Before reading the text, it studied the pattern for repeats of its own beginning.',
      'Its finger on the text never moved backwards.',
      'On a mismatch it remembered how much of the pattern still matched.',
      'Nasty repetitive text did not slow it down.',
    ],
  },
  {
    id: 'rabinKarp', name: 'Rabin–Karp', aliases: ['rabin karp', 'rabin-karp', 'rabinkarp', 'rolling hash'], domain: 'string', run: T.rabinKarp,
    cx: cx('n + m', 'n + m', 'n·m', '1'),
    witness: [
      'It boiled every window of text down to a single number.',
      'It slid that number along, updating it instead of recomputing it.',
      'Only when the numbers agreed did it bother to compare letters.',
      'When the pattern was everywhere, it had to double-check every window.',
    ],
  },
  { id: 'naiveSearch', name: 'Naive string search', aliases: ['naive', 'naive search', 'brute force search', 'naive string matching'], domain: 'string', run: T.naiveSearch, cx: cx('n', 'n·m', 'n·m', '1'), witness: ['It tried the pattern at every position, starting over each time.'] },
  { id: 'horspool', name: 'Boyer–Moore–Horspool', aliases: ['horspool', 'boyer moore', 'boyer-moore', 'boyer moore horspool', 'bmh'], domain: 'string', run: T.horspool, cx: cx('n / m', 'n', 'n·m', 'σ'), witness: ['It checked each window from the right and skipped ahead by big leaps.'] },

  // ---------- caches ----------
  {
    id: 'lru', name: 'LRU cache', aliases: ['lru', 'least recently used', 'lru cache'], domain: 'cache', run: C.lruCache,
    cx: cx('1', '1', '1', 'k'),
    witness: [
      'When it ran out of room, it threw out whatever had gone unused the longest.',
      'Touching an item made it brand new again.',
      'A one-off flood of strangers pushed all the regulars out.',
      'Cycling through one more key than it had room for, it missed every single time.',
    ],
  },
  { id: 'fifo', name: 'FIFO cache', aliases: ['fifo', 'first in first out', 'fifo cache', 'queue cache'], domain: 'cache', run: C.fifoCache, cx: cx('1', '1', '1', 'k'), witness: ['It evicted whoever had arrived first, however popular.'] },
  { id: 'lfu', name: 'LFU cache', aliases: ['lfu', 'least frequently used', 'lfu cache'], domain: 'cache', run: C.lfuCache, cx: cx('k', 'k', 'k', 'k'), witness: ['It evicted the least popular item.'] },
  { id: 'mru', name: 'MRU cache', aliases: ['mru', 'most recently used', 'mru cache'], domain: 'cache', run: C.mruCache, cx: cx('1', '1', '1', 'k'), witness: ['It evicted whatever it had used most recently.'] },

  // ---------- containers ----------
  {
    id: 'stack', name: 'Stack', aliases: ['stack', 'lifo', 'lifo stack'], domain: 'ds', run: C.stackDS,
    cx: cx('1', '1', '1', 'n'),
    witness: ['The last one in was always the first one out.', 'It only ever touched the top of the pile.', 'Push 1, 2, 3 and you got 3, 2, 1 back.'],
  },
  {
    id: 'queue', name: 'Queue', aliases: ['queue', 'fifo queue', 'line'], domain: 'ds', run: C.queueDS,
    cx: cx('1', '1', '1', 'n'),
    witness: ['First come, first served. No exceptions.', 'People joined at the back and left from the front.', 'Push 1, 2, 3 and you got 1, 2, 3 back.'],
  },
  { id: 'priorityQueue', name: 'Priority queue', aliases: ['priority queue', 'heap', 'min heap', 'pq', 'binary heap'], domain: 'ds', run: C.priorityQueueDS, cx: cx('1', 'log n', 'log n', 'n'), witness: ['The smallest always left first, whenever it arrived.'] },
];

export const ALGOS = Object.fromEntries(list.map((a) => [a.id, a]));

/** Normalized form for matching typed names: lowercase letters and digits only. */
export const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
