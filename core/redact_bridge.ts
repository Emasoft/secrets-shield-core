// Line-JSON bridge that lets the Python lanes call the secret-shield core (redact + redactHome) on text they are about to send to a remote model.
// WHY it exists (TRDD-TKQ274RE): a consumer sent session transcripts to remote models unredacted. Its lanes are Python, the one redaction rule set is this TypeScript core, so the lanes reach it through this bridge and the rules cannot drift into a second copy. An earlier report tool may vendor this file at a later time (its own bridge speaks the same protocol over its own copy of the core).
// Protocol: one JSON request per stdin line, one JSON response per stdout line, in the same order.
//   {"t": s}                                   -> redact(s)
//   {"op": "home", "t": s, "homes": [...]}     -> redactHome(s, homes)
//   {"op": "both", "t": s, "homes": [...]}     -> redactText(s) first (the old plain walks, then the strings of each line that still is a JSON object or array read as redactJsonLine reads them), then redactHome on its output
//   {"op": "jsonl", "t": s, "homes": [...], "passes": [...]} -> redactJsonLine(s) first, always (a secret behind a JSON escape too; a line that is not JSON goes through redact), then on each decoded string of its output: redactHome when "passes" is absent, else only the passes it names among "cards", "email", "home" (redactHome runs only when "home" is named), on the whole text when it is not JSON; the line stays valid JSON when it was
//   {"op": "all", "t": s, "homes": [...], "passes": [...]} -> redactAll(s, homes, passes): every pass of the pipeline (pipeline.ts) in its own order; "passes" is optional (absent = all four) and, when present, a non-empty array of "secrets", "cards", "email", "home"
//   {"op": "files", "paths": [...]}            -> {"files": [true | false, ...]}: isSecretFile for each path, by its name alone; no file is opened (secrets-shield-core#23)
//   {"op": "ansi", "t": s}                     -> redactAnsi(s): terminal output with escape codes; each on-screen character of a secret becomes "*" and nothing moves
// "unlabeled": true, in a request with no op and in "both", "jsonl" and "all", also hides long tokens that have no name (unlabeled.ts), checksums and commit ids included. Absent or false = off; "home" and "ansi" refuse it.
// Response {"t": <redacted text>, "h": {<kind>: <count>}}; for "both", "jsonl" and "all" the counts of the passes are merged.
// Any failure: ONE line {"error": "<fixed text>"}, exit 2. Nothing else is ever written to stdout.
//
// WHY the input is read as a byte stream and split on "\n" here, not with `for await (const line of console)`: one line is a whole transcript record, which can be several MB, and the line reader is not meant for that.
// WHY every error message is fixed text and never the exception own message: JSON.parse quotes a fragment of the input in its message, and that message could carry a secret to the caller. The caller must fail closed on an error line (TRDD-TKQ274RE: a skipped redaction sends secrets out).

import { redactAnsi } from "./ansi.ts"
import { redactHome } from "./home.ts"
import { addHits, isSecretFile, mapJsonLineNumbers, mapJsonLineStrings, redact, redactJsonLine, redactText, type Hits } from "./patterns.ts"
import { redactCards } from "./cards.ts"
import { ALL_PASSES, isPass, redactAll, type Pass } from "./pipeline.ts"
import { redactUnlabeled } from "./unlabeled.ts"

const decoder = new TextDecoder("utf-8")

// WHY process.stdin and process.stdout and not Bun.stdin and Bun.write (secrets-shield-core release 0.2.1): the bridge ran only under bun. These node APIs behave the same under bun, and a build of this file with `bun build --target=node` then runs under plain node, so a consumer that has no bun can use the release. The write resolves when the data has been handed to the pipe, so the exit after an error line cannot cut it off.
// WHY exit 3 on a failed write (TRDD-T7OEN4ZL): a reader that went away lost the answer, and bun ended with exit 0 as if it had been delivered. The error comes through the callback or as an event, by runtime, so both end here.
const lostReader = (): never => process.exit(3)
process.stdout.on("error", lostReader)
const write = (text: string): Promise<void> => new Promise((resolve) => { process.stdout.write(text, (error) => (error ? lostReader() : resolve())) })

const fail = async (message: string): Promise<never> => {
  await write(JSON.stringify({ error: message }) + "\n")
  process.exit(2)
}

