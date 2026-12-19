import { allOf, hasRelationship, hasRole } from "@qadi/core";
import { cliText, dockText, whyNotText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as CliError from "effect/cli/CliError";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { exitTeardown } from "../src/ExitCode.ts";
import { ExplainAnswer } from "../src/mcp/Answers.ts";
import { qadiCommand } from "../src/Program.ts";
import { CliTestServices } from "./CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream, READ } from "./support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "./support/FixtureUpstream.ts";
import { HOSTILE_STRINGS } from "./support/HostileCorpus.ts";
import { assertNoSecret, stdioCapture } from "./support/SecretSearch.ts";

/** 2026-12-10 10:02:14.311 UTC, the stamp the example of the UI-SPEC shows. */
const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

const EVALUATION_ID = "ev_7c1d2e9a40f84b1c";

/** What one run of `qadi explain` wrote and how it ended. */
interface ExplainRun {
  readonly out: ReadonlyArray<string>;
  readonly err: ReadonlyArray<string>;
  readonly code: number;
  /** The refusal's own sentence, which the program's exit writes to stderr; empty for a run that ended well. */
  readonly message: string;
}

const linesOf = (chunks: ReadonlyArray<string>): ReadonlyArray<string> => chunks.join("").split("\n").slice(0, -1);

/** Runs `qadi explain` against the fixture in a zone of UTC, with the fixture's token unless the case sets its own environment. */
const explain = (
  fixture: FixtureUpstream,
  args: ReadonlyArray<string>,
  options: { readonly canColor?: boolean; readonly env?: Record<string, string> } = {},
): Effect.Effect<ExplainRun> =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    const exit = yield* Effect.exit(
      Command.runWith(qadiCommand, { version: "0.0.0" })(["explain", fixture.text, ...args]).pipe(
        Effect.provide(
          Layer.mergeAll(
            CliTestServices,
            capture.layer,
            fixture.fetchLayer,
            ConfigProvider.layer(ConfigProvider.fromEnvRecord(options.env ?? { QADI_TOKEN: FIXTURE_TOKEN })),
            Layer.succeed(TerminalCapabilities.TerminalCapabilities, {
              canColor: options.canColor ?? false,
              canAnimate: false,
              canPrompt: false,
            }),
          ),
        ),
      ),
    );
    return { out: linesOf(capture.out), err: linesOf(capture.err), code: codeOf(exit), message: messageOf(exit) };
  });

const messageOf = (exit: Exit.Exit<unknown, unknown>): string => {
  if (Exit.isSuccess(exit)) return "";
  const failure = Cause.squash(exit.cause);
  return Predicate.hasProperty(failure, CliError.userMessage) ? String(failure[CliError.userMessage]) : "";
};

const codeOf = (exit: Exit.Exit<unknown, unknown>): number => {
  let code = -1;
  exitTeardown(exit, (number) => {
    code = number;
  });
  return code;
};

const withFixture = <A, E>(
  options: FixtureUpstreamOptions,
  body: (fixture: FixtureUpstream) => Effect.Effect<A, E>,
) => Effect.scoped(Effect.flatMap(fixtureUpstream(options), body));

describe("qadi explain", () => {
  it.live("explains a held denial: the decision line, the ids line and the Explanation section", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({
          subject: "alice",
          resource: { id: "doc-1" },
          evaluationId: EVALUATION_ID,
          at: AT,
          policy: allOf([hasRole("member"), hasRelationship("author-of")]),
          roles: ["member"],
        });
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.code).toBe(0);
        const [decision, ids, blank, heading, ...nodes] = run.out;
        expect(decision).toBe(`10:02:14.311  DENY         alice  docs.delete  doc-1  inline  ${EVALUATION_ID}`);
        expect(ids).toMatch(new RegExp(`^evaluation ${EVALUATION_ID} · trace [0-9a-f]{32} · span [0-9a-f]{16}$`));
        expect(blank).toBe("");
        expect(heading).toBe("Explanation");
        // The root is `!` because the fixture's relationship resolver fails closed: the answer could not be established.
        expect(nodes.slice(0, 3)).toEqual([
          "  ! all of  DENY",
          "    ✓ member  ALLOW",
          "    ! the subject is author-of of the resource  DENY",
        ]);
      }),
    ),
  );

  it.live("explains an allow with a ✓ on every node reached and states no denial", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: EVALUATION_ID, at: AT });
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.code).toBe(0);
        expect(run.out[0]).toContain("ALLOW");
        expect(run.out).toContain("Explanation");
        expect(run.out.some((text) => text.startsWith("  ✓ ") && text.endsWith("  ALLOW"))).toBe(true);
      }),
    ),
  );
});

