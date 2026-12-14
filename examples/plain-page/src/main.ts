/**
 * The plain host: no framework, a hostile stylesheet, one dock.
 *
 * The page mounts the island with `mountDevtools` over a fixed set of records, a catalogue of two roles and two policies
 * (what the Access tab asks about) and one gate registry holding a guard that stands for the marker inside the host
 * widget's own shadow root. It exposes nothing global. Two query parameters let a spec read the page two ways:
 * `hostile=off` drops the hostile stylesheet (the reference the dock's computed styles are compared with), and
 * `mount=button` leaves the mounting to a host button (so a host element's styles are read before and after).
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
  makeGateRegistry,
  makeSubjectId,
  permission,
  role,
} from "@qadi/core";
import type { AllowingTrace, DenyingTrace } from "@qadi/core";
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
const catalogue = {
  // The page's own policy first, under a name: it is the one every record carries, so the Policies tab keeps opening on it.
  policies: { docRead: policy, docEdit: anyOf([hasRole("editor"), hasAttribute("clearance", gte(1))]) },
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
}): StoredRecord => {
  const { evaluationId, subject } = options;
  const subjectId = makeSubjectId(subject);
  const decision = options.allowed
    ? new Allow({ evaluationId, subjectId, durationMillis: 1, trace: allowTrace })
    : new Deny({ evaluationId, subjectId, durationMillis: 1, trace: denyTrace });
  return new StoredRecord({
    environment: options.environment,
    record: new DecisionRecord({
      evaluationId,
      at: options.at,
      subjectId,
      policy,
      action: "read",
      resource: { id: options.resourceId },
      outcome: new Decided({ decision }),
    }),
  });
};

const record = (index: number): StoredRecord =>
  stored({
    evaluationId: `ev-${index}`,
    at: 1_000 + index,
    environment: index % 4 === 0 ? "Client" : "Server",
    subject: index % 2 === 0 ? "alice" : "bob",
    resourceId: index % 5 === 0 ? LONG_ID : `doc-${index}`,
    allowed: index % 3 !== 0,
  });

/** One evaluation seen twice, by the server and by the client, which disagree: the log pairs the two rows. */
const pair: ReadonlyArray<StoredRecord> = [
  stored({ evaluationId: "ev-pair", at: 2_000, environment: "Server", subject: "alice", resourceId: "doc-pair", allowed: true }),
  stored({ evaluationId: "ev-pair", at: 2_001, environment: "Client", subject: "alice", resourceId: "doc-pair", allowed: false }),
];

const params = new URLSearchParams(window.location.search);
if (params.get("hostile") === "off") {
  for (const link of document.querySelectorAll('link[rel="stylesheet"]')) link.remove();
}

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

const records = [...Array.from({ length: 40 }, (_, index) => record(index)), ...pair];
const host = document.querySelector("#dock-mount");
// A page served under `style-src 'nonce-…'` stamps the nonce on its entry script; the dock's `<style>` fallback carries it.
const nonce = document.querySelector<HTMLScriptElement>('script[type="module"]')?.nonce;
const mount = (): void => {
  if (host === null) return;
  mountDevtools(host, {
    url: "/api",
    source: sourceFromRecords(records),
    // The journeys load a 5,000-record backlog over the stream beside these 42 (5,042 rows); the log keeps them all.
    capacity: 10_000,
    gates,
    catalogue,
    ...(nonce === undefined || nonce === "" ? {} : { shell: { styleNonce: nonce } }),
  });
};

if (params.get("mount") === "button") {
  document.querySelector('[data-testid="mount-dock"]')?.addEventListener("click", mount, { once: true });
} else mount();

const dialog = document.querySelector("dialog");
document.querySelector('[data-testid="open-host-dialog"]')?.addEventListener("click", () => dialog?.showModal());
document.querySelector('[data-testid="close-host-dialog"]')?.addEventListener("click", () => dialog?.close());
