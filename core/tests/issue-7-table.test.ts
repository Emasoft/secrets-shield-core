import { describe, expect, test } from "../../test-support/testing.ts"

import { redact, redactDeep, redactText } from "../patterns"
import { redactAll } from "../pipeline"

// WHY this file exists: secrets-shield-core#7 lists 42 command shapes that were probed on v0.1.2 (10 hidden, 32 visible). This is that table, row by row, so the issue closes on its own cases and not on ours.
// PW, HEX32 and the like stand for the placeholders of the issue; the values are assembled at run time. One row differs from the issue: the command name in front of API_KEY= has an underscore added.
const VALUES: Record<string, string> = {
  PW: "hunter2" + "secret9",
  HEX32: "7c1e9a4f".repeat(4),
  HEX40: "7c1e9a4f".repeat(5),
  HEX64: "7c1e9a4f".repeat(8),
  B64A: "Qz7Lm2Kd".repeat(5).slice(0, 36),
  B64B: "Qz7Lm2Kd".repeat(6).slice(0, 43) + "=",
  AWS40: "Qz7L/2Kd".repeat(5),
  B36: "k3v9x2".repeat(6),
  JWT: ["eyJ" + "hbGciOiJIUzI1NiJ9", "eyJ" + "zdWIiOiIxMjM0NTY3ODkwIn0", "dBjftJeZ4CVPmB92K27uhbUJU1p1r"].join("."),
}
type Row = [string, keyof typeof VALUES & string]

const HIDDEN: Row[] = [
  ["password=@", "PW"], ["export API_TOKEN=@", "HEX32"], ["Authorization: Bearer @", "B64A"], ["https://bob:@@host.example.com/x", "PW"], ["{\x22password\x22:\x22@\x22}", "PW"],
  ["Server=h;User Id=u;Pass" + "word=@;", "PW"], ["Authorization: Basic @", "B64B"], ["Authorization: token @", "HEX40"], ["@", "JWT"], ["https://oauth2:@@host.example.com/x.git", "B64A"],
  ["mysql -u root --password=@ app", "PW"], ["mysql -u root --password @ app", "PW"], ["mysql -u root --password \x27@\x27 app", "PW"], ["tool --api-key=@ run", "HEX32"], ["tool --token @ run", "HEX32"],
  ["tool --secret @ run", "B64A"], ["sudo_ API_KEY=@ node app.js", "HEX32"], ["cd app; DB_PASSWORD=@ npm start", "PW"], ["echo user=bob password=@", "PW"],
  ["PGPASSWORD=@ psql -h db app", "PW"], ["echo \x22db: {user: app, password: @}\x22 > cfg.yml", "PW"], ["curl -H \x22X-Api-Key: @\x22 https://api.example.com", "HEX32"],
  ["curl \x22https://collect.example.net/log?db_password=@&user=admin\x22", "PW"], ["curl \x22https://api.example.com/v1/items?api_key=@\x22", "HEX32"], ["https://api.example.com/cb?access_token=@&state=1", "B64A"],
  ["https://collect.example.net/log?db_password=@&user=admin", "PW"], ["echo \x22machine api.example.com login me password @\x22 >> ~/.netrc", "PW"], ["aws configure set aws_secret_access_key @", "AWS40"],
  ["mysql -u root -p@ app", "PW"], ["sshpass -p \x27@\x27 ssh deploy@host.example.com", "PW"], ["docker login -u me -p @ registry.example.com", "PW"], ["curl -" + "u admin:@ https://api.example.com/v1", "PW"],
  ["openssl enc -aes-256-cbc -k @ -in a.txt -out a.enc", "PW"], ["curl -H \x22Cookie: session=@\x22 https://app.example.com", "B64B"],
]
const OPT_IN: Row[] = [["deploy-tool @", "HEX40"], ["deploy-tool @", "AWS40"], ["deploy-tool @", "HEX32"], ["deploy-tool @", "HEX64"], ["deploy-tool @", "B64B"], ["deploy-tool @", "B36"], ["X=@ ./run.sh", "B64B"]]

// The first @ alone, or the one between the colon and the host of a URL, is the value.
const build = ([shape, kind]: Row): { text: string; value: string } => {
  const value = VALUES[kind] ?? ""
  return { text: shape.replace("@", value), value: value.replace(/=$/, "") }
}

describe("the 42 shapes of secrets-shield-core#7", () => {
  test("the table holds 42 rows", () => {
    expect(HIDDEN.length + OPT_IN.length + 1).toBe(42)
  })

  for (const row of HIDDEN) {
    test(`hidden: ${row[0]} (${row[1]})`, () => {
      const { text, value } = build(row)
      expect(redact(text).text.includes(value)).toBe(false)
      expect(redactText(text).text.includes(value)).toBe(false)
      expect(JSON.stringify(redactDeep({ command: text }).value).includes(value)).toBe(false)
    })
  }

  for (const row of OPT_IN) {
    test(`hidden only with the option unlabeled: ${row[0]} (${row[1]})`, () => {
      const { text, value } = build(row)
      expect(redact(text).text).toBe(text)
      expect(redactAll(text, [], undefined, { secrets: { unlabeled: true } }).text.includes(value)).toBe(false)
    })
  }

  test("visible by an accepted miss (weak-word-value): password=shortpassword", () => {
    expect(redact("password=shortpassword").hits).toEqual({})
  })
})
