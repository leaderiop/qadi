---
phase: QD-137-devtools-showcase
reviewed: 2026-12-23T16:21:36Z
depth: deep
iteration: 2
files_reviewed: 70
files_reviewed_list:
  - .changeset/cli-calibration-says-what-differs.md
  - .changeset/core-aligned-node-precedence.md
  - .changeset/devtools-calibration-says-what-differs.md
  - .changeset/devtools-deterministic-clock-advances.md
  - .changeset/devtools-explaining.md
  - .changeset/devtools-ui-calibration-says-what-differs.md
  - .changeset/devtools-ui-why-not-names-what-is-missing.md
  - .changeset/devtools-why-not-names-what-is-missing.md
  - apps/website/src/content/docs/docs/packages/cli.mdx
  - apps/website/src/content/docs/docs/packages/devtools-ui.mdx
  - apps/website/src/content/docs/docs/packages/devtools.mdx
  - apps/website/src/content/docs/docs/reference/upgrading.mdx
  - examples/effect-ui-newsroom/e2e/remedyStrings.ts
  - packages/cli/README.md
  - packages/cli/src/Explain.ts
  - packages/cli/src/ExplainLayout.ts
  - packages/cli/src/mcp/Answers.ts
  - packages/cli/src/mcp/WhoCanTool.ts
  - packages/cli/test/ExplainBlocked.test.ts
  - packages/cli/test/ExplainCalibration.test.ts
  - packages/cli/test/ExplainLayout.test.ts
  - packages/cli/test/ExplainUncertain.test.ts
  - packages/cli/test/mcp/WhoCanTool.test.ts
  - packages/core/src/Explanation.ts
  - packages/core/src/Policy.ts
  - packages/core/test/TraceAlignment.test.ts
  - packages/devtools-ui/README.md
  - packages/devtools-ui/src/dock/panels/SubjectCard.tsx
  - packages/devtools-ui/src/state/GuardsView.ts
  - packages/devtools-ui/src/state/WhyNotView.ts
  - packages/devtools-ui/src/styles/Stylesheet.ts
  - packages/devtools-ui/test/dock/FieldEmptied.test.ts
  - packages/devtools-ui/test/dock/Panels.test.ts
  - packages/devtools-ui/test/state/WhyNotCalibration.test.ts
  - packages/devtools-ui/test/state/WhyNotSupply.test.ts
  - packages/devtools/README.md
  - packages/devtools/src/model/DockText.ts
  - packages/devtools/src/model/Inspect.ts
  - packages/devtools/src/model/ReplaySeed.ts
  - packages/devtools/src/model/SimulationFields.ts
  - packages/devtools/src/model/SimulationSession.ts
  - packages/devtools/src/model/WhoCan.ts
  - packages/devtools/src/model/WhoCanText.ts
  - packages/devtools/src/model/WhyNot.ts
  - packages/devtools/src/model/WhyNotRun.ts
  - packages/devtools/src/model/WhyNotSupply.ts
  - packages/devtools/src/model/WhyNotText.ts
  - packages/devtools/test/agreement/runners.ts
  - packages/devtools/test/model/SimulationFieldEmptied.test.ts
  - packages/devtools/test/model/SimulationSession.test.ts
  - packages/devtools/test/model/WhoCanText.test.ts
  - packages/devtools/test/model/WhyNotBlocked.test.ts
  - packages/devtools/test/model/WhyNotCalibration.test.ts
  - packages/devtools/test/model/WhyNotReachable.test.ts
  - packages/devtools/test/model/WhyNotRemedies.test.ts
  - packages/devtools/test/model/WhyNotRemedySound.test.ts
  - packages/devtools/test/model/WhyNotSupply.test.ts
  - packages/devtools/test/model/WhyNotText.test.ts
  - packages/devtools/test/surface.tst.ts
  - spec/README.md
  - spec/behaviors/18-explanation.md
  - spec/behaviors/29-devtools-simulator.md
  - spec/behaviors/38-devtools-explaining.md
  - spec/behaviors/40-devtools-exploring.md
  - spec/behaviors/41-devtools-beyond-the-browser.md
  - spec/decisions/101-the-alignment-of-an-explanation-with-a-trace-is-cores.md
  - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
findings:
  critical: 3
  warning: 5
  info: 1
  total: 9
status: issues_found
---

# Phase 137: Code Review Report, second review

