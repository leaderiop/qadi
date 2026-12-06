---
phase: QD-134-landing-value
plan: 03
subsystem: website-landing
tags: [landing, astro, surfaces, promise, gates, LAND-06, LAND-04]
requires:
  - phase: QD-134-landing-value
    provides: "plan 02's one component per landing section and the thin index.astro shell"
provides:
  - "Surfaces.astro: section 02, one policy (the playground preset author-edits-own-draft) on a route, a Can and a SQL condition, the WHERE fragment computed by the playground engine at build"
  - "CodeRegion.astro: one focusable scroll-region code block rendered from tokens with the hero's codeColors"
  - "the Promise callout in section 04 (No Effect knowledge needed, peer range from facts, compiled promise region)"
  - "regions surface-policy, surface-route, surface-can, surface-sql and promise, compiled against the ten packed tarballs"
  - "[api-name] reading the panel and the Promise sample; [presets] requiring the panel's preset; the link gate accepting /playground/#preset=<id> for a preset id only"
affects: [QD-134 plans 04-11]
tech-stack:
  added: []
  patterns: ["one tiny token helper (code) so a rendered sample line is its source line by construction", "build-time engine call from a component's frontmatter, never from a client chunk"]
key-files:
  created:
    - apps/website/src/components/landing/Surfaces.astro
    - apps/website/src/components/landing/CodeRegion.astro
    - apps/website/test/surfaces.test.ts
    - apps/website/e2e/landing.spec.ts
  modified:
    - apps/website/src/data/landing-samples.md
    - apps/website/src/data/landing-content.js
    - apps/website/src/components/landing/Packages.astro
    - apps/website/src/pages/index.astro
    - apps/website/src/styles/landing.css
    - apps/website/playwright.config.ts
    - apps/website/DESIGN.md
    - scripts/check-website-doc-examples.mjs
    - scripts/check-website-claims.mjs
    - scripts/check-website-links.mjs
    - scripts/lib/landing-names.mjs
    - scripts/lib/website-presets.mjs
    - scripts/lib/website-links.mjs
  deleted:
    - apps/website/src/components/landing/WhereItSits.astro
key-decisions:
  - "Route guard is addGuardedRoute; the panel's section is #surfaces, pageSections entry surfaces / one policy, three surfaces, still 02 (the old compare entry is replaced in place)"
  - "Token arrays are built by a private helper code(line) in landing-content.js rather than hand-tagged, so the joined text equals the source line and the mirror gate has nothing to disagree about"
  - "The panel reuses the playground's own sqlView for the fragment, the parameter list and the constant-predicate sentence; the page adds only the sentence naming the parameter as the subject's id"
  - "[api-name] reads capitalised components only; a lowercase tag is an HTML element"
  - "The link gate learns #preset=<id> on /playground/ only, from a presetIds set read from playground-presets.json"
requirements-completed: []
status: complete
duration: 40 min
completed: 2026-12-06
commits: 4
plan_head_before: ba5c1c96beb7979ad32ac1d9ecae6d83be8f6d04
plan_head_after: ae3e6b540a8e150fe98e22baee328b362c7d59d4
actuals:
  tokens: 14000
  tasks: 3
  commits: 4
coverage:
  - deliverable: "Section 02 shows the preset's policy on a route, a Can and a SQL condition whose text is the engine's, linked to the preset"
    verification:
      - { kind: command, ref: "pnpm --filter @qadi/website exec playwright test e2e/landing.spec.ts --project=chromium (6 passed); pnpm website (427 passed, 2 skipped)", status: pass }
    human_judgment: false
  - deliverable: "Every region compiles against the packed packages and equals its rendered tokens"
    verification:
      - { kind: command, ref: "pnpm spec:website-examples: 'landing-samples: 7 sample(s) match', '109 block(s) compile'", status: pass }
    human_judgment: false
  - deliverable: "The panel's names, preset and policy are held by the gates"
    verification:
      - { kind: command, ref: "node scripts/check-website-claims.mjs (landing-names 13 cases, 49 names; website-presets 64 cases); surfaces.test.ts (2 passed)", status: pass }
    human_judgment: false
  - deliverable: "The Promise callout states the peer range and a denial resolves while a failure rejects"
    verification:
      - { kind: command, ref: "landing.spec.ts LAND-04 tests compare the range with readFacts; 'No Effect knowledge needed' appears 3 times in dist/index.html", status: pass }
    human_judgment: false
