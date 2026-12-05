---
phase: "132"
slug: "playground-core"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 132 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was authored at plan
> time (the `<threat_model>` blocks of 132-01..10-PLAN.md, T-132-01..T-132-31, plus the supply-chain row T-132-SC
> each plan repeats); the gsd-security-auditor verified each mitigation against the code and the built `dist/` on
> 2026-12-05 (ASVS L1, block on `high`), after the code review's three rounds and its Info pass.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| visitor text → engine | the four form fields and a `#v1.`/`#preset=` fragment are untrusted; the length bound (65,536 UTF-16 code units) runs first, then core's `fromJson` / `untrustedDecoder` | policy, subject, resource, action (untrusted) |
| page → module worker | `page.js` posts a request; the worker runs `runPlayground` and replies with plain cloneable data (`Decided`/`Refused`/`Failed`/`defect`) | request and outcome (no code) |
| engine output → DOM | every result is written with `textContent`/`.value`; no HTML sink | trace, explanation, reason, notices |
| URL fragment → share codec | base64url + deflate-raw, capped at 32,768 fragment characters and 270,000 unpacked bytes, counted while streaming | shared state (untrusted) |
| repo build → client bundle | `@qadi/core` from its built `lib/`, one `effect`, no sourcemaps; Effect only in the playground's worker graph | the site's own code (public) |
| claims gate → merge decision | `[presets]`, `[playground-budget]`, `[effect-isolation]`, `[worker-sinks]` each self-check planted cases before the real scan | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-132-01 | Tampering | core resolution | medium | mitigate | closed | `astro.config.mjs` `dedupe: ["effect"]`, no alias; `@qadi/core` resolves to `packages/core/lib/index.js`; 0 `dist/` files name `packages/core/src` |
| T-132-02 | DoS | engine bound | high | mitigate | closed | `engine.js` checks all four lengths before decode; core `MAX_DECODE_DEPTH = 256`; `hostile.test.ts` times each vector < 1,000 ms |
| T-132-03 | EoP | decode path | high | mitigate | closed | decode only via `fromJson` / `untrustedDecoder(...).decodeText`; no `JSON.parse`/`Schema.decode*` in `src/playground`; `sinks.test.ts` |
| T-132-04 | Info disclosure | build output | low | mitigate | closed | 0 `.map`, 0 `sourceMappingURL`, no local path, facts module only in frontmatter |
| T-132-05 | EoP | page CSP | high | mitigate | closed | `script-src 'self'`, one recomputed `script-src-attr` hash; `csp.spec.ts` live, 0 violations |
| T-132-06 | Tampering | inline scripts | medium | mitigate | closed | `assetsInlineLimit` refuses `.js`; 0 inline scripts in the built page |
| T-132-07 | DoS | shared nav toggle | low | mitigate | closed | `csp.spec.ts` "shared nav toggle still opens and closes on /compliance/" |
| T-132-08 | DoS | input bound edge | high | mitigate | closed | `engine.test.ts` 65,536 decodes / 65,537 refused; 10 hostile vectors timed |
| T-132-09 | EoP | prototype pollution | high | mitigate | closed | `hostile.test.ts` `__proto__` cases compare `Object.prototype` before/after; `hostile.spec.ts` through the UI |
| T-132-10 | EoP | code sinks | high | mitigate | closed | `sinks.test.ts` AST walk, 11 rules, 17 planted cases; grep clean |
| T-132-11 | Repudiation | engine equals core | medium | mitigate | closed | `engine.test.ts` against `test/reference.ts` (verdict, trace, explanation, fields, reason) |
| T-132-12 | EoP | DOM writes | high | mitigate | closed | `page.js`/`view.js` write `textContent`, `hidden`, `dataset.state` (closed union) only |
| T-132-13 | Spoofing | verdict colour | medium | mitigate | closed | red only for `Decided`+`Deny` (`view.js`, `playground.astro` `[data-state="deny"]`) |
| T-132-14 | Info disclosure | Effect on landing | medium | mitigate | closed | `playground.spec.ts` landing starts no worker, loads neither fingerprint; `[effect-isolation]` |
| T-132-15 | Tampering | landing tie | low | mitigate | closed | `presets.test.ts` hero builders equal presets 1 and 2; `[presets]` tie |
| T-132-16 | DoS | worker caps | high | mitigate | closed | 20 s load cap, 3 s run cap (oldest unanswered run, WR-01/WR-08), `terminate()`; `states.spec.ts` stub-worker cases |
| T-132-17 | EoP | hostile UI output | high | mitigate | closed | `hostile.spec.ts` 10 vectors: no pageerror, no `RangeError`, no CSP violation, then Allow |
| T-132-18 | Spoofing | Failed vs Deny | medium | mitigate | closed | `states.spec.ts` empty action → `failed`, "this is not a Deny" |
| T-132-19 | DoS | share bomb | high | mitigate | closed | streaming byte count, `reader.cancel()` past 270,000; 20 MB bomb test; 300,000-byte e2e |
| T-132-20 | Tampering | share decode | high | mitigate | closed | named refusals TooLong, UnknownVersion, BadEncoding, Unpack, BadKeys, NoDecompression; `share.test.ts` |
| T-132-21 | EoP | link notice | high | mitigate | closed | notice via `textContent`, cut to 60 code points; `share.spec.ts` |
| T-132-22 | Info disclosure | network | medium | mitigate | closed | no `fetch`/`sendBeacon`/`XMLHttpRequest`/`WebSocket`/`EventSource` in `src/playground`; `connect-src 'self'` on the page |
| T-132-23 | Repudiation | preset expectations | medium | mitigate | closed | `[presets]` evaluates each preset through the engine, 24 planted cases |
| T-132-24 | Tampering | gate self-checks | medium | mitigate | closed | each family self-checks first; an emptied table fails `no planted case` |
| T-132-25 | Info disclosure | per-page isolation | low | mitigate | closed | `checkBundle` per-page closure over every non-playground page, both fingerprints |
| T-132-26 | Repudiation | requirement marking | medium | mitigate | closed | `CHECK_PR_EXIT=0`, `MUTATION_EXIT=0 after 2766s` before PLAY-01..05 marked |
| T-132-27 | Tampering | DoD table | low | mitigate | closed | `check-dod-table.mjs` 31 steps; `spec-revise --check`; CCR-QD-543 registered |
| T-132-28 | Spoofing | PRODUCT.md claim | low | mitigate | closed | `PRODUCT.md:36` static except `/playground/`; `check-publish-status.mjs` |
| T-132-29 | Repudiation | spike verdict | medium | mitigate | closed | 8 C-rows, 0 failed, one `spike: pass` line, agreeing |
| T-132-30 | EoP | fallback viewer | low | mitigate | closed | not built (spike passed); no `set:html`, no inline script |
| T-132-31 | Spoofing | nav entry | low | mitigate | closed | scoped nav check on `dist/`; one `aria-current` on `/playground/`; `nav.spec.ts` |
| T-132-SC | Tampering | dependencies | high | mitigate | closed | no new `packages:`/`snapshots:` lockfile key vs `bf04bccc7`; importer adds exactly `@qadi/core`, `effect`, `@playwright/test`, `vitest` |

*Status: open · closed*
*Severity: low · medium · high*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-132-01 | WR-05 (no register id) | A `<meta>` CSP does not govern a same-origin dedicated worker, and a static host sends no response header, so nothing limits the worker's `connect-src`. Partial mitigation: `[worker-sinks]` refuses `eval(`, `new Function` and `importScripts` in every chunk the worker graph reaches, with planted cases; the playground code holds no network call (T-132-22). Closing it needs a deployment header (`connect-src 'none'`) for `/_astro/worker-*.js`; `playground.astro` says so beside the CSP. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-05 |
| AR-132-02 | — | `style-src 'unsafe-inline'` and the two Google Fonts hosts stay in the page CSP: styles and fonts only, carried over from the site's existing font loading; no script source is widened. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-05 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 32 rows (31 ids + T-132-SC) | 32 | 0 | gsd-security-auditor (claims gate exit 0; website vitest 72 passed; Playwright csp/hostile/share/states/playground/nav 33 passed; links, DoD, spec-revise, publish-status exit 0) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05 (decided autonomously under /gsd-autonomous)
