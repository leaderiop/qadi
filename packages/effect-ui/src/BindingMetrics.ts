/**
 * The metrics `@qadi/effect-ui` declares of its own.
 *
 * Declared once here and read through the export (ADR-QD-123): a reader that re-declares a
 * metric with another description reads zero forever, because the registry key includes the
 * description. Package-private and out of the barrel; each is a row of the inspection table in
 * `spec/behaviors/25-inspection.md`. Process-wide, like core's hydration metrics.
 */
import * as Metric from "effect/Metric";

/**
 * Decision fetches refused because their entry named a subject key other than the registry's current one.
 *
 * Moves once per refused entry, in either role: a subject switch leaves the previous subject's
 * entries behind, and the fetcher interrupts them rather than answer for someone else
 * (BEH-QD-891). A count that climbs without a subject switch is a component building its args
 * from a stale key.
 */
export const subjectMismatchesTotal = Metric.counter("qadi_effect_ui_subject_mismatches_total", {
  description: "Decision fetches interrupted because their entry named another subject key than the current one.",
});

/**
 * Page states `readPageState` refused, by the refusal's tag.
 *
 * Moves once per `Fresh` reading, inside `readPageState`, so no caller can skip the count
 * (BEH-QD-896). A climb is a cache or a proxy serving a page whose state is not the one the
 * server wrote, or a deployment mixing builds; every refused page is rendered fresh and every
 * gate on it asks for itself.
 */
export const pageStateRefusalsTotal = Metric.frequency("qadi_effect_ui_page_state_refusals_total", {
  description: "Page states refused whole by readPageState, by the refusal's tag.",
});
