#!/usr/bin/env node
/**
 * Runs apps/website's own check on every runtime whose Node satisfies the
 * toolchain that app depends on, and states the omission where it does not.
 *
 * Astro declares `engines.node` at `>=22.12.0`, which happens to equal the
 * workspace's own floor since ADR-QD-074 raised it to meet Astro's — before
 * that, the workspace floor was `>=20.19.0` and the two floors were allowed
 * to differ (see ADR-QD-059), because the workspace floor is a claim about
 * what the nine *published* packages support and this app is private and
 * publishes nothing. A skip that cannot be seen is the defect this
 * repository keeps finding (the DoD table drifting from `pnpm check` itself,
 * `spec/devtools-spec/` claiming absence of things already built), so this
 * one prints instead of passing quietly. The floor is read from Astro's own
 * manifest rather than restated here, which is what
 * keeps this file correct after the next dependency bump rather than rotting
 * the moment Astro moves its own floor. See ADR-QD-059 and ADR-QD-074.
 *
 * It also refuses a build warning that is not listed with its reason (`[build-warning]`,
 * `scripts/lib/website-build-warnings.mjs`): the app check's output is printed as it arrives and also kept, and once
 * the check has passed the kept text is read for `[WARN]` lines. A listed line the build no longer prints fails too.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { BUILD_WARNING_SELF_CHECK, checkBuildWarnings, runBuildWarningSelfCheck } from "./lib/website-build-warnings.mjs";
import { astroFloor, runtimeVersion, satisfiesFloor } from "./lib/website-runtime.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const WEBSITE = join(ROOT, "apps", "website");
const WORKFLOW = join(ROOT, ".github", "workflows", "check.yml");
const PREFIX = "website-build: ";

const say = (message) => console.log(`${PREFIX}${message}`);
const die = (message) => {
  console.error(`${PREFIX}${message}`);
  process.exit(1);
};

const explain = process.argv.includes("--explain");

// The warning matcher proves itself on planted output before anything may skip, on every invocation.
const misjudged = runBuildWarningSelfCheck();
if (misjudged.length > 0) die(`[build-warning] self-check misjudged: ${misjudged.join("; ")}`);
say(`[build-warning] self-check passed (${BUILD_WARNING_SELF_CHECK.length} cases)`);

// ---------------------------------------------------------------------------
// 1. Resolve the floor from Astro's own manifest.
// ---------------------------------------------------------------------------

// The read and its narrow parse (only a bare `>=MAJOR.MINOR.PATCH` is understood) live in
// `scripts/lib/website-runtime.mjs`, which every gate over the built site shares.
const floorResult = astroFloor(WEBSITE);
if (floorResult.problem !== undefined) die(floorResult.problem);
const { floor, manifestPath: astroManifestPath } = floorResult;

// ---------------------------------------------------------------------------
// 3. Read the matrix. Parse the workflow's text rather than adding a YAML
//    dependency — the shape is fixed, and a dependency here would be a
//    dependency inside the thing that decides whether the build passes.
// ---------------------------------------------------------------------------

const workflowText = readFileSync(WORKFLOW, "utf8");
const matrixMatch = /node-version:\s*\[([^\]]*)\]/.exec(workflowText);

if (matrixMatch === null) {
  die(
    `${WORKFLOW} has no inline node-version: [...] array — this gate can no longer ` +
      "tell which runtimes build the site. Update this parse alongside the workflow.",
  );
}

const legs = matrixMatch[1]
  .split(",")
  .map((entry) => entry.trim().replace(/^["']|["']$/g, ""))
  .filter((entry) => entry.length > 0);

/**
 * A bare major (`"26"`) is that major with zero minor and patch.
 *
 * `?? 0` alone is not enough: it only substitutes on `null`/`undefined`, and a
 * non-numeric segment (a matrix leg written as `"20.x"`, common CI shorthand)
 * parses to `NaN`, which `??` passes straight through — `NaN >= 0` is
 * `false`, so a floor comparison against it silently misjudges the leg as not
 * satisfying, even where the real resolved version would (`"20.x"` resolves
 * to a real Node 20 patch well above a `>=20.19.0` floor). Defaulting a
 * non-numeric segment to `0` would only trade one silent misjudgment for
 * another — `"20.x"` would then read as `20.0.0`, still failing a floor it
 * would actually satisfy. Consistent with this script's own "fail loud rather
 * than silently misjudge" approach to the floor format (see the `die()` calls
 * around it), a leg with any non-integer segment fails the run outright
 * instead.
 */
