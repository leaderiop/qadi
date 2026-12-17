import { afterEach, describe, expect, it, vi } from "vitest";
import * as Effect from "effect/Effect";
import { copyText } from "../src/Clipboard.ts";

const stub = (clipboard: unknown): void => {
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("copyText (DVEXP-07)", () => {
  it("is Unavailable when the page has no clipboard, or one without writeText", async () => {
    stub(undefined);
    expect(await Effect.runPromise(copyText("x"))).toBe("Unavailable");
    stub({});
    expect(await Effect.runPromise(copyText("x"))).toBe("Unavailable");
  });

  it("is Refused when writeText rejects or throws", async () => {
    stub({ writeText: () => Promise.reject(new Error("denied")) });
    expect(await Effect.runPromise(copyText("x"))).toBe("Refused");
    stub({
      writeText: () => {
        throw new Error("not allowed");
      },
    });
    expect(await Effect.runPromise(copyText("x"))).toBe("Refused");
  });

  it("is Copied when writeText resolves, having been handed exactly the text", async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stub({ writeText });
    expect(await Effect.runPromise(copyText('{"a":1}\n'))).toBe("Copied");
    expect(writeText).toHaveBeenCalledWith('{"a":1}\n');
  });
});
