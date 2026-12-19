---
phase: QD-136-docs-that-teach
plan: 12
subsystem: website
status: complete
tags: [design-note, predecessor-in-prose, glossary, glossary-first-use, step-35, step-36]
requires: [136-11]
provides:
  - "`[predecessor-in-prose]` in step 36 (`node scripts/check-website-claims.mjs`), 15 planted cases first"
  - "6 predecessor passages on 5 pages are `:::note[Design note]` asides after the teaching, styled per UI-SPEC S6"
  - "glossary entries Port, Obligation, Sink and Enforce versus report under `## Evaluation`"
  - "`scripts/lib/glossary-first-use.mjs`: `GLOSSARY_TERMS` (51 rows), `checkGlossaryFirstUse`, `proseEvents`, `glossaryEntries`, 27 planted cases"
  - "`[glossary-first-use]` and `[glossary-table]` in step 35 (`node scripts/check-website-links.mjs`); 359 first-use links on 51 docs pages"
affects: [136-13, 136-14, 136-15]
key-files:
  created:
    - scripts/lib/glossary-first-use.mjs
  modified:
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
    - scripts/check-website-links.mjs
    - apps/website/src/styles/starlight.css
    - apps/website/e2e/docs.spec.ts
    - apps/website/src/content/docs/docs/reference/glossary.md
    - "5 predecessor pages (evaluation, field-visibility, roles, policy-adt, packages/promise)"
    - "51 docs pages (first-use links)"
decisions:
  - "A form is a regular-expression source with lookarounds; the rule reads whole words, a term followed by `.word` is code (`atoms.gates`) and is not a use"
  - "A glossary link on the page before the first unlinked use satisfies a term whatever its text; a link whose whole text is another term's form but whose anchor is a third entry's fails"
  - "The Design note's colours are the S6 literals (`oklch(0.19 0.014 260)` Ink Raised, `oklch(0.6 0.01 260)` Footnote, `oklch(0.72 0.01 260)` Testimony, Bright), not the plan's `#10141a`, which is the same colour already written as oklch beside it"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 57996ab5b
  plan_head_after: d9f33c38936f5fb79c0a49626bda3347062f080c
actuals:
  tokens: 95000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 57996ab5b
plan_head_after: d9f33c38936f5fb79c0a49626bda3347062f080c
completed: 2026-12-19
---

# Phase 136 Plan 12: Design notes and first-use glossary links Summary

History now follows the teaching in a Design note, and every docs page links the first prose use of each glossary term, both held by rules over the built pages.

## `[predecessor-in-prose]` (Task 1)

Phrase list, unchanged from the plan after the real build proved it: `predecessor` (case-insensitive word prefix), `the previous implementation`, `the old implementation`, `the old library`, `rewritten to fix`.

First run on the build from plan 11: 6 hits on 5 pages, all `"predecessor"`: evaluation 1, field-visibility 1, policy-adt 2, roles 1, packages/promise 1. The other four phrases matched nothing in the docs. Final run: `website-claims: [predecessor-in-prose] 53 docs page(s) hold the predecessor's history only in a Design note`, after `self-check passed (15 cases)`. No phrase was dropped or allow-listed.

Moves (6 notes, `grep -rc ':::note\[Design note\]'` totals 6): evaluation (after the intro, before Short-circuit), field-visibility (end of its one section), roles (end of "Construction can't fail"), policy-adt twice (end of "Why it's schema" and end of "The shape"), packages/promise (end of "One rule"). The teaching sentence in each section was rewritten in the present tense with no history.

Styling is in `starlight.css` under `.starlight-aside--note`: Ink Raised, a 2px Footnote start line, the caution aside's `0 8px 8px 0` radius, no icon, a 13px mono 600 uppercase title at 0.12em, Testimony, Bright content and Verdict Teal, Bright underlined links.

## Glossary entries and the rule (Task 2)

Four entries under `## Evaluation`, after Fail closed: Port, Obligation, Sink, Enforce versus report, each ending "See [page title](url)." to Services & Resolvers, Obligations, Decision Lifecycle and Enforcement. No other entry was needed: the table covers the 51 glossary `h3` headings and `[glossary-table]` reports none missing either way.

`checkGlossaryFirstUse` reads the markdown content of each built `/docs/` page (headings, code, `<pre>`, diagrams, buttons, the Design records list, same-page fragment links and existing links are not prose), and reads each entry's "See" targets from the built glossary as the exemption.

