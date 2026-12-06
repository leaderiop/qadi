import { describe, expect, it } from "vitest";
import type { RefusalReason, SqlOutcome } from "../src/playground/engine.js";
import { sqlView, statusLifecycleView, statusRefusedView } from "../src/playground/view.js";

/** Every lifecycle kind, with the sentence 132 shows for it; `running` takes the tab's own. */
const LIFECYCLE = [
  ["loading", "loading", "Loading", "Loading the evaluator..."],
  ["stopped", "stopped", "Stopped", "Evaluation stopped after 3 s. The evaluator restarts on your next run; try a smaller or shallower input."],
  ["crashed", "crashed", "Crashed", "The evaluator crashed. It restarts on your next run."],
  [
    "not-loaded-timeout",
    "not-loaded",
    "Not loaded",
    "The evaluator did not load. Loading took longer than 20 s; check your connection, then choose Retry loading.",
  ],
  [
    "not-loaded-unsupported",
    "not-loaded",
    "Not loaded",
    "The evaluator did not load. This browser does not support Web Workers, which the evaluator needs. Open this page in a current browser.",
  ],
] as const;

describe("statusLifecycleView", () => {
  for (const [kind, state, word, sentence] of LIFECYCLE) {
    it(`${kind} is 132's state, word and sentence`, () => {
      expect(statusLifecycleView(kind, "Compiling...")).toEqual({ state, word, sentence });
    });
  }

  it("running says the tab's own sentence, with the word Running", () => {
    expect(statusLifecycleView("running", "Compiling...")).toEqual({
      state: "running",
      word: "Running",
      sentence: "Compiling...",
    });
    expect(statusLifecycleView("running", "Asking 3 subjects...").sentence).toBe("Asking 3 subjects...");
  });

  it("crashed carries the evaluator's message as mono text, and no other kind does", () => {
    expect(statusLifecycleView("crashed", "Compiling...", "boom").mono).toBe("boom");
    expect(statusLifecycleView("crashed", "Compiling...").mono).toBeUndefined();
    expect(statusLifecycleView("stopped", "Compiling...", "boom").mono).toBeUndefined();
  });
});

describe("statusRefusedView", () => {
  const SENTENCE: Record<RefusalReason, string> = {
    TooLarge: "is too large.",
    NotJson: "is not valid JSON.",
    TooDeep: "is nested too deeply.",
    Malformed: "does not match the expected shape.",
    TooMany: "has too many entries.",
  };

  for (const input of ["policy", "subject", "resource", "action", "subjects", "rows"] as const) {
    for (const [reason, sentence] of Object.entries(SENTENCE) as Array<[RefusalReason, string]>) {
      it(`${input} ${reason} names the field and says nothing was evaluated`, () => {
        const capital = `${input.charAt(0).toUpperCase()}${input.slice(1)}`;
        expect(statusRefusedView({ input, reason, message: "engine words" })).toEqual({
          state: "refused",
          word: "Refused",
          sentence: `${capital} ${sentence} Nothing was evaluated.`,
          mono: "engine words",
        });
      });
    }
  }

  it("an empty message leaves no mono block", () => {
    expect(statusRefusedView({ input: "policy", reason: "NotJson", message: "" }).mono).toBeUndefined();
  });
});

const compiled = (
  text: string,
  params: Array<string | number | boolean | null>,
  constant: "true" | "false" | null = null,
): SqlOutcome => ({ _tag: "Compiled", text, params, constant });

