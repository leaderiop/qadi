import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "@effect/vitest";
import { PORT_KEY_BOUND } from "../src/PortKey.ts";
import { QUESTION_KEY_BOUND } from "../src/Question.ts";

// Each value is keyed in its own Node process with a small heap, because on an unbudgeted walk it aborts
// the process, and a worker thread would die with it.
const CHILD = fileURLToPath(new URL("./portKeyChild.ts", import.meta.url));

interface ChildLine {
  readonly outcome: string;
  readonly limit?: unknown;
  readonly path?: unknown;
  readonly text?: string;
  readonly expected?: string;
}

/**
 * How a child runs. The 64 MB heap is what makes an unbudgeted walk abort; a row whose value cannot fit in it
 * (a bigint of 128 MB) runs on the default heap with a longer deadline, which the fixed code meets in seconds.
 */
interface Process {
  readonly defaultHeap: boolean;
  readonly deadline: number;
}

const SMALL_HEAP: Process = { defaultHeap: false, deadline: 20_000 };

/** The child's last line. */
const run = (name: string, options: Process = SMALL_HEAP): ChildLine => {
  const child = spawnSync(
    process.execPath,
    ["--experimental-strip-types", ...(options.defaultHeap ? [] : ["--max-old-space-size=64"]), CHILD, name],
    { encoding: "utf8", timeout: options.deadline },
  );
  assert.isUndefined(child.error, `the key did not finish within ${options.deadline} ms (${String(child.error)})`);
  const aborted = `the key aborted the process (signal ${String(child.signal)}, status ${String(child.status)})`;
  assert.isNull(child.signal, aborted);
  assert.strictEqual(child.status, 0, aborted);
  const lines = child.stdout.split("\n").filter((line) => line !== "");
  return JSON.parse(lines[lines.length - 1] ?? "{}");
};

const refused = (name: string, bound: number, options: Process = SMALL_HEAP) => () => {
  const line = run(name, options);
  assert.strictEqual(line.outcome, "TooLarge");
  assert.strictEqual(line.limit, bound);
};

const keyedAsExpected = (name: string) => () => {
  const line = run(name);
  assert.strictEqual(line.outcome, "keyed");
  assert.isDefined(line.text);
  assert.strictEqual(line.text, line.expected);
};

describe("a port request key refuses a host value that would abort the process", () => {
  it("the child process keys a plain request", () => assert.strictEqual(run("plain").outcome, "keyed"), 30_000);

  it("a custom request holding an array that claims 2^32 - 1 elements in a subject attribute is refused", refused("subject-claimed-length", PORT_KEY_BOUND), 30_000);

  it("a custom request holding an array that claims 2^32 - 1 elements in a resource attribute is refused", refused("resource-claimed-length", PORT_KEY_BOUND), 30_000);

  it("a custom request holding an array that claims 2^32 - 1 elements in its params is refused", refused("params-claimed-length", PORT_KEY_BOUND), 30_000);

  it("a derived request holding an array that claims 2^32 - 1 elements is refused", refused("derived-claimed-length", PORT_KEY_BOUND), 30_000);

  it("a custom request holding a length that grows after it is read is keyed by the length it read", keyedAsExpected("port-length-trap"), 30_000);

  it("a question holding a length that grows after it is read is keyed by the length it read", keyedAsExpected("question-length-trap"), 30_000);

  it("a custom request holding a length whose value grows on each coercion is keyed by its first", keyedAsExpected("port-length-valueof"), 30_000);

  it("a custom request holding a Set that reports no members and never ends is refused", refused("port-endless-set", PORT_KEY_BOUND), 30_000);

  it("a custom request holding a Map that reports no entries and never ends is refused", refused("port-endless-map", PORT_KEY_BOUND), 30_000);

  it("a question holding a Set that reports no members and never ends is refused", refused("question-endless-set", QUESTION_KEY_BOUND), 30_000);

  it("a custom request holding a chain of arrays that each claim 30,000 elements is refused", refused("port-array-claim-chain", PORT_KEY_BOUND), 30_000);
});

describe("a port request key refuses a bigint by its size, before its text is written", () => {
  // At 2^30 bits the decimal text takes minutes to write, so the deadline is what a text-first walk fails.
  const HUGE_BIGINT: Process = { defaultHeap: true, deadline: 45_000 };

  it("a custom request holding a bigint of 2^30 bits is refused", refused("port-huge-bigint", PORT_KEY_BOUND, HUGE_BIGINT), 60_000);

  it("a question holding a bigint of 2^30 bits is refused", refused("question-huge-bigint", QUESTION_KEY_BOUND, HUGE_BIGINT), 60_000);
});

describe("the unbudgeted key refuses a length no array can have", () => {
  const unreadable = (name: string) => () => {
    const line = run(name);
    assert.strictEqual(line.outcome, "Unreadable");
    assert.deepStrictEqual(line.path, []);
  };

  it("an array that claims an infinite length is unreadable, not walked", unreadable("canonical-infinite-length"), 30_000);

  it("an array that claims 2^33 elements is unreadable, not walked", unreadable("canonical-length-2-33"), 30_000);
});
