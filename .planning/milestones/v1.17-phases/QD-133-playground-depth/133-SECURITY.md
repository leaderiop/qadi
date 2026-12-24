---
phase: "133"
slug: "playground-depth"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-06"
---

# Phase 133 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was authored at plan
> time (the `<threat_model>` blocks of 133-01..10-PLAN.md, T-133-01..T-133-35, plus the supply-chain row T-133-SC;
> T-133-33/34/35 extend T-133-03/02/05 in later plans). The gsd-security-auditor verified each mitigation against the
> code and the built `dist/` on 2026-12-06 (ASVS L1, block on `high`), after the code review converged clean and its
> Info pass.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| visitor text → engine | the four fields, assertion rows (≤ 20), the Who can subjects (≤ 100) and the Diff current run are untrusted; the 65,536 UTF-16 bound runs before any decode, then core's `fromJson` / `untrustedDecoder` with `unknownKeys: "refuse"` | policy, subject, resource, action, rows, subjects (untrusted) |
| page → module worker | a closed `kind` union (`run`, `sql`, `assertions`, `who`, `diff`), one guard per kind; anything else gets a `defect` reply; requests run one at a time in post order; the diff baseline lives only in the worker | request and plain cloneable outcome (no code) |
| engine output → DOM | every tab writes through `textContent`, `createElement` and clones of `#marks`; SQL text and parameters stay separate values | trace, SQL fragment and params, row marks, subject ids, diff rows |
| editor chunk → page | CodeMirror loads only by `import()` on the first JSON-field focus; the textarea stays the source of truth; style-mod injects `<style>` under the unchanged CSP | editor text (mirrored into the textarea) |
| registry → lockfile | 14 new packages (6 exact direct pins, each published ≥ 14 days before install, plus 8 transitives); no install scripts, no native code | third-party code |
| claims gate → merge decision | `[playground-budget]` (initial/editor/worker), `[editor-isolation]`, `[effect-isolation]`, `[worker-sinks]`, `[presets]` (SQL, rows, subject lists) and the DESIGN.md figure check each self-check planted cases before the real scan | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-133-01 | EoP | editor reaching other graphs | high | mitigate | closed | `website-bundle.mjs` `EDITOR_FINGERPRINTS` and isolation rules with 9 planted cases; live gate: 3 fingerprints in 1 editor chunk, none in initial, worker or other-page chunks; the only `import("./editor.js")` is behind the focusin handler (`page.js`) |
| T-133-02 | Tampering | editor vs textarea | medium | mitigate | closed | `editor.js` writes `textarea.value` and a bubbling `input` on every change, `push` guarded; `editor.spec.ts`, `source-of-truth.spec.ts` |
| T-133-03 | Tampering | CSP weakened for the editor | medium | mitigate | closed | CSP line unchanged since 132; built meta byte-equal to the pinned literal; relies on AR-132-02 |
| T-133-33 | Tampering | CSP with the editor loaded | medium | mitigate | closed | `csp.spec.ts` mounts the editor, 0 violations, exact CSP literal |
| T-133-04 | DoS | route weight | medium | mitigate | closed | `PLAYGROUND_BUDGET = 200_000` unchanged; boundary cases planted; live total 181,384 B with the editor counted |
| T-133-SC | Tampering | supply chain | high | mitigate | closed | lockfile adds exactly 14 package keys, removes none; 6 exact direct pins ≥ 14 days old (D-21b, recorded in 133-01-SUMMARY); no install scripts, `gypfile`, `requiresBuild`, tarball or git source; `pnpm-workspace.yaml` untouched |
| T-133-05 | DoS | keyboard trap | high | mitigate | closed | keymap overrides no Esc; `editor.spec.ts` Esc then Tab / Shift+Tab on every field, Tab alone indents; plain-text toggle restores textareas |
| T-133-35 | DoS | Subjects editor trap | high | mitigate | closed | never mounts in a hidden panel; `editor.spec.ts` covers its Esc cases and mount-on-show |
| T-133-06 | DoS | failed editor chunk | medium | mitigate | closed | `MAX_CHUNK_REQUESTS = 2`; `editor.spec.ts` textareas keep working, "Not loaded" said, exactly 2 requests; a throwing mount shows Not loaded (IN-02 fix) |
| T-133-07 | Repudiation | refusal on a hidden textarea | low | mitigate | closed | `markField` writes `aria-invalid`/`aria-describedby` on the editor content too, re-marked at mount; gold border on `.cm-editor` (plan 07) |
| T-133-34 | Tampering | textarea mirror in both projects | medium | mitigate | closed | `source-of-truth.spec.ts` runs in `chromium` and `chromium-editor` |
| T-133-08 | Repudiation | editor-only regressions | medium | mitigate | closed | `chromium-editor` ignores only `cold-start`, `nav`, `editor`; 0 direct writes to the JSON fields in specs; `setField` asserts the textarea |
| T-133-09 | DoS | huge or deep inputs | high | mitigate | closed | length bound before every decode; rows refused past 20, subjects past 100 before element decode; `hostile.test.ts` 13 timed vectors < 1,000 ms; `hostile.spec.ts` both projects |
| T-133-10 | EoP | `__proto__` | high | mitigate | closed | `untrustedDecoder` with `unknownKeys: "refuse"`, policy via `fromJson`; `Object.prototype` compared before and after |
| T-133-11 | Tampering | SQL interpolation | high | mitigate | closed | fragment text and params returned separately; `sql.test.ts` asserts no param in text and an injection string refused as `PredicateNotRenderable` |
| T-133-12 | Spoofing | malformed worker request | medium | mitigate | closed | closed `kind` union and dialect list; unknown requests answered with a `defect` carrying the id; `worker.spec.ts` |
| T-133-13 | Info disclosure | clone and `undefined` | low | mitigate | closed | `structuredClone` round trips and no-`undefined` walks in the engine tests |
| T-133-14 | Tampering | injection via SQL text, params, messages | high | mitigate | closed | text-node-only writes; closed-union `querySelector` templates; `sinks.test.ts` over 12 modules plus the page (widened by WR-03) |
| T-133-15 | Tampering | wrong filter shown | high | mitigate | closed | fragment passed through unchanged; shown only for `Compiled`; `sql.spec.ts` equals Node in all three dialects |
| T-133-16 | DoS | piled requests | medium | mitigate | closed | one newest request per kind, superseded replies dropped, per-kind queue, run caps; `tabs.spec.ts` |
| T-133-17 | Tampering | injection via row text | high | mitigate | closed | `assertions.js` text-node writes; in the sink scan |
| T-133-18 | Repudiation | Differs/Refused/Failed read as Deny | medium | mitigate | closed | notice mark and "this is not a Deny"; colour helpers now fail when a mark is absent (IN-12 fix) |
| T-133-19 | DoS | many or huge rows | medium | mitigate | closed | 21st row refused in page and engine; per-row 65,536 bound |
| T-133-20 | Tampering | preset row promises the wrong mark | low | mitigate | closed | `[presets]` runs every row in Node; 62 planted cases |
| T-133-21 | Tampering | injection via subject ids | high | mitigate | closed | `who.js` text-node writes, ids cut by `cutForNotice`; in the sink scan |
| T-133-22 | Repudiation | failed subject shown as denied or dropped | high | mitigate | closed | failures are their own group, mark, word and count; `who.spec.ts` row count equals input |
| T-133-23 | DoS | long or huge list | medium | mitigate | closed | 100 answered, 101 refused; `.who-list` capped at 480px, focusable region |
| T-133-24 | Tampering | injection via diff labels | high | mitigate | closed | `diff.js` text-node writes; labels cut to 60; in the sink scan |
| T-133-25 | Repudiation | stale baseline | medium | mitigate | closed | `stopWorker` calls `diff.baselineLost()`; a defect also stops the worker (IN-01 fix); `diff.spec.ts` stop and crash cases |
| T-133-26 | DoS | deep trace, huge diff list | low | accept | closed | AR-133-01 |
| T-133-27 | DoS | hostile text through the new inputs | high | mitigate | closed | `hostile.spec.ts` rows, subjects and Diff at 320px, both projects; 3 s run cap |
| T-133-28 | Tampering | vector reaching a sink or the CSP | high | mitigate | closed | `pageerror`, console and `securitypolicyviolation` recorded per vector |
| T-133-29 | Info disclosure | browser answer drifts from core | medium | mitigate | closed | `worker.spec.ts` and `workbench.spec.ts` compare every kind per preset with Node, both projects |
| T-133-30 | DoS | oversized route | medium | mitigate | closed | `[playground-budget]` live, 181,384 of 200,000 B |
| T-133-31 | Repudiation | stale DESIGN.md figure | low | mitigate | closed | `checkDesignFigure` with 4 planted cases in the claims gate |
| T-133-32 | Tampering | module slipping past the sink scan | medium | mitigate | closed | `sinks.test.ts` floor ≥ 13 (12 modules plus the page) |

