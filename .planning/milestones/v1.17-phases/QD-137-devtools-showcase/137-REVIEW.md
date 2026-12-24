---
phase: QD-137-devtools-showcase
reviewed: 2026-12-23T12:19:00Z
depth: deep
iteration: 1
files_reviewed: 89
files_reviewed_list:
  - .changeset/cli-calibration-says-what-differs.md
  - .changeset/devtools-calibration-says-what-differs.md
  - .changeset/devtools-deterministic-clock-advances.md
  - .changeset/devtools-trace-offset-never-negative.md
  - .changeset/devtools-ui-calibration-says-what-differs.md
  - .changeset/devtools-ui-undetermined-mark-in-brackets.md
  - .changeset/devtools-ui-virtual-duration.md
  - .changeset/devtools-ui-why-not-names-what-is-missing.md
  - .changeset/devtools-why-not-names-what-is-missing.md
  - apps/website/astro.config.mjs
  - apps/website/e2e/docs.spec.ts
  - apps/website/e2e/landing.spec.ts
  - apps/website/src/assets/devtools/captures.json
  - apps/website/src/components/Capture.astro
  - apps/website/src/components/landing/Architecture.astro
  - apps/website/src/content/docs/docs/devtools-showcase.mdx
  - apps/website/src/content/docs/docs/packages/cli.mdx
  - apps/website/src/content/docs/docs/packages/devtools-ui.mdx
  - apps/website/src/content/docs/docs/packages/devtools.mdx
  - apps/website/src/content/docs/docs/reference/upgrading.mdx
  - apps/website/src/content/docs/docs/walkthrough.mdx
  - apps/website/src/data/landing-budget.js
  - apps/website/src/styles/landing.css
  - apps/website/src/styles/starlight.css
  - apps/website/test/captures.test.ts
  - examples/nextjs-newsroom/README.md
  - examples/nextjs-newsroom/app/edge/divergent/page.tsx
  - examples/nextjs-newsroom/e2e/dev/showcase.spec.ts
  - examples/nextjs-newsroom/e2e/hydration-counts.spec.ts
  - examples/nextjs-newsroom/e2e/support/Captures.ts
  - examples/nextjs-newsroom/src/client/Divergent.tsx
  - examples/nextjs-newsroom/src/client/Dock.tsx
  - examples/nextjs-newsroom/src/domain/policies.ts
  - examples/nextjs-newsroom/src/server/layer.ts
  - examples/nextjs-newsroom/src/server/ports.ts
  - examples/nextjs-newsroom/src/ui/Shell.tsx
  - examples/nextjs-newsroom/test/devtools-services.test.ts
  - examples/nextjs-newsroom/test/dock-source.test.tsx
  - examples/plain-page/e2e/journeys/inspector.spec.ts
  - packages/cli/README.md
  - packages/cli/src/Explain.ts
  - packages/cli/src/ExplainLayout.ts
  - packages/cli/src/mcp/Answers.ts
  - packages/cli/test/ExplainCalibration.test.ts
  - packages/devtools-ui/README.md
  - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
  - packages/devtools-ui/src/dock/panels/Simulator.tsx
  - packages/devtools-ui/src/state/GuardsView.ts
  - packages/devtools-ui/src/state/WhyNotView.ts
  - packages/devtools-ui/src/state/Words.ts
  - packages/devtools-ui/test/dock/Panels.test.ts
  - packages/devtools-ui/test/dock/SimulatorClock.test.ts
  - packages/devtools-ui/test/dock/WhyNotPanel.test.ts
  - packages/devtools-ui/test/state/WhyNotCalibration.test.ts
  - packages/devtools-ui/test/state/WhyNotSupply.test.ts
  - packages/devtools-ui/test/state/WhyNotView.test.ts
  - packages/devtools-ui/test/state/Words.test.ts
  - packages/devtools/README.md
  - packages/devtools/src/model/AdvancingClock.ts
  - packages/devtools/src/model/PortFaults.ts
  - packages/devtools/src/model/Simulation.ts
  - packages/devtools/src/model/SimulationSession.ts
  - packages/devtools/src/model/TraceView.ts
  - packages/devtools/src/model/ViewText.ts
  - packages/devtools/src/model/WhyNot.ts
  - packages/devtools/src/model/WhyNotRun.ts
  - packages/devtools/src/model/WhyNotSupply.ts
  - packages/devtools/src/model/WhyNotText.ts
  - packages/devtools/test/model/AdvancingClock.test.ts
  - packages/devtools/test/model/SimulationSession.test.ts
  - packages/devtools/test/model/TraceView.test.ts
  - packages/devtools/test/model/WhyNotCalibration.test.ts
  - packages/devtools/test/model/WhyNotSupply.test.ts
  - scripts/check-package-install.mjs
  - scripts/check-website-claims.mjs
  - scripts/lib/llms-txt.mjs
  - scripts/lib/website-captures.mjs
  - scripts/lib/website-head.mjs
  - spec/README.md
  - spec/behaviors/29-devtools-simulator.md
  - spec/behaviors/38-devtools-explaining.md
  - spec/behaviors/40-devtools-exploring.md
  - spec/decisions/146-one-evaluation-environment-states-its-shadowing.md
  - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
  - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
  - spec/invariants.md
  - spec/overview.md
  - spec/process/definitions-of-done.md
  - spec/traceability.md
