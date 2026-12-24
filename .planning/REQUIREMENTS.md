# Requirements: Qadi — v1.17 Website — Value and Truth

**Defined:** 2026-12-05
**Core Value:** An authorization decision is never wrong and never silent. For the website: a claim on qadi.dev is never false and never silently stale.

Source: the 2026-12-05 website review, the owner's decisions of the same day, and `.planning/research/SUMMARY.md`.
The milestone runs in parallel with v1.16 (branch `devtools`) in the `website` worktree. Phases start at 129. Everything that edits a file v1.16 touches goes in the last phase, after v1.16 merges.

Owner decisions:
- New gates are separate `pnpm check` steps 30–31.
- The landing links to index pages instead of collapsing lists.
- The site deploys from the monorepo root, so facts are read live at build time.
- The Arabic wordmark uses IBM Plex Sans Arabic, recorded as the one DESIGN.md exception.
- Docs versus npm is handled by a banner plus doc examples compiled against the tarballs.
- The playground is in scope, including its extra tabs and CodeMirror.

## v1 Requirements

### Facts and truth (FACT)

- [x] **FACT-01**: Every version, package list or count, Node floor and merge-gate count shown on the site renders from one reader of its repo source (`readFacts`), never from a hand-typed literal. The gate count is the expanded step count of `pnpm check`.
- [x] **FACT-02**: The landing lists all ten packages, `@qadi/effect-ui` included and marked "not yet on npm". It states the requirements: Node ≥22.12, and `effect@^4`, which Promise users need too.
- [x] **FACT-03**: Every false claim the review found is corrected:
  - "24 checks", "nine packages", "Node 20+"
  - "every roadmap item shipped", "No Effect required", "provably agree"
  - the blog's "0.0.0 unpublished"
  - the compliance page's "five capabilities", "nothing silently lost" and its mutation-gate citation
- [x] **FACT-04**: Landing code samples use only real exports and agree with each other:
  - the hero uses `EvaluationServicesNone`, not `qadiServices`
  - the obligations card drops `onObligations`
  - the roles code, its diagram and the screen-reader text describe the same graph
  - the architecture deny scenario names the call the policy actually uses
- [x] **FACT-05**: Hero copy can change without breaking `check-publish-status.mjs`, because the gate no longer matches literal hero text. DoD row 27 is amended in the same change.
- [x] **FACT-06**: `apps/website/PRODUCT.md` and `DESIGN.md` match the repo: the package set, no restated dependency versions, the playground exists, and the Plex Sans Arabic wordmark is recorded as an exception.

### Site gates (SGATE)

- [x] **SGATE-01**: A link gate over the built site fails on:
  - a broken internal link or a missing `#fragment`
  - a docs page that the sidebar does not reach
  - fewer scanned links than a floor (guards against a zero-link false pass)
- [x] **SGATE-02**: A claims gate over the built site fails on:
  - a landing API name that no package root exports
  - a count, version or Node literal that disagrees with the facts
  - a banned phrase (compliant, certified, validated, compliance-ready, provably, guarantee, bulletproof, battle-tested) outside an allow-list of exact negated sentences
- [x] **SGATE-03**: Both gates run as `pnpm check` steps 30–31. They come with matching DoD rows, the README gate count and a history line, and each has a self-check that feeds it planted bad input. This wiring lands in the last plan of its phase, right after merging `devtools`.

### Docs versus npm (NPMD)

- [x] **NPMD-01**: Every docs page shows a "docs track main" banner. It gives the last npm release (the fixed-group version) and the number of pending changes (changeset count), and it disappears when that number is zero. It makes no registry call.
- [x] **NPMD-02**: Wholly unreleased pages (`@qadi/effect-ui`, unreleased upgrade notes) carry an "unreleased" notice and no copy-paste install line that would 404.
- [x] **NPMD-03**: Compiled doc examples type-check against the packed tarballs of the commit, not against `packages/*/src`.
- [x] **NPMD-04**: The gap between the docs and npm 0.12.0 is measured once, by compiling the Getting Started examples against `@qadi/core@0.12.0`, and the result is recorded.

