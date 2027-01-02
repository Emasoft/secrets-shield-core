// bun scan.ts <seed> <seconds> <out>: planRedaction / finalText / restoreCheck, NEW against PREV.
import { V, rng, rand, shown, isDoc, w } from "./lib.ts"
import { gen } from "./gen.ts"
const g = rng(Number(process.argv[2])), end = Date.now() + Number(process.argv[3]) * 1000
const passes = new Set(["secrets", "cards", "email"])
const stats: Record<string, number> = {}, found: any[] = []
const add = (k: string, x?: any) => { stats[k] = (stats[k] ?? 0) + 1; if (x) found.push({ q: k, ...x }) }
const uu = (i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")
const go = (v: any, t: string) => { const { hits, plan } = v.scan.planRedaction(t, [], passes); if (!plan) return { hits, plan }; const s = v.scan.sweepPlan(plan); const { entries, slot } = v.scan.vaultEntries(s); const ids = slot.map(uu); const f = v.scan.finalText(s, ids); const ok = v.scan.restoreCheck(s, f, ids, (u: string) => entries[Number(u.slice(-12))]?.value ?? null, t); return { hits, plan: s, f, ok } }
const signs = (s: string) => /"\s*[,:\]}]|[,:\[{]\s*"/.test(s)
let n = 0
while (Date.now() < end) {
  n++
  let c: any = gen(g)
  const k = g.r()
  if (k < 0.4) { // card documents
    const cd = () => w("4111", "1111", "1111", "1111"), big = () => String(1e8 + g.int(9e8))
    const it = () => g.pick([cd, cd, () => JSON.stringify(cd()), () => JSON.stringify(w("gh", "p_") + rand(g, 36)), () => JSON.stringify("password=" + rand(g, 12) + "7"), () => JSON.stringify("password="), big, () => "true", () => JSON.stringify("https://u:" + rand(g, 5) + "," + rand(g, 6) + "@h.io"), () => JSON.stringify("-----BEGIN RSA PRIV" + "ATE KEY-----\nProc-Type: 4,ENCRYPTED\n" + rand(g, 30) + "\n-----END RSA PRIV" + "ATE KEY-----"), () => JSON.stringify("a@b.io"), () => JSON.stringify(rand(g, 3)), () => "[" + cd() + "," + cd() + "]"])()
    const m = () => JSON.stringify(g.pick(["password", "card", "a", "Cookie", "token"])) + ":" + it()
    const L = Array.from({ length: 1 + g.int(5) }, g.chance(0.5) ? it : it), M = Array.from({ length: 1 + g.int(4) }, m)
    const sep = g.pick([",", ", ", ",\n  "])
    c = { text: (g.chance(0.2) ? "x\n" : "") + (g.chance(0.5) ? "[" + L.join(sep) + "]" : "{" + M.join(sep) + "}"), secrets: [] }
  }
  const a = go(V.NEW, c.text), b = go(V.PREV, c.text)
  if (!a.plan) { add(b.plan ? "nullplan:prevok" : "nullplan:both", { text: c.text, secrets: c.secrets }); continue }
  if (!a.ok) add("restore-fails" + (b.ok ? ":prevok" : ""), { text: c.text, secrets: c.secrets })
  const sa = a.plan.stretches.filter((s: any) => signs(s.value)).length, sb = b.plan ? b.plan.stretches.filter((s: any) => signs(s.value)).length : -1
  if (sa > sb && b.plan) add("signs", { text: c.text, secrets: c.secrets })
  if (b.f) for (const s of new Set<string>(c.secrets)) { const x = shown(s, a.f), y = shown(s, b.f); if (x >= 5 && x >= y + 3) add("leak", { text: c.text, secrets: c.secrets, s, x, y }) }
}
await Bun.write(process.argv[4]!, JSON.stringify(found))
console.log("scan", n, JSON.stringify(stats))
const show = (t: string) => t.replace(/[A-Za-z0-9+/_-]{12,}/g, m => (/^4111/.test(m) ? "{card}" : /^[0-9]+$/.test(m) ? "{num}" : "{w" + m.length + "}")).replaceAll("PRIVATE K\x45Y", "PK_").replaceAll("passw\x6frd", "pw_").replaceAll("t\x6fken", "tk_").replaceAll("Cookie", "Ck_")
for (const q of ["signs", "nullplan:prevok", "restore-fails", "restore-fails:prevok", "leak", "nullplan:both"]) for (const x of found.filter(y => y.q === q).sort((a, b) => a.text.length - b.text.length).slice(0, 4)) {
  console.log("--", q, x.x ?? "", x.y ?? "", show(JSON.stringify(x.text)))
  for (const k of ["NEW", "PREV", "V040"]) { try { const r = go(V[k], x.text); console.log(k.padEnd(4), r.plan ? show(JSON.stringify(r.plan.stretches.map((s: any) => s.value))) + " FINAL " + show(r.f.replace(/\[REDACTED-BY[^\]]*\]/g, "<M>")) + " ok=" + r.ok : "null plan") } catch (e) { console.log(k, "err", (e as Error).message) } }
}