findings:
  critical: 3
  warning: 3
  info: 7
  total: 13
  necessity: 0
status: issues_found
---

# Phase 137: Code Review Report

**Reviewed:** 2026-12-23T12:19:00Z
**Depth:** deep for `packages/`, `scripts/` and `examples/nextjs-newsroom`; standard for the rest
**Files Reviewed:** 89 (`git diff d3fc049d8..HEAD`, planning files left out; four of the 18 captures were also looked at)
**Status:** issues_found

## Summary

The clock fix holds. The why-not fix is incomplete: bug A's cause, a run on a subject the record does not describe, still produces false answers in two places, and the new blocker-first heading is false for common policy shapes, including the policy in the showcase's first capture.

Each Critical finding was reproduced against the built `lib/`. The scripts are in `.scratch/v117-kit/137/review/` (`probe.mjs`, `probe2.mjs`, `probe3.mjs`, `probe5.mjs` to `probe7.mjs`).

What was tried and held:

- **Clock** (`probe4.mjs`, live source, deterministic clock): a healthy port under its own deadline is not timed out; a slow one is; retry backoff ends and counts 80 virtual ms for two 40 ms waits; a `Timeout` fault of ten minutes ends in 2 ms; interrupting a run interrupts the port. The four test files for the clock, the session, the supply rule and calibration pass (182 tests).
- **Evaluate-all over fixtures**: roles, permissions, subject attributes, nested negation, obligations and a custom predicate all read as not measured.
- **Newsroom in production**: `/__diagnostics` stays behind `devtools:read` (a test asserts 403 for Yasmine), and the dock's code loads only after that route answers 200. The wiring report carries port names and wrappers, no value. The client log holds only what that browser tab decided. No exposure found.
- **Changesets**: each public type change found in the diff is named, and the bumps are right.

## Critical Issues

### CR-01: "Verify remedies" says "verified: this would allow" for a subject who would still be denied

**File:** `packages/devtools/src/model/WhyNotRun.ts:269-277` and `:408-435`; worded at `packages/devtools/src/model/WhyNotText.ts:91-92`
**Issue:** Remedies run on the same bare subject that made bug A: an id, no roles, no permissions, no attributes. `unsuppliedBy` is applied to evaluate-all only, so a remedy's result is stated as fact whatever it read. Ran `allOf([hasPermission(publish), not(hasRole("banned"))])`, recorded for a subject who holds `banned`:

