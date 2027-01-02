const R: Record<string, string> = { NEW: 'VERSIONS/c938f4b8', BEFORE: 'VERSIONS/62f197ed', V050: 'VERSIONS/v050', V040: 'VERSIONS/rel040b' }
const PW = 'pass' + 'word', BS = '\\'
const v = ['mQw7', 'Zk3', 'Xv9qT4wz'].join('')
for (const [n, r] of Object.entries(R)) {
  const p: any = await import(r + '/core/patterns.ts')
  const d = `{"a":"x${BS}t${PW}=${v}"}`
  const a = p.redactDeep({ d, log: v }).value
  const b = JSON.parse(p.redactJsonLine(JSON.stringify({ d, log: v })).text)
  console.log(n, 'rD d', a.d.includes(v) ? 'SHOW' : 'hide', 'log', a.log.includes(v) ? 'SHOW' : 'hide', '| rJL d', b.d.includes(v) ? 'SHOW' : 'hide', 'log', b.log.includes(v) ? 'SHOW' : 'hide')
}
