// A long run of backslashes under a judged name that is no secret name: one version, one entry point per process.
import { NEW, OLD, V040, NOA } from './lib'
const L = ({ NEW, OLD, V040, NOA } as any)[process.argv[2]!], fn = process.argv[3]!, key = process.argv[4]!, n = Number(process.argv[5])
const doc = { [key]: '\\'.repeat(n) }, a = process.cpuUsage()
if (fn === 'deep') L.redactDeep(doc); else L.redactJsonLine(JSON.stringify(doc))
const b = process.cpuUsage(a); console.log(process.argv.slice(2).join(' '), 'CPU ms', ((b.user + b.system) / 1000).toFixed(0))
