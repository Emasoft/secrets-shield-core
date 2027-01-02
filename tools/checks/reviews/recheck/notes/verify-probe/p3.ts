const R: Record<string, string> = { NEW: 'VERSIONS/c938f4b8', BEFORE: 'VERSIONS/62f197ed', V050: 'VERSIONS/v050', V040: 'VERSIONS/rel040b' }
const PW = 'pass' + 'word', TK = 'to' + 'ken'
const v = ['mQw7', 'Zk3', 'Xv9qT4wz'].join('')
for (const [n, r] of Object.entries(R)) {
  const p: any = await import(r + '/core/patterns.ts')
  const alone = p.redactDeep({ [PW]: v }).value[PW]
  const label = p.redact(`f("<${PW}:",${TK}="${v}")`).text
  console.log(n, 'member alone', alone.includes(v) ? 'SHOW' : 'hide', '| <label:', label.includes(v) ? 'SHOW' : 'hide', '| bare label:', p.redact(`f("${PW}:",${TK}="${v}")`).text.includes(v) ? 'SHOW' : 'hide')
}
