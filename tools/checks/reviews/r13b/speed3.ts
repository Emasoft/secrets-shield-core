import { NEW, OLD, V040 } from './lib'
const cpu = (f: () => void) => { const a = process.cpuUsage(); f(); const b = process.cpuUsage(a); return ((b.user + b.system) / 1000).toFixed(0) }
const kind = process.argv[2]!, n = Number(process.argv[3])
const kinds: Record<string, () => string> = { bs: () => '\\'.repeat(n), nl: () => 'ab c\n'.repeat(n / 5), nl1: () => '\n'.repeat(n), win: () => 'C:\\Users\\me\\x '.repeat(n / 14), esc: () => '\x1b[1mab\x1b[0m '.repeat(n / 12), qq: () => '"'.repeat(n), tab: () => 'a\tb '.repeat(n / 4) }
const v = kinds[kind]!()
for (const key of ['x', 'auth', 'token']) for (const [name, L] of [['NEW', NEW], ['OLD', OLD]] as const) console.log(kind, n, key, name, 'deep ms', cpu(() => L.redactDeep({ [key]: v })))
console.log(kind, n, 'line NEW', cpu(() => NEW.redactJsonLine(JSON.stringify({ auth: v }))), 'OLD', cpu(() => OLD.redactJsonLine(JSON.stringify({ auth: v }))), 'V040', cpu(() => V040.redactJsonLine(JSON.stringify({ auth: v }))))
