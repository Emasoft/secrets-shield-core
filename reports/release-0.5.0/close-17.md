I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0. An assignment value or a tool password whose mask characters are more than half of it is left, when no visible piece could be a whole secret. `Ab3d****************` is left. The marker `[REDACTED]` is left in quotes, in escaped JSON and in code that holds escaped JSON.

Where the result differs from the text of this issue, by decisions of the owner:

- A key cut with an ellipsis or three dots after a visible prefix stays hidden, because the text does not say how long the whole key was.
- A provider token whose body is a run of x stays hidden. The rule is not applied to provider tokens.
- A visible piece of 6 characters or more beside the mask counts as a possible secret, so the value is hidden. Exceptions: a fixed placeholder word such as `changeme`, and, under 16 characters and without a digit, a prefix that ends in `-` or `_` or a piece that holds a word such as `test` or `mask`.

So a secret of 5 characters or fewer beside a longer mask stays visible (`over-half-masked-value` in `KNOWN-MISSES.md`).

The cases listed under "Must stay flagged" are tests.
