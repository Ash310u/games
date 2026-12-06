// Original practice snippets: short, idiomatic, varied. Indentation is spaces only.

/** Strip the leading newline, common indentation and trailing spaces. */
function dedent(src) {
  const lines = src.replace(/^\n/, '').replace(/\s+$/, '').split('\n').map((l) => l.replace(/\s+$/, ''));
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(pad)).join('\n');
}

export const LANGS = [
  { id: 'js', label: 'JavaScript', short: 'JS', color: '#facc15' },
  { id: 'ts', label: 'TypeScript', short: 'TS', color: '#60a5fa' },
  { id: 'py', label: 'Python', short: 'PY', color: '#4ade80' },
  { id: 'go', label: 'Go', short: 'GO', color: '#22d3ee' },
  { id: 'rs', label: 'Rust', short: 'RS', color: '#fb923c' },
  { id: 'sql', label: 'SQL', short: 'SQL', color: '#f472b6' },
  { id: 'sh', label: 'Bash', short: 'SH', color: '#a3e635' },
];
export const MIXED = { id: 'mixed', label: 'Mixed', short: 'MIX', color: '#38bdf8' };
export const CHOICES = [...LANGS, MIXED];
export const langById = (id) => CHOICES.find((l) => l.id === id) ?? LANGS[0];

