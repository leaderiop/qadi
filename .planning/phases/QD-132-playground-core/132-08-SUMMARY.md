---
phase: QD-132-playground-core
plan: 08
subsystem: website-playground
tags: [share-link, compression-stream, url-fragment, clipboard, hostile-input, playwright]

requires:
  - phase: QD-132-03
    provides: "spike: pass (precondition)"
  - phase: QD-132-05
    provides: "the hidden #copy, #share-status, #share-fallback and #link-notice in the page skeleton"
  - phase: QD-132-07
    provides: "run(false) as the entry for a run the page starts itself; the lifecycle states"
provides:
  - "share.js: MAX_FRAGMENT_LENGTH, MAX_UNPACKED_BYTES, withinFragmentLimit, presetFragment, encodeState, decodeFragment"
  - "Copy link: #preset=<id> on an exact preset match, else #v1.<base64url(deflate-raw(URLSearchParams))>, written with history.replaceState and copied with the clipboard, with a focused and selected fallback field"
  - "a guarded open of any fragment (first load and hashchange) that falls back to preset 1 with the cause named in #link-notice"
  - "view.js linkNotice and shareStatus: the UI-SPEC sentences as total mappings"
  - "test/share.test.ts (22 tests) and e2e/share.spec.ts (17 tests)"
affects: [QD-132 plans 09 and 10]

actuals:
  tokens: 45000
  tasks: 3
  commits: 4
plan_head_before: c0863b5565e122fa90276471b4c6815eccdadd48
plan_head_after: b4ba23d716c6742341b15b8e5ced9e7edf3ca8f7

tech-stack:
  added: []
  patterns:
    - "a closed refusal union (TooLong, BadEncoding, Unpack, TooLargeUnpacked, UnknownVersion, BadKeys, UnknownPreset) mapped to notice copy by one switch with a never default"
    - "the one fragment-length comparison lives in withinFragmentLimit, called with the hash as location.hash holds it (the # counted), by both encode and decode"
    - "decompression read chunk by chunk with a running byte count; reader.cancel() once past the bound"
    - "a hostile-fragment table in Playwright whose expected notice text is built from the same cut rule the page uses"

key-files:
  created:
    - apps/website/src/playground/share.js
    - apps/website/test/share.test.ts
    - apps/website/e2e/share.spec.ts
  modified:
    - apps/website/src/playground/page.js
    - apps/website/src/playground/view.js
    - apps/website/src/pages/playground.astro
    - apps/website/e2e/layout.spec.ts
    - apps/website/e2e/states.spec.ts

key-decisions:
  - "The container is URLSearchParams text and nothing else is parsed on the main thread: no JSON.parse, no recursion, no Effect; the field texts reach only the engine in the worker"
  - "share.js returns Promises (CompressionStream is promise-based); the no-async rule is for packages/*, and this is page code"
  - "A field the engine refuses on a shared state falls back to preset 1 by tracking the link's own run id (linkRun) in show(), so a newer visitor run is never mistaken for it"
  - "The notice is written after the fallback run, because every run clears #link-notice"
  - "Cut text is counted in code points, so a surrogate pair is never split"

patterns-established:
  - "a state's words are decided in view.js; page.js writes them with textContent, value and hidden only"

requirements-completed: [PLAY-04, PLAY-02]

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase 132 Plan 08: Share link Summary

**Share any playground state as a URL fragment (`#preset=<id>` or `#v1.` base64url of a deflate-raw `URLSearchParams` container) and open any fragment through a guarded path that names every refusal and falls back to preset 1.**

## Accomplishments

