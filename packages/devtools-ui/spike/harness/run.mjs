// `pnpm spike [-- <playwright args>]`: build every candidate, then run the harness.
// pnpm forwards a literal `--`, which playwright would read as "the rest are file filters", so
// a leading one is dropped here and `--grep` and the like reach playwright as options.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const args = process.argv.slice(2);
if (args[0] === "--") args.shift();

execFileSync("node", [here("./build.mjs")], { stdio: "inherit" });
execFileSync("pnpm", ["exec", "playwright", "test", "--config", here("../playwright.config.ts"), ...args], {
  cwd: here("../.."),
  stdio: "inherit",
});
