# Phase 137 deferred items

## The waterfall can draw a port call as starting `+-1 ms`

- **Found by:** plan 07, in a crop preview of `port-call`.
- **Where:** `packages/devtools/src/model/TraceView.ts` (`offsetMillis: call.at - record.at`) and `TraceText.ts` (`+${ms(...)}`).
- **Why:** the record's `at` is `Clock.currentTimeMillis` (`Lifecycle.ts`); a call's `at` is its span's nanosecond start
  (`PortCalls.ts`). The two clocks can differ by about a millisecond, so the offset can be negative behind a literal `+`.
- **How often:** once in about eight walks of the port story.
- **Not fixed:** it predates the plan and is product code. A write run of the captures refuses a crop that shows `+-`
  (`examples/nextjs-newsroom/e2e/support/Captures.ts`), so no image can hold it.
