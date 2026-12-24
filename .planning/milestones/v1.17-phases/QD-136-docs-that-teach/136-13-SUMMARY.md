---
phase: QD-136-docs-that-teach
plan: 13
subsystem: website
status: complete
tags: [llms-txt, starlight-llms-txt, step-35, step-36, unpublished-install]
requires: [136-12]
provides:
  - "`starlight-llms-txt` 0.12.0 (exact pin): `/llms.txt`, `/llms-full.txt`, `/llms-small.txt` in the build, no new build warning"
  - "`apps/website/src/data/llms-details.js`: `llmsDetails`, `renderLlmsDetails`, `readDocsPages` (release state and the page list, derived)"
  - "`scripts/lib/llms-txt.mjs`: `checkLlmsTxt`, `LLMS_TXT_SELF_CHECK` (17 cases), `unfencedLines`; `[llms-txt]` in step 35"
  - "`checkLlmsText`, `LLMS_TEXT_SELF_CHECK` (16 cases) in `scripts/lib/website-claims.mjs`; `[llms-chrome]` plus the fact, `[unpublished-install]` and `[spec-id-in-prose]` families over the three files in step 36"
affects: [136-14, 136-15]
key-files:
  created:
    - apps/website/src/data/llms-details.js
    - apps/website/test/llms-details.test.ts
    - scripts/lib/llms-txt.mjs
  modified:
    - apps/website/package.json
    - pnpm-lock.yaml
    - apps/website/astro.config.mjs
    - scripts/check-website-links.mjs
    - scripts/check-website-claims.mjs
    - scripts/lib/website-claims.mjs
decisions:
  - "The banner line is written in `llms.txt` as Markdown (`<code>` to backticks, `<a href>` to a link): the file is text, and `[llms-chrome]` reads the Markdown form"
  - "The new planted cases are their own table, `LLMS_TEXT_SELF_CHECK`, not rows of `CLAIMS_SELF_CHECK`: `checkClaims` takes a page map and the llms files are plain text, so the two tables have two input shapes (`CLAIMS_SELF_CHECK` is unchanged at 76 cases; 16 cases are new)"
  - "`checkClaims`'s fact loop and `checkUnpublishedInstall`'s sentence loop are now helpers (`factLiterals`, `unpublishedIn`) that the llms check shares; their behaviour and planted cases are unchanged"
  - "An inline code span is blanked for the raw-tag rule (`Use <Tabs> for it`), but not for the spec-id rule, as on a page"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 52f8f8fdd
  plan_head_after: dc434bb01d6512b38750ff6f54176ae21ffa6f2c
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 52f8f8fdd
plan_head_after: dc434bb01d6512b38750ff6f54176ae21ffa6f2c
completed: 2026-12-19
---

# Phase 136 Plan 13: llms.txt from the docs Summary

Three llms files are built from the docs with the release state in `llms.txt`, and steps 35 and 36 hold them to the built pages and the facts.

## Re-audit (Task 1)

`npm view starlight-llms-txt@0.12.0 maintainers repository.url time.modified scripts peerDependencies dependencies --json` on the day of install: maintainer `delucis`, repository `github.com/delucis/starlight-llms-txt`, modified `2026-09-15T11:35:43Z`, no `scripts` field (no install script), peers `astro ^7.0.0` and `@astrojs/starlight >=0.41.0`. `time` shows 0.12.0 at `2026-09-15T11:35:42Z`, the newest of 0.7.0 to 0.12.0. Every column of the planning audit table held.

Install: `pnpm --filter @qadi/website add --save-exact starlight-llms-txt@0.12.0` wrote `"starlight-llms-txt": "0.12.0"`. `pnpm why` for `astro`, `@astrojs/starlight` and `@astrojs/mdx` each shows one version (7.3.5, 0.42.10, 8.1.3), and the lockfile has one entry for each. `pnpm install --frozen-lockfile < /dev/null` exits 0.

## The three files

| File | Bytes |
|------|-------|
| `llms.txt` | 4269 |
| `llms-full.txt` | 784766 |
| `llms-small.txt` | 739258 |

`llms-full.txt` starts with the 404 page (`# Page not found`): the plugin includes every docs-collection entry, and `docs/404.md` is one. It lists it in no page list, because `llms.txt`'s list reads `docs/docs/` only. The 404 text is harmless to an agent, and the plugin has no exclusion for `llms-full.txt`, so it stays.

