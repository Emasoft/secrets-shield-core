// Issue 38: how often a rest stands behind the mark of an unquoted value in real files, and what it looks like. Values are never printed: letters become a, digits 9.
// usage: bun count.ts <core root> <seconds> <folder...>; read-only, files up to 8 MB
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
const [root, secs, ...dirs] = process.argv.slice(2) as string[]
const { redact } = await import(root + "/core/patterns.ts") as any
const SKIP = /^(?:node_modules|\.git|target|dist|build|\.venv|venv|Library|DerivedData|\.cache|smart-worker|release-0\.[56]\.0|worktrees)$/
const TEXT = /\.(?:md|txt|log|jsonl?|ya?ml|toml|sh|zsh|py|[cm]?[jt]sx?|rs|go|rb|env|ini|conf|html?|csv|swift)$/
const NAME = /(?:pass|secret|token|key|cred|auth|pwd)[A-Za-z0-9_.-]*[=:]/i
const MARKED = /\[JANITOR-REDACTED:assignment\]([&|<>#\\])([A-Za-z0-9][^\s"'`]*)/g
const until = Date.now() + Number(secs) * 1000
const shape = (s: string) => s.replace(/[A-Za-z]+/g, "a").replace(/\d+/g, "9").slice(0, 24)
const st = { files: 0, bytes: 0, lines: 0, hits: 0 }, by = new Map<string, { n: number; files: Set<string> }>()
const add = (k: string, f: string) => { const e = by.get(k) ?? { n: 0, files: new Set() }; e.n++; e.files.add(f); by.set(k, e) }
const read = (file: string) => {
  let text: string; try { if (statSync(file).size > 8e6) return; text = readFileSync(file, "utf8") } catch { return }
  st.files++; st.bytes += text.length
  for (const line of text.split("\n")) {
    if (line.length > 20000 || !NAME.test(line) || !/[&|<>#\\]/.test(line)) continue
    st.lines++; const out = redact(line).text as string
    for (const m of out.matchAll(MARKED)) { st.hits++; const rest = m[2]!, sign = m[1]!
      const kind = /^[A-Za-z_][\w.-]*=/.test(rest) ? "name=value" : sign === "\\" && /^(?:[nrtbf0"]|u[0-9a-f]{4}|x[0-9a-f]{2})/i.test(rest) ? "written escape" : /^[a-z]+;/.test(rest) && sign === "&" ? "entity" : sign === "<" && /^[a-z]+\b/i.test(rest) ? "tag or redirection" : rest.length >= 6 && /\d/.test(rest) && /[a-z]/i.test(rest) ? "could be a rest" : "word or short"
      if (sign === '<' && kind === 'could be a rest') console.log('OPEN', file.split('/').slice(5).join('/').slice(0,110), '|', out.slice(Math.max(0, m.index! - 40), m.index! + 90).replace(/[A-Za-z0-9]{7,}/g, z => z.slice(0,3) + '~' + z.length))
      add(`${sign} ${kind} | ${shape(rest)}`, file) }
  }
}
const walk = (dir: string) => { if (Date.now() > until) return; let l; try { l = readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const e of l) { if (Date.now() > until) return; if (e.isDirectory()) { if (!SKIP.test(e.name)) walk(join(dir, e.name)) } else if (e.isFile() && TEXT.test(e.name) && !/^\.env/.test(e.name)) read(join(dir, e.name)) } }
for (const d of dirs) walk(d)
console.log(JSON.stringify(st), Date.now() > until ? "TIME LIMIT" : "all read")
const kinds = new Map<string, number>(); for (const [k, e] of by) { const q = k.split(" | ")[0]!; kinds.set(q, (kinds.get(q) ?? 0) + e.n) }
for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1])) console.log(n, k)
console.log("shapes that could be a rest:"); for (const [k, e] of [...by].filter(([k]) => /could be|word or/.test(k)).sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(e.n, "in", e.files.size, "files", k)
