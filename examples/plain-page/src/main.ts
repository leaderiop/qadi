/**
 * The plain host: no framework, a hostile stylesheet, one dock.
 *
 * The page mounts the island with `mountDevtools` over a fixed set of records, a catalogue of two roles and two policies
 * (what the Access tab asks about) and one gate registry holding a guard that stands for the marker inside the host
 * widget's own shadow root. It exposes nothing global. Five query parameters let a spec read the page five ways:
 * `hostile=off` drops the hostile stylesheet (the reference the dock's computed styles are compared with),
 * `mount=button` leaves the mounting to a host button (so a host element's styles are read before and after), and
 * `gate=linked` adds a second guard, linked to a record of the page, with the questions asked and an invalidate (the Guards tab's
 * controls), so the page without it keeps its one guard and one lens box, and `widget=button` puts a button inside the widget's
 * marker, so a keyboard can pick the guard inside the widget's shadow root (the lens journey), and `log=empty` mounts with the
 * routes' `url` and no in-page records, `log=none` with neither (the explanation cards a spec reaches, `journeys/states.spec.ts`).
 *
 * The mount is the one call a host writes. In a production build it is Dormant until the toggle chord's probe of
 * `/api/__diagnostics` answers 200, which the preview server decides (`vite.config.ts`).
 */
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  GatePolicy,
  StoredRecord,
  anyOf,
  gateWriterFor,
  gte,
  hasAttribute,
  hasPermission,
  hasRole,
  inArray,
  labeled,
  makeGateRegistry,
  makeSubjectId,
  permission,
  role,
} from "@qadi/core";
import type { AllowingTrace, DenyingTrace, Policy, Trace } from "@qadi/core";
import { sourceFromRecords } from "@qadi/devtools";
import { mountDevtools } from "@qadi/devtools-ui";
import { HostWidget, defineHostWidget } from "./HostWidget.ts";

const read = permission("doc", "read");
const policy = hasPermission(read);

/**
 * What the Access tab asks about: two declared roles and one policy that lets an editor in by role and anyone else in by an
 * attribute, so a matrix over the roles has a cell that reads the attribute port and one that does not, and a fault armed
 * on that port turns only the cells that read it. The catalogue declares no actions: the viewer types them in the form.
 */
const editor = role({ name: "editor", permissions: [permission("doc", "edit"), read] });
const reader = role({ name: "reader", permissions: [read] });

/**
 * Three revisions of one name, `docReview`, so the Policies tab's Diff compares revisions and offers `Compare with` (it needs
 * two earlier ones): the catalogue declares the newest, and two of the page's forty records were decided by the earlier two,
 * the first before the second. Each is a `labeled` root, which is what gives a record's policy the name.
 */
const reviewV1 = labeled("docReview", hasRole("editor"));
const reviewV2 = labeled("docReview", anyOf([hasRole("editor"), hasRole("reader")]));
const reviewV3 = labeled("docReview", anyOf([hasRole("editor"), hasRole("reader"), hasPermission(read)]));
/**
 * A policy with a requirement no remedy can be built for: its `team` list is empty, and an empty `in` accepts nothing, so the
 * Simulator's what-if offers `with role editor` and names `team` under `no remedy could be built for`. Declared before
 * `docReview`, so the declared `docReview` stays the Policies rail's last.
 */
const docShare = anyOf([hasRole("editor"), hasAttribute("team", inArray([]))]);
const catalogue = {
  // The page's own policy first, under a name: it is the one every record carries, so the Policies tab keeps opening on it.
  policies: { docRead: policy, docEdit: anyOf([hasRole("editor"), hasAttribute("clearance", gte(1))]), docShare, docReview: reviewV3 },
  roles: [editor, reader],
} as const;

const allowTrace: AllowingTrace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] };
const denyTrace: DenyingTrace = {
  policyTag: "HasPermission",
  allowed: false,
  reason: "the subject does not hold doc:read",
  children: [],
  obligations: [],
};

/** A resource id of 300 characters, so a cell that does not wrap or truncate widens its panel. */
const LONG_ID = `long-resource-${"x".repeat(286)}`;

const stored = (options: {
  readonly evaluationId: string;
  readonly at: number;
  readonly environment: string;
  readonly subject: string;
  readonly resourceId: string;
  readonly allowed: boolean;
  /** The policy and its traces, when not the page's own. */
  readonly decidedBy?: { readonly policy: Policy; readonly allow: AllowingTrace; readonly deny: DenyingTrace };
}): StoredRecord => {
  const { evaluationId, subject } = options;
  const subjectId = makeSubjectId(subject);
  const by = options.decidedBy ?? { policy, allow: allowTrace, deny: denyTrace };
  const decision = options.allowed
    ? new Allow({ evaluationId, subjectId, durationMillis: 1, trace: by.allow })
    : new Deny({ evaluationId, subjectId, durationMillis: 1, trace: by.deny });
  return new StoredRecord({
    environment: options.environment,
    record: new DecisionRecord({
      evaluationId,
      at: options.at,
      subjectId,
      policy: by.policy,
      action: "read",
      resource: { id: options.resourceId },
      outcome: new Decided({ decision }),
    }),
  });
};

/** A trace node of a role leaf, and a `labeled` root's trace over its child. */
const roleNode = (name: string, allowed: boolean): Trace => ({
  policyTag: "HasRole",
  allowed,
  ...(allowed ? {} : { reason: `the subject does not hold the role ${name}` }),
  children: [],
  obligations: [],
});
const labeledOver = <T extends Trace>(child: T): T => ({ ...child, policyTag: "Labeled", label: "docReview", children: [child] });