const isJson = (text: string): boolean => {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

const handle = async (line: string): Promise<void> => {
  let request: unknown
  try {
    request = JSON.parse(line)
  } catch {
    return fail("request line is not valid JSON")
  }
  const fields = request as { paths?: unknown; t?: unknown; op?: unknown; homes?: unknown; passes?: unknown; unlabeled?: unknown } | null
  if (fields?.op === "files") {
    const { paths } = fields
    if (!(Array.isArray(paths) && paths.every((path) => typeof path === "string"))) return fail("paths is not an array of strings")
    return write(JSON.stringify({ files: paths.map((path: string) => isSecretFile(path)) }) + "\n")
  }
  const text = fields?.t
  if (typeof text !== "string") return fail("request has no string field t")
  const op = fields?.op
  if (op !== undefined && op !== "home" && op !== "both" && op !== "jsonl" && op !== "all" && op !== "ansi") return fail("unknown op")
  const homes = fields?.homes
  // "ansi" takes no homes: a home rewrite changes the length of the text, and this op must not move anything.
  if (op !== undefined && op !== "ansi" && !(Array.isArray(homes) && homes.every((h) => typeof h === "string"))) return fail("homes is not an array of strings")
  // passes belongs to ops "all" and "jsonl" only: the other ops take no pass set and ignore the field, as they always ignored unknown fields. An empty array is refused: it would return the text unredacted.
  const rawPasses = fields?.passes
  if ((op === "all" || op === "jsonl") && rawPasses !== undefined && !(Array.isArray(rawPasses) && rawPasses.length > 0 && rawPasses.every(isPass))) return fail("passes is not a non-empty array of passes")
  // WHY a wrong use is refused and not ignored: a caller that asks for the opt-in set and does not get it would send out what it meant to hide.
  const unlabeled = fields?.unlabeled
  if (unlabeled !== undefined && typeof unlabeled !== "boolean") return fail("unlabeled is not a boolean")
  if (unlabeled === true && (op === "ansi" || op === "home")) return fail("unlabeled is not supported by this op")
  let out: string
  const hits: Hits = {}
  try {
    if (op === "ansi") {
      const r = redactAnsi(text)
      out = r.text
      addHits(hits, r.hits)
    } else if (op === "all") {
      const passes = rawPasses === undefined ? ALL_PASSES : new Set<Pass>(rawPasses as Pass[])
      const r = redactAll(text, homes as string[], passes)
      out = r.text
      addHits(hits, r.hits)
    } else if (op === "home") {
      const r = redactHome(text, homes as string[])
      out = r.text
      addHits(hits, r.hits)
    } else if (op === "jsonl" && rawPasses !== undefined) {
      // WHY redactJsonLine always runs, whatever passes holds: it judges a value with its key and hides known copies, so a passes value without "secrets" must never leave a secret visible. passes only adds the other passes (cards, email, home) on each decoded string.
      const passes = new Set<Pass>(rawPasses as Pass[])
      const secrets = redactJsonLine(text)
      const line = secrets.text
      addHits(hits, secrets.hits)
      const rest = new Set<Pass>([...passes].filter((pass) => pass !== "secrets"))
      if (rest.size === 0) {
        out = line
      } else {
        const runRest = (value: string): string => {
          const r = redactAll(value, homes as string[], rest)
          addHits(hits, r.hits)
          return r.text
        }
        out = isJson(text) ? mapJsonLineStrings(line, runRest) : runRest(line)
        // WHY numbers too (TRDD-CMR518ZG): a card is often stored as a JSON number, which no walk over the strings reads. Only the cards pass can find something in a number.
        if (rest.has("cards") && isJson(text)) out = mapJsonLineNumbers(out, (number) => {
          const card = redactCards(number)
          addHits(hits, card.hits)
          return card.text
        })
      }
    } else if (op === "jsonl") {
      // WHY redactJsonLine first, then the home pass on each decoded string: redactJsonLine decodes the escapes of the line to find a secret hidden behind them, and a plain-text home rewrite of the raw line could change the escapes or the text around a secret before that pass reads it. The home pass reads each decoded string (mapJsonLineStrings), so a home written with an escaped slash or backslash cannot hide, and a home literal can never rewrite JSON syntax (a quote in it is a character of the string, not the end of it). A line that is not JSON keeps the plain-text home pass on the whole text. mapJsonLineStrings throws a fixed message if the line stops being JSON, and the catch below answers with a fixed text, never with the input.
      const secrets = redactJsonLine(text)
      out = secrets.text
      addHits(hits, secrets.hits)
      if (isJson(text)) {
        out = mapJsonLineStrings(out, (decoded) => {
          const home = redactHome(decoded, homes as string[])
          addHits(hits, home.hits)
          return home.text
        })
      } else {
        const home = redactHome(out, homes as string[])
        out = home.text
        addHits(hits, home.hits)
      }
    } else {
      // WHY redactText for "both" (TRDD-CAZIKQVH): its texts are decoded item texts (scripts/lib/transcript_redact.py redact_texts), and one can carry JSON lines whose secrets sit behind an escape; 16 bench lines came back unchanged under redact. The op without a name keeps redact, as its protocol line says.
      const secrets = op === "both" ? redactText(text) : redact(text)
      out = secrets.text
      addHits(hits, secrets.hits)
      if (op === "both") {
        const home = redactHome(out, homes as string[])
        out = home.text
        addHits(hits, home.hits)
      }
    }
    if (unlabeled === true) {
      // WHY last: it sees only what every other pass left, and a caller that names no "secrets" pass still gets it. In a JSON line it reads each decoded string, as the other passes do.
      const hide = (value: string): string => {
        const r = redactUnlabeled(value)
        addHits(hits, r.hits)
        return r.text
      }
      out = op === "jsonl" && isJson(text) ? mapJsonLineStrings(out, hide) : hide(out)
    }
  } catch (e) {
    return fail("redaction threw " + (e instanceof Error ? e.name : "a non-error"))
  }
  await write(JSON.stringify({ t: out, h: hits }) + "\n")
}

let buffer = ""
let scanFrom = 0
for await (const chunk of process.stdin) {
  buffer += decoder.decode(chunk, { stream: true })
  for (let nl = buffer.indexOf("\n", scanFrom); nl !== -1; nl = buffer.indexOf("\n", scanFrom)) {
    await handle(buffer.slice(0, nl))
    buffer = buffer.slice(nl + 1)
    scanFrom = 0
  }
  scanFrom = buffer.length
}
buffer += decoder.decode()
if (buffer.length > 0) await handle(buffer)
