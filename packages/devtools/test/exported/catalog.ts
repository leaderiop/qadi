/**
 * The host catalog the catalog-form golden imports: a fixture, never a real deployment's policies.
 *
 * Read by `exported/catalog-form.test.ts` (the text `exportTest` writes for a named policy) and by
 * `model/ExportTest.golden.test.ts`, which builds the logged decision that golden is regenerated from.
 */
import { definePolicies, hasRole, not } from "@qadi/core";

export const notSuspended = not(hasRole("suspended"));

export const newsroomCatalog = definePolicies({ notSuspended });