```
remedy  with permission article:publish -> ✓ verified: this would allow
the same subject, given that permission -> Deny
```

The same happens with `not(hasAttribute("suspended", …))`. The reverse is wrong too: for `allOf([hasPermission(publish), hasRole("editor")])` and a real editor, the dock says the permission `does not suffice: still Deny`, and the truth is `Allow`. Calibration cannot catch either, because the first denied part short-circuits the replay. Over fixtures this is the only mode of `qadi explain` and the MCP `explain` tool (`remedyRunOf`), so all three agree on the wrong answer, and an agent reads it as `VerifiedAllow`.

The gap is older than this phase, but it is the same defect as D-02, it ships first in 0.13.0, and this phase publishes a page that teaches the verdict. `devtools-showcase.mdx:81-83` says "A verified remedy says what would allow" and "the dock measures only what the record holds"; neither is true of a remedy run.
**Fix:** Run `unsuppliedBy` on each remedy run's own trace, with the input the edit produced, and add a result member beside the three:

```ts
RestsOnUnsupplied: { readonly verdict: Verdict; readonly fields: ReadonlyArray<string> }
```

A field an edit wrote is not thereby known: granting one role lists `roles`, but not the roles the subject already had. Judge supply on the input before the edit, and exempt only the exact requirement the edit satisfies. Word it as "would allow, if the subject's roles do not refuse it: the record does not carry roles". Carry it through the CLI layout, `Answers.ts`, the changesets and the page. In the showcase's own two stories the current results are correct.

### CR-02: "Blocked by" and "Without it" are false when the blocker does not block, or is not the only one

**File:** `packages/devtools/src/model/WhyNotText.ts:131-143`, `packages/devtools-ui/src/state/GuardsView.ts:124-128`, required by `spec/behaviors/38-devtools-explaining.md:91`
**Issue:** The new comment says "no branch's distance matters while it holds". `blockers` collects every deny row and negation under any denied node, so that is untrue in three ordinary cases. The first two are regressions: before this phase both lines gave the correct distance.

1. **A blocker inside one alternative.** `anyOf([allOf([hasRole("Author"), not(suspended)]), hasRole("Editor")])` for a suspended author. The popover reads `Blocked by: ✕ A negated requirement held: not you are suspended`, and the heading says "Without it, 2 branches could have allowed; the closest is 1 requirement away". Adding only `Editor`, still suspended, answers `Allow`.
2. **A permit row before a deny row under `FirstApplicable`**, which is the default of `rules`. The popover reads `Blocked by: ✕ A deny row matched: draft`; meeting the permit row with the deny row still matching answers `Allow`. `PermitOverrides` gives the same false line (ran).
3. **A later deny row that was never asked**, which is the showcase's own capture. `canPublishArticle` has two deny rows and stops at the first. The heading reads "A deny row matched: the embargo has not lifted. Without it, 1 branch could have allowed". With the embargo lifted and the permission held, the answer is still `Deny`: "you have not reviewed it for legal". After evaluate-all with the permission supplied, the branch even reads "nothing denied". The unasked deny row is mentioned nowhere. `devtools-showcase.mdx:55-56` and `packages/devtools.mdx:46-47` repeat it: "Without that row, one branch … is left".

**Fix:** Decide per branch whether a blocker applies to it: it must sit on the path from the branch to the root (an `All`, `Negated` or table ancestor), and in a table it must win under that table's combining. Lead with a blocker only when every listed branch has one; otherwise state the closest open branch as before. For case 3, report the table's `Deny` rows that were never asked, for example "1 deny row was never asked: you have not reviewed it for legal", and do not call such a branch measured. Then change BEH-QD-972, both pages, the alt text if it changes, and retake `denied-by-a-rule`.

### CR-03: Under a live or snapshot source, evaluate-all still counts a custom predicate that read an empty subject as denied

