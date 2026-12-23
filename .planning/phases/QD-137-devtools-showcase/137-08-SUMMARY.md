---
phase: QD-137-devtools-showcase
plan: 08
subsystem: website
status: complete
tags: [devtools, captures, showcase]
requires: [137-07]
provides:
  - eighteen dark captures, a wide and a narrow one per manifest row, from one run at one commit
  - an image test that wants both files of every row and one commit and date
affects: [137-09, 137-11]
key-files:
  created:
    - apps/website/src/assets/devtools/*.png (16 new, 2 retaken)
  modified:
    - apps/website/src/assets/devtools/captures.json
    - apps/website/test/captures.test.ts
decisions:
  - "The capture code and every alt text stayed as plan 07 left them: no image breaks S3"
  - "port-call narrow stays at a 360px panel: any wider crop draws text under 9px at a 320px viewport"
metrics:
  tasks: 2
  commits: 5
  completed: 2026-12-23
actuals:
  tokens: 2000
  tasks: 2
  commits: 5
commits: 5
plan_head_before: 7f720145f20903b01d93284ac2167a0a3180991d
plan_head_after: a1d079a0da84a47164462cc608f77d46d91a3437
---

# Phase 137 Plan 08: The eighteen captures Summary

Eighteen dark captures taken in one run of the showcase walk, each measured and looked at at full size.

## The run

- **Commit:** `ebebfe62d52e1df6d095ec08448647abecc54f2a`, **date:** 2026-12-23, in all nine rows.
- **Second run.** The first, at `7f720145f`, showed `'night-shift' could not be established` running into core's reason. The orchestrator
  bracketed the dock's mark (`ebebfe62d`), and all eighteen were retaken. Seven files changed pixels and were looked at again:
  `allowed-as-editor` (both, the brackets), `pair-differs-wide`, `port-call` (both) and `port-wired` (both), the last five for new
  milliseconds, id and served reads. The other eleven are byte for byte the same.
- **Command** (each row's `command`):
  `pnpm build && pnpm --filter @qadi/example-nextjs build && QADI_CAPTURES=write pnpm --filter @qadi/example-nextjs exec playwright test --project development e2e/dev/showcase.spec.ts`
- Run here through `.scratch/v117-kit/137/07-run.sh showcase --project development` (ports 3299 and 3298, the config deleted by its trap).

## The images

Contrast is the lowest of a dock text colour on the ground around it, read from pixels (`08-measure.mjs`); wide files only.

| File | Pixels | Lossless WebP bytes | Lowest contrast | Looked at |
|------|--------|---------------------|-----------------|-----------|
| `denied-by-a-rule-wide.png` | 1398x944 | 37,944 | 5.34 | Why not: blocked by the embargo row, publish never asked, both remedies `does not suffice: still Deny` |
| `denied-by-a-rule-narrow.png` | 694x1192 | 39,148 | - | same words, wrapped; `Test` tab off the right edge behind the strip fade |
| `remedy-verified-wide.png` | 1398x586 | 23,294 | 5.34 | Why not: one branch, `denied: source:read`, both remedies `verified: this would allow` |
| `remedy-verified-narrow.png` | 694x728 | 24,890 | - | same words, wrapped |
| `port-fails-wide.png` | 1398x282 | 12,224 | 5.87 | result card: ERROR, AttributeResolver fails, not a denial |
| `port-fails-narrow.png` | 694x368 | 12,784 | - | same words, wrapped |
| `port-call-wide.png` | 1398x510 | 21,426 | 5.34 | Trace waterfall: `evaluate` decided, AttributeResolver answered |
| `port-call-narrow.png` | 694x618 | 21,768 | - | table whole, no bars; `standing` breaks as `standin` / `g` |
| `port-wired-wide.png` | 1398x298 | 14,914 | 5.34 | AttributeResolver card: wrappers, `1 call`, four recent calls, three `served` |
| `port-wired-narrow.png` | 694x582 | 14,916 | - | five `served` calls and `and 1 earlier`; the evaluator's own call is behind it |
| `hydration-counts-wide.png` | 1398x146 | 9,698 | 5.87 | disagreement, nothing dropped, process-wide totals |
| `hydration-counts-narrow.png` | 694x212 | 9,606 | - | same sentences, wrapped |
| `pair-differs-wide.png` | 1398x200 | 9,896 | 4.57 | Server ALLOW and Client DENY, both `differs`; short id shown |
| `pair-differs-narrow.png` | 750x200 | 7,004 | - | no ID column; `SU…`, `AC…`, `RES…`, `ha…` cut by the dock |
| `yours-to-supply-wide.png` | 1398x472 | 27,176 | 5.87 | the card of seven fields a record does not carry |
| `yours-to-supply-narrow.png` | 694x736 | 24,676 | - | same card, wrapped |
| `allowed-as-editor-wide.png` | 1398x520 | 29,544 | 5.55 | ALLOW tree: two rows crossed, `you edit here` and `Editor` ticked |
| `allowed-as-editor-narrow.png` | 694x860 | 28,930 | - | same tree, wrapped |

**Weight:** wide set 186,116 bytes, narrow set 183,722, of 240,000 each. Largest file 39,148 of 45,000.

**Against S3, all 18:** no focus ring, hover, pointer, Next.js overlay, resize bar, disabled control, path, address, phone number, token or
full id. The one id is the Log's shortened one, in the wide crop of `pair-differs`.

## Final alt text

Unchanged from plan 07; each matches both of its crops.

| Row | Alt |
|-----|-----|
| `denied-by-a-rule` | The Why not view of one denial. Blocked by: A deny row matched: the embargo has not lifted. Not fully measured: the permission article:publish was never asked. Remedies: with permission article:publish does not suffice: still Deny. |
| `remedy-verified` | The Why not view of another denial. 1 branch could have allowed; it is 1 requirement away. Denied: source:read. Remedies: with permission source:read, verified: this would allow. |
| `port-fails` | The result card, marked ERROR. Under faults: AttributeResolver fails. AttributeResolveError. A lookup this evaluation depended on failed, so nothing was decided. This is not a denial. |
| `port-call` | The Trace view, drawn as a Waterfall with the columns step, starts, takes and outcome. The evaluate row reads decided. The AttributeResolver row, for the attribute standing, reads answered. |
| `port-wired` | The AttributeResolver card: newsroom directory (timing out) (retrying) (bounded 8), then recent calls, each asking for standing and answered with a value. |
| `hydration-counts` | The hydration notes: 1 of 1 re-checked question disagreed with the server. Nothing was dropped. Process-wide totals, not this page's. |
| `pair-differs` | Two rows of the decision log for one decision. Server, ALLOW, differs. Client, DENY, differs. |
| `yours-to-supply` | A card headed seeded from a logged row, these are yours to supply. It lists roles, permissions, subject attributes, resolver attributes, relationships, history and signatures. Roles reads: a record names the subject by id and carries nothing else about them. |
| `allowed-as-editor` | The result card, marked ALLOW. Under may read this article, it is published and you wrote it are marked with a cross; you edit here and the role Editor are marked with a tick. |

## Checks

| What | Result |
|------|--------|
| RED: the two new image tests | fail with two files and no stamps (`08-red.log`) |
| Image test | 21 passed |
| Manifest words against their named sources | 9 rows, 66 words, 0 missing |
| Plain walk on `a1d079a0d` (`08-walk.log`) | 5 passed, `git status --short` unchanged, config gone, ports free |
| `git diff --stat ebebfe62d..HEAD -- packages examples` | empty |
| website `astro check`, house style, gate 11 (`node scripts/check-dod-table.mjs`) | clean |

No existing test expectation changed: the image test gained two cases.

## Deviations from the plan

None. No capture code changed. The second write run followed the orchestrator's dock fix.

## Seen in the images, not fixed (the dock's own rendering)

- `port-call`: narrow breaks `standing` as `standin` / `g`; wide breaks `0.5 ms` over two lines.
- `pair-differs` narrow: the headers and the subject are cut with ellipses, as the UI-SPEC's 412px panel expects.
- `port-wired`: `1 call` sits above several rows, because the count is the evaluator's and the rows marked `served` were reads made to
  answer another process. The narrow card lists more of them, since its pass runs second on the same server, and in this run `and 1 earlier`
  hides the evaluator's own call. How many reads are listed varies between runs.

## For later plans

- Plan 09: quote no call count. If the prose mentions the card's rows, `served` is not an evaluator call.

## Self-Check: PASSED

The eighteen files exist; `e912a507b`, `a42b4dbde` and `a1d079a0d` are ancestors of HEAD. The five commits from `7f720145f` include the
first summary (`0e9e09225`) and the orchestrator's dock fix (`ebebfe62d`).
