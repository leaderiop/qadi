"use client";
/**
 * Mounts the dock, in the browser only.
 *
 * `ssr: false` because the dock measures elements and opens a connection to the
 * decision stream, and neither belongs in a server render. `sourceFromStream`
 * names no global and requests nothing until it is read, so nothing else
 * guards this. Deferring the import also keeps `@qadi/devtools-ui/react` out of
 * the server bundle entirely.
 *
 * **Nothing mounts itself.** `@qadi/devtools-ui` declares `"sideEffects": false`
 * and runs nothing on import, so the host decides where the dock goes and
 * whether it goes anywhere. This component is that decision, written down.
 */
import dynamic from "next/dynamic";

const Loaded = dynamic(() => import("./Dock.tsx").then((module) => module.Dock), {
  ssr: false,
});

export const DockMount = ({ enabled }: { readonly enabled: boolean }) =>
  enabled ? <Loaded /> : null;
