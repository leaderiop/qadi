/**
 * The names of an article's fields, and the two that must not leave the building.
 *
 * Names only, no data: `policies.ts` is imported by client components, so what it imports reaches the
 * browser. The articles themselves are in `articles.ts`, which is `server-only`.
 */

/** Every field an `Article` carries — the two lists below partition it. */
const ALL_FIELDS = [
  "id",
  "title",
  "status",
  "authorId",
  "embargoUntil",
  "classification",
  "body",
  "sourceContact",
  "legalNotes",
] as const;

/** The fields nobody below Editor may see, named once. */
export const RESTRICTED_FIELDS = ["sourceContact", "legalNotes"] as const;

/**
 * Everything a reader may see of any article they may read at all.
 *
 * Derived from `ALL_FIELDS` minus `RESTRICTED_FIELDS`, rather than listed a
 * second time by hand, so the two lists cannot drift apart.
 */
const restricted = new Set<string>(RESTRICTED_FIELDS);
export const PUBLIC_FIELDS: ReadonlyArray<string> = ALL_FIELDS.filter(
  (field) => !restricted.has(field),
);
