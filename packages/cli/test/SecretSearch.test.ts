import { describe, expect, it } from "@effect/vitest";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";
import { assertNoSecret, withCapturedOutput } from "./support/SecretSearch.ts";

const SECRET = "hunter2/tok+en=1";

const failureOf = (run: () => void): string => {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
};

describe("assertNoSecret", () => {
  it("passes when no stream holds the secret or an encoding of it", () => {
    assertNoSecret([{ stream: "stdout", text: "decision allowed" }], [SECRET]);
  });

  it("fails on each form of the secret, naming the stream and the offset and never the secret", () => {
    const forms: ReadonlyArray<readonly [string, string]> = [
      ["raw", SECRET],
      ["base64", Buffer.from(SECRET).toString("base64")],
      ["base64url", Buffer.from(SECRET).toString("base64url")],
      ["percent-encoded", encodeURIComponent(SECRET)],
    ];
    for (const [name, form] of forms) {
      const message = failureOf(() => assertNoSecret([{ stream: "stderr", text: `xx${form}` }], ["other", SECRET]));
      expect(message).toContain("secret #1");
      expect(message).toContain("in stderr at offset 2");
      expect(message).toContain(name === "base64url" ? "base64" : name);
      expect(message).not.toContain(SECRET);
      expect(message).not.toContain(form);
    }
  });

  it("finds a base64 form whose padding was dropped", () => {
    const unpadded = Buffer.from("abcd").toString("base64").replace(/=+$/, "");
    expect(failureOf(() => assertNoSecret([{ stream: "served", text: unpadded }], ["abcd"]))).toContain("in served at offset 0");
  });

  it("fails on an empty secret, which would match every stream", () => {
    expect(failureOf(() => assertNoSecret([], [""]))).toContain("secret #0 is empty");
  });
});

describe("withCapturedOutput", () => {
  it.effect("captures stdout, stderr, every console method and the bodies a fixture served", () =>
    Effect.gen(function* () {
      const run = yield* withCapturedOutput(
        Effect.gen(function* () {
          const stdio = yield* Stdio.Stdio;
          yield* Stream.make("to stdout ", new TextEncoder().encode("as bytes")).pipe(Stream.run(stdio.stdout()));
          yield* Stream.make("to stderr").pipe(Stream.run(stdio.stderr()));
          yield* Console.log("a log", { nested: 1 });
          yield* Console.error("an error");
          yield* Console.warn("a warning");
          return "done";
        }),
        { bodies: ["body one", "body two"] },
      );
      const text = (stream: string) => run.captured.find((one) => one.stream === stream)?.text;
      expect(Exit.isSuccess(run.exit)).toBe(true);
      expect(text("stdout")).toBe("to stdout as bytes");
      expect(text("stderr")).toBe("to stderr");
      expect(text("console.log")).toContain("a log");
      expect(text("console.log")).toContain("nested");
      expect(text("console.error")).toBe("an error");
      expect(text("console.warn")).toBe("a warning");
      expect(text("console.info")).toBe("");
      expect(text("served")).toBe("body one\nbody two");
    }),
  );

  it.effect("reads a failing effect as an exit, so a refusal is searched like a success", () =>
    Effect.gen(function* () {
      const run = yield* withCapturedOutput(Effect.fail("refused"));
      expect(Exit.isFailure(run.exit)).toBe(true);
      expect(run.captured.map((one) => one.stream)).toEqual([
        "stdout",
        "stderr",
        "console.log",
        "console.error",
        "console.warn",
        "console.info",
        "console.debug",
        "console.trace",
        "served",
      ]);
    }),
  );
});
