// @vitest-environment happy-dom
/**
 * Changing who the page is for, as a person does it, with no reload: the toolbar's picker and its
 * `Switch user` button, through the app's own web handler and the client role hydrating its markup.
 *
 * A subject's allow is only on the page while that subject is the page's: the session is the previous
 * one's until the server answers, and from the answer on no frame shows it. The harness holds the
 * server's answer (`holdSession`), so a test can say exactly which frames come before it and which after.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { userOf } from "../src/domain/users.ts";
import type { DecideCall, Frame } from "./support/Harness.ts";
import { makeHarness } from "./support/Harness.ts";

const ARTICLE = "/articles/a-017";
const SELECT = '[data-testid="user-select"]';
const SWITCH = '[data-testid="switch-user"]';

/** Frames that show an allow: any element marked `Allowed`, or the editor's publish button. */
const showsAllow = (frame: Frame): boolean =>
  frame.states.includes("Allowed") || frame.testIds.includes("publish-button") || frame.text.includes("Publish article");

describe("switching user from the toolbar", () => {
  it.live(
    "switching from the editor to the reporter shows the editor's Publish article in no frame and re-asks as the reporter",
    () =>
      Effect.gen(function* () {
        const harness = yield* makeHarness();
        const served = yield* harness.serve(ARTICLE, "editor");
        const editorKey = harness.subjectKey();
        const reporterKey = yield* harness.keyOf(userOf("reporter").subject);
        if (editorKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
        assert.include(served.html, "Publish article");
        const release = yield* harness.holdSession;
        const marks: Array<{ readonly frames: number; readonly calls: number }> = [];

        const hydrated = yield* harness.hydrate(served, editorKey, (handle) =>
          Effect.gen(function* () {
            assert.isNotNull(yield* handle.element('[data-testid="publish-button"]'));
            // Signed in as the editor, the picker shows the editor and offers every user, and no blank option.
            const picker = yield* handle.element(SELECT);
            assert.isTrue(picker instanceof HTMLSelectElement && picker.value === "editor");
            assert.deepStrictEqual(
              Array.from(picker?.querySelectorAll("option") ?? [], (option) => option.value),
              ["editor", "reporter", "reader"],
            );
            // A half-made choice changes nothing: the page is still the editor's.
            yield* handle.choose(SELECT, "reporter");
            assert.isNotNull(yield* handle.element('[data-testid="publish-button"]'));
            assert.strictEqual((yield* handle.calls).filter((call) => call.subject !== editorKey).length, 0);

            yield* handle.click(SWITCH);
            // The server has not answered: the button is busy and the page is still the editor's.
            const busy = yield* handle.element(SWITCH);
            assert.strictEqual(busy?.textContent, "Signing in…");
            assert.isTrue(busy instanceof HTMLButtonElement && busy.disabled);
            marks.push({ frames: yield* handle.frameCount, calls: (yield* handle.calls).length });

            yield* release;
            yield* handle.settle;
          }),
        );

        const mark = marks[0];
        if (mark === undefined) return yield* Effect.die("the test did not reach the server's answer");
        const after = hydrated.frames.slice(mark.frames);
        assert.isAbove(after.length, 0);
        assert.deepStrictEqual(
          after.filter(showsAllow).map((frame) => frame.text),
          [],
          "a frame after the server's answer shows an allow",
        );
        const asked = hydrated.calls.slice(mark.calls);
        assert.isAbove(asked.length, 0);
        assert.strictEqual(asked[0]?.subject, reporterKey);
        assert.isTrue(asked.every((call) => call.subject === reporterKey));
      }),
  );

  it.live(
    "after a switch the desk's 200 rows are re-asked in exactly two /__decide requests for editArticle under the new key",
    () =>
      Effect.gen(function* () {
        const harness = yield* makeHarness();
        const served = yield* harness.serve("/", "editor");
        const editorKey = harness.subjectKey();
        const reporterKey = yield* harness.keyOf(userOf("reporter").subject);
        if (editorKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
        const asked: Array<DecideCall> = [];

        yield* harness.hydrate(served, editorKey, (handle) =>
          Effect.gen(function* () {
            const before = (yield* handle.calls).length;
            yield* handle.choose(SELECT, "reporter");
            yield* handle.click(SWITCH);
            asked.push(...(yield* handle.calls).slice(before));
          }),
        );

        assert.strictEqual(asked.length, 2, JSON.stringify(asked.map((call) => [call.subject, call.policies.length])));
        assert.deepStrictEqual(
          asked.map((call) => call.policies.length),
          [100, 100],
        );
        for (const call of asked) {
          assert.strictEqual(call.subject, reporterKey);
          assert.isTrue(call.policies.every((policy) => policy === "editArticle"));
        }
      }),
  );
});
