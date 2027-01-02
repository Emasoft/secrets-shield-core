import { describe, expect, test } from "../../test-support/testing.ts"

import { isGitHash } from "../git-hash"
import { mark, redact } from "../patterns"
import { redactUnlabeled, UNLABELED_KIND } from "../unlabeled"

// WHY this file exists: a commit id has the shape of a legacy 40-hex token, and only its context tells them apart (TRDD-Q1TE8HH4, core issue 19). Ids are repeated from a short piece at run time.
const id = "7c1e9a4f".repeat(5)
const long = "7c1e9a4f".repeat(8)
const M = mark(UNLABELED_KIND)

describe("a git object id is recognised by its context", () => {
  test("what git prints and takes", () => {
    for (const before of ["commit ", "parent ", "tree ", "Merge: ", "HEAD is now at ", "https://api.example.com/x?ref=", "{\x22commit\x22:\x22", "git show ", "git -C /tmp/a log --oneline ", "cd a && git diff HEAD~1 ", "git cherry-pick -x "]) {
      expect(isGitHash(id, before)).toBe(true)
      expect(isGitHash(long, before)).toBe(true)
      expect(redactUnlabeled(before + id).text).toBe(before + id)
    }
  })

  test("the length alone is not enough, nor is a git command that takes a secret or one that ended", () => {
    for (const before of ["", "deploy-tool ", "password is ", "git config github.token ", "git -c http.extraHeader=x ", "git show HEAD; deploy-tool ", "git log\ndeploy-tool ", "digit show ", "precommit "]) {
      expect(isGitHash(id, before)).toBe(false)
      expect(redactUnlabeled(before + id).text).toBe(before + M)
    }
  })

  test("the context alone is not enough: another length or alphabet is not an object id", () => {
    for (const value of [id.slice(1), id + "a", id.toUpperCase(), "k3v9".repeat(10)]) expect(isGitHash(value, "commit ")).toBe(false)
  })

  test("a git word never frees what a named rule hides", () => {
    const token = "gh" + "p_" + "aB3dE5".repeat(6)
    expect(redact(`git show commit ${token}`).text).toBe(`git show commit ${mark("github-token")}`)
    expect(redact(`git show commit API_TOKEN=${id}`).hits).toEqual({ assignment: 1 })
  })
})
