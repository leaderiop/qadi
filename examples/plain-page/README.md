# Qadi on a plain, hostile page

A page with no framework that mounts the devtools dock with `mountDevtools` over a fixed set of records and one
gate registry, and then does its best to break it. It is the runnable evidence for the dock island
([ADR-QD-242](../../spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)):
the dock's styles do not leak out or in, it renders under a strict style policy, its keyboard works in a real
browser, the lens finds a guard inside a host component's own shadow root, and axe passes inside the dock's root.

```bash
pnpm build                                          # the packages this consumes
pnpm --filter @qadi/example-plain-page preview      # http://127.0.0.1:3231, under the policy below
pnpm --filter @qadi/example-plain-page check        # what `pnpm check` runs through `pnpm example`
```

The example consumes `@qadi/*` through their `exports` maps against the emitted `lib/`, so `pnpm build` comes first.
`vite preview` serves every response with `Content-Security-Policy: style-src 'self'; script-src 'self'`, which is
never relaxed to make the page render.

## What the page is

- `src/hostile.css`: `* { all: unset; color: red !important; box-sizing: content-box }`, a custom property named like
  one of the dock's tokens, and a 30 px root font size.
- `src/HostWidget.ts`: a custom element with its own open shadow root holding a marker. A guard is registered for it,
  so the lens has to descend into a root it does not own.
- `src/main.ts`: forty-two fixed records (some with a 300-character resource id, and one evaluation seen by the server
  and by the client that disagree), the registry, and the mount. `?hostile=off` drops the stylesheet, and
  `?mount=button` leaves mounting to a host button, so a spec can read a host element before and after.

## What it proves

| Spec | Claim |
| ---- | ----- |
| `e2e/isolation.spec.ts` | The dock's computed styles equal a reference captured without the hostile stylesheet; a host element's computed styles are the same before and after mounting; the pill is `position: fixed` and 36 px high, the open dock `position: fixed`, the bottom separator `cursor: ns-resize`; at a 320 px viewport nothing but the tablist scrolls sideways on any of the seven tabs. |
| `e2e/keyboard.spec.ts` | `Alt+Shift+KeyQ` toggles the dock by code and is ignored inside a host input; the tablist and grid keys work with focus read through the dock's root; every keyboard stop draws a solid 2 px accent ring; Escape returns focus to the `Lens` toggle; the lens outlines the marker in the host widget's shadow root with `pointer-events: none` and the pick's popover takes a pointer. |
| `e2e/a11y.spec.ts` | Axe at WCAG 2.0 and 2.1 A and AA, scoped into the dock's root, in both colour schemes: collapsed, open on each tab, and with the lens popover open. The collapsed pill is an open finding and is marked `test.fail()` (see the ADR's "Chromium findings"). |
| `e2e/csp-and-modal.spec.ts` | The pill, the open dock and the lens overlay render styled under `style-src 'self'` with no violation; a policy violation is observable, so a clean run is not vacuous; a host `showModal()` dialog puts the dock out of reach until it closes (the ADR's "Host modals"). |

Chromium only, one worker, no retries, against the production build on port 3231.