/** The two earlier `docReview` revisions, by the index of the record each decided (an allow and a denial). */
const reviews: Readonly<Record<number, NonNullable<Parameters<typeof stored>[0]["decidedBy"]>>> = {
  38: {
    policy: reviewV1,
    allow: labeledOver({ ...roleNode("editor", true), allowed: true }),
    deny: labeledOver({ ...roleNode("editor", false), allowed: false }),
  },
  39: {
    policy: reviewV2,
    allow: labeledOver({ policyTag: "AnyOf", allowed: true, children: [roleNode("editor", true)], obligations: [] }),
    deny: labeledOver({
      policyTag: "AnyOf",
      allowed: false,
      reason: "no branch allowed",
      children: [roleNode("editor", false), roleNode("reader", false)],
      obligations: [],
    }),
  },
};

const record = (index: number): StoredRecord => {
  const review = reviews[index];
  return stored({
    evaluationId: `ev-${index}`,
    at: 1_000 + index,
    environment: index % 4 === 0 ? "Client" : "Server",
    subject: index % 2 === 0 ? "alice" : "bob",
    resourceId: index % 5 === 0 ? LONG_ID : `doc-${index}`,
    allowed: index % 3 !== 0,
    ...(review === undefined ? {} : { decidedBy: review }),
  });
};

/** One evaluation seen twice, by the server and by the client, which disagree: the log pairs the two rows. */
const pair: ReadonlyArray<StoredRecord> = [
  stored({ evaluationId: "ev-pair", at: 2_000, environment: "Server", subject: "alice", resourceId: "doc-pair", allowed: true }),
  stored({ evaluationId: "ev-pair", at: 2_001, environment: "Client", subject: "alice", resourceId: "doc-pair", allowed: false }),
];

const params = new URLSearchParams(window.location.search);
if (params.get("hostile") === "off") {
  for (const link of document.querySelectorAll('link[rel="stylesheet"]')) link.remove();
}

// Before the element upgrades, so its root is built with the button.
document.querySelector("host-widget")?.toggleAttribute("focusable", params.get("widget") === "button");
defineHostWidget();
const widget = document.querySelector("host-widget");
const marker = widget instanceof HostWidget ? widget.marker : undefined;

const gates = makeGateRegistry();
const writer = gateWriterFor(gates);
if (writer !== undefined && marker !== undefined) {
  writer.register({
    id: "widget-action",
    binding: "react",
    kind: "Can",
    policy: GatePolicy.Body({ policy }),
    state: "Allowed",
    decisionId: undefined,
    resource: undefined,
    element: marker,
  });
}

/**
 * With `gate=linked`, a second guard over the host's `Linked action` button: a `Cannot` asking the same question as the widget's,
 * linked to the page's record `ev-1` (an allow, so it renders `Allowed`), which gives the Guards tab its `Show decision`. The page
 * then also hands the question asked, so the tab lists it with its two guards and `highlight 2`, and an invalidate, so it offers
 * `invalidate all`; the invalidate does nothing visible and counts its calls on the button's `data-invalidated`.
 */
const linked = params.get("gate") === "linked";
const linkedAction = document.querySelector<HTMLElement>('[data-testid="linked-action"]');
if (linked && writer !== undefined && linkedAction !== null) {
  writer.register({
    id: "linked-action",
    binding: "react",
    kind: "Cannot",
    policy: GatePolicy.Body({ policy }),
    state: "Allowed",
    decisionId: "ev-1",
    resource: undefined,
    element: linkedAction,
  });
}
const asked = [{ policy }];
const onInvalidate = (): void => {
  if (linkedAction !== null) linkedAction.dataset["invalidated"] = String(Number(linkedAction.dataset["invalidated"] ?? "0") + 1);
};

const records = [...Array.from({ length: 40 }, (_, index) => record(index)), ...pair];
/** `empty`: the stream alone, so the log shows what the routes say; `none`: no source at all. Anything else: both. */
const log = params.get("log");
const host = document.querySelector("#dock-mount");
// A page served under `style-src 'nonce-…'` stamps the nonce on its entry script; the dock's `<style>` fallback carries it.
const nonce = document.querySelector<HTMLScriptElement>('script[type="module"]')?.nonce;
const mount = (): void => {
  if (host === null) return;
  mountDevtools(host, {
    ...(log === "none" ? {} : { url: "/api" }),
    ...(log === "empty" || log === "none" ? {} : { source: sourceFromRecords(records) }),
    // The journeys load a 5,000-record backlog over the stream beside these 42 (5,042 rows); the log keeps them all.
    capacity: 10_000,
    gates,
    catalogue,
    ...(linked ? { questions: () => asked, onInvalidate } : {}),
    ...(nonce === undefined || nonce === "" ? {} : { shell: { styleNonce: nonce } }),
  });
};

if (params.get("mount") === "button") {
  document.querySelector('[data-testid="mount-dock"]')?.addEventListener("click", mount, { once: true });
} else mount();

const dialog = document.querySelector("dialog");
document.querySelector('[data-testid="open-host-dialog"]')?.addEventListener("click", () => dialog?.showModal());
document.querySelector('[data-testid="close-host-dialog"]')?.addEventListener("click", () => dialog?.close());
