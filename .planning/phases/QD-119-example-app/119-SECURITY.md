---
phase: "QD-119"
slug: "example-app"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-04"
---

# Phase QD-119 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was authored at plan
> time (all nine plans carry a `<threat_model>`); at ASVS level 1 with no open threat, the mitigations were verified
> at grep depth against the implementation and the tests that assert them (secure-phase short-circuit).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Browser → `/__decide` | The client asks decisions for projected resources it supplies | Projections (untrusted), subject key cookie; answers are presentation only |
| Browser → guarded routes | `GET /api/articles/:id`, `POST /api/articles/:id/publish` re-evaluate on the server-held article | Path id only; the body is never read |
| Server → HTML / page state | Server render embeds decisions and keys for hydration | Decisions and keys, never the subject or a denied body |
| Browser cookies | `qadi_session` (HttpOnly, unsigned demo selector) and `qadi_subject` (HMAC key, script-readable) | Persona selector; subject key |
| Shared caches | Personalised pages crossing proxies and the back-forward cache | Whole HTML pages |
| Build → client bundle | Vite builds `src/client/main.ts` | Must exclude bodies, `CANARY`, `QADI_SUBJECT_SECRET` |
| Supply chain | `pnpm install`, `playwright install chromium` | Dependencies and a browser binary |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-119-SC (01) | Tampering | `pnpm install` of the new member | high | mitigate | Lockfile gains only the 43-line `examples/effect-ui-newsroom` importer; `packages:` and `snapshots:` entries unchanged (`git diff dded0deb..HEAD -- pnpm-lock.yaml`: 43 insertions, 0 deletions) | closed |
| T-119-01 | Information disclosure | A-for-B page | high | mitigate | Client keys questions by the cookie's key (`src/client/SubjectCookie.ts`, `start.ts`); `test/Adoption.ssr.test.ts`, `test/Hydration.test.ts` | closed |
| T-119-02 | Spoofing | Browser-made subject key | medium | mitigate | `subjectKeyOf` with an HMAC key on the server (`src/server/page.ts`, `session.ts`) | closed |
| T-119-03 | Information disclosure | Module-scope per-request state | high | mitigate | Registry, decision layer and router built in the request scope (`src/server/page.ts`); `test/Concurrency.test.ts` | closed |
| T-119-04 | Information disclosure | Shared cache | high | mitigate | `HTML_HEADERS` `private, no-store` + `Vary: Cookie` (`src/server/page.ts:68`, `app.ts` `withPrivateHeaders`); `test/Headers.test.ts`, `Concurrency.test.ts:125`, `Enforcement.test.ts:98` | closed |
| T-119-05 | Information disclosure | Concurrent requests | high | mitigate | 50 forced interleavings in `test/Concurrency.test.ts` | closed |
| T-119-06 | Spoofing | Unsigned demo session | low | accept | See AR-01 | closed |
| T-119-07 | Information disclosure | `qadi_subject` not HttpOnly | low | accept | See AR-02 | closed |
| T-119-08 | Tampering | Cross-site sign-in | low | accept | See AR-03 | closed |
| T-119-09 | Tampering | Malformed sign-in body | low | mitigate | Schema decode against the closed `Persona` union, 400 and no cookie (`src/server/session.ts`) | closed |
| T-119-10 | Denial of service | 200-row decisions flood | medium | mitigate | Grouped batches of 100, route row cap; `test/Desk.test.ts` asserts exactly two POSTs | closed |
| T-119-11 | Elevation of privilege | Stale `Edit` link | medium | mitigate | Every cell reads through `decisionAt` with the subject state last (`src/ui/Desk.ts`) | closed |
| T-119-12 | Elevation of privilege | Forged projection | high | mitigate | Guarded routes `loadResource` from the server store (`src/server/api.ts`); `test/Enforcement.test.ts` (Allow from `/__decide`, 403 from both routes) | closed |
| T-119-13 | Information disclosure | Denied body leak | high | mitigate | `Readable`/`Withheld` content decided on the server (`src/server/content.ts`, `src/ui/ArticleContent.ts`); `test/Canary.test.ts`, `e2e/hydration.spec.ts` canary spec (strengthened by WR-02, `6744bf76`); `dist/client` search clean | closed |
| T-119-14 | Tampering | Forged publish body | medium | mitigate | Publish guard reads nothing from the body; concurrent forged publishes refused in `test/Enforcement.test.ts` | closed |
| T-119-15 | Elevation of privilege | Obligated allow as allow | medium | mitigate | `gate`'s `obligated` arm (`src/ui/Article.ts`); `test/Article.test.ts` | closed |
| T-119-16 | Information disclosure | Previous subject's allow | high | mitigate | `SetSubject` with the cookie's key (`src/ui/App.ts`, `Commands.ts`, `Toolbar.ts`); `test/Switch.play.test.ts` | closed |
| T-119-17 | Spoofing | Tampered cookie / page state | medium | mitigate | `SubjectKey` schema decode, `readPageState` refuses whole; `test/Fresh.test.ts` | closed |
| T-119-18 | Information disclosure | bfcache restore after switch | medium | mitigate | Root subscriptions on `pageshow`, `visibilitychange`, `focus` (`src/ui/App.ts`); `e2e/hydration.spec.ts` | closed |
| T-119-19 | Information disclosure | HMAC key leak | high | mitigate | `Config.redacted` in `src/server/app.ts`; `dist/client` search found no `QADI_SUBJECT_SECRET` (119-07, re-run in the code review) | closed |
| T-119-20 | Tampering | Static path escape | medium | mitigate | `HttpStaticServer.layer` rooted at `dist/client`, prefix `/assets` (`src/server/app.ts`) | closed |
| T-119-21 | Information disclosure | `window.newsroomE2e` | low | mitigate | Exposes only `inWindow`/`trigger` per fetch (`src/client/main.ts`); see IN-03 in `119-REVIEW.md` | closed |
| T-119-SC (07) | Tampering | `playwright install chromium` | high | mitigate | `@playwright/test` pinned `1.65.0` (`examples/effect-ui-newsroom/package.json`), the version the Next.js example already runs; no new lockfile package | closed |
| T-119-22 | Tampering | Stale step number | low | mitigate | `check-dod-table.mjs`: 29 steps, 221 references resolve | closed |
| T-119-23 | Repudiation | Example dropped from the gate | low | mitigate | Step 16 DoD row and CCR-QD-514; removal fails `check-dod-table.mjs` | closed |
| T-119-24 | Spoofing | Demo session copied to production | medium | mitigate | `examples/effect-ui-newsroom/README.md` states the session is an unsigned demo selector and authentication is outside Qadi | closed |

*Status: open · closed · open — below high threshold (non-blocking)*

### Found outside the register

| Ref | Finding | Status |
|-----|---------|--------|
| CR-01 (`119-REVIEW` iteration 1) | Trailing-slash redirect was an open redirect (`//evil.com/` → `Location: //evil.com`) | closed — fixed in `b4ffa9f4`; `test/Headers.test.ts` covers three forms; iteration-2 re-review probed 15 hostile paths, none reached another origin |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-119-06 | Authentication is outside Qadi, as in the Next.js newsroom; enforcement still evaluates the session's subject; the README says so (T-119-24) | plan 119-03 threat model, decided autonomously under /gsd-autonomous | 2026-12-04 |
| AR-02 | T-119-07 | The key is an HMAC of the subject, not a credential; `Secure`, `SameSite=Lax`; the browser must read it | plan 119-03 threat model, decided autonomously | 2026-12-04 |
| AR-03 | T-119-08 | `SameSite=Lax` keeps cookies off cross-site POSTs; the persona is a demo selector with no secret behind it. The README does not yet say this (IN-05 in `119-REVIEW.md`) | plan 119-03 threat model, decided autonomously | 2026-12-04 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-04 | 26 | 26 | 0 | orchestrator (secure-phase L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-04
