// bun sfview.ts <kind of find> <max> <files...>
import { V, shown } from "./lib.ts"
const [q, max, ...fs] = process.argv.slice(2)
const sh = (t: string) => t.replace(/\[JANITOR-REDACTED:[a-z-]*\]/g, "<M>").replace(/\[REDACTED-BY[^\]]*\]/g, "<S>").replaceAll("passw\x6frd", "pw_").replaceAll("t\x6fken", "tk_").replaceAll("T\x6fken", "Tk_").replaceAll("C\x6fokie", "Ck_").replaceAll("secr\x65t", "sc_").replaceAll("sshp\x61ss", "sshp_").replaceAll("curl", "cu_").replaceAll("Bear\x65r", "Be_").replaceAll("API_K\x45Y", "AK_").replaceAll(":\/\/", ":_/_").replaceAll("PRIVATE K\x45Y", "PK_").replace(/[A-Za-z0-9]{7,}/g, m => m.slice(0, 2) + "~" + m.length + "~" + m.slice(-1))
const uu = (i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")
const K = fs.flatMap(f => JSON.parse(require("fs").readFileSync(f, "utf8"))).filter((x: any) => x.q === q).sort((a: any, b: any) => a.text.length - b.text.length)
console.log(q, K.length)
for (const x of K.slice(0, Number(max))) {
  console.log("--", x.kind, x.passes.join("+"), x.s ? "S=" + sh(JSON.stringify(x.s)) : "", "\n in  ", sh(JSON.stringify(x.text)))
  for (const k of ["NEW", "BEFORE", "PREV", "V040"]) { const v = V[k], P = new Set(x.passes); const p = x.kind === "jsonl" ? v.jl.planJsonl(x.text, [], P, "nonce123") : v.scan.planRedaction(x.text, [], P); const c = x.kind === "jsonl" ? v.jl.jsonlHits(x.text, [], P).hits : v.scan.markerFreeHits(x.text, [], P); let o = "plan null " + JSON.stringify(p.stats?.causes ?? ""); if (p.plan) { const s = v.scan.sweepPlan(p.plan), { slot } = v.scan.vaultEntries(s), f = v.scan.finalText(s, slot.map(uu)); o = sh(JSON.stringify(f)) + " residual " + JSON.stringify(x.kind === "jsonl" ? v.jl.jsonlHits(f, [], P).hits : v.scan.residualHits(f, [], P)) + (x.s ? " shown=" + shown(x.s, f) + "/" + x.s.length : "") } console.log(" " + k.padEnd(6), "plan", JSON.stringify(p.hits), "count", JSON.stringify(c), o) }
}
