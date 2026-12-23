---
phase: QD-137-devtools-showcase
plan: 07
subsystem: website
status: complete
tags: [devtools, captures, playwright, showcase, hydration]
requires: [137-02, 137-03, 137-04, 137-05, 137-06]
provides:
  - apps/website/src/assets/devtools/captures.json with nine rows
  - the two images of denied-by-a-rule
  - one walk per story, and the write mode plan 08 runs
  - the seeded count pinned in both builds (D-11)
affects: [137-08, 137-09]
key-files:
  created:
    - apps/website/src/assets/devtools/captures.json
    - apps/website/src/assets/devtools/denied-by-a-rule-wide.png
    - apps/website/src/assets/devtools/denied-by-a-rule-narrow.png
    - apps/website/test/captures.test.ts
    - examples/nextjs-newsroom/e2e/dev/showcase.spec.ts
    - examples/nextjs-newsroom/e2e/hydration-counts.spec.ts
    - examples/nextjs-newsroom/e2e/support/Captures.ts
decisions:
  - "D-11: the page quotes no seeded count, and capture 6 starts at the disagreement sentence"
  - "A quoted word counts only when no ellipsis cuts it off, so pair-differs does not list hakim (cut to 'ha…' at 412px)"
  - "A write run refuses a crop showing '+-'; the plain walk does not, so it cannot flake on clock skew"
metrics:
  tasks: 2
  commits: 3
  plan_head_before: 150d75ae0
  plan_head_after: 324ce0d3ad3a899f9cb98be93a34b3b9948f2db4
actuals:
  tokens: 10800
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 150d75ae0
plan_head_after: 324ce0d3ad3a899f9cb98be93a34b3b9948f2db4
completed: 2026-12-23
---

# Phase 137 Plan 07: The showcase walks and their capture rows Summary

All four stories walk in the running Next.js example, each quoted word is checked inside its crop at both panel widths, and the first
story's two images are taken.

## The write command

Run from the repository root on a tree with nothing uncommitted under `packages`, `examples` and
`apps/website/src/assets/devtools`:

```
pnpm build && pnpm --filter @qadi/example-nextjs build && QADI_CAPTURES=write pnpm --filter @qadi/example-nextjs exec playwright test --project development e2e/dev/showcase.spec.ts
```

It is also each row's `command`. On this machine ports 3211 and 3212 are taken, so it ran through
`.scratch/v117-kit/137/07-run.sh showcase --project development`, which copies the config to 3299/3298 and hides that one copy from
the clean-tree check.

## D-11: why the dock says 2 seeded

`seeded` equals the number of times React ran the `useState` initialiser in `Providers.tsx`, which calls `hydrateDecisions`
(counted with a temporary `console.log`, then removed).

| Build | Initialiser runs, seeded |
|-------|--------------------------|
| `next start` (production) | 1, 1 in every run |
| `next dev`, Strict Mode on | 2, 2 in most runs; 4, 4 in some |
| `next dev`, `reactStrictMode: false` | 1, 1 in every run |

`re-checked` 1, `mismatched` 1, `dehydrated` 0 in every run. Why some development renders run it four times is not established.

**What the page may say:** in a production build one seeded question counts once; `next dev` runs React's Strict Mode, which calls the
provider's initialiser twice, so the dock counts that seed at least twice there. It must not quote a count as the reader's, and must
not say "2".

## Captions and alt text

The alts are in the manifest. Captions for plan 09 (each inline-code word equals a row word):

| Row | Caption |
|-----|---------|
| denied-by-a-rule | `Why not` on Yasmine's denial. A deny row matched, so the permission alone `does not suffice: still Deny`. |
| remedy-verified | The source contact is refused for one missing permission. Run again with it, the policy is `verified: this would allow`. |
| port-fails | A rehearsal with a fault armed in the dock: `Under faults: AttributeResolver fails`. The port fails, and nothing is decided. |
| port-call | A real decision from the running app: one port call, and it `answered`. |
| port-wired | The port behind that call, with the `(timing out)`, `(retrying)` and `(bounded 8)` wrappers it was built with. |
| hydration-counts | One question was `re-checked` in the browser, and its answer `disagreed with the server`. |
| pair-differs | One question, two answers: the server allowed it, and the browser's re-check denied it. |
| yours-to-supply | What the logged row does not carry, and so what the replay needs from you. |
| allowed-as-editor | The same question with the role `Editor`, run `in this browser, not in the deployment that logged the row`. |