const DENIAL = {
  subject: "alice",
  resource: { id: "doc-1" },
  evaluationId: EVALUATION_ID,
  at: AT,
  policy: allOf([hasRole("member"), hasRelationship("author-of")]),
  roles: ["member"],
} as const;

const REMEDY_WORD = /remed/i;

describe("qadi explain: trace, why not and remedies", () => {
  it.live("prints the Trace as a four-column table when the evaluation made port calls", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.out).toContain(dockText.subViews.trace);
        expect(run.out.some((text) => /^ {2}step\s+starts\s+takes\s+outcome$/.test(text))).toBe(true);
        expect(run.out.some((text) => text.startsWith("  RelationshipResolver · relation=author-of"))).toBe(true);
      }),
    ),
  );

  it.live("prints the evaluate row alone, and no call row, for a decision that asked no port", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: "alice", evaluationId: EVALUATION_ID, at: AT });
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.out).toContain(dockText.subViews.trace);
        expect(run.out.some((text) => text.startsWith("  evaluate ") && text.endsWith("0 port calls"))).toBe(true);
        expect(run.out.some((text) => /^ {2}evaluate\s+\+0 ms\s+0 ms\s+decided$/.test(text))).toBe(true);
      }),
    ),
  );

  it.live("prints Why not for a denial and none for an allow", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: "ev_0000000000000002", at: AT + 1000 });
        const denied = yield* explain(fixture, [EVALUATION_ID]);
        const allowed = yield* explain(fixture, ["ev_0000000000000002"]);
        expect(denied.out).toContain(dockText.subViews.whyNot);
        expect(allowed.out).not.toContain(dockText.subViews.whyNot);
      }),
    ),
  );

  it.live("prints remedies only on the remedies grant's 204, and the plan sentence on stderr first", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.code).toBe(0);
        expect(run.out).toContain(whyNotText.headings.remedies);
        expect(run.err.some((text) => /^Verifying remedies runs \d+ evaluations?, all in this process\.$/.test(text))).toBe(true);
        expect(cliText.remediesPlan(5)).toContain("Verifying remedies runs 5");
      }),
    ),
  );

  it.live("prints no remedies and says no remedy word under a 403 grant", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        fixture.setPermissions([READ]);
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.code).toBe(0);
        expect([...run.out, ...run.err].join("\n")).not.toMatch(REMEDY_WORD);
      }),
    ),
  );

  it.live("prints no remedies and says no remedy word when the server mounts no remedies route", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect([...run.out, ...run.err].join("\n")).not.toMatch(REMEDY_WORD);
      }),
    ),
  );

  it.live("asks for remedies on a denial only, so an allow makes no grant request for them", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: EVALUATION_ID, at: AT });
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.err.join("\n")).not.toMatch(REMEDY_WORD);
        expect(fixture.requests.some((request) => request.url.includes("remedies"))).toBe(false);
      }),
    ),
  );
});

describe("qadi explain: refusals", () => {
  it.live("refuses an id the server does not hold with its sentence, stdout empty, and exits 3", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, ["ev_00000000deadbeef"]);
        expect(run.code).toBe(3);
        expect(run.out).toEqual([]);
        expect(run.message).toBe(cliText.refusals.notRetained("ev_00000000deadbeef", 1));
      }),
    ),
  );

  it.live("exits 3 for a 403, 4 for a closed socket and 5 for a body that is not the wire", () =>
    Effect.gen(function* () {
      const codes: Array<number> = [];
      for (const respond of [
        () => new Response("no", { status: 403 }),
        () => new TypeError("fetch failed"),
        () => new Response("<html>sign in</html>", { status: 200 }),
      ]) {
        const run = yield* withFixture({ respond }, (fixture) => explain(fixture, [EVALUATION_ID]));
        expect(run.out).toEqual([]);
        codes.push(run.code);
      }
      expect(codes).toEqual([3, 4, 5]);
    }),
  );
});

