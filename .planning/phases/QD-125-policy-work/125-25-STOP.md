# 125-25 STOP: the replay-source spike missed pre-registered criteria

The verdict is `stops`. It is computed by `.planning/phases/QD-125-policy-work/spike/verdict.mjs` from `criteria.json` and
`results.json` alone (neither edited after its commit), and written to `spike/verdict.json`. The rule (ADR-QD-247,
"Pre-registered criteria"): the source ships if and only if S1 to S5 all pass, and no criterion is retuned after a measurement.

## Missed measures

| Criterion | Scope | Measure | Measured | Bound |
| --------- | ----- | ------- | -------- | ----- |
| S3 | HasRelationship | `calibrated_share` | 0 | `>= 0.9` |
| S3 | HasActed | `calibrated_share` | 0 | `>= 0.9` |
| S3 | HasNotActed | `calibrated_share` | 0 | `>= 0.9` |

The other 15 measures passed (S1: 0 and 0; S2: 0 and 100; S3 `all` 0.6925 and `pairs` 0.3310 and the five other leaf kinds at 1;
S4: 0 and 0; S5: 477.22 ms and 2.26 ms). Records, not judged: `HasAttribute` 0.6262, `HasCustom` 0, `chunk_size` 25.

## What it means

A recorded decision carries no port answers, and the seed has no relationship or history rows, so the replay's port is unwired where
the recorded one answered. `HasRelationship` and `HasActed` calibrate every allowed question and no denied one; `HasNotActed`
neither variant. The seed cannot say "this port answered nothing". Details: ADR-QD-247 "Measured".

## State after this stop

- Plans 26 to 29 are not executed (each plan whose precondition names this file makes no change and writes a "skipped" SUMMARY).
- DVPOL-04 stays Pending.
- No other source, no partial replay and no silent drop of the requirement replaces it. The decision is the owner's.
- BEH-QD-1010 to BEH-QD-1014 and INV-QD-495 are marked stopped pending the owner; the stopped surface (52 lines) applies.
- Pins, export, the diff and coverage are complete and unaffected.
- The candidate as measured is kept at `.planning/phases/QD-125-policy-work/spike/Source.ts.txt`. The spike directory and its
  package script are deleted.
