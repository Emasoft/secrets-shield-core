const N: any = await import('VERSIONS/c938f4b8/core/patterns.ts'), B: any = await import('VERSIONS/62f197ed/core/patterns.ts')
const C: any = await import('VERSIONS/c938f4b8/core/credential-files.ts')
const ESC = '\x1b', PW = 'pass' + 'word'
const v = ['mQw7', 'Zk3', 'Xv9qT4wz'].join(''), w = ['bN4r', 'Tq8', 'Lm2cK7'].join('')
const t = `${v}mysql -p${w}"passwd":"${v}"h:9:a:b:${v}${ESC}[31m`
for (const s of C.credentialSpans(t, () => true, () => true)) console.log('span on the plain text takes ESC:', t.slice(s.start, s.end).includes(ESC), 'kind', s.kind)
for (const [n, m] of [['NEW', N], ['BEFORE', B]] as const) {
  const o = JSON.parse(m.redactJsonLine(JSON.stringify({ a: t })).text).a as string
  console.log(n, 'output keeps ESC:', o.includes(ESC), 'w shown:', o.includes(w))
}
