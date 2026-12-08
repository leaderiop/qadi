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
