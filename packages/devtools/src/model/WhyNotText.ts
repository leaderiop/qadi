/**
 * The sentences of a why-not reading, beside the model that holds their values.
 */
import type { InspectNode } from "./Inspect.ts";
import type { WhyNot, WhyNotBlocker, WhyNotBranch } from "./WhyNot.ts";

export interface WhyNotText {
  readonly summary: (denied: Extract<WhyNot, { readonly _tag: "Denied" }>) => string;
  readonly branchLine: (branch: WhyNotBranch) => string;
  readonly branchPath: (branch: WhyNotBranch) => string;
  readonly denied: (leaf: InspectNode) => string;
  readonly neverAsked: (leaf: InspectNode) => string;
  readonly undetermined: (leaf: InspectNode) => string;
  readonly blocker: (blocker: WhyNotBlocker) => string;
  readonly omitted: (denied: Extract<WhyNot, { readonly _tag: "Denied" }>) => string | undefined;
  readonly undisclosed: () => string;
}

export const whyNotText: WhyNotText = {
  summary: () => "",
  branchLine: () => "",
  branchPath: () => "",
  denied: () => "",
  neverAsked: () => "",
  undetermined: () => "",
  blocker: () => "",
  omitted: () => "",
  undisclosed: () => "",
};
