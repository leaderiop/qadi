import { pinsText, runPins } from "@qadi/devtools";
import type { CatalogueWire, Pin, PinRow } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Tool from "effect/ai/Tool";
import type { Upstream } from "../Upstream.ts";
import { AssertionsAnswer, ToolRefusal } from "./Answers.ts";
import { requireGrants } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations, untrusted } from "./Untrusted.ts";

/**
 * The `run_assertions` tool: do the team's pinned expectations still hold (DVMCP-01).
 *
 * It takes no parameter: the pins are the file the server was started with (`--pins`), read once at startup, and each runs as a
 * sealed simulation over its own fixtures, so what an agent cannot do is choose what is run or against what.
 */
export const runAssertions = Tool.make("run_assertions", {
  description: `${MCP_PREAMBLE} Run the pins file this server was started with (--pins): each pinned question is evaluated by the evaluator the server itself runs, sealed and over the pin's own fixtures, and holds or does not hold the verdict it expects. Answers the tally, the pins that did not hold with what they got, and the pins that could not run. A failed evaluation is an error and never a denial. Answers NoPinsFile when the server was started without a pins file.`,
  parameters: Tool.EmptyParams,
  success: AssertionsAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/** A pin that did not hold: what it expected, and the dock's word for what it got with the detail of an allow or of a failure. */
const failureOf = (row: PinRow): AssertionsAnswer["failures"] => {
  const { expectation } = row.pin;
  if (row.assertion !== "Fail" || expectation === undefined) return [];
  const detail =
    row.badge._tag === "Failed" ? pinsText.failed(row.badge.error) : pinsText.allowedDetail(row.badge);
  return [
    {
      id: row.pin.id,
      label: untrusted(row.pin.label, "label"),
      expected: expectation,
      got: pinsText.stateTag(row.badge),
      ...(detail === undefined ? {} : { detail: untrusted(detail, "reason") }),
    },
  ];
};

/** A pin that was not run, with the dock's sentence for why: neither a pass nor a failure. */
const unresolvedOf = (row: PinRow): AssertionsAnswer["unresolved"] =>
  row.badge._tag === "Unresolved"
    ? [{ id: row.pin.id, label: untrusted(row.pin.label, "label"), reason: untrusted(pinsText.unresolved(row.badge.reason), "reason") }]
    : [];

/**
 * The handler of `run_assertions`: `read` first, then the pins through the pins model, and nothing else.
 *
 * Every verdict is `@qadi/devtools`' `runPins`, the run the dock's pin session makes of each pin (ADR-QD-004): a pin that holds,
 * does not hold, failed or could not run is the model's word, never decided here. Nothing is written, so the pins file is
 * never touched after it was read, and a named pin resolves through the catalogue's policies or stays unresolved.
 */
export const assertionsHandler =
  (upstream: Upstream, catalogue: CatalogueWire | undefined, pins: ReadonlyArray<Pin> | undefined) =>
  (): Effect.Effect<AssertionsAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "run_assertions");
      if (pins === undefined) return yield* Effect.fail<ToolRefusal>({ _tag: "NoPinsFile" });
      const run = yield* runPins(pins, catalogue?.policies);
      return {
        _tag: "AssertionsAnswer",
        summary: pinsText.tally(run.tally),
        tally: run.tally,
        failures: run.rows.flatMap(failureOf),
        unresolved: run.rows.flatMap(unresolvedOf),
      };
    });
