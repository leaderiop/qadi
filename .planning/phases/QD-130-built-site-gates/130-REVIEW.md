---
phase: QD-130-built-site-gates
reviewed: 2026-12-05T00:00:00Z
depth: standard
iteration: 2
files_reviewed: 2
files_reviewed_list:
  - scripts/lib/website-claims.mjs
  - scripts/check-website-claims.mjs
findings:
  critical: 0
  warning: 3
  info: 5
  total: 8
status: issues_found
---

# Phase QD-130: Code Review Report (iteration 2)

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 2 (the fix diff bce6e3a3..74d79a10 and the files it touches)
**Status:** issues_found

## Summary

All five iteration-1 findings (CR-01, WR-01 to WR-04) are closed. I probed `checkClaims` with the original failure inputs and with variants, and each is now judged correctly (details below). The fix introduced no critical defect. The three warnings are narrower holes in the new code. Two are false passes in the banned-phrase scan: an attribute-bearing inline tag cuts a paragraph into separate blocks, and the per-word `seen` dedupe lets a split word hide behind an allow-listed sentence. The third is that the package-count skip hides stale figures while subset phrases still fail. None affects the current corpus. `node scripts/check-website-claims.mjs` (38 self-check cases, 12 literals, floor 6, 1 allow-listed hit), `check-website-links.mjs` and `check-dod-table.mjs` (31 steps) all pass on the existing `dist/`.

## Iteration-1 findings: resolved

- **CR-01 resolved.** `all 30 merge-gate steps`, `all thirty merge-gate steps`, `All 30 merge gate steps`, `all 30 merge gates` and `30 merge-gate steps` all produce `[fact-literal]`. `all 31 merge-gate steps` passes. Families two and three share `GATE_NOUN`, so the `all ` hand-off cannot leave a gap.
- **WR-01 resolved.** A scan with no `/index.html` returns `[empty-input] no built landing page`. A 0-literal scan with floor 6 returns `[claim-floor]`. An unused allow-list entry returns `[stale-allow]`. Each has a planted case, and the real run prints the floor.
- **WR-02 resolved for the cited shapes.** `merge gate 26 builds the site`, `Install the two packages you need`, `Requires Node 22 or later`, `Node 20 is not supported` and `release 0.11.0 changed` all pass. `Requires Node 20 or later` is refused. The residual hole is WR-03 below.
- **WR-03 resolved for the cited shapes.** `og:title`, `alt`, `compli<b>ant</b>`, `battle tested`, `bullet-proof` and `certifies` are all refused. The residual holes are WR-01 and WR-02 below.
- **WR-04 resolved.** `29 gates`, `thirty-two gates`, `Qadi 0.3.0`, `Qadi v0.3.0` and `@qadi/core@^0.3.0` are all refused.

## Warnings

### WR-01: An attribute-bearing inline tag splits its paragraph into separate blocks, defeating the split-word read

**File:** `scripts/lib/website-claims.mjs:73-76`
**Issue:** `visibleBlocks` appends each `alt`, `aria-label` or `title` value as its own block at the tag's position, even for an inline tag. `<p>a <a title="T" href="/x">b</a> c</p>` becomes `["a", "T", "b c"]`. Three consequences, all probed:
- False pass: `compli<a href="/x" title="t">ant</a>`, `compli<span aria-label="x">ant</span>` and `battle <a title="t">tested</a>` all pass. The `joinInline` variant that WR-03 added only works for tags with none of these three attributes. A multi-word banned phrase and a split word are both cut at the block boundary.
- False failure: the exact allow-listed sentence with a link around one word (`... and <a href="/x" title="t">"compliant"</a> is exactly the gap ...`) is cut in two, so it is no longer an exact match. It fails `[banned-phrase]`, and the entry is also reported `[stale-allow]`. Without the `title` it passes.
- Fact figures split the same way (`3 <span aria-label="x">packages</span>`).

The real corpus passes. Three non-docs pages hold 95 such tags, so the next copy edit that links a word in a guarded sentence can hit it.
**Fix:** Do not emit attribute text inline. Collect it in a list and append those blocks after the body blocks.
```js
const extra = [];
// in the TAG replacer:
for (const attribute of TEXT_ATTRIBUTES) if (attrs.has(attribute)) extra.push(attrs.get(attribute));
return BLOCK_TAGS.has(tag) ? BREAK : joinInline ? "" : " ";
// after the split:
.concat(extra)
```
The `.replace(...).split(BREAK).map(normalize)` chain then needs a local variable so `extra` is read after the replace. Both `visibleBlocks` calls get the same `extra`, so the one-block-per-index alignment that `checkClaims` relies on still holds. Plant the three `<a title>` cases above, plus the allow-listed sentence around a titled link.

### WR-02: The per-word `seen` dedupe lets a split word hide behind an allow-listed sentence in the same block

**File:** `scripts/lib/website-claims.mjs:259-277`
**Issue:** `seen` is keyed by word and shared by the plain read and the joined read of one block. The plain read adds `compliant` to `seen` from the admitted sentence, because `hit.add(word)` runs for an admitted sentence too. The joined read then skips `compliant` for the whole block. Probed on `/compliance/` with the allow-list holding the negated sentence: `<p>${NEGATED} It is compli<b>ant</b>.</p>` passes, while `... It is compliant.` correctly fails. The dedupe is meant to report one word once, but it also suppresses a different sentence's hit. The only allow-listed sentence lives on `/compliance/`, the one page that is meant to discuss the word.
**Fix:** Dedupe on the sentence, not on the word. Key `seen` by the sentence index (`${i}:${index}` from the split) and report a word from the joined read only when its sentence index has no hit for that word in the plain read. Alternatively, mark a word `seen` only when the sentence was reported, not when it was admitted. Plant the case above.

