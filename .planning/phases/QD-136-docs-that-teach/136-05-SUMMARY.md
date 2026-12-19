---
phase: QD-136-docs-that-teach
plan: 05
subsystem: website
status: complete
tags: [quickstart, step-29, quickstart-run, quickstart-hero, e2e]
requires: [136-03, 136-04]
provides:
  - "docs/index.mdx is the Quickstart: an Effect and a Promise tab, each with its install block, program, run command and output"
  - "`extractFences(source)` in extract-code-fences.mjs (every fence with its meta; `extractCodeFences` unchanged)"
  - "`[quickstart-run]` and `[quickstart-hero]` in step 29, with 11 and 5 planted cases"
  - "the Requirements list renders facts.nodeFloor and facts.effectPeer"
  - "Getting Started is a sidebar group whose first entry is Quickstart"
affects: [136-06, 136-10, 136-12]
key-files:
  created:
    - scripts/lib/quickstart-run.mjs
  modified:
    - scripts/lib/extract-code-fences.mjs
    - scripts/check-website-doc-examples.mjs
    - apps/website/src/content/docs/docs/index.mdx
    - apps/website/astro.config.mjs
    - apps/website/e2e/docs.spec.ts
decisions:
  - "The meta key `quickstart=\"<tab>\"` pairs the three fences; Expressive Code renders and ignores it, so the order-in-TabItem fallback was not needed"
  - "Printed lines are verdict tags: `editor: Allow`, `anonymous: Deny`, identical in both tabs and on 0.12.0 and HEAD"
  - "The Promise tab shows two install blocks, @qadi/promise's and @qadi/core's"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 3975546ed
  plan_head_after: e8f9d884e4235b022d4b3bcb0e75ebafcae8ed55
actuals:
  tokens: 40000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 3975546ed
plan_head_after: e8f9d884e4235b022d4b3bcb0e75ebafcae8ed55
completed: 2026-12-19
---

# Phase 136 Plan 05: The quickstart that the gate runs Summary

`/docs/` is now a Quickstart whose two programs step 29 writes to `quickstart.mts` in the packed sandbox and runs with `node --experimental-strip-types`, judging what they print against the page, and whose `canReadTitle` must be the landing hero's.

## Measurements

