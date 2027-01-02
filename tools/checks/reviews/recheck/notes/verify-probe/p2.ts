const OLD = await import('VERSIONS/62f197ed/core/patterns.ts'), NEW = await import('VERSIONS/c938f4b8/core/patterns.ts')
const ch = 'abcdefghkmnpqrstuvwxyzABCDEFGH23456789'
const word = (n: number) => Array.from({ length: n - 2 }, () => ch[Math.floor(Math.random() * 38)]).join('') + '7Q'
const tab: string[] = []
for (const lv of [6, 9, 10, 14]) for (const lw of [6, 9, 10, 14]) {
  let old = 0, nu = 0
  for (let i = 0; i < 40; i++) {
    const v = word(lv), w = word(lw), B = btoa('us:' + word(9))
    const x = JSON.stringify({ a: `s://u:${w}@${B}mysql ${w}curl -u:${v}`, auth: B })
    if ((OLD as any).redactText(x).text.includes(v)) old++
    if ((NEW as any).redactText(x).text.includes(v)) nu++
  }
  tab.push(`len v=${lv} w=${lw}: shows BEFORE ${old}/40 NEW ${nu}/40`)
}
console.log(tab.join('\n'))