---

# Phase QD-134 Plan 03: One policy on three surfaces, and the Promise path Summary

Section 02 is now one static panel: the playground preset `author-edits-own-draft` as `editOwnDraft`, guarding a route with `addGuardedRoute`, gating a `<Can>` and compiled by `toPredicate` then `compileSql`, with the `WHERE` fragment computed by the playground engine at build time. Section 04 carries the "No Effect knowledge needed" callout with a compiled `@qadi/promise` sample and the `effect` peer range read from the facts.

## The five regions as committed (`apps/website/src/data/landing-samples.md`)

`surface-policy`

```ts
const editOwnDraft = allOf([
  hasRole("author"),
  hasResourceAttribute("authorId", eq(subjectId())),
]);
```

`surface-route`

```ts
addGuardedRoute(
  "PUT",
  "/drafts/:id",
  permission("draft", "edit"),
  editOwnDraft,
  () => Effect.succeed(draft),
)(() =>
  Effect.succeed(
    HttpServerResponse.text("saved"),
  ),
);
```

`surface-can` (a `tsx` fence)

```tsx
<Can
  policy={editOwnDraft}
  resource={draft}
>
  <button>Edit draft</button>
</Can>;
```

`surface-sql`

```ts
const where = toPredicate(editOwnDraft, {
  action: "edit",
}).pipe(
  Effect.flatMap((predicate) =>
    compileSql(predicate, {
      dialect: "postgres",
    })
  ),
);
```

`promise` (top-level `await` compiled as is)

```ts
const qadi = makeQadi(EvaluationServicesNone);
const user = makeSubject({ id: "u1", roles: ["editor"] });
await qadi.check(user, hasRole("editor"));
```

## The computed fragment and parameters

`runSqlPromise` over the preset (postgres) answered `Compiled`, `constant: null`. The page renders, verbatim:

- text: `"authorId" = $1`
- parameters (an `<ol>`, never interpolated): `1. "u3"` (the preset subject's id)

The e2e recomputes both in Node with `runSql` and `presetTexts` and requires equality, and requires that no parameter value appears inside the text.

## Gate lines printed (final runs)

- `pnpm spec:website-examples`: `landing-samples: self-check passed (9 cases)`, `landing-samples: 7 sample(s) match`, `website-doc-examples: 109 block(s) compile`.
- `node scripts/check-website-claims.mjs`: `landing-names: self-check passed (13 cases)`, `landing-names: 49 name(s) checked, 2 arch scenario(s) agree`, `website-presets: self-check passed (64 cases)`, `[presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds`, `[effect-isolation] 2 fingerprints in 1 worker chunk(s), in none of 15 chunk(s) reached from 46 other page(s)`, `[editor-isolation] ...` ok.
- `node scripts/check-website-links.mjs`: `self-check passed (16 cases)`, `47 page(s), 3424 internal link(s) resolve, 916 fragment(s) found`.
- `pnpm website`: exit 0, 427 passed, 2 skipped. `pnpm --filter @qadi/website typecheck` exit 0 (0 errors, 0 warnings, 0 hints); `pnpm --filter @qadi/website exec tsc --noEmit -p .` exit 0. `pnpm exec oxlint` over the touched scripts, tests and e2e: exit 0.

## DESIGN.md and PRODUCT.md lines edited (D-07)

- `DESIGN.md` Comparison Body: the line that described "the 'three ways to do authorization' comparison cards" now says the colour is the package cards' description colour in section 04, and that it was the old cards' prose until section 02 became the one-policy panel (code in Void blocks, SQL fragment and parameters in Parchment, Code and Testimony, Bright).
- `DESIGN.md` Comparison Body, Bright: the line that described the old "qadi" highlighted card now says the token is declared and unused since section 02 became the one-policy panel.
- `PRODUCT.md`: no line described the old section 02 card or its swap and beam motion (the one hand-rolled and external-engine sentence is the product claim, not the card). `grep -ciE "swapA|swapB|beamDot"` prints 0 for both files, and 0 occurrences in `dist/index.html` (baseline 3). The `swapA`, `swapB` and `beamDot` keyframes are removed from `landing.css`.

## Task Commits

1. Task 1 (tracer): `74a02ec8` feat(134-03): one policy on three surfaces in section 02
2. Task 2: `2cdd3d52` feat(134-03): the panel's names, preset and policy held by the gates
3. Task 3: `1a2ca5ac` feat(134-03): the Promise path on the landing, with effect stated as a peer
4. Fix: `ae3e6b54` fix(134-03): type the tie test's region lines

The tracer feedback gate ran as the Task 1 `<verify>` set (doc examples, build plus `landing.spec.ts`, link and claims gates, oxlint), all green before Task 2 started.

## Acceptance (measured)

- `grep -c "// landing-sample: surface-" landing-samples.md`: 4; `// landing-sample: promise`: 1.
- `dist/index.html`: `id="surfaces"` 1, `id="compare"` 0, `swapA|swapB|beamDot` 0, `/playground/#preset=author-edits-own-draft` 1, `No Effect knowledge needed` 3.
- `WhereItSits.astro` deleted; `export const promiseCode` 1; `facts.effectPeer` in `Packages.astro`.

## Deviations from Plan

**1. [Rule 1 - Bug] The tie test's callback parameter was untyped.** `astro check` (the website's `typecheck`) refused `(line) => line.trim()` over the untyped `mirrorRegions` result (TS7006). Annotated `(line: string)`; fixed in its own commit `ae3e6b54`.