- **Node's type-stripping warning** (Node 22.12.0, measured; 22.18.0 and 22.22.0 print nothing on stderr): two lines, `(node:<pid>) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time` and ``(Use `node --trace-warnings ...` to show where the warning was created)``. `quickstart-run.mjs` matches both exactly, the pid being the only free part. The planted case "Node's two type-stripping lines on stderr" passes and "a warning that is not Node's exact one" fails.
- **Meta-key pairing held.** `quickstart="effect"` and `quickstart="promise"` on the ` ```typescript title="quickstart.mts" `, ` ```sh ` and ` ```text ` fences build and render; the order fallback was not used. The built page shows 3 frames per tab outside the install block.
- **Nested synced tabs work.** Choosing `bun` in the Effect tab's install block and then switching to Promise shows `bun` selected in both of the Promise tab's install blocks (e2e). The CONTEXT fallback (single pnpm command plus a link) was not applied.
- **Facts on both builds.** `pnpm --filter @qadi/website build` (cwd `apps/website`): the built `/docs/` holds `<code>>=22.12.0</code>` and `<code>^4.0.0</code>` (the `>` is HTML-escaped in the page, so the plan's raw `includes(f.nodeFloor)` was compared after unescaping). Building from the repository root with `astro build --root apps/website` fails at `/og/404.png`: the OG route reads fonts at `./node_modules/@fontsource/...` relative to the cwd, an existing limit unrelated to this plan. The MDX's own resolution was proved from both cwds instead: `workspaceRoot(process.cwd())` from the repository root and from `apps/website` both give `>=22.12.0` and `^4.0.0`.
- **Step 29** on Node 26.13.0 and on 22.12.0 (the warning case): exit 0, `[quickstart-run] self-check passed (11 cases)`, `[quickstart-hero] self-check passed (5 cases)`, 186 blocks compile, `effect (2 lines) and promise (2 lines) print what the page says`. A scratch mutation (one output fence changed, one role changed) produced the expected `[quickstart-run]` and `[quickstart-hero]` problems naming the tab.

## npm run on 0.12.0 (D-11)

Scratch directories `/private/tmp/claude-502/qadi-v117-kit/136/npm-quickstart/{effect,promise}` (outside the workspace, not committed). The commands are the ones the built page's install blocks show (`pnpm add @qadi/core "effect@^4.0.0"`; for Promise, `pnpm add @qadi/promise "effect@^4.0.0"` then `pnpm add @qadi/core "effect@^4.0.0"`), the programs the page's fences, the run the page's command.

| Tab | Resolved | Node | Exit | stderr | Output equals page |
|-----|----------|------|------|--------|--------------------|
| Effect | `@qadi/core` 0.12.0, `effect` 4.2.1 | 26.13.0 | 0 | empty | yes |
| Effect | same | 22.12.0 | 0 | the two warning lines | yes |
| Promise | `@qadi/promise` 0.12.0, `@qadi/core` 0.12.0, `effect` 4.2.1 | 26.13.0 | 0 | empty | yes |
| Promise | same | 22.12.0 | 0 | the two warning lines | yes |

Outputs saved as `effect.out` and `promise.out` in that directory: `editor: Allow` and `anonymous: Deny`.

## e2e

`pnpm exec playwright test e2e/docs.spec.ts --project=chromium` (from `apps/website`, preview on 4329): 13 passed (7 from plan 03, 6 new). New: Effect selected first and Right, Left, End, Home move between tabs; both tabs show the run command and the two printed lines; bun sync into both Promise install blocks; tabs and copy buttons 44 by 44 and `withoutHitArea44` empty at 360 and 1440 on both tabs; no sideways scroll at 320 on both tabs.

## Deviations from Plan

**1. [Rule 3 - Blocking] `typescript` for the equality is the website's 6.0.3, not the root's.** The plan says "the root's installed `typescript`". The root's is 7.0.2, which has no in-process `createSourceFile` (its parse is the `unstable/sync` server other scans run as a child). `statementOf` loads `apps/website`'s declared `typescript` (6.0.3) through `createRequire`, in process.

**2. [Rule 1 - Bug] The Promise tab needs a second install block.** `@qadi/promise` depends on `@qadi/core`; under pnpm that dependency is not importable from the project, so `import ... from "@qadi/core"` fails (checked in `npm-quickstart/promise` before adding it). The Promise tab therefore shows `<PackageInstall pkg="@qadi/promise" />`, one sentence saying why, and `<PackageInstall pkg="@qadi/core" />`. The `@qadi/promise` package page has the same latent gap (its fences import `@qadi/core` after one install block); not changed here.

**3. [Plan wording] Task 1 carried the page's whole content and the hero equality.** The gate wiring needed the finished page, and `[quickstart-hero]` shares `quickstart-run.mjs` and step 29's wiring, so Task 1's commit holds the page, `[quickstart-hero]` and its self-check; Task 2's commit holds the sidebar change. The page is the plan's S1 order.

**4. [Plan wording] The run is wired after `compileFencedExamples`** as the plan says, which works because that function exits only on failure or an empty set. Both self-checks run before the pack, in a scratch directory the pack wipes.

**5. [Plan wording] Content links are not in the 44px assertion.** `withoutHitArea44` over the page's inline prose links (the two playground links, the Tokens link) fails at 360 and 1440 as for any prose link on the site; UI-SPEC's Targets list names tabs, the excerpt link, record rows and `/compare/` links, not prose links (WCAG 2.5.8's inline exception). The e2e checks tabs and copy buttons.

**6. [Plan wording] The self-check has 11 cases, above the floor of 8.** Two pass (a control whose second tab differs by a final newline only, and Node's two warning lines on stderr) and nine fail as planted: a throw, a differing output, a stderr write, a warning that is not Node's exact one, no output fence, a run fence for another file, a run fence without the flag, two program fences, and tabs whose outputs disagree.

## Notes for the next plans

- Plan 06 puts "The example app" above "Tokens & Permissions" in the quickstart's `## Next steps` once `/docs/walkthrough/` exists.
- Plan 10's `[uncompiled-program]` can reuse `extractFences`.
- Plan 12 adds the first-use glossary links to `## What just happened`.
- `.website-doc-examples/` keeps `quickstart-<tab>/` removed after a passing run; a failing run leaves them.

## Known Stubs

None.

## Threat Flags

None new. The run (T-136-13) executes only the repository's own `docs/index.mdx` text, in the sandbox, with `env: { PATH }`, no `NODE_OPTIONS` and a 60 s timeout.

## Self-Check: PASSED

Commits b480d31d9, 1de7a2b24 and e8f9d884e are on `website`; `scripts/lib/quickstart-run.mjs`, `docs/index.mdx` and the three SUMMARY-listed outputs exist; no server was left on 4329.
