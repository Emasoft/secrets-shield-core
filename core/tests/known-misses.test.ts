// WHY this file exists: each test below pins ONE secret the shield knowingly does not hide today (the entries of ../KNOWN-MISSES.md), so a
// change that starts hiding it turns the test red instead of passing unnoticed. A test that goes red because the miss was FIXED is not a
// regression: turn it into a positive test (assert the hit, in patterns.test.ts) and delete its entry from ../KNOWN-MISSES.md in the SAME
// commit, because tools/tests/known-misses-list.test.ts fails when an entry and its test do not match by name. Titles starting with
// KNOWN DEFECT are open defects with their own card (not accepted misses): they follow the same rule when the card is fixed.
// The fakes are fixed, assembled at run time where they start with a vendor prefix, and checked for length and alphabet, so the miss is
// proved on a value of the shape the entry names. No assertion prints a fake: they compare booleans.
import { describe, expect, test } from '../../test-support/testing.ts'

import { redactAnsi } from '../ansi'
import { countOf, mark, redact, redactBlocks, redactDeep, redactJsonLine, redactText } from '../patterns'
import { redactAll } from '../pipeline'
import * as ai from '../rules/ai'
import * as cloud from '../rules/cloud'
import * as codeHosts from '../rules/code-hosts'
import * as devServices from '../rules/dev-services'
import { buildKnownIndex, redactKnownDeep } from '../known'
import * as keyMaterial from '../rules/key-material'
import * as messaging from '../rules/messaging-payments'
import type { Rule } from '../rules/rule'

const j = (...parts: string[]) => parts.join('')
const BS = '\\'
const ESC = String.fromCharCode(27)

// Every fake goes through fake(): a value under 8 characters, or one used twice, stops the file from loading, so two tests never share a value.
const registered = new Set<string>()
const fake = (value: string): string => {
  if (value.length < 8 || registered.has(value)) throw new Error(`a fake of ${value.length} characters is too short or used twice`)
  registered.add(value)
  return value
}

const shown = (text: string, piece: string): boolean => redact(text).text.indexOf(piece) !== -1
const hidden = (text: string, piece: string): boolean => {
  const done = redact(text)
  return done.text.indexOf(piece) === -1 && countOf(done.hits) > 0
}
const hiddenAs = (text: string, piece: string, kind: string): boolean => {
  const out = redact(text).text
  return out.indexOf(piece) === -1 && out.indexOf(mark(kind)) !== -1
}
// A failing check names its case: the message reads "<label>: false" against "<label>: true".
const check = (label: string, ok: boolean): void => {
  expect(`${label}: ${ok}`).toBe(`${label}: true`)
}

describe('known misses: formats and names the shield does not hide on their own', () => {
  test('KNOWN MISS standalone-github-legacy-40hex: a bare 40-hex legacy GitHub token is not hidden, the same token after its name is', () => {
    const token = fake('1a36494e24f084b17d16799053515679a1f2b37d')
    expect(/^[0-9a-f]{40}$/.test(token)).toBe(true)
    expect(shown(`see ${token} here`, token)).toBe(true)
    const frames = [`GITHUB_TOKEN=${token}`, `{"GITHUB_TOKEN": "${token}"}`, `Authorization: token ${token}`, `https://x-access-token:${token}@github.com/o/r`]
    for (const frame of frames) check(`hidden in ${frame.slice(0, 14)}`, hidden(frame, token))
  })

  test('KNOWN MISS standalone-aws-secret-40: a bare 40-character AWS secret access key is not hidden, the same key after its name is', () => {
    const secret = fake('qK6pIv+yiGnRiQUuHm/wDkZ9zDAlQnXPqTYQB6uP')
    expect(/^[A-Za-z0-9/+]{40}$/.test(secret)).toBe(true)
    expect(shown(`see ${secret} here`, secret)).toBe(true)
    const frames = [`aws_secret_access_key=${secret}`, `AWS_SECRET_ACCESS_KEY=${secret}`, `aws_secret_access_key = ${secret}`, `aws_secret_access_key: ${secret}`, `{"SecretAccessKey": "${secret}"}`]
    for (const frame of frames) check(`hidden in ${frame.slice(0, 14)}`, hidden(frame, secret))
  })

  test('KNOWN MISS standalone-aws-session-token: a bare AWS session token with no leading shape is not hidden, the same token after its name is', () => {
    const token = fake('XD2VDLm5zZWEc3LAmvml62YWLPYd09HBRJE1PwdiPYwNwphxzT24tO5a4KMVoEcAH8beue4EiyRNWswi9ph1CZ+rXg35gK1PLPsdExbURUn/Bi6CVu5IoYprM51MSOYr03Vv7B/gzx019U87P5SI2PLAOW+ZegTczss58nAO8gtkcb2lxM45B50Z6aZRWeTSuatGYrBx6F3zNYij5IIM1hGv2thtKMQLAZk/v9iuYfAk3AYpI9DYjq69Bs2eug3gyF5P6y6SmH/vmQ9EFTlfQuykyfmuNEQf4DHDEx39MeLsWngb1CuQDsbv/klyLn+RJxrge+kM6fZmeVQPDfVtWrXEhLyXwKhJHMgL')
    expect(/^[A-Za-z0-9/+]+$/.test(token)).toBe(true)
    expect(token.length >= 100).toBe(true)
    expect(shown(`see ${token} here`, token)).toBe(true)
    const frames = [`aws_session_token=${token}`, `AWS_SESSION_TOKEN=${token}`, `export AWS_SESSION_TOKEN="${token}"`, `{"SessionToken": "${token}"}`, `X-Amz-Security-Token: ${token}`]
    for (const frame of frames) check(`hidden in ${frame.slice(0, 14)}`, hidden(frame, token))
  })

  test('KNOWN MISS standalone-google-client-secret-without-prefix: a bare 24-character Google client secret without its prefix is not hidden, with the prefix it is', () => {
    const secret = fake('8VvUy5SlMYQHCO8CCZcfHr4N')
    expect(/^[A-Za-z0-9_-]+$/.test(secret)).toBe(true)
    expect(secret.length >= 20).toBe(true)
    expect(shown(`see ${secret} here`, secret)).toBe(true)
    expect(hiddenAs(`see ${j('GOC', 'SPX-')}${secret} here`, secret, 'google-oauth-client-secret')).toBe(true)
    expect(hidden(`client_secret=${secret}`, secret)).toBe(true)
  })

  test('KNOWN MISS google-refresh-legacy-single-slash: a legacy Google refresh token starting 1/ is not hidden, with the current 1//0 start it is', () => {
    const tail = fake('ZljnwHTzmtvR1i5s5qOFB4v8_iLd2pLhIKBcAT51rbhtW')
    expect(shown(`see 1/${tail} here`, `1/${tail}`)).toBe(true)
    expect(hiddenAs(`see 1//0${tail} here`, tail, 'google-oauth-refresh-token')).toBe(true)
    expect(hidden(`refresh_token=1/${tail}`, tail)).toBe(true)
  })

  test('KNOWN MISS google-access-over-2048: the part of a Google access token past its 2048-character first segment stays visible', () => {
    const secret = fake('qITo5aijI6j45N4_KZWLWAeL5svVVrQ8i629WOk6WqS29Hoo-XmrQdCGRS8lUhPHdvIUjwEeo1qK59wU81_D2bofC7d-BvkT053udPEPoNa_YUdJigO6mmvMIlClFrJmqK6zGOF2tIjeEKIIZ4mkbArQP2dEF0_wwbKt7IO1EbuBFRUxw5BAqm06aDEuZQeXZHp_YPBkvE7ZmkWo7ehC3lV6-duTVzOFMg6rxsgMWohkKhNGd22z0ABDp9aM9e2PXyvE_jePNK9dmMO6D4I5Nc4qG_XORpXO35Un48QneeT3y6jw5yNmYHlIXB1lcwHnEhJ8yKkK9APC_owXOJxjLILFKfNGtAYY7aIHRP3PAbsU1-wjrA5e3CYhytHOyUqVM7bCcphPTYsVo_2A1Bliv-aqrDybJgFTVsnPicfja0rd7ocrT4rhdp1k2R-E8jjmhORBw8IDZCzafmZZozCJdyvu84X4phPsNWzcvNDt9fuePWZev5rglJX8yuvAQ8BglqR0emnomqawbKmAAcsJ9PVZig2IftIPVcjPyj8ky54LSekxdoeqlNmNld3uIv5oFN8M57GWraMjkuFSP_bvL-1M8RWX7qgZeG1Dz0vJ7CI70DDCqY6BmmDZMV8Ke3lv_FwLbAEnSa7dHDSgzRjZbaZHaQvCu42u4oa9b_UYcrD9bAScj3NogHaTohCUewVqFWdPcgUWZxAmv8PBr6eLBpyxi76ilMTmd47RtV3cIDE8TZMAPt2peglIPgKJaEusDX7euIhZ5JEjBj2OIMXH6eyUJxTHb37ipR2Iixp47Kcb7DDV791Q9JBEw5qbm50c8sb1nsVLd_qDzo0pw6dN6Hs8USn72fsELWNd_0KG2BbzxlyenULg6J6S9hifV5QfXlNxSTPY87OS0rEYHTPCUjjIJOAy9rgOjoDIuPTy0ImIYNx1j94-leWSvbG0IzytvmH0wlQ9lbscBv8nKgvZwR0PxULF65cH1SesDuge2f9Y7YEOycliVbrFVLpjnBEdt3F6-oiIaUkuhtlzSVVBNHDXTbYX25VlZVF3k5tku49ZgcPB38YUs00ufMizBTs4Wo_qh83jG5mU0KCxV9mKvOMEE59e_-1Wt0hH8eGHJdDQfZjnnNR9i2icXsCn6hddFjrIzx_Q0dPLDSiu5tmPg3Kg4dhoeVAwCMu8368uNwaJnbwv2Ni1DY4zjFdQ_oYYhJflPufc7aTtQjSrqHgf2PGtuSB57PvSzUy8qjX39nWOu89TxIgag60kEFce8rFy-_zkUFygTvl7aApH3H9of64QM3hLHg85Jx3AlM9hU5ibAEs4qAzsIyhHRsdpF29n1UhuEi16iTMwxKfQcCVQXNmN7XvhcyWnfcdzgkwk1lWab9LFoM95l6FoqNDH34aJALLljEI4RDSxkce6lkXotGKrZLyyitFD_8CEjvwgHVOOAZffeurfJYXmtWZ37NH-KWNNIXqYcYC1azIojvH2IzUQq5lIUFmm7AOgcmz9yxRNFdje-8iatMNQ_AZiepxvURRu7zR28cv74B4M7WcbersMatWkbJnfvWwu2DOChaL57JYK2o7Ocg-ChHJ811-wkRSQ4s4Ke0K6uUdioEGRjLpOFNdQBslk1W8gndfNmf3yc7RmdoHnFkXItfoS_epg_cTH4TqBFv09M4wPwPx8e_Qx8-fJnA4rPc7if-GrDmb5-RyCXAAMuCdbV9WUOi0f1_PFNkN_NH-N6KdcEBLGTBXGfQhnA78XzChmhHT_BPAWb3bct9o03g54YeobxnUPGqCoFkaN-8vu7pTnQ6VOyoxT57oRHAHob_fA_7rBsXmlx1lHP52qzuw4u8SZUp4a8D4WOztaqXEzsYDR5b2XRGnUgPIQCCfhraRWEMuEt0-9lG6ZqVHlOLHdRql4fakYprZgW5CjbLspwquuEV70VrSrcKkzrqguu6Tjgq3NwXf9G7yW3lyC8mX654lJbWXeGtO1uAZEPYk7tp7BZ87vJKyHeZcQBmiC8Sjs-1FmVsRtALc6s9itO-1qqGeSlkYwADpI8us2JpE8whzir_uvwnxUuy-qVmmrWXSZx1l2sF-MsQjRIqZj')
    expect(secret.length).toBe(2100)
    const out = redact(`see ya29.${secret} here`).text
    expect(out.indexOf(mark('google-oauth-access-token') + secret.slice(2048)) !== -1).toBe(true)
    expect(out.indexOf(secret.slice(0, 40))).toBe(-1)
    expect(hidden(`access_token=ya29.${secret}`, secret)).toBe(true)
  })

  test('KNOWN MISS google-access-dotted-segment-over-512: the part of a dotted Google access token segment past 512 characters stays visible', () => {
    const first = fake('u4lZrSHZOcK-VIdDRVjJuot-Onk-n-')
    const segment = fake('KaQfM8tmlmiKfJd2YYREDp9ogu-7lBQCcTjrC4AZ0kUtchxiPgHWnV6uykIkwejsnh_Q5rL6hdNoa6L2-6xzNWhnKPkR4mQDtdWhcOa3QVUUgwqbgfQS2QvSzDsatLxuNmhWG620Rk5aNxdKqrVZVVeQbVMMz0393yEz8YzpzMlXJgLafCIBH0-sbyxJsY-irE_W73JtGxjC4SnjLjDxk4UrofsiLTfCTWD7izNL3b2wVKwIZ1ItTgmY-vvUrmpCKTKmlA71Dn83QnEnNyZ-xe3IzketPa4cV2S67vAy2vRdcBTve6Y91xL3NzgeGQIQSfXmyKspjOJOed828zGSJMVYU7mrrPlZe8FbThoRq1ff9hMO-0d0rBl5vlyoDzP2GqDnR-Z-sN5_X_VVpy0GODCrgZXfjcVBqh6Dc8zpUF0_wPitK3XnEzgs_MJSYD_1IVxExkQ6y7aePwDV-dABrwE_gGpSCP_5lMRe7Mx9IV_ZrQNLoaYZbDkI1yXFmufmT84F96R8UyFGXGjHj1zgmWpcKJ8acQFa8pLWD1kkbmXHaZeBonvxAWZmotJeTgMZMbCJXRYpDxbIEzKwo4bvrwvk')
    expect(segment.length).toBe(600)
    const out = redact(`see ya29.${first}.${segment} here`).text
    expect(out.indexOf(mark('google-oauth-access-token') + segment.slice(512)) !== -1).toBe(true)
    expect(out.indexOf(segment.slice(0, 40))).toBe(-1)
    expect(hidden(`access_token=ya29.${first}.${segment}`, segment)).toBe(true)
  })

  test('KNOWN MISS google-access-more-than-four-dotted-segments: the fifth dotted segment of a Google access token stays visible', () => {
    const first = fake('D9mzAmkEYk1cm1twSVq3z65Gfxohi4')
    const segments = [fake('KCL4COIEKujv_q8na7fT'), fake('kSyxTwoUHClhyLhLl8h-'), fake('dxhaKg2DtvVIkhlODX_h'), fake('g9QIIxrOBppClovz3zk9'), fake('_hng4_O77I-rEq5xGnZP')]
    expect(segments.length).toBe(5)
    const out = redact(`see ya29.${first}.${segments.join('.')} here`).text
    expect(out.indexOf(mark('google-oauth-access-token') + '.' + segments[4]) !== -1).toBe(true)
    expect(out.indexOf(segments[0])).toBe(-1)
    expect(hidden(`access_token=ya29.${first}.${segments.join('.')}`, segments[4])).toBe(true)
  })

  test('KNOWN MISS google-refresh-over-512: the part of a Google refresh token past 512 characters stays visible', () => {
    const secret = fake('_YFr8-pm13EqBYjK866-Nr1zSGE9_4EoaLlKbEpKRWVKxFOGNowi0Wj9gcWjDvnYP625nDf0NqlvBFvRtaNjkN_XwWpxd-qrtlRNgV3VwaIxckbvcKfM7YyA8jog82Vd7eX_X3y1xgIjpVB4pS0i2TG5FVc7TIx7bmuVhUUie-waCyyBr6NhTnaxKUQyHBsQPv-FQlLS6PT5SWEil10MmoxXOWCfmoY3EubLqkF-zuhGZg0Jw03TIFbR6Uf9Cm8D8kpOlvVyh3w4YUMACLzbU8EYcG3OXDcfVSEAhDnRreZZm9NchXd6Gt78xZVC1QRttuQ15GvmWL-cjsygxp0ExfbyIvXQL_9k7dNWPTj8NkOOxhON-OUV03t-dhGHng3iO5M5WEL58jty489nDqmFd5ymHRGMLfZmjgHy07nSd7NZWzPNgdan4NZUMEwaPQ2Xtgocbt4u36QMfF4FaRB4SHjigdtga3af3OW2kn4NLJRKMUmhTevSHil-kx-j71tZMaLkpf41nH2lXwjKN6bGlfhrbxvB9kt2kGo6cdG24wtQ8odbTps7pWIoIQNX2lEEKET-8c1a78ZvNov5cZCcMsgZ')
    expect(secret.length).toBe(600)
    const out = redact(`see 1//0${secret} here`).text
    expect(out.indexOf(mark('google-oauth-refresh-token') + secret.slice(512)) !== -1).toBe(true)
    expect(out.indexOf(secret.slice(0, 40))).toBe(-1)
    expect(hidden(`refresh_token=1//0${secret}`, secret)).toBe(true)
  })

  test('KNOWN MISS google-refresh-after-plus: a Google refresh token right after a plus sign is not hidden, without the plus it is', () => {
    const tail = fake('OT3Sx4oRo3JqPXlnT9wAlytYV_8k1R9QiDNZwrhcnU_r7eqYmC')
    expect(shown(`see +1//0${tail} here`, `1//0${tail}`)).toBe(true)
    expect(hiddenAs(`see 1//0${tail} here`, tail, 'google-oauth-refresh-token')).toBe(true)
    expect(hidden(`refresh_token=1//0${tail}`, tail)).toBe(true)
  })

  test('KNOWN MISS name-ending-in-name: the value of a key whose name ends in name stays visible, the same value after password= is hidden', () => {
    const value = fake('omYfyHWtdvp2L3z8zZ')
    expect(shown(`myTokenName=${value}`, value)).toBe(true)
    expect(shown(`myTokenName: "${value}"`, value)).toBe(true)
    expect(hidden(`password=${value}`, value)).toBe(true)
    expect(hidden(`my_token=${value}`, value)).toBe(true)
  })

  test('KNOWN MISS weak-word-value: a lowercase word of under 16 characters with no digit after password= stays visible, in a connection string it is hidden', () => {
    const weak = fake('lanternfish')
    expect(/^[a-z]{8,15}$/.test(weak)).toBe(true)
    expect(/\d/.test(weak)).toBe(false)
    expect(weak.length < 16).toBe(true)
    expect(shown(`password=${weak}`, weak)).toBe(true)
    expect(shown(`password: ${weak}`, weak)).toBe(true)
    expect(hidden(`Server=h;Password=${weak};Database=d`, weak)).toBe(true)
    // One digit makes it 6 or more characters with a digit, which the check accepts.
    expect(hidden(`password=${weak}7`, weak)).toBe(true)
  })

  test('KNOWN MISS unquoted-dotted-identifier: an unquoted dotted identifier after password= stays visible, quoted it is hidden, an unquoted JWT is hidden', () => {
    const dotted = fake('QwmzTnRpLk' + '.' + 'VbXcJdHsAf')
    expect(/^[A-Za-z]{10}\.[A-Za-z]{10}$/.test(dotted)).toBe(true)
    expect(dotted.length).toBe(21)
    const unquoted = redact(`password=${dotted}`)
    expect(unquoted.text.indexOf(dotted) !== -1).toBe(true)
    expect(unquoted.hits.assignment ?? 0).toBe(0)
    expect(hiddenAs(`password="${dotted}"`, dotted, 'assignment')).toBe(true)
    // Control: a dotted token form is hidden by its own token rule, which runs before the assignment pass.
    const token = fake(j('eyJ', 'Nk3vBq8WzXr2', '.', 'eyJ', 'Pd5LmT9cYh4s', '.', 'Gf7RtQ2nXw8KzB4vJd6M'))
    const withToken = redact(`password=${token}`)
    expect(withToken.text.indexOf(token)).toBe(-1)
    expect(withToken.hits.jwt).toBe(1)
  })

  test('KNOWN MISS gitlab-body-under-20-chars: a GitLab prefix followed by a 19-character body is not hidden, with 20 characters it is', () => {
    const short = fake('Hd7Lq2VmX9sKc4TnB6w')
    const edge = fake('Hd7Lq2VmX9sKc4TnB6wZ')
    expect(short.length).toBe(19)
    expect(edge.length).toBe(20)
    expect(shown(`see ${j('gl', 'pat-')}${short} end`, short)).toBe(true)
    check('20 characters hidden', hiddenAs(`see ${j('gl', 'pat-')}${edge} end`, edge, 'gitlab-pat'))
  })

  test('KNOWN MISS gitlab-legacy-unprefixed-token: a bare 20-character legacy GitLab token is not hidden, after GITLAB_TOKEN= it is', () => {
    const legacy = fake('kTq4Zm9Wd2VxN7pRb3Hs')
    expect(/^[A-Za-z0-9]{20}$/.test(legacy)).toBe(true)
    expect(shown(`see ${legacy} here`, legacy)).toBe(true)
    check('hidden after GITLAB_TOKEN=', hiddenAs(`GITLAB_TOKEN=${legacy}`, legacy, 'assignment'))
  })
})

