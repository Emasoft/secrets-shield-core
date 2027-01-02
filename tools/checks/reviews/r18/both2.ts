// hideBoth and newSpans called directly on two redactions made by hiding whole tokens. usage: bun both.ts <seed> <secs> [plant]
import { seed, rnd, pick, word, isDoc } from "./lib.ts"
const O: any = await import(import.meta.dir + "/x/old/core/patterns.ts"), N: any = await import(import.meta.dir + "/x/new/core/patterns.ts"); const [sd, secs, plant] = process.argv.slice(2) as string[]; seed(Number(sd))
const Mk = (k = "assignment") => "[JANITOR-" + "REDACTED:" + k + "]"
const st: Record<string, number> = {}, ex: Record<string, number> = {}; const add = (k: string, s?: () => string) => { st[k] = (st[k] ?? 0) + 1; if (s && (ex[k] = (ex[k] ?? 0) + 1) <= 3) console.log(k, s()) }
const end = Date.now() + Number(secs) * 1000
while (Date.now() < end) {
  // tokens: numbers, strings, old marks; as one JSON list
  const n = 2 + rnd(7), toks = Array.from({ length: n }, (_, i) => { const r = rnd(10); return r < 4 ? { k: "n", t: String(1e9 + rnd(1e9)) } : r < 9 ? { k: "s", t: pick(["", "x "]) + word(8) + pick(["", " " + word(6), "\\\\e[m", ","]) } : { k: "m", t: Mk("jwt") } })
  const isNum = (i: number) => toks[i]!.k === "n"
  const render = (hid: Set<number>) => "[" + toks.map((e, i) => hid.has(i) ? `"${Mk()}"` : isNum(i) ? e.t : `"${e.t}"`).join(pick2) + "]"; const pick2 = pick([",", ", "])
  const A = new Set<number>(), B = new Set<number>(); toks.forEach((e, i) => { if (e.k === "m") return; if (rnd(3) === 0) A.add(i); if (rnd(3) === 0 && (rnd(4) === 0 || !isNum(i))) B.add(i) })
  const t = render(new Set()), a = render(A), b = render(B)
  for (const [nm, M] of [["OLD", O], ["NEW", N]] as const) { let r: string; try { r = M.xHideBoth(t, a, b, {}) } catch (e) { add(nm + ":throws", () => String(e)); continue } if (plant && nm === "NEW") r = b
    add(nm + ":runs"); const shown = toks.some((e, i) => A.has(i) && r.includes(e.t)); if (shown) add(nm + ":shows what the first hid", () => [t, a, b, r].join("\n  "))
    if (toks.some((e, i) => B.has(i) && r.includes(e.t))) add(nm + ":shows what the second hid" + ([...B].some(isNum) ? " (second hid a number)" : ""), nm === "NEW" ? () => [t, a, b, r].join("\n  ") : undefined)
    if (toks.some((e, i) => !A.has(i) && !B.has(i) && !r.includes(e.t))) add(nm + ":loses a token", nm === "NEW" ? () => [t, a, b, r].join("\n  ") : undefined)
    if (isDoc(t) && isDoc(a) && !isDoc(r)) add(nm + ":JSON broken by joining" + (t.includes(",\"") && /,"[,\]]/.test(t) ? " (a string ends in a comma)" : " (no comma in a string)"));
    const order = toks.map(e => r.indexOf(e.t)).filter((p, i) => p >= 0 && toks[i]!.k !== "m"); if (order.some((p, i) => i > 0 && p < order[i - 1]!)) add(nm + ":moved")
    // newSpans: replacing each stretch by its marks gives a again; the stretches hold what a hides and nothing else
    let s: any[]; try { s = M.xNewSpans(t, a) } catch { add(nm + ":spans throws"); continue } let back = "", at = 0; for (const e of s) { back += t.slice(at, e.start) + e.marks.join(""); at = e.end } back += t.slice(at); if (back !== a) add(nm + ":spans do not give the result", () => t + "\n  " + a + "\n  " + back)
    const held = s.map(e => t.slice(e.start, e.end)).join("|"); if (toks.some((e, i) => e.k !== "m" && !A.has(i) && held.includes(e.t))) add(nm + ":spans hold a token that shows", nm === "NEW" ? () => t + "\n  " + a + "\n  " + J(s) : undefined) } }
function J(x: unknown) { return JSON.stringify(x) }
console.log("both seed", sd, J(st))
