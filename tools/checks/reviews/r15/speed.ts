import { P, j, PW, tk, ak, cpu } from './lib.ts'
const v = (i: number) => j('7m4Xv9', '!Tz2') + i.toString(36).padStart(6, 'q'), E = '\x1b', B = '\\', c = `sshpass -p DB_${PW}=`, until = Date.now() + 55000
const S: Record<string, (n: number) => string> = {
  manyArgs: n => Array.from({ length: n }, (_, i) => `${c}'"${v(i)}"' h`).join('\n'), oneLine: n => Array.from({ length: n }, (_, i) => `${c}'${v(i)}${E}[0m' h`).join('; '), asgInArg: n => `sshpass -p '` + Array.from({ length: n }, (_, i) => `${tk}=${v(i)}${E}[0m`).join(' ') + `' h`,
  signs: n => `${c}"'` + '"'.repeat(1) + B.repeat(n * 20) + v(1) + `'" h`, outside: n => `${c}'${v(1)}` + '],'.repeat(n * 10) + `' h`, outside2: n => `${c}'` + '[(:'.repeat(n * 7) + v(1) + `' h`, quotesIn: n => `sshpass -p "DB_${PW}='` + `[\\'`.repeat(n * 7) + v(1) + `'" h`, codesIn: n => `${c}'${v(1)}` + (E + '[0m').repeat(n * 5) + `' h`, written: n => `${c}'${v(1)}` + (B + 'u001b[0m').repeat(n * 3) + `' h`,
  escBytes: n => `${c}'${v(1)}` + E.repeat(n * 20) + `' h`, openLinks: n => `${c}'${v(1)}` + (E + ']8;;').repeat(n * 5) + `' h`, bsArgs: n => Array.from({ length: n }, (_, i) => `${c}${B}"${v(i)}${B}"`).join(' '), nested: n => `sshpass -p '` + `${tk}=`.repeat(n * 4) + v(1) + `${E}[0m' h`, flags: n => `sshpass -p '` + `--${tk} `.repeat(n * 3) + `${E}[0m' h`, blanks: n => `sshpass -p '${tk}` + ' '.repeat(n * 20) + `=${v(1)}${E}[0m' h`, json: n => JSON.stringify(Array.from({ length: n }, (_, i) => ({ a: `${c}'"${v(i)}"' h`, b: `"${v(i)}"` }))),
  noteBs: n => '{"note":"' + (B + B).repeat(n * 40) + '"}',
}
console.log('shape'.padEnd(10), 'chars(4n) | NEW cpu ms n,2n,4n | RC9 n,2n,4n')
for (const [k, g] of Object.entries(S)) { if (Date.now() > until) { console.log('cut at', k); break }
  const N = Number(process.argv[2] ?? 500), T = [g(N), g(2 * N), g(4 * N)], m = (x: 'NEW' | 'RC9', f: string) => { P[x][f](g(50)); return T.map(t => Math.min(cpu(() => P[x][f](t)), cpu(() => P[x][f](t))).toFixed(1)).join(' ') }
  console.log(k.padEnd(10), String(T[2]!.length).padStart(8), '|', m('NEW', 'redact'), '|', m('RC9', 'redact'), k === 'json' ? '| text ' + m('NEW', 'redactText') + ' | ' + m('RC9', 'redactText') : '') }