- **Two link forms.** `presetFragment` writes `preset=<id>` only when all four texts equal a preset's `JSON.stringify(value, null, 2)` texts and action exactly; every other state is `v1.` plus base64url (no padding) of `CompressionStream("deflate-raw")` over `new URLSearchParams([["p"…],["s"…],["r"…],["a"…]]).toString()`. No compression library.
- **Caps, exactly.** `MAX_FRAGMENT_LENGTH = 32_768` is compared once, in `withinFragmentLimit`, on a hash that includes its `#` (`location.hash.length`); `decodeFragment` and `encodeState` both call it. `"#" + 32,767 chars` is within; `"#" + 32,768` is not. A hash of exactly 32,768 characters is not refused for length; 32,769 gives `TooLong`. `MAX_UNPACKED_BYTES = 270_000`: unpacking counts while streaming and cancels the reader once the count passes it (exactly 270,000 is allowed). Encoding refuses a container over 270,000 UTF-8 bytes, so a link this page writes is one it opens.
- **Every D-25 cause is its own refusal** and its own sentence in `#link-notice`: length, base64url (regex plus length mod 4), unpack failure (including invalid UTF-8 and a missing `DecompressionStream`), unpacked size, version, key set (exactly `p s r a` once each, any order), unknown preset, and an engine-refused field (`the {input} in the link was refused: {message}`). Visitor or engine text is cut to 60 code points plus `…`.
- **Fallback.** A refusal, or a shared state whose field the engine refuses, selects preset 1, fills the fields, runs it (without scrolling) and then writes the notice. A shared state that decodes but fails evaluation (preset 6's policy with an empty action) opens as shared, `Custom (edited)`, and shows `Failed`. The notice clears at the next run, preset change or successful `hashchange`.
- **Copy link.** `history.replaceState`, then `navigator.clipboard.writeText(location.href)`, then `Link copied to the clipboard.` in `#share-status`; no in-flight indicator, the label never changes. A rejected (or absent) clipboard shows `#share-fallback`, sets `#share-field` to `location.href`, focuses and selects it (the one focus move), and says so. Too large leaves the URL unchanged with the too-large line; no `CompressionStream` gives `This browser cannot build a share link.`
- **Nothing leaves the browser:** `fetch(`, `sendBeacon` and `XMLHttpRequest` count 0 in `page.js` and `share.js`.

## Fragment lengths (the `#` counted)

| Preset | `#preset=<id>` | same state as `#v1.` |
|--------|----------------|----------------------|
| editor-reads-title | 26 | 395 |
| anonymous-denied | 24 | 390 |
| unwired-resolver-denies | 31 | 202 |
| suspended-editor-refused | 32 | 384 |
| author-edits-own-draft | 30 | 338 |
| publish-needs-action | 28 | 278 |
| a typical custom link (preset 1, action `write`) | | 398 |

The longest `#v1.` link the unit test builds under the cap (incompressible policy text) is within 16 characters of 32,768 and decodes back to its four texts byte for byte. A 20,000,000-byte bomb packs to a 25,935-character hash; the decoder read 278,528 bytes of it before cancelling (the bound plus about 8 KB).

## TDD record (Task 2)

**RED.** `test(132-08): pin the share codec, its caps and every refusal` (30565c6ed). 22 tests; 7 passed against Task 1's share.js (the cap, the preset forms, `UnknownPreset`, `UnknownVersion`), 15 failed. Evidence for the classifier: `pnpm exec vitest run test/share.test.ts -t "round trips four empty texts" --reporter=tap-flat`, exit 1, target `test/share.test.ts > the #v1. codec > round trips four empty texts`, `TypeError: encodeState is not a function`; `gsd check tdd-red-evidence` answered `RED_EVIDENCE_OK (target_test_failed)`. The full-file TAP report was not classifiable (`Non-TAP data`: vitest's tap-flat writes multi-line `actual`/`expected` values for the decode assertions as bare lines), so the evidence is the single-target run. `semanticAssessment`: the target ran and failed at its first call of the function this task adds; the other failures in the full run were planned assertions (`UnknownVersion` where `State`, `BadKeys`, `Unpack` or `TooLargeUnpacked` was expected), not load or fixture faults.

**GREEN.** `feat(132-08): the #v1. share codec` (c89d74547): 22/22. Two test-data defects surfaced and were fixed in the same commit, neither an expectation change: the first LCG lost precision past 2^53 and degenerated into a repeating cycle (so "incompressible" text compressed), now `Math.imul`; and a 50 MB bomb packs to about 48 KB, over the link cap, so the bomb test uses 20 MB.

