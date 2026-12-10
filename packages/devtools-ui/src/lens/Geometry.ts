/**
 * Pointing at a guard on the page, in both directions: measuring where a guard is, and
 * finding which guard a point or a click is on (DVISL-07).
 *
 * The measuring rules are the former `@qadi/devtools` React dock's, kept: this file
 * imports no React and no `effect/ui`, so the same geometry serves every renderer. What it
 * adds is reach into open shadow roots, which a plain `elementFromPoint` stops at.
 *
 * ## Why a `Range` and not `getBoundingClientRect`
 *
 * A marker is `display: contents`, which is what makes it free: it generates no box, so it
 * has no rect of its own and `marker.getBoundingClientRect()` is all zeros. A `Range` over the
 * element's *contents* measures what is actually there, text nodes included. A guard that
 * rendered nothing measures as a zero-area rect at its insertion point, which is not a failure
 * to handle away but the answer to "why is this button missing".
 *
 * ## What it reads
 *
 * Geometry and identity only, never text, attributes or form values, and only open shadow roots:
 * a root that is closed is reported, not entered (T-122-32).
 */
import * as Data from "effect/Data";

/** What the lens found for one instance, in document coordinates. */
export interface GateBox {
  readonly id: string;
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  /**
   * The guard rendered nothing, so there is a place but no thing.
   *
   * Reported rather than filtered: a caller drawing this needs to draw a caret rather than a
   * box, and a caller counting them needs to say "3 guards, 1 rendering nothing" instead of
   * silently showing two.
   */
  readonly empty: boolean;
}

/** What a registered guard offers the lens: its id and, when it has one, its marker. */
export interface LocatedGate {
  readonly id: string;
  readonly element?: unknown;
}

/**
 * Whether this is something the lens can measure.
 *
 * A type predicate rather than a cast: the model carries `element` as `unknown` because a
 * headless model has no business knowing what one is, and narrowing it is this file's job.
 * Duck-typed on `ownerDocument` and `getBoundingClientRect`, so a test double satisfying both
 * still works and so does a node from another document.
 */
export const isMeasurable = (value: unknown): value is Element =>
  typeof value === "object" &&
  value !== null &&
  "ownerDocument" in value &&
  "getBoundingClientRect" in value;

/**
 * Measures one marker, in document coordinates.
 *
 * Scroll offsets are added, so a box is the same wherever the page is scrolled to; the overlay
 * subtracts them again when it writes viewport coordinates for its fixed boxes.
 */
export const boxOf = (id: string, element: Element): GateBox | undefined => {
  const document = element.ownerDocument;
  const view = document.defaultView;
  if (view === null) return undefined;

  const range = document.createRange();
  range.selectNodeContents(element);
  const rect = range.getBoundingClientRect();

  return {
    id,
    top: rect.top + view.scrollY,
    left: rect.left + view.scrollX,
    width: rect.width,
    height: rect.height,
    empty: rect.width === 0 && rect.height === 0,
  };
};

/** Whether a guard can be outlined, and when it cannot, why not. */
export type Locatability = Data.TaggedEnum<{
  Locatable: { readonly element: Element };
  NotLocatable: { readonly reason: string };
}>;

export const Locatability = Data.taggedEnum<Locatability>();

/** A guard with no marker of its own: a hook, or an Effect UI gate, has no node to outline. */
export const HEADLESS_REASON = "not locatable: headless, it has no node of its own";

/** A guard whose marker sits in a root the lens may not enter. */
export const CLOSED_ROOT_REASON = "not locatable: inside a closed shadow root";

const isShadowRoot = (node: Node): node is ShadowRoot => node.nodeType === 11 && "host" in node;

/** The shadow root `element` sits in, or `undefined` when it sits in a document or a detached tree. */
const shadowRootOf = (element: Element): ShadowRoot | undefined => {
  const root = element.getRootNode();
  return isShadowRoot(root) ? root : undefined;
};

/** Whether any root between `element` and the document refuses a look inside: its host's `shadowRoot` is `null`. */
const insideClosedRoot = (element: Element): boolean => {
  let root = shadowRootOf(element);
  while (root !== undefined) {
    if (root.host.shadowRoot === null) return true;
    root = shadowRootOf(root.host);
  }
  return false;
};

/**
 * Whether the lens can outline this guard.
 *
 * Reported, never skipped silently: a caller listing the guards says "not locatable" with the
 * reason beside each, and draws no box for it.
 */
export const locatability = (gate: { readonly element?: unknown }): Locatability => {
  const { element } = gate;
  if (!isMeasurable(element)) return Locatability.NotLocatable({ reason: HEADLESS_REASON });
  return insideClosedRoot(element)
    ? Locatability.NotLocatable({ reason: CLOSED_ROOT_REASON })
    : Locatability.Locatable({ element });
};

/** Measures every guard that is locatable, skipping those that are not. */
export const boxesOf = (instances: ReadonlyArray<LocatedGate>): ReadonlyArray<GateBox> =>
  instances.flatMap((instance) => {
    const found = locatability(instance);
    if (!Locatability.$is("Locatable")(found)) return [];
    const box = boxOf(instance.id, found.element);
    return box === undefined ? [] : [box];
  });

/** The element's parent in the composed tree: its parent element, else the host of the root it sits in. */
const composedParent = (element: Element): Element | null => element.parentElement ?? shadowRootOf(element)?.host ?? null;

