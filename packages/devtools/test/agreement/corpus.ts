/**
 * The questions every verdict-producing devtools feature is run against.
 *
 * A question is a policy and the input it is asked over: a subject, an action, a resource and
 * the fixture data the ports answer from. `ports`, when present, replaces the fixtures with a
 * layer of its own, which is how a question on a failing port is stated (`scriptedPort`, never a
 * hand-built layer).
 */
import { hasRole } from "@qadi/core";
import type { Policy, PortServices } from "@qadi/core";
import type * as Layer from "effect/Layer";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

export interface Question {
  readonly name: string;
  readonly policy: Policy;
  readonly input: SimulationInput;
  /** Ports that replace the input's fixtures. */
  readonly ports?: Layer.Layer<PortServices>;
}

export const CORPUS: ReadonlyArray<Question> = [
  {
    name: "hasRole editor, held",
    policy: hasRole("editor"),
    input: { subject: { id: "alice", roles: ["editor"] } },
  },
];
