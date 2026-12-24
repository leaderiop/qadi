---
phase: QD-136-docs-that-teach
plan: 02
subsystem: website
status: complete
tags: [gate-14, pack-sandbox, refactor, node-floor]
requires: [136-01]
provides:
  - gate 14 (`node scripts/check-package-install.mjs`) builds, packs, extracts and links through `packSandbox`, into `.package-sandbox/`
  - "`installed` entries `{ name, target, dir, source, packed }` and a returned `link(dependency, packageDir)`"
  - "`publicPackagesOf` exported and used by gate 14's own discovery"
  - step 29 (`node scripts/check-website-doc-examples.mjs`) without the dead `packed.reused` branch
affects: [136-03, 136-13, 136-15]
key-files:
  modified:
    - scripts/lib/pack-sandbox.mjs
    - scripts/check-package-install.mjs
    - scripts/check-website-doc-examples.mjs
    - .gitignore
decisions:
  - "The library returns `link` beside `installed`, because gate 14 links `happy-dom` out of the island's own devDependencies after packing; it returns the problem and the gate `fail`s it"
  - "Pack and tar children run with `stdio: [ignore, pipe, inherit]`, gate 14's streams, for both gates"
metrics:
  tasks: 2
  commits: 2
  plan_head_before: 927a8685f6ff100e800d8df9877293788f916d10
  plan_head_after: 27ad1d3fef79ffed7a9ed7b8bc948000ad8b3a47
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 927a8685f6ff100e800d8df9877293788f916d10
plan_head_after: 27ad1d3fef79ffed7a9ed7b8bc948000ad8b3a47
completed: 2026-12-19
---

# Phase 136 Plan 02: Gate 14 on the one pack routine Summary

Gate 14 no longer has a pack, extract or link routine of its own: it calls `packSandbox` from `scripts/lib/pack-sandbox.mjs`, and its output on Node 26.13.0 and on Node 22.12.0 differs from before in the sandbox path only.

## What changed

- **Library.** `publicPackagesOf` is exported; pack and `tar` keep stderr visible; each `installed` entry carries the workspace manifest (`source`) and the extracted `package.json` read once (`packed`); `link(dependency, packageDir)` reads the root's `node_modules` first, then the package's own, and `@types/react` links with no package directory. The header no longer calls itself a temporary copy.
- **Gate 14.** Discovery is `publicPackagesOf(ROOT)` (its "looking in the wrong place" exit kept); after Check 0, `packSandbox({ root: ROOT, sandbox })` with `SANDBOX = .package-sandbox`. A build failure still prints its cause and `package-install: pnpm build FAILED, so there is no artifact to check.` and exits 1; every other returned problem is a `fail(...)`. Checks 1, 2 and 3b read `packed`, Check 3 keeps `isBinOnly(source)`. The peer-range probe onward, the `module.register` probes, `nodeFloorOf`, `binSkipReason` and check 3l are untouched.
- **Step 29.** The `packed.reused` conditional is one message; the header names the routine as gate 14's too. No cache.
- `.gitignore`: `.package-check/` became `.package-sandbox/`; `git grep package-check -- ':!.planning'` prints nothing.

## Proof (D-39)

Every run with stdin closed, logs in `/private/tmp/claude-502/qadi-v117-kit/136/`.

| Run | Node | Exit | Logs |
|-----|------|------|------|
| before 1 | 26.13.0 | 0 | `gate14-before-node26.out`/`.err` |
| before 2 | 26.13.0 | 0 | `gate14-before2-node26.out`/`.err` |
| before | 22.12.0 (pnpm 10.17.1) | 0 | `gate14-before-node22.12.out`/`.err` |
| after (first, aborted by `ReferenceError: link is not defined`, see Deviations) | 26.13.0 | 1 | overwritten |
| after | 26.13.0 | 0 | `gate14-after-node26.out`/`.err` |
| after | 22.12.0 | 0 | `gate14-after-node22.12.out`/`.err` |

- Run-to-run: the two before runs on Node 26 are byte-identical on both streams, so no line is noise.
- `sed 's#\.package-check#.package-sandbox#g'` over the before pair, then `diff` against the after pair: empty on stdout and stderr, on Node 26.13.0 and on Node 22.12.0.
- On 22.12.0 the bin checks report their skips unchanged before and after: `redis hook self-check: skipped, no packed bin is run on this Node (reasons below)` and `bin qadi: runs skipped, Node 22.12.0 is below the >=22.19.0 floor of @qadi/cli`; the island check, 3e, 3h, 3i, 3j, 3k and 3m lines all print and match. The `module.register` loader probes run there.
- `runPackSandboxSelfCheck()` returns `[]` (T-136-04), and step 29 whole exits 0: its pack (12 packages), the src-only planted case (TS2724) and the compile of 176 blocks.

## Deviations from Plan

**1. [Rule 3 - Blocking] The library also returns `link`.** The plan removes gate 14's `link`, but the island probe's `link("happy-dom", <devtools-ui dir>)` (L942, not named by the plan) needs it after packing. `packSandbox` returns `link(dependency, packageDir)`, which gives back its problem or `undefined`; the gate `fail`s it, with the same message as before. The early-return paths (refusal, build failure) carry no `link`, and gate 14 exits before it is read.

**2. [Plan wording] Step 29's header said "ten public packages".** Stale (12), and plan 01 removed such counts elsewhere; the header says "the public packages".

## Notes for the next plans

- Pack and `tar` stderr now reaches step 29's log too: its output carries the Vite "chunks larger than 500 kB" warning blocks that the CLI island build prints (the same ones gate 14 has always had). They are not `[build-warning]` lines of step 30, which reads the site build.
- If every pack fails, gate 14's "pnpm build FAILED" line follows the real causes (it keys on nothing installed); the causes print first.
- Gate 14 on the website branch still takes ~40s per Node build; a failing run keeps `.package-sandbox/`, an ignored directory.

## Known Stubs

None.

## Threat Flags

None. Gate 14's sandbox goes through `sandboxRefusal` (T-136-04); no endpoint or auth path is added.

## Self-Check: PASSED

Commits d4a83d697 and 27ad1d3fe are on `website`; the four modified files exist; no `.package-check/` or `.package-sandbox/` is left.
