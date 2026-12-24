---
phase: "131"
slug: "docs-versus-npm"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 131 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was authored at plan
> time (the `<threat_model>` blocks of 131-01..07-PLAN.md); the gsd-security-auditor verified each mitigation
> against the code on 2026-12-05 (ASVS L1, block on `high`).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| repo files → built site | `readFacts` reads `.changeset/`, the fixed group and each CHANGELOG at build time; the banner and notice render into static HTML | version string, pending-change count, released flags (public) |
| build-time module → client bundle | the facts module (`node:fs`) must stay in Astro frontmatter and route middleware, never in `dist/_astro` | none should cross |
| commit → packed tarballs → scratch compile | `pnpm build`, `pnpm pack`, `tar` and `tsc` run as children; `packSandbox` wipes and refills `.website-doc-examples/` | the repo's own packages (public) |
| public npm registry → scratch dir | the one-off 0.12.0 measurement read `@qadi/core@0.12.0` and `effect@4.2.0` with `--ignore-scripts`, outside the worktree | public packages, read only |
| v1.16-owned files | gate 14, step 9, AGENTS.md and the owned docs pages must not change in this phase | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-131-01 | Tampering | `formatDocsBanner` output into `set:html` | low | mitigate | version must match `RELEASE_VERSION_FORM`, count is a `readdirSync` length, URL constant; planted `"1.2.3<b>"` case (`website-facts.mjs`) | closed |
| T-131-02 | Information disclosure | facts module in the client bundle | low | mitigate | imported only in `route-middleware.ts` and `PageTitle.astro` frontmatter; `dist/_astro` grep for the module's names is empty | closed |
| T-131-03 | Spoofing | guessed banner count when `.changeset/` is unreadable | medium | mitigate | `countPendingChanges` throws with no default; planted missing-folder case | closed |
| T-131-04 | Tampering | `packSandbox` deleting outside its sandbox | medium | mitigate | `sandboxRefusal` admits only a sandbox-named direct child of the root, checked before the build and before `rmSync`; 12-case self-check against a non-existent root (review WR-03) | closed |
| T-131-05 | Denial of service | a child process that never exits | low | mitigate | build, pack and tar bounded by `CHILD_TIMEOUT_MS`; the `tsc` child in `compileScratch` bounded by the same 600 s plus a 64 MiB buffer (d970c5242, after the audit found it unbounded) | closed |
| T-131-06 | Spoofing | stale `lib/` packed as "this commit" | medium | mitigate | `pnpm build` runs before any pack; a build failure is a gate problem | closed |
| T-131-07 | Tampering | gate 14 edited while copying its routine | medium | mitigate | `git diff 9d044b70b -- scripts/check-package-install.mjs` empty | closed |
| T-131-08 | Spoofing | a page implying a package is installable from npm | medium | mitigate | notice derived from `packages[].released`; install fence removed from `effect-ui.md`; claims gate enforces notice presence both ways (review WR-01) | closed |
| T-131-09 | Repudiation | notice drifting from the real release state | low | mitigate | no frontmatter flag; `released` read from the CHANGELOG heading | closed |
| T-131-10 | Information disclosure | facts module in the client bundle via the component | low | accept | see Accepted Risks Log (AR-131-01) | closed |
| T-131-11 | Spoofing | stale banner count passing the merge gate | medium | mitigate | pending-change fact family and banner presence rule in `website-claims.mjs`, with planted cases (62 in all) | closed |
| T-131-12 | Denial of service | new claims pattern backtracking | low | mitigate | fixed lookbehind, fixed alternation, no nested quantifier | closed |
| T-131-13 | Spoofing | website fences resolving into `packages/*/src` | high | mitigate | `paths: {}` on both compiles; no root `node_modules/@qadi`; planted src-only self-check (TS2305/TS2724) before the real scan | closed |
| T-131-14 | Elevation of privilege | opt-out or source fallback turning the gate green | high | mitigate | any pack problem exits 1; no skip/exempt/fallback path; the package defect was fixed in the barrel (T-131-20) | closed |
| T-131-15 | Repudiation | CCR-QD-542 colliding with v1.16's | medium | mitigate | reserved via `next-id.mjs`; one row in `spec/README.md` | closed |
| T-131-16 | Tampering | gate 14 or step 9 changed while switching step 25 | medium | mitigate | `git diff 9d044b70b` over both files empty (the T-131-05 fix touches the shared `extract-code-fences.mjs`, not step 9's script) | closed |
| T-131-17 | Tampering | install scripts of the fetched packages | medium | mitigate | `--ignore-scripts`, scratch dir outside the worktree, 2 lockfile entries | closed |
| T-131-18 | Elevation of privilege | a write to npm during the measurement | high | mitigate | only `npm view` and `npm install` recorded; no publish, login or dist-tag | closed |
| T-131-19 | Repudiation | partial run reported as a green `pnpm check` | medium | mitigate | 131-06-SUMMARY quotes the exits as obtained; NPMD-01/03 left Pending on the mutation blocker | closed |
| T-131-20 | Spoofing | fix proven against `src` while packed declarations fail | high | mitigate | RED (18 TS2883) then GREEN (106/106) against the tarballs with `paths: {}`; fix at `effect-ui/src/index.ts:28` | closed |
| T-131-21 | Elevation of privilege | value export making the marker public runtime API | medium | mitigate | type-only group; `test/` diff empty, `surface.test.ts` untouched | closed |
| T-131-22 | Repudiation | contingency withdrawn silently or requirement marked without evidence | medium | mitigate | REQUIREMENTS.md note keeps date, cause, fix and D-19 | closed |
| T-131-23 | Tampering | v1.16-owned file edited to make a gate pass | medium | mitigate | `git diff 9d044b70b` over every owned file empty | closed |
| T-131-24 | Tampering | trial sandbox deleting outside its directory | low | mitigate | the `packSandbox` guard (T-131-04); `.scratch` gitignored and emptied | closed |
| T-131-25 | Repudiation | CCR-QD-541 colliding with v1.16's | low | mitigate | reserved via `next-id.mjs`; one row in `spec/README.md` | closed |
| T-131-SC (01-05, 07) | Tampering | registry installs | high | accept | see Accepted Risks Log (AR-131-02) | closed |
| T-131-SC (06) | Tampering | npm installs for the measurement | high | mitigate | own package and its existing peer only, `--ignore-scripts`, outside the worktree | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-131-01 | T-131-10 | `.astro` frontmatter runs only at build time and `PageTitle.astro` adds no client script; the `dist/_astro` grep is empty | plan 131-03 (decided autonomously under /gsd-autonomous) | 2026-12-05 |
| AR-131-02 | T-131-SC | no plan but 131-06 installs from a registry: packages are packed locally and dependencies symlinked from the existing `node_modules`; no manifest or lockfile changed since `9d044b70b` | plans 131-01..05, 07 (decided autonomously) | 2026-12-05 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 27 rows (26 ids) | 26 | 1 (T-131-05, low, non-blocking) | gsd-security-auditor |
| 2026-12-05 | 27 rows (26 ids) | 27 | 0 | orchestrator: T-131-05 closed by d970c5242 (`tsc` child bounded; spec doc-examples gate 126 blocks compile, oxlint clean, `ETIMEDOUT` branch probed) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05 (decided autonomously under /gsd-autonomous)
