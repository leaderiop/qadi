/**
 * The devtools features that produce a verdict of their own, as a closed union.
 *
 * A devtools feature that computes a verdict could drift from the evaluator, and a developer
 * would trust the wrong answer, so every such feature proves agreement with `@qadi/core`'s
 * `evaluate` on one shared corpus (DVMOD-08). `runners.ts` holds a `Record` over this union,
 * so a feature added here without a runner does not compile; a feature that joins in a later
 * phase (why-not, matrix, who-can, impact replay, view-as) is a member added here.
 */
export type AgreementFeature = "simulation";
