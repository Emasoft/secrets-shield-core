// inputs aimed at the changes of cad8a880. NEW against V040 and OLD: secrets shown, words lost, words or characters moved, documents broken, throws. usage: bun aim.ts <seed> <secs>
import { FNS, run, seed, rnd, pick, word, flat, isDoc, grams, count, mask, VS } from "./lib.ts"
const [sd, secs] = process.argv.slice(2) as string[]; seed(Number(sd))
const J = JSON.stringify, B = "\\", E = "\x1b", PW = "pass" + "word", TK = "to" + "ken", M = "[JANITOR-" + "REDACTED:assignment]", M2 = "[JANITOR-" + "REDACTED:jwt]"
const SAFE = ["zebra", "harbor", "lantern", "meadow", "copper", "violet", "anchor", "walnut", "pepper", "marble"]
const FS = ["redact", "redactText", "redactJsonLine", "redactDeep", "redactBlocks"], REF = ["V040", "OLD"]
type C = { m: [string, string][]; lines: number; sec: string[]; arr: boolean }
const make = (): C => { const a = word(8 + rnd(6)), b = word(9 + rnd(6)), c = a + pick([":", "&", "-", ".", "@", "/", "\"", "'", B, "!", "=", "\n", "\t", "%"]) + b, sec = [a, b], V = [a, b, c, c]
  const num = pick([String(4e13 + rnd(1e9)) + String(1000 + rnd(8999)), "-0." + (1e9 + rnd(1e9)) + "77", "1.2345" + (1e6 + rnd(1e6)) + "e10", String(1e9 + rnd(1e9))])
  const cd = () => pick([E + "[0m", E + "[1;31m", E + "[K", E + "(B", B + "e[0m", "^[[0m"])
  const nm = () => pick(["API_KEY=", PW + "=", TK + ": ", "DB_PASSWORD=", "--" + PW + " ", ""]), q = () => pick(["", "", "\"", "'"])
  const s = () => " " + pick(SAFE) + " "
  const fr = (): string => { const v = pick(V), k = q(); return pick([() => nm() + k + v + k, () => "curl -u " + pick(["me", M, "svc-" + M, a, "x" + M + "y" + M2, "o'b"]) + ":" + v + " h", () => "sshpass -p " + k + nm() + v + k, () => `machine h login u ${PW} ${v}`, () => `https://h/?${TK}=${v}&x=1`, () => "see " + v, () => "see " + v, () => cd() + v + cd(), () => { const i = 1 + rnd(v.length - 1); return "API_KEY=" + v.slice(0, i) + cd() + v.slice(i) }, () => `"${M}"`, () => M, () => M + pick([a, ",", "\"", ":"]), () => `"${PW}": "${v}"`, () => num, () => `"${num}"`, () => "\n" + nm() + v, () => J({ [PW]: v, n: 1 }), () => J({ [PW]: 0, k: v }).replace(":0", ":" + num), () => "C:" + B + "new" + B + v])() }
  const str = () => { let t = pick(["", s()]); for (let i = 0, n = 1 + rnd(3); i < n; i++) t += fr() + pick([s, s, () => "\n", () => "; ", () => ""])(); return t }
  const mem = (): [string, string] => { const r = rnd(10); if (r < 2) return [pick([PW, TK, "api_key", "n", "count"]), num]; if (r === 2) return [pick([PW, TK]), `[${num},${num.replace("7", "3")}]`]; if (r === 3) return [pick([PW, TK]), J(pick([`${a}&${TK}=${b}`, `${TK}=${b}`, "x" + nm() + a, c]))]; if (r === 4) return ["d", J(J({ [PW]: 7, k: str() }).replace(":7", ":" + num))]; if (r === 5) return [pick(["t", PW]), pick(["true", "null", "12", "{}", "[]"])]; return [pick(["a", "b", "log", PW, "x y", "cmd="]), J(str())] }
  return { m: Array.from({ length: 1 + rnd(5) }, mem), lines: rnd(3), sec, arr: rnd(4) === 0 } }
