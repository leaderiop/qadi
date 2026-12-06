/** The `mount` route: `BrowserHost.mountEffect` into a container inside the island's open root. */
import { boot } from "./boot.ts";
import { effectUiMountRenderer } from "./Renderer.ts";

boot(effectUiMountRenderer);
