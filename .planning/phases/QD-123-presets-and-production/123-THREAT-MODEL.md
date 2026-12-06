# Phase 123: Presets and production - Threat Model

**Written:** 2026-12-06, before planning (the roadmap's Phase 123 note requires it)
**Scope:** `devtoolsServer` and its production refusal, the client preset's probe and on-demand chunk, globals, the
subject switch, and the CSP behaviour of the island's stylesheet adoption
**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

Each plan's `<threat_model>` cites the rows it mitigates; `123-SECURITY.md` closes each row with a test, a file:line or an
accepted-risk entry. Decision ids (D-NN) are `123-CONTEXT.md`'s.

## 1. Assets

| Asset | Why it matters |
| ----- | -------------- |
| The decision log and stream | Every decision of the process, per subject; redacted per audience (Phase 120) |
| The diagnostics reading | The host's wiring, port activity and port-call rows: disclosure in its own right (BEH-QD-914) |
| The dock's in-memory state | Records, selection and inspector of whoever was the subject when they arrived |
| The devtools session (cookie or header token) | Grants the routes; the probe and the stream send it |
| The dock chunk | Code only, no data. Public once deployed: anyone can request a static asset |

## 2. Trust boundaries

| Boundary | What crosses |
| -------- | ------------ |
| host build config → library (`exports`/`imports` conditions) | which mount the bundler resolves: eager or on-demand |
| host server code → `devtoolsServer` options | `deployment`, `allowInProduction`, `redact`, `permission` |
| browser → diagnostics route (the probe) | the session; the answer decides whether code is fetched |
| network → the on-demand mount | the probe's status and body: untrusted |
| page → dock chunk | dynamic import of same-origin script |
| one subject → the next in one page | whatever the dock still holds |
| page's style policy → island styles | adopted sheet, `<style>` fallback, CSSOM writes |

## 3. Threat register

| ID | Category | Threat | Severity | Disposition | Mitigation the plans must carry |
| -- | -------- | ------ | -------- | ----------- | ------------------------------- |
| T-123-01 | Information disclosure | **Accidental production exposure, server.** A production server mounts devtools routes because the host forgot to say it was production, or wrote no redaction | high | mitigate | `deployment` required, production without a non-empty `allowInProduction` is a compile error and a throw at the call, `redact` and `permission` required (D-02, D-03); only named routes mount in production, each still guarded. Type pins with positive twins; a unit test per refusal |
| T-123-02 | Information disclosure | **Accidental production exposure, client.** A production bundle mounts the dock eagerly | high | mitigate | The `default` condition resolves to the on-demand mount; only `development` gets the eager one (D-11). Gate 14 resolves the packed package under both conditions and checks which file each yields |
| T-123-03 | Elevation of privilege | A misconfigured toolchain sets `development` in a production build, so the dock mounts eagerly | medium | mitigate (partial) | The data routes stay the control: every byte the dock shows comes through a guarded route, and a production server refuses without `allowInProduction` (T-123-01). Each example's sentinel build check (D-14) catches the example's own misconfiguration. Documented in the README as the host's duty; accepted beyond that |
| T-123-04 | Spoofing | **The probe is spoofed**: something other than the server answers 200 (a shared cache, a proxy, a stale response, a same-origin script) | low | mitigate | Only an exact 200 whose body decodes through `decodeDiagnostics` counts; `cache: "no-store"` on the request; the route already sends `private, no-store` and `vary: Cookie`; redirects are not followed (D-12). Impact is bounded: a spoofed 200 loads code only, and the stream and diagnostics stay guarded server-side. A same-origin attacker script is out of scope (it owns the page already) |
| T-123-05 | Spoofing / Tampering | **The probe is replayed**: a 200 from an earlier subject or session is reused after the subject changes or the permission is revoked | medium | mitigate | No 200 is cached: each activation probes, and a `subjectKey` change tears the dock down and probes again (D-09, D-12). A revocation after load is the stream's re-authorization (DVDATA-06), which ends the connection |
| T-123-06 | Information disclosure | **Chunk fetched before authorization** (a static `import`, a variable specifier the bundler cannot split, a prefetch/modulepreload of the chunk) | high | mitigate | String-literal `import()` after the 200 (D-12); sentinel checks on the packed closure, the Vite manifests and the network (D-14). The e2e asserts zero chunk requests before the 200 and after a 403. Accept that the chunk is fetchable directly by URL: it is code, not data |
| T-123-07 | Information disclosure | A subject switch in one page shows the previous subject's records | medium | mitigate | `subjectKey` change closes the model's scope (records, ring, selection) before re-probing (D-09). A test switches subjects and reads an empty log before any new record |
| T-123-08 | Information disclosure | **Global leakage of a registry**: an instrument registry, hook or mount record on `globalThis` lets any script enumerate guards and verdicts | high | mitigate | State in closures and the module-scope `const WeakMap` only (D-13); a syntax-tree house-style rule refuses global writes in `packages/*/src`, with planted violations; each example's production e2e diffs global property names and symbols before and after load; `instrument` and the Effect UI gate registry are development-only in the examples (D-16) |
| T-123-09 | Information disclosure | The preset's `url` is attacker-influenced (read from a query string), so the probe and stream send the session's headers to another origin | low | mitigate | Documented: `url` is a host constant. Cross-origin reads need the server's exact-origin CORS allowlist (DVDATA-09); `headers` go only to `url`'s requests. No library-side allowlist (the host owns its config) |
| T-123-10 | Denial of service | Repeated chord presses flood the diagnostics route | low | mitigate | One probe in flight per mount; a refusal is not retried until the next activation (D-12). Anonymous and denied probes never start the read (guard first, BEH-QD-914) |
| T-123-11 | Tampering | **Styles refused under a strict CSP**, so the dock renders bare or a host relaxes its policy to make it render | medium | mitigate | Adopted constructed sheet by default, `<style nonce>` fallback, CSSOM geometry (122 D-14, measured below). The plain page's production e2e asserts the three cases of D-15 with zero violations where expected. The README states the one limit: a root without `adoptedStyleSheets` under a strict policy needs `styleNonce` |
| T-123-12 | Repudiation | A probe or a refused load leaves no trace for the host | low | mitigate | The server's guard already logs denials (`logDenial`); the client reports a closed load outcome to `onLoad` (D-12). Nothing is printed by the library (AGENTS.md section 6) |

## 4. What must be asserted, and where

| Claim | Where |
| ----- | ----- |
| Omitting `redact`, `permission` or `deployment`, or production without `allowInProduction`, does not compile | `.tst.ts` negative pins with positive twins (`NOT_CALLABLE_PIN_BUDGET` row); gate 14 `@ts-expect-error` lines |
| The same refusals throw at the call for an untyped caller | `@qadi/devtools` unit tests (`devtoolsServer` called through `unknown`) |
| Production mounts only the named routes | `@qadi/devtools` server tests over an in-memory `HttpRouter` |
| `default` condition yields the on-demand mount; `development` the eager one | gate 14, both resolutions of the packed artifact |
| 403 or an undecodable 200: no dynamic import; decodable 200: exactly one | unit tests with a stub `HttpClient`; gate 14 under happy-dom |
| No dock code before the 200 | gate 14 sentinel closure; Vite-manifest check in the plain page and Effect UI examples; network check in each example's production e2e |
| Nothing on `globalThis` | house-style rule (planted violations); production e2e global diff in each example |
| Subject switch empties the dock | `@qadi/devtools-ui` unit test |
| CSP: adopted sheet styled, zero violations, on a lazily loaded production chunk | plain page production e2e, Chromium (D-15 spec 1), and again in Phase 128 |
| CSP: `<style nonce>` fallback styled under a nonce policy | plain page production e2e (D-15 spec 2) |
| CSP: fallback without a nonce under `style-src 'self'` is refused | plain page production e2e (D-15 spec 3), the negative control |

## 5. Measured: constructable stylesheets under a strict CSP

Measured on 2026-12-06 with a throwaway page (scripts in the session scratchpad `p123/`, nothing committed) served by a
one-file Node server on 127.0.0.1:3231, driven by the repository's Playwright 1.65.0 in Chromium 158.0.8127.18, Firefox
159.0 and WebKit 27.2. Each case styles a `<p>` inside an open shadow root and reads its computed colour; violations are
`securitypolicyviolation` events. The four policies: `style-src 'self'; script-src 'self'`, `style-src 'nonce-N';
script-src 'self'`, `style-src 'none'; script-src 'self'`, and `default-src 'self'`.

| Case | `'self'` | `'nonce-N'` | `'none'` | `default-src 'self'` |
| ---- | -------- | ----------- | -------- | -------------------- |
| `adoptedStyleSheets` with `replaceSync` | applied | applied | applied | applied |
| `adoptedStyleSheets` with `replace` (async) | applied | applied | applied | applied |
| `<style>` in the shadow root, no nonce | refused | refused | refused | refused |
| `<style>` with `nonce` set as a property | refused | **applied** | refused | refused |
| `<style>` with `nonce` set as an attribute | refused | **applied** | refused | refused |
| `element.style.setProperty` (CSSOM) | applied | applied | applied | applied |
| `element.style.cssText` (CSSOM) | applied | applied | applied | applied |
| `setAttribute("style", …)` | refused | refused | refused | refused |

All three engines gave identical results, and each reported `adoptedStyleSheets` supported. Each refusal fired one
violation (`style-src-elem` for an element, `style-src-attr` for the attribute); the adopted sheets and CSSOM writes fired
none. So:
- The island's default path (an adopted constructed sheet plus CSSOM geometry) renders styled under every strict style
  policy tried, including `style-src 'none'`, with no violation. Phase 122's plain-page spec already shows this for the
  eagerly mounted dock under `style-src 'self'`; Phase 123 must show it for the lazily loaded chunk.
- The `<style>` fallback works only with a nonce the policy names, so `styleNonce` is required wherever the fallback can run
  under a strict policy. No current engine needs the fallback, so the plans exercise it by removing `adoptedStyleSheets`
  in an init script (D-15 specs 2 and 3).
- `cssText` is CSSOM and not governed by CSP; AGENTS.md section 13b's ban on it is a house rule, not a CSP need. No change
  proposed.
</content>
</invoke>
