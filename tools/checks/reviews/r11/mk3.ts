import { readFileSync, writeFileSync } from 'node:fs'
const R = import.meta.dir
let s = readFileSync(R + '/fuzz3.ts', 'utf8').replace("'Ea3Fb5Gc7H'", "'Ea3Fb5Gc7H', 'Kd8'")
// a link that breaks off without a backslash of its own, right before another ESC: the glued letters of RC8, known
s = s.replace("const KNOWN = [", "const KNOWN = [new RegExp('\\\\][^\\\\\\\\]*' + WE + WE + '(?:\\\\]|\\\\[|\\\\(B)'), ")
writeFileSync(R + '/fuzz4.ts', s)
