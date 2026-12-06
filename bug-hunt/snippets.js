// Every snippet has exactly one bug, on line `bug` (1-based). `fix` replaces that line.
// lang: 'js' | 'ts' | 'py' | 'sql'. diff: 1 (easy) … 3 (subtle).

export const CATS = {
  obo: 'off-by-one',
  op: 'wrong operator',
  cmp: 'wrong comparison',
  ret: 'missing return',
  shared: 'shared state',
  async: 'async / await',
  scope: 'scope & closure',
  nil: 'null / undefined',
  where: 'join / where',
  idiv: 'integer division',
  flow: 'control flow',
};

const RAW = [
  // ---------------- JavaScript ----------------
  {
    lang: 'js', diff: 1, cat: 'obo', bug: 3,
    code: `
function sumAll(nums) {
  let total = 0;
  for (let i = 0; i <= nums.length; i++) {
    total += nums[i];
  }
  return total;
}`,
    fix: '  for (let i = 0; i < nums.length; i++) {',
    why: '`<=` runs one step past the end. nums[nums.length] is undefined, so the total becomes NaN.',
  },
  {
    lang: 'js', diff: 1, cat: 'op', bug: 2,
    code: `
function isAdmin(user) {
  if (user.role = 'admin') {
    return true;
  }
  return false;
}`,
    fix: "  if (user.role === 'admin') {",
    why: 'A single `=` assigns instead of comparing. The assignment returns a truthy string, so every user becomes an admin.',
  },
  {
    lang: 'js', diff: 1, cat: 'ret', bug: 4,
    code: `
function fullName(user) {
  const first = user.first.trim();
  const last = user.last.trim();
  \`\${first} \${last}\`;
}

const label = fullName({ first: 'Ada ', last: ' Lovelace' });`,
    fix: '  return `${first} ${last}`;',
    why: 'The template string is built and then thrown away. Without `return` the function gives back undefined.',
  },
  {
    lang: 'js', diff: 2, cat: 'scope', bug: 3,
    code: `
const buttons = ['save', 'open', 'quit'];
const handlers = [];
for (var i = 0; i < buttons.length; i++) {
  handlers.push(() => console.log(buttons[i]));
}
handlers[0](); // expected "save"`,
    fix: 'for (let i = 0; i < buttons.length; i++) {',
    why: '`var` creates one shared `i` for the whole loop. Every closure sees its final value, 3, and logs undefined. `let` gives each iteration its own binding.',
  },
  {
    lang: 'js', diff: 2, cat: 'async', bug: 4,
    code: `
async function loadProfile(id) {
  const res = await fetch(\`/api/users/\${id}\`);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const data = res.json();
  return data.profile;
}`,
    fix: '  const data = await res.json();',
    why: '`res.json()` returns a Promise. Without `await`, `data.profile` reads a property of the Promise and is always undefined.',
  },
  {
    lang: 'js', diff: 3, cat: 'async', bug: 5,
    code: `
async function saveAll(docs) {
  for (const doc of docs) {
    validate(doc);
  }
  const results = docs.map((doc) => db.save(doc));
  return results.filter((r) => r.ok);
}`,
    fix: '  const results = await Promise.all(docs.map((doc) => db.save(doc)));',
    why: '`map` with an async call gives an array of Promises. A Promise has no `ok` field, so the filter always returns an empty array.',
  },
  {
    lang: 'js', diff: 2, cat: 'shared', bug: 4,
    code: `
const DEFAULTS = { theme: 'dark', fontSize: 14 };

function makeSettings(overrides) {
  const settings = Object.assign(DEFAULTS, overrides);
  settings.updatedAt = Date.now();
  return settings;
}`,
    fix: '  const settings = Object.assign({}, DEFAULTS, overrides);',
    why: '`Object.assign` writes into its first argument, so every call changes the shared DEFAULTS. Start from a fresh `{}`.',
  },
  {
    lang: 'js', diff: 2, cat: 'shared', bug: 2,
    code: `
function topScores(scores) {
  const sorted = scores.sort((a, b) => b - a);
  return sorted.slice(0, 3);
}

const all = [12, 40, 7, 33];
const top = topScores(all);
console.log(all[0]); // expected 12`,
    fix: '  const sorted = [...scores].sort((a, b) => b - a);',
    why: "`sort` reorders the array in place, so the caller's array is silently changed. Copy it before sorting.",
  },
  {
    lang: 'js', diff: 2, cat: 'cmp', bug: 2,
    code: `
const prices = [100, 25, 8, 1000];
const ascending = [...prices].sort();
const cheapest = ascending[0];
console.log(\`From $\${cheapest}\`); // expected $8`,
    fix: 'const ascending = [...prices].sort((a, b) => a - b);',
    why: 'Without a comparator, `sort` compares values as strings: "100" < "1000" < "25" < "8". Numbers need `(a, b) => a - b`.',
  },
  {
    lang: 'js', diff: 1, cat: 'nil', bug: 3,
    code: `
function cityOf(user) {
  const address = user.address;
  return address.city ?? 'Unknown';
}

cityOf({ name: 'Lin' }); // expected 'Unknown'`,
    fix: "  return address?.city ?? 'Unknown';",
    why: '`address` is undefined here, so reading `.city` throws a TypeError before `??` can help. Optional chaining stops safely.',
  },
  {
    lang: 'js', diff: 2, cat: 'nil', bug: 2,
    code: `
function volumeLabel(settings) {
  const volume = settings.volume || 50;
  return \`Volume: \${volume}%\`;
}

volumeLabel({ volume: 0 }); // expected "Volume: 0%"`,
    fix: '  const volume = settings.volume ?? 50;',
    why: '`||` falls back on any falsy value, including a real 0. `??` only falls back on null or undefined.',
  },
  {
    lang: 'js', diff: 2, cat: 'cmp', bug: 3,
    code: `
function parseAge(input) {
  const age = Number(input);
  if (age === NaN) {
    throw new Error('Not a number');
  }
  return age;
}`,
    fix: '  if (Number.isNaN(age)) {',
    why: 'NaN is never equal to anything, not even itself, so this check is always false. Use `Number.isNaN`.',
  },
  {
    lang: 'js', diff: 1, cat: 'obo', bug: 3,
    code: `
function page(items, pageNum, size) {
  // pageNum starts at 1
  const start = pageNum * size;
  return items.slice(start, start + size);
}`,
    fix: '  const start = (pageNum - 1) * size;',
    why: 'Pages start at 1 but array indexes start at 0. Page 1 skips the first `size` items.',
  },
  {
    lang: 'js', diff: 3, cat: 'cmp', bug: 6,
    code: `
function isNewer(current, latest) {
  // versions look like "1.9.0" and "1.10.0"
  const a = current.split('.');
  const b = latest.split('.');
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return b[i] > a[i];
  }
  return false;
}`,
    fix: '    if (a[i] !== b[i]) return Number(b[i]) > Number(a[i]);',
    why: 'The parts are strings, so "10" > "9" is false (compared character by character). Convert to numbers first.',
  },
  {
    lang: 'js', diff: 2, cat: 'cmp', bug: 2,
    code: `
function sameRoute(a, b) {
  return a.path === b.path && a.params === b.params;
}

sameRoute({ path: '/u', params: ['7'] }, { path: '/u', params: ['7'] }); // expected true`,
    fix: "  return a.path === b.path && a.params.join('/') === b.params.join('/');",
    why: '`===` on arrays compares identity, not contents. Two separate arrays with the same items are never equal.',
  },
  {
    lang: 'js', diff: 1, cat: 'op', bug: 3,
    code: `
let message = '';
for (const name of ['Ana', 'Bo', 'Cy']) {
  message = \`Hi \${name}! \`;
}
console.log(message); // expected a greeting for all three`,
    fix: '  message += `Hi ${name}! `;',
    why: '`=` overwrites the message on every pass, so only "Hi Cy!" is left. `+=` appends.',
  },
  {
    lang: 'js', diff: 1, cat: 'idiv', bug: 2,
    code: `
function middle(items) {
  const mid = items.length / 2;
  return items[mid];
}

middle(['a', 'b', 'c']); // expected 'b'`,
    fix: '  const mid = Math.floor(items.length / 2);',
    why: 'JavaScript division never truncates: 3 / 2 is 1.5, and items[1.5] is undefined. Round down for an index.',
  },
  {
    lang: 'js', diff: 2, cat: 'ret', bug: 5,
    code: `
const users = [{ name: 'Ana', active: true }, { name: 'Bo', active: false }];

const activeNames = users
  .filter((u) => u.active)
  .map((u) => { u.name.toUpperCase(); });

console.log(activeNames); // expected ['ANA']`,
    fix: '  .map((u) => u.name.toUpperCase());',
    why: 'Curly braces turn the arrow body into a block, which needs an explicit `return`. The result is [undefined].',
  },

  // ---------------- TypeScript ----------------
  {
    lang: 'ts', diff: 3, cat: 'async', bug: 4,
    code: `
async function retry<T>(fn: () => Promise<T>, times: number): Promise<T> {
  for (let attempt = 1; attempt <= times; attempt++) {
    try {
      return fn();
    } catch (err) {
      if (attempt === times) throw err;
    }
  }
  throw new Error('unreachable');
}`,
    fix: '      return await fn();',
    why: 'Returning the Promise without awaiting it leaves the try block at once. A rejection escapes the catch, so it never retries.',
  },
  {
    lang: 'ts', diff: 3, cat: 'scope', bug: 10,
    code: `
class Counter {
  count = 0;
  increment() {
    this.count++;
  }
}

const counter = new Counter();
const button = document.querySelector('button')!;
button.addEventListener('click', counter.increment);`,
    fix: "button.addEventListener('click', () => counter.increment());",
    why: 'Passing the method detaches it from the object. On click, `this` is the button, so `this.count++` touches the wrong object.',
  },
  {
    lang: 'ts', diff: 2, cat: 'flow', bug: 5,
    code: `
function shippingCost(region: string): number {
  let cost = 15;
  switch (region) {
    case 'eu':
      cost = 5;
    case 'us':
      cost = 8;
      break;
  }
  return cost;
}`,
    fix: '      cost = 5; break;',
    why: "Without `break`, the 'eu' case falls through into 'us' and EU orders are charged 8.",
  },
  {
    lang: 'ts', diff: 2, cat: 'nil', bug: 6,
    code: `
type User = { id: number; nickname?: string };

function greet(users: User[], id: number): string {
  const user = users.find((u) => u.id === id);
  if (!user) return 'Hello, stranger';
  return \`Hello, \${user.nickname.trim()}\`;
}`,
    fix: "  return `Hello, ${(user.nickname ?? 'friend').trim()}`;",
    why: '`nickname` is optional, so it can be undefined and `.trim()` throws. Give it a fallback first.',
  },

  // ---------------- Python ----------------
  {
    lang: 'py', diff: 2, cat: 'shared', bug: 6,
    code: `
EMPTY_PREFS = {"emails": True, "theme": "light"}

class User:
    def __init__(self, name):
        self.name = name
        self.prefs = EMPTY_PREFS

ana = User("ana")
ana.prefs["theme"] = "dark"
print(User("bo").prefs["theme"])  # expected "light"`,
    fix: '        self.prefs = dict(EMPTY_PREFS)',
    why: 'Every user gets a reference to the same dict, so one change shows up for all of them. Give each user its own copy.',
  },
  {
    lang: 'py', diff: 1, cat: 'obo', bug: 4,
    code: `
def squares_up_to(n):
    """Return [1, 4, 9, ..., n*n]."""
    result = []
    for i in range(1, n):
        result.append(i * i)
    return result`,
    fix: '    for i in range(1, n + 1):',
    why: '`range` stops before its end value, so n itself is never squared.',
  },
  {
    lang: 'py', diff: 1, cat: 'idiv', bug: 3,
    code: `
def average(values):
    total = sum(values)
    return total // len(values)

average([1, 2, 2])  # expected 1.666...`,
    fix: '    return total / len(values)',
    why: '`//` is floor division and drops the fraction. `/` is true division.',
  },
  {
    lang: 'py', diff: 2, cat: 'idiv', bug: 2,
    code: `
def progress_bar(done, total, width=20):
    filled = int(done / total) * width
    return "#" * filled + "-" * (width - filled)

progress_bar(5, 10)  # expected 10 '#' and 10 '-'`,
    fix: '    filled = int(done / total * width)',
    why: '`int(0.5)` truncates to 0 before the multiply, so the bar is empty until it is complete. Multiply first, then truncate.',
  },
  {
    lang: 'py', diff: 2, cat: 'cmp', bug: 2,
    code: `
def same_name(a, b):
    return a.lower() is b.lower()

same_name("Ada", "ada")  # expected True`,
    fix: '    return a.lower() == b.lower()',
    why: '`is` checks object identity. Two freshly built strings are different objects even when they hold the same text.',
  },
  {
    lang: 'py', diff: 3, cat: 'scope', bug: 3,
    code: `
multipliers = []
for factor in range(1, 4):
    multipliers.append(lambda x: x * factor)

print(multipliers[0](10))  # expected 10`,
    fix: '    multipliers.append(lambda x, factor=factor: x * factor)',
    why: 'The lambdas look up `factor` when called, not when created, so all of them see the last value, 3. A default argument captures it right away.',
  },
  {
    lang: 'py', diff: 1, cat: 'ret', bug: 5,
    code: `
def apply_discount(price, percent):
    if percent <= 0:
        return price
    discounted = price * (1 - percent / 100)
    round(discounted, 2)

total = apply_discount(80, 25)  # expected 60.0`,
    fix: '    return round(discounted, 2)',
    why: 'The rounded value is computed and dropped. The function falls off the end and returns None.',
  },
  {
    lang: 'py', diff: 2, cat: 'nil', bug: 7,
    code: `
def find_user(users, name):
    for user in users:
        if user["name"] == name:
            return user

def email_of(users, name):
    return find_user(users, name)["email"]`,
    fix: '    return (find_user(users, name) or {}).get("email")',
    why: '`find_user` returns None when nobody matches, and indexing None raises a TypeError.',
  },
  {
    lang: 'py', diff: 3, cat: 'shared', bug: 2,
    code: `
def remove_inactive(users):
    for user in users:
        if not user["active"]:
            users.remove(user)
    return users`,
    fix: '    for user in users[:]:',
    why: 'Removing items from a list while looping over it shifts the rest down, so the item after each removal is skipped. Loop over a copy.',
  },
  {
    lang: 'py', diff: 2, cat: 'op', bug: 2,
    code: `
def is_weekend(day):
    return day == "sat" or "sun"

if is_weekend("mon"):
    print("sleep in")  # prints anyway`,
    fix: '    return day in ("sat", "sun")',
    why: 'This reads as `(day == "sat") or "sun"`, and the non-empty string "sun" is always truthy.',
  },
  {
    lang: 'py', diff: 2, cat: 'async', bug: 8,
    code: `
import asyncio

async def fetch_price(symbol):
    await asyncio.sleep(0.1)
    return {"AAPL": 190}.get(symbol, 0)

async def main():
    price = fetch_price("AAPL")
    print(price * 2)`,
    fix: '    price = await fetch_price("AAPL")',
    why: 'Calling an async function only creates a coroutine. Without `await`, `price * 2` fails on a coroutine object.',
  },
  {
    lang: 'py', diff: 3, cat: 'async', bug: 6,
    code: `
import asyncio, time

async def heartbeat():
    while True:
        print("alive")
        time.sleep(5)`,
    fix: '        await asyncio.sleep(5)',
    why: '`time.sleep` blocks the whole event loop, so no other task runs for 5 seconds. `await asyncio.sleep` yields control.',
  },
  {
    lang: 'py', diff: 2, cat: 'obo', bug: 5,
    code: `
def last_n(lines, n):
    """Return the final n lines, like tail -n."""
    if n <= 0:
        return []
    return lines[-n:-1]`,
    fix: '    return lines[-n:]',
    why: 'A slice end is exclusive, so `-1` drops the very last line. Leave the end empty to go to the end.',
  },
  {
    lang: 'py', diff: 2, cat: 'nil', bug: 2,
    code: `
def ranked(players):
    by_score = players.sort(key=lambda p: p["score"], reverse=True)
    return [p["name"] for p in by_score]`,
    fix: '    by_score = sorted(players, key=lambda p: p["score"], reverse=True)',
    why: '`list.sort()` sorts in place and returns None, so the loop tries to iterate over None. `sorted()` returns a new list.',
  },

  // ---------------- SQL ----------------
  {
    lang: 'sql', diff: 3, cat: 'where', bug: 5,
    code: `
-- every customer with their 2024 order count (0 if none)
SELECT c.name, COUNT(o.id) AS orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= '2024-01-01'
GROUP BY c.id, c.name;`,
    fix: "  AND o.created_at >= '2024-01-01'",
    why: 'Customers with no orders have NULL o.created_at, so WHERE drops them and the LEFT JOIN acts like an INNER JOIN. Put the filter in the ON clause.',
  },
  {
    lang: 'sql', diff: 1, cat: 'nil', bug: 4,
    code: `
-- users who never verified their email
SELECT id, email
FROM users
WHERE verified_at = NULL;`,
    fix: 'WHERE verified_at IS NULL;',
    why: 'Any comparison with NULL using `=` is unknown, never true, so no rows come back. Use IS NULL.',
  },
  {
    lang: 'sql', diff: 2, cat: 'where', bug: 3,
    code: `
SELECT p.title, a.name
FROM posts p
JOIN authors a ON a.id = a.id
WHERE p.published = true;`,
    fix: 'JOIN authors a ON a.id = p.author_id',
    why: '`a.id = a.id` is always true, so every post is paired with every author (a cross join).',
  },
  {
    lang: 'sql', diff: 2, cat: 'where', bug: 4,
    code: `
-- open tickets that are urgent or overdue
SELECT id, title
FROM tickets
WHERE status = 'open' AND priority = 'urgent' OR due_date < CURRENT_DATE;`,
    fix: "WHERE status = 'open' AND (priority = 'urgent' OR due_date < CURRENT_DATE);",
    why: 'AND binds tighter than OR, so closed but overdue tickets also match. Group the OR in parentheses.',
  },
  {
    lang: 'sql', diff: 2, cat: 'idiv', bug: 4,
    code: `
-- returned is an integer column: 0 or 1
SELECT
  product_id,
  SUM(returned) / COUNT(*) AS return_rate
FROM order_items
GROUP BY product_id;`,
    fix: '  SUM(returned) * 1.0 / COUNT(*) AS return_rate',
    why: 'Integer divided by integer is integer division in most databases, so every rate below 100% becomes 0.',
  },
  {
    lang: 'sql', diff: 3, cat: 'nil', bug: 5,
    code: `
-- products that have never been ordered
-- (order_items.product_id is NULL for deleted products)
SELECT id, name
FROM products
WHERE id NOT IN (SELECT product_id FROM order_items);`,
    fix: 'WHERE id NOT IN (SELECT product_id FROM order_items WHERE product_id IS NOT NULL);',
    why: 'If the subquery holds a single NULL, `NOT IN` is never true and the query returns nothing. Filter the NULLs out (or use NOT EXISTS).',
  },
  {
    lang: 'sql', diff: 3, cat: 'obo', bug: 4,
    code: `
-- all of January's orders (created_at is a timestamp)
SELECT id, total
FROM orders
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';`,
    fix: "WHERE created_at >= '2024-01-01' AND created_at < '2024-02-01';",
    why: "'2024-01-31' means midnight at the start of the 31st, so almost the whole last day is missed. Use a half-open range.",
  },
  {
    lang: 'sql', diff: 3, cat: 'where', bug: 2,
    code: `
-- member count per team, including empty teams
SELECT t.name, COUNT(*) AS members
FROM teams t
LEFT JOIN memberships m ON m.team_id = t.id
GROUP BY t.id, t.name;`,
    fix: 'SELECT t.name, COUNT(m.id) AS members',
    why: 'An empty team still gets one row from the LEFT JOIN, and COUNT(*) counts it as 1. COUNT(m.id) skips the NULL.',
  },
  {
    lang: 'sql', diff: 1, cat: 'where', bug: 3,
    code: `
-- rename a single product
UPDATE products
SET name = 'Desk Lamp';
WHERE sku = 'LMP-01';`,
    fix: "SET name = 'Desk Lamp'",
    why: 'The stray semicolon ends the UPDATE before the WHERE, so every product gets renamed.',
  },
  {
    lang: 'sql', diff: 1, cat: 'cmp', bug: 4,
    code: `
-- all customers with a gmail address
SELECT id, email
FROM customers
WHERE email LIKE 'gmail.com';`,
    fix: "WHERE email LIKE '%@gmail.com';",
    why: 'Without a wildcard, LIKE needs an exact match, so only an email of exactly "gmail.com" matches. `%` matches any prefix.',
  },
  {
    lang: 'sql', diff: 1, cat: 'cmp', bug: 4,
    code: `
-- the 5 most recent signups
SELECT id, email, created_at
FROM users
ORDER BY created_at
LIMIT 5;`,
    fix: 'ORDER BY created_at DESC',
    why: 'ORDER BY sorts ascending by default, so this returns the 5 oldest users.',
  },
  {
    lang: 'sql', diff: 3, cat: 'where', bug: 5,
    code: `
-- revenue per customer
SELECT c.id, SUM(o.total) AS revenue
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN addresses a ON a.customer_id = c.id
GROUP BY c.id;`,
    fix: 'JOIN addresses a ON a.customer_id = c.id AND a.is_primary',
    why: 'A customer with 3 addresses repeats each order 3 times, so revenue is tripled. Join only one address per customer.',
  },
];

export const SNIPPETS = RAW.map((s, i) => ({
  ...s,
  id: `${s.lang}-${i}`,
  lines: s.code.replace(/^\n/, '').split('\n'),
}));

/** Language groups for the start-screen filter. TypeScript counts as JS. */
export const LANGS = [
  { id: 'js', key: 'j', label: 'JS / TS', match: ['js', 'ts'] },
  { id: 'py', key: 'p', label: 'Python', match: ['py'] },
  { id: 'sql', key: 's', label: 'SQL', match: ['sql'] },
];

export const LANG_LABEL = { js: 'JavaScript', ts: 'TypeScript', py: 'Python', sql: 'SQL' };
