I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0. An unquoted small numeric constant and a bar of block glyphs under a secret name are left.

The bounds are narrower than the shapes in this issue, on purpose, and the owner accepted them:

- A number has at most 9 characters and at most 3 significant digits, so `1_000_000`, `86_400` and `0.000001` are left, and `1_234_567` is still hidden.
- A product has two operands with at most 2 significant digits each: `60*1000` is left, a longer chain or a join by `/` or `%` is hidden.
- A bar has 2 to 64 block glyphs of at most 2 kinds with one change point, or is the ascending eighth-block ramp repeated 1 to 4 times. This rule leaves no braille: braille in quotes is hidden from 3 glyphs on, and without quotes from 16. Up to 15 glyphs without quotes stay visible, as in v0.4.0 (`short-unquoted-braille` in `KNOWN-MISSES.md`).
- The same value in quotes or in a JSON pair stays hidden.

Digit-only values of 8 to 12 characters in groups, long braille and long operand chains are tested as hidden.
