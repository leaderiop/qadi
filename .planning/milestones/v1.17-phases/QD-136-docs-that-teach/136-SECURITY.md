---
phase: "136"
slug: "docs-that-teach"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-23"
---

# Phase 136 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time,
> in the `<threat_model>` blocks of 136-01..15-PLAN.md: T-136-01..T-136-35, plus each plan's T-136-SC, combined here into
> one row. T-136-36..T-136-41 were added by this audit from the three code reviews (136-REVIEW, -2 and -3).
> On 2026-12-23 the gsd-security-auditor checked each mitigation against the code at `958bcb8db`, at ASVS L1 with a boundary
> check on the high rows, blocking on `high`. One threat was open, T-136-41, medium, so it did not block. The orchestrator closed it afterwards; see "Closed after the audit".
> The auditor ran no gate, build, server or browser: a gate result quoted below is 136-VERIFICATION's or its log's, and says so.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| docs page → reader's own code | A reader copies a policy, a handler or an install line and runs it. A wrong example becomes a hole in someone else's application. | policies, handlers, shell commands |
| npm registry → build | One new direct dependency, `starlight-llms-txt` 0.12.0, and its transitives, for the website build only. | package tarballs |
| docs source → step 29's child process | The quickstart's fences are written to a file and run with Node, against packages packed from this repository. | first-party program text |
| gate script → file system | `packSandbox` removes a directory recursively before it packs into it. | a path chosen by the calling script |
| article store → decision log | The resource a decision is made on is recorded, whether the answer is an allow or a deny, and `/__decisions` serves the record. | article attributes, and before the fix article content |
| bearer token → subject | The host turns a credential into a subject, whose id is in each decision record and each denial. | credentials |
| server module → browser bundle | A client component ships what it imports. | source contacts, legal notes |
| built site → agents | `llms.txt`, `llms-full.txt` and `llms-small.txt` are read by tools that act on them. | install state, page text |

---

## Threat Register

