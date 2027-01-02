import { S, P, FN, VS, show, mask, cpu, strip } from '../r10/lib.ts'
const b = '\\', L = `${b}u001b]8;;h${b}u001b${b}u001b${b}${b}`
show('redactText', `password=${S.LET} end`)
show('redactText', `password=${S.HF!.slice(0, 30)}${L}${S.HF!.slice(30)} end`)
show('redactJsonLine', JSON.stringify({ a: `password=${S.MIX!.slice(0, 10)}${L}${S.MIX!.slice(10)} end` }))
show('redactText', `${S.GH!.slice(0, 20)}${b}u001b]8;;h${b}u001b${b}u001b]8;;h${b}u0007 end`)
for (const k of ['passw\x6frd= "', 'export T\x4fKEN: ', 'Jwt:Secret']) for (const v of VS) console.log(v, k.replace('passw\x6frd', 'pass_word'), mask(JSON.stringify(P[v].redactDeep({ [k]: S.WEAK }).value)))
const x = { ['a=' + ' '.repeat(262144) + 'x']: S.WEAK, password: S.WEAK }; const t0 = performance.now(), c = cpu(); const r = P.NEW.redactDeep(x); console.log('key 256K wall', performance.now() - t0, 'cpu', cpu() - c, JSON.stringify(r.hits))
