/**
 * What the devtools routes are guarded by: the `devtools:read` permission and the policy that checks it.
 *
 * Not a debug flag and not in the decisions catalog: `/__decide` answers for the page's own policies, and
 * the dock's decision stream is the whole server's, so it is read only by a subject that holds this
 * permission. The editor persona holds it (`users.ts`), and so does the auditor, which holds nothing else; the
 * reporter and the reader do not.
 *
 * `devtools:remedies` is the second, narrower grant: the dock's Why not view verifies remedies (edits that
 * would make a denial allow) only for a viewer who holds it, which only the editor does. The auditor reads
 * the same denials and is shown no remedy (ADR-QD-246).
 *
 * `devtools:whoCan` is the third: the Access tab's Who can view enumerates which candidates a policy lets through, an
 * enumeration of the deployment's own access rules, so it is shown only to a viewer who holds it, which only the editor
 * does (ADR-QD-248).
 *
 * `devtools:whyNot` is the fourth, read outside the page: `qadi explain` and the MCP `explain` tool show a denial's closest
 * branches only to a token that holds it, which only the editor does, and the MCP tool's remedies need it too, since each
 * remedy names a why-not branch (ADR-QD-249). The dock's own Why not view is gated by `devtools:read`, as before.
 */
import { allOf, hasPermission, labeled, permission } from "@qadi/core";
import type { Policy } from "@qadi/core";

export const readDevtools = permission("devtools", "read");

/** What guards `/__decisions`, `/__decisions/backlog` and `/__permissions`. */
export const canReadDevtools: Policy = labeled("may read this deployment's decisions", hasPermission(readDevtools));

export const readRemedies = permission("devtools", "remedies");

/**
 * What guards `/__remedies`: a viewer who may read devtools at all and holds the remedies grant.
 *
 * Its label is worded without the word the dock's remedy section uses: the dock lists the server's policies to
 * every viewer who reads devtools, and a reader-only viewer's dock must hold no remedy text at all.
 */
export const canReadRemedies: Policy = labeled(
  "may verify fixes for this deployment's denials",
  allOf([hasPermission(readDevtools), hasPermission(readRemedies)]),
);

export const readWhoCan = permission("devtools", "whoCan");

/** What guards `/__who-can`: a viewer who may read devtools at all and holds the who-can grant. */
export const canReadWhoCan: Policy = labeled(
  "may list who is let through by this deployment's policies",
  allOf([hasPermission(readDevtools), hasPermission(readWhoCan)]),
);

export const readWhyNot = permission("devtools", "whyNot");

/** What guards `/__why-not`: a viewer who may read devtools at all and holds the why-not grant. */
export const canReadWhyNot: Policy = labeled(
  "may see the closest branches of this deployment's denials",
  allOf([hasPermission(readDevtools), hasPermission(readWhyNot)]),
);