const line = (m: [string, string][], arr: boolean) => arr ? "[" + m.map(([k, v]) => v.startsWith("\"") ? v : `${J(k + "=")},${v}`).join(",") + "]" : "{" + m.map(([k, v]) => J(k) + ":" + v).join(",") + "}"
const build = (c: C) => c.lines === 0 || c.m.length < 2 ? line(c.m, c.arr) : c.m.map((e, i) => i === 1 && c.lines === 2 ? "plain " + c.m[0]![1].slice(0, 60).replaceAll("\n", " ") + " zebra" : line([e], c.arr)).join("\n")
const un = (t: string) => t.replace(/"?\[JANITOR-REDACTED:[a-z-]+\]"?/g, "")
const sub = (a: string, b: string) => { let i = 0; for (const ch of b) if (ch === a[i]) i++; return i >= a.length }
const strs = (t: string): string[] | undefined => { try { const o: string[] = []; const w = (x: any) => { if (typeof x === "string") o.push(x); else if (typeof x === "number") o.push(String(x)); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { o.push(k); w(v) } }; for (const l of t.split("\n")) w(JSON.parse(l)); return o } catch { return undefined } }
const sh = (t: string, s: string) => { const f = flat(t); return Math.max(grams(t, s), grams(f, s)) }
const judge = (c: C, fs = FS): string[] => { const t = build(c), out: string[] = []; for (const f of fs) { let N = run("NEW", f, t); const pl = process.env.PLANT; if (N && pl === "lost") N = N.replace("zebra", ""); if (N && pl === "moved") N = N.replace(/( [a-z]+)( .{1,9})/, "$2$1"); if (N && pl === "broken") N = N.replace(/\}$/, ""); if (N && pl === "inner") N = N.replace(/\\"/, "\""); if (N === undefined) { if (REF.some(r => run(r, f, t) !== undefined)) out.push(f + ":throws:"); continue }
  for (const r of REF) { const x = run(r, f, t); if (x === undefined || x === N) continue
    if (c.sec.some(s => sh(N, s) >= sh(x, s) + 2)) out.push(`${f}:leak:${r}`)
    if (SAFE.some(s => count(N, s) < count(x, s))) out.push(`${f}:lost:${r}`)
    const T = t.split("\n"), X = x.split("\n"), Y = N.split("\n"); if (!/Deep|Blocks/.test(f) && T.some((l, i) => isDoc(l) && isDoc(X[i] ?? "") && !isDoc(Y[i] ?? ""))) out.push(`${f}:broken:${r}`)
    if (!/Blocks/.test(f)) { const [st, sx, sn] = [strs(t), strs(x), strs(N)]; if (st && sx && sn && sx.length === st.length) { if (sn.length !== st.length) out.push(`${f}:values:${r}`); else for (let i = 0; i < st.length; i++) { const good = (u: string) => sub(un(u), st[i]!) || isDoc(st[i]!); if (!good(sn[i]!) && good(sx[i]!)) { out.push(`${f}:moved:${r}`); break } }
      if (st.some((s, i) => isDoc(s) && isDoc(sx[i]!) && !isDoc(sn[i] ?? ""))) out.push(`${f}:inner:${r}`) } } }
  const n2 = f === "redactDeep" || f === "redactBlocks" ? N : run("NEW", f, N); if (n2 !== N) { const o = run("OLD", f, t); if (o !== undefined && run("OLD", f, o) === o) out.push(f + ":second:OLD") } } return out }
for (const r of REF) for (const f of FS) { const s = word(12), t = J([`API_KEY=${s}`]), o = run(r, f, t)!; if (!(sh(t, s) >= sh(o, s) + 2)) throw new Error("plant " + r + f) }
const shrink = (c: C, k: string): C => { const f = [k.split(":")[0]!], bad = (d: C) => d.m.length > 0 && judge(d, f).includes(k); let cur = c; const stop = Date.now() + 4000
  for (let ok = true; ok && Date.now() < stop;) { ok = false; const cand: C[] = []; if (cur.m.length > 1) cur.m.forEach((_, i) => cand.push({ ...cur, m: cur.m.filter((_, j) => j !== i) })); if (cur.arr) cand.push({ ...cur, arr: false }); if (cur.lines) cand.push({ ...cur, lines: 0 })
    cur.m.forEach(([k2, v], i) => { if (!v.startsWith("\"")) return; const s = JSON.parse(v) as string; for (let n = s.length >> 1; n; n >>= 1) for (let p = 0; p + n <= s.length; p += n) if (!cur.sec.some(z => { const at = s.indexOf(z); return at >= 0 && p < at + z.length && p + n > at && !(p <= at && p + n >= at + z.length) })) cand.push({ ...cur, m: cur.m.map((e, j) => j === i ? [k2, J(s.slice(0, p) + s.slice(p + n))] : e) }) })
    for (const d of cand) { if (Date.now() > stop) break; if (bad(d)) { cur = d; ok = true; break } } } return cur }
let n = 0; const st: Record<string, number> = {}, seen: Record<string, number> = {}, end = Date.now() + Number(secs) * 1000
while (Date.now() < end) { n++; const c = make(), done = new Set<string>(); for (const k of judge(c)) { st[k] = (st[k] ?? 0) + 1; const q = k.split(":").slice(1).join(":"); if (done.has(q) || (seen[q] = (seen[q] ?? 0) + 1) > 14) continue; done.add(q); const m = shrink(c, k), t = build(m), nm = Object.fromEntries(m.sec.map((s, i) => ["v" + i, s])), f = k.split(":")[0]!; console.log("== " + k + "\n  in   " + mask(t, nm)); for (const v of VS) if (v !== "RC8") console.log("  " + v.padEnd(5), mask(run(v, f, t) ?? "THROWS", nm)) } }
console.log("aim seed", sd, "texts", n, J(st))