### Playground (PLAY)

- [x] **PLAY-01**: On `/playground` a visitor edits a policy (as JSON), a subject and a resource, runs it, and sees the decision, the trace and the explanation. All three are computed by the real `@qadi/core` build in the browser.
- [x] **PLAY-02**: Invalid or hostile input shows a readable decode error and never a hang, a crash or code execution. This covers a wrong field, nesting 50,000 levels deep and a multi-megabyte string. All output renders as text nodes.
- [x] **PLAY-03**: Four to six presets, including the landing's editor and anonymous scenarios and an "unwired resolver denies" case. The claims gate checks each preset's expected decision in Node.
- [x] **PLAY-04**: A playground state can be shared by URL, and a shared state is decoded through the same guarded path.
- [x] **PLAY-05**: The playground loads lazily on its own route within a 200 KB gzip budget and keeps Effect out of the landing bundle. It labels the trace as the developer view and says it evaluates main.
- [x] **PLAY-06**: An assertions table runs several subject and expected-decision rows at once.
- [x] **PLAY-07**: A diff view compares two traces (`diffTraces`).
- [x] **PLAY-08**: A reverse-query tab answers "who can do this?" over a list of subjects (`decideSubjects`).
- [x] **PLAY-09**: A SQL tab shows the policy compiled to a `WHERE` fragment (`toPredicate` and `@qadi/predicate-sql`).
- [x] **PLAY-10**: A CodeMirror editor highlights JSON and stays keyboard-accessible (Esc then Tab leaves the editor). The plain textarea remains the fallback.

### Landing value (LAND)

- [x] **LAND-01**: The hero states the outcome for the reader. "Get started" (to the quickstart) is the main button, and the hero also has an install line and a link to the playground.
- [x] **LAND-02**: Section 01 is the reader's problem: checks scattered across handlers, denials nobody can explain, fields leaking, and the UI and API disagreeing. The predecessor story moves to the proof section or the blog.
- [x] **LAND-03**: `/features`, `/models` and a packages index list everything, with counts derived from the data. The landing shows a curated set with "All N" links, and no "+N more" collapse remains.
- [x] **LAND-04**: The Promise path is visible on the landing: "no Effect knowledge needed", with `effect` still stated as a peer dependency.
- [x] **LAND-05**: A `/compare` page groups alternatives by architecture:
  - embedded library: CASL, Casbin, Oso
  - sidecar decision service: OPA, Cerbos
  - Zanzibar-style service: SpiceDB, OpenFGA

  Each cell is yes, partial or no, with footnotes. The page carries a date stamp, includes rows where Qadi loses, and ends with "when not to use Qadi". Every competitor cell is re-verified on the day it ships.
- [x] **LAND-06**: A "one policy, three surfaces" panel shows one policy guarding a route, gating `<Can>` and compiling to SQL.
- [x] **LAND-07**: The compliance page gets a Part 11 "control → Qadi supports / you provide" table:
  - no "you provide" cell is empty, and there is no certification wording, check glyph or verdict green
  - it states that there is no tamper-evidence, that timestamps come from the host clock, and that row immutability belongs to the store
  - regulation section numbers are re-checked against eCFR
  - the owner reviews the table before it ships

### Devtools showcase (DEVX)

- [x] **DEVX-01**: A devtools showcase page walks through concrete debugging stories in the example app, using real captures of the dock:
  - "why was this denied?"
  - "which port was slow or failed?"
  - "what did the server render, and what did hydration change?"
  - "replay this decision with a different subject"
- [x] **DEVX-02**: The landing links to the showcase. The devtools docs page opens with one of those stories before the reference material.

### Site UX (SUX)