"Held by" names what fails if the mitigation is removed. "None" means that nothing does.

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence | Held by |
|-----------|----------|-----------|----------|-------------|--------|----------|---------|
| T-136-01 | Tampering | `nodeLiteral` admitting the CLI's Node floor on any page | medium | mitigate | closed | `scripts/lib/website-claims.mjs:153-159` admits a package's own floor only under `/docs/packages/<dir>/`; floors are keyed by package at `scripts/lib/website-facts.mjs:319`. | Planted cases `website-claims.mjs:594-618`, run at `check-website-claims.mjs:179-185` (step 36) |
| T-136-02 | DoS | step 15's e2e binding 3211/3212 | high | mitigate | closed | Process. `136-01-SUMMARY.md`: a throwaway config on 3299/3298, refused by grep if an old port was left in it, then deleted; nothing listened on the ports before or after. No such file is tracked or left in the tree. | None (one-off) |
| T-136-03 | Repudiation | a red baseline step later blamed on content work | medium | mitigate | closed | `136-01-SUMMARY.md`: 14 steps with command, exit code and duration, before any content change. | None (one-off) |
| T-136-04 | Tampering | `packSandbox`'s `rmSync(recursive)` | high | mitigate | closed | `scripts/lib/pack-sandbox.mjs:41,49-56` admits only a named sandbox directory at the repository root. It is called at `:74-79`, before the build and before `rmSync` at `:95`. Gate 14 passes `.package-sandbox` and fails on a returned problem (`check-package-install.mjs:125,609,615`). | 12 planted cases `pack-sandbox.mjs:163-192`, run in step 29 (`check-website-doc-examples.mjs:234-240`). Gate 14 itself does not run them. |
| T-136-05 | Repudiation | a refactor that silently drops a gate 14 check | high | mitigate | closed | `136-02-SUMMARY.md`: the normalised output before and after is identical on Node 26.13.0 and 22.12.0. This audit counted `fail(` in `check-package-install.mjs`: 119 at the phase base, 119 now. | None for a check dropped later. `learn-requirements.test.ts` holds only that one script packs. |
| T-136-06 | DoS | a hung pack or `tar` child hangs the gate | low | accept | closed | AR-136-01. `CHILD_TIMEOUT_MS = 600_000` (`pack-sandbox.mjs:19`) bounds all three children (`:89,104,119`). | None |
| T-136-07 | Tampering | install command text | high | mitigate | closed | `apps/website/src/data/install-block.js:95-113`: names come from the facts, and third-party peers carry their range in quotes (`website-facts.mjs:142`). | `test/install-block.test.ts:42-81` |
| T-136-08 | Spoofing | a command naming an unreleased package | high | mitigate | closed | `install-block.js:110-114,121` yields no command, and `PackageInstall.astro:33-38` prints the release state instead. | `install-block.test.ts:87-90` |
| T-136-09 | Tampering | `installAs` drifting from the manifests | medium | mitigate | closed | Checked both ways at `install-block.js:58-75`, called at `:93`. | `install-block.test.ts:96-121` |
| T-136-10 | Spoofing | an install or `npx` line naming an unreleased `@qadi/*` package | high | mitigate | closed | `[unpublished-install]`, `website-claims.mjs:717-718,731-766`, over each built page and the llms files. | 27 planted cases `website-claims.mjs:780-808`, run at `check-website-claims.mjs:197-203,456-458` (step 36) |
| T-136-11 | Info disclosure | a `qadi` example carrying a credential on argv | medium | mitigate | closed | `credential-on-argv` reads every `.md` and `.mdx` under `apps/website/src/content/docs/` and each package and example README (`check-house-style.mjs:6704-6719`), with header names from the CLI's own source. It does not read the root `README.md`; a grep found no `qadi` command with a header there. | 16 planted cases and controls in the same rule (step 4, `node scripts/check-house-style.mjs`) |
| T-136-12 | Tampering | an overview page losing its derived block | low | mitigate | closed | `scripts/lib/package-page-opening.mjs:35-86`; gate `check-website-doc-examples.mjs:156-170`. | Planted cases `package-page-opening.mjs:95-116` (step 29) |
| T-136-13 | Tampering | quickstart program text executed by step 29 | medium | mitigate | closed | The only source is `docs/index.mdx` (`check-website-doc-examples.mjs:344-351`). `scripts/lib/quickstart-run.mjs:36-37` restricts tab and file names, `:25` sets a 60 s limit, and `:118-124` passes only `PATH`, with stdin ignored. | None for the environment or the time limit. The 11 planted cases are about output. |
| T-136-14 | Repudiation | a quickstart that compiles but prints something else | high | mitigate | closed | `quickstart-run.mjs:125-142` compares both tabs' output with the page. `.github/workflows/check.yml:59` runs `pnpm check` on Node 22.12.0 and 26. | 11 planted cases `quickstart-run.mjs:160-228` (step 29) |
| T-136-15 | Spoofing | a page command that fails against what npm serves | medium | mitigate | closed | `136-05-SUMMARY.md`: the page's own commands and programs run from npm at 0.12.0, both tabs, two Node versions, exit 0, output equal to the page. | None (one-off, so it says nothing about a later release) |
| T-136-16 | Info disclosure | `Excerpt.astro` reading a path outside the workspace | low | mitigate | closed | `apps/website/src/components/Excerpt.astro:19-23` throws. The gate is stricter: `scripts/lib/excerpt-regions.mjs:63-64` refuses a file outside `examples/`. | Planted case `excerpt-regions.mjs:111` for the gate. None for the component's own throw. |
| T-136-17 | Tampering | an excerpt drifting from the code it shows | medium | mitigate | closed | The text is read from the file at build (`Excerpt.astro:39-51`); regions are checked at `excerpt-regions.mjs:44-77`. | `test/code-regions.test.ts`; 11 planted cases `excerpt-regions.mjs:106-118` (step 29) |
| T-136-18 | EoP | a guide teaching an outage handled as a deny or an allow | high | mitigate | closed | `guides/error-handling.md:7-9,20-35` catches `AccessDenied` alone, and `:62-63,80-85` say an outage is a failure; `packages/http.mdx:197,245` agree. | None for the prose. Step 29 only compiles the fences. |
| T-136-19 | Tampering | documented HTTP statuses drifting from `HTTP_STATUS_BY_CLASS` | medium | mitigate | closed | Literal types at `guides/error-handling.md:102-108` and `packages/http.mdx:233-237`, against `packages/http/src/QadiHttpError.ts:122-126`. `136-07-SUMMARY.md`: a changed status failed step 29 with TS2322. | Step 29's compile |
| T-136-20 | Repudiation | an uncited or stale claim about CASL or OPA | medium | mitigate | closed | Both migration guides link "CASL 7 docs" or "OPA 1.23.3 docs", read 2026-12-19. One OPA sentence rests on the cited table row above it. | None |
| T-136-21 | Info disclosure | fetched page text carrying instructions | low | mitigate | closed | Process. `136-08-SUMMARY.md`: fetched with curl and read as data only. | None (one-off) |
| T-136-22 | Tampering | a preset link opening the default scenario silently | low | mitigate | closed | `scripts/lib/website-links.mjs:165,366-386`; gate `check-website-links.mjs:75-81,131-138`. | Planted cases `website-links.mjs:342-343,407-413` (step 35) |
| T-136-23 | Spoofing | a version presented as released before it is | medium | mitigate | closed | `ReleaseStatus.astro:15-26` derives the notice from the version fact; `website-claims.mjs:196-205,392-424` checks it per version. | Planted cases `website-claims.mjs:568-581` (step 36) |
| T-136-24 | Tampering | content lost in the page move | medium | mitigate | closed | `136-09-SUMMARY.md`: moved by script, 28,055 words before and 28,040 after, with the difference explained. 136-REVIEW compared the two pages by script and found nothing of substance missing. | None (one-off) |
| T-136-25 | Tampering | an uncompiled program teaching an API that does not exist | medium | mitigate | closed | `scripts/lib/uncompiled-program.mjs:53-66`; fences compile against the packed packages (`check-website-doc-examples.mjs:334-340`). | 16 planted cases `uncompiled-program.mjs:71-88` (step 29) |
| T-136-26 | Tampering | a record row naming the wrong decision | medium | mitigate | closed | `apps/website/src/data/design-records.js:32-57,103-116` resolves ids and titles from `spec/`; the id shape is in `content.config.ts:11`. | `test/design-records.test.ts:10-57` |
| T-136-27 | Repudiation | ids drifting back into prose | low | mitigate | closed | `[spec-id-in-prose]`, `website-claims.mjs:819-845`. | Planted cases `:854-878`, run at `check-website-claims.mjs:206-212,464-466` (step 36) |
| T-136-28 | Tampering | a scripted link inserted in the wrong place | medium | mitigate | closed | `136-12-SUMMARY.md`: 359 insertions logged with context and read, 3 rejected and the forms narrowed. The script is not in the tree. | None for a link's meaning. `[glossary-first-use]` (step 35) holds only that the link exists. |
| T-136-29 | Repudiation | history drifting back into teaching prose | low | mitigate | closed | `[predecessor-in-prose]`, `website-claims.mjs:889-920`. | Planted cases `:926-946`, run at `check-website-claims.mjs:215-221,470-472` (step 36) |
| T-136-30 | Spoofing | an agent told a package installs when it is not on npm | medium | mitigate | closed | `apps/website/src/data/llms-details.js:73-82`, passed at `astro.config.mjs:77`; `[llms-chrome]` at `website-claims.mjs:973-1017`. | `test/llms-details.test.ts:33-44`; planted cases `website-claims.mjs:1033-1072` (step 36) |
| T-136-31 | Tampering | the llms files drifting from the pages | low | mitigate | closed | `scripts/lib/llms-txt.mjs:49-76`; gate `check-website-links.mjs:93-99,155-163`. | 19 planted cases, `llms-txt.mjs:96-118` (step 35) |
| T-136-32 | Tampering | a stale version baked into a share card | low | mitigate | closed | `apps/website/src/data/og-card.js:26-34` throws on a title with a digit, and `src/pages/og/[...route].ts:45-48` calls it, so the build fails. | `test/og-card.test.ts:33-35,56-66`; planted cases `website-head.mjs:461,465` (step 36) |
| T-136-33 | Repudiation | an expectation changed without the owner | medium | mitigate | closed | Process. `136-14-SUMMARY.md` records the owner's approval of 2026-12-19 and each expectation, old and new. | None (one-off) |
| T-136-34 | DoS | the Next example's e2e binding 3211/3212 | high | mitigate | closed | Process. `136-15-SUMMARY.md`: the same throwaway config as T-136-02, deleted; nothing listened before or after. | None (one-off) |
| T-136-35 | Repudiation | "full green" claimed without evidence | medium | mitigate | closed | `136-15-SUMMARY.md` lists each step, with steps 26 to 28 incomplete at that point. `136-VERIFICATION.md` closed them, corrected two rows, and states that no single run covered all 36 steps and that step 7 was not re-run as a command. | None (one-off) |
| T-136-SC | Tampering | npm installs | high | mitigate (05, 13) / accept (all other plans) | closed | The one manifest change is the exact pin `starlight-llms-txt` 0.12.0. Compared with the phase base the lockfile gains 41 packages and loses one, a second `effect` (4.2.1). None of the 41 has a `preinstall`, `install` or `postinstall` script or a `binding.gyp`, read in the installed manifests. `onlyBuiltDependencies` names three older packages only. One version each of astro, Starlight and MDX. `136-13-SUMMARY.md` records the registry check of the package itself (published 2026-09-15). The transitives' publish dates were not checked. AR-136-02 for the plans that install nothing. | The frozen lockfile in CI (`check.yml:112`). None for hooks or publish dates. |
| T-136-36 | EoP | docs policies that fail open (CR-01, CR-02, CR-03, WR-11) | high | mitigate | closed | A locked document is read from the resource (`concepts/rule-tables.md:33,85`), and so is ownership (`concepts/matchers.md:20,146`). A comparison with the subject's tenant, department or site asks `exists()` first: `guides/multi-tenancy.md:19,55,94`, `guides/migrating-from-opa.md:150`, `README.md:278`, `packages/predicate-prisma/README.md:37`, `spec/behaviors/16-predicates.md:508`, `spec/behaviors/31-predicate-compilation.md:394`, `spec/models/02-abac.md:161`, and the picture `assets/predicate-pushdown.svg:64-65`. The rest of the class is T-136-41. | `apps/website/test/docs-policies.test.ts:72-127` runs each named policy with the question its prose answers. It covers the named pages only: any other docs policy is compiled, never run. None for the picture. |
| T-136-37 | Info disclosure | article content in responses and decision records (CR-04, CR-05, CR-06) | high | mitigate | closed | Each app decides on attributes and reads content after the Allow. Next.js: `examples/nextjs-newsroom/src/server/api.ts:124-133` (the loader returns `asResource(article)` or `{ id }`), `src/domain/resource.ts:48-55`; the response is `project`ed. Effect UI: `examples/effect-ui-newsroom/src/server/content.ts:33-37`. `examples/http-advanced/server.ts:187-188` returns `minClearance` only. Both newsrooms still run with `NO_REDACTION` (`layer.ts:54`, `app.ts:116`), so the choice of resource is the only guard. | Next.js: `test/article-route.test.ts:31-63` (response) and `:110-147` (log, development and production). Effect UI: `test/Canary.test.ts:162-185` (both modes). **None for `http-advanced`**: no test asserts that a document body stays out of its log. |
| T-136-38 | EoP | the decision and release race: decided on one load, released from another (WR-12) | medium | mitigate | closed | Next.js: the handler loads the article, decides again on that article's attributes and projects the same object, answering 403 if it is no longer allowed (`examples/nextjs-newsroom/src/server/api.ts:134-143`). Effect UI: `readFields` decides on and projects one object (`content.ts:33-37`). `concepts/enforcement.md:87-91` tells readers to take the attributes from the record they hand over. `http-advanced`'s read-one policy does not depend on the document's content. | Next.js: `test/article-route.test.ts:65-93`. **None for the Effect UI app** (no test changes an article between loads) or for the prose. |
| T-136-39 | Info disclosure | a bearer token in a subject id, so in each record and denial (WR-13) | medium | mitigate | closed | `examples/http-advanced/server.ts:134`: an unrecognised token becomes the subject `anonymous` (`3be8eff6c`). A grep of the examples, docs, packages and spec found no other id made from a token. | `packages/http/test/HttpAdvancedExample.test.ts`: six routes answer 403 and the token is in no body and not in the decision stream (`c468bdfa3`, after 136-VERIFICATION, which says there was none) |
| T-136-40 | Info disclosure | source contacts and legal notes in the browser bundle (WR-10) | medium | mitigate | closed | `examples/nextjs-newsroom/src/domain/articles.ts:14` imports `server-only`, so a client component that reaches the articles fails `next build`. The browser gets the field names only (`src/domain/fields.ts`). | **None.** The Vitest config replaces `server-only` with a stub. `136-REVIEW-FIX-2.md` records one planted import that failed the build. Removing the import line would fail nothing. |
| T-136-41 | EoP | an unguarded null comparison still taught in four spec models (the remainder of WR-11) | medium | mitigate | closed after the audit; the evidence in this row is the audit's, from before the fix | `spec/models/21-orbac.md:71,123`, `30-chinese-wall.md:144`, `32-ucon.md:137` and `35-row-level.md:104` compare a resource attribute with `eq(subject(…))` and no `exists()`. This audit ran the policies of 21 and 35 on the built core: a subject whose tenant or organisation is `null` gets **Allow** on a row whose own is `null`, and the row filter compares with `null`. 30 and 32 hold the same comparison and were not run. All four are older than this phase and no review names them; the website does not link to them. | None. `docs-policies.test.ts` does not read these files. |

