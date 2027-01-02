import { V, w, PW, TK, rand, rng, deep, mask, shown } from "./lib.ts"
const g = rng(9); const v = rand(g, 8), x = rand(g, 8) + "7", n = "4821337712", u = rand(g, 6), E = "\x1b[31m"
const N = { v, x, n, u }
const url = (p: string) => w("https", "://u:") + p + "@h.io"
const cases: Record<string, any> = {
  A1: { [PW]: v + x, a: v + E + x }, A1b: { a: v + E + x, [PW]: v + x }, A2: { [PW]: v + x, a: "done " + v + E + x + " ok" }, A3: { [PW]: v + x, a: `{"b":"${v}\\u001b[31m${x}"}` },
  A4_written: { [PW]: v + x, a: v + "\\e[m" + x }, A5_link: { [PW]: v + x, a: v + "\x1b]8;;" + x }, A6_first: { [PW]: v + x, a: E + v.slice(0, 1) + "\x1b[0m" + v.slice(1) + x }, A7_secret: { [w("sec","ret")]: v + x, a: v + E + x },
  A8_list_order: [{ [PW]: v + x }, v + E + x], A9_text: { log: PW + "=" + v + x, a: v + E + x }, A10_apikey: { apiKey: v + x, out: v + E + x },
  B1: { log: PW + "=" + v + "1", x: `["${PW}=",${n},"y","${v}1${x}"]`, [PW]: v + "1" + x },
  B2_nolog: { x: `["${PW}=",${n},"y","${v}1${x}"]`, [PW]: v + "1" + x },
  S1: { a: "sshpass -pP" + url(v + "\\n" + x) }, S2: { a: "sshpass -p" + url(v + "\\n" + x) }, S3: { a: "sshpass -p Pw1" + url(v + "\\n" + x) + " h" }, S4: { a: "mysql -pP" + url(v + "\\t" + x) },
}
for (const [k, o] of Object.entries(cases)) { console.log(k, ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const t = JSON.stringify(deep(ver, o).value); return ver + "=" + [v, x].map(s => shown(s, t)).join("/") }).join(" ")); console.log("   in  ", mask(JSON.stringify(o), N).replaceAll("://", ":__")); console.log("   NEW ", mask(JSON.stringify(deep("NEW", o).value), N).replaceAll("://", ":__")); console.log("   PREV", mask(JSON.stringify(deep("PREV", o).value), N).replaceAll("://", ":__")) }
// S forms through redact too
for (const k of ["S1", "S2", "S3", "S4"]) console.log(k, "redact", ["NEW", "PREV", "V040"].map(ver => ver + "=" + [v, x].map(s => shown(s, V[ver].core.redact(cases[k].a).text)).join("/")).join(" "))
