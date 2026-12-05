---
phase: QD-130-built-site-gates
reviewed: 2026-12-05T00:00:00Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - README.md
  - apps/website/public/favicon.svg
  - apps/website/src/content/docs/docs/concepts/obligations.md
  - package.json
  - scripts/check-dod-table.mjs
  - scripts/check-website-build.mjs
  - scripts/check-website-claims.mjs
  - scripts/check-website-doc-examples.mjs
  - scripts/check-website-links.mjs
  - scripts/lib/website-claims.mjs
  - scripts/lib/website-links.mjs
  - scripts/lib/website-runtime.mjs
  - scripts/run-check.mjs
  - spec/README.md
  - spec/process/definitions-of-done.md
  - spec/roadmap.md
findings:
  critical: 1
  warning: 4
  info: 4
  total: 9
status: issues_found
---

# Phase QD-130: Code Review Report

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Summary

The link gate is sound. I probed its scanner against the real `dist/`. Every `<x` in the built HTML is either a parsed tag or sits inside an attribute value, such as expressive-code's `data-code`. There is no `srcset`. No other URL-bearing attribute holds a local path. The orphan, fragment and floor checks all work as designed, and all 13 planted cases are discriminating.

The claims gate has one proven false pass in a figure form the project itself uses, and it has no floor on the real scan. It also has wrong-failure hazards on ordinary docs prose. The wiring (package.json, run-check, DoD rows, README, check-dod-table) is consistent. `node scripts/check-dod-table.mjs` reports 31 steps matching `pnpm check`, and the three gate scripts pass on the current `dist/`.

Probed by running small node scripts against `checkClaims` and `readBuiltPages`.

## Critical Issues

### CR-01: `all N merge-gate steps` is read by no claim pattern (false pass)

**File:** `scripts/lib/website-claims.mjs:138` and `scripts/lib/website-claims.mjs:142`
**Issue:** The second family excludes a figure preceded by `all ` through `(?<!\ball )`. That is meant to stop it re-reading what the third family reads. The third family is `all (N) (?:merge[- ])?gates\b`, which needs the plural noun `gates`. `all 29 merge-gate steps` and `all twenty-nine merge-gate steps` therefore match neither family. Probed: `checkClaims` returns no problem for either, while `all 29 merge gates` and `29 merge-gate steps` are both refused. `all <N> merge-gate steps` is a natural way to write the gate count on the landing, in the README or in a blog-adjacent page. The self-check does not plant it: the control only has `all ${GATES} gates`, and the planted gate cases do not use `all`.
**Fix:** Make the exclusion exactly the shape the third family covers, then plant both forms.
```js
// family 2: skip only when family 3 will read it
re: new RegExp(`(?<![\\w.-])(?:(?<!\\ball )(${NUMBER}) merge[- ]gate (?:steps|gates)|...)`)
// simpler: let family 3 take `(?:steps|gates)` too and drop the lookbehind from family 2
re: new RegExp(`\\ball (${NUMBER}) (?:merge[- ])?(?:gates|gate steps)\\b`, "gi"),
```
Plant `planted("all N merge-gate steps, one off", "[fact-literal]", withText("all 30 merge-gate steps"))`, in digits and in words.

## Warnings

### WR-01: The claims gate has no floor and requires no landing page, so an emptied or partial scan passes

**File:** `scripts/lib/website-claims.mjs:193` and `scripts/check-website-claims.mjs:137-153`
**Issue:** The links gate fails below `LINK_FLOOR`, requires docs pages and requires a sidebar. The claims gate's only empty-input rule is `pages.size === 0`. A `dist/` holding only docs pages, or a landing whose text extraction yielded nothing, reports `0 fact literal(s) agree` and exits 0. The real run finds 12 literals and 1 allow-listed hit, and nothing pins that. The self-check proves the patterns on planted pages but does not prove the real site was read. An allow-list entry that no longer matches anything is also kept silently: `/compliance/` could be reworded or removed, and the exact-sentence shelter stays in the script.
**Fix:** In `checkClaims`, return `[empty-input]` when `/index.html` is not a page. Add a `[claim-floor]` in the style of `LINK_FLOOR`: fail when `literals` is below a dated floor, say 6 against the 12 measured. Add `[stale-allow]`: fail for any allow-list entry that admitted zero sentences. Plant a case for each.

### WR-02: Legitimate docs prose fails `[fact-literal]` with no escape path

**File:** `scripts/lib/website-claims.mjs:134`, `scripts/lib/website-claims.mjs:147` and `scripts/lib/website-claims.mjs:176`
**Issue:** Every page except `/blog/` is scanned, docs included, and `[fact-literal]` has no allow-list. These all fail today (probed on a docs page):
- `merge gate 26 builds the site` is read as a count of 26 against 31. The first family reads any number after `merge gate`, so a reference to a numbered gate is refused.
- `Install the two packages you need` is read as the package count.
- `Requires Node 22 or later` fails against `22.12.0`. So does any `Node 20` mention, such as a compatibility note.
- `release 0.11.0` or `version 0.11.0` in an upgrade note fails against the current version.

