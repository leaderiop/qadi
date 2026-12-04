/**
 * The newsroom's routes: the desk, one article, and the catch-all.
 *
 * Its own file because the pages print links from it and `App` imports the pages. The union ends
 * with `/*`, which `Router.props` needs so a URL that parses nowhere is the not-found route and
 * never a defect, and which the page handler answers with status 404.
 */
import * as Schema from "effect/Schema";
import { Route } from "effect/ui";

export const routes = Route.union({
  Desk: Route.make("/"),
  Article: Route.make("/articles/:id", { params: { id: Schema.String } }),
  NotFound: Route.make("/*"),
});
