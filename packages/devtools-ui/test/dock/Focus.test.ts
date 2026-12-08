/**
 * The focus ring a script's focus keeps (DVISL-05, ADR-QD-242).
 *
 * A heading a pointer press moves focus to is matched by no `:focus-visible`, so the fallback attribute is the only
 * thing that draws its ring: `focusWithRing` keeps it until the node loses focus.
 */
import { afterEach, describe, expect, it } from "vitest";
import { focusWithRing } from "../../src/dock/Focus.ts";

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

describe("focusWithRing", () => {
  it("keeps the fallback attribute across a task while the node holds focus, and drops it on blur", async () => {
    const node = heading();

    focusWithRing(node);
    await task();

    expect(rootOf(node)?.activeElement).toBe(node);
    expect(node.hasAttribute("data-programmatic-focus")).toBe(true);
    node.blur();
    expect(node.hasAttribute("data-programmatic-focus")).toBe(false);
  });
});
