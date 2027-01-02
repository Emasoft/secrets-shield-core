// leak-1 over random values, with the word shapes of the root-cause scripts; values are never printed
const R = ['VERSIONS/c938f4b8', 'VERSIONS/62f197ed', 'VERSIONS/v050', 'VERSIONS/rel040b'], N = ['NEW', 'BEFORE', 'V050', 'V040']
const M: any[] = []
for (const r of R) M.push(await import(r + '/core/patterns.ts'))
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => 'abcdefghkmnpqrstuvwxyzABCDEFGH23456789'[Math.floor(Math.random() * 38)]).join('') + '7Q'
const tally: Record<string, number> = {}
const end = Date.now() + 40000
let n = 0, first = ''
for (; n < 200 && Date.now() < end; n++) {
  const v = word(), w = word()
  for (const [kind, B] of [['B-holds-v', btoa('u:' + v)], ['B-other', btoa('us:' + word())]] as const) {
    const x = JSON.stringify({ a: `s://u:${w}@${B}mysql ${w}curl -u:${v}`, auth: B })
    for (const f of ['redact', 'redactText', 'redactJsonLine', 'redactDeep']) {
      N.forEach((name, i) => {
        const o = f === 'redactDeep' ? JSON.stringify(M[i][f](JSON.parse(x)).value) : M[i][f](x).text
        if (o.includes(v)) tally[`${kind} ${f} ${name} shows`] = (tally[`${kind} ${f} ${name} shows`] ?? 0) + 1
      })
      if (!first && f === 'redactText') {
        const a = M[1][f](x).text, c = M[0][f](x).text
        if (c.includes(v) && !a.includes(v)) first = kind
      }
    }
  }
}
console.log('rounds', n, 'first-diff', first || 'none')
for (const [k, c] of Object.entries(tally)) console.log(k, c)
