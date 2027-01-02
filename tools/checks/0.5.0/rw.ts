import { readFileSync } from 'fs'
const O = readFileSync(process.env.OLD + '/core/patterns.ts', 'utf8'), N = readFileSync(process.argv[2] + '/core/patterns.ts', 'utf8'), to = readFileSync(process.env.OLD + '/core/tool-commands.ts', 'utf8'), tn = readFileSync(process.argv[2] + '/core/tool-commands.ts', 'utf8')
const lit = (s: string, name: string) => new Function('return ' + s.match(new RegExp('const ' + name + '\\s*=\\s*(/.*/[a-z]*)\\n'))![1])() as RegExp
let s = 4711; const r = (n: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }
const W = ['curl', 'sshpass', 'docker', 'openssl', 'mysql', 'mysqldump', 'mysqladmin', 'mariadb', 'mariadb-dump', 'x', '.exe', ' ', '\t', '\\', '\n', '"', "'", 'sh', 'py', 'js', 'mjs', '.', 'a', '1', 'v', 'cookie', ':', '=', 'machine', 'AKIA', 'sk-', 'gldt-', '|', '(', ')', '(?:', 'ASIA', 'xoxe.xoxb-', 'sk-ant-', 'SG.', 'eyJ', '://', 'Bearer']
const P = O.match(/const PREFIX_FORM = String\.raw`([^`]*)`/)![1]!, bare = new RegExp('^(?:' + P + '(?:\\|' + P + ')*|\\((?:\\?:)?' + P + '(?:\\|' + P + ')*\\))$')
const f = N.slice(N.indexOf('const BEGINNING ='), N.indexOf('/** Values passed next to')), now = new Function('PREFIX_FORM', new Bun.Transpiler({ loader: 'ts' }).transformSync(f + '\nglobalThis.__b = isBareBeginning').replace(/export .*/g, '') )
;(now as any)(P); const isBare = (globalThis as any).__b as (v: string) => boolean
const pairs: Array<[string, (t: string) => unknown, (t: string) => unknown]> = [
  ['BEGINS', t => lb.test(t), t => ln.test(t)], ['FILE_OR_VERSION', t => fo.test(t), t => fn.test(t)], ['TOOL', t => JSON.stringify([...t.matchAll(tO)].map(m => [m.index, m[0]])), t => JSON.stringify([...t.matchAll(tN)].map(m => [m.index, m[0]]))], ['isBareBeginning', t => bare.test(t), isBare]]
const lb = lit(O, 'BEGINS'), ln = lit(N, 'BEGINS'), fo = lit(O, 'FILE_OR_VERSION'), fn = lit(N, 'FILE_OR_VERSION'), tO = lit(to, 'TOOL'), tN = lit(tn, 'TOOL')
const d: Record<string, [number, number]> = {}; let n = 0
for (; n < 2000000; n++) { let t = ''; for (let i = 1 + r(6); i; i--) t += W[r(W.length)]; for (const [k, a, b] of pairs) { const x = a(t); d[k] ??= [0, 0]; if (x === true || (typeof x === 'string' && x !== '[]')) d[k]![0]++; if (x !== b(t)) d[k]![1]++ } }
console.log(n, 'texts; [matched, differ]', JSON.stringify(d))
