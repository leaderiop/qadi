# Phase 127 — UI Review

**Audited:** 2026-12-13
**Baseline:** 127-UI-SPEC.md (approved, with the five binding checker amendments)
**Screenshots:** not captured. This is a code-only audit. The browser facts are cited from plan 30's `cli-devtools.spec.ts` and plan 34's `e2e/dev/joins.spec.ts`, as the brief directs. No dev server was started.
**Interaction captures:** off (`interaction_capture: false`)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Four refusal lines still give no fix, against checker amendment 1. The port-in-use line has a double colon. |
| 2. Visuals | 3/4 | The trace "chip" is not drawn as a chip. It is a separate row of full-size buttons under the ids and cause lines. |
| 3. Color | 2/4 | An undetermined `!` node is painted bold red, so a could-not-verify mark looks like a denial. Plain red (31) does not exist. |
| 4. Typography | 3/4 | `explain` section headings are not bold. `.qd-strip-item--upstreams` has no tabular-nums rule. |
| 5. Spacing | 3/4 | The chip action is 32px, not 24px, and the row gap is `sm`, not `xs`. The `tail` columns after the verdict are ragged, and a typical line is over 80 columns. |
| 6. Experience Design | 3/4 | Every state in the contract is covered and worded. The cause cell is announced twice (title plus describedby), and the copy result sits inline, not on its own line. |

**Overall: 17/24**

---

## Top 3 Priority Fixes

1. **WARNING: `!` (undetermined) explanation nodes are toned bold red.** A failure-shaped mark reads as a denial (INV-QD-006, inherited), and the spec says the `!` leaf is yellow (33). Fix: in `packages/cli/src/ExplainLayout.ts:78-86` (`nodeLine`), pick `"yellow"` when `glyphOf(node) === "!"` before reading `NODE_TONES`. Add a `"red"` tone (`31`) to `TerminalText.ts:27,34-39` and use it for `Denied` leaves. That keeps bold red (1;31) for the `DENY` verdict label only, as the SGR table states.
2. **WARNING: four refusals name no fix** (checker amendment 1: "Every terminal refusal names one fix after its cause"). Fix in `packages/devtools/src/model/CliText.ts`:
   - `:118` `unreadable`: add `; use a token granted the decisions read`.
   - `:151` `refusedStream`: add a fix. For example: `; check the URL points at the server's devtools prefix`.
   - `:174-175` `catalogue` / `pins`: print a sentence for the stage, not the raw tag (`NotJson` → `is not JSON`, and so on), then the fix.
   - `:159` `notRetained`: add `; explain a newer decision, or raise the server's log capacity`.

   Also change `:132` from `the port is in use: pass another --port` to `the port is in use; pass another --port`, which matches `:179`.
3. **WARNING: `explain` section headings are not bold.** The spec's Typography and Color tables both say bold (1). `TerminalText.ts` has no `bold` tone, and `ExplainLayout.ts:209` (`section`) returns the heading unstyled. Fix: add `bold: "1"` to `Tone`/`SGR` and use `styled("bold", heading, canColor)` in `section`.

Further recommendations:

4. **Chip shape (Visuals/Spacing).** `Inspector.tsx:368-385` draws a `.qd-insp-trace` flex row of two `.qd-button`s at 32px with `gap: sm` (`Stylesheet.ts:212`). The spec calls for a `.qd-chip qd-trace-chip` holding `trace`, the `<code>`, and a 24px `.qd-chip-action`. Plan 33's SUMMARY records why: the ids line's text is pinned, and the off build must keep 124's DOM. That is a reasonable, recorded deviation, but the spec was never amended. Either amend 127-UI-SPEC "Layout and Components" to the row as built, or keep the row and give the copy button `qd-strip-action` (24px), as the spec's exception allows.
5. **Copy result placement.** The result is a `<span>` inside the same flex row (`Inspector.tsx:380-383`), not `<p class="qd-insp-trace-result">` under the ids line. At 280px it wraps after two buttons, so it is still readable. Amend the spec or split it out.
6. **Upstreams strip item numerals.** No CSS rule exists for `.qd-strip-item--upstreams` (the class is emitted by `Shell.tsx:369`). Add it to `Stylesheet.ts:331`'s `font-variant-numeric: tabular-nums` selector.
7. **Cause cell double reading.** `Log.tsx:311-315` sets both `title` and `aria-describedby` to the same sentence. Some screen readers will read it twice. This is 124's id-cell pattern, so it is inherited and not new. Note it for Phase 128.
8. **`tail` at 80 columns.** Only time (12) and verdict (11) are padded (`TailLine.ts:15-18`). Take the spec's own example: 27 fixed columns, plus `alice docs.delete doc-1 doc-policy#3f2a`, plus a 19-character id, comes to about 88 columns. It wraps on an 80-column terminal, and the unpadded subject, action and resource fields do not line up between rows. This is within the contract ("No line is wrapped by the CLI", fields "capped" not padded), so it is not a defect. It is the weakest part of the terminal layout. Phase 128 could pad subject and action to the widest cell seen so far in the backlog.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- All the contract strings are present and match word for word in `CliText.ts`:
  - page title, upstreams strip and description (`:122-124`);
  - serving line and per-upstream line (`:126-128`);
  - duplicate environment (`:130`);
  - backlog variants with the singular honoured (`:138-141`);
  - disconnected, with and without an id (`:145`);
  - redirect (`:153`).
