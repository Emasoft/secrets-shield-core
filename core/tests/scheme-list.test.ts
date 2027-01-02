// A list of URL beginnings in a pattern is no URL with a password (secrets-shield-core#59, #69).
import { describe, expect, test } from "../../test-support/testing.ts"
import { redact, redactJsonLine, redactText } from "../patterns"

const at = "@"
const pw = ["qZ7Lm", "Kd2w"].join("")

describe("lists of URL beginnings", () => {
  test("a list in a shell case or a regex stays as it is", () => {
    for (const text of [
      `http://*|https://*|git${at}*|ssh://*|file://*) _src_url="$SRC_REPO`,
      `if [[ ! "$URL" =~ ^(https://|git://|ssh://|git${at}) ]]; then`,
      `^(http://|https://|git${at})`,
      `(ftp://.*|HTTPS://.*|git${at}.*)`,
    ]) {
      expect(redact(text)).toEqual({ text, hits: {} })
      expect(redactText(text).text).toBe(text)
      const line = JSON.stringify({ c: text })
      expect(redactJsonLine(line).text).toBe(line)
    }
  })

  test("a password in or behind such a list is hidden as before", () => {
    for (const text of [
      `http://*|https://joe:${pw}${at}h`,
      `http://a|https://${pw}|git${at}h`,
      `http://joe://${pw}${at}h`,
      `http://joe://git${at}h`,
      `http://*|https://*|git${at}*|https://joe:${pw}${at}h`,
      `http://joe:|${pw}${at}h`,
      `http://joe:*|git${at}h`,
    ]) expect([text, redact(text).hits["url-password"]]).toEqual([text, 1])
    for (const text of [`http://*|https://joe:${pw}${at}h`, `http://a|https://${pw}|git${at}h`, `http://joe://${pw}${at}h`]) expect(redact(text).text).not.toContain(pw)
  })

  test("a list longer than the bound is hidden", () => {
    const list = (n: number) => `http://*|https://${"*|".repeat(n)}git${at}h`
    expect(redact(list(90)).hits).toEqual({})
    expect(redact(list(200)).hits).toEqual({ "url-password": 1 })
  })
})
