// Builds every candidate entry in both modes into spike/dist/<candidate>-<route>-<mode>.js.
// Node, outside packages/*/src: it shells out to the repository's pinned vite.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const ENTRIES = {
  "effect-ui-mount": "effect-ui/entry.ts",
  "effect-ui-element": "effect-ui/entry-element.ts",
  "react-mount": "react/entry.tsx",
  // The size entries: the renderer, the island mount and the model's `sourceFromStream`, and no traffic harness (C2).
  "effect-ui-size": "bundle/size-effect-ui.ts",
  "react-size": "bundle/size-react.ts",
};

rmSync(`${root}dist`, { recursive: true, force: true });
mkdirSync(`${root}dist`, { recursive: true });

for (const [name, entry] of Object.entries(ENTRIES)) {
  for (const mode of ["development", "production"]) {
    execFileSync("pnpm", ["exec", "vite", "build", "--config", `${root}vite.config.ts`, "--mode", mode], {
      cwd: fileURLToPath(new URL("../..", import.meta.url)),
      env: { ...process.env, SPIKE_ENTRY: entry, SPIKE_NAME: name },
      stdio: "inherit",
    });
  }
}
