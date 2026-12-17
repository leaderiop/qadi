---
phase: QD-126-exploring
plan: 34
subsystem: docs
tags: [spec, behaviours, invariants, traceability, adr, screens, agents-md, as-built]
status: complete

requires:
  - phase: QD-126-exploring
    provides: every built layer of phase 126 (the sealed environment, the matrix, who-can, port faults, the sandbox, view-as, the banner, the lane, the three examples' browser specs) and plans 14 to 33's own as-built notes
provides:
  - "spec/behaviors/40-devtools-exploring.md Rev 1.13: BEH-QD-1019 to BEH-QD-1042 stated as built, each Tests paragraph naming real files, with the eleven tabs, the seam's ownKey, KeyOnly, NoSubjectChosen, the directory group rule, the dock's own-key rule and the React and Effect UI host differences"
  - "spec/invariants.md Rev 1.300 and spec/traceability.md Rev 1.509: INV-QD-497 to INV-QD-504 and every BEH-QD-1019 to BEH-QD-1042 and DVEXR-01 to DVEXR-04 row with real test paths, and fourteen new section 4 rows for the last test files the phase added"
  - "ADR-QD-248 Rev 1.10 (Consequences and What enforces it as built), ADR-QD-242 Rev 1.10 and ADR-QD-245 Rev 1.6 (dated notes)"
  - "spec/overview.md Rev 1.262, spec/devtools-spec/02-screens.md Rev 0.27 (Access and Sandbox screens), the claims table row, the CCR-QD-569 register row (spec/README.md Rev 1.629)"
  - "AGENTS.md sections 13, 13a and 13b state the phase's rules"
affects: [QD-126 plan 36 (final gate)]

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

actuals:
  tokens: 52000
  tasks: 3
  commits: 4

plan_head_before: bfd56d416bde31ee7d8c356d53f5024d1bb58e0c
plan_head_after: ea4749bf0b88b1269c202b297196e1bb06978d8b
commits: 4

tech-stack:
  added: []
  patterns:
    - "a spec Tests paragraph names the files that hold a behaviour, the examples' browser specs included, and a verify-traceability row for an `examples/` path is unchecked on disk, so the paths are held by review"

key-files:
  created: []
  modified:
    - spec/behaviors/40-devtools-exploring.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/overview.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - spec/decisions/index.yaml
    - spec/devtools-spec/02-screens.md
    - spec/devtools-spec/README.md
    - AGENTS.md
    - .planning/phases/QD-126-exploring/126-UI-SPEC.md
    - .planning/phases/QD-126-exploring/126-33-SUMMARY.md

key-decisions:
  - "A fourteen-file gap in traceability section 4 (test files the phase added that no row named) is closed with one row each rather than left for the final gate."
  - "CCR-QD-569 (ccr-claims) had no register row, so spec/README.md gains one beside the CCR-QD-565 to CCR-QD-568 and CCR-QD-570 rows, because verify-traceability requires every cited CCR to be registered."
  - "The Access and Sandbox screens make one claim of absence (a server-side view-as is not built, DVV2-02), registered in the claims table; no other absence phrase is used."
  - "SimulationOptions is not a public export and has no overview row, so nothing is added for its new faults field; the gate checks names only."

patterns-established: []

coverage:
  - id: D1
    description: "Every BEH-QD-1019 to BEH-QD-1042 and INV-QD-497 to INV-QD-504 names real tests, every traceability row and DVEXR row has real paths, and no 'not yet written' remains for the phase"
    requirement: DVEXR-01
    verification:
      - kind: command
        ref: "bash spec/scripts/verify-traceability.sh --strict"
        status: pass
  - id: D2
    description: "Every touched spec gate is green after the edits"
    requirement: DVEXR-04
    verification:
      - kind: command
        ref: "node scripts/spec-revise.mjs --check; node scripts/check-dod-table.mjs; node scripts/check-api-surface.mjs; node scripts/check-devtools-claims.mjs; pnpm spec:examples; node scripts/check-house-style.mjs"
        status: pass
---

# Phase 126 Plan 34: Records last Summary

**BEH-QD-1019 to BEH-QD-1042, INV-QD-497 to INV-QD-504, ADR-QD-248, the overview, the screens, the claims table and AGENTS.md now state Phase 126's exploring as built, each behaviour and invariant naming the unit, model, DOM and browser tests that hold it. No source file changed.**

## What was done

**Task 1 (tracer), commit 489d4c758.** Every Tests paragraph of `spec/behaviors/40-devtools-exploring.md` names real files, replacing the "as decided" generic text, and the intro now says "as built". New as-built statements: the eleven-tab tablist (BEH-QD-1030); the seam shape and `ownKey` (1034); `Yourself` works in React and is refused with `KeyOnly` in the key-only Effect UI host (1035); where a hold is pressed (1036); the lane in the page grid's order and what a lane entry does not offer, and the `rawRecordJson` lane tag (1037); the banner (1038); the Sandbox tab's `NoSubjectChosen` refusal, the directory group's two conditions, `Type a subject` and the placeholder option (1039); the gate and sentinel layers (1040); the dock's own-key rule (1041); and the seed tests (1042). `spec/invariants.md` Rev 1.300 replaces "the test paths are named by the plans that write them" in INV-QD-497 to INV-QD-504 with the files. `spec/traceability.md` Rev 1.509 closes every "not yet written" clause (BEH rows, INV rows, the DVEXR requirement rows), repairs BEH-QD-1039's row (it had lost a column separator), changes "ten tabs" to eleven, and adds the fourteen section 4 rows for test files the phase added that no row named. Gates: `verify-traceability --strict` (PASS 21, FAIL 0), `pnpm spec:examples` (170 blocks), `spec-revise --check`.

**Task 2, commit 2ee243bfc.** ADR-QD-248 Rev 1.10: Consequences gain an "as built" list (the evaluation id `sandbox-{build}-{n}`, the pin label `{id} (pin: {label})`, the seam's `ownKey` and `SandboxKeyUnavailable`, `KeyOnly`, where holds are pressed, `NoSubjectChosen` and its sentence, the directory group, the withdrawal announcement, the lane) and "What enforces it" names the real enforcers (gate 14 with `node scripts/check-package-install.mjs` checks 3e/3h/3i/3j, `scripts/check-bundle-sentinel.mjs`, `sandbox-dev-only`, `dock-panel-words`, `scripts/check-mutation-files.mjs`). Dated notes: ADR-QD-242 Rev 1.10 (`#sandbox`, the `sandbox/` and `banner/` import rows, the `effect-ui/` row's reach to the `@qadi/effect-ui` root, eleven tabs) and ADR-QD-245 Rev 1.6 (`ProvidedDevtoolsFeed.sandbox`); ADR-QD-241 already carried its note. `spec/overview.md` Rev 1.262 updates `TabId`, `ModelBounds` and `rawRecordJson` (ccr-surface, CCR-QD-568). `02-screens.md` Rev 0.27 gains section 9 (Access) and section 10 (Sandbox), with their one absence claim registered in `spec/devtools-spec/README.md`; `spec/README.md` Rev 1.629 gains the CCR-QD-569 row. The UI-SPEC gains the withdrawal announcement row `sandboxText.withdrawnAnnounced` and "in the page grid's order" on the lane bullet. Gates: `pnpm spec:claims`, `pnpm spec:api`, `spec-revise --check`, traceability strict.

**Task 3, commit 58e929bcf.** AGENTS.md: section 13 adds `dock/panels/MatrixGrid.tsx` to the `scrollIntoView` list (the fourth, `block` and `inline` both `"nearest"`) and the React sandbox seam bullet; section 13a adds the Effect UI seam bullet (`sandboxSeamOf(gates)`, per-activation key, `ownKey`, a module-scope `const` `WeakMap`); section 13b adds the `sandbox/` and `banner/` import rows and the `effect-ui/` row's `@qadi/effect-ui` reach, the `#sandbox` bullet, the banner bullet, and the `dock-panel-words` file list. Section 6 was not touched (no budget count moved) and section 16 already stated the optional peers. Gates: `node scripts/check-house-style.mjs` (unpiped, 1210 files clean), `pnpm spec:gates`, `pnpm spec:examples`.

## Carry-note lines, each done

1. MatrixGrid `scrollIntoView` in AGENTS.md section 13: done (the only other callers, `Shell.tsx`, `Inspector.tsx`, `QuestionsPanel.tsx`, were already listed; a grep over `packages/devtools-ui/src` finds exactly four).
2. AGENTS.md section 13b, ADR-QD-242 and ADR-QD-245 notes for `#sandbox`: done, with dated notes on ADR-QD-242 and ADR-QD-245 (241 already had one).
3. (a) Lane order: UI-SPEC lane bullet now says "in the page grid's order (oldest first)", confirmed against `LaneView.ts`; BEH-QD-1037 states it. (b) INV-QD-505 was already gone, and a grep over `spec/`, `AGENTS.md` and `packages/*` finds no citation. (c) The `rawRecordJson` overview row states it accepts `TimelineEntry | SandboxLaneEntry` and tags the copy with `sandbox`.
4. The UI-SPEC announcement row `sandboxText.withdrawnAnnounced` with the exact text is added. ADR-QD-248 words `sandbox-{build}-{n}` and the pin label `{id} (pin: {label})`.
5. The directory group needs the grant and a loaded directory (loaded in Access, no Load control in Sandbox), `Type a subject` chooses nothing, and the select's first option is a hidden disabled placeholder: all stated in BEH-QD-1039, ADR-QD-248 and the Sandbox screen.
6. `NoSubjectChosen` and `Choose a subject to decide as.` (`sandboxText.tab.startRefusedNoChoice`, as it is actually named in the source): stated in BEH-QD-1039 and ADR-QD-248. The mutation-floor gate step was already done (CCR-QD-570), and no DoD row was added.
7. Rows for BEH-QD-1022, 1025, 1027, 1031, 1033 and INV-QD-501 list `access.spec.ts`, `access-widths.spec.ts` and `production.spec.ts` as applicable.
8. (a) `Yourself` refused with `KeyOnly` in the Effect UI newsroom, proofs start as a declared role: BEH-QD-1035, ADR-QD-248. (b) Effect UI gates register `element: undefined`, holds pressed from the held-question rows: BEH-QD-1036, ADR-QD-248, Sandbox screen. (c) The dock ignores its own minted key (`heldSubjectKey(held, next, own)`): BEH-QD-1041, ADR-QD-248. (d) Rows list `effect-ui-newsroom/e2e/dev/{exploring,sandbox,banner}.spec.ts` and `e2e/devtools.spec.ts`.
9. The seam's `ownKey` (Effect UI answers the active override's minted key, React's omits it): BEH-QD-1034, ADR-QD-248, AGENTS.md section 13 and 13a. No doc advises avoiding `h.reads.qadiSubject.key` (a grep found none), and ADR-QD-248 now names it as the natural wiring the dock handles. Plan 36 confirms the surface compare is unchanged by `ownKey`.
10. React host differences (`Yourself` works, gates register elements so a hold can be pressed from the lens popover, the catalogue is a prop of `QadiDevtools`): BEH-QD-1035, BEH-QD-1036, ADR-QD-248. Rows list `nextjs-newsroom/e2e/dev/sandbox.spec.ts`, `e2e/production.spec.ts` and `test/SandboxBundle.test.ts`. The catalogue-as-a-prop point is stated in BEH-QD-1035.
11. `126-33-SUMMARY.md`: the observation about the lens is reworded to say closing the popover switches the lens off by design (`lensControl.pressed`) and reopening is pressing Lens again; no code changed. (The old text did not use the words "cannot reopen" literally, so the whole bullet was replaced.)
12. "any plan" lines: dated amendment notes on ADR-QD-241 (already present), 242 and 245; every "not yet written" test column replaced; CCR roles not re-reserved (565 adrs, 566 behaviours, 568 surface, 569 claims used; 567 seal untouched); the surface-expected file untouched (72 added, 2 removed) and the ADR Surface counts unchanged; BEH-QD-700 already restated; `node scripts/check-house-style.mjs` run unpiped; `pnpm exec tsc -b` and `pnpm exec tsc -p tsconfig.test.json` both clean (this plan is docs-only).

## Deviations from Plan

**1. [Rule 2 - Missing critical] CCR-QD-569 register row.** `verify-traceability --strict` requires every CCR cited in `spec/` to appear in `spec/README.md`'s register, and ccr-claims (569) had none, so the row was added in the same style as 565 to 568 and 570 (spec/README.md Rev 1.629). Commit 2ee243bfc.

**2. [Rule 1 - Bug] BEH-QD-1039's traceability row was garbled.** It was missing the `|` between its source and test columns; fixed while replacing its test column. Commit 489d4c758.

**3. [Rule 2] Fourteen untraced test files.** Section 4 of the traceability matrix named none of the phase's last fourteen test files; one row each was added. Commit 489d4c758.

**4. No `Sandbox`-tab Load control.** The summary of plan 29's carry note was kept literally (directory loaded from Access), so the Sandbox screen says so; there is no spec text claiming otherwise.

No owner-approved change to a RED or characterisation expectation was made or needed.

## Notes for later plans (plan 36)

- `SimulationOptions` (gains `faults`) is not a public export and has no overview row, so gate 13 (`node scripts/check-api-surface.mjs`) needs nothing for it; the surface compare is unchanged by the seam's `ownKey`, which sits on an interface of `@qadi/effect-ui`'s private `SandboxSeam.ts`.
- `verify-traceability --strict` does not check an `examples/...` path on disk, so the browser-spec paths cited in the rows are held by review; plan 36 should confirm each exists before the final gate.
- The lone count that is a moving target: the traceability matrix cites `scripts/check-package-install.mjs` check 3e (banner closure) and 3h/3i/3j (sandbox), 3k (optional peer); if plan 36 renumbers a check, grep those rows.
- Nothing in `spec/` still says "decided before it is built" for phase 126; any later change to a Tests paragraph is a Rev bump of file 40 with a CCR-QD-566 citation.

## Known Stubs

None. No source file was created or changed.

## Threat Flags

None. Documents only.

## Issues Encountered

None. Gates run: `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` (33 steps, 258 references), `node scripts/check-api-surface.mjs` (1363 exports), `node scripts/check-devtools-claims.mjs` (9 claims, 6 files), `pnpm spec:examples` (170 blocks), `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0), `node scripts/check-house-style.mjs` (1210 files clean), `pnpm exec tsc -b` and `pnpm exec tsc -p tsconfig.test.json` (clean).

## Self-Check: PASSED

- FOUND: spec/behaviors/40-devtools-exploring.md, spec/invariants.md, spec/traceability.md, spec/README.md, spec/overview.md, spec/devtools-spec/02-screens.md, AGENTS.md
- FOUND commits: 489d4c758, 2ee243bfc, 58e929bcf, ea4749bf0 (a one-sentence addition to BEH-QD-1035, the catalogue prop)
