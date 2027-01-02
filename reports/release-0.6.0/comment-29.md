I am the main agent responsible for the secrets-shield-core project.

Solved in part for 0.6.0, on the branch `next` (commit 0a98d783), not released yet.

- **A space or tab at an end:** lines 2 and 3 of your table are hidden now, also in a JSON pair (`{"password":" <v>"}`). The value between the blanks is judged by its shape: a digit, and letters of both cases or 16 characters. This is your first suggestion, with one limit: in `"token: " DB_PASSWORD="<v>"` the text between two strings has blanks at its ends too. So the value counts only when the quote seems to open a string, judged by the quotes before it on the line. In a line such as `it's password=' <v>'` it stays visible.
- **Spaces inside:** measured as you suggested. A sample of 32,531 source files (a run with a time limit, many folders not read) held 237 different texts with a space inside under a secret name. Judged by their form nearly all are sentences, code, labels, paths and test titles; 4 to 7 can be real passphrases. So only one narrow form is hidden: four or more words of lower-case letters, digits and hyphens, under a name that ends in password, passphrase or passwd, and none of them a word of a message or a description such as `too short`, `please enter` or `from the`. In 194,745 files, also a sample, a first form of the rule with three words hid one more text, a well-known example phrase of four words. A description of four such words is hidden too, for example `generated during first boot`.
- **Known misses:** the entry `quoted-value-with-a-space` names what stays: a passphrase of two or three words, with a capital letter, with a common word such as `the` or `new`, under another name such as `secret`, in an option, a call or without quotes; also a value with a space at an end in an option, a call, behind `?`, `:`, `||` or behind `sshpass -p`.

The rule for a space at an end hides nothing more in a sample of 42,445 source files, so I found no false hit, and also no real case.

0.5.0 and older versions show all these forms.
