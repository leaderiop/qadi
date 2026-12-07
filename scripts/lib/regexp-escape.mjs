/** `text` with every regular-expression metacharacter escaped, so it matches itself inside a `RegExp`. */
export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