**2. [Rule 1 - Bug] The names self-check's "no labels at all" case stopped being empty.** Adding panel samples to the planted base gave it names to read; the case now also clears the sample keys, so it still plants an empty input.

**3. [Constraint] Plan-head ledger kept in the scratchpad.** The git directory of this linked worktree lives under the other checkout, which this run must not write to; the base commit `ba5c1c96` was recorded in the scratchpad instead and `commits: 4` is measured from it.

**4. [Process] Task 2 (`tdd="true"`) was committed as one commit.** The plan prescribes a single commit; the planted self-check cases and `surfaces.test.ts` were written with the code. Their first run caught deviation 2 (the "no labels at all" case) before the commit.

**5. [Detail] The "constant predicate" sentence is conditional.** The preset is not constant, so the sentence from the playground's `sqlView` does not render today; it appears only if the preset ever compiles to a constant.

Requirements LAND-04 and LAND-06 are not marked complete here (D-06a); the orchestrator marks them after the phase gate. The link gate's new `#preset=<id>` rule and its planted cases (known preset passes, unknown id and a preset fragment on another page are `[missing-fragment]`) are the flagged assumption; its DoD row is amended in plan 10.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-134-05 (every region compiles against the packed tarballs and `[api-name]` reads it), T-134-06 (engine imported only in `Surfaces.astro`'s frontmatter; `[effect-isolation]` passes), T-134-07 (text and parameters verbatim from `runSqlPromise`, build throws unless `Compiled`, e2e compares with Node), T-134-08 (`#preset=` accepted only for ids in `playground-presets.json`, planted unknown id refused) and T-134-09 (peer range from facts, e2e compares with `readFacts`) are mitigated as planned.

## Issues Encountered

None blocking. The owner's dev server on 4321 was not touched; the e2e used 4329 and nothing is left listening. No new dependency, no `.changeset/` or `packages/*` change, no v1.16-owned file edited.

## Next Phase Readiness

Ready for plan 04. `pageSections[1]` is `surfaces` at `02`; the `#compare` rule in the 640 px media query is now `#surfaces`; the Promise callout sits below the (still collapsing) package cards, which plan 09 curates.

## Self-Check: PASSED

- Created files exist: `Surfaces.astro`, `CodeRegion.astro`, `surfaces.test.ts`, `landing.spec.ts`; `WhereItSits.astro` is gone.
- Commits `74a02ec8`, `2cdd3d52`, `1a2ca5ac`, `ae3e6b54` are ancestors of HEAD.
