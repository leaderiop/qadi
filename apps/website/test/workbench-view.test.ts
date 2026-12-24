import { describe, expect, it } from "vitest";
import type { AssertionsOutcome, Difference, Diffed, RefusalReason, SqlOutcome, WhoOutcome } from "../src/playground/engine.js";
import {
  assertionsEmptyView,
  assertionsRunningView,
  assertionsView,
  baselineLineView,
  countListEntries,
  differenceView,
  diffRunningView,
  diffView,
  sqlView,
  statusLifecycleView,
  statusRefusedView,
  whoRunningView,
  whoView,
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
    it(`${kind} is the Result card's state, word and sentence`, () => {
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
  // Singular then plural: `subjects` and `rows` are plural nouns, and the verb agrees with them.
  const SENTENCE: Record<RefusalReason, [string, string]> = {
    TooLarge: ["is too large.", "are too large."],
    NotJson: ["is not valid JSON.", "are not valid JSON."],
    TooDeep: ["is nested too deeply.", "are nested too deeply."],
    Malformed: ["does not match the expected shape.", "do not match the expected shape."],
    TooMany: ["has too many entries.", "have too many entries."],
  };

  for (const input of ["policy", "subject", "resource", "action", "subjects", "rows"] as const) {
    for (const [reason, [one, many]] of Object.entries(SENTENCE) as Array<[RefusalReason, [string, string]]>) {
      const sentence = input === "subjects" || input === "rows" ? many : one;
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

  it("a compiled answer says so in the live region, naming the dialect and the parameter count", () => {
    expect(sqlView(compiled("FALSE", [], "false"), "postgres").status).toEqual({
      state: "answered",
      sentence: "Compiled for PostgreSQL. No parameters.",
    });
    expect(sqlView(compiled("a = $1", ["x"]), "postgres").status).toEqual({
      state: "answered",
      sentence: "Compiled for PostgreSQL. 1 parameter.",
    });
    expect(sqlView(compiled("a IN (?, ?, ?)", ["a", "b", "c"]), "mysql").status).toEqual({
      state: "answered",
      sentence: "Compiled for MySQL. 3 parameters.",
    });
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

  it("a single row that does not match reads 'row matches', and every other count 'rows match'", () => {
    expect(assertionsView(["Allow"], asserted(decided(0, "Deny"))).status.sentence).toBe("0 of 1 row matches. 1 differs.");
    const failed: AssertedRow = { _tag: "RowFailed", index: 0, error: "E", message: "m" };
    expect(assertionsView(["Allow"], asserted(failed)).status.sentence).toBe("0 of 1 row matches. 1 failed.");
    expect(assertionsView(["Allow", "Allow", "Allow"], asserted(decided(0, "Allow"), decided(1, "Allow"), decided(2, "Deny"))).status.sentence).toBe(
      "2 of 3 rows match. 1 differs.",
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

type WhoAnswered = Extract<WhoOutcome, { _tag: "Answered" }>;

const decidedWho = (position: number, verdict: "Allow" | "Deny", id = `s${position}`): WhoAnswered["decided"][number] => ({
  position,
  id,
  verdict,
  reason: verdict === "Deny" ? `reason ${position}` : null,
});
const failedWho = (position: number, id = `s${position}`): WhoAnswered["failed"][number] => ({
  position,
  id,
  error: "MissingAction",
  message: "",
});
const answeredWho = (decided: WhoAnswered["decided"], failed: WhoAnswered["failed"] = []): WhoAnswered => ({
  _tag: "Answered",
  decided,
  failed,
});

describe("whoView count line", () => {
  const line = (outcome: WhoOutcome, action = "read") => whoView(outcome, action).status.sentence;

  it("1 of 1, 0 of 1 and 3 of 5 with an action", () => {
    expect(line(answeredWho([decidedWho(1, "Allow")]))).toBe("1 of 1 subject can read.");
    expect(line(answeredWho([decidedWho(1, "Deny")]))).toBe("0 of 1 subject can read.");
    const five = [1, 2, 3, 4, 5].map((at) => decidedWho(at, at <= 3 ? "Allow" : "Deny"));
    expect(line(answeredWho(five))).toBe("3 of 5 subjects can read.");
  });

  it("the same three counts with no action", () => {
    expect(line(answeredWho([decidedWho(1, "Allow")]), "")).toBe("1 of 1 subject is allowed.");
    expect(line(answeredWho([decidedWho(1, "Deny")]), "")).toBe("0 of 1 subject is allowed.");
    const five = [1, 2, 3, 4, 5].map((at) => decidedWho(at, at <= 3 ? "Allow" : "Deny"));
    expect(line(answeredWho(five), "")).toBe("3 of 5 subjects are allowed.");
  });

  it("'N failed.' is appended only when a subject failed, and a failure counts in the total, not as a denial", () => {
    const outcome = answeredWho([decidedWho(1, "Allow"), decidedWho(2, "Allow"), decidedWho(3, "Allow"), decidedWho(4, "Deny")], [failedWho(5)]);
    expect(line(outcome)).toBe("3 of 5 subjects can read. 1 failed.");
    expect(line(outcome, "")).toBe("3 of 5 subjects are allowed. 1 failed.");
    expect(line(answeredWho([], [failedWho(1), failedWho(2)]))).toBe("0 of 2 subjects can read. 2 failed.");
    expect(line(answeredWho([decidedWho(1, "Allow")]))).not.toContain("failed");
  });

  it("an action of 70 characters is cut to 60 with an ellipsis", () => {
    const sentence = line(answeredWho([decidedWho(1, "Allow")]), "a".repeat(70));
    expect(sentence).toBe(`1 of 1 subject can ${"a".repeat(60)}….`);
  });

  it("the count line is an answered status and the empty list is the empty sentence", () => {
    expect(whoView(answeredWho([decidedWho(1, "Allow")]), "read").status.state).toBe("answered");
    const empty = whoView(answeredWho([]), "read");
    expect(empty.status).toEqual({ state: "empty", sentence: "The list is empty. Add a subject to ask who can." });
    expect(empty.rows).toEqual([]);
  });

  it("a refusal is the Refused status block naming Subjects, with no rows", () => {
    const view = whoView({ _tag: "Refused", input: "subjects", reason: "TooMany", message: "Subjects hold 101 entries; the limit is 100." }, "read");
    expect(view.rows).toEqual([]);
    expect(view.status).toEqual({
      state: "refused",
      word: "Refused",
      sentence: "Subjects have too many entries. Nothing was evaluated.",
      mono: "Subjects hold 101 entries; the limit is 100.",
    });
  });

  it("running says 'Asking 1 subject...' for one and 'Asking 4 subjects...' for more", () => {
    expect(whoRunningView(1)).toEqual({ state: "running", word: "Running", sentence: "Asking 1 subject..." });
    expect(whoRunningView(4).sentence).toBe("Asking 4 subjects...");
  });
});

describe("whoView rows", () => {
  it("rows come allowed, denied, failed, each group by position", () => {
    const outcome = answeredWho(
      [decidedWho(1, "Deny"), decidedWho(2, "Allow"), decidedWho(4, "Deny"), decidedWho(6, "Allow"), decidedWho(7, "Allow")],
      [failedWho(5), failedWho(3)],
    );
    const rows = whoView(outcome, "read").rows;
    expect(rows.map((row) => [row.word, row.position])).toEqual([
      ["Allow", 2],
      ["Allow", 6],
      ["Allow", 7],
      ["Deny", 1],
      ["Deny", 4],
      ["Failed", 3],
      ["Failed", 5],
    ]);
    expect(rows.map((row) => row.where)).toEqual(rows.map((row) => `subject ${row.position}`));
  });

  it("an answer in any order is grouped the same way", () => {
    const decided = [decidedWho(3, "Allow"), decidedWho(1, "Allow"), decidedWho(2, "Allow")];
    expect(whoView(answeredWho(decided), "read").rows.map((row) => row.position)).toEqual([1, 2, 3]);
  });

  it("two decided subjects with one id are two rows with their own positions", () => {
    const rows = whoView(answeredWho([decidedWho(1, "Allow", "u1"), decidedWho(2, "Deny", "u1")]), "read").rows;
    expect(rows.map((row) => [row.id, row.word, row.position])).toEqual([
      ["u1", "Allow", 1],
      ["u1", "Deny", 2],
    ]);
  });

  it("marks: allow, deny, and the gold notice for a failed row, which is never the deny mark", () => {
    const rows = whoView(answeredWho([decidedWho(1, "Allow"), decidedWho(2, "Deny")], [failedWho(3)]), "read").rows;
    expect(rows.map((row) => row.mark)).toEqual(["allow", "deny", "notice"]);
  });

  it("a Deny row carries its reason, an Allow row carries none", () => {
    const rows = whoView(answeredWho([decidedWho(1, "Allow"), decidedWho(2, "Deny")]), "read").rows;
    expect(rows[0]?.mono).toBeUndefined();
    expect(rows[1]?.mono).toBe("Reason: reason 2");
  });

  it("a failed row says it is not a Deny and shows core's message only when it has one", () => {
    const withMessage = whoView(answeredWho([], [{ ...failedWho(1), message: "the port said no" }]), "read").rows[0];
    expect(withMessage?.sentence).toBe("Evaluation failed with MissingAction. No decision was made for this subject; this is not a Deny.");
    expect(withMessage?.mono).toBe("the port said no");
    expect(whoView(answeredWho([], [failedWho(1)]), "read").rows[0]?.mono).toBeUndefined();
  });

  it("an id of 70 characters is cut to 60 with an ellipsis in its row", () => {
    const rows = whoView(answeredWho([decidedWho(1, "Allow", "i".repeat(70))]), "read").rows;
    expect(rows[0]?.id).toBe(`${"i".repeat(60)}…`);
  });

  it("the answer has exactly as many rows as there were subjects", () => {
    const outcome = answeredWho([decidedWho(1, "Allow"), decidedWho(3, "Deny")], [failedWho(2)]);
    expect(whoView(outcome, "read").rows).toHaveLength(3);
  });
});

describe("countListEntries", () => {
  it.each([
    ["[]", 0],
    ["  [ ]  ", 0],
    ["[1]", 1],
    ["[1, 2, 3]", 3],
    ['[{"a": [1, 2]}, {"b": "x,y"}, 3]', 3],
    ['["a\\"b", "c"]', 2],
    ["[1, 2", 2],
    ["{}", 0],
    ["", 0],
    ["not json", 0],
  ])("%s reads as %i entries", (text, count) => {
    expect(countListEntries(text)).toBe(count);
  });
});

/** A verdict difference as the engine sends it: the path as text, every absent value `null`. */
const verdictChanged = (overrides: Partial<Extract<Difference, { kind: "VerdictChanged" }>> = {}): Difference => ({
  kind: "VerdictChanged",
  path: "$",
  policyTag: "AllOf",
  label: null,
  before: true,
  after: false,
  beforeReason: null,
  afterReason: "missing role",
  ...overrides,
});

describe("differenceView, one case per kind (PLAY-07)", () => {
  it("VerdictChanged true to false with both reasons has both mono lines", () => {
    expect(differenceView(verdictChanged({ beforeReason: "was fine", afterReason: "missing role" }))).toEqual({
      path: "$",
      policyTag: "AllOf",
      label: undefined,
      sentence: "Verdict: allowed before, denied now.",
      before: "Before: was fine",
      after: "Now: missing role",
    });
  });

  it("VerdictChanged with no before reason has only the Now line, and false to true reads denied then allowed", () => {
    const view = differenceView(verdictChanged({ before: false, after: true, beforeReason: null, afterReason: "now fine" }));
    expect(view.sentence).toBe("Verdict: denied before, allowed now.");
    expect(view.before).toBeUndefined();
    expect(view.after).toBe("Now: now fine");
  });

  it("VerdictChanged carries its node's label, cut to 60 characters", () => {
    expect(differenceView(verdictChanged({ label: "editor gate" })).label).toBe("editor gate");
    expect(differenceView(verdictChanged({ label: "l".repeat(70) })).label).toBe(`${"l".repeat(60)}…`);
  });

  it("ReasonChanged reads an absent side as (no reason)", () => {
    const view = differenceView({ kind: "ReasonChanged", path: "$.0", policyTag: "HasRole", before: null, after: "no role" });
    expect(view.sentence).toBe("The reason changed.");
    expect(view.before).toBe("Before: (no reason)");
    expect(view.after).toBe("Now: no role");
    const both = differenceView({ kind: "ReasonChanged", path: "$.0", policyTag: "HasRole", before: "a", after: null });
    expect([both.before, both.after]).toEqual(["Before: a", "Now: (no reason)"]);
  });

  it("UndeterminedChanged says undetermined or established", () => {
    const row = { kind: "UndeterminedChanged", path: "$.1", policyTag: "HasCustom" } as const;
    expect(differenceView({ ...row, before: false, after: true }).sentence).toBe(
      "This node's answer was established before and is undetermined now.",
    );
    expect(differenceView({ ...row, before: true, after: false }).sentence).toBe(
      "This node's answer was undetermined before and is established now.",
    );
  });

  it("PolicyTagChanged names both node kinds", () => {
    const row = { kind: "PolicyTagChanged", path: "$.0", policyTag: "HasPermission", before: "HasRole", after: "HasPermission" } as const;
    expect(differenceView(row).sentence).toBe("The node kind changed from HasRole to HasPermission.");
  });

  it("LabelChanged reads a null side as no label, and cuts a 70-character label to 60", () => {
    const row = { kind: "LabelChanged", path: "$.0", policyTag: "Labeled" } as const;
    expect(differenceView({ ...row, before: null, after: "b" }).sentence).toBe('The label changed from no label to "b".');
    expect(differenceView({ ...row, before: "a", after: null }).sentence).toBe('The label changed from "a" to no label.');
    expect(differenceView({ ...row, before: "x".repeat(70), after: "b" }).sentence).toBe(
      `The label changed from "${"x".repeat(60)}…" to "b".`,
    );
  });

  it("ChildCountChanged says 1 child, not 1 children, and says the nodes below are not compared", () => {
    const row = { kind: "ChildCountChanged", path: "$", policyTag: "AllOf" } as const;
    expect(differenceView({ ...row, before: 1, after: 3 }).sentence).toBe(
      "The trees differ in shape here: 1 child before, 3 now. Nodes below this one are not compared.",
    );
    expect(differenceView({ ...row, before: 2, after: 1 }).sentence).toBe(
      "The trees differ in shape here: 2 children before, 1 now. Nodes below this one are not compared.",
    );
    expect(differenceView({ ...row, before: 0, after: 2 }).sentence).toContain("0 children before, 2 now.");
  });

  it("FieldsChanged keeps all fields, no fields and a list apart", () => {
    const row = { kind: "FieldsChanged", path: "$.1", policyTag: "HasPermission" } as const;
    expect(differenceView({ ...row, before: null, after: [] }).sentence).toBe(
      "Visible fields changed from all fields to no fields.",
    );
    expect(differenceView({ ...row, before: ["title", "body"], after: ["title"] }).sentence).toBe(
      "Visible fields changed from title, body to title.",
    );
    expect(differenceView({ ...row, before: [], after: null }).sentence).toBe(
      "Visible fields changed from no fields to all fields.",
    );
  });

  it("ObligationsChanged lists ids, marks advisory ones and reads an empty list as none", () => {
    const row = { kind: "ObligationsChanged", path: "$.0", policyTag: "Obliged" } as const;
    expect(differenceView({ ...row, before: [], after: [{ id: "audit", advisory: true }] }).sentence).toBe(
      "Obligations changed from none to audit (advisory).",
    );
    const before = [
      { id: "audit", advisory: false },
      { id: "notify", advisory: true },
    ];
    expect(differenceView({ ...row, before, after: [] }).sentence).toBe(
      "Obligations changed from audit, notify (advisory) to none.",
    );
  });

  it("an obligation id or a field name of 70 characters is cut to 60 in its sentence", () => {
    const obligations = { kind: "ObligationsChanged", path: "$", policyTag: "Obliged", before: [] } as const;
    expect(differenceView({ ...obligations, after: [{ id: "o".repeat(70), advisory: false }] }).sentence).toBe(
      `Obligations changed from none to ${"o".repeat(60)}….`,
    );
    const fields = { kind: "FieldsChanged", path: "$", policyTag: "HasPermission", after: [] } as const;
    expect(differenceView({ ...fields, before: ["f".repeat(70)] }).sentence).toContain(`${"f".repeat(60)}… to no fields.`);
  });
});

const diffed = (differences: ReadonlyArray<Difference>, flippedAt: string | null): Diffed => ({
  _tag: "Diffed",
  differences: [...differences],
  flippedAt,
});

describe("diffView (PLAY-07)", () => {
  it("no differences is the no-difference sentence, with no callout and no rows", () => {
    expect(diffView(diffed([], null))).toEqual({
      status: { state: "answered", sentence: "No difference. This run matches the baseline at every node of the trace." },
      callout: undefined,
      rows: [],
    });
  });

  it("one difference is singular, and a difference that is no flip has no callout", () => {
    const view = diffView(diffed([{ kind: "ReasonChanged", path: "$.0", policyTag: "HasRole", before: "a", after: "b" }], null));
    expect(view.status.sentence).toBe("1 difference from the baseline.");
    expect(view.callout).toBeUndefined();
    expect(view.rows).toHaveLength(1);
  });

  it("three differences are plural, and every difference is a row in core's order", () => {
    const rows: ReadonlyArray<Difference> = [
      verdictChanged(),
      { kind: "ReasonChanged", path: "$.0", policyTag: "HasRole", before: null, after: "x" },
      { kind: "ChildCountChanged", path: "$.1", policyTag: "AllOf", before: 1, after: 2 },
    ];
    const view = diffView(diffed(rows, "$"));
    expect(view.status.sentence).toBe("3 differences from the baseline.");
    expect(view.rows.map((row) => row.path)).toEqual(["$", "$.0", "$.1"]);
  });

  it("the callout is the row at flippedAt, with the path first", () => {
    const view = diffView(diffed([verdictChanged(), verdictChanged({ path: "$.0", policyTag: "HasRole" })], "$"));
    expect(view.callout).toEqual({
      path: "$",
      rest: " (AllOf) is the outermost node whose verdict changed: allowed before, denied now.",
    });
    const deeper = diffView(diffed([verdictChanged({ path: "$.2.1", policyTag: "HasRole", before: false, after: true })], "$.2.1"));
    expect(deeper.callout?.path).toBe("$.2.1");
    expect(deeper.callout?.rest).toBe(" (HasRole) is the outermost node whose verdict changed: denied before, allowed now.");
  });

  it("a shape change's row is the last row on its branch: nothing below it is listed", () => {
    const view = diffView(
      diffed(
        [
          { kind: "ChildCountChanged", path: "$.0", policyTag: "AllOf", before: 1, after: 2 },
          { kind: "ReasonChanged", path: "$.1", policyTag: "HasRole", before: null, after: "x" },
        ],
        null,
      ),
    );
    expect(view.rows.map((row) => row.path)).toEqual(["$.0", "$.1"]);
  });

  it("NoBaseline is the empty state, and a refused or failed current run is the Result card's sentence with no rows", () => {
    expect(diffView({ _tag: "NoBaseline" }).status).toEqual({
      state: "empty",
      sentence: "No baseline is pinned, so there is nothing to compare. Pin a run, change an input, then choose Run policy.",
    });
    const refused = diffView({ _tag: "Refused", input: "policy", reason: "NotJson", message: "bad" });
    expect(refused.status).toEqual({
      state: "refused",
      word: "Refused",
      sentence: "Policy is not valid JSON. Nothing was evaluated.",
      mono: "bad",
    });
    expect(refused.rows).toEqual([]);
    const failed = diffView({ _tag: "Failed", error: "MissingAction", message: "" });
    expect(failed.status.state).toBe("failed");
    expect(failed.status.word).toBe("Failed");
    expect(failed.status.sentence).toContain("Evaluation failed with MissingAction.");
    expect(failed.rows).toEqual([]);
  });

  it("Running is Comparing with the baseline...", () => {
    expect(diffRunningView()).toEqual({ state: "running", word: "Running", sentence: "Comparing with the baseline..." });
  });
});

describe("baselineLineView (PLAY-07)", () => {
  it("each state has its sentence", () => {
    expect(baselineLineView({ _tag: "NoneYet" })).toBe(
      "No baseline yet. Choose Pin this run as the baseline to keep this run for comparison.",
    );
    expect(baselineLineView({ _tag: "NoDecidedRun" })).toBe("There is no decided run to pin yet. Choose Run policy first.");
    expect(baselineLineView({ _tag: "Pinned", verdict: "Allow" })).toBe(
      "Baseline pinned: Allow. Later runs are compared with it until you clear it or reload the page.",
    );
    expect(baselineLineView({ _tag: "Pinned", verdict: "Deny" })).toContain("Baseline pinned: Deny.");
    expect(baselineLineView({ _tag: "Cleared" })).toBe("Baseline cleared.");
    expect(baselineLineView({ _tag: "Lost" })).toBe("The baseline was lost when the evaluator restarted. Pin a run again.");
  });

  it.each(["Refused", "Failed", "Stopped", "Crashed", "Not loaded"] as const)("a last run that was %s fills the word", (word) => {
    expect(baselineLineView({ _tag: "NotDecided", word })).toBe(
      `Only a decided run can be a baseline. The last run was ${word}, so there is nothing to pin.`,
    );
  });

  it("an evaluator state that ended a pin reads as the Result card's sentence", () => {
    expect(baselineLineView({ _tag: "Evaluator", kind: "crashed" })).toBe("The evaluator crashed. It restarts on your next run.");
  });
});