**Reviewed:** 2026-12-23T16:21:36Z
**Depth:** deep for `packages/`; standard for the spec, the changesets and the pages
**Files Reviewed:** 70 (`git diff 2dde4a2e5..HEAD`, planning files left out), at `9d624de01`
**Status:** issues_found

## Summary

All seven findings asked about are closed for the cases they named. Three shapes near CR-01 still give a certain remedy result that is wrong about the real subject, and each was reproduced. The first is the worst: with live or captured answers, the exact fix for a relationship, an event or a signature reads "does not suffice".

Finding numbers continue from `137-REVIEW.md`, so an id names one finding across both files. The probes are in `.scratch/v117-kit/137/review2/` and ran against the built `lib/`, which holds this range's changes.

### The first review's findings

| Finding | Status | Evidence |
|---------|--------|----------|
| CR-01 | Closed as reported; the class is not (CR-04, CR-05, CR-06) | `review/probe.mjs`: the banned subject reads "not certain: would allow if nothing in roles refuses", the real editor "not certain: still Deny, but the record does not carry roles". |
| CR-02 | Closed | `review/probe2.mjs`: "1 branch could have allowed; it is 1 requirement away. 1 more is blocked.", and the popover names the open branch. `probe5.mjs`: the legal-review deny row is now listed as never asked. |
| CR-03 | Closed | `review/probe3.mjs`: under `live`, `isEditor` is unsupplied, with `roles, permissions, subject attributes`. |
| WR-01 | Closed on the card; the MCP answer still misleads (WR-04) | `review/probe6.mjs`: `NotCompared`, "This record was redacted, so it was not compared". |
| WR-02 | Closed; one reading is not a sentence (WR-05) | `review/probe2.mjs`: "Author at $.0.0.0 was allowed in the record and is denied in the replay; 3 more differ". |
| IN-05 | Closed | `SimulationSession.test.ts` passes; `chooseSource` clears a run only while it is running. |
| IN-06 | Closed | `SimulationFieldEmptied.test.ts` and `FieldEmptied.test.ts` pass. |

The fifteen test files that hold these fixes pass (213 tests).

### What was tried and held

- **Certain results** (`fuzz.mjs`): 12,000 generated questions at seed 4242 and 3,000 at seed 1, each asked over fixtures, a live source and a snapshot, with the bare record and with part of the subject truthfully supplied. The shapes include obligations, named policies, field-limited grants, signer roles, both scopes, relationship depth, custom predicates that read the subject and the resource, matchers against the subject, the action and the resource, and the three combining algorithms. No certain remedy and no evaluate-all leaf was wrong once the shapes of CR-04 and CR-05 were left out. The generator gives roles no permissions, so it does not reach CR-06.
- **One closest branch**: the summary, the popover, who-can and the MCP `who_can` name the same branch and the same blocker for a held and for a mixed denial (`surfaces.mjs`).
- **Past the bound**: with 61 branches, the summary reads "1 branch could have allowed; … 60 more are blocked", which is right.
- **`AlignedNode.precedence`**: correct for the three algorithms and for a value outside the union (its test compares it with `evaluate`). Only devtools' readings of a finished trace call `foldAligned`; `evaluate` never does, so the hot path pays nothing. Its spec text and changeset match the code.

## Critical Issues

### CR-04: With live or captured answers, the exact fix for a relationship, an event or a signature "does not suffice"

**File:** `packages/devtools/src/model/WhyNotSupply.ts:229`, `:47-50`; the cause is `packages/devtools/src/model/SimulationSource.ts:119-126`
**Issue:** A remedy such as "with relationship owner on doc-1" writes the edge into the form's input. Under `Live` and `Snapshot` the ports answer from the host or from the capture and never read that input, so the edit changes nothing and the run denies. The supply rule counts a port's field as supplied under those sources, so the denial is stated as certain. Ran `live.mjs` and `snap-words.mjs`, a subject who lacks only the edge:

```
hasRelationship("owner"), live       with relationship owner on doc-1 -> does not suffice: still Deny    truth: Allow
hasRelationship("owner"), snapshot   the same                                                            truth: Allow
hasActed("submitted"), live          with event submitted on doc-1    -> does not suffice: still Deny    truth: Allow
hasSignature("approved"), live       with signature approved on doc-1 -> does not suffice: still Deny    truth: Allow
```

