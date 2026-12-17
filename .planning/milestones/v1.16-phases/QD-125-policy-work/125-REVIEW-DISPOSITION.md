---
phase: 125
review: 125-REVIEW.md
titles: json
findings:
  - id: CR-B1-01
    severity: critical
    disposition: fixed
    title: "An unasserted pin's export reports `reproduces: true` even when its question fails, and writes a non-skipped test that is red in CI"
  - id: CR-B1-02
    severity: critical
    disposition: fixed
    title: "The export of a pin with no expectation does not compile under `noUnusedLocals` (TS6133)"
  - id: CR-B1-03
    severity: critical
    disposition: fixed
    title: "Stored pins with a repeated id (or an id at or past 2^53) make the pin session re-run forever"
  - id: CR-B2-01
    severity: critical
    disposition: fixed
    title: "\"Older revision\" is the less recently decided one, so concurrent revisions invert the diff or make it unavailable"
  - id: WR-A-01
    severity: warning
    disposition: fixed
    title: "The Diff view leaving on its own steals focus from the host page"
  - id: WR-A-02
    severity: warning
    disposition: fixed
    title: "A run's end is never announced if its panel unmounted while it ran"
  - id: WR-A-03
    severity: warning
    disposition: fixed
    title: "`Clear stored pins` drops focus to the document body on both steps"
  - id: WR-A-04
    severity: warning
    disposition: fixed
    title: "Rename mode has no focus move, no Enter or Escape, and returns focus to the card instead of `Rename pin`"
  - id: WR-A-05
    severity: warning
    disposition: fixed
    title: "`Open in Simulator` is an inert button on exactly the pins it is promised for"
  - id: WR-A-06
    severity: warning
    disposition: fixed
    title: "Two tabs of one origin silently overwrite each other's pins (last writer wins)"
  - id: WR-A-07
    severity: warning
    disposition: fixed
    title: "The strip's `pins` item reads `Healthy` while an asserted pin cannot run"
  - id: WR-A-08
    severity: warning
    disposition: fixed
    title: "DiffView's surviving mutants are unpinned negative behaviours (carried item 4)"
  - id: WR-A-09
    severity: warning
    disposition: fixed
    title: "CoverageView is also below the mutation break, and `recorded.md` omits it"
  - id: WR-B1-01
    severity: warning
    disposition: fixed
    title: "A resource key a nested-path redaction reduced (still present) is not a placeholder, so the skip comment asks for stand-ins that cannot help"
  - id: WR-B1-02
    severity: warning
    disposition: fixed
    title: "`UNUSABLE_NAMES` omits names the template itself imports, so an accepted catalog export name can produce a file with a duplicate import"
  - id: WR-B1-03
    severity: warning
    disposition: fixed
    title: "The two `ExportTest` property sweeps run on the default 5 s timeout and are the in-scope flake under load"
  - id: WR-B1-04
    severity: warning
    disposition: fixed
    title: "The reproduce check is looser than the assertion the text writes, for an allow's fields"
  - id: WR-B2-01
    severity: warning
    disposition: fixed
    title: "Coverage counts every record of every batch before the timeline deduplicates it (carried item 4)"
  - id: WR-B2-02
    severity: warning
    disposition: fixed
    title: "A recorded question whose seed does not calibrate is asked bare but named as the recorded subject"
  - id: WR-B2-03
    severity: warning
    disposition: fixed
    title: "The session keeps a result when the questions' inputs move, but BEH-QD-1009 says it MUST discard it"
  - id: WR-B2-04
    severity: warning
    disposition: fixed
    title: "A cancel re-runs the finished prefix, and a stop during the re-read leaves no partial (carried item 1)"
  - id: WR-B2-05
    severity: warning
    disposition: fixed
    title: "Real test gaps in `PolicyDiffSession` (76.42 in `reports/mutation-devtools/mutation.json`) (carried item 5)"
  - id: WR-C-01
    severity: warning
    disposition: fixed
    title: "The plain-page README's \"What it proves\" table has no row for `toolbar.spec.ts` (carried item 1)"
  - id: WR-C-02
    severity: warning
    disposition: fixed
    title: "The upgrade guide's 0.13 explaining section says eight tabs while its `TabId` listing now has nine, and the policy-work breaks have no section"
  - id: WR-C-03
    severity: warning
    disposition: fixed
    title: "The devtools README and BEH-QD-1001's title say the export writes its fixtures as `scriptedPort` doubles; it writes core's fixture builders and fail-closed defaults"
  - id: WR-C-04
    severity: warning
    disposition: fixed
    title: "The overview's `DockModel` row lists the model's stores without `impactReplay` and `coverage`, omits `declared`, and still calls `DockModelOptions` \"the one `nextFrame` effect\""
  - id: WR-C-05
    severity: warning
    disposition: fixed
    title: "The devtools-ui README and its changeset name the last tab `Questions`; its label is `Guards`"
  - id: WR-C-06
    severity: warning
    disposition: fixed
    title: "BEH-QD-1005 names a `ModelBounds` row `diffCandidates`; the row is `policyDiff`"
  - id: IN-A-01
    severity: info
    disposition: fixed
    title: "A withheld row is pinnable and its pin exports, while its own `Test` sub-view refuses (carried item 1)"
  - id: IN-A-02
    severity: info
    disposition: fixed
    title: "The replay's cancel and finish announcements are not the UI-SPEC sentences"
  - id: IN-A-03
    severity: info
    disposition: fixed
    title: "Unreachable line in `summaryOf`"
  - id: IN-A-04
    severity: info
    disposition: fixed
    title: "A sentence is worded in `src/state/`, against the phase's first rule"
  - id: IN-A-05
    severity: info
    disposition: fixed
    title: "DiffView's doc claims a second filter that two lines skip"
  - id: IN-A-06
    severity: info
    disposition: fixed
    title: "The Simulator's update refocus skips `focusWithRing` and fires on a refused update"
  - id: IN-B1-01
    severity: info
    disposition: fixed
    title: "Carried item 1: `PORT_FAILURES` is closed over `PortName`, but its error tags and identifier strings are hand-kept"
  - id: IN-B1-02
    severity: info
    disposition: fixed
    title: "The `UnknownName` sentence promises a resolution fix (a) removed"
  - id: IN-B1-03
    severity: info
    disposition: fixed
    title: "`declaredName` restates `policyNameOf`'s declared half"
  - id: IN-B1-04
    severity: info
    disposition: fixed
    title: "Impossible-state guard: `readable`/`Undecodable` re-checks a body every pin already passed through the Policy codec"
  - id: IN-B2-01
    severity: info
    disposition: fixed
    title: "Diff and replay plans are rebuilt on every timeline publish while a draft is held (carried item 2)"
  - id: IN-B2-02
    severity: info
    disposition: skipped
    title: "\"Diff records are unbounded\" is not a defect (carried item 3)"
  - id: IN-B2-03
    severity: info
    disposition: skipped
    title: "The 60_000 timeout on the property sweeps is reasonable (carried item 6)"
  - id: IN-B2-04
    severity: info
    disposition: fixed
    title: "The coverage drop line says \"this session\", but its ledger covers one read"
  - id: IN-B2-05
    severity: info
    disposition: fixed
    title: "Coverage revision eviction is first-created, and `omittedRevisions` counts evictions, not revisions"
  - id: IN-B2-06
    severity: info
    disposition: fixed
    title: "The `policyDiff` agreement member re-asks outcomes but never checks the class"
  - id: IN-C-01
    severity: info
    disposition: fixed
    title: "The traceability row for BEH-QD-963 still says \"the options are fourteen\""
  - id: IN-C-02
    severity: info
    disposition: fixed
    title: "The devtools-ui changeset says the on-demand mount \"wrote no page storage before\""
  - id: IN-C-03
    severity: info
    disposition: fixed
    title: "ADR-QD-247 and INV-QD-495 cite the deleted spike as ongoing enforcement, and the ADR's \"Measured\" names a renamed file"
  - id: IN-C-04
    severity: info
    disposition: fixed
    title: "INV-QD-490 says `UNTRUSTED_DECODE_BUDGET` \"counts no decode token outside core\""
  - id: IN-C-05
    severity: info
    disposition: fixed
    title: "The newsroom's export golden is never compiled or run, and the spec's header omits replay"
  - id: IN-C-06
    severity: info
    disposition: fixed
    title: "Gate 14's `testExport` runtime check cannot fail"
  - id: IN-C-07
    severity: info
    disposition: fixed
    title: "The devtools README tells readers the pin commands answer `PinCommandResult`, which is not exported"
  - id: IN-C-08
    severity: info
    disposition: fixed
    title: "BEH-QD-946 still says the `connection` store is \"one of the model's fifteen stores\""
  - id: IN-C-09
    severity: info
    disposition: fixed
    title: "No document says what `testExport.catalog.module` is resolved against"
