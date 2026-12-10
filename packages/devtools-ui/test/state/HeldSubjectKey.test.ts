/**
 * The subject key the dock holds when a sandbox's own key is handed to it (ADR-QD-248).
 */
import { describe, expect, it } from "vitest";
import { heldSubjectKey } from "../../src/state/HeldSubjectKey.ts";

describe("heldSubjectKey", () => {
  it("the key the active sandbox minted is not a change: the held key stays", () => {
    expect(heldSubjectKey("alice", "minted", "minted")).toBe("alice");
  });

  it("any other key is the next one, a third subject's included", () => {
    expect(heldSubjectKey("alice", "bob", "minted")).toBe("bob");
    expect(heldSubjectKey("alice", undefined, "minted")).toBeUndefined();
  });

  it("with no sandbox key, the next key is the next one, and the real key coming back equals the held one", () => {
    expect(heldSubjectKey("alice", "alice", undefined)).toBe("alice");
    expect(heldSubjectKey("alice", "bob", undefined)).toBe("bob");
    expect(heldSubjectKey(undefined, undefined, undefined)).toBeUndefined();
  });
});
