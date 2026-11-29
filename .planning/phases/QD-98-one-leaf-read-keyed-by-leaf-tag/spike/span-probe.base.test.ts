/**
 * The span probe of one side of the keyed read (spike only, never committed into
 * a package): for one read of each port-reading leaf tag it records the span
 * name, the span's attribute map, the number of spans, and the stack frames of a
 * forced port defect, and prints the record as one JSON line between markers.
 */
import { it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import type * as Tracer from "effect/Tracer";
import { makeSubject } from "../src/AuthSubject.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { askActed, askCustom, askRelationship, askSignature, readAttribute } from "../src/PortAccess.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { PORTS, portsLayer } from "../src/Ports.ts";
import { collectingTracer, leafOf } from "./helpers.ts";

const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
const DOC = { id: "doc-1" };
const attributeLeaf = leafOf("HasAttribute", P.hasAttribute("level", M.exists()));
const actedLeaf = leafOf("HasActed", P.hasActed("approved", { scope: "Resource" }));
const notActedLeaf = leafOf("HasNotActed", P.hasNotActed("approved", { scope: "Any" }));
const relationshipLeaf = leafOf("HasRelationship", P.hasRelationship("owner", { depth: 2 }));
const customLeaf = leafOf("HasCustom", P.hasCustom("isOwner", { strict: true }));
const signatureLeaf = leafOf("HasSignature", P.hasSignature("approved", { scope: "Resource", signerRole: "manager" }));

/** Each tag's read under a port answering `answer` or dying, as the side's reads are called. */
const cases = (answer: boolean) => [
  {
    tag: "HasAttribute",
    run: readAttribute("evaluate", alice, attributeLeaf).pipe(
      Effect.provide(portsLayer({ AttributeResolver: scriptedPort(PORTS.AttributeResolver, () => (answer ? PortReply.answer(3) : PortReply.die("probe"))).layer })),
    ),
  },
  {
    tag: "HasActed",
    run: askActed("evaluate", alice, actedLeaf, DOC).pipe(
      Effect.provide(portsLayer({ DecisionHistory: scriptedPort(PORTS.DecisionHistory, () => (answer ? PortReply.answer("Acted") : PortReply.die("probe"))).layer })),
    ),
  },
  {
    tag: "HasNotActed",
    run: askActed("evaluate", alice, notActedLeaf, DOC).pipe(
      Effect.provide(portsLayer({ DecisionHistory: scriptedPort(PORTS.DecisionHistory, () => (answer ? PortReply.answer("NotActed") : PortReply.die("probe"))).layer })),
    ),
  },
  {
    tag: "HasRelationship",
    run: askRelationship(alice, relationshipLeaf, DOC).pipe(
      Effect.provide(portsLayer({ RelationshipResolver: scriptedPort(PORTS.RelationshipResolver, () => (answer ? PortReply.answer("Related") : PortReply.die("probe"))).layer })),
    ),
  },
  {
    tag: "HasCustom",
    run: askCustom(alice, customLeaf, DOC).pipe(
      Effect.provide(portsLayer({ CustomPredicate: scriptedPort(PORTS.CustomPredicate, () => (answer ? PortReply.answer(true) : PortReply.die("probe"))).layer })),
    ),
  },
  {
    tag: "HasSignature",
    run: askSignature(alice, signatureLeaf, DOC).pipe(
      Effect.provide(portsLayer({ SignatureHistory: scriptedPort(PORTS.SignatureHistory, () => (answer ? PortReply.answer([]) : PortReply.die("probe"))).layer })),
    ),
  },
];

/** The frames `Cause.pretty` prints: the span names and the file line of each, with the clone's own path cut off. */
const framesOf = (text: string) =>
  text
    .split("\n")
    .filter((l) => /^\s+at /.test(l))
    .map((l) => l.trim().replace(/\(.*\/packages\//, "(packages/"));

it.effect("span probe", () =>
  Effect.gen(function* () {
    const record: Array<unknown> = [];
    const defects = cases(false);
    for (const [i, c] of cases(true).entries()) {
      const spans: Array<Tracer.Span> = [];
      yield* Effect.exit(c.run.pipe(Effect.provide(Layer.mergeAll(collectingTracer(spans)))));
      const exit = yield* Effect.exit(defects[i]?.run ?? Effect.void);
      record.push({
        tag: c.tag,
        spans: spans.map((s) => ({ name: s.name, attributes: Object.fromEntries(s.attributes) })),
        count: spans.length,
        defect: Exit.isFailure(exit) ? { error: Cause.squash(exit.cause), frames: framesOf(Cause.pretty(exit.cause)) } : "no failure",
      });
    }
    yield* Effect.sync(() => process.stdout.write(`\n<<<SPAN-PROBE>>>${JSON.stringify(record)}<<<END-SPAN-PROBE>>>\n`));
  }));
