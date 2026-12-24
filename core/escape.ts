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
const WRITTEN = String.raw`\\{1,16}(?:[uU]001[bB]|x1[bB]|033|e)`
export const TERMINAL_CODE = new RegExp(
  [
    String.raw`(?:\x1b|${WRITTEN})(?:\[[0-9;:]*m|\[[0-9]*K|\(B)`,
    String.raw`\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\|\x9c)`,
    String.raw`${WRITTEN}\][^\\"\r\n\x07\x1b\x9c]*(?:\\{1,16}(?:[uU]0007|x07|007|a)|${WRITTEN}\\{1,32})`,
  ].join('|'),
  'g',
)
// The codes that v0.4.0 knew: written ones with one backslash only, and no written link or character set. readPastCodes reads a text without these too, so that nothing v0.4.0 hid can show.
// WHY a written code with a backslash before it and a double quote behind it, itself bare or written with backslashes, stays: taken out of a string that is nothing but such a code, it left one backslash before the quote that ends the string, and the value ran on into the next member.
const V040_WRITTEN = String.raw`\\(?:[uU]001[bB]|x1[bB]|033|e)\[(?:[0-9;:]*m|[0-9]*K)`
export const V040_CODE = new RegExp(String.raw`\x1b\[[0-9;:]*m|\x1b\[[0-9]*K|\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\|\x9c)|\x1b\(B|(?<!\\)${V040_WRITTEN}|${V040_WRITTEN}(?!\\*")`, 'g')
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
// One code of any kind (colour, cursor, mode, link, character set, two bytes), or its start where the text was cut, with the escape byte real, the one-byte CSI or written with up to eight backslashes.
const ANY_CODE = /(?:\x1b|\\{1,16}(?:[uU]001[bB]|U0000001[bB]|x1[bB]|033|e)|\^\[)(?:\[[0-9;:?<=>!]*[@-~]?|\][^\r\n\x07\x1b\\]*(?:\x07|\x1b\\)?|[()*+#%][0-9A-Za-z]?|[0-9=>c])?|\x9b[0-9;:?<=>!]*[@-~]?/y
/** Where the codes that stand at `at` end: `at` itself when there is none. */
export function endOfCodes(text: string, at: number): number {
  for (;;) {
    ANY_CODE.lastIndex = at
    if (!ANY_CODE.test(text)) return at
    at = ANY_CODE.lastIndex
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
