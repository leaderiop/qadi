/**
 * What the devtools routes are guarded by: the `devtools:read` permission and the policy that checks it.
 *
 * Not a debug flag and not in the decisions catalog: `/__decide` answers for the page's own policies, and
 * the dock's decision stream is the whole server's, so it is read only by a subject that holds this
 * permission. The editor persona holds it (`users.ts`); the reporter and the reader do not.
 */
import { hasPermission, labeled, permission } from "@qadi/core";
import type { Policy } from "@qadi/core";

export const readDevtools = permission("devtools", "read");

/** What guards `/__decisions`, `/__decisions/backlog` and `/__permissions`. */
export const canReadDevtools: Policy = labeled("may read this deployment's decisions", hasPermission(readDevtools));
