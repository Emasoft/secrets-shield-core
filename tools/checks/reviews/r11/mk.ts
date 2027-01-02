import { readFileSync, writeFileSync } from 'node:fs'
const R = import.meta.dir
let s = readFileSync(R + '/fuzz2.ts', 'utf8')
const rep = (a: string, b: string) => { if (!s.includes(a)) throw new Error('missing ' + a); s = s.replace(a, () => b) }
rep('mask, type V }', 'mask, strip, type V }')
rep('let n = 0\nwhile', `let n = 0, skipped = 0
const WE = '\\\\\\\\{1,64}(?:[uU]001[bB]|x1b|033|e)'
const KNOWN = [new RegExp('\\\\][^\\\\\\\\]*' + WE + WE + '\\\\\\\\'), new RegExp(WE + '\\\\\\\\{1,64}e[yX]')]
const known = (x: string) => KNOWN.some(k => k.test(x))
const BENIGN = /pass|token|secret|ookie|session|api_key|bearer|curl|mysql|sshpass|-p |:\\/\\/user:|:\\/\\/u:|k=|"/i
const more = (x: string) => ['redact', 'redactText'].find(f => { try { const a = P.NEW[f](x), b = P.RC8[f](x), c = P.V040[f](x); return sum(a.hits) > Math.max(sum(b.hits), sum(c.hits)) && marksIn(a.text) <= Math.max(marksIn(b.text), marksIn(c.text)) && marksIn(a.text) < sum(a.hits) } catch { return false } })
while`)
rep('t = text(p); n++', "t = text(p); if (known(p.join('')) || (benign && BENIGN.test(strip(p.join(''))))) { skipped++; continue } n++")
rep("  const h = hitsBad(t, 'NEW')", "  const mo = more(t); if (mo) { const s = report('hits-more ' + mo, mo, x => more(x) === mo); if (s) for (const v of VS) console.log('  hits', v, JSON.stringify(P[v][mo](text(s)).hits)) }\n  const h = hitsBad(t, 'NEW')")
rep("return f + ':hits-high'", 'return undefined')
rep('texts; ${', 'texts, ${skipped} skipped; ${')
writeFileSync(R + '/fuzz3.ts', s)