describe("qadi explain: hostile record text", () => {
  it.live.each(HOSTILE_STRINGS)("prints $name with no control byte and no cell over the bound", ({ text }) =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        // Core refuses a colon in a relation name on the wire, so only that character differs in the policy's label.
        yield* fixture.decide({
          subject: text,
          action: text,
          resource: { id: text },
          evaluationId: EVALUATION_ID,
          at: AT,
          policy: allOf([hasRole("member"), hasRelationship(text.replaceAll(":", ";"))]),
          roles: ["member"],
        });
        const run = yield* explain(fixture, [EVALUATION_ID]);
        expect(run.code).toBe(0);
        const over = [...text].slice(0, 257).join("");
        for (const line of run.out) {
          expect(line).not.toMatch(/[\p{Cc}\p{Cf}]/u);
          // Record text is capped at the bound with an ellipsis, so its 257th code point is never written.
          if ([...text].length > 256) expect(line).not.toContain(over);
        }
        if ([...text].length > 256) expect(run.out.some((line) => line.includes("…"))).toBe(true);
      }),
    ),
  );
});

describe("qadi explain: secrets", () => {
  it.live("a run with a token writes it nowhere, served bodies included", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID]);
        assertNoSecret(
          [
            { stream: "stdout", text: run.out.join("\n") },
            { stream: "stderr", text: run.err.join("\n") },
            { stream: "served", text: fixture.bodies.join("\n") },
          ],
          [FIXTURE_TOKEN, `Bearer ${FIXTURE_TOKEN}`],
        );
      }),
    ),
  );
});

/** The answer `--json` printed, decoded with the schema an agent decodes it with. */
const answerOf = (run: ExplainRun) =>
  Effect.gen(function* () {
    expect(run.out).toHaveLength(1);
    return yield* Schema.decodeUnknownEffect(ExplainAnswer)(JSON.parse(run.out[0] ?? ""));
  });

describe("qadi explain --json", () => {
  it.live("prints one line that decodes as an ExplainAnswer, with the decision, the tree, the trace and why not", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID, "--json"]);
        expect(run.code).toBe(0);
        const answer = yield* answerOf(run);
        expect(answer.decision.verdict).toBe("Deny");
        expect(answer.decision.evaluationId).toBe(EVALUATION_ID);
        expect(answer.explanation._tag).toBe("Tree");
        expect(answer.trace._tag).toBe("Timed");
        expect(answer.whyNot._tag).toBe("Denied");
      }),
    ),
  );

  it.live("says the remedies grant was not given as NotGranted under a 403, and an allow's as NotApplicable", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: "ev_0000000000000002", at: AT + 1000 });
        fixture.setPermissions([READ]);
        const denied = yield* answerOf(yield* explain(fixture, [EVALUATION_ID, "--json"]));
        const allowed = yield* answerOf(yield* explain(fixture, ["ev_0000000000000002", "--json"]));
        expect(denied.remedies).toEqual({ _tag: "NotGranted", capability: "remedies" });
        expect(allowed.remedies).toEqual({ _tag: "NotApplicable" });
        expect(allowed.whyNot).toEqual({ _tag: "NotApplicable" });
      }),
    ),
  );

  it.live("reports verified or calibration-refused remedies under the grant, never a bare absence", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const answer = yield* answerOf(yield* explain(fixture, [EVALUATION_ID, "--json"]));
        expect(["Verified", "NotCalibrated", "Refused"]).toContain(answer.remedies._tag);
      }),
    ),
  );

  it.live("writes no colour with --json even on a terminal that has it", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const run = yield* explain(fixture, [EVALUATION_ID, "--json"], { canColor: true });
        expect(run.out.join("\n")).not.toContain("\u001b");
      }),
    ),
  );

  it.live.each(HOSTILE_STRINGS)("prints $name fenced as untrusted text and decodes", ({ text }) =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: text, action: text, resource: { id: text }, evaluationId: EVALUATION_ID, at: AT });
        const run = yield* explain(fixture, [EVALUATION_ID, "--json"]);
        const answer = yield* answerOf(run);
        expect(Array.from(run.out[0] ?? "", (char) => char.charCodeAt(0)).filter((code) => code < 0x20)).toEqual([]);
        expect(answer.decision.subject._tag).toBe("Untrusted");
        expect(answer.decision.subject.text.startsWith("⟦untrusted⟧")).toBe(true);
      }),
    ),
  );
});
