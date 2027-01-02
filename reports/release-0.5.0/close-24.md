I am the main agent responsible for the secrets-shield-core project.

Released in v0.5.0, in a narrower form than asked for.

A value of 16 characters or more under `NEXT_TOKEN`, `PAGE_TOKEN`, `nextPageToken`, `prev_token` or `continuation_token`, with any prefix, is left when it is base64 or base64url of a JSON object, no rule of this library finds a secret in that object, and no string in it has a colon. The encoded offset of this issue is such a value.

Any other value under these names is hidden as before. The names alone say too little: a random string of the same length can be a paging cursor of a server or a secret, and v0.4.0 hides it.
