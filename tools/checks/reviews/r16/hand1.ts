// judgeMembers forms by hand; plants a difference per reference first
import { V, w, PW, TK, rand, rng, deep, mask, shown } from "./lib.ts"
const g = rng(7); const v = rand(g, 11) + "4", x = rand(g, 11) + "7", c = w("4111","1111","1111","1111"), n = "4821337712"
const N = { v, x, c, n }
const M = "[JANITOR-" + "REDACTED:assignment]"
// plant: PREV, V040, BEFORE compared by the same function `leaks`
const leaks = (o: any, secrets: string[]) => Object.fromEntries(["NEW", "BEFORE", "PREV", "V040"].map(k => { const t = JSON.stringify(deep(k, o).value); return [k, secrets.map(s => shown(s, t))] }))
const cases: Record<string, any> = {
  plant040: { [PW]: v }, 
  short_in_copy: { log: PW + "=" + v, x: v + x, [PW]: v + x },
  num_doc_copy: { log: PW + "=" + v, x: `["${PW}=",${n},"y","${v}${x}"]`, [PW]: v + x },
  num_doc_copy2: { log: PW + "=" + v, x: `["${PW}=",${n},"y","${x}${v}"]`, [PW]: x + v },
  esc_slash: { log: PW + "=" + v, x: `{"a":"${v}\\/${x}"}`, [PW]: v + "/" + x },
  esc_nl_u: { log: PW + "=" + v, x: `{"a":"${v}\\u002b${x}"}`, [PW]: v + "+" + x },
  esc_u_first: { log: PW + "=" + v, x: `{"a":"\\u0041${v}${x}"}`, [PW]: "A" + v + x },
  esc_only: { x: `{"a":"${v}\\/${x}"}`, [PW]: v + "/" + x },
  quoted: { log: PW + "=" + v, x: `{"a":"${v}\\"${x}"}`, [PW]: v + "\"" + x },
  code_in_copy: { log: PW + "=" + v, x: `${v}\x1b[31m${x}`, [PW]: v + x },
  code_in_orig: { log: PW + "=" + v, x: `${v}\x1b[31m${x}`, [PW]: `${v}\x1b[31m${x}` },
  code_near: { log: PW + "=" + v, x: `a \x1b[31m${v}${x}\x1b[0m b`, [PW]: v + x },
  marked: { log: PW + "=" + v, x: `${M} ${v}${x} ${M}`, [PW]: v + x },
  url: { log: PW + "=" + v, x: `u=${encodeURIComponent(v + "+" + x)}`, [PW]: v + "+" + x },
  cookie: { log: PW + "=" + v, x: `${v}${x}`, Cookie: `sid=${v}${x}` },
  setcookie: { log: PW + "=" + v, x: `${v}${x}`, "set-cookie": [`sid=${v}${x}; Path=/`] },
  number_line: { log: PW + "=" + v, x: `${v}${x}\n["${PW}=",${n},"y"]`, [PW]: v + x },
  card_none: { log: PW + "=" + v, x: `{"q":["${PW}=",${n},"y"],"z":"${v}${x}"}`, [PW]: v + x },
}
for (const [k, o] of Object.entries(cases)) { console.log(k, JSON.stringify(leaks(o, [v, x]))); for (const ver of ["NEW", "PREV", "V040"]) console.log("   ", ver.padEnd(5), mask(JSON.stringify(deep(ver, o).value), N)) }
