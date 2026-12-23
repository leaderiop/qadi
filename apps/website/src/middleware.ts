// The docs' tables and diagrams get their scroll boxes here, after rendering (`data/scroll-frames.js` says why). It runs
// at build for every prerendered page, so the static HTML already holds them.
import { defineMiddleware } from "astro:middleware";
import { frameScrollers } from "./data/scroll-frames.js";

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!context.url.pathname.startsWith("/docs/") || response.headers.get("content-type")?.includes("text/html") !== true) return response;
  return new Response(frameScrollers(await response.text()), response);
});
