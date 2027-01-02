import { j, PW, TK, tk, FN, show, judge, VS } from './lib.ts'
const v = j('7m4Xv9Tz2L', 'p7Rc8Wd3'), w9 = j('k7w2Q', '9z4b'), let14 = j('GhTrWqPl', 'MzNbVkXs'), slash = j('/Qm4Xv9Tz2', 'Lp7Rc8Wd3='), slug = j('marble-otter', '-canyon-hut'), mail = j('jo3hn.Xk29', '@exam.com')
const S = [v, w9, let14, slash, slug, mail], F = ['redact', 'redactText', 'redactJsonLine', 'redactAll', 'redactDeep']
const N = 'DB_' + PW
const T: Record<string, string> = {
  obj: `sshpass -p "${N}='{\"id\":\"${v}\"}'" h\n{"id":"${v}","x":1}`,
  obj2: `sshpass -p ${N}='{"id":"${v}"}' h\n{"id":"${v}","x":1}`,
  obj3: `sshpass -p ${N}='["a","${v}"]' h\n["a","${v}",1]`,
  obj4: `sshpass -p ${N}='"a","${v}"' h\n["a","${v}",1]`,
  obj5: `sshpass -p ${N}='{"id":"${v}"}' h\n{"q":{"id":"${v}"}}`,
  w9bs: `sshpass -p ${N}=${w9}\\ h\nsee ${w9}\\ end`,
  w9bs2: `sshpass -p ${N}=\\"${w9}\\" h\nsee \\"${w9}\\" end`,
  let: `sshpass -p ${N}=\\"${let14}\\" h\nsee \\"${let14}\\" end`,
  slash: `sshpass -p ${N}=\\"${slash}\\" h\nsee \\"${slash}\\" end`,
  slug: `sshpass -p ${N}=\\"${slug}\\" h\nsee \\"${slug}\\" end`,
  mail: `sshpass -p ${N}=\\"${mail}\\" h\nsee \\"${mail}\\" end`,
  slashq: `sshpass -p "${N}='${slash}'" h\nsee '${slash}' end`,
  esc2: `{\\"${tk}\\":\\"${v}\\\\`, esc3: `{\\"${tk}\\":\\"${v}\\\\\\`, esc1: `{\\"${tk}\\":\\"${v}\\`, esc0: `{\\"${tk}\\":\\"${v}`,
  esc4: `{\\"a_${tk}\\":\\"${w9}\\\\\n x`, p2: `{"${tk}":"${v}\\\\`, p3: `{"${tk}":"${v}\\\\\\`,
}
for (const [k, t] of Object.entries(T)) {
  const r = judge(t, S, F); console.log('\n##', k, r.join(' ') || '-')
  if (new Set(VS.map(x => FN.redact!(x, t))).size > 1 || r.length) console.log(show(r.find(x => /[A-Z]/.test(x.split(':')[1]!))?.split(':')[0] ?? 'redact', t, S))
}
