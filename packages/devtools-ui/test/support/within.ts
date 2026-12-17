/**
 * Queries scoped into a shadow root, by role and accessible name.
 *
 * `@testing-library/dom` is not in the catalog, so `within` is a small root-scoped reader: an explicit
 * `role`, or the one role a native `button` has; a name from `aria-label`, then `aria-labelledby`
 * resolved in the same root, then the element's text without anything `aria-hidden`. It reads what a
 * reader of the accessibility tree would, which is all a shell test needs.
 *
 * Apart from `mountDock.ts` because that module imports `act`, which switches React's act environment
 * on for every test that loads it, and a test of the Effect UI host drives React without `act`.
 */

/** What a query matches a name against: the exact text, or a pattern. */
export type NameMatcher = string | RegExp;

/** The queries over one root. */
export interface Within {
  readonly queryAllByRole: (role: string, name?: NameMatcher) => ReadonlyArray<HTMLElement>;
  readonly queryByRole: (role: string, name?: NameMatcher) => HTMLElement | null;
  /** Throws when there is not exactly one match. */
  readonly getByRole: (role: string, name?: NameMatcher) => HTMLElement;
}

const NATIVE_ROLES: Readonly<Record<string, string>> = { button: "button" };

const roleOf = (element: Element): string | undefined =>
  element.getAttribute("role") ?? (Object.hasOwn(NATIVE_ROLES, element.localName) ? NATIVE_ROLES[element.localName] : undefined);

const textOf = (node: Node): string =>
  Array.from(node.childNodes)
    .map((child) =>
      child instanceof Element
        ? child.getAttribute("aria-hidden") === "true"
          ? ""
          : textOf(child)
        : (child.textContent ?? ""),
    )
    .join("");

/** The accessible name of an element of `root`, trimmed. */
export const nameOf = (root: ShadowRoot, element: Element): string => {
  const label = element.getAttribute("aria-label");
  if (label !== null) return label;
  const by = element.getAttribute("aria-labelledby");
  if (by !== null) {
    return by
      .split(/\s+/)
      .map((id) => root.getElementById(id))
      .map((target) => (target === null ? "" : textOf(target)))
      .join(" ")
      .trim();
  }
  return textOf(element).trim();
};

const matches = (wanted: NameMatcher | undefined, name: string): boolean =>
  wanted === undefined || (typeof wanted === "string" ? name === wanted : wanted.test(name));

/** The queries scoped to `root`. */
export const within = (root: ShadowRoot): Within => {
  const queryAllByRole = (role: string, name?: NameMatcher): ReadonlyArray<HTMLElement> =>
    Array.from(root.querySelectorAll<HTMLElement>("*")).filter(
      (element) => roleOf(element) === role && matches(name, nameOf(root, element)),
    );
  return {
    queryAllByRole,
    queryByRole: (role, name) => queryAllByRole(role, name)[0] ?? null,
    getByRole: (role, name) => {
      const found = queryAllByRole(role, name);
      const [only] = found;
      if (found.length !== 1 || only === undefined) {
        throw new Error(`expected one ${role} named ${String(name)}, found ${String(found.length)}`);
      }
      return only;
    },
  };
};