**REFACTOR.** None.

## Task commits

1. `0cf085263` feat(132-08): share and open a preset by link (tracer; verify re-run end to end, passed)
2. `30565c6ed` test(132-08): pin the share codec, its caps and every refusal (RED)
3. `c89d74547` feat(132-08): the #v1. share codec (GREEN)
4. `b4ba23d71` feat(132-08): copy any state, open any link, name every failure

## Verification

- `pnpm --filter @qadi/website check`: exit 0 (`astro check` 0 errors, vitest 5 files / 71 tests, build, Playwright 63 passed including the 17 in `share.spec.ts` and the contrast run).
- `pnpm exec tsc --noEmit -p apps/website`: clean.
- Acceptance greps: `MAX_FRAGMENT_LENGTH = 32_768` 1; `history.replaceState` 1; `from "(effect|@qadi/core)` in share.js 0; `deflate-raw` 2; `.cancel(` 1; `fatal: true` 1; `32_769` 1; `withinFragmentLimit(` outside comments 3; `[<>]=? *MAX_FRAGMENT_LENGTH` 1; `linkNotice` in view.js 1; `Showing the default preset instead.` 1; `navigator.clipboard.writeText` 1; `fetch(|sendBeacon|XMLHttpRequest` 0 in each file.
- Hostile fragments, through the built page: 32,769 characters, `#v1.@@@`, non-deflate data, a 300,000-byte bomb, `#v2.x`, a missing key, a 200-character preset id (cut to 60 plus `…`) and a policy of `{` each load preset 1 with `Allow` and the exact notice. A 320px viewport with a refused clipboard on a link of about 31,000 characters keeps `scrollWidth <= innerWidth` while the field scrolls inside itself.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan 07's specs assumed Copy link stayed hidden**
- **Found during:** Task 3
- **Issue:** `e2e/layout.spec.ts` un-hid `#copy` by script to pin the button pair, and `e2e/states.spec.ts` made `copy` conditional in the Tab order. With `#copy` visible by default the first is redundant and the second under-asserts.
- **Fix:** removed the un-hide line; the Tab-order expectation now always includes `copy` (the plan 07 summary named the layout test; the states test is the same assumption).
- **Files modified:** `apps/website/e2e/layout.spec.ts`, `apps/website/e2e/states.spec.ts` (outside this plan's `files_modified`)
- **Commit:** b4ba23d71

**2. [Rule 3 - Blocker] The sandbox git-dir sits in the other repository's `.git`**
- **Issue:** the plan commit ledger (`gsd-plan-head-before-…`) lives under the linked worktree's git dir, which is under `/Users/mohammadalmechkor/Projects/Perso/qadi/.git/worktrees/`, a path this run must not write.
- **Fix:** the base was taken from `git rev-parse HEAD` at start (`c0863b556…`) and `commits:` measured with `git rev-list --count c0863b556..HEAD` (4).

**Total deviations:** 2 (1 bug, 1 blocker workaround). **Impact:** none on behaviour.

## Known limits

- A field text holding a lone surrogate is not byte-for-byte: `URLSearchParams` converts it to U+FFFD, as the platform does for every form value.
- The decoder accepts non-canonical base64url trailing bits (`atob` discards them); it is not a safety issue, and the container is still fully validated.
- The clipboard fallback relies on `readonly` input selection; the clipboard write itself needs a browser that grants it (Safari may refuse after an `await`, which is exactly the fallback path).

## Known Stubs

None.

## Threat Flags

None. T-132-19 to T-132-22 are mitigated as planned (bomb cancelled and pinned; named refusal per check; causes inserted with `textContent` and cut; no network call in either file).

## Self-Check: PASSED

- `apps/website/src/playground/share.js`, `apps/website/test/share.test.ts`, `apps/website/e2e/share.spec.ts` exist.
- Commits `0cf085263`, `30565c6ed`, `c89d74547`, `b4ba23d71` are ancestors of HEAD.