### WR-03: The package-count skip hides stale figures in words while subset phrases still fail

**File:** `scripts/lib/website-claims.mjs:147` and `scripts/lib/website-claims.mjs:172-181`
**Issue:** The WR-02 fix is a fixed determiner list (`the|these|those|any|other|which|your|our`) applied to number words only. Two directions, both probed with a real count of 3:
- False pass: `our twelve packages` and `the twelve public packages` pass. `our` and `the` very often introduce a count claim, not a subset ("our twelve packages"). The shortcut comment says "upgrade when copy needs it", but this already hides a wrong figure in the one family that exists to catch stale package counts.
- False failure: ordinary subset prose has no determiner and is refused: `Add the core plus two packages for http.`, `one or two packages`, `at least two packages`, `just two packages`, `Start with 2 packages`. Only `of the two packages` passes. The same hazard is `The CLI needs Node 18+`, a compatibility note about another tool, which fails against the Node floor.

So the rule still reads any `N packages`, and the fix covers only the one sentence that was reported. The first docs phase with `plus two packages` gets a red `pnpm check` and must reword.
**Fix:** Read a package count only in a claim context: `N (public )?packages` immediately followed by `on npm`, `ship`/`live in`/`published`, or preceded by `Qadi has|ships|is split into|monorepo of`. Failing that, drop `our` and a bare `the` from `DETERMINED` and add `plus`, `at least`, `just`, `only`, `or`, `with` and `any`, and plant `our twelve packages` as a refused case.

## Info

### IN-01: Scanner code is duplicated between the two libs

**File:** `scripts/lib/website-links.mjs:13-38` and `scripts/lib/website-claims.mjs:11-56`
**Issue:** `TAG`, `ATTRIBUTE`, `INERT`, `attributesOf`, the entity decoder and `compareCodeUnits` are written twice. They already differ: `NAMED` has `nbsp` in one and not the other, and `INERT` has `template` and `doctype` in one only. A fix to one scanner (an entity, a tag form) will not reach the other. WR-01 above is exactly the kind of defect that would need fixing in both.
**Fix:** Move the tag and attribute scanner into a shared `scripts/lib/website-html.mjs` and import it in both.

### IN-02: Link resolution lets `..` escape the site root and leaves href whitespace untrimmed

**File:** `scripts/lib/website-links.mjs:102`
**Issue:** `posix.normalize("/../x")` is `/x`, so a link with too many `..` segments still resolves where a browser would clamp it. That makes it a false pass only for an author's wrong depth. The opposite case is a wrong failure: `href=" /docs/ "` is trimmed by browsers but fails here.
**Fix:** Optional. `decoded.trim()` before resolving, and report a link whose joined path begins with `/..`.

### IN-03: A self-check case proves only that some problem starts with its tag

**File:** `scripts/lib/website-claims.mjs:425` and `scripts/lib/website-links.mjs:234`
**Issue:** The judge is `problems.some((p) => p.startsWith(expect))`. It checks neither the page nor the figure nor the count, so if a control ever gains a problem, every case of that tag passes vacuously. The claims table also has no planted case showing that docs pages are still scanned for `[fact-literal]`, or that `/blog/` is still held to `[banned-phrase]`. Dropping either would not fail the self-check (probed: both behave correctly today). The new `[stale-allow]` case also reads as passing for an unrelated reason if the control's own sentence were ever not admitted, since the tag is all that is compared.
**Fix:** Assert `problems.length === 1` for single-fault cases, or match the page and detail. Add `/docs/x` with `4 packages` expecting `[fact-literal]`, and `/blog/x` with `bulletproof` expecting `[banned-phrase]`.

### IN-04: The links gate floors only the link count

**File:** `scripts/check-website-links.mjs:26-29` and `scripts/lib/website-links.mjs:174`
**Issue:** The fragment count (915) and the sidebar-reached count (41) have no floor. A scan that stops reading ids keeps `[orphan-page]` quiet while the fragment count falls to zero. The link floor stays satisfied because anchors still count.
**Fix:** Optional. Require `fragments > 0`.

### IN-05: Several stale-figure forms still pass, by documented shortcut, and the gate's header does not say so as a list

**File:** `scripts/lib/website-claims.mjs:164-170` and `scripts/lib/website-claims.mjs:195-198`
**Issue:** These pass although they state a wrong Qadi figure (probed against version 0.4.2, gate count 31): `20 gates` (further than five from the count), `the current release 0.3.0` (a bare `release` is no longer an anchor), `npm i qadi@0.3.0` (an unscoped `qadi@` prefix) and `Node 20 and later` (only `or later` and `+` are read). Each is a deliberate trade-off against WR-02 and is commented where it is made, except the last two. A reader of the DoD row cannot tell which wrong-figure forms the gate leaves unread.
**Fix:** Optional. Add `qadi@` to the version anchor and `and later` to the Node-major form. List the remaining deliberate omissions in the header comment of `scripts/lib/website-claims.mjs`, so the gate does not over-claim.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
_Iteration: 2_
