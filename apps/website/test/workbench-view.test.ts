import { describe, expect, it } from "vitest";
import type { AssertionsOutcome, RefusalReason, SqlOutcome } from "../src/playground/engine.js";
import {
  assertionsEmptyView,
  assertionsRunningView,
  assertionsView,
  sqlView,
  statusLifecycleView,
  statusRefusedView,
} from "../src/playground/view.js";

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

type Verdict = "Allow" | "Deny";
type AssertedRow = Extract<AssertionsOutcome, { readonly _tag: "Asserted" }>["rows"][number];

const decided = (index: number, verdict: Verdict): AssertedRow => ({
  _tag: "RowDecided",
  index,
  verdict,
  reason: verdict === "Deny" ? "no role" : null,
});

const asserted = (...rows: ReadonlyArray<AssertedRow>): AssertionsOutcome => ({ _tag: "Asserted", rows: [...rows] });

describe("assertionsView counts", () => {
  it("one matching row is 'The row matches.', and three are 'All 3 rows match.'", () => {
    expect(assertionsView(["Allow"], asserted(decided(0, "Allow"))).status).toEqual({
      state: "answered",
      sentence: "The row matches.",
    });
    expect(
      assertionsView(["Allow", "Deny", "Allow"], asserted(decided(0, "Allow"), decided(1, "Deny"), decided(2, "Allow")))
        .status.sentence,
    ).toBe("All 3 rows match.");
  });

  it("names each non-zero group, in order: differs, refused, failed", () => {
    const outcome = asserted(
      decided(0, "Allow"),
      decided(1, "Deny"),
      decided(2, "Deny"),
      { _tag: "RowRefused", index: 3, input: "subject", reason: "NotJson", message: "bad" },
      { _tag: "RowFailed", index: 4, error: "MissingAction", message: "" },
    );
    expect(assertionsView(["Allow", "Deny", "Allow", "Allow", "Allow"], outcome).status.sentence).toBe(
      "2 of 5 rows match. 1 differs. 1 refused. 1 failed.",
    );
  });

  it("two differs read '2 differ.' and zero groups are left out", () => {
    const view = assertionsView(
      ["Allow", "Allow", "Deny"],
      asserted(decided(0, "Deny"), decided(1, "Deny"), decided(2, "Deny")),
    );
    expect(view.status.sentence).toBe("1 of 3 rows match. 2 differ.");
    expect(view.status.sentence).not.toMatch(/refused|failed/);
  });

  it("only refused and only failed rows are counted on their own", () => {
    const refused: AssertedRow = { _tag: "RowRefused", index: 0, input: "subject", reason: "TooLarge", message: "" };
    const failed: AssertedRow = { _tag: "RowFailed", index: 1, error: "E", message: "m" };
    expect(assertionsView(["Allow", "Allow"], asserted(refused, failed)).status.sentence).toBe(
      "0 of 2 rows match. 1 refused. 1 failed.",
    );
  });

  it("the count line holds fixed words and counts, never visitor text", () => {
    const failed: AssertedRow = { _tag: "RowFailed", index: 0, error: "Visitor tag", message: "Visitor message" };
    expect(assertionsView(["Allow"], asserted(failed)).status.sentence).not.toMatch(/Visitor/);
  });
});

