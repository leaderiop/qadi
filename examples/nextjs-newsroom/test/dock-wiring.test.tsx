/**
 * What the dock's wiring read sees, and what the dock is and is not handed.
 *
 * The integration `@qadi/react` and `@qadi/devtools` cannot test alone: neither
 * depends on the other (ADR-QD-053), and the example is the one place both
 * meet. `useDevtoolsFeed` builds the feed from the provider's registry and
 * `useDiagnostics` is devtools' own hook, so what this proves is that the two
 * fit — structurally and in behaviour — with **no** hoisting in `atoms.ts`.
 *
 * It used to prove the opposite shape. A layer *value* built twice is two
 * caches, so the dock's own build of `browserLayer` read a throwaway and the
 * Services panel said "0 completed entries" for as long as the page stayed
 * open; the example hoisted the cache out of the layer by hand to stop it
 * (CCR-QD-200). The property is `@qadi/react`'s now
 * (`DevtoolsFeed.test.tsx`), and this is its cross-package proof. The gate registry
 * is the third thing the two packages meet on, and they meet on core's contract
 * instead of structurally: react's `atoms.gates` is core's `GateRegistry`, which is what the
 * dock's `gates` prop takes (ADR-QD-239).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { hasRole } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import { useDiagnostics } from "@qadi/devtools/react";
import { QadiDevtools } from "@qadi/devtools-ui/react";
import { Can, QadiProvider, useDevtoolsFeed } from "@qadi/react";
import { clientPortCalls, atoms } from "../src/client/atoms.ts";
import { users } from "../src/domain/subjects.ts";

afterEach(cleanup);

/** Compiles only while react's registry is core's `GateRegistry`, the type devtools' prop takes. */
const registryFits: GateRegistry = atoms.gates;

const dockExtras = { collector: clientPortCalls };

/** Every wiring read the dock's diagnostics took, as the dock would show it. */
const wiringReads: Array<string> = [];

const Probe = () => {
  const feed = useDevtoolsFeed(dockExtras);
  const diagnostics = useDiagnostics({ ...feed.diagnostics, intervalMillis: 20 });
  const wiring = diagnostics.reading.wiring;
  wiringReads.push(wiring._tag === "Read" ? `Read:${wiring.report.cache.size}` : wiring._tag);
  return null;
};

describe("the dock's wiring read", () => {
  it("sees the cache the provider's decisions filled, with no hoist", async () => {
    const first = users[0];
    if (first === undefined) throw new Error("nothing to evaluate with");

    render(
      <QadiProvider atoms={atoms} subject={first.subject}>
        <Can policy={hasRole("Editor")}>asked</Can>
        <Probe />
      </QadiProvider>,
    );

    await waitFor(
      () => expect(wiringReads.some((read) => /^Read:[1-9]/.test(read))).toBe(true),
      { timeout: 3000 },
    );
  });
});

describe("the dock's gate registry", () => {
  it("hands the dock the provider's gate registry, which devtools takes as it is", () => {
    const first = users[0];
    if (first === undefined) throw new Error("nothing to evaluate with");
    let captured: GateRegistry | undefined;
    const Capture = () => {
      captured = useDevtoolsFeed(dockExtras).gates;
      return null;
    };

    render(
      <QadiProvider atoms={atoms} subject={first.subject}>
        <Capture />
      </QadiProvider>,
    );

    expect(captured).toBe(atoms.gates);
    expect(captured).toBe(registryFits);
  });
});

/** The island's open shadow root: the one place the dock draws, found from the page's own container. */
const islandRoot = (container: HTMLElement): ShadowRoot | undefined => {
  for (const element of container.querySelectorAll("div")) {
    if (element.shadowRoot !== null) return element.shadowRoot;
  }
  return undefined;
};

describe("the dock, mounted through QadiDevtools", () => {
  it("draws inside an open shadow root and leaves the page's own tree alone", async () => {
    const first = users[0];
    if (first === undefined) throw new Error("nothing to evaluate with");
    const Mounted = () => <QadiDevtools {...useDevtoolsFeed(dockExtras)} />;

    const { container } = render(
      <QadiProvider atoms={atoms} subject={first.subject}>
        <Mounted />
      </QadiProvider>,
    );

    // Collapsed at first, so what the shadow root holds is the pill, named for the toggle chord.
    await waitFor(() => expect(islandRoot(container)?.querySelector("button.qd-pill")).not.toBeNull());
    expect(container.querySelector("button.qd-pill")).toBeNull();
    expect(container.querySelector('[role="region"]')).toBeNull();
  });
});

describe("the dock's props", () => {
  it("the dock is not handed a mismatch count it would never show", () => {
    // A source assertion is the honest test: the observable symptom is "nothing".
    // `diagnostics` samples `hydration`, which supersedes the legacy count, and
    // `QuestionsPanel.test.tsx` already pins that `hydration` hides it.
    const source = readFileSync(join(import.meta.dirname, "../src/client/Dock.tsx"), "utf8");
    expect(source).not.toContain("hydrationMismatches=");
  });

  it("is mounted through the island, with no spacer holding room for the old fixed dock", () => {
    const source = readFileSync(join(import.meta.dirname, "../src/client/Dock.tsx"), "utf8");
    expect(source).toContain("@qadi/devtools-ui/react");
    expect(source).not.toContain("45vh");
  });
});
