---
phase: QD-115-effect-4-2
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - pnpm-workspace.yaml
  - pnpm-lock.yaml
  - packages/core/test/v4-api-smoke.test.ts
  - AGENTS.md
  - spec/README.md
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
  necessity: 1
status: issues_found
---

# Phase QD-115: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Reviewed the diff against `3d7cee3b`. The lockfile move is clean. Every `effect`, `@effect/*` entry resolves to 4.2.0, and the only 4.1.x strings left are unrelated packages (`@astrojs/prism`, `chalk`, `proper-lockfile`). The only `effect@3.x` entry, `effect@3.20.0`, was already there. `undici@8.14.0` and `ws@8.23.1` are new versions of existing names, pulled in by `@effect/platform-node@4.2.0`. `undici@8.12.4` and `ws@8.22.1` stay for other consumers.

All five new smoke pins assert real behaviour, with known vectors for Digest, Mac and Hash.string. They are not tautologies. Examples: `WebCrypto === globalThis.crypto`, the RFC 4231 case 2 tag, the same-path replacement count, and the `waiting` flag. The test file follows house style: submodule namespace imports, `it.effect`, no `as`, `any` or `!`, and no Node built-ins.

Every cited 4.2.0 source line number matches `node_modules/effect/src` exactly:
- `http/Cookies.ts` at 62, 64, 243, 501, 634, 676
- `crypto/WebCrypto.ts:37`
- `crypto/Digest.ts` at 85, 135, 159
- `crypto/Mac.ts` at 67, 152, 279, 295
- `crypto/SecureRandom.ts:282`
- `reactivity/AsyncResult.ts` at 159, 216, 262, 271
- `Hash.ts:449`

The AGENTS.md §4 `catchTags` claim holds: `Effect.catchTags` at `Effect.ts:4998` still takes the object-form handler table. The `peerUi` catalog comment is accurate, and `effect/ui` is marked `@stability unstable` in `node_modules/effect/src/ui/*.ts`. The CCR-QD-508 row is accurate except for the points below.

## Warnings

### WR-01: Cookies pin comment claims a dependency that does not exist

**File:** `packages/core/test/v4-api-smoke.test.ts` (the Cookies banner comment, about line 130, last sentence)
**Issue:** The comment says "The subject cookie the decisions route and the example app read depends on this shape." Nothing in the repo imports `effect/http/Cookies`; the only importer is this test. The example app reads the session through Next's `cookies()` (`examples/nextjs-newsroom/src/server/session.ts:14`) and parses the raw `cookie` header (`userFromCookieHeader`, `api.ts:56`). `packages/http` has no cookie code. The spec in this repo gates claims of this kind (AGENTS.md §15), and this one is false as written. It would send a future maintainer who breaks the pin looking for a consumer that is not there.
**Fix:** Say what is true, for example "No @qadi package reads `effect/http/Cookies` today; this pins the 4.2 shape ahead of the Effect UI binding", or drop the sentence.

## Info

### IN-01: Three of the five pins guard an API no Qadi source uses yet

**Category:** necessity
**File:** `packages/core/test/v4-api-smoke.test.ts` (Cookies, effect/crypto and Hash.string blocks and tests)
**Issue:** `grep` over `packages/*/src` finds no use of `effect/http/Cookies`, `effect/crypto/*` or `Hash.string`. The banners describe consumers that are future tense: "the subject key will be computed with", "name#hash will carry". Only `AsyncResult` is used by `@qadi/react`. The file header says it pins the APIs "we depend on", so these three pins fail on drift that nothing depends on yet. This rests on judgment, because the phase deliberately pre-pins APIs for the queued Effect UI binding, and the pins are cheap. The evidence is that no consumer exists in the repo today.
**Fix:** Keep them, but state in each banner that the pin is anticipatory and name the milestone that will consume it, so it is clear why the file now holds APIs without a consumer. Alternatively move them into the Effect UI phase.

### IN-02: Lockfile carries unrelated transitive bumps the CCR row does not mention

**File:** `pnpm-lock.yaml` (`@babel/code-frame` 7.29.7 to 7.29.17, `@babel/runtime` 7.29.13 to 7.29.17, new `@babel/helper-validator-identifier@7.29.17`); `spec/README.md:445`
**Issue:** The lockfile diff contains Babel bumps that no Effect package pulls in. The CCR row says the move is "the four Effect packages" and says nothing about the Babel bumps. The `ws` and `undici` bumps are explained by `@effect/platform-node@4.2.0`. The Babel ones are not. The row says only that the pinned tools are unchanged. It is a minor audit-trail gap in a row that is otherwise precise.
**Fix:** Add a clause such as "the `pnpm update -r` also refreshed `@babel/*` 7.29.x transitives". Alternatively revert them with a targeted update.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
