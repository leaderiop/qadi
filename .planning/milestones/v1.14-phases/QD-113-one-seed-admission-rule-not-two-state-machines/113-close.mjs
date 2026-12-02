// The phase close: every owner rule and branch invariant, checked over the commits and the tree of `<phase_base>..HEAD`.
//   node <this directory>/113-close.mjs [--self-test]
// `phase_base` and `branch` are read from 113-PROBE.md's frontmatter, never from an argument. Each check is a pure function over
// strings (null = ok, else the reason), so the git and file reads happen once, below, and `--self-test` feeds each check a failing
// input of its own. Prints `ok <check>` or `FAIL <check> <reason>` per check and exits 1 on any FAIL.
// Only Branch N is implemented: the probe chose N, so Branch R's checks (audit, surface, structure, tokens) have nothing to read.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const BARRED_PATH = /^(\.planning\/(config|state)\.json|README\.md|(\.agents|\.codex|assets|reports|\.planning\/milestones)\/)/;
const BARRED_ITER = /(^|\/)[^/]*\.iter[^/]*\.md$/;
const ID_PATTERNS = [/\bD-[0-9]+\b/, /\bOA-[0-9]\b/, /SADM-/, /\bWX-0[0-9]\b/, /ARCH-151/, /\bP-[0-9]{2}\b/, /\b113\b/];
const HOUSE_BARRED = /\[(module-state|decision-read|hydration-seam)/;

/** Every commit message must carry exactly one trailer line, and it must be the owner's. */
export const trailers = (messages) => {
  for (const [i, m] of messages.entries()) {
    const lines = m.split("\n").filter((l) => /^co-authored-by:/i.test(l));
    if (lines.length !== 1 || lines[0] !== TRAILER) return `commit ${i} has ${JSON.stringify(lines)}`;
  }
  return null;
};
/** No committed path may be one the owner keeps out of commits. */
export const paths = (names) => {
  const bad = names.find((p) => BARRED_PATH.test(p) || BARRED_ITER.test(p));
  return bad === undefined ? null : `committed ${bad}`;
};
/** No added line of shipped source, tests or changesets may carry a plan-local id. */
export const ids = (diff) => {
  for (const l of diff.split("\n")) {
    if (!l.startsWith("+") || l.startsWith("+++")) continue;
    const hit = ID_PATTERNS.find((p) => p.test(l));
    if (hit) return `added line matches ${hit}: ${l.slice(0, 120)}`;
  }
  return null;
};
/** A diff name list that must be empty. */
export const empty = (names) => (names.length === 0 ? null : `changed: ${names.join(", ")}`);
export const reservation = (actual, recorded) =>
  JSON.stringify(actual) === JSON.stringify(recorded) ? null : `reservation ${JSON.stringify(actual)} differs from ${JSON.stringify(recorded)}`;
export const houseStyle = (status, output) =>
  status !== 0 ? `exit ${status}` : HOUSE_BARRED.test(output) ? "output names a budget" : null;

if (process.argv.includes("--self-test")) {
  const sorted = { CCR: 507, ADR: 227, BEH: 877, INV: 462 };
  const cases = [
    ["trailers", trailers([`x\n\n${TRAILER}\nCo-Authored-By: Someone <a@b.c>`]), "two trailers"],
    ["trailers", trailers(["x"]), "no trailer"],
    ["trailers", trailers([`x\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`]), "the wrong model"],
    ["paths", paths(["reports/113-x.txt"]), "reports/"],
    ["paths", paths([".planning/milestones/v1/x.md"]), "milestones"],
    ["paths", paths([".planning/phases/x/113-REVIEW.iter2.md"]), "iter file"],
    ["paths", paths([".planning/config.json"]), "config"],
    ["paths", paths(["README.md"]), "root README"],
    ["ids", ids("+++ b/x\n+  it('a (D-19)', () => {})"), "D-number"],
    ["ids", ids("+// OA-2"), "OA id"],
    ["ids", ids("+SADM-01"), "requirement id"],
    ["ids", ids("+WX-04"), "WX id"],
    ["ids", ids("+ARCH-151"), "ARCH-151"],
    ["ids", ids("+it('P-23')"), "P-label"],
    ["ids", ids("+phase 113"), "phase number"],
    ["lockfile", empty(["pnpm-lock.yaml"]), "lockfile diff"],
    ["reservation", reservation({ ...sorted, ADR: 228 }, sorted), "a count moved"],
    ["house-style", houseStyle(0, "[module-state] x"), "budget line"],
    ["house-style", houseStyle(1, ""), "non-zero exit"],
    ["rules-unchanged", empty(["scripts/x.mjs"]), "scripts changed"],
    ["public-unchanged", empty(["spec/overview.md"]), "overview changed"],
    ["package-diff-empty", empty(["packages/react/src/a.ts"]), "src changed"],
    ["package-diff-empty", empty([".changeset/a.md"]), "changeset added"],
  ];
  const passed = cases.filter(([, r]) => r === null);
  for (const [n, , what] of passed) console.log(`self-test: ${n} passed on its failing input (${what})`);
  // The passing side of each check, so a check that fails everything is not counted as working.
  const good = [trailers([`x\n\n${TRAILER}`]), paths(["packages/a.ts"]), ids("+ok\n+++ b/113"), empty([]), reservation(sorted, sorted), houseStyle(0, "clean")];
  if (good.some((r) => r !== null)) passed.push(["control", null, "a clean input failed"]);
  if (good.some((r) => r !== null)) console.log("self-test: a clean input was refused");
  if (passed.length > 0) process.exit(1);
  console.log(`self-test ok ${cases.length}`);
  process.exit(0);
}

const DIR = dirname(fileURLToPath(import.meta.url));
process.chdir(execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const front = readFileSync(join(DIR, "113-PROBE.md"), "utf8").split("\n---\n")[0];
const field = (k) => front.match(new RegExp(`^${k}: (.+)$`, "m"))?.[1];
const BASE = field("phase_base");
const BRANCH = field("branch");
const names = (...a) => git("diff", "--name-only", BASE, "--", ...a).split("\n").filter((l) => l !== "");

const evidence = readFileSync(join(DIR, "113-RED-EVIDENCE.md"), "utf8");
const recorded = JSON.parse(evidence.split("## Reserved ids")[1].match(/```json\n([\s\S]*?)\n```/)[1]);
const reservationFile = join(git("rev-parse", "--git-common-dir").trim(), "qadi-reserved-ids.json");
const house = spawnSync("node", ["scripts/check-house-style.mjs"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const results = [
  ["trailers", trailers(git("log", "--format=%B%x00", `${BASE}..HEAD`).split("\0").map((m) => m.trim()).filter((m) => m !== ""))],
  ["paths", paths(git("log", "--name-only", "--format=", `${BASE}..HEAD`).split("\n").filter((l) => l !== ""))],
  ["ids", ids(git("diff", "-U0", BASE, "--", "packages", "features", ".changeset"))],
  ["lockfile", empty(names("pnpm-lock.yaml"))],
  ["reservation", reservation(JSON.parse(readFileSync(reservationFile, "utf8")), recorded)],
  ["house-style", houseStyle(house.status, house.stdout + house.stderr)],
  ["rules-unchanged", empty(names("AGENTS.md", "scripts"))],
  ["public-unchanged", empty(names("packages/react/src/index.ts", "packages/react/package.json", "spec/overview.md", "packages/react/test/surface.test.ts"))],
];
if (BRANCH === "N") {
  results.push(["package-diff-empty", empty(names("packages/react/src", "packages/core/src", "AGENTS.md", "scripts", "stryker.react.mjs", ".changeset"))]);
} else {
  results.push(["branch", `branch ${BRANCH} is not implemented: the probe chose N`]);
}

let failed = false;
for (const [name, reason] of results) {
  if (reason === null) console.log(`ok ${name}`);
  else {
    failed = true;
    console.log(`FAIL ${name} ${reason}`);
  }
}
process.exit(failed ? 1 : 0);
