/**
 * The hand-made case of each cell of "what an edited answer rests on" (BEH-QD-976, INV-QD-488): a result called
 * verified or useless is so for the real person, and one the dock cannot know says what is not known.
 *
 * The property over the same rule is `WhyNotRemedySound.test.ts`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  CustomPredicate,
  Decided,
  eq,
  fixturePortsLayer,
  hasActed,
  hasAttribute,
  hasCustom,
  hasPermission,
  hasRelationship,
  hasRole,
  hasSignature,
  isAllowed,
  literal,
  not,
  permission,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { capturing } from "../../src/model/Capture.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, live, snapshot } from "../../src/model/SimulationSource.ts";
import type { PreparedSource } from "../../src/model/SimulationSource.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const publish = permission("doc", "publish");
const RESOURCE = { id: "doc-1" };

/** The real person, with every field stated. */
const person = (more: Partial<SimulationInput> = {}, who: Partial<SimulationInput["subject"]> = {}): SimulationInput => ({
  subject: { id: "alice", roles: [], permissions: [], attributes: {}, ...who },
  resource: RESOURCE,
  action: "read",
  attributes: {},
  relationships: [],
  history: [],
  signatures: [],
  ...more,
});

/** What the reader listed in the form, over the replay's bare input. */
type Form = (bare: SimulationInput, truth: SimulationInput) => SimulationInput;
const bare: Form = (input) => input;
const whole: Form = (input, truth) => ({ ...truth, resource: input.resource, action: input.action });
const only = (more: Partial<SimulationInput>): Form => (input) => ({ ...input, ...more });

type Mode = "fixtures" | "live" | "snapshot";

