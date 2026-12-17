// @vitest-environment node
/**
 * Two subjects rendered at the same instant never see each other (EXAPP-01).
 *
 * The interleaving is forced, not hoped for: the editor's request of each pair is held inside
 * `beforeRender` on a `Deferred`, after its subject and key are known and its registry and decision
 * layer are built, but before its render starts, until the reporter's whole response for that pair
 * has come back, and only then released. So for every pair the two requests overlap in time by
 * construction, the editor's scope live while the reporter's render runs to the end, and fifty such
 * pairs run at once in one process, through the app's own web handler. That hold is not inside a
 * render, so that test forces only the overlap of one request's scope with another's whole render,
 * and across pairs a released editor render with another pair's reporter.
 *
 * The second test forces two renders suspended mid-render at once: each render of a pair is held
 * inside `insideRender`, in the article content fetch, until both renders of the pair have arrived
 * there, so neither can answer before the other is also suspended inside its own render.
 *
 * Each page is checked from outside: its status and headers, the key its cookie carries (computed
 * here, not read back from the app), what `readPageState` says of its state, which subject key every
 * entry of that state names, and what the other subject's key, user id and allowed-only text would
 * have been if they had leaked into its HTML.
 */
import { anonymous } from "@qadi/core";
import { readPageState } from "@qadi/effect-ui";
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { userOf } from "../src/domain/users.ts";
import { makeHarness, stateEntries } from "./support/Harness.ts";
import type { Served, StateEntry } from "./support/Harness.ts";

/** An article written by neither demo user (`a-017` is `karim`'s), so no demo user's id is its content. */
const ARTICLE = "/articles/a-017";

const PAIRS = 50;

/**
 * The render deadline these tests run under. The default 500 ms drops a content entry from a render the
 * machine is too busy to finish, which fails the assertion that every page seeds its entries; the tests
 * are about which subject's decisions a render holds, not about that deadline, so it is made generous.
 */
const GENEROUS_BUDGET = "30 seconds";

/** The test-only header that names the pair whose editor render is held. */
const HOLD = "x-test-hold";

/** The value a `Set-Cookie` line sets, decoded as a browser's cookie parser would. */
const cookieValue = (served: Served, name: string): string | undefined => {
  const line = served.setCookies.find((candidate) => candidate.startsWith(`${name}=`));
  return line === undefined ? undefined : decodeURIComponent(line.slice(name.length + 1).split(";")[0] ?? "");
};

/** What a decision entry is asked: its policy, and the shape of the answer's verdict. */
const EntryArgs = Schema.fromJsonString(Schema.Struct({ policy: Schema.String }));
const Verdict = Schema.Struct({
  _tag: Schema.String,
  obligations: Schema.optionalKey(Schema.Array(Schema.Struct({ id: Schema.String }))),
});

/** Each decision entry as `policy: Tag [obligation ids]`, sorted: the verdicts a page seeded, without ids and times. */
const verdictsOf = (served: Served): ReadonlyArray<string> =>
  stateEntries(served)
    .filter((entry) => entry.query === "qadi/Decision")
    .map((entry) => {
      const policy = Option.getOrElse(Option.map(Schema.decodeUnknownOption(EntryArgs)(entry.args), (args) => args.policy), () => "?");
      const verdict = Schema.decodeUnknownOption(Verdict)(entry.value);
      const text = Option.match(verdict, {
        onNone: () => "unreadable",
        onSome: (v) => `${v._tag}[${(v.obligations ?? []).map((o) => o.id).join(",")}]`,
      });
      return `${policy.split("#")[0] ?? policy}: ${text}`;
    })
    .sort();

/** Everything a page could leak through: its document, its state, its headers and its cookies. */
const everythingOf = (served: Served): string =>
  [served.document, served.stateText, JSON.stringify(Array.from(served.headers.entries())), served.setCookies.join("\n")].join("\n");

/** What a page the new test fetched must show, from outside: its own subject's state and text, and none of the other's. */
const assertOwnPage = Effect.fn("assertOwnPage")(function* (
  served: Served,
  own: string,
  label: string,
  absent: ReadonlyArray<string>,
  present: ReadonlyArray<string>,
) {
  assert.strictEqual(served.status, 200, label);
  assert.strictEqual(cookieValue(served, "qadi_subject"), own, label);
  const reading = yield* readPageState(served.stateText);
  assert.strictEqual(reading._tag, "Adopt", label);
  const keyed = stateEntries(served).filter((entry) => entry.subject !== undefined);
  assert.isAbove(keyed.length, 0, label);
  assert.isTrue(keyed.every((entry) => entry.subject === own), `${label}: every entry names its own subject`);
  const everything = everythingOf(served);
  for (const leaked of absent) assert.notInclude(everything, leaked, `${label}: ${leaked}`);
  for (const text of present) assert.include(served.html, text, `${label}: ${text}`);
});

