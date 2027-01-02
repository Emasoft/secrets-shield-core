import { V, w, PW, TK, rand, rng, deep, mask, shown, FNS } from "./lib.ts"
const g = rng(12); const a = rand(g, 11) + "4", b = rand(g, 11) + "7", h = "W4"
const N = { a, b }, AK = "API_" + "KEY=", E = "\x1b[0m"
const u = (p: string) => w("https", "://u:") + p + "@h.io"
const cs: Record<string, any> = {
  D6first: { [PW]: a + b, q: AK + b, x: a + b + E + " Bear\x65r Zk39dkQpwk2k", log: PW + "=" + a + b },
  D6nolog: { [PW]: a + b, q: AK + b, x: a + b + E + " Bear\x65r Zk39dkQpwk2k" },
  V1: { a: u(h + "\\n" + a), b: "sshpass -pn" + h + "\\n" + a },
  V2: { a: u(h + "\\n" + a) + " sshpass -pn" + h + "\\n" + a },
  V3: { a: u(h + "\\n" + a) + " curl -u:" + h + "\\n" + a },
  V4: { a: u("wT2x\\t" + a), b: "mysql -p" + "Q" + "wT2x\\t" + a },
}
for (const [k, o] of Object.entries(cs)) console.log(k, ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const t = JSON.stringify(deep(ver, o).value); return ver + "=" + [a, b].map(s => shown(s, t)).join("/") }).join(" "), mask(JSON.stringify(deep("NEW", o).value), N))
for (const k of ["V2", "V3"]) for (const f of ["redact", "redactText", "all"]) console.log(k, f, ["NEW", "BEFORE", "PREV", "V040"].map(ver => ver + "=" + shown(a, FNS[f]!(V[ver], cs[k].a).text)).join(" "))
