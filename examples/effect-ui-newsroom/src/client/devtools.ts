/**
 * What the browser hands the dock: the decision stream of the server's devtools route, and the gate
 * registry the client's decision layer registers its gates in.
 *
 * The stream is opened as whoever holds the session cookie when the page loads, and `devtools:read`
 * guards it, so a viewer without the permission sees the dock's refusal card and a viewer who signs in
 * afterwards reloads to read the server's half. The registry is the same object `decisionLayer({ gates })`
 * receives, which is what lets the Guards tab list the page's gates.
 *
 * The Guards tab lists a guard under the question it asks, and an Effect UI gate has no atom set to read
 * the asked questions from, so the questions are derived from the gates themselves: each gate registers
 * its policy as a reference, the catalog resolves it, and one question stands for every gate that asks it.
 */
import { GatePolicy, describeDecodeRefusal, gateKeyOf } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import { sourceFromStream } from "@qadi/devtools";
import type { MountDevtoolsOptions } from "@qadi/devtools-ui";
import { devtoolsPath } from "@qadi/http";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Option from "effect/Option";
import { catalog, policies } from "../domain/policies.ts";

/** The questions the registered gates ask, once each: a gate whose reference the catalog does not resolve asks none. */
const questionsOf = (gates: GateRegistry) => () => {
  const seen = new Set<string>();
  return gates.instances().flatMap((instance) => {
    if (!GatePolicy.$is("Ref")(instance.policy)) return [];
    const policy = catalog.resolve(instance.policy.ref);
    if (Option.isNone(policy)) return [];
    const key = Option.getOrUndefined(gateKeyOf(instance.policy, instance.resource));
    if (key !== undefined) {
      if (seen.has(key)) return [];
      seen.add(key);
    }
    return [{ policy: policy.value, resource: instance.resource }];
  });
};

/** The dock's inputs for one page: held at module scope by the caller, because the model compares them by identity. */
export const devtoolsOptionsOf = (gates: GateRegistry): MountDevtoolsOptions => ({
  source: sourceFromStream({
    url: devtoolsPath("decisions"),
    // Same-origin, so fetch's default credentials send the session cookie.
    httpClient: FetchHttpClient.layer,
    // A frame that does not decode is one row lost, never the stream.
    onMalformed: (frame, refusal) => {
      console.warn(`qadi: dropped a frame: ${describeDecodeRefusal(refusal)}`, frame.slice(0, 120));
    },
  }),
  gates,
  questions: questionsOf(gates),
  catalogue: { policies },
});
