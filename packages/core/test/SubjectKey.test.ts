/**
 * The subject key's schema: the text a branded key may take (ADR-QD-228, T-116-10).
 */
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { SubjectKey } from "../src/SubjectKey.ts";

const accepts = Schema.is(SubjectKey);
const decodes = Schema.decodeUnknownResult(SubjectKey);

describe("SubjectKey", () => {
  it("accepts an id, a `#` and a 43-character base64url digest", () => {
    expect(decodes(`u1#${"A".repeat(43)}`)._tag).toBe("Success");
    expect(decodes(`u1#${"a-_9Z".repeat(8)}abc`)._tag).toBe("Success");
  });

  it("accepts an id that itself contains a `#`", () => {
    expect(decodes(`team#u1#${"A".repeat(43)}`)._tag).toBe("Success");
  });

  it("refuses a 42-character or a 44-character digest", () => {
    expect(decodes(`u1#${"A".repeat(42)}`)._tag).toBe("Failure");
    expect(decodes(`u1#${"A".repeat(44)}`)._tag).toBe("Failure");
  });

  it("refuses a padding character and text with no `#`", () => {
    expect(decodes(`u1#${"A".repeat(42)}=`)._tag).toBe("Failure");
    expect(decodes("A".repeat(43))._tag).toBe("Failure");
    expect(decodes("")._tag).toBe("Failure");
  });

  it("refuses a non-string", () => {
    expect(decodes(42)._tag).toBe("Failure");
    expect(accepts(undefined)).toBe(false);
  });
});
