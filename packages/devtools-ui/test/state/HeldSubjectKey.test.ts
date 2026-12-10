/**
 * The subject key the dock holds when a sandbox's own key is handed to it (ADR-QD-248).
 */
import { describe, expect, it } from "vitest";
import { heldSubjectKey, operatorOf } from "../../src/state/HeldSubjectKey.ts";

const owning = (...keys: ReadonlyArray<string>) => (key: string): boolean => keys.includes(key);

describe("heldSubjectKey", () => {
  it("a key the binding minted is not a change: the held key stays", () => {
    expect(heldSubjectKey("alice", "minted", owning("minted"))).toBe("alice");
  });

  it("an earlier key the host's render reaches late is the sandbox's own too, whichever minted last or whether a reset cleared it (WR-B-02)", () => {
    const owns = owning("kA", "kB");
    expect(heldSubjectKey("alice", "kB", owns)).toBe("alice");
    expect(heldSubjectKey("alice", "kA", owns)).toBe("alice");
  });

  it("any other key is the next one, a third subject's included", () => {
    expect(heldSubjectKey("alice", "bob", owning("minted"))).toBe("bob");
    expect(heldSubjectKey("alice", undefined, owning("minted"))).toBeUndefined();
  });

  it("with no sandbox key, the next key is the next one, and the real key coming back equals the held one", () => {
    expect(heldSubjectKey("alice", "alice", undefined)).toBe("alice");
    expect(heldSubjectKey("alice", "bob", undefined)).toBe("bob");
    expect(heldSubjectKey(undefined, undefined, undefined)).toBeUndefined();
  });
});

describe("operatorOf (WR-B-05, T-126-30)", () => {
  const digest = "A".repeat(43);

  it("is the id part of a subject key, and a bare id as it is", () => {
    expect(operatorOf(`alice#${digest}`)).toBe("alice");
    expect(operatorOf("alice")).toBe("alice");
    expect(operatorOf(undefined)).toBeUndefined();
  });

  it("strips only the digest: an id that holds a `#` keeps it", () => {
    expect(operatorOf(`team#blue#${digest}`)).toBe("team#blue");
    expect(operatorOf("team#blue")).toBe("team#blue");
  });
});
