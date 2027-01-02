I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0 for a closed list of words. Whole, and in one case, they are no secret under the name of one: `fail`, `failed`, `pass`, `passed`, `skip`, `skipped`, `ok` and `error` in lower or upper case, and `string`, `number`, `boolean`, `integer`, `object` and `array` in lower case. This holds in a conditional, a JSON pair, an assignment, an option and a call.

Not done: reading a quoted word after `?` as a value in every case. A trial of that rule showed real passwords, so another word there is judged as before.

As a tool password, a cookie, in a connection string or between XML tags such a word of three letters or more is still hidden.
