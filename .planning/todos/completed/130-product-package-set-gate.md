---
title: Persistent check that PRODUCT.md lists exactly the public packages
created: 2026-12-05
resolves_phase: 130
source: 129-VALIDATION.md (FACT-06 manual-only)
---

Phase 129 corrected `apps/website/PRODUCT.md` to list all ten packages, but only a one-off command
(129-05 Task 3) checks that its package names equal `readFacts(root).packages`. PRODUCT.md is not part of the
built site, so the planned claims gate (SGATE-02) will not see it. When planning Phase 130, decide whether the
claims gate (or its self-check) also reads PRODUCT.md's package list against `readFacts`, so FACT-06's
package-set clause gets a persistent guard.

Closed 2026-12-05 by 129 WR-03 (170d00f9): PRODUCT.md no longer restates package names, count or npm status; it points at the homepage's rendered facts, so there is nothing left to guard.
