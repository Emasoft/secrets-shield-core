// The scanner over the text of a .json file (TRDD-4W9L14BF, item 17): the core keeps the document whole, a hidden number is a marker in quotes there, and the file must still come back byte for byte.
import { describe, expect, test } from 'bun:test'

import { alignStretches, finalText, planRedaction, restoreCheck, vaultEntries } from '../redact.ts'

const value = ['Qz7Lm2Kd', 'Xc9Rt4Wb'].join('')
const number = ['8261', '9374', '0526'].join('')
const card = ['4111', '1111', '1111', '1111'].join('')
const PASS = ['pass', 'word'].join('')
const uuid = (i: number): string => `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`
const MARKER = '[JANITOR-' + 'REDACTED:assignment]'

describe('the text of a .json file', () => {
  test('is planned with the values alone, and the plan restores it', () => {
    const doc = `[\n  "API_KEY=${value}",\n  ["${PASS}=",${number},"y"],\n  {"n": ${card}, "${PASS}": "${value}"}\n]\n`
    const { plan } = planRedaction(doc, [], new Set(['secrets', 'cards']))
    expect(plan?.stretches.map(({ value }) => value)).toEqual([value, number, card, value])
    const { entries, slot } = vaultEntries(plan!)
    const uuids = slot.map(uuid)
    const final = finalText(plan!, uuids)
    for (const each of [value, number, card]) expect(final.includes(each)).toBe(false)
    expect(restoreCheck(plan!, final, uuids, (id) => entries[Number(id.slice(0, 8))]?.value ?? null, doc)).toBe(true)
  })

  test('alignStretches leaves out quotes that only the output has, and keeps those of the original', () => {
    expect(alignStretches('["a",1234,"b"]', `["${MARKER}","${MARKER}","b"]`)).toEqual([{ lit: '[' }, { lit: '"' }, { value: 'a', kind: 'assignment' }, { lit: '"' }, { lit: ',' }, { value: '1234', kind: 'assignment' }, { lit: ',"b"]' }])
    expect(alignStretches('["a",1234,"b"]', `["${MARKER}","x","b"]`)).toBe(null)
  })
})
