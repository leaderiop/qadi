// @vitest-environment happy-dom
/**
 * `Ssr.ssr` adoption of the app: the server render of the desk and of the article page is adopted
 * by the client with no stored fetch inside the fetch-free window.
 *
 * `Ssr.ssr` is the one public way to drive a server-render adoption in a test, so this file, like the
 * binding's own `test/hydration/`, may import `effect/ui/html/testing` (AGENTS.md §13a). It builds the
 * page's environment itself: one registry seeded with the editor's key and subject, the server role's
 * decisions over local evaluation, and the app's own routes.
 */
import { EvaluationServicesNone, encodeAuthSubject, subjectKeyOf } from "@qadi/core";
import { decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import { assert, describe, it } from "@effect/vitest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Redacted from "effect/Redacted";
import { Router } from "effect/ui";
import * as EffectHtmlTesting from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { catalog } from "../src/domain/policies.ts";
import { articleServices } from "../src/server/content.ts";
import { ArticleStoreLive } from "../src/server/store.ts";
import { userOf } from "../src/domain/users.ts";
import { App } from "../src/ui/App.ts";
import { routes } from "../src/ui/routes.ts";
import { Viewer } from "../src/ui/Viewer.ts";

/** The server role's environment for the editor at `url`, built the way the page handler builds it. */
const editorAt = (url: string) =>
  Effect.gen(function* () {
    const subject = userOf("editor").subject;
    const key = yield* subjectKeyOf(subject, yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode("adoption-test-key")));
    const wire = yield* Effect.fromResult(encodeAuthSubject(subject));
    return Layer.mergeAll(
      decisionLayer(catalog, { role: "server", evaluate: localEvaluation(EvaluationServicesNone) }),
      Viewer.toLayer(() => Effect.succeed("editor")),
      articleServices(subject),
    ).pipe(
      Layer.provide(Layer.merge(ArticleStoreLive, EvaluationServicesNone)),
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue({ key, subject: Option.some(Redacted.make(wire)) })] })),
      Layer.provideMerge(Router.memory({ routes, url })),
    );
  });

const adopt = (url: string) =>
  Effect.gen(function* () {
    const environment = yield* editorAt(url).pipe(Effect.provide(Mac.layerWebCrypto));
    const result = yield* EffectHtmlTesting.Ssr.ssr(App, Router.props(routes)).pipe(Effect.provide(environment));
    yield* TestHost.settle;
    return result;
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.provide(SecureRandom.layerWebCrypto));

describe("Ssr adoption of the app", () => {
  it.effect("Ssr adopts every instance of the desk and the article page with no stored fetch inside the window", () =>
    Effect.gen(function* () {
      for (const url of ["/", "/articles/a-017"]) {
        const result = yield* adopt(url);
        assert.deepStrictEqual(result.misses, [], url);
        assert.strictEqual(result.root.fetches().length, 0, url);
        assert.include(result.adopted, "/App");
      }
      const article = yield* adopt("/articles/a-017");
      assert.include(article.html, "Publish article");
      assert.include(article.html, "Needs sign-off");
      assert.isTrue(article.adopted.some((path) => path.includes("ArticlePage")));
    }),
  );
});
