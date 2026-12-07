---
phase: "135"
slug: "site-ux"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-07"
---

# Phase 135 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time,
> in the `<threat_model>` blocks of 135-01..13-PLAN.md: T-135-01..T-135-20, plus each plan's T-135-SC, combined here into
> one row. On 2026-12-07 the gsd-security-auditor checked each mitigation against the code, the built `dist/` and the gates,
> at ASVS L1 with a boundary check on the high rows, blocking on `high`. This came after the code review converged clean
> (iteration 5). It follows CONTEXT D-01a (release-age rule) and D-15a (the playground's CSP gains nothing).
> The auditor has no write tool; the orchestrator saved its report here verbatim.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| reader's browser → third-party host | Brand faces come from the site's own origin through the Fonts API's local provider. No page asks another host for anything. | none (before: every visit was disclosed to Google's font hosts) |
| playground page → hostile input | A `<meta>` CSP, the second element of the head. `script-src 'self'` with no inline, eval or wasm source. The header's Search is a link, not the dialog. | visitor policy JSON |
| npm registry → build | 7 exact pins and 4 transitives, each published at least 14 days before install, with no install hooks. `canvaskit-wasm` WebAssembly runs at build only. | package tarballs |
| page title → share card | First-party titles are rendered to static PNGs at build. Output is static (no adapter), so no endpoint takes runtime input. | public page titles |
| reader's query → Pagefind index | The index is static and queried client-side. It holds 47 public pages. | none server-side |
| built HTML / build log → gates | The claims, links and build-warning families each self-check planted cases before their stated skip. Step 26 exits with the child's status first. | `dist/` text, build output |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-135-01 | Info disclosure | third-party font requests | medium | mitigate | closed | Local provider over `@fontsource` files (`astro.config.mjs:21-60`). The built site has 8 `@font-face` sources, all `/_astro/fonts/…`. No built file names googleapis, gstatic or a CDN host. The `ownOrigin` auto fixture (`e2e/fixtures.ts:38-46,104-112`) runs on every spec, because all specs import `test` from `fixtures.ts`. The cold-start spec records its own context. `font-sources.test.ts:14,38-40` passes. Fixture limits are recorded in AR-135-02. |
| T-135-02 | EoP | playground CSP edited for fonts | high | mitigate | closed | Diff from `ca174c22c`: the `script-src-attr` hash and both Google hosts are removed, and only `font-src 'self'` is added (`playground.astro:26-37`). The built meta equals `SHIPPED_CSP` (`csp.spec.ts:55-66,80`). No `'unsafe-eval'` or `'wasm-unsafe-eval'` in the literal (`:84-88`) or the built meta. No-violation tests at `:33-48` and `:71-81`. |
| T-135-03 | Tampering | `[arabic-wordmark]` weakened | medium | mitigate | closed | 13 planted cases run at `check-website-claims.mjs:260-267`, before the stated skip at `:336-340`. An all-control table reports "no planted case" (`website-head.mjs:163-170`). Empty input is planted. Gate run: exit 0, 51 pages. |
| T-135-04 | Tampering | trial file committed | low | mitigate | closed | `git diff --name-status ca174c22c HEAD` lists no trial file. The tree holds only the two `.planning/` entries. |
| T-135-05 | EoP | CSP meta after a resource | high | mitigate | closed | `SitePage.astro:46-48` writes the charset, then the `head` slot, then `HeadMeta`. `playground.astro:1263` puts the meta in that slot. In the built head the CSP sits at offset 88; the first `<link>` is at 573, `<style>` at 1682 and `<script>` at 8684. There is exactly one CSP meta. Pinned by `csp.spec.ts:97-107` and `:90-95`. |
| T-135-06 | DoS | styles or skip link lost in the move | low | mitigate | closed | `header.spec.ts:38-65` checks the skip link reaches `main`. The review-fix verification passed all four Playwright projects (808 passed, 0 failed). |
| T-135-07 | Tampering | blog Markdown in the shell | low | accept | closed | AR-135-01. Premise checked: `blog/[...slug].astro` renders first-party `src/content/blog/introducing-qadi.md` at build, and production drops drafts (`:10`). The blog pages have no `set:html`. The output is static. |
| T-135-08 | Tampering | `[site-header]` weakened | medium | mitigate | closed | 18 planted cases at `check-website-claims.mjs:269-276`, before the skip. An all-control table reports "no planted case" (`website-head.mjs:339-342`). A page without `data-site-nav` fails ("N header lists, expected exactly one"). Gate run: 51 pages. |
| T-135-09 | EoP | Search's inline script or Pagefind WASM on the playground | high | mitigate | closed | `site-pages.js:28` sets `search: "link"`. `HeaderSearch.astro:32-44` then renders `<a href="/docs/#search">`; the `is:inline` guard lives only in the dialog branch (`:45-76`). The built playground has 4 `<script type="module" src>` tags, 0 inline scripts, 0 `site-search`, 0 `searchActed`, no `on*=` handlers, and no WebAssembly or eval in its chunks. `[site-header]` refuses a playground dialog (`website-head.mjs:241-247`, planted `:313-328`). `csp.spec.ts:90-95` pins the no-inline rule. The other 50 pages carry the guard, and none has a CSP: the only CSP meta in `dist/` is the playground's. |
| T-135-10 | Info disclosure | Pagefind indexing scope | low | mitigate | closed | `data-pagefind-body` comes from `pageFacts(path).indexed` (`SitePage.astro:41,57,64`). `pagefind-entry.json` reads `page_count: 47`: 41 docs plus features, models, packages, compare, compliance and the one post. The landing, blog index, playground and 404 are unindexed. Pinned by `site-nav.test.ts:69-75` and `header.spec.ts:939-950`. Every indexed page is public. |
| T-135-11 | EoP | inline no-script style under the CSP | low | mitigate | closed | `HeadMeta.astro:76-105` is a `<noscript><style is:inline>`, with no script. It renders after the CSP meta, and `style-src 'unsafe-inline'` already allowed it. The built playground has 0 inline scripts. |
| T-135-12 | Repudiation | overlap check that cannot fail | low | mitigate | closed | `rail.spec.ts:194-206` plants an always-on label and requires at least one overlap. `rail.spec.ts` is in `CROSS_ENGINE` (`playwright.config.ts:19,40-41`). |
| T-135-13 | Tampering | owner-decided ceilings | medium | mitigate | closed | `ceilingOf` (`landing-budget.js:60`) and the stubbed record (`:62-63`, 7,420 / 12,791) are unchanged since `ca174c22c`; only the `selfHosted` record was added. The gate prints ceilings 7650 / 13200. `landing-budget.test.ts` passes. |
| T-135-14 | Tampering | `[head-asset]` weakened | medium | mitigate | closed | 12 planted cases at `check-website-links.mjs:51-58`, before the skip at `:75-78`. An all-control table reports "no planted case" (`website-links.mjs:420-422`). A missing icon link fails (`:266-267`). A file is read only after `files.has(path)`. Gate run: 204 references. |
| T-135-15 | Info disclosure | renderer's default remote font | medium | mitigate | closed | `fonts: FONTS` (three local woff2 paths) is always passed (`og/[...route].ts:48-52,69`). The renderer fetches only `^https?://` entries (`astro-og-canvas/dist/assetLoaders.js:80-81`). CanvasKit's wasm resolves locally (`:17`). Neither endpoint contains `http`. |
| T-135-16 | Tampering | `[og-meta]` weakened | medium | mitigate | closed | 14 planted cases at `check-website-claims.mjs:278-285`, before the skip. An all-control table reports "no planted case" (`website-head.mjs:493-499`). Gate run: 51 pages. |
| T-135-17 | Repudiation | non-zero app check hidden by the capture | high | mitigate | closed | `check-website-build.mjs:171-176` exits with the child's status before reading any warning; a signal or a spawn error gives 1. Output is teed to the parent's streams as it arrives (`:164-170`). The child is `spawn("pnpm", [constant argv])` with no `shell` option (`:157`), so there is no shell injection. |
| T-135-18 | Tampering | `[build-warning]` weakened | medium | mitigate | closed | Exact lines with reasons (`website-build-warnings.mjs:33-40`), checked both ways (`:49-60`). The verbatim mid-line 404 text is planted (`:66,77`), as are tagless cases (`:79-80`). "No planted case", "no planted control" and entries without a reason are refused (`:87-99`). This runs at `check-website-build.mjs:44-46`, before any skip; `--explain` passed 10 cases. |
| T-135-19 | Repudiation | DoD claims a check `pnpm check` does not run | medium | mitigate | closed | `node scripts/check-dod-table.mjs`: 31 steps match `pnpm check`, and 239 references resolve. |
| T-135-20 | Tampering | v1.16-owned file or `packages/*` changed | high | mitigate | closed | `git diff --name-only fb690ee12 HEAD --` over AGENTS.md, CONTRIBUTING.md, `check-house-style.mjs`, `check-package-install.mjs`, the four v1.16 docs pages, `packages` and `.changeset` prints nothing. The `astro.config.mjs` hunks stop at `sidebar: [`. |
| T-135-SC | Tampering | npm installs | high | mitigate (01, 10, 11) / accept (02–09, 12, 13) | closed | `apps/website/package.json` has 7 exact pins. Lockfile diff since `ca174c22c`: +84 lines, 0 removed. That is 7 importer entries, the six new packages (four fontsource, astro-og-canvas, canvaskit-wasm), and four transitives: `@webgpu/types` 0.1.21, `deterministic-object-hash` 2.0.2, `base-64` 1.0.0 and `entities` 9.0.0. sharp 0.35.5 was already resolved through Astro. Registry publish dates: the four fontsource packages 2026-07-19, canvaskit-wasm 2026-08-18, sharp 2026-09-27, entities 2026-10-29, astro-og-canvas 2026-11-02, the rest 2020–2023. All fall before the 2026-11-23 cutoff. Registry `dist.integrity` equals the lockfile for all 11. No installed manifest has `preinstall`, `install`, `postinstall` or `binding.gyp`, and `onlyBuiltDependencies` names none of them. `effect` resolves to 4.2.0 at the root and in apps/website, and there is no `effect@4.2.1` entry. The canvaskit-wasm approval was committed at 1c36234a2 (16:18), before the install at 17514ada9 (16:27). Only 135-01, 135-10 and 135-11 touch the lockfile, so the other plans' accept rows hold. |

