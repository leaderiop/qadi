/**
 * The focus ring a script's focus keeps (DVISL-05, ADR-QD-242).
 *
 * A heading a pointer press moves focus to is matched by no `:focus-visible`, so the fallback attribute is the only
 * thing that draws its ring: `focusAndHoldRing` keeps it until the node loses focus, where `focusWithRing` drops it
 * after one task.
 */
import { afterEach, describe, expect, it } from "vitest";
import { focusAndHoldRing, focusWithRing } from "../../src/dock/Focus.ts";

const hosts: Array<HTMLElement> = [];

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

/** A focusable heading in an open shadow root, as the dock draws one. */
const heading = (): HTMLElement => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  hosts.push(host);
  const root = host.attachShadow({ mode: "open" });
  const node = document.createElement("div");
  node.tabIndex = -1;
  root.appendChild(node);
  return node;
};

const rootOf = (node: HTMLElement): ShadowRoot | undefined => {
  const root = node.getRootNode();
  return root instanceof ShadowRoot ? root : undefined;
};

const task = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("focusAndHoldRing", () => {
  it("keeps the fallback attribute across a task while the node holds focus, and drops it on blur", async () => {
    const node = heading();

    focusAndHoldRing(node);
    await task();

    expect(rootOf(node)?.activeElement).toBe(node);
    expect(node.hasAttribute("data-programmatic-focus")).toBe(true);
    node.blur();
    expect(node.hasAttribute("data-programmatic-focus")).toBe(false);
  });

  it("is what focusWithRing is not: that one drops the attribute after one task", async () => {
    const node = heading();

    focusWithRing(node);
    expect(node.hasAttribute("data-programmatic-focus")).toBe(true);
    await task();

    expect(node.hasAttribute("data-programmatic-focus")).toBe(false);
  });
});