- Amendment 1 is applied where the checker named it:
  - no diagnostics route: `; mount devtoolsServer's diagnostics route` (`:154`);
  - unreachable: `; check that the URL is right…` (`:156`);
  - malformed: `; the CLI and the server versions must match` (`:158`);
  - port in use (`:132`, `:179`).
- Amendment 1 is not applied in four places: `unreadable` (`:118`), `refusedStream` (`:151`), `catalogue`/`pins` (`:174-175`, which print a bare internal tag such as `NotJson` as the whole explanation), and `notRetained` (`:159`). The spec's general voice rule ("cause first, one fix") applies to all of them.
- Punctuation is inconsistent. `:132` chains two colons (`…: the port is in use: pass another --port…`), while `:179` uses `;` for the same idea.
- The dock words come from `dockText.joins` (`TraceChip.ts:26-28,59-62`; `CauseView.ts:39-40`), and none are hard-coded in `src/dock/`. "No cause" does not appear. The voice is fine.

### Pillar 2: Visuals (3/4)
- The cause column is correct: last, after `policy`, `.qd-grid--cause` (`Log.tsx:407`, `Stylesheet.ts:166`), and hidden under 720px together with `policy` (`:194`).
- The cause line is correct: `<p class="qd-muted qd-insp-cause">` directly under the ids line, with `<code>` segments (`Inspector.tsx:245-249`).
- The trace chip is not visually a chip. The id stays plain `<code>` in the ids line (`:235-238`). The action, the hidden description, the fallback and the result are in a separate row under the cause line (`:250`, `:368`). The spec's "one chip with one action" does not exist as a visual unit, and `.qd-chip` is unused. Plan 33 recorded this deviation, but the contract was not amended.
- The upstreams strip item is placed after `source` with a muted dot (`StatusStrip.ts:182-188`). That matches the contract.

### Pillar 3: Color (2/4)
- Dock: there are no new tokens and no accent use. The cause cells are muted (`Stylesheet.ts:177`). The copy results map muted/warn through one closed table (`Inspector.tsx:83`, `TraceChip.ts:26-28`). The 60/30/10 split is unchanged. This part passes.
- Terminal: `TerminalText.ts:27` has only four tones: `green | boldRed | yellow | dim`.
  - An undetermined `!` node uses `NODE_TONES.Denied` = `boldRed` (`ExplainLayout.ts:48-52,79-86`). The spec says yellow (33), and the inherited rule is that a failure is never toned as a denial. This is the one real color defect.
  - `✕` leaves are bold red where the spec says plain red (31). That makes every denied leaf as heavy as the `DENY` label, which the spec reserves as "the strongest mark".
- The reset after every styled span (`TerminalText.ts:49`), canColor read once, and no OSC or background all pass.

### Pillar 4: Typography (3/4)
- Dock: no new size or weight is used. The cause cells inherit 12/400. Codes are in `<code>` with no case transform.
- `.qd-strip-item--upstreams` has no `tabular-nums` rule, although the spec requires one for `2 upstreams` / `1 of 2`. The visible effect is small with single digits (at most `MAX_UPSTREAMS`).
- Terminal: `explain` headings (`Explanation`, `Trace`, `Why not`, `remedies`) are printed unstyled (`ExplainLayout.ts:209`). The spec asks for bold. The dim ids line (`:231`) and the dim time stamp (`TailLine.ts:79`) do match.

