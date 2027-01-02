const f = process.argv[2]!; const l = (await Bun.file(f).text()).split('\n')
if (!l[38]!.startsWith('Input, through redactText: a line') || !l[39]!.startsWith('Result for')) throw new Error('lines moved')
l[38] = 'Input, through redactText, two lines: `<password><w></password>` and `{"m":"<password=<w>curl -u me:<v>"}`.'
l[39] = 'Result for `<v>`: NEW shows it, OLD hides it, V040 shows it. Without the first line all three show it. `<w>curl` is hidden as one value, and the later reading finds no command. Found once in 15,755 texts (mini.ts). It needs text with nothing between the password and `curl`.'
let t = l.join('\n'); const a = 'V040 0 by the code (V040 was not run on this list)'; if (!t.includes(a)) throw new Error('no 4.1')
t = t.replace(a, () => 'V040 0 (V040 was run on 12 of them under 5 names)')
await Bun.write(f, t)
