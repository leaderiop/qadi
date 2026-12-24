// @vitest-environment happy-dom
/**
 * The canary of EXAPP-03 (BEH-QD-897): a sentinel in a denied draft's body reaches nothing the
 * browser receives.
 *
 * `CANARY` sits in the body of `nadiaCanaryDraft` and nowhere else. The reader may not read that draft,
 * so every place a browser could get the body from is searched for it as text: the served document, the
 * `#state` text, `readPageState`'s decoded state, every `ArticleContent` result the client's log recorded,
 * every response the client received (the decisions replies and the guarded route's), and the whole
 * message log. Beside each search the draft's author reads the same page, and there the sentinel is
 * found in the places the body is meant to travel, so no search is over nothing.
 */
import { readPageState } from "@qadi/effect-ui";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import { devtoolsPath } from "@qadi/http";
import * as ConfigProvider from "effect/ConfigProvider";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";
import { CANARY, nadiaCanaryDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";
import { appLayer } from "../src/server/app.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";
import { makeHarness } from "./support/Harness.ts";
import type { Served } from "./support/Harness.ts";

const PAGE = `/articles/${nadiaCanaryDraft.id}`;
const API = `/api/articles/${nadiaCanaryDraft.id}`;

/** `readPageState`'s decoded state of `served`, as text. */
const decodedState = (served: Served) =>
  Effect.gen(function* () {
    const reading = yield* readPageState(served.stateText);
    return reading._tag === "Adopt" ? JSON.stringify(reading.state) : yield* Effect.die("the page state was refused");
  });

/** The app under `mode`, asked as one persona at a time. */
const deployed = (mode: "development" | "production") =>
  Effect.map(
    Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(
          appLayer().pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ NODE_ENV: mode })))),
          { disableLogger: true },
        ),
      ),
      ({ dispose }) => Effect.promise(dispose),
    ),
    ({ handler }) =>
      (path: string, persona: Persona, method = "GET") =>
        Effect.promise(() => {
          const request = new Request(`http://app.test${path}`, { method });
          // Set after construction: happy-dom drops a `cookie` given to the constructor.
          request.headers.set("cookie", `${SESSION_COOKIE}=${persona}`);
          return handler(request);
        }),
  );

/** The decision stream's text up to its `synced` frame: everything the log held when the reader connected. */
const backlogText = (response: Response) =>
  Effect.promise(async () => {
    const reader = response.body?.getReader();
    if (reader === undefined) throw new Error("no stream body");
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes("event: synced")) {
      const chunk = await reader.read();
      if (chunk.done) break;
      text += decoder.decode(chunk.value, { stream: true });
    }
    await reader.cancel();
    return text;
  });

describe("the canary", () => {
  it.live("a denied draft's sentinel reaches no HTML, page state, content result, /__decide reply or message log", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The reader may not read another person's draft.
      const served = yield* harness.serve(PAGE, "reader");
      assert.include(served.html, "This article is withheld");
      // Opening the details asks a decision the page did not ask on the server, so its reply is searched too.
      const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) => page.click('[data-testid="details-toggle"]'));
      const state = yield* decodedState(served);
      const api = yield* harness.request(API, { method: "GET" });

      assert.deepStrictEqual(seen.problems, []);
      // The controls: each place searched holds the answer, which is a refusal, and there are decisions replies to search.
      assert.include(state, "Withheld");
      assert.isAbove(seen.contentResults.length, 0);
      assert.isTrue(seen.contentResults.every((result) => result.includes("Withheld")));
      const decided = seen.received.filter((response) => response.path === DECISIONS_ROUTE_PATH);
      assert.isAbove(decided.length, 0);

      const places: ReadonlyArray<readonly [string, string]> = [
        ["the served document", served.document],
        ["the page's html", served.html],
        ["serializeState's text", served.stateText],
        ["readPageState's decoded state", state],
        ["the client's ArticleContent results", seen.contentResults.join("\n")],
        ["every /__decide reply body", decided.map((response) => response.body).join("\n")],
        ["every response the client received", seen.received.map((response) => response.body).join("\n")],
        ["the client's message log", seen.logText],
        ["every frame's text", seen.frames.map((frame) => frame.text).join("\n")],
        ["the guarded route's refusal", api.body],
      ];
      for (const [place, text] of places) assert.notInclude(text, CANARY, place);
      assert.strictEqual(api.status, 403);
    }),
  );

  it.live("a denied draft's sentinel reaches nothing a freshly mounted client fetches either", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(PAGE, "reader");
      // A page state that does not read is refused whole, so the client mounts fresh and asks the guarded route itself.
      const seen = yield* harness.hydrate({ ...served, stateText: "not page state" }, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      // The control: the client did fetch the article, was refused 403, and shows the withheld note.
      const fetched = seen.received.filter((response) => response.path === API);
      assert.isAbove(fetched.length, 0);
      assert.isTrue(fetched.every((response) => response.status === 403));
      assert.include(seen.last.text, "This article is withheld");
      for (const [place, text] of [
        ["every response the client received", seen.received.map((response) => response.body).join("\n")],
        ["the client's message log", seen.logText],
        ["every frame's text", seen.frames.map((frame) => frame.text).join("\n")],
      ] as const) {
        assert.notInclude(text, CANARY, place);
      }
    }),
  );

  it.live("an allowed reader receives the body and the sentinel", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The reporter wrote it.
      const served = yield* harness.serve(PAGE, "reporter");
      const seen = yield* harness.hydrate(served, harness.subjectKey());
      const state = yield* decodedState(served);
      const api = yield* harness.request(API, { method: "GET" });

      assert.deepStrictEqual(seen.problems, []);
      for (const [place, text] of [
        ["the served document", served.document],
        ["the page's html", served.html],
        ["serializeState's text", served.stateText],
        ["readPageState's decoded state", state],
        ["the client's ArticleContent results", seen.contentResults.join("\n")],
        ["the client's message log", seen.logText],
        ["the page's text", seen.last.text],
        ["the guarded route's answer", api.body],
      ] as const) {
        assert.include(text, CANARY, place);
      }
      assert.strictEqual(api.status, 200);
    }),
  );

  for (const mode of ["development", "production"] as const) {
    it.live(`a denied draft's sentinel is not in the decision log the auditor reads (${mode})`, () =>
      Effect.gen(function* () {
        const send = yield* deployed(mode);
        // Its author is allowed, and those decisions are recorded as well as the auditor's refusals.
        for (const persona of ["reporter", "auditor"] as const) {
          yield* send(PAGE, persona);
          const answer = yield* send(API, persona);
          assert.strictEqual(answer.status, persona === "reporter" ? 200 : 403);
        }
        assert.strictEqual((yield* send(`${API}/publish`, "auditor", "POST")).status, 403);

        // The control for the mode: only a development deployment mounts the backlog route.
        assert.strictEqual(
          (yield* send(devtoolsPath("backlog"), "auditor")).status,
          mode === "production" ? 404 : 200,
        );
        const log = yield* backlogText(yield* send(devtoolsPath("decisions"), "auditor"));
        // The control: the questions about this draft are in the log.
        assert.include(log, nadiaCanaryDraft.id);
        assert.notInclude(log, CANARY);
      }),
    );
  }
});
