---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 06
subsystem: website
tags: [landing, doc-examples, compiled-mirror, self-check]
requires:
  - phase: QD-129
    provides: "129-02 check-website-doc-examples.mjs facts block; 129-04 landing renders facts"
provides:
  - "compiled TypeScript mirror of the hero and roles samples, text-equal to the rendered tokens"
  - "hero sample provides EvaluationServicesNone (real @qadi/core export)"
  - "roles code rendered from rolesCode, matching the role diagram"
affects: [website landing, pnpm check via spec:website-examples]
actuals:
  tokens: 9000
  tasks: 3
  commits: 3
plan_head_before: 939973256382ea975fd9eb5e2062f8b7a7d640e2
plan_head_after: 81ff5a62b34add5ec83b64f17e6e7943c3c7840a
commits: 3
tech-stack:
  added: []
  patterns: ["rendered tokens compared to a compiled Markdown mirror region by code point, index by index"]
key-files:
  created:
    - apps/website/src/data/landing-samples.md
    - scripts/lib/landing-samples.mjs
  modified:
    - apps/website/src/data/landing-content.js
    - apps/website/src/pages/index.astro
    - scripts/check-website-doc-examples.mjs
key-decisions:
  - "The mirror check lives in check-website-doc-examples.mjs (logic in scripts/lib/landing-samples.mjs), so it runs in the step pnpm check already has; no new gate or DoD row"
requirements-completed: []
status: complete
---

# Phase 129 Plan 06: Landing samples compiled mirror Summary

Hero and roles landing samples now have a compiled twin that must equal the rendered tokens, so a wrong export name in a landing sample fails the existing website-examples step.

## Accomplishments

- Hero walkthrough provides `EvaluationServicesNone` instead of the non-existent `qadiServices`.
- `landing-samples.md` holds two compiled fences with `hero` and `roles` regions; `compareLandingSamples` compares them to the rendered tokens (no normalization, index by index, trailing whitespace trimmed).
- `rolesCode` (editor: doc:read + doc:write; reviewer: doc:write; admin inherits both) replaces the hand-written roles lines, which used an undefined `reviewer` and a base `viewer` role the diagram never showed.
- Nine planted self-check cases (two controls, seven planted) run before the real comparison on every run.

## Script output (`node scripts/check-website-doc-examples.mjs`)

```
website-facts: self-check passed (9 cases)
website-facts: 0.12.0, 10 package(s), 9 on npm, Node >=22.12.0, effect ^4.0.0, 29 merge-gate step(s)
landing-samples: self-check passed (9 cases)
landing-samples: 2 sample(s) match
website-doc-examples: 106 block(s) compile
```

## One-time proofs (all reverted)

- Renaming `EvaluationServicesNone` to `EvaluationServicesNope` in both the mirror and `landing-content.js`: the comparison passed and the compile failed, `TS2724: '"@qadi/core"' has no exported member named 'EvaluationServicesNope'`, exit 1.
- Changing only the rendered token to `EvaluationServicesNon`: `landing-samples  [mismatch] hero line 14: rendered "  Effect.provide(EvaluationServicesNon)," ≠ mirror "  Effect.provide(EvaluationServicesNone),"`, exit 1.
- Adding `.normalize("NFC")` to both sides of the line comparison: `[samples-self-check] planted case "a decomposed character" was not judged as planted (9 cases)`, exit 1.

## Verification

- `pnpm website` exit 0 (46 pages built); the built `dist/index.html` renders the `reviewer` line and `inherits: [editor, reviewer]`, and no `const viewer`.
- `node scripts/check-dod-table.mjs`: 29 step(s) match pnpm check. `oxlint` on the touched scripts and content: clean.

## Commits

- 6718ebe5: hero sample provides EvaluationServicesNone and equals a compiled mirror region
- 9ab4de94: roles code renders from rolesCode, matches the diagram, and equals its mirror region
- 81ff5a62: planted-bad-input self-check for the landing sample comparison

## Deviations from Plan

None - plan executed exactly as written. The printed sample count is `Object.keys(samples).length` rather than a literal, so adding a sample cannot leave the line stale.

## Known Stubs

None.

## Threat Flags

None.

## Notes

- FACT-04 is also declared by plan 129-07, so it stays pending in REQUIREMENTS.md.