describe('known misses: a Bearer value the shield does not read across a line break', () => {
  test('KNOWN MISS bearer-value-on-next-line: a token wrapped onto the next line after Bearer stays visible, on the same line it is hidden', () => {
    const value = fake('abcdefg1' + 'hijk')
    expect(shown('Bearer\n' + value, value)).toBe(true)
    check('the same-line value is hidden', hiddenAs('Bearer ' + value + ' x', value, 'bearer-token'))
  })
})

describe('known misses: PEM headers and URL userinfo the shield does not read', () => {
  test('KNOWN MISS private-key-header-shapes: a PEM header with a leading space, a double space or a word glued to PRIVATE is not hidden, a standard header is', () => {
    const body = fake('MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7')
    const block = (head: string) => `${j('-----BEGIN ', head, '-----')}\n${body}\n${j('-----END ', head, '-----')}`
    for (const head of [' PRIVATE KEY', 'RSA  PRIVATE KEY', 'XPRIVATE KEY']) check(`visible with the header ${JSON.stringify(head)}`, shown(block(head), body))
    check('hidden with a standard header', hiddenAs(block('RSA PRIVATE KEY'), body, 'private-key'))
  })

  test('KNOWN MISS url-password-port-then-path: a URL password starting with up to 5 digits and a slash or a query is read as a port and is not hidden, after 6 digits or a letter it is', () => {
    const password = fake('Kxq7mZw4Rt')
    for (const lead of ['9/', '12345/', '9?a=']) check(`visible after ${lead}`, shown(`postgres://u:${lead}${password}@db.acme.io/app`, password))
    for (const lead of ['123456/', 'ab/']) check(`hidden after ${lead}`, hiddenAs(`postgres://u:${lead}${password}@db.acme.io/app`, password, 'url-password'))
  })

  test('KNOWN MISS url-userinfo-quote-backtick-bracket: a URL password holding a double quote or a backtick, or a user part holding a quote, a backtick or an opening bracket, is not hidden, a plain one is', () => {
    const password = fake('Hs9Lc3Yb7Vn')
    const tick = String.fromCharCode(96)
    const userinfos = [`u:pa"${password}`, `u:pa${tick}${password}`, `us"er:${password}`, `us${tick}er:${password}`, `us[er:${password}`]
    for (const userinfo of userinfos) check(`visible in ${userinfo.replace(password, 'P')}`, shown(`postgres://${userinfo}@db.acme.io/app`, password))
    check('hidden with a plain user and password', hiddenAs(`postgres://u:${password}@db.acme.io/app`, password, 'url-password'))
  })
})

