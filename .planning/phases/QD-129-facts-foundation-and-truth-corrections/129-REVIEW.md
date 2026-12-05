---
phase: QD-129-facts-foundation-and-truth-corrections
reviewed: 2026-12-05T00:00:00Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - apps/website/DESIGN.md
  - apps/website/PRODUCT.md
  - apps/website/src/content/blog/introducing-qadi.md
  - apps/website/src/data/landing-content.js
  - apps/website/src/data/landing-samples.md
  - apps/website/src/pages/compliance.astro
  - apps/website/src/pages/index.astro
  - scripts/check-api-surface.mjs
  - scripts/check-dod-table.mjs
  - scripts/check-publish-status.mjs
  - scripts/check-website-doc-examples.mjs
  - scripts/lib/fixed-group.mjs
  - scripts/lib/landing-names.mjs
  - scripts/lib/landing-samples.mjs
  - scripts/lib/merge-gate.mjs
  - scripts/lib/public-surface.mjs
  - scripts/lib/website-facts.mjs
  - spec/README.md
  - spec/process/definitions-of-done.md
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
status: issues_found
---

# Phase 129 — Code Review

Standard depth, diff base `51e8a981`. The reviewer ran `check-dod-table.mjs`, `check-publish-status.mjs`,
`check-api-surface.mjs` and `check-website-doc-examples.mjs` (all pass) and `astro check` (0 errors). The lift of
`scripts/lib/{merge-gate,fixed-group,public-surface}.mjs` is faithful to the old inline code. Necessity was not
assessed. (Written by the orchestrator from the gsd-code-reviewer's returned findings; the agent returned them
instead of writing the file.)

## Warnings

### WR-01: The homepage's effect peer range is wrong for `@qadi/effect-ui`

`apps/website/src/pages/index.astro:244` (hero requirements line), `:809` (status card), `scripts/lib/website-facts.mjs:79-96`.
`readEffectPeer` reads only `catalogs.peer.effect` (`^4.0.0`), but `packages/effect-ui/package.json` peers
`catalog:peerUi` (`~4.2.0`). The page lists `@qadi/effect-ui` and says "effect@^4.0.0 as a peer dependency" and
"effect ^4.0.0 (peer)", a range effect-ui does not accept. The reader checks that every public package agrees on
`engines.node` but never compares peer ranges.
**Fix:** read each public package's `peerDependencies.effect` through its catalog; render the shared range and name
the exception (`@qadi/effect-ui`: `~4.2.0`) separately; add a self-check case where one package uses another catalog.

### WR-02: Proof bars hand-typed and mislabelled, contradicting the rule this phase added

`apps/website/src/data/landing-content.js:140-145`, `apps/website/DESIGN.md` (changed "Do" bullet).
`proofBars` hard-codes `"95%"`, `"90%"` and circular imports `"0"`; only the gate count has a reader. The rows say
"coverage · @qadi/core", but the numbers are enforced thresholds, under a section titled "Measured, not asserted".
PRODUCT.md was corrected to "threshold"; the homepage was not. DESIGN.md's new bullet forbids hand-typed numbers.
**Fix:** read 95/90 from the vitest coverage configs via `website-facts.mjs`, relabel as "coverage threshold", and
source or drop the circular-import bar.

### WR-03: The gate cannot catch the `@qadi/effect-ui` exception in PRODUCT.md going stale

`apps/website/PRODUCT.md:34-35`, `scripts/check-publish-status.mjs` (`STALE_PHRASES`).
"Every package except `@qadi/effect-ui` is on npm at `0.12.0` … `@qadi/effect-ui` is not yet on npm" is checked only
for the version literal; the hard-coded "Ten public packages" count is unchecked. When effect-ui publishes, the
sentence is false and no gate fails.
**Fix:** compare the exception sentence (and count) against `readFacts().packages[].released`, or drop the names and
count from PRODUCT.md and point at the homepage's rendered facts.

### WR-04: The blog post contradicts itself on release status

`apps/website/src/content/blog/introducing-qadi.md:60`.
"it has since been published" sits beside "The API could still move **before the first release**", and "These
packages shipped with this post" under "What was in the box" describes a package set the post's date cannot freeze.
**Fix:** "The API may still move, since the packages are pre-1.0"; drop "shipped with this post" or list only what the
date supports.

## Info

### IN-01: "On npm" is derived from a CHANGELOG heading, not npm

`scripts/lib/website-facts.mjs:99-109`. The `## X.Y.Z` heading lands when the version PR merges, before
`release.yml` publishes; a failed publish would leave the site saying "on npm". The no-live-input design is
deliberate; the limit belongs in the reader's doc comment (or the copy could say "released").

### IN-02: `readEffectPeer` mishandles a trailing YAML comment

`scripts/lib/website-facts.mjs:91-95`. `effect: ^4.0.0 # note` renders as `^4.0.0 # note`. Strip a ` #…` comment
outside quotes, or fail loudly on a value that is not a version range.

### IN-03: A stray directory under `packages/` fails the build

`scripts/lib/website-facts.mjs:127-136`, `scripts/lib/fixed-group.mjs:29-38`. Both throw on a `packages/<dir>` with no
`package.json`, while `public-surface.mjs`'s `workspacePackages` skips it. Make the readers agree.

### IN-04: Self-check fixtures ship in the module the page imports

`scripts/lib/website-facts.mjs:190-302`, `apps/website/src/pages/index.astro:16`. `FACTS_SELF_CHECK` and
`runFactsSelfCheck` are dead code at render time; consider a separate self-check module.

### IN-05: Landing-names demo coverage gaps; a stray end marker is ignored

`scripts/lib/landing-names.mjs:19-21`, `scripts/lib/landing-samples.mjs:37-41`. The `CALL`/`COMPONENT` regexes miss a
bare exported name used as a type (`Authorized<Write>` is covered only through `features[].api`). A stray
`// landing-sample: end` with no open region is silently ignored; it should be a `[stray-end]` problem with a
self-check case.

_Reviewer: Claude (gsd-code-reviewer), standard depth_
