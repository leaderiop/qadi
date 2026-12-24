/**
 * What a newsroom can be asked to allow.
 *
 * Tokens rather than strings, so `permissionKey` is the only place the
 * `"resource:action"` shape is written and a typo is a compile error rather than
 * a silent denial.
 */
import { permission } from "@qadi/core";

// docs-excerpt: permissions
export const readArticle = permission("article", "read");
export const writeArticle = permission("article", "write");
export const publishArticle = permission("article", "publish");
export const redactArticle = permission("article", "redact");
export const readSource = permission("source", "read");
// docs-excerpt: end

/** What `/__decisions` and `/__permissions` are guarded by. Not a debug flag. */
export const readDevtools = permission("devtools", "read");

/**
 * What `/__remedies` is guarded by: the second, narrower grant under `devtools:read`. A viewer who holds it sees the
 * remedies under the dock's Why not view; one who holds `devtools:read` alone sees why a decision was denied and no remedy.
 */
export const readRemedies = permission("devtools", "remedies");

/**
 * What `/__why-not` is guarded by: the grant `qadi explain` and the MCP `explain` tool ask before they show a denial's
 * closest branches, or its remedies, which name those branches (ADR-QD-249). The dock's own Why not view needs only
 * `devtools:read`.
 */
export const readWhyNot = permission("devtools", "whyNot");
