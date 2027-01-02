// bun scanfuzz.ts <seed> <seconds> <out>: planRedaction and planJsonl of NEW against PREV (and V040 for finds): null plans, restore, leaks, hits of count and plan, wrong stretches, round 2
import { V, rng, rand, shown, isDoc, w, PW, TK, cnt } from "./lib.ts"
import { gen } from "../r14b/gen.ts"
const seed = Number(process.argv[2]), g = rng(seed), end = Date.now() + Number(process.argv[3]) * 1000
const uu = (i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")
const stats: Record<string, number> = {}, kept: any[] = []; const add = (k: string, x?: any) => { stats[k] = (stats[k] ?? 0) + 1; if (x && kept.filter(e => e.q === k).length < 200) kept.push({ q: k, ...x }) }
const S = (h: any) => JSON.stringify(Object.entries(h).sort())
type R = { hits: string; count: string; f?: string; ok?: boolean; vals?: string[]; causes?: any; residual?: number }
const go = (v: any, kind: string, t: string, passes: Set<string>): R => {
  const p = kind === "jsonl" ? v.jl.planJsonl(t, [], passes, "nonce123") : v.scan.planRedaction(t, [], passes)
  const c = kind === "jsonl" ? v.jl.jsonlHits(t, [], passes).hits : v.scan.markerFreeHits(t, [], passes)
  const r: R = { hits: S(p.hits), count: S(c), causes: p.stats?.causes }
  if (!p.plan) return r
  const s = v.scan.sweepPlan(p.plan), { entries, slot } = v.scan.vaultEntries(s), ids = slot.map(uu), f = v.scan.finalText(s, ids)
  const residual = cnt(kind === "jsonl" ? v.jl.jsonlHits(f, [], passes).hits : v.scan.residualHits(f, [], passes))
  return { ...r, f, vals: s.stretches.map((x: any) => x.value), residual, ok: v.scan.restoreCheck(s, f, ids, (u: string) => entries[Number(u.slice(-12))]?.value ?? null, t) }
}
{ // plants: a text that hides nothing in one version is reported
  const p = rand(g, 12) + "4", t = "API_" + "KEY=" + p, all = new Set(["secrets"])
  for (const k of ["PREV", "V040"]) if (shown(p, go(V[k], "text", t, all).f!) > 5 || shown(p, t) !== p.length) throw new Error("plant " + k)
}
const card = () => w("4111", "1111", "1111", "1111"), big = () => String(1e8 + g.int(9e8))
const nest = (t: string, d: number): string => d ? nest(JSON.stringify(g.chance(0.5) ? { body: t, [g.pick(["a", PW, "n"])]: g.pick([1, "x", "password=" + rand(g, 11) + "7"]) } : [t, g.pick([1, "x"])]), d - 1) : t
const M = () => g.pick(["[JANITOR-" + "REDACTED:assignment]", `[REDACTED-BY-SECRETS-SHIELD:assignment:${uu(77)}]`])
const small = (): string => {
  const it = () => g.pick([card, card, () => JSON.stringify(card()), () => JSON.stringify(w("gh", "p_") + rand(g, 36)), () => JSON.stringify(PW + "=" + rand(g, 12) + "7"), () => JSON.stringify(PW + "="), () => JSON.stringify(w("Coo", "kie: session=")), big, () => "true", () => "7", () => JSON.stringify("https://u:" + rand(g, 5) + "," + rand(g, 6) + "@h.io"), () => JSON.stringify(w("-----BEGIN RSA PRIV", "ATE KEY-----") + (g.chance(0.6) ? "\nProc-Type: 4,ENCRYPTED\n" + rand(g, 30) + "\n" + w("-----END RSA PRIV", "ATE KEY-----") : "")), () => JSON.stringify("a@b.io"), () => JSON.stringify(rand(g, 3)), () => JSON.stringify(M()), () => JSON.stringify("x " + M() + " " + PW + "=" + rand(g, 11) + "3"), () => "[" + card() + "," + card() + "]", () => JSON.stringify(nest(`["${PW}=",${big()},"y"]`, g.int(4))), () => JSON.stringify(nest(`{"card":${card()}}`, g.int(4))), () => JSON.stringify("curl -u"), () => JSON.stringify("mysql -p")])()
  const sep = g.pick([",", ", ", ",\n  "]), m = () => JSON.stringify(g.pick([PW, "card", "a", "Cookie", TK, PW + "=", "export " + TK + "=\""])) + ":" + it()
  return g.chance(0.55) ? "[" + Array.from({ length: 1 + g.int(5) }, it).join(sep) + "]" : "{" + Array.from({ length: 1 + g.int(4) }, m).join(sep) + "}"
}
const signs = (s: string) => /"\s*[,:\]}]|[,:\[{]\s*"/.test(s)
let n = 0
while (Date.now() < end) {
  n++
  let secrets: string[] = [], text: string
  const k = g.r()
  if (k < 0.3) ({ text, secrets } = gen(g))
  else if (k < 0.65) text = (g.chance(0.2) ? "x\n" : "") + nest(small(), g.int(5)) + (g.chance(0.3) ? "\n" : "")
  else text = Array.from({ length: 1 + g.int(5) }, () => { if (g.chance(0.15)) return gen(g).text; const s = small(); return nest(isDoc(s) ? JSON.stringify(JSON.parse(s)) : s, g.int(5)) }).join("\n") + "\n"
  if (g.chance(0.12)) text = V.PREV.core.redact(text.slice(0, text.length >> 1)).text + text.slice(text.length >> 1)
  const kind = g.chance(0.5) ? "jsonl" : "text", passes = new Set(g.pick([["secrets", "cards"], ["secrets", "cards", "email"], ["secrets"], ["cards"]]))
  add("runs:" + kind)
  const x = { text, secrets, kind, passes: [...passes] }
  let a: R; try { a = go(V.NEW, kind, text, passes) } catch (e) { add("throw", { ...x, e: String(e).slice(0, 90) }); continue }
  const b = go(V.PREV, kind, text, passes)
  if (a.f === undefined) { add("null:" + kind + (b.f !== undefined ? ":PREV-OK" : ":both"), b.f !== undefined ? x : undefined); if (a.hits !== a.count && b.hits === b.count) add("null:hits-differ:prev-not", x); continue }
  if (b.f === undefined) add("plan-new:" + kind)
  if (!a.ok) add("RESTORE", x)
  if (a.hits !== a.count) add("hits-differ:" + kind + (b.hits === b.count ? ":prev-not" : ":prev-too"), b.hits === b.count ? x : undefined)
  if (a.count !== b.count) add("count-other-than-prev:" + kind, x)
  if (b.f !== undefined) {
    if (a.vals!.filter(signs).length > b.vals!.filter(signs).length) add("signs", x)
    const sec = [...new Set([...secrets, ...b.vals!])]
    for (const s of sec) { const y = shown(s, a.f); if (y >= 6 && y >= shown(s, b.f) + 4) { add("LEAK", { ...x, s }); break } }
    if (a.residual! > b.residual!) add("residual-more:" + kind, x)
    if (a.f !== b.f) add("final-other")
    if (isDoc(b.f) && !isDoc(a.f)) add("final-doc-broken:prev-doc", x)
  }
  if (g.chance(0.4)) { const r = go(V.NEW, kind, a.f, passes), q = b.f === undefined ? undefined : go(V.PREV, kind, b.f, passes); if (r.f === undefined) add("round2-null" + (q?.f !== undefined ? ":PREV-OK" : ""), x); else { if (!r.ok) add("round2-RESTORE", x); if (r.f !== a.f) add("round2-changes" + (q?.f === b.f ? ":prev-stable" : ""), q?.f === b.f ? x : undefined) } }
}
await Bun.write(process.argv[4]!, JSON.stringify(kept))
console.log("scanfuzz seed", seed, "texts", n, JSON.stringify(stats, null, 1))
