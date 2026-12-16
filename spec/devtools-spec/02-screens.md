# Devtools 02 — Screens

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-DVT-02                                    |
> | Revision       | 0.30 (draft)                                   |
> | Effective Date | 2026-08-24                                     |
> | Status         | Draft — pending CCR                            |
> | Author         | Qadi Engineering                               |
> | Classification | Design Specification (draft)                   |
> | Change History | 0.30 (2026-12-16): the Log's toggle is the one `Pause` with aria-pressed, the old sentence kept as a blockquote (CCR-QD-629)<br>0.29 (2026-12-15): read claim by claim against the code: eleven tabs, the remaining gaps, the treatment's path, the Log's and the Inspector's departures from the design, the Changes tab's place and the Guards tab's lens, each old sentence kept as a blockquote (CCR-QD-617)<br>0.28 (2026-12-10): The Access screen's port faults are drawn under the `development` condition only, through the Sandbox screen's `#sandbox` resolution; a production dock shows no fault control (ADR-QD-248, INV-QD-501)<br>0.27 (2026-12-10): Phase 126's exploring is drawn from what was built: the Access screen, with its matrix, Who can view, port faults and the strip's fault item, and the Sandbox screen, with the page's banner and the Log's sandbox lane (ADR-QD-248, CCR-QD-569)<br>0.26 (2026-12-09): Phase 125's policy work is drawn from what was built: the Policy explorer's Diff view and coverage overlay, the Role viewer's Never asked this session, the Simulator's pins, the Inspector's Test view and the Pins screen (ADR-QD-247, CCR-QD-563)<br>0.25 (2026-12-07): the Decision log and Inspector are built in the @qadi/devtools-ui island, not @qadi/devtools/react (CCR-QD-555)<br>0.24 (2026-12-07): the port-call card notes devtoolsServer's layer (CCR-QD-553)<br>0.23 (2026-12-06): screen 7 is the Guards tab of the island (CCR-QD-546)<br>0.22 (2026-11-24): Screen React: a pick is kept across a tab switch and its row is marked again on return, without a second scroll (ARCH-127, ADR-QD-193, CCR-QD-472)<br>0.21 (2026-11-19): Screens 6 and React: the diagnostics feed samples the wiring and the hydration counts, not `runDiagnostics`, which the root no longer exports (ARCH-107, CCR-QD-451)<br>0.20 (2026-11-16): Screen 6: a default with no name reads defaulted — unnamed (ARCH-94 review WR-01, CCR-QD-438)<br>0.19 (2026-11-16): Screen 6: a port reads defaulted when it is its fail-closed default or any wrapper that carries it, derived or hand-written by spreading (ARCH-94, CCR-QD-438)<br>0.18 (2026-11-12): Screens 6 and React state the diagnostics poll's status (ARCH-82, CCR-QD-425)<br>0.17 (2026-11-12): @qadi/testing's clock option is deterministic, the simulator's word (ARCH-81, CCR-QD-424)<br>0.16 (2026-11-11): §5 says the screen is a view of the dock's session: the dropdown, the cost line, the baseline sentence and the result's reading are the session's, and the session owns its runs through a scope (ARCH-73, BEH-QD-460, BEH-QD-461, CCR-QD-415)<br>0.15 (2026-11-10): §1 says every panel's verdict colour comes from one treatment, and §2 that the Inspector and the Simulator read the outcome once, through readOutcome (ARCH-67, BEH-QD-429, BEH-QD-430, CCR-QD-409)<br>0.14 (2026-11-10): §5 says the three subject rows and four fixture rows are one description each in the model, and the what-if table drops and remedies a signature (ARCH-61, lost ARCH-48, ADR-QD-047, CCR-QD-400)<br>0.13 (2026-11-09): §3 and §4 say what the explorer and the role viewer show is kept across a tab switch, in a session the dock owns (ARCH-58, BEH-QD-337, CCR-QD-394)<br>0.12 (2026-10-07): §6 and §7 say the dock samples the diagnostics when handed `diagnostics` (ARCH-24, CCR-QD-200)<br>0.11 (2026-10-07): §5 states the session, the signatures row and the refused run (ARCH-20, CCR-QD-199)<br>0.10 (2026-10-07): §2 and §6 say five port spans and four other ports; §6 names the registry's card order and says what a defaulted card shows (`PortReport.defaulted`), and its counts of `name?` shapes and required services are corrected (ARCH-21, CCR-QD-198)<br>0.9 (2026-10-05): §6 names a decision log's `clear` in place of the removed `decisionSinkRing`'s (CCR-QD-181)<br>0.8 (2026-08-24): §7's gap notes closed against what was built — hydration counts (CCR-QD-072) and the instance registry and lens (CCR-QD-073); recorded in CCR-QD-074<br>0.7 (2026-08-24): The resolver-call gap closed, and the note corrected — annotating the spans was half of it, and a reader was the other half (CCR-QD-071)<br>0.6 (2026-08-24): Screen 5 built, and §5 corrected on two counts it had asserted since the first draft — it runs on `@qadi/core`'s own layers rather than `@qadi/testing`'s, and "never against live resolvers" was the wrong rule (CCR-QD-070)<br>0.5 (2026-08-24): Screens 3, 4, 6 and 7 built; three of the five remaining gaps had already closed in earlier increments and this document had not been told (CCR-QD-068)<br>0.4 (2026-08-24): Screens 1 and 2 built; their normative rules are BEH-QD-203–210 (CCR-QD-067)<br>0.3 (2026-08-24): Six gaps resolved in code rather than left recorded — depth, provenance, unknown-parent reporting, trace diff, per-decision cache outcome, cache flush (CCR-QD-061)<br>0.2 (2026-08-24): Audited against the code; four screens described capabilities that do not exist, each now marked **Gap** rather than left to be discovered during implementation (CCR-QD-060)<br>0.1 (2026-08-22): Initial draft from devtools design session |

---

**All seven screens are built, Phase 125 added an eighth, Pins (section 8), and Phase 126 the Access and Sandbox screens
(sections 9 and 10), eleven tabs in all** (`TAB_ORDER`, `packages/devtools-ui/src/state/Tabs.ts`).

> Superseded 2026-12-15 (CCR-QD-617): "**All seven screens are built, and Phase 125 added an eighth, Pins (section 8).**"
> The sentence predates Phase 126's two screens.

