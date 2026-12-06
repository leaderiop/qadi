# The renderer spike (temporary)

Nothing in this directory ships. It is outside `src`, outside `files` in `package.json` and outside
`tsconfig.src.json`, so `pnpm pack` and gate 14 never see it, and **the whole directory is deleted
at the verdict** (plan 16 of phase QD-122), together with the three spike devDependencies
(`@axe-core/playwright`, `@playwright/test`, `vite`).

It measures the criteria pre-registered in
`.planning/phases/QD-122-dock-island/spike/criteria.json` (committed before any file here existed).
No file here may change a criterion, a bound or a rule in that file.

## Files

| File | What it is |
| ---- | ---------- |
| `tsconfig.json` | Types for this directory: `pnpm exec tsc -p spike/tsconfig.json` |
| `vite.config.ts` | One library build of one entry in one mode; names the `#ui/dev` resolution per mode with explicit `resolve.conditions` |
| `harness/build.mjs` | Builds every entry in both modes into `dist/<candidate>-<route>-<mode>.js` |
| `harness/run.mjs` | `pnpm spike [-- <playwright args>]`: build, then Playwright |
| `harness/dev-marker.mjs` | Proves the development and production bundles differ in the one way C5 names, before any measurement |
| `harness/partial.mjs`, `partial.d.mts` | The one writer of a partial results file: `{ [scope]: { [name]: value }, notes }` |
| `harness/traffic.ts` | The deterministic record source: a backlog and a rate-controlled live stream paced by animation frames |
| `harness/page.html` | The empty page a bundle is loaded into (served from `http://spike.test/` so storage works) |
| `harness/measure.spec.ts` | The Playwright harness |
| `playwright.config.ts` | Chromium, headless, one worker |
| `effect-ui/Dock.ts` | The Effect UI component: a pure projection of one snapshot, events out |
| `effect-ui/Renderer.ts` | The `IslandRenderer` over the island's real mount, state modules and model; both mount routes |
| `effect-ui/entry.ts`, `entry-element.ts` | The `mountEffect` route and the `defineElement` (`shadow`) route |
| `effect-ui/Shell.stories.test.ts`, `vitest.config.ts` | C3: every listed Story and Play, under `effect/ui/testing`, no DOM |

## Running

```sh
pnpm --filter @qadi/devtools-ui spike:build          # both modes of every entry
node packages/devtools-ui/spike/harness/dev-marker.mjs
pnpm --filter @qadi/devtools-ui spike -- --grep "row elements"
# from the repo root: the package's own `vitest` is a second copy next to `@effect/vitest`'s, and fails to collect
pnpm exec vitest run --config packages/devtools-ui/spike/vitest.config.ts
```

Results go to `.planning/phases/QD-122-dock-island/spike/partial-<candidate>.json`, written by the
harness and never by hand.