const raw = {
  js: [
    ['fetch_user.js', `
      async function fetchUser(id) {
        const res = await fetch(\`/api/users/\${id}\`);
        if (!res.ok) {
          throw new Error(\`Request failed: \${res.status}\`);
        }
        return res.json();
      }`],
    ['cart_reducer.js', `
      function cartReducer(state, action) {
        switch (action.type) {
          case 'add':
            return [...state, action.item];
          case 'remove':
            return state.filter((it) => it.id !== action.id);
          default:
            return state;
        }
      }`],
    ['debounce.js', `
      export function debounce(fn, wait = 200) {
        let timer;
        return (...args) => {
          clearTimeout(timer);
          timer = setTimeout(() => fn(...args), wait);
        };
      }`],
    ['group_by.js', `
      const groupBy = (list, key) =>
        list.reduce((acc, item) => {
          const k = item[key];
          (acc[k] ||= []).push(item);
          return acc;
        }, {});`],
    ['retry.js', `
      async function retry(task, attempts = 3) {
        for (let i = 0; i < attempts; i++) {
          try {
            return await task();
          } catch (err) {
            if (i === attempts - 1) throw err;
            await new Promise((r) => setTimeout(r, 2 ** i * 100));
          }
        }
      }`],
    ['emitter.js', `
      class Emitter {
        #handlers = new Map();
        on(name, fn) {
          const list = this.#handlers.get(name) ?? [];
          this.#handlers.set(name, [...list, fn]);
          return this;
        }
        emit(name, payload) {
          const list = this.#handlers.get(name) ?? [];
          list.forEach((fn) => fn(payload));
        }
      }`],
    ['format_price.js', `
      const fmt = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      });

      export const formatPrice = (cents) => fmt.format(cents / 100);`],
    ['use_toggle.js', `
      import { useCallback, useState } from 'react';

      export function useToggle(initial = false) {
        const [on, setOn] = useState(initial);
        const toggle = useCallback(() => setOn((v) => !v), []);
        return [on, toggle];
      }`],
  ],
  ts: [
    ['result.ts', `
      type Result<T, E = Error> =
        | { ok: true; value: T }
        | { ok: false; error: E };

      function parseAge(input: string): Result<number> {
        const n = Number.parseInt(input, 10);
        if (Number.isNaN(n)) {
          return { ok: false, error: new Error('not a number') };
        }
        return { ok: true, value: n };
      }`],
    ['api_client.ts', `
      interface User {
        id: string;
        name: string;
        email?: string;
      }

      async function getJson<T>(url: string): Promise<T> {
        const res = await fetch(url);
        if (!res.ok) throw new Error(res.statusText);
        return (await res.json()) as T;
      }`],
    ['pick.ts', `
      function pick<T, K extends keyof T>(obj: T, keys: K[]) {
        const out = {} as Pick<T, K>;
        for (const key of keys) {
          out[key] = obj[key];
        }
        return out;
      }`],
    ['status.ts', `
      type Status = 'idle' | 'loading' | 'done' | 'failed';

      function label(status: Status): string {
        switch (status) {
          case 'idle': return 'Waiting';
          case 'loading': return 'Working...';
          case 'done': return 'Finished';
          case 'failed': return 'Something broke';
        }
      }`],
    ['store.ts', `
      class Store<S> {
        private listeners = new Set<(s: S) => void>();
        constructor(private state: S) {}
        get(): S {
          return this.state;
        }
        set(next: Partial<S>): void {
          this.state = { ...this.state, ...next };
          this.listeners.forEach((fn) => fn(this.state));
        }
      }`],
    ['env.ts', `
      const env = {
        port: Number(process.env.PORT ?? 3000),
        dbUrl: process.env.DATABASE_URL ?? '',
        debug: process.env.DEBUG === 'true',
      } as const;

      export type Env = typeof env;
      export default env;`],
    ['with_timeout.ts', `
      const sleep = (ms: number) =>
        new Promise<void>((resolve) => setTimeout(resolve, ms));

      export function withTimeout<T>(p: Promise<T>, ms: number) {
        const timeout = sleep(ms).then(() => {
          throw new Error(\`timed out after \${ms}ms\`);
        });
        return Promise.race([p, timeout]);
      }`],
    ['todo.tsx', `
      type TodoProps = {
        title: string;
        done: boolean;
        onToggle: (id: number) => void;
      };

      export function Todo({ title, done }: TodoProps) {
        return <li className={done ? 'done' : ''}>{title}</li>;
      }`],
  ],
  py: [
    ['top_words.py', `
      from collections import Counter

      def top_words(path, n=10):
          with open(path, encoding="utf-8") as f:
              words = f.read().lower().split()
          return Counter(words).most_common(n)`],
    ['point.py', `
      from dataclasses import dataclass
      from math import hypot

      @dataclass(frozen=True)
      class Point:
          x: float
          y: float

          def dist(self, other: "Point") -> float:
              return hypot(self.x - other.x, self.y - other.y)`],
    ['fetch_json.py', `
      import requests

      def fetch_json(url, retries=3):
          for attempt in range(retries):
              try:
                  resp = requests.get(url, timeout=5)
                  resp.raise_for_status()
                  return resp.json()
              except requests.RequestException as exc:
                  print(f"attempt {attempt + 1} failed: {exc}")
          return None`],
    ['chunks.py', `
      def chunks(items, size):
          """Yield successive slices of size items."""
          for i in range(0, len(items), size):
              yield items[i:i + size]

      batches = list(chunks(list(range(10)), 3))`],
    ['timed.py', `
      import time
      from functools import wraps

      def timed(fn):
          @wraps(fn)
          def wrapper(*args, **kwargs):
              start = time.perf_counter()
              result = fn(*args, **kwargs)
              elapsed = time.perf_counter() - start
              print(f"{fn.__name__} took {elapsed:.3f}s")
              return result
          return wrapper`],
    ['users.py', `
      users = [
          {"name": "ada", "age": 36, "active": True},
          {"name": "linus", "age": 28, "active": False},
      ]

      active = {u["name"]: u["age"] for u in users if u["active"]}
      oldest = max(users, key=lambda u: u["age"])`],
    ['cd.py', `
      from contextlib import contextmanager
      import os

      @contextmanager
      def cd(path):
          prev = os.getcwd()
          os.chdir(path)
          try:
              yield
          finally:
              os.chdir(prev)`],
    ['cli.py', `
      import argparse

      parser = argparse.ArgumentParser(description="Resize images")
      parser.add_argument("src", help="input folder")
      parser.add_argument("--width", type=int, default=800)
      parser.add_argument("-v", "--verbose", action="store_true")
      args = parser.parse_args()`],
  ],
  go: [
    ['health.go', `
      func healthHandler(w http.ResponseWriter, r *http.Request) {
          w.Header().Set("Content-Type", "application/json")
          json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
      }`],
    ['config.go', `
      func readConfig(path string) (*Config, error) {
          data, err := os.ReadFile(path)
          if err != nil {
              return nil, fmt.Errorf("read config: %w", err)
          }
          var cfg Config
          if err := json.Unmarshal(data, &cfg); err != nil {
              return nil, err
          }
          return &cfg, nil
      }`],
    ['fanout.go', `
      var wg sync.WaitGroup
      results := make([]int, len(urls))
      for i, url := range urls {
          wg.Add(1)
          go func(i int, url string) {
              defer wg.Done()
              results[i] = fetchSize(url)
          }(i, url)
      }
      wg.Wait()`],
    ['stack.go', `
      type Stack[T any] struct {
          items []T
      }

      func (s *Stack[T]) Push(v T) {
          s.items = append(s.items, v)
      }

      func (s *Stack[T]) Len() int {
          return len(s.items)
      }`],
    ['select.go', `
      select {
      case msg := <-messages:
          fmt.Println("received", msg)
      case <-time.After(2 * time.Second):
          fmt.Println("timeout")
      case <-ctx.Done():
          return ctx.Err()
      }`],
    ['freq.go', `
      func wordFreq(text string) map[string]int {
          freq := make(map[string]int)
          for _, w := range strings.Fields(text) {
              freq[strings.ToLower(w)]++
          }
          return freq
      }`],
    ['shape.go', `
      type Shape interface {
          Area() float64
      }

      type Rect struct{ W, H float64 }

      func (r Rect) Area() float64 { return r.W * r.H }`],
    ['lines.go', `
      func countLines(name string) (n int, err error) {
          f, err := os.Open(name)
          if err != nil {
              return 0, err
          }
          defer f.Close()
          sc := bufio.NewScanner(f)
          for sc.Scan() {
              n++
          }
          return n, sc.Err()
      }`],
  ],
  rs: [
    ['command.rs', `
      enum Command {
          Move { x: i32, y: i32 },
          Say(String),
          Quit,
      }
      fn run(cmd: Command) {
          match cmd {
              Command::Move { x, y } => println!("move to {x},{y}"),
              Command::Say(text) => println!("{text}"),
              Command::Quit => std::process::exit(0),
          }
      }`],
    ['username.rs', `
      use std::fs;
      use std::io;

      fn read_username(path: &str) -> Result<String, io::Error> {
          let raw = fs::read_to_string(path)?;
          Ok(raw.trim().to_string())
      }`],
    ['total.rs', `
      let total: u32 = orders
          .iter()
          .filter(|o| o.paid)
          .map(|o| o.amount)
          .sum();`],
    ['rgb.rs', `
      #[derive(Debug, Clone, PartialEq)]
      struct Rgb(u8, u8, u8);

      impl Rgb {
          fn hex(&self) -> String {
              format!("#{:02x}{:02x}{:02x}", self.0, self.1, self.2)
          }
      }`],
    ['first_word.rs', `
      fn first_word(s: &str) -> Option<&str> {
          s.split_whitespace().next()
      }

      match first_word("hello rust") {
          Some(w) => println!("first: {w}"),
          None => println!("empty"),
      }`],
    ['tally.rs', `
      use std::collections::HashMap;

      fn tally(words: &[&str]) -> HashMap<String, usize> {
          let mut counts = HashMap::new();
          for w in words {
              *counts.entry(w.to_string()).or_insert(0) += 1;
          }
          counts
      }`],
    ['describe.rs', `
      trait Describe {
          fn describe(&self) -> String;
      }

      impl<T: std::fmt::Debug> Describe for Vec<T> {
          fn describe(&self) -> String {
              format!("{} items: {:?}", self.len(), self)
          }
      }`],
    ['odd.rs', `
      let mut stack = vec![1, 2, 3];
      while let Some(top) = stack.pop() {
          if top % 2 == 0 {
              continue;
          }
          println!("odd: {top}");
      }`],
  ],
  sql: [
    ['top_customers.sql', `
      SELECT u.name, COUNT(o.id) AS orders
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.created_at >= '2024-01-01'
      GROUP BY u.name
      ORDER BY orders DESC
      LIMIT 10;`],
    ['posts.sql', `
      CREATE TABLE posts (
        id SERIAL PRIMARY KEY,
        author_id INT NOT NULL REFERENCES users(id),
        title TEXT NOT NULL,
        body TEXT,
        published_at TIMESTAMPTZ DEFAULT now()
      );`],
    ['revenue.sql', `
      WITH monthly AS (
        SELECT date_trunc('month', paid_at) AS month,
               SUM(amount) AS revenue
        FROM payments
        GROUP BY 1
      )
      SELECT month, revenue
      FROM monthly
      ORDER BY month;`],
    ['withdraw.sql', `
      UPDATE accounts
      SET balance = balance - 50,
          updated_at = now()
      WHERE id = 42
        AND balance >= 50
      RETURNING id, balance;`],
    ['rank.sql', `
      SELECT name, department, salary,
        RANK() OVER (
          PARTITION BY department
          ORDER BY salary DESC
        ) AS dept_rank
      FROM employees;`],
    ['upsert.sql', `
      INSERT INTO page_views (path, views)
      VALUES ('/home', 1)
      ON CONFLICT (path)
      DO UPDATE SET views = page_views.views + 1;`],
    ['grades.sql', `
      SELECT id,
        CASE
          WHEN score >= 90 THEN 'A'
          WHEN score >= 75 THEN 'B'
          ELSE 'C'
        END AS grade
      FROM results
      WHERE exam_id = 7;`],
    ['no_orders.sql', `
      -- customers who never ordered
      SELECT c.id, c.email
      FROM customers c
      WHERE NOT EXISTS (
        SELECT 1 FROM orders o
        WHERE o.customer_id = c.id
      );`],
  ],
  sh: [
    ['compress.sh', `
      for file in *.log; do
        if [[ -s "$file" ]]; then
          gzip "$file"
          echo "compressed $file"
        fi
      done`],
    ['usage.sh', `
      #!/usr/bin/env bash
      set -euo pipefail

      if [ $# -lt 1 ]; then
        echo "usage: $0 <dir>" >&2
        exit 1
      fi`],
    ['csv.sh', `
      tail -n +2 users.csv |
      while IFS=, read -r name email; do
        printf '%-12s %s\\n' "$name" "$email"
      done`],
    ['backup.sh', `
      backup() {
        local src="$1"
        local dest="\${2:-/tmp/backups}"
        mkdir -p "$dest"
        tar -czf "$dest/$(date +%F).tar.gz" "$src"
      }`],
    ['service.sh', `
      case "$1" in
        start) systemctl start app ;;
        stop) systemctl stop app ;;
        *)
          echo "unknown command: $1"
          exit 2
          ;;
      esac`],
    ['authors.sh', `
      git log --since="1 week ago" --pretty=format:'%an' \\
        | sort \\
        | uniq -c \\
        | sort -rn \\
        | head -5`],
    ['wait_up.sh', `
      attempt=0
      until curl -fsS http://localhost:8080/health; do
        attempt=$((attempt + 1))
        if (( attempt >= 5 )); then
          echo "service never came up" >&2
          exit 1
        fi
        sleep 2
      done`],
    ['restart.sh', `
      services=(api worker web)
      for svc in "\${services[@]}"; do
        docker compose restart "$svc" &
      done
      wait
      echo "restarted \${#services[@]} services"`],
  ],
};

export const SNIPPETS = Object.fromEntries(
  Object.entries(raw).map(([lang, list]) => [lang, list.map(([title, code]) => ({ lang, title, code: dedent(code) }))]),
);
