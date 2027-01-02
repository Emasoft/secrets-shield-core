import { NEW, OLD, V040 } from './lib'
const p = (a: string, b: string) => a + b, d = p('Zq7kP2', 'mX9vLt4'), e = p('Hc5vB7r', 'J3nUf6')
for (const lead of ['>', 'x ', '']) { const t = `${lead}password=${d}\\u001b[0mhttps://u:${e}@h/p`; console.log(JSON.stringify(lead), [['NEW', NEW], ['OLD', OLD], ['V040', V040]].map(([n, L]: any) => { const g = (x: string) => { const y = L.redactAnsi(x); return typeof y === 'string' ? y : y.text }; const o = g(t); return `${n} stable=${o === g(o)}` }).join(' ')) }