describe("sqlView", () => {
  it("zero parameters says so, and lists none", () => {
    const view = sqlView(compiled("FALSE", [], "false"), "postgres");
    expect(view.fragment?.note).toBe("No parameters.");
    expect(view.fragment?.params).toEqual([]);
    expect(view.fragment?.text).toBe("FALSE");
  });

  it("one parameter is row 1, shown as JSON text and never inside the fragment", () => {
    const view = sqlView(compiled('"authorId" = $1', ["u3"]), "postgres");
    expect(view.fragment?.params).toEqual([{ index: 1, value: '"u3"' }]);
    expect(view.fragment?.text).toBe('"authorId" = $1');
    expect(view.fragment?.text).not.toContain("u3");
  });

  it("many parameters keep their order, 1-based, and every JSON type reads as JSON", () => {
    const view = sqlView(compiled("a IN (?, ?, ?, ?)", ["editor", 42, true, null]), "mysql");
    expect(view.fragment?.params).toEqual([
      { index: 1, value: '"editor"' },
      { index: 2, value: "42" },
      { index: 3, value: "true" },
      { index: 4, value: "null" },
    ]);
  });

  it("a value with quotes and line breaks keeps its exact characters as JSON text", () => {
    const view = sqlView(compiled("a = ?", ['x"\ny']), "sqlite");
    expect(view.fragment?.params[0]?.value).toBe(JSON.stringify('x"\ny'));
  });

  it("each dialect names how it marks parameters", () => {
    expect(sqlView(compiled("a = $1", ["x"]), "postgres").fragment?.note).toBe("Numbered in the text as $1, $2, and so on.");
    expect(sqlView(compiled("a = ?", ["x"]), "mysql").fragment?.note).toBe("Marked ? in the text, in this order.");
    expect(sqlView(compiled("a = ?", ["x"]), "sqlite").fragment?.note).toBe("Marked ? in the text, in this order.");
  });

  it("an always-true and an always-false fragment say so, and any other says nothing", () => {
    expect(sqlView(compiled("TRUE", [], "true"), "postgres").fragment?.constant).toBe(
      "This policy compiles to a condition that is always true: every row passes for this subject.",
    );
    expect(sqlView(compiled("FALSE", [], "false"), "postgres").fragment?.constant).toBe(
      "This policy compiles to a condition that is always false: no row passes for this subject.",
    );
    expect(sqlView(compiled('a = $1', ["x"]), "postgres").fragment?.constant).toBeUndefined();
  });

  it("a compiled answer leaves the status block empty", () => {
    expect(sqlView(compiled("a = $1", ["x"]), "postgres").status).toEqual({ state: "empty", sentence: "" });
  });

  it("not compilable names core's tag and shows core's message, with no fragment", () => {
    const view = sqlView(
      { _tag: "NotCompilable", error: "PolicyNotTranslatable", message: "the policy restricts visible fields" },
      "postgres",
    );
    expect(view.fragment).toBeUndefined();
    expect(view.status).toEqual({
      state: "not-compilable",
      word: "Not compilable",
      sentence:
        "This policy cannot be compiled to SQL: PolicyNotTranslatable. Qadi refuses rather than approximates, because a wrong filter would return rows the policy denies. Edit the policy and run again.",
      mono: "the policy restricts visible fields",
    });
  });

  it("not compilable with an empty message has no mono block, and the tag stays in the sentence", () => {
    const view = sqlView({ _tag: "NotCompilable", error: "MissingAction", message: "" }, "postgres");
    expect(view.status.mono).toBeUndefined();
    expect(view.status.sentence).toContain("MissingAction");
  });

  it("a long tag is cut to 60 characters in the sentence", () => {
    const view = sqlView({ _tag: "NotCompilable", error: "T".repeat(100), message: "" }, "postgres");
    expect(view.status.sentence).toContain(`${"T".repeat(60)}…`);
    expect(view.status.sentence).not.toContain("T".repeat(61));
  });

  it("a refusal shows no fragment, names the field and carries core's message", () => {
    const view = sqlView({ _tag: "Refused", input: "policy", reason: "NotJson", message: "Unexpected end" }, "postgres");
    expect(view.fragment).toBeUndefined();
    expect(view.status).toEqual({
      state: "refused",
      word: "Refused",
      sentence: "Policy is not valid JSON. Nothing was evaluated.",
      mono: "Unexpected end",
    });
  });
});