describe("assertionsView rows", () => {
  it("two identical rows are two row views, each marked and both counted", () => {
    const view = assertionsView(["Allow", "Allow"], asserted(decided(0, "Deny"), decided(1, "Deny")));
    expect(view.rows).toHaveLength(2);
    expect(view.rows[0]).toEqual({ ...view.rows[1], index: 0 });
    expect(view.status.sentence).toBe("0 of 2 rows match. 2 differ.");
  });

  it("row views follow input order whatever the verdicts, and the counts do not depend on it", () => {
    const forward = assertionsView(
      ["Allow", "Allow", "Deny"],
      asserted(decided(0, "Deny"), decided(1, "Allow"), decided(2, "Deny")),
    );
    expect(forward.rows.map((row) => row.index)).toEqual([0, 1, 2]);
    expect(forward.rows.map((row) => row.word)).toEqual(["Differs", "Matches", "Matches"]);
    const reordered = assertionsView(
      ["Deny", "Allow", "Allow"],
      asserted(decided(0, "Deny"), decided(1, "Allow"), decided(2, "Deny")),
    );
    expect(reordered.rows.map((row) => row.index)).toEqual([0, 1, 2]);
    expect(reordered.status.sentence).toBe(forward.status.sentence);
  });

  it("a match reads 'Expected X; got X.', and a differing Deny adds core's reason in mono", () => {
    const view = assertionsView(["Deny", "Allow"], asserted(decided(0, "Deny"), decided(1, "Deny")));
    expect(view.rows[0]).toEqual({ index: 0, mark: "matches", word: "Matches", sentence: "Expected Deny; got Deny." });
    expect(view.rows[1]).toEqual({
      index: 1,
      mark: "notice",
      word: "Differs",
      sentence: "Expected Allow; got Deny.",
      mono: "Reason: no role",
    });
  });

  it("a differing Allow has no reason line", () => {
    const view = assertionsView(["Deny"], asserted(decided(0, "Allow")));
    expect(view.rows[0]).toEqual({ index: 0, mark: "notice", word: "Differs", sentence: "Expected Deny; got Allow." });
  });

  it("a row that differs or failed is a gold notice, never the Deny mark, and a failed row says it is not a Deny", () => {
    const failed: AssertedRow = { _tag: "RowFailed", index: 1, error: "MissingAction", message: "" };
    const view = assertionsView(["Allow", "Allow"], asserted(decided(0, "Deny"), failed));
    expect(view.rows.map((row) => row.mark)).toEqual(["notice", "notice"]);
    expect(view.rows[1]?.sentence).toBe(
      "Evaluation failed with MissingAction. No decision was made for this row; this is not a Deny.",
    );
  });

  it("a failed row's mono is absent when its message is empty and shown when it is not", () => {
    const empty: AssertedRow = { _tag: "RowFailed", index: 0, error: "MissingAction", message: "" };
    const full: AssertedRow = { _tag: "RowFailed", index: 0, error: "AttributeResolveError", message: "down" };
    expect(assertionsView(["Allow"], asserted(empty)).rows[0]).not.toHaveProperty("mono");
    expect(assertionsView(["Allow"], asserted(full)).rows[0]?.mono).toBe("down");
  });

  it("a refused row names the subject and marks itself invalid; the other rows are not invalid", () => {
    const refused: AssertedRow = {
      _tag: "RowRefused",
      index: 1,
      input: "subject",
      reason: "NotJson",
      message: "Unexpected end",
    };
    const view = assertionsView(["Allow", "Allow"], asserted(decided(0, "Allow"), refused));
    expect(view.rows[1]).toEqual({
      index: 1,
      mark: "notice",
      word: "Refused",
      sentence: "The subject is not valid JSON. Nothing was evaluated for this row.",
      mono: "Unexpected end",
      invalid: true,
    });
    expect(view.rows[0]).not.toHaveProperty("invalid");
  });

  it("a long failure tag is cut to 60 characters in the sentence", () => {
    const failed: AssertedRow = { _tag: "RowFailed", index: 0, error: "T".repeat(100), message: "" };
    const sentence = assertionsView(["Allow"], asserted(failed)).rows[0]?.sentence ?? "";
    expect(sentence).toContain(`${"T".repeat(60)}…`);
    expect(sentence).not.toContain("T".repeat(61));
  });
});

describe("assertionsView whole requests", () => {
  it("a whole-request refusal is the Refused status block and marks no row", () => {
    const view = assertionsView(["Allow"], { _tag: "Refused", input: "policy", reason: "NotJson", message: "bad" });
    expect(view.rows).toEqual([]);
    expect(view.status).toEqual({
      state: "refused",
      word: "Refused",
      sentence: "Policy is not valid JSON. Nothing was evaluated.",
      mono: "bad",
    });
  });

  it("an answer with no rows is the empty state, as is the empty view", () => {
    const empty = { state: "empty", sentence: "No rows yet. Add a row to run a subject against this policy." };
    expect(assertionsView([], asserted()).status).toEqual(empty);
    expect(assertionsEmptyView()).toEqual(empty);
  });

  it("running says 'Running 1 row...' for one and 'Running 3 rows...' for more", () => {
    expect(assertionsRunningView(1)).toEqual({ state: "running", word: "Running", sentence: "Running 1 row..." });
    expect(assertionsRunningView(3).sentence).toBe("Running 3 rows...");
  });
});