describe('known misses: copies of a hidden secret the shield does not follow', () => {
  const definition = (value: string): string => `API_KEY=${value}`

  test('KNOWN MISS prop-separate-call: a secret hidden in one call stays visible when a second call copies it', () => {
    const value = fake('kOgEsa4fshoJBrNOhzYCPavp')
    expect(hidden(definition(value), value)).toBe(true)
    expect(shown(`echo ${value}`, value)).toBe(true)
    expect(hidden(`${definition(value)}\necho ${value}`, value)).toBe(true)
  })

  test('KNOWN MISS prop-split-copy: a copy of a hidden secret cut by a line break stays visible, an intact copy is hidden', () => {
    const value = fake('n0GhHR9NzT7S2pUlhkx2edIL')
    const out = redact(`${definition(value)}\ncopy: ${value.slice(0, 12)}\n${value.slice(12)}`).text
    expect(out.indexOf(value.slice(0, 12)) !== -1).toBe(true)
    expect(out.indexOf(value.slice(12)) !== -1).toBe(true)
    expect(hidden(`${definition(value)}\ncopy: ${value}`, value)).toBe(true)
  })

  test('KNOWN MISS prop-truncated-copy: the head or the tail of a hidden secret shown with dots stays visible, an intact copy is hidden', () => {
    const value = fake('Pc0mItiGcVT4dCTfvyRxL76O')
    const head = value.slice(0, 16)
    const tail = value.slice(-16)
    expect(shown(`${definition(value)}\nshown: ${head}...`, head)).toBe(true)
    expect(shown(`${definition(value)}\nshown: ...${tail}`, tail)).toBe(true)
    expect(hidden(`${definition(value)}\nshown: ${value}`, value)).toBe(true)
  })

  test('KNOWN MISS prop-base64-form: the base64 form of a hidden secret, alone or after user:, stays visible, an intact copy is hidden', () => {
    const value = fake('ztMadjKo1PgCJapGBKlWcoDl')
    const plain = fake('enRNYWRqS28xUGdDSmFwR0JLbFdjb0Rs')
    const basic = fake('dXNlcjp6dE1hZGpLbzFQZ0NKYXBHQktsV2NvRGw=')
    expect(shown(`${definition(value)}\necho ${plain} | base64 -d`, plain)).toBe(true)
    expect(shown(`${definition(value)}\necho ${basic} | base64 -d`, basic)).toBe(true)
    expect(hidden(`${definition(value)}\necho ${value} | base64 -d`, value)).toBe(true)
  })

  test('KNOWN MISS prop-json-decoded-form: the decoded form of a hidden JSON value with an escape stays visible, the escaped copy is hidden', () => {
    const cases: Array<[string, string, string, string]> = [
      ['quote', BS + '"', '"', fake('67xwWGAZCp') + '|' + fake('yQmr9X3igz')],
      ['newline', BS + 'n', '\n', fake('mlugSzjzx4') + '|' + fake('idj7vNZUZG')],
      ['unicode', BS + 'u00e9', 'é', fake('qYwFH4xAwu') + '|' + fake('KMjxlz0l42')],
    ]
    for (const [name, escaped, decoded, parts] of cases) {
      const [first, second] = parts.split('|')
      const raw = first + escaped + second
      const pair = `{"user": "bob", "password": "${raw}"}`
      check(`${name} decoded form visible`, shown(`${pair}\ndecoded: ${first}${decoded}${second}`, first + decoded + second))
      check(`${name} escaped copy hidden`, hidden(`${pair}\nescaped copy: ${raw}`, raw))
    }
  })

  test('KNOWN MISS prop-overlap: the part of a text that only the second of two overlapping hidden values covers stays visible', () => {
    const first = fake('Q7z21w9mBYD2')
    const shared = fake('czBNADeD0fbp')
    const last = fake('ZWs2QTuPYIi2')
    const head = `${definition(first + shared)}\nDB_PASSWORD=${shared + last}\n`
    expect(shown(`${head}copy: ${first}${shared}${last}`, last)).toBe(true)
    expect(hidden(`${head}copy: ${first}${shared}`, first + shared)).toBe(true)
  })

  test('KNOWN MISS prop-refused-shapes: a copy of a hidden value of a shape the propagation refuses stays visible, the definition line is hidden', () => {
    // Each value is hidden where it is defined and refused only when it is hunted for elsewhere. The two quoted rows are hidden only when quoted.
    const shapes: Array<[string, string, boolean]> = [
      ['lowercase-word-slug', fake(['zrnfhfcz', 'axsxjbtc', 'ubszawtx', 'jydqtzpk'].join('-')), false],
      ['letters-only-identifier', fake('WtXLTyJhgRBHRgeMXJSX'), false],
      ['email-shaped', fake('mZGSTH8K' + '@' + 'dmhyfqcr' + '.com'), false],
      ['host-port-shaped', fake('81oMxxK2Sw' + ':' + '69522'), false],
      ['slash-base64-without-digit', fake('SVFGEKENs' + '/' + 'rTVCZVdKU'), false],
      ['leading-slash-base64', fake('/' + 'Cyl4glid7PWoSyecOe58'), false],
      ['contains-://', fake('4y3xyfTl' + '://' + 'v2c8Sa7X'), false],
      ['digits-only', fake('0632241268928063'), false],
      ['shorter-than-10', fake('xCQC0yLG'), false],
      ['dotted-domain-like', fake('75' + 'DwfEPg' + '.' + 'kYB7xlYy' + '.' + 'emhufaqd'), false],
      ['dotted-identifier', fake('GhBSmgdHau' + '.' + 'HgpdVRFurz'), true],
      ['no-letter-digit-pair-under-16', fake('bHXa' + '+' + 'kwPc' + '!' + 'UKa'), true],
    ]
    expect(shapes.length).toBe(12)
    for (const [name, value, quoted] of shapes) {
      const line = quoted ? `password="${value}"` : `password=${value}`
      check(`${name} definition line hidden`, hidden(line, value))
      check(`${name} copy visible`, shown(`${line}\necho ${value}`, `echo ${value}`))
    }
  })

})

