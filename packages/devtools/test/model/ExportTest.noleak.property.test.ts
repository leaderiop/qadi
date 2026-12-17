/**
 * An exported text holds nothing a projection erased (INV-QD-493, T-125-07).
 *
 * The method is core's `Redaction.property.test.ts` sentinel scan, run through the export: planted
 * values sit in the resource fields a redaction erases, in a trace's reason and in a snapshot's
 * captured answers; each record is projected by `redactRecord` before the
 * export sees it; every source kind is exported from what the projection left; and no erased
 * sentinel is in any text or placeholder. A control reads the other way: a value the allowlist keeps
 * does reach the text, so a test that erased everything could not pass it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FastCheck from "fast-check";
import {
  Decided,
  Deny,
  ResourceRedaction,
  StoredRecord,
  allOf,
  exists,
  hasResourceAttribute,
  makeSubjectId,
  redactRecord,
  redaction,
} from "@qadi/core";
import type { Policy, Redaction } from "@qadi/core";
import { emptyAnswers } from "../../src/model/Capture.ts";
import type { CapturedAnswers } from "../../src/model/Capture.ts";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import type { ExportedTest } from "../../src/model/ExportTest.ts";
import { PinOrigin, makePin } from "../../src/model/Pins.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { NO_FAULTS } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationQuestion } from "../../src/model/SimulationSession.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

/** What a scenario plants, as ASCII so a quote or an escape cannot hide it. */
interface Sentinels {
  readonly id: string;
  readonly owner: string;
  readonly secret: string;
  readonly title: string;
  readonly captured: string;
}

const sentinelsOf = (n: number): Sentinels => ({
  id: `ZQSENTINELID${String(n)}x`,
  owner: `ZQSENTINELOWNER${String(n)}x`,
  secret: `ZQSENTINELSECRET${String(n)}x`,
  title: `ZQKEPTTITLE${String(n)}x`,
  captured: `ZQSENTINELCAPTURED${String(n)}x`,
});

type Planted = "id" | "owner" | "secret" | "title";

/** The redactions generated, each with what it erases and keeps of the planted resource fields. */
interface RedactionCase {
  readonly name: string;
  readonly redaction: Redaction;
  readonly erases: ReadonlyArray<Planted>;
  readonly keeps: ReadonlyArray<Planted>;
}

const paths = (...listed: ReadonlyArray<string>): Redaction =>
  redaction({ resource: ResourceRedaction.Paths({ paths: listed }) });

const redactionCases: ReadonlyArray<RedactionCase> = [
  { name: "title only", redaction: paths("title"), erases: ["id", "owner", "secret"], keeps: ["title"] },
  { name: "title and id", redaction: paths("title", "id"), erases: ["owner", "secret"], keeps: ["title", "id"] },
  {
    name: "id only",
    redaction: redaction({ resource: ResourceRedaction.IdOnly() }),
    erases: ["owner", "secret", "title"],
    keeps: ["id"],
  },
  { name: "nothing", redaction: paths(), erases: ["id", "owner", "secret", "title"], keeps: [] },
  {
    name: "whole resource, attributes dropped",
    redaction: redaction({ subjectAttributes: "Dropped" }),
    erases: [],
    keeps: ["id", "owner", "secret", "title"],
  },
];

/** A policy that reads two of the planted fields without naming either value, so the policy holds no sentinel. */
const reads: Policy = allOf([hasResourceAttribute("owner", exists()), hasResourceAttribute("secret", exists())]);

const delivered = (entry: StoredRecord["record"], redacted: Redaction): TimelineEntry =>
  entryOf(new StoredRecord({ environment: "Server", record: redactRecord(redacted, entry) }));

interface Scenario {
  readonly sentinels: Sentinels;
  readonly chosen: RedactionCase;
}

const scenarios = FastCheck.tuple(FastCheck.nat({ max: 99_999 }), FastCheck.constantFrom(...redactionCases)).map(
  ([n, chosen]): Scenario => ({ sentinels: sentinelsOf(n), chosen }),
);

