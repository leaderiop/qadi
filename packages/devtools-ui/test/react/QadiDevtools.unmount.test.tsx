/**
 * The island's React root is never unmounted inside the host's React commit (BEH-QD-955).
 *
 * `QadiDevtools` unmounts the island from a layout-effect cleanup and reconfigures it from a passive effect, and React
 * refuses (and logs, in development) a synchronous unmount of a root while it is committing. Each case watches
 * `console.error` for that refusal under StrictMode, and then reads that the island's root really went.
 */
import { cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const refusals = (spy: ReturnType<typeof vi.spyOn>): ReadonlyArray<unknown> =>
  spy.mock.calls.filter((call: ReadonlyArray<unknown>) => /synchronously unmount/.test(String(call[0])));

const hostsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll("div")).filter((element) => element.shadowRoot !== null);

describe("<QadiDevtools> unmounts the island outside the host's commit (BEH-QD-955)", () => {
  it("logs no synchronous-unmount error when the host unmounts, and the island's root goes", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { container, unmount } = render(
      <StrictMode>
        <QadiDevtools subjectKey="a" />
      </StrictMode>,
    );
    const [host] = hostsOf(container);
    const root = host?.shadowRoot;
    expect(root?.querySelector("[data-qadi-renderer]")).not.toBeNull();

    unmount();
    await Promise.resolve();

    expect(refusals(error)).toEqual([]);
    expect(root?.querySelector("[data-qadi-renderer]")).toBeNull();
  });

  it("logs none when a changed subject rebuilds the island, and the old island's root goes", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { container, rerender } = render(
      <StrictMode>
        <QadiDevtools subjectKey="a" />
      </StrictMode>,
    );
    const [host] = hostsOf(container);
    const root = host?.shadowRoot;
    const before = root?.querySelector("[data-qadi-renderer]");
    expect(before).not.toBeNull();

    rerender(
      <StrictMode>
        <QadiDevtools subjectKey="b" />
      </StrictMode>,
    );
    await Promise.resolve();
    await Promise.resolve();

    expect(refusals(error)).toEqual([]);
    expect(before?.isConnected).toBe(false);
    expect(root?.querySelector("[data-qadi-renderer]")).not.toBeNull();
  });
});