describe("two subjects rendered at the same instant", () => {
  it.effect("50 interleaved renders for two subjects each hold only their own subject's decisions", () =>
    Effect.gen(function* () {
      const gates = yield* Effect.forEach(Array.from({ length: PAIRS }, (_, index) => index), () =>
        Effect.all({ started: Deferred.make<void>(), release: Deferred.make<void>() }),
      );
      const order: Array<string> = [];
      const harness = yield* makeHarness({
        renderBudget: GENEROUS_BUDGET,
        beforeRender: (page) => {
          const held = page.headers[HOLD];
          const gate = held === undefined ? undefined : gates[Number(held)];
          return gate === undefined
            ? Effect.void
            : Deferred.succeed(gate.started, undefined).pipe(Effect.andThen(Deferred.await(gate.release)));
        },
      });

      const editorKey = yield* harness.keyOf(userOf("editor").subject);
      const reporterKey = yield* harness.keyOf(userOf("reporter").subject);

      const runPair = (index: number) =>
        Effect.gen(function* () {
          const gate = gates[index];
          if (gate === undefined) return yield* Effect.die(`no gate for pair ${index}`);
          const editor = yield* Effect.forkChild(harness.serveAs(ARTICLE, "editor", { [HOLD]: String(index) }));
          // The editor's request is now in flight and held, its registry built; the reporter's render runs to completion alongside it.
          yield* Deferred.await(gate.started);
          const reporter = yield* harness.serveAs(ARTICLE, "reporter");
          order.push(`reporter ${index}`);
          yield* Deferred.succeed(gate.release, undefined);
          const released = yield* Fiber.join(editor);
          order.push(`editor ${index}`);
          return { index, editor: released, reporter };
        });

      const pairs = yield* Effect.forEach(
        Array.from({ length: PAIRS }, (_, index) => index),
        runPair,
        { concurrency: "unbounded" },
      );

      assert.strictEqual(pairs.length, PAIRS);
      // The editor of every pair finished only after its reporter did: the requests overlapped.
      for (const { index } of pairs) {
        assert.isBelow(order.indexOf(`reporter ${index}`), order.indexOf(`editor ${index}`), `pair ${index}`);
      }

      const check = Effect.fn("check")(function* (
        served: Served,
        own: string,
        label: string,
        absent: ReadonlyArray<string>,
      ) {
        assert.strictEqual(served.status, 200, label);
        assert.strictEqual(served.headers.get("cache-control"), "private, no-store", label);
        assert.include((served.headers.get("vary") ?? "").split(",").map((name) => name.trim()), "Cookie", label);
        assert.strictEqual(cookieValue(served, "qadi_subject"), own, label);
        const reading = yield* readPageState(served.stateText);
        assert.strictEqual(reading._tag, "Adopt", label);
        const entries: ReadonlyArray<StateEntry> = stateEntries(served);
        assert.isAbove(entries.filter((entry) => entry.subject !== undefined).length, 0, label);
        assert.isTrue(entries.every((entry) => entry.subject === undefined || entry.subject === own), label);
        const everything = everythingOf(served);
        for (const leaked of absent) assert.notInclude(everything, leaked, `${label}: ${leaked}`);
      });

      for (const { index, editor, reporter } of pairs) {
        yield* check(editor, editorKey, `editor ${index}`, [reporterKey, "nadia", "Nadia", "Reporter"]);
        yield* check(reporter, reporterKey, `reporter ${index}`, [editorKey, "omar", "Omar", "Editor", "Publish article", "Needs sign-off"]);
        // Controls, so the absences above are not vacuous: the editor's page holds its own allowed-only text.
        assert.include(editor.html, "Publish article", `editor ${index}`);
        assert.include(editor.html, "Needs sign-off", `editor ${index}`);
        assert.include(editor.html, "Omar — Editor", `editor ${index}`);
        assert.include(reporter.html, "Nadia — Reporter", `reporter ${index}`);
      }
    }),
  );

  it.effect("two renders suspended at once in their content fetch each hold only their own subject's decisions", () =>
    Effect.gen(function* () {
      const gates = yield* Effect.forEach(Array.from({ length: PAIRS }, (_, index) => index), () =>
        Effect.all({ editorIn: Deferred.make<void>(), reporterIn: Deferred.make<void>() }),
      );
      const editorId = userOf("editor").subject.id;
      // What the fetches did, in order: `in` when a render reaches its fetch, `out` when it is let go.
      const events: Array<string> = [];
      const harness = yield* makeHarness({
        renderBudget: GENEROUS_BUDGET,
        insideRender: (page) => {
          const held = page.headers[HOLD];
          const gate = held === undefined ? undefined : gates[Number(held)];
          if (gate === undefined) return Effect.void;
          const side = page.subject.id === editorId ? "editor" : "reporter";
          const [own, other] = side === "editor" ? [gate.editorIn, gate.reporterIn] : [gate.reporterIn, gate.editorIn];
          return Effect.sync(() => events.push(`in ${held} ${side}`)).pipe(
            Effect.andThen(Deferred.succeed(own, undefined)),
            Effect.andThen(
              // A render whose partner never reaches its fetch fails here, naming the pair, not at the test timeout.
              Deferred.await(other).pipe(
                Effect.timeoutOrElse({
                  duration: "5 seconds",
                  orElse: () => Effect.die(new Error(`pair ${held}: the other render never reached its content fetch`)),
                }),
              ),
            ),
            Effect.andThen(Effect.sync(() => events.push(`out ${held} ${side}`))),
          );
        },
      });

      const editorKey = yield* harness.keyOf(userOf("editor").subject);
      const reporterKey = yield* harness.keyOf(userOf("reporter").subject);

      const pairs = yield* Effect.forEach(
        Array.from({ length: PAIRS }, (_, index) => index),
        (index) =>
          Effect.all(
            {
              editor: harness.serveAs(ARTICLE, "editor", { [HOLD]: String(index) }),
              reporter: harness.serveAs(ARTICLE, "reporter", { [HOLD]: String(index) }),
            },
            { concurrency: "unbounded" },
          ).pipe(Effect.map((served) => ({ index, ...served }))),
        { concurrency: "unbounded" },
      );

      assert.strictEqual(pairs.length, PAIRS);
      // Both renders of every pair reached their fetch before either was let go: two renders were suspended mid-render at once.
      for (const { index } of pairs) {
        const first = (kind: string, side: string) => events.indexOf(`${kind} ${index} ${side}`);
        const arrived = Math.max(first("in", "editor"), first("in", "reporter"));
        const released = Math.min(first("out", "editor"), first("out", "reporter"));
        assert.isAtLeast(Math.min(first("in", "editor"), first("in", "reporter")), 0, `pair ${index} arrived`);
        assert.isAtLeast(released, 0, `pair ${index} released`);
        assert.isBelow(arrived, released, `pair ${index}`);
      }

      for (const { index, editor, reporter } of pairs) {
        yield* assertOwnPage(editor, editorKey, `editor ${index}`, [reporterKey, "nadia", "Nadia", "Nadia — Reporter"], [
          "Publish article",
          "Needs sign-off",
          "Omar — Editor",
        ]);
        yield* assertOwnPage(
          reporter,
          reporterKey,
          `reporter ${index}`,
          [editorKey, "omar", "Omar", "Omar — Editor", "Publish article", "Needs sign-off"],
          ["Nadia — Reporter"],
        );
      }
    }),
  );

  it.effect("two requests share no atom value", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const editorKey = yield* harness.keyOf(userOf("editor").subject);
      const anonymousKey = yield* harness.keyOf(anonymous);

      const first = yield* harness.serveAs(ARTICLE, "editor");
      const second = yield* harness.serveAs(ARTICLE, undefined);

      // The first request really did seed under the editor's key, so the absence below means something.
      assert.isTrue(stateEntries(first).some((entry) => entry.subject === editorKey));
      assert.isFalse(stateEntries(second).some((entry) => entry.subject === editorKey));
      assert.isTrue(stateEntries(second).filter((entry) => entry.subject !== undefined).every((entry) => entry.subject === anonymousKey));
      // Its Viewer answer is `null`: anonymous, and never the persona the earlier request held.
      const viewers = stateEntries(second).filter((entry) => entry.query === "newsroom/Viewer");
      assert.deepStrictEqual(viewers.map((entry) => entry.value), [null]);
      assert.notInclude(everythingOf(second), editorKey);
      assert.notInclude(everythingOf(second), "omar");
      assert.include(second.html, "Not signed in");
    }),
  );

  it.effect("rendering the same page twice for one subject seeds the same decisions", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();

      for (const persona of ["editor", "reporter", "reader", undefined] as const) {
        const once = yield* harness.serveAs(ARTICLE, persona);
        const again = yield* harness.serveAs(ARTICLE, persona);
        assert.isAbove(verdictsOf(once).length, 0, String(persona));
        assert.deepStrictEqual(verdictsOf(again), verdictsOf(once), String(persona));
        assert.deepStrictEqual(
          stateEntries(again).map((entry) => `${entry.query} ${entry.args}`).sort(),
          stateEntries(once).map((entry) => `${entry.query} ${entry.args}`).sort(),
          String(persona),
        );
        assert.strictEqual(cookieValue(again, "qadi_subject"), cookieValue(once, "qadi_subject"), String(persona));
      }

      // The editor's two verdicts are the allow and the allow that owes a sign-off.
      const editor = yield* harness.serveAs(ARTICLE, "editor");
      assert.deepStrictEqual(verdictsOf(editor), ["publishArticle: Allow[]", "publishWithSignOff: Allow[publication-sign-off]"]);
    }),
  );

  it.effect("a second sign-out right after the first answers 204 and fails nothing", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      yield* harness.signIn("editor");

      const first = yield* harness.signOut();
      const second = yield* harness.signOut();

      for (const answer of [first, second]) {
        assert.strictEqual(answer.status, 204);
        assert.strictEqual(answer.setCookies.length, 2);
        assert.isTrue(answer.setCookies.every((line) => line.includes("Max-Age=0")));
      }
    }),
  );
});
