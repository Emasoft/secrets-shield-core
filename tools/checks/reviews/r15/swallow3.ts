import { FN, VS, j, mask, docs } from './lib.ts'
const E = '\x1b', z = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), sp = (t: string) => [...mask(t, [z])].join(' ')
const T: Record<string, string> = {
  nocode: `use ${z} MIDDLE\ncurl -u API_KEY="${z}" h\nlast`, noCopy: `MIDDLE\ncurl -u API_KEY="${z}" h${E}[0m\nlast`, codeFarAway: `${E}[32mok${E}[0m\nuse ${z} MIDDLE\ncurl -u API_KEY=${z} h\nlast`,
  curlS: `use ${z} MIDDLE\ncurl -s -u API_KEY=${z} h${E}[0m\nlast`, url: `use ${z} MIDDLE\ncurl -H API_KEY=${z} h${E}[0m\nlast`, usrpw: `use ${z} MIDDLE\ncurl -u me:${z} h${E}[0m\nlast`, env: `export API_KEY=${z} MIDDLE\ncurl -u API_KEY=${z} h${E}[0m\nlast`, sshU: `use ${z} MIDDLE\nssh -u API_KEY=${z} h${E}[0m\nlast`,
  curlUhost: `API_KEY=${z}\nMIDDLE\ncurl -u "user=API_KEY=${z}" https://h.io ${E}[0m\nlast`, bearer: `use ${z} MIDDLE\ncurl --oauth2-bearer token=${z} h${E}[0m\nlast`, vend: `use ${z} MIDDLE\ncurl -u ${z} h${E}[0m\nlast`, form: `use ${z} MIDDLE\ncurl -d token=${z} h${E}[0m\nlast`, json: JSON.stringify({ out: `use ${z}`, m: 'MIDDLE', cmd: `curl -u API_KEY=${z} h${E}[0m`, more: 'last' }),
}
for (const [k, t] of Object.entries(T)) for (const f of ['redact', 'redactText', 'redactAll', 'redactJsonLine', 'redactDeep', 'redactBlocks']) { const o = VS.map(v => FN[f]!(v, t)), l = o.map(x => x === null ? 'throws' : (x.includes('MIDDLE') ? 'kept' : 'LOST') + (x.includes('last') ? '' : '+tail')); if (f === 'redact' || new Set(l).size > 1) console.log(k.padEnd(12), f.padEnd(14), VS.map((v, i) => v + ' ' + l[i]).join(' '), docs(t) ? 'docs ' + o.map(x => docs(x ?? '')).join() : ''); }
console.log(sp(FN.redact!('NEW', T.nocode!)!)); console.log(sp(FN.redact!('NEW', T.codeFarAway!)!)); console.log(sp(FN.redact!('V040', T.codeFarAway!)!))
