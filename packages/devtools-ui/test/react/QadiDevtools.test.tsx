/**
 * `<QadiDevtools>` mounts the island through `mountDevtools` and only forwards (BEH-QD-955, DVISL-08).
 *
 * The component holds no state and draws nothing: each case reads the one island host the mount
 * point holds, the model's rows through the host's open root, or the mount record the island keeps.
 */
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import { guard, makeGateRegistryDouble } from "../support/fixtures.ts";
import { decisionRecord, sourceOf } from "../support/records.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { eventStream, held, stubFetch } from "../support/streams.ts";
import { within } from "../support/within.ts";

// Every `configure` the wrapper makes, counted on the way through to the real mount.
const configured = vi.hoisted(() => ({ calls: 0 }));
vi.mock("../../src/MountDevtools.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/MountDevtools.ts")>();
  const counting =
    <Args extends ReadonlyArray<unknown>>(mount: (...args: Args) => ReturnType<typeof actual.mountDevtools>) =>
    (...args: Args) => {
      const handle = mount(...args);
      return {
        ...handle,
        configure: (options: Parameters<typeof handle.configure>[0]) => {
          configured.calls += 1;
          handle.configure(options);
        },
      };
    };
  return {
    ...actual,
    mountDevtools: counting(actual.mountDevtools),
    // The wrapper mounts through the island's own entry so the provider's sandbox seam reaches it.
    mountDevtoolsWith: counting(actual.mountDevtoolsWith),
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  configured.calls = 0;
});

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

describe("explicit props over the provider (ADR-QD-245, DVPRE-02)", () => {
  it("an explicit gates prop wins over the provider's registry", async () => {
    const other = makeGateRegistryDouble([guard("a"), guard("b")]);
    const { container } = render(
      <QadiProvider atoms={makeQadiAtoms(EvaluationServicesNone)} subject={editor} instrument>
        <Can policy={isEditor}>yes</Can>
        <QadiDevtools gates={other.registry} />
      </QadiProvider>,
    );
    await act(async () => {});

    // The dock subscribes to the registry it was handed, and the provider's one guard is not listed.
    expect(other.listeners()).toBe(1);
    expect(guardsIn(await openedAt(container, "Guards"))).toBe(0);
  });

  it("a prop given as undefined does not hide the provider's value", async () => {
    const { container } = render(
      <QadiProvider atoms={makeQadiAtoms(EvaluationServicesNone)} subject={editor} instrument>
        <Can policy={isEditor}>yes</Can>
        <QadiDevtools gates={undefined} />
      </QadiProvider>,
    );
    await act(async () => {});

    expect(guardsIn(await openedAt(container, "Guards"))).toBe(1);
  });

  it("outside a provider it works on its props alone, and shows the records of its source", async () => {
    const { container } = render(<QadiDevtools source={sourceOf([decisionRecord({ evaluationId: "a", at: 100 })])} />);
    await act(async () => {});

    expect(await rowsOf(container)).toBe(1);
  });

  it("switching the provider's subject empties the open dock's log before the next subject's first record", async () => {
    const bob = held();
    stubFetch([() => Promise.resolve(eventStream([decisionRecord({ evaluationId: "alice-row" })])), bob.answer]);
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const dock = <QadiDevtools url="/api" />;
    const tree = (id: string) => (
      <QadiProvider atoms={atoms} subject={makeSubject({ id, roles: ["Editor"] })}>
        {dock}
      </QadiProvider>
    );
    const { container, rerender } = render(tree("alice"));
    await waitFor(async () => expect(await rowsOf(container)).toBe(1));

    rerender(tree("bob"));
    await waitFor(async () => expect(await rowsOf(container)).toBe(0));

    await act(async () => bob.send([decisionRecord({ evaluationId: "bob-row" })]));
    await waitFor(async () => expect(await rowsOf(container)).toBe(1));
  });

  it("a re-render with the same props and the same provider configures nothing", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const dock = <QadiDevtools />;
    const tree = (roles: ReadonlyArray<string>) => (
      <QadiProvider atoms={atoms} subject={makeSubject({ id: "u1", roles })}>
        {dock}
      </QadiProvider>
    );
    const { rerender } = render(tree(["Editor"]));
    await act(async () => {});
    rerender(tree(["Editor"]));
    // The same id with other attributes re-renders the wrapper through the subject atom and keeps the key.
    rerender(tree(["Editor", "Admin"]));
    await act(async () => {});

    expect(configured.calls).toBe(0);

    // A new id is a new key: the wrapper hands it on, once.
    rerender(
      <QadiProvider atoms={atoms} subject={makeSubject({ id: "u2", roles: ["Editor"] })}>
        {dock}
      </QadiProvider>,
    );
    await act(async () => {});
    expect(configured.calls).toBe(1);
  });
});
