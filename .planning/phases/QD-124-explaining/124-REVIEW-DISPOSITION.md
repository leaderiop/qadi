---
phase: 124
review: 124-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The remedies route's default policy does not require the read permission (N5)"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "A Simulator sweep keeps its remedy rows after the grant is withdrawn"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "Why-not results outlive the input and source they were measured under"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Nothing tests that calibration and combined fixes run on the session's source"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "The blocker reading's \"only through denied nodes, never into a Deny row\" rule has no test"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "Nothing tests that the session keeps a granted report when its selection store republishes"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Test headers cite the wrong BEH ids"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "The unkeyable sentence gives only one of the five reasons a record cannot be keyed"
  - id: IN-03
    severity: info
    disposition: skipped
    title: "Necessity, already defended elsewhere: `pointOrder` repeats the timeline's own order"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "A call with a duration but no outcome is drawn as finished in one view and in flight in the other"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "The plan read builds a live recorder on every recompute"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "The trace summary counts interrupted calls as failed"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "Smaller test gaps in the new diff and trace modules"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "The policy-walk budget does not see a walk that avoids the six names"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "The page pause compares one session's log position with another session's entries"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "Carried item 1, confirmed. The island unmounts its React root inside the host's React commit"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "Carried item 2, confirmed. \"clear view\" keeps points A and B, and the Changes tab then blames the log's bound"
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "Carried item 4, confirmed and measured. The Log toolbar needs 1,279 to 1,700 px in a 1,248 px row"
  - id: WR-10
    severity: warning
    disposition: fixed
    title: "Carried item 5, confirmed. The time-travel wiring makes a vanishing dock the natural result, and nothing guards it"
  - id: WR-11
    severity: warning
    disposition: fixed
    title: "A poll restart within one subject keeps the previous server's remedies grant"
  - id: WR-12
    severity: warning
    disposition: fixed
    title: "A pause that fails while moving leaves the page painted, with no Resume control anywhere"
  - id: WR-13
    severity: warning
    disposition: fixed
    title: "Stamps are taken from the shown timeline, so rows that arrive while the Log is paused get the wrong page position and the wrong drop count"
  - id: WR-14
    severity: warning
    disposition: fixed
    title: "Why-not lists key their items by the sentence, so a repeated label duplicates a React key"
  - id: WR-15
    severity: warning
    disposition: fixed
    title: "New renderer files write their own words, contrary to \u00a713b and to the phase's own pattern"
  - id: IN-09
    severity: info
    disposition: fixed
    title: "Carried item 3, confirmed. The `compareButton` doc comment describes a rule the code no longer has"
  - id: IN-10
    severity: info
    disposition: fixed
    title: "Carried item 6. The real test and mutation gaps"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "`Recorded.ts` says its matcher is built once, but builds it per entry"
  - id: IN-12
    severity: info
    disposition: fixed
    title: "A repeated action announcement can overwrite a newer one"
  - id: IN-13
    severity: info
    disposition: fixed
    title: "During a remedies run the Why-not lists revert to the decision's own ranking"
  - id: IN-14
    severity: info
    disposition: fixed
    title: "Dock words live in `src/state/`, not beside the models in `@qadi/devtools` as D-25 and UI-SPEC rule 1 require"
  - id: IN-15
    severity: info
    disposition: fixed
    title: "Several new remedies tests assert absence after a fixed wall-clock wait"
  - id: WR-16
    severity: warning
    disposition: fixed
    title: "`ssr.spec.ts` sends its requests to hard-coded `127.0.0.1:3211`, the owner's tunnel, whatever `baseURL` the run uses"
  - id: WR-17
    severity: warning
    disposition: fixed
    title: "`page-pause.spec.ts` changes shared server state and depends on running last"
  - id: WR-18
    severity: warning
    disposition: fixed
    title: "(N1) no README or website page says the remedies permission does not hide the policy text"
  - id: WR-19
    severity: warning
    disposition: fixed
    title: "the Next newsroom's committed `development` project browses `127.0.0.1`, where `next dev` never hydrates"
  - id: WR-20
    severity: warning
    disposition: fixed
    title: "the page-pause spec can pass without ever clicking the painted publish control"
  - id: WR-21
    severity: warning
    disposition: fixed
    title: "`spec/overview.md` claims `rawRecordJson` refuses \"a value no sink projected\" by type, which its type does not do"
  - id: WR-22
    severity: warning
    disposition: fixed
    title: "both newsroom READMEs say development mounts \"all four\" devtools routes; with `remedies` it mounts five"
  - id: WR-23
    severity: warning
    disposition: fixed
    title: "behaviour 36 still says \"seven tabs\" twice, and cites a test title that no longer exists"
  - id: IN-16
    severity: info
    disposition: fixed
    title: "typo in the title of behaviour 36"
  - id: IN-17
    severity: info
    disposition: fixed
    title: "(N5) the preset's own READMEs never state that `remedies.policy` defaults to the remedies permission alone"
  - id: IN-18
    severity: info
    disposition: fixed
    title: "AGENTS.md \u00a713b says `TimeTravelLive.ts` is the one `src/effect-ui/` module that reads `effect/ui/html`"
  - id: IN-19
    severity: info
    disposition: fixed
    title: "the AGENTS.md \u00a713 DOM bullet now ends in a sentence with no full stop, followed by a stray parenthetical"
  - id: IN-20
    severity: info
    disposition: fixed
    title: "the production remedies route test asserts \"not 204\" rather than \"not mounted\""
  - id: IN-21
    severity: info
    disposition: fixed
    title: "the negative e2e checks wait a fixed time, and the page-pause filter drops every `/__*` request"
  - id: IN-22
    severity: info
    disposition: fixed
    title: "BEH-QD-991's variance sentence reads backwards"
