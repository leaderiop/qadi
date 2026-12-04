---
phase: QD-119-example-app
plan: 06
subsystem: examples
tags: [effect-ui, newsroom, subject-switching, sign-out, cookie, hydration, vitest]

requires:
  - phase: QD-119-example-app
    provides: "plans 01 to 05: the member, the per-request page handler, sessions, the 200-row desk, the guarded routes and the publish flow"
provides:
  - "SubjectCookie: the one source of the browser's subject key (the qadi_subject cookie), as a service with a browser layer and a jar layer for tests"
  - "SignIn, SignOut and ReadSubjectKey commands, each answered with the key read back from the cookie"
  - "the toolbar: a picker that changes nothing until Switch user, Sign out, Re-check access, a live announcement for each"
  - "the root subscriptions on pageshow, visibilitychange and focus that re-read the cookie and run SetSubject only when the key differs"
  - "src/client/main.ts, the browser entry, and the refused-page-state branch proved to render the app once"
affects: [QD-119-07, QD-119-08, QD-119-09]

status: complete
requirements-completed: []
# EXAPP-04 and EXAPP-02 are not marked here: later plans of this phase still declare each of them.
commits: 5
plan_head_before: d00d704ecdbcca31c8b02ee88c640edfaa16b921
plan_head_after: 50041bc269349f92115000d2be24423b169934aa

actuals:
  tokens: 24700
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "the browser's subject key is read from the qadi_subject cookie and nowhere else; a missing or undecodable cookie is the undefined subject state"
    - "a switch is a command that ends in SetSubject: the toolbar stays busy until it has run, so the previous subject's allow never sits beside an idle button"
    - "options that name other personas render only after adoption (a client-only Ready message), because a served page names only its own subject"
    - "the page's wake-up events are subscriptions of the root, and an unchanged cookie runs nothing"

key-files:
  created:
    - examples/effect-ui-newsroom/src/client/SubjectCookie.ts
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/test/Switch.play.test.ts
    - examples/effect-ui-newsroom/test/Fresh.test.ts
  modified:
    - examples/effect-ui-newsroom/src/client/start.ts
    - examples/effect-ui-newsroom/src/server/content.ts
    - examples/effect-ui-newsroom/src/server/session.ts
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/src/ui/Commands.ts
    - examples/effect-ui-newsroom/src/ui/Toolbar.ts
    - examples/effect-ui-newsroom/test/Session.test.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts

key-decisions:
  - "Sign-out ends with the subject set to anonymous's key, not to an undefined state: SetSubject cannot express undefined (the binding documents logged out as core's anonymous subject under its own key). SignOut posts /session/sign-out, then GET /session, which now also sets qadi_subject for the session it describes, and the command succeeds with the key read back from the cookie."
  - "The picker's options arrive after adoption (a Ready message from a subscription that never runs on the server), because the pinned Session and Concurrency tests forbid another persona's name in a served page."
  - "The page's wake-up events: effect/ui/html's HtmlSubscription has onWindow(focus) only and no pageshow or visibilitychange, so those two are Subscription.make over Stream.fromEventListener, suspended so a server render never touches window."
  - "A refused page state is proved with the app's own start(): a state naming another subject in one decision entry (the last occurrence, because the first sits in the viewer entry, which ForeignSubject does not read) and a missing #state both render once."

patterns-established:
  - "A test that records marks (frame and call counts) at the moment a held request is released, then asserts over the frames after the mark"

duration: one session
completed: 2026-12-04
---

# Phase QD-119 Plan 06: Switching Subjects Summary

**Switching, signing out, going back and a tab change all re-ask every decision as the new subject, with the previous allow in no frame after the server's answer, and a page state that is not ours renders the app once.**

## Accomplishments

- A switch is a user action in two steps: choosing in the picker changes nothing; Switch user posts `/session`, reads the key the server set in `qadi_subject`, runs `SetSubject`, and only then goes idle and announces `Viewing as ...`. The desk's 200 rows are re-asked as exactly two `/__decide` requests of 100 `editArticle` questions under the new key (D-16a).
- Sign out clears the session, learns anonymous's key from the cookie, switches to it, goes to the desk and announces `Signed out.`; a failure says `Couldn't sign out. Try again.` and leaves the subject unchanged. The same holds for a failed sign-in.
- Going back after a switch re-fetches the page as the new subject; `pageshow`, `visibilitychange` and `focus` re-read the cookie; an unchanged cookie runs nothing (no `qadi/SetSubject` in the message log); a cookie another tab cleared reads as anonymous's key.
- `Re-check access` issues `RecheckDecisions` (two POSTs of 100) and announces `Access re-checked.` once.
- `src/client/main.ts` is the browser entry; `Fresh.test.ts` proves the fresh branch empties the container and renders one `h1`, one `main#content`, one toolbar, and an interactive page.

## Task Commits