Changed from the UI draft:

- Captions 2 and 3 no longer quote `Verify remedies`, `Fail` or `Show port faults`: those controls are outside the crop.
- Alts no longer name Inspector, Simulator, Services, Guards or Log: none of those labels is in a crop.
- Alt 6 no longer lists the hydration counts (D-11). Its crop starts at the disagreement sentence.
- Alt 7 no longer says "hakim": the narrow grid cuts the subject to `ha…`.
- Alt 9 says "marked with a cross" and "with a tick": the result's child rows show ✓ and ✗, not the words.

## Steps as walked

**why-was-this-denied**

1. Open `/newsroom` as Yasmine: she may not publish `the-tender`.
2. As Hakim, open `/newsroom` and the dock.
3. In `Log`, filter by `the-tender` and choose `Deny`.
4. Open her rows until `Why not` reads *A deny row matched: the embargo has not lifted*.
5. Press `Verify remedies`: the permission does not suffice. (capture 1; `Evaluate all branches` is not pressed)
6. In `Log`, filter by `yasmine`, with `Deny` still chosen, and open her rows until `Why not` reads *1 requirement away: source:read*.
7. Press `Verify remedies`: with the permission this would allow. (capture 2)

**which-port-was-slow-or-failed**

1. As Hakim, open `/newsroom`, the dock and `Simulator`.
2. Choose the policy `inGoodStanding`, the subject id `hakim` and the resolver attribute `standing:"good"`.
3. Press `Show port faults`, choose `Fail` for AttributeResolver and press `Run`. (capture 3)
4. Choose `Deterministic clock` and `Slow`, then press `Run`: the run finishes (`2000 virtual ms`).
5. As Nadia, open `/edge/divergent`.
6. As Hakim, open `/newsroom` and the dock; in `Log`, filter by `nadia`.
7. Open her rows until `Trace` lists AttributeResolver. (capture 4)
8. Open `Services`: the AttributeResolver card. (capture 5)

**what-did-the-server-render-and-what-did-hydration-change**

1. As Hakim, open `/edge/divergent`, the dock and `Guards`. (capture 6)
2. In `Log`, filter by the evaluation id of the rows marked `differs`. (capture 7)

**replay-this-decision-with-a-different-subject**

1. Open `/newsroom` as Yasmine: she may not read `night-shift`.
2. As Hakim, open `/newsroom` and the dock; in `Log`, filter by `night-shift` and choose `Deny`.
3. Open her rows until `Why not` reads *3 branches could have allowed*.
4. Press `Replay in simulator`. (capture 8)
5. Add the role `Editor` and press `Run`: ALLOW. (capture 9)

## Deviations from the plan

1. The development count test asserts an even `seeded` of at least 2, not exactly 2, because of the runs that read 4.
2. A word is matched only against text no ellipsis cuts off. This is stricter than the plan and drops `hakim` from `pair-differs`.
3. `allowed-as-editor` lists no `DENY` word: it is only screen-reader text there.
4. The capture viewport is 3000px tall: the narrow Simulator's result sits below 2000px.
5. The write run refuses a crop holding `+-` (see `deferred-items.md`).

## Checks

| What | Result |
|------|--------|
| RED: one row, no walk | fails, `no walk or no baseURL for why-was-this-denied` |
| A manifest word changed to one the dock does not show | the walk fails on the crop's text |
| `07-walk-1`, `07-walk-all` (6 passed) | exit 0 |
| New specs, four times from fresh servers | 6 passed each time, no flake |
| Whole example browser suite | 56 passed |
| vitest: website (with the image test), example | 408 and 84 passed |
| Words against their sources | 9 rows, 66 words |
| example and website typecheck, house style, oxlint, gate 11 | clean |

No existing test expectation changed. No stubs.

## For later plans

- Plan 08: eight rows have no images yet, so their `commit` and `date` are absent. Look at every file: `port-call` narrow wraps
  `standing` mid-word at 360px (the narrowest width that shows the table whole), and `port-wired` narrow lists more recent calls than
  wide, because the narrow pass runs second on the same server.
- Plan 09: the port story's step 7 finds a table only on Nadia's first server decision since the server started; later ones are
  answered from the cache and say so in one sentence. The walk opens her rows in order until one lists the port.

## Self-Check: PASSED

The seven created files exist, and `74aa19781`, `5eed5bd8f` and `324ce0d3a` are ancestors of HEAD.