**File:** `packages/devtools/src/model/WhyNotSupply.ts:108` (and `:85`), stated in `spec/behaviors/38-devtools-explaining.md:294`
**Issue:** `HasCustom` counts as unsupplied over fixtures only. `CustomPredicateShape.evaluate` receives the whole `AuthSubject`, not an id, so under `Live` the host's real predicate runs on the form's bare subject. Ran `hasCustom("isEditor")` with a predicate that reads `subject.roles.has("editor")`, for a real editor, under `live`:

```
evaluate-all: ✕ denied: custom predicate 'isEditor'      unsupplied: []
heading:      it is 2 requirements away
the truth:    the predicate allows this subject
```

This is the denial D-02 says the panel never states. The opposite case, a predicate that refuses a banned role, would be counted as allowed. A snapshot replays an answer captured from the same bare subject, so it follows by reading; that arm was not run.
**Fix:** Under `Live` and `Snapshot`, a custom predicate needs what the subject carries, as `HasAttribute` already does there:

```ts
HasCustom: (): Reads => (_input, source) =>
  source._tag === "Fixtures" ? ["custom"] : ["roles", "permissions", "subjectAttributes"],
```

Add a live row to `WhyNotSupply.test.ts`, and correct the requirement and both README paragraphs.

## Warnings

### WR-01: The refusal card contradicts itself when the record was redacted, which is the MCP's default

**File:** `packages/devtools/src/model/WhyNotRun.ts:117-129`, `packages/devtools/src/model/WhyNotText.ts:195-203`
**Issue:** `differenceOf` also takes the reason of a baseline that was never compared. The card then reads: "Replaying it with the same input also gave Deny, but not in the same way: the logged record had 2 resource fields erased by its sink's redaction, so the replay's input is not the one it was decided on and nothing was compared." It claims the same input and a different route, then says neither is known. The fix line, "supply those fields, then evaluate again", cannot help: `baselineDiff` refuses an erased record whatever is supplied. The MCP redacts a resource to its id by default, so its `explain` answers this for any denial whose resource has another field and whose bare replay also denies (ran with `mcpRedaction`), under the key documented as "what differs all the same". `cli.mdx`, both package READMEs and the changesets call it "the same verdict by another route".
**Fix:** Give `NotCompared` its own sentence and fix line: "This record was redacted, so it was not compared: …" and "Fix: ask for a record whose resource was kept" (`--redact` for the MCP). Keep "not in the same way" for `Checked`.

### WR-02: "Says what differs" often says only how many nodes differ

**File:** `packages/devtools/src/model/WhyNotRun.ts:123-129`
**Issue:** When the outermost change is not a flipped verdict, the sentence is `summarise`'s fallback: "also gave Deny, but not in the same way: differs at 3 nodes, with the same verdict." That gives no node, no path and no field, although three changesets, `cli.mdx`, `devtools.mdx` and `upgrading.mdx` promise "what differs". The CLI test pins this form as the expected text. A record of a role holder denied elsewhere gives it (ran, first case of `probe2.mjs`). Where a node is named, the text is a tag and a path, "HasRole at $.1", with no label.
**Fix:** Name the first differing node by its label and both readings, from `comparison.differences`, then the count of the others.

### WR-03: Some dock words the page quotes are checked by nothing, though the walk says all are

**File:** `examples/nextjs-newsroom/e2e/dev/showcase.spec.ts:4-5`, `scripts/lib/website-captures.mjs:256-259`
**Issue:** The spec's header says "Every word the page quotes is found on screen", and D-16 asks for that. The walk checks the words of `captures.json` and the labels its own steps press or read; step 36 checks inline code inside captions only. The prose quotes 67 strings that are no row's word. The walk covers many of them, but not `this decision was answered from the cache`, `cache miss`, `if defaulted`, `served`, `the page's real ports are never touched`, `the recent ones rather than all of them`, `(could not be established)` or `a record carries what the ports answered inside its trace, never as fixtures a rerun could use`. Rewording one of them in the dock leaves the page wrong and every gate green. Checked today by script: each still exists in the source, so nothing is stale yet.
**Fix:** Have step 36 read the inline code of the built showcase page, and require each to be a row's word, a string of a dock text module, or an entry in a short list of what a reader types (ids, URLs, form input). Otherwise correct the header.

