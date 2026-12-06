/** The `element` route: a `defineElement` custom element with `shadow`, inside the island's open root. */
import { boot } from "./boot.ts";
import { effectUiElementRenderer } from "./Renderer.ts";

boot(effectUiElementRenderer);
