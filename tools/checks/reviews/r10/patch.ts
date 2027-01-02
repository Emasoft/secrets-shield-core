let t = await Bun.file('fuzz.ts').text()
t = t.replace("S.LONGDIG = D\n", "S.LONGDIG = D\nconst light = process.argv[5] === 'light'\nif (light) delete S.LONGDIG\n")
t = t.replace("const generic = ['MIX', 'HEX', 'WEAK', 'WEAKB', 'SLUG', 'LET', 'DIG', 'LONGDIG', 'DOT', 'PUN']", "const generic = ['MIX', 'HEX', 'WEAK', 'WEAKB', 'SLUG', 'LET', 'DIG', 'DOT', 'PUN']")
t = t.replace("pick([D, S.DIG!, '-12.5e3'", "pick([light ? S.DIG! : D, S.DIG!, '-12.5e3'").replace("pick([D, S.DIG!, v()])", "pick([S.DIG!, v()])")
t = t.replace("  const r = judge(t)\n  const key = ", `  const fns = !light ? undefined : n % 7 === 0 ? ['redactAnsi', 'redactBlocks', 'redactDeep'] : isDoc(t) ? ['redactText', 'redact', 'redactJsonLine'] : ['redactText', 'redact']
  const r = judge(t, fns)
  const same = r.length > 0 && judge(t, fns, ['BEFORE']).length === 0
  const noScheme = r.length > 0 && !same && judge(t.replaceAll('://', ' //'), fns).length === 0
  const key = (same ? 'BEFORE-TOO ' : noScheme ? 'SCHEME ' : 'NEW-ONLY ') + `)
t = t.replace('if (c <= 4)', "if (c <= (key.startsWith('NEW') ? 4 : 1))")
await Bun.write('fuzz.ts', t)