describe('known defects: secrets the shield misses by a bug with its own card', () => {
  const wrap = (levels: number, leaf: unknown): unknown => {
    let node = leaf
    for (let i = 0; i < levels; i++) node = { c: node }
    return node
  }

  test('KNOWN DEFECT TRDD-UBWU9AQC deep-nesting-over-12: a token in a JSON value nested 13 levels deep is not hidden, at 12 levels it is', () => {
    const body = fake('Djabu7fyQyBzMJBBqZXJLZXgah6LQp3ZeVWT')
    const leaf = { t: `see ${j('gh', 'p_')}${body} here` }
    expect(JSON.stringify(redactDeep(wrap(13, leaf)).value).indexOf(body) !== -1).toBe(true)
    expect(JSON.stringify(redactDeep(wrap(12, leaf)).value).indexOf(body)).toBe(-1)
  })

  test('KNOWN DEFECT TRDD-0VOXC39W nontext-blocks: a token in a tool_use input or a thinking block is not hidden, in a text block it is', () => {
    const body = fake('uRjG5TDbWiCBy6r2AhrgcG3A7sGf5AZzhNhL')
    const text = `see ${j('gh', 'p_')}${body} here`
    const asToolUse = { type: 'tool_use', id: 't1', name: 'Bash', input: { command: text } }
    const asThinking = { type: 'thinking', thinking: text, signature: 'sig' }
    const asText = { type: 'text', text }
    expect(JSON.stringify(redactBlocks([asToolUse]).content).indexOf(body) !== -1).toBe(true)
    expect(JSON.stringify(redactBlocks([asThinking]).content).indexOf(body) !== -1).toBe(true)
    expect(JSON.stringify(redactBlocks([asText]).content).indexOf(body)).toBe(-1)
  })

  // Fixed by TRDD-3NELS1QH (applyAfterEscapes in ../patterns.ts); TRDD-5VZTPXBJ is the card for the copy of the first consumer. Kept in this file for its token table.
  test("FIXED TRDD-3NELS1QH escape-boundary: a valid token right after a backslash-n, %22, a backslash-t, a backslash-r or another written escape or terminal code is hidden by every rule that starts with a word boundary or a lookbehind", () => {
    const rules: Record<string, Rule> = { ...ai, ...cloud, ...codeHosts, ...devServices, ...keyMaterial, ...messaging }
    const tokens: Record<string, { lead?: string; prefix: string; secret: string }> = {
      awsAccessKey: { prefix: j('AK', 'IA'), secret: fake('84853HRPO22WAJW5') },
      awsSecretKeyAssignment: { lead: 'aws_secret_access_key=', prefix: '', secret: fake('pM+uNn+4ahMBfbr6hkIAKSDAHk5RdiBrn81YR2MW') },
      googleApiKey: { prefix: j('AI', 'za'), secret: fake('SqtqEFxrKAlI5BkuiBoidaV9U0lNhrjbehC') },
      googleOAuthClientSecret: { prefix: j('GOC', 'SPX-'), secret: fake('9XMkd3dbf4S8Zm1mmgVyblmkhllX') },
      googleOAuthAccessToken: { prefix: j('ya', '29.'), secret: fake('PPReReFaShyhBDxsELTwOxSyZwzIHoenHUu09tOn') },
      googleOAuthRefreshToken: { prefix: '1//0', secret: fake('-Qv9Fl7FVDQZDMRdk_i7hgxqwnQGtCx25qYqWNRrNbcwMjStdS') },
      githubTokenClassic: { prefix: j('gh', 'p_'), secret: fake('Ya7P3Y9cF9JnmXeekmflpukrwSFtXiUA5PkO') },
      githubTokenFineGrained: { prefix: j('github', '_pat_'), secret: fake('lywX6dZ5atjY4bLC3XH3TFcscTDh8w') },
      anthropicKey: { prefix: j('s', 'k-ant-', 'api03-'), secret: fake('sx1fG2Vp7Lr-WdXiSVWrJ8MLAC-2fwIvLQJU8FgU') },
      openaiProjectKey: { prefix: j('s', 'k-proj-'), secret: fake('5ybN3FNU513Q7iTVijBtcWJ-c4yz90U00CEkvF8p') },
      openaiLegacyKey: { prefix: j('s', 'k-'), secret: fake('kqfpEg76j70A2c6dzixa') + 'T3BlbkFJ' + fake('tpQgZiAz4BJP6qfTHlBy') },
      openaiKey48: { prefix: j('s', 'k-'), secret: fake('nXKSGTTYMoBb3OiUawkQ5k1drWFDdbGErHbaYtp19BJNr0vT') },
      huggingfaceToken: { prefix: j('hf', '_'), secret: fake('PVgRkI0TCYZsNbnb69tlLOunTocelUoANT') },
      npmToken: { prefix: j('npm', '_'), secret: fake('1AfaIySP80jWP2iI40g0TjHWk0kvx1Se7PsN') },
      dockerPat: { prefix: j('dc', 'kr_', 'pa', 't_'), secret: fake('Ab1Cd2Ef3Gh4Ij5Kl6Mn7') },
      pypiToken: { prefix: j('pypi', '-AgE'), secret: fake('QhjvrsUhcUCGfRZD0ggKjwgR09UBFYUMNa32dOLUOihkUJwXrV8xATHq_vNl') },
      sendgridKey: { prefix: j('S', 'G.'), secret: fake('UyoLcYn_OTP2AVnN8HHo3Q') + '.' + fake('zd0Dzbfr-051hbSf0q2FAkX09yd9Ojua28m2G_SA3hm') },
      jwt: { prefix: 'eyJ', secret: fake('SERoiffMb4bZ') + '.eyJ' + fake('Uj8OA2qbvyc4') + '.' + fake('ekp09zbYOWXMyF_w6XKS') },
      jwtWide: { prefix: 'eyJ', secret: fake('Qm8Zr4Tx') + '.' + fake('Wn6Kd2Vp') + '.' + fake('Hs9Lc3Yb') },
      // WHY the secret has no digit (TRDD-L1I0FP5T): the bare Bearer rule (bearerBare) needs a digit in its value and has no leading \b, so it would hide an Authorization: Bearer value with a digit after these escapes and this entry would stop pinning bearerToken's own defect; a digit-free value of 16+ characters is hidden by bearerToken alone.
      bearerToken: { lead: 'Authorization: Bearer ', prefix: '', secret: fake('lZmCMpd_tO_G_UZDnHUJJs-_URIHab') },
      slackToken: { prefix: j('xo', 'xb-'), secret: fake('5065969875') + '-' + fake('0509749660') + '-' + fake('zDynHn4HnpmBwUjbocXfjj3r') },
      stripeApiKey: { prefix: j('s', 'k_live_'), secret: fake('npxqRcM4BeQSpqu6xYVOvZwx') },
      stripeWebhookSecret: { prefix: j('wh', 'sec_'), secret: fake('7jWBCCK0WmWnOoJwtmqyWce1UStjLA') },
    }
    const contexts: Array<[string, (token: string) => string]> = [
      ['backslash-n', token => `{"m":"line${BS}n${token}"}`],
      ['percent-22', token => `q=%22${token}%22`],
      ['backslash-t', token => `a${BS}t${token}`],
      ['backslash-r', token => `a${BS}r${token}`],
      // Added by TRDD-Z5T7IXAW: the other escapes of C and JSON, and terminal codes that end in a letter or a digit.
      ['backslash-f', token => `a${BS}f${token}`],
      ['backslash-0', token => `a${BS}0${token}`],
      ['backslash-012', token => `a${BS}012${token}`],
      ['backslash-u0022', token => `a${BS}u0022${token}`],
      ['backslash-U0001f511', token => `a${BS}U0001f511${token}`],
      ['backslash-x3d', token => `a${BS}x3d${token}`],
      ['clear', token => `a${ESC}[2J${token}`],
      ['cursor home', token => `a${ESC}[3;4H${token}`],
      ['show cursor', token => `a${ESC}[?25h${token}`],
      ['8-bit colour', token => `a${String.fromCharCode(0x9b)}31m${token}`],
      ['drawing set', token => `a${ESC}(0${token}`],
      ['restore cursor', token => `a${ESC}8${token}`],
      ['written clear', token => `a${BS}033[2J${token}`],
      ['written clear, 8 digits', token => `a${BS}U0000001b[2J${token}`],
      ['written set', token => `a${BS}e(B${token}`],
      ['caret colour', token => `a^[[31m${token}`],
      // WHY: a code with no end must not take the first character of the escape behind it, or this token would show.
      ['unfinished code before backslash-n', token => `a${ESC}[31${BS}n${token}`],
      ['unfinished code before percent-22', token => `a${ESC}[31%22${token}`],
      ['unfinished code before percent-c3', token => `a${ESC}[31%c3${token}`],
      ['escape byte before percent-22', token => `a${ESC}%22${token}`],
    ]
    // The rules are told apart by their pattern text only: running a shared /g RegExp directly keeps its lastIndex (rules/rule.ts).
    const led = Object.entries(rules)
      .filter(([, rule]) => /^(\\b|\(\?<[!=])/.test(rule.pattern.source))
      .map(([name]) => name)
      .sort()
    expect(led.length).toBe(23)
    expect(Object.keys(tokens).sort().join(',')).toBe(led.join(','))
    for (const name of led) {
      const { lead = '', prefix, secret } = tokens[name]
      const token = lead + prefix + secret
      check(`${name} standalone hidden`, hiddenAs(`see ${token} here`, secret, rules[name].kind))
      for (const [context, frame] of contexts) check(`${name} after ${context} hidden`, !shown(frame(token), secret))
      // WHY (TRDD-3NELS1QH): a list of beginnings (BEGINS in ../patterns.ts) says where a secret can start behind a code. A new rule needs its beginning there.
      const glued = redact(`a_b${ESC}[31m${token.slice(0, 5)}${ESC}[0m${token.slice(5)} end`).text.split(`${ESC}[0m`).join('')
      check(`${name} behind a word and a code, cut by another code, hidden`, !glued.includes(secret.slice(-8)))
    }
  })

  test("KNOWN MISS other-written-escapes: a token right after a quoted-printable =3D, a doubly encoded %2522 or a written two-byte code stays visible, after the other written escapes it is hidden", () => {
    const token = fake(j("gh", "p_", "Hd6Wq1Nz8Yb3Tk5Rf7Xm2Jc9Vp4Gs0LuEaIo"))
    for (const lead of ["t=3D", "q=%2522", BS + "u001b7", BS + "12"]) check("shown after " + lead, shown(lead + token, token))
    for (const lead of ["t=%3D", "q=%22", BS + "u001b[7m", BS + "012", BS + "u0026", BS + "f"]) check("hidden after " + lead, hidden(lead + token, token))
  })
  test("FIXED TRDD-Z5T7IXAW: a token, a bearer value, an assignment and a URL password after a colour code are hidden", () => {
    const token = fake(j("gh", "p_", "Zt4Kq9Wm2Xr7Vb5Nc8Lj1Hg6Fd3Sa0PoIuYe"))
    // A colour code, as the real escape byte or written in serialized text.
    const colour = String.fromCharCode(27) + "[31m"
    const coloured = colour + token
    const line = JSON.stringify({ out: coloured })
    for (const lead of [BS + "u001b[32m", BS + "x1b[32m"]) check("hidden after " + lead, !shown(lead + token, token))
    check("redactText hides it", !redactText(coloured).text.includes(token))
    check("redactDeep hides it", !JSON.stringify(redactDeep({ out: coloured }).value).includes(token))
    check("redactBlocks hides it", !JSON.stringify(redactBlocks([{ type: "text", text: coloured }]).content).includes(token))
    check("redactJsonLine hides it", !redactJsonLine(line).text.includes(token))
    check("redactAll hides it", !redactAll(coloured, []).text.includes(token))
    check("redactAnsi hides it in raw text", !redactAnsi(coloured).text.includes(token))
    check("coloured words are unchanged", redact(colour + "all tests passed").text === colour + "all tests passed")
    check("a coloured identifier is unchanged", redact("token=" + colour + "getUserName").text === "token=" + colour + "getUserName")
    // Assignments and URL passwords are not token rules: the code-free reading finds them.
    const value = fake(j("Qz7", "mK4pW9", "rT2xLb6"))
    const assignment = "pass" + "word="
    const url = (lead: string) => lead + "https://bob:" + value + "@example.com/x"
    check("control: the assignment is hidden", !redact(assignment + value).text.includes(value))
    check("control: the URL password is hidden", !redact(url("")).text.includes(value))
    check("hidden now (TRDD-Z5T7IXAW): colour before the name", !redact(colour + assignment + value).text.includes(value))
    check("hidden now (TRDD-Z5T7IXAW): colour before the value", !redact(assignment + colour + value).text.includes(value))
    check("hidden now (TRDD-Z5T7IXAW): colour before the URL", !redact(url(colour)).text.includes(value))
    const header = "Authorization: Bearer "
    check("control: the bearer value is hidden", !redact(header + value).text.includes(value))
    check("hidden now (TRDD-Z5T7IXAW): colour between Bearer and the value", !redact(header + colour + value).text.includes(value))
    const esc = String.fromCharCode(27)
    check("hidden: grep colour, an erase code after the colour code", !redact(esc + "[01;31m" + esc + "[K" + token).text.includes(token))
    check("hidden: grep colour in a serialized line", !redactJsonLine(JSON.stringify({ out: esc + "[01;31m" + esc + "[K" + token })).text.includes(token))
    check("erased words are unchanged", redact(esc + "[Kall tests passed").text === esc + "[Kall tests passed")
    check("redactAnsi hides the grep colour case", !redactAnsi(esc + "[01;31m" + esc + "[K" + token).text.includes(token))
  })
  test("KNOWN MISS assignment-glued-to-a-token: password=<v> directly behind a token stays visible, with no code in the text and with codes inside the token and the value, with a space or a code between them it is hidden", () => {
    const token = fake(j("gh", "p_", "Wq2Ec4Rv6Tb8Yn1Um3Ik5Ol7Pa9Sd0Fg2Hj4K"))
    const value = fake(j("Gm4", "xT8sR2", "nK6wVd", "Ys9"))
    const [name, cutToken, cutValue] = ["pass" + "word=", token.slice(0, 30) + ESC + "(B" + token.slice(30), value.slice(0, 3) + ESC + "[31m" + value.slice(3)]
    const line = (text: string): string => redactText(JSON.stringify({ out: text })).text
    check("shown without a code", shown(token + name + value, value))
    check("shown with codes inside both", redact(cutToken + name + cutValue).text.includes(value.slice(3)))
    // v0.4.0 hid this one by chance: it did not read past the written form of ESC ( B, and the rest of the token was a word of its own. The reading without the codes that v0.4.0 knew keeps it hidden.
    check("hidden on a line of JSON", !line(cutToken + name + cutValue).includes(value.slice(3)))
    for (const between of [" ", ESC + "[31m", ESC + "(B"]) {
      check("hidden with something between them", !redact(token + between + name + cutValue).text.includes(value.slice(3)))
      check("hidden with something between them on a line of JSON", !line(cutToken + between + name + cutValue).includes(value.slice(3)))
    }
  })
  test("KNOWN MISS result-word-under-a-secret-name: a result or type word under a secret name is left, any other word there and the same word as a tool password are hidden", () => {
    const word = j("gor", "bly", "nak")
    for (const name of ["PASS", "TOKEN", "password"]) {
      for (const value of ["FAIL", "skipped", "string", "OK"]) for (const text of [`const k = x ? "${name}" : "${value}"`, `{"${name}": "${value}"}`]) for (const read of [redact, redactText, redactJsonLine]) {
        check(`left: ${name} ${value}`, read(text).text === text)
        const line = JSON.stringify({ c: text })
        check(`left in a string of JSON: ${name} ${value}`, read(line).text === line)
      }
      for (const text of [`x ? "${name}" : "${word}"`, `{"${name}": "${word}"}`, `{"${name}": "Fail"}`]) check(`hidden: ${name}`, countOf(redact(text).hits) === 1)
    }
    check("hidden as a tool password", !redact("sshpass -p failed ssh h").text.includes("failed"))
  })
  test("KNOWN MISS readable-paging-value: base64 of plain text under a paging name is left, random base64 there and the same value under another name are hidden", () => {
    const page = btoa(JSON.stringify({ offset: 100 })).replace(/=+$/, "")
    const user = fake(j("Zt4nLc", "8yHg3D"))
    const others = [fake(j("Zt4nLc", "8yHg3D", "sQj5Wm", "2VbX")), btoa(`admin:${user}`), btoa(JSON.stringify({ password: user })), btoa(`{"u":"admin:${user}"}`), btoa(`{"u":["admin:$${user}"]}`), btoa(`plain words and ${user}`)]
    for (const name of ["NEXT_TOKEN", "PAGE_TOKEN", "nextPageToken", "continuation_token", "AWS_NEXT_TOKEN"]) for (const form of [(v: string) => `${name}=${v}`, (v: string) => `run ${name}=${v} x`, (v: string) => `{"${name}": "${v}"}`, (v: string) => JSON.stringify(`{"${name}":"${v}"}`), (v: string) => `setenv("${name}", "${v}")`]) {
      check(`left: ${form("")}`, redact(form(page)).text === form(page))
      for (const [i, other] of others.entries()) check(`hidden: ${form("")} ${i}`, !redact(form(other)).text.includes(other.slice(0, 12)))
    }
    check("left on a line of JSON", redactJsonLine(JSON.stringify({ c: `NEXT_TOKEN=${page} run` })).text.includes(page))
    for (const name of ["API_TOKEN", "token", "password", "CURSOR_API_KEY", "CURSOR_TOKEN", "NEXT_TOKEN_SECRET"]) check(`hidden under ${name}`, !redact(`${name}=${page}`).text.includes(page))
  })
  test("KNOWN MISS word-behind-an-expression: a password without a digit behind an operator or a condition is visible, with a digit it is hidden", () => {
    const value = fake(j("RkvPdq", "TmZqTx", "cWph"))
    for (const lead of ["env.PW || ", "env.PW ?? ", "ok ? ", 'ok ? "a" : ', "get(x) or "]) {
      check(`visible: ${lead}`, redact(`password = ${lead}"${value.slice(0, 12)}"`).text.includes(value.slice(0, 12)))
      check(`hidden: ${lead}`, !redact(`password = ${lead}"${value.slice(0, 11)}7"`).text.includes(value.slice(0, 11)))
    }
    check("hidden behind the sign", !redact(`password = "${value}"`).text.includes(value))
  })
  test("KNOWN MISS word-not-alone-behind-the-sign: a password without a digit stays visible in brackets, on the next line or with text behind it, alone behind the sign it is hidden", () => {
    const word = fake(j("Vgmwn", "tzkRb"))
    const strong = fake(j("Jd8nQ", "w3zHc5"))
    const name = ["pass", "word"].join("")
    for (const form of ["(A)", "\n  A;", "A + x", "A foo"]) {
      check(`a word stays: ${form}`, redact(`${name} = ${form.replace("A", `"${word}"`)}`).text.includes(word))
      check(`with a digit it is hidden: ${form}`, !redact(`${name} = ${form.replace("A", `"${strong}"`)}`).text.includes(strong))
    }
    for (const text of [...[..."+,;:.)]}&|?"].map((sign) => `${name} = "${sign}${strong}" foo`), `${name} = "x://${strong}" foo`, `"x/${name}.py": "${strong}"`, `${name}:\n  "${strong}"`, `${name} = str("${strong}")`, `${name} = ["${strong}"]`, `${name} = b"${strong}" + x`]) check(`stays: ${text.replace(strong, "<v>")}`, redact(text).text.includes(strong))
    check("in brackets a word stays without blanks too", redact(`${name}=("${word}")`).text.includes(word) && !redact(`${name}=("${strong}")`).text.includes(strong))
    const beside = `${name} = "${strong}-${mark("jwt")}"`
    check("beside a marker it stays only with text behind the string", redact(`${beside} ok`).text.includes(strong) && !redact(beside).text.includes(strong))
    check("alone behind the sign it is hidden", !redact(`${name} = "${word}"`).text.includes(word))
    check("without blanks it is hidden", !redact(`${name}="${word}" foo`).text.includes(word))
  })
  test("KNOWN MISS value-before-a-glued-secret: password=<v> with a URL password or another assignment glued to it leaves <v> visible, with a space between them it is hidden", () => {
    const value = fake(j("Tb5", "yN8cX3", "rL7gKf", "2W"))
    const inner = fake(j("Vd9", "pZ4sJ6", "mQ1hBt", "7R"))
    for (const glued of ["-https://ann:" + inner + "@h.example/x", "-token=" + inner]) {
      const out = redact("x --password " + value + glued + " end").text
      check("shown before " + glued.slice(0, 7), out.includes(value))
      check("the glued secret is hidden", !out.includes(inner))
    }
    check("hidden with a space between them", !redact("x --password " + value + " https://ann:" + inner + "@h.example/x end").text.includes(value))
  })

  test("KNOWN MISS name-behind-a-colon: <word>:password: <v> leaves <v> visible, with a semicolon, a comma or a blank before the name it is hidden", () => {
    const value = fake(j("Wn6", "fH2vD9", "xS5cPy", "8E"))
    const first = fake(j("Kb3", "tG7wM4", "zU9rNa", "6C"))
    for (const before of ["see note", "machine h login ann password " + first]) for (const quote of ["", "\""]) {
      const shows = (between: string): boolean => redact(before + between + "password: " + quote + value + quote + " end").text.includes(value)
      check("shown behind a colon, but for a quoted value with a digit and no secret before it", shows(":") === (quote === "" || before !== "see note"))
      for (const between of [";", ",", " "]) check("hidden behind " + JSON.stringify(between), !shows(between))
    }
  })

  test("KNOWN MISS quoted-value-behind-a-glued-name: Bearer <w>-token=\"<v>\" leaves <v> visible, with a space before the name it is hidden", () => {
    const value = fake(j("Yc4", "kM7dR2", "nF9sLx", "5T"))
    const first = fake(j("Gp8", "vB3hW6", "qJ2zCe", "9U"))
    for (const before of ["Bearer ", "Cookie: session=", "Authorization: Basic ", "https://h.example/?token="]) {
      const shows = (between: string): boolean => redact(before + first + between + "token=\"" + value + "\" end").text.includes(value)
      check("shown behind a glued name", shows("-"))
      check("hidden behind a space", !shows(" "))
    }
  })

  test("KNOWN DEFECT TRDD-PJ5HZQ8W terminal-code-gaps: a cursor move splits a token, and an assignment or a URL right after a cursor or mode code stays visible", () => {
    const esc = String.fromCharCode(27)
    const colour = esc + "[31m"
    const plain = fake(j("Rw6", "tN2cH8", "mJ4vBq9"))
    for (const code of ["[2J", "[?25h", "[5C"].map(end => esc + end)) for (const text of ["pass" + "word=" + plain, "https://bob:" + plain + "@example.com/x"]) {
      check("shown right after the code " + code.slice(1), shown(code + text, plain))
      check("hidden with a space between them " + code.slice(1), hidden(code + " " + text, plain))
    }
    // (a) A cursor move is not removed by the terminal-code pass, so a token cut by one stays visible; the same cut by a colour code is hidden.
    const token = fake(j("gh", "p_", "Ab3Cd5Ef7Gh9Ij1Kl3Mn5Op7Qr9St1Uv3Wx5"))
    const head = token.slice(0, 18)
    const tail = token.slice(18)
    check("control: the whole token is hidden", hidden(token, token))
    check("control: cut by a colour code it is hidden", hidden(head + colour + tail, head) && hidden(head + colour + tail, tail))
    check("cut by a cursor move the first piece stays", shown(head + esc + "[2A" + tail, head))
    check("cut by a cursor move the second piece stays", shown(head + esc + "[2A" + tail, tail))
    // (b) Fixed (TRDD-Z5T7IXAW, OPEN DEFECTS 2026-12-19 item 1): a colour code written as text (backslash-u001b, U001B, x1b, 033, e) is now removed like the real escape byte,
    // so an assignment value after it is hidden, with the code before the value or before the name. This block pins what is fixed; only (a), the cursor move, is still a miss.
    const value = fake(j("Qx8", "nL3vR7", "kP5wTz2"))
    const assignment = "pass" + "word="
    check("control: the assignment is hidden", hidden(assignment + value, value))
    check("control: a real colour code before the value is removed", hidden(assignment + colour + value, value))
    for (const written of ["u001b[31m", "U001B[31m", "x1b[31m", "033[31m", "e[31m"].map(code => BS + code)) {
      check("hidden now: a written " + written + " before the value", hidden(assignment + written + value, value))
      check("hidden now: a written " + written + " before the name", hidden(written + assignment + value, value))
    }
    // (c) Two coloured tokens with nothing between them are both hidden. A token cut by a colour code and glued to a private key block is hidden too (fixed in e2d8f4d);
    // with a space between, or not cut, both are hidden.
    const first = fake(j("gh", "p_", "Za9Yb8Xc7Wd6Ve5Uf4Tg3Sh2Ri1Qj0Pk9Ol8M"))
    const second = fake(j("gh", "p_", "Mn1Lo2Kp3Jq4Ir5Hs6Gt7Fu8Ev9Dw0Cx1By2A"))
    const pair = colour + first + esc + "[0m" + colour + second
    check("two coloured tokens with nothing between: the first is hidden", hidden(pair, first))
    check("two coloured tokens with nothing between: the second is hidden", hidden(pair, second))
    const cut = fake(j("gh", "p_", "Pq7Rs5Tu3Vw1Xy9Za8Bc6De4Fg2Hi0Jk8Lm6N"))
    const cutHead = cut.slice(0, 18)
    const cutTail = cut.slice(18)
    const body = fake("MIIEpAIBAAKCAQEAwq9Zt3Lm8Kd2Xc7Rt4Wb6Nv1Hy5Pj0Qs")
    const pem = j("-----BEGIN ", "RSA PRIVATE KEY", "-----") + "\n" + body + "\n" + j("-----END ", "RSA PRIVATE KEY", "-----")
    check("control: the uncut token glued to the block is hidden", hidden(cut + pem, cut) && hidden(cut + pem, body))
    check("control: the cut token with a space before the block is hidden", hidden(cutHead + colour + cutTail + " " + pem, cutHead) && hidden(cutHead + colour + cutTail + " " + pem, cutTail))
    check("fixed: the cut token glued to the block: the first piece is hidden", hidden(cutHead + colour + cutTail + pem, cutHead))
    check("fixed: the cut token glued to the block: the second piece is hidden", hidden(cutHead + colour + cutTail + pem, cutTail))
    check("the cut token glued to the block: the block is hidden", hidden(cutHead + colour + cutTail + pem, body))
  })
  test("KNOWN MISS card-glued-to-more-digits: more digits glued after a card number leave it visible when the longer run fails the checksum", () => {
    const card = j("41111111", "11111111") // the public Visa test number, shared with other tests, so not registered through fake()
    const badSum = fake(j("41111111", "111111112"))
    const valid19 = fake(j("41111111", "11111111110"))
    const long = fake(j("41111111", "1111111123456"))
    const hide = (text: string) => redactAll(text, [], new Set(["cards"])).text
    check("control: the card alone is hidden", !hide("card " + card + " x").includes(card))
    check("control: a valid 19 digit run with a card word is hidden", !hide("card " + valid19 + " x").includes(valid19))
    check("shown with a card word and a bad checksum", hide("card " + badSum + " x").includes(badSum))
    check("shown without a card word", hide("ref " + valid19 + " x").includes(valid19))
    check("shown when the run is over 19 digits", hide("card " + long + " x").includes(long))
    check("shown with digits glued before it", hide("card 12" + card + " x").includes(card))
  })
  test('KNOWN DEFECT TRDD-TAZDN7T1 glued-key: an sk- key and an hf_ key glued after x_ stay visible through redact, redactJsonLine, redactAll and redactAnsi, the same key standing alone is hidden by each of them', () => {
    const openai = fake(j('s', 'k-', 'Qm3Lx8Rt2Vn6', 'Pw9Ds4Hk1Yc7', 'Gb5Zj0Fa8Mu3', 'Eq6Tr2Wo9Ni4'))
    const huggingface = fake(j('h', 'f_', 'Ry3Kd8Lw1Nq6', 'Vs0Tg5Bh4Mx9', 'Ea2Zu7Cp3J'))
    const runs: Array<[string, (text: string) => string]> = [
      ['redact', text => redact(text).text],
      ['redactJsonLine', text => redactJsonLine(text).text],
      ['redactAll', text => redactAll(text, []).text],
      ['redactAnsi', text => redactAnsi(text).text],
    ]
    const keys: Array<[string, string]> = [['openai', openai], ['huggingface', huggingface]]
    for (const [kind, key] of keys) {
      for (const [name, run] of runs) {
        check(`${name} shows the ${kind} key glued after x_`, run(`see x_${key} here`).indexOf(key) !== -1)
        check(`${name} hides the ${kind} key standing alone`, run(`see ${key} here`).indexOf(key) === -1)
      }
    }
  })

  // WHY (TRDD-Z5T7IXAW BAIL DEFECTS 2026-12-19, case B): the github rule reads letters and digits greedily, so it takes the first token and the gh p of the second; the underscore after
  // them starts no word, so the body of the second token stays visible. It happens with no terminal code at all, so it is a rule defect (TRDD-TAZDN7T1), not one of the code-free pass.
  test('KNOWN DEFECT TRDD-TAZDN7T1 digit-free-bearer: a Bearer value of letters only, nested in a JSON string, stays visible through redact, redactAll, redactAnsi and redactJsonLine after a line-number prefix, and redactJsonLine hides it on the bare line', () => {
    const t = fake(j('Zxcvbnmlkjhg', 'Qwertyuiopas'))
    const l = JSON.stringify({ msg: JSON.stringify({ Authorization: 'Bearer ' + t }) })
    check('redact shows it', redact(l).text.indexOf(t) !== -1)
    check('redactAll shows it', redactAll(l, []).text.indexOf(t) !== -1)
    check('redactAnsi shows it', redactAnsi(l).text.indexOf(t) !== -1)
    check('redactJsonLine after a line-number prefix shows it', redactJsonLine('12: ' + l).text.indexOf(t) !== -1)
    check('redactJsonLine on the bare line hides it', redactJsonLine(l).text.indexOf(t) === -1)
  })

  test('FIXED TRDD-AHKVGOA6 npmrc-broken-json: redact and redactText hide an _authToken inside a JSON string followed by an escaped quote and the output still parses, as with redactJsonLine', () => {
    const token = fake(j('Ab3Cd7Ef1Gh9', 'Ij5Kl2Mn'))
    expect(/^[A-Za-z0-9]{20}$/.test(token)).toBe(true)
    const d = JSON.stringify({ rc: '//r.example.com/:_authToken=' + token + '"x' })
    const parses = (text: string): boolean => {
      try {
        JSON.parse(text)
        return true
      } catch {
        return false
      }
    }
    check('redact output parses', parses(redact(d).text))
    check('redactText output parses', parses(redactText(d).text))
    check('redact hides the token', redact(d).text.indexOf(token) === -1)
    check('redactText hides the token', redactText(d).text.indexOf(token) === -1)
    check('redactJsonLine output parses', parses(redactJsonLine(d).text))
    check('redactAll output parses', parses(redactAll(d, []).text))
    check('redactAll hides the token', redactAll(d, []).text.indexOf(token) === -1)
    const line = '//r.example.com/:_authToken='
    const slash = String.fromCharCode(92)
    const inner = token.slice(0, 8) + slash + token.slice(8)
    check('a backslash inside the value is hidden with it', redact(line + inner).text === line + mark('npmrc-auth-token'))
    const short = token.slice(0, 15)
    check('15 characters and one backslash are hidden, the backslash stays', redact(line + short + slash).text === line + mark('npmrc-auth-token') + slash)
    check('several trailing backslashes stay', redact(line + token + slash + slash).text === line + mark('npmrc-auth-token') + slash + slash)
  })

  test('KNOWN MISS gitlab-session-cookie-under-16-chars: a session cookie cut to 15 characters is not hidden, with 16 characters it is', () => {
    const short = fake('4f8a2c6e1b9d3a7')
    const edge = fake('4f8a2c6e1b9d3a7c')
    expect(short.length).toBe(15)
    expect(edge.length).toBe(16)
    expect(shown(`Cookie: _gitlab_session=${short}`, short)).toBe(true)
    check('16 characters hidden', hiddenAs(`Cookie: _gitlab_session=${edge}`, edge, 'gitlab-session-cookie'))
  })

  test('KNOWN MISS gitlab-session-cookie-value-with-delimiter: the part of a session cookie value after an ampersand is not hidden, a value without one is', () => {
    const head = fake('9a1b2c3d4e5f60718293')
    const tail = fake('a4b5c6d7e8f901234567')
    expect(head.length).toBe(20)
    expect(tail.length).toBe(20)
    expect(shown(`x?_gitlab_session=${head}&${tail}`, tail)).toBe(true)
    check('head hidden', hiddenAs(`x?_gitlab_session=${head}&${tail}`, head, 'gitlab-session-cookie'))
    check('whole value hidden without the ampersand', hiddenAs(`x?_gitlab_session=${head}${tail}`, head + tail, 'gitlab-session-cookie'))
  })

  test('KNOWN MISS gitlab-session-cookie-fields-beyond-span: a session cookie value more than 512 characters from the name, or past a closing brace, is not hidden; within 512 characters it is', () => {
    // The window pass reads 512 characters around the name and stops at ; { }. The filler field is 7 characters plus its text; from the end of the name to the start of the value are 22 characters plus the filler (name first), and from the start of the value to the start of the name 53 plus the filler (value first).
    const apart = (filler: number) => `"x": "${'a'.repeat(filler)}"`
    const farName = fake('c1d2e3f405162738495a6b7c8d9e0f1a')
    const nearName = fake('d2e3f405162738495a6b7c8d9e0f1a2b')
    const farValue = fake('e3f405162738495a6b7c8d9e0f1a2b3c')
    const nearValue = fake('f405162738495a6b7c8d9e0f1a2b3c4d')
    const nested = fake('0516273849a5b6c7d8e9f0a1b2c3d4e5')
    expect(shown(`{"name": "_gitlab_session", ${apart(480)}, "value": "${farName}"}`, farName)).toBe(true)
    check('name first, 440 characters of other fields between, hidden', hiddenAs(`{"name": "_gitlab_session", ${apart(440)}, "value": "${nearName}"}`, nearName, 'gitlab-session-cookie'))
    expect(shown(`{"value": "${farValue}", ${apart(480)}, "name": "_gitlab_session"}`, farValue)).toBe(true)
    check('value first, 440 characters of other fields between, hidden', hiddenAs(`{"value": "${nearValue}", ${apart(440)}, "name": "_gitlab_session"}`, nearValue, 'gitlab-session-cookie'))
    expect(shown(`{"name": "_gitlab_session", "meta": {"a": 1}, "value": "${nested}"}`, nested)).toBe(true)
  })

  test('KNOWN MISS gitlab-session-cookie-double-url-encoded: a session cookie value after a double-URL-encoded equals sign is not hidden, after a single-encoded one it is', () => {
    const value = fake(j('2b3c4d5e6f708192', 'a3b4c5d6e7f80192'))
    expect(value.length).toBe(32)
    expect(shown(`q=_gitlab_session%253D${value}`, value)).toBe(true)
    check('single-encoded hidden', hiddenAs(`q=_gitlab_session%3D${value}`, value, 'gitlab-session-cookie'))
  })

  test('KNOWN MISS gitlab-session-cookie-split-across-line-wrap: a session cookie value broken by a line wrap is hidden only in its first part, an unbroken value is hidden whole', () => {
    const head = fake('3f9a6c1e8b2d4a7f5c0e')
    const tail = fake('91b3d5f7a2c4')
    expect(head.length + tail.length).toBe(32)
    expect(shown(`Cookie: _gitlab_session=${head}\n${tail}`, tail)).toBe(true)
    check('the unbroken value is hidden whole', hiddenAs(`Cookie: _gitlab_session=${head}${tail}`, head + tail, 'gitlab-session-cookie'))
  })

  test('KNOWN MISS gitlab-session-cookie-uppercase-hex: an upper-case 32-hex session cookie value in a keyword-argument form is not hidden, the same value in lower case is', () => {
    const upper = fake('3F9A6C1E8B2D4A7F5C0E91B3D5F7A2C4')
    expect(/^[0-9A-F]{32}$/.test(upper)).toBe(true)
    expect(shown(`create_cookie(name='_gitlab_session', value='${upper}')`, upper)).toBe(true)
    check('the lower-case value is hidden', hiddenAs(`create_cookie(name='_gitlab_session', value='${upper.toLowerCase()}')`, upper.toLowerCase(), 'gitlab-session-cookie'))
  })

  // WHY (TRDD-0UVFDPQP): the mid-line pass of patterns.ts (redactInlineAssignments) reads a secret-name assignment after other text, and these three limits are accepted (kind c). Each test is red the day its limit is lifted: then turn it into a positive test in patterns.test.ts and delete its entry of ../KNOWN-MISSES.md in the SAME commit.
  test('KNOWN MISS inline-value-cut-at-terminator: an unquoted mid-line value ends at its first whitespace, quote, backslash or one of ; & | < > ( ) { } [ ] , # so a value holding one is hidden only up to it, or not at all when that prefix is not secret-shaped', () => {
    const head = fake('Qm4Rt8Wz2Kd6Hs')
    const rest = fake('Bn7Lc3Vx9Pj5Gf')
    check('the part before the terminator is hidden', hidden(`cd app; DB_PASSWORD=${head};${rest} npm start`, head))
    expect(shown(`cd app; DB_PASSWORD=${head};${rest} npm start`, rest)).toBe(true)
    const tail = fake('Hc5Dw9Ln3Rv7Zt')
    expect(shown(`cd app; API_KEY=ab;${tail} run`, `ab;${tail}`)).toBe(true)
  })

  test('KNOWN MISS inline-identifier-without-digit: an unquoted mid-line value of letters and underscores with no digit is read as a variable name and not hidden, the same value with a digit is', () => {
    const word = fake('QwErTyUiOpAsDfGhJkLz')
    expect(/^[A-Za-z]+$/.test(word)).toBe(true)
    expect(shown(`echo API_KEY=${word}`, word)).toBe(true)
    const withDigit = fake('QwErTyUiOpAsDfGhJk12')
    check('the same shape with a digit is hidden', hidden(`echo API_KEY=${withDigit}`, withDigit))
  })

  test('KNOWN MISS inline-spaced-equals: a mid-line name = value with spaces around the equals sign is code, not read, so it is not hidden; the same pair with no spaces is', () => {
    const spaced = fake('Zr5Tn8Wq2Kd7Hs')
    expect(shown(`if ok: x.password = ${spaced}`, spaced)).toBe(true)
    const tight = fake('Mv6Gb3Xc9Lp4Jf')
    check('the same pair with no spaces is hidden', hidden(`if ok: x.password=${tight}`, tight))
  })
})

describe('known misses: session names and cookies', () => {
  test('KNOWN MISS session-name-with-ordinary-value: a bare session name with a lowercase hex value is not hidden, with a long key-shaped value or in a cookie context it is', () => {
    const hex = fake(j('7c1e9a4f2b8d6035', 'ae17c94b2f60d8a3'))
    const key = fake(j('Qm4Xv9Tz2Lp7Rc3Hn8Wd', 'Bk5Jf1Gs6Ya0Ue4Ii2Oo'))
    expect(hex.length).toBe(32)
    expect(key.length).toBe(40)
    expect(shown(j('session', '=', hex), hex)).toBe(true)
    check('the key-shaped value is hidden', hiddenAs(j('session', '=', key), key, 'assignment'))
    check('the hex value in a Cookie header is hidden', hiddenAs(j('Cookie: session', '=', hex), hex, 'assignment'))
  })

  test('KNOWN MISS cookie-name-outside-the-list: a session cookie value under another name is not hidden, under a listed name it is', () => {
    const value = fake(j('3d9b1f7a5c2e8046', 'bd28a05c3e71f9b4'))
    for (const name of ['connect.sid', '__Host-session', '_app_session', 'session_id']) expect(shown(`Cookie: ${name}=${value}`, value)).toBe(true)
    check('the value under session is hidden', hiddenAs(`Cookie: session=${value}`, value, 'assignment'))
  })

  test('KNOWN MISS cookie-pair-after-a-comma: a secret pair after a comma in a folded Set-Cookie is not hidden, after a semicolon it is', () => {
    const value = fake(j('5a8c0e2b4d6f9137', 'ce39b16d4f820ac5'))
    expect(shown(`Set-Cookie: theme=dark, session=${value}`, value)).toBe(true)
    check('the pair after a semicolon is hidden', hiddenAs(`Set-Cookie: theme=dark; session=${value}`, value, 'assignment'))
  })

  test('KNOWN DEFECT TRDD-4W9L14BF quoted-value-with-a-space: a quoted value with a space inside stays visible, with one at an end only in an option, a call or a tool password, in an assignment it is hidden', () => {
    const value = fake(j('Zq7Lm4Rt9', 'Wx2kVb8Hd5'))
    for (const text of [`db_password=' ${value}'`, `db_password='${value} '`, `password: "\t${value}"`, JSON.stringify({ password: ` ${value}` })]) expect([text, shown(text, value)]).toEqual([text, false])
    for (const text of [`sshpass -p ' ${value}' ssh h`, `--password ' ${value}'`, `f("password", " ${value}")`, `password = ok ? " ${value}" : ""`, `it's password=' ${value}'`, `${"x".repeat(2100)} password=' ${value}'`]) expect([text, shown(text, value)]).toEqual([text, true])
    expect(shown(`password="orange 17 ${value} lamp"`, value)).toBe(true)
    for (const text of [`password="amber lantern"`, `password="amber lantern seven"`, `password="Amber lantern seven kites"`, `password="amber lantern, seven kites"`, `password="amber the lantern seven"`, `password="amber new lantern seven"`, `secret="amber lantern seven kites"`, `token="amber lantern seven kites"`, `pass="amber lantern seven kites"`, `--password "amber lantern seven kites"`, `f("password", "amber lantern seven kites")`, `password = x || "amber lantern seven kites"`, `password = ok ? "amber lantern seven kites" : ""`, `password=amber lantern seven kites`, `it's password='amber lantern seven kites'`, `password="${"amber lantern ".repeat(9)}"`, `${" ".repeat(2_100)}password="amber lantern seven kites"`]) expect([text, /amber lantern|lantern seven|the lantern|new lantern/i.test(redact(text).text)]).toEqual([text, true])
    expect(redact("sshpass -p 'amber lantern seven kites' h").text).toBe("sshpass -p '[JANITOR-REDACTED:assignment]' h")
    for (const name of ["password", "db_password", "passphrase", "PASSWD"]) expect(redact(`${name}="amber lantern seven kites"`).text).toBe(`${name}="[JANITOR-REDACTED:assignment]"`)
    const long = "3f9a1c7e5b2d8f604c1a9e7b3d5f8a26".repeat(2)
    for (const [text, part] of [[`mysql -p' ${value}' db`, value], [`password=" app.${value}"`, value], [`password=" ${value},x9"`, value], [`password=" ${value}[1]"`, value], [`STORAGE_KEY=" ${long}"`, long], [`session="${long} "`, long]] as const) expect([text, shown(text, part)]).toEqual([text, true])
    for (const text of [`sshpass -p '${value} ' ssh h`, `mysql -p'${value} ' db`]) expect([text, shown(text, value)]).toEqual([text, false])
    // Descriptions stay readable; one of four plain words without a word of MESSAGE_WORDS is hidden like a passphrase.
    for (const text of ["stored in keychain", "read from env", "mot de passe", "managed by terraform", "stored in system keychain", "votre mot de passe", "managed by terraform cloud", "ask your team lead"]) expect(redact(`password: "${text}"`).text).toBe(`password: "${text}"`)
    expect(redact('password: "generated during first boot"').text).toBe('password: "[JANITOR-REDACTED:assignment]"')
    check('without the whitespace it is hidden', hiddenAs(`db_password='${value}'`, value, 'assignment'))
    // The text between two strings has blanks at its ends too. A rule that hid it took the name of the secret behind it.
    for (const between of [' DB2_PASSWORD=', ' --client-secret=', ' client_secret_key: ']) expect([between, shown(`echo "token: "${between}"${value}"`, value)]).toEqual([between, false])
  })

  test('KNOWN MISS cookie-value-partly-a-marker: the text glued to a token in a cookie value stays, the token is hidden', () => {
    const token = fake(j('gh', 'p_', 'A1b2C3d4E5f6G7h8I9j0', 'K1l2M3n4O5p6Q7r8'))
    const glued = fake(j('.Zt8Rw3', 'Kp6Ny1Hd'))
    check('the token is hidden', hiddenAs(`Cookie: session=${token}${glued}`, token, 'github-token'))
    const value = fake(j('Zq7Lm4', 'Rt9Wx2kVb8'))
    const old = j('[JANITOR-', 'REDACTED:slack-token]')
    for (const text of [`Cookie: session=${value}${old}`, `\x1b[mCookie: session=${value}\x1b[m${old}`]) expect(shown(text, value)).toBe(true)
  })

  test('KNOWN MISS curl-after-an-open-quote: a curl command in the middle of a line, after a quote that an earlier curl left open, is not read past a quoted argument over several lines, at the start of its line it is', () => {
    const value = fake(j('9f2c6a0e4b8d1357', 'df40c27e5a931bd6'))
    const after = (lead: string): string => `curl 'cut\n${lead}curl -d '{\n}' \\\n -b session=${value} u`
    expect(shown(after('then run '), value)).toBe(true)
    check('at the start of its line it is hidden', hiddenAs(after(''), value, 'assignment'))
    check('with the cookie argument on the line of the command it is hidden', hiddenAs(`curl 'cut\nthen run curl -b session=${value} u\nit's ok`, value, 'assignment'))
  })

  test('KNOWN MISS curl-line-in-data-after-an-open-quote: after a quote that an earlier curl left open, a cookie argument behind quoted data with a line that starts with curl is not hidden, without the open quote it is', () => {
    const value = fake(j('6e1a9c3f5b7d0248', 'fc62e49a07b3d518'))
    const command = `curl -d 'note:\ncurl x\n' -b session=${value} u`
    expect(shown(`the curl 'guide\n${command}`, value)).toBe(true)
    check('without the open quote it is hidden', hiddenAs(command, value, 'assignment'))
  })

  test('KNOWN MISS cookie-set-by-code: a cookie string assigned to a header by code or passed to a call is not hidden, after the header name and a colon it is', () => {
    const value = fake(j('0b4d8f2a6c1e9357', 'ea51d38f6ba42ce7'))
    for (const text of [`headers["Cookie"] = "session=${value}"`, `h.set("Cookie", "session=${value}")`]) expect(shown(text, value)).toBe(true)
    check('after a colon it is hidden', hiddenAs(`headers = {"Cookie": "session=${value}"}`, value, 'assignment'))
  })
})

describe('open defects found by the 2026-12-18 audit', () => {
  test('KNOWN DEFECT TRDD-EIQVEAD9 ansi-escape-eats-first-letter: redactAnsi misses a name whose first letter m, K, H or J ends a cut code, and a key that a second code cuts; it hides a key behind a cut code', () => {
    const key = fake(j('s', 'k-', 'Lp4Qz7Wm2Xc9', 'Vb5Nt8Rj3Gk6', 'Hd1Fs0Ya4Ue7', 'Io2Pa5Zr8Mx3'))
    const esc = String.fromCharCode(27)
    for (const opener of [esc, esc + '[', String.fromCharCode(155)]) {
      const out = redactAnsi('x ' + opener + key).text
      check('hidden after a bare introducer', out.indexOf(key.slice(1)) === -1)
      check('the escape bytes are kept', out.startsWith('x ' + opener + 's'))
    }
    check('hidden after parameters', redactAnsi('x ' + esc + '[1;2' + key).text.indexOf(key.slice(1)) === -1)
    const scroll = esc + '[1;24r'
    check('a key behind a cut code that a scroll region cuts is shown', redactAnsi('x ' + esc + '[1;2' + key.slice(0, 3) + scroll + key.slice(3)).text.indexOf(key.slice(3)) !== -1)
    check('the same key with a whole code in front is hidden', redactAnsi('x ' + esc + '[1;2m' + key.slice(0, 3) + scroll + key.slice(3)).text.indexOf(key.slice(3)) === -1)
    check('plain words after a cursor move are left', redactAnsi(esc + '[Aplain words here').text === esc + '[Aplain words here')
    const aws = fake(j('AK', 'IA', 'QZ7LM2XC9RT4WB3N'))
    for (const opener of [esc + '[', String.fromCharCode(155), esc]) check('a key starting with A is hidden', redactAnsi('x ' + opener + aws).text.indexOf(aws.slice(1)) === -1)
    check('a later kept byte does not glue onto the key', redactAnsi('x ' + esc + aws + esc + '8').text.indexOf(aws.slice(1)) === -1)
    check('P after ESC is kept in the reading', redactAnsi('x ' + esc + 'Password=' + j('Ab3Cd7', 'Ef1Gh9')).text.indexOf(j('Ab3Cd7', 'Ef1Gh9')) === -1)
    const named = j('Jk5Lm9', 'Np3Qr7')
    for (const numbers of ['', '1;2']) check('a name whose m a CSI took is still missed', redactAnsi('x ' + esc + '[' + numbers + 'master_key=' + named).text.indexOf(named) !== -1)
    check('the same assignment with no escape is hidden', redactAnsi('x master_key=' + named).text.indexOf(named) === -1)
    check('an AKIA key after parameters is hidden too', redactAnsi('x ' + esc + '[1;2' + aws).text.indexOf(aws.slice(1)) === -1)
    for (const final of ['7', '8', '=', '>']) {
      const plain = 'password ' + esc + final + 'reset was sent'
      check('plain words next to ESC ' + final + ' are left', redactAnsi(plain).text === plain)
    }
  })

  test('KNOWN DEFECT TRDD-264LU2EZ invisible-character-splits-token: a zero-width space inside a key hides it from redact and redactAnsi, without it both hide the key', () => {
    const key = fake(j('s', 'k-', 'Tn6Bv1Cq8Zx3', 'Wk9Jh2Gf5Ds7', 'Ap4Oi0Uy6Tr1', 'Ew8Qm3Nb5Vc2'))
    const split = `x ${key.slice(0, 6)}${String.fromCharCode(0x200b)}${key.slice(6)}`
    check('redact shows it', redact(split).text.indexOf(key.slice(6)) !== -1)
    check('redactAnsi shows it', redactAnsi(split).text.indexOf(key.slice(6)) !== -1)
    check('redact hides the whole key', redact(`x ${key}`).text.indexOf(key) === -1)
    check('redactAnsi hides the whole key', redactAnsi(`x ${key}`).text.indexOf(key) === -1)
  })

  test('KNOWN DEFECT TRDD-LYDQNS0T known-object-key: redactKnownDeep leaves an object key equal to a known value and masks the same text as a value', () => {
    const value = fake(j('Rk3Vn8', 'Ts5Bq1Jw'))
    const index = buildKnownIndex([{ uuid: j('0b1e2c3d-4e5f-', '4a6b-8c7d-9e0f1a2b3c4d'), kind: 'password', value }]).index
    const done = redactKnownDeep({ [value]: 'plain', other: value }, index)
    check('the key stays', Object.keys(done.value as Record<string, unknown>).includes(value))
    check('the value is masked', (done.value as Record<string, unknown>).other !== value)
  })
})

describe('quoted npmrc token in serialized JSON', () => {
  test('FIXED TRDD-OMD9D9I5 npmrc-quoted-in-serialized-json: a quoted _authToken value inside serialized JSON is hidden by every pass and the output still parses', () => {
    const token = fake(j('Qr4St8Uv2Wx6', 'Yz1Ab5Cd'))
    const d = JSON.stringify({ rc: '//r.example.com/:_authToken="' + token + '"' })
    const deep = redactDeep({ d }).value as { d: string }
    const out: Array<[string, string]> = [['redact', redact(d).text], ['redactAll', redactAll(d, []).text], ['redactText', redactText(d).text], ['redactJsonLine', redactJsonLine(d).text], ['redactDeep', deep.d]]
    for (const [name, text] of out) {
      check(name + ' hides it', text.indexOf(token) === -1)
      expect(() => JSON.parse(text)).not.toThrow()
    }
    const kept = JSON.stringify({ rc: '//r.example.com/:_authToken="${NPM_TOKEN_PLACEHOLDER}"' })
    check('a quoted placeholder is left', redact(kept).text === kept)
  })
})

describe('known defect: card number written as a JSON number', () => {
})

describe("known defect: strings of JSON that is not one whole line", () => {
  test("KNOWN DEFECT TRDD-OCJGTOZM json-string-not-decoded: in JSON that is not one whole line an assignment behind a written line end or with its value in escaped double quotes stays visible through redactText and redactDeep, in a JSON line it is hidden", () => {
    const value = fake(j("Vb6nHq2T", "rW9kLx4C"))
    const visible = (text: string): boolean => text.indexOf(value) !== -1
    const lineOf = (text: string): string => JSON.stringify({ a: "m", out: text })
    const forms: Record<string, (line: string) => string> = {
      "text before": (line) => `[INFO] ${line}`,
      "line number": (line) => `12:${line}`,
      "text after": (line) => `${line} end`,
      "two documents": (line) => `${line} ${line}`,
      "pretty-printed": (line) => JSON.stringify(JSON.parse(line), null, 2),
    }
    const plain = j("pass", "word=", value)
    const quoted = [j("export TOK", "EN=\"", value, "\""), j("--pass", "word \"", value, "\"")]
    // The line ends are real characters here: JSON.stringify writes them as a backslash and a letter.
    const missed = [`x\n${plain}`, `x\t${plain}`, j("x\ntok", "en: ", value), ...quoted, ...quoted.map((pair) => `x ${pair}`)]
    for (const [at, text] of missed.entries()) {
      const line = lineOf(text)
      const pretty = forms["pretty-printed"]!(line)
      check(`${at} redact leaves a whole line`, visible(redact(line).text))
      check(`${at} redactText hides a whole line and each of two lines`, !visible(redactText(`${line}\n${line}`).text))
      check(`${at} redactDeep hides a whole line`, !visible(JSON.stringify(redactDeep({ out: line }).value)))
      check(`${at} redactJsonLine hides a whole line and a pretty-printed document`, !visible(redactJsonLine(line).text) && !visible(redactJsonLine(pretty).text))
      expect(Object.keys(JSON.parse(redactJsonLine(pretty).text))).toEqual(["a", "out"])
      check(`${at} redactAll leaves a pretty-printed document`, visible(redactAll(pretty, []).text))
      check(`${at} redactJsonLine leaves two lines at once`, visible(redactJsonLine(`${line}\n${line}`).text))
      for (const [name, form] of Object.entries(forms)) {
        check(`${at} redactText leaves ${name}`, visible(redactText(form(line)).text))
        check(`${at} redactDeep leaves ${name}`, visible(JSON.stringify(redactDeep({ out: form(line) }).value)))
      }
    }
    const found = [plain, `x ${plain}`, `x\n  ${plain}`, `x\n${j("Authorization: Bear", "er ", value)}`, `x\ncurl -u a:${value} h`, `x\nhttps://u:${value}@h/`]
    for (const [at, text] of found.entries()) for (const [name, form] of Object.entries(forms)) check(`${at} redactText hides ${name}`, !visible(redactText(form(lineOf(text))).text))
    for (const [name, form] of Object.entries(forms)) check(`a member: redactText hides ${name}`, !visible(redactText(form(JSON.stringify({ [j("pass", "word")]: value }))).text))
  })
})

describe("known miss: tool passwords outside a command line", () => {
  test("KNOWN MISS tool-argument-list: a password in an argument list of separate strings stays visible, the same command as one string is hidden", () => {
    const v = fake(j("Qz7Lm2Kd", "Xc9Rt4Wb"))
    const list = ["sshpass", "-p", v, "ssh", "host"]
    check("the list shows it", shown(JSON.stringify(list), v))
    check("redactDeep shows it", JSON.stringify(redactDeep(list).value).includes(v))
    check("the command is hidden", hidden(list.join(" "), v))
  })
})

describe("known miss: a long token with no name", () => {
  test("KNOWN MISS unlabeled-long-token: a long token with no name stays visible unless the option unlabeled is on, the same token under a secret name is hidden", () => {
    const tokens = [fake("5b8d0f3a".repeat(4)), fake("5b8d0f3a".repeat(8)), fake("Hy6Nw3Pt".repeat(6).slice(0, 43)), fake("h7t2r5".repeat(6))]
    for (const token of tokens) {
      for (const text of [`deploy-tool ${token}`, `X=${token} ./run.sh`]) {
        check("redact shows it", shown(text, token))
        check("redactAll shows it", redactAll(text, []).text.includes(token))
        check("the option hides it", !redactAll(text, [], undefined, { secrets: { unlabeled: true } }).text.includes(token))
      }
      check("a secret name hides it", hidden(`API_TOKEN=${token}`, token))
    }
  })
})

describe("known miss: copies that v0.4.0 found by a sign beside them", () => {
  test("KNOWN MISS copies-hunted-with-their-signs: the copy of a long number stays visible, the first one is hidden", () => {
    const number = fake(j("8261937", "4052664", "183"))
    const list = redact('[["NAME=",NUMBER,"y"],[1,NUMBER,2]]'.replace("NAME", ["pass", "word"].join("")).replaceAll("NUMBER", number)).text
    check("the number is hidden once", list.split(number).length === 2)
    const both = redact('["curl -u me:",NUMBER,"NAME=",NUMBER,"y"]'.replace("NAME", ["tok", "en"].join("")).replaceAll("NUMBER", number)).text
    check("only the number behind the name is hidden", both.split(number).length === 2)
    const tool = redact('["sshpass -p NAME=",NUMBER,"y"]'.replace("NAME", ["pass", "word"].join("")).replace("NUMBER", number)).text
    check("a number behind a tool password stays", tool.includes(number))
    const small = '["NAME=",404,"y"]'.replace("NAME", ["pass", "word"].join(""))
    check("a small number stays", redact(small).text === small)
    const float = fake(j("-0.77152", "03012345", "678"))
    for (const each of [float, fake(j("4718", "2093,", "6052", "8841"))]) check("the copy of a number given to a tool stays", redact(`sshpass -p ${each} h\nsee ${each} end`).text.split(each).length === 2)
    check("with a name in front too", redact(`sshpass -p ${["DB", "PASSWORD"].join("_")}=${float} h\nsee ${float} end`).text.split(float).length === 2)
    const secret = fake(j("7c1e9a4f2b8d", "6035ae17"))
    const [longer, end] = [fake(j("Hq2Lw7Ec", "4J")), fake(j("u9Fx", "3PzK"))]
    const overlap = redact(`docker login -pDB_PASSWORD=${longer}\\n${end}://u:${longer.slice(-1)}\\n${end}@h`).text
    check("of two secrets that overlap the end of one stays", overlap.includes(end) && !overlap.includes(longer))
    const weak = fake(j("Ab3dE5f", "G7"))
    const short = fake(j("Rt5vN", "x8Q2"))
    const pair = JSON.parse(redactText(JSON.stringify([short, `pass:"${short}`])).text) as string[]
    check("a weak value at the end of a string: its copy stays, and the line stays JSON", pair[0] === short && !pair[1]!.includes(short))
    const quote = JSON.parse(redactText(JSON.stringify({ a: JSON.stringify({ x: `t ${weak}` }), b: `sshpass -p '${weak}"' h` })).text) as { a: string }
    check("a weak value with a quote is hidden in a document in a string, which stays whole", !quote.a.includes(weak) && typeof JSON.parse(quote.a).x === "string")
    const mixed = JSON.stringify(["", `${secret} mysqldump --${["pass", "word"].join("")}=\\"--${["pass", "word"].join("")}="${secret}`])
    check("quotes that do not match: the copy stays, the password is hidden", redactText(mixed).text.split(secret).length === 2)
    for (const code of ["", "\\u001b[31m", "\\u001b(B"]) {
      const out = redactText(`{"a":"${["API", "KEY"].join("_")}=${code}${float}","b":[${float}]}`).text
      check("a number is hidden in both places, and the line stays JSON", !out.includes(float) && JSON.parse(out).b.length === 1)
    }
    const items = fake(j("5829", "3104,", "7163", "9952"))
    const docker = JSON.stringify("docker login -p`NAME=\"LIST\"".replace("NAME", ["pass", "word"].join("")).replace("LIST", items))
    const broken = redact(`{"a":[${items}],"b":${docker}}`).text
    check("a list of numbers is hidden in both places, and the line stays JSON", !broken.includes(items) && JSON.parse(broken).a.length > 0)
  })
})

describe("known miss: the rest of an unquoted value", () => {
  test("KNOWN MISS rest-of-an-unquoted-value-behind-a-sign: an unquoted value is hidden up to a sign and the rest stays visible, in quotes it is hidden whole", () => {
    const [first, rest] = [fake(j("Kd9mZq", "2x")), fake(j("uz9SSk", "2M"))]
    const name = ["pass", "word"].join("")
    for (const sign of ["&", "|", "<", ">", "#", ";", ",", ")", "]", "{", "}", "`", "\\"]) {
      const out = redact(`use ${name}=${first}${sign}${rest} end`).text
      check(`only the first part is hidden before ${sign}`, !out.includes(first) && out.includes(`]${sign}${rest}`))
      if (sign !== "\\") check(`in quotes all of it is hidden with ${sign}`, !redact(`use ${name}="${first}${sign}${rest}" end`).text.includes(rest))
      check(`at the start of a line with ${sign}`, redact(`${name}=${first}${sign}${rest}`).text.includes(rest) === ")]{};,".includes(sign))
    }
    for (const sign of ["(", "["]) check(`${sign} reads as a call or an index`, redact(`use ${name}=${first}${sign}${rest}`).text.includes(first))
  })
})

describe("known miss: a value in front of an escaped quote", () => {
  test("KNOWN MISS value-in-front-of-an-escaped-quote: a value with text behind an escaped quote stays visible with and without a written code, with both quotes escaped it is hidden", () => {
    const value = fake(j("Hn5bV3kT8yF6", "Qm4Xv9Tz2Lp7"))
    const name = ["tok", "en"].join("")
    for (const code of ["", "\\\\e[m"]) {
      for (const text of [`{"${name}":"${value}${code}\\" more text","b":1}`, `{"${name}":"${value}${code}\\"}`]) check("the value is visible", redact(text).text.includes(value))
      check("with both quotes escaped it is hidden", !redact(`{\\"${name}\\":\\"${value}${code}\\"}`).text.includes(value))
    }
  })
})

describe("known miss: a link that another code breaks off", () => {
  test("KNOWN MISS password-behind-a-broken-off-link: a password that a link code cuts stays visible in a line of JSON when another code breaks the link off, with a whole link it is hidden", () => {
    const [first, rest] = [fake(j("Qw7xKp", "2mZt")), fake(j("Rt9rLv", "4nHd"))]
    const line = (code: string) => JSON.stringify({ t: `https://u:${first}${ESC}]8${code};;http://h${ESC}${BS}${rest}@h` })
    for (const read of [(text: string) => redactText(text).text, (text: string) => JSON.stringify(redactJsonLine(text))]) {
      const broken = read(line(`${ESC}[31m`))
      check("both parts are visible behind a broken link", broken.includes(first) && broken.includes(rest))
      const whole = read(line(""))
      check("both parts are hidden with a whole link", !whole.includes(first) && !whole.includes(rest))
    }
  })

  test("KNOWN MISS kubernetes-value-under-a-plain-name: a base64 value under a plain name in the data of a Kubernetes Secret is not hidden, under a secret name it is", () => {
    const value = btoa(["Vn4kTq8", "Zr2mXc6", "Lp9wB"].join(""))
    const secret = (name: string) => `apiVersion: v1\nkind: Secret\ndata:\n  ${name}: ${value}\n`
    for (const name of ["value", "config"]) for (const out of [redact(secret(name)).text, redactText(JSON.stringify({ kind: "Secret", data: { [name]: value } })).text]) expect(out).toContain(value)
    expect(redact(secret(["pass", "word"].join(""))).text).not.toContain(value)
  })

  test("KNOWN MISS credential-file-forms: rare spellings of .pgpass, a Docker login, a YAML block and a wrapped key are not hidden, the usual ones are", () => {
    const v = ["Vn4kTq8", "Zr2mXc6"].join("")
    const name = ["pass", "word"].join("")
    const key = btoa(["-----BEGIN ", "PRIVATE", " KEY-----\n", "MIIEvQIBADANBgkq".repeat(8)].join(""))
    const lines = key.match(/.{1,64}/g)!
    for (const text of [`db.io:5432:app:joe:a ${v}`, `db.io:5432:app:DOM\\\\joe:${v}`, `::1:5432:app:joe:${v}`, `/var/run/postgresql:5432:app:joe:${v}`, `db:5555:app:joe:${v}`, `${name}s:\n  - |\n    ${v}\n`, `${name}: |\n  ${v} b\n`, `${name}: |\n  sunflower\n`, `+${name}: |\n+  ${v}\n`]) expect(redact(text)).toEqual({ text, hits: {} })
    expect(redact(`auth: ${btoa(`joe:${v}`)}`).text).toContain(btoa(`joe:${v}`))
    const inFront = btoa(`Bag Attributes\n${atob(key)}`)
    expect(redact(inFront).text).toBe(inFront)
    for (const text of [lines.join("\\\n"), lines.map(line => `+${line}`).join("\n")]) expect(redact(text).text).toContain(lines[1]!)
    for (const text of [`db.io:5432:app:joe:${v}`, `${name}: |\n  ${v}\n`]) expect(redact(text).text).not.toContain(v)
    expect(redact(lines.join("\n")).hits).toEqual({ "private-key": 1 })
  })
})
