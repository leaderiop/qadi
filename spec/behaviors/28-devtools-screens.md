# 28 — The Devtools Screens

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-28                                    |
> | Revision       | 1.109                                           |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.109 (2026-12-16): BEH-QD-765: useDiagnosticsStatus, package-private and called only by its test, is removed (CCR-QD-624)<br>1.108 (2026-12-15): Read claim by claim against the code, second half (BEH-QD-640 to BEH-QD-932): the dock model's twenty-six stores, seven derived stores and fifteen configure steps, its public names (makeDockModel, DockModelInputs, the lens session, the stop ledger), the island's mount options, lens driver and stop announcer in place of the React dock's hooks and notices, the bounds' thirty-three rows, the agreement's fourteen features, and the dock's moved tests; BEH-QD-465 and BEH-QD-700 count the commands store; each old sentence kept as a blockquote (CCR-QD-619)<br>1.107 (2026-12-15): Read claim by claim against the code, first half: the React glue, the lens's modules and exits, the island's reading and gates inputs, the public model names (explorer, dock session, dock model, role summary, display state, record outcome, gates feed), the dock model's inputs and its twenty-five stores with grants, the island's stop card and focus ring, the timeline feed's members, and the dock's moved tests; each old sentence kept as a blockquote (CCR-QD-618)<br>1.106 (2026-12-15): The island note counts eleven tabs, Sandbox between Access and Guards; the old sentence kept as a blockquote (CCR-QD-618)<br>1.105 (2026-12-10): BEH-QD-700 states the sandboxLane store: twenty-five stores and thirty-two bounds rows (DVEXR-03, ADR-QD-248, CCR-QD-568)<br>1.104 (2026-12-10): BEH-QD-700 states the faults store: twenty-four stores and thirty-one bounds rows (DVEXR-04, ADR-QD-248, CCR-QD-568)<br>1.103 (2026-12-10): The island note counts ten tabs, Access between Pins and Guards (ADR-QD-248, CCR-QD-568)<br>1.102 (2026-12-10): BEH-QD-700 states the whoCan store: twenty-three stores and thirty bounds rows (DVEXR-02, ADR-QD-248, CCR-QD-568)<br>1.101 (2026-12-10): BEH-QD-700 states the matrix store and the candidates accumulator, twenty-two stores and twenty-nine bounds rows (DVEXR-01, ADR-QD-248, CCR-QD-568)<br>1.100 (2026-12-09): CCR-QD-567: the simulator's seal is named `sealed`, and says what it shadows (sink, cache, metric registry, tracer, log level)<br>1.99 (2026-12-09): BEH-QD-700 and BEH-QD-926 count twenty-one stores and twenty-seven bound rows and name pins, policyDiff, impactReplay and coverage; the island note counts nine tabs, Pins after Simulator (ADR-QD-247, CCR-QD-564)<br>1.98 (2026-12-08): The island note counts eight tabs, Changes third (BEH-QD-988, CCR-QD-560)<br>1.97 (2026-12-07): BEH-QD-700 and BEH-QD-926 count seventeen stores and twenty-one bound rows: the whyNot store, a Ring of the branch bound (DVEXP-01, ADR-QD-246, CCR-QD-558)<br>1.96 (2026-12-07): BEH-QD-700 and BEH-QD-926 count sixteen stores and twenty bound rows: the remediesGrant store, Fixed (DVEXP-02, ADR-QD-246, CCR-QD-558)<br>1.95 (2026-12-06): The island pointer, BEH-QD-700 and BEH-QD-926 count fifteen stores and nineteen bound rows, BEH-QD-738 amended for the toolbar lens, and the DevtoolsDock names read as the island (CCR-QD-547)<br>1.94 (2026-12-06): BEH-QD-611: the four wired services that are not ports read not a port (DVISL-05, CCR-QD-547)<br>1.93 (2026-12-05): BEH-QD-233: the registry's collision reporter is told the colliding registration's binding, and an Effect UI collision is not worded as two React roots (phase 121 review WR-05)<br>1.92 (2026-12-05): BEH-QD-918 to BEH-QD-920, BEH-QD-926 and BEH-QD-929 to BEH-QD-932 new; BEH-QD-217, BEH-QD-233, BEH-QD-581, BEH-QD-582, BEH-QD-584, BEH-QD-585, BEH-QD-692 and BEH-QD-700 restated for core's registry and gateKeyOf (ADR-QD-239, ADR-QD-241, CCR-QD-539)<br>1.91 (2026-12-04): BEH-QD-584: @qadi/react's registry reports a listener's throw instead of swallowing it (CCR-QD-522)<br>1.90 (2026-12-04): note: deep identity for feed inputs is closed as decided by ADR-QD-192; a host memoises its inputs (CCR-QD-520)<br>1.89 (2026-12-03): the sink's outcome type is named EvaluationOutcome (ADR-QD-228, CCR-QD-509)<br>1.88 (2026-12-01): BEH-QD-699, 700 and 754 restated; BEH-QD-754 retitled (ARCH-147, ADR-QD-222, CCR-QD-502)<br>1.87 (2026-12-01): BEH-QD-848..852 new; BEH-QD-617, 619, 796 to 799 and BEH-QD-583, 465, 618, 735 restated (ARCH-147, ADR-QD-222, CCR-QD-502)<br>1.86 (2026-11-30): BEH-QD-833 and BEH-QD-834 new: one idle store with each pre-build snapshot the built feed's own, and a stopped feed's facts its row of one closed table; BEH-QD-776 restated (ARCH-146, ADR-QD-212, CCR-QD-491)<br>1.85 (2026-11-28): BEH-QD-811 to BEH-QD-814 new; BEH-QD-773, BEH-QD-745, BEH-QD-636, BEH-QD-733, BEH-QD-755 and BEH-QD-616 restated for the prologue's cell, the pair writer and the failure memo (ARCH-142, ADR-QD-208, CCR-QD-487)<br>1.84 (2026-11-27): BEH-QD-796 to BEH-QD-800 new: the join reads the gates feed's two reads through two matchers over one folded input (ARCH-139, ADR-QD-205, CCR-QD-484)<br>1.83 (2026-11-26): BEH-QD-776 to BEH-QD-780 new; BEH-QD-759 restated for the reducer, with the three new test files in its Pinned by and its Decision line naming ADR-QD-201; BEH-QD-509 links BEH-QD-776 and BEH-QD-777 (CCR-QD-480)<br>1.82 (2026-11-25): BEH-QD-771 to BEH-QD-773 new; BEH-QD-507, BEH-QD-519 and BEH-QD-637 split an interruption from outside from a run that interrupts itself; BEH-QD-521 to BEH-QD-525, BEH-QD-636, BEH-QD-742, BEH-QD-744 and BEH-QD-745 name the stated run and the prologue in their text or pins; the INV-QD-313 links move (CCR-QD-479)<br>1.81 (2026-11-25): BEH-QD-761 to BEH-QD-765 new; BEH-QD-699 renamed to five computed stores with its links; BEH-QD-700, BEH-QD-735, BEH-QD-741, BEH-QD-742, BEH-QD-743 and BEH-QD-218 restated for the hydration store (CCR-QD-477)<br>1.80 (2026-11-25): BEH-QD-756 states what each of the four pinned refusals of useConfigured refuses, and that only the fourth tells a function property from a method (CCR-QD-476)<br>1.79 (2026-11-25): the mutation enforcement of the lens session names the devtools mutation run over src/model, not a lens group of stryker.devtools.mjs (CCR-QD-476)<br>1.78 (2026-11-25): BEH-QD-756 states the three pinned refusals of useConfigured, each a @ts-expect-error beside an accepted twin (CCR-QD-476)<br>1.77 (2026-11-25): BEH-QD-756 to BEH-QD-760, and BEH-QD-734 and BEH-QD-736 re-pinned (CCR-QD-476)<br>1.76 (2026-11-25): BEH-QD-737 pinned-by: the two subscription titles and the lens questions characterisation (CCR-QD-476)<br>1.75 (2026-11-25): the new test file DiagnosticsFeed.superseded.test.ts is named where a superseded run's sample and the sampled flag are pinned (CCR-QD-475)<br>1.74 (2026-11-25): the test that pins a sample's four fields reads the raw sample and is named for it (CCR-QD-475)<br>1.73 (2026-11-25): BEH-QD-323, BEH-QD-617, BEH-QD-637, BEH-QD-639, BEH-QD-640 and BEH-QD-699 restated; the Invariant lines of BEH-QD-751 to BEH-QD-755 link INV-QD-411 and INV-QD-412 (CCR-QD-475)<br>1.72 (2026-11-25): BEH-QD-751 to BEH-QD-755: the diagnostics fold, its sink, Off by the constant, the reading's fields and the transition table (CCR-QD-475)<br>1.71 (2026-11-25): the module and its two test files are renamed from DiagnosticsStore to Diagnostics (CCR-QD-475)<br>1.70 (2026-11-25): BEH-QD-656 carries the Amended 2026-11-25 banner for the requirement that a listener's throw on a record or a sample ends the read or poll; its Pinned by and BEH-QD-742's name LF1 to LF3 (CCR-QD-473)<br>1.69 (2026-11-25): BEH-QD-656 gains the requirement that a listener's throw on a record or a sample ends the read or poll and says Stopped; the Pinned by of BEH-QD-656, BEH-QD-728, BEH-QD-741, BEH-QD-742 and BEH-QD-745 name DL1 to DL9 and the lens DL10, DL18 to DL20, F32 and TF37's two reads (CCR-QD-473)<br>1.68 (2026-11-24): BEH-QD-742 to BEH-QD-745 new; BEH-QD-465, BEH-QD-656, BEH-QD-699, BEH-QD-700, BEH-QD-728 and BEH-QD-735 restated (CCR-QD-473)<br>1.67 (2026-11-24): BEH-QD-741 (CCR-QD-473)<br>1.66 (2026-11-24): BEH-QD-736, BEH-QD-739: hover and choose from idle are reached only headlessly or by a script in the click's task (CCR-QD-472)<br>1.65 (2026-11-24): BEH-QD-737: the adapter does not catch a subscriber's failure, replacing 'reaches the dispatch' (CCR-QD-472)<br>1.64 (2026-11-24): BEH-QD-736: hover and choose from idle are reached by the adapter between a pick and its listeners coming off (CCR-QD-472)<br>1.63 (2026-11-24): BEH-QD-739: a hover leaves the reveal and moves nothing from idle (CCR-QD-472)<br>1.62 (2026-11-24): BEH-QD-737 and BEH-QD-739 restated: the swallowed click's default action, the click placed by its element when it reports no pointer, the capture wording, and the reveal dropped by cancel and highlight (ADR-QD-193, CCR-QD-472)<br>1.61 (2026-11-24): BEH-QD-737 to BEH-QD-739 new; BEH-QD-234, BEH-QD-700 and BEH-QD-735 restated (ADR-QD-193, CCR-QD-472)<br>1.60 (2026-11-24): BEH-QD-736: the lens is a headless session, and a no-op publishes nothing (ADR-QD-193, CCR-QD-472)<br>1.59 (2026-11-24): BEH-QD-731: a bare timeline feed starts no read and shows what the empty source showed (ADR-QD-192, CCR-QD-471)<br>1.58 (2026-11-24): BEH-QD-731 to BEH-QD-735 new; BEH-QD-465, BEH-QD-584, BEH-QD-619 and BEH-QD-636 to BEH-QD-639 restated (ADR-QD-192, CCR-QD-471)<br>1.57 (2026-11-24): the feeds and the dock model are built bare (ADR-QD-192, CCR-QD-471)<br>1.56 (2026-11-24): the compiled diagnostics fence builds bare and configures (ADR-QD-192, CCR-QD-471)<br>1.55 (2026-11-24): DiagnosticsOptions accepts undefined per field (ADR-QD-192, CCR-QD-471)<br>1.54 (2026-11-24): BEH-QD-726, BEH-QD-727 and BEH-QD-730 new; BEH-QD-636 and BEH-QD-656 restated for the one store and the bound a capacity means (ADR-QD-191, CCR-QD-470)<br>1.53 (2026-11-24): BEH-QD-728 and INV-QD-401: a capacity the timeline refuses changes nothing in configure (ADR-QD-191, CCR-QD-470)<br>1.52 (2026-11-23): BEH-QD-466: the simulation session holds a SeededChoice (ADR-QD-187, CCR-QD-466)<br>1.51 (2026-11-22): BEH-QD-696: the inherited, non-enumerable and symbol-keyed cases are pinned by one test of a key whose such fields differ (CCR-QD-464)<br>1.50 (2026-11-22): BEH-QD-615 and BEH-QD-699: the questions and services store tests are titled for what they hold, once per key field (CCR-QD-464)<br>1.49 (2026-11-22): BEH-QD-698: the two release tests' titles are shortened (CCR-QD-464)<br>1.48 (2026-11-22): BEH-QD-700: the store-list test compares names as a set and the section claims no order (CCR-QD-464)<br>1.47 (2026-11-22): BEH-QD-698: a build whose parent subscribe throws, and a close whose release throws, are stated; its pinned-by paragraph is wrapped (CCR-QD-464)<br>1.46 (2026-11-22): BEH-QD-696 to BEH-QD-700: own enumerable string-keyed key fields, a parent whose subscribe throws, the derived stores named, the ordinal history in a dated note, and what the store-list test holds (CCR-QD-464)<br>1.45 (2026-11-22): BEH-QD-700 cites ADR-QD-185 and the change register only (CCR-QD-464)<br>1.44 (2026-11-22): BEH-QD-696 to BEH-QD-700: a derived store behind the dock model's stores; BEH-QD-465, BEH-QD-583 and BEH-QD-656 amended (ARCH-119, CCR-QD-464)<br>1.43 (2026-11-22): BEH-QD-615 drops the ordinal and is pinned by the per-store test<br>1.42 (2026-11-22): BEH-QD-616: the model holds no gate-watch state; its join is a derived store<br>1.41 (2026-11-22): BEH-QD-465 and BEH-QD-583 name the read half of a store ReadableStore (ARCH-119, CCR-QD-464)<br>1.40 (2026-11-22): BEH-QD-692: a throwing reporter is named by the option the caller passed (ARCH-118, ADR-QD-184, CCR-QD-463)<br>1.39 (2026-11-22): BEH-QD-507, BEH-QD-519 and BEH-QD-637 amended: a stopped reason is causeMessage's text of the cause (ADR-QD-182, CCR-QD-461)<br>1.38 (2026-11-21): BEH-QD-656: a capacity change's publish stops no read, and the diagnostics poll's Stopped is held (ARCH-115, CCR-QD-459)<br>1.37 (2026-11-20): BEH-QD-656 new; BEH-QD-638 amended: every listener is called, and what they threw is rethrown (ARCH-111, ADR-QD-177, CCR-QD-455)<br>1.36 (2026-11-19): BEH-QD-638 says a release that throws is swallowed, not stated (BEH-QD-584) (review iteration 3)<br>1.35 (2026-11-19): BEH-QD-638 narrows its no-escape rule to the registry and the thunk; a feed subscribe listener must not throw; BEH-QD-636's pin names TF24 (review iteration 2)<br>1.34 (2026-11-19): BEH-QD-636: a configure after the scope closed reads and publishes nothing (Phase 60 review WR-02)<br>1.33 (2026-11-19): BEH-QD-636..640; BEH-QD-323, 465, 506, 510 amended (ARCH-107, CCR-QD-451)<br>1.32 (2026-11-18): BEH-QD-616..620; BEH-QD-323, 465, 506, 507, 583, 584, 585 amended (ARCH-103, CCR-QD-447)<br>1.31 (2026-11-18): BEH-QD-611..615; BEH-QD-465, 573, 575, 216 amended (ARCH-102, CCR-QD-446)<br>1.30 (2026-11-16): BEH-QD-583: pinned by M38 and M45, M46 (review iteration 3 IN-04, IN-06; ARCH-96, CCR-QD-440)<br>1.29 (2026-11-16): BEH-QD-584: an unsubscribe that throws is not stated; configure swaps the registry before it re-merges; the same registry is not subscribed again after a watch that worked; an unrenderable throw is a fixed sentence (review iteration 3 IN-01, IN-02, IN-05; ARCH-96, CCR-QD-440)<br>1.28 (2026-11-16): BEH-QD-584: a configure after a failed subscribe subscribes again, with the same registry or another; a silent mend stays Failed until read (review iteration 2 IN-03; ARCH-96, CCR-QD-440)<br>1.27 (2026-11-16): BEH-QD-583: the same failure is the same name and message, not the stack (review iteration 2 IN-02; ARCH-96, CCR-QD-440)<br>1.26 (2026-11-16): BEH-QD-584: an unsubscribe that throws is stated and never repeated (review iteration 2 WR-01; ARCH-96, CCR-QD-440)<br>1.25 (2026-11-16): BEH-QD-583 and BEH-QD-584: a registry that throws is stated as the Failed gates view and its rows make no claim; Listed carries nothing; a closed model reads no registry (review WR-01, IN-02, IN-03; ARCH-96, CCR-QD-440)<br>1.24 (2026-11-16): BEH-QD-581 to 585; BEH-QD-465 amended and BEH-QD-217 corrected: the gate registry is the dock model's eighth store (ARCH-96, CCR-QD-440)<br>1.23 (2026-11-16): BEH-QD-215: a defaulted port with no name reads 'defaulted — unnamed' (ARCH-94 review WR-01)<br>1.22 (2026-11-16): BEH-QD-573 and BEH-QD-575 new; BEH-QD-215's defaulted is read from isPortDefault, not a name (ARCH-94, CCR-QD-438)<br>1.21 (2026-11-14): BEH-QD-521 to BEH-QD-525 new: one module owns a run a newer run supersedes (CCR-QD-428)<br>1.20 (2026-11-12): BEH-QD-519 and BEH-QD-520 new: the timeline states a stop and restarts; BEH-QD-465 (eight readouts), BEH-QD-509 and BEH-QD-510 restated (CCR-QD-427)<br>1.19 (2026-11-12): review fixes: a closed feed and a repeated command publish nothing; the notice keeps a persistent status region, alerts once per stop and shows its focus (ARCH-82, BEH-QD-507, BEH-QD-509, INV-QD-313, CCR-QD-425)<br>1.18 (2026-11-12): BEH-QD-465 restated (seven stores) and BEH-QD-323 restated (the model polls; useDiagnostics returns { status, reading }); BEH-QD-506..510 new (ARCH-82, CCR-QD-425)<br>1.17 (2026-11-11): The one internal hook, useGates, is in useGate.ts (ARCH-76, CCR-QD-418, ADR-QD-140)<br>1.16 (2026-11-11): BEH-QD-465 — the dock is one model (makeDockModel owns the six stores and pushes the rail, one configure, the model reads its source in its own scope); BEH-QD-466 — a choice from a list has one shape (HeldChoice's three arms, one cell in both sessions); BEH-QD-389's note names the dock model, not the owned hook (ARCH-74, ADR-QD-047 amendment, CCR-QD-416)<br>1.15 (2026-11-10): BEH-QD-429 (every panel shows a verdict through one treatment) and BEH-QD-430 (a record's outcome and obligation are read once) (ARCH-67, CCR-QD-409)<br>1.14 (2026-11-10): BEH-QD-399 added: the role tree is the role walk as flat rows, keyed by identity, stack-safe at 20,000 deep, a repeated role a leaf pointing at its first occurrence; BEH-QD-214's diamond requirement amended to match (ADR-QD-128, ARCH-64, CCR-QD-406)<br>1.13 (2026-11-10): BEH-QD-389 — the dock's tab, filters, selection and replay are a session the dock owns: pair the whole timeline then filter, count the whole timeline, select opens the inspector, replay opens the simulator and re-seeds (ARCH-63, ADR-QD-047, CCR-QD-405)<br>1.12 (2026-11-09): BEH-QD-337 — what the explorer shows is a session the dock owns; BEH-QD-211 and BEH-QD-213 gain a sentence each (ARCH-58, ADR-QD-047, CCR-QD-394)<br>1.11 (2026-11-08): BEH-QD-233 — every surface registers through one internal useGates over a writer the provider resolves once (ARCH-49, ADR-QD-111, CCR-QD-388)<br>1.10 (2026-10-08): the screens' mechanics (`policiesSeen`, `PolicyTree`, the lens) are package-private; specified here because the dock relies on them (ARCH-40, ADR-QD-047, CCR-QD-321)<br>1.9 (2026-10-08): BEH-QD-323 — a reading supplied to the dock is one `reading` prop of `DiagnosticsReading`, merged field by field by `mergeReading`, replacing the five props `wiring`, `activity`, `portCalls`, `questions` and `hydration`; the superseded `hydrationMismatches` is removed from the dock and `QuestionsPanel` (**breaking**, ARCH-44, reverses the layout half of ARCH-24's D-24-c, CCR-QD-241)<br>1.8 (2026-10-08): BEH-QD-323 — under a `QadiProvider` the shared build comes from `useDevtoolsFeed()`'s layer, the provider's own build, rather than a hoisted context (ARCH-34, BEH-QD-327, CCR-QD-240)<br>1.7 (2026-10-08): BEH-QD-233 — a registry built by `makeGateRegistry` reports a colliding id by default (ARCH-43, CCR-QD-250)<br>1.6 (2026-10-08): BEH-QD-211 — two structurally equal *declared* policies are one entry under the first declared name, and the explorer and the role viewer keep what they show when their list moves (ARCH-33, INV-QD-107, CCR-QD-206)<br>1.5 (2026-10-07): BEH-QD-233 — a hook that asks several questions (`usePolicies`, `useQuestions`) lists one instance per question, each under `<useId>/<name>`; the panel shows the new kind strings as they are (ARCH-23, ADR-QD-103, CCR-QD-201)<br>1.4 (2026-10-07): BEH-QD-323 — diagnostics are sampled by the model, and a sample that changed nothing changes nothing; BEH-QD-218's table says what the dock can obtain for itself when handed `diagnostics` (ARCH-24, CCR-QD-200)<br>1.3 (2026-10-07): BEH-QD-215 — all seven required services are listed (`CustomPredicate` and `SignatureHistory` were missing); the five port rows are the registry's, in its order, and each says whether it is the description's fail-closed default, or a wrapper around it (`PortReport.defaulted`) (ARCH-21, CCR-QD-198)<br>1.2 (2026-10-05): BEH-QD-216 names a decision log's `clear` rather than the removed `decisionSinkRing`'s (CCR-QD-181)<br>1.1 (2026-08-24): BEH-QD-233, BEH-QD-234 — a guard may record that it exists, and the lens points at one; BEH-QD-217's per-instance prohibition withdrawn and its keying requirement restated; its hydration-counts requirement superseded by BEH-QD-231 (CCR-QD-072, CCR-QD-073)<br>1.0 (2026-08-24): Initial release (CCR-QD-068) |

_Previous: [27 — The Devtools Timeline](./27-devtools-timeline.md)_

---

The four screens that only **read**: the policy explorer, the role viewer, the
services panel, and the React panel rescoped to questions. See
[ADR-QD-048](../decisions/048-an-observed-catalogue.md).

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-547).** The screens are drawn by the island of `@qadi/devtools-ui`, mounted
> with `mountDevtools`, `<QadiDevtools>` or `devtoolsMount`, in an open shadow root, and not by a React component that a
> host renders into its own DOM. What moved to the island is stated in
> [36 — The Devtools Island](./36-devtools-island.md): the eleven tabs are a `tablist` of `Log`, `Inspector`, `Changes`,
> `Policies`, `Roles`, `Services`, `Simulator`, `Pins`, `Access`, `Sandbox` and `Guards` ([BEH-QD-941](./36-devtools-island.md#beh-qd-941-the-tabs-are-a-tablist-with-roving-focus-and-arrow-keys)),
> and the panel this document calls the React panel is the `Guards` tab, which also lists a guard's decision
> ([BEH-QD-952](./36-devtools-island.md#beh-qd-952-a-gate-instance-carries-the-id-of-the-decision-it-renders-and-the-dock-joins-it-to-the-log-by-that-id));
> an empty or failed log explains itself from the model's `explanation`, one ranked case with its fix
> ([BEH-QD-947](./36-devtools-island.md#beh-qd-947-a-dock-with-nothing-to-show-explains-why-in-one-ranked-sentence-with-its-fix)),
> and the Services tab reads `not a port` for a service that is not a port
> ([BEH-QD-957](./36-devtools-island.md#beh-qd-957-a-service-that-is-not-a-port-reads-not-a-port-in-a-labelled-services-region)).
> Where a section below says `DevtoolsDock`, `useDockModel` or the React panel, it describes the headless behaviour the
> island projects; the model's rules are unchanged by the move.
>
> > Superseded 2026-12-15 (CCR-QD-618): "the ten tabs are a `tablist` of `Log`, `Inspector`, `Changes`, `Policies`,
> > `Roles`, `Services`, `Simulator`, `Pins`, `Access` and `Guards`". `TAB_ORDER` (`packages/devtools-ui/src/state/Tabs.ts`)
> > holds eleven, `Sandbox` between `Access` and `Guards` (ADR-QD-248).

Three of the five screens this increment inherited had gaps that had already
closed — `permissionProvenance`, the `name?` on four port shapes, `PortMetrics`,
`DecisionCache.size`/`clear`, and `QadiAtoms.asked()` all landed in earlier
increments and `02-screens.md` had not been told. What remained was one gap
shared by two screens: nothing enumerated named policies or roles.

## BEH-QD-211: The catalogue is observed, and declaration is additive

```ts
export const policiesSeen: (self: Timeline) => ReadonlyArray<PolicySighting>;
export const catalogueOf: (self: Timeline, declared?: Catalogue) => ReadonlyArray<PolicySighting>;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `policiesSeen`. Specified because the screens rely on it; a host reaches the behaviour through `DevtoolsDock`, not through these names (ADR-QD-047).

```
REQUIREMENT: The policy list MUST be derivable from the timeline alone.
```

Every `DecisionRecord` carries the `Policy` it evaluated
([BEH-QD-183](./24-decision-sink.md)), so the policies an application actually
uses need no registry, no registration call sites, and no service that exists
for a debug view. A `Catalogue` adds names and the policies that have not run;
it is never required.

```
REQUIREMENT: Two structurally-equal policies MUST be one entry.
```

By `Equal.equals`, which is structural for plain objects in Effect v4 — the
property `Atom.family` relies on to share one atom between two independently
built equal policies, pinned by `v4-reactivity-smoke.test.ts`. Two components
building the same policy inline contribute to one row, which is what the
evaluator already does. Declared policies are included: two declared names for one
structure are one entry under the first declared name, run or not, as a declared
name already replaces the derived one for a policy that ran.

```
REQUIREMENT: A label MUST NOT be an identity.
```

Two different policies can derive the same display string and stay two entries.
A `Labeled` policy takes its author's name; anything else gets a structural
summary.

```
REQUIREMENT: Order MUST be the timeline's own, reversed.
```

Borrowed rather than re-derived, so the rail cannot disagree with the log about
which decision came last — and so `NaN`, which the timeline already solved once
([INV-QD-039](../invariants.md)), is not solved a second way.

```
REQUIREMENT: The explorer MUST keep the policy it shows when the rail moves.
```

That order moves under a reader: a decision on a policy below the head moves it to
the head, and a policy's first decision shifts every position. The explorer (and the
role viewer, whose list a host may rebuild in any order) therefore holds its
selection by value, through one rule, `resolveHeld` (`HeldChoice.ts`). A selection
that leaves the list stays shown, marked as no longer there, and the first item
shown is held, so nothing here changes without the reviewer
([INV-QD-107](../invariants.md)). The rule runs in a session the dock owns
([BEH-QD-337](#beh-qd-337-what-the-explorer-shows-is-a-session-the-dock-owns)), so a
tab switch is not a choice either.

## BEH-QD-212: A structural view states no verdict

```ts
export const PolicyTree: FC<{ node: InspectNode; showStatus: boolean }>;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `PolicyTree`. Specified because the screens rely on it; a host reaches the behaviour through `DevtoolsDock`, not through these names (ADR-QD-047).

```
REQUIREMENT: A policy rendered without an evaluation MUST carry no verdict
             mark, no status, and no reason.
```

[INV-QD-041](../invariants.md#inv-qd-041-a-structural-view-states-no-verdict).
`inspect(policy, undefined)` marks every node `NeverResolved`, which in the
*inspector* correctly reads "this branch was short-circuited" and in the
explorer would say a policy was skipped when it was never run. `showStatus` is
therefore not a display preference — it is the difference between reporting an
evaluation and describing a rule, and one component carries both so the
difference lives in one place.

A field restriction **is** shown, because it is a property of the rule: a
narrowed permission described as a bare requirement overstates the grant.

## BEH-QD-213: Simplification is previewed, explicit, and honest about its scope

```
REQUIREMENT: `simplify` MUST be offered as an explicit action and MUST be
             previewed before it is applied.
```

Never automatic ([ADR-QD-030](../decisions/030-policy-simplification.md)): it
rewrites the tree a reviewer is reading. What is applied is what was previewed
([BEH-QD-337](#beh-qd-337-what-the-explorer-shows-is-a-session-the-dock-owns)).

```
REQUIREMENT: The screen MUST NOT offer a rewrite `simplify` does not perform.
```

It does exactly two things — single-child composite collapse, and same-tag,
same-strategy flattening. It deliberately does **not** eliminate double
negation, which `Simplify.ts` records as a finding rather than an omission. A
policy containing one is reported as already simplified.

```
REQUIREMENT: The JSON view MUST be the real codec.
```

`toJson` and `fromJson`, not an approximation: what the screen shows is what a
caller would persist, and what it accepts is what would be read back. A paste
that does not decode reports the issue and keeps the panel.

```
REQUIREMENT: Depth MUST be shown against the bound it would be evaluated under.
```

`policyDepth(p) <= n` is exactly the condition under which
`evaluate(p, { maxDepth: n })` will not raise ([INV-QD-037](../invariants.md)),
so the comparison is a fact rather than a hint.

## BEH-QD-214: Provenance is shown, and the cycle check is not claimed

```
REQUIREMENT: The permission set shown MUST be the set that decides.
```

`permissionProvenance`'s, which [INV-QD-038](../invariants.md) holds equal to
`flattenPermissions`'. A screen showing a different set from the one that
decides is the failure this agreement exists to prevent.

```
REQUIREMENT: Every permission MUST be marked own or carry the path that
             granted it.
```

A single-element path is own; anything longer reads as *via …*.

```
REQUIREMENT: A diamond's second arm MUST be marked as already reached.
```

The edge is shown — hiding it would misrepresent the catalogue — but the
permissions beneath it were counted once, and a reader summing tinted rows would
otherwise double-count. First path wins, exactly as provenance resolves it.

> **Amended (CCR-QD-406).** The second arm is one leaf row, marked repeated and
> linked to its first occurrence; its subtree is not drawn again (decision
> 16-01 T1 = A, [ADR-QD-128](../decisions/128-one-walk-of-the-role-graph.md)).
> The tree used to re-walk it, which drew about 2^k rows for k stacked diamonds.
> The subtree appears once, under the first occurrence. See
> [BEH-QD-399](#beh-qd-399-the-role-tree-is-the-role-walk).

```
REQUIREMENT: The screen MUST NOT display an "acyclic" result.
```

A by-value `Role` **cannot express a cycle** (ADR-QD-015); a cycle is only
representable through name-referenced definitions, which `resolveRoleGraph`
rejects. A tick here would report a check that never ran, which is worse than
reporting nothing — so the screen says why there is nothing to report.

```
REQUIREMENT: A dropped parent name MUST be surfaced.
```

Dropping is right — a partial catalogue is a normal deployment state and failing
closed would deny everything — but doing it silently was not
([BEH-QD-193](./25-inspection.md)).

## BEH-QD-215: A required port is never reported as unwired

```ts
export const wiringReport: Effect<WiringReport>;
```

```
REQUIREMENT: `AttributeResolver`, `DecisionHistory`, `RelationshipResolver`,
             `CustomPredicate`, `SignatureHistory`, `EvaluationId` and
             `CurrentSubject` MUST NOT be described as unwired.
```

They are in `EvaluationServices`: a program that has not provided them does not
run. What a card can truthfully report is that one is **defaulted to a
fail-closed implementation** ([INV-QD-007](../invariants.md)), and it carries the
consequence of that default. `DecisionCache` and `DecisionSink` are the only two
genuinely optional ones.

```
REQUIREMENT: The port rows MUST be the registry's ports (`forEveryPort`), in its
             order, followed by the four services that are not ports.
```

A sixth port is a row without an edit to `wiringReport`, and its consequence line
is a compile error until written. `EvaluationId`, `CurrentSubject`,
`DecisionCache` and `DecisionSink` stay hand-listed: they are not ports (no
request, no typed failure, or optional).

```
REQUIREMENT: A port at its description's fail-closed default, or a wrapper around
             it, MUST be reported as defaulted (`defaulted: true`); a wired
             adapter MUST be reported `false`; an absent port, and a row that is
             not a port, `undefined`.
```

`defaulted` is read from the fact core states (`isPortDefault`,
[BEH-QD-571](./25-inspection.md#beh-qd-571-a-ports-fail-closed-default-is-a-fact-its-service-carries-through-every-derived-wrapper)),
so a derived wrapper around a default and a hand-written one that spreads it both
read defaulted, and a fresh object reads as a real adapter whatever it is called
([BEH-QD-572](./25-inspection.md#beh-qd-572-a-hand-written-wrapper-keeps-the-default-only-by-spreading-it)).
A name is shown, never parsed.

A card's consequence line is a compile error until written: it is one row of
[BEH-QD-573](#beh-qd-573-each-ports-consequence-and-call-reading-are-stated-once)'s
table.

```
REQUIREMENT: An unnamed implementation MUST be reported as unnamed.
```

A different fact from absent, and the one a `name?` was added to answer. The
defaulted fact is checked first: a default with no name reads `defaulted — unnamed`
(never `wired, unnamed`), because `defaulted` no longer depends on the name.

```
REQUIREMENT: `wiringReport` MUST run with no layer at all.
```

Every read goes through `Effect.serviceOption`, so `R` is `never`. A panel that
could only run inside a fully-wired program would be unavailable exactly when a
wiring question arises.

## BEH-QD-573: Each port's consequence and call reading are stated once

```
REQUIREMENT: Each port's fail-closed consequence sentence and its call-row
             reading MUST be one row of one table keyed by `PortName`
             (`PortReading.ts`), so a port without a row is a compile error.
             The services view MUST keep one generic `describe` that dispatches
             through the table, adding only the `attempts` suffix, and MUST name
             no port's span field.
```

Before ARCH-94 the consequence sentences sat in `Wiring.ts` and the call readings
in per-port arms of `ServicesPanel.tsx`, so a port's wording was two edits in two
files and one of them was not checked. The wording is pinned byte for byte by
`ServicesPanel.reading.test.tsx`, which passed unchanged on the phase base and
after.

> **Amended 2026-11-18 (CCR-QD-446).** The generic `describe` and its `attempts` suffix now live in `PortCards.ts`, which prints
> `describeCall`'s sentence plus the suffix as a call row's text ([BEH-QD-613](#beh-qd-613-a-cards-recent-calls-are-a-closed-union-the-panel-prints)), and not in `ServicesPanel.tsx`.
> `ServicesPanel.reading.test.tsx` keeps one case, the five consequences byte for byte, and the call readings are pinned in
> `PortCards.test.ts`. The paragraph above is kept as written.
>
> > Read 2026-12-15 (CCR-QD-618): the one case is `packages/devtools-ui/test/ported/ServicesPanel.reading.test.ts` now,
> > ported unchanged with the dock to `@qadi/devtools-ui` (phase 122, ADR-QD-242); `ServicesPanel.tsx` is
> > `packages/devtools-ui/src/dock/panels/ServicesPanel.tsx`.

## BEH-QD-575: A new port asks devtools only for what the compiler names

```
REQUIREMENT: Adding a port to core's registry MUST require, in
             `@qadi/devtools`' source, only the edits the compiler flags.
```

Measured with a throwaway sixth port (47-05, reverted): exactly four entries, each
a mapped type over `PortName` that is a compile error until written:

- `PortReading.ts`'s reading row, the consequence and the call sentence
  ([BEH-QD-573](#beh-qd-573-each-ports-consequence-and-call-reading-are-stated-once));
- `PortCalls.ts`'s `ROWS` entry
  ([BEH-QD-574](./30-port-calls.md#beh-qd-574-call-rows-are-built-by-one-checked-row-builder-and-portcall-is-derived-from-the-registry));
- `SimulationFields.ts`'s extractor table and `SimulationSource.ts`'s answers
  table, the two simulation fixture tables.

`Wiring.ts` and `ServicesPanel.tsx` need no edit: neither names a port. The two
simulation tables are there because core's `PortFixtureData` requires them;
deriving them is out of scope, so they are two of the four lines a sixth port
costs ([ADR-QD-160](../decisions/160-port-facts-are-read-from-the-description.md)).

> **Amended 2026-11-18 (CCR-QD-446).** `PortCards.ts` needs no edit for a new port either: its activity and call records are built
> by `tabulatePorts` over the registry and `isPortName` reads the registry, so a sixth port is still the four lines the
> list above names ([BEH-QD-611](#beh-qd-611-a-port-card-is-one-model-row-keyed-by-its-wired-service)). The paragraph above is kept as written.

## BEH-QD-216: Port activity is a passive, process-wide aggregate

```ts
export const portActivity: Effect<ReadonlyArray<PortActivity>>;
```

```
REQUIREMENT: Reading port activity MUST require no wiring.
```

`Metric`'s default registry is memoised on the reference, which is why
`PortMetrics` counts aggregates rather than emitting a record per call: a
per-call record would need a sink wired and would put a write on the
evaluation's hot path for a debug view.

```
REQUIREMENT: A port wired but never reached MUST be distinguishable from an
             absent one.
```

Opposite problems with the same symptom. `name` answers the first question and
the counts answer the second.

```
REQUIREMENT: The screen MUST state that the counts are process-wide.
```

Not per request and not per decision. Correlating a call with one evaluation
would mean threading a collector through `evaluateNode`, which risks the
short-circuit guarantee ([INV-QD-005](../invariants.md)) for a panel.

```
REQUIREMENT: No time-to-live may be offered.
```

There is none: the bound is `capacity`, evicted by insertion order rather than
by age. A TTL control would imply a cache design the library does not have. The
cache card must also not be confused with the record log — a decision log has
its own `clear`.

> **Amended 2026-11-18 (CCR-QD-446).** `PortActivity.port` is a `PortName`, and `portActivity` reads one entry per registry port, so a
> word written to a port metric outside the registry is no longer reported
> ([BEH-QD-614](#beh-qd-614-port-activity-reads-one-entry-per-registry-port)). **Breaking** for `@qadi/devtools`. The requirements above are unchanged.

## BEH-QD-217: The React panel is keyed by question

> **Revised in CCR-QD-073.** This section's first requirement read *"One row per
> question. A per-instance count MUST NOT be claimed."* The prohibition is
> withdrawn; the keying requirement it was attached to stands unchanged, and is
> restated below. See [ADR-QD-053](../decisions/053-a-gate-can-be-found.md) and
> [BEH-QD-233](#beh-qd-233-a-guard-may-record-that-it-exists).

```
REQUIREMENT: One row per question. A question's row MUST NOT be split by the
             components asking it.
```

`Atom.family` compares with `Equal.equals`, so ten `<Can policy={isAdmin}>` in
different places in the tree are **one atom**. That is what the evaluator sees,
and a panel showing ten *questions* would invent a distinction the architecture
does not have. `gateGroups` groups by `gateKeyOf`, the policy's reference identity joined with the
resource's canonical key, so a group is exactly an atom for a React guard, and an Effect UI gate that
names the same policy on the same resource joins it
([BEH-QD-919](#beh-qd-919-a-guard-joins-its-question-by-one-key-gatekeyof)).

> **Amended in CCR-QD-539 (2026-12-05).** The grouping rule is restated: it was `Equal.equals` over
> the policy body, which cannot join an Effect UI gate (it holds a reference, never the body). The
> rule that a question's row is not split by the components asking it is unchanged
> ([ADR-QD-239](../decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)).

The screen says this in words, because a reader counting rows against their
component tree would otherwise conclude the panel is broken — and it now has to
say both halves, since the guards asking each question are listed underneath it.

**Why the prohibition was wrong.** The argument above establishes that the *atom
layer* cannot distinguish instances. It was read as establishing that nothing
can, and the original note went further still: *"an instance registry would
breach AGENTS.md §13 twice over."* It breaches neither. Decisions stay out of
React state — the registry holds who is asking, never what the answer was — and
the React glue that reads a decision is `@effect/atom-react`'s `useAtomValue`
(CCR-QD-150); the package's `useSyncExternalStore` calls read stores that hold no
verdict: the sandbox slot in `QadiProvider.tsx`, one atom of an override's registry in
`useGate.ts` and the gate registry in `useGateInstances` (AGENTS.md §13).

> Superseded 2026-12-15 (CCR-QD-618): "…and the React glue is still one `useSyncExternalStore` call in `QadiProvider.tsx`."
> `packages/react/src` reads decisions through `@effect/atom-react` and makes three `useSyncExternalStore` calls
> (`QadiProvider.tsx`, `useGate.ts`, `hooks.ts`), none over a decision.

> **Correction.** This paragraph previously ended "because it is `@qadi/devtools`
> that subscribes." `@qadi/devtools` has no dependency on `@qadi/react` and
> `DevtoolsDock.tsx` takes `gates` as a plain, one-shot prop — it subscribes to
> nothing. The `useSyncExternalStore(subscribeGates, gateInstances,
> gateInstances)` call is made by the **host**, wiring the two packages
> together (`examples/nextjs-newsroom/src/client/Dock.tsx` does this); that is
> the correct place for it, since `@qadi/devtools`'s panel renders for any host,
> including one with no `@qadi/react` at all.

> **Correction (2026-10-04, ADR-QD-080).** The host call is now `useGateInstances()`
> inside the provider, or `useSyncExternalStore(atoms.gates.subscribe,
> atoms.gates.instances, atoms.gates.instances)` outside it; the module-scope
> pair named above no longer exists.
>
> **Correction (2026-11-16, ADR-QD-162).** The host no longer subscribes. `DevtoolsDock`
> takes the registry itself (`gates: GateRegistryLike`, which core's `GateRegistry` has since replaced, usually the feed's `gates` or
> `atoms.gates`) and its model subscribes in its own scope
> ([BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope)); the feed hands the
> registry over ([BEH-QD-585](#beh-qd-585-the-dock-takes-the-registry-and-the-feed-hands-it-over)). The host calls above
> are kept as written, as the history of the wiring.

A component knows perfectly well that it exists. Nothing was asking it.

```
REQUIREMENT: The same policy with and without a resource MUST be two rows.
```

They are two questions.

```
REQUIREMENT: Hydration counts that are not obtainable MUST be named as such.
```

> **Superseded in CCR-QD-072.** All four counts are obtainable now, read
> passively from metrics `@qadi/core` declares
> ([BEH-QD-231](./19-hydration.md)). The rule survives as its general form —
> *name what cannot be shown rather than leaving a blank* — which is what
> BEH-QD-218 states for every screen. No reporter wired still shows *no
> reporter*, never zero: zero would claim there were no mismatches when there is
> simply nobody counting.

## BEH-QD-218: Every screen degrades to an explanation

```
REQUIREMENT: A dock mounted with no optional props MUST render every tab, and
             each empty screen MUST say why it is empty.
```

Some of the dock's screens (eleven tabs since ADR-QD-248) read data the dock cannot
obtain for itself without being told where to look:

> Superseded 2026-12-15 (CCR-QD-618): "Four of the six screens read data…". The count was the React dock's;
> `TAB_ORDER` (`packages/devtools-ui/src/state/Tabs.ts`) holds eleven tabs, and the table below keeps the screens
> whose empty states it names. it samples the diagnostics only when handed
`diagnostics` ([BEH-QD-323](#beh-qd-323-diagnostics-are-sampled-by-the-model-and-a-sample-that-changed-nothing-changes-nothing)),
and with no props it samples nothing. A blank panel is indistinguishable from a
broken one; an empty state naming the prop, or naming what the log cannot
observe, is not.

The distinctions each empty state must keep:

| Screen | Absent | Present but empty |
| ------ | ------ | ----------------- |
| Policies | nothing has been evaluated and nothing declared | — |
| Roles | roles are not observable; they come from `catalogue` | — |
| Services | no layer was handed to the dock (`diagnostics.layer`, or a `wiring` report) | metrics render once `diagnostics` is handed over; a layer that failed to build says so |
| Questions: hydration | no counts handed to the dock and no poll that sampled them, which says how to wire them, naming `diagnostics`, `hydration` and `hydrationActivity`; or a poll that has not yet sampled, which says `no counts read yet.` | counts that are all zero, which say `Nothing was dropped. All N reasons are watched.` beside four counts of zero; never a zero for no reporter ([BEH-QD-761](#beh-qd-761-the-hydration-block-is-one-of-three-states-counts-win-over-the-polls-status-and-zero-is-never-shown-for-no-reporter)) |
| React | no atom set was handed to the dock | an atom set asked nothing yet |

## BEH-QD-233: A guard may record that it exists

> **Invariant:** [INV-QD-046](../invariants.md#inv-qd-046-instrumentation-never-changes-what-a-guard-renders)

```ts
// @qadi/core (GateRegistry.ts), since ADR-QD-239; @qadi/react no longer exports these names
export const makeGateRegistry: (options?: GateRegistryOptions) => GateRegistry;
export interface GateRegistry {
  readonly instances: () => ReadonlyArray<GateInstance>;
  readonly subscribe: (listener: () => void) => () => void;
}
// @qadi/react
// QadiAtoms.gates: GateRegistry — the registry this atom set's guards write to.
// QadiProviderProps.gates?: GateRegistry — an override, built by core's makeGateRegistry;
// core's registry reports nothing unless GateRegistryOptions.onIdCollision is given.
export const useGateInstances: () => ReadonlyArray<GateInstance>;
```

> **Amended in CCR-QD-539 (2026-12-05).** The registry, its instance and its writer are `@qadi/core`'s,
> and two bindings write one contract: a React guard is `binding: "react"` with `GatePolicy.Body`, an
> Effect UI gate is `binding: "effect-ui"` with `GatePolicy.Ref`
> ([BEH-QD-918](#beh-qd-918-the-gate-registry-contract-is-cores-and-two-bindings-write-it),
> [BEH-QD-921](./35-effect-ui.md#beh-qd-921-a-mounted-can-or-cannot-registers-in-a-core-gate-registry-opt-in-and-on-the-client-only)).
> The keying this section's panel rests on is `gateKeyOf` ([BEH-QD-919](#beh-qd-919-a-guard-joins-its-question-by-one-key-gatekeyof)):
> two guards are one question when their keys are equal, whichever binding wrote them. A registry built
> by `@qadi/react`'s atom set carries react's own reporters; one built by core's `makeGateRegistry`
> alone reports nothing by default, because core has no console.

```
REQUIREMENT: Instrumentation MUST be opt-in, and MUST be off by default.
```

`QadiProvider`'s `instrument`. It is a debug affordance, and on a production page
it hands any script a list of what the current user may and may not do — so it is
guarded the way the dock itself is.

```
REQUIREMENT: With it off, no guard MUST register and no marker element MUST be
             rendered.
```

```
REQUIREMENT: A hook asking several questions (`usePolicies`, `useQuestions`)
             MUST register one instance per question, each a hook with no
             marker element, and the panel MUST show each as an instance of the
             question it asks.
```

`GateInstance`'s shape does not change for it: `id` is the hook's `useId` and the
entry's name, and `kind` is `usePolicies` or `useQuestions`. `kind` is already an
open string to the panel, which shows an unknown one as itself, so no devtools
change is needed ([BEH-QD-068](./09-react.md#beh-qd-068-hooks-and-components)).

Off means **absent**, not inert. Not a wrapper that does nothing — no wrapper. A
consumer's DOM must not change because they upgraded this package, and the
assertion that keeps that honest is that the React suite's existing tests pass
untouched.

```
REQUIREMENT: One instance MUST register exactly once, under the surface its
             author wrote.
```

The five surfaces nest: `Can` reads a decision the way `useDecision` does. Every
surface goes through one internal hook, `useGates` (`useGate.ts`, ADR-QD-111, ADR-QD-140),
naming itself, because registering in the primitive *and* in its callers reports
one component as two instances with the inner one labelled a hook nobody called.
The provider resolves its registry's writer once and hands it, absent unless
instrumented, to every gate, so no guard resolves it.

```
REQUIREMENT: A guard's recorded state MUST be what it rendered, including
             `Rechecking` and `Pending` as distinct.
```

Read off the same `AsyncResult` the component branches on, in the same order, so
the panel cannot disagree with the screen. The two waiting states stay apart
because they are separate facts: one has never had an answer, the other has one it
no longer trusts. Neither carries the previous verdict
([ADR-QD-017](../decisions/017-stale-decisions-are-not-decisions.md)).

```
REQUIREMENT: An instance MUST be dropped when it unmounts.
```

An entry holds a DOM element, so a leaked one keeps a detached subtree alive.

```
REQUIREMENT: A guard MUST be listed only by the registry its provider writes to;
             two atom sets MUST NOT see each other's guards.
```

The registry belongs to the atom set (`atoms.gates`), the scope `asked()` already
has, unless the provider is handed another. Two providers over one atom set share
it, exactly as they share `asked()`
([ADR-QD-080](../decisions/080-a-gate-registry-belongs-to-its-atom-set.md),
[INV-QD-064](../invariants.md#inv-qd-064-a-guard-is-listed-only-by-the-registry-its-provider-writes-to)).

```
REQUIREMENT: Two live registrations MUST NOT overwrite each other; the ids in one
             snapshot MUST be distinct.
```

Two hydrated roots derive `useId` from tree position and so mint the same id. The
registry keeps both, the second under `${id}~${n}`, and reports the collision once;
`data-qadi-gate` keeps React's raw id, which is hydration-stable.

```
REQUIREMENT: A registry built by core's `makeGateRegistry` MUST report a colliding id once
             through `onIdCollision` when supplied, and MUST report nothing when it is not. An
             atom set's own registry MUST report it through its `onGateIdCollision` option, or
             by a development-mode warning when none is given.
```

The reporter is told the binding of the registration that collided, because the advice differs: two React roots collide on
`useId` and a distinct `identifierPrefix` fixes it, while two Effect UI decision layers over one registry collide on their own
counters by design. The atom set's default says the first for a React gate and, for an Effect UI gate, that both are kept and
nothing needs fixing; a supplied `onGateIdCollision` is told either.

The development warning is the atom set's and not the registry's: core has no console (ADR-QD-041), so the default
moved to the binding that has one. A host-built registry over several roots is silent unless it passes `onIdCollision`
(ADR-QD-239, which reverses the default ADR-QD-080's amendment of CCR-QD-250 gave a host-built registry).

```
REQUIREMENT: A registry not built by core's `makeGateRegistry` MUST receive no
             registration, and its guards MUST render no marker.
```

A hand-built `{ instances, subscribe }` has no writer. Off means absent extends to a
registry nothing here can write to.

## BEH-QD-234: The lens points at a guard, in both directions

```ts
// @qadi/devtools-ui, lens/Geometry.ts and lens/Overlay.ts
export const boxesOf: (instances: ReadonlyArray<LocatedGate>) => ReadonlyArray<GateBox>;
export const gateIdAt: (
  target: Document, x: number, y: number,
  instances: ReadonlyArray<LocatedGate>, skip?: ReadonlyArray<ShadowRoot>,
) => string | undefined;
export const acquireOverlay: (input: OverlayInput) => Effect<Overlay, never, Scope>;
```

> Package-private: `GateBox`, `LocatedGate`, `boxesOf`, `gateIdAt` and `acquireOverlay` are modules of `@qadi/devtools-ui`'s
> `lens/` (`Geometry.ts` measures, `Overlay.ts` draws, `Driver.ts` wires the pick), outside its barrel. Specified because the
> screens rely on them; a host reaches the behaviour through the island's `Lens` toggle (ADR-QD-242).

> Superseded 2026-12-15 (CCR-QD-618): the listing named `boxesOf` over `{ id; element? }`, `drawLens(target, boxes)` and
> `gateIdAt(target, x, y, instances)`, "Package-private since CCR-QD-321: `GateBox`, `boxesOf`, `drawLens`, `gateIdAt`", of
> `@qadi/devtools`. The lens moved to `@qadi/devtools-ui`'s `lens/` (ADR-QD-242); `drawLens` is gone, an overlay is acquired
> in a scope (`acquireOverlay`), and `gateIdAt` skips the island's own roots.

```
REQUIREMENT: The marker MUST NOT change the host's layout.
```

`display: contents` generates **no box**, so children lay out exactly as if it
were not there — no flex, grid, margin or adjacency selector changes. It is the
only way to put a handle in the tree without putting a box in it.

```
REQUIREMENT: A guard MUST be measured by its contents, never by the marker.
```

The consequence of the rule above: an element with no box has no rect, so
`marker.getBoundingClientRect()` is zeros and a lens built on it would draw every
overlay in the top-left corner. A `Range` over the contents measures what is
actually there, text nodes included.

```
REQUIREMENT: A guard that rendered nothing MUST be reported, not filtered.
```

A zero-area rect is a **place with no thing in it**, and pointing at it is the
answer to "why is this button missing" — the question this screen exists for. It
gets a caret and its own colour rather than a 0×0 box, which would draw nothing
and report success.

```
REQUIREMENT: An instance the lens cannot point at MUST be named as such, and MUST
             NOT be offered a highlight.
```

A hook has no node of its own: enumerable, and not locatable. The control is
disabled and carries the reason, because a button that silently does nothing is
worse than an absent one.

```
REQUIREMENT: The lens MUST NOT intercept the page's own input, except on a pick
             that found a guard.
```

Overlays are `pointer-events: none`. Picking swallows the click only where a
guard was actually found — so picking a guarded button does not also press it,
and the dock's own controls keep working while the mode is on.

```
REQUIREMENT: Picking MUST have an exit that does not require a reload.
```

Five: the `Lens` toggle, the pick, `Escape`, a highlight asked for while picking, and the dock's unmount. The lens is a
toolbar toggle that works from every tab, so a tab switch ends neither picking nor a highlight
([BEH-QD-949](./36-devtools-island.md#beh-qd-949-the-lens-is-a-toolbar-toggle-that-works-from-every-tab)). The dock's
unmount ends picking, removes every overlay and detaches the listeners, and keeps the pick: a dock that left overlays
behind would deface the page it was debugging, and a lens left picking with nothing listening would be a mode nobody can
see and nothing can exit
([BEH-QD-738](#beh-qd-738-leaving-the-react-panel-ends-picking-and-clears-the-highlight-and-the-pick-is-kept),
[BEH-QD-736](#beh-qd-736-the-lens-is-a-headless-session-and-a-no-op-publishes-nothing)).

> Superseded 2026-12-15 (CCR-QD-618): "Five: the toggle, the pick, `Escape`, a highlight asked for while picking, and leaving
> the panel. Leaving the panel, by a tab switch or by any other unmount, ends picking…". That was the React panel's rule;
> BEH-QD-738's amendment of 2026-12-06 and `packages/devtools-ui/src/lens/Driver.ts` (three exits of its own: the pick,
> `Escape`, the unmount) let picking outlive a tab switch.

```
REQUIREMENT: A guard MUST be found by element identity, never by a selector.
```

The `data-qadi-gate` attribute exists for a person reading the DOM in a browser
inspector. Making it the lookup would put a string contract between two packages
that do not import each other, which is the silent-failure shape
[ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)
was written about. An identity comparison cannot drift.

---

_Previous: [27 — The Devtools Timeline](./27-devtools-timeline.md)_

---

_Next: [29 — The Subject Simulator](./29-devtools-simulator.md)_

## BEH-QD-323: Diagnostics are sampled by the model, and a sample that changed nothing changes nothing

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-200, CCR-QD-425)
>
> **Amended 2026-11-18 (CCR-QD-447).** The poll no longer samples the questions: `questions` is a dock input beside `gates`,
> read by the model's gates feed ([BEH-QD-617](#beh-qd-617-the-questions-are-a-dock-input-read-on-their-own-cadence)),
> so the dock comment below hands it beside `diagnostics`. `DiagnosticsReading.questions` stays, carried by a supplied reading.
>
> **Amended 2026-11-19 (ARCH-107, CCR-QD-451).** The poll's headless interface is `makeDiagnosticsFeed`, exported from the
> root ([BEH-QD-637](#beh-qd-637-the-diagnostics-feed-is-the-roots-poll-and-its-stop-is-stated)); `runDiagnostics` and
> `makeDiagnosticsStore` are no longer exported ([BEH-QD-640](#beh-qd-640-the-runners-are-the-feeds-engines-not-the-interface)),
> and `DiagnosticsOptions` is the one option shape the feed, `useDiagnostics` and the dock take
> ([BEH-QD-639](#beh-qd-639-one-option-shape-configures-the-poll)). The listing and the `sampleOnce` fence below are the
> current text.
>
> **Restated 2026-11-25 (CCR-QD-475).** The mechanism is `foldReading` in `Diagnostics.ts` and the feed's one snapshot, not a store: each accepted sample is folded into the reading shown, and a sample that changed nothing publishes nothing ([BEH-QD-751](#beh-qd-751-a-sample-is-folded-into-the-last-reading-by-one-function-and-a-sample-that-changed-nothing-publishes-nothing)). The engine hands its samples to a `DiagnosticsSink` ([BEH-QD-752](#beh-qd-752-the-poll-hands-each-sample-to-a-sink-and-the-feeds-sink-drops-a-superseded-runs-sample-before-it-folds)). Restated by ADR-QD-196 (CCR-QD-475).

```ts
export const makeDiagnosticsFeed: () => Effect<DiagnosticsFeed, never, Scope>;
export interface DiagnosticsOptions {
  readonly layer?: Layer.Layer<never, unknown> | undefined;
  readonly collector?: PortCallCollector | undefined;
  readonly intervalMillis?: number | undefined;
}
export interface DiagnosticsReading {
  readonly wiring?: WiringRead;
  readonly activity?: ReadonlyArray<PortActivity>;
  readonly hydration?: HydrationActivity;
  readonly portCalls?: PortCallLog;
  readonly questions?: ReadonlyArray<AskedQuestionLike>;
}
export const mergeReading: (
  sampled: Diagnostics,
  supplied: DiagnosticsReading | undefined,
) => Diagnostics;
export const useDiagnostics: (options?: DiagnosticsOptions) => DiagnosticsSnapshot;
// <QadiDevtools diagnostics={{ layer, collector, intervalMillis }} questions={atoms.asked} />
// a reading taken elsewhere is the model's `reading` input; the island's is the one its `url` polls
```

> Superseded 2026-12-15 (CCR-QD-618): the listing's last line read
> `// <QadiDevtools reading={{ wiring, activity, hydration, portCalls, questions }} />`. `MountDevtoolsOptions`
> (`packages/devtools-ui/src/Options.ts`) has no `reading`: the mount polls `<url>/__diagnostics` and hands that reading to
> the model's `DockModelInputs.reading`.

The Services and React panels read four things that are pulled rather than
pushed: the wiring report, port activity, hydration counts and the port-call
collector's snapshot. Keeping them current used to be a loop each host wrote —
a timer, an `Effect.runSync` and a layer provided by hand — and the one host
that wrote it did so twice and read a throwaway cache. It is written once, in
the headless model.

The dock's model runs the poll in its own scope, as one of its stores
([BEH-QD-506](#beh-qd-506-the-diagnostics-poll-is-the-dock-models-seventh-store-with-a-closed-status)),
and `useDiagnostics` is an adapter over the same feed for a host that wants the reading
without the dock. It returns `{ status, reading }`: the poll's closed status beside the
latest reading, so a host can tell a reading that is current from one a stopped sampler
left behind ([BEH-QD-510](#beh-qd-510-the-public-hooks-are-adapters-over-scoped-feeds-read-through-one-store-snapshot-hook)).

```
REQUIREMENT: Sampling MUST be pull-based: a read on a schedule, never a write on
             an evaluation's hot path.
```

[BEH-QD-216](#beh-qd-216-port-activity-is-a-passive-process-wide-aggregate) and
[ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)
already say why. This behavior writes the pull once; it does not turn it into a
push.

```
REQUIREMENT: A layer handed over MUST be built once per run, and released when
             the run is interrupted.
```

Building it per sample rebuilt every port every tick, and could not run an
asynchronous layer. It is still *its own build*: a service that keeps state in
its constructor, such as `decisionCacheLayer`'s cache, is shared with the
application only when the host shares it by value, by handing the same context
to both as `Layer.succeedContext` — or, under a `QadiProvider`, by handing
`useDevtoolsFeed()`'s layer, which is the provider's own build
([BEH-QD-327](./09-react.md#beh-qd-327-a-devtools-feed-reads-the-providers-own-runtime)).

```
REQUIREMENT: A snapshot MUST keep its identity while it is structurally
             unchanged, and a field that did not change MUST keep its own
             reference.
```

`useSyncExternalStore` compares by identity and every read builds fresh objects,
so without this a dock re-renders on every tick whether or not anything moved.

```
REQUIREMENT: A layer that fails to build MUST be stated, and the other reads MUST
             keep sampling.
```

The wiring read is a closed `WiringRead`: `NotHanded`, `Failed` with the reason,
or `Read` with the report. A run that died on the failure would leave every
panel blank, which [BEH-QD-218](#beh-qd-218-every-screen-degrades-to-an-explanation)
forbids.

```
REQUIREMENT: A reading supplied explicitly to the dock model, as its `reading` input
             (in the island, the reading its `url` polls), MUST take precedence over a
             sampled one, field by field: a field the reading carries wins, a field it
             omits falls through to the sample, and an explicit empty list is a value.
```

> Superseded 2026-12-15 (CCR-QD-618): "A reading supplied explicitly to the dock, as its `reading` prop, MUST take precedence…".
> The island has no `reading` option; `packages/devtools-ui/src/Mount.ts` passes the polled reading as the model's
> `reading` input, and `mergeReading` is unchanged.

A supplied reading answers a different question: what another process, or a
fixture, reported. Sampling this process cannot supply it. It is one value, a
`DiagnosticsReading`, rather than five props that each restated the rule, and
the rule is written once, in the model's `mergeReading`, where it is tested
without React. Its fields are `Diagnostics`' own types, so a reading from
elsewhere can state a failed wiring read (`WiringRead.Failed`) as well as a
report, which the old `wiring` prop, typed as a bare `WiringReport`, could not.

```
REQUIREMENT: The dock MUST NOT show a host-counted mismatch total.
```

The count a host used to accumulate from `onHydrationMismatch` and pass as
`hydrationMismatches` is `hydration.mismatched`, which `@qadi/react` counts
whether or not a reporter is supplied
([ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)).
The prop and the panel branch that showed it only when `hydration` was absent are
removed; with nothing read, the panel says how to read it.

Gates are not sampled. The dock takes core's gate registry as its `gates` input and its model subscribes in its own
scope ([BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope),
[ADR-QD-080](../decisions/080-a-gate-registry-belongs-to-its-atom-set.md)).

> Superseded 2026-12-15 (CCR-QD-618): "They stay a prop the host feeds from its subscription to `@qadi/react`'s registry." Since
> ADR-QD-162 the host hands the registry once and the gates feed subscribes; since ADR-QD-239 the registry is core's.

```typescript
import * as Effect from "effect/Effect";
import { decisionCacheLayer } from "@qadi/core";
import { makeDiagnosticsFeed } from "@qadi/devtools";

export const sampleOnce = Effect.scoped(
  Effect.gen(function* () {
    const feed = yield* makeDiagnosticsFeed();
    feed.configure({ layer: decisionCacheLayer() });
    yield* Effect.yieldNow;
    return feed.getSnapshot().reading.wiring._tag;
  }),
);
```

## BEH-QD-337: What the explorer shows is a session the dock owns

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-394)

```ts
export const makeExplorerSession: (init?: ExplorerSessionInit) => ExplorerSession;
export const makeHeldChoiceStore: <A>(
  list: ReadonlyArray<A>,
  same: (a: A, b: A) => boolean,
) => HeldChoiceStore<A>;
```

> Package-private since [CCR-QD-394](../README.md#document-history): `makeExplorerSession` and `makeHeldChoiceStore`.
> The types `ExplorerSession` and `HeldChoiceStore` are exported from `@qadi/devtools`' root, because a dock model member
> names them (phase 121). Specified because the dock relies on them; a host reaches the behaviour through the dock.
>
> > Superseded 2026-12-15 (CCR-QD-618): "Package-private since CCR-QD-394: `ExplorerSession` and `HeldChoiceStore`." Both types
> > are in `packages/devtools/src/index.ts` (commit 994f43d24, every type a dock model member names is public); the two
> > constructors are not.

The explorer's chosen policy, draft, preview and JSON pane, and the role viewer's
chosen role, used to be component state: lost with the tab, and governed by event
handlers no model test could see.

```
REQUIREMENT: Leaving the Policies or Roles tab and returning MUST NOT change what
             it shows.
```

A screen is unmounted when its tab is left, so the dock owns the state, as it owns the
simulator's ([INV-QD-107](../invariants.md)). The chosen policy, a pasted or
simplified draft, the Tree or JSON view, an unloaded edit and the chosen role are kept;
a decision that arrives during the visit does not move them.

```
REQUIREMENT: A preview MUST be of the policy shown, and `apply` MUST apply exactly the
             tree that was previewed.
```

A preview is a flag, never a stored policy: the tree previewed is always `simplify`
of the policy on screen, and every change of the shown policy (a choice, a load, an
apply) ends it. A preview of some other policy is unrepresentable.

```
REQUIREMENT: Everything the JSON pane shows MUST describe the text in it.
```

An unloaded edit belongs to the policy shown and survives a Tree/JSON switch and a
reorder of the rail; it is dropped when the shown policy changes. A refusal belongs to
the text it refused: it leaves when the text changes or the shown policy does. Loading
text equal to the policy already shown makes no draft.

```
REQUIREMENT: A paste MUST decode through `fromJson`, in the model.
```

The refusal sentence (path-relative issues, the decode-limit sentence, and a stated
refusal for a defect inside the decoder rather than a throw from a click handler) is
the model's, so it is under the model's coverage bar and the mutation gate.

## BEH-QD-389: The dock's choices are a session

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-405)

```ts
export type TabId =
  | "log" | "inspector" | "changes" | "policies" | "roles" | "services"
  | "simulator" | "pins" | "access" | "sandbox" | "questions";
export const makeDockSession: (init: DockSessionInit) => DockSession;
export interface DockSessionInit {
  readonly timeline: Timeline;
  readonly paired: ReadonlyArray<PairedEntry>;
  readonly simulation: { readonly replay: (entry: TimelineEntry) => void };
}
export interface DockSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => DockSnapshot;
  readonly setTimeline: (timeline: Timeline, paired: ReadonlyArray<PairedEntry>) => void;
  readonly setTab: (tab: TabId) => void;
  readonly setFilters: (filters: Filters) => void;
  readonly select: (key: string) => void;
  readonly replay: (entry: TimelineEntry) => void;
}
```

> Package-private since [CCR-QD-405](../README.md#document-history): `makeDockSession`, and the hook that owned the
> session, now owned by the dock model ([BEH-QD-465](#beh-qd-465-the-dock-is-one-model)). The types `DockSession`,
> `DockSnapshot` and `TabId` are exported from `@qadi/devtools`' root, because the dock model's `dock` member names them.
> Specified because the dock relies on them.

> Superseded 2026-12-15 (CCR-QD-618): the listing's `TabId` held seven tabs, `DockSessionInit` had no `paired`, `setTimeline` took
> the timeline alone, and the note read "Package-private since CCR-QD-405: `DockSession`, and the hook that owned it".
> `packages/devtools/src/model/DockSession.ts` holds eleven tabs (`changes`, `pins`, `access`, `sandbox` added by
> BEH-QD-988 and ADR-QD-247/248) and the paired rows; `packages/devtools/src/index.ts` exports the three types.

The dock's tab, the log's filters and the selected row used to be `useState`s, and the
rows, counts and selection memos over them: rules a reviewer acts on, reachable only
by rendering the whole dock. They are `DockSession` now, which the dock owns and is a
view of, as it is of the explorer's and the simulator's sessions.

```
REQUIREMENT: Rows MUST be paired against the whole timeline and filtered afterwards.
```

A row never looks unpaired because its partner sat in an environment the reader
filtered away: the `Client` half of a Server/Client pair, filtered to `Client`, keeps
its partner.

```
REQUIREMENT: The counts and the environments MUST be of the whole timeline, never
             of the rows shown.
```

A header cannot read "0 errors" because someone typed in the search box.

```
REQUIREMENT: `select` MUST hold the row's key and open the inspector, and a
             selection MUST survive a filter that hides its row.
```

A key the timeline later drops reads as evicted, not as nothing selected.

```
REQUIREMENT: `replay` MUST open the simulator and command the simulation to
             re-seed from the entry on every call.
```

Replaying is an act, not a consequence of state
([BEH-QD-390](./29-devtools-simulator.md#beh-qd-390-replay-is-an-act)). The session
reaches the simulation through the `{ replay }` it was built with and imports neither
React nor `SimulationSession`. Replaying leaves the selection alone.

```
REQUIREMENT: A command that changes nothing MUST notify no one.
```

The same tab, filters equal field by field, the same key while already on the
inspector, the same timeline object, and a replay while already on the simulator
each publish nothing (the replay still reaches the simulation). The tab survives
leaving a screen and coming back, and a new timeline keeps the filters
([INV-QD-107](../invariants.md)).

Pinned by `DockSession.test.ts`, headlessly, and through the dock by
`packages/devtools-ui/test/ported/Dock.test.ts` and `packages/devtools-ui/test/ported/DockScreens.test.ts`.

## BEH-QD-465: The dock is one model

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-416, CCR-QD-425, CCR-QD-427) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The inputs are nine, not eight: `questionsIntervalMillis` is the questions' own cadence
> ([BEH-QD-850](#beh-qd-850-the-questions-have-their-own-cadence)), so `DevtoolsDockProps` has eleven props, and the note
> below names the count as it was.
>
> **Restated 2026-11-24 (CCR-QD-471).** `makeDockModel()` takes no argument and `configure` is the only way inputs arrive
> ([BEH-QD-731](#beh-qd-731-the-feeds-and-the-dock-model-are-built-with-no-inputs)). One rule decides whether an input moved, so
> a `configure` in which no input moved publishes nothing and reads no registry, thunk or source
> ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)), and the eight inputs are `DockModelInputs`,
> stated once and mapped onto the three feeds in one place
> ([BEH-QD-735](#beh-qd-735-the-docks-inputs-are-stated-once-and-a-reader-subscribed-before-the-first-configure-hears-that-configure)).
> Restated by ADR-QD-192 (CCR-QD-471).
>
> **Restated 2026-11-24 (ARCH-128, CCR-QD-473).** `configure` runs seven steps through `callAll`, every one on every call and
> each a no-op through its target's own guard when its input did not move, so the dock compares nothing itself and a
> throwing listener on any store skips none of them
> ([BEH-QD-741](#beh-qd-741-a-dock-configure-applies-every-input-whatever-a-listener-throws)). The sightings rail is a
> derived store the explorer and the simulation listen to, computed once per change
> ([BEH-QD-743](#beh-qd-743-the-sightings-rail-is-a-derived-store-so-a-record-moves-its-readers-whatever-a-listener-throws)).
>
> **Amended 2026-11-24 (ARCH-125, CCR-QD-470).** `configure` compares a capacity by the bound it means, reads an omitted one
> as `DEFAULT_TIMELINE_CAPACITY`, and applies a capacity whole or not at all: one the timeline refuses throws before the dock
> moves, and a timeline listener's throw is rethrown once every other input is applied
> ([BEH-QD-728](#beh-qd-728-a-capacity-the-timeline-refuses-changes-nothing-in-configure)).
>
> **Amended 2026-11-22 (ARCH-119, CCR-QD-464).** The model's stores are listed once, in
> [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once); the counts and ordinals in the notes below are kept as
> written. `questions` and `services` are typed `ReadableStore`, and they and the shown reading are derived stores
> ([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)).
>
> **Amended 2026-11-19 (ARCH-107, CCR-QD-451).** `DockModelInputs.diagnostics` is `DiagnosticsOptions`, the one option shape
> ([BEH-QD-639](#beh-qd-639-one-option-shape-configures-the-poll)); `DiagnosticsDockOptions` is gone. The model's three feeds
> are the root's headless interface ([BEH-QD-636](#beh-qd-636-the-timeline-feed-is-the-roots-timeline-interface)).
>
> **Amended 2026-11-12 (CCR-QD-427).** The timeline's status is the dock model's eighth readout,
> `timelineStatus`, with its restart ([BEH-QD-519](#beh-qd-519-a-defect-stops-the-timeline-visibly-and-a-restart-resumes-it)).
>
> **Amended 2026-11-16 (CCR-QD-440).** The gate registry is the model's eighth store, `questions`: the polled questions
> joined to the registry's guards at one moment
> ([BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)), over a registry
> the model subscribes to in its own scope
> ([BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope)). The count is the one
> [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) states: seven
> stores before (the timeline, the dock session, the explorer, the role choice, the simulation, the diagnostics and the
> timeline status), `questions` the eighth, and `sightings` a thunk the model reads and not a store. The earlier ordinals
> in this section counted the policy rail among the stores, so they called the diagnostics the seventh and the timeline
> status the eighth readout; they are kept as written.
>
> **Amended 2026-11-18 (CCR-QD-446).** The Services tab's port cards are the model's ninth store, `services`: the wiring read, the
> activity and the call log joined to one `ServicesView` at one moment
> ([BEH-QD-615](#beh-qd-615-the-services-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)). Counting as the note above does, the eight stores before it and `services` the ninth.
> `DockModel` below lists it after `questions`.
>
> **Amended 2026-11-18 (CCR-QD-447).** The model composes three feeds, not two: the timeline's, the diagnostics poll's and the
> gates feed, which owns the registry watch and the questions input
> ([BEH-QD-616](#beh-qd-616-one-feed-owns-the-gate-watch-and-the-questions-input)). `questions` is a dock input beside `gates`,
> listed below between `ports` and `reading`.

```ts
export interface DockModelInputs {
  readonly capacity?: number | undefined;
  readonly catalogue?: Catalogue | undefined;
  readonly diagnostics?: DiagnosticsOptions | undefined;
  readonly gates?: GateRegistry | undefined;
  readonly questions?: (() => ReadonlyArray<AskedQuestionLike>) | undefined;
  readonly questionsIntervalMillis?: number | undefined;
  readonly reading?: DiagnosticsReading | undefined;
  readonly ports?: EvaluationPortsLayer | undefined;
  readonly source?: Source | undefined;
  readonly grants?: Grants | undefined;
  readonly subjects?: SubjectDirectory | undefined;
  readonly commands?: (() => CommandIndex) | undefined;
}
export interface DockModel {
  // the stores BEH-QD-700 lists, twenty-six, and:
  readonly declared: () => Catalogue["policies"];
  readonly sightings: () => ReadonlyArray<PolicySighting>;
  readonly configure: (inputs: DockModelInputs) => void;
}
export const makeDockModel: (options?: DockModelOptions) => Effect.Effect<DockModel, never, Scope.Scope>;
```

> Superseded 2026-12-15 (CCR-QD-619): the listing's comment counted twenty-five stores and named `sightings` alone beside
> them. `DockModel` (`packages/devtools/src/model/DockModel.ts`) has twenty-six stores, `commands` the last (BEH-QD-1075),
> and the `declared` thunk.

> Public since phase 121 (`makeDockModel`, `DockModel`, `DockModelInputs`, `DockModelOptions` in `@qadi/devtools`' root):
> a host builds, configures and reads a model through the root alone, and the island builds one in its mount's scope.

> Superseded 2026-12-15 (CCR-QD-618): the listing held eight inputs (no `questionsIntervalMillis`, `grants`, `subjects` or
> `commands`), eleven `DockModel` members and `makeDockModel: () => …`, and the note read "Package-private (ADR-QD-099), like
> `DockSession`: a host reaches the behaviour through `DevtoolsDock`." `packages/devtools/src/model/DockModel.ts` holds the
> twelve inputs and the `DockModelOptions` argument (`nextFrame`, `pinStorage`), and commit 9601a7045 exported the model
> from the root.

The dock built the timeline, the policy rail, the explorer, the role choice, the
simulation and its own session in React and joined them with layout effects, so the
rules between them were reachable only by rendering. `makeDockModel` owns them, and
the island is a view of it: `mountDevtools` builds it in a scope the mount owns
(BEH-QD-933). The diagnostics poll and the reading the Services and React screens
show are the model's seventh store, beside the timeline, the dock session, the
explorer, the role choice and the simulation
([BEH-QD-506](#beh-qd-506-the-diagnostics-poll-is-the-dock-models-seventh-store-with-a-closed-status)).
The status of the timeline's own read, and the command that reads it again, are its eighth
readout, `timelineStatus`, taken from the timeline feed the model already owns
([BEH-QD-519](#beh-qd-519-a-defect-stops-the-timeline-visibly-and-a-restart-resumes-it)).

```
REQUIREMENT: Every screen's store MUST be the model's, and it MUST outlive its tab.
```

Leaving a screen and coming back finds the explorer's choice, the role choice, the
simulation's form and the dock's tab where they were left.

```
REQUIREMENT: Each shown timeline, and each catalogue, MUST reach the dock session and
             both rails before any reader sees it.
```

`catalogueOf` is computed once per change, by the sightings rail, and the explorer and the simulation are its two
listeners, so no two screens
read different timelines ([INV-QD-296](../invariants.md)). A pause toggle moves the
reading but not the shown timeline, and so reaches the host and not the rail.

```
REQUIREMENT: `configure` MUST act on an input only when its identity changed, and on a capacity
             only when the bound it means changed; a step whose input did not move MUST change
             nothing and notify no store.
```

An unchanged prop resets nothing: not a capture, not a half-filled form, not a held
choice. An omitted input reads as `undefined` and an omitted capacity as
`DEFAULT_TIMELINE_CAPACITY`. A `configure` in which no input moved publishes nothing and reads no registry, thunk or
source ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)).

```
REQUIREMENT: The dock model MUST own the diagnostics feed and the merged reading as
             its seventh store, and the island MUST NOT sample or merge.
```

The dock renders `model.diagnostics`, whose snapshot is already the merge of the polled
reading and the one a host supplied, so no render computes it.

```
REQUIREMENT: The dock model MUST expose the timeline's status and its restart as its
             eighth readout, `timelineStatus`, read from the timeline feed and not merged
             (BEH-QD-519).
```

Unlike the diagnostics, there is nothing to merge: a timeline has no second source of its
status, so the readout is the feed's own, and a hide and a show of the dock rebuilds it at
`Reading`.

```
REQUIREMENT: A tab change MUST change no other store.
```

```
REQUIREMENT: A capacity change MUST empty the timeline and keep every choice.
```

A different bound is a different buffer, not a different review session: the timeline
store the host holds is the same object, and the explorer's, the roles' and the
simulation's choices stay held.

```
REQUIREMENT: The model MUST read its source in its own scope, and a new source MUST
             supersede the previous read.
```

A source that goes away is replaced by an empty one.

```
REQUIREMENT: Closing the model's scope MUST interrupt the source read and a simulation
             run in flight.
```

The model has no `dispose` and no `read` command; the scope is the lifetime
(ADR-QD-137).

Pinned by `DockModel.test.ts`, headlessly (M1 to M17 and the property P1, and M55 and M56 for a capacity the
timeline refuses or a listener interrupts, [BEH-QD-728](#beh-qd-728-a-capacity-the-timeline-refuses-changes-nothing-in-configure)), and through
the dock by `packages/devtools-ui/test/ported/Dock.test.ts`, which keeps the layout and the wiring only, with
M18 to M28 for the seventh store and M29 and M30 for the eighth. A hide and a show of the dock in a React `Activity`
rebuilds the model, so a paused dock returns to live, the backlog is read again and the
diagnostics start at `Starting` with no reading; this is accepted
(ADR-QD-047, CCR-QD-416, CCR-QD-425, CCR-QD-427).

## BEH-QD-700: The dock model's stores are listed once

> **Decision:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-390](../invariants.md#inv-qd-390-the-dock-models-computed-stores-are-derived-stores-and-their-count-is-stated-once)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** `questions` is the gates feed's snapshot joined to the guards asking each question, and no poll status is read for it;
> the count and the names are unchanged ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).
>
> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-547).** The model has fifteen stores: `connection`, what the source is doing
> ([BEH-QD-946](./36-devtools-island.md#beh-qd-946-the-dock-model-states-what-its-source-is-doing)), and `explanation`, why
> the dock shows what it shows ([BEH-QD-947](./36-devtools-island.md#beh-qd-947-a-dock-with-nothing-to-show-explains-why-in-one-ranked-sentence-with-its-fix)),
> join the thirteen below. `connection` is passed through from the timeline feed, as `timelineStatus` and `drops` are, and
> `explanation` is a derived store. The requirement and the paragraph under it are the thirteen of ADR-QD-241 and are read with this
> note.
>
> **Amended 2026-12-05 (ADR-QD-241, CCR-QD-539).** The model has thirteen stores: `drops`, the timeline read's ledger of what it lost by stage
> ([BEH-QD-927](./27-devtools-timeline.md#beh-qd-927-every-lost-record-is-counted-by-the-stage-that-lost-it)), and `bounds`, what each
> store keeps and how full it is ([BEH-QD-926](#beh-qd-926-every-store-of-the-model-states-its-bound-and-a-store-without-a-row-does-not-compile)),
> join the eleven below. `drops` is passed through from the timeline feed, as `timelineStatus` is, and `bounds` is a derived store.

```
REQUIREMENT: The dock model's stores MUST be exactly the members of `DockModel` that have
             `subscribe` and `getSnapshot`: `timeline`, `dock`, `explorer`, `roles`,
             `simulation`, `diagnostics`, `timelineStatus`, `drops`, `connection`, `explanation`,
             `bounds`, `questions`, `services`, `hydration`, `grants`, `whyNot`, `pins`,
             `policyDiff`, `impactReplay`, `coverage`, `matrix`, `whoCan`, `faults`, `sandboxLane`, `lens`
             and `commands`; `sightings` and `declared` are thunks and not stores.
```

> Superseded 2026-12-15 (CCR-QD-619): the requirement named twenty-five stores and `sightings` alone as a thunk.
> `commands`, the host's command index as a `ReadableStore<CommandIndex | undefined>` (BEH-QD-1075, commit b25e3f973), is
> the twenty-sixth store, which `packages/devtools/test/model/DockModel.test.ts` lists, and `declared` is a second thunk
> (`packages/devtools/src/model/DockModel.ts`).

> Superseded 2026-12-15 (CCR-QD-618): the requirement named seventeen stores, one of them `remediesGrant`. The model's
> one grants store is `grants` (`ReadableStore<Grants>`, one `Grant` per capability) since commit 444e6e454, and the
> list held by `packages/devtools/test/model/DockModel.test.ts` is the twenty-five above.

This section is the one place the model's stores are named and counted, twenty-six of them (twenty-five until [BEH-QD-1075](./41-devtools-beyond-the-browser.md#beh-qd-1075-the-model-holds-the-newest-five-hundred-commands-of-a-hosts-index-reports-the-bound-and-is-the-same-model-without-one) added `commands`, twenty-four until ADR-QD-248 added `sandboxLane`, twenty-three until it added `faults`, twenty-two until it added `whoCan`, twenty-one until it added `matrix`, seventeen until ADR-QD-247 added `pins`, `policyDiff`, `coverage` and `impactReplay`, sixteen until ADR-QD-246 added `whyNot`, fifteen until it added `remediesGrant`, thirteen until ADR-QD-242 added `connection` and `explanation`, and eleven until ADR-QD-241 added `drops` and `bounds`), in no particular order. A test of
a built model compares the names of the members that have `subscribe` and `getSnapshot` with a list, as a set, and fails
when one is added or removed; the list there and the list here are kept equal by review, not by a gate. `timeline`,
`dock`, `explorer`, `roles` and `simulation` are the timeline, the dock session, the explorer, the role choice and the
simulation; `diagnostics` is the poll's status with the sampled reading and a supplied one laid over it;
`timelineStatus` is whether the timeline's read is running or stopped, with the one command that reads it again; `connection` is the source's state as a closed `ConnectionView` and `explanation` is one ranked `DockExplanation`;
`questions` is the gates feed's snapshot joined to the guards asking each question
([BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)); `services` is
the Services tab's port cards
([BEH-QD-615](#beh-qd-615-the-services-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)); `lens` is the
highlight lens's session, built with no input ([BEH-QD-736](#beh-qd-736-the-lens-is-a-headless-session-and-a-no-op-publishes-nothing)); `hydration` is the
questions tab's hydration block as a view of the shown reading
([BEH-QD-763](#beh-qd-763-the-hydration-store-is-one-moment-keyed-on-the-counts-and-the-unsampled-flag-by-identity)); `grants` is the closed `Grants` the model was handed, one `Grant` per capability (`remedies`, `whoCan`, `whyNot`), each
`NotGranted` until a `configure` says `Granted` (ADR-QD-246, ADR-QD-248), and with `remedies` `NotGranted` the Simulator's sweep
derives no remedy; `whyNot` is the why-not session of the selected denial (BEH-QD-974, BEH-QD-978): `NoDenial`, `Ready` or `Running`, with `evaluateAll`, `verifyRemedies` and `stop`, built over the dock's selection, the simulation session and the grant store, and interrupting its run when the selection changes. `pins` is the pin session: the pins, each with one closed badge (BEH-QD-996); `policyDiff` is the Policies tab's diff session (BEH-QD-1009); `impactReplay` is the replay session (BEH-QD-1014); `coverage` is the session coverage and its choice of source (BEH-QD-1015) ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). `diagnostics`, `questions`, `services` and
`hydration` are derived stores
([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)), as is the sightings rail, which the
model keeps and does not expose; `lens` is not one, because nothing computes it: a `configure` publishes nothing on it.

> Superseded 2026-12-15 (CCR-QD-619): "…named and counted, twenty-five of them…". `commands` is the twenty-sixth store
> (`packages/devtools/src/model/DockModel.ts`, commit b25e3f973).

> Superseded 2026-12-15 (CCR-QD-618): "`remediesGrant` is the closed `RemediesGrant` the model was handed, `NotGranted` until a
> `configure` says `Granted` (ADR-QD-246), and with it `NotGranted` the Simulator's sweep derives no remedy". Commit
> 444e6e454 replaced it with one `grants` store (`packages/devtools/src/model/Grants.ts`); the count's history above keeps
> the name the store had when ADR-QD-246 added it.

> **Noted 2026-11-22 (CCR-QD-464).** Earlier records counted the policy rail among the stores. They call the diagnostics
> the seventh store, the timeline status the eighth readout, `questions` the eighth store and `services` the ninth; those
> ordinals stay as written where they appear, and none of them is this list.
>
> **Restated 2026-11-25 (CCR-QD-477).** The model has eleven stores: `hydration` is the eleventh, built after `services`.

Pinned by `packages/devtools/test/model/DockModel.test.ts`, which compares the names of the members of a built model that
have `subscribe` and `getSnapshot` with a list, whatever their order, and fails when one is added or removed ("a built
model's members with subscribe and getSnapshot are exactly this list"; "a bare model holds the lens idle, with nothing
drawn and nothing picked"), and `packages/devtools/test/model/ConfigureRule.test.ts` sweeps the eleven stores of its own list (the lens among them), so a
`configure` that moves nothing, or moves an input, never makes the lens publish (CR16 to CR20, CR22). Specified in
ADR-QD-185 (CCR-QD-464), ADR-QD-193 (CCR-QD-472) and ADR-QD-198 (CCR-QD-477).

## BEH-QD-466: A choice from a list has one shape

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-416)

```ts
export type HeldChoice<A> =
  | { readonly _tag: "Empty" }
  | { readonly _tag: "Listed"; readonly value: A; readonly index: number }
  | { readonly _tag: "Evicted"; readonly value: A };
export const heldValue: <A>(choice: HeldChoice<A>) => A | undefined;
export const heldIndex: <A>(choice: HeldChoice<A>) => number | undefined;
```

A choice from a list is held by value, and where it is, against the list as it is now,
is one of three arms. The simulation session, the explorer session and the role
viewer's store each re-implemented that and each mapped it into a local union; they now
embed one cell (`makeHeldChoice`), or use the store around it
(`makeHeldChoiceStore`), and their own types carry its arms: `PolicyChoice` adds
`Seeded`, `ExplorerShown` adds `Draft`.

```
REQUIREMENT: A held choice MUST read `Empty` when nothing is held and the list is
             empty, `Listed` with its current index when the list holds it, and
             `Evicted` when it does not.
```

A choice that leaves the list stays chosen; it is neither dropped nor replaced by a
neighbour ([INV-QD-107](../invariants.md)). A listed choice resolves to the list's own
element, the newest object, so a label or a tally read from it is current.

```
REQUIREMENT: Nothing held MUST read as the head, and a caller that wants the default not
             to follow the head MUST pin it.
```

```
REQUIREMENT: A listed choice's `index` MUST be a reading of the list as it is now, never
             an input.
```

`heldValue` and `heldIndex` are the two readers; a view that wants the value or the
position does not match on the arm to get them.

Pinned by `HeldChoice.test.ts`, `SimulationSession.test.ts` and `ExplorerSession.test.ts`.

> **Amended 2026-11-23 (ADR-QD-187, CCR-QD-466).** The simulation session no longer embeds a
> `makeHeldChoice` cell: it holds one `SeededChoice` (`SeededChoice.ts`), a pure value built on
> `resolveHeld`, `pinHead` and `heldValue`, with `makeHeldChoice` and its store kept for the explorer
> session and the role viewer. `PolicyChoice`, declared in `SeededChoice.ts`, still carries the three
> arms of `HeldChoice<PolicySighting>` and adds `Seeded`; `ExplorerShown` is unchanged. The simulation
> half of the pinning moved from `SimulationSession.test.ts` to `SeededChoice.test.ts` and
> `SeededChoice.tst.ts`. See [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md).

## BEH-QD-399: The role tree is the role walk

> **Decision:** [ADR-QD-128](../decisions/128-one-walk-of-the-role-graph.md) ·
> **Behaviour:** [BEH-QD-400](./25-inspection.md#beh-qd-400-the-role-walk-visits-each-reachable-role-once)

```ts
interface RoleRow {
  readonly name: string;
  readonly index: number;
  readonly depth: number;
  readonly own: ReadonlyArray<PermissionKey>;
  readonly repeated: boolean;
  readonly first: number | undefined;
}
```

> Package-private: `RoleRow` (`packages/devtools/src/model/RoleTree.ts`). `roleSummary`, which returns the rows, is
> exported from `@qadi/devtools`' root, because the island's role viewer reads it. Specified because the role viewer
> relies on them.
>
> > Superseded 2026-12-15 (CCR-QD-618): "Package-private: `RoleRow` and `roleSummary`". `packages/devtools/src/index.ts` exports
> > `roleSummary` (commit 08b26f5d6, the model names the island reads are public).

The role viewer drew its tree from a copy of the role walk of its own. That copy
keyed roles by name, recursed natively and re-walked every repeated subtree. It is
`roleWalk` now, read as flat rows: one row per step, in walk order.

```
REQUIREMENT: Rows MUST be keyed by the role's identity, through its walk step,
             never by its name. Two distinct roles that share a name MUST be
             two rows, neither marked repeated.
```

```
REQUIREMENT: A 20,000-deep chain MUST be modelled and rendered without a stack
             overflow.
```

Rows are siblings indented by `depth`, never nested elements, so neither the
model nor the render recurses.

```
REQUIREMENT: A role reached a second time MUST be one leaf row, marked repeated,
             whose `first` (rendered as `data-first`) is the `index` of its first
             occurrence. Its subtree MUST NOT be drawn again.
```

So the row count is the number of reachable roles plus the number of revisits:
linear in the graph, where re-walking drew about 2^k rows for k stacked diamonds.

Pinned by `packages/devtools/test/model/RoleTree.test.ts` (same-named pair, 10,000-
and 20,000-deep chains, stacked diamonds) and through the viewer by
`packages/devtools-ui/test/ported/RoleViewer.test.ts` (a 20,000-deep chain renders;
rows are siblings; the diamond's repeated row points at its first occurrence).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/RoleViewer.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-429: Every panel shows a verdict through one treatment

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)

```ts
type DisplayState =
  | "Allow" | "Deny" | "Error" | "Unknown"
  | "Pending" | "Rechecking" | "NotReached" | "Unrecognised";
const treatmentOf: (state: DisplayState) => Treatment;
```

> `DisplayState` (`model/Verdict.ts`) and `displayOfGateState` (`model/Gates.ts`) are exported from `@qadi/devtools`' root;
> `treatmentOf` is package-private, in `@qadi/devtools-ui`'s `src/state/VerdictTreatment.ts`, and names a tone the
> stylesheet draws. Specified because every panel relies on them.
>
> > Superseded 2026-12-15 (CCR-QD-618): "Package-private: `DisplayState` (`model/Verdict.ts`), `displayOfGateState`
> > (`model/Gates.ts`) and `treatmentOf` (`react/VerdictTreatment.ts`)." Commit 08b26f5d6 exported the first two, and the
> > treatment moved to the island with the dock.

The verdict badge, a live guard's state in the questions panel and a policy
node's mark in the tree each chose their own colours. The questions panel coloured
a denied guard and a failed one alike, and the tree drew a denied node in the
amber the dock reserves for errors.

```
REQUIREMENT: Every displayable state MUST have exactly one treatment, read from
             `VerdictTreatment.ts`, and every panel MUST take its verdict colour,
             weight and label from it.
```

A verdict, a guard's render state and a node's status each map into the closed
`DisplayState` through one total table, so a state added to any of them is a
compile error at its table rather than a guard drawn like some other one.

```
REQUIREMENT: Deny and Error MUST differ in ink, background, border and label.
```

A denial is solid red and heavier as text; a failure is outlined amber. The
difference is in treatment and not only in hue, so it survives a reader who
cannot tell the two colours apart (INV-QD-006). Pending and Rechecking share one
muted treatment by choice and differ by their word: neither is an answer.

```
REQUIREMENT: A guard state this build does not know MUST be shown as itself,
             muted, never coloured as though it were an answer.
```

Pinned by `packages/devtools-ui/test/state/VerdictTreatment.test.ts` (every state
has a label and a tone; a denial is never shown like a failure in any channel, the word, the tone or what the
stylesheet draws), `packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts`
("SHOWS A DENIAL AND A FAILURE DIFFERENTLY (INV-QD-006)") and
`packages/devtools/test/model/Gates.test.ts` (`displayOfGateState`, and an
unknown or inherited-name state read as `Unrecognised`).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/VerdictTreatment.test.tsx` (every state has a treatment; Deny
> and Error differ in every channel; the badge, the questions panel and the tree read it),
> `packages/devtools/test/react/QuestionsPanel.gates.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242) (the DOM cases in commit cc017beb5).

## BEH-QD-430: A record's outcome and obligation are read once

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariants:** [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial),
> [INV-QD-004](../invariants.md#inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top)

```ts
type RecordOutcome =
  | { _tag: "Failed"; error: EvaluationError; obligation: ObligationState }
  | { _tag: "Withheld"; kept: WithheldKept; obligation: ObligationState }
  | { _tag: "Denied"; tree: InspectNode; obligation: ObligationState }
  | { _tag: "Allowed"; tree: InspectNode; fields: Allow["visibleFields"];
      duties: ReadonlyArray<Obligation>; obligation: ObligationState };
type ObligationState =
  | { _tag: "NoneOwed" } | { _tag: "Unreported" }
  | { _tag: "Reported"; outcome: ObligationOutcome };
const readOutcome: (
  policy: Policy,
  outcome: DecisionRecordOutcome,
  reported: ObligationRecord | undefined,
) => RecordOutcome;
```

> `readOutcome`, `RecordOutcome` and `ObligationState` (`packages/devtools/src/model/Inspect.ts`) are exported from
> `@qadi/devtools`' root, because the island's Inspector and Simulator read them. A record a sink withheld reads
> `Withheld`, with what the redaction kept and no tree.

> Superseded 2026-12-15 (CCR-QD-618): the listing had no `Withheld` arm and took an `EvaluationOutcome`, and the note read
> "Package-private: `readOutcome`, `RecordOutcome` and `ObligationState`". Commit 53bf2e78b added the withheld record's arm
> (every devtools reader handles a withheld record) and commit 08b26f5d6 exported the three names.

The Inspector and the Simulator each re-derived a decision's tree, fields, duties
and obligation state from its outcome, through their own helpers and a nested
ternary: two readings of one record, and two places that could disagree.

```
REQUIREMENT: The Inspector and the Simulator MUST read a decision's outcome and
             obligation state only through `readOutcome`, and render from what
             it returns.
```

A failure carries no tree, because an empty one would read as allowed
(INV-QD-006). An allow's `fields` of `undefined` means every field (INV-QD-004).
A report wins over the duty count: an obligation outcome that arrived is shown on
any row, whatever the decision listed. The Simulator passes no report, because a
simulation discharges nothing.

Pinned by `packages/devtools/test/model/Inspect.test.ts` ("readOutcome") and,
through the screen, by `packages/devtools-ui/test/ported/Inspector.test.ts`, whose
characterisation pins were written before the change and hold unchanged after it.

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/Inspector.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-506: The diagnostics poll is the dock model's seventh store, with a closed status

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-425) ·
> **Invariant:** [INV-QD-314](../invariants.md#inv-qd-314-the-merged-diagnostics-reading-is-the-models-computed-when-an-input-changes-and-keeps-its-identity)
>
> **Amended 2026-11-18 (CCR-QD-447).** `questions` is no longer a diagnostics option, so it is no longer a reason to restart the
> run: the questions are read by the gates feed ([BEH-QD-617](#beh-qd-617-the-questions-are-a-dock-input-read-on-their-own-cadence)).

```ts
export type DiagnosticsStatus = Data.TaggedEnum<{
  Off: {};
  Starting: {};
  Live: {};
  Stopped: { readonly reason: string; readonly sampled: boolean };
}>;
export interface DiagnosticsSnapshot {
  readonly status: DiagnosticsStatus;
  readonly reading: Diagnostics;
}
export interface DiagnosticsReadout {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => DiagnosticsSnapshot;
  readonly restart: () => void;
}
```

> **Amended 2026-11-19 (ARCH-107, CCR-QD-451).** `DiagnosticsStatus`, `DiagnosticsSnapshot`, `DiagnosticsReadout`,
> `DiagnosticsFeed` and `makeDiagnosticsFeed` are public, exported from the root, and the React entry re-exports the status
> and the snapshot; `DiagnosticsDockOptions` is `DiagnosticsOptions`. A headless shell builds the same feed the dock model
> builds ([BEH-QD-637](#beh-qd-637-the-diagnostics-feed-is-the-roots-poll-and-its-stop-is-stated), ADR-QD-173); the idle
> readouts stay package-private.

The dock forked its poll from a React effect and merged the supplied reading in a memo.
The poll is now a feed the dock model builds in its own scope, and the reading the
screens show is the model's seventh store.

```
REQUIREMENT: The poll MUST run as one fiber in its owner's scope, forked while the owner
             is built, so building the owner never waits on the application's layer.
```

Until the first sample lands the status is `Starting`.

```
REQUIREMENT: A run MUST restart only when `layer`, `collector` or `intervalMillis`
             changes identity, or when the options go from absent to handed or back.
             A change to the supplied reading alone MUST NOT restart it.
```

An options object equal field by field to the previous one restarts nothing, so an
inline literal does not tear the layer down on every render. Absent options end the run
and read `Off` with no reading.

```
REQUIREMENT: The snapshot the screens read MUST be the merge of the feed's reading and
             the supplied one, recomputed when the feed publishes or the supplied reading
             changes, and never in `getSnapshot`. With nothing supplied it MUST be the
             feed's own snapshot.
```

A supplied field wins field by field (BEH-QD-323). Returning the feed's snapshot itself
when nothing is supplied means a dock with no `reading` re-renders exactly when the poll
publishes.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.test.ts` under `TestClock` (F1 to
F27), `packages/devtools/test/model/DockModel.test.ts` (M18 to M28), and through the dock
by `packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts`. Specified in
ADR-QD-047 (CCR-QD-425).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/DiagnosticsScreens.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-507: A defect stops the poll visibly, and a restart resumes it

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-425) ·
> **Invariant:** [INV-QD-313](../invariants.md#inv-qd-313-a-poll-defect-is-stated-an-interruption-from-outside-never-is-and-a-replaced-run-never-writes)
>
> **Amended 2026-11-18 (CCR-QD-447).** A throwing `questions` input no longer reaches the poll: it is stated in the questions
> panel and the poll keeps running ([BEH-QD-618](#beh-qd-618-a-questions-input-that-throws-is-stated-and-the-poll-keeps-running)).
> The example below is now a collector whose snapshot throws.
>
> **Restated 2026-11-25 (CCR-QD-479).** The stop is stated by one rule, the stated run's
> ([BEH-QD-772](#beh-qd-772-a-runs-stop-is-stated-once-for-the-current-runs-own-failure-and-never-for-an-interruption-from-outside)): a current run whose own work ended on anything but success
> is stopped, so a poll that interrupts itself is a stop, and an interruption from outside never is.

A sample that dies (a collector whose snapshot throws, for one) ends the poll fiber, and a fiber
handle drops a dead fiber without a word. The panels used to freeze on the last reading
with nothing said.

```
REQUIREMENT: A run that ends on a defect MUST produce `Stopped { reason, sampled }`, keep
             the last accepted reading, and publish both in one snapshot.
```

`reason` is `causeMessage` of the cause (its `Cause.pretty` text whenever that renders,
`a value that could not be described` otherwise), kept verbatim and uncapped. It lives only in the
model's in-memory snapshot and is rendered as React text; it is never sent to a sink
record, a response, a log or a metric. `sampled` says whether the reading shown holds an
accepted sample.

```
REQUIREMENT: An interruption from outside MUST NOT produce `Stopped`: not a restart, not
             absent options, not the scope closing.
```

```
REQUIREMENT: A poll whose own work interrupts itself MUST produce `Stopped { reason, sampled }`,
             its reason naming the interruption.
```

A layer whose release dies while the scope closes ends the run on a defect, but the feed is
closed by then, so nothing is published: a closed feed never says `Stopped`.

```
REQUIREMENT: A run that has been replaced MUST NOT write: not a sample, not a stop.
```

A late exit from the run a restart replaced would otherwise stamp `Stopped` over the
fresh one and undo the restart.

```
REQUIREMENT: A layer that fails to build MUST stay a stated `WiringRead.Failed` inside a
             feed that is `Live`, and MUST NOT be a stop.
```

```
REQUIREMENT: A restart, by a changed field or by `restart()`, MUST pass through `Starting`
             and keep no stop from the run it replaces.
```

A restart while the feed is already `Starting` publishes nothing: `Starting` is one value, so
a repeat is the same state and no listener is told twice.

`restart()` with no options held does nothing, and so does `configure(undefined)` on a
feed that already holds none: it is not an `Off` over an `Off`.

```
REQUIREMENT: A closed feed MUST ignore `restart()` and `configure`, and publish nothing.
```

A command held across a rebuild (a stale `restart` captured before a hidden `Activity`
closed the scope) would otherwise publish `Starting` on a feed whose run is interrupted at
once, and nothing would ever follow it.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.test.ts` (F1 to F27),
`packages/devtools/test/model/DiagnosticsFeed.stop.test.ts` (DX1 to DX7: a collector that
interrupts itself is stopped, and every interruption from outside states nothing) and, through
the screens, by `packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts` (D4 to D11).
Specified in ADR-QD-047 (CCR-QD-425).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/DiagnosticsScreens.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-508: The diagnostics and the timeline live as long as their owner's scope

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-425) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md)

The dock model, `useDiagnostics` and `useTimeline` each build their feed in a scope their
component holds, so each lives exactly as long as that component's effects do.

```
REQUIREMENT: A hidden-then-shown dock or hook MUST start at `Starting` with `noDiagnostics`
             and a fresh, unpaused timeline.
```

A hidden React `Activity` runs the cleanup and keeps state, so the scope closes and the
next show builds a new one. The reading does not survive a hide, and the gap is stated by
`Starting` rather than bridged by a held reading, which would give the dock a second owner
of what the model owns.

```
REQUIREMENT: Absent diagnostics options MUST read `Off` with `noDiagnostics`.
```

```
REQUIREMENT: StrictMode's double mount MUST release the first build before the second runs.
```

```
REQUIREMENT: A change to the timeline's capacity MUST keep the store the host holds.
```

Pinned by `packages/devtools-ui/test/ported/Lifetimes.test.ts` (H1 to H3 and K1 to K5 for the diagnostics, L1 to L4 for the
timeline, across a mount, an unmount and a mount again) and
`packages/devtools/test/model/TimelineFeed.test.ts` (TF1 to TF8). Specified in ADR-QD-047
(CCR-QD-425), ADR-QD-137.

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/DiagnosticsLifetime.test.tsx` (H1 to H3, K1 to K5),
> `packages/devtools/test/react/TimelineLifetime.test.tsx` (L1 to L4)"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242), one file for both.

## BEH-QD-509: Every screen that reads the diagnostics states its status the same way

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-425, CCR-QD-427)
>
> **Amended 2026-11-12 (CCR-QD-427).** The stopped notice's box is one component shared with the
> timeline's ([BEH-QD-520](#beh-qd-520-every-screen-that-reads-the-timeline-states-a-stop-the-same-way)),
> and its Restart button reads the body colour inside an amber border.

The Services and React screens read the diagnostics. Both render one shared notice first
and write no notice markup of their own, so they cannot disagree about a stop.

```
REQUIREMENT: `Starting` MUST fill a polite status region, and `Stopped` MUST render an
             alert the first time a stop is shown, with the verbatim reason after it and
             a restart that moves focus to the screen root.
```

A stop that is already announced stays visible without a second alert, however many
screens the reviewer visits. `Starting` is the expected first moment and stays quiet.
The reason is a height-bounded block of text, not markup.

```
REQUIREMENT: The alert MUST hold the lead and the body only, and a second stop MUST
             remount it.
```

The reason is a stack trace, so it follows the alert inside the notice and a screen reader
does not read it aloud. A role added to an element already in the tree is generally not
announced, so every new stop is a new mount and its alert is decided as it mounts
([BEH-QD-776](#beh-qd-776-a-stop-notices-box-derives-its-own-key-and-a-notice-passes-none) states the key,
[BEH-QD-777](#beh-qd-777-a-box-decides-its-alert-as-it-mounts-from-the-committed-ledger-and-records-its-stop-at-commit-never-during-render) the decision at mount and the record at commit).

```
REQUIREMENT: The polite status region MUST exist before its text arrives, and MUST stay
             mounted while the status changes.
```

A live region announces reliably only when it is in the tree before its content is. It is
rendered empty for `Off`, `Live` and `Stopped`, so it adds no visible space, and holds the
`Starting` copy while the poll is starting.

```
REQUIREMENT: The screen root a restart moves focus to MUST keep a visible focus indication.
```

The root is the screen's `tabpanel`, a tab stop (`tabindex="0"`, BEH-QD-941), and the restart puts focus on it with the
island's one `:focus-visible` ring (`focusWithRing`, `packages/devtools-ui/src/dock/panels/StoppedBox.tsx`), so a keyboard
user sees where focus went when the button left.

> Superseded 2026-12-15 (CCR-QD-618): "The root is a programmatic focus target and not a tab stop, and it sets no `outline`, so
> the browser's own focus ring shows…". In the island the root is the tabpanel, and the ring is the stylesheet's
> (`2px solid var(--qd-accent)`, N14).

```
REQUIREMENT: While no sample is accepted, the messages that read an absent field as "not
             handed over" MUST be withheld.
```

Before the first sample, and after a stop that preceded it, a missing field means it has
not been read yet, not that the host never supplied it.

```
REQUIREMENT: `Off` and `Live` MUST add nothing visible to a screen.
```

Pinned by `packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts` (N1 to N15: N14 is the
screen root's focus ring and N15 is Restart's colours), `packages/devtools-ui/test/styles/theme.contrast.test.ts`
(CT1 to CT6, the notice's colour pairs measured from the tokens) and
`packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts` (D1 to D11). Specified in
ADR-QD-047 (CCR-QD-425, CCR-QD-427).

> Superseded 2026-12-15 (CCR-QD-618): the three paths under `packages/devtools/test/react/`; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-510: The public hooks are adapters over scoped feeds, read through one store-snapshot hook

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-425, CCR-QD-427) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md)
>
> **Amended 2026-11-19 (ARCH-107, CCR-QD-451).** `useDiagnostics` takes `DiagnosticsOptions`, the feed's own option shape
> ([BEH-QD-639](#beh-qd-639-one-option-shape-configures-the-poll)).
>
> **Amended 2026-11-12 (CCR-QD-427).** `useTimeline`'s result carries the feed's `status` and
> `restart` ([BEH-QD-519](#beh-qd-519-a-defect-stops-the-timeline-visibly-and-a-restart-resumes-it)).

```ts
export const useDiagnostics: (options?: DiagnosticsOptions) => DiagnosticsSnapshot;
export const useTimeline: (
  source: Source,
  options?: { readonly capacity?: number },
) => UseTimeline;
```

`UseTimeline` carries `status` and `restart` beside its store
([BEH-QD-519](#beh-qd-519-a-defect-stops-the-timeline-visibly-and-a-restart-resumes-it)).

`useDiagnostics` and `useTimeline` decide nothing: each builds its feed in a scope its
component holds and reads it. The React layer reads every store through one hook,
`useStoreSnapshot`, in place of the `useRunningStore` that forked a run from an effect
(deleted).

```
REQUIREMENT: Nothing in the React layer MUST fork a run from an effect.
```

```
REQUIREMENT: Every store the React layer reads MUST be read through `useStoreSnapshot`.
```

```
REQUIREMENT: `useDiagnostics` on the pass before its feed exists MUST read `Off` when it
             holds no options and `Starting` when it holds some, never a reading that
             looks sampled.
```

The same two constants are returned on every such pass, so the first render keeps one
identity. The timeline's placeholder before its feed exists is an inert module-scope
store, so one component's feed can never be read by another.

```tsx
import { DiagnosticsStatus, useDiagnostics } from "@qadi/devtools/react";

const sampling = { intervalMillis: 1_000 };

export const SamplerLine = () => {
  const { status, reading } = useDiagnostics(sampling);
  return (
    <p>
      {DiagnosticsStatus.$is("Stopped")(status)
        ? status.reason
        : `${reading.hydration?.seeded ?? 0} seeded`}
    </p>
  );
};
```

Pinned by `packages/devtools/test/react/useStoreSnapshot.test.tsx` (S1 to S3),
`packages/devtools/test/react/useDiagnostics.test.tsx`, `useTimeline.test.tsx` (UT1 to UT3
for the timeline's status and restart) and `packages/devtools-ui/test/ported/Lifetimes.test.ts`. Specified in ADR-QD-047
(CCR-QD-425, CCR-QD-427).

> Superseded 2026-12-15 (CCR-QD-618): "`DiagnosticsLifetime.test.tsx` and `TimelineLifetime.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242), one file for
> both.

## BEH-QD-519: A defect stops the timeline visibly, and a restart resumes it

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-427) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-313](../invariants.md#inv-qd-313-a-poll-defect-is-stated-an-interruption-from-outside-never-is-and-a-replaced-run-never-writes)
>
> **Restated 2026-11-25 (CCR-QD-479).** The stop is stated by one rule, the stated run's
> ([BEH-QD-772](#beh-qd-772-a-runs-stop-is-stated-once-for-the-current-runs-own-failure-and-never-for-an-interruption-from-outside)): a read that interrupts itself is a stop, and an interruption from outside never is.

The timeline feed's read ends the way the diagnostics poll does, and is watched the same
way. A source whose backlog or live stream dies ended its fiber, a fiber handle drops a
dead fiber without a word, and the screens kept showing the entries it had delivered as if
more were coming. A read that was replaced while it was still delivering its backlog could
also keep writing after the re-entrant replace that superseded it.

```
REQUIREMENT: A read that ends on a defect MUST produce `Stopped { reason }` and keep what
             the timeline delivered.
```

`reason` is `causeMessage` of the cause (its `Cause.pretty` text whenever that renders,
`a value that could not be described` otherwise), kept verbatim. It lives only in the model's
in-memory snapshot and is rendered as React text; it is never sent to a sink record, a
response, a log or a metric. The entries the read delivered before it died stay in the
timeline.

```
REQUIREMENT: An interruption from outside MUST NOT produce `Stopped`: not a new source, not
             no source, not a capacity change, not the scope closing, and not a replaced read
             whose release dies.
```

```
REQUIREMENT: A read whose own work interrupts itself, a backlog or a live stream, MUST produce
             `Stopped { reason }`, its reason naming the interruption.
```

```
REQUIREMENT: A read that has been replaced MUST NOT write: not a record and not a stop.
```

```
REQUIREMENT: A source that ends by itself MUST stay `Reading`.
```

A source with nothing more to deliver is not a defect, so a finished backlog stays quiet.

```
REQUIREMENT: `restart()` MUST start a fresh read from the source the feed holds, from
             `Stopped` or from `Reading`, and a closed feed MUST ignore it and publish
             nothing.
```

A restart replays the source's backlog into the same timeline, and the timeline's dedupe
keeps each entry single. A command held across a rebuild (a stale `restart` captured before
a hidden `Activity` closed the scope) would otherwise read a source nobody owns.

```
REQUIREMENT: `useTimeline` MUST return `status` and `restart`, reading `Reading` with an
             inert `restart` before its feed exists, and `useTimelineStore` MUST return
             the same shape with a `Reading` that never changes.
```

A store fed by hand has no read, so it has no stop to state.

```tsx
import type { Source } from "@qadi/devtools";
import { TimelineStatus, useTimeline } from "@qadi/devtools/react";

export const TimelineLine = ({ source }: { readonly source: Source }) => {
  const { timeline, status, restart } = useTimeline(source);
  return TimelineStatus.$is("Stopped")(status) ? (
    <button type="button" onClick={restart}>
      {status.reason}
    </button>
  ) : (
    <p>{timeline.entries.length} decisions</p>
  );
};
```

Pinned by `packages/devtools/test/model/TimelineFeed.test.ts` (TF9 to TF17: TF9 a replaced read
writes nothing more, TF10 and TF11 a defect is a stop, TF12 and TF13 an interruption and an
end by itself are not, TF14 to TF17 the restart),
`packages/devtools/test/model/TimelineFeed.stop.test.ts` (TX1 to TX7: a read or a live stream
that interrupts itself is stopped, and every interruption from outside states nothing),
`packages/devtools/test/model/DockModel.test.ts` (M29, the eighth readout) and `packages/devtools/test/react/useTimeline.test.tsx` (UT1 to UT3).
Specified in ADR-QD-047 (CCR-QD-427).

## BEH-QD-520: Every screen that reads the timeline states a stop the same way

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-427)

The Log, the Inspector, the Changes tab, the Policies explorer and the Simulator render from the timeline; Roles,
Services, Pins, Access, Sandbox and Guards do not. The Log draws its own card, and the shell draws one stop card first in
the tabpanel of the other four, built from the same stopped box the diagnostics notice uses
([BEH-QD-509](#beh-qd-509-every-screen-that-reads-the-diagnostics-states-its-status-the-same-way)), so a stop reads the
same wherever it is first seen. The announcement is the dock root's, once per stop
([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live)).

> Superseded 2026-12-15 (CCR-QD-618): "The Log, the Inspector, the Policies explorer and the Simulator render from the timeline.
> Roles, Services and Questions do not. The dock renders one notice above the four…". `SHELL_DRAWS_TIMELINE_STOP`
> (`packages/devtools-ui/src/state/StopCard.ts`) holds a closed row per tab of eleven, with the Changes tab drawn and the
> Log drawing its own.

```
REQUIREMENT: A stopped timeline MUST render its card first in the tabpanel on the Inspector,
             Changes, Policies and Simulator tabs, the Log MUST draw its own, and Roles,
             Services, Pins, Access, Sandbox and Guards MUST render none.
```

> Superseded 2026-12-15 (CCR-QD-618): "…MUST render the notice as the dock body's first child on the Log, Inspector, Policies and
> Simulator screens, and the other three MUST render none."

Which screens read the timeline is data, a record closed over the tab ids, so a tab added
later must state which it is before it compiles.

```
REQUIREMENT: The dock root's alert MUST hold "Timeline stopped. The source failed with an
             unexpected error and is no longer delivering decisions." The card MUST carry no
             alert and show the lead "Timeline stopped." and the body "The source failed with
             an unexpected error and is no longer delivering decisions. What it delivered
             before it stopped is kept, and nothing new will arrive." verbatim as plain text,
             with the reason after it in a collapsed block labelled "Why the timeline stopped".
```

The alert carries one sentence, the lead and the body's first sentence (`explanationAlert`), and never the reason. The
reason is a stack trace, so it stays in the card's collapsed block, and a screen reader does not read it aloud.

> Superseded 2026-12-15 (CCR-QD-618): "The alert MUST hold the lead "Timeline stopped." and the body "…nothing new will arrive."
> verbatim, with the reason after it in a labelled block." and "The alert carries the lead and the body only. The reason…
> follows the alert in a block labelled…". The island's alert is the root's one region and the card is not live
> (BEH-QD-958, `packages/devtools/src/model/Explanation.ts` `explanationAlert`).

```
REQUIREMENT: A stop MUST be announced once however many screens the reviewer visits,
             including a stop first seen on a screen that does not read the timeline and
             under StrictMode, and a new stop after a restart, or after the dock is hidden
             and shown, MUST be announced afresh.
```

Moving among the tabs does not alert again, because the announcement is the root's and not a card's. A stop that happens
while the reviewer is on Roles, Services or Guards is announced when it happens, and the card waits on the Log for the
reviewer's return (TN8).

> Superseded 2026-12-15 (CCR-QD-618): "Moving among the four screens keeps the same notice mounted… A stop that happened while
> the reviewer was on Roles, Services or Questions has not been announced, so the first of the four screens visited
> announces it." The root's announcer speaks once per stop on whatever tab is shown
> (`packages/devtools-ui/test/ported/TimelineNotice.test.ts` TN8).

```
REQUIREMENT: `Restart timeline` MUST remove the card and move focus to the tabpanel, which
             MUST show a visible focus indication.
```

The button unmounts with the card, which would leave focus on the page. The tabpanel is a tab stop (`tabindex="0"`) and
the restart focuses it with the island's one `:focus-visible` ring (`focusWithRing`).

> Superseded 2026-12-15 (CCR-QD-618): "Restart MUST remove the notice and move focus to the dock body…" and "The dock body is a
> programmatic focus target and not a tab stop, and it draws the dock's own focus ring." (TN5, TN9).

```
REQUIREMENT: The notice MUST use the same stopped box as the diagnostics notice.
```

One box means one place for the alert-once rule, the reason block and the Restart button's
colours, so the two feeds cannot disagree about how a stop looks.

Pinned by `packages/devtools-ui/test/ported/TimelineNotice.test.ts` (TN1 to TN13),
`packages/devtools-ui/test/styles/theme.contrast.test.ts` (CT1 to CT6) and
`packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts` (N14, N15). Specified in
ADR-QD-047 (CCR-QD-427).

> Superseded 2026-12-15 (CCR-QD-618): the three paths under `packages/devtools/test/react/` and "TN1 to TN10"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242), with TN12
> and TN13 added.

## BEH-QD-521: A superseded run never lands, and a newer run interrupts it

> **Decision:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-319](../invariants.md#inv-qd-319-only-the-current-run-lands-and-nothing-starts-or-lands-after-close)

The timeline feed, the diagnostics feed and the simulation session each run one run at a
time, and each starts it through one package-private stated run, `StatedRun.ts`, over
`SupersedingRun.ts`, the module that owns the token. A command that supersedes the run in
flight takes a token from the module and the old token is not current. A store writes a result only while its run's token is current, so the order
in which two fibers finish decides nothing.

```
REQUIREMENT: A superseded run MUST NOT write a record, a sample, a stop or a result.
```

```
REQUIREMENT: A newer run MUST interrupt the run in flight before the command that starts
             it returns.
```

A store that reads its token and compares it with its own counter has restated the module.
The token is opaque: a store asks whether it is current and nothing else.

Pinned by `packages/devtools/test/model/SupersedingRun.test.ts` (R1 and R2 a newer fork
interrupts the older run and the superseded one starts nothing, R15 a `begin` with no `fork`
leaves the older run running but not current,
and the `PROPERTY` describe, which runs random command sequences against a model),
`packages/devtools/test/model/StatedRun.test.ts` (ST7 a newer start interrupts the older engine,
which states nothing even when its release dies; ST13 the guard drops a write from a run a newer
start replaced), `packages/devtools/test/model/TimelineFeed.test.ts` (TF9) and the session's supersession
cases in `packages/devtools/test/model/SimulationSession.test.ts`. Specified in ADR-QD-150
(CCR-QD-428).

## BEH-QD-522: Stopping a run is one unconditional rule

> **Decision:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-319](../invariants.md#inv-qd-319-only-the-current-run-lands-and-nothing-starts-or-lands-after-close)

A stop supersedes the current run and starts nothing. The session once forked only when its
handle held a fiber, and that guard saved one throwaway fiber that no host could observe, in
the one place the three stores disagreed about what a stop is.

```
REQUIREMENT: A stop MUST supersede the current run and interrupt any run in flight.
```

```
REQUIREMENT: A stop with no run in flight (never started, completed, or after close) MUST
             change nothing a host can see: no notification, no stop stated and no span.
```

"A stop must not allocate a fiber" was never a requirement; a store never needs to ask
whether a run is in flight before it stops.

Pinned by `packages/devtools/test/model/SupersedingRun.test.ts` (R5 to R8: no run, a run in
flight, a completed run and a closed scope),
`packages/devtools/test/model/StatedRun.test.ts` (ST8 a stop interrupts a running engine and
states nothing; ST9 a stop with no run states nothing and calls no starting state; ST10 a stop
after the engine completed changes nothing),
`packages/devtools/test/model/SimulationSession.runs.test.ts` (SR2 to SR4: a command that
supersedes on a session that never ran, after a finished run and on a closed session asks no
resolver and opens no span) and `packages/devtools/test/model/DiagnosticsFeed.test.ts` (F26).
Specified in ADR-QD-150 (CCR-QD-428, D-05).

## BEH-QD-523: Closing the owner's scope interrupts the run and is never reported

> **Decision:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-319](../invariants.md#inv-qd-319-only-the-current-run-lands-and-nothing-starts-or-lands-after-close)

The module registers a finalizer after the handle that holds the run, so on a close it
clears the current token and marks the module closed before the handle interrupts the run.
The run the handle then interrupts is not current, and the stated run reads a run's
exit only for a run that ends, so an interruption the close causes is never read.

```
REQUIREMENT: Closing the owner's scope MUST interrupt the run in flight, and that run MUST
             NOT land and MUST NOT be reported as a failure, even when its release dies.
```

```
REQUIREMENT: After the scope has closed no command MUST start a run, and no command
             MUST throw.
```

This holds for a store built in a sequential scope, which is the default. A scope made with
`Scope.make("parallel")` forks its finalizers and so voids the ordering: a run that dies as
its scope closes could then be reported. No store is built in one, and a later store must not
be.

Pinned by `packages/devtools/test/model/SupersedingRun.test.ts` (R3 a close mid-run
interrupts the run even when the release dies, R4 a `begin` after the close gives a token that
is never current, R8 a stop after the close, R14 a close inside a run's synchronous start),
`packages/devtools/test/model/StatedRun.test.ts` (ST11 a close mid-run states nothing even when
the release dies, while a current engine that dies on the same module states once),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F24),
`packages/devtools/test/model/TimelineFeed.test.ts` (TF19) and the session's close case in
`packages/devtools/test/model/SimulationSession.test.ts`. Specified in ADR-QD-150
(CCR-QD-428).

## BEH-QD-524: A restart issued before the run starts leaves the newest run live

> **Decision:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-320](../invariants.md#inv-qd-320-a-newer-run-is-never-interrupted-by-an-older-runs-start)

A store publishes what it shows (`Reading`, `Starting`, `Running`) between taking a token and
forking the run. A subscriber notified by that publish may restart the store, which takes a
newer token. The two feeds forked the stale run anyway and interrupted nothing that was live.

```
REQUIREMENT: A run whose token is no longer current when it is forked MUST start nothing,
             and the newest run MUST be live.
```

`fork` re-checks the token and says whether it started the run, so the outer start forks
nothing and the restart's run is the one left running.

Pinned by `packages/devtools/test/model/SupersedingRun.test.ts` (R1 a superseded token
forks nothing, R16 `fork` says whether it started or held a run and refuses a token that is
not current), `packages/devtools/test/model/StatedRun.test.ts` (ST16 a starting state that
starts a newer run leaves only the newer engine running, and the outer run states nothing),
`packages/devtools/test/model/TimelineFeed.test.ts` (TF21),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F28) and the session's subscriber
cases in `packages/devtools/test/model/SimulationSession.test.ts`. Specified in ADR-QD-150
(CCR-QD-428, D-06).

## BEH-QD-525: A restart issued from a run's synchronous start leaves the newest run live

> **Decision:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-320](../invariants.md#inv-qd-320-a-newer-run-is-never-interrupted-by-an-older-runs-start)

A run starts synchronously: its body's first steps run inside `fork`, before the fiber is
installed in the handle. A body that starts a command that starts a newer run therefore
installed the newer fiber first and the stale outer fiber after it, and replacing a fiber
interrupts the one it replaces, so the newest run was the one interrupted.

```
REQUIREMENT: A run started while another run's synchronous start is still running MUST be
             installed once that start returns, interrupting the stale outer run, to any
             depth.
```

```
REQUIREMENT: A stop or a close issued inside a run's synchronous start MUST be honoured and
             MUST NOT throw.
```

The module holds the fork requested inside another fork's start in one slot (each `begin`
supersedes the one before it, so one is enough) and installs it when the outer start
returns, re-checking the slot until nothing is held. The synchronous start itself is kept:
36 existing tests read the state a first step reaches before `fork` returns.

Pinned by `packages/devtools/test/model/SupersedingRun.test.ts` (R11 a fork inside a start is
held and then installed, R12 three nested forks leave the innermost live, R13 a stop and R14
a close inside a start),
`packages/devtools/test/model/StatedRun.test.ts` (ST14 and ST15: an engine that starts a newer
run in its synchronous start and then dies or interrupts itself states nothing, and the newer run
is live),
`packages/devtools/test/model/TimelineFeed.test.ts` (TF22 and TF23),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F29) and
`packages/devtools/test/model/SimulationSession.runs.test.ts` (SR5). Specified in ADR-QD-150
(CCR-QD-428, D-07, D-08).

## BEH-QD-581: A guard's render states are stated once, in core

> **Decision:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Scope:** [ADR-QD-152](../decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md) ·
> **Invariant:** [INV-QD-344](../invariants.md#inv-qd-344-the-five-gate-states-are-stated-once-and-each-reader-is-tied-to-them-by-its-type)

The five words a guard reports it rendered were written twice, in two packages that cannot see each other: `@qadi/react`
derived `GateRenderState` from `DecisionOutcome`'s tags and `@qadi/devtools` restated the union privately for its display
table. Nothing tied the two, so a sixth outcome in react compiled and was shown as `Unrecognised`.

```ts
export type GateState = "Failed" | "Denied" | "Rechecking" | "Pending" | "Allowed";
export const isGateState: (word: string) => word is GateState;
export const gateStates: ReadonlyArray<GateState>;
```

```
REQUIREMENT: `@qadi/core` MUST state the five gate states once, in one module-private table
             whose keys are `GateState`; `gateStates` MUST list them in declaration order,
             worst news first (Failed, Denied, Rechecking, Pending, Allowed), and
             `isGateState` MUST test an own key only, so an inherited name such as
             `toString` is not a state.
```

```
REQUIREMENT: A registered guard's `state` MUST be core's `GateState`, and
             `DecisionOutcome["_tag"]` MUST equal it in both directions.
```

A sixth outcome added to the decision's outcome, or a sixth state added to core's table, is a type-test failure in react
until the other moves with it.

> **Amended in CCR-QD-539 (2026-12-05).** `@qadi/react`'s `GateRenderState`, an alias of `GateState`, is removed
> (ADR-QD-239): the registry contract names `GateState` directly. The pin that held the alias is deleted; the pins that
> tie `GateState` to the outcome's tags stay.

```
REQUIREMENT: `@qadi/devtools` MUST key its display of a state by `GateState`, so a sixth
             state is a compile error there, and MUST read the list and the guard from
             core rather than restate them.
```

The rows of core's table are empty on purpose: the display words (`Error`, `Deny`, `Allow`) are devtools' vocabulary and
nothing else about a state is generic.

Pinned by `packages/core/test/GateState.test.ts` (the five words in their order, the barrel, an inherited name is not a
state), `packages/core/test/GateState.tst.ts`, `packages/react/test/DecisionOutcome.tst.ts` (a gate's render state is
core's `GateState`, and core's states are the outcome's tags, both ways) and `packages/devtools/test/model/Gates.test.ts`
(`displayOfGateState`: GATE_STATES lists exactly the mapped states, worst news first). Specified in ADR-QD-162
(CCR-QD-440, D-01 to D-07).

## BEH-QD-582: A render state the dock does not know is shown as itself

> **Decision:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Scope:** [ADR-QD-053](../decisions/053-a-gate-can-be-found.md) ·
> **Invariant:** [INV-QD-344](../invariants.md#inv-qd-344-the-five-gate-states-are-stated-once-and-each-reader-is-tied-to-them-by-its-type)

`displayOfGateState` takes a `string`, though core's `GateInstance.state` is a `GateState`: a skewed core, a newer one than the
dock was built against, may report a word this build has never seen. (Until ADR-QD-239 the dock took a guard structurally as
`GateInstanceLike`, whose `state` was a `string` for the same reason.)

```
REQUIREMENT: A state outside the five, a newer react's word or an inherited name such as
             `toString`, MUST be displayed as `Unrecognised` with its own name, and MUST
             NOT be shown as a known state, as an answer, or dropped.
```

`displayOfGateState` is decided by `isGateState`, an own-key test, so `toString` is not a state and `__proto__` is not
either. A failure is displayed `Error` and never `Deny`: a guard that failed to answer has not been refused.

Pinned by `packages/devtools/test/model/Gates.test.ts` (`displayOfGateState`: maps each of the five render states, a
failure to Error and never to Deny; calls a state this build does not know Unrecognised, not an answer) and
`packages/devtools-ui/test/ported/QuestionsPanel.characterisation.test.ts` (the `unrecognised and toString` cell). Specified
in ADR-QD-162 (CCR-QD-440, D-06).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-583: The questions store is one moment, and keeps its reference when nothing moved

> **Decision:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-343](../invariants.md#inv-qd-343-a-questions-snapshot-pairs-each-asked-question-with-the-guards-asking-it-at-one-moment)
>
> > **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The join takes the gates feed's snapshot and nothing else
> ([BEH-QD-848](#beh-qd-848-the-questions-view-is-decided-by-the-gates-feeds-snapshot-alone)): `QuestionsView` has no `Unsampled`,
> and `Absent` means no question source was handed, neither a thunk nor a supplied list. The fence, the requirement on the
> meaning of `Absent` and the quiet-recompute requirement below are restated; the 2026-11-18 note under this one is the text
> as it was ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).
>
> **Amended 2026-11-22 (ARCH-119, CCR-QD-464).** The sentence below no longer gives the store an ordinal: the stores are listed
> once, in [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once), and the join is a derived store
> ([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)).
>
> **Amended 2026-11-18 (CCR-QD-447).** The questions joined to the guards are the questions input's answer, read by the gates feed,
> and not a list the diagnostics poll samples. `QuestionsView` gains `Failed { reason }`, a questions input that threw
> ([BEH-QD-618](#beh-qd-618-a-questions-input-that-throws-is-stated-and-the-poll-keeps-running)), and `Unsampled` and `Absent`
> name the questions input below ([BEH-QD-619](#beh-qd-619-the-questions-store-joins-the-gates-feeds-snapshot-and-reads-no-host-code)).

The question panel used to pair a polled list with a `gates` prop in the view, from two sources read at two moments.
`DockModel.questions` is a store of the dock model ([BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once)) and a
derived store ([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)), and the join is made
once, in the model.

```ts
export interface QuestionRow {
  readonly question: AskedQuestionLike;
  // undefined while the registry could not be read: no claim about who is asking
  readonly asking: ReadonlyArray<GateInstance> | undefined;
}
export type GatesView = Data.TaggedEnum<{
  Absent: {};
  Empty: {};
  Listed: {};
  Failed: { readonly reason: string };
}>;
export type QuestionsView = Data.TaggedEnum<{
  Absent: {};
  Empty: {};
  Rows: { readonly rows: ReadonlyArray<QuestionRow> };
  Failed: { readonly reason: string };
}>;
export interface QuestionsSnapshot {
  readonly gates: GatesView;
  readonly questions: QuestionsView;
  readonly instances: ReadonlyArray<GateInstance>;
  // the same guards grouped by gateKeyOf, with an unkeyable or collided group flagged (BEH-QD-920)
  readonly groups: ReadonlyArray<GateGroup>;
}
// on DockModel
readonly questions: ReadableStore<QuestionsSnapshot>;
```

```
REQUIREMENT: The model MUST recompute `questions` from the questions input's answer and
             the registry's `instances()` in one synchronous step, whichever of the two
             moved, so no row pairs a question from one moment with a guard from another.
```

```
REQUIREMENT: `QuestionsSnapshot.instances` MUST be the registry's own array, or one
             constant when there is no registry or it could not be read; a recompute that
             finds the same questions, the same instances array and the same failure (an error's
             name and message, not the stack its reason renders, which differs by call path)
             MUST publish nothing.
```

```
REQUIREMENT: A registry that throws from `instances()`, on the build, on `configure`, on a
             registry notification or on a poll tick, MUST NOT throw out of the model, MUST
             NOT end the poll or skip another store's listeners, and MUST be stated as the
             `Failed` gates view carrying the reason. While it is `Failed`, every row's
             `asking` MUST be `undefined`, and no row MUST be rendered as "asked, nothing
             mounted" nor as listing a guard.
```

A quiet tick therefore redraws nothing, and a lens that follows `instances` is not rebuilt by one.

```
REQUIREMENT: `Absent` MUST mean that no questions input was handed and none was supplied,
             and the panel MUST render it as its explanation. No poll status MUST make the
             questions view anything else: a thunk's rows are `Rows` or `Empty` while the poll
             is starting and after it stopped before its first sample.
```

`joinQuestions` is pure over one input and is the one place the panel's rows are decided; the panel calls neither
`gateGroups` nor `instancesAsking`. The listing is a `ts` fence, an API listing and not a compiled example, as
BEH-QD-465's is; `makeDockModel` and the views it names (`QuestionsSnapshot`, `QuestionRow`, `GatesView`, `QuestionsView`)
are exported from `@qadi/devtools`' root since phase 121.

> Superseded 2026-12-15 (CCR-QD-618): "The listing is a `ts` fence: `makeDockModel` and the views are package-private (ADR-QD-099),
> so it is not compiled". `packages/devtools/src/index.ts` exports all five (commits 9601a7045 and 994f43d24).

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (G31 a registry change is published at once with the registry's own
array, and a quiet tick publishes nothing; G37 to G39 and G41 a registry that throws, on the build, on a notification the
registry swallows, on a tick and from `configure`; G38 and G45 a failure is the same failure by an error's name and message,
or by the rendering of a value that is not an error; G46 a thrown value that cannot be rendered is still stated; GP2 each
snapshot is the registry's own array and the last tick's answer), `packages/devtools/test/model/DockModel.test.ts` (M32 and
M32 b the gates and questions views; J1 to J8 the join of the three feeds; P2 each snapshot's rows are the questions and guards
of one moment) and `packages/devtools/test/model/Gates.test.ts` (`joinQuestions`: the panel's rows, decided once, a failed
registry read and a failed questions read). Specified in ADR-QD-162 (CCR-QD-440, D-08, D-10, D-14) and ADR-QD-169
(CCR-QD-447, D-06).

## BEH-QD-584: The gate registry is a model input, subscribed for the model's scope

> **Decision:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-343](../invariants.md#inv-qd-343-a-questions-snapshot-pairs-each-asked-question-with-the-guards-asking-it-at-one-moment)
>
> **Restated 2026-11-24 (CCR-QD-471).** A quiet mend is read by a `configure` that moves an input, and not by one that moves
> nothing: a `configure` in which no input moved reads no registry, and the retry of a failed watch is the one exception
> ([BEH-QD-733](#beh-qd-733-a-failed-watch-is-retried-by-any-configure-and-a-quiet-mend-waits-for-a-moved-input)). One
> `configure` publishes at most one snapshot. Restated by ADR-QD-192 (CCR-QD-471).
>
> **Amended 2026-11-18 (CCR-QD-447).** The subscription, its release and its failure state are the gates feed's, built in the
> model's scope ([BEH-QD-616](#beh-qd-616-one-feed-owns-the-gate-watch-and-the-questions-input)); every rule below holds of the
> feed as it did of the model, and the Pinned-by paragraph names the feed's cases.

```ts
// core's GateRegistry (ADR-QD-239); until then @qadi/devtools restated it as GateRegistryLike
// DockModelInputs gains
readonly gates?: GateRegistry | undefined;
```

`GateRegistry` is `@qadi/core`'s: `@qadi/react` and `@qadi/effect-ui` write it, and the dock reads the same type, so no
structural restatement stands between them (ADR-QD-239; `GateInstanceLike` and `GateRegistryLike` are removed). A registry holds
who is asking and what each guard rendered, never a verdict (ADR-QD-080).

```
REQUIREMENT: The model's gates feed MUST subscribe to the registry in the model's scope and
             MUST release the subscription with a finalizer on that scope; nothing MUST be
             delivered to the model after close.
```

```
REQUIREMENT: `configure` with a different registry MUST release the old subscription,
             subscribe to the new registry and re-join at once, before it re-merges the
             reading, so that one `configure` publishes at most one snapshot and reads no registry
             the host has handed away; with the same registry, after a watch that worked,
             it MUST NOT subscribe again.
```

```
REQUIREMENT: With no registry the model MUST subscribe to nothing and the gates view MUST
             be `Absent`.
```

```
REQUIREMENT: A registry whose `subscribe` throws MUST be stated as the `Failed` gates view
             too, and a later `configure` MUST subscribe again and recover it, with the same
             registry once its `subscribe` works or with another registry that subscribes;
             after close the model MUST read no registry and subscribe to none.
```

```
REQUIREMENT: An unsubscribe that throws MUST NOT be stated as the `Failed` gates view, which
             would outlast the swap for a registry the model no longer reads, and MUST NOT
             stop `configure` from subscribing to the new registry and re-joining; it MUST be
             called once, not again by a later `configure` or on close, and a close that
             meets one MUST NOT throw. A thrown value that cannot be rendered MUST be stated
             as a fixed sentence, and MUST NOT throw out of the model.
```

Instrumentation off means absent (AGENTS.md §13): a dock handed no registry renders and subscribes to nothing. A registry
that throws is stated, not caught silently and not left uncaught: `@qadi/react`'s own registry never throws a listener's throw
into the guard that wrote (it reports the first once, BEH-QD-900), so an uncaught one froze the panel with nothing said (ADR-QD-162,
decision 5). The panel says it under `qadi-gates-failed`, with the
reason, and its rows keep the question and say nothing about who is asking. A registry that mends without announcing it stays `Failed` until the registry announces, a feed tick whose questions changed
joins them, or a `configure` that moves an input reads it, since a quiet tick reads nothing. A hide and a show of the dock rebuilds the model,
and with it the subscription.

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (G33 the registry subscription lives as long as the feed's scope,
follows a new registry and never outlives close; G35 and G36 a closed feed subscribes to nothing and reads nothing; G40 a
registry whose `subscribe` throws is stated and a working one replaces it; G42 and G42 b an unsubscribe that throws is not
stated, applies the new registry in full and is called once, on a swap and on close; G43 a `subscribe` that threw is tried
again by a `configure` with the same registry, and the same failure thrown afresh publishes nothing; G44 a registry that
mends without announcing stays `Failed` until the registry announces or a `configure` that moves an input reads it; G45 a thrown string or object is compared by what it
renders as; G46 a thrown value that cannot be rendered is stated all the same; G47 one `configure` publishes one snapshot
and reads no registry the host handed away), `packages/devtools/test/model/DockModel.test.ts` (M36 a model whose scope closed
reads no registry a later configure hands it; M47 one `configure` publishes one snapshot, through the model) and `packages/devtools-ui/test/ported/DockRegistryReads.test.ts` (the
gate registry lives as long as the dock: one subscription under StrictMode, one moved to a swapped registry, none when
handed no registry; a registry that throws is stated and mounts without throwing) and
`packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts` (a registry that could not be read). Specified in ADR-QD-162 (CCR-QD-440, D-08, D-10, D-11) and ADR-QD-169 (CCR-QD-447, D-06).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/QuestionsPanel.gates.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-585: The dock takes the registry, and the feed hands it over

> **Decision:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Scope:** [ADR-QD-053](../decisions/053-a-gate-can-be-found.md)
>
> **Amended 2026-11-18 (CCR-QD-447).** The feed hands `questions` beside `gates`, so `<DevtoolsDock {...feed} />` wires both
> ([BEH-QD-620](#beh-qd-620-the-devtools-feed-hands-the-questions-beside-the-gates)).

```
REQUIREMENT: `MountDevtoolsOptions.gates` MUST be core's `GateRegistry`, with no array form.
```

The prop used to take an array of guards and a host re-rendered on every guard change to feed it. A host now
hands over the registry once and the dock subscribes (BEH-QD-584); `useGateInstances` is unchanged for a component that
wants the list itself.

```
REQUIREMENT: `useDevtoolsFeed().gates` MUST be the provider's effective registry (its
             `gates` prop, else `atoms.gates`), so that `<QadiDevtools {...feed} />` is
             unchanged.
```

```
REQUIREMENT: `@qadi/devtools` MUST take the registry as core's `GateRegistry`, with no
             dependency on `@qadi/react` or on `@qadi/effect-ui`.
```

One copy edit reaches the browser (D-12a, a user decision during the UI contract). The gates-absent message's advice read
"Pass gates — usually useGateInstances(), or atoms.gates.instances() — to list who is asking." and now reads "Pass gates —
usually atoms.gates, from @qadi/react — to list who is asking.", because the old advice no longer type-checks once `gates`
takes the registry. Every other string is byte-identical.

Pinned by `packages/react/test/DevtoolsFeed.test.tsx` (gates are the provider's effective registry: one per instrumented
guard, none otherwise), `packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts` (the advice names `atoms.gates, from
@qadi/react`), `packages/devtools-ui/test/ported/QuestionsPanel.characterisation.test.ts` (twelve cells, the two literals
that carry the sentence), `packages/devtools/test/surface.tst.ts` (the dock model reads core's `GateRegistry`),
`packages/devtools-ui/test/surface.tst.ts` (`MountDevtoolsOptions["gates"]` is the model's input type) and
`examples/nextjs-newsroom/test/dock-wiring.test.tsx` (the dock's gate registry). Specified in
ADR-QD-162 (CCR-QD-440, D-09, D-12a, D-18).

> Superseded 2026-12-15 (CCR-QD-618): the two `QuestionsPanel` paths under `packages/devtools/test/react/` and
> "`packages/devtools/test/surface.tst.ts` (… and the dock's prop is the same type)"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242), and the island's option is
> pinned in its own surface type test.

## BEH-QD-611: A port card is one model row, keyed by its wired service

> **Decision:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Scope:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Invariant:** [INV-QD-355](../invariants.md#inv-qd-355-a-port-cards-readings-are-joined-by-portname-in-one-pure-model-function)

The Services panel used to pair the wiring report with the activity and the call log in its render. The pairing is now
made once, in the model, by one pure function.

```ts
export interface ServicesInput {
  readonly wiring: WiringRead;
  readonly activity: ReadonlyArray<PortActivity>;
  readonly portCalls: PortCallLog | undefined;
  readonly unsampled: boolean;
}
export type ServicesView = Data.TaggedEnum<{
  Withheld: {};
  NotHanded: {};
  Failed: { readonly reason: string };
  Read: { readonly rows: ReadonlyArray<PortCardRow>; readonly cache: string };
}>;
export const portCards: (input: ServicesInput) => ServicesView;
```

```
REQUIREMENT: `portCards` MUST return the Services screen as one `ServicesView`:
             `Withheld` while no layer is handed and no sample was taken,
             `NotHanded` once a sample found no layer, `Failed` with the reason
             the layer did not build, and `Read`. Each `Read` row MUST carry its
             state, its activity line, its consequence and tone, its
             `data-defaulted` value and its calls. A row that is not a registry
             port MUST take the not-a-port branch through `isPortName`, and no
             port MUST be compared as a string.
```

`Withheld` is a tag so that the panel never reads `unsampled` itself. The four wired services that are not ports
(`EvaluationId`, `CurrentSubject`, `DecisionCache` and `DecisionSink`) are rows of the same view; their activity line reads
`not a port` (or `no activity reading` while unsampled), because no metric counts them and `never called` is a claim about a
port. It read `never called` until phase 122 (DVISL-05); a port's own `never called` is unchanged.

Pinned by `packages/devtools/test/model/PortCards.test.ts` (the wiring states, the rows, the cache, `isPortName` and
`activityByPort`, the four rows that are not ports from the real wiring report) and `packages/devtools/test/model/PortCards.tst.ts`
(a misspelt port is a compile error in a `PortActivity` literal and in the per-port records). Specified in ADR-QD-168
(CCR-QD-446, D-01, D-02, D-07, D-08).

## BEH-QD-612: A card's wording is stated once, in the model

> **Decision:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-356](../invariants.md#inv-qd-356-the-services-panel-computes-nothing)

```
REQUIREMENT: Every word a card prints MUST be written in `PortCards.ts` and printed
             unchanged by `ServicesPanel`: the state, the activity line and
             `no activity reading`, the consequence in its own voice (`if
             defaulted:` for a wired port), and the cache's `N completed entries`
             or `absent`. The fixed prose (the process-wide scope note, the cache
             card's sentences and the two notes) MUST stay in the view.
```

The line between the two is that a word the model chooses from the reading is a rule, and a sentence that is the same for
every reading is text. The panel's remaining code maps a tag to JSX and prints fields, through two hoisted exhaustive
matchers and a tone table keyed by the closed `CardTone`. Every word and `data-testid` is byte-identical to the base.

Pinned by `packages/devtools-ui/test/ported/ServicesPanel.characterisation.test.ts` (sixteen cells, the panel's markup
whole as the island renders it), `packages/devtools/test/model/PortCards.test.ts` and
`packages/devtools-ui/test/ported/ServicesPanel.test.ts` (the tag-to-JSX mapping and the `data-testid`s). Specified in ADR-QD-168
(CCR-QD-446, D-04, D-09, D-13, D-14).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/ServicesPanel.characterisation.test.tsx` (sixteen cells,
> written on the phase base before any source edit and never edited)" and "`packages/devtools/test/react/ServicesPanel.test.tsx`";
> the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242), where the characterisation pins the island's markup (the not-a-port line, row 11).

## BEH-QD-613: A card's recent calls are a closed union the panel prints

> **Decision:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Invariant:** [INV-QD-355](../invariants.md#inv-qd-355-a-port-cards-readings-are-joined-by-portname-in-one-pure-model-function)

```ts
export type CallsView = Data.TaggedEnum<{
  Hidden: {};
  Uncollected: {};
  Listed: { readonly calls: ReadonlyArray<CallRow>; readonly earlier: string | undefined };
}>;
export interface CallRow {
  readonly key: string;
  readonly text: string;
  readonly interpreter: string | undefined;
  readonly duration: string;
}
```

```
REQUIREMENT: A row's calls MUST be `Hidden`, `Uncollected` or `Listed`. `Listed` MUST
             hold the newest five calls, newest first, with `and N earlier` when
             more are held. Each call MUST carry its text (the reading table's
             sentence, plus ` · N attempts` only when it ran more than once), its
             interpreter label (`translation` for a translation's read, `served`
             for a read made to answer a remote asker, else none), its duration
             (`in flight` when unfinished, else the milliseconds to one decimal)
             and its React key.
```

`Hidden` covers both a collector that is not yet known (no `portCalls` while unsampled) and one that saw nothing for this
row, and `Uncollected` is the note that the detail needs `portCalls`, so the panel never inspects an empty list or the flag.
The key is the span, when the call started and the text, the value it had at the base. See also
[BEH-QD-573](#beh-qd-573-each-ports-consequence-and-call-reading-are-stated-once) and
[INV-QD-044](../invariants.md): a call row says whether a value came back and never what it was.

Pinned by `packages/devtools/test/model/PortCards.test.ts` (recent calls; the calls a row holds, by collection state) and the
characterisation. Specified in ADR-QD-168 (CCR-QD-446, D-02, D-10, D-11, D-12).

## BEH-QD-614: Port activity reads one entry per registry port

> **Decision:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-355](../invariants.md#inv-qd-355-a-port-cards-readings-are-joined-by-portname-in-one-pure-model-function)

```
REQUIREMENT: `PortActivity.port` MUST be a `PortName`. `portActivity` MUST read each
             registry port's own name in the four port metrics, MUST report only
             the ports that were reached, in the registry's order, and MUST NOT
             report a word written to a metric outside the registry.
```

This is **Breaking** for `@qadi/devtools`, which exports `PortActivity`: a host that built one with a free-text `port` must
use a registry name. It also changes one behaviour of the base, which iterated the metrics' own string keys and so reported
a word the registry does not know. No card could show such a word, and a misspelt port is now a compile error in the type
and a word nothing reads at run time. The reached filter (issue #107) is kept.

Pinned by `packages/devtools/test/model/Wiring.test.ts` (a word written to a port metric outside the registry is not port
activity; the reached ports in the registry's order, whatever order they were reached in) and
`packages/devtools/test/model/PortCards.tst.ts`. Specified in ADR-QD-168 (CCR-QD-446, D-05, D-06, D-16).

## BEH-QD-615: The services store is one moment, and keeps its reference when nothing moved

> **Decision:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-355](../invariants.md#inv-qd-355-a-port-cards-readings-are-joined-by-portname-in-one-pure-model-function)
>
> **Amended 2026-11-22 (ARCH-119, CCR-QD-464).** The requirement no longer says which store this is: the stores are listed once,
> in [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once), which says how a test of a built model holds the list. The four
> per-input cases (the hydration or the questions moving alone, then the wiring, the activity and the call log alone) are now one
> test of the store, which moves it once per key field.

```
REQUIREMENT: `DockModel.services` MUST be computed from one shown reading, and MUST keep
             its reference, notifying no subscriber, unless the wiring read, the
             activity, the call log or the unsampled flag changed identity.
```

As [BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved) does for the
questions, the join is made once and a poll that changed none of its four inputs notifies nothing. The rule is the identity of
the four inputs and not a promise about any one status transition. A feed that stops after it has sampled (`Live` to
`Stopped`) changes only its status and keeps the view. A feed switched on (`Off` to `Live`) passes through `Starting`, which
is unsampled, so the store notifies twice and ends on a new, structurally equal view, a re-render and not a change a card
shows.

Pinned by `packages/devtools/test/model/DockModel.test.ts` (M48 the first snapshot holds the port cards of the shown reading;
the services store moves once per key field: a new wiring, activity or call log alone, or the
`Starting` to `Live` flip, recomputes once, and only the hydration or the supplied questions moving keeps the reference; M53 the
`Starting` to `Live` flip recomputes with every input supplied; M54 a status change that leaves the sampled flag alone keeps
the view) and, for the rule that makes a store keep its reference, by the derived store's rules in
`packages/devtools/test/model/ExternalStore.test.ts`. Specified in ADR-QD-168 (CCR-QD-446, D-03).

## BEH-QD-616: One feed owns the gate watch and the questions input

> **Decision:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input)
>
> **Amended 2026-11-22 (ARCH-119, CCR-QD-464).** The second requirement allowed the model a closed flag and a last
> join and now allows none: its join is a derived store ([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)).
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The failure key of each source is held by one memo, `makeFailureMemo`
> in `GatesFeed.ts`, with one instance for the registry's read and one for the questions thunk's, which compares the key
> and never the reason and holds each key with the `Failed` it decided
> ([BEH-QD-814](#beh-qd-814-each-gates-source-keeps-its-previous-failure-while-its-key-repeats)). The third requirement is
> unchanged, and the pinned rows grow by the file that holds the memo's cases.

```
REQUIREMENT: The gates feed, built in the model's scope, MUST own the registry
             subscription, its guarded reads, its failure state and its release, and the
             questions input's reads. A closed feed MUST read and subscribe to nothing.
```

```
REQUIREMENT: `DockModel` MUST hold no gate-watch state; its join MUST be a derived store.
```

```
REQUIREMENT: One failure arriving by two paths (a throw read on a notification and the
             same throw read on a tick, say) MUST publish once.
```

```ts
export type RegistryRead = Data.TaggedEnum<{
  Unwatched: {};
  Read: { readonly instances: ReadonlyArray<GateInstance> };
  Failed: { readonly reason: string };
}>;
export type AskedRead = Data.TaggedEnum<{
  Unhanded: {};
  Read: { readonly questions: ReadonlyArray<AskedQuestionLike> };
  Failed: { readonly reason: string };
}>;
export interface GatesSnapshot {
  readonly registry: RegistryRead;
  readonly asked: AskedRead;
}
```

> `RegistryRead`, `AskedRead` and `GatesSnapshot` are exported from `@qadi/devtools`' root, with `makeGatesFeed`
> ([BEH-QD-638](#beh-qd-638-the-gates-feed-is-the-roots-gate-watch)): a headless caller builds the feed the dock model
> builds.
>
> > Superseded 2026-12-15 (CCR-QD-618): "Package-private (ADR-QD-099), like the model: a host reaches the feed through
> > `DevtoolsDock`." BEH-QD-638 (ARCH-107) made the gates feed the root's, and `packages/devtools/src/index.ts` exports the
> > three types and the constructor.

The registry watch used to live in the model as eight mutable bindings, and the questions thunk was sampled by the diagnostics
poll. Both are host code and both can throw, so one module holds both with one policy: a throw is a statement in the snapshot
and never a stop. Two failures are the same failure by a key, an error's name and message, because one throw renders a
different stack from each call path ([BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)),
and the key is held and compared by `makeFailureMemo`, one memo for each source.
The registry rules ([BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope)) moved with the
code and changed in no word.

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (the G cases, T1 to T7 and GP2) and
`packages/devtools/test/model/GatesFeed.failures.test.ts` (GF1 to GF8, each source's kept failure).
Specified in ADR-QD-169 (CCR-QD-447, D-01, D-02, D-03).

## BEH-QD-617: The questions are a dock input, read on their own cadence

> **Decision:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The thunk's cadence is the questions' own, `DockModelInputs.questionsIntervalMillis`, whose default is
> `DEFAULT_QUESTIONS_INTERVAL_MILLIS` (2 000 ms), and `diagnostics.intervalMillis` paces only the poll
> ([BEH-QD-850](#beh-qd-850-the-questions-have-their-own-cadence)); the thunk is not read while a supplied list wins
> ([BEH-QD-849](#beh-qd-849-a-supplied-list-wins-inside-the-gates-feed-and-the-thunk-is-then-neither-read-nor-ticked)). The title
> and the second requirement are restated; that requirement named "every `diagnostics.intervalMillis` (else
> `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS`)" ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).
>
> **Restated 2026-11-25 (CCR-QD-475).** `Diagnostics` holds the four fields the poll samples and no `questions`; only `DiagnosticsReading.questions` stays, carried by a supplied reading and read by the dock's questions join from that reading ([BEH-QD-754](#beh-qd-754-diagnostics-carries-only-what-the-poll-samples-and-a-supplied-readings-questions-reach-the-gates-feed-beside-it)). The sentence below that says `Diagnostics.questions` stays is the text as it was before that field was removed. Restated by ADR-QD-196 (CCR-QD-475).

```
REQUIREMENT: `questions` MUST be a dock input beside `gates` (`DockModelInputs.questions`,
             `MountDevtoolsOptions.questions`) and MUST NOT be a diagnostics option; the poll
             MUST take no questions thunk.
```

```
REQUIREMENT: The thunk MUST be read when the model is built, on `configure` with a new
             thunk, and every `questionsIntervalMillis` (else
             `DEFAULT_QUESTIONS_INTERVAL_MILLIS`), unless a supplied list is held. An answer
             `Equal.equals` to the last MUST publish nothing.
```

`asked()` returns a fresh array on every call and has no change signal, so the answers are compared by value and the first tick
after a start is one interval away, the build and each new thunk having read it themselves. This is **Breaking** for
`@qadi/devtools`: a host that wrote `diagnostics={{ ..., questions }}` gets a compile error and hands `questions` beside
`gates`. `Diagnostics.questions` and `DiagnosticsReading.questions` stay, carried only by a supplied reading. Since ARCH-147 it is **Breaking**
a second time: a host that set `diagnostics={{ intervalMillis }}` to pace its thunk sets `questionsIntervalMillis` instead.

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (T4 a new thunk is read at once and restarts the cadence, no thunk
stops it; T5 the cadence follows `intervalMillis`; T6 a fresh array of equal questions keeps its reference; "with no interval
handed, the cadence is the questions default"),
`packages/devtools/test/model/DockModel.test.ts` (J3 a questions input with no diagnostics is read at once; J6 the questions
input is paced by its own interval, never by the diagnostics interval) and `packages/devtools/test/model/Diagnostics.tst.ts` (the
poll takes no thunk).
Specified in ADR-QD-169 (CCR-QD-447, D-04).

## BEH-QD-618: A questions input that throws is stated, and the poll keeps running

> **Decision:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-358](../invariants.md#inv-qd-358-the-questions-panels-two-host-inputs-fail-the-same-way-and-neither-stops-the-diagnostics-poll)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** J4 is restated: a `Starting` poll withholds nothing, so the thunk's rows are shown as they are read
> ([BEH-QD-851](#beh-qd-851-a-starting-poll-or-one-stopped-before-its-first-sample-does-not-hide-the-questions)); the failure was
> always stated whether or not the poll had sampled.

```
REQUIREMENT: A questions input that throws MUST be stated as `QuestionsView.Failed { reason }`,
             which the panel renders under `qadi-questions-failed` as "The questions handed
             to the dock threw, so what has been asked cannot be shown: " and the reason,
             with no rows.
```

```
REQUIREMENT: A questions input that throws MUST NOT end, stop or restart the diagnostics
             poll. A thrown value that cannot be described MUST be stated as a fixed
             sentence, and a later answer MUST mend the failure.
```

On the base a throwing thunk was a defect in the poll's sample, which ended the whole poll and froze wiring, activity and calls
on every tab, while a throwing registry was only `GatesView.Failed`. The two inputs now fail the same way and independently:
a failed questions read leaves the registry's view alone, and the reverse. See also
[BEH-QD-507](#beh-qd-507-a-defect-stops-the-poll-visibly-and-a-restart-resumes-it).

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (T1 a thunk that throws is stated and the cadence keeps reading it;
T2 one failure is published once and an answer mends it; T3 an answer that throws when compared is stated),
`packages/devtools/test/model/DockModel.test.ts` (J2 a throwing input is `Failed` while the poll stays `Live`; J4 a `Starting`
poll does not withhold the thunk's rows, and a thunk's failure is stated), `packages/devtools-ui/test/ported/QuestionsPanel.thunk.test.ts` (Q1 to Q5) and
`packages/devtools/test/model/Gates.test.ts`. Specified in ADR-QD-169 (CCR-QD-447, D-01, D-06, D-13).

> Superseded 2026-12-15 (CCR-QD-618): "`packages/devtools/test/react/QuestionsPanel.thunk.test.tsx` (Q1 to Q5)"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-619: The questions store joins the gates feed's snapshot, and reads no host code

> **Decision:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Scope:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The store joins one reading, the gates feed's snapshot, and not three: the supplied reading's questions
> are chosen against the thunk inside the feed, and the poll's status does not reach the store
> ([BEH-QD-848](#beh-qd-848-the-questions-view-is-decided-by-the-gates-feeds-snapshot-alone),
> [BEH-QD-849](#beh-qd-849-a-supplied-list-wins-inside-the-gates-feed-and-the-thunk-is-then-neither-read-nor-ticked)). The title and
> the first requirement are restated; the requirement as it was read "from the feed's snapshot, the supplied reading's questions
> and the poll's status, on the build and whenever one of the three changes identity".
>
> **Restated 2026-11-24 (CCR-QD-471).** One `configure` publishes at most one snapshot, and none when no input moved
> ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)); the feed reads the registry on a
> `configure` that moves an input, or that retries a failed watch, and not on any other. Restated by ADR-QD-192 (CCR-QD-471).

```
REQUIREMENT: `DockModel.questions` MUST be joined, purely, from the gates feed's snapshot and
             nothing else, on the build and whenever the feed publishes, and its listeners
             MUST be registered before any host listener.
```

```
REQUIREMENT: A supplied question list MUST win over the thunk, and the thunk's failure MUST
             then not be stated. One `configure` MUST publish at most one snapshot.
```

The join reads no host code: the feed has already read it and stated any throw. One read went away (D-04 as amended): a
diagnostics publish that changes no question no longer re-reads the registry. The feed reads it on its own notification, on a
`configure` that moves an input or retries a failed watch, and on a tick whose questions changed, because the registry announces its own changes and a quiet tick reads
nothing. See also [BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved).

Pinned by `packages/devtools/test/model/DockModel.test.ts` (J1 the join moves first, so a host listener reads a joined
snapshot; J5 a supplied list wins; J7 a failed registry still reaches the rows, as no claim; J8 one `configure` that moves
the registry, the thunk and the reading publishes one join; M32, M34, M47 and P2). Specified in ADR-QD-169 (CCR-QD-447, D-04,
D-07, D-08).

## BEH-QD-620: The devtools feed hands the questions beside the gates

> **Decision:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Scope:** [ADR-QD-053](../decisions/053-a-gate-can-be-found.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input)

```
REQUIREMENT: `useDevtoolsFeed().questions` MUST be `atoms.asked`, beside `gates` and
             `onInvalidate`, and `diagnostics` MUST be `extra` plus `layer`.
```

```
REQUIREMENT: Setting `layer` or `questions` in `extra` MUST be a compile error, so
             `<QadiDevtools {...feed} />` hands `questions` to the prop the dock reads.
```

This is **Breaking** for `@qadi/react`: `questions` moved from `diagnostics` to the top level of the feed. A host that spreads the
feed into the dock changes nothing; a host that read `feed.diagnostics.questions` reads `feed.questions`
([BEH-QD-327](./09-react.md#beh-qd-327-a-devtools-feed-reads-the-providers-own-runtime)).

Pinned by `packages/react/test/DevtoolsFeed.test.tsx`, `packages/react/test/DevtoolsFeed.tst.ts` and
`examples/nextjs-newsroom/test/dock-wiring.test.tsx` (the dock reads the feed's questions).
Specified in ADR-QD-169 (CCR-QD-447, D-02, D-05).

## BEH-QD-636: The timeline feed is the root's timeline interface

> **Decision:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-365](../invariants.md#inv-qd-365-every-read-the-dock-runs-is-reachable-headless-and-none-the-root-exports-goes-unwatched)
>
> **Restated 2026-11-24 (CCR-QD-471).** `makeTimelineFeed()` takes no argument and `configure` is the only way its inputs arrive; a `configure` in which no source and no capacity moved publishes nothing and starts no read ([BEH-QD-731](#beh-qd-731-the-feeds-and-the-dock-model-are-built-with-no-inputs), [BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)). Past that one decision `configure` resizes the store and reads the source again. Restated by ADR-QD-192 (CCR-QD-471).

```ts
export const makeTimelineFeed: (options?: TimelineFeedOptions) => Effect<TimelineFeed, never, Scope>;
export interface TimelineFeed {
  readonly timeline: TimelineStore;
  readonly status: TimelineStatusReadout;
  readonly drops: ReadableStore<DropLedger>;
  readonly connection: ReadableStore<ConnectionView>;
  readonly pendingCount: () => number | undefined;
  readonly pendingBound: () => number | undefined;
  readonly configure: (inputs: TimelineFeedInputs) => void;
}
```

```
REQUIREMENT: `makeTimelineFeed()` MUST build the feed bare in the caller's scope and return
             `{ timeline, status, drops, connection, pendingCount, pendingBound, configure }`.
             Closing the scope MUST end the read, and a close MUST NOT be a `Stopped`.
REQUIREMENT: A feed given no source MUST be a hand-fed timeline: the read is empty and ends at once,
             and `timeline.accept` feeds it.
REQUIREMENT: `configure` MUST replace the whole input set, so an omitted source reads as `undefined` and an
             omitted capacity as `DEFAULT_TIMELINE_CAPACITY`.
REQUIREMENT: `configure` on a feed whose scope has closed MUST read nothing and publish nothing, as `restart` does.
```

> Superseded 2026-12-15 (CCR-QD-618): the listing read `makeTimelineFeed: () => …` and a feed of `timeline`, `status` and
> `configure`, and the first requirement "…return `{ timeline, status, configure }`". `packages/devtools/src/model/TimelineFeed.ts`
> takes an optional `TimelineFeedOptions` (`nextFrame`, the batch pacing) and returns the drop ledger (ADR-QD-241), the
> connection (ADR-QD-242) and the pending batch's count and bound beside them; the options are not inputs, so the feed is
> still built with none (BEH-QD-731).

> **Amended 2026-11-24 (ARCH-125, CCR-QD-470).** An omitted capacity reads as `DEFAULT_TIMELINE_CAPACITY` and is compared by
> the bound it means, so `configure` changes the bound only when the store holds another. `timeline` is the one store the
> read feeds, for the feed's life
> ([BEH-QD-727](#beh-qd-727-a-timeline-feed-holds-one-store-for-its-life)), and a capacity the timeline refuses changes
> nothing ([BEH-QD-728](#beh-qd-728-a-capacity-the-timeline-refuses-changes-nothing-in-configure)).
>
> **Amended 2026-11-19 (Phase 60 review, WR-02).** `configure` after the scope closed re-read nothing but emptied the
> timeline on a resize and published `Reading` over a `Stopped` status. It now returns at once, like the diagnostics and gates
> feeds' `configure`.
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The row it cites for the prologue, CP1, asserts that a configure after
> the close reaches the normaliser, the sameness and the steps zero times and leaves `held()` as it was, even for an input
> the normaliser would refuse. The guard is the first line of the prologue's `configure`, over the feed's own run
> ([BEH-QD-811](#beh-qd-811-the-configure-prologue-holds-each-feeds-inputs)). The requirements are unchanged.

`status` is `Reading` or `Stopped { reason }`. A source an earlier call set and a later `configure` omits reads as
`undefined`, and a capacity as `DEFAULT_TIMELINE_CAPACITY`, so `configure({ source })` after a capacity was set changes the
bound only when the store holds another: then the timeline empties and the source is read again. A headless caller, unlike `useTimeline`, calls `configure` by hand, so it hands the whole set each time.

Pinned by `packages/devtools/test/model/TimelineFeed.test.ts`, through the root (TF6, TF19, TF24),
`packages/devtools/test/model/ConfigurePrologue.test.ts` (CP1, a configure after the close calls
nothing past the closed guard, even for input the normaliser would refuse, and leaves `held()` as it was) and
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC12, a configure after a feed's
scope closed reads and publishes nothing, a capacity the timeline refuses included).

## BEH-QD-637: The diagnostics feed is the root's poll, and its stop is stated

> **Decision:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-365](../invariants.md#inv-qd-365-every-read-the-dock-runs-is-reachable-headless-and-none-the-root-exports-goes-unwatched)
>
> **Restated 2026-11-24 (CCR-QD-471).** `makeDiagnosticsFeed()` takes no argument and is `Off` until `configure` hands it options; one rule decides whether a layer, a collector or an interval moved, and the options' presence is a transition of its own ([BEH-QD-731](#beh-qd-731-the-feeds-and-the-dock-model-are-built-with-no-inputs), [BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)). Restated by ADR-QD-192 (CCR-QD-471).
>
> **Restated 2026-11-25 (CCR-QD-475).** The feed holds its reading in the one snapshot it publishes, `{ status, reading }`, with no store behind it: each accepted sample is folded into that reading by `foldReading` ([BEH-QD-751](#beh-qd-751-a-sample-is-folded-into-the-last-reading-by-one-function-and-a-sample-that-changed-nothing-publishes-nothing)), `Off` publishes the constant `diagnosticsOff` ([BEH-QD-753](#beh-qd-753-off-resets-the-reading-and-the-sampled-flag-by-the-empty-constant)), and every transition is a row of a closed table ([BEH-QD-755](#beh-qd-755-the-diagnostics-feeds-status-and-reading-transitions-are-a-closed-table)). Restated by ADR-QD-196 (CCR-QD-475).

```ts
export const makeDiagnosticsFeed: () => Effect<DiagnosticsFeed, never, Scope>;
export interface DiagnosticsFeed {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => DiagnosticsSnapshot;
  readonly restart: () => void;
  readonly configure: (options: DiagnosticsOptions | undefined) => void;
}
export interface DiagnosticsSnapshot {
  readonly status: DiagnosticsStatus;
  readonly reading: Diagnostics;
}
```

```
REQUIREMENT: The feed MUST only fork the poll in the caller's scope. Closing the scope, or an
             interruption from outside, MUST NOT be a `Stopped`.
REQUIREMENT: The status MUST be `Off | Starting | Live | Stopped { reason, sampled }`, and a run
             that ends on a defect MUST be stated as `Stopped`.
REQUIREMENT: An unchanged `intervalMillis` MUST restart nothing and notify nothing; a changed one
             MUST restart the poll once.
REQUIREMENT: `configure(undefined)` on an off feed MUST change and notify nothing.
REQUIREMENT: `Stopped.reason` is `causeMessage`'s text of the cause, a `Cause.pretty` trace
             whenever one renders, which MUST NOT cross a trust boundary (D-17): it names
             stack frames and layer internals, so a shell forwards it to a browser, a shared
             log or a client response only after redacting it.
```

Amended 2026-11-22 (ARCH-116, CCR-QD-461): the timeline feed, the diagnostics feed, the
diagnostics store's wiring read, the explorer's exits and the gates feed render a cause
through `causeMessage`, so a run that dies with a value `Cause.pretty` cannot render is
still stated, with the placeholder, where it used to leave the panel on its last reading
([INV-QD-384](../invariants.md#inv-qd-384-no-shipped-code-renders-a-cause-to-text-through-a-call-that-can-throw)).

The poll takes one sample per interval through the `sampleOnce` fence of
[BEH-QD-323](#beh-qd-323-diagnostics-are-sampled-by-the-model-and-a-sample-that-changed-nothing-changes-nothing): a
sample that changed nothing changes nothing. This is the loop the README once claimed `runDiagnostics` was without React; it
was not, because the runner lacked the stop detection amendment 1.13 of
[ADR-QD-047](../decisions/047-a-headless-devtools-model.md) added.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.test.ts`, through the root (F12, F13, F15, F17, F24, F26) and
`packages/devtools/test/model/DiagnosticsFeed.stop.test.ts` (DX1 to DX7: a poll that interrupts itself is stopped, and
every interruption from outside states nothing).

## BEH-QD-638: The gates feed is the root's gate watch

> **Decision:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-365](../invariants.md#inv-qd-365-every-read-the-dock-runs-is-reachable-headless-and-none-the-root-exports-goes-unwatched)
>
> **Restated 2026-11-24 (CCR-QD-471).** `makeGatesFeed()` takes no argument and is unwatched and unhanded until `configure` hands it inputs; a `configure` in which no input moved reads no registry and calls no thunk, and a failed watch is retried by any `configure` ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing), [BEH-QD-733](#beh-qd-733-a-failed-watch-is-retried-by-any-configure-and-a-quiet-mend-waits-for-a-moved-input)). Restated by ADR-QD-192 (CCR-QD-471).

```ts
export const makeGatesFeed: () => Effect<GatesFeed, never, Scope>;
export interface GatesFeed {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => GatesSnapshot;
  readonly configure: (next: GatesFeedInputs) => void;
}
export interface GatesSnapshot {
  readonly registry: RegistryRead;
  readonly asked: AskedRead;
}
```

```
REQUIREMENT: The feed MUST be built in the caller's scope, and its snapshot MUST be
             `{ registry: RegistryRead, asked: AskedRead }`, both halves in one value.
REQUIREMENT: Nothing the host throws from the registry (`instances`, `subscribe`, the release
             handle) or the questions thunk MUST leave the feed. A throw from `instances`,
             `subscribe` or the thunk is a `Failed { reason }` in the snapshot; a release that
             throws is swallowed and not stated (BEH-QD-584). A listener given to the feed's own
             `subscribe` is the caller's: what it throws MUST NOT stop the feed's other listeners,
             and MUST be rethrown as BEH-QD-656 states (amended 2026-11-19, review iterations 2
             and 3, and 2026-11-20).
```

> **Amended 2026-11-20 (ARCH-111, CCR-QD-455).** A throw from a listener given to the feed's own `subscribe` no longer
> stops the others: every listener is called, and what they threw is rethrown afterwards, one value as itself and
> several as one `AggregateError` ([BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others),
> [ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md)).

This restates [BEH-QD-616](#beh-qd-616-one-feed-owns-the-gate-watch-and-the-questions-input) and
[BEH-QD-618](#beh-qd-618-a-questions-input-that-throws-is-stated-and-the-poll-keeps-running) for a
headless caller, who now builds the feed the dock model builds.

Pinned by `packages/devtools/test/model/GatesFeed.test.ts`, through the root.

## BEH-QD-639: One option shape configures the poll

> **Decision:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-366](../invariants.md#inv-qd-366-the-diagnostics-poll-has-one-option-shape-read-without-translation)
>
> **Restated 2026-11-24 (CCR-QD-471).** `DiagnosticsOptions` accepts `undefined` for each of its three fields, and an omitted field and one holding `undefined` are one field ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)). Restated by ADR-QD-192 (CCR-QD-471).
>
> **Restated 2026-11-25 (CCR-QD-475).** `DiagnosticsOptions` is declared in `Diagnostics.ts`, beside the reading and the `DiagnosticsSink` the engine takes: `runDiagnostics(sink, options)` reads the options unchanged ([BEH-QD-752](#beh-qd-752-the-poll-hands-each-sample-to-a-sink-and-the-feeds-sink-drops-a-superseded-runs-sample-before-it-folds)). Restated by ADR-QD-196 (CCR-QD-475).

```ts
export interface DiagnosticsOptions {
  readonly layer?: Layer.Layer<never, unknown> | undefined;
  readonly collector?: PortCallCollector | undefined;
  readonly intervalMillis?: number | undefined;
}
```

```
REQUIREMENT: `makeDiagnosticsFeed`, `useDiagnostics`, `MountDevtoolsOptions`' `diagnostics` input and the
             dock model's input MUST take `DiagnosticsOptions` unchanged, and `@qadi/devtools/react`
             MUST re-export the root's.
REQUIREMENT: `DiagnosticsOptions` MUST NOT be generic and MUST NOT carry `schedule`, and a layer with
             an unmet requirement MUST be refused at compile time.
REQUIREMENT: `DiagnosticsDockOptions` MUST NOT exist.
```

This is **Breaking** for `@qadi/devtools`: `<ROut, E>`, `schedule` and the `DiagnosticsDockOptions` name each become a
compile error. `schedule` goes because the feed restarts its poll when the interval changes, and a restart needs a value it
can compare.

Pinned by `packages/devtools/test/model/Diagnostics.tst.ts`, `packages/devtools/test/surface.tst.ts` and
`packages/devtools/test/model/Diagnostics.test.ts` (the interval override).

## BEH-QD-640: The runners are the feeds' engines, not the interface

> **Decision:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Scope:** [ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md) ·
> **Invariant:** [INV-QD-365](../invariants.md#inv-qd-365-every-read-the-dock-runs-is-reachable-headless-and-none-the-root-exports-goes-unwatched)
>
> **Restated 2026-11-25 (CCR-QD-475).** `makeDiagnosticsStore` and the `DiagnosticsStore` type do not exist: the engine takes a `DiagnosticsSink`, and the module that holds the reading and the engine is `Diagnostics.ts`. The root also refuses `foldReading`, `DiagnosticsSink` and `runDiagnostics`, pinned by `packages/devtools/test/surface.tst.ts`. The requirement below stays as written and is true of every name that exists ([BEH-QD-752](#beh-qd-752-the-poll-hands-each-sample-to-a-sink-and-the-feeds-sink-drops-a-superseded-runs-sample-before-it-folds)). Restated by ADR-QD-196 (CCR-QD-475).

```
REQUIREMENT: `makeTimelineStore`, `runSource`, `makeDiagnosticsStore`, `runDiagnostics`,
             `noDiagnostics` and the `DiagnosticsStore` type MUST NOT be importable from
             `@qadi/devtools` or `@qadi/devtools/react`.
```

Their modules stay, package-private, because the feeds are built on them. Adding a root name is one barrel line, one row in
`spec/overview.md` and one line in `test/surface.test.ts`, which gate 13 (`check-api-surface.mjs`) checks in both
directions.

Pinned by `packages/devtools/test/surface.test.ts`, `packages/devtools/test/surface.tst.ts` and
gate 14 (`check-package-install.mjs`), whose consumer builds a `makeTimelineFeed` from the packed root.

## BEH-QD-656: A throwing listener does not silence the others

> **Decision:** [ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md) ·
> **Scope:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-373](../invariants.md#inv-qd-373-every-listener-is-called-and-what-one-throws-is-never-swallowed)
>
> **Amended 2026-11-22 (ARCH-119, CCR-QD-464).** A derived store is built on `makeExternalStore`, its refresh one listener in
> each parent's set, so it is among the stores this section covers
> ([BEH-QD-697](#beh-qd-697-a-derived-store-notifies-once-per-change-before-the-listeners-added-after-it)).
>
> **Restated 2026-11-24 (ARCH-128, CCR-QD-473).** The rule is written once, as `callAll` in `ExternalStore.ts`, and the window
> between a feed's status and its work is closed: the work starts and the throw is rethrown after it
> ([BEH-QD-744](#beh-qd-744-the-work-a-status-announces-starts-whatever-a-listener-throws-on-that-status)).
>
> **Amended 2026-11-25 (ARCH-128, CCR-QD-473).** A listener's throw on a record the timeline read hands over, or on a
> sample the diagnostics poll hands over, ends that read or poll, and its status says `Stopped`
> ([BEH-QD-744](#beh-qd-744-the-work-a-status-announces-starts-whatever-a-listener-throws-on-that-status)).

```
REQUIREMENT: A notification of a store `@qadi/devtools` builds on `makeExternalStore`, the
             timeline, diagnostics and gates feeds' and every derived store among them, MUST
             call every listener in subscription order, whether or not one before it threw.
REQUIREMENT: After the last listener, the notification MUST throw nothing when no listener
             threw; the thrown value itself when exactly one did, `undefined` and `null`
             included; and otherwise one `AggregateError` whose `errors` are the thrown values
             in call order and whose message is exactly
             "More than one of the store's listeners threw."
REQUIREMENT: An `AggregateError` a listener throws MUST be kept as one value, never flattened.
REQUIREMENT: A listener's throw on a record the timeline read hands over, or on a sample the diagnostics
             poll hands over, MUST end that read or poll, and its status MUST say `Stopped`.
REQUIREMENT: A listener removed during a notification before its turn MUST NOT be called, and one
             added during it MUST be called in the same pass.
REQUIREMENT: The store MUST hold the new value before any listener runs, and keep it when one
             throws.
```

What a notification rethrows leaves through whatever published (`configure`, `restart`, a read, a tick or the host
registry's own notification), and the rest of that call does not run, except where the call is itself a run of steps,
which `callAll` (`ExternalStore.ts`, package-private) runs whole before it rethrows: a notification over its listeners, a
derived store's release over its parent releases, the timeline feed's `configure` over its two steps and the dock model's over its fifteen ([BEH-QD-741](#beh-qd-741-a-dock-configure-applies-every-input-whatever-a-listener-throws),
[BEH-QD-742](#beh-qd-742-what-the-steps-of-a-configure-threw-surfaces-once-after-the-last-step)). The window between a
feed's run `begin()` and its `fork()` is closed: a throw on the `Reading` the timeline feed publishes, on the `Starting`
the diagnostics feed publishes or on the `Running` a simulation run publishes is rethrown once the read, the poll or the
run has started, and a throw on a gates feed tick still ends its questions cadence, which is that run's own failure and
not a window. A throw on a publish from the diagnostics poll is stated as the poll's stop, and the `Stopped` is held even
when a listener throws on that publish too. A `configure` with a capacity other than the one the store holds publishes the
emptied timeline and then starts the read that refills it, from the same source or a new one: a throw on that publish
is rethrown once the read has started, so it stops no read, and a status listener's throw on the `Reading` that read
publishes over a `Stopped` is kept beside it, so both are rethrown as one `AggregateError`, the timeline listener's first.

> Superseded 2026-12-15 (CCR-QD-619): "…and the dock model's over its seven". `DockModel.configure`
> (`packages/devtools/src/model/DockModel.ts`) runs fifteen steps through `callAll` (BEH-QD-741).

Pinned by `packages/devtools/test/model/ExternalStore.test.ts` and `packages/devtools/test/model/ExternalStore.callAll.test.ts`
(the rule on its own), and through the root by
`packages/devtools/test/model/TimelineFeed.test.ts` (TF25 to TF29),
`packages/devtools/test/model/TimelineFeed.listeners.test.ts` (LF1 and LF2, a listener on the feed's own `timeline` that throws
on a backlog record or on a record of the live stream ends the read, its status says `Stopped` and no later record is accepted),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F30 to F32, F32 being the poll that a throw on its `Live` publish
ends, its status held `Stopped`), `packages/devtools/test/model/GatesFeed.test.ts` (G48 and G49) and
`packages/devtools/test/model/DockModel.listeners.test.ts` (DL20, a source whose records reach an always-throwing explorer
listener is read until the first of them, and the timeline's status says `Stopped`).

## BEH-QD-692: A throwing reporter is named by the option the caller passed

> **Invariant:** [INV-QD-387](../invariants.md#inv-qd-387-every-developer-signal-has-exactly-one-row-and-a-throwing-reporter-is-named-by-the-option-the-caller-passed), [INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome)
> **See:** [ADR-QD-184](../decisions/184-developer-signal-reporters-are-resolved-through-one-table.md)

```
REQUIREMENT: A reporter passed to core's `makeGateRegistry` as `onIdCollision` that throws
             MUST NOT throw out of the registry, and MUST leave its entries kept; one passed
             to `makeQadiAtoms` as `onGateIdCollision` that throws MUST be announced as
             `ReporterThrew` naming `onGateIdCollision`, once, in every environment, with the
             registry's entries kept.
```

The atom set resolves its own reporter under its own option and hands the registry one
already resolved, so each entry point names the option its caller passed and no throw is
contained twice. A direct `makeGateRegistry` caller whose reporter threw used to be told
about `onGateIdCollision`, an option it never passed.

> **Amended in CCR-QD-539 (2026-12-05).** `makeGateRegistry` is core's, which has no developer signals: it contains a
> reporter's throw and drops it (core has no console to announce it on), and `@qadi/react` no longer has a
> `makeGateRegistry` entry in its signal table. The announcement of a throwing `onGateIdCollision` is the atom set's,
> unchanged.

Pinned by `packages/react/test/GateRegistry.store.test.ts` ("a throwing collision
reporter is named by the option it was passed through": a throwing `onIdCollision` on
`makeGateRegistry` and a throwing `onGateIdCollision` on `makeQadiAtoms`, each in
development and in production, with both ids still listed) and the characterisation
`packages/react/test/DeveloperSignalReporters.test.tsx`.

## BEH-QD-696: A derived store recomputes exactly when a field of its key changes identity

> **Decision:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-389](../invariants.md#inv-qd-389-a-derived-store-recomputes-exactly-when-its-key-changes-and-does-nothing-after-its-scope-closes)

```
REQUIREMENT: A derived store (`makeDerivedStore`, `@qadi/devtools`'s package-private store
             computed from parent stores) MUST compute once when it is built and notify no
             listener; on each notification of a parent and each `refresh` it MUST read its
             key and recompute exactly when some own enumerable string-keyed field of either
             key differs by identity or is present on one side only.
```

```
REQUIREMENT: A key type with an optional field, an empty parent list and a compute that
             reads a field outside its key MUST each be a compile error.
```

A key is a record of the inputs a compute reads, and the store compares the two records field by field with one
comparison over their own enumerable string-keyed fields. A field that holds `undefined` on one side and is absent on the
other is a change, so a key that loses or gains a field recomputes. A field that is inherited, non-enumerable or
symbol-keyed is not part of the key and is not compared: a key whose only such field differs recomputes nothing, and a key
with an inherited enumerable field is equal to itself. The key is a thunk read on every trigger and not a value held at
construction, so a trigger that arrives after an input was assigned sees it: one `configure` that moves several inputs
publishes one recompute. A refresh serves a key input that is no parent.

Pinned by `packages/devtools/test/model/ExternalStore.test.ts`, `describe("makeDerivedStore")` ("the first compute runs at
construction and notifies no listener", "each field of a three-field key moved alone recomputes and notifies once", "a
one-field and a five-field key each recompute once when one field moves", "an unchanged key calls neither the compute nor
any listener", "a repeat trigger after a change calls neither the compute nor a listener", "a key that loses a field
holding undefined counts as changed", "a key that gains a field counts as changed", "a key that swaps a field for another
holding undefined counts as changed", "a key with an inherited enumerable field compares equal to itself", "a key differing
only in an inherited, non-enumerable or symbol-keyed field is equal" and "refresh recomputes once for a key input that is not
a parent"), and the three refusals by `packages/devtools/test/model/ExternalStore.tst.ts`. Specified in
ADR-QD-185 (CCR-QD-464).

## BEH-QD-697: A derived store notifies once per change, before the listeners added after it

> **Decision:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Scope:** [ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md) ·
> **Invariant:** [INV-QD-389](../invariants.md#inv-qd-389-a-derived-store-recomputes-exactly-when-its-key-changes-and-does-nothing-after-its-scope-closes)

```
REQUIREMENT: On a change of its key a derived store MUST compute, then commit the key, then
             set the value: a compute that throws MUST commit nothing and the next trigger
             MUST recompute; a compute that returns the held reference MUST notify nothing;
             a `refresh` from inside the store's own listener MUST notify once.
```

```
REQUIREMENT: A derived store MUST be subscribed to its parents in the order listed when it
             is built, so a listener added to a parent afterwards MUST hear the store's new
             value.
```

```
REQUIREMENT: The listeners of a derived store MUST follow
             [BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others), and
             what they throw MUST reach the parent's loop as one value.
```

A derived store is a store built on `makeExternalStore`, and its refresh is one listener in each parent's set, so a host
listener that throws silences neither the store's other listeners nor the parent's
([ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md)). It commits the key only after its
compute returned, so a compute that failed leaves the previous key and the next trigger retries it.

Pinned by `packages/devtools/test/model/ExternalStore.test.ts`, `describe("makeDerivedStore")` ("a compute that returns the
held reference notifies nothing", "a throwing compute commits nothing and the next trigger recomputes", "a listener that
calls refresh during its notification hears it once", "a listener added to either parent after construction reads the new
value", "one throwing listener: the rest run and the parent rethrows that value" and "two throwing listeners: the rest run
and the parent rethrows one AggregateError"). Specified in ADR-QD-185 (CCR-QD-464).

## BEH-QD-698: A derived store does nothing after its scope closes

> **Decision:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-389](../invariants.md#inv-qd-389-a-derived-store-recomputes-exactly-when-its-key-changes-and-does-nothing-after-its-scope-closes)

```
REQUIREMENT: After the scope that built a derived store closes, it MUST read no key, call no
             compute, release every parent, ignore `refresh` and keep its last snapshot.
REQUIREMENT: When a parent's `subscribe` throws while the store is being built, the build MUST
             fail with that throw as a defect and return no store, and closing the scope MUST
             release every parent subscribed before it.
REQUIREMENT: Closing the scope MUST release every parent even when a release throws, and MUST
             then fail the close with what was thrown: one value as itself, more than one as
             one `AggregateError` in release order.
```

The scope is the lifetime ([ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md)): a store
that kept reading after it would hold its parents and report a value for a model that no longer exists.

The finalizer is registered before the parents are subscribed, so a store that failed to build leaves nothing subscribed
once the scope closes. Until then every parent before the one that threw is still subscribed, and no store was returned.

A release that throws is not swallowed, as the gates feed swallows the release of a registry the host handed it
([BEH-QD-638](#beh-qd-638-the-gates-feed-is-the-roots-gate-watch)): every parent here is the package's own store, so a
release that throws is a defect in it, and the close is the place that can state it. The close runs every release and then
throws what they threw, the rule a store's listeners follow
([BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others)). A parent's `subscribe` must return a release
that cannot throw; every parent of the dock's seven derived stores is a store the package builds on `makeExternalStore`, whose release is a
`Set` delete.

> Superseded 2026-12-15 (CCR-QD-619): "…every parent of the dock's three stores is an `ExternalStore`…". The model builds
> seven derived stores (the rail, the shown reading, `questions`, `services`, `hydration`, `explanation` and `bounds`,
> `packages/devtools/src/model/DockModel.ts`), and each parent of each is the package's own store.

Pinned by `packages/devtools/test/model/ExternalStore.test.ts` ("after the scope closes nothing is read or computed and
each parent is released", "a parent whose subscribe throws leaves no earlier parent subscribed after close", "a release
that throws leaves no later parent subscribed and fails the close" and "two throwing releases fail the close with one
AggregateError holding both"). Specified in ADR-QD-185 (CCR-QD-464).

## BEH-QD-699: The dock model's five computed stores are derived stores

> **Decision:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-390](../invariants.md#inv-qd-390-the-dock-models-computed-stores-are-derived-stores-and-their-count-is-stated-once)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The `questions` store's key is the gates feed's snapshot alone: it holds neither the supplied questions nor the poll's flag,
> and the supplied list reaches the store through the feed ([BEH-QD-799](#beh-qd-799-the-questions-stores-key-is-the-gates-feeds-snapshot)).
> The requirement below is restated; it named the key as "the gates feed's snapshot, the supplied questions and whether the poll has not sampled" ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).
>
> **Restated 2026-11-25 (CCR-QD-475).** The shown reading is the four fields the poll samples laid under a supplied reading, and it holds no `questions`: the questions store's key reads a supplied list from the supplied reading, so one `configure` that hands a reading with questions publishes the shown reading once and the questions store once, as before ([BEH-QD-754](#beh-qd-754-diagnostics-carries-only-what-the-poll-samples-and-a-supplied-readings-questions-reach-the-gates-feed-beside-it)). Restated by ADR-QD-196 (CCR-QD-475).
>
> **Restated 2026-11-25 (CCR-QD-477).** The model has five derived stores: `hydration`, the questions tab's hydration block as a view of the shown reading ([BEH-QD-763](#beh-qd-763-the-hydration-store-is-one-moment-keyed-on-the-counts-and-the-unsampled-flag-by-identity)), joins them after `services`, and `configure` gains no step for it.

```
REQUIREMENT: The dock model's sightings rail (its key: the shown timeline and the held
             catalogue), shown reading (its key: the diagnostics feed's snapshot and the
             supplied reading), `questions` (its key: the gates feed's snapshot, and the declared
             policies while a guard is listed), `services` (its key: the wiring, the activity, the
             call log and whether the poll has not sampled), `hydration` (its key: the reading's
             hydration counts and whether the poll has not sampled), `explanation` (its key: the
             source's state, the shown timeline, its status, the sampled diagnostics, the supplied
             reading, the guards listed and the silence window) and `bounds` (its key: the plain
             counts of the stores it reports) MUST be derived stores, built in that order.
```

> Superseded 2026-12-15 (CCR-QD-619): the requirement named five derived stores, `questions` keyed on the gates feed's
> snapshot alone. `packages/devtools/src/model/DockModel.ts` builds seven: `explanation` (ADR-QD-242) and `bounds`
> (ADR-QD-241) after `hydration`, and the `questions` key holds the declared policies while a guard is listed (BEH-QD-920,
> ADR-QD-239).

```
REQUIREMENT: `configure` MUST refresh the shown reading after it configured both feeds, and a
             model whose scope closed MUST merge no reading a later `configure` hands it.
```

The key reads the model's inputs after `configure` assigns them, so one `configure` that moves the registry and the reading
publishes one join, and a model that was closed takes in nothing, as the two stores built on feeds already did.
`DockModel` itself holds no last key, no closed state and no subscription of its own for any of the seven. The rail is the one the model keeps and does not expose, so it is not among the twenty-six stores
[BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once) lists, and `sightings` reads it
([BEH-QD-743](#beh-qd-743-the-sightings-rail-is-a-derived-store-so-a-record-moves-its-readers-whatever-a-listener-throws)).

> Superseded 2026-12-15 (CCR-QD-619): "…for any of the five. The rail … is not among the eleven stores". The model has
> seven derived stores, and BEH-QD-700 lists twenty-six stores.

Pinned by `packages/devtools/test/model/DockModel.test.ts` ("the diagnostics store moves once per key field and not for
gates or questions", "the questions store moves once per key field", "the services store moves once per key field" and
"a model whose scope closed merges no reading a later configure hands it"; M57 to M60, the hydration store, which holds
its first view and moves once per key field) and
`packages/devtools/test/model/DockModel.characterisation.test.ts`; the rail is pinned by
`packages/devtools/test/model/DockModel.listeners.test.ts` (DL15, DL16). Specified in ADR-QD-185 (CCR-QD-464), and the
rail in ADR-QD-194 (CCR-QD-473), and the hydration store in ADR-QD-198 (CCR-QD-477).

## BEH-QD-726: A timeline store resizes itself and answers whether it did

> **Decision:** [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-401](../invariants.md#inv-qd-401-a-capacity-the-timeline-refuses-changes-nothing)

```ts
export interface TimelineStore {
  readonly resize: (capacity: number) => boolean;
}
```

```
REQUIREMENT: `resize(capacity)` MUST build the new empty timeline through `emptyTimeline` before any
             field of the store moves, so a capacity the timeline refuses throws its error and
             leaves the timeline, a pause's frozen view and the subscribers untouched, with
             nothing published.
REQUIREMENT: The capacity the store already holds MUST answer `false`, publish nothing and keep the
             entries and a pause.
REQUIREMENT: Any other capacity MUST empty the timeline at the new bound, release a pause, publish
             once and answer `true`.
REQUIREMENT: What a listener throws on that publish MUST be rethrown after the change is made, as the
             store's listeners' throws always are.
REQUIREMENT: `clear` MUST empty the timeline at the capacity the store holds.
```

The store compares the number it is given with its timeline's own `capacity`, so a caller that omits a capacity and one
that passes `DEFAULT_TIMELINE_CAPACITY` ask for one bound. A resize publishes with `publish` and not `set`, so a second
subscription that reads `isPaused` hears a pause's release even where the emptied snapshot would compare equal to the
old one. `clear` takes the bound from the timeline and not from an option the store was built with, so a clear after a
resize keeps the bound it was resized to. A listener's throw leaves with whatever published, one value as itself and
several as one `AggregateError` ([BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others)).

Pinned by `packages/devtools/test/model/TimelineStore.test.ts` (the `resizing` describe, and "a clear after a resize
keeps the capacity it was resized to") and `packages/devtools/test/surface.tst.ts` ("a timeline store resizes itself and
answers whether it did"). Specified in ADR-QD-191 (CCR-QD-470).

## BEH-QD-727: A timeline feed holds one store for its life

> **Decision:** [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-402](../invariants.md#inv-qd-402-a-timeline-feed-hands-its-host-one-store-for-its-life)

```
REQUIREMENT: `feed.timeline` MUST be the store the feed's read feeds, and the same object from the
             feed's build until its scope closes.
REQUIREMENT: A capacity change MUST be that store's `resize`, so a subscription taken before it hears
             the emptied timeline once; the feed MUST read its source again when the store resized
             or the source moved, and not otherwise.
REQUIREMENT: The idle timeline a hook returns before its feed exists MUST answer every `resize` with
             `false` and change nothing.
```

The feed builds one store at the effective capacity and returns it, with no second store fed by a listener and no
forwarder restating the store's members, so what a host holds cannot drift from what the read feeds. An omitted capacity
and `DEFAULT_TIMELINE_CAPACITY` are one bound, so moving between them keeps the timeline and reads nothing again. A
capacity change while paused releases the pause and shows the emptied live timeline. `idleTimeline` is inert: it is
never paused and never fed, so `accept`, `clear`, `resize` and `setPaused` do nothing.

Pinned by `packages/devtools/test/model/TimelineFeed.test.ts` (TF33, an omitted capacity and the default are one bound;
TF34, one object for the feed's life, so a listener added before two capacity changes hears each emptied timeline once;
TF35, a capacity change while paused releases the pause; TF36, the idle timeline answers any resize with `false`),
`packages/devtools/test/model/DockModel.test.ts` (M11) and `packages/devtools-ui/test/ported/Lifetimes.test.ts` (L3,
a capacity change keeps the store and reads the source again into the new bound). Specified in ADR-QD-191 (CCR-QD-470).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/TimelineLifetime.test.tsx`"; the dock's React tests
> moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`TimelineLifetime.test.tsx`: one file with the diagnostics
> lifetimes).

## BEH-QD-728: A capacity the timeline refuses changes nothing in configure

> **Decision:** [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-401](../invariants.md#inv-qd-401-a-capacity-the-timeline-refuses-changes-nothing)

```ts
// Package-private: the dock model and the timeline feed share it, and the root does not export it.
export function effectiveCapacity(capacity: number | undefined): number;
```

```
REQUIREMENT: The timeline feed's `configure` and the dock model's `configure` MUST check the capacity
             before any input moves. A capacity the timeline refuses MUST throw `emptyTimeline`'s
             error and leave the feed's inputs, its timeline, its read and a later `restart` as they
             were, and in the dock the sightings rail and the roles, the ports, the gates feed and
             the diagnostics feed as well.
REQUIREMENT: A `configure` after a refused one MUST compare with the inputs the feed or the dock
             held, not with the ones the refused call carried.
REQUIREMENT: Past the check, what a timeline listener throws on the capacity change MUST be rethrown
             only after the feed has started its read, and after the dock has applied every other
             input of that `configure`.
```

The rule is stated once, in `emptyTimeline`: a non-negative integer, or its error. Both `configure`s reach it through
`effectiveCapacity`, which reads an omitted capacity as `DEFAULT_TIMELINE_CAPACITY` and returns the bound the number
means, so neither holds a check of its own and a refusal is told from a listener's throw by position, never by reading
the error. The feed's `configure` returns first for a feed whose scope has closed, as it did before the check; then the
check; then the inputs are assigned, and `callAll` runs `resize` and then the read of the held source, which starts when
the store resized or the source moved. The dock's `configure` checks and assigns its held inputs, and runs its fifteen steps through `callAll`, the timeline feed's `configure` first
([BEH-QD-741](#beh-qd-741-a-dock-configure-applies-every-input-whatever-a-listener-throws)). Past the check a step throws
only from a listener on a publish it has already made, so that throw is rethrown once the rest is applied, as one
throwing listener never silences the rest
([BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others)).

> Superseded 2026-12-15 (CCR-QD-619): "…runs its seven steps through `callAll`, the timeline feed's `configure` first and
> then the rail, the roles, the ports, the gates feed, the diagnostics feed and the shown reading". BEH-QD-741 lists the
> fifteen steps `DockModel.configure` runs.

Pinned by `packages/devtools/test/model/TimelineFeed.test.ts` (TF27, TF30 and TF31: a listener that throws on a
capacity-only change stops no read, a refused capacity changes nothing so a later `configure` compares with the inputs
the feed held, and a `restart` after it reads the source the feed held) and
`packages/devtools/test/model/DockModel.test.ts` (M55, a refused capacity changes nothing in the dock, and M56, a
listener's throw is rethrown once the dock has applied the rest), and for every other store a `configure` notifies by
`packages/devtools/test/model/DockModel.listeners.test.ts` (DL1 to DL9 and DL21, and DL10 for the lens, which a `configure` never
notifies). Specified in ADR-QD-191 (CCR-QD-470), and the
`callAll` that runs the steps in ADR-QD-194 (CCR-QD-473).

## BEH-QD-730: The hand-fed timeline store follows its capacity option

> **Decision:** [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-401](../invariants.md#inv-qd-401-a-capacity-the-timeline-refuses-changes-nothing)

```
REQUIREMENT: `useTimelineStore` MUST build its store at its `capacity` option, or at
             `DEFAULT_TIMELINE_CAPACITY` when it is omitted, and keep that one store for its life.
REQUIREMENT: It MUST call the store's `resize` from a layout effect keyed on the store and the
             capacity, never during render, so a changed capacity empties the store at the new bound
             and releases a pause before the next paint.
REQUIREMENT: A re-render with the same capacity, or with none after none, MUST change nothing.
```

The hook's first run of that effect is a no-op, because the store was built at that bound. Its reading is the hand-fed one
([BEH-QD-519](#beh-qd-519-a-defect-stops-the-timeline-visibly-and-a-restart-resumes-it)): always `Reading`, with an inert
`restart`.

Pinned by `packages/devtools/test/react/useTimeline.test.tsx` (UT4, a changed capacity empties the hand-fed store at the
new bound and keeps the store; UT5, a re-render with the same capacity, or with none after none, keeps the hand-fed
entries). Specified in ADR-QD-191 (CCR-QD-470).

## BEH-QD-731: The feeds and the dock model are built with no inputs

> **Decision:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Scope:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)

```
REQUIREMENT: `makeDiagnosticsFeed` and `makeGatesFeed` MUST take no argument, `makeTimelineFeed`
             and `makeDockModel` MUST take only their build options (`TimelineFeedOptions`,
             `DockModelOptions`), which hold no input, and `configure` MUST be the only way inputs
             arrive.
REQUIREMENT: A bare build MUST equal the build handed the empty input: the timeline feed reads no
             source and is hand-fed, the diagnostics feed is `Off`, the gates feed is unwatched and
             unhanded, and the dock model reads in every store what an empty input read.
REQUIREMENT: A bare build followed by `configure(i)` MUST reach the state a build handed `i` reached.
```

> Superseded 2026-12-15 (CCR-QD-619): "`makeTimelineFeed`, `makeDiagnosticsFeed`, `makeGatesFeed` and `makeDockModel` MUST
> take no argument". `makeTimelineFeed(options?: TimelineFeedOptions)` and `makeDockModel(options?: DockModelOptions)`
> take the frame effect (and the model its pin storage) at construction, which no `configure` changes;
> `packages/devtools/test/surface.tst.ts` pins `Parameters<typeof makeTimelineFeed>` as `[options?: TimelineFeedOptions]`
> and the other two feeds' as `[]`.

A bare feed is not a third state beside "configured" and "configured with nothing": the timeline feed starts no read and
shows what the empty source showed, and the diagnostics feed is the feed handed `undefined`, which is off. A host
builds in its own scope and then hands its inputs over, so a build and a later `configure` cannot disagree about
what an input means. `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed` are root exports, so the missing
argument is a published signature change; `makeDockModel` is a root export too (BEH-QD-930). A headless host configures a
feed before it subscribes, so it hears nothing it did not ask for
([BEH-QD-735](#beh-qd-735-the-docks-inputs-are-stated-once-and-a-reader-subscribed-before-the-first-configure-hears-that-configure)).

> Superseded 2026-12-15 (CCR-QD-619): "`makeDockModel` is package-private (ADR-QD-099)." `packages/devtools/src/index.ts`
> exports it since ADR-QD-241.

Pinned by `packages/devtools/test/model/ConfigureRule.test.ts` (CR3, CR8, CR13 and CR19, a bare build shows what an empty
input showed and configuring an empty input right after it changes nothing; CR4, CR9, CR14 and CR20, each input moved alone
makes the feed or the store it reaches react), `packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts`
(C1 to C3, the dock's first read after the mount holds only its configured state, mounted once and mounted again),
`packages/devtools/test/surface.tst.ts` ("each feed is built in a scope and fails with nothing", the timeline feed's `Parameters` pinned as `[options?: TimelineFeedOptions]` and the other two as `[]`) and gate 14 (`scripts/check-package-install.mjs`), whose packed consumer builds each public
feed bare and pins the timeline feed's `Parameters` as its options and the other two as `[]`. Specified in ADR-QD-192 (CCR-QD-471).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242); it read "(C1 to C3, the dock's first
> commit holds only its configured state, plain and under StrictMode)"; it read "the three public feeds' `Parameters`
> pinned as `[]`)"; it read "pins each constructor's `Parameters` as `[]`".

## BEH-QD-732: A configure in which no input moved changes nothing

> **Decision:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)

```
REQUIREMENT: A `configure` in which no field moved, after the inputs are normalised, MUST publish
             nothing, restart nothing and read no host code, whether it is handed the same record
             or a fresh record holding the same fields; the retry of a failed watch
             (BEH-QD-733) is the one exception.
REQUIREMENT: An omitted field and a field holding `undefined` MUST be one field.
REQUIREMENT: A capacity MUST compare by the bound it means, so an omitted capacity, an `undefined`
             one and `DEFAULT_TIMELINE_CAPACITY` are one bound.
REQUIREMENT: The diagnostics options' presence MUST be a transition of its own: `{}` and
             `{ layer: undefined }` are the same "on", `undefined` is "off", and `configure(undefined)`
             on a feed that is off MUST publish nothing.
REQUIREMENT: Each field of each input type MUST be compared by identity, and a field moved alone
             MUST make the feed or the store it reaches react.
```

> **Note (CCR-QD-520).** Structural ("deep") identity for these inputs, carried as future work since v1.9, is
> closed as decided by ADR-QD-192: a registry, a thunk or a source cannot be compared structurally, and a deep
> comparison of the rest would hide a host that rebuilds an object each render. A host that configures on every
> render memoises each input (hoisted, or `useMemo`), so a rebuilt object is not read as a move.

The rule is one comparison, `sameFields` in `ExternalStore.ts`, over one complete record per input type
(`completeTimelineInputs`, `completeDiagnosticsOptions`, `completeGatesInputs` and `completeDockInputs`); values compare
with `===`, and a field present on one side only is a change. `sameFieldsOrAbsent` is its form for an input that may be
absent: absent equals only absent, and two present inputs compare with `sameFields`. A host that configures the dock on
every commit therefore runs no host code that its inputs did not move: a registry's `instances()`, a questions thunk
and a source are each read only when their input moved
([INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)).
A capacity the timeline refuses still throws before anything moves
([BEH-QD-728](#beh-qd-728-a-capacity-the-timeline-refuses-changes-nothing-in-configure)).

Pinned by `packages/devtools/test/model/ConfigureRule.test.ts` (CR1, CR6, CR11 and CR16, a fresh literal holding the same
fields publishes nothing, starts nothing and reads no host code; CR2, CR12, CR17 and CR23, an omitted field equals one
holding `undefined`; CR2 and CR18, a capacity compares by its bound; CR7, the presence of the diagnostics options is a
transition of its own; CR4, CR9, CR14 and CR20, each input moved alone reacts),
`packages/devtools/test/model/ExternalStore.test.ts` (`sameFields` and `sameFieldsOrAbsent`, which keep the two cases that a
field on one side only and a field swapped for one holding `undefined` are changes) and
`packages/devtools-ui/test/ported/DockRegistryReads.test.ts` (a re-render with a fresh inputs record holding the same fields
reads and subscribes nothing, and one that moves an input of the gates feed reads the registry once).
Specified in ADR-QD-192 (CCR-QD-471).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DockRegistryReads.test.tsx`"; the dock's React tests
> moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-733: A failed watch is retried by any configure, and a quiet mend waits for a moved input

> **Decision:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Scope:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The paragraph below said the gates feed returns early on a comparison
> written over its own held and wanted inputs. The feed supplies that comparison as the rule's sameness, `(a, b) =>
> sameFields(a, b) && watchFailure === undefined`, and the prologue's `configure` returns on it before it writes the held
> inputs ([BEH-QD-811](#beh-qd-811-the-configure-prologue-holds-each-feeds-inputs)). The requirements are unchanged.

```
REQUIREMENT: A `configure` on a gates feed whose `subscribe` threw MUST subscribe again, with the
             same registry or another, even when no input moved.
REQUIREMENT: A registry that mends without announcing MUST stay `Failed` until it announces, until
             a tick whose questions changed joins it, or until a `configure` that moves an input
             reads it.
```

The rule of [BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing) answers "did an input move?", and a
failed subscription has no other way back than a second subscribe, which must fire when nothing moved. So the gates feed's
sameness is `(a, b) => sameFields(a, b) && watchFailure === undefined`, which the prologue returns early on, and the retry
is the one stated exception rather than a sentinel written into the rule. The exception is narrow: a registry whose `subscribe` keeps throwing is subscribed
again once per `configure`, and a registry that works is subscribed once. A registry that mended quietly is not read by a
`configure` that moves nothing, because that read would run host code a host that configures on every commit never asked
for; a `configure` that moves an input, the `intervalMillis` for one, reads it
([BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope)).

Pinned by `packages/devtools/test/model/GatesFeed.test.ts` (G43, a registry whose `subscribe` threw is subscribed again by a
`configure` with the same registry; G44, whose last stanza holds that a registry that mended without announcing stays
`Failed` after a `configure` with the same inputs and is read after one that moves `intervalMillis`),
`packages/devtools-ui/test/ported/QuestionsPanel.feed.characterisation.test.ts` (case 13, a silent mend is not read by a
re-render with unchanged inputs) and `packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts` (C4, a registry whose `subscribe` throws is read as failed in every read and subscribed once, and twice when the dock is mounted again, the owner's approved value of 2026-12-06).
Specified in ADR-QD-192 (CCR-QD-471).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242); it read "(C4, a registry whose `subscribe` throws is read as failed in
> every commit and retried once per build)".

## BEH-QD-734: The hooks configure inside the scoped build

> **Decision:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)

```
REQUIREMENT: `useDockModel`, `useTimeline` and `useDiagnostics` MUST configure the value inside the
             scoped build, before any reader commits it, so no reader sees an unconfigured value.
REQUIREMENT: A change of the inputs record's identity MUST configure the value again, and the same
             record MUST configure nothing more.
REQUIREMENT: A remount or an `Activity` reveal MUST rebuild the value configured with the inputs of
             the latest committed render.
REQUIREMENT: A first `configure` that throws MUST close the scope, publish nothing and reach the
             error boundary as the original error.
REQUIREMENT: A healthy gate registry MUST be read once by a mounted dock, and twice when the dock is
             mounted, unmounted and mounted again; a registry whose `subscribe` throws MUST be read
             never, and subscribed once and, mounted again, twice.
```

> Superseded 2026-12-15 (CCR-QD-619): "A healthy gate registry MUST be read once by a dock built through `useDockModel`,
> and twice under StrictMode; a registry whose `subscribe` throws MUST be read never, and subscribed twice and, under
> StrictMode, three times." The dock is the island's mount (`mountIsland`), which builds and configures the model before
> it returns; the hook retried a failed `subscribe` once and the mount subscribes once, so the counts are 1 and 2 (the
> owner's decision of 2026-12-06, `packages/devtools-ui/test/ported/DockRegistryReads.test.ts`). `useDockModel` stays
> package-private in `packages/devtools/src/react/`, and no test pins its counts.

The hooks are written on one package-private hook, `useConfigured`: `useScoped`'s build with the value's `configure` tapped
onto it, and a layout effect on the value and the inputs record that configures again after a commit in which the record
changed identity. The hook decides nothing about whether an input moved, and the value's own rule makes the second call a
no-op when nothing did ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)). The latest inputs
reach a rebuild through the render's own closure, with no ref, which rests on React running an effect with its latest
closure. The code before ADR-QD-192 built each value with its inputs and configured it again in a second effect, so a healthy
registry was read twice and three times under StrictMode; the counts above are the ones a configure that moves nothing
leaves.

Pinned by `packages/devtools/test/react/useConfigured.test.tsx`, which runs over a double that carries its own `configure`
(U1, the first commit a child makes reads the value already configured; U2, a first configure that throws closes the scope
and reaches the boundary as itself; U3, a new inputs record configures once more and the same record configures nothing
more; U4, a value hidden, handed new inputs and shown again is rebuilt configured with them, also under StrictMode),
`packages/devtools/test/react/useConfigured.tst.ts` ("the three values each have configure over their own inputs"; "the
three hooks keep their return types"; "a value with no configure is refused, and its twin with configure is accepted"),
`packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts` (C1 to C11, the model's first read after the mount, mounted once and mounted again, after a `configure` that replaces the inputs, and a first configure that throws) and `packages/devtools-ui/test/ported/DockRegistryReads.test.ts` ("a healthy registry is read once under
the hook and twice under StrictMode", "a registry whose subscribe throws is subscribed again by each build and read
never"). Specified in ADR-QD-192 (CCR-QD-471).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`",
> "`packages/devtools/test/react/DockRegistryReads.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui`
> (phase 122, ADR-QD-242); it read "(C1 to C11, the first commit of the dock and of the feed hooks, plain and under
> StrictMode, the first commit after each of three `Activity` reveals, and a first configure that throws)".

## BEH-QD-735: The dock's inputs are stated once, and a reader subscribed before the first configure hears that configure

> **Decision:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-404](../invariants.md#inv-qd-404-every-input-field-is-compared-or-the-package-does-not-compile)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The dock has nine inputs and eleven props: `questionsIntervalMillis` is the ninth
> ([BEH-QD-850](#beh-qd-850-the-questions-have-their-own-cadence)). `feedInputsOf` no longer carries the diagnostics interval to
> the gates feed and carries the reading's questions there. The questions store hears 1 notification of a first `configure`
> whether the poll is still building or has built, because no poll status reaches it; the other stores' counts are
> unchanged. The counts below are restated; the notes under this one are the text as it was.
>
> **Restated 2026-11-24 (ARCH-128, CCR-QD-473).** The explorer and the simulation hear 2 where they heard 3, because the
> sightings rail is published once for a `configure` that moves the capacity and the catalogue
> ([BEH-QD-743](#beh-qd-743-the-sightings-rail-is-a-derived-store-so-a-record-moves-its-readers-whatever-a-listener-throws)),
> and the dock holds no comparison of its own.
>
> **Restated 2026-11-25 (ARCH-132, CCR-QD-477).** The counts include the hydration store, which hears one notification while the
> diagnostics layer is still building and two once it has built.

```
REQUIREMENT: The dock model's inputs MUST be stated once, as `DockModelInputs`' twelve fields, and
             every `MountDevtoolsOptions` option that hands one over MUST be typed from that field
             (`DockModelInputs["source"]` and the rest), so no other type restates an input.
REQUIREMENT: The dock's inputs MUST be mapped onto the three feeds' inputs in one place,
             `feedInputsOf`, which carries `questionsIntervalMillis` and the held reading's
             questions to the gates feed and the diagnostics options' interval to the poll alone.
REQUIREMENT: A field added to an input type MUST fail the compile until the one normaliser that
             lists the fields names it.
REQUIREMENT: A reader subscribed to a bare dock's stores before its first `configure` MUST hear that
             `configure`'s publishes, and the end state MUST equal the one a configure before the
             subscription reaches.
```

> Superseded 2026-12-15 (CCR-QD-619): "`MountDevtoolsOptions` MUST be the dock model's inputs, `DockModelInputs`, plus the
> host's own two props, `unknownParents` and `onInvalidate`, and the island's `shell` options, and no other type MUST
> restate the nine inputs." `DockModelInputs` holds twelve inputs (`grants`, `subjects` and `commands` added by
> ADR-QD-246, ADR-QD-248 and BEH-QD-1075), and `MountDevtoolsOptions` (`packages/devtools-ui/src/Options.ts`) is the
> island's own eighteen options, nine of them typed from `DockModelInputs`' fields; it has no `unknownParents`.

`DockModelInputs` is exported from `@qadi/devtools`' root (BEH-QD-930). `DockModel.configure` maps its inputs through
`feedInputsOf` for each feed's step and runs its fifteen steps through `callAll` in the dock's order
([BEH-QD-741](#beh-qd-741-a-dock-configure-applies-every-input-whatever-a-listener-throws)), so the order is written once and each feed's rule decides whether it restarts. The dock compares nothing of its own: every
step runs on every `configure` and relies on the guard its target already has, the rail's refresh included, so the catalogue
is not compared by the dock.

> Superseded 2026-12-15 (CCR-QD-619): "`DockModelInputs` is package-private; the packed declaration file names it through
> `MountDevtoolsOptions`, so no entry is added to the export list. … runs its seven steps through `callAll` in the dock's
> order, the timeline first, then the rail, the roles, the ports, the gates, the diagnostics and the shown reading's
> refresh". `packages/devtools/src/index.ts` exports `DockModelInputs`, and `DockModel.configure` runs fifteen steps.

A reader attached to a bare dock before its first `configure` hears what that `configure` publishes, where a dock
built with its inputs published nothing to anyone. The counts are, in the order timeline, dock, explorer, simulation, roles,
diagnostics, timeline status, questions, services, hydration and lens: 2, 2, 2, 2, 0, 1, 0, 1, 1, 1 and 0 while the diagnostics layer is
still building, and a layer that builds at once adds the poll's `Live` publish to the diagnostics, services and
hydration stores, which hear 2, 2 and 2, while the questions store keeps its 1 and the lens hears none in either case. A React reader never sees them, because the hook configures before it publishes; a headless
host that subscribes first and configures after does, and so configures before it subscribes.

Pinned by `packages/devtools/test/model/ConfigureInputs.tst.ts` (a golden `Required<…>` pin per input type, the dock's
included with the return types of `completeDockInputs` and `feedInputsOf`, and a record literal missing one field, refused,
beside its accepted twin), `packages/devtools-ui/test/surface.tst.ts` ("MountDevtoolsOptions is exactly the eighteen options of the preset, each typed from its source (ADR-QD-245, ADR-QD-247, ADR-QD-248, ADR-QD-249)"), `packages/devtools/test/model/ConfigureRule.test.ts` (CR22, a reader subscribed to eleven of the stores of a bare dock before its first configure hears the counts above, the lens none of them; CR24, a complete dock record maps onto its feeds, each
with its own interval, the questions' reaching the gates and the diagnostics' the poll alone) and gate 14 (`scripts/check-package-install.mjs`), whose packed consumer types its mount options as `MountDevtoolsOptions` literals. Specified in ADR-QD-192 (CCR-QD-471).

> Superseded 2026-12-15 (CCR-QD-619): it read "`packages/devtools/test/surface.tst.ts` ("the dock takes nine model inputs
> and two host props, each accepting undefined")"; it read "(CR22, a reader subscribed to each of the eleven stores of a
> bare dock"; it read "whose packed consumer passes a literal of the dock's eleven props".

## BEH-QD-736: The lens is a headless session, and a no-op publishes nothing

> **Decision:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-405](../invariants.md#inv-qd-405-the-lens-snapshot-admits-no-pick-while-picking-and-at-most-one-drawn-guard-while-picking)

```
REQUIREMENT: The highlight lens MUST be a headless session, `makeLensSession()`, that takes no scope and no
             input. Its snapshot MUST be `Idle`, holding the guards drawn and the guard picked, or
             `Picking`, holding at most the one guard under the pointer and no pick.
REQUIREMENT: The session MUST have six commands, `toggle`, `hover`, `choose`, `cancel`, `highlight` and
             `takeReveal`, and each MUST move the snapshot as the table below says.
REQUIREMENT: A command MUST publish only when it changes the snapshot, and a command that changes nothing
             MUST leave the snapshot's reference as it was. `takeReveal` MUST publish nothing.
REQUIREMENT: `choose` MUST answer whether the click it was given is consumed, and MUST answer `true` only
             when it moved the lens from `Picking` to `Idle` with a pick.
REQUIREMENT: A highlight asked for while picking MUST end picking and draw the guards asked for.
REQUIREMENT: A hover over the guard already drawn MUST publish nothing.
```

The snapshot is a closed two-arm union built with `Data.taggedEnum`, read through `pickedOf` and `isPicking`. A
`Picking` snapshot has no `picked` member, so a pick while picking cannot be written, and its drawn set is the empty
tuple or a one-tuple, so two drawn guards while picking cannot be written either
([INV-QD-405](../invariants.md#inv-qd-405-the-lens-snapshot-admits-no-pick-while-picking-and-at-most-one-drawn-guard-while-picking)).
`makeLensSession` is package-private; `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking` are exported from
`@qadi/devtools`' root, so a host drives the model's lens
([BEH-QD-931](#beh-qd-931-the-lens-is-driven-through-the-model-and-its-constructor-stays-private)).

> Superseded 2026-12-15 (CCR-QD-619): "The session is package-private and is in neither barrel." ADR-QD-241 exported the
> session's type, its snapshot and its two reads from the root (`packages/devtools/src/index.ts`); the constructor stays
> private.

| Command | From `Idle { h, p }` | From `Picking { h }` | Answers |
| ------- | -------------------- | -------------------- | ------- |
| `toggle()` | `Picking { [] }`, the reveal disarmed | `Idle { [], undefined }` | nothing |
| `hover(id)` | nothing | `Picking { [id] }`, or `Picking { [] }` for `undefined`; the guard already drawn, nothing | nothing |
| `choose(id)` | nothing | a guard: `Idle { [], id }` with the reveal armed for it; `undefined`: nothing | `true` only for the move to `Idle` with a pick |
| `cancel()` | `Idle { [], p }`; nothing is published when nothing is drawn; the reveal is disarmed either way | `Idle { [], undefined }` | nothing |
| `highlight(ids)` | `Idle { ids, p }`; the same elements in the same order, nothing is published; the reveal is disarmed either way | `Idle { ids, undefined }`, ending picking | nothing |
| `takeReveal(id)` | `true` once, when armed for `id` | the same | a boolean, and never a publish |

A highlight asked for while picking ends picking because the dock is not inside a guard, so its highlight button's
click goes through the capture listener, and a lens that stayed on would have its drawing wiped by the next pointer move
over the dock. A hover over the drawn guard publishes nothing, so the panel does not render and the overlay element is
not replaced on each pointer move. There is no `clear` command: "draw nothing" is `highlight([])` while idle and
`hover(undefined)` while picking, and `cancel()` is the other way to an empty drawing. `hover` and `choose` from `Idle`
are reached only headlessly, or by a script that dispatches a second event in the click's task, because the listeners come
off within that task, before a user's next pointer event; the session is pinned so that an idle lens fails closed whoever
sends them.

Pinned by `packages/devtools/test/model/LensSession.test.ts`: "a new session is idle, draws nothing and holds no pick";
"toggle from idle enters picking with nothing drawn and drops the pick; toggle while picking returns to idle with
nothing drawn and nothing picked"; "a hover while idle changes nothing and publishes nothing; a hover while picking
draws the guard under the pointer, or nothing; a hover over the guard already drawn publishes nothing"; "a choose while
idle consumes nothing and publishes nothing; a choose over nothing while picking consumes nothing and keeps picking; a
choose over a guard while picking consumes the click, picks it and leaves picking"; "cancel while picking returns to
idle with nothing drawn and nothing picked; cancel while idle clears the drawing and keeps the pick; cancel while idle
with nothing drawn publishes nothing"; "highlight while idle draws the guards asked for and keeps the pick; highlight
with the same guards publishes nothing; highlight with the same guards in another order publishes; highlight while
picking ends picking and draws the guards asked for"; "highlight with no guards while idle draws nothing and keeps the
pick"; "a published snapshot keeps the array it was given"; "a repeated cancel, hover or highlight publishes once"; "a
command run from inside a listener sees the snapshot already published"; "pickedOf reads the pick of an idle snapshot
and nothing while picking; isPicking is true only while picking"; "a listener told of a pick can take its reveal";
and the property "a command publishes exactly when the snapshot changes", which also holds that `choose` answers `true`
exactly when it changed the snapshot. Specified in ADR-QD-193 (CCR-QD-472).

## BEH-QD-737: A click is consumed only by a pick that found a guard, decided in the capture listener

> **Decision:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-405](../invariants.md#inv-qd-405-the-lens-snapshot-admits-no-pick-while-picking-and-at-most-one-drawn-guard-while-picking)

```
REQUIREMENT: While the lens's overlay is open (picking, a highlight, or a pick's popover), the driver
             (`lens/Driver.ts`) MUST hold three document listeners, a `pointermove` and a `keydown`
             listener and a `click` listener in the capture phase, beside a passive `scroll` listener
             in the window's capture phase and a `resize` listener, and while nothing is drawn it MUST
             hold none.
REQUIREMENT: A click MUST be swallowed only when `choose` answered `true` for the guard under it, decided
             synchronously inside the capture listener. A click over no guard MUST reach the page and leave
             picking on, and an idle lens MUST swallow none, except while a pick's popover is open,
             where a click on another guard picks it, moves the one popover to it and is swallowed.
REQUIREMENT: Swallowing a click MUST cancel its default action and stop its propagation, so a picked link
             is not followed and a picked submit button does not submit.
REQUIREMENT: A click for which `choose` moved the pick MUST be swallowed even when a subscriber to the lens
             throws while being told of the pick, and the adapter MUST NOT catch the subscriber's
             failure.
REQUIREMENT: A click that reports a pointer (`detail` above zero) MUST be placed by its coordinates. A click
             that reports none, as one made from the keyboard does, MUST be placed by the guard that
             contains the element it was made on, and falls back to its coordinates only when its target
             is not an element.
REQUIREMENT: The listeners MUST be keyed on whether the lens is picking and on the two stores they read,
             and not on the guards those stores list: each handler reads the listed guards when its
             event arrives, so a change in the listed guards while picking MUST add no listener and
             remove none.
```

> Superseded 2026-12-15 (CCR-QD-619): "…and an idle lens MUST swallow none." With a pick's popover open the session is
> idle and a click on another guard picks it again (`Driver.ts`'s `onClick`;
> `packages/devtools-ui/test/lens/Driver.test.ts`, "a click on another guard picks it, moves the one popover to it and
> consumes the click"; BEH-QD-951).

> Superseded 2026-12-15 (CCR-QD-619): "While the lens is picking, the document adapter MUST hold three document listeners
> … and while it is not picking it MUST hold none." The island's driver (`packages/devtools-ui/src/lens/Driver.ts`) opens
> its overlay with those three listeners and two on the window (scroll, resize) whenever something is drawn, picking or
> not, and removes them with it (`packages/devtools-ui/test/lens/Driver.test.ts`, "measures again on scroll and on
> resize", "hears a scroll in a nested scroller, which does not bubble, and registers it passive").

This is the rule BEH-QD-234 states as "the lens MUST NOT intercept the page's own input, except on a pick that found a
guard", moved to where it can be decided: `choose` returns whether the click it was given is consumed
([BEH-QD-736](#beh-qd-736-the-lens-is-a-headless-session-and-a-no-op-publishes-nothing)), so the adapter swallows the click
(`preventDefault` and `stopPropagation`) from that answer and holds no rule of its own. The click listener is in the
capture phase so the target and bubble handlers of the page do not see it. A listener the page put on the window's
capture phase, or on the document's capture phase before this one, still sees the click: `stopPropagation` does not
reach either, and swallowing those too is not what the lens does. The dock's own controls keep working while the mode
is on, because a click on them finds no guard.

A click that Enter or Space makes on a focused control reports no pointer, and the point it carries would be the page's
corner: a guard wrapping the page would then make the reader's own press of a dock control count as a pick. Such a
click is placed by the element it was made on, which is the control the reader pressed. `choose` notifies only when the
pick moved, so a subscriber that throws while being told of it means the pick was made, and the adapter swallows the
click in a `finally`: the store's listener contract (ADR-QD-177) keeps the failure reaching whatever published, and the
adapter does not catch it. What a browser does with it is its own: it reports a listener's error to the window and
carries on, so the click's dispatch need not throw.

Pinned by `packages/devtools-ui/test/ported/Lens.dock.test.ts` ("entering picking adds three document listeners, and a
change in the listed guards while picking adds none"; "a click a pick consumes has its default action cancelled, and a
click over no guard keeps it"; "a guard that registers while picking is found by the next pointer move and the next
click"), `packages/devtools-ui/test/lens/Driver.test.ts` ("a click that made a pick is still consumed when a subscriber throws while being told of it, and its failure is not caught by the driver"; "a click made with no pointer is
placed by the control it was made on, not by a point it did not report"; "the driver holds one subscription to the lens and one to the questions store while mounted and none after"), `packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts` (the lens over a questions store that republishes), `packages/devtools-ui/test/lens/Click.test.ts`
(the three cells of `gateIdOfClick`),
`packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts` ("a pick on a guard swallows its click and ends
picking"; "a click over no guard goes through and picking stays on"),
`packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts` ("SWALLOWS THE CLICK, so picking a button does not press
it") and `packages/devtools/test/model/LensSession.test.ts` ("a choose while idle consumes nothing and publishes
nothing; a choose over nothing while picking consumes nothing and keeps picking; a choose over a guard while picking
consumes the click, picks it and leaves picking"). Specified in ADR-QD-193 (CCR-QD-472).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/Lens.adapter.test.tsx`",
> "`packages/devtools/test/react/Lens.click.test.ts`",
> "`packages/devtools/test/react/Lens.dock.characterisation.test.tsx`",
> "`packages/devtools/test/react/Lens.dock.test.tsx`",
> "`packages/devtools/test/react/Lens.questions.characterisation.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.gates.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`Lens.adapter.test.tsx`: its cases are re-expressed without React in
> `lens/Driver.test.ts`, the island's lens being a driver and not a hook); the case titled "a click that made a pick is
> still consumed when a subscriber throws while being told of it, and its failure is not caught by the adapter" is "a
> click that made a pick is still consumed when a subscriber throws while being told of it, and its failure is not caught
> by the driver" there; the case titled "the panel holds one subscription to the lens while it is mounted and none after";
> "the panel holds one subscription to the questions store while it is mounted and none after" is "the driver holds one
> subscription to the lens and one to the questions store while mounted and none after" there.

## BEH-QD-738: Leaving the React panel ends picking and clears the highlight, and the pick is kept

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-547, the owner's decision of 2026-12-06).** The island's lens is a toolbar
> toggle that works from every tab, so leaving the `Guards` tab, which is the panel this section calls the React panel,
> no longer ends picking: a pick's popover and a highlight outlive a tab switch, a pick keeps its guard's box until the
> popover closes, Escape closes the popover first, entering picking again takes two presses, and a switch to the log
> while picking keeps picking ([BEH-QD-949](./36-devtools-island.md#beh-qd-949-the-lens-is-a-toolbar-toggle-that-works-from-every-tab)).
> What still holds is the model's: the lens session is the model's, a pick is kept by the id of its guard, an unmount of the
> dock ends picking and removes every overlay and listener (the driver's three exits and unmount). The
> requirements below that name the panel's exit describe the model's session and the old React panel.

> **Decision:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-406](../invariants.md#inv-qd-406-lens-mode-never-outlives-the-panels-listeners-and-no-overlay-outlives-the-panel),
> [INV-QD-107](../invariants.md#inv-qd-107-a-screen-never-changes-what-it-shows-without-the-reviewer)

```
REQUIREMENT: The dock model MUST own the lens, so that the React panel unmounting leaves it as the panel's
             exit finds it.
REQUIREMENT: Leaving the React panel, by a tab switch or by any other unmount, MUST end picking, remove
             every overlay and leave no document listener, and MUST keep the pick.
REQUIREMENT: Returning to the React panel MUST NOT draw a highlight asked for before it left, and MUST
             NOT start picking.
REQUIREMENT: The exit MUST be an effect of its own, keyed on the session alone, so that ending picking
             for any other reason does not cancel a highlight it has just drawn.
```

The lens is one of the dock model's twenty-six stores, so a pick survives the panel that made it, as the dock's tab, the explorer's
policy and the roles do ([INV-QD-107](../invariants.md#inv-qd-107-a-screen-never-changes-what-it-shows-without-the-reviewer)).
Picking and the drawing do not: a highlight is an act, like a replay, and drawing it again when the reader returns
would draw over the host page unasked, and a lens left picking with nothing listening would be a mode nobody can see
and nothing can exit, which BEH-QD-234 forbids. The exit is `cancel()`, which from `Idle` clears the drawing and keeps
the pick and from `Picking` ends picking. It is not the listeners' cleanup, because that effect re-runs on every
change of mode, and a `highlight` asked for while picking ends picking and so would have its own drawing cancelled.
The model adds no rule of its own to a tab change.

> Superseded 2026-12-15 (CCR-QD-619): "The lens is the dock model's tenth store"; BEH-QD-700 lists twenty-six.

Pinned by `packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts` ("a pick, then a switch to the log and
back"; "a highlight, then a switch to the log and back"; "a switch to the log while picking keeps picking, as the lens works from any tab, and a click then picks and leaves no listener"; "the highlight button pressed while picking"; "entering picking again drops the pick, and leaving it does
not restore it"), `packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts` ("removes its overlays when the dock unmounts"; "stops listening when the dock unmounts") and `packages/devtools/test/model/DockModel.test.ts` ("a bare
model holds the lens idle, with nothing drawn and nothing picked"). Specified in ADR-QD-193 (CCR-QD-472).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/Lens.dock.characterisation.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.gates.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242); the case titled "a switch to the log while picking ends picking and leaves
> no listener" is "a switch to the log while picking keeps picking, as the lens works from any tab, and a click then picks
> and leaves no listener" there; the case titled "removes its overlays when the panel unmounts" is "removes its overlays
> when the dock unmounts" there; the case titled "stops listening when the panel unmounts" is "stops listening when the
> dock unmounts" there.

## BEH-QD-739: A picked row reveals itself once per pick, and a pick whose guard has gone marks no row and moves to no other

> **Decision:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-107](../invariants.md#inv-qd-107-a-screen-never-changes-what-it-shows-without-the-reviewer)

```
REQUIREMENT: A pick MUST arm a one-shot reveal for its guard before the snapshot is published. `takeReveal`
             MUST answer `true` once, and only for that guard, and MUST publish nothing, and `toggle`,
             `cancel` and `highlight` MUST disarm a reveal that was not taken, whether or not they
             moved the snapshot, and `hover` MUST NOT, which from `Idle` moves nothing.
REQUIREMENT: A picked row MUST scroll itself into view only when `takeReveal` answers `true` for its guard,
             and never because it is marked picked alone, so a panel that mounts again scrolls nothing.
REQUIREMENT: The pick MUST be held by the id of its guard, and only `choose` or `toggle` MUST replace it.
             A guard that has gone MUST mark no row, and a guard mounted in its place MUST NOT be marked.
```

With the pick kept across a tab switch, a row that scrolled itself whenever it mounted marked would scroll the panel on
every return, so the reveal is an event the pick arms and a row takes. It belongs to the moment of its pick: a pick
made while its guard has no row, because the questions have not arrived, is not revealed by a row that mounts after the
reader has left the panel (`cancel`) or asked for a drawing (`highlight`), or has started picking again (`toggle`), and
a hover, which moves nothing from `Idle`, leaves it; only a headless caller, or a script that dispatches a second event in
the click's task, can send one there. Under
StrictMode the double-mounted effect takes the reveal on its first run and reads `false` on its second. The pick is held the way a held choice is held, by what it
names and never moved to a neighbour; `resolveHeld` is not used, because it reads "nothing held" as the head of the list,
which for the lens would mark the first guard as picked when nothing is. A pick whose guard has gone is not announced
by the picked row, because the question's own row already says the guard was asked and nothing is mounted.

Keeping the id cannot attach a pick to another guard, because a guard unmounted and mounted again in the same position
registers under a new id. The evidence is split between the two packages, because `@qadi/devtools` does not import
`@qadi/react`: the registered id is `packages/react/test/GateId.remount.test.tsx`, and the panel half is the dock cell
that gives the new guard its own id. The session has no command that drops a pick when its id leaves the list.

Pinned by `packages/devtools/test/model/LensSession.test.ts` ("a pick reveals its row once, and only for its own guard;
toggle, cancel and highlight disarm a reveal that was not taken, and a hover, which moves nothing from idle, does not;
takeReveal publishes nothing"; "a listener told of a pick can take its reveal"), `packages/devtools-ui/test/ported/Lens.dock.test.ts` ("under a double mount a pick reveals its row once, and after a switch to the log and back the row is still marked with no second reveal"),
`packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts` ("a pick, then a switch to the log and back", whose
scroll count stays at one on the return; "a pick whose guard unmounted marks no row, and the guard mounted
in its place is not marked") and `packages/react/test/GateId.remount.test.tsx` ("a guard unmounted and mounted again in
the same position registers under a new id"). Specified in ADR-QD-193 (CCR-QD-472).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/Lens.dock.characterisation.test.tsx`",
> "`packages/devtools/test/react/Lens.dock.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui` (phase
> 122, ADR-QD-242); the case titled "under StrictMode a pick reveals its row once, and after a switch to the log and back
> the row is still marked with no second reveal" is "under a double mount a pick reveals its row once, and after a switch
> to the log and back the row is still marked with no second reveal" there.

## BEH-QD-741: A dock configure applies every input whatever a listener throws

> **Decision:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-407](../invariants.md#inv-qd-407-a-configure-leaves-no-input-unapplied-whatever-a-listener-throws)

```
REQUIREMENT: The dock model's `configure` MUST run fifteen steps, in the order of the table below,
             whatever a listener on any of the model's twenty-six stores throws.
REQUIREMENT: A capacity the timeline refuses MUST throw before anything moves, by position and not by
             reading the error, and no step MUST run.
REQUIREMENT: Each step MUST read the held inputs when it runs, and MUST change nothing and notify
             no store when its input is the one its target already holds.
REQUIREMENT: A `configure` with the same inputs as one that threw MUST change no snapshot and notify
             no store: the model MUST end where a `configure` that threw nothing ends it.
```

> Superseded 2026-12-15 (CCR-QD-619): "The dock model's `configure` MUST run seven steps, in this order, whatever a
> listener on any of the model's eleven stores throws: the timeline feed's `configure`, the refresh of the sightings rail,
> the roles list, the simulation's ports, the gates feed's `configure`, the diagnostics feed's `configure` and the refresh
> of the shown reading." `DockModel.configure` (`packages/devtools/src/model/DockModel.ts`) runs the fifteen steps of the
> table, eight of them added since ADR-QD-194.

| # | Step | Does nothing on inputs it already holds, through |
| - | ---- | ------------------------------------------------ |
| 1 | the timeline feed's `configure` | the feed's per-field rule over its normalised inputs |
| 2 | the grants | `Equal` per capability, keeping the held snapshot when every grant is the same |
| 3 | the matrix session's `configure` | its identity check on the catalogue, the ports and the subjects |
| 4 | the sightings rail's refresh | the derived store's key, compared by identity per field |
| 5 | the roles list | the held choice's `sameElements` |
| 6 | the simulation's ports | its identity check |
| 7 | the simulation's remedies | its check on the granted flag |
| 8 | the gates feed's `configure` | the feed's per-field rule, the retry of a failed watch excepted |
| 9 | the questions store's refresh | the derived store's key |
| 10 | the diagnostics feed's `configure` | the feed's per-field rule |
| 11 | the shown reading's refresh | the derived store's key |
| 12 | the silence window's hand-over of the supplied reading | the window's own rule: nothing unless it waits, and one baseline per epoch |
| 13 | the explanation's refresh | the derived store's key |
| 14 | the command index's cadence | a restart only when the thunk or the interval moved, and a read that publishes only a new index |
| 15 | the bounds' refresh | the derived store's key |

> Superseded 2026-12-15 (CCR-QD-619): the table listed seven steps, the timeline feed's `configure`, the rail, the roles,
> the ports, the gates feed, the diagnostics feed and the shown reading. The eight added steps and their guards are read
> from `DockModel.configure`, `MatrixSession.ts`'s `configure`, `SimulationSession.ts`'s `setRemedies` and
> `Explanation.ts`'s `handOver`.

A listener a host puts on any store publishes from inside one of the steps, so a throw there used to skip every step after
it and a second `configure` with the same inputs skipped them again, because the dock compared its catalogue against the
one it had just assigned. Every step now runs on every `configure` and is a no-op through its target's own guard, so the
dock holds no comparison of its own and an identical `configure` after a throwing one heals the model. The gates come
before the shown reading so that one `configure` publishes one join and reads no registry the host has just handed away
([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)). The held inputs are assigned before
the timeline publishes, because the rail's key reads the held catalogue, and a step reads them when it runs and never a
copy taken at entry, so a `configure` a listener makes from inside a step decides the end state
([BEH-QD-745](#beh-qd-745-a-configure-made-from-inside-a-step-decides-the-end-state-and-a-listener-that-always-reconfigures-never-ends)).
What the steps threw reaches the caller once, after the last step
([BEH-QD-742](#beh-qd-742-what-the-steps-of-a-configure-threw-surfaces-once-after-the-last-step)).

Pinned by `packages/devtools/test/model/DockModel.listeners.test.ts` (DL1 to DL9, DL21 and DL23 to DL26, one throwing listener on each of the fourteen stores those rows name, the timeline, the
dock, the roles, the explorer, the simulation, the diagnostics, the timeline status, the questions, the services, the
hydration, the drops, the connection, the explanation and the bounds: every input is applied, what it threw is rethrown, and an
identical `configure` changes nothing; DL10, the lens, which a `configure` never notifies, so its throwing listener is not
called, nothing is thrown and every input is still applied; DL27, the same for the commands store under a `configure` that hands
no command index; DL11, the rows are every store a built model exposes, so a store
added later is a failing row) and
`packages/devtools/test/model/DockModel.test.ts` (M55, a refused capacity changes nothing in the dock; M56, a listener's
throw is rethrown once the dock has applied the rest, both unedited). Specified in ADR-QD-194 (CCR-QD-473).

> Superseded 2026-12-15 (CCR-QD-619): it read "(DL1 to DL9 and DL21, one throwing listener on each of the ten stores a
> `configure` notifies, the timeline, the dock, the roles, the explorer, the simulation, the diagnostics, the timeline
> status, the questions, the services and the hydration:"; it read "nothing is thrown and every input is still applied;
> DL11,".

## BEH-QD-742: What the steps of a configure threw surfaces once, after the last step

> **Decision:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Scope:** [ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md) ·
> **Invariant:** [INV-QD-407](../invariants.md#inv-qd-407-a-configure-leaves-no-input-unapplied-whatever-a-listener-throws)

```
REQUIREMENT: After its last step the dock model's `configure` MUST throw nothing when no step threw, the
             value itself when exactly one step threw, `undefined` and `null` included, and otherwise
             one `AggregateError` whose `errors` are the thrown values in step order and whose
             message is exactly "More than one step of the dock's configure threw."
REQUIREMENT: The timeline feed's `configure`, which is two steps, the resize and then the read of the held
             source, MUST do the same, with the message exactly "More than one step of the timeline
             feed's configure threw.": a listener's throw on the capacity publish and a status listener's
             throw on the `Reading` the read publishes MUST both be kept, the timeline's first, and the
             read MUST start.
REQUIREMENT: An `AggregateError` a step threw MUST be kept as one value and never flattened, and one value
             thrown by two steps MUST be two errors.
REQUIREMENT: The rule MUST be written once, as `callAll(calls, message)` in `ExternalStore.ts`, which
             decides by how many calls threw and never by what they threw, and a notification and a
             derived store's release MUST run on it with their messages unchanged, "More than one of the
             store's listeners threw." and "More than one of the store's parent releases threw."
```

`callAll` is package-private, out of both barrels
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)), as `sameFields` is. A notification passes it the live
listener set and not a copy, so a listener removed before its turn is not called and one added during the pass is
([BEH-QD-656](#beh-qd-656-a-throwing-listener-does-not-silence-the-others)). A step's throw is one value to the dock even
when it is itself the `AggregateError` of several listeners of one store, which is why a nested one is kept whole. A
refused capacity is not a step: it throws first, from `completeDockInputs`, before the collector exists
([BEH-QD-728](#beh-qd-728-a-capacity-the-timeline-refuses-changes-nothing-in-configure)). A hydration listener's throw lands in the slot of the shown reading's refresh, the eleventh step, because the hydration store follows the shown reading through its parents and adds no step of
its own: when a services listener threw in the same step too, the step's value is one nested `AggregateError` holding the
services error before the hydration error
([BEH-QD-763](#beh-qd-763-the-hydration-store-is-one-moment-keyed-on-the-counts-and-the-unsampled-flag-by-identity)).
A step that throws reaches the caller after the configure has held its input, which the prologue's own rows pin
([BEH-QD-773](#beh-qd-773-a-feeds-configure-runs-one-prologue-closed-guard-normaliser-identity-gate-hold-then-its-steps)).

> Superseded 2026-12-15 (CCR-QD-619): "A hydration listener's throw lands in the seventh step's slot". The shown reading's
> refresh is the eleventh of `DockModel.configure`'s fifteen steps (BEH-QD-741).

Pinned by `packages/devtools/test/model/ConfigurePrologue.test.ts` (CP7, a step that throws reaches the caller after
the input was held), `packages/devtools/test/model/DockModel.listeners.test.ts` (DL12, a timeline listener and a roles listener that
both throw are one `AggregateError` in step order with the dock's message; DL13 and DL14, a thrown `undefined` and a thrown
`null`; DL18, two listeners of one store that both throw during a `configure` are that store's one `AggregateError`, whole;
DL19, a step whose listeners threw twice is one nested `AggregateError` beside another step's throw, never flattened; DL22,
a services listener and a hydration listener that both throw are one nested `AggregateError` holding the services error first),
`packages/devtools/test/model/TimelineFeed.test.ts` (TF29, a timeline listener and a status listener that both
throw on a capacity change are one `AggregateError` in that order, and the read is started),
`packages/devtools/test/model/TimelineFeed.listeners.test.ts` (LF3, two listeners of the timeline store that both throw on
the resize are that store's one `AggregateError`, nested whole beside a status listener's throw on the new read in the feed's
own `AggregateError`) and
`packages/devtools/test/model/ExternalStore.callAll.test.ts` ("callAll with no call returns and throws nothing"; "callAll
runs every call in order and returns when none throws"; "callAll runs every call after one throws, then rethrows that
value as itself"; "callAll rethrows a thrown undefined as undefined and a thrown null as null"; "callAll collects two or
more throws into one AggregateError in call order, with the message it was given"; "callAll keeps one value thrown by two
calls as two errors"; "callAll keeps an AggregateError a call threw as one error, never flattened"; "callAll over a live
set calls a member added during the pass and skips one removed before its turn"). Specified in ADR-QD-194 (CCR-QD-473).

## BEH-QD-743: The sightings rail is a derived store, so a record moves its readers whatever a listener throws

> **Decision:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-407](../invariants.md#inv-qd-407-a-configure-leaves-no-input-unapplied-whatever-a-listener-throws)

```
REQUIREMENT: The dock model's sightings rail MUST be a derived store whose parent is the timeline and whose
             key is the shown timeline and the held catalogue, each compared by identity, built right
             after the timeline feed and before every other subscription, so that it moves first.
REQUIREMENT: The explorer's sightings and the simulation's sightings MUST be two listeners of the rail, in
             that order, and the dock session's timeline a listener of the timeline subscribed after
             it. A record, a clear or a resize MUST reach all three whatever a listener on any store
             throws, and what was thrown MUST reach whatever published.
REQUIREMENT: A `configure` that moves the capacity and the catalogue MUST publish the sightings once to
             the explorer and once to the simulation.
REQUIREMENT: A pause toggle MUST NOT move the rail, and `sightings` MUST read the rail's snapshot.
```

The rail is one of the model's seven derived stores, the first built, and is not among the twenty-six stores
[BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once) lists: a host cannot subscribe to it, only to the explorer
and the simulation it feeds. The closure variables and the function that used to push the rail by hand are gone, so the record path
is covered by the listener contract like every other publish, and a `configure` that changes the capacity and the
catalogue recomputes the rail once, in the timeline's step, and finds its key unchanged at the rail's own step
([BEH-QD-741](#beh-qd-741-a-dock-configure-applies-every-input-whatever-a-listener-throws)). A pause toggle publishes the
same timeline, so the key does not move ([BEH-QD-696](#beh-qd-696-a-derived-store-recomputes-exactly-when-a-field-of-its-key-changes-identity)),
and the dock session keeps its own identity guard.

> Superseded 2026-12-15 (CCR-QD-619): "The rail is the model's fourth derived store and is not among the eleven stores".
> `DockModel.ts` builds the rail first of its seven derived stores, and BEH-QD-700 lists twenty-six stores.

Pinned by `packages/devtools/test/model/DockModel.listeners.test.ts` (DL15, an explorer listener that always throws leaves the
simulation and the dock on every record the timeline accepts, and each `accept` rethrows it; DL16, a `configure` that moves
the capacity and the catalogue publishes the sightings once to the explorer and once to the simulation) and
`packages/devtools/test/model/ConfigureRule.test.ts` (CR22, a reader subscribed to eleven of the stores of a bare dock
before its first `configure` hears the counts [BEH-QD-735](#beh-qd-735-the-docks-inputs-are-stated-once-and-a-reader-subscribed-before-the-first-configure-hears-that-configure)
states). Specified in ADR-QD-194 (CCR-QD-473).

> Superseded 2026-12-15 (CCR-QD-619): "(CR22, a reader subscribed to each of the eleven stores of a bare dock…". CR22
> reads eleven of the model's twenty-six stores.

## BEH-QD-744: The work a status announces starts whatever a listener throws on that status

> **Decision:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Scope:** [ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md) ·
> **Invariant:** [INV-QD-408](../invariants.md#inv-qd-408-work-a-status-announces-is-started-whatever-a-listener-throws-on-it)

```
REQUIREMENT: The timeline feed's read, the diagnostics feed's poll and the simulation's run MUST start
             whatever a listener throws on the status that announces them, `Reading`, `Starting` and
             `Running`, and what was thrown MUST be rethrown after the work has started, one value as
             itself.
REQUIREMENT: The status MUST be published before the work is forked, and a fork MUST still refuse a run a
             subscriber has superseded.
REQUIREMENT: The gates feed MUST fork its cadence before it publishes, so that a throw on the publish a
             `configure` makes leaves the cadence running and reading the thunk.
```

The status is published first because the fork's synchronous prefix may already reach `Live` or `Stopped`, and a status
published after it would overwrite that. At the one place that publishes and then forks, the stated run's `start`, which
the timeline feed, the diagnostics feed and the simulation session start their runs through
([BEH-QD-771](#beh-qd-771-a-stated-run-starts-in-one-order-rethrows-what-its-publish-threw-drops-a-stale-write-and-starts-nothing-once-closed)), the two calls are a `try` and a
`finally`, not `callAll`: a fork returns whether it started the run and hands the run to a fiber, so it does not throw, a
run's failure is its exit stated by the stated run, and only the publish can throw. A throw on a gates feed
tick's publish, inside the questions cadence's run, is that run's own failure and ends the cadence: it is not a window
between a status and a fork, and it is not changed here.

Pinned by `packages/devtools/test/model/StatedRun.test.ts` (ST1, the starting state is published before the engine runs;
ST2, a throw on it is rethrown once by identity after the engine has started),
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC7, a timeline listener that throws on the `Reading`
of a restart and reconfigures from the same call; SC8, the same for the diagnostics `Starting`; SC9, the same for the
session's `Running`: each rethrown once, and only the newer run reads),
`packages/devtools/test/model/TimelineFeed.test.ts` (TF28, a listener that throws on the `Reading` a restart
publishes over a `Stopped` is rethrown once the read has started; TF29, the same over a capacity change, with the timeline
listener's throw kept beside it), `packages/devtools/test/model/DiagnosticsFeed.test.ts` (F31, a listener that throws on the
`Starting` a `configure` publishes is rethrown once the new poll has started),
`packages/devtools/test/model/SimulationSession.runs.test.ts` (SR6, a subscriber that throws on the `Running` a run
publishes is rethrown once the run has started, and the run lands) and `packages/devtools/test/model/GatesFeed.test.ts`
(G49, a listener that throws on the publish a `configure` makes is rethrown, and the questions cadence that `configure`
started keeps reading the thunk). Specified in ADR-QD-194 (CCR-QD-473).

## BEH-QD-745: A configure made from inside a step decides the end state, and a listener that always reconfigures never ends

> **Decision:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-407](../invariants.md#inv-qd-407-a-configure-leaves-no-input-unapplied-whatever-a-listener-throws)
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The row it cites for the prologue, CP5, asserts what a caller
> observes of a nested configure through the prologue's own interface: the nested call compares against the inputs the
> outer call wrote, and `held()` ends as the inner call's. What each feed holds after one is
> [BEH-QD-812](#beh-qd-812-a-configure-nested-in-a-step-decides-what-each-feed-holds). The requirements are unchanged.

```
REQUIREMENT: A `configure` a listener makes from inside a step MUST leave the model on the inputs of that
             inner call, in every store, equal to a fresh model given those inputs by one `configure`.
REQUIREMENT: The timeline feed's `configure` MUST do the same: its read step MUST read the source the feed
             holds when it runs, and so read the inner call's source at the inner capacity.
```

A nested `configure` runs a whole `configure` before the outer one's remaining steps, and each of those steps reads the
held inputs when it runs, never a copy taken at entry, so each finds its input already applied and does nothing. A
listener that changes the inputs on every notification does not terminate, as with any store: the model does not detect
it and the host's listener is what loops.

Pinned by `packages/devtools/test/model/ConfigurePrologue.test.ts` (CP5, a configure nested in a step decides: it compares
against the inputs the outer call wrote, and `held()` ends as the inner call's inputs), `packages/devtools/test/model/StatedRun.test.ts` (ST16, a starting state that
starts a newer run leaves only the newer engine running),
`packages/devtools/test/model/DockModel.listeners.test.ts` (DL17, a listener that configures the dock again from
inside a step leaves the model where a plain `configure` with those inputs leaves a fresh one) and
`packages/devtools/test/model/TimelineFeed.test.ts` (TF37, a timeline listener that configures the feed again during a
capacity change leaves it reading the inner source at the inner capacity, the source read once by the inner call and once
by the outer call's own read step, the replay deduplicated by the timeline). Specified in ADR-QD-194 (CCR-QD-473).

## BEH-QD-751: A sample is folded into the last reading by one function, and a sample that changed nothing publishes nothing

> **Decision:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-411](../invariants.md#inv-qd-411-the-diagnostics-reading-changes-identity-only-when-a-field-moved-and-an-equal-field-keeps-its-reference)

```ts
export function foldReading(previous: Diagnostics, next: Diagnostics): Diagnostics;
```

```
REQUIREMENT: Each accepted sample MUST be folded into the reading shown by `foldReading`, one pure
             function of the previous reading and the sample: a field keeps `previous`'s reference
             while `Equal.equals` says it did not change and takes the sample's otherwise, and the
             result MUST be `previous` itself when no field moved.
REQUIREMENT: While the feed is `Live`, a sample equal to the last MUST publish nothing, however many
             identical samples follow.
```

`useSyncExternalStore` compares snapshots by identity and every poll builds fresh objects, so the identity of the reading is
what decides whether a reader re-renders. `foldReading` is declared in `Diagnostics.ts` beside `mergeReading` and is
package-private ([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)): the root exports neither it nor the sink
that hands it samples. It builds an object literal naming every field of `Diagnostics`, so a field added to the type is a
compile error until it is folded, and the check that nothing moved is `sameFields` over the kept references
([ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md)), not a list of its own.

Pinned by `packages/devtools/test/model/Diagnostics.test.ts` (the `foldReading` describe: "returns the previous reading itself
for a structurally equal fresh sample", "has a row for every field of the reading", "gives only the field that moved a new
reference, for each field", "changes identity once however many identical samples are folded in", "keeps the empty reading's
fields for a first sample that equals them", "decides each field by structural equality, not by reference") and
`packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts` (FC3, identical samples after the first `Live` publish
nothing; FC4, one field moving publishes once and the other fields keep their references).
Specified in ADR-QD-196 (CCR-QD-475).

## BEH-QD-752: The poll hands each sample to a sink, and the feed's sink drops a superseded run's sample before it folds

> **Decision:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Scope:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Invariant:** [INV-QD-411](../invariants.md#inv-qd-411-the-diagnostics-reading-changes-identity-only-when-a-field-moved-and-an-equal-field-keeps-its-reference)

```ts
export interface DiagnosticsSink {
  readonly accept: (sample: Diagnostics) => void;
}
export const runDiagnostics: (sink: DiagnosticsSink, options?: DiagnosticsOptions) => Effect<void>;
```

```
REQUIREMENT: `runDiagnostics` MUST take a `DiagnosticsSink`, whose one member is `accept`, and MUST hand each
             sample to it as the poll read it; it MUST know nothing of what holds the reading.
REQUIREMENT: The sink the feed builds for a run MUST, in this order, drop the sample when the run is not the
             current one, fold it into the reading shown, record that a sample was accepted, and publish
             `Live` over the folded reading.
REQUIREMENT: An unchanged sample MUST still mark `Live`: a `restart()` over an unchanged world publishes
             `Starting` and then `Live`, both over the same reading object.
```

The guard comes first, before anything is read or folded, so a superseded run's sample neither marks the feed `Live` nor
changes the reading. `start()` keeps its `try` and `finally`, so the poll starts whatever a listener throws on `Starting`
([BEH-QD-744](#beh-qd-744-the-work-a-status-announces-starts-whatever-a-listener-throws-on-that-status)). The sink is declared in `Diagnostics.ts` and stays out of both barrels, while `DiagnosticsOptions`, declared beside it, is
exported from both ([BEH-QD-639](#beh-qd-639-one-option-shape-configures-the-poll)); `runSource` takes
`Pick<TimelineStore, "acceptMany">`,
and the sink is the same shape for the poll.

> Superseded 2026-12-15 (CCR-QD-619): "The sink and the options are declared in `Diagnostics.ts` and stay out of both
> barrels; `runSource` takes `Pick<TimelineStore, "accept">`". `DiagnosticsOptions` is in both
> `packages/devtools/src/index.ts` and `src/react/index.ts`, and `runSource` (`TimelineStore.ts`) takes
> `Pick<TimelineStore, "acceptMany">`, the batched write.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts` (FC7, FC9),
`packages/devtools/test/model/DiagnosticsFeed.superseded.test.ts` (SR1, a superseded run's sample does not set the
`sampled` flag, so a stop by the newest run before its first sample states `sampled: false`),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F19, a sample equal to the last notifies nothing and a restart over
an unchanged world notifies twice; F33, a superseded run's sample is dropped and the feed stays `Starting` until the newest
run samples), `packages/devtools/test/model/Diagnostics.test.ts` (the `runDiagnostics` describe, over a recording sink) and
`packages/devtools/test/model/Diagnostics.tst.ts` ("a layer's typed failure is not the run's failure", "a valid call passes
the parameter check, so the refusals below can fail", "a run with no options has nothing to fail with either").
Specified in ADR-QD-196 (CCR-QD-475).

## BEH-QD-753: Off resets the reading and the sampled flag by the empty constant

> **Decision:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Scope:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-411](../invariants.md#inv-qd-411-the-diagnostics-reading-changes-identity-only-when-a-field-moved-and-an-equal-field-keeps-its-reference)

```
REQUIREMENT: `configure(undefined)` MUST interrupt the run, clear the record that a sample was accepted and
             publish `diagnosticsOff` itself, whose reading is `noDiagnostics`, so the reading resets by the
             constant and nothing is replaced.
REQUIREMENT: A run started after `Off` MUST fold its samples into `noDiagnostics`, never into the reading shown
             before `Off`.
REQUIREMENT: A stop before any sample was accepted MUST state `Stopped { sampled: false }` over the empty reading
             itself.
```

A bare feed holds `diagnosticsOff`, so its first reading is the empty constant too, and `restart()` on it publishes
nothing. `sampled` is the one flag the closed status table is stated over: it is set by the first accepted sample and
cleared only by `Off`, and `isUnsampled` reads it from `Stopped`.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts` (FC1, a bare feed is `Off` by identity;
FC6, a stop before any sample is unsampled and shows the empty reading itself; FC8, `configure(undefined)` publishes `Off`
by identity; FC10, a start after `Off` folds into the empty reading) and
`packages/devtools/test/model/DiagnosticsFeed.superseded.test.ts` (SR1, only an accepted sample sets the flag).
Specified in ADR-QD-196 (CCR-QD-475).

## BEH-QD-754: Diagnostics carries only what the poll samples, and a supplied reading's questions reach the gates feed beside it

> **Decision:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-412](../invariants.md#inv-qd-412-the-public-diagnostics-holds-exactly-the-fields-the-poll-samples)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** Retitled: a supplied reading's questions reach the gates feed, through `feedInputsOf`, where they win over the
> thunk ([BEH-QD-849](#beh-qd-849-a-supplied-list-wins-inside-the-gates-feed-and-the-thunk-is-then-neither-read-nor-ticked)), and
> no longer reach a join of the dock's own. The title was "...reach the dock's join beside it", and the third requirement and the
> paragraph below are restated ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).

```
REQUIREMENT: `Diagnostics` MUST hold exactly `wiring`, `activity`, `hydration` and `portCalls`, and a sample the
             poll takes MUST be those four reads and nothing else.
REQUIREMENT: `mergeReading` MUST NOT carry a supplied reading's `questions`, and the dock's shown reading MUST
             hold no `questions` key.
REQUIREMENT: A supplied reading's `questions` MUST reach the gates feed from the supplied reading, on
             the `configure` that hands them: that one `configure` publishes the shown reading once and the
             questions store once, and the store lists the questions.
REQUIREMENT: `DiagnosticsReading.questions` MUST stay.
```

The shown reading's key is the diagnostics feed's snapshot and the supplied reading by identity
([BEH-QD-699](#beh-qd-699-the-dock-models-five-computed-stores-are-derived-stores)), and the questions store's key is the gates
feed's snapshot alone ([BEH-QD-799](#beh-qd-799-the-questions-stores-key-is-the-gates-feeds-snapshot)). Neither key mentions the
questions of the merged reading, so the field's absence moves no value the join reads and no moment it reads it. A reading
taken in another process still brings its own questions in `DiagnosticsReading`. The public type change is **Breaking** for
`@qadi/devtools`: a host that read `reading.questions` from a feed's snapshot reads the reading it supplied, or the model's
`questions` store.

Pinned by `packages/devtools/test/model/DockModel.reading.test.ts` (MR1, a supplied reading's questions are not part of the
shown reading; MR2, they reach the questions store on the `configure` that hands them),
`packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts` (FC11, one `configure` handing a reading with
questions publishes the shown reading and the questions store once each),
`packages/devtools/test/model/DiagnosticsFeed.test.ts` (F2, an empty options object reads a `Live` reading with no
`questions` key), `packages/devtools/test/model/Diagnostics.test.ts` ("the sample the poll hands the sink carries exactly the four fields it reads", "a supplied reading's questions are not part of the merged reading"),
`packages/devtools/test/model/Diagnostics.tst.ts` ("the reading carries no questions field", "a supplied reading carries its
questions"), `packages/devtools/test/surface.tst.ts` ("the root's Diagnostics holds exactly the four sampled fields", "the
root's DiagnosticsReading carries questions") and gate 14 (`scripts/check-package-install.mjs`, which refuses a
`Diagnostics` literal with `questions` in the packed artifact). Specified in ADR-QD-196 (CCR-QD-475).

## BEH-QD-755: The diagnostics feed's status and reading transitions are a closed table

> **Decision:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Scope:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-411](../invariants.md#inv-qd-411-the-diagnostics-reading-changes-identity-only-when-a-field-moved-and-an-equal-field-keeps-its-reference)
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The record said an unchanged pair publishes nothing and left open which
> function compares the pair. `show` is one call of `makePairWriter` in `ExternalStore.ts`, which compares the status and
> the reading with the held snapshot's by identity and builds only when one moved
> ([BEH-QD-813](#beh-qd-813-an-unchanged-two-part-snapshot-publishes-nothing-and-builds-nothing)). The table is unchanged.

```
REQUIREMENT: The feed MUST hold its reading in the one snapshot it publishes, `{ status, reading }`, and one
             transition MUST be one publish, with an unchanged pair publishing nothing.
REQUIREMENT: Every transition MUST publish what the table states, and no other.
```

| Transition | Publishes | The reading |
| ---------- | --------- | ----------- |
| a bare feed, then `restart()` | nothing | `noDiagnostics`, the empty constant |
| `configure` with options | `Starting`, then `Live` when the first sample is accepted | the held reading at `Starting`, then the first sample folded in |
| an identical sample while `Live` | nothing | the same object |
| one field moving while `Live` | `Live` once | a new reading, with the three other fields keeping their references |
| a stop after a sample | `Stopped { sampled: true }` | the same object |
| a stop before any sample | `Stopped { sampled: false }` | the empty reading itself |
| `restart()` over an unchanged world | `Starting`, then `Live` | the same object throughout |
| `configure(undefined)` | `Off` | `noDiagnostics` itself |
| a sample from a superseded run | nothing | unchanged |
| a start after `Off` | `Starting`, then `Live` | the first sample folded into `noDiagnostics` |

The rows are publishes the feed makes, not states it can be in: the table's left column is the driver, and the tape the
characterisation compares is the status tag, whether a stop had sampled, whether the reading is the previous publish's
object and which of the four fields changed reference. A reading's identity is read, never its value, so the tape holds
whatever fields the reading carries beyond those four. A pair whose status and reading are the ones the held snapshot holds
publishes nothing and builds nothing, by the pair writer `show` is one call of.

Pinned by `packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts` (FC1 to FC10, one row of the table each).
Specified in ADR-QD-196 (CCR-QD-475).

## BEH-QD-756: A hook builds a value that has configure, through one named constraint

> **Decision:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Scope:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)

```ts
interface Configurable<I> {
  readonly configure: (inputs: I) => void;
}

const useConfigured: <A extends Configurable<I>, I>(
  make: () => Effect.Effect<A, never, Scope.Scope>,
  inputs: I,
) => A | undefined;
```

```
REQUIREMENT: `useConfigured` MUST take the build and the inputs and nothing else, and MUST require the
             value it builds to have a `configure` over those inputs, stated once by the constraint
             `Configurable<I>`.
REQUIREMENT: `useConfigured` MUST call the value's own `configure` inside the scoped build, and again after
             a commit in which the inputs record changed identity, and MUST decide nothing about whether
             an input moved.
REQUIREMENT: `useDockModel`, `useTimeline` and `useDiagnostics` MUST each infer their value and their input
             type from the build and the inputs they hand over, with no adapter function and no type
             argument at the call.
REQUIREMENT: A build whose value has no `configure`, and a build handed inputs that are not the ones its
             `configure` takes, MUST be a compile error.
```

`Configurable<I>` is a function property and not a method signature, as `DockModel`, `TimelineFeed` and `DiagnosticsFeed`
each declare `configure`. A property is checked contravariantly under `strictFunctionTypes` and a method bivariantly, so
only the property refuses a value whose `configure` takes narrower inputs than it is handed. The constraint is
package-private and in neither barrel ([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)). Four calls are
refused, and each is pinned as a `@ts-expect-error` with a fragment of its message beside an accepted twin that differs
only in the argument under test: a value with no `configure`, the diagnostics feed's build handed a timeline's inputs, the
timeline feed's build handed a source that is a number, and a value whose `configure` takes a number handed a number or a
string. The first three are refused in either declaration form: the first by a missing property, the third by an ordinary
type mismatch, and the second by TypeScript's weak-type check, whose message is "has no properties in common". Only the
fourth is refused by the property form alone, and it is the pin that holds the choice of a property over a method.
A later value joins the hook by having a `configure` over its inputs, with no adapter to write.
The two `configure` calls stay where [BEH-QD-734](#beh-qd-734-the-hooks-configure-inside-the-scoped-build) put them, one
inside the scoped build and one in the layout effect, because removing either regresses the first render.

Pinned by `packages/devtools/test/react/useConfigured.test.tsx` (U1 to U4, over a double that carries its own
`configure`: the first commit a child makes reads the value already configured, a first configure that throws closes the
scope, a new inputs record configures once more, and a value hidden and shown again is rebuilt configured with the
latest inputs), `packages/devtools/test/react/useConfigured.tst.ts` ("the three values each have configure over their own
inputs"; "the three hooks keep their return types"; "a value with no configure is refused, and its twin with configure is
accepted"; "a build handed another value's inputs is refused, and its twin with its own inputs is accepted"; "a build
handed a source that is not a source is refused, and its twin with a source is accepted"; "a value whose configure takes narrower inputs than it is handed is refused, and its twin with its own inputs is accepted") and `packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts` (C1 to C11, the same first reads through the island's mount, which configures the model before it returns; the hooks' first
commit is `useConfigured.test.tsx`'s U1). Specified in ADR-QD-197 (CCR-QD-476).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242); it read "(C1 to C11, the first commit
> of the dock and of the feed hooks, held through the change)".

## BEH-QD-757: The lens publishes every move through the store's set, and a pick arms its reveal before it is published

> **Decision:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Scope:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Invariant:** [INV-QD-413](../invariants.md#inv-qd-413-a-picks-reveal-is-armed-before-the-pick-is-published)

```
REQUIREMENT: `toggle`, `hover`, `cancel` and `highlight` MUST publish their next snapshot through the store's
             `set`, which notifies only when the snapshot it is given is not the one held, and the session
             MUST hold no second statement of that rule.
REQUIREMENT: `choose` MUST answer `false` and publish nothing when the click changes nothing, and otherwise
             MUST arm the reveal for the guard it picked, then publish the pick, then answer `true`.
REQUIREMENT: A listener told of a pick MUST be able to take the pick's reveal, once, and a second take MUST
             find nothing armed.
```

The reveal is armed first because a subscriber told of the pick can take the reveal, and the picked row of the panel does
so to scroll into view: were the reveal armed after the publish, the listener would find nothing armed and a one-shot
reveal would never fire. `choose` keeps its own read of the held snapshot because it answers a boolean the capture
listener uses to decide whether the page sees the click ([BEH-QD-737](#beh-qd-737-a-click-is-consumed-only-by-a-pick-that-found-a-guard-decided-in-the-capture-listener));
its publish is `set`, reached only with a snapshot that differs. Every listener is told whatever one throws, because
`set` is the store's own publish ([ADR-QD-177](../decisions/177-one-throwing-listener-cannot-silence-the-rest.md)).

Pinned by `packages/devtools/test/model/LensSession.test.ts`: "a listener told of a pick can take its reveal" and the
property "a command publishes exactly when the snapshot changes". The devtools mutation run (`stryker.devtools.mjs`, which mutates
`packages/devtools/src/model/**`, `LensSession.ts` included) holds both. Specified in ADR-QD-197 (CCR-QD-476).

## BEH-QD-758: The lens adapter takes the session and the questions store, subscribes once to each and returns both snapshots

> **Decision:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Scope:** [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) ·
> **Invariant:** [INV-QD-414](../invariants.md#inv-qd-414-the-lens-adapter-reads-the-listed-guards-only-from-the-one-questions-store-it-is-handed)

```ts
// @qadi/devtools-ui (lens/Driver.ts), package-private
interface LensModel {
  readonly lens: LensSession;
  readonly questions: ReadableStore<QuestionsSnapshot>;
}

const makeLensDriver: (input: LensDriverInput) => Effect.Effect<LensSessions, never, Scope.Scope>; // input.model: LensModel
```

> Superseded 2026-12-15 (CCR-QD-619): the listing was `interface UseLens { lens: LensSnapshot; questions:
> QuestionsSnapshot }` and `useLens(lens, questions)`, a React hook of `@qadi/devtools`. The island's lens is a driver,
> `makeLensDriver` in `packages/devtools-ui/src/lens/Driver.ts` (ADR-QD-242), handed the model's session and questions
> store.

```
REQUIREMENT: `makeLensDriver` MUST take the model's session and questions store (`LensModel`) and
             subscribe once to each, the session first, for the life of the mount's scope.
REQUIREMENT: The driver MUST draw over the guards the questions store holds when it draws, and each
             handler MUST read the store's guards when its event arrives.
REQUIREMENT: A guard that registers while picking MUST add no listener and MUST be found by the next pointer
             move and the next click.
REQUIREMENT: The dock MUST build one driver, so it holds exactly one subscription to each store while
             mounted and none after it unmounts.
```

> Superseded 2026-12-15 (CCR-QD-619): "The questions panel MUST call `useLens` once and read both snapshots from what it
> returns…". The mount builds one driver (`packages/devtools-ui/test/lens/Driver.test.ts`, "the driver holds one
> subscription to the lens and one to the questions store while mounted and none after").

> Superseded 2026-12-15 (CCR-QD-619): "`useLens` MUST take the session and the questions store, subscribe once to the
> questions store and once to the session, in that order, and return both snapshots exactly as read" and "The draw effect
> MUST draw over the guards read from the adapter's own subscription…". `Driver.ts` subscribes to the lens and then to the
> questions store (`lens.subscribe(onLens), questions.subscribe(onQuestions)`) and returns no snapshot.

The listed guards reach the driver by one path. It takes the store and not the list, so a draw reads the guards the store
holds and each handler reads the same store when an event arrives, and a caller cannot hand it a list that is not the
store's. The listeners are added when the overlay opens and removed when it closes, so a change in the listed guards
re-attaches nothing. The driver is package-private to `@qadi/devtools-ui`
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)).

> Superseded 2026-12-15 (CCR-QD-619): "The listed guards reach the adapter by one path… The listener effect stays keyed on
> the mode and on the two stores… no ref carries the guards and none is written during render. `UseLens` is
> package-private and in neither barrel". That was the React hook; `useLens` and `UseLens` were removed with the React
> dock (phase 122).

Pinned by `packages/devtools-ui/test/lens/Driver.test.ts` ("the driver holds one subscription to the lens and one to the questions store while mounted and none after"),
`packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts` (LQ1, a highlight follows a guard the store
republishes; LQ2, a move and a click resolve against the store's current list; LQ3, a guard dropped from the store leaves
no overlay; LQ4, one subscription to each store across the publishes) and `packages/devtools-ui/test/ported/Lens.dock.test.ts`
("a guard that registers while picking is found by the next pointer move and the next click"). Specified in ADR-QD-197
(CCR-QD-476).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/Lens.adapter.test.tsx`",
> "`packages/devtools/test/react/Lens.dock.test.tsx`",
> "`packages/devtools/test/react/Lens.questions.characterisation.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`Lens.adapter.test.tsx`: its cases are re-expressed without React in
> `lens/Driver.test.ts`, the island's lens being a driver and not a hook); the case titled "the panel holds one
> subscription to the lens while it is mounted and none after"; "the panel holds one subscription to the questions store
> while it is mounted and none after" is "the driver holds one subscription to the lens and one to the questions store
> while mounted and none after" there.

## BEH-QD-759: The dock's two stop notices come from one hook, each with its own ledger, each following its feed's restart

> **Decision:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) (amended by [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md)) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md)

> **Amended 2026-12-15 (CCR-QD-619).** The island has no hook and no notice component: `useStopNotice`, `StopNoticeProps`,
> `TimelineNotice` and `DiagnosticsNotice` were removed with the React dock (phase 122, ADR-QD-242). `state/Announcer.ts`
> in `@qadi/devtools-ui` keeps one stop ledger over the model's `explanation` with the model's `announcesStop` and
> `recordStop` (exported from `@qadi/devtools`' root) and sets the dock root's alert to one sentence once per stop,
> whichever tab is open; the stop card (`state/StopCard.ts`, drawn by `dock/panels/StoppedBox.tsx`) is not live and draws
> the rest of the words and `Restart`, which reaches the feed the model holds now
> ([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live)).
> The requirements and the paragraph below are the React dock's, kept as the record.

```ts
const useStopNotice: <S>(status: S, onRestart: () => void) => StopNoticeProps<S>;
```

```
REQUIREMENT: The dock frame MUST take the props of the diagnostics notice and of the timeline notice from one
             hook, `useStopNotice`, called once per feed.
REQUIREMENT: Each feed MUST have its own stop ledger, held by the frame so that it outlives every screen, and a
             second stop of one feed MUST announce only its own notice again.
REQUIREMENT: The props a notice reads MUST change when its feed's status or its feed's `restart` changes, so a
             model rebuilt after a hidden `Activity` hands the notice the rebuilt feed's `restart`.
REQUIREMENT: The props of a stop notice MUST be one type, `StopNoticeProps<S>`, of which the two notices' prop
             types are aliases.
```

The notices say a stop the same way on every screen that reads the feed
([BEH-QD-520](#beh-qd-520-every-screen-that-reads-the-timeline-states-a-stop-the-same-way),
[BEH-QD-507](#beh-qd-507-a-defect-stops-the-poll-visibly-and-a-restart-resumes-it)): one alert per stop, however many
screens mount the notice and under StrictMode. That is a property of the ledger, and a ledger shared by the two feeds would
make one feed's second stop swallow or repeat the other's. The memo follows the feed's `restart` and not the model: each
feed's `restart` is one closure per feed, so it is the identity that moves when a feed is rebuilt. A hook and not a plain
helper, because the ledger is a `useReducer` over `recordStop` and the props a `useMemo`, which a function that is not a hook cannot own. The reducer is the pure transition of `model/StopLedger.ts` ([BEH-QD-778](#beh-qd-778-the-ledger-transition-is-one-pure-function-a-new-stop-counts-once-and-a-recorded-stop-returns-the-same-ledger)) and the box derives its own key ([BEH-QD-776](#beh-qd-776-a-stop-notices-box-derives-its-own-key-and-a-notice-passes-none)).
`useStopNotice` and `StopNoticeProps` are package-private and in neither barrel
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)).

Pinned by `packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts` (DS1 to DS3, each stop announced once
across tab switches, a second stop remounting only its own box, and Restart restarting the rebuilt feed of its own kind),
`packages/devtools-ui/test/ported/TimelineNotice.test.ts` (TN1 to TN10, TN12 and TN13),
`packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts` (N1 to N5 and N7 to N15), `packages/devtools/test/model/StopLedger.test.ts` (L1 to L6, LAW1 to LAW3, the ledger
transition as a table),
`packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts` (A1 to A5, each stop announced once through the dock) and
`packages/devtools-ui/test/ported/StopNotice.test.ts` (H1 to H3, C1, re-expressed at the mount). Specified in ADR-QD-197 (CCR-QD-476), amended by ADR-QD-201
(CCR-QD-480).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DiagnosticsNotice.test.tsx`",
> "`packages/devtools/test/react/DockFrame.announce.characterisation.test.tsx`",
> "`packages/devtools/test/react/DockFrame.stops.characterisation.test.tsx`",
> "`packages/devtools/test/react/TimelineNotice.test.tsx`", "`packages/devtools/test/react/useStopNotice.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`useStopNotice.test.tsx`: its cases are
> re-expressed in `ported/StopNotice.test.ts`, the island having no hook); it read "(TN1 to TN15)"; it read "(N1 to N15)";
> it read "(H1 to H3, C1, the hook alone)".

## BEH-QD-760: A fresh inputs record with equal fields publishes nothing, and the per-render hand-over is kept

> **Decision:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Scope:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Invariant:** [INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)

```
REQUIREMENT: A hook that hands its value a fresh inputs record with fields equal to the last MUST publish
             nothing from the value's stores, read nothing and subscribe nothing, and a record in which a
             field moved MUST publish.
REQUIREMENT: The hooks MUST hand the inputs record over each time its identity changes, and MUST NOT memoise
             it, compare it shallowly or otherwise decide whether an input moved.
```

The record is rebuilt on every render by the timeline hook, by the dock's own destructuring of its props, and by a host
that calls the diagnostics hook with an options literal, and the value's own `configure` is the rule that makes the
repeat free ([BEH-QD-732](#beh-qd-732-a-configure-in-which-no-input-moved-changes-nothing)). A memo in one hook would
save a function call and buy no behaviour, would make one of three hooks follow a different rule, and the hand-over of the
other hooks is what drives the retry of a gate registry whose watch failed: a registry whose `subscribe` threw is
subscribed again by a `configure` that hands the same registry
([INV-QD-403](../invariants.md#inv-qd-403-a-configure-that-moves-no-input-reaches-no-host-code-the-retry-of-a-failed-watch-excepted)).
The cost of keeping the record is pinned as nothing, and a moved capacity is the control showing the counter can see a
publish.

Pinned by `packages/devtools/test/react/useTimeline.inputs.characterisation.test.tsx` (TI1, a fresh options object with
the same capacity and source publishes nothing from either store; TI2, no options after no options publishes nothing; TI3,
a moved capacity publishes), `packages/devtools/test/model/GatesFeed.test.ts` ("G43 (twin of M43): a registry whose
subscribe threw is subscribed again by a configure with the same registry") and
`packages/devtools-ui/test/ported/DockRegistryReads.test.ts` ("a registry whose subscribe throws is subscribed again by each
build and read never"; "a re-render with a fresh inputs record holding the same fields reads nothing and subscribes
nothing"). Specified in ADR-QD-197 (CCR-QD-476).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DockRegistryReads.test.tsx`"; the dock's React tests
> moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-761: The hydration block is one of three states, counts win over the poll's status, and zero is never shown for no reporter

> **Decision:** [ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md) ·
> **Scope:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Invariant:** [INV-QD-415](../invariants.md#inv-qd-415-the-hydration-view-is-pure-and-total-over-its-two-input-fields-and-its-two-unions-are-closed)

```ts
interface HydrationInput {
  readonly hydration: HydrationActivity | undefined;
  readonly unsampled: boolean;
}

type HydrationView = Pending | Unwired | Counts;

const hydrationView: (input: HydrationInput) => HydrationView;
```

```
REQUIREMENT: `hydrationView` MUST return `Counts` whenever the reading holds hydration counts, whatever the
             unsampled flag says, and otherwise `Pending` when the poll has not sampled and `Unwired` when it
             has.
REQUIREMENT: The block MUST NOT show a count of zero for a reading that holds none: with no counts it MUST be
             `Pending` or `Unwired`, never `Counts` over zeroes.
```

| Counts in the reading | The poll has not sampled | The poll has sampled or is off |
| --------------------- | ------------------------ | ------------------------------ |
| present | `Counts` | `Counts` |
| absent | `Pending` | `Unwired` |

The poll has not sampled while it is `Starting`, and while it is `Stopped` without ever having sampled
([BEH-QD-323](#beh-qd-323-diagnostics-are-sampled-by-the-model-and-a-sample-that-changed-nothing-changes-nothing)); an
`Off` poll and a `Live` or a sampled `Stopped` one have sampled, or were never asked to. Counts a host handed to the dock
answer the question the pending phrase asks, so they win while the poll is still starting and after it stopped unsampled.
`Pending` renders `no counts read yet.` and `Unwired` renders the advice that names `diagnostics`, `hydration` and
`hydrationActivity`, because nobody counting is not the same statement as nothing to count
([BEH-QD-218](#beh-qd-218-every-screen-degrades-to-an-explanation)). The view reads two fields and never the status, so the
decision cannot differ between two statuses that agree on whether the poll has sampled. No fourth state for a reading whose
counts are all zero exists: that reading is `Counts`, and `0 dehydrated entries` is correct English.

Pinned by `packages/devtools/test/model/HydrationView.test.ts` (V1, no counts and a sampled poll is unwired; V2, no counts
and an unsampled poll is pending; V3, counts while unsampled are counts), `packages/devtools/test/model/DockModel.test.ts`
(M57, the store holds the unwired view on a bare model, the pending one while the poll layer is still building and the
counts handed to it from the first snapshot),
`packages/devtools-ui/test/ported/QuestionsPanel.hydration.characterisation.test.ts` (H11, supplied counts while the poll is
starting; H12, supplied counts while it stopped unsampled; H13, supplied counts win over a live poll's) and
`packages/devtools-ui/test/ported/QuestionsPanel.test.ts` ("says when nothing is wired, rather than showing zero"; "renders a
view still waiting for its first sample as no counts read yet"; "renders an unwired view with the fix it names"). Specified
in ADR-QD-198 (CCR-QD-477).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/QuestionsPanel.hydration.characterisation.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui`
> (phase 122, ADR-QD-242).

## BEH-QD-762: The hydration block's rate, drops and scope sentences are composed in the model, each with its plural rule

> **Decision:** [ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md) ·
> **Scope:** [ADR-QD-168](../decisions/168-a-port-card-is-a-model-row.md) ·
> **Invariant:** [INV-QD-415](../invariants.md#inv-qd-415-the-hydration-view-is-pure-and-total-over-its-two-input-fields-and-its-two-unions-are-closed)

```ts
type HydrationDropsView = None | Raised;

interface Counts {
  readonly dehydrated: number;
  readonly seeded: number;
  readonly rechecked: number;
  readonly mismatched: number;
  readonly rate: string | undefined;
  readonly drops: HydrationDropsView;
  readonly scope: string;
}
```

```
REQUIREMENT: `Counts` MUST carry the four counts unchanged, and its `rate` MUST be absent when nothing was
             re-checked and otherwise `{mismatched} of {rechecked} re-checked question{s} disagreed with the
             server.`, with `s` dropped when exactly one was re-checked.
REQUIREMENT: `drops` MUST be `Raised` with exactly the reasons whose count is above zero, as given and in the
             order given, a reason the closed set does not know keeping its reason and its meaning, and
             otherwise `None`, whose text MUST be `Nothing was dropped. All {n} reasons are watched.` with `n`
             the number of reasons the reading lists.
REQUIREMENT: `scope` MUST begin `Process-wide totals, not this page's.` and continue with the sentence that says
             what the difference of the two counters means: `{n} dehydrated entr{y|ies} have no seeding counted
             in this process.` when it is not negative, with `y` at exactly one, and the sentence that this
             process seeded more than it built, so it is a client reading payloads rendered elsewhere, when it
             is.
```

Each sentence is composed once, in the view, so a flipped comparison or a dropped plural is a mutant the devtools mutation
run measures and not a string reachable only by mounting the dock. The scope note is one string, which the panel renders as
one text node and a test asserts whole. The difference of the counters is `unaccountedEntries`, which refuses a negative one,
the ordinary case in a browser that seeds from payloads built elsewhere
([BEH-QD-231](./19-hydration.md#beh-qd-231-what-crossed-the-network-is-counted-at-both-ends)). The wording of every
sentence is what the panel rendered before the view existed, and the fixed advice of `Unwired` and `no counts read yet.`
are not composed and stay in the panel.

Pinned by `packages/devtools/test/model/HydrationView.test.ts` (V4, the four numbers pass through unchanged; V5 to V7, no
rate at zero re-checks, the singular at one and the plural at four; V8 to V12, the all-clear counting nine reasons and none
listed, exactly the raised rows, a drop at count one raised and one at zero not, and a foreign reason kept verbatim; V13 to
V16, `0 dehydrated entries`, one entry, six entries and a client reading payloads; V17, the same reading twice gives equal
views and leaves the input alone) and `packages/devtools-ui/test/ported/QuestionsPanel.hydration.characterisation.test.ts` (H1
to H10, the same cells through the rendered panel byte for byte). Specified in ADR-QD-198 (CCR-QD-477).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/QuestionsPanel.hydration.characterisation.test.tsx`";
> the dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-763: The hydration store is one moment, keyed on the counts and the unsampled flag by identity

> **Decision:** [ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-416](../invariants.md#inv-qd-416-the-hydration-stores-key-compares-its-two-fields-by-identity-and-the-readings-counts-are-read-and-never-copied)

```
REQUIREMENT: `DockModel.hydration` MUST be computed from the shown reading, and MUST keep its reference,
             notifying no subscriber, unless the reading's hydration counts or the unsampled flag changed
             identity.
REQUIREMENT: The store MUST be built with the other derived stores, after `services` and before any host
             listener, and `configure` MUST have no step of its own for it.
```

As [BEH-QD-615](#beh-qd-615-the-services-store-is-one-moment-and-keeps-its-reference-when-nothing-moved) does for the
services, the view is made once and a poll that changed neither key field notifies nothing. The key is `{ hydration,
unsampled }`, the counts compared by identity because the diagnostics fold keeps an equal field's reference
([INV-QD-411](../invariants.md#inv-qd-411-the-diagnostics-reading-changes-identity-only-when-a-field-moved-and-an-equal-field-keeps-its-reference)),
and the flag is the same `isUnsampled` the services key reads, from the same shown snapshot. The rule is the identity of the
two fields and not a promise about any status transition. A feed that stops after it has sampled (`Live` to `Stopped`)
changes neither, and the store keeps its view. A feed switched on (`Off` to `Live`) passes through `Starting`, which has not
sampled, so the store notifies twice and ends on a new view that is structurally equal to the one before when the counts were
handed to the dock: a re-render and not a change the block shows. The store is a parent of nothing and a child of the shown
reading, so a listener of it that throws is called in the eleventh step of a `configure`, the shown reading's refresh,, after the services listeners, and
what it threw reaches the caller in the same step's aggregate
([BEH-QD-742](#beh-qd-742-what-the-steps-of-a-configure-threw-surfaces-once-after-the-last-step)).

> Superseded 2026-12-15 (CCR-QD-619): "…is called in the seventh step of a `configure`". The shown reading's refresh is
> the eleventh of fifteen steps (BEH-QD-741).

Pinned by `packages/devtools/test/model/DockModel.test.ts` (M58, a poll whose reading equals the last publishes nothing and
a configure handing other counts publishes once; M59, the `Starting` to `Live` flip with counts handed over publishes once
and the two views are equal; M60, a stop after a sample publishes nothing, and `Off` to `Live` moves the reference to an
equal view), `packages/devtools/test/model/ConfigureRule.test.ts` (CR22, the hydration store hears one notification while
the poll layer is still building and two once it has built) and `packages/devtools/test/model/DockModel.listeners.test.ts`
(DL21, a throwing hydration listener leaves every input applied; DL22, a services listener and a hydration listener that
both throw are one nested aggregate in that order). Specified in ADR-QD-198 (CCR-QD-477).

## BEH-QD-764: The questions panel renders the hydration view's tag and decides nothing, and every test id is kept

> **Decision:** [ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) ·
> **Invariant:** [INV-QD-415](../invariants.md#inv-qd-415-the-hydration-view-is-pure-and-total-over-its-two-input-fields-and-its-two-unions-are-closed)

```
REQUIREMENT: `QuestionsPanel` MUST read the hydration view from the store it is handed and render its tag, and
             MUST choose no state, compose no sentence and read no status; a panel handed no store MUST render
             the unwired advice.
REQUIREMENT: Every `data-testid` of the hydration block MUST be what it was, and so MUST every rendered word,
             for every status and every reading.
```

The panel maps the three tags to markup through one hoisted exhaustive match, so a fourth tag is a compile error there. The
test ids are `qadi-hydration-pending`, `qadi-hydration-unwired`, the four count cells (`qadi-hydration-dehydrated`,
`-seeded`, `-rechecked` and `-mismatched`), `qadi-hydration-rate`, `qadi-hydration-drops`, `qadi-hydration-drop`,
`qadi-hydration-no-drops` and `qadi-hydration-scope`. A reason a host supplied renders as text and never as markup. The
panel imports neither the unsampled predicate nor the helper behind the scope sentence.

Pinned by `packages/devtools-ui/test/ported/QuestionsPanel.test.ts` ("renders a view still waiting for its first sample as no
counts read yet"; "renders an unwired view with the fix it names"; "renders the four counts, the rate, each raised drop and
the scope under their test ids"; "renders a counts view with no rate as nothing dropped, without a rate line"; "renders each
drop's reason as text"), `packages/devtools-ui/test/ported/QuestionsPanel.hydration.characterisation.test.ts` (H1 to H13, the
block's bytes over every cell of status and reading) and `packages/devtools/test/model/HydrationView.tst.ts` ("the view is
exactly pending, unwired or counts"; "the drops view is exactly none or raised"). Specified in ADR-QD-198 (CCR-QD-477).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/QuestionsPanel.hydration.characterisation.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui`
> (phase 122, ADR-QD-242).

## BEH-QD-765: The dock frame follows the poll's status alone

> **Decision:** [ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md)

> **Amended 2026-12-15 (CCR-QD-619).** The island has no `DockFrame` and calls no `useDiagnosticsStatus`: the shell
> (`packages/devtools-ui/src/dock/Shell.tsx`) reads the model's stores, and the rule is held as what a reader can see, a
> poll that moves only the reading changing nothing under the dock root
> (`packages/devtools-ui/test/ported/DockFrame.renders.test.ts`, R1 to R3, counted as DOM mutations).
> `useDiagnosticsStatus`, which stayed in `packages/devtools/src/react/useStoreSnapshot.ts` as package-private code called by no
> module of `src`, is removed with its one test (2026-12-16, CCR-QD-624); it was in neither barrel, so no public name moves.
> The listing, the requirements and the paragraph below are the React dock's, kept as the record.

```ts
const useDiagnosticsStatus: (readout: DiagnosticsReadout) => DiagnosticsStatus;
```

```
REQUIREMENT: `DockFrame` MUST read the diagnostics poll's status and nothing else of its snapshot, and MUST hand
             the screens no reading, so a poll that moves only the reading commits nothing under the dock.
REQUIREMENT: A poll that changes the status MUST still reach the frame, so a stop is announced.
```

The frame subscribes to the diagnostics store through a derived `getSnapshot` that picks the status, the shape
`usePaused` has for the timeline. React compares the picked status with `Object.is`, and the feed keeps `Live`'s identity
across samples that change no status, so a poll that moved only a count renders nothing. The hydration block reads its own
store ([BEH-QD-764](#beh-qd-764-the-questions-panel-renders-the-hydration-views-tag-and-decides-nothing-and-every-test-id-is-kept)),
so counts handed to a mounted dock still reach it. `useDiagnosticsStatus` is package-private and in neither barrel
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)).

Pinned by `packages/devtools-ui/test/ported/DockFrame.renders.test.ts` (R1, a poll that moves only the reading commits
nothing under the dock; R2, a poll that stops the feed commits, so the count is not blind; R3, counts handed to a mounted
dock reach the open hydration block, and later counts replace them) and
`packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts` (DS1 to DS3, held). Specified in ADR-QD-198
(CCR-QD-477).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DockFrame.renders.test.tsx`",
> "`packages/devtools/test/react/DockFrame.stops.characterisation.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-771: A stated run starts in one order, rethrows what its publish threw, drops a stale write and starts nothing once closed

> **Decision:** [ADR-QD-200](../decisions/200-one-scoped-run-that-states-its-stop.md) ·
> **Scope:** [ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md) ·
> **Invariant:** [INV-QD-419](../invariants.md#inv-qd-419-a-stop-is-stated-once-for-the-current-run-only)

The timeline feed, the diagnostics feed and the simulation session start a run through one package-private module,
`StatedRun.ts`, which composes the superseding run and is in neither barrel
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)). A store supplies a plan of two callbacks: `starting`,
which publishes what shows while the run starts, and `engine`, the run itself. The module owns the order between them, so
no store restates it, and the callback form is what lets a store publish between taking a token and forking.

```
REQUIREMENT: `start` MUST supersede the current run, call the plan's `starting`, and then fork the plan's engine, built
             after `starting` returns and run once.
REQUIREMENT: A throw on the state `starting` publishes MUST NOT stop the engine from starting, and MUST be rethrown out
             of `start` once the engine has started, one value as itself and several as one `AggregateError`.
REQUIREMENT: A write the engine makes through the guard MUST land while its run is the current one, and MUST be dropped
             before the value is read once a newer start has replaced the run.
REQUIREMENT: After the owning scope has closed `start` MUST call neither `starting` nor the engine, and `closed` MUST
             read true.
REQUIREMENT: A `starting` that starts a newer run MUST leave only the newer engine running.
```

The engine is built after `starting` returns, so a plan can read what the publish changed: the session reads its ports and
clock after it has committed `Running`. A store's `restart` builds its own plan, so a restart on a bare timeline feed reads
the empty source and publishes nothing a feed with no source did not already show.

Pinned by `packages/devtools/test/model/StatedRun.test.ts` (ST1, the starting state is published before the engine runs,
and the engine runs once; ST2, a starting state whose listener throws is rethrown once by identity after the engine has
started; ST12, after the scope closed `start` calls neither the starting state nor the engine; ST13, the guard passes a
write from the current run and drops one from a run a newer start replaced; ST16, a starting state that starts a newer run
leaves only the newer engine running) and
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC7, a timeline listener that throws on the `Reading` of a
restart and reconfigures from the same call is rethrown once, and only the newer read reads; SC8, the same for the
diagnostics feed's `Starting`; SC9 is the session's, under [BEH-QD-774](29-devtools-simulator.md#beh-qd-774-a-broken-simulation-run-reports-its-cause-in-the-one-stop-text)).
Specified in ADR-QD-200 (CCR-QD-479).

## BEH-QD-772: A run's stop is stated once, for the current run's own failure, and never for an interruption from outside

> **Decision:** [ADR-QD-200](../decisions/200-one-scoped-run-that-states-its-stop.md) ·
> **Scope:** [ADR-QD-182](../decisions/182-one-total-thrown-value-to-text-rule-exported-by-core.md) ·
> **Invariant:** [INV-QD-419](../invariants.md#inv-qd-419-a-stop-is-stated-once-for-the-current-run-only)

A fiber handle drops a dead fiber without a word, so a run that ended on anything but success must be said to have, or a
status that read `Reading` or `Live` would look current while nothing ran. The stated run states it, once, for every store.

```
REQUIREMENT: A run that is current and whose own work ends on anything but success MUST be stopped, with `causeMessage` of
             its cause as the reason: a defect, a failure and an interruption the run gave itself alike, and
             `a value that could not be described` for a value that cannot be rendered.
REQUIREMENT: An interruption from outside MUST NOT be stopped: a newer start, `stop` and the scope closing each replace or
             clear the current run before they interrupt it, even when the engine's release dies as it closes.
REQUIREMENT: A run that ends on success, and a run that ends on its own after a newer one began, MUST state nothing.
```

An interruption from outside never resumes the forked body, so its exit is never read: that was measured with an engine that
never ends and with one that swallows its own interruption. A self-interrupt resumes the body as the current run, and a
natural end after a newer start resumes it not current, which is why the second requirement above holds without a check on
the cause's kind. So a timeline read, a live stream or a diagnostics collector that interrupts itself reads `Stopped`, and a
source that ends by itself stays `Reading`. A layer that fails to build is a failed wiring read inside a live feed, not a
stop. The reason is `causeMessage`'s text, in the host's own process, and does not cross a trust boundary
([ADR-QD-182](../decisions/182-one-total-thrown-value-to-text-rule-exported-by-core.md)). The simulation session keeps its
own exit read, so a run that interrupts itself still reads `Broke`
([BEH-QD-774](29-devtools-simulator.md#beh-qd-774-a-broken-simulation-run-reports-its-cause-in-the-one-stop-text)).

Pinned by `packages/devtools/test/model/StatedRun.test.ts` (ST3 to ST6, a current engine that dies, interrupts itself or dies
with a value that cannot be described states one stop in the cause's text and one that succeeds states nothing; ST7 to ST11, a
newer start, a stop, a stop with no run, a stop after completion and a scope close state nothing, a release that dies
included; ST14 and ST15, an engine that starts a newer run and then dies or interrupts itself states nothing; ST17, a model
property over random commands),
`packages/devtools/test/model/TimelineFeed.stop.test.ts` (TX1 to TX7),
`packages/devtools/test/model/DiagnosticsFeed.stop.test.ts` (DX1 to DX7) and
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC1, a timeline read that ends by itself stays `Reading`;
SC2, a read that dies is stopped once and keeps its entries; SC6, a collector that dies is stopped, sampled or not).
Specified in ADR-QD-200 (CCR-QD-479).

## BEH-QD-773: A feed's configure runs one prologue: closed guard, normaliser, identity gate, hold, then its steps

> **Decision:** [ADR-QD-200](../decisions/200-one-scoped-run-that-states-its-stop.md) ·
> **Scope:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Invariant:** [INV-QD-420](../invariants.md#inv-qd-420-a-configure-reads-nothing-after-close-and-moves-nothing-before-its-input-is-complete-and-changed)
>
> **Amended in CCR-QD-487 (ARCH-142, 2026-11-28).** The record gave the prologue a rule that carried the feed's reader and
> setter of its inputs, and listed the order of the calls as one thing a row asserts. The prologue owns the
> cell: `makeConfigure(owner, rule, steps)` takes the feed's run as its owner and a rule of three facts, writes the held
> inputs in its own lines and answers them through `held()`
> ([BEH-QD-811](#beh-qd-811-the-configure-prologue-holds-each-feeds-inputs)). The requirements below say so, and the rows
> are named for what a caller observes of them. The title is kept so that every link to it holds.

The timeline feed, the diagnostics feed and the gates feed take their inputs only through `configure`, and each did the same
things before it did anything of its own. One package-private function, `makeConfigure(owner, rule, steps)` in
`ConfigurePrologue.ts`, states them in order, and a feed supplies its run as the owner, the rule and the steps.

```
REQUIREMENT: A `configure` after the owning scope has closed MUST call nothing past the closed guard, even for an input the
             normaliser would refuse.
REQUIREMENT: A refused input MUST throw from the normaliser before the held inputs are read, compared or written, or a step
             runs.
REQUIREMENT: An input the identity gate calls the same MUST return before the write and the steps.
REQUIREMENT: The prologue MUST write the held inputs before the steps run, and the feed MUST read them only through `held()`.
REQUIREMENT: The steps MUST receive the wanted inputs and the ones held before them.
REQUIREMENT: The identity gate MUST receive the held inputs first and the wanted ones second.
```

The identity gate is the rule's sameness, because "the same" differs: the diagnostics feed compares absent options, and the
gates feed also retries a failed watch. The held inputs are written before the steps run and the steps read them when they
run, so a `configure` nested in a step decides ([BEH-QD-745](#beh-qd-745-a-configure-made-from-inside-a-step-decides-the-end-state-and-a-listener-that-always-reconfigures-never-ends)).
The gates feed shares only the prologue, and keeps forking its cadence before it publishes
([BEH-QD-744](#beh-qd-744-the-work-a-status-announces-starts-whatever-a-listener-throws-on-that-status)).

Pinned by `packages/devtools/test/model/ConfigurePrologue.test.ts` (CP1 to CP9: the closed guard, the refusal, the gate, the
held inputs inside the steps, a nested configure, the gate's argument order, a step that throws, `held()` before and
after, and an input the gate calls the same though it differs; each asserts what a caller observes, counted and never ordered,
and the five rows that name their neighbours hold the order together),
`packages/devtools/test/model/ConfigureHeld.characterisation.test.ts` (CH1 to CH6, what each feed holds after a nested
configure and after the scope closed) and
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC12, a configure after a feed's scope closed reads and
publishes nothing, a capacity the timeline refuses included). Specified in ADR-QD-200 (CCR-QD-479) and ADR-QD-208
(CCR-QD-487).

## BEH-QD-776: A stop notice's box derives its own key, and a notice passes none

> **Decision:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Scope:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Invariant:** [INV-QD-421](../invariants.md#inv-qd-421-a-stops-key-is-the-same-before-and-after-it-is-recorded-and-recording-a-recorded-stop-returns-the-same-ledger)

> **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing was "interface StoppedBoxProps<S>" with eight props, the notice
> and seven beside it (the reason, the lead, the body, the two labels, the feed and whether it was sampled); the
> paragraph below said a notice hands the box its notice props "with the copy and the feed"; and SB1 was "the stopped box built
> from the notice props whole". The box takes the notice props, the feed and the stop, and reads the copy, the test-id prefix and
> the focus target from the feed's row
> ([BEH-QD-834](#beh-qd-834-a-stopped-feeds-copy-test-ids-and-focus-target-are-its-row-of-one-closed-table),
> [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md)).

> **Amended 2026-12-15 (CCR-QD-619).** The island's stop card keys nothing and decides no alert: `StoppedBox`
> (`packages/devtools-ui/src/dock/panels/StoppedBox.tsx`, its props `{ view, onRestart }`) draws a `StopCardView`
> (`state/StopCard.ts`) and carries no `role="alert"`. `state/Announcer.ts` in `@qadi/devtools-ui` keeps one stop ledger
> over the model's `explanation` with the model's `announcesStop` and `recordStop` (exported from `@qadi/devtools`' root)
> and sets the dock root's alert to one sentence once per stop, whichever tab is open; the stop card (`state/StopCard.ts`,
> drawn by `dock/panels/StoppedBox.tsx`) is not live and draws the rest of the words and `Restart`, which reaches the feed
> the model holds now
> ([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live)).
> `stoppedKey` is a public read of `@qadi/devtools`' root (`model/StopLedger.ts`, BEH-QD-778). The listing, the
> requirements and the paragraph below are the React dock's, kept as the record.

```ts
const stoppedKey: <S>(ledger: StopLedger<S>, status: S) => number;

interface StoppedBoxProps<K extends StoppedFeed> {
  readonly notice: StopNoticeProps<StatusOf[K]>;
  readonly feed: K;
  readonly stop: StopOf<K>;
}
```

```
REQUIREMENT: The stopped box MUST derive its own key from the stop it is shown and the ledger it is handed, so a second
             stop is a new mount, and a notice MUST pass the box no key.
REQUIREMENT: A notice MUST hand the box the notice props it was given, whole, and MUST keep no private binding of the
             ledger.
```

A component cannot set its own `key`, so `StoppedBox` is a wrapper that renders a module-private body keyed on
`stoppedKey(notice.announced.ledger, notice.status)`, and the body holds everything else. The two notices
(`TimelineNotice`, `DiagnosticsNotice`) read the ledger through no ref and hold no `Binding`: each arm takes the notice's props,
the fields of the value the dock's hook returned, and hands them on as the box's one `notice` prop, with the feed and the stop it read; the copy is the feed's own row of `FEEDS`. A stop the ledger has
not recorded is keyed one above the ledger's count, and a recorded stop is keyed by the count it was recorded at, so the key
moves only when the stop does ([INV-QD-421](../invariants.md#inv-qd-421-a-stops-key-is-the-same-before-and-after-it-is-recorded-and-recording-a-recorded-stop-returns-the-same-ledger)).
`StopNoticeProps` keeps its name, and the two notices' prop types stay its aliases
([BEH-QD-759](#beh-qd-759-the-docks-two-stop-notices-come-from-one-hook-each-with-its-own-ledger-each-following-its-feeds-restart)).

Pinned by `packages/devtools/test/model/StopLedger.test.ts` (L1 to L6, the key of a first, a recorded, a second and an equal-field
stop), `packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts` (A2, a second stop remounts its own box;
A5, the commit that records a stop does not), `packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts` (N12, a second stop on a
mounted notice remounts it) and `packages/devtools-ui/test/ported/Simulator.test.ts` (SB1, the stopped box built from the
notice props, the feed and the stop shows its reason in a labelled focusable `pre` in the reason style). Specified in ADR-QD-201 (CCR-QD-480) and ADR-QD-212
(CCR-QD-491).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DiagnosticsNotice.test.tsx`",
> "`packages/devtools/test/react/DockFrame.announce.characterisation.test.tsx`",
> "`packages/devtools/test/react/Simulator.broke.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui`
> (phase 122, ADR-QD-242) (`Simulator.broke.test.tsx`: its cases are the `Simulator.broke` describe of
> `ported/Simulator.test.ts`).

## BEH-QD-777: A box decides its alert as it mounts, from the committed ledger, and records its stop at commit, never during render

> **Decision:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Scope:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Invariant:** [INV-QD-422](../invariants.md#inv-qd-422-the-stop-ledger-is-written-only-by-a-box-at-commit-never-during-render-or-at-module-scope-and-the-alert-role-is-never-added-to-or-removed-from-a-mounted-element)

> **Amended 2026-12-15 (CCR-QD-619).** The island records a stop when its announcer reads it, outside any render:
> `state/Announcer.ts` in `@qadi/devtools-ui` keeps one stop ledger over the model's `explanation` with the model's
> `announcesStop` and `recordStop` (exported from `@qadi/devtools`' root) and sets the dock root's alert to one sentence
> once per stop, whichever tab is open; the stop card (`state/StopCard.ts`, drawn by `dock/panels/StoppedBox.tsx`) is not
> live and draws the rest of the words and `Restart`, which reaches the feed the model holds now
> ([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live)).
> `AnnouncedStops` and the box's layout effect were removed with the React dock (phase 122); the rule is pinned by
> `packages/devtools-ui/test/state/Announcer.test.ts` and the ported files below, of which `TimelineNotice.test.ts` holds
> no TN14. The listing, the requirements and the paragraph below are the React dock's, kept as the record.

```ts
const announcesStop: <S>(ledger: StopLedger<S>, status: S) => boolean;

interface AnnouncedStops<S> {
  readonly ledger: StopLedger<S>;
  readonly record: (status: S) => void;
}
```

```
REQUIREMENT: A stopped box MUST decide whether its alert is present once, as it mounts, from the ledger it is handed, and
             MUST NOT add the alert role to or remove it from an element that is mounted.
REQUIREMENT: A stopped box MUST record its stop in a layout effect, after it commits, and MUST write nothing during render.
REQUIREMENT: A render that is thrown away, and a render React does twice, MUST record nothing, so the alert is still decided
             from an unrecorded ledger.
```

The alert is decided by `announcesStop(announced.ledger, status)` in the body's `useState` initializer, a decision read from a
prop at mount, and the stop is recorded by `announced.record(status)` in a `useLayoutEffect` keyed on `record` and the status.
The effect is keyed on the call and not on the handle, so the re-render the record causes builds a new handle and re-runs
nothing, and a box handed another feed's ledger records there. The layout timing lands the record's re-render before paint.
Under StrictMode the doubled render reads the same unrecorded ledger twice and the alert is kept
([BEH-QD-509](#beh-qd-509-every-screen-that-reads-the-diagnostics-states-its-status-the-same-way),
[BEH-QD-520](#beh-qd-520-every-screen-that-reads-the-timeline-states-a-stop-the-same-way)).

Pinned by `packages/devtools-ui/test/ported/StopNotice.test.ts` (H1, a render that is thrown away announces nothing; C1, a newly
shown stop adds at most one commit), `packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts` (A1, each stop
announced once and silent on every revisit; A3, a box mounted again for the announced stop is silent and kept by a re-render),
`packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts` (N9, a stop alerts once and a strict-mode first render still alerts),
`packages/devtools-ui/test/ported/TimelineNotice.test.ts` (TN7, a strict-mode first render still alerts; TN14, a notice mounted
again for the announced stop is silent and kept by a re-render, and a new stop alerts on a new element) and `packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts` (D7, a stop
is alerted on the first screen that shows it and silent on every revisit). Specified in ADR-QD-201 (CCR-QD-480).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DiagnosticsNotice.test.tsx`",
> "`packages/devtools/test/react/DiagnosticsScreens.test.tsx`",
> "`packages/devtools/test/react/DockFrame.announce.characterisation.test.tsx`",
> "`packages/devtools/test/react/TimelineNotice.test.tsx`", "`packages/devtools/test/react/useStopNotice.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`useStopNotice.test.tsx`: its cases are
> re-expressed in `ported/StopNotice.test.ts`, the island having no hook).

## BEH-QD-778: The ledger transition is one pure function: a new stop counts once, and a recorded stop returns the same ledger

> **Decision:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Scope:** [ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md) ·
> **Invariant:** [INV-QD-421](../invariants.md#inv-qd-421-a-stops-key-is-the-same-before-and-after-it-is-recorded-and-recording-a-recorded-stop-returns-the-same-ledger)

```ts
interface StopLedger<S> {
  readonly stop: S | undefined;
  readonly count: number;
}

const noStops: StopLedger<never>;
const recordStop: <S>(ledger: StopLedger<S>, status: S) => StopLedger<S>;
```

```
REQUIREMENT: Recording a stop the ledger does not hold MUST return a ledger holding that stop with a count one higher.
REQUIREMENT: Recording the stop the ledger holds MUST return the same ledger, by identity.
REQUIREMENT: A stop MUST be its identity: an equal-field value that is another object MUST be a new stop.
REQUIREMENT: The ledger module MUST import no React and hold no JSX; its names MUST be exported from
             `@qadi/devtools`' root and refused by `@qadi/devtools/react`.
```

> Superseded 2026-12-15 (CCR-QD-619): "The ledger module MUST import no React, hold no JSX and stay out of both barrels."
> Phase 122 exported `noStops`, `recordStop`, `stoppedKey`, `announcesStop` and `StopLedger` from the root
> (`packages/devtools/src/index.ts`), which `@qadi/devtools-ui`'s `state/Announcer.ts` imports;
> `packages/devtools/test/surface.tst.ts` refuses them from the `react` entry.

`recordStop` is the reducer, and `stoppedKey` and `announcesStop` are the two reads over the same value: one transition and two
questions, never one function returning both, because the key is read on every render and the alert once, at mount. The module
is `model/StopLedger.ts`, where the mutation run measures it, and in `packages/devtools/src` only the root barrel imports it; `@qadi/devtools-ui`'s announcer reads it from the root
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)).

> Superseded 2026-12-15 (CCR-QD-619): "…and in `packages/devtools/src` only the box and the hook import it; its tests and
> the notices' test fixtures import it too." The box and the hook were removed with the React dock (phase 122).

Pinned by `packages/devtools/test/model/StopLedger.test.ts` (L1 to L6, the table over a ledger and a status; LAW1 to LAW3, the key
is the same across the record, recording a recorded stop returns the same ledger, and any sequence of stops counts its changes)
and `packages/devtools/test/surface.tst.ts`, which names the ledger's names from the root and refuses them from the
`react` entry. Specified in ADR-QD-201
(CCR-QD-480).

> Superseded 2026-12-15 (CCR-QD-619): "…`packages/devtools/test/surface.tst.ts`, which refuses the ledger's names from
> both entries." It reads them from the root and refuses them from `src/react/index.ts`.

## BEH-QD-779: Each feed's ledger is React state held above the screens, and the box receives the hook's announced handle by identity

> **Decision:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Scope:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Invariant:** [INV-QD-422](../invariants.md#inv-qd-422-the-stop-ledger-is-written-only-by-a-box-at-commit-never-during-render-or-at-module-scope-and-the-alert-role-is-never-added-to-or-removed-from-a-mounted-element)

> **Amended 2026-12-15 (CCR-QD-619).** The island holds no stop ledger in React state: `state/Announcer.ts` in
> `@qadi/devtools-ui` keeps one stop ledger over the model's `explanation` with the model's `announcesStop` and
> `recordStop` (exported from `@qadi/devtools`' root) and sets the dock root's alert to one sentence once per stop,
> whichever tab is open; the stop card (`state/StopCard.ts`, drawn by `dock/panels/StoppedBox.tsx`) is not live and draws
> the rest of the words and `Restart`, which reaches the feed the model holds now
> ([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live)).
> Its one ledger is over the explanation, the one place both feeds' stops are stated, outside every screen.
> `useStopNotice` was removed with the React dock (phase 122), and
> `packages/devtools-ui/test/ported/TimelineNotice.test.ts` holds no TN15. The listing, the requirements and the paragraph
> below are the React dock's, kept as the record.

```ts
const useStopNotice: <S>(status: S, onRestart: () => void) => StopNoticeProps<S>;
```

```
REQUIREMENT: Each feed's stop ledger MUST be held by React state the dock's frame owns, one per feed, so it outlives every
             screen, and a second stop of one feed MUST announce only its own notice again.
REQUIREMENT: The ledger MUST be read and written through no ref and held at no module scope.
REQUIREMENT: The hook MUST return one value across a render that changes nothing it holds, and a new value for a new
             stop or a new restart; the notice MUST hand the box the fields it was given, whole, and the box MUST
             receive the hook's `announced` handle by identity.
```

`useStopNotice` holds `useReducer(recordStop, noStops)` and returns a `useMemo` of `{ status, onRestart, announced: { ledger,
record } }` keyed on the status, the feed's `restart`, the ledger and `record`. The box reads `announced.ledger` as a prop and
calls `announced.record(status)` from its layout effect. The props object itself is not that value: the dock spreads the
hook's value into each notice, so the notice and the box receive a props object built for that render, and nothing keys on
it. What holds across a render that changes nothing is the `announced` handle the box receives, its `record` and its ledger,
and the box's effect is keyed on `record` and the status, never on the props object. The ledger is never inside a box or a screen, because every tab switch
would announce again, and it is one per feed and never one for both. It records which stop was announced and never what a status
says, so it is not a decision held outside an atom (AGENTS.md §13). The cost is one extra `DockFrame` pass per newly shown stop
([ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md)).

Pinned by `packages/devtools-ui/test/ported/StopNotice.test.ts` (H2, a notice follows its feed's restart; H3, the notice is one
value across a re-render that changes nothing), `packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts` (DS1 to
DS3), `packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts` (A1 to A4 across tab switches, restarts and
StrictMode) and `packages/devtools-ui/test/ported/TimelineNotice.test.ts` (TN15, a notice handed another feed's ledger records its
stop there). Specified in ADR-QD-201 (CCR-QD-480).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DockFrame.announce.characterisation.test.tsx`",
> "`packages/devtools/test/react/DockFrame.stops.characterisation.test.tsx`",
> "`packages/devtools/test/react/TimelineNotice.test.tsx`", "`packages/devtools/test/react/useStopNotice.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`useStopNotice.test.tsx`: its cases are
> re-expressed in `ported/StopNotice.test.ts`, the island having no hook).

## BEH-QD-780: A stop no box has shown is not announced, and it alerts on the first screen that shows it

> **Decision:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Scope:** [ADR-QD-197](../decisions/197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) ·
> **Invariant:** [INV-QD-422](../invariants.md#inv-qd-422-the-stop-ledger-is-written-only-by-a-box-at-commit-never-during-render-or-at-module-scope-and-the-alert-role-is-never-added-to-or-removed-from-a-mounted-element)

> **Amended 2026-12-15 (CCR-QD-619).** The island announces a stop when it happens, whichever tab is open:
> `state/Announcer.ts` reads the model's `explanation`, so a stop that happened while no card was drawn is announced at
> once in the dock root's alert region, and the first card drawn after it says nothing
> ([BEH-QD-958](./36-devtools-island.md#beh-qd-958-a-stop-is-announced-once-in-one-sentence-and-its-card-is-not-live),
> `packages/devtools-ui/test/ported/TimelineNotice.test.ts` TN8). The requirements below, which record a stop only when a
> box commits, are the React dock's, kept as the record.

```
REQUIREMENT: A stop MUST be recorded only when a box for it commits, so a stop that happened while no notice was mounted
             MUST NOT count as announced.
REQUIREMENT: The first screen that shows such a stop MUST mount its box with the alert present, for each of the two feeds.
```

A stop is announced when a reviewer can be told of it, and a stop that happened on a screen with no notice has told no one.
Recording at commit is what states that: the ledger knows only the stops a box has shown, so the first box to show a stop finds
it new and alerts, and a box mounted again for a stop already shown is silent
([BEH-QD-509](#beh-qd-509-every-screen-that-reads-the-diagnostics-states-its-status-the-same-way),
[BEH-QD-520](#beh-qd-520-every-screen-that-reads-the-timeline-states-a-stop-the-same-way)).

Pinned by `packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts` (A4, a stop that happened while no notice
was mounted alerts on the first visit to a screen with one, for both feeds),
`packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts` (D8, a stop that happened on a screen with no notice alerts on the
first visit to one) and `packages/devtools-ui/test/ported/TimelineNotice.test.ts` (TN8, a stop first seen on services alerts at the
first timeline tab visited). Specified in ADR-QD-201 (CCR-QD-480).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DiagnosticsScreens.test.tsx`",
> "`packages/devtools/test/react/DockFrame.announce.characterisation.test.tsx`",
> "`packages/devtools/test/react/TimelineNotice.test.tsx`"; the dock's React tests moved with it to `@qadi/devtools-ui`
> (phase 122, ADR-QD-242).

## BEH-QD-796: The join reads the registry's read through one matcher, and a registry that could not be read makes no claim in any row

> **Decision:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Scope:** [ADR-QD-162](../decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) ·
> **Invariant:** [INV-QD-430](../invariants.md#inv-qd-430-the-joins-rule-is-stated-once),
> [INV-QD-343](../invariants.md#inv-qd-343-a-questions-snapshot-pairs-each-asked-question-with-the-guards-asking-it-at-one-moment)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The golden table that pins this has 48 cells and no poll axis: the join no longer reads the poll's
> flag ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).

```
REQUIREMENT: A registry read of Unwatched MUST give the Absent gates view, the one shared empty list as `instances`, and a
             row's `asking` of an empty list for every question: asked by nobody.
REQUIREMENT: A registry read of Read MUST give the Listed gates view, or Empty for an empty list, the registry's own array
             as `instances` and never a copy, and for each row the guards asking that question, in registry order.
REQUIREMENT: A registry read of Failed MUST give the Failed gates view with its reason, the same shared empty list as
             `instances`, and an `asking` of `undefined` for every row, in every combination of the questions' inputs.
```

`fromRegistry` is the one place a registry read is decided, a module-scope `Match.type` over the closed `RegistryRead`, so a
fourth case is a compile error. "A failed registry lists no guard and makes no claim" is its `Failed` arm's alone: `undefined`
is not an empty list, which would say "asked, and nothing is mounted" about a registry nobody could read
([BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved),
[BEH-QD-584](#beh-qd-584-the-gate-registry-is-a-model-input-subscribed-for-the-models-scope)).

Pinned by `packages/devtools/test/model/Gates.join.characterisation.test.ts` (every combination of the registry's read, the
feed's read and the supplied list decides the same two views and rows, 48 cells; a registry that is absent or could
not be read hands over one shared empty list, and a read registry its own array) and
`packages/devtools/test/model/Gates.test.ts` (`joinQuestions`: a failed registry's rows make no claim, and so do a failed
read forged to carry guards, which the types refuse only as a fresh literal). Specified in ADR-QD-205 (CCR-QD-484).

## BEH-QD-797: The questions view is decided in one order, and the thunk's read is consulted only with nothing supplied

> **Decision:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-430](../invariants.md#inv-qd-430-the-joins-rule-is-stated-once),
> [INV-QD-358](../invariants.md#inv-qd-358-the-questions-panels-two-host-inputs-fail-the-same-way-and-neither-stops-the-diagnostics-poll)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The order is the same and is decided in two places: the gates feed chooses between the supplied list and the
> thunk ([BEH-QD-849](#beh-qd-849-a-supplied-list-wins-inside-the-gates-feed-and-the-thunk-is-then-neither-read-nor-ticked)), and
> the join turns the feed's read into the view and withholds nothing for the poll. The requirements are restated. The first read
> "withheld as Unsampled while the poll has not sampled", and "with no thunk, Unsampled while the poll has not sampled and Absent
> after"; `QuestionsView.Unsampled` and `joinSourcesOf` are deleted ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).

```
REQUIREMENT: The gates feed MUST read a supplied list as its `asked` whenever one is supplied, and otherwise
             the thunk's read; the join MUST decide the questions view from that read alone: `Read` gives
             its rows or Empty, `Failed` states its failure, and `Unhanded` gives Absent, whatever the
             poll's status.
REQUIREMENT: The thunk MUST be consulted only when no list is supplied, so a supplied list gives rows,
             or Empty for an empty list, whatever the thunk would answer, and a failure of the thunk is
             then not stated.
REQUIREMENT: The registry's view MUST be independent of the questions' view: a failed questions read MUST leave the registry's
             view alone, and a failed registry read MUST leave the questions' view alone.
```

The first clause is the feed's own branch on the supplied list, `askedOutcome` in `GatesFeed.ts`. `fromAsked` is the second, a
module-scope `Match.type` over the closed `AskedRead` that returns the view for a row builder: Read gives its rows or Empty,
Unhanded gives Absent, and Failed states its reason; the three are exclusive variants of one read, so they hold no order among
themselves
([BEH-QD-618](#beh-qd-618-a-questions-input-that-throws-is-stated-and-the-poll-keeps-running),
[BEH-QD-619](#beh-qd-619-the-questions-store-joins-the-gates-feeds-snapshot-and-reads-no-host-code)).

Pinned by `packages/devtools/test/model/Gates.join.characterisation.test.ts` (the 48-cell table, one literal expected value per
combination), `packages/devtools/test/model/Gates.test.ts` (`joinQuestions`, and a failed read),
`packages/devtools/test/model/GatesFeed.supplied.test.ts` (the feed's choice between a list and the thunk) and
`packages/devtools/test/model/DockModel.test.ts` (J2, a questions input that throws is stated as Failed and the poll stays Live;
J4, a Starting poll does not withhold the thunk's rows, and a thunk's failure is stated; J5, a supplied list wins over the thunk,
whose failure is then not stated). Specified in ADR-QD-205 (CCR-QD-484) and ADR-QD-222 (CCR-QD-502).

## BEH-QD-798: A status flip with supplied questions publishes nothing

> **Decision:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-429](../invariants.md#inv-qd-429-the-joins-input-cannot-carry-a-supplied-list-beside-the-feeds-snapshot-and-a-registry-read-cannot-carry-guards-with-a-failure),
> [INV-QD-343](../invariants.md#inv-qd-343-a-questions-snapshot-pairs-each-asked-question-with-the-guards-asking-it-at-one-moment)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** The second requirement is restated and the case is general now: no poll status moves the questions store, with
> or without a supplied list ([BEH-QD-852](#beh-qd-852-a-poll-status-change-publishes-nothing-to-the-questions-store)). The
> requirement as it was read "With nothing supplied, the same flip MUST move the questions store once", and the paragraph below
> the fence described the unsampled flag in the store's key, which is deleted ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).

```
REQUIREMENT: With questions supplied, the poll's status going from Starting to Live MUST leave the questions store unheard, and
             its snapshot MUST be the same reference.
REQUIREMENT: With nothing supplied, the same flip MUST leave the questions store unheard too.
```

The questions store's only parent is the gates feed, so a flip of the poll's status is not something its key can see, supplied
questions or not. The supplied row is kept because a list that wins inside the feed is the case that needs no poll at all.

Pinned by `packages/devtools/test/model/DockModel.test.ts` (the quiet rows "the poll's status while questions are supplied" and
"the poll's status" of "the questions store moves once per key field", and M34, a supplied question list keeps one snapshot
while the poll goes from Starting to Live). Specified in ADR-QD-205 (CCR-QD-484) and ADR-QD-222 (CCR-QD-502).

## BEH-QD-799: The questions store's key is the gates feed's snapshot

> **Decision:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-430](../invariants.md#inv-qd-430-the-joins-rule-is-stated-once),
> [INV-QD-343](../invariants.md#inv-qd-343-a-questions-snapshot-pairs-each-asked-question-with-the-guards-asking-it-at-one-moment)
>
> **Amended 2026-12-01 (ARCH-147, ADR-QD-222, CCR-QD-502).** Retitled and restated. It was "The poll's lack of a sample matters only with nothing supplied, and the questions
> store's key is the join's input", and it required a fold that gave a supplied list the flag `false` and an absent list the poll's
> own flag; `joinSourcesOf` and `JoinSources` are deleted, and the poll's lack of a sample matters to no question
> ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)).

```
REQUIREMENT: The questions store's key MUST be the gates feed's snapshot and, while the registry's read lists
             a guard, the declared policies, so a key built from the same snapshot and catalogue publishes
             nothing.
REQUIREMENT: The store's compute MUST be the join.
```

> Superseded 2026-12-15 (CCR-QD-619): "The questions store's key MUST be the gates feed's snapshot, so a key built from
> the same snapshot publishes nothing" and "…and the dock model MUST declare no key type of its own." Since ADR-QD-239 the
> key is `QuestionsKey { feed, declared }` (`packages/devtools/src/model/DockModel.ts`), the declared policies reaching
> the groups' labels only (BEH-QD-920).

The dock model builds the key by reading `gatesFeed.getSnapshot()` and, while a guard is listed, the held catalogue's
policies: no shown reading, no held list and no poll status. The feed has already chosen between a list and the thunk, so the key has nothing left to fold. The three unsampled
predicates become two, and both stay distinct from the questions
([ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md)): the services key and the hydration key read the poll's flag,
and the questions are guarded by whether the host handed any source.

> Superseded 2026-12-15 (CCR-QD-619): "The dock model builds the key by reading `gatesFeed.getSnapshot()` and nothing
> else". The key reads `held.catalogue?.policies` while the registry's read lists a guard (BEH-QD-920).

Pinned by `packages/devtools/test/model/Gates.join.characterisation.test.ts` (its adapter builds a feed with the cell's reads and
joins its snapshot, so each of the 48 cells reads the feed's own value) and
`packages/devtools/test/model/DockModel.test.ts` (the store moves once per key field: the registry's read and the supplied list,
and not for the wiring, the poll's status or the poll's stop before a sample). Specified in ADR-QD-205 (CCR-QD-484) and
ADR-QD-222 (CCR-QD-502).

## BEH-QD-800: The gates feed's two reads and its snapshot are declared with the join's vocabulary, and the package root names them unchanged

> **Decision:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input),
> [INV-QD-430](../invariants.md#inv-qd-430-the-joins-rule-is-stated-once)

```
REQUIREMENT: `RegistryRead`, `AskedRead` and `GatesSnapshot` MUST be declared in `model/Gates.ts`, beside the join, and the
             feed MUST import them from there and re-export none.
REQUIREMENT: The package root MUST name `AskedRead`, `RegistryRead` and `GatesSnapshot` with the kinds and the import path they
             had, a value group for the two reads and a type for the snapshot, and no name MUST be added or removed.
```

The directions of import are one: `Gates.ts` is the vocabulary and the pure join, and `GatesFeed.ts` is the producer that
imports it, as the `…Like` types already went. A reader of the package root cannot tell the reads moved, which is the
requirement
([BEH-QD-616](#beh-qd-616-one-feed-owns-the-gate-watch-and-the-questions-input)).

Pinned by `packages/devtools/test/surface.test.ts` (the root exports exactly its runtime values, `AskedRead` and `RegistryRead`
among them), `packages/devtools/test/surface.tst.ts` (the root's names and kinds, and that the join's own names are not
reachable from it) and `packages/devtools/test/model/Gates.join.characterisation.test.ts` (it imports the reads from the root).
Specified in ADR-QD-205 (CCR-QD-484).

## BEH-QD-811: The configure prologue holds each feed's inputs

> **Decision:** [ADR-QD-208](../decisions/208-the-configure-prologue-owns-the-held-input.md) ·
> **Scope:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Invariant:** [INV-QD-435](../invariants.md#inv-qd-435-a-feed-holds-no-copy-of-its-inputs)

```
REQUIREMENT: The prologue MUST write the inputs a feed holds only in `configure`, after the sameness has called the wanted
             inputs changed and before the steps run.
REQUIREMENT: A feed MUST read the inputs it holds only through `held()`, which answers the first inputs before any
             `configure` and the last one written after it.
REQUIREMENT: A `configure` after the owning scope has closed MUST call nothing past the closed guard, so it reads nothing,
             holds nothing and throws nothing, even for an input the normaliser would refuse.
```

```ts
export const makeConfigure: <Raw, Held>(
  owner: ConfigureOwner,
  rule: ConfigureRule<Raw, Held>,
  steps: (wanted: Held, before: Held) => void,
) => Configured<Raw, Held>;
```

The timeline feed, the diagnostics feed and the gates feed each declared a cell for the inputs they held and handed the
prologue a reader of it, a setter and a closed flag. `makeConfigure` in `ConfigurePrologue.ts` returns `{ configure, held }`
and owns the cell: it is a closure-local value that the returned `configure` writes and nothing else does, and the owner it
takes is the feed's run, whose `closed` is the guard's first line, so that a scope has closed stays the run's fact alone.
The rule a feed supplies is the three facts that differ, the inputs it holds first (`initial`), its one normaliser
(`complete`) and what "the same" means for it (`same`), which receives the held inputs first and the wanted ones second.
The gates feed's `same` is `(a, b) => sameFields(a, b) && watchFailure === undefined`, so a feed whose watch failed
retries it on any `configure`
([BEH-QD-733](#beh-qd-733-a-failed-watch-is-retried-by-any-configure-and-a-quiet-mend-waits-for-a-moved-input)).

The write order is the lines of that one function: the closed guard, the normaliser, the held inputs read, the sameness,
the write and then the steps, so a refused input throws before anything is compared or written and the feed holds what it
held ([BEH-QD-773](#beh-qd-773-a-feeds-configure-runs-one-prologue-closed-guard-normaliser-identity-gate-hold-then-its-steps)).
A fresh rule literal that names a writer, a reader or a closed flag of its own is a compile error at the call, an excess
property of a literal written there; a rule built elsewhere and passed in is checked structurally, and no refusal is
claimed for it. Decided by `makeConfigure`'s returned `configure` in `ConfigurePrologue.ts`.

Pinned by `packages/devtools/test/model/ConfigurePrologue.test.ts` (CP1, a configure after close calls nothing past the
closed guard, even for input the normaliser would refuse; CP3, an input the sameness calls equal runs no step and leaves
`held()` as it was; CP4, a changed input is what `held()` reads inside the steps, and the steps receive it and the one before;
CP8, `held()` reads the initial inputs before any `configure`, the last held after, and the same inside and outside a step;
CP9, an input the sameness calls equal though it differs runs no step and leaves `held()` as it was),
`packages/devtools/test/model/ConfigurePrologue.tst.ts` ("a rule holds the initial inputs, the normaliser and the sameness,
and nothing else"; "a configured pair holds a configure and one reader of the held inputs, and nothing else"; "a rule naming
a writer of the held inputs is refused"; "a rule naming a reader of the held inputs is refused"; "a rule naming a closed flag
of its own is refused") and `packages/devtools/test/model/ConfigureHeld.characterisation.test.ts` (CH4 to CH6, a configure
after the timeline feed's, the diagnostics feed's and the gates feed's scope closed does not throw, reads nothing and
publishes nothing). Specified in ADR-QD-208 (CCR-QD-487).

## BEH-QD-812: A configure nested in a step decides what each feed holds

> **Decision:** [ADR-QD-208](../decisions/208-the-configure-prologue-owns-the-held-input.md) ·
> **Scope:** [ADR-QD-194](../decisions/194-a-run-of-calls-applies-every-call-whatever-one-throws.md) ·
> **Invariant:** [INV-QD-435](../invariants.md#inv-qd-435-a-feed-holds-no-copy-of-its-inputs)

```
REQUIREMENT: A `configure` a listener makes from inside a step of another `configure` of the same feed MUST be compared
             with the inputs the outer call had already written, and when both have returned the feed MUST hold the inner
             call's inputs.
REQUIREMENT: What the feed does afterwards MUST read the inner call's inputs: a restart of the timeline replays the inner
             source, a restart of the diagnostics poll reads the inner options, the gates feed's cadence reads the inner
             thunk, and a `configure` that hands the inner inputs again MUST start nothing.
```

The outer call's steps run after the inner call has written, so a step that needs an input reads `held()` when it runs and
never a value taken at entry: the diagnostics feed's `restart` reads it once, into a local, before it tests it. The steps
keep `(wanted, before)`, which are the outer call's inputs and not what the feed holds once an inner call has written
([BEH-QD-745](#beh-qd-745-a-configure-made-from-inside-a-step-decides-the-end-state-and-a-listener-that-always-reconfigures-never-ends)
states the same end state for the dock model). Decided by `makeConfigure`'s returned `configure` in `ConfigurePrologue.ts`,
which writes before it runs the steps.

Pinned by `packages/devtools/test/model/ConfigureHeld.characterisation.test.ts` (CH1 to CH3, a configure nested in the
diagnostics feed's `Starting` notification, in the gates feed's published snapshot and in the timeline's capacity change
leaves each feed holding the inner inputs, read by what a host can read: the collector, thunk, registry and source call
counts, the snapshot and what a subscriber heard) and `packages/devtools/test/model/ConfigurePrologue.test.ts` (CP5, a
configure nested in a step decides, because the steps read the held value when they run). Specified in ADR-QD-208
(CCR-QD-487).

## BEH-QD-813: An unchanged two-part snapshot publishes nothing and builds nothing

> **Decision:** [ADR-QD-208](../decisions/208-the-configure-prologue-owns-the-held-input.md) ·
> **Scope:** [ADR-QD-196](../decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md) ·
> **Invariant:** [INV-QD-436](../invariants.md#inv-qd-436-the-unchanged-pair-rule-and-the-kept-failure-rule-are-each-stated-once)

```
REQUIREMENT: A feed MUST write a snapshot of two parts through `makePairWriter`'s returned function, which MUST build and
             set a new snapshot only when a part moved: a pair whose two parts are the ones the held snapshot holds builds
             nothing and notifies no listener.
REQUIREMENT: Each part MUST be compared by identity, the identity `set` uses, so a fresh part equal by value to the held one
             is a change.
REQUIREMENT: A snapshot type with a third field, and a call that names one key twice, MUST each be a compile error at the
             call of `makePairWriter`.
```

```ts
export const makePairWriter: <S, First extends keyof S, Second extends Exclude<keyof S, First>>(
  store: ExternalStore<S>,
  first: First,
  second: [Exclude<keyof S, First | Second>] extends [never] ? Second : never,
  build: (a: S[First], b: S[Second]) => S,
) => (a: S[First], b: S[Second]) => void;
```

The diagnostics feed's `show` and the gates feed's `publish` each compared the two parts they held by hand and built the new
snapshot only when one moved. Each is now one call, `makePairWriter(view, "status", "reading", (status, reading) => ({ status,
reading }))` and `makePairWriter(store, "registry", "asked", snapshotOf)`, and no other hand comparison of two snapshot
parts remains in `src/model`. The writer compares the parts before it builds, which comparing a snapshot already built with
`sameFields` cannot do: that pays for the build first, at 160.6 to 165.6 ns a call against 1.0 to 4.0 ns for the parts
(measured, [ADR-QD-208](../decisions/208-the-configure-prologue-owns-the-held-input.md)). `second` is typed `never` unless
the two keys between them name every key of the snapshot, so a field added to either snapshot is a compile error at the
call until the keys name it ([ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md)'s
rule that a field added fails the compile, applied to the snapshot side). That is a claim about calls of the writer and not
about snapshots built elsewhere. The writer is package-private, exported from `ExternalStore.ts` only, as `sameFields` and
`callAll` are. Decided by `makePairWriter`'s returned function in `ExternalStore.ts`.

Pinned by `packages/devtools/test/model/ExternalStore.pairWriter.test.ts` (PW1, an unchanged pair notifies no listener, keeps
the snapshot and builds nothing; PW2 to PW4, a moved first part, a moved second part and both moved set once and build once;
PW5, a fresh part equal by value to the held one is a change; PW6, a listener that throws on the set is rethrown to the
writer's caller and the new snapshot is held; PW7, a build that returns the held snapshot notifies no listener, since the
write goes through `set`) and `packages/devtools/test/model/ExternalStore.tst.ts` ("the pair writer accepts a two-field
snapshot with its two keys"; "the pair writer refuses a snapshot with a third field"; "the pair writer refuses one key named
twice"). Specified in ADR-QD-208 (CCR-QD-487).

## BEH-QD-814: Each gates source keeps its previous failure while its key repeats

> **Decision:** [ADR-QD-208](../decisions/208-the-configure-prologue-owns-the-held-input.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-436](../invariants.md#inv-qd-436-the-unchanged-pair-rule-and-the-kept-failure-rule-are-each-stated-once)

```
REQUIREMENT: Each of the gates feed's two sources, the registry's read and the questions thunk's, MUST keep its previous
             `Failed` by reference when a new failure has the same key, and the store MUST notify nothing for it.
REQUIREMENT: The key MUST decide and the reason MUST NOT: two throws of one failure from two call sites, whose reasons differ
             in the stack they carry, MUST keep the first `Failed`, and a throw with another key MUST build a new one.
REQUIREMENT: Each `Failed` a memo builds MUST be associated with the key that decided it, and a read MUST compare a new
             failure with the key of the previous `Failed` it was handed and with no other, so a read the host code makes from
             inside the call MUST NOT move the key the read around it compares with, and a nested read that fails under the
             key of the failure the feed holds MUST keep that `Failed` and notify nothing. A read compares only while the
             previous read is a `Failed`, so a failure, an answer and the same failure again MUST build a new `Failed`.
REQUIREMENT: A read that host code overtakes by configuring the feed from inside it MUST publish nothing, whether the read
             belongs to a configure, to a registry's notification or to a tick: the snapshot MUST stay what the nested
             configure published, and a failure the nested read stored MUST NOT be kept for a later failure under the key of
             the read around it.
REQUIREMENT: A throw whose key cannot be read, an error whose `name` getter throws, MUST be one key: two such throws keep the
             first `Failed`, and the read MUST NOT throw.
```

A key is an error's `name: message`, else the reason, and one fixed key when reading it throws. One memo per source,
`registryFailures` and `askedFailures` in `makeGatesFeed`, associates each `Failed` it builds with the key that decided it, in a
`WeakMap` local to the memo, and `RegistryRead.Failed` and `AskedRead.Failed` carry `reason` alone
([BEH-QD-616](#beh-qd-616-one-feed-owns-the-gate-watch-and-the-questions-input)). A read's outcome is an `effect/Result`, and
the memo narrows it with `Result.isSuccess`. Keeping the previous reference is what lets the store notify nothing. The key of
the previous read is the one stored for that `Failed` object, so a nested read, a thunk that configures the feed or a registry
whose `instances()` does, cannot lend the read around it a key that is not the one of the failure it holds: the memo has no
variable for a nested read to set, and a nested read that fails under the key of the failure the feed holds finds that
failure's key and keeps the `Failed`. A read overtaken by a nested configure is told apart by one token in `makeGatesFeed`,
a fresh object made at the start of each configure's steps and read by the steps, the registry notification and the tick before
and after their reads; each publishes only when it is the same object. The cadence a nested configure started is the cadence of the inputs the
feed holds, so one run reads the held thunk once for each interval. Decided by `makeFailureMemo`'s returned function and the
three publishing callers in `GatesFeed.ts`.

Pinned by `packages/devtools/test/model/GatesFeed.failures.test.ts` (GF1 to GF4, the registry, and GF5 to GF8, the questions
thunk: one failure from two call sites keeps the first `Failed` and notifies nothing, a different message builds a new one and
notifies once, a failure then an answer then the same failure builds a new one and notifies, and an error that cannot say its
name keeps the first and throws nothing), and `packages/devtools/test/model/GatesFeed.reentry.test.ts` (RE1 and RE2, a read the
host code makes from inside the registry's read or the thunk's states the failure of the source held last; RE3, a failed part
carries its reason and no key; RE4 and RE5, a nested read that fails under the held failure's key, in the registry's read or
the thunk's, notifies nothing and keeps the held `Failed`; RE6 and RE7, a read that configures the feed with a source that
reads fine leaves the snapshot on the registry or the thunk the feed holds, and the thunk is read once for each interval; RE8,
a failure the nested read stored is not kept for a later failure under the key of the read around it; RE9 and RE10, the same
for a registry's notification and for a tick). Specified in ADR-QD-208 (CCR-QD-487).

## BEH-QD-833: A store before its feed exists is one idle store, and its snapshot is the built feed's own value

> **Decision:** [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md) ·
> **Scope:** [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md) ·
> **Invariant:** [INV-QD-443](../invariants.md#inv-qd-443-a-pre-build-snapshot-is-the-built-feeds-own-value-never-a-second-equal-one)

```ts
export const idleStore: <A>(snapshot: A) => ReadableStore<A>;
```

```
REQUIREMENT: Every store a reader holds before its feed exists MUST be built by
             `idleStore`, which answers one value on every read, never calls a
             listener, and returns a release that can be called twice.
REQUIREMENT: Each pre-build snapshot MUST be the built feed's own initial value, by
             reference: the diagnostics readout's `Off` and `Starting` the feed's own
             two unsampled snapshots, the timeline's status and its empty timeline at
             the default bound the feed's own, and the hydration store a questions
             panel rendered alone reads the view's one `Unwired` constant.
REQUIREMENT: A recompute that keeps the hydration view on a nullary arm, `Unwired` or
             `Pending`, MUST keep the same snapshot and notify no listener.
REQUIREMENT: `useSimulationSession` MUST read no snapshot on the pass before its session
             exists, and the session's snapshot on the pass after.
```

Five hand-written idle stores existed, and two pre-build values were second, equal values: the diagnostics `Starting` readout and
an empty timeline built apart from the feed's. A store compares its snapshot by identity, so a hand-over from a placeholder to the
built feed is no change only when the two are one object. The placeholders stay private
([ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md)), `idleTimeline` keeps its `TimelineStore`
annotation and states only its inert writes, and the public `emptyTimeline` stays a fresh value per call. Decided by `idleStore`
in `packages/devtools/src/model/ExternalStore.ts`, with `diagnosticsOff` and `diagnosticsStarting` in `DiagnosticsFeed.ts`,
`EMPTY_AT_DEFAULT_BOUND` in `TimelineStore.ts`, `READING` in `TimelineFeed.ts`, and `UNWIRED` and `PENDING` in
`HydrationView.ts`.

Pinned by `packages/devtools/test/model/PreBuildSnapshot.test.ts` ("the pre-build snapshot": "a bare diagnostics feed shows the
snapshot the readout without options shows", "a feed handed options shows first the very snapshot the readout with options
shows", "a bare timeline feed's status shows the snapshot the pre-build status shows", "a bare timeline feed's store shows the
very snapshot the pre-build store shows", "a bare dock's hydration store shows the very snapshot the view gives a reading with
no hydration", "a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener"), every
comparison by reference; `packages/devtools/test/model/ExternalStore.test.ts` ("idleStore": "an idle store answers one value on
every read, never calls a listener, and its release can be called twice");
`packages/devtools/test/react/useSimulationSession.test.tsx` ("the first pass reads no snapshot and the pass after the session
exists reads its snapshot"); and `packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts` ("C5 the diagnostics options are read on every mount, never Off between two Starting"), held byte for byte. Specified in ADR-QD-212 (CCR-QD-491).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`"; the
> dock's React tests moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242); the case titled "C5 useDiagnostics
> reads its options on every render, never Off between two Starting" is "C5 the diagnostics options are read on every
> mount, never Off between two Starting" there.

## BEH-QD-834: A stopped feed's copy, test ids and focus target are its row of one closed table

> **Decision:** [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md) ·
> **Scope:** [ADR-QD-201](../decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) ·
> **Invariant:** [INV-QD-421](../invariants.md#inv-qd-421-a-stops-key-is-the-same-before-and-after-it-is-recorded-and-recording-a-recorded-stop-returns-the-same-ledger)

> **Amended 2026-12-15 (CCR-QD-619).** The island has no `FEEDS` table and no notice components: a stopped feed's card is
> a `StopCardView` (`packages/devtools-ui/src/state/StopCard.ts`) whose title, body, restart label, reason label and
> reason are the model's words for that feed, drawn by `dock/panels/StoppedBox.tsx`, and `Restart` moves focus to the
> tabpanel (BEH-QD-509, BEH-QD-520). `packages/devtools/src/react/StoppedBox.tsx` was removed with the React dock (phase
> 122). The listing, the requirements and the paragraph below are the React dock's, kept as the record.

```ts
const FEEDS: { readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> };
```

```
REQUIREMENT: The stopped box MUST read a feed's test-id prefix, focus target, lead,
             body, reason label, restart label and sampled flag from that feed's one
             row of `FEEDS`, closed over the stopped feeds and typed by each feed's own
             stop, so a third feed is a missing key and no `as` is needed.
REQUIREMENT: A notice MUST hand the box the notice props, the feed and the stop it read,
             and MUST hold no stop string; the box MUST read the reason from the stop
             and leave the reason block out when the reason is empty.
REQUIREMENT: Every element, string, test id, focus target and role the two notices
             render MUST stay as the characterisation of the two notices pins it.
```

The box's two callers each owned half its facts: the copy in the notice, and the test ids and the focus target in the box. A
row typed by its feed's stop holds that feed's prefix, focus target and copy in one place, and the diagnostics row reads
`stop.sampled` for its body and its `data-sampled`. The type holds the diagnostics row's `body` and `sampled` to the diagnostics
stop, because they read its `sampled`, which the timeline's stop does not have, so they cannot move to the timeline row. The
timeline row's `body` and `sampled` read no stop, and the prefix, the focus target, the lead and the two labels are plain
strings, so any of them would compile in the other row: the characterisation of the two notices is what pins each row's copy
and `data-sampled`. `DiagnosticsNotice.tsx` keeps its `Starting` copy, which is not a stop. The key the box
derives, the alert decided at mount and the record at commit are those of
[BEH-QD-776](#beh-qd-776-a-stop-notices-box-derives-its-own-key-and-a-notice-passes-none) and
[BEH-QD-777](#beh-qd-777-a-box-decides-its-alert-as-it-mounts-from-the-committed-ledger-and-records-its-stop-at-commit-never-during-render).
Decided by `FEEDS` in `packages/devtools/src/react/StoppedBox.tsx`, with `StoppedBoxProps`.

Pinned by `packages/devtools-ui/test/ported/StopNotices.characterisation.test.ts` ("Off renders no note, no card and no announcement", "Starting renders the waiting copy as plain text, with no card",
"Live renders no note, no card and no announcement", "a sampled stop with a reason renders the card, the alert's sentence and
the collapsed reason block", "an unsampled stop with a reason renders the card, the alert's sentence and the collapsed reason
block", "Restart puts focus on the tabpanel, the screen the diagnostics status belongs to", "a second mount of the same
diagnostics stop announces nothing"; "Reading renders no card and no announcement", "a stop with a reason renders the card,
the alert's sentence and the collapsed reason block", "Restart puts focus on the tabpanel", "a second mount of the same
timeline stop announces nothing"; a stop with no reason is drawn from a view in `packages/devtools-ui/test/dock/StoppedBox.test.ts`), written before the move and held through it, by
`packages/devtools-ui/test/ported/Simulator.test.ts` (SB1, the box built from the notice props, the feed and the stop), and by
the compiler through `FEEDS`' mapped key set. Specified in ADR-QD-212 (CCR-QD-491).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/Simulator.broke.test.tsx`",
> "`packages/devtools/test/react/StopNotices.characterisation.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242) (`Simulator.broke.test.tsx`: its cases are the `Simulator.broke` describe of
> `ported/Simulator.test.ts`); it read "("the diagnostics notice as it renders": "Off renders the empty polite region
> alone", "Starting renders the waiting copy inside the polite region", "Live renders the empty polite region alone", "a
> sampled stop with an empty reason renders the alert with the sampled body and Restart, and no reason block", "a sampled
> stop with a reason renders the labelled reason block between the alert and Restart", "an unsampled stop with an empty
> reason renders the alert with the unsampled body and Restart, and no reason block", "an unsampled stop with a reason
> renders the labelled reason block between the alert and Restart", "Restart puts focus on the screen root that carries
> the diagnostics status", "a second mount of the same diagnostics stop announces nothing"; "the timeline notice as it
> renders": "Reading renders nothing", "a stop with an empty reason renders the slot, the alert and Restart, and no reason
> block", "a stop with a reason renders the labelled reason block between the alert and Restart", "Restart puts focus on
> the dock body", "a second mount of the same timeline stop announces nothing")".

## BEH-QD-848: The questions view is decided by the gates feed's snapshot alone

> **Decision:** [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md) ·
> **Scope:** [ADR-QD-205](../decisions/205-the-gates-join-reads-the-feeds-closed-unions.md) ·
> **Invariant:** [INV-QD-451](../invariants.md#inv-qd-451-the-questions-view-is-a-function-of-the-gates-feeds-snapshot-alone)

```
REQUIREMENT: `joinQuestions` MUST take the gates feed's `GatesSnapshot` and nothing beside it: no supplied list, no
             poll status and no interval.
REQUIREMENT: An `AskedRead` of `Unhanded` MUST give the `Absent` view, a `Read` its rows or `Empty`, and a `Failed` the
             `Failed` view with its reason, whatever state the diagnostics poll is in.
```

A questions view the join withheld while the poll had taken no sample was the defect: the gates feed already held the thunk's
rows, and the Questions tab showed nothing until the poll's first sample, for good when the poll stopped before it. The join
withholds nothing now, and `QuestionsView.Unsampled` and `joinSourcesOf` are deleted. `QuestionsView.Absent` means that no
question source was handed, neither a thunk nor a supplied list. The registry half of the join (`fromRegistry`, `askingOf`,
`instances`) is unchanged ([BEH-QD-796](#beh-qd-796-the-join-reads-the-registrys-read-through-one-matcher-and-a-registry-that-could-not-be-read-makes-no-claim-in-any-row)).

Pinned by `packages/devtools/test/model/Gates.test.ts` (`joinQuestions`, over `feedWith`'s snapshots: "no question source handed reads
Absent", "an empty list of questions is Empty", "a failed read of the question source is stated with its reason"),
`packages/devtools/test/model/Gates.join.characterisation.test.ts` (the 48 cells) and
`packages/devtools/test/model/Gates.tst.ts` ("the join takes the feed's snapshot and nothing beside it", refused beside its
accepted twin). Specified in ADR-QD-222 (CCR-QD-502).

## BEH-QD-849: A supplied list wins inside the gates feed, and the thunk is then neither read nor ticked

> **Decision:** [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-452](../invariants.md#inv-qd-452-while-a-supplied-list-is-held-no-host-thunk-is-called-and-no-cadence-tick-runs)

```
REQUIREMENT: While `GatesFeedInputs.supplied` is defined, the feed's `asked` MUST be `AskedRead.Read` of that list, the
             thunk MUST NOT be called, on `configure` or on the cadence, and the cadence MUST be stopped.
REQUIREMENT: A `configure` that takes the list away MUST read the thunk in that same `configure`, and restart the cadence as a
             newly handed thunk does.
REQUIREMENT: A fresh list equal to the one held MUST be read as the list handed: the supplied branch keeps its previous read
             only for the same array, and the thunk's branch keeps its `Equal.equals` memo.
```

The dock maps the held reading's `questions` into `supplied` in `feedInputsOf`, the one place its inputs are mapped. A thunk
that throws is never called while a list wins, so a failure that could never be shown is not stated. The identity memo is a
measured choice and not a taste ([ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md), decision 2):
with `Equal.equals` on the list the feed's "a fresh list equal to the held one is read as the list handed" fails.

Pinned by `packages/devtools/test/model/GatesFeed.supplied.test.ts` ("a supplied list is the feed's read, and the thunk is
neither called nor ticked", "a configure that takes the list away reads the thunk in that configure and restarts its cadence",
"a fresh list equal to the held one is read as the list handed", "while a list is supplied, moving only the thunk or the interval
calls nothing and publishes nothing", "a supplied list wins over a thunk that throws, and no failure is stated", "a configure that
hands a thunk publishes once, and that publish already carries the thunk's read") and
`packages/devtools/test/model/DockModel.questions.test.ts` ("a supplied list wins and the thunk is never called, at configure or
on the cadence"). Specified in ADR-QD-222 (CCR-QD-502).

## BEH-QD-850: The questions have their own cadence

> **Decision:** [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md) ·
> **Scope:** [ADR-QD-192](../decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) ·
> **Invariant:** [INV-QD-357](../invariants.md#inv-qd-357-one-feed-owns-the-gate-registry-its-subscription-its-failure-state-and-the-questions-input)

```
REQUIREMENT: `DockModelInputs.questionsIntervalMillis`, also a `MountDevtoolsOptions` option, MUST be the cadence at which the
             gates feed reads the questions thunk, and its default MUST be `DEFAULT_QUESTIONS_INTERVAL_MILLIS`, 2 000 ms.
REQUIREMENT: `diagnostics.intervalMillis` MUST pace only the diagnostics poll, and MUST NOT reach the gates feed.
REQUIREMENT: `GatesFeed.ts` MUST NOT import `Diagnostics.ts`.
```

Diagnostics and questions are two sources with two cadences, where ADR-QD-192 had made the interval one setting that crossed
from the poll into the feed. The default is today's value with a new owner. This is **Breaking** for `@qadi/devtools`: a host that
set `diagnostics={{ intervalMillis }}` to pace its thunk sets `questionsIntervalMillis` instead
([BEH-QD-617](#beh-qd-617-the-questions-are-a-dock-input-read-on-their-own-cadence)).

Pinned by `packages/devtools/test/model/DockModel.test.ts` (J6, the questions input is paced by its own interval, never by the
diagnostics interval), `packages/devtools/test/model/GatesFeed.test.ts` ("with no interval handed, the cadence is the questions
default"), `packages/devtools/test/model/ConfigureRule.test.ts` (CR24, a complete dock record maps onto its feeds, each with its
own interval), `packages/devtools/test/model/ConfigureInputs.tst.ts` ("a dock model compares twelve inputs, each present and possibly undefined,
and maps them onto its three feeds"), `packages/devtools-ui/test/surface.tst.ts` ("MountDevtoolsOptions is exactly the
eighteen options of the preset, each typed from its source (ADR-QD-245, ADR-QD-247, ADR-QD-248, ADR-QD-249)") and gate 14 (`scripts/check-package-install.mjs`), whose packed consumer checks the constant's value, 2000. Specified in ADR-QD-222 (CCR-QD-502).

> Superseded 2026-12-15 (CCR-QD-619): it read "`packages/devtools/test/model/ConfigureInputs.tst.ts` and
> `packages/devtools/test/surface.tst.ts` ("the dock takes nine model inputs and two host props, each accepting
> undefined")"; it read "whose packed consumer names the constant and the eleventh prop".

## BEH-QD-851: A starting poll, or one stopped before its first sample, does not hide the questions

> **Decision:** [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md) ·
> **Scope:** [ADR-QD-169](../decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md) ·
> **Invariant:** [INV-QD-451](../invariants.md#inv-qd-451-the-questions-view-is-a-function-of-the-gates-feeds-snapshot-alone)

```
REQUIREMENT: A thunk's rows MUST be shown while the diagnostics poll is `Starting`, and after it stopped before its first
             sample.
REQUIREMENT: With no question source handed, the questions view MUST be `Absent` at once, whatever the poll's state, and the
             panel MUST show the not-handed copy.
```

ADR-QD-169 wrote "A poll that stops still shows the questions", and the code did not keep it. The Questions tab's hydration
block is the other half of the tab and is not part of this: its counts come from the poll, so its `Pending` state before the
first sample is right ([ADR-QD-198](../decisions/198-the-hydration-block-is-a-model-row.md)).

Pinned by `packages/devtools/test/model/DockModel.questions.test.ts` ("a thunk's rows are shown while the diagnostics poll is
starting", "a thunk's rows are shown after the diagnostics poll stopped before its first sample", "with no question source
handed, a starting poll reads as absent"), `packages/devtools/test/model/DockModel.test.ts` (J4, a Starting poll does not withhold
the thunk's rows, and a thunk's failure is stated; M32 b, with no question source the view is Absent before the poll samples and
after), `packages/devtools-ui/test/ported/QuestionsPanel.feed.characterisation.test.ts` (cells 3, 5 and 6, whose expected markup the
owner approved on 2026-12-01) and `packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts` (D5, a poll stopped before any sample
states the stop and shows the not-handed copy). Specified in ADR-QD-222 (CCR-QD-502).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/DiagnosticsScreens.test.tsx`",
> "`packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx`"; the dock's React tests moved with it to
> `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-852: A poll status change publishes nothing to the questions store

> **Decision:** [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md) ·
> **Scope:** [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md) ·
> **Invariant:** [INV-QD-451](../invariants.md#inv-qd-451-the-questions-view-is-a-function-of-the-gates-feeds-snapshot-alone)

```
REQUIREMENT: The questions store's only parent MUST be the gates feed, so a change of the diagnostics poll's status, a stop
             before its first sample included, MUST leave the store unheard and its snapshot the same reference.
```

The store count is [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once)'s and is unchanged. The services and hydration
stores still read the poll's flag and still move with it ([BEH-QD-615](#beh-qd-615-the-services-store-is-one-moment-and-keeps-its-reference-when-nothing-moved),
[BEH-QD-763](#beh-qd-763-the-hydration-store-is-one-moment-keyed-on-the-counts-and-the-unsampled-flag-by-identity)). A supplied list
that wins is the same case with a list ([BEH-QD-798](#beh-qd-798-a-status-flip-with-supplied-questions-publishes-nothing)).

Pinned by `packages/devtools/test/model/DockModel.test.ts` (the quiet rows "the poll's status" and "the poll's stop before a
sample" of "the questions store moves once per key field"). Specified in ADR-QD-222 (CCR-QD-502).

## BEH-QD-918: The gate registry contract is core's, and two bindings write it

> **Decision:** [ADR-QD-239](../decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)
> **Invariant:** [INV-QD-474](../invariants.md#inv-qd-474-one-key-gatekeyof-joins-every-guard-to-its-question)
> **See:** [BEH-QD-233](#beh-qd-233-a-guard-may-record-that-it-exists), [BEH-QD-919](#beh-qd-919-a-guard-joins-its-question-by-one-key-gatekeyof),
> [BEH-QD-921](./35-effect-ui.md#beh-qd-921-a-mounted-can-or-cannot-registers-in-a-core-gate-registry-opt-in-and-on-the-client-only)

```ts
// @qadi/core (GateRegistry.ts)
export type GateBinding = "react" | "effect-ui";
export type GateKind = "Can" | "Cannot" | "useCan" | "useDecision" | "useDecisionSuspense" | "usePolicies" | "useProjected" | "useQuestions";
export type GatePolicy = Data.TaggedEnum<{
  Body: { readonly policy: Policy };
  Ref: { readonly ref: PolicyRefWire };
}>;
export interface GateInstance {
  readonly id: string;
  readonly binding: GateBinding;
  readonly kind: GateKind;
  readonly policy: GatePolicy;
  readonly resource: Resource | undefined;
  readonly state: GateState;
  readonly decisionId: string | undefined;
  readonly element: object | undefined;
}
export interface GateHandle {
  readonly update: (state: GateState, decisionId: string | undefined) => void;
  readonly unregister: () => void;
}
export interface GateWriter {
  readonly register: (instance: GateInstance) => GateHandle;
}
export interface GateRegistry {
  readonly instances: () => ReadonlyArray<GateInstance>;
  readonly subscribe: (listener: () => void) => () => void;
}
export interface GateRegistryOptions {
  readonly onIdCollision?: (id: string, binding: GateBinding) => void;
  readonly onListenerThrew?: (thrown: unknown) => void;
}
export const makeGateRegistry: (options?: GateRegistryOptions) => GateRegistry;
export const gateWriterFor: (registry: object) => GateWriter | undefined;
```

> Superseded 2026-12-15 (CCR-QD-619): the listing's `GateInstance` had no `decisionId` and `GateHandle.update` took the
> state alone. `packages/core/src/GateRegistry.ts` carries the id of the decision a guard renders
> ([BEH-QD-952](./36-devtools-island.md#beh-qd-952-a-gate-instance-carries-the-id-of-the-decision-it-renders-and-the-dock-joins-it-to-the-log-by-that-id)).

```
REQUIREMENT: `@qadi/core` MUST state the registry contract once, in one leaf module: the types above, the store, the
             writer slot, `gateWriterFor` and `gateKeyOf`. `@qadi/react` and `@qadi/effect-ui` MUST register into a
             registry built by `makeGateRegistry`, and `@qadi/devtools` MUST read the same `GateRegistry` and
             `GateInstance`. None of the three MAY restate the contract.

REQUIREMENT: A registry MUST own its writer in an ES-private slot set at construction. `gateWriterFor(registry)` MUST answer
             that writer for a registry `makeGateRegistry` built and `undefined` for anything else (a hand-built
             `{ instances, subscribe }`, an array, a function, a spread copy of a real registry). There MUST be no
             module-scope table and no other path to a writer.

REQUIREMENT: `register`, and `update` and `unregister` on the returned handle, MUST NOT throw. A listener or a reporter
             that throws MUST be contained, and the write MUST stand. A stale handle MUST touch only the entry it made.

REQUIREMENT: Core MUST report nothing by default: `onIdCollision` and `onListenerThrew` are called only when supplied.
             `@qadi/react`'s atom set MUST build its registry with core's `makeGateRegistry` and hand it the reporters
             `DeveloperSignals.ts` resolves under `makeQadiAtoms`'s own option names, leaving a reporter out of the options
             object when its signal does not speak.

REQUIREMENT: `GateBinding` and `GateKind` MUST be closed unions. `@qadi/effect-ui` registers `Can` and `Cannot` only.
```

**The writer is no longer package-private, and why that is acceptable.** ADR-QD-080 kept the writer inside `@qadi/react` so no
consumer could register a `<Can>` that does not exist. A contract in core with a writer only react can reach needs core to import
a binding, the cycle ADR-QD-140 exists to avoid. So a consumer holding a registry can now write a fake guard into it. That is
accepted because the registry feeds only a development panel (ADR-QD-053), is opt-in twice (`instrument`, then handing the registry
over) and never decides anything, holding who is asking and never a verdict (ADR-QD-017). A separate `@qadi/core/binding` subpath
was rejected: an `exports` row and a packed probe for no safety the private slot does not already give.

**What moved.** `makeGateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind` and `GateRegistry` leave `@qadi/react`, with
`GateRenderState` (an alias of `GateState`, deleted); `@qadi/core` gains those, `gateWriterFor`, `gateKeyOf`, `GatePolicy`,
`GateBinding`, `GateHandle` and `GateWriter`; `@qadi/devtools` loses `GateInstanceLike` and `GateRegistryLike`. React keeps
`KIND_FACTS`, `KindFacts`, `GateIdentity`, `sameIdentity`, `Registered`, `GateWanted` and `reconcile` in `GateWriter.ts`, typed over
core's `GateKind`, because they are React's rendering facts and not the contract. `buildGateRegistry` and the registry class stay
inside the module.

**It is a leaf, and the rules say so.** `GateRegistry.ts` imports only `effect/*` namespaces, `GateState.ts`, `PolicyCatalog.ts`,
`PortKey.ts` and the types of `Policy.ts` and `Resource.ts`, and no core module but the barrel imports it (`gate-registry-leaf`,
held three ways, with planted self-tests, because `pnpm circular` alone does not hold the list). The write side of the contract
imports nothing from React: `react-free-write-side` lists exactly `packages/core/src/GateRegistry.ts`,
`packages/react/src/GateWriter.ts` and `packages/effect-ui/src/GateRegistration.ts`. `element` is `object`, not `Element`, because
core compiles with no DOM.

Pinned by `packages/core/test/GateRegistry.test.ts` (one registry lists a React body and an Effect UI reference in registration
order; no writer for any object that is not a registry core built; a reporter that throws is contained; nothing is reported by
default), `packages/core/test/GateRegistry.store.test.ts` (the store: snapshot identity, notification, listener isolation, id
collisions, stale handles, a reference model), `packages/core/test/GateRegistry.tst.ts`, `packages/react/test/GateWriter.reconcile.test.ts`
and `packages/react/test/GateWriter.test.tsx` (a mounted `Can` is core's `GateInstance` with `binding: "react"` and a
`GatePolicy.Body`), `packages/react/test/GateRegistry.store.test.ts` and `packages/react/test/DeveloperSignalReporters.test.tsx`
(an atom set's registry carries react's reporters, with their words unchanged), `packages/core/test/surface.test.ts` and
`packages/react/test/surface.test.ts`, `scripts/check-house-style.mjs` (`gate-registry-leaf`, `react-free-write-side`) and the packed
consumer in `scripts/check-package-install.mjs`.

## BEH-QD-919: A guard joins its question by one key, `gateKeyOf`

> **Decision:** [ADR-QD-239](../decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)
> **Invariant:** [INV-QD-474](../invariants.md#inv-qd-474-one-key-gatekeyof-joins-every-guard-to-its-question)
> **See:** [BEH-QD-217](#beh-qd-217-the-react-panel-is-keyed-by-question), [BEH-QD-920](#beh-qd-920-the-dock-groups-guards-by-key-and-flags-what-the-key-cannot-vouch-for)

```ts
// @qadi/core (GateRegistry.ts)
export const gateKeyOf: (policy: GatePolicy, resource: Resource | undefined) => Option.Option<string>;
```

```
REQUIREMENT: `gateKeyOf(policy, resource)` MUST answer `Some("<hash>:<resource part>")`, where `<hash>` is `policyHashOf(policy)` for
             a `Body` and the eight hex digits after the last `#` for a `Ref`, and `<resource part>` is the resource's
             `canonicalKey`, or the empty string for an absent resource.

REQUIREMENT: A `Body` and a `Ref` to the same policy on the same resource MUST give one key, and a structurally equal policy
             built twice MUST give one key. A different policy, or a different resource, MUST give a different key. An absent
             resource MUST differ from an empty one, because `canonicalKey` never answers the empty string for a resource.

REQUIREMENT: It MUST answer `None` for a `Ref` ending `#00000000` (a catalog's unkeyable reference), for a body no key can name
             and for a resource `canonicalKey` refuses, and MUST NOT answer a shared fallback key, so two unknowns never merge.

REQUIREMENT: The subject MUST NOT be in the key.
```

The key is the policy's identity and not its name: an unnamed React guard and an Effect UI gate naming `canRead#3fa2...` for the
same policy on the same resource are one question, and a display name never splits a group. The resource is in the key because
two questions the evaluator sees as different (BEH-QD-217's rule) must stay apart; the resource's id alone would merge them.
The subject is not in it because an atom set and an Effect UI page each ask for one subject and `asked()` rows carry none; putting
it there is the work of the phase that re-decides guards per subject.

**A 32-bit hash can collide**, and a `Ref` cannot be checked against a body. The first colliding pair of
`hasPermission(permission("doc", "p-<n>"))` found by search is `n = 59829` and `n = 1204976`, both `3f3b5ebf`; a test pins the pair
as literals and asserts it is two policies with one `policyHashOf`, so a change to the hash fails there and not as a missing flag.
Keying by the full `name#hash` text was rejected (it splits a named Effect UI gate from an unnamed React guard on one policy, and a
React host with no declared catalog would lose every join), and so was keeping `Equal.equals` grouping (an Effect UI gate has no
body to compare).

Pinned by `packages/core/test/GateRegistry.test.ts` (`gateKeyOf joins a body and a reference by the policy's identity`: a body and
its own `name#hash` reference, the key's form, two equal policies built separately, a different policy and resource, absent against
empty, `canonicalKey` never empty, `None` for `#00000000` and for an unkeyable body and resource) and
`packages/devtools/test/model/GatesKey.test.ts` (a React body guard and an Effect UI reference on one question are one group joining one
asked row through the dock model).

## BEH-QD-920: The dock groups guards by key and flags what the key cannot vouch for

> **Decision:** [ADR-QD-239](../decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md),
> [ADR-QD-222](../decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md)
> **Invariant:** [INV-QD-474](../invariants.md#inv-qd-474-one-key-gatekeyof-joins-every-guard-to-its-question)
> **See:** [BEH-QD-919](#beh-qd-919-a-guard-joins-its-question-by-one-key-gatekeyof), [BEH-QD-583](#beh-qd-583-the-questions-store-is-one-moment-and-keeps-its-reference-when-nothing-moved)

```ts
// @qadi/devtools (Gates.ts)
export interface GateGroup {
  readonly key: Option.Option<string>; // None: an unkeyable guard, which joins no asked question
  readonly policy: GatePolicy;
  readonly resource: Resource | undefined;
  readonly label: string;
  readonly instances: ReadonlyArray<GateInstance>;
  readonly counts: ReadonlyArray<GateStateCount>;
  readonly locatable: number;
  readonly collided: boolean; // two Body members that are different policies sharing one hash
}
export const gateGroups: (instances: ReadonlyArray<GateInstance>, declaredPolicies?: DeclaredPolicies) => ReadonlyArray<GateGroup>;
export const instancesAsking: (groups: ReadonlyArray<GateGroup>, key: string) => ReadonlyArray<GateInstance>;
export const joinQuestions: (feed: GatesSnapshot, declaredPolicies?: DeclaredPolicies) => QuestionsSnapshot;
export interface QuestionsSnapshot {
  readonly gates: GatesView;
  readonly questions: QuestionsView;
  readonly instances: ReadonlyArray<GateInstance>;
  readonly groups: ReadonlyArray<GateGroup>; // new, required
}
```

```
REQUIREMENT: `gateGroups` MUST group the live guards by `gateKeyOf` through one `Map`, in first-seen (registration) order, linear
             in the guards mounted. A guard whose key is `None` MUST be a group of its own and MUST NOT be merged with another
             unknown. A group whose `Body` members are not `Equal.equals` MUST be flagged `collided`, and MUST NOT be merged
             silently; a `Ref` member MUST NOT be checked against a body.

REQUIREMENT: An asked row's key MUST be `gateKeyOf(GatePolicy.Body({ policy }), resource)`, and `instancesAsking(groups, key)` MUST
             take that key. A guard with no key MUST join no asked row, even one asked on the same unkeyable resource.

REQUIREMENT: `QuestionsSnapshot.groups` MUST be the same guards `instances` holds, grouped, so a view can show a group that joins no
             row. A group's label MUST be a `Ref`'s name (the text before its last `#`); for a `Body`, the name the dock's
             `catalogue.policies` declares it under when it names exactly one, otherwise `policyLabel(policy)`. The name is display
             only, and two names for one policy MUST NOT split a group.

REQUIREMENT: The questions store's key MUST hold the declared policies only while the registry's read lists at least one guard, so a
             catalogue change with no guard listed publishes nothing; `configure` MUST refresh `questions` after the gates feed's
             step, so a catalogue that moves alone relabels the groups.

REQUIREMENT: The panel MUST list a flagged group in a block of its own, `qadi-flagged-groups`, with its guards, each marked "not
             keyable" or "hash collision" with the full sentence as its accessible label; a plain group MUST render nothing extra.
```

This is BEH-QD-217's rule stated by key. The 48-row characterisation of the join over every registry and questions state decides the
same rows under key grouping as under `Equal.equals` grouping, because every cell's policies are keyable. `QuestionsSnapshot.groups` is
new, and required: an unkeyable guard joins no asked row and would otherwise be listed nowhere, and a collided group had nowhere to
show. `displayOfGateState` keeps its `Unrecognised` arm for a skewed core ([BEH-QD-582](#beh-qd-582-a-render-state-the-dock-does-not-know-is-shown-as-itself)).

Pinned by `packages/devtools/test/model/Gates.join.characterisation.test.ts` (the 48 cells, unchanged), `packages/devtools/test/model/Gates.test.ts`
("GROUPS A POLICY BUILT TWICE, because the key is the policy's reference identity", `instancesAsking` by key),
`packages/devtools/test/model/GatesKey.test.ts` (an unkeyable guard is its own group and joins no row; the colliding pair is flagged and a
structurally equal pair is not; a `Ref` member is not checked against a body; a `Ref` group is the ref's name; a `Body` group is the declared
name when the catalogue names exactly one; the dock's catalogue reaches the label and relabels when it moves),
`packages/devtools/test/model/DockModel.test.ts` and `packages/devtools/test/model/DockModel.listeners.test.ts` (DL16: a catalogue move with
no guard listed publishes nothing to `questions`) and `packages/devtools-ui/test/ported/QuestionsPanel.key.test.ts` (a plain group has no
marker; an unkeyable guard is listed alone under its marker and its question is not claimed; a collided group is listed under its marker).

> Superseded 2026-12-15 (CCR-QD-619): "`packages/devtools/test/react/QuestionsPanel.key.test.tsx`"; the dock's React tests
> moved with it to `@qadi/devtools-ui` (phase 122, ADR-QD-242).

## BEH-QD-926: Every store of the model states its bound, and a store without a row does not compile

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
> [ADR-QD-185](../decisions/185-the-dock-models-computed-stores-are-derived-stores.md)
> **See:** [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once)

```ts
// @qadi/devtools (ModelBounds.ts)
export type StoreBound = Data.TaggedEnum<{
  Ring: { readonly capacity: number; readonly occupancy: number };
  Mirror: { readonly occupancy: number };
  Fixed: {};
}>;
export const StoreBound: Data.TaggedEnum.Constructor<StoreBound>;
export type ModelBounds = { readonly [Name in ModelStoreName]: StoreBound };
// on DockModel
readonly bounds: ReadableStore<ModelBounds>;
```

```
REQUIREMENT: `bounds` MUST have one row for each of thirty-three names, in this order: `timeline`, `dock`, `lens`, `explorer`, `roles`,
             `simulation`, `diagnostics`, `timelineStatus`, `drops`, `connection`, `explanation`, `questions`, `services`,
             `hydration`, `grants`, `whyNot`, `pins`, `policyDiff`, `impactReplay`, `matrix`, `whoCan`, `faults`, `sandboxLane`, `coverage`, `bounds`, `pendingBatch`, `pairIndex`, `sightings`, `portCalls`, `storedPins`, `coverageNodes`, `candidates`, `commands`. The first twenty-five are the model's stores, the next seven are
             accumulators inside it, and `commands`, the twenty-sixth store, is last. (ADR-QD-241 stated seventeen and thirteen; ADR-QD-242 added the
             `connection` and `explanation` rows, each `Fixed`; ADR-QD-246 added the `remediesGrant` row, `Fixed`, and the `whyNot` row, a `Ring` of `WHY_NOT_BRANCH_BOUND` over the branches the selected denial lists; [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) added the `pins` row, a `Ring` of `PIN_BOUND` (200) over the pins held, the `policyDiff` row, a `Ring` of `DIFF_QUESTION_BOUND` (500) over the candidate questions, a `bounds` parent, the `impactReplay` row, a `Ring` of `REPLAY_FLIP_BOUND` (200) over the listed flips, a `bounds` parent, the `coverage` row, a `Ring` of 50 over the revisions the window keeps, and the accumulators `storedPins`, a `Ring` of `PIN_TEXT_BOUND` (1,000,000) over the length of the text the pins would be stored as, which an empty list occupies by 17, and `coverageNodes`, a `Ring` of 2,000 over the tracked nodes of the largest revision, which is not a `bounds` parent; [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) added the `matrix` row, a `Ring` of `MATRIX_CELL_BOUND` (2,000) over the cells the held run holds, the accumulator `candidates`, a `Ring` of `CANDIDATE_BOUND` (200) over the candidate subjects the matrix was asked of, and the `whoCan` row, a `Ring` of `CANDIDATE_BOUND` (200) over the rows the held who-can answer holds, which a stopped run states as the rows it finished and not the count it was meant to cover, the `faults` row, `Fixed`, for the one list of armed port faults, which holds at most one per port, the `sandboxLane` row, a `Ring` of `SANDBOX_LANE_BOUND` (500) over the entries the sandbox decided, oldest evicted first and the only store a sandbox record reaches, and renamed `remediesGrant` to `grants`; [BEH-QD-1075](./41-devtools-beyond-the-browser.md#beh-qd-1075-the-model-holds-the-newest-five-hundred-commands-of-a-hosts-index-reports-the-bound-and-is-the-same-model-without-one) added the `commands` row, a `Ring` of
             `COMMAND_INDEX_BOUND` (500) over the Commands the index holds.)

REQUIREMENT: A `Ring` MUST state a model-owned buffer's capacity and its occupancy: `timeline` (entries over capacity), `pairIndex`
             (indexed entries over capacity), `sightings` (rows over the timeline's capacity plus the declared policies the rail was
             last computed from), `pendingBatch` (pending over the batch's own bound; `Fixed` when the model has no frame) and
             `portCalls` (rows over the log's own capacity, 200 for the default collector; `Fixed` when the shown reading has no
             log) and `whyNot` (the branches the selected denial lists over the branch bound; zero for any other selection), `pins`, `policyDiff`, `impactReplay`, `matrix`, `whoCan`, `coverage`, `storedPins`, `coverageNodes`, `candidates` and `commands` (as above). A `Mirror` MUST state the occupancy of a store that holds one host input and nothing beyond it: `questions` (the
             registry's guards plus the asked rows) and `roles`. Every other store, `bounds` included, MUST be `Fixed`.

REQUIREMENT: `bounds` MUST be recomputed once per publish of the stores it reports, from a key of plain counts, and never per pending
             record; a parent publish that moves no count MUST publish nothing and keep the same reference. A ring holding exactly its
             capacity MUST read `occupancy === capacity`, and occupancy MUST NEVER exceed capacity.

REQUIREMENT: A store added to the model without a row MUST NOT compile.
```

> Superseded 2026-12-15 (CCR-QD-619): the requirement named thirty-two rows, the twenty-five stores and seven
> accumulators, and its `Ring` list ended at `candidates`. `ModelStoreName` (`packages/devtools/src/model/ModelBounds.ts`)
> holds thirty-three, `commands` last (BEH-QD-1075), and `packages/devtools/test/model/ModelBounds.test.ts` reads them in
> that order.

**What holds the last requirement.** `ModelStoreName` is written out in `ModelBounds.ts` and not derived from `DockModel`: a type
import back would be a cycle (`DockModel.ts` imports `boundsOf`, and `madge` counts type imports). The guarantee is kept where the
rows are written: the `bounds` compute is typed to return a row for every member of `DockModel` that is a store (`StoreMembers`), so
adding a member fails to compile at the compute and at the returned object, and `ModelBounds.test.ts` pins the union against
`DockModel`'s members in both directions. There is no default row.

**Three details a reader will meet.** `drops` is a parent of `bounds`, so a batch that overflows its frame states itself full when the
ledger publishes the loss. `configure` has fifteen steps and ends with `bounds.refresh()`, because a restart empties and re-bounds the
batch with no publish `bounds` listens to, so a framed model would state the old bound until something else published. The pending
batch is stated against the batch's own bound (`FrameBatch.bound`), so occupancy never exceeds capacity in the instant between a resize
publish and the restart's reset. The counts a row needs are read, never pushed, and publish nothing of their own: `TimelineStore.pairCount()`
(over `PairIndex.indexedCount`), `TimelineFeed.pendingCount()` and `TimelineFeed.pendingBound()`.

> Superseded 2026-12-15 (CCR-QD-619): "`configure` has nine steps". `DockModel.configure` runs fifteen (BEH-QD-741).

`questions` and `roles` are not capped: they mirror a list the host already bounds, and capping them would break "`instances` is the registry's
own array" (BEH-QD-583); `@qadi/react`'s `maxTrackedQuestions` bounds `asked()`.

Pinned by `packages/devtools/test/model/ModelBounds.test.ts` (the five edges of DVMOD-03: adjacency, empty, ordering of the thirty-three keys,
idempotency, and a hundred records waiting for a frame publishing `bounds` zero times and one flush once; the union against the model's
members both ways; a rail never stated above its capacity; the framed capacity after a `configure`),
`packages/devtools/test/model/DockModel.test.ts` (a built model's twenty-six stores), `packages/devtools/test/model/DockModel.listeners.test.ts`
(DL11, DL16 and DL24: a throwing `bounds` listener) and `packages/devtools/test/surface.tst.ts`.

> Superseded 2026-12-15 (CCR-QD-619): "ordering of the thirty-two keys" and "(a built model's twenty-five stores)";
> `ModelBounds.test.ts` reads thirty-three rows and `DockModel.test.ts` twenty-six stores.

## BEH-QD-929: A polling interval is a whole number of milliseconds in one range, or `configure` throws

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
> [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md)
> **See:** [BEH-QD-850](#beh-qd-850-the-questions-have-their-own-cadence), [BEH-QD-733](#beh-qd-733-a-failed-watch-is-retried-by-any-configure-and-a-quiet-mend-waits-for-a-moved-input)

```ts
// @qadi/devtools (IntervalBound.ts)
export const MIN_INTERVAL_MILLIS: 1;
export const MAX_INTERVAL_MILLIS: 600_000;
// package-private
export const checkedIntervalMillis: (who: string, option: string, value: number | undefined, fallback: number) => number;
```

```
REQUIREMENT: `questionsIntervalMillis` and the diagnostics poll's `intervalMillis` MUST be an integer in
             `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]`, that is `[1, 600000]`, or absent. Anything else (0, a negative, a
             fraction, `NaN`, `Infinity`, over ten minutes) MUST throw, with a message naming the entry point, the option, the
             value and the range, before anything moves: no store publishes, no read starts and every snapshot keeps its reference.

REQUIREMENT: The check MUST run at five sites, each from its normaliser: `completeDockInputs`, which checks
             `questionsIntervalMillis` and then `diagnostics.intervalMillis` before any step runs; `makeGatesFeed`'s configure;
             `makeDiagnosticsFeed`'s configure; and `runDiagnostics`, the poll itself. With two bad intervals the model's message
             MUST name `questionsIntervalMillis`.

REQUIREMENT: `runDiagnostics`'s refusal MUST be a defect of the run, raised on the first line of its body, ahead of the layer's build,
             so a direct caller sees a die before any sample. Every path the dock takes is refused earlier, at the feed's configure.

REQUIREMENT: An absent interval MUST be held as absent (as `ConfigureRule` pins) and MUST read the default, 2000 ms for the questions
             cadence, where the cadence is built. `MIN_INTERVAL_MILLIS` and `MAX_INTERVAL_MILLIS` MUST be exported from the root.
```

The floor is 1 and not a frame because the danger being closed is a hot loop or a poll that never fires, not a fast one: tests pace the
feeds at 5 to 20 ms under `TestClock`, and a 16 ms floor would only churn them. A typed `Result` refusal was rejected because `configure`
is a synchronous `void` command whose capacity already throws (`effectiveCapacity`, ADR-QD-191, and `checkedReadBounds`). The model checks
the diagnostics interval as well as the questions one so that a bad diagnostics interval alone cannot throw after the timeline step has
started a read (`callAll` runs every step and rethrows afterwards). The two numeric bounds are not in gate 14's (`scripts/check-package-install.mjs`) runtime probes (a number
cannot be wrapped by the hook); the packed consumer reads both and checks their values, and refuses a gates feed configured with 0.

Pinned by `packages/devtools/test/model/IntervalBound.test.ts` (a model configured with `questionsIntervalMillis` 0 throws a named refusal
and nothing moves; the sixty cases of the table: 1, 5, 20, 600000 and absent accepted, 0, 600001, 1.5, `NaN`, `Infinity`, `-Infinity` and
-5 refused, at each of the five sites; a refused interval starts no read; the default is read at 2000 ms and not at 1999),
`packages/devtools/test/model/ConfigureRule.test.ts` (an absent field is held as `undefined`) and `packages/devtools/test/surface.test.ts`.

## BEH-QD-930: The dock model is public, with its options and every type its members name

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
> [ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md), [ADR-QD-173](../decisions/173-the-devtools-headless-interface-is-its-feeds.md)
> **See:** [BEH-QD-700](#beh-qd-700-the-dock-models-stores-are-listed-once), [BEH-QD-931](#beh-qd-931-the-lens-is-driven-through-the-model-and-its-constructor-stays-private)

```ts
// @qadi/devtools (root)
export interface DockModelOptions {
  readonly nextFrame?: Effect.Effect<void> | undefined;
  readonly pinStorage?: PinStorage | undefined;
}
export const makeDockModel: (options?: DockModelOptions) => Effect.Effect<DockModel, never, Scope.Scope>;
// new values: makeDockModel, LensSnapshot, pickedOf, isPicking, GatesView, QuestionsView
```

> Superseded 2026-12-15 (CCR-QD-619): the listing's `DockModelOptions` held `nextFrame` alone; ADR-QD-247 added
> `pinStorage`, where the pins are kept (`packages/devtools/src/model/DockModel.ts`).

```
REQUIREMENT: `makeDockModel` MUST be exported from the devtools root. A host MUST be able to build it in a `Scope`, drive it with
             `configure` and read its stores with nothing rendered, importing only from the root.

REQUIREMENT: Every type a `DockModel` member names MUST be public, so declaration emission names nothing private. They are, with the
             model's own names: `DockModel`, `DockModelInputs`, `DockModelOptions`, `ReadableStore`, `DockSession`, `DockSnapshot`,
             `TabId`, `ExplorerSession`, `ExplorerSnapshot`, `ExplorerView`, `ExplorerShown`, `DepthReading`, `DraftOrigin`,
             `JsonPane`, `Simplification`, `HeldChoiceStore`, `HeldChoiceSnapshot`, `LensSession`, `LensSnapshot`, `QuestionsSnapshot`,
             `QuestionRow`, `GateGroup`, `GateStateCount`, `GatesView`, `QuestionsView`, `ServicesView`, `HydrationView`,
             `NotComparedCaveat` and `PortCallBase` (twenty-nine names, three of them also values), beside the types the root already
             named (`TimelineStore`, `TimelineStatusReadout`, `DropLedger`, `DropTotal`, `ModelBounds`, `StoreBound`).

REQUIREMENT: A package-private module MAY keep its constructor private while its types are public through the model: each module header
             MUST say which.
```

**The list is the walk, not the decision's starting list.** The build raised no TS2883, because `DockModel` is an explicit interface that names
its types by import, so a literal reading of "whatever the build names" would have shipped a public `DockModel` whose `dock`,
`explorer` and `roles` stores hand a host snapshots it could not name. The list was found by walking the members' types with the
compiler API, descending only into types declared in the package, until no package-private name was left; the thirteen names beyond the
phase's stated list are `DockSnapshot`, `TabId`, `ExplorerSnapshot`, `ExplorerView`, `ExplorerShown`, `DepthReading`, `DraftOrigin`,
`JsonPane`, `Simplification`, `GateStateCount`, `HeldChoiceSnapshot`, `NotComparedCaveat` and `PortCallBase`, the last two needing an
`export` in their own modules. Gate 14 (`scripts/check-package-install.mjs`) checks 287 packed declaration files for an escaping name.

**Adding a name to a `DockModel` member adds it to the public surface**, and `spec/overview.md` has a row for each, with a
`surface.test.ts` line for each value. ADR-QD-099 is amended (the root's named list carries the model; the entry-points table is
unchanged) and so is ADR-QD-173 (the headless interface is the feeds and the model).

Pinned by `packages/devtools/test/model/PublicModel.test.ts` (imports the package only through `../../src/index.ts`: a model built and
configured with `sourceFromRecords` holds the records it read, reads its drops as `Exact { 0 }` and states its timeline as a `Ring` of
occupancy 3), `packages/devtools/test/surface.test.ts` and `packages/devtools/test/surface.tst.ts` (the value list, every member's type)
and the packed consumer in `scripts/check-package-install.mjs` (builds a model, configures it with `sourceFromRecords`, reads `timeline`,
`drops` and `bounds`, names every member's type from the packed declaration and probes the six new values).

## BEH-QD-931: The lens is driven through the model, and its constructor stays private

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
> [ADR-QD-193](../decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md)
> **See:** [BEH-QD-736](#beh-qd-736-the-lens-is-a-headless-session-and-a-no-op-publishes-nothing), [BEH-QD-930](#beh-qd-930-the-dock-model-is-public-with-its-options-and-every-type-its-members-name)

```ts
// @qadi/devtools (root): LensSession, LensSnapshot, pickedOf, isPicking; not makeLensSession
```

```
REQUIREMENT: `model.lens` MUST be a public `LensSession`, and `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking` MUST be
             exported from the root, so an island or a host's own adapter drives the lens through the model.

REQUIREMENT: `makeLensSession` MUST stay package-private, and only `makeDockModel` MUST build a lens, so the dock model still owns it.
             An export of the constructor MUST NOT compile.

REQUIREMENT: The lens's transition table, the reveal and the unmount exit MUST be unchanged, and a `configure` MUST NOT touch it.
```

ADR-QD-193 is amended and not broken: the owner is unchanged and the reach is wider. The session's commands are `toggle`, `hover`,
`choose`, `cancel` and `highlight`; a pick is `toggle`, `hover` and `choose`. A host that drives the lens it was handed can do what the dock
does and nothing more, which is accepted (the lens points at a guard and decides nothing).

Pinned by `packages/devtools/test/model/PublicModel.test.ts` (three lens cases: idle at the start, a pick and its one-shot reveal, a
`configure` that leaves the lens alone), `packages/devtools/test/surface.tst.ts` (`makeLensSession` is refused by a `@ts-expect-error`
export line, the lens pins) and `packages/devtools/test/model/LensSession.test.ts` (the transitions, unchanged).

## BEH-QD-932: Every devtools feature that produces a verdict agrees with `evaluate` on one corpus

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
> **See:** [BEH-QD-221](./29-devtools-simulator.md), [BEH-QD-930](#beh-qd-930-the-dock-model-is-public-with-its-options-and-every-type-its-members-name)

```ts
// packages/devtools/test/agreement (test scope)
export type AgreementFeature =
  | "simulation" | "whatIf" | "replay" | "remedies" | "whyNot" | "pins" | "exportTest"
  | "policyDiff" | "impactReplay" | "matrix" | "whoCan" | "faults" | "sandbox" | "mcp";
export const runners: Record<AgreementFeature, Runner>;
export const LEAF_QUESTIONS: Record<LeafPolicy["_tag"], Question>;
```

> Superseded 2026-12-15 (CCR-QD-619): the listing's union held four features, `simulation`, `whatIf`, `replay` and
> `remedies`. `packages/devtools/test/agreement/AgreementFeature.ts` holds fourteen.

```
REQUIREMENT: `AgreementFeature` MUST be a closed union of the devtools features that produce a verdict, and `runners` MUST be a `Record`
             over it, so a feature added to the union without a runner does not compile. A new verdict-producing feature MUST join
             `AgreementFeature` and `runners`.

REQUIREMENT: Each runner's verdict, compared on the decision's tag, the failure's tag and the obligations in `evaluate`'s order, MUST equal
             core's `evaluate` for the question the row answers, through the sealed `evaluationEnvironment` with `shadow:
             "sealed"` (no host sink, cache, metric, span or log line is written) and `fixturePortsLayer`. An Allow with obligations MUST NOT equal an Allow without, a Deny MUST NOT equal a
             failure, and the order of two duties MUST count.

REQUIREMENT: The corpus MUST cover every leaf kind (a `Record` over core's `LeafPolicy` tags, so a leaf added without a question does not
             compile), `allOf`, `anyOf`, `not`, `rules`, `labeled`, an obligation-bearing question and a two-duty one, a failing port
             and an unkeyable subject, and MUST hold an allow, a deny, a duty and both failure tags, so agreement is not one verdict.

REQUIREMENT: A runner that yields zero comparisons, or a different verdict, MUST fail the test, and each feature's comparison count MUST
             be pinned, so a runner that quietly stops asking cannot agree vacuously.
```

A runner returns rows, each carrying the question its verdict answers and not a bare list of verdicts: a what-if edit and a remedy answer an
edited input, and a replay answers the bare subject its record names, so the reference must evaluate that question and not the corpus one. The
reference shares no code with `simulate`, `whatIf`, `replayInput` or `remedyEdits`. Over the 20-question corpus the comparison counts are
`simulation` 20 (one fixture run per question), `whatIf` 59 (the baseline row plus each weakening and remedy edit), `replay` 19 (the unkeyable
subject has no logged record) and `remedies` 7 (one per remedy the table offers, claimed to decide Allow; the table says nothing of duties, so a
question that owes one and is denied would fail loudly rather than be skipped). A later phase that grows the corpus or the union updates those
counts in the same change; `AGREEMENT` in `Agreement.test.ts` pins `whyNot` 15, `pins` 18, `exportTest` 17, `policyDiff` 34,
`impactReplay` 22, `matrix` 20, `whoCan` 20, `faults` 79, `sandbox` 59 and `mcp` 18 beside the four above.

> Superseded 2026-12-15 (CCR-QD-619): "…the features that do not yet produce a verdict (why-not, matrix, who-can, impact
> replay, view-as) join when they do." Ten features joined in phases 123 to 127 with their counts; view-as is not among
> them.

Pinned by `packages/devtools/test/agreement/Agreement.test.ts` (each feature agrees with `evaluate` on every corpus question; a verdict is compared
on all three parts; a runner that is wrong or silent fails; the corpus runs in its declared order), with `packages/devtools/test/agreement/runners.ts`,
`corpus.ts` and `AgreementFeature.ts`; the two `Remedy*Conformance` tests keep their own product sweeps.
