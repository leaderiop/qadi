# Phase 137 deferred items

## The waterfall can draw a port call as starting `+-1 ms`

- **Found by:** plan 07, in a crop preview of `port-call`.
- **Where:** `packages/devtools/src/model/TraceView.ts` (`offsetMillis: call.at - record.at`) and `TraceText.ts` (`+${ms(...)}`).
- **Why:** the record's `at` is `Clock.currentTimeMillis` (`Lifecycle.ts`); a call's `at` is its span's nanosecond start
  (`PortCalls.ts`). The two clocks can differ by about a millisecond, so the offset can be negative behind a literal `+`.
- **How often:** once in about eight walks of the port story.
- **Fixed before plan 08 (CCR-QD-638):** the offset is never below 0. Plan 07 had left it, since it is product code: A write run of the captures refuses a crop that shows `+-`
  (`examples/nextjs-newsroom/e2e/support/Captures.ts`), so no image can hold it.
  status: acknowledged

## In Firefox at 360px one diagram text passes its box

- **Found by:** plan 17, running `e2e/docs.spec.ts` in all three engines through a throwaway config.
- **Where:** `docs.spec.ts`, "diagrams (136 UI review) ... at 360px": `evaluation: — skipped: past its box`.
- **Why left:** a phase 136 test on a page this plan did not touch. The committed config runs `docs.spec.ts` in Chromium only, so no gate
  sees it.
  status: acknowledged

## The showcase link's keyboard test cannot pass in WebKit

- **Found by:** plan 17, running `e2e/landing.spec.ts` in all three engines.
- **Where:** `landing.spec.ts`, "DEVX-02: section 08 ends with one link to the devtools showcase": it presses Tab, and Safari moves to
  links with Alt+Tab. Alt+Tab reaches the link, with the markup from before this plan and after it.
- **Why left:** the committed config runs `landing.spec.ts` in Chromium only.
  status: acknowledged

## The `dock-log` image touches its frame at both sides

- **Found by:** the second visual review (N4, minor). The status dots meet the left edge and the collapse button the right one.
- **Accepted, decided autonomously:** the whole dock is shown and nothing is cut. Give the crop 8px of margin at the next retake.
  status: acknowledged

## The walk's test titles say "walks as written"

- **Found by:** the phase verification. The walk chooses the user by cookie, docks the panel at the side and does not press
  `Evaluate all branches`; the verifier ran that paragraph's policy through the built packages and it answers as the page says.
- **Why left:** each story's own steps and words are driven. The bottom placement has its own tests in `@qadi/devtools-ui`;
  the example's `switch` control is pressed in `examples/nextjs-newsroom/e2e/ssr.spec.ts`.
  status: acknowledged