### Pillar 5: Spacing (3/4)
- Dock: every new rule uses `--qd-space-*`, and there are no raw pixel values for spacing.
  - Deviations: the copy action uses `.qd-button` at `min-height: 32px` (`Stylesheet.ts:117`) where the spec sets the 24px `--qd-space-xl` exception. The row gap is `--qd-space-sm` (`:212`) against `xs` inside the chip.
  - The `qd-insp-trace` margin matches `.qd-insp-ids`.
- Terminal: two-space separators (`TailLine.ts:12`), two-space indent (`ExplainLayout.ts:76`), and the verdict field is 11 wide per amendment 2 (`TailLine.ts:18`, pinned by `TailLine.test.ts:47,61`). The trace table pads and right-aligns `starts`/`takes` (`ExplainLayout.ts:105-116`). Fields after the verdict are not padded, so they are ragged between rows (see recommendation 8).

### Pillar 6: Experience Design (3/4)
- The three copy results have closed-table words. `Select trace id` appears only after `Unavailable`/`Refused` and focuses the `<code>` with the ring (`Inspector.tsx:361-366`). The result is announced (`:353-357`) and is cleared on a new selection by the entry `key` (`:173-176`, `:215`).
- The cause states are three worded answers. A lane entry gets no join (INV-QD-502, `:205`, `Log.tsx:332`).
- Production absence comes from `#joins` → `JoinsOff` (`chip: false`, `causeOf: undefined`). It is proven in a browser by plan 34's joins spec and plan 30's CLI spec.
- Minor issues:
  - the doubled cause description (recommendation 7);
  - `Effect.runFork` in the click handler has no failure branch, but `copyText` answers closed outcomes, so nothing is lost.
- Registry audit: not applicable (no `components.json`, no registries).

---

## Visual-check ledger

| Check | Status | Basis |
|-------|--------|-------|
| Served page: production dock, one stream per upstream, Sandbox one sentence, no storage writes, fragment dropped, other origin refused | cited, not redone | plan 30 `cli-devtools.spec.ts` (Chromium) |
| Cause cell and caused-by line name newsroom `Publish…`; chip copies the trace id; `none recorded`; production absence (newsroom, plain page) | cited, not redone | plan 34 `e2e/dev/joins.spec.ts` (Chromium) |
| Terminal output | cited | vitest goldens: `packages/cli/test/{TailLine,Tail,Explain,ExplainLayout,TerminalText,Escape}.test.ts` |
| Cause column width/truncation, 320px bottom dock at 1280px | checked from code | `minmax(0,1fr)` track, muted, end ellipsis. The text survives in title, description and the Inspector line. The spec's estimate is about 150px per fr track, so `Publish (Article/editor)` is truncated. Accepted by contract. |
| Cause column at 320px viewport / under-720px container | checked from code | hidden with `policy` (`Stylesheet.ts:194`); the Inspector line carries the join |
| Chip row placement after ids and cause lines | checked from code | below both lines (`Inspector.tsx:230-250`), and the order matches plan 33's SUMMARY. It is not inside the ids line as the spec drew it. |
| Terminal layouts at 80 columns | checked from code | a typical `tail` line is about 88 columns and wraps; `explain`'s tree and table indent and pad correctly. Not run in a real 80-column terminal. |
| Tone of refusal sentences | checked | plain and cause-first; four still lack a fix (fix 2) |
| 280px side dock: no Inspector element passes the right edge | not checked here | plan 34's spec is cited by the brief; no capture of my own |

---

## Files Audited
- `packages/devtools/src/model/CliText.ts`
- `packages/cli/src/{TailLine,ExplainLayout,TerminalText,Escape}.ts`
- `packages/devtools-ui/src/dock/{Log.tsx,Shell.tsx,panels/Inspector.tsx}`
- `packages/devtools-ui/src/state/{TraceChip,CauseView,StatusStrip}.ts`
- `packages/devtools-ui/src/styles/Stylesheet.ts`
- `packages/cli/test/TailLine.test.ts`
- `127-UI-SPEC.md`, `127-32-SUMMARY.md`, `127-33-SUMMARY.md`