First full count of `[glossary-first-use]` findings with the first-draft forms: 362 on 52 pages (the plan's pass-one table is below, after tuning: 359).

### Term table, forms tuned and hit counts

Hit count is the number of pages whose first use was unlinked, counted on the final forms; the link log records each hunk.

| Term | Forms (case-sensitive, whole word) | Hits |
|------|------------------------------------|------|
| policy | `(?<!Open )[Pp]olic(y\|ies)(?! Agent)` | 44 |
| subject | `(?<!current )[Ss]ubjects?(?! sets?\| to\b)` | 40 |
| decision | `(?<!The )(?<!was a )(?<!not a )[Dd]ecisions?(?! is that\b)` | 32 |
| permission | `[Pp]ermissions?(?! keys?)` | 25 |
| role | `(?<!client )(?<!server )[Rr]oles?` | 23 |
| resolver | `[Rr]esolvers?` | 21 |
| obligation | `[Oo]bligations?` | 18 |
| trace | `(?<!evaluation, )[Tt]races?` | 17 |
| port | `(?<!loopback )(?<!free )[Pp]orts?(?! your\b\| out\b)` | 17 |
| layer | `(?<!performance )(?<!state-management )(?<!is a )[Ll]ayers?` | 16 |
| service | `(?<!that )[Ss]ervices(?! screen)`, `[Ee]ffect services?` | 12 |
| matcher | `[Mm]atchers?` | 10 |
| fail-closed | `[Ff]ail(s\|ed)? closed`, `[Ff]ail-closed` | 10 |
| sink | `[Ss]inks?` | 9 |
| hydration | `[Hh]ydrat(ion\|e\|ed\|es\|ing)` | 7 |
| explanation | `[Ee]xplanations?` | 7 |
| short-circuiting | `[Ss]hort-circuit(ing\|s\|ed)?` | 6 |
| rule-table | `[Rr]ule tables?` | 6 |
| atom | `[Aa]toms?(?! registr)` | 6 |
| predicate | `(?<!custom )(?<!, and )(?<!or )[Pp]redicates?(?! encryption\| name\| key)` | 5 |
| combinator | `(?<!layer )[Cc]ombinators?` | 3 |
| witness, value-reference, trust-boundary, invalidation, field-visibility, field-strategy, combining-algorithm | their own words (invalidation: `[Ii]nvalidation`, `[Ii]nvalidate function`) | 2 each |
| waiting, undetermined, translatable-subset, rebac, projection, permission-key, folding, flattening, enforce-versus-report, current-subject, atom-registry | `[Ww]aiting (results?\|seeds?\|flags?)`, `[Uu]ndetermined`, `[Tt]ranslatable subset`, `ReBAC`, `[Ff]ield projections?` or `[Pp]rojection(?= that keeps)`, `[Pp]ermission keys?`, `(?<!case )[Ff]olding`, `[Ff]lattening` or flatten a role, `[Rr]eporting versus enforcing`, `[Cc]urrent subject`, `[Aa]tom registr(y\|ies)` | 1 each |
| rule-effect, applicability, reference-interpreter, rbac, abac, subject-set, review-query, aspect, simplification, join-and-meet, concurrency-in-evaluation, guard | their own words | 0 |

Guard has no form that reads only as the term: the glossary entry is the `guard` combinator, which docs write as code, so its forms are `[Gg]uard combinator` and `[Ww]itness guards?` and it has 0 hits. Concurrency in evaluation has the same problem (`concurrency` is the bound on a resolver as often as the option), so its forms are the three phrases `concurrency in evaluation`, `evaluation concurrency` and `concurrent evaluation`, 0 hits.

### Narrowed forms (each found by reading the first draft's links, then recorded here)

- policy: `Open Policy Agent` (the OPA guide's first use); service: `that services offload decisions` (OPA services, not Effect services); layer: `is a layer built on top` (core's package overview), `performance layer`, `state-management layer`; decision: `was a decision someone made` (http), `not a decision` (models), `The decision is that` (Upgrading's reasons); role: `client role`, `server role` (Effect UI roles); trace: `(evaluation, trace, span` ids; port: `loopback port`, `free port`, a verb `port your`/`ports out`; predicate: `custom predicate`, `predicate encryption`, `attribute or predicate name`; atom: `atoms.gates` (a code path in a quoted sentence), by a lookahead on every form: a term followed by `.word` is not a use; projection: the link was one word wider than the term (`projection that keeps`), now a lookahead.
- Not narrowed: service as a singular noun (`service` alone is an everyday word and a first use of it is not linked), and `explanation` and `witness`, which read as the term wherever they occur.

## Wiring and planting proof (Task 3)

`check-website-links.mjs` (step 35, `node scripts/check-website-links.mjs`) runs `runGlossaryFirstUseSelfCheck()` with the other self-checks and `checkGlossaryFirstUse` over the built pages and glossary. Final line: `website-links: [glossary-first-use] 51 term(s) link their first prose use on 52 docs page(s)`, after `self-check passed (27 cases)`.

Planting proof (scratch, never committed): on the built `/docs/concepts/roles/` page, the link `<a href="/docs/reference/glossary/#permission">` was replaced by its text and passed through the function; it answered `[glossary-first-use] /docs/concepts/roles/index.html: "permission" first used unlinked as "permissions"`, and the unplanted page answered no problem.

Links were inserted by a scratch script (`/private/tmp/claude-502/qadi-v117-kit/136/12-link.mjs`, never committed) that masked frontmatter, fences, headings, `import`/`export` and `:::` lines, raw html, inline code, existing links and urls in the source, then wrapped the rule's first reported occurrence as `[text](/docs/reference/glossary/#anchor)`. Every one of its 359 hunks is in `12-link.log` with its context; reading the first run's 362 rejected 3 (the OPA `Policy Agent`, a `layer built on top`, the one-word-too-wide projection link) and the `atoms.gates` code path, so the source was reverted, the forms narrowed and the script re-run, and the second run left 0 findings. 51 docs pages now carry a glossary link (the plan expected at least 20); `glossary-first-use` findings by page on the first full count were: actions-history 8, upgrading 22, devtools 16, services 13, cli 12, devtools-ui 12, walkthrough 12, react/hydration 11, testing 11, core 10 and 10, hooks 10, http 10, reference/api 9, models 10, then 2 to 9 on the rest.

The e2e (`e2e/docs.spec.ts`, project `chromium`) gained 5 cases on `/docs/concepts/policy-adt/`: the Design note's computed start border is 2px solid, no icon is displayed, its title is 13px 600 uppercase; both notes follow a paragraph or figure; a first-use link is underlined and resolves to a glossary id; the copy buttons are 44px targets at 360 and 1440. 41 cases pass.

## Verification

- `pnpm --filter @qadi/website build` exit 0 (log `12-build.log`); step 29 (`node scripts/check-website-doc-examples.mjs`) 233 blocks compile; step 35 (`node scripts/check-website-links.mjs`) and step 36 (`node scripts/check-website-claims.mjs`) green; gate 11 (`node scripts/check-dod-table.mjs`): 36 steps match.
- `e2e/docs.spec.ts`, project `chromium`: 41 passed. Nothing is left listening on 4329.

## Commits

- `78357a774` docs(136-12): history moves into Design notes; a predecessor in prose fails step 36
- `fc56c2946` feat(136-12): four glossary entries and the first-use rule
- `d9f33c389` docs(136-12): every docs page links its first use of a glossary term

## Deviations from Plan

**1. [Rule 1 - Bug] `[Rr]ole` linking an Effect UI sense.** The first scripted pass linked "client role" on the Effect UI page and "Open Policy Agent" on the OPA guide. Per the plan (a mismatched form is narrowed in the table rather than accepted) the source was reverted and the forms narrowed; see the list above.

**2. Colour literals.** The plan wrote the Design note's background as `#10141a`; the stylesheet already writes Ink Raised as `oklch(0.19 0.014 260)` (the same colour, UI-SPEC records both), so the rule uses that literal like its caution aside neighbour.

## Notes for the next plans

- A new docs page that uses a glossary term in prose must link its first use or `[glossary-first-use]` fails step 35 (`node scripts/check-website-links.mjs`): wrap it as `[text](/docs/reference/glossary/#anchor)`. A new glossary `h3` needs a row in `GLOSSARY_TERMS` (`[glossary-table]`), and its forms are read as whole words, case-sensitive.
- Plan 13's `llms-full.txt` reads docs source, not the built pages: its text will now contain the 359 link targets.
- A new docs sentence about the predecessor library goes in a `:::note[Design note]` or step 36 (`node scripts/check-website-claims.mjs`) fails `[predecessor-in-prose]`.

## Known Stubs

None.

## Self-Check: PASSED

- `scripts/lib/glossary-first-use.mjs`, this SUMMARY and the five predecessor pages exist.
- Commits `78357a774`, `fc56c2946` and `d9f33c389` are ancestors of HEAD.
