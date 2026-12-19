/**
 * The Effect UI binding for Qadi: decisions asked as queries, read through
 * `@qadi/core`.
 *
 * **The list below is the interface** (ADR-QD-099, ADR-QD-230): each module's
 * exports are named, modules in path order and, within a module, values before
 * types. A module's other names are reachable inside the package only: out of the
 * barrel means not importable. Adding a value is a line here, a row in
 * `spec/overview.md` and a line in `test/surface.test.ts`'s value list; adding a
 * type is a line here and a row in `spec/overview.md`, because a type is not a
 * runtime key (AGENTS.md §9).
 */
export { decision, decisions, projectFor } from "./Asking.ts";
export type { ProjectedResource } from "./Asking.ts";
export { decisionLayer } from "./DecisionLayer.ts";
export type { DecisionLayerOptions, SeedSuperseded } from "./DecisionLayer.ts";
export { QadiDecision } from "./DecisionQuery.ts";
export type { DecisionArgs } from "./DecisionQuery.ts";
export { localEvaluation, remoteEvaluation } from "./Evaluation.ts";
export type { DecisionEvaluation } from "./Evaluation.ts";
export { Can, Cannot } from "./Gates.ts";
export type { CannotArms } from "./Gates.ts";
export { PageStateReading, PageStateRefusal, readPageState } from "./PageState.ts";
export type { PageState } from "./PageState.ts";
export { decisionAt, gate, isAllowed, isVisible, visibleOf } from "./Reading.ts";
export type { DeniedOutcome, GateArms } from "./Reading.ts";
export { RecheckDecisions, RecheckOnAdoption } from "./Recheck.ts";
export type { HydrationMarker, StartupRecheck } from "./Recheck.ts";
export { sandboxSeamOf } from "./SandboxReach.ts";
export { QadiSubject, SetSubject, SubjectState, qadiReads, subjectInitialValue } from "./Subject.ts";
