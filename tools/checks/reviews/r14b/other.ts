// shrinks the finds of deep2 in which no value holds another one; then planJsonl on a string document with a number
import { V, shown, rng, rand, PW, w } from "./lib.ts"
const D = process.argv[2]!
const all = (v: any): string => typeof v === "string" ? v : v && typeof v === "object" ? Object.values(v).map(all).join("\u0000") : String(v)
const sh = (n: string, o: any, s: string) => shown(s, all(V[n].core.redactDeep(o).value))
for (const f of ["d6.json", "d9.json"]) for (const x of JSON.parse(await Bun.file(D + "/" + f).text()).filter((x: any) => x.q === "prev" && !x.S.some((o: string) => o !== x.s && x.s.includes(o)))) {
  const ok = (o: any) => { try { return sh("NEW", o, x.s) >= Math.max(5, sh("PREV", o, x.s) + 3) } catch { return false } }
  const paths = (o: any, p: string[] = []): string[][] => o && typeof o === "object" ? Object.keys(o).flatMap(k => [[...p, k], ...paths(o[k], [...p, k])]) : []
  let o = structuredClone(x.o)
  for (let go = true; go; ) { go = false; for (const p of paths(o)) { const c = structuredClone(o); let q = c; for (const k of p.slice(0, -1)) q = q?.[k]; if (!q) continue; const old = q[p.at(-1)!]; if (Array.isArray(q)) q.splice(Number(p.at(-1)), 1); else delete q[p.at(-1)!]; if (ok(c)) { o = c; go = true; break } if (typeof old === "string") { for (let z = old.length >> 1; z >= 1 && !go; z >>= 1) for (let i = 0; i + z <= old.length; i += z) { const y = old.slice(0, i) + old.slice(i + z); if (Array.isArray(q)) q = q; const c2 = structuredClone(o); let r = c2; for (const k of p.slice(0, -1)) r = r[k]; r[p.at(-1)!] = y; if (ok(c2)) { o = c2; go = true; break } } if (go) break } } }
  const m = (t: string) => t.replace(/\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g, "<M>").replaceAll(PW, "PWNAME").replaceAll("t\x6fken", "TKNAME").replaceAll("API_K\x45Y", "AKNAME").replaceAll("secr\x65t", "SENAME").replaceAll("C\x6fokie", "CKNAME").replaceAll("\x61uth", "AUNAME").replaceAll("cr\x65dential", "CRNAME")
  const words = [...new Set(JSON.stringify(o).match(/[A-Za-z0-9]{4,}/g) ?? [])].filter(z => /\d/.test(z)).sort((a, b) => b.length - a.length)
  const n = (t: string) => { t = m(t); words.forEach((z, i) => { t = t.replaceAll(z, "v" + i + "_" + z.length) }); return t }
  console.log("-- shown", sh("NEW", o, x.s), sh("PREV", o, x.s), sh("V040", o, x.s), "of", x.s.length, "\nIN  ", n(JSON.stringify(o))); for (const k of ["NEW", "PREV", "V040"]) console.log(k.padEnd(4), n(JSON.stringify(V[k].core.redactDeep(o).value)))
}
const c = w("4111", "1111", "1111", "1111")
for (const [k, r] of [["NEW", process.env.VERSIONS + "/k7"], ["PREV", process.env.VERSIONS + "/next"], ["V040", process.env.VERSIONS + "/rel040b"]]) { const j = await import(r + "/scan/jsonl.ts"); for (const t of ["{\"body\":\"[" + c + "]\"}\n", "{\"" + PW + "\":\"[" + c + "]\"}\n", "{\"n\":" + c + "}\n"]) { const p = j.planJsonl(t, [], new Set(["secrets", "cards", "email"]), j.newNonce(t)); console.log("jsonl", k, t.replaceAll(c, "CARD").trim().replaceAll(PW, "PWNAME"), "plan", p.plan !== null, JSON.stringify(p.hits), JSON.stringify(p.stats?.causes)) } }