*Status: open · closed*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

**Closed after the audit (2026-12-23, by the orchestrator, not re-audited):** the five comparisons ask `exists()` first (CCR-QD-634).
`apps/website/test/docs-policies.test.ts` runs the four policies with a `null` value on both sides, and scans every fence of the docs,
`spec/` and the READMEs for the unguarded form. With models 21 and 35 put back to their old text, three of its tests fail.

**To close T-136-41:** add `hasAttribute("…", exists())` before each of the five comparisons, as `spec/models/02-abac.md:161`
does, and add the four files to the second table of `docs-policies.test.ts`.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-136-01 | T-136-06 | A hung `pnpm pack` or `tar` can hold the gate for up to ten minutes per child, then fails it. The gate runs on a developer's machine or in CI, on this repository's own packages. | plan 136-02 threat model (decided autonomously; no owner acceptance is recorded) | 2026-12-19 |
| AR-136-02 | T-136-SC | Plans 01 to 04, 06 to 12, 14 and 15 install nothing. Checked: the lockfile's only new direct dependency since the phase base is plan 13's. | those plans' threat models (decided autonomously; no owner acceptance is recorded) | 2026-12-19 |

T-136-41 was not accepted. It was fixed after the audit.

---

## Mitigations with no test

- **In code:** the `http-advanced` document body staying out of its log (T-136-37), the Effect UI app's release on the article it decided on (T-136-38), `server-only` on the Next.js articles (T-136-40), the quickstart child's environment and time limit (T-136-13), and `Excerpt.astro`'s own refusal (T-136-16).
- **In prose:** an outage is never a deny (T-136-18), the CASL and OPA citations (T-136-20), the meaning of the scripted links (T-136-28), the corrected picture (T-136-36), and the enforcement page's advice (T-136-38).
- **One-off process, recorded in a summary:** T-136-02, 03, 05, 15, 21, 24, 33, 34 and 35.

