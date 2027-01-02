// Corrections of the report text; every replacement must match exactly once.
const f = process.argv[2]!; let t = await Bun.file(f).text()
const sub = (a: RegExp, b: string) => { const n = [...t.matchAll(new RegExp(a.source, 'gs'))].length; if (n !== 1) throw new Error(n + ' matches: ' + a.source); t = t.replace(a, () => b) }
sub(/Input, through redactText: a line `\{"m":"<<password.*?It needs text with nothing between the password and `curl`\./, 'Input, through redactText, two lines: `<password><w></password>` and `{"m":"<password=<w>curl -u me:<v>"}`.\nResult for `<v>`: NEW shows it, OLD hides it, V040 shows it. Without the first line all three show it. `<w>curl` is hidden as one value, and the later reading finds no command. Found once in 15,755 texts (mini.ts). It needs text with nothing between the password and `curl`.')
sub(/One of 15,755 texts: a second run of redactAnsi over.*?did not run V040 on it\./, 'Input: `>password=<v>\\u001b[0mhttps://u:<w>@h/p`, with the code written as text, through redactAnsi. The first run of NEW hides both secrets. The second run turns the whole line into stars. OLD and V040 give the same text again, but they show `<v>`. LEADNOTE Found once in 15,755 texts (mini.ts, mini2.ts).')
sub(/402 more places/, '537 more places')
sub(/\| probeA\.ts \| 38 objects/, '| probeA.ts | 36 objects')
sub(/\| probeB\.ts \| 53 texts/, '| probeB.ts | 51 texts')
sub(/LEADNOTE/, process.argv[3]!)
await Bun.write(process.argv[4]!, t)
