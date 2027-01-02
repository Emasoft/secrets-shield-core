const m: any = await import('VERSIONS/c938f4b8/core/escape.ts')
const BS = '\\', ESC = '\x1b'
const re = m.TERMINAL_CODE as RegExp
const show = (label: string, s: string) => { re.lastIndex = 0; const all = [...s.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))].map(x => JSON.stringify(x[0])); console.log(label, JSON.stringify(s), '->', all.join(' ') || 'no match') }
console.log(typeof re, Object.keys(m).join(','))
show('written bad end', `AA${BS}u001b]8;;h${BS}u001b${BS}u001b${BS}${BS}BB`)
show('written good end', `AA${BS}u001b]8;;h${BS}u001b${BS}${BS}BB`)
show('real bad end', `AA${ESC}]8;;h${ESC}${ESC}${BS}BB`)