---

# Phase 124: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 124-REVIEW-FIX.md |
| WR-02 | warning | fixed | 124-REVIEW-FIX.md |
| WR-03 | warning | fixed | 124-REVIEW-FIX.md |
| WR-04 | warning | fixed | 124-REVIEW-FIX.md |
| WR-05 | warning | fixed | 124-REVIEW-FIX.md |
| WR-06 | warning | fixed | 124-REVIEW-FIX.md |
| IN-01 | info | fixed | 124-REVIEW-FIX.md |
| IN-02 | info | fixed | 124-REVIEW-FIX.md |
| IN-03 | info | skipped | 124-REVIEW-FIX.md (necessity: Timeline.ts documents ordered entries; no change) |
| IN-04 | info | fixed | 124-REVIEW-FIX.md |
| IN-05 | info | fixed | 124-REVIEW-FIX.md |
| IN-06 | info | fixed | 124-REVIEW-FIX.md |
| IN-07 | info | fixed | 124-REVIEW-FIX.md |
| IN-08 | info | fixed | 124-REVIEW-FIX.md (fixed in part; the `_tag` string-comparison form needs type information and stays under AGENTS.md §6 "Not read") |
| CR-01 | critical | fixed | 124-REVIEW-FIX.md |
| WR-07 | warning | fixed | 124-REVIEW-FIX.md |
| WR-08 | warning | fixed | 124-REVIEW-FIX.md |
| WR-09 | warning | fixed | 124-REVIEW-FIX.md |
| WR-10 | warning | fixed | 124-REVIEW-FIX.md |
| WR-11 | warning | fixed | 124-REVIEW-FIX.md |
| WR-12 | warning | fixed | 124-REVIEW-FIX.md |
| WR-13 | warning | fixed | 124-REVIEW-FIX.md |
| WR-14 | warning | fixed | 124-REVIEW-FIX.md |
| WR-15 | warning | fixed | 124-REVIEW-FIX.md |
| IN-09 | info | fixed | 124-REVIEW-FIX.md |
| IN-10 | info | fixed | 124-REVIEW-FIX.md |
| IN-11 | info | fixed | 124-REVIEW-FIX.md |
| IN-12 | info | fixed | 124-REVIEW-FIX.md |
| IN-13 | info | fixed | 124-REVIEW-FIX.md |
| IN-14 | info | fixed | 124-REVIEW-FIX.md |
| IN-15 | info | fixed | 124-REVIEW-FIX.md |
| WR-16 | warning | fixed | 124-REVIEW-FIX.md |
| WR-17 | warning | fixed | 124-REVIEW-FIX.md |
| WR-18 | warning | fixed | 124-REVIEW-FIX.md |
| WR-19 | warning | fixed | 124-REVIEW-FIX.md |
| WR-20 | warning | fixed | 124-REVIEW-FIX.md |
| WR-21 | warning | fixed | 124-REVIEW-FIX.md |
| WR-22 | warning | fixed | 124-REVIEW-FIX.md |
| WR-23 | warning | fixed | 124-REVIEW-FIX.md |
| IN-16 | info | fixed | 124-REVIEW-FIX.md |
| IN-17 | info | fixed | 124-REVIEW-FIX.md |
| IN-18 | info | fixed | 124-REVIEW-FIX.md |
| IN-19 | info | fixed | 124-REVIEW-FIX.md |
| IN-20 | info | fixed | 124-REVIEW-FIX.md |
| IN-21 | info | fixed | 124-REVIEW-FIX.md |
| IN-22 | info | fixed | 124-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