/** The nearest guard containing `start`, itself included, found by walking up through shadow hosts. */
const gateIdContaining = (start: Element | null, instances: ReadonlyArray<LocatedGate>): string | undefined => {
  let node: Element | null = start;
  while (node !== null) {
    const current = node;
    const match = instances.find((instance) => instance.element === current);
    if (match !== undefined) return match.id;
    node = composedParent(current);
  }
  return undefined;
};

/** Whether `element` is one of the roots' hosts, or sits inside one: the dock and the overlay are never a guard's content. */
const insideAny = (element: Element, roots: ReadonlyArray<ShadowRoot>): boolean =>
  roots.some((root) => element.shadowRoot === root || element.getRootNode() === root);

/**
 * The innermost element at a point, descending each open shadow root with its own
 * `elementsFromPoint`.
 *
 * A point over the dock or the overlay answers `null` and not the page beneath: the dock may be
 * mounted inside a guarded subtree, and a pointer over it must not resolve to that guard.
 */
const innermostAt = (target: Document, x: number, y: number, skip: ReadonlyArray<ShadowRoot>): Element | null => {
  let scope: Document | ShadowRoot = target;
  let found: Element | null = null;
  for (;;) {
    const hits: ReadonlyArray<Element> = scope.elementsFromPoint(x, y);
    const top = hits[0];
    if (top === undefined) return found;
    if (insideAny(top, skip)) return null;
    found = top;
    const inner: ShadowRoot | null = top.shadowRoot;
    if (inner === null || inner === scope) return found;
    scope = inner;
  }
};

/**
 * The instance id of the nearest guard containing a point, or `undefined`.
 *
 * Matched by **element identity** against the markers the registry holds, not by a
 * `[data-qadi-gate]` selector: the attribute is for a person reading the DOM, and making it the
 * lookup would put a string contract between two packages that do not import each other, which
 * is the silent-failure shape ADR-QD-052 was written about. The walk goes up from the innermost
 * element the point reaches, through each shadow root's host, so the nearest guard wins where
 * they nest. `skip` names the roots (the dock's and the overlay's) the point must not resolve through.
 */
export const gateIdAt = (
  target: Document,
  x: number,
  y: number,
  instances: ReadonlyArray<LocatedGate>,
  skip: ReadonlyArray<ShadowRoot> = [],
): string | undefined => gateIdContaining(innermostAt(target, x, y, skip), instances);

/** What `gateIdOfClick` reads of a click: a `MouseEvent` fits, and so does a plain record. */
export interface ClickLike {
  readonly detail: number;
  readonly target: EventTarget | null;
  readonly clientX: number;
  readonly clientY: number;
  readonly composedPath?: () => ReadonlyArray<EventTarget>;
}

/**
 * The instance id of the guard a click was made on, or `undefined`.
 *
 * A click a pointer made is placed by where the pointer was, as `gateIdAt` places it. One a
 * keyboard made, on a control with focus, reports `detail` 0 and no pointer, and a point read
 * from it would land at the page's corner, on whatever guard wraps the page. That click is placed
 * by the element it was made on: `composedPath()[0]`, which names the real target inside an open
 * shadow root where `target` names its host. A click with no pointer whose origin is not an
 * element has nothing else to go on, so it falls back to its coordinates.
 */
export const gateIdOfClick = (
  doc: Document,
  click: ClickLike,
  instances: ReadonlyArray<LocatedGate>,
  skip: ReadonlyArray<ShadowRoot> = [],
): string | undefined => {
  const origin = click.composedPath?.()[0] ?? click.target;
  return click.detail === 0 && origin instanceof Element
    ? insideAny(origin, skip)
      ? undefined
      : gateIdContaining(origin, instances)
    : gateIdAt(doc, click.clientX, click.clientY, instances, skip);
};

/** A box, in viewport coordinates, the popover is placed against. */
export interface AnchorBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** Where the popover goes and how wide it is, in viewport coordinates. */
export interface PopoverPlacement {
  readonly top: number;
  readonly left: number;
  readonly width: number;
}

const GAP = 8;
const MARGIN = 8;

/** `value` held between `low` and `high`; when the range is empty, `low` wins. */
const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(value, high));

/** The custom property the sandbox banner writes its block size on, on the dock's host and the overlay's (`style.setProperty`, INV-QD-477). */
export const BANNER_BLOCK_PROPERTY = "--qd-banner-block";

/** The banner's block size in pixels as `host` carries it, or 0 where there is no host or no banner. */
export const bannerInsetOf = (host: HTMLElement | undefined): number => {
  const read = Number.parseFloat(host?.style.getPropertyValue(BANNER_BLOCK_PROPERTY) ?? "");
  return Number.isFinite(read) ? read : 0;
};

/**
 * Where the popover sits against a gate's box: 8 px below it, flipped above when it would
 * overflow the viewport, then clamped to 8 px from every edge (the top one below the banner's `inset`).
 *
 * The width is the requested one, held to `viewport - 16`, so a popover wider than a narrow
 * viewport shrinks and does not leave it. All three are viewport coordinates, because the
 * popover is fixed.
 */
export const popoverPosition = (
  box: AnchorBox,
  size: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
  inset = 0,
): PopoverPlacement => {
  const width = Math.min(size.width, viewport.width - 2 * MARGIN);
  const below = box.top + box.height + GAP;
  const top = below + size.height > viewport.height - MARGIN ? box.top - GAP - size.height : below;
  return {
    top: clamp(top, inset + MARGIN, viewport.height - MARGIN - size.height),
    left: clamp(box.left, MARGIN, viewport.width - MARGIN - width),
    width,
  };
};
