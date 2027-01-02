// Of the LEAK finds of scanfuzz: is a run of 6+ letters and digits of the text visible in NEW and not in PREV?
import { V } from "./lib.ts"
const K = [1, 2, 3, 4].flatMap(i => JSON.parse(require("fs").readFileSync(import.meta.dir + `/a-sf${i}.json`, "utf8"))).filter((x: any) => x.q === "LEAK")
let real = 0; const uu = (i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0"), seen: Record<string, number> = {}
for (const x of K) { const P = new Set(x.passes), f = (ver: string) => { const v = V[ver], p = x.kind === "jsonl" ? v.jl.planJsonl(x.text, [], P, "nonce123") : v.scan.planRedaction(x.text, [], P), s = v.scan.sweepPlan(p.plan); return v.scan.finalText(s, v.scan.vaultEntries(s).slot.map(uu)).replace(/\[REDACTED-BY[^\]]*\]/g, "|") }, a = f("NEW"), b = f("PREV"); const runs = [...new Set((a.match(/[A-Za-z0-9]{6,}/g) ?? []) as string[])].filter(r => !b.includes(r)); if (runs.length) { real++; for (const r of runs) { const k = /^[a-z]+$/.test(r) ? r : "len" + r.length; seen[k] = (seen[k] ?? 0) + 1 } } }
console.log("LEAK finds", K.length, "with a run visible only in NEW", real, JSON.stringify(seen))
