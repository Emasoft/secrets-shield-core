import { S, judge, show, leak, FN, P, VS, mask } from '../r10/lib.ts'
const j = (...p: string[]) => p.join('')
S.JWT = j('ey', 'JhbGciOiJIUzI1', 'NiJ9', '.', 'eyJzdWIiOiIxMjM0', 'NTY3ODkwIn0', '.', 'dozjgNryP4J3jVmN', 'HL0w5N_XgL0n3I9P')
S.LD = j('8261', '9374', '0529', '61738'); S.EW = j('e7k', 'w2q9', 'z4bX', 'm3Rt'); S.X = j('033', 'k7Qw2q9', 'z4bXm')
const E = '\x1b', MK = '[JANITOR-REDACTED:' + 'assignment]', MG = '[JANITOR-REDACTED:' + 'github]'
const c = (s: string, n: number, k: string) => s.slice(0, n) + k + s.slice(n)
const cases: Record<string, string> = {}
for (const [k, w] of [['b1', '\\'], ['b2', '\\\\'], ['b4', '\\\\\\\\']] as const) for (const esc of ['e', 'u001b', 'u001B', 'x1b', '033']) {
  const L = `${w}${esc}]8;;h${w}${esc}`
  for (const [sn, s] of [['JWT', S.JWT!], ['EW', S.EW!], ['X', S.X!]] as const) for (const inner of ['(B', '[m', ']8;;h' + w + 'a']) {
    for (const end of ['\\', w, w + w]) {
      cases[`${k}/${esc}/${sn}/cut${inner}/end${end.length}/plain`] = `see ${L}${end}${c(s, 9, w + esc + inner)} end`
      cases[`${k}/${esc}/${sn}/cut${inner}/end${end.length}/pw`] = `password=${L}${end}${c(s, 9, w + esc + inner)} end`
      cases[`${k}/${esc}/${sn}/cut${inner}/end${end.length}/pwq`] = `{"a":"password=\\"${L}${end}${c(s, 9, w + esc + inner)}\\" end"}`
      cases[`${k}/${esc}/${sn}/cut${inner}/end${end.length}/mid`] = `password=${s.slice(0, 5)}${L}${end}${s.slice(5)} end`
    }
  }
}
const nums: string[] = []
for (const n of [S.LD!, '-' + S.LD, S.DIG!, S.LD!.slice(0, 9) + '.' + S.LD!.slice(9), S.DIG + 'e5', '1.' + S.LD, '0.' + S.DIG, '+' + S.LD]) for (const nm of ['password=', 'password:', 'password: ', '--password=', '--password ', 'curl -u me:', 'Cookie: session=', 'export TOKEN=', 'a password=1 token=', 'password=\\"', 'API_KEY =', 'token: \\"', 'mysql -p', 'sshpass -p ', 'password=b;token=']) for (const sh of ['["N",#,"y"]', '["N",true,#,"y"]', '["N",[#],"y"]', '["N",[[null,#]],{"a":1}]', '{"N":#,"y":1}', '{"N":[#,#],"y":1}', '{"N":{"y":#},"z":"q"}', '["N" ,\t# , "y"]', '["N",\n#,\n"y"]', '["N",#]', '{"N":#}', '["N",#,null]', '["N",#,"token=",#,"y"]', '["N",-1,#,2,"y"]', '[["N"],#,"y"]', '[{"a":"N"},#,"y"]', '{"a":"N","b":#}', '{"a":"x N","b":[#],"c":""}', 'x ["N",#,"y"] z', '["N",#,"y"]\n["N",#,"y"]', "['N',#,'y']"]) {
  const t = sh.replaceAll('N', nm).replaceAll('#', n)
  nums.push(t)
  if (!sh.includes('\n')) { nums.push(JSON.stringify([t])); nums.push(JSON.stringify({ command: t, x: S.LD })) ; nums.push(JSON.stringify(JSON.stringify({ q: t }))) }
}
nums.forEach((t, i) => (cases[`num${i}`] = t))
const only = process.argv[2]
const seen = new Map<string, number>(); let n = 0
for (const [k, t] of Object.entries(cases)) {
  if (only && !k.startsWith(only)) continue
  n++
  const r = judge(t); if (!r.length) continue
  const base = judge(t, undefined, ['BEFORE']).length > 0
  const key = (base ? 'NEWer than BASE ' : 'base too ') + [...new Set(r.map(x => x.replace(/^[^:]*:/, '')))].join(' ')
  const q = (seen.get(key) ?? 0) + 1; seen.set(key, q)
  if (q <= 2) { console.log(`\n# ${k} ${key} :: ${[...new Set(r.map(x => x.split(':')[0]))]}`); show(r[0]!.split(':')[0]!, t) }
}
console.log(n, 'cases', JSON.stringify([...seen], null, 1))
