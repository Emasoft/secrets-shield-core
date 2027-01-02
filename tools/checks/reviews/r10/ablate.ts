// scratch copies of NEW, each with one change taken back; findings 1 and 2
import { S, strip } from './lib.ts'
import { cpSync, rmSync } from 'node:fs'
const { GH, NPM, MIX } = S as Record<string, string>, m = '\x1b[m'
const make = async (n: string, file: string, a: string, b: string) => { const d = `${import.meta.dir}/abl-${n}`; cpSync(process.env.VERSIONS + '/1474769d/core', d + '/core', { recursive: true, filter: s => !s.includes('/tests') }); const f = `${d}/core/${file}`, t = await Bun.file(f).text(); if (t.split(a).length !== 2) throw new Error('no single place for ' + n); await Bun.write(f, t.replace(a, () => b)); const p = await import(d + '/core/patterns.ts'); return p }
const V: Record<string, any> = { NEW: await import(process.env.VERSIONS + '/1474769d/core/patterns.ts'), 'limit 30': await make('limit', 'patterns.ts', '[a-z][a-z0-9+.-]{0,90}:', '[a-z][a-z0-9+.-]{0,30}:'), 'no lookahead': await make('look', 'escape.ts', '(?![uU]001[bB])`).join', '`).join') }
const T: Record<string, [string, string]> = { '1a': [`x${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://`, GH!], '1b': [`${NPM!.slice(0, 7)}${m}${NPM!.slice(7)}${m}https://`, NPM!], '2a': [`${GH!.slice(0, 12)}\\u001b]\\u001b\\u001b${GH!.slice(12)}`, GH!], '2b': [`password=${MIX!.slice(0, 7)}\\u001b]\\u001b\\u001b${MIX!.slice(7)}`, MIX!] }
for (const [k, [t, s]] of Object.entries(T)) console.log(k, Object.entries(V).map(([n, p]) => `${n}: ${strip(p.redact(t).text).includes(s.slice(-10)) ? 'visible' : 'hidden'}`).join(' | '))
for (const n of ['limit', 'look']) rmSync(`${import.meta.dir}/abl-${n}`, { recursive: true })