/** The record of `truth`'s denial, asked again under `mode`: the single remedies' lines, and what evaluate-all lacks. */
const ask = (policy: Policy, truth: SimulationInput, mode: Mode, form: Form = bare) =>
  Effect.gen(function* () {
    // The host's stores hold `truth`'s rows, and no custom predicate there is true.
    const host = fixturePortsLayer({
      AttributeResolver: { answers: truth.attributes ?? {} },
      RelationshipResolver: { answers: truth.relationships ?? [] },
      DecisionHistory: { answers: truth.history ?? [] },
      SignatureHistory: { answers: truth.signatures ?? [] },
      CustomPredicate: { layer: Layer.succeed(CustomPredicate, { evaluate: () => Effect.succeed(false) }) },
    });
    const made = yield* simulate(policy, truth, { source: live(host) });
    if (made._tag !== "Decided" || isAllowed(made.decision)) return assert.fail("expected a denial");
    const entry = entryOf(
      decisionRecord({ policy, resource: RESOURCE, action: "read", outcome: new Decided({ decision: made.decision }) }),
    );
    const reading = whyNot(entry);
    const replay = replayInput(entry);
    if (reading._tag !== "Denied" || replay._tag !== "Replayable") return assert.fail("expected a replayable denial");
    const recorder = capturing(host);
    const input = form(replay.input, truth);
    const asLive: PreparedSource = { _tag: "Ready", source: live(recorder.layer), captured: undefined };
    // A snapshot holds what a live run asked.
    if (mode === "snapshot") yield* verifyRemedies(entry, reading, input, asLive);
    const source: PreparedSource =
      mode === "fixtures"
        ? { _tag: "Ready", source: fixtures, captured: undefined }
        : mode === "live"
          ? asLive
          : { _tag: "Ready", source: snapshot(yield* recorder.answers), captured: undefined };
    const report = yield* verifyRemedies(entry, reading, input, source);
    if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
    const all = yield* evaluateAllBranches(entry, reading, input, source);
    if (all._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${all._tag}`);
    return {
      lines: report.remedies
        .filter((remedy) => remedy.kind === "single")
        .map((remedy) => [remedy.label, whyNotText.remedyResult(remedy.result)]),
      unsupplied: all.unsupplied.map((one) => one.fields),
    };
  });

/** The line of the single remedy `label`, or `undefined` when it is not listed. */
const lineOf = (policy: Policy, truth: SimulationInput, label: string, mode: Mode, form?: Form) =>
  Effect.map(ask(policy, truth, mode, form), ({ lines }) => lines.find(([one]) => one === label)?.[1]);

const VERIFIED = "✓ verified: this would allow";
const USELESS = "does not suffice: still Deny";
const ROLE = "the permissions and other roles your application gives a role are not known here";
const DERIVED = "the relationships your store derives from an added one are not known here";

const OWNER = "with relationship owner on doc-1";

describe("an edit is run under every source (CR-04)", () => {
  for (const mode of ["live", "snapshot"] as const) {
    it.effect(`the exact fix of a relationship is verified, ${mode}`, () =>
      Effect.gen(function* () {
        assert.strictEqual(yield* lineOf(hasRelationship("owner"), person(), OWNER, mode), VERIFIED);
      }));
  }

  it.effect("and of an event and a signature, live", () =>
    Effect.gen(function* () {
      const event = yield* lineOf(hasActed("submitted"), person(), "with event submitted on doc-1", "live");
      const signed = yield* lineOf(hasSignature("approved"), person(), "with signature approved on doc-1", "live");
      assert.deepStrictEqual([event, signed], [VERIFIED, VERIFIED]);
    }));

  it.effect("an added signature is matched as core matches one: a plain one is not a manager's", () =>
    Effect.gen(function* () {
      const policy = allOf([hasSignature("approved"), hasSignature("approved", { signerRole: "manager" })]);
      const { lines } = yield* ask(policy, person(), "live");

      assert.deepStrictEqual(lines.sort(), [
        ["with signature approved as manager on doc-1", VERIFIED],
        ["with signature approved on doc-1", USELESS],
      ]);
    }));

  it.effect("and an added event answers its own name only", () =>
    Effect.gen(function* () {
      const policy = allOf([hasActed("submitted"), hasActed("approved", { scope: "Any" })]);
      const { lines } = yield* ask(policy, person(), "live");

      assert.deepStrictEqual(lines.map(([, line]) => line), [USELESS, USELESS]);
    }));

  it.effect("a relationship typed in the form that the source does not hold is still offered", () =>
    Effect.gen(function* () {
      const typed = only({ relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }] });

      assert.strictEqual(yield* lineOf(hasRelationship("owner"), person(), OWNER, "live", typed), VERIFIED);
    }));
});

describe("a resolver attribute never makes the subject's own known (CR-05)", () => {
  const GRANT = "with permission doc:publish";
  const teamOnly = only({ attributes: { team: "news" } });

  it.effect("a granted permission is not verified while the subject's attributes are unlisted", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), not(hasAttribute("suspended", eq(literal(true))))]);
      const truth = person({ attributes: { team: "news" } }, { attributes: { suspended: true } });

      assert.strictEqual(
        yield* lineOf(policy, truth, GRANT, "fixtures", teamOnly),
        "○ not certain: would allow if nothing in subject attributes refuses. " +
          "The record does not carry subject attributes.",
      );
    }));

  it.effect("and evaluate-all names them", () =>
    Effect.gen(function* () {
      const policy = allOf([hasRole("x"), hasAttribute("dept", eq(literal("news")))]);
      const truth = person({ attributes: { team: "news" } }, { attributes: { dept: "news" } });

      const { unsupplied } = yield* ask(policy, truth, "fixtures", teamOnly);

      assert.deepStrictEqual(unsupplied, [["subject attributes"]]);
    }));
});

describe("what an added role brings is not known (CR-06)", () => {
  const EDITOR = "with role Editor";

  it.effect("so a permission it may grant leaves 'with role' uncertain, the whole form listed", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), hasRole("Editor")]);

      assert.strictEqual(
        yield* lineOf(policy, person(), EDITOR, "fixtures", whole),
        `○ not certain: still Deny, but ${ROLE}.`,
      );
    }));

  it.effect("and a permission it may grant beneath a not leaves an allow uncertain", () =>
    Effect.gen(function* () {
      const policy = allOf([not(hasPermission(publish)), hasRole("Editor")]);

      assert.strictEqual(
        yield* lineOf(policy, person(), EDITOR, "fixtures", whole),
        "○ not certain: would allow if nothing an added role brings refuses. " +
          "The permissions and other roles your application gives a role are not known here.",
      );
    }));

  it.effect("the role that alone is asked for stays verified", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* lineOf(hasRole("Editor"), person(), EDITOR, "fixtures"), VERIFIED);
    }));
});

describe("what an added row may bring with it is not known (D-37)", () => {
  for (const mode of ["fixtures", "live"] as const) {
    it.effect(`a store may derive a relationship from the added one, ${mode}`, () =>
      Effect.gen(function* () {
        const policy = allOf([hasRelationship("viewer"), hasRelationship("owner")]);

        assert.strictEqual(
          yield* lineOf(policy, person(), OWNER, mode, mode === "fixtures" ? whole : bare),
          `○ not certain: still Deny, but ${DERIVED}.`,
        );
      }));
  }

  it.effect("a custom predicate may read a store the added event is not in", () =>
    Effect.gen(function* () {
      const policy = allOf([not(hasCustom("reviewedTwice")), hasActed("approved")]);

      assert.strictEqual(
        yield* lineOf(policy, person(), "with event approved on doc-1", "live", whole),
        "○ not certain: would allow if nothing a custom predicate reads refuses. " +
          "What a custom predicate reads is not known here.",
      );
    }));

  it.effect("with a role added over fixtures, both reasons are named", () =>
    Effect.gen(function* () {
      const policy = allOf([not(hasCustom("p")), hasRole("Editor")]);

      assert.strictEqual(
        yield* lineOf(policy, person(), "with role Editor", "fixtures"),
        "○ not certain: would allow if nothing an added role brings and nothing a custom predicate reads refuses. " +
          "The permissions and other roles your application gives a role are not known here. " +
          "What a custom predicate reads is not known here.",
      );
    }));
});