const parseLeg = (leg) => {
  const parts = leg.split(".");
  if (parts.length === 0 || parts.some((part) => !/^\d+$/.test(part))) {
    die(
      `${WORKFLOW}'s matrix has a leg "${leg}" this gate cannot parse as MAJOR[.MINOR[.PATCH]] ` +
        "of plain integers — widen this parser deliberately rather than guess which runtimes " +
        "a shorthand like \"20.x\" admits.",
    );
    return { major: 0, minor: 0, patch: 0 }; // unreachable: die() exits the process
  }
  const numbers = parts.map(Number);
  return {
    major: numbers[0] ?? 0,
    minor: numbers[1] ?? 0,
    patch: numbers[2] ?? 0,
  };
};

const legVerdicts = legs.map((leg) => ({ leg, satisfies: satisfiesFloor(parseLeg(leg), floor) }));

// ---------------------------------------------------------------------------
// 4. Assert coverage. No satisfying leg is a failure, not a silent skip.
// ---------------------------------------------------------------------------

const satisfyingLegs = legVerdicts.filter((v) => v.satisfies).map((v) => v.leg);

if (satisfyingLegs.length === 0) {
  die(
    `no leg in ${WORKFLOW}'s matrix (${legs.join(", ")}) satisfies astro's floor ` +
      `(>=${floor.major}.${floor.minor}.${floor.patch}) — check-website-build.mjs ` +
      "would otherwise skip on every leg. Either the matrix gains a satisfying " +
      "runtime or the site's toolchain comes back down.",
  );
}

// ---------------------------------------------------------------------------
// 5. Build, or state the skip.
// ---------------------------------------------------------------------------

const runtimeSatisfies = satisfiesFloor(runtimeVersion(), floor);

if (explain) {
  say(`floor: >=${floor.major}.${floor.minor}.${floor.patch} (read from ${astroManifestPath})`);
  for (const { leg, satisfies } of legVerdicts) {
    say(`check.yml leg ${leg}: ${satisfies ? "build" : "skip"}`);
  }
  say(`verdict: ${runtimeSatisfies ? "build" : "skip"}`);
  process.exit(0);
}

if (!runtimeSatisfies) {
  say(
    `Node ${process.versions.node} is below astro's floor ` +
      `(>=${floor.major}.${floor.minor}.${floor.patch}, read from apps/website's ` +
      `installed astro manifest) — skipped here; built on the ${satisfyingLegs.join(", ")} leg(s) of check.yml.`,
  );
  process.exit(0);
}

say(`Node ${process.versions.node} satisfies astro's floor — building apps/website.`);

// `spawn`, not `execFileSync`: the output is teed to this process's own streams as it arrives, and kept.
const child = spawn("pnpm", ["--filter", "@qadi/website", "check"], { cwd: ROOT, stdio: ["inherit", "pipe", "pipe"] });
// Each stream has its own decoder and its own text: a multi-byte character split across two chunks stays whole, and the
// two streams never interleave inside a warning's line.
const streams = [
  [child.stdout, process.stdout, new StringDecoder("utf8"), []],
  [child.stderr, process.stderr, new StringDecoder("utf8"), []],
];
for (const [stream, sink, decoder, text] of streams) {
  stream.on("data", (chunk) => {
    sink.write(chunk);
    text.push(decoder.write(chunk));
  });
  stream.on("end", () => text.push(decoder.end()));
}
const status = await new Promise((resolve) => {
  child.on("error", () => resolve(1));
  child.on("close", (code) => resolve(code ?? 1));
});
// The check's own failure is this gate's exit status, before any warning is read.
if (status !== 0) process.exit(status);

const captured = streams.map(([, , , text]) => text.join("")).join("\n");
const { problems, count } = checkBuildWarnings(captured);
if (problems.length > 0) {
  for (const problem of problems) console.error(`${PREFIX}${problem}`);
  process.exit(1);
}
say(`[build-warning] ${count} warning line(s), all allowed`);