*Status: open · closed*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-133-01 | T-133-26 | A deep trace can produce a long diff list. Bounded three ways, each verified: every run is capped at 3 s, every text at 65,536 UTF-16 units, and the list scrolls inside a 480px focusable region. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-06 |
| AR-132-01 (inherited) | T-133-09, -12, -16, -27, -01, -SC | The same-origin worker still has no `connect-src` header (a `<meta>` CSP does not govern it). The worker graph now also holds `@qadi/predicate-sql` and the diff session; `[worker-sinks]` reads every chunk the closure reaches, editor included, and now refuses `Function(` with or without `new` (dotted globals included), indirect `eval` and string timers (WR-04). It is a spelling list and does not follow aliases, `.constructor` reaches, computed names or tagged templates (stated in its `shortcut:` comment). Closing it still needs a deployment header. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-06 |
| AR-132-02 (inherited) | T-133-03, -33 | `style-src 'unsafe-inline'` stays; CodeMirror's style-mod `<style>` injection relies on it. The CSP is byte-identical to the end of Phase 132; no script source is widened. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-06 |

Noted, not a register row: `@lezer/common` 1.5.7 and `@lezer/lr` 1.4.13 (transitives) were published 2026-11-25,
under the 14-day age D-21b applies to direct pins. Recorded in 133-01-SUMMARY; a repo-wide `minimumReleaseAge` would
close it and is outside this phase.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-06 | 36 rows (35 ids + T-133-SC) | 36 | 0 | gsd-security-auditor (claims gate clean: 62 claims, 62 presets, 42 bundle, 4 design-figure planted cases; website vitest 268 passed; Playwright 407 passed, 2 skipped across `chromium` and `chromium-editor`; built chunks free of eval/network/HTML sinks; 0 sourcemaps) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-06 (decided autonomously under /gsd-autonomous)
