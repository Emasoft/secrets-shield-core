// WHY: one shared definition so the redaction pass and its tests cannot disagree on what counts as a terminal code.
// WHY the written forms (TRDD-Z5T7IXAW, OPEN DEFECTS 2026-12-19 item 1): serialized text carries a code as the text backslash-u001b (or U001B), x1b, 033 or e, with no ESC byte,
// so a password value after such a code stayed visible. They are matched like the real codes, so the pass strips and re-appends them the same way.
// WHY links and the charset switch in written form too (TRDD-3NELS1QH): redactText reads a JSON line as plain text first. With `\u001b]8;;` or `\u001b(B` inside a token it hid the first piece and left the rest.
// The text of a written link ends at a backslash or a double quote: the end code starts with the one, and the other ends the JSON string.
// WHY the charset switch (TRDD-Z5T7IXAW, ISSUE 18 SPEC 2026-12-19): tput sgr0 in xterm prints ESC ( B, and jev-auto-allow measured a token right after it left visible,
// because the B glues to the token and no word boundary is left. Only that measured shape is stripped and re-appended like a colour code;
// other designators are not matched (scope set by the main agent 2026-12-19). A (B without ESC is ordinary text such as (B) and is never matched.
// WHY up to sixteen backslashes: a JSON document inside a JSON string doubles each one, and the walk goes four documents deep. One left behind cuts the token again, or stands before the quote that ends the string: the quote
// then reads as a part of a password, and the document inside was broken. WHY a bound: a run without one is read again from each of its places.
// WHY no backslash before it: of a longer run one would be left, and it would take the character behind the code with it. (BEHIND_LINK has the one place where a backslash may stand before it.)
const WRITTEN_ESC = '(?:[uU]001[bB]|x1[bB]|033|e)'
const WRITTEN_START = String.raw`\\{1,16}${WRITTEN_ESC}`
const WRITTEN = String.raw`(?<!\\)${WRITTEN_START}`
// The written ESC \ at the end of a link. WHY at most twice the backslashes of its ESC: a code written with n of them writes its own backslash with 2n, and the next one opens the escape behind the link (`\u001b\\\n`).
// Taken too, it left a bare `n` that went with the secret, and the line was no JSON.
// WHY three ends: a link that another written ESC breaks off (`\u001b]8;;h\u001b\u001b[0m`) has no backslash of its own, and with the one of the next escape taken half of that escape was left and the line was no JSON. It ends before a
// code that follows, and takes a second ESC that starts none with it: left there, that ESC cut the secret around the link.
// WHY the second ESC alone only as `\u001b`: in `\e]8;;h\e\ey...` the letter behind the last backslash is the first one of a JWT, and with it gone no rule knew the token. Any form of it is taken when the backslash of the end follows.
const WRITTEN_END = Array.from({ length: 16 }, (_, i) => {
  const n = 16 - i
  const esc = String.raw`\\{${n}}${WRITTEN_ESC}`
  const json = String.raw`\\{${n}}[uU]001[bB]`
  // WHY the breaks first: of two backslashes before the next ESC the last form would take one.
  return String.raw`${esc}(?=${esc}(?:\[[0-9;:]*[mK]|\(B|\]))|${esc}${esc}\\{${2 * n}}(?![uU]001[bB])|${json}${json}|${esc}\\{1,${2 * n}}(?![uU]001[bB])`
}).join('|')
const COLOUR = String.raw`(?:\[[0-9;:]*m|\[[0-9]*K|\(B)`
const WRITTEN_LINK = String.raw`\][^\\"\r\n\x07\x1b\x9c]*`
const WRITTEN_BEL = String.raw`\\{1,16}(?:[uU]0007|x07|007|a)`
// The written codes right behind a link that ends with ESC and a backslash. That backslash is no part of theirs, so they are read together with the link. WHY: WRITTEN refuses a code behind a backslash, and a secret with such a code
// behind its link was not hidden when its quote never closed. WHY not a look back for the link: it took 1.6 s on 1 MB of backslashes, this takes 0.05 s.
const BEHIND_LINK = String.raw`(?:${WRITTEN_START}(?:${COLOUR}|${WRITTEN_LINK}(?:${WRITTEN_BEL}|${WRITTEN_END})))*`
export const TERMINAL_CODE = new RegExp(
  [
    String.raw`(?:\x1b|${WRITTEN})${COLOUR}`,
    String.raw`\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\${BEHIND_LINK}|\x9c)`,
    String.raw`${WRITTEN}${WRITTEN_LINK}(?:${WRITTEN_BEL}|(?:${WRITTEN_END})${BEHIND_LINK})`,
  ].join('|'),
  'g',
)
// The codes that v0.4.0 knew: written ones with one backslash only, and no written link or character set. readPastCodes reads a text without these too, for the values that v0.4.0 hid because it did not know the other codes.
// WHY a written code with another backslash before it stays: v0.4.0 took one of the two, and the one left joined what stood behind the code, a quote for instance, so the string did not end and the line was no JSON.
const V040_WRITTEN = String.raw`\\(?:[uU]001[bB]|x1[bB]|033|e)\[(?:[0-9;:]*m|[0-9]*K)`
export const V040_CODE = new RegExp(String.raw`\x1b\[[0-9;:]*m|\x1b\[[0-9]*K|\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\(?:${V040_WRITTEN})*|\x9c)|\x1b\(B|(?<!\\)${V040_WRITTEN}`, 'g')
// WHY: the pass must see the text a reader sees, and the index map is what puts each mark back on the raw input.
export function stripTerminalCodes(text: string, codes: RegExp = TERMINAL_CODE): { clean: string; at: number[] } {
  let clean = ''
  const at: number[] = []
  let from = 0
  for (const code of text.matchAll(codes)) {
    const start = code.index ?? 0
    for (let i = from; i < start; i++) {
      clean += text[i]
      at.push(i)
    }
    from = start + code[0].length
  }
  for (let i = from; i < text.length; i++) {
    clean += text[i]
    at.push(i)
  }
  return { clean, at }
}
// One code that is not a link (colour, cursor, mode, character set, two bytes), or its start where the text was cut, with the escape byte real, the one-byte CSI, or written with up to sixteen backslashes or as ^[.
// A link needs its end, or it stops right behind its number, where a shell word ends at the `;`: without one it would run over the password behind it, and be read again from each `^[]` of a long line.
const ANY_CODE = /(?:\x1b|\\{1,16}(?:[uU]001[bB]|U0000001[bB]|x1[bB]|033|e)|\^\[)(?:\[[0-9;:?<=>!]*[@-~]?|[()*+#%][0-9A-Za-z]?|[0-9=>cDEHMZ]|\][0-9]{0,4}$)?|\x9b[0-9;:?<=>!]*[@-~]?/y
const LINK_CODE = new RegExp(String.raw`(?:${TERMINAL_CODE.source})|\^\[\][^\r\n^\\]*\^(?:G|\[\\)`, 'y')
/** Where the codes that stand at `at` end: `at` itself when there is none. */
export function endOfCodes(text: string, at: number): number {
  for (;;) {
    LINK_CODE.lastIndex = ANY_CODE.lastIndex = at
    if (LINK_CODE.test(text)) at = LINK_CODE.lastIndex
    else if (ANY_CODE.test(text)) at = ANY_CODE.lastIndex
    else return at
  }
}
/**
 * Whether `value` is terminal codes and nothing else. WHY (the janitor on 0.5.0-rc7): in `sshpass -p<code> <v>` the code stands where the password is read. Taken for one it was hidden, and in JSON inside JSON, where it is
 * written with ten characters, looked for everywhere else: the marker in its place cut the next secret in two pieces that no rule takes.
 */
export function isOnlyCodes(value: string): boolean {
  return value !== "" && endOfCodes(value, 0) === value.length
}
// WHY: a text without ESC cannot hold a terminal code, so the cheap includes test skips the pattern on most lines.
// WHY the backslash too (TRDD-Z5T7IXAW): a written code (backslash-u001b, x1b, 033, e) holds no ESC byte, only a backslash, so a text with either one goes on to the pattern.
export function hasTerminalCode(text: string): boolean {
  return (text.includes(String.fromCharCode(27)) || text.includes(String.fromCharCode(92))) && text.search(TERMINAL_CODE) >= 0
}
