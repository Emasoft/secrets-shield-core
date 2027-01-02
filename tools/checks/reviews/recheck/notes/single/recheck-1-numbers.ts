const roots = { NEW: 'VERSIONS/c938f4b8', BEFORE: 'VERSIONS/62f197ed', V050: 'VERSIONS/v050', V040: 'VERSIONS/rel040b' }
const ver = process.argv[2] as keyof typeof roots
const { redactText } = await import(roots[ver] + '/core/patterns.ts')
const name = 'pass' + 'word'
const cpu = (f: () => any): [number, any] => { const t = process.cpuUsage(); const out = f(); const d = process.cpuUsage(t); return [Math.round((d.user + d.system) / 1000), out] }
const shapes: Array<[string, (n: number) => string]> = [['name before each number', (n) => '[' + Array.from({ length: n }, (_, i) => '"' + name + '=",' + (1000000 + i)).join(',') + ',"y"]'], ['one name, then a list', (n) => '["' + name + '=",' + Array.from({ length: n }, (_, i) => 1000000 + i).join(',') + ']']]
for (const [label, make] of shapes) { const got: string[] = []; for (const n of [4000, 16000]) { const input = make(n); const [ms, out] = cpu(() => redactText(input)); let left = 0; for (const m of out.text.matchAll(/(?<![0-9])1[0-9]{6}(?![0-9])/g)) left++; got.push(input.length + ' chars: ' + ms + ' ms, hidden ' + (n - left) + ' of ' + n) } console.log(ver + ' ' + label + ' | ' + got.join(' | ')) }
