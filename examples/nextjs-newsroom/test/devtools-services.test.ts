// @vitest-environment node
/**
 * The diagnostics route reports the newsroom's real ports, so the dock's Services tab can name them.
 *
 * Apart from `devtools-routes.test.ts`, which mocks the ports and so cannot show this.
 * `// @vitest-environment node` because happy-dom's `Request` drops the `cookie` header the routes read.
 */
import { afterAll, describe, expect, it } from "vitest";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Result from "effect/Result";
import { decodeDiagnostics } from "@qadi/devtools";
import { ApiLayer } from "../src/server/api.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";

const { handler, dispose } = HttpRouter.toWebHandler(ApiLayer, { disableLogger: true });
afterAll(() => dispose());

const diagnostics = (user: string) =>
  handler(new Request("http://newsroom.test/__diagnostics", { headers: { cookie: `${SESSION_COOKIE}=${user}` } }));

describe("the newsroom's diagnostics reading", () => {
  it("names the ports the app evaluates with, each with its wrappers", async () => {
    const reading = decodeDiagnostics(await (await diagnostics("hakim")).text());
    if (Result.isFailure(reading)) throw new Error("the diagnostics body did not decode");
    const wiring = reading.success.wiring;
    if (wiring._tag !== "Read") throw new Error(`the wiring was not read: ${wiring._tag}`);
    expect(wiring.report.ports.find((port) => port.port === "AttributeResolver")?.name).toBe(
      "newsroom directory (timing out) (retrying) (bounded 8)",
    );
  });

  it("is still refused to a subject without devtools:read", async () => {
    expect((await diagnostics("yasmine")).status).toBe(403);
  });
});
