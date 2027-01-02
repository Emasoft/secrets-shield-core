// the lines on which redactJsonLine throws in both copies, made smaller while the new one still throws
import { S, NEW, OLD, maskAll, shrink, isDoc } from './lib.ts'
for (const k of ['NINE', 'SLUG', 'LET', 'DOT', 'DIG']) delete S[k]
const f = NEW.redactJsonLine!
NEW.redactJsonLine = t => { const r = f(t); if (r.err) {
  const p = t.match(/[A-Za-z0-9_]+|\\u[0-9a-f]{4}|\\.|[^A-Za-z0-9_]/g) ?? []
  const m = shrink(p, x => isDoc(x) && f(x).err).join('')
  console.log('throws, old throws', OLD.redactJsonLine!(t).err, '| smaller', maskAll(m).replaceAll('=', '~').replaceAll(':', ';'), '| old throws on it', OLD.redactJsonLine!(m).err)
} return r }
await import('./fuzz.ts')