*Status: open · closed*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-135-01 | T-135-07 | Blog posts are first-party Markdown in the repository, rendered by Astro's pipeline at build. No visitor input reaches them, and the site is static. | plan 135-04 threat model (orchestrator, decided autonomously) | 2026-12-07 |
| AR-135-02 | T-135-01 | The own-origin fixture is a floor (IN-01, fixed in part). It sees HTTP(S) only: no WebSocket, preconnect or dns-prefetch, and no request issued after a test's last action. A `networkidle` teardown was rejected for its cost and the playground's long-lived worker. The source guard and the built-site scan cover fonts independently. | orchestrator (review disposition, decided autonomously) | 2026-12-07 |
| AR-135-03 | T-135-SC | `canvaskit-wasm` 0.42.0 has no `repository` field and two maintainers outside Google. The registry evidence was a Google publish proxy, a signed tarball and no install scripts. It runs only at build. | owner (AskUserQuestion, 135-10-SUMMARY) | 2026-12-07 |

No row depends on the inherited AR-132-01, AR-132-02, AR-133-01, AR-134-01 or AR-134-02 for its closure. The playground's CSP only got tighter (D-15a): third-party hosts and the handler hash removed, `font-src 'self'` added.

---

## Observations (informational, no threat ID, non-blocking)