/** The sources a scenario delivers, and the captured answers its snapshot question held. */
const sourcesOf = (scenario: Scenario) =>
  Effect.gen(function* () {
    const { sentinels, chosen } = scenario;
    const resource = { id: sentinels.id, owner: sentinels.owner, secret: sentinels.secret, title: sentinels.title };
    const outcome = yield* simulate(reads, { subject: { id: "alice" }, action: "read", resource }, { clock: "deterministic" });
    const allowed = delivered(
      decisionRecord({ policy: reads, subjectId: "alice", action: "read", resource, outcome }).record,
      chosen.redaction,
    );
    // A denial whose trace reason names the resource id, which a projection that erases the id scrubs.
    const denied = delivered(
      decisionRecord({
        policy: reads,
        subjectId: "alice",
        action: "read",
        resource,
        outcome: new Decided({
          decision: new Deny({
            evaluationId: "ev-1",
            subjectId: makeSubjectId("alice"),
            durationMillis: 1,
            trace: {
              policyTag: "HasResourceAttribute",
              allowed: false,
              reason: `'${sentinels.id}' has no owner`,
              children: [],
              obligations: [],
            },
          }),
        }),
      }).record,
      chosen.redaction,
    );
    const entries = [allowed, denied];
    // A pin made from a question run against a snapshot: the question's captured answers hold a
    // sentinel, and the pin keeps the question and never the answers.
    const captured: CapturedAnswers = {
      ...emptyAnswers,
      AttributeResolver: new Map([["alice dept", { _tag: "Answered", value: sentinels.captured }]]),
    };
    const pins = entries.flatMap((entry): ReadonlyArray<Pin> => {
      const replay = replayInput(entry);
      if (replay._tag !== "Replayable") return [];
      const question: SimulationQuestion = { policy: replay.policy, input: replay.input, seed: entry, source: "Snapshot", faults: NO_FAULTS };
      const made = makePin(
        1,
        {
          policy: question.policy,
          input: question.input,
          source: question.source,
          name: undefined,
          origin: PinOrigin.Simulator(),
          unseeded: replay.unseeded.map(({ key }) => key),
        },
        0,
      );
      return made._tag === "Pinned" ? [{ ...made.pin, expectation: "Allow" }] : [];
    });
    return { entries, pins, captured };
  });

/** Every text and placeholder an export holds, as one string a sentinel scan reads. */
const surfaceOf = (answer: ExportedTest): string =>
  answer._tag === "Exported" ? `${answer.text}\n${JSON.stringify(answer.placeholders)}` : "";

const RUNS = 200;
const SEED = 20_261_209;

describe("an exported text holds no erased value, for generated records (INV-QD-493)", () => {
  it.effect("no erased sentinel is in any text or placeholder of any source kind", () =>
    Effect.gen(function* () {
      const samples = FastCheck.sample(scenarios, { numRuns: RUNS, seed: SEED });
      let kept = 0;
      let exported = 0;
      for (const scenario of samples) {
        const { entries, pins, captured } = yield* sourcesOf(scenario);
        const sources = [
          ...entries.map((entry) => ExportSource.Decision({ entry })),
          ...pins.map((pin) => ExportSource.Pin({ pin })),
          ExportSource.Pins({ pins }),
        ];
        for (const source of sources) {
          const answer = yield* exportTest(source);
          const surface = surfaceOf(answer);
          if (answer._tag === "Exported") exported += 1;
          for (const erased of scenario.chosen.erases) {
            assert.notInclude(surface, scenario.sentinels[erased], `${scenario.chosen.name}: ${erased}`);
          }
          assert.notInclude(surface, scenario.sentinels.captured, `${scenario.chosen.name}: a captured answer`);
          for (const keeps of scenario.chosen.keeps) if (surface.includes(scenario.sentinels[keeps])) kept += 1;
        }
        // The control that the planted answer was really there to leak.
        assert.strictEqual(captured.AttributeResolver.size, 1);
      }
      assert.isAbove(exported, RUNS, "the scan reads exported texts, not refusals");
      assert.isAbove(kept, 0, "control: a value the allowlist keeps does reach the text");
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it can exceed the default five seconds.
    60_000,
  );

  it.effect("control: an erased owner is a stand-in, so the sentinel is replaced and not dropped silently", () =>
    Effect.gen(function* () {
      const sentinels = sentinelsOf(1);
      const only = redactionCases[0];
      if (only === undefined) return;
      const { entries } = yield* sourcesOf({ sentinels, chosen: only });
      const [entry] = entries;
      if (entry === undefined) return;
      const answer = yield* exportTest(ExportSource.Decision({ entry }));
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(
        answer.placeholders.filter(({ kind }) => kind === "Erased").map(({ path }) => path),
        ["resource.owner", "resource.secret"],
      );
      assert.include(answer.text, "owner: stand_in_1,");
    }),
  );
});