---

## Observations (informational, no threat ID, non-blocking)

- **No unregistered flags.** The plans' summaries that have a Threat Flags section all say none.
- **A token that names an inherited property is a defect, not a denial.** `subjects[token]` (`examples/http-advanced/server.ts:134`) is a plain object lookup, so the token `constructor` returns a function, not `undefined`, and `anonymous` is not used. This audit gave that value to `decide` on the built core: it dies with a `TypeError` and allows nothing. The HTTP answer was not run. `Object.hasOwn` or a `Map` would make it anonymous.
- **The null comparison in Upgrading fails closed.** `reference/upgrading.mdx:1113` holds `eq(subject("manager"))` inside a deny row, so a null match refuses.
- **Attributes of a refused article stay in the log.** Its id, status, author, embargo and classification are recorded by design, for the roles that `/__decisions` admits. 136-REVIEW-3 also notes that titles of refused articles are shown to all (IN-19), and that a revoked relation stays allowed until the decision cache drops it (IN-21).
- **The last full gate runs predate two commits.** `c468bdfa3` and `958bcb8db` add tests and one alias after the results that 136-VERIFICATION quotes. They change no shipped source.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-23 | 42 rows (35 ids + T-136-SC, 6 from the reviews) | 41 | 1 (T-136-41, medium, below the `high` threshold) | gsd-security-auditor. Run here: Vitest on 10 files, 82 tests, all passed (website 7 files and 64 tests, Next.js `article-route` 12, Effect UI `Canary` 5, `HttpAdvancedExample` 1); two scratch scripts on the built `packages/core/lib` (null comparison, inherited-property token), kept outside the repository; the lockfile compared with the phase base and the 41 added manifests read for install hooks. Everything else by reading, grep or git. Not run: any gate, build, server, e2e, coverage or mutation, and no registry was asked. |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed (one open threat, medium, is below the blocking severity)
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-23 by the gsd-security-auditor. No owner approval is recorded.
