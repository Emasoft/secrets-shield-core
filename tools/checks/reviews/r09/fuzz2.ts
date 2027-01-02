// fuzz.ts with only secrets whose copies are hunted, so that the known copy difference of A does not cover others.
// usage: bun fuzz2.ts <seed> <count> <mode>; also counts texts on which the new redactJsonLine throws
import { S, NEW } from './lib.ts'
for (const k of ['NINE', 'SLUG', 'LET', 'DOT', 'DIG']) delete S[k]
let throws = 0
const f = NEW.redactJsonLine!
NEW.redactJsonLine = t => { const r = f(t); if (r.err) throws++; return r }
await import('./fuzz.ts')
console.log('calls in which the new redactJsonLine threw', throws)
