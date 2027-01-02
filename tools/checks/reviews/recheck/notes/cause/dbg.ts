// The pass of core/credential-files.ts (secrets-shield-core#110) against an older version: OLD=<folder of the older version> bun tools/checks/0.6.0/credential-files.ts <mode>, about 45 seconds.
// rnd <seed>: random texts; lost and broken must be 0, and seen counts the texts where the pass hid something. files <folder>: every new hit as a shape. grep <folder>: the same over lines as grep -n prints them. cpu <folder>: CPU time of both.
import { readdirSync, readFileSync, statSync } from "node:fs"
const N = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/patterns.ts")) as any, O = (await import(process.env.OLD + "/core/patterns.ts")) as any
const [mode, arg] = process.argv.slice(2) as [string, string], end = Date.now() + 42000
const shape = (s: string) => s.trim().slice(0, 150).replace(/[a-z]{4,}/g, m => m[0] + "a".repeat(Math.min(3, m.length - 1))).replace(/\d/g, "9")
function* files(root: string): Generator<[string, string]> {
  const dirs = [root]
  while (dirs.length && Date.now() < end) {
    const d = dirs.splice(Math.floor(dirs.length / 2), 1)[0]!
    let list
    try { list = readdirSync(d, { withFileTypes: true }) } catch { continue }
    for (const x of list) {
      const p = d + "/" + x.name
      if (x.isSymbolicLink() || /^(\.git|\.env.*|\.ssh|\.aws|\.gnupg|\.docker|\.kube|target)$/.test(x.name)) continue
      if (x.isDirectory()) { dirs.push(p); continue }
      if (!/\.(ya?ml|json|toml|cfg|conf|ini|sh|ts|js|mjs|py|rb|go|rs|md|txt|npmrc|xml|java|c|h|log)$/.test(x.name)) continue
      try { if (statSync(p).size < 300000) yield [p, readFileSync(p, "utf8")] } catch {}
      if (Date.now() > end) return
    }
  }
}
const shown = new Map(); const show = (k: string, f: string, x: string, a: string, c: string, v: string, w: string) => { const m = (t: string) => t.replaceAll(Buffer.from("u:" + v).toString("base64"), "<B>").replaceAll(Buffer.from(v).toString("base64"), "<b>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR"); const n = shown.get(k) ?? []; n.push([f, m(x), m(a), m(c)]); shown.set(k, n) }
if (mode === "rnd") {
  let s = Number(arg) * 7919 + 17
  const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }, pick = <T,>(l: T[]) => l[r(l.length)]!
  const word = () => Array.from({ length: 5 + r(12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[r(38)]).join("") + "7Q", b = (t: string) => Buffer.from(t).toString("base64")
  const pw = ["pass", "word"].join("")
  let runs = 0, lost = 0, broken = 0, seen = 0; const lostAt: number[] = []
  while (Date.now() < end) {
    const v = word(), w = word()
    const P = [`h.io:5432:a:b:${v}`, `*:*:*:c:${v}`, `h:99:a:b:${v}`, `"auth": "${b("u:" + v)}"`, `_auth=${b("u:" + v)}`, `:_${pw}=${b(v)}`, `${pw}: |\n  ${v}`, `  ${pw}: >-\n    ${v}\n    ${w}`, `${pw}=${w}`, `"${pw}":"${v}"`, `https://u:${w}@h/`, `curl -u a:${v}`, `mysql -p${w}`, v, w, "\n", "\n", " ", ":", '"', "'", "{", "}", "\\", "\x1b[31m", "- ", ","]
    const t = Array.from({ length: 2 + r(9) }, () => pick(P)).join(""), j = JSON.stringify({ a: t, auth: b("u:" + v), n: [t] })
    if (runs + 4 <= Number(process.env.FROM ?? 0)) { runs += 4; continue }
    if (runs >= Number(process.env.TO ?? Infinity)) break
    for (const [f, x] of [["redact", t], ["redactText", t], ["redactText", j], ["redactJsonLine", j]] as const) {
      let a: string, c: string
      try { a = O[f](x).text } catch { a = "THROWN" }
      try { c = N[f](x).text } catch { c = "THROWN" }
      runs++
      if (a !== c) seen++
      if (a === "THROWN") continue
      if (c === "THROWN") { broken++; show("THROWS",f,x,a,c,v,w); continue }
      for (const q of [v, w, b("u:" + v)]) if (c.split(q).length > a.split(q).length) { lost++; lostAt.push(runs); show("LOST",f,x,a,c,v,w) }
      if (x === j) { let ok = true; try { JSON.parse(a) } catch { ok = false } if (ok) try { JSON.parse(c) } catch { broken++; show("BROKEN",f,x,a,c,v,w) } }
    }
  }
  console.log(JSON.stringify({ runs, seen, lost, broken, lostAt }))
} else if (mode === "cpu") {
  const T = [...files(arg)].slice(0, 1500).map(x => x[1]), time = (f: (t: string) => unknown) => { const a = process.cpuUsage(); for (const t of T) f(t); return process.cpuUsage(a).user / 1000 }
  const best = [Infinity, Infinity]
  for (let i = 0; i < 4; i++) { best[0] = Math.min(best[0]!, time(O.redact)); best[1] = Math.min(best[1]!, time(N.redact)) }
  console.log(JSON.stringify({ texts: T.length, chars: T.reduce((n, t) => n + t.length, 0), oldMs: Math.round(best[0]!), newMs: Math.round(best[1]!), ratio: Number((best[1]! / best[0]!).toFixed(3)) }))
} else {
  let n = 0, hit = 0
  for (const [p, t0] of files(arg)) {
    n++
    const t = mode === "grep" ? t0.split("\n").map((l, i) => `${p.split("/").pop()}:${i + 1}:${l}`).join("\n") : t0
    const a = O.redact(t).text, c = N.redact(t).text
    if (a === c) continue
    hit++
    const A = a.split("\n"), C = c.split("\n"), i = C.findIndex((l: string, k: number) => l !== A[k])
    console.log("  ", p.split("/").slice(-3).join("/"), "|", shape(A[i - 1] ?? ""), "|", shape(A[i] ?? ""))
  }
  console.log(JSON.stringify({ mode, root: arg.split("/").slice(-2).join("/"), files: n, hit }))
}
for (const [k, l] of shown) for (const e of l.sort((a: string[], b: string[]) => a[1]!.length - b[1]!.length).slice(0, 2)) console.log("\n==", k, l.length, e[0], "\nIN ", e[1], "\nOLD", e[2], "\nNEW", e[3])
