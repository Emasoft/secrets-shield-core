// The rounds of redactFile in scan/worker.ts (without vault, home and files), for all versions: what the worker would do with a text.
// bun worksim.ts <seed> <seconds> <out>
import { V, rng, rand, shown, isDoc, w, PW, TK, cnt } from "./lib.ts"
import { gen } from "../r14b/gen.ts"
const uu = (i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")
export type W = { out: string; final?: string; residual: number; rounds: number; first: number }
export const work = (ver: string, kind: string, text: string, P: Set<string>): W => {
  const S = V[ver].scan, L = V[ver].jl, val = new Map<string, string>(), id = new Map<string, string>(); let k = 0
  const plan = (t: string) => kind === "jsonl" ? L.planJsonl(t, [], P, "nonce" + k) : S.planRedaction(t, [], P)
  const p0 = plan(text), first = cnt(p0.hits); if (first === 0) return { out: "clean", residual: 0, rounds: 0, first }
  if (!p0.plan) return { out: "skip", residual: 0, rounds: 0, first }
  let cur = text, round = p0.plan, rounds = 0, final = text, residual = 0
  for (;;) {
    rounds++; const s = S.sweepPlan(round), { entries, slot } = S.vaultEntries(s)
    const ids = entries.map((e: any) => { let u = id.get(e.value); if (!u) { u = uu(k++); id.set(e.value, u); val.set(u, e.value) } return u }), us = slot.map((i: number) => ids[i])
    final = S.finalText(s, us)
    if (!S.restoreCheck(s, final, us, (u: string) => val.get(u) ?? null, cur)) return { out: "skip-restore", residual, rounds, first }
    if (kind === "jsonl" && L.brokenLines(cur, S.finalTextAligned(s, us)) !== 0) return { out: "skip-broken", residual, rounds, first }
    let next: any
    if (kind === "jsonl") { const p = plan(final); residual = cnt(p.hits); if (!residual) break; next = p.plan } else { residual = cnt(S.residualHits(final, [], P)); if (!residual) break; next = S.planRedaction(final, [], P).plan }
    if (rounds === 3) break
    if (!next) return { out: "skip-later", residual, rounds, first }
    cur = final; round = next
  }
  return id.size === 0 ? { out: "skip-nothing", residual, rounds, first } : { out: residual ? "written-residual" : "written", final, residual, rounds, first }
}
if (import.meta.main) {
  const seed = Number(process.argv[2]), g = rng(seed), end = Date.now() + Number(process.argv[3]) * 1000
  const stats: Record<string, number> = {}, kept: any[] = []; const add = (k: string, x?: any) => { stats[k] = (stats[k] ?? 0) + 1; if (x) kept.push({ q: k, ...x }) }
  const card = () => w("4111", "1111", "1111", "1111"), big = () => String(1e8 + g.int(9e8)), J = JSON.stringify, sec = () => rand(g, 12) + "7"
  const s = (): any => g.pick([() => PW + "=", () => "Cookie: session=", () => "curl -u", () => "mysql -p", () => "x", () => "a b", () => "API_KEY=" + sec(), () => PW + "=" + sec(), () => w("gh", "p_") + rand(g, 36), () => "export " + TK + "=\"", () => TK + ":", () => sec(), () => card()])()
  const it = (d: number): string => g.r() < 0.4 ? J(s()) : g.r() < 0.45 ? g.pick([card(), big(), "7", "true", "null", "[]", "{}"]) : d > 0 ? J(doc(d - 1)) : "1"
  const doc = (d: number): string => g.chance(0.5) ? "[" + Array.from({ length: 1 + g.int(4) }, () => it(d)).join(",") + "]" : "{" + Array.from({ length: 1 + g.int(3) }, () => J(g.chance(0.4) ? s() : g.pick(["a", "b", PW, TK, "Cookie", "body"])) + ":" + it(d)).join(",") + "}"
  let n = 0
  while (Date.now() < end) {
    n++; const kind = g.chance(0.5) ? "jsonl" : "text", P = new Set(["secrets", "cards"])
    const text = Array.from({ length: 1 + g.int(3) }, () => g.chance(0.1) ? gen(g).text : doc(g.int(5))).join("\n") + "\n"
    const a = work("NEW", kind, text, P), b = work("PREV", kind, text, P), c = work("V040", kind, text, P)
    const x = { text, kind, passes: ["secrets", "cards"] }
    add(kind + ":NEW " + a.out); add(kind + ":PREV " + b.out); add(kind + ":V040 " + c.out)
    const good = (r: W) => r.out === "written" || r.out === "clean"
    if (a.out.startsWith("skip") && b.out.startsWith("written")) add("NEW-skips:" + kind + ":" + a.out + ":PREV-writes", x)
    if (a.out.startsWith("skip") && c.out.startsWith("written")) add("NEW-skips:" + kind + ":" + a.out + ":V040-writes", x)
    if (a.out === "written-residual" && b.out === "written") add("NEW-residual:" + kind + ":PREV-clean", x)
    if (a.out.startsWith("written") && b.out.startsWith("skip")) add("NEW-writes:PREV-skips:" + kind)
  }
  await Bun.write(process.argv[4]!, J(kept)); console.log("worksim seed", seed, "texts", n, J(stats, null, 1))
  const sh = (t: string) => t.replace(/\[JANITOR-REDACTED:[a-z-]*\]/g, "<M>").replace(/\[REDACTED-BY[^\]]*\]/g, "<S>").replaceAll("passw\x6frd", "pw_").replaceAll("t\x6fken", "tk_").replaceAll("Cookie", "Ck_").replaceAll("curl", "cu_").replaceAll("API_K\x45Y", "AK_").replace(/[A-Za-z0-9]{9,}/g, m => m.slice(0, 2) + "~" + m.length)
  const by: Record<string, any[]> = {}; for (const k of kept) (by[k.q] ??= []).push(k)
  for (const [q, l] of Object.entries(by)) { console.log("##", q, l.length); for (const x of l.sort((a, b) => a.text.length - b.text.length).slice(0, 3)) { console.log("  ", sh(J(x.text))); for (const v of ["NEW", "PREV", "V040"]) { const r = work(v, x.kind, x.text, new Set(x.passes)); console.log("     ", v, r.out, "rounds", r.rounds, "residual", r.residual, r.final ? sh(J(r.final)) : "") } } }
}
