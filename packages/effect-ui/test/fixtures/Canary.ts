/**
 * What the no-secret canary (BEH-QD-897) renders: a subject whose attribute is a sentinel, a catalog
 * whose policies carry the sentinel as a label (which a disclosed trace would carry), and a page of
 * two gates over them.
 *
 * The sentinel is plain ASCII and appears nowhere else in the repository, so a substring search over
 * serialized text finds it exactly when a secret has been written there.
 */
import { definePolicies, exists, hasAttribute, hasRole, labeled, makeSubject } from "@qadi/core";
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";
import { Can } from "../../src/Gates.ts";
import { RecheckOnAdoption } from "../../src/Recheck.ts";

/** The secret under test: a subject's attribute value, and a policy label a disclosed trace carries. */
export const SENTINEL = "qadi-canary-7f3a9c";

/** The subject whose attribute is the sentinel: she holds the attribute, not the `admin` role. */
export const carol = makeSubject({ id: "carol", attributes: { clearance: SENTINEL } });

/** Another subject, to switch to. */
export const dave = makeSubject({ id: "dave", roles: ["admin"] });

/** `canRead` allows carol (she holds the attribute) and `canAdmin` denies her; both carry the sentinel as a label. */
export const catalog = definePolicies({
  canRead: labeled(SENTINEL, hasAttribute("clearance", exists())),
  canAdmin: labeled(`${SENTINEL}-admin`, hasRole("admin")),
});

const canRead = catalog.ref("canRead");
const canAdmin = catalog.ref("canAdmin");

/** A DOM-free page of two gates over the catalog, with the re-check component an app places once; it holds no state of its own. */
export const Gates = Component.define({
  name: "CanaryGates",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("div").children(
      RecheckOnAdoption(h, { props: {} }),
      Can(h, {
        key: "read",
        props: { policy: canRead },
        view: ({ render }) => h.el("i").children(render({ allowed: () => "read", denied: () => "-", pending: () => "…" }) ?? ""),
      }),
      Can(h, {
        key: "admin",
        props: { policy: canAdmin },
        view: ({ render }) => h.el("i").children(render({ allowed: () => "admin", denied: () => "-", pending: () => "…" }) ?? ""),
      }),
    ),
});

/** The policy references the page asks, for reading each entry back. */
export const asked = [canRead, canAdmin] as const;
