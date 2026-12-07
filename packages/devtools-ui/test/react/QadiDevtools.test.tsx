/**
 * `<QadiDevtools>` mounts the island through `mountDevtools` and only forwards (BEH-QD-955, DVISL-08).
 *
 * The component holds no state and draws nothing: each case reads the one island host the mount
 * point holds, the model's rows through the host's open root, or the mount record the island keeps.
 */
import { act, cleanup, render } from "@testing-library/react";
import { EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import { decisionRecord, sourceOf } from "../support/records.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { within } from "../support/within.ts";

afterEach(cleanup);

const hostsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll("div")).filter((element) => element.shadowRoot !== null);

/** The grid rows the one host's open dock shows, once it is opened by its pill. */
const rowsOf = async (container: HTMLElement): Promise<number> => {
  const [host] = hostsOf(container);
  const root = host?.shadowRoot;
  if (root === null || root === undefined) throw new Error("no island host with an open root");
  const queries = within(root);
  const pill = queries.queryByRole("button", /^Qadi devtools/);
  if (pill !== null) await act(async () => pill.click());
  await act(async () => {});
  return queries.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1").length;
};

describe("<QadiDevtools> (DVISL-08)", () => {
  it("renders one mount point that holds one island host with an open shadow root", () => {
    const { container } = render(<QadiDevtools />);

    const point = container.firstElementChild;
    expect(point instanceof HTMLElement && point.style.display).toBe("contents");
    expect(point?.children.length).toBe(1);
    expect(hostsOf(container).length).toBe(1);
    expect(hostsOf(container)[0]?.shadowRoot?.mode).toBe("open");
  });

  it("forwards a changed prop to the island's configure, so the model reads the new input", async () => {
    const first = [decisionRecord({ evaluationId: "a", at: 100 })];
    const second = [...first, decisionRecord({ evaluationId: "b", at: 200 })];
    const { container, rerender } = render(<QadiDevtools source={sourceOf(first)} />);
    await act(async () => {});
    expect(await rowsOf(container)).toBe(1);

    rerender(<QadiDevtools source={sourceOf(second)} />);
    await act(async () => {});

    expect(await rowsOf(container)).toBe(2);
    expect(hostsOf(container).length).toBe(1);
  });

  it("removes the host when the component unmounts, and the element can be mounted again", () => {
    const { container, unmount } = render(<QadiDevtools />);
    const point = container.firstElementChild;
    if (point === null) throw new Error("no mount point");

    unmount();

    expect(point.children.length).toBe(0);
    const again = mountDevtools(point, {});
    expect(point.children.length).toBe(1);
    again.unmount();
  });

  it("ends with one host under StrictMode, whose mount, unmount, mount is the island's own remount", () => {
    const { container, unmount } = render(
      <StrictMode>
        <QadiDevtools />
      </StrictMode>,
    );

    expect(hostsOf(container).length).toBe(1);

    unmount();
    expect(container.querySelectorAll("div").length).toBe(0);
  });

  it("refuses a second mount on its point, because the wrapper went through the island's mount record", () => {
    const { container } = render(<QadiDevtools />);
    const point = container.firstElementChild;
    if (point === null) throw new Error("no mount point");

    expect(() => mountDevtools(point, {})).toThrow(/already holds a mounted dock/);
  });
});

const editor = makeSubject({ id: "u1", roles: ["Editor"] });
const isEditor = hasRole("Editor");

/** The one host's open root, opened by its pill and moved to `tab`. */
const openedAt = async (container: HTMLElement, tab: string): Promise<ShadowRoot> => {
  const [host] = hostsOf(container);
  const root = host?.shadowRoot;
  if (root === null || root === undefined) throw new Error("no island host with an open root");
  const queries = within(root);
  const pill = queries.queryByRole("button", /^Qadi devtools/);
  if (pill !== null) await act(async () => pill.click());
  await act(async () => queries.getByRole("tab", tab).click());
  await act(async () => {});
  return root;
};

const guardsIn = (root: ShadowRoot): number => root.querySelectorAll("[data-testid=qadi-instance]").length;

describe("<QadiDevtools> inside a QadiProvider (ADR-QD-245, DVPRE-02)", () => {
  it("lists the provider's guard in the Guards tab with no prop given", async () => {
    const { container } = render(
      <QadiProvider atoms={makeQadiAtoms(EvaluationServicesNone)} subject={editor} instrument>
        <Can policy={isEditor}>yes</Can>
        <QadiDevtools />
      </QadiProvider>,
    );
    await act(async () => {});

    expect(guardsIn(await openedAt(container, "Guards"))).toBe(1);
  });
});