1. Task 1 (tracer) RED: `ecd6c9ab` test(119-06): switching user shows the previous allow in no frame and re-asks as the new subject
2. Task 1 GREEN: `36e875ad` feat(119-06): switching user re-asks every decision as the new subject
3. Task 2 RED: `d00000bc` test(119-06): sign-out, back after a switch, the cookie subscription and Re-check access
4. Task 2 GREEN: `93a11966` feat(119-06): sign-out, back after a switch and the cookie subscription
5. Task 3: `50041bc2` feat(119-06): the browser entry, and a page state not ours renders once

Commits is 5 (measured with `git rev-list --count d00d704e..HEAD` before this SUMMARY's own commit).

## TDD Gate Compliance

Task 1 and Task 2 each have a RED `test(...)` commit before their GREEN `feat(...)` commit (`ecd6c9ab` then `36e875ad`; `d00000bc` then `93a11966`); the RED runs failed for the named reason (nothing to click at the new buttons, no `qadi_subject` on `GET /session`). Task 3's `Fresh.test.ts` needed `stateTextOf` and `main.ts` together, so it is one commit; its non-vacuity was shown by mutation (removing `container.replaceChildren()` fails two of its three tests). The Task 1 and Task 2 tests were also shown non-vacuous by mutation: removing `SetSubject` after sign-in fails both Switch tests; making the root ignore a changed key fails four wake-up tests; making `SignedOut` skip `SetSubject` fails the sign-out test.

## Which module drove the document events

Not `effect/ui/testing`'s `TestGlobalEvents`. The harness drives real happy-dom events: `handle.fire("window" | "document", type)` dispatches `new Event(type)` on the happy-dom `window` or `document` and then settles, so the production subscription (`HtmlSubscription.onWindow("focus")`, and `Stream.fromEventListener` for `pageshow` and `visibilitychange`) is the thing that reacts.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Sign-out cannot set an "undefined" subject**
- **Found during:** Task 2 design
- **Issue:** the plan says sign-out runs `SetSubject` "to the undefined state", but `SetSubject` requires a key; the binding documents logged out as anonymous's key.
- **Fix:** `SignOut` succeeds with anonymous's key read from the cookie; `GET /session` (additive) sets `qadi_subject` for the session it describes. No change under `packages/`.
- **Files modified:** `src/server/session.ts`, `src/ui/Commands.ts`, `src/client/start.ts`, `src/ui/Toolbar.ts`
- **Commit:** `93a11966`

**2. [Rule 3 - Blocking] Persona names in a served page**
- **Found during:** Task 1, full-suite run
- **Issue:** a picker listing every persona put another subject's name in the server HTML, which pinned Session and Concurrency tests forbid; those expectations cannot change.
- **Fix:** options render after a client-only `Ready` message; a test asserts the select shows the signed-in persona and offers every user with no blank option.
- **Commit:** `36e875ad`

**3. [Rule 3 - Blocking] `src/server/content.ts` outside the plan's `files_modified`**
- **Issue:** the server role needs interrupt layers for `SignIn`, `SignOut` and `ReadSubjectKey` so `Adoption.ssr.test.ts` stays green unchanged.
- **Fix:** added to `articleServices`.
- **Commit:** `36e875ad`, `93a11966`

**4. [Rule 3 - Blocking] No `pageshow` or `visibilitychange` in `HtmlSubscription`**
- **Fix:** `Subscription.make` over `Stream.fromEventListener`, suspended; `focus` uses `HtmlSubscription.onWindow`. Plan acceptance greps counting three `HtmlSubscription` matches in `App.ts` therefore find one (`onWindow("focus"`), with the other two present as `Subscription.make("page/pageshow"...)` and `Subscription.make("page/visibilitychange"...)`.
- **Commit:** `93a11966`

No existing test expectation, doc example, budget row, pinned list, plant or house-style rule was changed, and nothing under `packages/` changed.

## Verification

`pnpm --filter @qadi/example-effect-ui typecheck` clean; `pnpm exec vitest run` in the example: 11 files, 67 tests passed before Task 3, Fresh adds 3. `RecheckOnAdoption(h` appears in exactly 1 source file. `pnpm check:pr` exit 0 on the first run (the `EngineAgreement` flake did not occur, so no rerun). Last lines of `reports/119-06-check-pr.log`:

```
[run-check 18/18] pnpm surface:self-test
> node scripts/surface-diff.mjs --self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Known Stubs

None.

## Threat Flags

None. The new surface is the client reading its own non-HttpOnly `qadi_subject` cookie and `GET /session` additionally setting that same cookie for the session it already described; neither releases anything the session did not already hold, and `HttpOnly` `qadi_session` is still the only credential.

## Self-Check: PASSED

Created files exist (`SubjectCookie.ts`, `main.ts`, `Switch.play.test.ts`, `Fresh.test.ts`) and commits `ecd6c9ab`, `36e875ad`, `d00000bc`, `93a11966`, `50041bc2` are ancestors of HEAD.
