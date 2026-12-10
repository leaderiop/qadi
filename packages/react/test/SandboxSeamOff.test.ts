/**
 * The sandbox slot outside development: none (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * The off module is imported directly, which the `sandbox-dev-only` rule allows a test of its own package, and
 * a provider is built with it by resolving `#sandbox` to it for this file, as a production condition would.
 */
import { EvaluationServicesNone, makeSubject } from "@qadi/core";
import { act, render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { build as offBuild, sandboxSlot } from "../src/SandboxSeamOff.ts";
import { QadiProvider, makeQadiAtoms, useProvidedDevtoolsFeed } from "../src/index.ts";
import type { ProvidedDevtoolsFeed } from "../src/index.ts";

vi.mock("#sandbox", async () => await import("../src/SandboxSeamOff.ts"));

describe("the off sandbox slot", () => {
  it("answers no slot, and says it is the off build", () => {
    expect(sandboxSlot(() => undefined)).toBeUndefined();
    expect(offBuild).toBe("off");
  });

  it("a provider built with it puts sandbox: undefined on its feed", () => {
    const seen: Array<ProvidedDevtoolsFeed | undefined> = [];
    const Probe = () => {
      seen.push(useProvidedDevtoolsFeed());
      return null;
    };
    act(() => {
      render(
        createElement(
          QadiProvider,
          {
            atoms: makeQadiAtoms(EvaluationServicesNone),
            subject: makeSubject({ id: "u1" }),
            children: createElement(Probe),
          },
        ),
      );
    });
    const feed = seen.at(-1);
    expect(feed).toBeDefined();
    expect(feed?.sandbox).toBeUndefined();
    expect("sandbox" in (feed ?? {})).toBe(true);
  });
});