- [x] **SUX-01**: The scroll-spy label and the section rail never overlap content at any viewport width from 360px to 1920px.
- [x] **SUX-02**: Every line of the hero code meets WCAG AA contrast, and no line wraps mid-token on mobile.
- [x] **SUX-03**: The landing has at most two auto-animated regions, each with a pause control, and honours reduced motion. Page length stays within a budget set in the first plan of the landing phase.
- [x] **SUX-04**: The Arabic wordmark قاضي renders with joined letters in Chromium, Firefox and Safari: IBM Plex Sans Arabic, `lang="ar"`, no letter-spacing.
- [x] **SUX-05**: The header, with Home and Search, is the same on the landing, docs, blog and compliance pages, and the blog uses the brand fonts.
- [x] **SUX-06**: `/favicon.svg` resolves. Every page has an og:image showing the wordmark and title, with no numbers baked in. The site builds with no Starlight 404 warning.

### Docs that teach (LEARN) — last phase, after v1.16 merges

- [x] **LEARN-01**: Getting Started is a runnable quickstart with Effect and Promise tabs that prints an allow and a deny. The gate runs it against the tarball, not only compiles it.
- [x] **LEARN-02**: A walkthrough of `examples/nextjs-newsroom`, excerpted from the real files at build time, with `examples/http-advanced` linked as the next step.
- [x] **LEARN-03**: The Concepts sidebar is in teaching order (explicit slugs, not alphabetical).
- [x] **LEARN-04**: Guides exist for:
  - error handling (`EvaluationError` versus `AccessDenied`, and how each maps to HTTP)
  - multi-tenancy
  - performance and caching
  - persisting policies (`fromJson`, and the fact that roles live in code)
  - testing
  - migration from hand-rolled checks, CASL or OPA
  - an FAQ
