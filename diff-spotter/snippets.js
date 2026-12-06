// Original base snippets. Each is 5–12 lines and at most ~56 chars wide so two
// fit side by side. Indent: 2 spaces for JS/TS, 4 for Python and Go.
const S = (lang, file, code) => ({ lang, file, lines: code.replace(/^\n|\n$/g, '').split('\n') });

export const SNIPPETS = [
  S('js', 'cart.js', `
function cartTotal(items, taxRate) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.qty;
  }
  return total * (1 + taxRate);
}`),
  S('js', 'retry.js', `
async function retry(fn, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === tries - 1) throw err;
      await sleep(200 * 2 ** i);
    }
  }
}`),
  S('js', 'debounce.js', `
function debounce(fn, wait = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}`),
  S('js', 'chunk.js', `
function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    out.push(list.slice(i, i + size));
  }
  return out;
}`),
  S('js', 'members.js', `
async function loadMembers(api, teamId) {
  const res = await fetch(\`\${api}/teams/\${teamId}\`);
  if (!res.ok) {
    throw new Error("team not found");
  }
  const team = await res.json();
  return team.members.filter((m) => m.active);
}`),
  S('js', 'progress.js', `
const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max);

function progress(done, total) {
  if (total === 0) return 0;
  return clamp(done / total, 0, 1);
}`),
  S('js', 'router.js', `
function matchRoute(routes, path) {
  for (const route of routes) {
    const parts = route.path.split("/");
    const input = path.split("/");
    if (parts.length !== input.length) continue;
    const ok = parts.every(
      (p, i) => p.startsWith(":") || p === input[i]
    );
    if (ok) return route;
  }
  return null;
}`),
  S('js', 'counter.js', `
let count = 0;
const button = document.querySelector("#inc");
button.addEventListener("click", () => {
  count += 1;
  button.textContent = \`Clicked \${count} times\`;
  if (count >= 10) button.disabled = true;
});`),
  S('js', 'groupBy.js', `
function groupBy(rows, key) {
  const groups = {};
  for (const row of rows) {
    const k = row[key];
    if (!groups[k]) groups[k] = [];
    groups[k].push(row);
  }
  return groups;
}`),
  S('js', 'paginate.js', `
function paginate(items, page, perPage = 20) {
  const start = (page - 1) * perPage;
  const end = start + perPage;
  return {
    data: items.slice(start, end),
    hasNext: end < items.length,
    hasPrev: page > 1,
  };
}`),
  S('js', 'session.js', `
function isExpired(session, now = Date.now()) {
  const age = now - session.createdAt;
  return age > session.ttl * 1000 && !session.pinned;
}

const live = sessions.filter((s) => !isExpired(s));`),
  S('ts', 'memo.ts', `
const cache = new Map<string, number>();

export function memoFib(n: number): number {
  if (n <= 1) return n;
  const hit = cache.get(String(n));
  if (hit !== undefined) return hit;
  const value = memoFib(n - 1) + memoFib(n - 2);
  cache.set(String(n), value);
  return value;
}`),
  S('ts', 'auth.ts', `
export async function requireUser(req: Request) {
  const token = req.headers.get("authorization");
  if (!token) return null;
  const session = await db.sessions.find(token);
  if (session && session.expires > Date.now()) {
    return session.user;
  }
  return null;
}`),
  S('ts', 'stack.ts', `
class Stack<T> {
  private items: T[] = [];
  push(item: T) {
    this.items.push(item);
  }
  pop(): T | undefined {
    return this.items.pop();
  }
  get size() {
    return this.items.length;
  }
}`),
  S('ts', 'slug.ts', `
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}`),
  S('ts', 'jobs.ts', `
type Status = "idle" | "loading" | "done";

interface Job {
  id: number;
  status: Status;
  retries: number;
}

const isStuck = (job: Job) =>
  job.status === "loading" && job.retries > 3;`),
  S('ts', 'throttle.ts', `
export function throttle(ms: number, fn: () => void) {
  let last = 0;
  return () => {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    fn();
  };
}`),
  S('ts', 'drain.ts', `
async function drain(queue: Job[], limit: number) {
  const done: number[] = [];
  while (queue.length > 0 && done.length < limit) {
    const job = queue.shift()!;
    await runJob(job);
    done.push(job.id);
  }
  return done;
}`),
  S('ts', 'config.ts', `
const defaults = { port: 8080, debug: false };

export function loadConfig(env: Env) {
  return {
    port: Number(env.PORT ?? defaults.port),
    debug: env.DEBUG === "true",
    host: env.HOST || "localhost",
  };
}`),
  S('py', 'stats.py', `
def mean(values):
    if not values:
        return 0.0
    return sum(values) / len(values)

def variance(values):
    m = mean(values)
    squares = [(v - m) ** 2 for v in values]
    return sum(squares) / len(values)`),
  S('py', 'words.py', `
def top_words(text, n=5):
    counts = {}
    for word in text.lower().split():
        word = word.strip(".,!?")
        if word:
            counts[word] = counts.get(word, 0) + 1
    ranked = sorted(counts, key=counts.get)[::-1]
    return ranked[:n]`),
  S('py', 'crawl.py', `
async def fetch_all(session, urls):
    results = []
    for url in urls:
        async with session.get(url) as resp:
            if resp.status != 200:
                continue
            results.append(await resp.json())
    return results`),
  S('py', 'inventory.py', `
class Inventory:
    def __init__(self):
        self.items = {}

    def add(self, name, qty=1):
        self.items[name] = self.items.get(name, 0) + qty

    def remove(self, name, qty=1):
        if self.items.get(name, 0) < qty:
            raise ValueError("not enough stock")
        self.items[name] -= qty`),
  S('py', 'search.py', `
def binary_search(xs, target):
    lo, hi = 0, len(xs) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if xs[mid] == target:
            return mid
        if xs[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`),
  S('py', 'flags.py', `
import os

def get_flag(name, default=False):
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.lower() in ("1", "true", "yes")`),
  S('py', 'dedupe.py', `
def dedupe(records, key="email"):
    seen = set()
    unique = []
    for record in records:
        value = record[key].strip().lower()
        if value in seen:
            continue
        seen.add(value)
        unique.append(record)
    return unique`),
  S('go', 'sum.go', `
func sumEven(nums []int) int {
    total := 0
    for _, n := range nums {
        if n%2 == 0 {
            total += n
        }
    }
    return total
}`),
  S('go', 'handler.go', `
func getUser(w http.ResponseWriter, r *http.Request) {
    id := r.URL.Query().Get("id")
    user, err := store.Find(id)
    if err != nil {
        http.Error(w, "user not found", 404)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(user)
}`),
  S('go', 'workers.go', `
func startWorkers(n int, jobs <-chan Job) {
    var wg sync.WaitGroup
    wg.Add(n)
    for i := 0; i < n; i++ {
        go func() {
            defer wg.Done()
            drain(jobs)
        }()
    }
    wg.Wait()
}`),
  S('go', 'max.go', `
func maxOf(xs []int) (int, bool) {
    if len(xs) == 0 {
        return 0, false
    }
    best := xs[0]
    for _, x := range xs[1:] {
        if x > best {
            best = x
        }
    }
    return best, true
}`),
  S('go', 'config.go', `
type Config struct {
    Port    int
    Debug   bool
    Timeout time.Duration
}

func DefaultConfig() Config {
    return Config{Port: 8080, Timeout: 5 * time.Second}
}`),
  S('go', 'initials.go', `
func initials(name string) string {
    parts := strings.Fields(name)
    out := ""
    for _, p := range parts {
        out += strings.ToUpper(p[:1])
    }
    return out
}`),
];