## Info

### IN-01: A composed word's own part is not checked against any source

**File:** `scripts/lib/website-captures.mjs:167-176`
**Issue:** With `fixed`, the text may add anything. `does not suffice: still Allow and it is safe to grant` with the fixed part `does not suffice: still` passes step 36 (ran). Only the browser walk catches it.
**Fix:** Say so in the rule's comment, or require the rest to match another word of the row.

### IN-02: The image budget refuses a valid inline or remote image

**File:** `scripts/lib/website-captures.mjs:199-202` and `:357-360`
**Issue:** A `data:` image is reported as "`/docs/a/`: data:image/png;base64,AAAA is not in the build", and so is an `https:` one (ran). In a `srcset`, a data URI is also cut at its comma. No page has either today.
**Fix:** Skip `data:` sources, and give a remote image its own message.

### IN-03: The manifest's commits will not exist after a squash merge

**File:** `apps/website/src/assets/devtools/captures.json`, `scripts/lib/website-captures.mjs:285`
**Issue:** Every row names `ebebfe62d…`, a commit of this branch. The last milestone was squash-merged, which leaves such a hash unreachable from `main`. The gate checks its form only, so the record of what an image shows is lost without a failure.
**Fix:** Record the release version or the pull request beside the commit, or merge without squashing.

### IN-04: The clock changeset promises more than the clock does

**File:** `.changeset/devtools-deterministic-clock-advances.md:5`
**Issue:** "A simulation under the deterministic clock always finishes." A live port that never settles and has no deadline still hangs it, and an infinite sleep is left to the `TestClock` on purpose (`AdvancingClock.ts:40`). The README says the narrower and correct thing: a run with `Slow` or `Timeout` armed finishes.
**Fix:** Use the README's sentence in the changeset.

### IN-05: Changing the answer source still leaves a long run in flight

**File:** `packages/devtools/src/model/SimulationSession.ts:694-700`
**Issue:** `setClock` and `setFaults` now end a run; `chooseSource` does not. Under the live clock with `Slow` at a long delay, switching the source leaves `Run` disabled until the delay ends. By reading; D-03 names the clock, the fault and the policy only.
**Fix:** Clear a run in flight there too, and keep a finished result.

### IN-06: A list emptied by hand counts as supplied

**File:** `packages/devtools/src/model/WhyNotSupply.ts:39-42`
**Issue:** The rule is documented: an empty list is an answer. In the form, adding a role and removing it leaves `roles: []`, so evaluate-all then states "denied" for a role leaf with nothing on screen to show that the reader claimed "no roles".
**Fix:** Show a listed but empty field as "none" in the form.

### IN-07: A doc comment is attached to a constant instead of its function

**File:** `examples/nextjs-newsroom/e2e/support/Captures.ts:71-76`
**Issue:** "A page at one panel width…" describes `openSized`, but a second comment and `const HEIGHT` stand between them.
**Fix:** Move `HEIGHT` above the comment.

## Not reviewed

- The built site was not opened, and no page was rendered. Another reviewer has it.
- No build, typecheck, browser test, coverage, mutation or full gate 14 run. The probes used the existing `lib/`. The trace offset fix and the bracket fix were read, not run.
- Of the 18 captures, four wide crops were looked at; no narrow crop was.
- `spec/traceability.md` and the invariants were searched, not checked row by row.
- The Snapshot arm of CR-03 was reasoned, not run.

---

_Reviewed: 2026-12-23T12:19:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
