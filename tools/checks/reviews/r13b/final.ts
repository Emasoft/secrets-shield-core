import { NEW, OLD, V040, NOA, NOB, eq } from './lib'
const V = ['Zq7k', 'P2mX9', 'vLt4'].join(''), W = ['Kd8s', 'R3nY6', 'bHj5'].join(''), J = JSON.stringify
const vs = [['NEW', NEW], ['noA', NOA], ['noB', NOB], ['OLD', OLD], ['V040', V040]] as const
const deep = (label: string, doc: any, s: string, key: string) => console.log(label, vs.map(([n, L]) => `${n}:${J(L.redactDeep(doc).value[key]).includes(s) ? 'SHOWS' : 'hides'}`).join(' '), 'line:' + (J(JSON.parse(NEW.redactJsonLine(J(doc)).text)[key]).includes(s) ? 'SHOWS' : 'hides'))
deep('A1 inner newline', { secret: J({ a: `x\npassword=${V}` }), log: V }, V, 'log')
deep('A1 value with blanks (not hidden whole)', { secret: J({ a: `x y\npassword=${V}` }), log: V }, V, 'log')
deep('A1 written quote', { secret: J({ a: `TOKEN="${V}"` }), log: V }, V, 'log')
deep('A1 name not secret', { data: J({ a: `x\npassword=${V}` }), log: V }, V, 'log')
deep('A2 sign behind', { data: J({ a: `TOKEN="${V}"` }), log: V, password: V + '"' }, V, 'log')
deep('A3 prefix', { password: V, log: J({ m: `x\ttoken=${V}${W}` }) }, W, 'log')
deep('A3 prefix plain text', { password: V, log: `x token=${V}${W}` }, W, 'log')
const words = ['radius', 'inherit', 'required', 'optional', 'missing', 'valid', 'expired', 'modified', 'enabled', 'yes', '12/14', '3 of 4', '^5.0.2', '1.2.1', '100%', 'bearer', 'N/A', '2024-01-02', '意外的标记。', 'user@h.example', 'src/a.ts', '/abs/a.ts', './a.ts', 'https://h.example/a', 'vault:kv/db', '$DB', '${{ secrets.X }}', 'getToken()', 'self.token', 'Token', 'mypass', 'basic', '-', 'on']
for (const k of ['token', 'pass', 'secrets', 'credential', 'token.ts', 'auth']) { const h = words.filter(w => { const d = { [k]: w }; return !eq(NEW.redactDeep(d).value, d) }), o = words.filter(w => { const d = { [k]: w }; return !eq(OLD.redactDeep(d).value, d) }), l = words.filter(w => { const d = { [k]: w }; return NEW.redactJsonLine(J(d)).text !== J(d) }); console.log('Q4', k, 'NEW', h.length, 'OLD', o.length, 'line', l.length, 'of', words.length, h.join(' | ')) }
const nw = NEW.redactDeep(words.map(w => ({ n: w, 'https:\/\/auth:x1y2z3w4@h/': w }))); console.log('hits for a key', J(nw.hits))
