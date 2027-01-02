import { readFileSync, writeFileSync } from 'node:fs'
const R = import.meta.dir
let s = readFileSync(R + '/time2.ts', 'utf8').replace('[65536, 131072, 262144, 524288]', '[8192, 16384, 32768, 65536, 131072, 262144, 524288]').replace('d > 12000', 'd > 2500').replace("console.log(k", "console.log(k").replace("['redact', 'redactText', 'redactAnsi']", "(process.argv[3] ?? 'redact,redactText,redactAnsi').split(',')")
writeFileSync(R + '/time3.ts', s)
