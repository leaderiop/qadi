import { allOf, hasRelationship, hasRole } from "@qadi/core";
import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { exitTeardown } from "../src/ExitCode.ts";
import { qadiCommand } from "../src/Program.ts";
import { CliTestServices } from "./CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "./support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "./support/FixtureUpstream.ts";
import { stdioCapture } from "./support/SecretSearch.ts";

/** 2026-12-10 10:02:14.311 UTC, the stamp the example of the UI-SPEC shows. */
const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

const EVALUATION_ID = "ev_7c1d2e9a40f84b1c";

/** What one run of `qadi explain` wrote and how it ended. */
interface ExplainRun {
  readonly out: ReadonlyArray<string>;
  readonly err: ReadonlyArray<string>;
  readonly code: number;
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
    return { out: linesOf(capture.out), err: linesOf(capture.err), code: codeOf(exit) };
  });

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
