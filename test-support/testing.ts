// The test functions of this repository: describe, expect and mock are bun:test's own. test also takes an options object {timeoutMs} in front of the body; bun:test takes {timeout} behind it, so this wrapper maps one to the other. Without it bun ignores the option at run time, which leaves the default limit of 5 s on the timing tests.
import { describe, expect, mock, test as bunTest } from 'bun:test'

type Body = Parameters<typeof bunTest>[1]
type Options = { timeoutMs?: number }

function test(name: string, body: Body): void
function test(name: string, options: Options, body: Body): void
function test(name: string, second: Body | Options, third?: Body): void {
  if (typeof second === 'function') bunTest(name, second)
  else bunTest(name, third as Body, { timeout: second.timeoutMs })
}

export { describe, expect, mock, test }
