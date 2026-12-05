---
phase: QD-129-facts-foundation-and-truth-corrections
reviewed: 2026-12-05T00:00:00Z
depth: standard
iteration: 2
files_reviewed: 5
files_reviewed_list:
  - apps/website/PRODUCT.md
  - apps/website/src/content/blog/introducing-qadi.md
  - apps/website/src/data/landing-content.js
  - apps/website/src/pages/index.astro
  - scripts/lib/website-facts.mjs
findings:
  critical: 0
  warning: 0
  info: 7
  total: 7
status: issues_found
---

# Phase 129 — Code Review (iteration 2, re-review after fixes)

Standard depth, diff base `c15f64e2`, over the five files the fixes and the follow-up UI commit touched. Necessity
was not assessed. `node scripts/check-website-doc-examples.mjs` was re-run: website-facts self-check passes (15
cases), facts read 0.12.0 / 10 packages / 9 on npm / Node >=22.12.0 / effect ^4.0.0 / 29 gate steps, 106 blocks
compile.

## Prior warnings: all four resolved

- **WR-01 resolved.** `readFacts` resolves each package's own `peerDependencies.effect` (literal range or the named
  `catalog:<name>`), and `index.astro` renders the shared range plus named exceptions (hero line, status card, one row
  per exception). Checked against the repo: `@qadi/effect-ui` peers `catalog:peerUi` (`~4.2.0`), every other public
  package `catalog:peer`. The three new planted cases (no peer, unknown catalog, bare `catalog:`) each throw a message
  that starts with the file the self-check expects.
- **WR-02 resolved.** `readCoverage` reads the 95/90 numbers from the root `vitest.config.ts`. That is the config
  `pnpm coverage` runs (no per-package config overrides the thresholds block; the file has exactly one
  `thresholds: {`). The bars and the status-card row are now labelled "coverage threshold". The constant circular-import
  bar is gone. The only caller of `proofBars` is `index.astro`, updated to the new object signature.
- **WR-03 resolved by removal.** PRODUCT.md no longer states a package list, count, version literal or npm exception, so
  nothing in it can go stale. The remaining sentence is true by construction.
- **WR-04 resolved.** The post no longer says "shipped with this post" or "before the first release".

No new Critical or Warning defects were found in the fixes or the UI commit (hero copy, packages subtitle, status-card
exception rows, the focusable scroll region on the roles block).

## Info

### IN-01: "On npm" is derived from a CHANGELOG heading, not npm

`scripts/lib/website-facts.mjs:170-181` (`isReleased`; carried forward, line moved). The `## X.Y.Z` heading lands when
the version PR merges, before `release.yml` publishes, so a failed publish leaves the site saying "on npm". The
no-live-input design is deliberate; state the limit in the reader's doc comment, or word the copy as "released".

### IN-02: A trailing YAML comment is read into the peer range

`scripts/lib/website-facts.mjs:99` (carried forward; the regex moved into `catalogEffectReader`).
`effect: ^4.0.0 # note` yields `^4.0.0 # note`, and now the same value feeds every per-package `effectPeer`. Strip a
` #...` comment outside quotes, or throw on a value that is not a version range.

### IN-03: A stray directory under `packages/` fails the build

`scripts/lib/website-facts.mjs:200-210`, `scripts/lib/fixed-group.mjs:29-38` (carried forward). Both throw on a
`packages/<dir>` with no `package.json`, while `public-surface.mjs`'s `workspacePackages` skips it. Make the readers
agree.

### IN-04: Self-check fixtures ship in the module the page imports

`scripts/lib/website-facts.mjs:267-420`, `apps/website/src/pages/index.astro:16` (carried forward; the fixture block
grew by about 60 lines in this iteration). `FACTS_SELF_CHECK`, `runFactsSelfCheck` and the `THRESHOLDS` fixture builder
are dead code at render time. Move them to a separate self-check module.

### IN-05: Landing-names demo coverage gaps; a stray end marker is ignored

`scripts/lib/landing-names.mjs:19-21`, `scripts/lib/landing-samples.mjs:37-41` (carried forward, unchanged since the
first review). The `CALL`/`COMPONENT` regexes miss a bare exported name used as a type. A stray
`// landing-sample: end` with no open region is silently ignored; make it a `[stray-end]` problem with a self-check
case.

### IN-06: `readCoverage` strips only whole-line `//` comments and takes the first `thresholds: {`

`scripts/lib/website-facts.mjs:135-160` (new). A `/* ... */` block comment, or a trailing `// ...` comment holding a
brace, inside the thresholds block skews the brace matching. The result is then either a throw (acceptable) or a
wrong body that still happens to state one number (silent). The `"packages/core/src/**": {` entry is also located by a
regex with no check that it sits inside the matched block. Either parse the config with the `typescript` package, as
other gates here already do, or add planted cases for a block comment and a trailing comment with a brace.

### IN-07: The proof grid now holds three bars in a two-column grid

`apps/website/src/data/landing-content.js:138-145`, `apps/website/src/pages/index.astro:769-770` (new, cosmetic).
Dropping the circular-import bar leaves an odd bar alone in the last row of `grid-template-columns:1fr 1fr`. The
merge-gate-steps bar is a fixed 100% fill, which reads as a gauge for a count. Render the count as a stat tile, or
accept the orphan deliberately.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