- **One spec runs outside the own-origin fixture.** The classic-scrollbar spec (`e2e/header.spec.ts:237-262`) launches its own Chromium, so `ownOrigin` does not record it. It visits `/features/` and `/docs/`, which recorded specs also visit, and the built site holds no third-party reference.
- **`#search` reload path: no loop and no open redirect.**
  - `probe` reloads only when all three hold: an error line from an earlier failed probe is shown, the dialog is still open, and the index now answers (`HeaderSearch.astro:106-112`). A reloaded document has no error line, so it cannot reload again without another failure followed by a reader-opened success.
  - The URL is the current `pathname + search + #search`, and `location.reload()` reloads the current document. Nothing navigates to a computed or external URL.
  - On a `//host/…` pathname, `replaceState` resolves the URL cross-origin. The browser then throws a SecurityError and does not navigate, so only the fragment drop fails.
- **The `effect` catalog keeps moving on installs.** It is `latest`, and three `pnpm add` runs re-resolved it to 4.2.1. Each time the lockfile was hand-trimmed back to 4.2.0. The next unfrozen install will move it again; that bump belongs to the catalog's owner.
- **The 47 is not a standing assertion.** The Pagefind count of 47 was read at plan time. What keeps the scope pinned is the registry pins (`site-nav.test.ts`) and the per-page `data-pagefind-body` spec.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-07 | 21 rows (20 ids + T-135-SC) | 21 | 0 | gsd-security-auditor. Claims gate exit 0, with every family's self-check (arabic-wordmark 13, site-header 18, og-meta 14). Links gate exit 0 (head-asset 12 cases, 204 references, 4,046 links). Build gate `--explain` self-check 10 cases. `check-dod-table.mjs` exit 0. Vitest 4 files, 42 tests. npm registry dates and integrity for 11 packages. Scans of the built site: playground head order, inline scripts, CSP metas, third-party hosts, the Pagefind entry. No Playwright run; ports 4321 and 4329 untouched. |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-07 (decided autonomously under /gsd-autonomous)
