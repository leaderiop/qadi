// @vitest-environment node
/**
 * The guarded article route, over its handler: who is answered, and with which fields.
 *
 * `sourceContact` and `legalNotes` are on the loaded article, so what keeps them in the building is the
 * route releasing only the fields its decision makes visible. `// @vitest-environment node` because
 * happy-dom's `Request` drops the `cookie` header the route reads.
 */
import { afterAll, describe, expect, it } from "vitest";
import * as HttpRouter from "effect/http/HttpRouter";
import { articleById } from "../src/domain/articles.ts";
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
