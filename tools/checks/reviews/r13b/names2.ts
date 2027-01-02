// The names are expanded from the text of the patterns in NEW, not from a list of mine.
import { NEW } from './lib'
const src = await Bun.file(process.env.VERSIONS + '/next/core/patterns.ts').text()
const net = new RegExp(/^const JUDGED_NAME = \/(.*)\/i$/m.exec(src)![1]!, 'i')
// Expands literals, x?, groups and |; a class gives its first member; anchors give nothing.
function expand(s: string): string[] { let i = 0
  const alt = (): string[] => { let out = seq(); while (s[i] === '|') { i++; out = out.concat(seq()) } return out }
  const seq = (): string[] => { let out = ['']; while (i < s.length && s[i] !== '|' && s[i] !== ')') { let a: string[]
      if (s[i] === '(') { i++; if (s.startsWith('?:', i)) i += 2; a = alt(); i++ } else if (s[i] === '[') { const e = s.indexOf(']', i + 1); a = [s[i + 1]!]; i = e + 1 } else if (s[i] === '^' || s[i] === '$') { i++; a = [''] } else if (s[i] === '\\') { a = [s[i + 1]!]; i += 2 } else a = [s[i++]!]
      if (s[i] === '?') { i++; a = a.concat('') }
      out = out.flatMap(x => a.map(y => x + y)) } return out }
  return alt() }
const seen = new Set<string>()
for (const n of ['SECRET_NAME', 'STRONG_NAME', 'SESSION_STRONG_NAME', 'GLUED_SECRET_NAME', 'EXTRA_SECRET_NAME', 'COOKIE_KEY', 'COOKIE_SESSION_NAME']) { const m = new RegExp(`^const ${n} = /(.*)/i?$`, 'm').exec(src)!; const names = [...new Set(expand(m[1]!))]; names.forEach(x => seen.add(x)); console.log(n, 'expansions', names.length, 'outside the net:', names.filter(x => !net.test(x)).length) }
const vals = [['Zq7k', 'P2mX9', 'vLt4'].join(''), ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join(''), 'Wb9' + 'aB3dE6gH'.repeat(6), 'a=1; session=' + ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join('')]
let n = 0, hid = 0, gap = 0
for (const x of seen) for (const name of [x, x.toUpperCase(), x.replace(/[_-](.)/g, (_, c) => c.toUpperCase()), 'db_' + x, x + '_v2', 'x-' + x]) for (const v of vals) { n++; const d = { [name]: v }, l = JSON.parse(NEW.redactJsonLine(JSON.stringify(d)).text)[name], q = (NEW.redactDeep(d).value as any)[name]; if (l !== v) hid++; if (l !== q) gap++ }
console.log('objects', n, 'hidden by the line', hid, 'different in redactDeep', gap)