The current corpus passes, so the first copy phase (131-137) that adds one of these gets a red `pnpm check` with only the option of rewording. The context decision was "tune on the real dist until it passes". It did not provide for prose that is correct and merely contains one of these shapes.
**Fix:** Either scope `[fact-literal]` to the claim surfaces (landing, `/compliance/`, meta descriptions) and leave `/docs/` out, as `[banned-phrase]` does the opposite, or give it an exact-sentence allow-list like `NEGATED_SENTENCES`, with a `[stale-allow]` check (WR-01). Drop `merge gate N` as a count unless the figure is followed by `steps` or `gates`.

### WR-03: `[banned-phrase]` reads only text and description metas, and a split or spelled-around word evades it

**File:** `scripts/lib/website-claims.mjs:40-43` and `scripts/lib/website-claims.mjs:63-75`
**Issue:** The gate guards what the site says about itself, but it reads only visible text plus `description`, `twitter:description` and `og:description`. `og:title`, `twitter:title`, `alt`, `aria-label` and `title=` attributes are never read. Probed: `<meta property="og:title" content="Guaranteed access">` and `<img alt="provably safe">` both pass. Inline tags become a space, so `Compli<b>ant</b>` reads as `Compli ant` and passes. Spelling variants (`battle tested`, `bullet-proof`, `certify`, `certifies`) pass too. `non-compliant` is refused, a strict wrong failure that may be intended.
**Fix:** Read `og:title`, `twitter:title`, `alt` and `aria-label` as blocks, as `isDescription` does for descriptions. Add `battle[- ]tested`, `bullet[- ]?proof` and `certif(?:y|ies|ying)` to the banned list. Plant a metadata case and a split-word case.

### WR-04: Several stale-figure forms are not read

**File:** `scripts/lib/website-claims.mjs:142-165`
**Issue:** These pass although they state a wrong Qadi fact (probed):
- `29 gates` and `thirty-one gates` without `all` or `merge`.
- `Qadi 0.3.0`: the version pattern needs a `v`, `version `, `release `, `npm at ` or `@qadi/<pkg>@` prefix.
- `@qadi/core@^0.3.0`: the caret between `@` and the number breaks the anchor.

The decision in 130-CONTEXT.md lists "`0.\d+.\d+`-shaped Qadi version literals". The shipped anchors cover less than that.
**Fix:** Allow `Qadi ` and an optional range prefix: `(?:v|version |release |npm at |Qadi |@qadi\/[a-z0-9-]+@[\^~]?)`. Read `N gates` when `N` is the gate count or within a few of it, or state the deliberate omission in the file header so the DoD row does not over-claim.

## Info

### IN-01: Scanner code is duplicated between the two libs

**File:** `scripts/lib/website-links.mjs:13-38` and `scripts/lib/website-claims.mjs:11-52`
**Issue:** `TAG`, `ATTRIBUTE`, `INERT`, `attributesOf`, the entity decoder and `compareCodeUnits` are written twice. They already differ: `NAMED` has `nbsp` in one and not the other, and `INERT` has `template` and `doctype` in one only. They will drift further, and a fix to one (an entity, a tag form) will not reach the other.
**Fix:** Move the tag and attribute scanner into `scripts/lib/website-html.mjs`, or into `website-runtime.mjs`, and import it in both.

### IN-02: Link resolution lets `..` escape the site root and leaves href whitespace untrimmed

**File:** `scripts/lib/website-links.mjs:102`
**Issue:** `posix.normalize("/../x")` is `/x`, so `../../../docs/a/` from a shallow page resolves to a real file while a browser clamps it the same way. That makes the gate a false pass only for an author's wrong depth, and it is harmless in practice. The opposite case is a wrong failure: `href=" /docs/ "` is trimmed by browsers but fails here.
**Fix:** Optional. `decoded.trim()` before resolving, and report a link whose `join` begins with `/..`.

### IN-03: A self-check case proves only that some problem starts with its tag

**File:** `scripts/lib/website-links.mjs:234` and `scripts/lib/website-claims.mjs:330`
**Issue:** The judge is `problems.some((p) => p.startsWith(expect))`. It checks neither the page nor the figure nor the count. Today each planted site's control is clean, so a hit is attributable. If a control ever gains a problem, every case of that tag passes vacuously. The claims table also has no planted case showing that docs pages are still scanned for `[fact-literal]`, or that `/blog/` is still held to `[banned-phrase]`. Dropping either would not fail the self-check.
**Fix:** Assert `problems.length === 1` for single-fault cases, or match the page and detail. Add `/docs/x` with `4 packages` expecting `[fact-literal]`, and `/blog/x` with `bulletproof` expecting `[banned-phrase]`.

### IN-04: The links gate floors only the link count

**File:** `scripts/check-website-links.mjs:26-29` and `scripts/lib/website-links.mjs:174`
**Issue:** The fragment count (915) and the sidebar-reached count (41) have no floor. A scan that stops reading ids, or a sidebar slice that quietly shrinks, keeps `[orphan-page]` quiet while `reached` falls. The links floor stays satisfied because anchors still count.
**Fix:** Optional. Floor `reached` against the number of docs pages (it is already compared), and require `fragments > 0`. The `[orphan-page]` check already fails when reached is below the docs count, so the second is the one worth adding.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
