/**
 * The provider's sandbox seam as the island's controller reaches it.
 *
 * `@qadi/react`'s seam is package-private and synchronous, so this wraps `enter` in an `Effect` whose only refusal is the
 * seam's own `NoBinding`, a provider that has unmounted (a React provider keys nothing, so it refuses no subject), and says
 * "no subject yet" as the refusal `SubjectUnknown`. It
 * adds no branch of its own: every other member is the provider's own (ADR-QD-248, INV-QD-478).
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type { ProvidedDevtoolsFeed } from "@qadi/react";
import type { SandboxSeam } from "../sandbox/Sandbox.ts";

/** The provider's override seam, which a feed carries only under `development`. */
export type ProvidedSandbox = NonNullable<ProvidedDevtoolsFeed["sandbox"]>;

/** The neutral seam over a provider's. */
export const reactSandboxSeam = (sandbox: ProvidedSandbox): SandboxSeam => ({
  enter: ({ layer, subject }) => Effect.suspend(() => Effect.fromResult(sandbox.enter({ layer, subject }))),
  leave: sandbox.leave,
  active: sandbox.active,
  yourself: () => {
    const own = sandbox.yourself();
    return own === undefined ? Result.fail("SubjectUnknown") : Result.succeed(own);
  },
  subscribe: sandbox.subscribe,
  reask: sandbox.reask,
});