A combined fix that holds such an edit fails the same way. The panel tells the reader that the one fix that works is useless. It breaks INV-QD-488 ("neither verified nor said not to suffice"). The behaviour is older than these fixes; the certainty it claims is what they promise. The committed property runs over fixtures only, and plan 13's live run varied the custom predicate, not these edits. `qadi explain` and the MCP use fixtures and are not affected.
**Fix:** For a remedy run, let the rows the edit added be answered before the source's own ports (a layer over `portsOf` that answers those rows and passes every other question on). If that is too much now, do not state the result: when the source is not `Fixtures` and the edit wrote a port's field, answer `CouldNotVerify` or an uncertain result that says the source answers this port itself. Add live and snapshot arms to `WhyNotRemedySound.test.ts`.

### CR-05: Listing one resolver attribute makes an answer about the subject's own attributes certain

**File:** `packages/devtools/src/model/WhyNotSupply.ts:80-82`; stated in `spec/behaviors/38-devtools-explaining.md:326-329`
**Issue:** Over fixtures, once the form lists any resolver attribute, a `hasAttribute` requirement needs nothing more. The evaluator reads the subject's own attributes first, and nobody supplied those. The rule for a live source says exactly this and requires them; the fixtures rule does not. Ran `live.mjs`: `allOf([hasPermission(publish), not(hasAttribute("suspended", eq(true)))])`, a real subject who owns `suspended: true`, and a reader who typed the resolver attribute `team: news`:

```
with permission article:publish -> ✓ verified: this would allow      truth: Deny
```

Evaluate-all has the same hole (`snap-words.mjs`): for a subject who owns `dept: news` it prints `✕ denied: the subject's dept equals "news"` and lists nothing as unsupplied. The other way round (subject attributes listed, resolver attributes not) is hedged correctly.
**Fix:** When the subject does not own the attribute and the resolver attributes are listed, still need the subject's:

```ts
: isSupplied("attributes", input, source)
  ? subjectAttribute
  : eitherAttribute
```

Then correct BEH-QD-974 and add the case to `WhyNotSupply.test.ts` and to the property.

### CR-06: "With role X" adds the role's name only, and its result is stated as certain about granting the role

**File:** `packages/devtools/src/model/WhyNotSupply.ts:191-198` (`readsSame`)
**Issue:** In a host, a role brings its permissions and the roles it inherits (`fromRoles`). The edit adds only the name, and `readsSame` then treats every permission, and every other role, as untouched. Both directions are wrong. Ran `surfaces.mjs` on the newsroom's own `canWriteArticle`, with its real role graph:

```
a Reader:  with role Editor -> does not suffice: still Deny
the Reader given the newsroom's role Editor (it inherits article:write): Allow
```

And `roles.mjs`, for `allOf([not(hasPermission(publish)), hasRole("Editor")])` with an `Editor` that carries `article:publish`:

```
with role Editor -> ✓ verified: this would allow      truth: Deny
```

Neither the panel nor the pages searched (both devtools READMEs and pages, `spec/behaviors/29` and `38`) say that the role is its name only. `qadi explain` and the MCP `explain` answer say the same.
**Fix:** In `readsSame`, keep the record's answer for `HasPermission` and `HasRole` only when the edit left the roles alone, so these read `not certain` with `permissions` or `roles` named. Or decide that the edit means the bare name and say so in its label, for example "with role Editor, without its permissions". The choice is the owner's; what stands today is a certain sentence a reader will take the other way.

## Warnings

### WR-04: The MCP `explain` answer misinforms the agent in two places

**File:** `packages/cli/src/mcp/ExplainTool.ts:34`, `packages/cli/src/Explain.ts:130-139`, `packages/cli/src/mcp/Answers.ts:134-139`
**Issue:**

1. The tool's description, which the agent reads, still says "which changes would allow it, each verified". The same answer now carries `RestsOnUnsupplied`. `cli.mdx` was corrected; the description and its copy at `spec/overview.md:1237` were not.
2. With the default `--redact id`, the record is reduced by the MCP server itself, but the sentence says "erased by its sink's redaction" (ran, `surfaces.mjs`, on a record no sink had redacted). The answer carries no fix, and it still lists `unseeded` fields, which cannot help. That a looser `--redact` is the way out stands only in a source comment on the schema. D-27 asked for the fix to name it.

**Fix:** Change the description to "each verified or marked not certain". For `NotCompared`, say that the record was redacted before it was compared, without naming the sink, and tell the agent that `--redact whole` or `paths:` on the MCP server is what makes a comparison possible.

