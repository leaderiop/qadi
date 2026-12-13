/**
 * The devtools features that produce a verdict of their own, as a closed union.
 *
 * A devtools feature that computes a verdict could drift from the evaluator, and a developer
 * would trust the wrong answer, so every such feature proves agreement with `@qadi/core`'s
 * `evaluate` on one shared corpus (DVMOD-08). `runners.ts` holds a `Record` over this union,
 * so a feature added here without a runner does not compile. A feature that joins in a later
 * phase (why-not, matrix, who-can, impact replay, view-as) is a member added here.
 *
 * - `simulation`: one fixture run of a question.
 * - `whatIf`: the baseline row and each edited row of a sweep.
 * - `replay`: a logged record, replayed.
 * - `remedies`: the input a remedy edit builds, which the table claims decides Allow.
 * - `whyNot`: a why-not reading's sub-runs and verified remedies, each of which is `evaluate`'s.
 * - `pins`: a pin's badge for one corpus question, run through the pin session under fixtures.
 * - `exportTest`: the decision `simulate` records for a question, exported as a test that reproduces it;
 *   the question the text writes is asked of `evaluate`.
 * - `policyDiff`: the loaded and the draft outcome of each question a diff reports (its witnesses and its
 *   failures), each re-asked of `evaluate` under its own policy.
 * - `impactReplay`: the replay source's soundness: each corpus question recorded and seeded, and every `Same`
 *   or `Changed` answer for five seeded drafts of its policy re-asked of `evaluate` on the question's true input.
 * - `matrix`: each corpus question asked as a one-candidate, one-action, one-resource matrix over the question's own ports,
 *   whose one cell is re-asked of `evaluate` for that candidate, action and resource under the same sealed environment.
 * - `whoCan`: each corpus question asked of one `Typed` candidate, whose one row, an allow, a denial or a failure, is
 *   re-asked of `evaluate` for the question's own subject, action and resource.
 * - `faults`: each corpus question asked of `simulate` with every port armed with one fault, whose verdict is re-asked of
 *   `evaluate` over a double written beside the runner; `Slow` is asked only where the question is answered from fixtures.
 * - `sandbox`: each corpus question decided in the sandbox's layer by a `Typed` subject over fixtures, over the snapshot of its own
 *   ports, and over that snapshot with a fault on every port, each row re-asked of `evaluate` for what it answers.
 * - `mcp`: each corpus question asked of the MCP `check` tool's handler in its subject-only form, whose answer (the verdict, a
 *   failure's tag, the duties it owes) is read back and re-asked of `evaluate`; a question with its own ports is not asked.
 */
export type AgreementFeature =
  | "simulation"
  | "whatIf"
  | "replay"
  | "remedies"
  | "whyNot"
  | "pins"
  | "exportTest"
  | "policyDiff"
  | "impactReplay"
  | "matrix"
  | "whoCan"
  | "faults"
  | "sandbox"
  | "mcp";
