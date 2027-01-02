// The helper that all timing tests share: a scan that is slow only until it is compiled must be timed at a larger size, not given up as too fast.
import { describe, expect, test } from '../../test-support/testing.ts'

import { ESCAPE_MS, GROWTH_SAMPLES, measureLinear, SIZE_CAP } from './load/timing'

const burn = (ms: number): void => {
  const from = process.cpuUsage()
  for (;;) {
    const used = process.cpuUsage(from)
    if ((used.user + used.system) / 1000 >= ms) return
  }
}
const KB = 1024

describe('measureLinear', () => {
  // The first runs cost more than ESCAPE_MS at every size, as code that is not compiled yet does.
  const slowAtFirst = (cost: (size: number) => number) => {
    let runs = 0
    return (text: string): number => {
      burn(runs++ < GROWTH_SAMPLES + 2 ? ESCAPE_MS * 2 : cost(text.length))
      return text.length
    }
  }
  const make = (size: number): string => 'x'.repeat(size)

  test('a linear scan that is fast once it is compiled is timed at a larger size', { timeoutMs: 60000 }, () => {
    const t = measureLinear(slowAtFirst(size => size / (128 * KB)), make, 16 * KB, 128 * KB)
    expect({ verdict: t.verdict, bigSize: t.bigSize }).toEqual({ verdict: 'linear', bigSize: 1024 * KB })
  })

  // This verdict uses every round, so the scan is kept cheap (16 ms at the size that decides) and the time limit is long: at a load of 110 the test took 67 s, nearly all of it waiting for a core.
  test('a quadratic scan is still found after the sizes grew', { timeoutMs: 240000 }, () => {
    const t = measureLinear(slowAtFirst(size => (size / (256 * KB)) ** 2), make, 16 * KB, 128 * KB)
    expect({ verdict: t.verdict, bigSize: t.bigSize }).toEqual({ verdict: 'superlinear', bigSize: 1024 * KB })
  })

  test('a scan that stays too fast up to the largest size is no pass', { timeoutMs: 60000 }, () => {
    const t = measureLinear(slowAtFirst(() => 0), make, 16 * KB, 128 * KB)
    expect({ verdict: t.verdict, isAtCap: t.bigSize * 8 > SIZE_CAP }).toEqual({ verdict: 'escaped', isAtCap: true })
  })
})
