/** The React candidate's entry: the same boot as the Effect UI entries, over the same traffic, exposing the same `window.__spike` handle. */
import { boot } from "../effect-ui/boot.ts";
import { reactRenderer } from "./Renderer.tsx";

boot(reactRenderer);