Screen 5 came last because it *runs*
evaluations rather than reading records, which is a different risk class — and
the class turned out to name the design: `Effect.provide` cannot remove a service
from a context, so a simulator that supplied only what it needed would write a
fabricated audit row per run wherever a real sink is wired
([INV-QD-042](../invariants.md), [ADR-QD-050](../decisions/050-a-simulation-is-sealed.md)).

A caution about the Gap notes below, learned by auditing them: **three of the
five recorded against screens 4, 6 and 7 had already closed** in increments that
never came back to mark it. `permissionProvenance` returns paths, four port
shapes carry `name?`, `PortMetrics` exists, `DecisionCache` has `size` and
`clear`, and `QadiAtoms.asked()` was built precisely so screen 7 could be keyed
by question. What was actually left was one gap shared by screens 3 and 4 —
nothing enumerated named policies or roles — and
[ADR-QD-048](../decisions/048-an-observed-catalogue.md) closes it by observing
the timeline rather than by adding a registry.

The normative rules for these screens are
[behaviour 28](../behaviors/28-devtools-screens.md); where this document and that
one disagree, that one wins.

Each screen below states what the library now supplies, and carries a **Gap**
note only where something genuinely remains. Six gaps recorded in revision 0.2
were closed in code rather than left as a backlog — see
[behaviour 25](../behaviors/25-inspection.md). What remains is listed honestly:
the state of each individual obligation and cache TTL. Resolver-call recording (screen 2), the policy rail (screen 3) and
per-gate enumeration (screen 7) closed below, and a decision's obligation gate outcome is an `ObligationRecord`. See
[00-overview.md](./00-overview.md#feature-set-v1-by-what-its-data-plane-can-supply)
for the summary table.

> Superseded 2026-12-15 (CCR-QD-617): "What remains is listed honestly: obligation discharge state, resolver-call recording,
> a policy registry, per-gate enumeration, and cache TTL." Three of the five closed in the sections below and the fourth
> narrowed to per-duty state.

## 1. Decision log

A single chronological table of records from every wired sink.

Columns: env badge (SRV/CLI) · subject · action · resource · verdict · duration ·
pair · evaluation id. Filters: free-text (subject/action/resource), env segment
(All/SRV/CLI), verdict segment (Any/Deny/Error). Header shows counts (decisions /
denies / errors) and live/paused state.

Rules:
- verdict tags: ALLOW = accent tint, DENY = solid dark, ERROR = outline — three
  visually distinct classes, never two;
- the **pair** column links rows sharing an evaluation id (`⇅ pair`,
  `⇅ hydrated`, `⇅ recheck`); the client half of a pair is tinted;
- row click opens the inspector on that evaluation.

Every panel's verdict colour and label come from one treatment
(`packages/devtools-ui/src/state/VerdictTreatment.ts`): the log's verdict tag, a live guard's state in the
Guards tab and a policy node's mark in the tree.

> Superseded 2026-12-15 (CCR-QD-617): "(`react/VerdictTreatment.ts`): the log's verdict tag, a live guard's state in the
> questions panel …". The treatment moved to the island with the dock (CCR-QD-546), and the questions panel is the Guards tab.

 A denial is solid red and a
failure outlined amber in every panel
([BEH-QD-429](../behaviors/28-devtools-screens.md#beh-qd-429-every-panel-shows-a-verdict-through-one-treatment)).

**Built** — the Log tab of the `@qadi/devtools-ui` island (`src/dock/Log.tsx`), specified normatively by
[BEH-QD-205–207](../behaviors/27-devtools-timeline.md). It departs from the design above, each deliberately: the pair
badge reads *continued* / *continues* / *differs* rather than *hydrated* / *recheck*, and `p` moves to the other row of a
pair; the columns add `policy` after the id, and a `cause` column on an Effect UI host whose time-travel recorder keeps the
Command index (BEH-QD-1074); the environment segment lists `All` and the environments the records carry rather than a
fixed SRV/CLI, and the verdict segment `Any` and one option per verdict, `Allow` included; the `Pause` toggle (`aria-pressed`) and
`Clear view` sit in the Log's own toolbar, with the counts line `decisions · denied · errors`.

> Superseded 2026-12-15 (CCR-QD-617): "One departure from the design above, and it is deliberate: the pair badge reads
> *continued* / *continues* / *differs* rather than *hydrated* / *recheck*." The built Log departs from the design in its
> columns and segments too.

> Superseded 2026-12-16 (CCR-QD-629, owner-approved item 13, phase 128): "`Live`/`Paused` and `Clear view` sit in the Log's own
> toolbar". The pause toggle is one constant name, `Pause`, with `aria-pressed` carrying the state.

The pair words are chosen this way because **nothing in a
record says which half is which** — `environment` is a free-form label a sink
stamped — so the roles come from time instead, which is true of a hydrated
re-check, of replicas, and of anything else sharing an id.

A `DecisionRecord` supplies every column: `action` and `resource` were
`EvaluateOptions` inputs consumed and dropped before
[BEH-QD-183](../behaviors/24-decision-sink.md), and the wall-clock `at` did not
exist at all. The ERROR class is `outcome._tag === "Failed"`, which is
representable for the first time
([BEH-QD-184](../behaviors/24-decision-sink.md)). The env badge is stamped by the
sink, not by core.

## 2. Decision inspector

Header: env badge, `action · resource · subject`, verdict, evaluation id,
duration, span name (`qadi.evaluate`), and **Replay in simulator**.

Panels:
- **Explanation** — the tree from `explain()`
  ([ADR-QD-027](../decisions/027-policy-explanation.md)): ✓/✗ per node, combining
  algorithm named on combinators, short-circuited nodes dotted with "never
  resolved";
- **Visible fields** — fieldStrategy result; granted fields tinted, dropped
  fields struck through;
- **Obligations** — each obligation with discharged/pending state, and the
  reminder that enforcing calls refuse an undischarged allow
  ([ADR-QD-019](../decisions/019-obligations.md));
- **Trace** — resolver calls, cache hit/miss, history port touches.

**Built** — the Inspector panel of the `@qadi/devtools-ui` island (`src/dock/panels/Inspector.tsx`), specified normatively by
[BEH-QD-208–209](../behaviors/27-devtools-timeline.md). The built header departs from the design above: it holds the
environment and verdict tags, the policy line (`policy {name#hash}` or `inline policy`), the ids line (`evaluation`,
`trace`, `span`), a `caused by` line where a join exists, what the redaction erased, and `Replay in simulator` with
`Pin question`; the action, resource, subject and duration are the Log row's. The four panels are the `Explanation`
sub-view (the tree, the visible fields and the obligations) and the `Trace` sub-view (the port calls), described below.

> Superseded 2026-12-15 (CCR-QD-617): the design's header and panels above were read as what shipped; the header names no
> action, resource, subject, duration or span name, and the panels are sub-views.

The short-circuit
rendering is the load-bearing part: an unevaluated node reads *never resolved*
and never as a cross, and a trace truncated below the root reads *not disclosed*
rather than *never resolved* — the two are distinguishable because a composite
that short-circuits always evaluates its first child.

The Explanation panel works because a record carries its `Policy`. `explain()`
takes a `Policy` and a `Decision` carries only `trace.policyTag`, a string — so
before [BEH-QD-183](../behaviors/24-decision-sink.md) *the explanation of a
denial was unreachable from the denial*. Dotting short-circuited nodes needs the
policy zipped against the trace, which the same record makes possible.

The Inspector and the Simulator read a decision's outcome and obligation state
through one reading, `readOutcome` in `model/Inspect.ts`, and each chooses only
its own sentences
([BEH-QD-430](../behaviors/28-devtools-screens.md#beh-qd-430-a-records-outcome-and-obligation-are-read-once)).

> **Gap — obligations, narrowed.** `Obligation` is `{ id, attributes, advisory }`
> with no state field, and a handler receives the whole array and returns
> `void` — so per-duty state is not merely unimplemented, it is unobservable.
> The panel lists the duties, distinguishes advisory from binding, shows the
> **gate** outcome from an `ObligationRecord` when one has arrived, and says in
> words that per-duty state cannot be known. That is the honest version of this
> panel and it is what shipped.

**Built in phase 124** ([behaviour 38](../behaviors/38-devtools-explaining.md),
[ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md)).
The inspector holds five sub-views in a nested tablist, `Why not`, `Explanation`, `Trace`, `Raw JSON` and `Test`, and
opens on `Why not` for a recorded denial and on `Explanation` for every other entry
([BEH-QD-987](../behaviors/38-devtools-explaining.md#beh-qd-987-the-inspector-has-five-sub-views-and-opens-on-why-not-for-a-deny)).
`Why not` lists the branches that could have allowed, closest first, runs the never-resolved ones through `simulate`
after a calibration, and shows a verified remedy only to a viewer holding the remedies grant
([BEH-QD-972 to BEH-QD-978](../behaviors/38-devtools-explaining.md#beh-qd-972-whynot-answers-a-closed-union-and-lists-every-branch-that-could-have-allowed-measured-branches-before-not-fully-measured-ones-with-blockers-kept-apart)).
`Trace` is a waterfall of the evaluation's port calls with a sequence view over the same value
([BEH-QD-980 to BEH-QD-982](../behaviors/38-devtools-explaining.md#beh-qd-980-a-port-call-and-an-evaluate-span-carry-a-closed-outcome-and-their-timing-on-the-diagnostics-wire)),
and `Raw JSON` shows the record the sink received, copyable
([BEH-QD-985](../behaviors/38-devtools-explaining.md#beh-qd-985-rawrecordjson-is-encodesinkrecordstring-of-the-record-the-sink-received),
[BEH-QD-990](../behaviors/38-devtools-explaining.md#beh-qd-990-copying-goes-through-one-island-module-and-answers-copied-unavailable-or-refused)).
The dock gains a `Changes` tab, third of eleven since the `Pins`, `Access` and `Sandbox` tabs (ADR-QD-247, ADR-QD-248)
(third of eight when written, then of nine with `Pins`), that reads the diff of two log points marked with `m` and `c`
([BEH-QD-983 to BEH-QD-984, BEH-QD-988](../behaviors/38-devtools-explaining.md#beh-qd-988-the-changes-tab-reads-the-diff-of-two-marked-log-points)),
and the lens popover of a denied gate states its closest branch
([BEH-QD-989](../behaviors/38-devtools-explaining.md#beh-qd-989-the-lens-popover-shows-a-denied-gates-closest-branch-and-never-a-remedy)).
Every verdict stays core's `evaluate` through `simulate`
([BEH-QD-993](../behaviors/38-devtools-explaining.md#beh-qd-993-policy_walk_budget-keeps-every-verdict-in-devtools-cores-evaluate-and-the-whynot-agreement-member-holds-it)).
**Built in phase 125** ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). The `Test` sub-view, for every entry, turns a decision into an `@effect/vitest` test: a block of text the policy author copies or selects, never a file the dock writes
([BEH-QD-1003](../behaviors/39-devtools-policy-work.md#beh-qd-1003-copy-as-test-and-export-pins-go-through-the-islands-one-clipboard-module-and-the-test-sub-view-shows-the-exact-text)). It is made from the decision's own record by `exportTest`, which builds a test that reproduces the decision or, where the record cannot be
reproduced, a skipped test that says why (a named pin is resolved through the host's declared policies, as its badge is) ([BEH-QD-1000](../behaviors/39-devtools-policy-work.md#beh-qd-1000-exporttest-takes-a-closed-exportsource-that-cannot-hold-a-question-and-answers-exported-or-notexportable), [BEH-QD-1002](../behaviors/39-devtools-policy-work.md#beh-qd-1002-an-erased-or-unseeded-value-is-a-typed-placeholder-a-case-that-does-not-reproduce-is-written-iteffectskip-and-every-value-is-a-literal)). A value the record's redaction erased is a placeholder in the text, never the value
([BEH-QD-1002](../behaviors/39-devtools-policy-work.md#beh-qd-1002-an-erased-or-unseeded-value-is-a-typed-placeholder-a-case-that-does-not-reproduce-is-written-iteffectskip-and-every-value-is-a-literal)). The block's controls are `Copy as test` and `Select test`, the second for a page that refuses the clipboard, and `Pin question` pins the decision
([BEH-QD-999](../behaviors/39-devtools-policy-work.md#beh-qd-999-the-pins-tab-lists-each-pin-with-its-badge-expectation-and-actions-and-the-three-pin-entry-points-make-a-pin)).

An Effect UI host that adds `devtoolsTimeTravel()` in its development build gets a page pause: the Inspector's `Pause page here` paints the
page as it was at a log row, the status strip leads with `page paused at {time}` and a Resume button, and the lens is disabled until the page
resumes ([BEH-QD-991 and BEH-QD-992](../behaviors/38-devtools-explaining.md#beh-qd-992-pausing-at-a-past-log-point-paints-the-recorded-page-inert-one-pause-at-a-time-and-resumes-on-four-triggers),
[ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md)); a React host and a production build have no pause.

**Cache hit/miss is now per decision.** A `DecisionRecord` carries `cache`:
`"hit"`, `"coalesced"`, `"miss"`, or absent when no cache was consulted at all
([BEH-QD-189](../behaviors/25-inspection.md)). It was a process-global frequency
shared by every cache in the process.

**Resolver calls and history touches — closed, and it was two jobs rather than
one** (CCR-QD-071, [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)).

`readAttribute`'s port call is now a `qadi.attribute` span, and every port
span carries what it asked and what it heard. That half was the recorded gap.

The half the note missed is that **annotating a span does nothing for this
screen**: the devtools model read `Metric` and only `Metric`, and spans reach an
OpenTelemetry backend rather than the dock. So `collectPortCalls` is the reader —
a tracer layer that wraps the one already in scope and keeps the five port
spans. Richer metrics could not have done it (`PortMetrics.ts` keys on the port
name for cardinality, and an attribute name is unbounded) and a per-call sink was
already rejected there for putting a write on the hot path.

**The value never travels.** `qadi.resolved` says a value came back, not what it
was ([INV-QD-044](../invariants.md)) — the other four ports answer with closed
enums or booleans and are reported in full. A subject-carried attribute emits nothing at all,
so the span and `portCallsTotal` agree about what a port call is.

Measured rather than asserted: +4.7 µs on a resolver miss against a
zero-latency resolver, of which the annotations are ≈0.75 µs and the rest is the
cost `qadi.acted` and `qadi.hasRelationship` have always paid.

## 3. Policy explorer

Left rail: named policies. Main: the ADT rendered as a tree (combining algorithm
and maxDepth on the root), with a Tree/JSON toggle — the JSON view is the real
codec round-trip (`toJson`/`fromJson`, BEH series 08); pasting JSON loads a
policy; a third view, **Diff**, compares the policy shown with a draft or an earlier revision (below). **Simplify** runs
[ADR-QD-030](../decisions/030-policy-simplification.md) simplification as an
explicit action (never automatic) and previews rewrites before applying.

**Closed — the rail is observed.** Every `DecisionRecord` carries the `Policy` it
evaluated, so the policies an application uses are already in the log;
`policiesSeen` groups them by `Equal.equals` and counts their verdicts. An
optional `catalogue` prop adds names and the policies that have not run. No
registry, no registration call sites (ADR-QD-048, BEH-QD-211).

> **Correction — the Simplify example.** Revision 0.1 illustrated this with
> `not(not(x)) → x`, which is **the one rewrite `simplify` refuses**:
> `Simplify.ts` documents "double negation is NOT eliminated, and that is a
> finding rather than an omission". It does exactly two things — single-child
> composite collapse, and same-tag/same-strategy flattening. The preview must
> show those.

**What the screen shows is kept across a tab switch.** The rail's choice, a pasted or
simplified draft, the Tree/JSON view and an unloaded edit belong to a session the dock
owns (BEH-QD-337), so looking at the log and coming back changes nothing. A preview is
always of the policy shown, so applying it applies the tree that was on screen.

**Depth is now measurable.** `policyDepth(policy)` counts the way the evaluator
counts, so `policyDepth(p) <= n` is exactly the condition under which
`evaluate(p, { maxDepth: n })` will not raise
([BEH-QD-191](../behaviors/25-inspection.md), INV-QD-037). The root card shows the
policy's own depth beside the bound it would be evaluated under.

**Built in phase 125** ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). The explorer's view is a `Tree | JSON | Diff` segment. `Diff` is available only while the explorer holds a draft or the
catalogue declares a second revision of the policy, and carries its reason in words while it is unavailable
([BEH-QD-1009](../behaviors/39-devtools-policy-work.md#beh-qd-1009-the-diff-view-of-the-policies-tab-shows-the-plan-the-run-the-three-lists-the-changed-nodes-and-the-limits)). The view shows the plan before the run ("N questions, 2N evaluations, no I/O"), then three lists, the widenings, the narrowings and
the failures, each row naming the subjects it reaches (a weakened question as the subject without the grant it lost, a strengthened one as the subject with it, never as the base subject) and opening the loaded and the draft explanation side by side
([BEH-QD-1004](../behaviors/39-devtools-policy-work.md#beh-qd-1004-policydiff-lists-widenings-narrowings-and-failures-apart-from-paired-evaluations-through-simulate), [BEH-QD-1006](../behaviors/39-devtools-policy-work.md#beh-qd-1006-each-widening-names-the-subjects-it-reaches-known-or-synthesised-with-one-witness-showing-both-outcomes)). A widening is claimed only where evaluation found it: the questions are the Simulator's, the pins' and the recorded decisions', with their
single-step weakenings, and a strengthened question, which a viewer sees only with the remedies grant, comes from the same remedy builder
([BEH-QD-1005](../behaviors/39-devtools-policy-work.md#beh-qd-1005-the-diffs-questions-are-the-known-ones-and-their-weakenings-and-strengthened-questions-exist-only-with-the-remedies-grant)). The changed nodes are a collapsed list of the two policies' text that decides nothing ([BEH-QD-1008](../behaviors/39-devtools-policy-work.md#beh-qd-1008-structural-changes-are-listed-as-changed-nodes-carry-no-verdict-and-cannot-be-built-into-a-widening)), and the limits of the run are always shown
([BEH-QD-1007](../behaviors/39-devtools-policy-work.md#beh-qd-1007-a-diffs-limits-are-a-closed-list-that-is-always-shown-and-no-word-of-the-dock-says-no-new-access)). Under the limits sits **impact replay**: the draft run over the recorded decisions of the policy it would replace, each record seeded from its own trace and
calibrated first, so the summary says "x of y reproduce" before any draft runs; a record that does not reproduce reads `Unreplayable` and is never answered, and the
section states the window, the drops and the other revisions every time ([BEH-QD-1010](../behaviors/39-devtools-policy-work.md#beh-qd-1010-the-replay-source-seeds-a-record-from-its-recorded-leaf-verdicts-and-refuses-a-record-it-cannot-honestly-seed) to [BEH-QD-1014](../behaviors/39-devtools-policy-work.md#beh-qd-1014-replay-and-the-diff-run-in-chunks-off-the-paint-path-through-one-runner-and-stop-interrupts-with-the-partial-counts-labelled)). The Tree view also has a **Coverage** toggle that shades the nodes the
session's recorded decisions reached, or the asserted pins' last runs, and hatches the others, with every node saying so in words ([BEH-QD-1015](../behaviors/39-devtools-policy-work.md#beh-qd-1015-coverage-accumulates-the-nodes-recorded-decisions-reached-per-policy-revision-as-the-records-arrive-and-is-bounded), [BEH-QD-1017](../behaviors/39-devtools-policy-work.md#beh-qd-1017-the-coverage-overlay-shades-reached-nodes-and-hatches-unreached-ones-and-every-node-says-so-in-words)).

## 4. Role DAG viewer

The role graph drawn top-down (acyclic by construction,
[ADR-QD-015](../decisions/015-role-dag-acyclic-by-construction.md); the UI still
surfaces the cycle-check result). Clicking a node shows its **flattened
permission set** with provenance: own permissions tinted, inherited ones gray
with the path ("via viewer").

**Provenance is now available.** `permissionProvenance(role)` returns each
permission with the role that granted it and the path walked to reach it, so
"own" is a single-element path and anything longer reads as "via …"
([BEH-QD-192](../behaviors/25-inspection.md)). It reports exactly the set
`flattenPermissions` returns (INV-QD-038), so the screen cannot show a different
set from the one that decides.

**An unknown parent is now reported.** `resolveRoleGraph` still drops it — a
partial catalogue is a normal deployment state and failing closed would deny
everything — but says so, at warning level or through `onUnknownParent`
([BEH-QD-193](../behaviors/25-inspection.md)). The screen surfaces that as a
warning on the graph.

**Built in phase 125** ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). A **Never asked this session** section lists the declared permissions, and the declared roles, that no reached leaf of the session's recorded decisions
named, and never says unused without this session ([BEH-QD-1016](../behaviors/39-devtools-policy-work.md#beh-qd-1016-neverasked-lists-the-declared-permissions-and-roles-no-reached-leaf-named-and-says-this-session-every-time)).

**The chosen role is kept across a tab switch** for the same reason (BEH-QD-337,
INV-QD-107): the dock owns it.

> **Correction — the cycle check.** There is still no positive "acyclic ✓" for
> the common case: a by-value `Role` **cannot represent a cycle**, so the check
> is vacuous there and applies only to the name-referenced `RoleDefinition[]`
> path. That is a property of the type, not a gap to close.

## 5. Subject simulator / what-if

**Built** (CCR-QD-070). Three input cards, not two, and the third is why: without
**Fixtures** — resolver attributes, relationship edges and past events — a policy
using `hasRelationship`, `hasActed` or a resource attribute denies for want of a
fixture rather than because the rule says so. So the cards are **Subject** (id,
roles, permissions and attributes as removable chips), **Check** (action,
resource) and **Fixtures**, plus a source selector, a clock selector, `run` and
`what if`.

The results card shows the verdict, the requirement tree, the visible fields, the
duties, and the duration labelled with the clock that measured it. When the form
was seeded from a logged row a **baseline** card says whether the reconstruction
reproduces it, and a **what-if** table lists one row per variation with the node
that flipped, if one did.

**The screen renders a session** (CCR-QD-199). What it knows is
`SimulationSession`, in the model: the form, the chosen source, what a Live run
captured, the run in flight and what each result ran against. A run the session
refused — a Live choice with no `ports`, a Snapshot choice with no capture —
shows its own card naming the choice and the reason, and evaluates nothing. A
result is shown only under the policy, seed and input it ran against, and
leaving the dock's Simulator tab keeps the session, so the form, the capture and
the result are still there on return. The Fixtures card has a fourth row,
**signatures**, so a replay's "signatures — yours to supply" points at a control;
a chip is the text its codec writes, which decodes back to the same value, and an
element naming a subject other than the form's is shown in full.

**Which sources are offered comes from one preparation** (ARCH-72). The three
source options, why each is or is not usable, and whether a chosen source runs or
is refused are all read from `prepareSource` in the model
([BEH-QD-455](../behaviors/29-devtools-simulator.md#beh-qd-455-a-source-choice-is-prepared-in-one-place)),
so the selector and the run cannot disagree. A Live preparation is also what
captures, which is what makes Snapshot usable.

**Each input field is one description** (CCR-QD-400). The three subject rows and
the four fixture rows are rows of one table in the model
(`SimulationFields.ts`): the chips, the weakening sweep, the remedies' grants,
the subject rename and the replay's "yours to supply" list are all derived from
it, so a field in the form is a field in the sweep. The what-if table therefore
offers a drop for a signature fixture and answers a denied `hasSignature` with
the signature its node names; a `hasCustom` requirement is named as one the sweep
could not remedy, because its answer comes from Snapshot or Live. The screen
maps the session's reading of the form to editors (`addChip`, `removeChip`,
`snapshot.fields`) and computes none of it; a blank or duplicate chip shows the
session's reason beside the field it was typed into. The subject card's attribute
editor is captioned "subject attributes", the name the replay's list gives it.

**The screen is a view of the dock's session** (CCR-QD-415). It takes that session and
nothing else: the policy dropdown's options and selection, the cost line, the baseline
card's sentence and a finished result's reading are the session's, and the screen renders
them and dispatches positions and text (`choosePolicyAt`, `setAction`) rather than
values it parsed ([BEH-QD-460](../behaviors/29-devtools-simulator.md#beh-qd-460-the-simulator-renders-its-session-and-computes-nothing)).
The session owns its runs through a scope the dock's owner holds, so leaving the screen
or the dock ends a run in flight
([BEH-QD-461](../behaviors/29-devtools-simulator.md#beh-qd-461-a-session-owns-its-runs)).

Two corrections to this section, both found by re-deriving it from the code
([ADR-QD-050](../decisions/050-a-simulation-is-sealed.md)):

**It does not run on `@qadi/testing` layers.** Everything it needs is already
public in `@qadi/core` — `attributeResolverFromRecord`,
`relationshipResolverFromEdges`, `decisionHistoryFromEvents`,
`evaluationIdSequential` — and shipping test fixtures into an application's
production bundle to power a debug panel would be a strange trade.

**"Never against live resolvers" was the wrong rule.** A reviewer investigating a
real denial wants the answers the real ports gave, so `Live` exists — opt-in by
the application author, who passes a `ports` layer to the dock, and never
reachable from the input type. `Snapshot` captures those answers once and
replays them, which is the mode a sweep should use: N edits against `Live` is N
live sweeps, against a snapshot it is one live run plus N in-memory folds. What
*is* absolute is the seal — no mode can reach `CurrentSubject`, write a record,
or touch the application's cache ([INV-QD-042](../invariants.md)).

**What-if runs in both directions.** Dropping each grant answers the question a
reviewer holding an *allow* has and is silent for one holding a **denial**, since
no removal turns a denial into an allow — so the sweep also reads the policy for
what it asks for, including attribute values derived backwards out of the matcher
that demands them.

**"The node that flipped it" is now answerable.** `flippedAt(before, after)`
returns the outermost node whose verdict changed, and `diffTraces` returns every
difference — verdict, reason, fields, obligations — each addressed by a path from
the root ([BEH-QD-194](../behaviors/25-inspection.md)). An empty diff is the
check a replay wants: stronger than "the verdicts match".

**Reproducible durations — the gap dissolved twice over, and both halves are
worth writing down.**

The first half is that it was never a *correctness* gap. `diffTraces` compares
`allowed`, `reason`, `children`, `visibleFields` and `obligations`, and a `Trace`
carries **no time at all** — so replay comparison was already deterministic
under any clock. What a clock buys is a reproducible number on screen, which is
presentation.

The second half is that the presentation gap is closed anyway, in both places.
`simulate(policy, input, { clock: "deterministic" })` wires `TestClock` for one
simulation, and `qadiTestLayer(subject, { clock: "deterministic" })` closes it for
`@qadi/testing`'s own users, who had exactly the problem this note described
(CCR-QD-069).

**A duration of `0` still does not mean "not measured".** A live run of a
trivial policy also reports zero, because an in-memory evaluation genuinely
takes under a millisecond. The panel therefore labels the clock it ran under
rather than inferring anything from the number.

**Built in phase 125** ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). `Pin question` (after `what if`, needing no run) keeps the form's question as a pin; a form opened from a pin
shows a muted line saying so and `Update pin`, which writes the edited question back to that pin ([BEH-QD-999](../behaviors/39-devtools-policy-work.md#beh-qd-999-the-pins-tab-lists-each-pin-with-its-badge-expectation-and-actions-and-the-three-pin-entry-points-make-a-pin)).

## 6. Services & cache

One card per port: AttributeResolver, DecisionHistory, RelationshipResolver,
CustomPredicate and SignatureHistory (the registry's order, ARCH-21), then
EvaluationId, CurrentSubject, DecisionCache and DecisionSink (the last two
marked optional). Each card: wiring state tag, and a meta line with the
fail-closed consequence. A port at its fail-closed default, or any wrapper that carries it
(a derived one, or a hand-written one that spreads it, ARCH-94), reads `defaulted — <name>`
and shows the consequence in the warning tone; a wired adapter shows it muted, as `if defaulted: …`. DecisionHistory's card names the
three-valued default (denies `hasActed` and `hasNotActed` alike,
[ADR-QD-020](../decisions/020-decision-history-port.md)).

The screen's first child is the diagnostics notice. While the sampler waits for its
first sample the notice is a quiet status line; when sampling stops it is prominent, with
the reason the sampler gave, the last reading kept below it, and a **Restart diagnostics**
button that moves focus back into the screen. Until a sample is accepted the screen
withholds what it cannot yet know, so a port the host has not been read for does not
read as "not handed over"
([BEH-QD-509](../behaviors/28-devtools-screens.md#beh-qd-509-every-screen-that-reads-the-diagnostics-states-its-status-the-same-way),
[ADR-QD-047](../decisions/047-a-headless-devtools-model.md)).

**Closed — `name?` exists on five port shapes**, and wrappers compose it
(`"fromRecord (retrying)"`). The card reports the name, or *wired, unnamed* (*defaulted — unnamed* for a default with no name) — and
never "unwired" for a required port, because the misnomer this note identified
is real: seven of the nine services are in `EvaluationServices`, so what the card
reports is *defaulted to a fail-closed implementation* (BEH-QD-215), which
`PortReport.defaulted` now says outright for a port's own default.

**Closed — `PortMetrics` counts both**, and `portActivity` reads them with zero
wiring, on a schedule the model owns: the diagnostics feed samples it, and the dock
runs that when handed `diagnostics` (BEH-QD-323). That answers the question `name` cannot: a store that is wired but never
consulted and one that is not wired at all are opposite problems with the same
symptom. The counts are process-wide aggregates and the panel says so
(BEH-QD-216).

**And each card now lists what its port was actually asked** (CCR-QD-071,
BEH-QD-229). `collectPortCalls` reads it from the spans, which is a different
scope from the counts and is labelled as one: the counts come from metrics and
are process-wide, the calls come from spans and are the recent ones this reader
collected. It is opt-in — the collector's tracer layer has to be wired where
evaluations run, which `devtoolsServer`'s `layer` does (CCR-QD-553) — and a card with no collector says so rather than looking like a
port nothing asked.

**Flush now exists** — `DecisionCacheShape.clear` discards every completed entry
and leaves in-flight work alone ([BEH-QD-190](../behaviors/25-inspection.md)).
Entry count exists (`size`), and per-decision hit/miss now comes off the record
rather than off a process-global metric.

> **Correction — TTL.** There is still **no TTL concept**: the bound is
> `capacity`, evicted FIFO by insertion rather than by age, and the card must not
> offer one. Adding time-based eviction is a cache design change, not a display
> change.

A decision log has its own `clear` for the **record log**; the card must not
conflate the two. (Corrected 2026-10-05, CCR-QD-181: this named
`decisionSinkRing`, which the decision log replaced.)

## 7. React panel (client only)

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-546).** The tab is `Guards` in the island. It lists the questions and the guards
> asking each, links a guard to its decision and flashes one that is re-decided
> ([BEH-QD-952](../behaviors/36-devtools-island.md#beh-qd-952-a-gate-instance-carries-the-id-of-the-decision-it-renders-and-the-dock-joins-it-to-the-log-by-that-id),
> [BEH-QD-953](../behaviors/36-devtools-island.md#beh-qd-953-a-re-decided-guard-flashes-for-600-ms-and-a-flash-is-scenery)),
> and an Effect UI guard is listed as not locatable, with no box on the page
> ([BEH-QD-954](../behaviors/36-devtools-island.md#beh-qd-954-an-effect-ui-gate-renders-no-marker-so-the-lens-lists-it-as-not-locatable)).
> Picking is no longer ended by leaving the tab ([BEH-QD-949](../behaviors/36-devtools-island.md#beh-qd-949-the-lens-is-a-toolbar-toggle-that-works-from-every-tab)).

This screen opens with the same diagnostics notice as Screen 6: a quiet status line while
the first sample is pending, a prominent one with the reason and a **Restart diagnostics**
button when sampling stops, and the hydration counts and question rows withheld until a
sample is accepted
([BEH-QD-509](../behaviors/28-devtools-screens.md#beh-qd-509-every-screen-that-reads-the-diagnostics-states-its-status-the-same-way)).

- **Gates & hooks in tree** — every `<Can>`/`<Cannot>`/`useCan`/
  `useDecisionSuspense` instance with its render state; stale entries show
  `Rechecking` rather than the old verdict
  ([ADR-QD-017](../decisions/017-stale-decisions-are-not-decisions.md)); each
  question has a `Highlight N` → lens, and the page can be picked from. The lens is a toolbar toggle that works from
  every tab, so leaving this tab ends neither picking nor a highlight
  ([BEH-QD-949](../behaviors/36-devtools-island.md#beh-qd-949-the-lens-is-a-toolbar-toggle-that-works-from-every-tab)).

  > Superseded 2026-12-15 (CCR-QD-617): "A pick is kept across a tab switch and its row is marked again on return, without
  > a second scroll; picking and a highlight end when the panel is left (BEH-QD-738)." That was the React panel's rule; the
  > island's amendment above already said picking outlives the tab, and the bullet still said the opposite.

  **Built**, behind `QadiProvider`'s `instrument`. Hydrated entries do not show a pair id:
  a seed is superseded the moment the client answers (BEH-QD-151), so an instance
  row would be showing the client's own decision and calling it the server's.
- **Hydration** — dehydrated and seeded entry counts, re-checked count, mismatch
  count (a mismatch = the server allow no longer holds client-side), one row per
  drop reason that fired, and "Invalidate all". **Built**, read passively with
  `hydrationActivity`, sampled by the diagnostics feed.

**Rescoped, built, and then built the rest of the way.** The panel is keyed by
**question** and says so on screen, because a reader counting rows against their
component tree would otherwise think it broken — `QadiAtoms.asked()` records the
questions in the atom layer (BEH-QD-217), and that half is unchanged.

The other half was declared **unobtainable** below and was not
([ADR-QD-053](../decisions/053-a-gate-can-be-found.md)). The premise is true —
`Atom.family` keys structurally, so the atom layer genuinely cannot tell ten
`<Can>` apart — and the conclusion does not follow from it. A component knows
perfectly well that it exists; nothing was asking it. `atoms.gates` (formerly the module-scope
`gateInstances()`, ADR-QD-080) now
lists them under their question, with what each rendered, and the lens points at
them in **both** directions: highlight from the panel, pick from the page. The
claim that an instance registry "would breach AGENTS.md §13 twice over" was also
wrong, and §13 now says why neither rule is breached.

The original note, kept because half of its reasoning is still the design and the
other half is the correction:

> **Gap — this screen needs rescoping, not implementing.** `Atom.family` keys
> **structurally**, so ten `<Can policy={isAdmin}>` in different places in the
> tree are **one atom**. `Can` and `Cannot` are pure functions of props with no
> registration, the family's map exposes no iteration, and the package never
> touches a DOM node — no `document`, no `createElement`, no `createPortal`, no
> `ref`. Per-instance enumeration and DOM highlighting are not unimplemented;
> they are unobtainable without adding an instance registry, which is a design
> change to `@qadi/react` and not a devtools feature.
>
> A panel keyed by **policy** rather than by instance is buildable today, and is
> probably the honest version of this screen.

**Closed, and it was larger than the note.** All the counts are now read from
metrics `@qadi/core` declares and `@qadi/react` writes
([ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)).
Exploring it found something this note had not: `hydrateDecisions` had **three**
silent exits — a payload naming another subject, an unregistered atom set, and an
entry whose policy would not decode — and announced none of them, so a page that
re-decided everything from scratch was indistinguishable from one with nothing to
hydrate ([BEH-QD-230](../behaviors/19-hydration.md),
[INV-QD-045](../invariants.md)). The original note, kept because it is what the
screen was scoped against:

> **Gap — hydration counts.** Only the mismatch count is obtainable, and only for
> verdict disagreements, once per question. `hydrateDecisions` returns an array
> and forgets it, so the dehydrated-entry count is not retained; nothing counts
> re-evaluations. **"Invalidate all" exists** (`useInvalidate`).

## 8. Pins

**Built in phase 125** ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). The `Pins` tab, after `Simulator`, keeps the questions a policy author wants to keep asking: each pin is a question the Simulator
could run and the place it came from, and holds no captured answer ([BEH-QD-994](../behaviors/39-devtools-policy-work.md#beh-qd-994-a-pin-is-a-question-the-simulator-could-run-plus-its-origin-and-holds-no-captured-answer-and-no-named-policys-body)). The list is per origin and the tab says which storage keeps it,
this browser for this site or this tab only ([BEH-QD-995](../behaviors/39-devtools-policy-work.md#beh-qd-995-pins-are-stored-per-origin-under-one-key-read-once-through-untrusteddecoder-and-a-refused-store-is-never-overwritten)). Each card shows its policy line, its origin, its expectation (`None`, `Allow` or `Deny`) and one badge,
re-run through `simulate` under `Fixtures` only when an edit touches the pin ([BEH-QD-996](../behaviors/39-devtools-policy-work.md#beh-qd-996-a-pins-badge-is-one-closed-state-and-only-an-edit-that-touches-the-pin-re-runs-it-through-simulate-under-fixtures)); a pin with an expectation is an assertion, and the header's tally counts passes,
failures, pending, unresolved and unasserted ([BEH-QD-997](../behaviors/39-devtools-policy-work.md#beh-qd-997-a-pin-with-an-expectation-is-an-assertion-and-the-tally-counts-passes-failures-pending-unresolved-and-unasserted-pins)); a held draft gives every pin it touches a second badge marked draft ([BEH-QD-998](../behaviors/39-devtools-policy-work.md#beh-qd-998-a-held-draft-gives-every-pin-it-touches-a-second-badge-marked-draft-with-its-own-tally)). The card's actions are
`Open in Simulator`, `Copy as test`, `Rename pin` and `Remove pin`, and the three entry points to a pin are the Simulator, an Inspector row and a guard's lens popover
([BEH-QD-999](../behaviors/39-devtools-policy-work.md#beh-qd-999-the-pins-tab-lists-each-pin-with-its-badge-expectation-and-actions-and-the-three-pin-entry-points-make-a-pin)). With no pin the tab says how to make one. The pins' text is read back only through the untrusted decoder, and a store it refuses is shown and never
overwritten ([BEH-QD-995](../behaviors/39-devtools-policy-work.md#beh-qd-995-pins-are-stored-per-origin-under-one-key-read-once-through-untrusteddecoder-and-a-refused-store-is-never-overwritten)).

## 9. Access

**Built in phase 126** ([ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)). The `Access` tab, after `Pins`, asks questions across subjects, which the dock could not before: who can do what, to which resource, under which source and which faults. Every answer comes from core's `evaluate` through the sealed environment ([BEH-QD-1019](../behaviors/40-devtools-exploring.md)), over stated candidates and never a total ([BEH-QD-1029](../behaviors/40-devtools-exploring.md)).

- **Toolbar.** Two views, `Matrix` and `Who can`, then one row of controls that stays one row from 1280 px down to a 280 px dock ([BEH-QD-1030](../behaviors/40-devtools-exploring.md)). `Who can` and the directory control exist only for a viewer holding the who-can grant; a refused viewer's dock has neither, and the dock never reads the directory ([BEH-QD-1027](../behaviors/40-devtools-exploring.md), [BEH-QD-1021](../behaviors/40-devtools-exploring.md)).
- **Question.** The candidates are the declared roles, the no-role subject, subjects typed or pinned, and, with the grant, the directory ([BEH-QD-1020](../behaviors/40-devtools-exploring.md)). `Type a subject` adds to this question's draft and chooses nothing; the directory is loaded here, from this tab's one Load control, and the Sandbox tab reads what was loaded. The question borrows the Simulator's policy and says in a sentence, before `Run matrix`, how many cells it will evaluate and how many port calls that costs.
- **Matrix.** One row per subject, one column per action over the resource, each cell one of `Allow`, `AllowWithObligation`, `Deny`, `Failed` and `NotCaptured`, drawn with a glyph and a word and never by colour alone, with the warn treatment for `Failed` ([BEH-QD-1022](../behaviors/40-devtools-exploring.md), [BEH-QD-1023](../behaviors/40-devtools-exploring.md)). Arrow keys move one cell at a time (one roving tab stop), and a grid wider than the dock scrolls inside its own box. A cell opens its explanation. A fields view draws the field-level answer per subject. The run is chunked, shows its progress in cells and stops on request, keeping what it finished ([BEH-QD-1022](../behaviors/40-devtools-exploring.md)). Above the bound the run is refused with `TooLarge` and no port is reached.
- **Source and honesty.** Fixtures by default, the Simulator's snapshot once one is held, and `Live` only when the mount has `ports` and only by an explicit choice ([BEH-QD-1024](../behaviors/40-devtools-exploring.md)). The result states what it was measured under (source, faults, capture date) and says when it has gone stale, with the reasons in order ([BEH-QD-1025](../behaviors/40-devtools-exploring.md), INV-QD-504).
- **Who can.** Lists the allowed, the denied and the failed, each allowed subject with its way in and each denied one with its closest branch, then the limits panel, which precedes the lists and says the answer is among the candidates asked ([BEH-QD-1026](../behaviors/40-devtools-exploring.md), [BEH-QD-1029](../behaviors/40-devtools-exploring.md)). A withdrawn grant returns the tab to the matrix and clears the answer once ([BEH-QD-1028](../behaviors/40-devtools-exploring.md)).
- **Port faults.** One fault list for the matrix, who-can and the Simulator: each port can be armed `Fail`, `Timeout`, `Slow`, `Die` or `Throw`, one at a time, and `Reset faults` clears them ([BEH-QD-1031](../behaviors/40-devtools-exploring.md) to [BEH-QD-1033](../behaviors/40-devtools-exploring.md)). A fault is a scripted double inside the sealed run; it touches no host service, and it is never stored. The status strip shows one item that is never healthy while a fault is armed. The list and its disclosure are drawn under the `development` condition only, through the same `#sandbox` resolution as the Sandbox screen, so a production dock shows neither and its matrix and who-can run unfaulted (INV-QD-501).

Every word on this screen is `@qadi/devtools`' (`dockText`, `matrixText`, `whoCanText`, `faultsText`); the panel paints text nodes and decides nothing, and the `dock-panel-words` rule holds that ([ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)).

## 10. Sandbox

**Built in phase 126** ([ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)). The `Sandbox` tab, after `Access`, runs the page's own guards under a chosen subject, a source and the armed faults, without touching the page's session, its storage or the server ([BEH-QD-1034](../behaviors/40-devtools-exploring.md), INV-QD-502). It exists only in a development build; any other build shows one sentence and no control ([BEH-QD-1040](../behaviors/40-devtools-exploring.md), INV-QD-501).

- **Start.** `Decide as` offers `Yourself` and `Another subject`, the latter a select over the declared roles, the no-role subject, typed and pinned subjects, and a directory group only while the who-can grant is held and a directory has been loaded in the Access tab. Its first option is a hidden, disabled placeholder. `Another subject` with nothing chosen is refused with the sentence `Choose a subject to decide as.` ([BEH-QD-1039](../behaviors/40-devtools-exploring.md)). `Yourself` works in a React host and is refused in a host that holds its subject by key only ([BEH-QD-1035](../behaviors/40-devtools-exploring.md)). A pin's subject is worded `{id} (pin: {label})`.
- **Running.** A banner on the page's top edge says a sandbox is on and offers `Reset sandbox`; the dock yields to it in every placement, and a host's own style rules cannot hide it ([BEH-QD-1038](../behaviors/40-devtools-exploring.md)). The tab's heading takes focus on start, the strip's leading item says the sandbox is on, and each end is announced once. The tab lists the held questions with `Hold Pending`, `Hold Rechecking` and `Release hold` on each; a React page's lens popover offers the same, and an Effect UI page's guards register no element, so there the rows are the only place ([BEH-QD-1036](../behaviors/40-devtools-exploring.md)).
- **Ends.** `Reset sandbox`, a change of the page's own subject, the withdrawal of the who-can grant (when the subject came from the directory) and the page leaving each end it, and the dock's own minted subject key is never read as a change of subject ([BEH-QD-1041](../behaviors/40-devtools-exploring.md), [BEH-QD-1042](../behaviors/40-devtools-exploring.md)).
- **Lane.** Every decision made in the sandbox is recorded in a lane of its own, never in the page's log. The Log's `Sandbox lane` segment appears only while the lane holds an entry, shows it in the page grid's order, tags each row `SANDBOX` and offers no replay, pin, page pause, Why not, Test export or Pin question; its raw copy is tagged with its origin ([BEH-QD-1037](../behaviors/40-devtools-exploring.md)).

A server-side view-as, which would carry a subject identity on the wire, is not built (DVV2-02); the sandbox is the browser's alone.
