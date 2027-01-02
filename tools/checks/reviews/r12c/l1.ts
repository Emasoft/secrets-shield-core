// which forms of L1 show the rest <w> of a longer value <v><w>
import { S, VS, FN } from './lib.ts'
const J = JSON.stringify, PW = ['pass', 'word'].join(''), N = 'DB_' + PW.toUpperCase(), H = S.HEX!, M = S.MIX!
const rests: Record<string, string> = { WEAK: S.WEAK!, MIX: M, LET: S.LET! }
const heads: Record<string, string> = { ssh: `sshpass -p ${N}=${H} ssh h`, sshq: `sshpass -p "${N}=${H}" ssh h`, docker: `docker login -p ${N}=${H} h`, curl: `curl -u me:token=${H} h`, mysql: `mysql -p${N}=${H} h`, none: `x; ${N}=${H}` }
const tails: Record<string, (x: string) => string> = { export: x => `export TOKEN="${x}"`, run: x => `run; TOKEN="${x}"`, runq: x => `docker run -e "API_KEY=${x}" img`, tab: x => `x\ttoken: ${x}`, nl: x => `ok\n${PW}="${x}" y`, flag: x => `r --${PW} "${x}"`, tab2: x => `a\t${N}=${x}` }
for (const [rn, r] of Object.entries(rests)) for (const order of ['v+rest', 'rest+v']) for (const [h, a] of Object.entries(heads)) for (const [n, f] of Object.entries(tails)) {
  const t = J({ a, b: f(order === 'v+rest' ? H + r : r + H) })
  for (const fn of ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactBlocks']) {
    const c = VS.map(v => FN[fn]!(v, t).s.split(r).length - 1)
    if (c[3]! > Math.min(c[0]!, c[1]!)) console.log(rn, order, h, n, fn, VS.map((v, i) => `${v}=${c[i]}`).join(' '))
  }
}
