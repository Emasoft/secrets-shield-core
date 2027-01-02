// NEW's redact over the files written here; prints only the file, line number and whether the line belongs to the F9b fixtures
const p: any = await import('VERSIONS/c938f4b8/core/patterns.ts')
const { readFileSync } = await import('node:fs')
const dir = import.meta.dirname + '/..'
for (const f of ['verify.md', 'verify.ts', 'verify-light.txt', 'verify-speed.txt', 'verify-scan.txt']) {
  const text = readFileSync(`${dir}/${f}`, 'utf8') as string
  const out = p.redact(text).text as string
  const a = text.split('\n'), b = out.split('\n')
  const changed = a.length === b.length ? a.map((l, i) => (l === b[i] ? 0 : i + 1)).filter(Boolean) : ['line-count-differs']
  console.log(f, 'changed lines:', changed.join(',') || 'none')
}
