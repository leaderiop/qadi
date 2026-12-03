/**
 * The desk's listing: each article's metadata and never its body.
 *
 * Title, desk, status and author are attributes of the resource, and the desk shows exactly these.
 * The page that renders the desk takes this list from here and hands it to `DeskTable` as props, so
 * `DeskTable` itself imports nothing that holds a body or the canary.
 */
import { articles } from "./articles.ts";

export const listing = articles.map(({ id, title, desk, status, authorId }) => ({ id, title, desk, status, authorId }));
