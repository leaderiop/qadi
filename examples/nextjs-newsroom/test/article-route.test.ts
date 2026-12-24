// @vitest-environment node
/**
 * The guarded article route, over its handler: who is answered, and with which fields.
 *
 * `sourceContact` and `legalNotes` are on the loaded article, so what keeps them in the building is the
 * route releasing only the fields its decision makes visible. `// @vitest-environment node` because
 * happy-dom's `Request` drops the `cookie` header the route reads.
 */
import { afterAll, describe, expect, it, vi } from "vitest";
import * as HttpRouter from "effect/http/HttpRouter";
import { articleById, articles } from "../src/domain/articles.ts";
import { PUBLIC_FIELDS, RESTRICTED_FIELDS } from "../src/domain/fields.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";

const { ApiLayer } = await import("../src/server/api.ts");

const { handler, dispose } = HttpRouter.toWebHandler(ApiLayer, { disableLogger: true });
afterAll(() => dispose());

const read = (id: string, user?: string) =>
  handler(
    new Request(
      `http://newsroom.test/articles/${id}`,
      user === undefined ? {} : { headers: { cookie: `${SESSION_COOKIE}=${user}` } },
    ),
  );

const publicFields = [...PUBLIC_FIELDS].sort();
const allFields = [...PUBLIC_FIELDS, ...RESTRICTED_FIELDS].sort();

describe("the guarded article route answers with the visible fields only", () => {
  it.each([
    ["an anonymous visitor", "the-harbour-contract", undefined],
    ["a reader", "the-harbour-contract", "yasmine"],
    ["an author on her own draft", "night-shift", "nadia"],
  ])("%s gets no restricted field", async (_who, id, user) => {
    const response = await read(id, user);
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(publicFields);
    const article = articleById(id);
    for (const field of RESTRICTED_FIELDS) expect(text).not.toContain(article?.[field]);
  });

  it("an Editor gets the whole article", async () => {
    const response = await read("the-harbour-contract", "omar");
    expect(response.status).toBe(200);
    expect(Object.keys(await response.json()).sort()).toEqual(allFields);
  });

  it.each([
    ["a draft", "night-shift", undefined],
    ["an unknown id", "no-such-article", undefined],
    ["an unknown id", "no-such-article", "yasmine"],
    ["another's draft", "night-shift", "yasmine"],
  ])("refuses %s (%s) for %s", async (_what, id, user) => {
    expect((await read(id, user)).status).toBe(403);
  });

  it("answers 404 to a caller it allows when there is no such article", async () => {
    expect((await read("no-such-article", "omar")).status).toBe(404);
  });
});

describe("the article released is the one decided on", () => {
  it("refuses an article pulled back to draft between the route's decision and its answer", async () => {
    let loads = 0;
    vi.resetModules();
    vi.doMock("../src/domain/articles.ts", async (original) => {
      const actual = await original<typeof import("../src/domain/articles.ts")>();
      return {
        ...actual,
        articleById: (id: string) => {
          const article = actual.articleById(id);
          loads += 1;
          return loads === 1 || article === undefined ? article : { ...article, status: "draft" };
        },
      };
    });
    const { ApiLayer: layer } = await import("../src/server/api.ts");
    const app = HttpRouter.toWebHandler(layer, { disableLogger: true });
    try {
      const response = await app.handler(new Request("http://newsroom.test/articles/the-harbour-contract"));
      expect(loads).toBe(2);
      expect(response.status).toBe(403);
      expect(await response.text()).toBe("");
    } finally {
      await app.dispose();
      vi.doUnmock("../src/domain/articles.ts");
      vi.resetModules();
    }
  });
});

/** The text of `/__decisions` up to its `synced` frame: everything the log held when the reader connected. */
const backlogText = async (response: Response) => {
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
};

describe("the decision log holds no article content", () => {
  it.each(["development", "production"])(
    "gives the legal reviewer no source, legal note or body of an article she asked for (%s)",
    async (mode) => {
      // A fresh module graph and a fresh log, built under this deployment mode.
      vi.stubEnv("NODE_ENV", mode);
      vi.resetModules();
      globalThis.__qadiNewsroom = undefined;
      const { ApiLayer: layer } = await import("../src/server/api.ts");
      const app = HttpRouter.toWebHandler(layer, { disableLogger: true });
      const get = (path: string, user: string) =>
        app.handler(
          new Request(`http://newsroom.test${path}`, { headers: { cookie: `${SESSION_COOKIE}=${user}` } }),
        );
      try {
        const answers: Array<number> = [];
        for (const article of articles) answers.push((await get(`/articles/${article.id}`, "leila")).status);
        expect(answers).toEqual([200, 403, 403, 403]);
        // An allowed reading of a whole article is recorded too.
        expect((await get("/articles/the-briefing", "omar")).status).toBe(200);

        // The control for the mode: only a development build mounts the backlog route.
        expect((await get("/__decisions/backlog", "leila")).status).toBe(mode === "production" ? 404 : 200);
        const log = await backlogText(await get("/__decisions", "leila"));
        for (const article of articles) {
          // The control: the question about this article is in the log, so the search is not over nothing.
          expect(log).toContain(article.id);
          for (const secret of [article.sourceContact, article.legalNotes, article.body]) {
            expect(log).not.toContain(secret);
          }
        }
      } finally {
        await app.dispose();
        vi.unstubAllEnvs();
      }
    },
  );
});