### WR-05: The refusal's sentence is broken for every relationship and event denial

**File:** `packages/devtools/src/model/WhyNotRun.ts:138-145`, `:179`
**Issue:** `readingOf` answers "could not be established", which is then placed after "was" or "is". Ran `live.mjs`: "the subject is owner of the resource at the root was denied in the record and **is could not be established** in the replay." Over fixtures a record that asked a relationship or an event and got "no" always replays as not established, so this is what `qadi explain` prints for all of them.
**Fix:** Word the reading so that it follows both verbs, for example "not established": "was denied in the record and is not established in the replay". Quote the label, since it is a clause of its own.

### WR-06: A negation that was never asked is shown as the word "not"

**File:** `packages/devtools/src/model/WhyNotText.ts:225-226`
**Issue:** The lines print the node's label, and a negation's label is `not`. Ran `snap-words.mjs`: `○ never asked: not`, and after evaluate-all `○ not measured: not. The record does not carry roles: yours to supply.` A newcomer cannot tell what was not asked. D-24 now puts more negations into this list. The blocker line already names the inner requirement.
**Fix:** Word a `Negated` leaf as the blocker does: `never asked: not banned`. One helper can serve the three lines.

### WR-07: A branch is called open, "1 requirement away", when meeting it triggers a deny row

**File:** `packages/devtools/src/model/WhyNot.ts:224-225`; claimed at `:45` and in BEH-QD-972
**Issue:** A deny row that was asked and did not match counts as out of the way. When its condition shares the branch's requirement, meeting that requirement makes it match. Ran `surfaces.mjs`: `rules([denyWhen(allOf([hasRole("Author"), draft])), permitWhen(hasRole("Author"))])` under `DenyOverrides`, for a subject with no role and a draft:

```
summary, popover:  1 branch could have allowed; it is 1 requirement away: Author
with role Author:  Deny
```

The doc comment says "meeting its requirements then allows". The committed property gives every leaf its own role, so it cannot see this. The remedy list tells the truth here; the popover and who-can have no remedy list.
**Fix:** State the limit where the claim is made (the comment, BEH-QD-972, both READMEs), and drop "then allows". Detecting it would need a run per branch, which `whyNot` is not allowed to make.

### WR-08: The JSON and the MCP answer count blocked branches as merely omitted

**File:** `packages/cli/src/Explain.ts:237`, `packages/cli/src/mcp/Answers.ts:103`
**Issue:** D-35 says a branch past the bound is never counted as one that could have allowed when it is blocked. The terminal and the dock follow it. The JSON carries `omitted: 11` and no summary, so a script or an agent cannot know that all eleven are blocked (ran, 61 branches).
**Fix:** Add `omittedBlocked` (its count is enough) to the answer when it is present in the model.

## Info

### IN-08: A field emptied by a slip cannot be made "not stated" again

**File:** `packages/devtools/src/model/SimulationFields.ts:519`
**Issue:** Adding a chip and removing it leaves the field at `none`, which is an answer. By reading, no control on that field takes the answer back; the way out is to load the record into the Simulator again. The word `none` is now visible, so this is no longer silent.
**Fix:** Let `none` itself be removed, or say in the README that opening the record again clears it.

## Would a fix change what the dock shows?

- **CR-04**: yes, the remedy lines under `Live` and `Snapshot` only.
- **CR-05**: yes, the remedy and evaluate-all lines once a resolver attribute is listed.
- **CR-06**: yes, any "with role …" remedy line.
- **WR-05**: yes, the refusal card. **WR-06**: yes, never-asked and not-measured lines of a negation.
- **WR-04, WR-07, WR-08**: no.

By reading, no image of the showcase page shows one of these lines: its two remedy stories grant a permission over the default source, and their words are right today. The images were not opened.

## Not reviewed

- No build, typecheck, browser test, coverage, mutation or gate run. The dock was not opened; its panels were read, and their state functions were run.
- The three findings under a live source were shown through `verifyRemedies`, the function the panel calls, not by clicking in the dock.
- A record whose trace is cut below the root, and a policy read from a catalogue by reference, were not run.
- The showcase page and its captures wait for plans 16 and 17. Its text was read only for the two remedy stories.
- `spec/traceability.md` was not checked row by row, and necessity (code that guards against nothing) was not assessed.

---

_Reviewed: 2026-12-23T16:21:36Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
