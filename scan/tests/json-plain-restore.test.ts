// The scanner over JSON (TRDD-4W9L14BF, item 17): the core keeps a document whole and writes a hidden number as a marker in quotes. The two texts must still line up, and a restore give the file back byte for byte.
import { describe, expect, test } from 'bun:test'

import type { Pass } from '../../core/pipeline.ts'
import { planJsonl } from '../jsonl.ts'
import { finalText, planRedaction, restoreCheck, vaultEntries, type Plan } from '../redact.ts'

const value = ['Qz7Lm2Kd', 'Xc9Rt4Wb'].join('')
const number = ['8261', '9374', '0526'].join('')
const card = ['4111', '1111', '1111', '1111'].join('')
const PASS = ['pass', 'word'].join('')
const uuid = (i: number): string => `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`
const PASSES: ReadonlySet<Pass> = new Set<Pass>(['secrets', 'cards'])

/** Whether `plan` hides every one of `secrets` in `text` and gives `text` back. */
function restores(text: string, plan: Plan | null, secrets: readonly string[]): boolean {
  if (plan === null) return false
  const { entries, slot } = vaultEntries(plan)
  const uuids = slot.map(uuid)
  const final = finalText(plan, uuids)
  return !secrets.some((secret) => final.includes(secret)) && restoreCheck(plan, final, uuids, (id) => entries[Number(id.slice(0, 8))]?.value ?? null, text)
}

describe('the text of a .json file', () => {
  test('without a hidden number the values are taken alone', () => {
    const doc = `[\n  "API_KEY=${value}",\n  "x",\n  {"n": 1, "${PASS}": "${value}"}\n]\n`
    const { plan } = planRedaction(doc, [], PASSES)
    expect(plan?.stretches.map((stretch) => stretch.value)).toEqual([value, value])
    expect(restores(doc, plan, [value])).toBe(true)
  })

  test('with a hidden number, also in a document inside a string, the file is still redacted', () => {
    const inner = JSON.stringify([`Cookie: session=`, Number(number)])
    for (const [doc, secrets] of [
      [`[\n  "API_KEY=${value}",\n  ["${PASS}=",${number},"y"],\n  {"n": ${card}}\n]\n`, [value, number, card]],
      [JSON.stringify({ body: `[${card}]`, b: `API_KEY=${value}` }), [value, card]],
      [JSON.stringify({ body: `{"card":${card}}`, [PASS]: value }), [value, card]],
      [JSON.stringify({ body: JSON.stringify([`[${card}]`]) }), [card]],
      [JSON.stringify([inner, `API_KEY=${value}`]), [value]],
    ] as const) expect([doc.length, restores(doc, planRedaction(doc, [], PASSES).plan, secrets)]).toEqual([doc.length, true])
  })

  test('two values are two stretches, also beside a number', () => {
    const key = ['-----BEGIN RSA PRIV', 'ATE KEY-----\nProc-Type: 4,ENCRYPTED\n\n', value.repeat(3), '\n-----END RSA PRIV', 'ATE KEY-----'].join('')
    const doc = JSON.stringify([key, Number(card)])
    const { plan } = planRedaction(doc, [], PASSES)
    expect(plan?.stretches.map((stretch) => stretch.value)).toEqual([JSON.stringify(key).slice(1, -1), card])
  })
})

test('a line of a .jsonl file with a hidden number in a document inside a string is redacted', () => {
  for (const [line, secrets] of [
    [JSON.stringify({ body: `[${card}]`, b: `API_KEY=${value}` }), [value, card]],
    [JSON.stringify([JSON.stringify([`Cookie: session=`, Number(number)]), `API_KEY=${value}`]), [value, number]],
  ] as const) {
    const { plan, stats } = planJsonl(`${line}\n`, [], PASSES, 'nonce123')
    expect([stats.causes, restores(`${line}\n`, plan, secrets)]).toEqual([{}, true])
  }
})