- [x] **LEARN-05**: Docs examples and package pages are fixed:
  - every wrong example from the review is corrected
  - runnable-looking ` ```ts ` blocks become compiled examples
  - every package page has an install line with peer ranges and opens with a minimal example
- [x] **LEARN-06**: Spec ids and predecessor history move out of user prose into design-note asides or footer links. Jargon links to the glossary on first use, and the missing entries (port, obligation, sink, enforce versus report) are added.
- [x] **LEARN-07**: "Upgrading to 0.11" becomes an unversioned "Upgrading" page, split per version, with unreleased versions marked.
- [x] **LEARN-08**: Gate 14 adopts the shared pack-sandbox library, so only one pack routine remains.
- [x] **LEARN-09**: `llms.txt` is generated from the docs at build time.

## v2 Requirements

- **FUT-01**: Versioned docs with a version switcher, at 1.0.
- **FUT-02**: A playground port-fixture editor and a visual graph trace.
- **FUT-03**: A released-baseline compile of every doc example against the published npm version.

## Out of Scope

| Feature | Reason |
|---------|--------|
| A playground that runs TypeScript or user code | Needs an in-browser compiler and `eval`; editing JSON through core's codec shows the one-schema differentiator safely |
| A second, simplified evaluator | It would drift from the real one, the defect class Qadi exists to remove |
| Accounts or server-side playground runs | The site is static |
| Logos, testimonials, case studies | None exist; PRODUCT.md forbids fabricating them |
| "Compliant / certified / validated" wording | PRODUCT.md brand commitment, enforced by SGATE-02 |
| Benchmark numbers without command, hardware and date | "Measured, not asserted" |
| Astro or Starlight version bump | Would hide a framework change inside this milestone |
| Pricing or "book a demo" calls to action, an AI policy generator | Anti-features for an open-source library |

## Traceability

Each requirement maps to exactly one phase. Phases 129-137 are in `.planning/ROADMAP.md`.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FACT-01 | Phase 129 | Complete |
| FACT-02 | Phase 129 | Complete |
| FACT-03 | Phase 129 | Complete |
| FACT-04 | Phase 129 | Complete |
| FACT-05 | Phase 129 | Complete |
| FACT-06 | Phase 129 | Complete |
| SGATE-01 | Phase 130 | Complete |
| SGATE-02 | Phase 130 | Complete |
| SGATE-03 | Phase 130 | Complete |
| NPMD-01 | Phase 131 | Complete |
| NPMD-02 | Phase 131 (package pages), Phase 136 (upgrade notes, install-line rule) | Complete |
| NPMD-03 | Phase 131 | Complete |
| NPMD-04 | Phase 131 | Complete |
| PLAY-01 | Phase 132 | Complete |
| PLAY-02 | Phase 132 | Complete |
| PLAY-03 | Phase 132 | Complete |
| PLAY-04 | Phase 132 | Complete |
| PLAY-05 | Phase 132 | Complete |
| PLAY-06 | Phase 133 | Complete |
| PLAY-07 | Phase 133 | Complete |
| PLAY-08 | Phase 133 | Complete |
| PLAY-09 | Phase 133 | Complete |
| PLAY-10 | Phase 133 | Complete |
| LAND-01 | Phase 134 | Complete |
| LAND-02 | Phase 134 | Complete |
| LAND-03 | Phase 134 | Complete |
| LAND-04 | Phase 134 | Complete |
| LAND-05 | Phase 134 | Complete |
| LAND-06 | Phase 134 | Complete |
| LAND-07 | Phase 134 | Complete |
| DEVX-01 | Phase 137 | Complete |
| DEVX-02 | Phase 137 | Complete |
| SUX-01 | Phase 135 | Complete |
| SUX-02 | Phase 135 | Complete |
| SUX-03 | Phase 135 | Complete |
| SUX-04 | Phase 135 | Complete |
| SUX-05 | Phase 135 | Complete |
| SUX-06 | Phase 135 | Complete |
| LEARN-01 | Phase 136 | Complete |
| LEARN-02 | Phase 136 | Complete |
| LEARN-03 | Phase 136 | Complete |
| LEARN-04 | Phase 136 | Complete |
| LEARN-05 | Phase 136 | Complete |
| LEARN-06 | Phase 136 | Complete |
| LEARN-07 | Phase 136 | Complete |
| LEARN-08 | Phase 136 | Complete |
| LEARN-09 | Phase 136 | Complete |

**Coverage:**
- v1 requirements: 47 total
- Mapped to phases: 47
- Unmapped: 0

Per phase:
- Phase 129: 6
- Phase 130: 3
- Phase 131: 4
- Phase 132: 5
- Phase 133: 5
- Phase 134: 7
- Phase 135: 6
- Phase 136: 9
- Phase 137: 2

Cross-phase notes (recorded in the roadmap, not extra mappings):
- FACT-06 is verified in Phase 129 for the package set and for restated dependency versions. Its two later clauses are written in the same change as the behaviour they describe and appear in those phases' success criteria: the playground sentence in Phase 132 (PLAY-05), the Plex Sans Arabic exception in Phase 135 (SUX-04).
- NPMD-03 moves to Phase 136 only if a v1.16-owned page (`docs/packages/devtools.md`) fails against the packed declarations in Phase 131; the table is updated then. On 2026-12-05 plan 131-02 moved it to Phase 136 under a wider reading (a cause in a package's build output): 5 fences on `packages/effect-ui.md` failed TS2883 against the packed tarballs because the `@qadi/effect-ui` barrel did not export `HydrationMarker` and `StartupRecheck`, which its declarations name. That move was withdrawn the same day by 131-CONTEXT D-19: plan 131-07 exported both type-only from the barrel, all 106 website fences compile against the ten packed tarballs, and NPMD-03 stays on Phase 131 (plan 131-05 switches the gate).
- NPMD-02 is split (decided 2026-12-05, 131-CONTEXT D-10): the package pages land in Phase 131; the unreleased upgrade notes in the v1.16-owned `upgrading.md`, its install line and the `[unpublished-install]` claims rule land in Phase 136 after the merge. NPMD-02 is checked in Phase 136.
- SUX-03's page-length budget is set in Phase 134's first plan and verified in Phase 135.

---
*Requirements defined: 2026-12-05*
*Last updated: 2026-12-05 after roadmap creation (Phases 129-137)*
