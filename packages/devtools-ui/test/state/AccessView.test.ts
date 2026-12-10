import { describe, expect, it } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import { matrixText } from "@qadi/devtools";
import { accessLayout } from "../../src/state/AccessView.ts";

describe("accessLayout (ADR-QD-248, BEH-QD-1022, INV-QD-478)", () => {
  it("is the model's empty card while the question resolves to no policy", () => {
    expect(accessLayout({ policy: undefined }).empty).toBe(matrixText.empty);
  });

  it("holds no empty card once a policy is there to ask about", () => {
    expect(accessLayout({ policy: hasPermission(permission("doc", "read")) }).empty).toBeUndefined();
  });
});
