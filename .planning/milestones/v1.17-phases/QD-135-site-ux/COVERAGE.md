# Phase 135 — API coverage

No external API integration: site UX only; the one signal is "API" in Astro's Fonts API, a build-time feature. Fonts, Search, og cards and icons are built locally; no third-party service is called.

The detector's one signal is the word "API" in "Astro's Fonts API" (a build-time framework feature that copies local font files into the site). Fonts are self-hosted from `node_modules`, Search is Starlight's bundled Pagefind index, and the og cards and apple-touch icon are rendered at build by local libraries (`astro-og-canvas` with `canvaskit-wasm`, and `sharp`).

Detector run (planning, 2026-12-07): `cat .planning/phases/QD-135-site-ux/135-*-PLAN.md | node .claude/gsd-core/bin/lib/api-coverage.cjs --json` exited 0 with one signal, verb `(surface)`, noun `api`, on the 135-01 truth about the brand faces. Decided autonomously.
