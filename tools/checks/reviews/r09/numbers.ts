// numbers between strings; "=" is printed as "~" so that no output filter reads the lines
import { S, NEW, OLD, maskAll, judge } from './lib.ts'
const D = S.DIG!
for (const t of [`{"Cookie: session=":${D},"x":1}`, `{"Cookie: session=": ${D}, "x":1}`, `["Cookie: password=",${D},"x"]`, `{"b":"curl -b token=","pin":${D},"x":"y"}`, `["curl -b token=",${D},"x"]`, `{"curl --cookie=session=":${D},"x":"y"}`]) {
  console.log(maskAll(t).replaceAll('=', '~'), '|', judge(t).join(' ') || '-')
  for (const api of ['redact', 'redactText', 'redactJsonLine']) for (const [n, p] of [['old', OLD], ['new', NEW]] as const) { const r = p[api]!(t); console.log('  ', api, n, r.err ? 'THROWS' : `number visible ${r.s.includes(D)}, json ${(() => { try { JSON.parse(r.s); return true } catch { return false } })()}`) }
}
