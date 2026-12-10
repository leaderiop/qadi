/**
 * A host query keyed on the shared subject is asked once however a sandbox comes and goes (CR-C-01, BEH-QD-1034).
 *
 * `QadiSubject` is the page's real subject for the whole of a development sandbox: only the binding's own entries (the
 * gates, `decision`, `decisions`) follow the sandbox, through the private asking subject. So a component's own query,
 * keyed on `reads.qadiSubject`, is never moved by a sandbox that starts, switches, holds or ends.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, GatePolicy, SubjectKey, gateKeyOf, makeGateRegistry, makeSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component, Query } from "effect/ui";
import { TestHost, TestQuery } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { sandboxSeamOf } from "../src/SandboxReach.ts";
import { qadiReads, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { catalog, stateOf } from "./fixtures/Policies.ts";

/** What the page's own query is asked, by subject key. */
class HostQuery extends Query.Service<HostQuery>()("test/HostQuery", {
  args: { subject: SubjectKey },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
  idleTimeToLive: "1 minute",
}) {}

const carol = makeSubject({ id: "carol", roles: ["editor"] });
const dave = makeSubject({ id: "dave" });
const erin = makeSubject({ id: "erin" });

/** A page with one query of its own keyed on the page's subject, and one `Can` the sandbox decides. */
const hostPage = Component.define({
  name: "HostPage",
  model: Schema.Number,
  message: Schema.Never,
  reads: qadiReads,
  queries: {
    host: {
      query: HostQuery,
      args: ($: { readonly reads: { readonly qadiSubject: SubjectState } }) =>
        $.reads.qadiSubject === undefined ? undefined : { subject: $.reads.qadiSubject.key },
      restore: false,
      dropPrevious: true,
    },
  },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("div").children(
      h.el("span").children(`host=${h.reads.qadiSubject?.key ?? "none"}`),
      Can(h, {
        props: { policy: catalog.ref("readDoc") },
        view: ({ render }) =>
          h.el("em").children(render({ allowed: () => "allowed", denied: () => "denied", pending: () => "…" }) ?? ""),
      }),
    ),
});

describe("a host query keyed on QadiSubject across a sandbox", () => {
  it.effect("is fetched exactly once across start, switch, hold and leave, the sandbox's own gate answering throughout", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const real = yield* stateOf(dave);
      const fetched: Array<string> = [];
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(hostPage, {});
        yield* TestHost.settle;
        const live = root.text();
        const seam = sandboxSeamOf(gates);
        if (seam === undefined) return yield* Effect.die("no seam");
        yield* seam.enter({ layer: EvaluationServicesNone, subject: carol });
        yield* TestHost.settle;
        const started = root.text();
        yield* seam.enter({ layer: EvaluationServicesNone, subject: erin });
        yield* TestHost.settle;
        const switched = root.text();
        const key = Option.getOrThrow(gateKeyOf(GatePolicy.Ref({ ref: catalog.ref("readDoc") }), undefined));
        seam.reask(key);
        yield* TestHost.settle;
        yield* TestClock.adjust("20 millis");
        yield* TestHost.settle;
        seam.leave();
        yield* TestHost.settle;
        return { live, started, switched, left: root.text() };
      }).pipe(
        Effect.scoped,
        Effect.provide(
          Layer.mergeAll(
            decisionLayer(catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone), gates }),
            HostQuery.toLayer(({ subject }) => Effect.sync(() => (fetched.push(subject), "answer"))),
            TestQuery.layer(),
          ).pipe(
            Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(real)] })),
            Layer.provideMerge(TestHost.layer()),
          ),
        ),
      );
      // The page's own key is the real subject's throughout, and the gate's verdict is the sandbox's, then the real one.
      assert.deepStrictEqual(seen, {
        live: `host=${real.key}denied`,
        started: `host=${real.key}allowed`,
        switched: `host=${real.key}denied`,
        left: `host=${real.key}denied`,
      });
      assert.deepStrictEqual(fetched, [real.key]);
    }),
  );
});