---

# Phase 125: review disposition

| ID | Severity | Disposition | Where |
|---|---|---|---|
| CR-B1-01 | critical | fixed | 125-REVIEW-FIX.md |
| CR-B1-02 | critical | fixed | 125-REVIEW-FIX.md |
| CR-B1-03 | critical | fixed | 125-REVIEW-FIX.md |
| CR-B2-01 | critical | fixed | 125-REVIEW-FIX.md |
| WR-A-01 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-02 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-03 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-04 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-05 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-06 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-07 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-08 | warning | fixed | 125-REVIEW-FIX.md |
| WR-A-09 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B1-01 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B1-02 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B1-03 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B1-04 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B2-01 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B2-02 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B2-03 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B2-04 | warning | fixed | 125-REVIEW-FIX.md |
| WR-B2-05 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-01 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-02 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-03 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-04 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-05 | warning | fixed | 125-REVIEW-FIX.md |
| WR-C-06 | warning | fixed | 125-REVIEW-FIX.md |
| IN-A-01 | info | fixed | 125-REVIEW-FIX.md |
| IN-A-02 | info | fixed | 125-REVIEW-FIX.md |
| IN-A-03 | info | fixed | 125-REVIEW-FIX.md |
| IN-A-04 | info | fixed | 125-REVIEW-FIX.md |
| IN-A-05 | info | fixed | 125-REVIEW-FIX.md |
| IN-A-06 | info | fixed | 125-REVIEW-FIX.md |
| IN-B1-01 | info | fixed | 125-REVIEW-FIX.md |
| IN-B1-02 | info | fixed | 125-REVIEW-FIX.md |
| IN-B1-03 | info | fixed | 125-REVIEW-FIX.md |
| IN-B1-04 | info | fixed | 125-REVIEW-FIX.md |
| IN-B2-01 | info | fixed | 125-REVIEW-FIX.md |
| IN-B2-02 | info | skipped (not a defect) | 125-REVIEW-FIX.md |
| IN-B2-03 | info | skipped (not a defect) | 125-REVIEW-FIX.md |
| IN-B2-04 | info | fixed | 125-REVIEW-FIX.md |
| IN-B2-05 | info | fixed | 125-REVIEW-FIX.md |
| IN-B2-06 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-01 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-02 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-03 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-04 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-05 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-06 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-07 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-08 | info | fixed | 125-REVIEW-FIX.md |
| IN-C-09 | info | fixed | 125-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