`llms.txt` has 55 `- [` lines: 53 are the built docs pages (`find dist/docs -name index.html` gives 53), and 2 are the plugin's own links to its two sets. The plan's acceptance wording ("equals the number of built docs pages") is read as the docs-page items, which `[llms-txt]` counts by URL.

Head of `llms.txt`:

```
# Qadi

> Effect-native authorization for TypeScript.

These docs track `main`. The last npm release is `0.12.0`; [`178` pending changes](https://github.com/leaderiop/qadi/tree/main/.changeset) will ship in the next release.

Not on npm yet: `@qadi/cli`, `@qadi/devtools-ui`, `@qadi/effect-ui`; their pages describe `main`.

The documentation pages:

- [Quickstart](https://qadi.dev/docs/)
- [Actions & History](https://qadi.dev/docs/concepts/actions-history/)
```

Build log: 2 `[WARN]` lines, both Expressive Code's "language rego could not be found" in the OPA page. The baseline build (plugin commented out) prints the same 2, so the plugin adds none, and step 30 lists them. The plan's `! grep -i warn` therefore cannot pass on this repository, with or without the plugin.

## Step 35 and step 36

`[llms-txt]` (step 35, `node scripts/check-website-links.mjs`): 17 planted cases first, then `llms.txt` lists each of 53 built docs pages once, and `llms-full.txt` has no raw `<PackageInstall`, `<Excerpt`, `<Tabs`, `<TabItem`, `<ReleaseStatus` or `<Code ` outside a fence or an inline code span.

`[llms-chrome]` and the carried families (step 36, `node scripts/check-website-claims.mjs`): 16 planted cases first, then the three files state 2 fact literals that agree, offer no command for an unpublished package, name no spec id in prose (fenced code skipped), and `llms.txt` carries the docs-track-main line (with the facts' version) exactly while changes are pending and the unpublished-packages line with exactly the unreleased names. `llms-full.txt` holds no design-records list, so no id was exempted.

### Planting proof

- Step 35: a real `llms.txt` with the FAQ line written twice gives `[llms-txt] llms.txt: /docs/guides/faq/ is listed 2 times`; the unplanted files give no problem.
- Step 36: a real `llms.txt` with the banner paragraph removed and `llms-full.txt` ending with "Run pnpm add @qadi/cli now." gives `[llms-chrome] /llms.txt: the docs-track-main line is missing (178 pending)` and `[unpublished-install] /llms-full.txt: "pnpm add @qadi/cli now." names @qadi/cli, which is not on npm yet`; the unplanted files give none.

Nothing planted was written to the repository.

## Deviations from Plan

**1. [Rule 1 - Bug] `// @ts-check` rejected the first `llms-details.js`.** `astro check` (the first part of step 30) reported four implicit-any parameters; the helpers now carry JSDoc types. Found by running step 30 once; fixed before the first commit.

**2. [Out of scope, logged] Step 30's e2e has one failing case with and without the plugin.** `e2e/header.spec.ts:429`, "SUX-05: the menu's current header row has no sidebar bar or fill, and its words start where the sidebar's do", fails in Chromium, Firefox and WebKit: the sidebar's first `ul a` starts at 41 px and the header rows at 24 px. The same case fails on a build with the plugin commented out, so it is not caused by this plan. Step 30 was green at plan 01, so the break came in with one of plans 02 to 12. 895 e2e cases pass, 386 website unit tests pass, and `astro check` is clean. Recorded in `deferred-items.md` in this directory. The step-30 log is `/private/tmp/claude-502/qadi-v117-kit/136/13-step30.log`.

## Known Stubs

None.

## Threat Flags

None. `starlight-llms-txt` runs at build only, and the three files are static text served from `dist/`.

## Self-Check: PASSED

- `apps/website/src/data/llms-details.js`, `apps/website/test/llms-details.test.ts` and `scripts/lib/llms-txt.mjs` exist.
- Commits 24cfe3228, 2c5b309fc and dc434bb01 are in HEAD's history.
- Gate 11 (`node scripts/check-dod-table.mjs`): 36 steps match, 380 references resolve.
