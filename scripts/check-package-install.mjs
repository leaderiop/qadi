#!/usr/bin/env node
/**
 * Verifies the package a consumer installs, rather than the sources we compile.
 *
 * Every one of the repository's tests imports `src/` by relative path, so no
 * gate had ever resolved a `@qadi/*` specifier through a published `exports`
 * map. That leaves a whole class of defect invisible: the build can be perfect
 * and the tarball still unusable.
 *
 * It is not hypothetical. `npm pack` copies `"effect": "catalog:"` into the
 * tarball verbatim — pnpm's catalog protocol is a workspace-time thing that npm
 * has never heard of — and installing the result fails with
 * EUNSUPPORTEDPROTOCOL. `pnpm pack` rewrites it. So the packages are
 * publishable with exactly one of the two tools, and nothing recorded which
 * (ADR-QD-033).
 *
 * Checks, in order of what they would catch:
 *
 *   0. build    — every public package is referenced by `tsconfig.build.json`,
 *                 *and* by the root `tsconfig.json` (the typecheck graph)
 *   1. protocol — no `catalog:`/`workspace:` survives into the packed manifest
 *   2. exports  — every path the `exports` map points at exists in the tarball
 *   3. runtime  — each entry point imports through that map and has exports
 *   3b. closed  — no wildcard subpath; every declared subpath imports and every
 *                 other `lib/` module is refused with ERR_PACKAGE_PATH_NOT_EXPORTED
 *   3c. escape  — no packed .d.ts names a path outside its package, into src/,
 *                 or to a @qadi subpath no packed manifest declares
 *   3d. island  — the packed island mounts and unmounts under the `development` condition
 *   3e. sentinel — no static closure of the island holds the renderer's sentinel or the sandbox banner's host (`lib/banner/BannerHost.js`),
 *                 the one dynamic import holds the sentinel once, and each condition resolves its own mount
 *   3f. on demand — the default-condition mount loads the dock after a 200 and after nothing else
 *   3h. sandbox — the default conditions load the off sandbox controller alone, `development` the live one with the controller it wraps,
 *                 and no static closure of the island holds the live controller's sentinel; the controller's fault arming is `Refused`
 *                 under the default conditions and `Armable` under `development`
 *   3k. optional peer — `@qadi/effect-ui` is a ranged, optional peer, no static closure of the root or `./react` names it,
 *                 and both import with it refused, under the default conditions and `development`
 *   3i. react sandbox — the same two probes for `@qadi/react`'s provider slot (`SandboxSeamOff.js` and
 *                 `SandboxSeamLive.js`), and no static closure of its entry points holds the live slot's sentinel
 *   3j. effect-ui sandbox — the same probes for `@qadi/effect-ui`'s decision-layer seam (`SandboxSeamOff.js` and
 *                 `SandboxSeamLive.js`), the packed default's `sandboxSeamOf` answering `undefined`, and no static
 *                 closure of its entry points holding the live seam's sentinel
 *   3l. bin     — a bin-only package (a `bin` and no `"."` export, D-07) is packed, installed and run as a user
 *                 runs it: the bin file exists and starts `#!/usr/bin/env node`, a mode-755 link to it runs, every
 *                 command of `spec/overview.md`'s Commands table answers `--help` with exit 0 and its description,
 *                 offline and with no Redis client package resolved (a `redis`-named package, bare or reached through
 *                 `node_modules`; effect's own `./Redis.js` inside a package of another name is not one), the tarball holds one `package.json` and no
 *                 `workspace:` or `catalog:` in it (T-127-31, T-127-33). Such a package has no root to import, so
 *                 checks 3 and 3b leave its `"."` and `./package.json` out. A package that ships `island-dist` (the
 *                 page `qadi devtools` serves) also holds `island-dist/index.html` in the tarball, with every file
 *                 its `src` and `href` attributes name and nothing named outside `island-dist` or on another origin
 *                 (T-127-72, T-127-74).
 *   4. consumer — a TypeScript consumer type-checks against the shipped
 *                 `.d.ts` and then authorizes correctly when run
 *
 * Check 3c reads the packed declarations, not the sources: a dependent's inferred type can name a path
 * (`import("../../core/src/Decision.ts").Trace`) that installs and then resolves into whatever sits beside the
 * package. It strips comments before it looks, because built declarations carry `../../` in doc comments, and keeps
 * `/// <reference>` lines, which are directives. It also refuses a bare `@qadi/<pkg>/<subpath>` that no installed
 * manifest's `exports` map declares, which a consumer could not reach either. The rule and its planted self-check are
 * in `scripts/lib/declaration-escape.mjs`.
 *
 * Check 0 looks redundant beside check 2 and is not, which is why it is first.
 * `tsconfig.build.json` omitted `packages/promise` from the day the facade
 * landed: `pnpm build` never built it, and `pnpm publish` would have shipped a
 * package whose `exports` pointed at a `lib/` that did not exist. Nothing
 * noticed for six commits because `pnpm typecheck` uses a *different* project
 * graph — one that did include it — and emitted the same directory as a side
 * effect. So the artifact appeared to exist whenever anything had type-checked
 * first, and checks 2 to 4 would have inspected output the publish path never
 * produces. Reading the build graph is the only check here that cannot be
 * fooled by a stale `lib/`.
 *
 * AGENTS.md §16 says adding a package "means editing both" graphs — the build
 * graph above, and the root `tsconfig.json` a package needs to have its
 * `test`/`bench` sources type-checked by `pnpm typecheck`/`pnpm check`. Only
 * the first half had a static check; a package present in the build graph but
 * missing from `tsconfig.json` would still pack, install and authorize
 * correctly (this gate would report success), while its own test suite quietly
 * stopped being type-checked by any `tsc` invocation — `vitest` transforms
 * tests without the compiler, so nothing else would notice either. Check 0
 * now reads both graphs for exactly that reason (paul-chiusano, PC-01).
 *
 * Deliberately offline. `effect` and `react` are symlinked out of the
 * repository's own `node_modules` instead of installed from a registry: a merge
 * gate that needs the network fails for reasons that have nothing to do with
 * the change under review, and this one already runs behind `stryker`.
 *
 * Check 4 compiles the fixture and runs the emitted JavaScript, rather than
 * keeping a `.ts` file for tsc and a `.mjs` copy for node. One source, two
 * uses — two copies of one consumer is the shape of defect this library exists
 * to remove.
 *
 * Check 4 then reads its own fixture. Every `make*Feed` the installed
 * `@qadi/devtools` root exports must be called when the consumer runs, every
 * name on `RUNTIME_PROBES` must be called or read from the installed
 * `@qadi/core` when it runs, every
 * name on `TYPE_ONLY_PROBES` must annotate a value declared in it, and every key
 * of `REFUSED_SHAPE_PROBES` must annotate a literal there whose property named by
 * the member paired with it carries a `@ts-expect-error`. So a public name the
 * consumer never compiles cannot ship unnoticed, and a refusal cannot be deleted
 * together with its directive.
 * The feed set comes from the artifact, so a new feed is caught without editing
 * this file, and the run counts the calls through a module hook that wraps each
 * feed and each runtime probe, so a call written but never run does not count. TypeScript's parse
 * (`typescript/unstable/*`) decides what annotates a value and what is a refusal, so a
 * comment, a string, an import, an alias or `typeof` does not count. It runs in a child
 * process, `scripts/lib/probe-guard-parse.mjs`, started through
 * `scripts/lib/typescript-server-child.mjs` under the same timeout as every other child;
 * a failure to load or run that parse fails the gate, naming the installed TypeScript,
 * whose unstable API a routine upgrade can move.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { binNamesOf, commandsTableOf, isBinOnly } from "./lib/bin-only.mjs";
import { declarationEscapes, entryPointsOf, ESCAPE_SELF_CHECK, runEscapeSelfCheck } from "./lib/declaration-escape.mjs";
import {
  failureCause,
  installedTypescriptVersion,
  runTypescriptChild,
} from "./lib/typescript-server-child.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const SANDBOX = join(ROOT, ".package-check");

const failures = [];
const fail = (message) => failures.push(message);

/**
 * A child that hangs would hang `pnpm check`; each `execFileSync` child is killed after this long, which a cold `pnpm build` stays well inside.
 * The probe guard's parse is one of them (`scripts/lib/probe-guard-parse.mjs`), so a TypeScript server that stops
 * answering ends the gate at this bound. That server works on a request without reading its pipe, so it does not die
 * with the child; the child names it on stderr and `scripts/lib/typescript-server-child.mjs` kills it when the child
 * is killed (ADR-QD-033), the same way for the module-state scan of `scripts/check-house-style.mjs`.
 */
const CHILD_TIMEOUT_MS = 600_000;

/** What to print for a failed `execFileSync` child (`scripts/lib/typescript-server-child.mjs`). */
const why = (error) => failureCause(error, CHILD_TIMEOUT_MS);

/**
 * The type-only names check 4's consumer must use as a type.
 *
 * A type has no runtime key, so unlike the feeds it cannot be read from the
 * artifact and is written out; deleting the whole host-cache probe would
 * otherwise leave the gate green, and so would deleting only the typed literals
 * of the gates probe.
 */
const TYPE_ONLY_PROBES = [
  "CalibrationRefusal",
  "CallsView",
  "CardTone",
  "ChangeKind",
  "ChangedQuestion",
  "ConnectionView",
  "DecisionCacheShape",
  "DecisionRecordOutcome",
  "DeclaredPoliciesShape",
  "DevtoolsCapability",
  "DevtoolsCorsOptions",
  "DevtoolsDeployment",
  "DevtoolsHandle",
  "DevtoolsLoad",
  "DevtoolsServer",
  "DevtoolsServerOptions",
  "DiagnosticsReadOptions",
  "DiagnosticsRouteOptions",
  "DiffVerdict",
  "DisplayState",
  "DockExplanation",
  "DockPlacement",
  "DockText",
  "DroppedRecords",
  "EvaluateAllOutcome",
  "EvaluationRow",
  "ExplanationText",
  "ExternalStore",
  "FetchDiagnosticsOptions",
  "GateBinding",
  "GateDecisionLink",
  "GateHandle",
  "GateInstance",
  "Grant",
  "Grants",
  "GateKind",
  "GateRegistry",
  "GateRegistryOptions",
  "GateWriter",
  "HydrationDropsView",
  "MountDevtoolsOptions",
  "NotRetainedReason",
  "PolicyComparison",
  "PortCallOutcome",
  "PortCardRow",
  "PortDescription",
  "PortFixtureData",
  "PortSpanName",
  "ProvidedDevtoolsFeed",
  "RawRecordJson",
  "Redaction",
  "RemediesRouteOptions",
  "RemedyReport",
  "RemedyResult",
  "RemoteDiagnostics",
  "SequenceMessage",
  "ShellOptions",
  "SourceConnection",
  "StopLedger",
  "StoppedFeed",
  "StreamSourceOptions",
  "SubjectAttributesRedaction",
  "ThemeChoice",
  "TimedTrace",
  "TimelineDiff",
  "TimelineDiffText",
  "ToggleKey",
  "TraceCall",
  "TraceText",
  "TraceView",
  "UndeterminedChanged",
  "VerifiedRemedy",
  "WhyNot",
  "WhyNotBlocker",
  "WhyNotBranch",
  "WhyNotSession",
  "WhyNotState",
  "WhyNotText",
  "WithheldKept",
];

/**
 * The `@qadi/core` runtime values check 4's consumer must use when it runs.
 *
 * Unlike the feeds, these share no name pattern, so they cannot be read from
 * the artifact and are written out. The module hook hands the consumer each one
 * wrapped: a function counts when the run calls it, any other value when the run
 * reads a property of it, so deleting the probe, or leaving it in code that
 * never runs, fails the gate.
 */
const RUNTIME_PROBES = [
  "DeclaredPolicies",
  "ERASED_TEXT",
  "EVALUATE_SPAN_NAME",
  "GapCount",
  "GatePolicy",
  "NO_DROPS",
  "NO_REDACTION",
  "PORT_NAMES",
  "PortReply",
  "ResourceRedaction",
  "WIRE_VERSIONS",
  "Withheld",
  "addDropped",
  "declaredPolicies",
  "decodeDecisionStream",
  "describeKeyRefusal",
  "diffTraces",
  "effectiveEffect",
  "gateKeyOf",
  "gateWriterFor",
  "makeGateRegistry",
  "policyHashOf",
  "redactPortRow",
  "redactRecord",
  "redaction",
  "tabulatePorts",
];

/**
 * The `@qadi/devtools` functions check 4's consumer must call when it runs, beside every `make*Feed`.
 *
 * They share no name pattern, so they are written out, and the module hook wraps each one that the
 * packed root exports. A function is a probe here when its signature carries an option a consumer can
 * misspell or a build can drop (`sourceFromStream`'s `capacity`), so deleting the call, or leaving
 * it in code that never runs, fails the gate. A value that is not a function counts on a property read
 * (`SourceState`, `DisconnectCause`, `RecordCalls`, `DiagnosticsWire`), as core's does.
 */
const DEVTOOLS_RUNTIME_PROBES = [
  "AffectedSubject",
  "CATALOGUE_TEXT_BOUND",
  "COMMAND_INDEX_BOUND",
  "CallsView",
  "CandidateSubject",
  "CatalogueWire",
  "CausedBy",
  "ConnectionView",
  "DEVTOOLS_CAPABILITIES",
  "Deployment",
  "DiagnosticsWire",
  "DiffBase",
  "DiffLimit",
  "DirectoryState",
  "DisconnectCause",
  "DockExplanation",
  "DropTotal",
  "EvaluateAllOutcome",
  "ExportSource",
  "ExportedTest",
  "FAILURE_IS_NOT_A_DENIAL",
  "FieldCell",
  "GateDecisionLink",
  "GatesView",
  "Grant",
  "Hold",
  "HydrationDropsView",
  "ImpactReplayState",
  "InjectedFault",
  "LensSnapshot",
  "MatrixCell",
  "MatrixState",
  "NeverAsked",
  "PIN_TEXT_BOUND",
  "PinBadge",
  "PinOrigin",
  "PinPolicy",
  "PinStorageRead",
  "PinStorageRefusal",
  "PinUnresolvedReason",
  "PinWire",
  "PolicyComparison",
  "PolicyDiff",
  "PolicyDiffState",
  "PortCallOutcome",
  "PortFault",
  "QuestionsView",
  "RawRecordJson",
  "RecordCalls",
  "RemedyReport",
  "RemedyResult",
  "RemedyRun",
  "ReplayResult",
  "ReplaySeed",
  "SandboxOrigin",
  "SequenceMessage",
  "SlowNeedsAnAnswer",
  "SourceState",
  "StoppedFeed",
  "StoreBound",
  "TimelineDiff",
  "TraceView",
  "UnreplayableReason",
  "WhoCan",
  "WhoCanLimit",
  "WhoCanState",
  "WhyNot",
  "WhyNotBlocker",
  "WhyNotState",
  "accessMatrix",
  "applyFaults",
  "announcesStop",
  "callsOf",
  "candidatesOf",
  "causedBy",
  "cliText",
  "coverageText",
  "decodeCatalogue",
  "decodeDiagnostics",
  "decodeStoredPins",
  "describeDrops",
  "displayOfGateState",
  "displayOfNodeStatus",
  "displayOfVerdict",
  "dockText",
  "dropTotal",
  "dropsBetween",
  "encodeStoredPins",
  "erasedInputOf",
  "erasedText",
  "explanationAlert",
  "explanationFix",
  "explanationText",
  "explanationTopOf",
  "faultApplies",
  "faultsText",
  "exportTest",
  "exportTestText",
  "fetchDiagnostics",
  "fetchGrant",
  "fieldsBySubjects",
  "gateDecisionLink",
  "gateLinkReason",
  "grantPath",
  "grantsOf",
  "heldIndex",
  "heldValue",
  "impactReplay",
  "impactReplayPlan",
  "impactReplayText",
  "isChanged",
  "isLocatable",
  "isPicking",
  "listHolds",
  "locatableIds",
  "logLine",
  "makeDiagnosticsRead",
  "makeDockModel",
  "makeExternalStore",
  "matrixPlan",
  "matrixText",
  "neverAsked",
  "noStops",
  "pickedOf",
  "pinsText",
  "policyDiff",
  "policyDiffPlan",
  "policyDiffText",
  "policyLabel",
  "rawRecordJson",
  "readOutcome",
  "recordStop",
  "redecidedGates",
  "remedyRunOf",
  "replaySeed",
  "roleSummary",
  "runPins",
  "sandboxLayer",
  "sandboxText",
  "sequenceOf",
  "simulate",
  "sourceFromStream",
  "staleReasonsOf",
  "stoppedKey",
  "subjectsByActions",
  "timelineDiff",
  "timelineDiffText",
  "traceText",
  "traceView",
  "unwiredHydration",
  "wayIn",
  "whoCan",
  "whoCanPlan",
  "whoCanRun",
  "whoCanText",
  "whyNot",
  "whyNotOf",
  "whyNotText",
  "withheldSentence",
];

/**
 * The `@qadi/http` values check 4's consumer must use when it runs, wrapped by the module hook the way
 * `DEVTOOLS_RUNTIME_PROBES` are: `@qadi/http` has no feeds, so these are its whole list, and the same absent
 * and unused checks hold. `devtoolsCors`, `devtoolsRoutes`, `diagnosticsRoute`, `remediesRoute`, `whoCanRoute` and `whyNotRoute` are
 * served over a real round trip, so a
 * default or a header a build drops fails there as well as here.
 */
const HTTP_RUNTIME_PROBES = [
  "DEFAULT_REAUTH_INTERVAL",
  "devtoolsCors",
  "devtoolsRoutes",
  "diagnosticsRoute",
  "remediesRoute",
  "whoCanRoute",
  "whyNotRoute",
];

/**
 * The `@qadi/devtools/server` values check 4's consumer must call when it runs, wrapped by the module hook like
 * `HTTP_RUNTIME_PROBES`: the preset is served over a real round trip, so a route it drops or a guard it loosens fails
 * there as well as here. The entry point is read from the packed manifest's `exports`, not from the root.
 */
const SERVER_RUNTIME_PROBES = ["devtoolsServer"];

/**
 * The `@qadi/react` values check 4's consumer must use that no run can call: a hook has no render to run in. The
 * packed root must export each, and the compiled consumer must use it beyond its import (`mentionedBeyondImport`),
 * the way a string probe is held; the consumer reads each as the function it is.
 */
const REACT_VALUE_PROBES = ["useProvidedDevtoolsFeed"];

/**
 * The probes whose value is a string or a number, which no hook can wrap: a primitive has no property to read and
 * is not called. The run cannot see a primitive used, so the guard asks the compiled consumer for a use
 * beyond its import instead (`mentionedBeyondImport`), and the consumer states the value it must hold.
 * A name here that stops being a string is wrapped like any other and passes through the same check.
 */
const VALUE_PROBES = new Set(["CATALOGUE_TEXT_BOUND", "COMMAND_INDEX_BOUND", "PIN_TEXT_BOUND", "DEFAULT_REAUTH_INTERVAL", "ERASED_TEXT", "EVALUATE_SPAN_NAME", "FAILURE_IS_NOT_A_DENIAL"]);

/**
 * The `@qadi/react` calls check 4's consumer must make when it runs, each a function name
 * and the shape of its first argument after a colon.
 *
 * `hydrateDecisions` takes any value with the atom set's `hydrate` capability
 * (ADR-QD-204), so the consumer hydrates through the atom set (`atoms`: a value with
 * `hydrate` and more) and through a value holding `hydrate` alone (`capability`). The module
 * hook records the shape of each call's first argument, so deleting either call, or
 * leaving it in code that never runs, fails the gate.
 */
const REACT_RUNTIME_PROBES = ["hydrateDecisions:atoms", "hydrateDecisions:capability"];

/**
 * The calls check 4's consumer must refuse, each a function name paired with the member its
 * first argument lacks.
 *
 * A refusal is a call of that name whose first argument is an object literal with no
 * property of that name, led by a `@ts-expect-error`: the consumer refuses
 * `hydrateDecisions({}, …)`, a value without `hydrate`, which is how the packed declaration
 * holds the structural parameter's lower edge. The compiler fails an unused directive, but
 * nothing else keeps the call, so deleting it with its directive would otherwise leave the
 * gate green.
 */
const REFUSED_CALL_PROBES = new Map([["hydrateDecisions", "hydrate"]]);

/**
 * The type names check 4's consumer must refuse an old shape against, each
 * paired with the member of that shape its directive must name.
 *
 * A refusal is a literal annotated with the type whose property named by the
 * refused member carries a `@ts-expect-error`, in any form TypeScript reads as
 * one. The compiler fails an unused directive, but nothing else keeps the
 * literal, so deleting it together with its directive would otherwise leave the
 * gate green.
 *
 * A required member a shape gained is refused through that member stated
 * `undefined`: a literal that leaves it out is an error on the declaration,
 * where no property of that name exists for the directive to lead, so the
 * guard could not tell it from a declaration with no refusal at all.
 * `PortDescription`'s `fixture` is refused this way.
 */
const REFUSED_SHAPE_PROBES = new Map([
  ["DecisionCacheShape", "getOrCompute"],
  ["Diagnostics", "questions"],
  ["DiagnosticsOptions", "schedule"],
  ["PortDescription", "fixture"],
]);

/**
 * Whether the tilde range `range` admits `version`: the same major and minor, and a patch no lower. Only the plain
 * `~X.Y.Z` form is read, so a caret range, a wider tilde or a prerelease is not admitted by it (ADR-QD-242).
 */
const tildeAdmits = (range, version) => {
  const r = /^~(\d+)\.(\d+)\.(\d+)$/.exec(range);
  const v = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return r !== null && v !== null && r[1] === v[1] && r[2] === v[2] && Number(v[3]) >= Number(r[3]);
};
/** The planted cases the peer-range probe's reading is judged against first, every run: each is [range, version, admitted]. */
const TILDE_SELF_CHECK = [
  ["~4.2.0", "4.2.0", true],
  ["~4.2.0", "4.2.7", true],
  ["~4.2.3", "4.2.2", false],
  ["~4.2.0", "4.3.0", false],
  ["~4.2.0", "5.2.0", false],
  ["^4.0.0", "4.2.0", false],
  ["~4.2.0", "4.2.0-beta.1", false],
];

/** Workspace-time protocols. Valid in a manifest, meaningless in a tarball. */
const UNRESOLVED = /^(catalog:|workspace:|link:|file:|portal:)/;

const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];

// ---------------------------------------------------------------------------
// Discover the public packages. `private: true` is excluded, exactly as
// `check-api-surface.mjs`, gate 13, excludes it: @qadi/features is never
// published, so it has no tarball to check.
// ---------------------------------------------------------------------------

const packagesDir = join(ROOT, "packages");
const publicPackages = [];

for (const entry of readdirSync(packagesDir).sort()) {
  const manifestPath = join(packagesDir, entry, "package.json");
  if (!existsSync(manifestPath)) continue;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.private === true) continue;
  publicPackages.push({ dir: join(packagesDir, entry), manifest });
}

if (publicPackages.length === 0) {
  console.error("package-install: no public packages found — the checker is looking in the wrong place");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Check 0 — the build graph publishes every public package.
//
// Static, so a `lib/` left behind by `pnpm typecheck` cannot hide the omission.
// ---------------------------------------------------------------------------

const buildConfigPath = join(ROOT, "tsconfig.build.json");
const buildConfig = JSON.parse(readFileSync(buildConfigPath, "utf8"));
const referenced = (buildConfig.references ?? []).map(({ path }) => path);

for (const { dir, manifest } of publicPackages) {
  const prefix = `packages/${dir.split("/").filter(Boolean).at(-1)}/`;
  if (!referenced.some((path) => path.startsWith(prefix))) {
    fail(
      `${manifest.name}: tsconfig.build.json has no reference under ${prefix}, so ` +
        `pnpm build never emits it and pnpm publish would ship it empty`,
    );
  }
}

// The typecheck graph's own reference list. Root `tsconfig.json` references a
// bare package directory (`{ "path": "packages/core" }`), not a `.json` file
// inside it, so the match is exact rather than a `startsWith` prefix test.
const typecheckConfigPath = join(ROOT, "tsconfig.json");
const typecheckConfig = JSON.parse(readFileSync(typecheckConfigPath, "utf8"));
const typechecked = new Set((typecheckConfig.references ?? []).map(({ path }) => path));

for (const { dir, manifest } of publicPackages) {
  const name = dir.split("/").filter(Boolean).at(-1);
  if (!typechecked.has(`packages/${name}`)) {
    fail(
      `${manifest.name}: tsconfig.json (the typecheck graph) has no reference to ` +
        `packages/${name}, so its test/bench sources are never covered by pnpm ` +
        `typecheck — vitest transforms tests without the compiler, so nothing else ` +
        `would notice either`,
    );
  }
}

// Build before packing, so the tarballs hold this commit's output rather than
// whatever a previous command happened to leave in lib/.
try {
  execFileSync("pnpm", ["build"], { cwd: ROOT, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS });
} catch (error) {
  console.error(why(error));
  console.error("\npackage-install: pnpm build FAILED, so there is no artifact to check.");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Pack and extract. `pnpm pack` and not `npm pack`, which is the point.
// ---------------------------------------------------------------------------

rmSync(SANDBOX, { recursive: true, force: true });
const modules = join(SANDBOX, "node_modules");
mkdirSync(modules, { recursive: true });

const installed = [];

for (const { dir, manifest } of publicPackages) {
  const tarball = execFileSync("pnpm", ["pack", "--pack-destination", SANDBOX], {
    cwd: dir,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
  })
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.endsWith(".tgz"));

  if (tarball === undefined) {
    fail(`${manifest.name}: pnpm pack produced no tarball`);
    continue;
  }

  const target = join(modules, manifest.name);
  mkdirSync(target, { recursive: true });
  execFileSync("tar", ["xzf", tarball, "-C", target, "--strip-components=1"], { cwd: SANDBOX, timeout: CHILD_TIMEOUT_MS });
  installed.push({ name: manifest.name, target, source: manifest });
}

// ---------------------------------------------------------------------------
// Check 1 — protocol. The defect that motivated the gate.
// ---------------------------------------------------------------------------

for (const { name, target } of installed) {
  const packed = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
  for (const field of DEPENDENCY_FIELDS) {
    for (const [dependency, range] of Object.entries(packed[field] ?? {})) {
      if (typeof range === "string" && UNRESOLVED.test(range)) {
        fail(
          `${name}: ${field}.${dependency} is "${range}" in the packed manifest — ` +
            `a workspace protocol no registry can resolve. Pack with pnpm, not npm.`,
        );
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Check 2 — the exports map points at files that exist.
//
// A wildcard subpath is checked by substituting `index`: `./lib/*.js` with no
// `./lib/index.js` behind it means the pattern is wrong or `files` omitted the
// directory. That is a real published-package failure and a cheap thing to see.
// ---------------------------------------------------------------------------

const collectExportPaths = (node, out = []) => {
  if (typeof node === "string") out.push(node);
  else if (node !== null && typeof node === "object") {
    for (const value of Object.values(node)) collectExportPaths(value, out);
  }
  return out;
};

for (const { name, target } of installed) {
  const packed = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));

  for (const path of collectExportPaths(packed.exports ?? {})) {
    if (!path.startsWith("./")) continue;
    const concrete = path.replaceAll("*", "index");
    if (!existsSync(join(target, concrete))) {
      fail(
        `${name}: exports "${path}" resolves to ${concrete}, which is not in the tarball ` +
          `(check "files" and that the build ran)`,
      );
    }
  }

  for (const included of packed.files ?? []) {
    if (!existsSync(join(target, included))) {
      fail(`${name}: "files" lists ${included}, which is not in the tarball`);
    }
  }
}

// ---------------------------------------------------------------------------
// Link the third-party dependencies out of this repository's node_modules, so
// the sandbox resolves without a registry.
// ---------------------------------------------------------------------------

const linked = new Set();

// A dependency pnpm keeps out of the root's `node_modules` (`react-dom`, hoisted nowhere because only
// `@qadi/devtools-ui` declares it) is read from the declaring package's own `node_modules`.
const link = (dependency, packageDir) => {
  if (dependency.startsWith("@qadi/") || linked.has(dependency)) return;
  const own = packageDir === undefined ? undefined : join(packageDir, "node_modules", dependency);
  const source = existsSync(join(ROOT, "node_modules", dependency)) ? join(ROOT, "node_modules", dependency) : own;
  if (source === undefined || !existsSync(source)) {
    fail(`${dependency} is not installed at the repository root, so the sandbox cannot resolve it`);
    return;
  }
  const destination = join(modules, dependency);
  mkdirSync(dirname(destination), { recursive: true });
  // `fs.symlinkSync` with no `type` defaults to a "file" symlink on win32,
  // which fails outright when the target is a directory (every dependency
  // here is one) unless the process holds `SeCreateSymbolicLinkPrivilege` —
  // granted only to admins or an account with Developer Mode enabled. A
  // "junction" needs neither: it is a directory-only reparse point Windows
  // resolves without elevation, so passing it explicitly on win32 is what
  // lets this gate run on an ordinary, non-elevated contributor machine.
  symlinkSync(source, destination, process.platform === "win32" ? "junction" : undefined);
  linked.add(dependency);
};

for (const { name, target } of installed) {
  const packed = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
  const packageDir = publicPackages.find((candidate) => candidate.manifest.name === name)?.dir;
  for (const field of DEPENDENCY_FIELDS) {
    for (const dependency of Object.keys(packed[field] ?? {})) link(dependency, packageDir);
  }
}

// `@types/react` is a devDependency of @qadi/react rather than a dependency of
// the tarball, and check 4 needs it to type-check the fixture's react import.
link("@types/react");

// ---------------------------------------------------------------------------
// Peer-range probe (ADR-QD-242). `effect/ui` is `@stability unstable`, so the island ships its own package with a
// tilde peer range where `@qadi/devtools` keeps its caret one: a subpath would put the caret range on files that
// import `effect/ui`. The packed manifests are read, both ranges are printed, and the island's must be a tilde
// range that admits the `effect` the sandbox resolved. The probe's own reading runs against planted cases first.
// ---------------------------------------------------------------------------

for (const [range, version, admitted] of TILDE_SELF_CHECK) {
  if (tildeAdmits(range, version) !== admitted) {
    fail(`[peer-range-self-check] planted case ${range} against ${version} was not judged as planted (${TILDE_SELF_CHECK.length} cases)`);
  }
}
{
  const peerEffect = (name) => {
    const entry = installed.find((candidate) => candidate.name === name);
    return entry === undefined
      ? undefined
      : JSON.parse(readFileSync(join(entry.target, "package.json"), "utf8")).peerDependencies?.effect;
  };
  const island = peerEffect("@qadi/devtools-ui");
  const model = peerEffect("@qadi/devtools");
  console.log(`@qadi/devtools-ui peer effect ${island ?? "(none)"}`);
  console.log(`@qadi/devtools peer effect ${model ?? "(none)"}`);
  const resolved = join(modules, "effect", "package.json");
  if (island === undefined) fail("@qadi/devtools-ui is not packed or declares no peer effect, so the peer-range probe has nothing to read");
  else if (!existsSync(resolved)) fail("the install did not resolve effect, so the peer-range probe has no version to admit");
  else {
    const version = JSON.parse(readFileSync(resolved, "utf8")).version;
    if (!tildeAdmits(island, version)) {
      fail(`@qadi/devtools-ui peers effect ${island}, which is not a tilde range admitting the installed effect ${version}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3 — every entry point imports through the exports map.
// ---------------------------------------------------------------------------

// A bin-only package has no root to import: check 3l runs its bin instead.
const rooted = installed.filter(({ source }) => !isBinOnly(source));

const importProbe = rooted
  .map(({ name }, index) => `import * as m${index} from "${name}";`)
  .join("\n");

const probeReport = rooted
  .map(({ name }, index) => `  console.log("${name}", Object.keys(m${index}).length);`)
  .join("\n");

writeFileSync(
  join(SANDBOX, "probe.mjs"),
  `${importProbe}\n{\n${probeReport}\n}\n`,
);

let runtimeExports = 0;

try {
  const output = execFileSync("node", ["probe.mjs"], {
    cwd: SANDBOX,
    encoding: "utf8",
    stdio: "pipe",
    timeout: CHILD_TIMEOUT_MS,
  });
  for (const line of output.trim().split("\n")) {
    const [name, count] = line.split(" ");
    const total = Number(count);
    if (!Number.isInteger(total) || total === 0) {
      fail(`${name}: imported through its exports map but provided no runtime exports`);
    }
    runtimeExports += total;
  }
} catch (error) {
  fail(`importing the packed packages failed:\n${why(error)}`);
}

// ---------------------------------------------------------------------------
// Check 3b — an entry point list is closed (ADR-QD-099).
//
// Every non-root key the packed `exports` map declares imports, and every
// other module the tarball ships under `lib/` is refused with
// `ERR_PACKAGE_PATH_NOT_EXPORTED`. "Out of the barrel" is therefore not
// importable, rather than importable through a `./*` wildcard nobody chose.
// Barreled modules are refused too: their names are reachable from the root,
// which is the one path to them. `check-api-surface.mjs` (gate 13) reads the manifest;
// this reads the artifact, which is what a consumer installs.
// ---------------------------------------------------------------------------

const libModules = (root, relative = "") =>
  readdirSync(join(root, relative), { withFileTypes: true }).flatMap((entry) => {
    const next = relative === "" ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) return libModules(root, next);
    return entry.name.endsWith(".js") ? [next.slice(0, -".js".length)] : [];
  });

const declaredSubpaths = [];
const refusedSpecifiers = [];

for (const { name, target, source } of installed) {
  const packed = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
  // A bin-only package's `./package.json` is its manifest, metadata with no module to import.
  const declared = Object.keys(packed.exports ?? {}).filter((key) => key !== "." && !(isBinOnly(source) && key === "./package.json"));
  for (const key of declared) {
    if (key.includes("*")) {
      fail(`${name}: exports declares the wildcard "${key}"; an entry point list is closed (ADR-QD-099)`);
    } else {
      declaredSubpaths.push(`${name}${key.slice(1)}`);
    }
  }
  const lib = join(target, "lib");
  if (!existsSync(lib)) continue;
  for (const module of libModules(lib)) {
    if (module === "index") continue;
    const specifier = `${name}/${module}`;
    if (!declaredSubpaths.includes(specifier)) refusedSpecifiers.push(specifier);
  }
}

writeFileSync(
  join(SANDBOX, "probe-subpaths.mjs"),
  `const declared = ${JSON.stringify(declaredSubpaths)};
const refused = ${JSON.stringify(refusedSpecifiers)};
const problems = [];
for (const specifier of declared) {
  try {
    const m = await import(specifier);
    if (Object.keys(m).length === 0) problems.push(specifier + " imported but provided no runtime exports");
  } catch (error) {
    problems.push(specifier + " is declared and failed to import: " + (error.code ?? error.message));
  }
}
for (const specifier of refused) {
  try {
    await import(specifier);
    problems.push(specifier + " imported; it is not a declared entry point");
  } catch (error) {
    if (error.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") {
      problems.push(specifier + " failed with " + (error.code ?? error.message) + ", wanted ERR_PACKAGE_PATH_NOT_EXPORTED");
    }
  }
}
console.log(JSON.stringify(problems));
`,
);

try {
  const output = execFileSync("node", ["probe-subpaths.mjs"], {
    cwd: SANDBOX,
    encoding: "utf8",
    stdio: "pipe",
    timeout: CHILD_TIMEOUT_MS,
  });
  for (const problem of JSON.parse(output.trim().split("\n").at(-1) ?? "[]")) fail(problem);
} catch (error) {
  fail(`probing the entry-point list failed:\n${why(error)}`);
}

// ---------------------------------------------------------------------------
// Check 3c — no packed declaration escapes its package.
//
// The function judges the text; its planted cases run first, every time, so a
// rule that stopped matching cannot pass a clean tree by finding nothing.
// ---------------------------------------------------------------------------

for (const label of runEscapeSelfCheck()) {
  fail(`[escape-self-check] planted case "${label}" was not judged as planted (${ESCAPE_SELF_CHECK.length} cases)`);
}

const declarationFiles = (root, rel = "") =>
  readdirSync(join(root, rel), { withFileTypes: true }).flatMap((entry) => {
    const next = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : declarationFiles(root, next);
    return entry.name.endsWith(".d.ts") ? [next] : [];
  });

// The entry points a bare `@qadi/<pkg>/<subpath>` may name: the installed manifests' `exports` maps, never a hand list.
const entryPoints = entryPointsOf(
  installed.map(({ target }) => JSON.parse(readFileSync(join(target, "package.json"), "utf8"))),
);
let declarationsRead = 0;
let escapes = 0;
for (const { name, target } of installed) {
  for (const rel of declarationFiles(target)) {
    declarationsRead += 1;
    for (const reason of declarationEscapes(target, rel, readFileSync(join(target, rel), "utf8"), entryPoints)) {
      escapes += 1;
      fail(`${name}/${rel}: ${reason}`);
    }
  }
}
if (declarationsRead === 0) fail("declaration escape check read no packed .d.ts file");
else if (escapes === 0) {
  console.log(
    `declaration escape check: ${declarationsRead} packed .d.ts file(s), none names a path outside its package, into src/ or to an undeclared entry point`,
  );
}

// ---------------------------------------------------------------------------
// Check 3d — the packed island mounts and unmounts (ADR-QD-242, BEH-QD-933).
//
// `mountDevtools` is the island's only runtime export, so the probe runs it: one mount into an element of a
// happy-dom window, the pill read out of the open root, one click, the region and the eleven tabs read out, one
// unmount, the element empty. It runs in a child process of its own, because registering a window's globals would
// reach every other probe of this script. `happy-dom` is linked out of the island's own devDependencies, so
// nothing is installed from a registry; where it is absent the probe cannot run and the gate fails rather than skip.
// ---------------------------------------------------------------------------

// The loader trace every library probe runs under: a resolve hook that reports each URL it resolves, and refuses the
// specifiers a probe names. It is `module.register`'s hook, which runs on its own thread and is in Node since 20.6, and not
// `registerHooks`, which Node has from 22.15 and the libraries' `engines.node` floor of 22.12.0 does not. The hook thread
// posts each URL on a port the probe drains with `receiveMessageOnPort`, which reads what was posted before the resolution
// the probe has just awaited, so `urls()` is complete the moment an `import()` settles.
const HOOK_THREAD = `let port;
let refuse;
export const initialize = (data) => {
  port = data.port;
  refuse = data.refuse;
};
export const resolve = async (specifier, context, next) => {
  if (refuse.some((name) => specifier === name || specifier.startsWith(name + "/"))) throw new Error("refused: " + specifier);
  const resolved = await next(specifier, context);
  port.postMessage(resolved.url);
  return resolved;
};
`;
const resolveTrace = (refuse = []) => `import { register } from "node:module";
import { MessageChannel, receiveMessageOnPort } from "node:worker_threads";
const channel = new MessageChannel();
register(${JSON.stringify(`data:text/javascript,${encodeURIComponent(HOOK_THREAD)}`)}, {
  parentURL: import.meta.url,
  data: { port: channel.port2, refuse: ${JSON.stringify(refuse)} },
  transferList: [channel.port2],
});
const seen = [];
const urls = () => {
  for (let message; (message = receiveMessageOnPort(channel.port1)); ) seen.push(message.message);
  return seen;
};
`;

// The pieces both island probes share: a happy-dom window registered as the globals of the probe's own process, and a
// poll that waits for a claim to hold. Each probe runs in a child process of its own, so neither reaches another check.
const HAPPY_DOM_WINDOW = `import { Window } from "happy-dom";

// What a window gives a page as globals, copied the way a global registrator does: every own property of the
// window and of its prototypes, bound to it, leaving what Node already has.
const win = new Window({ url: "http://localhost/", width: 1024, height: 768 });
const names = new Set();
for (let proto = win; proto !== null && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
  for (const name of Object.getOwnPropertyNames(proto)) if (name !== "constructor") names.add(name);
}
for (const name of names) {
  if (name in globalThis) continue;
  Object.defineProperty(globalThis, name, {
    configurable: true,
    get: () => (typeof win[name] === "function" && !/^[A-Z]/.test(name) ? win[name].bind(win) : win[name]),
    set: (value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }),
  });
}
Object.defineProperty(globalThis, "window", { value: win, configurable: true });
Object.defineProperty(globalThis, "document", { value: win.document, configurable: true });
`;
const UNTIL = `// The mount and the open render are asynchronous (the dock model batches through a frame, then React
// renders), so each claim polls until it holds or a deadline passes and reports what it last saw. A
// fixed sleep is red on a loaded runner with the package fine.
const until = async (probe, ms = 5000) => {
  const end = Date.now() + ms;
  for (;;) {
    const found = probe();
    if (found || Date.now() > end) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
`;

link("happy-dom", publicPackages.find((candidate) => candidate.manifest.name === "@qadi/devtools-ui")?.dir);
writeFileSync(
  join(SANDBOX, "probe-island.mjs"),
  `${HAPPY_DOM_WINDOW}
const { mountDevtools } = await import("@qadi/devtools-ui");
const problems = [];
const element = win.document.createElement("div");
win.document.body.appendChild(element);
const handle = mountDevtools(element, {});
${UNTIL}const root = element.children[0]?.shadowRoot;
const pill = await until(() => root?.querySelector("button[aria-expanded='false']"));
if (root === null || root === undefined) problems.push("the mount left no open root");
else if (pill === null) problems.push("the mount rendered no collapsed pill");
// The chord is written for the platform the sandbox reports, so either form is the default chord.
// The source doubles each backslash: this line is template-literal text, and a single one would reach the probe dropped.
else if (!/^Qadi devtools: 0 allowed, 0 denied, 0 failed\\. Open with (?:Alt\\+Shift\\+Q|⌥⇧Q)\\.$/.test(pill.getAttribute("aria-label") ?? "")) {
  problems.push("the pill is named " + pill.getAttribute("aria-label"));
} else {
  pill.click();
  const region = await until(() => root.querySelector("[role=region][aria-label='Qadi devtools']"));
  if (!region) problems.push("the click opened no region");
  await until(() => root.querySelectorAll("[role=tab]").length === 9);
  if (root.querySelectorAll("[role=tab]").length !== 11) problems.push("the open dock has " + root.querySelectorAll("[role=tab]").length + " tabs, wanted 11");
}
handle.unmount();
await until(() => element.children.length === 0);
if (element.children.length !== 0) problems.push("unmount left " + element.children.length + " child(ren) in the element");
console.log(JSON.stringify(problems));
process.exit(0);
`,
);

try {
  // `#mount` resolves to the eager mount only under `development`; the default is the on-demand mount, which check 3f runs.
  const output = execFileSync("node", ["--conditions=development", "probe-island.mjs"], {
    cwd: SANDBOX,
    encoding: "utf8",
    stdio: "pipe",
    timeout: CHILD_TIMEOUT_MS,
  });
  for (const problem of JSON.parse(output.trim().split("\n").at(-1) ?? "[]")) fail(`@qadi/devtools-ui mountDevtools: ${problem}`);
} catch (error) {
  fail(`mounting the packed @qadi/devtools-ui failed:\n${why(error)}`);
}

// ---------------------------------------------------------------------------
// Check 3e — the renderer is reachable only through the on-demand mount's one dynamic import (ADR-QD-245,
// DVPRE-03).
//
// The renderer writes one string, `qadi-dock-renderer`, into the DOM it builds, so a file that holds it holds
// the dock. Over the packed `lib`, the static closure of every `exports` entry's `import` file and of `#mount`'s and `#timeTravel`'s
// `default` files holds no such file, and the closure of the one string-literal `import()` in the on-demand mount
// holds exactly one, so a sentinel that no file holds cannot pass. Then the island is imported twice behind a resolve
// hook that records what it resolved: the default conditions load the on-demand mount, `development` the eager one.
// The scan reads specifiers with comments blanked; its planted cases run first, every time.
// ---------------------------------------------------------------------------

const SENTINEL = "qadi-dock-renderer";
// The one value the live sandbox controller carries; the default conditions' closure must hold none (ADR-QD-248, T-126-14).
const SANDBOX_SENTINEL = "qadi-sandbox-live";
// The one value the live joins carry (ADR-QD-249, INV-QD-516, T-127-115); the default conditions' closure must hold none.
const JOINS_SENTINEL = "qadi-joins-live";
// Each binding's own live module carries its own marker, with the island's as its prefix (IN-C-04).
const REACT_SANDBOX_SENTINEL = `${SANDBOX_SENTINEL}:react`;
const EFFECT_UI_SANDBOX_SENTINEL = `${SANDBOX_SENTINEL}:effect-ui`;
// The banner host's file in the packed island: only the live sandbox module imports it, so no default static closure holds it.
const BANNER_HOST_FILE = "lib/banner/BannerHost.js";

// shortcut: a regex tokenizer, not a parse; it keeps string and template literals whole and drops comments, which
// holds for tsc's own output, and a regex literal holding a quote would end it early. Upgrade to a real parse then.
const withoutComments = (text) =>
  text.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (_, literal) => literal ?? "");
const staticSpecifiers = (text) =>
  [...withoutComments(text).matchAll(/(?:^|[;}\n])\s*(?:import|export)\s+(?:[\w$*{},\s]+?\s+from\s+)?["']([^"']+)["']/g)].map((m) => m[1]);
const dynamicSpecifiers = (text) => [...withoutComments(text).matchAll(/\bimport\(\s*(["'])([^"']+)\1\s*\)/g)].map((m) => m[2]);

const SCAN_SELF_CHECK = `// import("./a.js")
/* import x from "./b.js" */
import x from "./c.js";
import * as y from "./d.js";
export * from "./e.js";
import {
  a,
  b as c,
} from "./f.js";
import "./g.js";
export const h = "./i.js";
const url = "http://j.js";
await import("./k.js");
`;
{
  const wantStatic = ["./c.js", "./d.js", "./e.js", "./f.js", "./g.js"];
  const wantDynamic = ["./k.js"];
  if (JSON.stringify(staticSpecifiers(SCAN_SELF_CHECK)) !== JSON.stringify(wantStatic)) {
    fail(`[sentinel-self-check] the static scan read ${JSON.stringify(staticSpecifiers(SCAN_SELF_CHECK))}, planted ${JSON.stringify(wantStatic)}`);
  }
  if (JSON.stringify(dynamicSpecifiers(SCAN_SELF_CHECK)) !== JSON.stringify(wantDynamic)) {
    fail(`[sentinel-self-check] the dynamic scan read ${JSON.stringify(dynamicSpecifiers(SCAN_SELF_CHECK))}, planted ${JSON.stringify(wantDynamic)}`);
  }
}

{
  const island = installed.find((candidate) => candidate.name === "@qadi/devtools-ui");
  if (island === undefined) fail("@qadi/devtools-ui is not packed, so the sentinel check has nothing to read");
  else {
    const packed = JSON.parse(readFileSync(join(island.target, "package.json"), "utf8"));
    const mountDefault = packed.imports?.["#mount"]?.default;
    const timeTravelDefault = packed.imports?.["#timeTravel"]?.default;
    const sandboxDefault = packed.imports?.["#sandbox"]?.default;
    const joinsDefault = packed.imports?.["#joins"]?.default;
    const entries = Object.values(packed.exports ?? {}).map((entry) => entry.import);
    if (typeof mountDefault !== "string") fail("@qadi/devtools-ui declares no `#mount` default target");
    else if (typeof timeTravelDefault !== "string") fail("@qadi/devtools-ui declares no `#timeTravel` default target");
    else if (typeof sandboxDefault !== "string") fail("@qadi/devtools-ui declares no `#sandbox` default target");
    else if (typeof joinsDefault !== "string") fail("@qadi/devtools-ui declares no `#joins` default target");
    else if (entries.length === 0 || entries.some((entry) => typeof entry !== "string")) {
      fail("@qadi/devtools-ui declares an exports entry with no `import` file");
    } else {
      const rel = (path) => path.replace(/^\.\//, "");
      // The files a static import chain reaches: relative specifiers and the package's own `#mount`, whose `default`
      // is the one a consumer's bundler takes. A bare package is outside the island and is not followed; another `#` import and
      // a bare `@qadi/devtools-ui` specifier are routes into it, and fail rather than pass unread.
      const closureOf = (starts) => {
        const seen = new Set();
        const queue = starts.map(rel);
        while (queue.length > 0) {
          const file = queue.pop();
          if (seen.has(file)) continue;
          seen.add(file);
          const path = join(island.target, file);
          if (!existsSync(path)) {
            fail(`@qadi/devtools-ui: ${file} is reached by a static import and is not in the tarball`);
            continue;
          }
          for (const specifier of staticSpecifiers(readFileSync(path, "utf8"))) {
            if (specifier === "#mount") queue.push(rel(mountDefault));
            // `#timeTravel`'s default is the empty layer: the recorder is a development-only file no static chain reaches (ADR-QD-246).
            else if (specifier === "#timeTravel") queue.push(rel(timeTravelDefault));
            // `#sandbox`'s default is the off module: the live controller is a development-only file no static chain reaches (ADR-QD-248).
            else if (specifier === "#sandbox") queue.push(rel(sandboxDefault));
            // `#joins`' default is the off module: the live joins are a development-only file no static chain reaches (ADR-QD-249).
            else if (specifier === "#joins") queue.push(rel(joinsDefault));
            else if (specifier.startsWith(".")) queue.push(join(dirname(file), specifier));
            // Any other way into the island is one this walk does not follow, so a sentinel reached through it would pass.
            else if (specifier.startsWith("#") || specifier.startsWith("@qadi/devtools-ui")) {
              fail(`@qadi/devtools-ui/${file} imports "${specifier}", a route into the island this check does not follow`);
            }
          }
        }
        return seen;
      };
      const holders = (files) => [...files].filter((file) => withoutComments(readFileSync(join(island.target, file), "utf8")).includes(SENTINEL));

      const staticClosure = closureOf([...entries, mountDefault]);
      for (const file of staticClosure) {
        if (withoutComments(readFileSync(join(island.target, file), "utf8")).includes(SANDBOX_SENTINEL)) {
          fail(`@qadi/devtools-ui/${file} holds the sandbox sentinel "${SANDBOX_SENTINEL}" and is in the static closure of an entry point, so a production bundle carries the live sandbox`);
        }
      }
      for (const file of staticClosure) {
        if (withoutComments(readFileSync(join(island.target, file), "utf8")).includes(JOINS_SENTINEL)) {
          fail(`@qadi/devtools-ui/${file} holds the joins sentinel "${JOINS_SENTINEL}" and is in the static closure of an entry point, so a production bundle carries the live joins`);
        }
      }
      // The sandbox banner's host is the live controller's alone (ADR-QD-248, BEH-QD-1038): a default static closure that reaches it
      // carries the banner into a production bundle. The check plants a closure that reaches it, and one that does not, first.
      const bannerHostIn = (files) => [...files].filter((file) => file === BANNER_HOST_FILE);
      if (bannerHostIn(new Set(["lib/index.js", BANNER_HOST_FILE])).length !== 1 || bannerHostIn(new Set(["lib/index.js"])).length !== 0) {
        fail("[banner-host-self-check] the banner host reading did not refuse a planted closure that reaches it, or refused one that does not");
      }
      for (const file of bannerHostIn(staticClosure)) {
        fail(`@qadi/devtools-ui/${file} is the banner host and is in the static closure of an entry point, so a production bundle carries the sandbox banner`);
      }
      for (const file of holders(staticClosure)) {
        fail(`@qadi/devtools-ui/${file} holds the sentinel "${SENTINEL}" and is in the static closure of an entry point, so a bundle that never loads the dock still carries it`);
      }
      const onDemandFile = rel(mountDefault);
      const dynamicTargets = dynamicSpecifiers(readFileSync(join(island.target, onDemandFile), "utf8"));
      if (dynamicTargets.length !== 1) {
        fail(`@qadi/devtools-ui/${onDemandFile} has ${dynamicTargets.length} string-literal import() call(s), wanted exactly one`);
      } else {
        const dynamicClosure = closureOf([join(dirname(onDemandFile), dynamicTargets[0])]);
        const held = holders(dynamicClosure);
        if (held.length !== 1) {
          fail(`the closure of the on-demand mount's one import() holds the sentinel "${SENTINEL}" in ${held.length} file(s), wanted exactly one`);
        } else {
          console.log(
            `sentinel check: ${staticClosure.size} file(s) in the static closure of ${entries.length + 1} entry point(s) hold no "${SENTINEL}"; ` +
              `the one import() reaches ${dynamicClosure.size} file(s), exactly one of which holds it (${held[0]})`,
          );
        }
      }

      writeFileSync(
        join(SANDBOX, "probe-conditions.mjs"),
        `${resolveTrace()}await import("@qadi/devtools-ui");
console.log(JSON.stringify(urls()));
`,
      );
      const mountsOf = (flags) => {
        const output = execFileSync("node", [...flags, "probe-conditions.mjs"], {
          cwd: SANDBOX,
          encoding: "utf8",
          stdio: "pipe",
          timeout: CHILD_TIMEOUT_MS,
        });
        const urls = JSON.parse(output.trim().split("\n").at(-1) ?? "[]");
        const loaded = (name) => urls.some((url) => url.endsWith(`/@qadi/devtools-ui/lib/mount/${name}.js`));
        return { onDemand: loaded("OnDemand"), eager: loaded("Eager") };
      };
      try {
        const plain = mountsOf([]);
        const development = mountsOf(["--conditions=development"]);
        if (!plain.onDemand || plain.eager) {
          fail(`importing @qadi/devtools-ui under the default conditions loaded ${plain.onDemand ? "OnDemand.js" : "no on-demand mount"}${plain.eager ? " and Eager.js" : ""}, wanted OnDemand.js alone`);
        }
        if (!development.eager) fail("importing @qadi/devtools-ui under --conditions=development did not load lib/mount/Eager.js");
        if (plain.onDemand && !plain.eager && development.eager) {
          console.log("condition resolution: the default conditions load lib/mount/OnDemand.js and not Eager.js, --conditions=development loads lib/mount/Eager.js");
        }
      } catch (error) {
        fail(`resolving the packed @qadi/devtools-ui under each condition failed:\n${why(error)}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3g — time travel is real under `development` and empty under every other condition (ADR-QD-246, INV-QD-489,
// T-124-12).
//
// `#timeTravel` is resolved by the packed `imports` map as `#mount` is, so the one probe builds `devtoolsTimeTravel()`
// from the packed Effect UI entry under each condition, in a child process of its own, behind a resolve hook that records
// which time-travel file was loaded. The default conditions must load `TimeTravelOff.js` alone and provide no
// `DevtoolsTimeTravel` and an off message log; `--conditions=development` must load `TimeTravelLive.js` alone and provide
// both, the log enabled. A production bundle that carried the recorder would fail the first.
// ---------------------------------------------------------------------------

writeFileSync(
  join(SANDBOX, "probe-time-travel.mjs"),
  `${resolveTrace()}const { DevtoolsTimeTravel, devtoolsTimeTravel } = await import("@qadi/devtools-ui/effect-ui");
const Context = await import("effect/Context");
const Effect = await import("effect/Effect");
const Layer = await import("effect/Layer");
const { MessageLog } = await import("effect/ui");
const context = await Effect.runPromise(Effect.scoped(Layer.build(devtoolsTimeTravel())));
console.log(
  JSON.stringify({
    service: Context.getOrUndefined(context, DevtoolsTimeTravel) !== undefined,
    logEnabled: Context.get(context, MessageLog.MessageLog).enabled,
    files: urls().filter((url) => url.includes("/@qadi/devtools-ui/lib/effect-ui/TimeTravel")).map((url) => url.split("/").at(-1)),
  }),
);
process.exit(0);
`,
);
try {
  const timeTravelOf = (flags) =>
    JSON.parse(
      execFileSync("node", [...flags, "probe-time-travel.mjs"], { cwd: SANDBOX, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
        .trim()
        .split("\n")
        .at(-1) ?? "{}",
    );
  const off = timeTravelOf([]);
  const live = timeTravelOf(["--conditions=development"]);
  const loads = (probe) => (probe.files ?? []).filter((file) => file !== "TimeTravel.js" && file !== "TimeTravelService.js").join(", ");
  if (loads(off) !== "TimeTravelOff.js" || off.service !== false || off.logEnabled !== false) {
    fail(`the default conditions loaded [${loads(off)}] with service ${off.service} and log enabled ${off.logEnabled}, wanted TimeTravelOff.js alone, no service and an off log`);
  }
  if (loads(live) !== "TimeTravelLive.js" || live.service !== true || live.logEnabled !== true) {
    fail(`--conditions=development loaded [${loads(live)}] with service ${live.service} and log enabled ${live.logEnabled}, wanted TimeTravelLive.js alone, the service and an enabled log`);
  }
  if (loads(off) === "TimeTravelOff.js" && loads(live) === "TimeTravelLive.js" && off.service === false && live.service === true) {
    console.log("time travel: the default conditions load TimeTravelOff.js and provide nothing, --conditions=development loads TimeTravelLive.js and provides the service and an enabled log");
  }
} catch (error) {
  fail(`resolving the packed time-travel layer under each condition failed:\n${why(error)}`);
}

// ---------------------------------------------------------------------------
// Check 3h — the sandbox controller is the live module under `development` and the off module under every other
// condition (ADR-QD-248, INV-QD-501, T-126-14).
//
// `#sandbox` is resolved by the packed `imports` map as `#timeTravel` is, and no `exports` entry reaches it, so the
// probe sits inside the installed package, where a `#` specifier resolves, and builds the controller under each
// condition in a child process of its own, behind a resolve hook that records which sandbox file was loaded. The
// default conditions must load `SandboxOff.js` alone and give a controller that is marked off and refuses `start`;
// `--conditions=development` must load `SandboxLive.js` and the controller it wraps, and never `SandboxOff.js`, and give the one marked with the sentinel. A production
// bundle that carried the live controller would fail the first. The probe reads the controller's `faults._tag` too: port
// faults are armed under `development` only, so the default conditions must answer `Refused` and `development` `Armable`.
// ---------------------------------------------------------------------------

{
  const island = installed.find((candidate) => candidate.name === "@qadi/devtools-ui");
  if (island === undefined) fail("@qadi/devtools-ui is not packed, so the sandbox condition check has nothing to read");
  else {
    writeFileSync(
      join(island.target, "probe-sandbox.mjs"),
      `${resolveTrace()}const Effect = await import("effect/Effect");
const { makeDockModel } = await import("@qadi/devtools");
const { sandboxController } = await import("#sandbox");
// A controller is an Effect in a scope, built over a model and no binding: the off module refuses every command and the
// live one, with no seam to drive, refuses \`start\` for want of one (ADR-QD-248).
const answer = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const controller = yield* sandboxController({ model, seam: undefined });
      return { build: controller.build, faults: controller.faults._tag, start: yield* controller.start() };
    }),
  ),
);
console.log(
  JSON.stringify({
    ...answer,
    files: urls().filter((url) => url.includes("/@qadi/devtools-ui/lib/sandbox/")).map((url) => url.split("/").at(-1)),
  }),
);
process.exit(0);
`,
    );
    try {
      const sandboxOf = (flags) =>
        JSON.parse(
          execFileSync("node", [...flags, "probe-sandbox.mjs"], { cwd: island.target, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
            .trim()
            .split("\n")
            .at(-1) ?? "{}",
        );
      const off = sandboxOf([]);
      const live = sandboxOf(["--conditions=development"]);
      const loads = (probe) => (probe.files ?? []).join(", ");
      if (loads(off) !== "SandboxOff.js" || off.build !== "off" || off.start?.reason !== "NotDevelopment" || off.faults !== "Refused") {
        fail(`the default conditions loaded [${loads(off)}] with build ${JSON.stringify(off.build)}, faults ${JSON.stringify(off.faults)} and start ${JSON.stringify(off.start)}, wanted SandboxOff.js alone, build "off", faults "Refused" and a NotDevelopment refusal`);
      }
      // The live module is the entry and builds on the controller, so the two load together and the off module never.
      const liveFiles = [...(live.files ?? [])].sort().join(", ");
      if (liveFiles !== "SandboxController.js, SandboxLive.js" || live.build !== SANDBOX_SENTINEL || live.start?.reason !== "NoBinding" || live.faults !== "Armable") {
        fail(`--conditions=development loaded [${loads(live)}] with build ${JSON.stringify(live.build)}, faults ${JSON.stringify(live.faults)} and start ${JSON.stringify(live.start)}, wanted SandboxLive.js and SandboxController.js, build "${SANDBOX_SENTINEL}", faults "Armable" and a NoBinding refusal`);
      }
      if (loads(off) === "SandboxOff.js" && liveFiles === "SandboxController.js, SandboxLive.js" && off.build === "off" && live.build === SANDBOX_SENTINEL && off.faults === "Refused" && live.faults === "Armable") {
        console.log("sandbox: the default conditions load SandboxOff.js, refuse and refuse fault arming, --conditions=development loads SandboxLive.js, carries the sentinel and arms faults");
      }
    } catch (error) {
      fail(`resolving the packed sandbox controller under each condition failed:\n${why(error)}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3m — the joins resolve through the island's `#joins` condition (ADR-QD-249, BEH-QD-1074, INV-QD-516, T-127-115).
//
// `#joins` is resolved by the packed `imports` map as `#sandbox` is, and no `exports` entry reaches it, so the probe sits inside
// the installed package and imports it under each condition in a child process of its own, behind a resolve hook that records
// which joins file was loaded. The default conditions must load `JoinsOff.js` alone and give joins marked `off` with no cause
// join and no chip; `--conditions=development` must load `JoinsLive.js` alone and give the ones marked with the sentinel,
// a cause join and the chip. A production bundle that carried the live joins would fail the first.
// ---------------------------------------------------------------------------

{
  const island = installed.find((candidate) => candidate.name === "@qadi/devtools-ui");
  if (island === undefined) fail("@qadi/devtools-ui is not packed, so the joins condition check has nothing to read");
  else {
    writeFileSync(
      join(island.target, "probe-joins.mjs"),
      `${resolveTrace()}const { joins } = await import("#joins");
console.log(
  JSON.stringify({
    build: joins.build,
    chip: joins.chip,
    causeOf: typeof joins.causeOf,
    files: urls().filter((url) => url.includes("/@qadi/devtools-ui/lib/joins/")).map((url) => url.split("/").at(-1)),
  }),
);
process.exit(0);
`,
    );
    try {
      const joinsOf = (flags) =>
        JSON.parse(
          execFileSync("node", [...flags, "probe-joins.mjs"], { cwd: island.target, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
            .trim()
            .split("\n")
            .at(-1) ?? "{}",
        );
      const off = joinsOf([]);
      const live = joinsOf(["--conditions=development"]);
      const loads = (probe) => (probe.files ?? []).join(", ");
      if (loads(off) !== "JoinsOff.js" || off.build !== "off" || off.chip !== false || off.causeOf !== "undefined") {
        fail(`the default conditions loaded [${loads(off)}] with build ${JSON.stringify(off.build)}, chip ${JSON.stringify(off.chip)} and causeOf ${JSON.stringify(off.causeOf)}, wanted JoinsOff.js alone, build "off", no chip and no cause join`);
      }
      if (loads(live) !== "JoinsLive.js" || live.build !== JOINS_SENTINEL || live.chip !== true || live.causeOf !== "function") {
        fail(`--conditions=development loaded [${loads(live)}] with build ${JSON.stringify(live.build)}, chip ${JSON.stringify(live.chip)} and causeOf ${JSON.stringify(live.causeOf)}, wanted JoinsLive.js alone, build "${JOINS_SENTINEL}", the chip and a cause join`);
      }
      if (loads(off) === "JoinsOff.js" && loads(live) === "JoinsLive.js" && off.build === "off" && live.build === JOINS_SENTINEL) {
        console.log("joins: the default conditions load JoinsOff.js with no cause join and no chip, --conditions=development loads JoinsLive.js and carries the sentinel");
      }
    } catch (error) {
      fail(`resolving the packed joins under each condition failed:\n${why(error)}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3k — `@qadi/effect-ui` is an optional peer of the island, reached by the `./effect-ui` entry alone (ADR-QD-248).
//
// The packed manifest declares it a peer with a range (no workspace protocol), marked optional, so a React or plain-page
// host installs the island without it. Two probes hold the other half: no file in the static closure of the root or of
// `./react`, under either `#` condition, names the package, and both entries import in a child process whose resolve
// hook refuses it, under the default conditions and under `development`.
// ---------------------------------------------------------------------------

{
  const island = installed.find((candidate) => candidate.name === "@qadi/devtools-ui");
  if (island === undefined) fail("@qadi/devtools-ui is not packed, so the optional-peer check has nothing to read");
  else {
    const packed = JSON.parse(readFileSync(join(island.target, "package.json"), "utf8"));
    const range = packed.peerDependencies?.["@qadi/effect-ui"];
    if (typeof range !== "string" || UNRESOLVED.test(range)) {
      fail(`@qadi/devtools-ui peers @qadi/effect-ui as ${JSON.stringify(range)}, wanted a version range`);
    }
    if (packed.peerDependenciesMeta?.["@qadi/effect-ui"]?.optional !== true) {
      fail("@qadi/devtools-ui does not mark its @qadi/effect-ui peer optional, so a host that renders without Effect UI would be told to install it");
    }
    const rel = (path) => path.replace(/^\.\//, "");
    const hashTargets = ["#mount", "#timeTravel", "#sandbox"].flatMap((name) =>
      [packed.imports?.[name]?.default, packed.imports?.[name]?.development].filter((path) => typeof path === "string"),
    );
    const headless = [packed.exports?.["."]?.import, packed.exports?.["./react"]?.import].filter((path) => typeof path === "string");
    const seen = new Set();
    const queue = [...headless, ...hashTargets].map(rel);
    while (queue.length > 0) {
      const file = queue.pop();
      if (seen.has(file)) continue;
      seen.add(file);
      const path = join(island.target, file);
      if (!existsSync(path)) continue;
      for (const specifier of [...staticSpecifiers(readFileSync(path, "utf8")), ...dynamicSpecifiers(readFileSync(path, "utf8"))]) {
        if (specifier.startsWith(".")) queue.push(join(dirname(file), specifier));
        else if (specifier === "@qadi/effect-ui" || specifier.startsWith("@qadi/effect-ui/")) {
          fail(`@qadi/devtools-ui/${file} names "${specifier}" and is in the closure of the root, ./react or a \`#\` import, so a host without Effect UI could not load it`);
        }
      }
    }
    writeFileSync(
      join(island.target, "probe-no-effect-ui.mjs"),
      `${resolveTrace(["@qadi/effect-ui"])}const root = await import("@qadi/devtools-ui");
const react = await import("@qadi/devtools-ui/react");
console.log(JSON.stringify({ root: typeof root.mountDevtools, react: typeof react.QadiDevtools }));
process.exit(0);
`,
    );
    try {
      for (const flags of [[], ["--conditions=development"]]) {
        const answer = JSON.parse(
          execFileSync("node", [...flags, "probe-no-effect-ui.mjs"], { cwd: island.target, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
            .trim()
            .split("\n")
            .at(-1) ?? "{}",
        );
        if (answer.root !== "function" || answer.react !== "function") {
          fail(`without @qadi/effect-ui${flags.length > 0 ? ` under ${flags[0]}` : ""} the island's root answered ${JSON.stringify(answer)}, wanted mountDevtools and QadiDevtools functions`);
        }
      }
      console.log("optional peer: @qadi/effect-ui is an optional peer, and the root and ./react load with it refused");
    } catch (error) {
      fail(`importing the packed island without @qadi/effect-ui failed:\n${why(error)}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3i — `@qadi/react`'s provider slot is the live module under `development` and the off module under every
// other condition (ADR-QD-248, INV-QD-501, T-126-14).
//
// The same two probes as check 3h, for the React binding. `#sandbox` is resolved by the packed `imports` map and no
// `exports` entry reaches it, so the probe sits inside the installed package. The default conditions must load
// `SandboxSeamOff.js` alone and answer no slot; `--conditions=development` must load `SandboxSeamLive.js` alone and
// answer a slot carrying the sentinel. Then the static closure of every `exports` entry, with `#sandbox` read as its
// `default` file, must hold no file carrying the sentinel, so a production bundle of the binding carries no slot.
// ---------------------------------------------------------------------------

{
  const react = installed.find((candidate) => candidate.name === "@qadi/react");
  if (react === undefined) fail("@qadi/react is not packed, so the react sandbox condition check has nothing to read");
  else {
    const packed = JSON.parse(readFileSync(join(react.target, "package.json"), "utf8"));
    const sandboxDefault = packed.imports?.["#sandbox"]?.default;
    const entries = Object.values(packed.exports ?? {}).map((entry) => entry.import);
    if (typeof sandboxDefault !== "string") fail("@qadi/react declares no `#sandbox` default target");
    else if (entries.length === 0 || entries.some((entry) => typeof entry !== "string")) {
      fail("@qadi/react declares an exports entry with no `import` file");
    } else {
      const rel = (path) => path.replace(/^\.\//, "");
      const seen = new Set();
      const queue = entries.map(rel);
      while (queue.length > 0) {
        const file = queue.pop();
        if (seen.has(file)) continue;
        seen.add(file);
        const path = join(react.target, file);
        if (!existsSync(path)) {
          fail(`@qadi/react: ${file} is reached by a static import and is not in the tarball`);
          continue;
        }
        const text = readFileSync(path, "utf8");
        if (withoutComments(text).includes(SANDBOX_SENTINEL)) {
          fail(`@qadi/react/${file} holds the sandbox sentinel "${SANDBOX_SENTINEL}" and is in the static closure of an entry point, so a production bundle carries the live slot`);
        }
        for (const specifier of staticSpecifiers(text)) {
          if (specifier === "#sandbox") queue.push(rel(sandboxDefault));
          else if (specifier.startsWith(".")) queue.push(join(dirname(file), specifier));
          // Any other way into the package is one this walk does not follow, so a sentinel reached through it would pass.
          else if (specifier.startsWith("#") || specifier.startsWith("@qadi/react")) {
            fail(`@qadi/react/${file} imports "${specifier}", a route into the package this check does not follow`);
          }
        }
      }

      writeFileSync(
        join(react.target, "probe-sandbox-seam.mjs"),
        `${resolveTrace()}const { build, sandboxSlot } = await import("#sandbox");
const slot = sandboxSlot();
console.log(
  JSON.stringify({
    build,
    slot: slot === undefined ? "none" : "slot",
    files: urls().filter((url) => /\\/@qadi\\/react\\/lib\\/SandboxSeam(Live|Off)\\.js$/.test(url)).map((url) => url.split("/").at(-1)),
  }),
);
process.exit(0);
`,
      );
      try {
        const slotOf = (flags) =>
          JSON.parse(
            execFileSync("node", [...flags, "probe-sandbox-seam.mjs"], { cwd: react.target, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
              .trim()
              .split("\n")
              .at(-1) ?? "{}",
          );
        const off = slotOf([]);
        const live = slotOf(["--conditions=development"]);
        const loads = (probe) => (probe.files ?? []).join(", ");
        if (loads(off) !== "SandboxSeamOff.js" || off.build !== "off" || off.slot !== "none") {
          fail(`the default conditions loaded [${loads(off)}] with build ${JSON.stringify(off.build)} and slot ${JSON.stringify(off.slot)}, wanted SandboxSeamOff.js alone, build "off" and no slot`);
        }
        if (loads(live) !== "SandboxSeamLive.js" || live.build !== REACT_SANDBOX_SENTINEL || live.slot !== "slot") {
          fail(`--conditions=development loaded [${loads(live)}] with build ${JSON.stringify(live.build)} and slot ${JSON.stringify(live.slot)}, wanted SandboxSeamLive.js alone, build "${REACT_SANDBOX_SENTINEL}" and a slot`);
        }
        if (loads(off) === "SandboxSeamOff.js" && loads(live) === "SandboxSeamLive.js" && off.slot === "none" && live.slot === "slot") {
          console.log(`react sandbox: the default conditions load SandboxSeamOff.js and answer no slot, --conditions=development loads SandboxSeamLive.js and carries the sentinel; ${seen.size} file(s) in the static closure of ${entries.length} entry point(s) hold no sentinel`);
        }
      } catch (error) {
        fail(`resolving the packed @qadi/react sandbox slot under each condition failed:\n${why(error)}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3j — `@qadi/effect-ui`'s decision-layer seam is the live module under `development` and the off module under
// every other condition (ADR-QD-248, INV-QD-501, T-126-14, T-126-89).
//
// The same two probes as check 3i, for the Effect UI binding, and one more: through the package's own public entry,
// `sandboxSeamOf(makeGateRegistry())` must answer `undefined` under the default conditions, so a production page finds
// no slot. The default conditions must load `SandboxSeamOff.js` alone; `--conditions=development` must load
// `SandboxSeamLive.js` alone and carry the sentinel (a fresh registry has no seam under it either, since no
// decision layer was built over it). Then the static closure of every `exports` entry, with `#sandbox` read as its
// `default` file, must hold no file carrying the sentinel.
// ---------------------------------------------------------------------------

{
  const effectUi = installed.find((candidate) => candidate.name === "@qadi/effect-ui");
  if (effectUi === undefined) fail("@qadi/effect-ui is not packed, so the effect-ui sandbox condition check has nothing to read");
  else {
    const packed = JSON.parse(readFileSync(join(effectUi.target, "package.json"), "utf8"));
    const sandboxDefault = packed.imports?.["#sandbox"]?.default;
    const entries = Object.values(packed.exports ?? {}).map((entry) => entry.import);
    if (typeof sandboxDefault !== "string") fail("@qadi/effect-ui declares no `#sandbox` default target");
    else if (entries.length === 0 || entries.some((entry) => typeof entry !== "string")) {
      fail("@qadi/effect-ui declares an exports entry with no `import` file");
    } else {
      const rel = (path) => path.replace(/^\.\//, "");
      const seen = new Set();
      const queue = entries.map(rel);
      while (queue.length > 0) {
        const file = queue.pop();
        if (seen.has(file)) continue;
        seen.add(file);
        const path = join(effectUi.target, file);
        if (!existsSync(path)) {
          fail(`@qadi/effect-ui: ${file} is reached by a static import and is not in the tarball`);
          continue;
        }
        const text = readFileSync(path, "utf8");
        if (withoutComments(text).includes(SANDBOX_SENTINEL)) {
          fail(`@qadi/effect-ui/${file} holds the sandbox sentinel "${SANDBOX_SENTINEL}" and is in the static closure of an entry point, so a production bundle carries the live seam`);
        }
        for (const specifier of staticSpecifiers(text)) {
          if (specifier === "#sandbox") queue.push(rel(sandboxDefault));
          else if (specifier.startsWith(".")) queue.push(join(dirname(file), specifier));
          // Any other way into the package is one this walk does not follow, so a sentinel reached through it would pass.
          else if (specifier.startsWith("#") || specifier.startsWith("@qadi/effect-ui")) {
            fail(`@qadi/effect-ui/${file} imports "${specifier}", a route into the package this check does not follow`);
          }
        }
      }

      writeFileSync(
        join(effectUi.target, "probe-sandbox-seam.mjs"),
        `${resolveTrace()}const { build, sandboxSeamLayer } = await import("#sandbox");
const { sandboxSeamOf } = await import("@qadi/effect-ui");
const { makeGateRegistry } = await import("@qadi/core");
console.log(
  JSON.stringify({
    build,
    layer: typeof sandboxSeamLayer,
    seam: sandboxSeamOf(makeGateRegistry()) === undefined ? "none" : "seam",
    // The entry point and the probe's own import both resolve the one file, so each is listed once.
    files: [...new Set(urls().filter((url) => /\\/@qadi\\/effect-ui\\/lib\\/SandboxSeam(Live|Off)\\.js$/.test(url)).map((url) => url.split("/").at(-1)))],
  }),
);
process.exit(0);
`,
      );
      try {
        const seamOf = (flags) =>
          JSON.parse(
            execFileSync("node", [...flags, "probe-sandbox-seam.mjs"], { cwd: effectUi.target, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS })
              .trim()
              .split("\n")
              .at(-1) ?? "{}",
          );
        const off = seamOf([]);
        const live = seamOf(["--conditions=development"]);
        const loads = (probe) => (probe.files ?? []).join(", ");
        if (loads(off) !== "SandboxSeamOff.js" || off.build !== "off" || off.seam !== "none" || off.layer !== "function") {
          fail(`the default conditions loaded [${loads(off)}] with build ${JSON.stringify(off.build)} and seam ${JSON.stringify(off.seam)}, wanted SandboxSeamOff.js alone, build "off" and no seam from sandboxSeamOf`);
        }
        if (loads(live) !== "SandboxSeamLive.js" || live.build !== EFFECT_UI_SANDBOX_SENTINEL || live.seam !== "none" || live.layer !== "function") {
          fail(`--conditions=development loaded [${loads(live)}] with build ${JSON.stringify(live.build)}, wanted SandboxSeamLive.js alone and build "${EFFECT_UI_SANDBOX_SENTINEL}"`);
        }
        if (loads(off) === "SandboxSeamOff.js" && loads(live) === "SandboxSeamLive.js" && off.seam === "none" && live.build === EFFECT_UI_SANDBOX_SENTINEL) {
          console.log(`effect-ui sandbox: the default conditions load SandboxSeamOff.js and sandboxSeamOf answers undefined, --conditions=development loads SandboxSeamLive.js and carries the sentinel; ${seen.size} file(s) in the static closure of ${entries.length} entry point(s) hold no sentinel`);
        }
      } catch (error) {
        fail(`resolving the packed @qadi/effect-ui sandbox seam under each condition failed:\n${why(error)}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Check 3f — the packed on-demand mount fetches the dock only after a 200 (ADR-QD-245, DVPRE-03, D-18).
//
// The default conditions give the on-demand mount, so this runs the island as a consumer's bundler would leave
// it: `fetch` is stubbed in the probe's own process to answer the diagnostics route, a resolve hook counts the
// resolutions of `lib/mount/Eager.js`, and the chord is pressed. A 403 must leave the host empty, tell `onLoad`
// `Refused` with 403 and resolve the eager mount no time; a 200 with a decodable body must tell `Loaded`, resolve it
// exactly once and leave the region and its eleven tabs. Each answer runs in a child process of its own.
// ---------------------------------------------------------------------------

writeFileSync(
  join(SANDBOX, "probe-on-demand.mjs"),
  `${resolveTrace()}
${HAPPY_DOM_WINDOW}
const status = Number(process.argv[2]);
const BODY = JSON.stringify({ wiring: { _tag: "NotHanded" }, activity: [] });
globalThis.fetch = (input) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.pathname !== "/api/__diagnostics") return Promise.resolve(new Response("", { status: 200 }));
  return Promise.resolve(status === 200 ? new Response(BODY, { status }) : new Response("", { status }));
};
const eagerLoads = () => urls().filter((url) => url.endsWith("/@qadi/devtools-ui/lib/mount/Eager.js")).length;
const { mountDevtools } = await import("@qadi/devtools-ui");
${UNTIL}const problems = [];
const outcomes = [];
const element = win.document.createElement("div");
win.document.body.appendChild(element);
const handle = mountDevtools(element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
if (element.children.length !== 0) problems.push("the mount drew " + element.children.length + " child(ren) before the chord");
window.dispatchEvent(new win.KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true }));
await until(() => outcomes.length > 0);
if (outcomes.length !== 1) problems.push("onLoad was told " + outcomes.length + " time(s), wanted 1");
const outcome = outcomes[0];
if (status === 200) {
  if (outcome?._tag !== "Loaded") problems.push("a 200 told onLoad " + JSON.stringify(outcome) + ", wanted Loaded");
  if (eagerLoads() !== 1) problems.push("a 200 resolved the eager mount " + eagerLoads() + " time(s), wanted 1");
  const root = element.children[0]?.shadowRoot;
  await until(() => root?.querySelectorAll("[role=tab]").length === 9);
  if (!root?.querySelector("[role=region][aria-label='Qadi devtools']")) problems.push("a 200 left no region");
  else if (root.querySelectorAll("[role=tab]").length !== 11) problems.push("a 200 left " + root.querySelectorAll("[role=tab]").length + " tabs, wanted 11");
} else {
  if (outcome?._tag !== "Refused" || outcome.status !== status) problems.push("a " + status + " told onLoad " + JSON.stringify(outcome) + ", wanted Refused with " + status);
  if (eagerLoads() !== 0) problems.push("a " + status + " resolved the eager mount " + eagerLoads() + " time(s), wanted 0");
  if (element.children.length !== 0) problems.push("a " + status + " left " + element.children.length + " child(ren) in the host");
}
handle.unmount();
console.log(JSON.stringify(problems));
process.exit(0);
`,
);

for (const status of [403, 200]) {
  try {
    const output = execFileSync("node", ["probe-on-demand.mjs", String(status)], {
      cwd: SANDBOX,
      encoding: "utf8",
      stdio: "pipe",
      timeout: CHILD_TIMEOUT_MS,
    });
    const problems = JSON.parse(output.trim().split("\n").at(-1) ?? "[]");
    for (const problem of problems) fail(`@qadi/devtools-ui on-demand mount: ${problem}`);
    if (problems.length === 0) {
      console.log(
        status === 200
          ? "on-demand run: a 200 loads lib/mount/Eager.js exactly once and opens the region with eleven tabs"
          : "on-demand run: a 403 loads no lib/mount/Eager.js, leaves the host empty and tells onLoad Refused with 403",
      );
    }
  } catch (error) {
    fail(`running the packed on-demand mount against a ${status} failed:\n${why(error)}`);
  }
}

// ---------------------------------------------------------------------------
// Check 3l — a bin-only package runs as a user runs it (D-07, T-127-31, T-127-33, T-127-55, T-127-56).
//
// Its surface is its commands, so the artifact is read the way a user meets it: the manifest's `bin` file exists
// and starts with the `node` shebang, a link made to it with mode 755 (what an installer makes) runs, and every
// command of `spec/overview.md`'s Commands table answers `--help` through `node <installed>/<bin>` with exit 0 and
// its table description on stdout, with no proxy variable in the environment and, behind a `registerHooks({ resolve })`
// recorder of check 3g's form, no Redis client package resolved. The hook judges package names and not file names:
// it refuses a bare specifier whose package (`redis`, `ioredis`, `@redis/client`, any name matching /redis/i) is a
// Redis client, and a resolved URL whose package, the first one or two path segments after the last `/node_modules/`,
// is one, so effect's own `persistence/Redis.js` (its service abstraction, no client) inside `effect` is accepted. Module loading is static (the bin imports `Program.ts`,
// which imports every command, and `cli-imports` refuses a non-literal specifier), so `--help` covers every module the
// commands load; a command that later adds a literal dynamic `import()` must extend this check with a start-up probe.
//
// The tarball holds exactly one `package.json`: Node reads the nearest manifest for `type` and package self-reference,
// so a copy under `lib/` (what a JSON import makes `tsc` emit) would stand between every file there and the real one,
// and carry the protocols the packed manifest has resolved. No string of any packed manifest begins `workspace:` or
// `catalog:`. The bin's runs are skipped, with the reason printed, below the Node floor the installed manifest's
// `engines.node` states, and on win32, where a link is not run directly; the redis hook's own self-check is skipped with them, since
// `registerHooks` is Node's from 22.15 and the libraries' probes above do not use it, so they run on the workspace's 22.12.0 floor.
// ---------------------------------------------------------------------------

/** The hook every `--help` run is started under: it fails on a Redis client package, naming it on stderr first. */
const REDIS_HOOK = `import { registerHooks } from "node:module";
const refuse = (what) => {
  process.stderr.write("qadi-probe: redis resolved: " + what + "\\n");
  throw new Error("qadi-probe: redis resolved: " + what);
};
const isRedis = (name) => /redis/i.test(name);
const packageOf = (path) => path.split("/").slice(0, path.startsWith("@") ? 2 : 1).join("/");
registerHooks({
  resolve(specifier, context, next) {
    // A bare specifier names its package outright, and is judged before it resolves, since a \`redis\` that is not installed throws inside \`next\`.
    if (!/^([.\\/#]|[a-z]+:)/i.test(specifier) && isRedis(packageOf(specifier))) refuse(specifier);
    const resolved = next(specifier, context);
    // A pnpm store directory names its peers (\`...@4.2.0_redis@6.2.1/node_modules/@effect/...\`), so only the package inside the last node_modules counts.
    const parts = resolved.url.split("/node_modules/");
    if (parts.length > 1 && isRedis(packageOf(parts.at(-1)))) refuse(specifier + " -> " + resolved.url);
    return resolved;
  },
});
`;

/** The proxy variables a run must not see: a command that answers `--help` needs no network, so none is set. */
const PROXY_VARIABLES = /^(all|http|https|no)_proxy$/i;
const offlineEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !PROXY_VARIABLES.test(key)));

/** `>=major.minor.patch` read as `[major, minor, patch]`, or `undefined` for any other range. */
const nodeFloorOf = (range) => {
  const match = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(range ?? "");
  return match === null ? undefined : match.slice(1).map(Number);
};
const atLeast = (version, floor) => {
  for (let i = 0; i < 3; i += 1) if (version[i] !== floor[i]) return version[i] > floor[i];
  return true;
};

/** Every `package.json` file under `root`, as paths relative to it. */
const manifestsUnder = (root, relative = "") =>
  readdirSync(join(root, relative), { withFileTypes: true }).flatMap((entry) => {
    const next = relative === "" ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) return manifestsUnder(root, next);
    return entry.name === "package.json" ? [next] : [];
  });

/** Every string of a parsed JSON value that begins with a workspace-time protocol. */
const protocolStrings = (value) =>
  typeof value === "string"
    ? /^(workspace:|catalog:)/.test(value) ? [value] : []
    : value !== null && typeof value === "object"
      ? Object.values(value).flatMap(protocolStrings)
      : [];

/** The `src` and `href` values of an HTML text, in order of appearance. */
const ASSET_ATTRIBUTE = /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const assetRefsOf = (html) => [...html.matchAll(ASSET_ATTRIBUTE)].map((match) => match[1] ?? match[2]);

/**
 * Why `ref`, written in the page at the root of `root`, is not a file inside `root`: another origin, a path that leaves it,
 * or a file the tarball does not hold. `undefined` when it is a file inside.
 */
const assetProblem = (root, ref) => {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(ref)) return "names another origin";
  const resolved = resolve(root, ref.split(/[?#]/)[0]);
  if (resolved !== root && !resolved.startsWith(root + sep)) return "names a path outside island-dist";
  if (!existsSync(resolved) || !statSync(resolved).isFile()) return "names a file that is not in the tarball";
  return undefined;
};

const BIN_PLANTS = [
  ["a nested manifest holding a workspace protocol", { name: "x", dependencies: { a: "workspace:^" } }, 1],
  ["a nested manifest holding a catalog protocol", { name: "x", devDependencies: { a: "catalog:" } }, 1],
  ["a resolved manifest", { name: "x", dependencies: { a: "^1.2.3" } }, 0],
];
for (const [label, manifest, expected] of BIN_PLANTS) {
  if (protocolStrings(manifest).length !== expected) fail(`[bin-self-check] planted ${label} was not judged as planted`);
}

// The asset check's own reading, each answer proven on a planted page before the real one is read. `index.html` is the file
// every real tarball holds, so it stands for "a file inside".
{
  const plantRoot = join(SANDBOX, "asset-plant");
  mkdirSync(plantRoot, { recursive: true });
  writeFileSync(join(plantRoot, "index.html"), "<!doctype html>\n");
  const plants = [
    ["a script on another origin", 'src="https://cdn.example.test/x.js"', "names another origin"],
    ["a protocol-relative script", "src='//cdn.example.test/x.js'", "names another origin"],
    ["a data URL", 'href="data:text/javascript,1"', "names another origin"],
    ["a path above the root", 'src="../lib/bin/qadi.js"', "names a path outside island-dist"],
    ["an absolute path", 'src="/assets/x.js"', "names a path outside island-dist"],
    ["a file the tarball lacks", 'src="./assets/missing.js"', "names a file that is not in the tarball"],
    ["a file inside, with a query", 'src="./index.html?v=1"', undefined],
  ];
  for (const [label, attribute, expected] of plants) {
    const refs = assetRefsOf(`<script ${attribute}></script>`);
    const found = refs.length === 1 ? assetProblem(plantRoot, refs[0]) : "read no reference";
    if (found !== expected) fail(`[asset-self-check] planted ${label} was judged ${JSON.stringify(found)}, wanted ${JSON.stringify(expected)}`);
  }
}

const binOnlyInstalled = installed.filter(({ source }) => isBinOnly(source));
const overviewText = readFileSync(join(ROOT, "spec", "overview.md"), "utf8");

/**
 * Why a bin-only package's runs are skipped, or `undefined` when they are made: the Node below the `engines.node` floor its packed
 * manifest states, and win32, where a link is not run directly. The redis hook is `registerHooks`, in Node since 22.15, so it
 * runs only where a bin does, the CLI's floor being above that.
 */
const binSkipReason = (name, packed) => {
  if (process.platform === "win32") return "a link is not run directly on win32";
  const floor = nodeFloorOf(packed.engines?.node);
  if (floor !== undefined && !atLeast(process.versions.node.split(".").map(Number), floor)) {
    return `Node ${process.versions.node} is below the ${packed.engines.node} floor of ${name}`;
  }
  return undefined;
};
const packedManifestOf = (target) => JSON.parse(readFileSync(join(target, "package.json"), "utf8"));

const hookFile = join(SANDBOX, "probe-no-redis.mjs");
if (binOnlyInstalled.some(({ name, target }) => binSkipReason(name, packedManifestOf(target)) === undefined)) {
  writeFileSync(hookFile, REDIS_HOOK);
  // The hook must refuse a Redis client package before it may be trusted to pass the commands, and must accept effect's own `./Redis.js`.
  const plantPackage = (name, files) => {
    mkdirSync(join(SANDBOX, "node_modules", name), { recursive: true });
    writeFileSync(join(SANDBOX, "node_modules", name, "package.json"), JSON.stringify({ name, type: "module", exports: "./index.js" }));
    for (const [file, text] of Object.entries(files)) writeFileSync(join(SANDBOX, "node_modules", name, file), text);
  };
  plantPackage("redis", { "index.js": "export {};\n" });
  plantPackage("@redis/client", { "index.js": "export {};\n" });
  plantPackage("plant-effect", { "index.js": 'import "./Redis.js";\n', "Redis.js": "export {};\n" });
  // A store directory that names a redis peer, as pnpm's do, holding a package of another name: only the last package counts.
  plantPackage("x_redis@1/node_modules/plant-scope", { "index.js": "export {};\n" });
  for (const [label, text, refused] of [
    ["an import of redis", 'import "redis";\n', true],
    ["an import of a package that is not installed", 'import "ioredis";\n', true],
    ["a relative import of a file inside an installed redis package", 'import "./node_modules/redis/index.js";\n', true],
    ["a relative Redis.js inside a package of another name (accepted)", 'import "plant-effect";\n', false],
    ["an import of a scoped redis client", 'import "@redis/client";\n', true],
    ["a package of another name under a store directory that names redis (accepted)", 'import "./node_modules/x_redis@1/node_modules/plant-scope/index.js";\n', false],
  ]) {
    writeFileSync(join(SANDBOX, "plant-entry.mjs"), text);
    const planted = spawnSync("node", ["--import", hookFile, "plant-entry.mjs"], { cwd: SANDBOX, encoding: "utf8", timeout: CHILD_TIMEOUT_MS });
    const judged = planted.status !== 0 && String(planted.stderr).includes("qadi-probe: redis resolved");
    if (judged !== refused) {
      fail(`[bin-self-check] the redis hook ${refused ? "did not refuse" : "refused"} a planted ${label} (exit ${planted.status}, stderr ${String(planted.stderr).slice(0, 200)})`);
    }
  }
  writeFileSync(join(SANDBOX, "plant-entry.mjs"), "export {};\n");
  const control = spawnSync("node", ["--import", hookFile, "plant-entry.mjs"], { cwd: SANDBOX, encoding: "utf8", timeout: CHILD_TIMEOUT_MS });
  if (control.status !== 0) fail(`[bin-self-check] the redis hook refused a module that imports nothing (exit ${control.status}, stderr ${String(control.stderr).slice(0, 200)})`);
}

if (binOnlyInstalled.length > 0 && !binOnlyInstalled.some(({ name, target }) => binSkipReason(name, packedManifestOf(target)) === undefined)) {
  console.log("redis hook self-check: skipped, no packed bin is run on this Node (reasons below)");
}

for (const { name, target } of binOnlyInstalled) {
  const packed = packedManifestOf(target);
  const bins = Object.entries(typeof packed.bin === "string" ? { [binNamesOf(packed)[0]]: packed.bin } : (packed.bin ?? {}));
  if (bins.length === 0) fail(`${name}: the packed manifest declares no bin`);

  // The tarball: one manifest, and no workspace protocol in any packed manifest.
  const manifests = manifestsUnder(target);
  if (manifests.length !== 1 || manifests[0] !== "package.json") {
    fail(`${name}: the tarball holds ${manifests.length} package.json file(s) (${manifests.join(", ")}), wanted the root one alone: Node reads the nearest one for \`type\` and self-reference`);
  }
  for (const file of manifests) {
    for (const found of protocolStrings(JSON.parse(readFileSync(join(target, file), "utf8")))) {
      fail(`${name}: ${file} holds "${found}", a workspace protocol no registry can resolve`);
    }
  }

  // The served page: `island-dist/index.html` and every file it names are packed, and it names nothing else.
  if ((packed.files ?? []).includes("island-dist")) {
    const islandRoot = join(target, "island-dist");
    const indexFile = join(islandRoot, "index.html");
    if (!existsSync(indexFile)) fail(`${name}: the tarball holds no island-dist/index.html, the page \`qadi devtools\` serves`);
    else {
      const refs = assetRefsOf(readFileSync(indexFile, "utf8"));
      if (refs.length === 0) fail(`${name}: island-dist/index.html names no script, so it serves no dock`);
      for (const ref of refs) {
        const problem = assetProblem(islandRoot, ref);
        if (problem !== undefined) fail(`${name}: island-dist/index.html ${problem}: ${ref}`);
      }
      console.log(`island: island-dist/index.html of ${name} is packed with the ${refs.length} file(s) it names, none outside island-dist or on another origin`);
    }
  }

  // The commands the document claims.
  const rows = commandsTableOf(overviewText, name);
  if (rows === undefined || rows.length === 0) {
    fail(`${name}: spec/overview.md has no Commands table under "### \`${name}\`" for check 3l to run`);
    continue;
  }

  const floor = nodeFloorOf(packed.engines?.node);
  if (floor === undefined) fail(`${name}: engines.node is ${JSON.stringify(packed.engines?.node)}, wanted a \`>=major.minor.patch\` floor check 3l can read`);
  const skip = binSkipReason(name, packed);

  for (const [binName, binPath] of bins) {
    const file = join(target, binPath);
    if (!existsSync(file)) {
      fail(`${name}: bin ${binName} is ${binPath}, which is not in the tarball`);
      continue;
    }
    const first = readFileSync(file, "utf8").split("\n", 1)[0];
    if (first !== "#!/usr/bin/env node") fail(`${name}: bin ${binName} starts ${JSON.stringify(first)}, wanted "#!/usr/bin/env node"`);
    if (skip !== undefined) {
      console.log(`bin ${binName}: runs skipped, ${skip}`);
      continue;
    }

    // A link with mode 755, as an installer makes one, runs.
    chmodSync(file, 0o755);
    const linkDir = join(SANDBOX, "bin-link");
    mkdirSync(linkDir, { recursive: true });
    const link = join(linkDir, binName);
    rmSync(link, { force: true });
    symlinkSync(file, link);
    const linked = spawnSync(link, ["--help"], { cwd: linkDir, encoding: "utf8", env: offlineEnv(), timeout: CHILD_TIMEOUT_MS });
    if (linked.status !== 0) fail(`${name}: the 755 link to ${binName} exited ${linked.status} on --help: ${String(linked.stderr).slice(0, 300)}`);

    // Every command of the table, from the packed file, offline and with no `redis` resolved.
    const squash = (text) => String(text).replace(/\s+/g, " ");
    for (const { path, description } of rows) {
      const words = path.split(" ");
      if (words[0] !== binName) continue;
      const ran = spawnSync("node", ["--import", hookFile, file, ...words.slice(1), "--help"], {
        cwd: linkDir,
        encoding: "utf8",
        env: offlineEnv(),
        timeout: CHILD_TIMEOUT_MS,
      });
      if (String(ran.stderr).includes("qadi-probe: redis resolved")) fail(`${name}: \`${path} --help\` resolved a redis specifier: ${String(ran.stderr).split("\n").find((line) => line.includes("qadi-probe"))}`);
      else if (ran.status !== 0) fail(`${name}: \`${path} --help\` exited ${ran.status}: ${String(ran.stderr).slice(0, 300)}`);
      else if (!squash(ran.stdout).includes(squash(description))) fail(`${name}: \`${path} --help\` did not print its table description "${description}"`);
    }
  }
  if (skip === undefined) {
    console.log(`bin: ${bins.map(([binName]) => binName).join(", ")} of ${name} runs through a 755 link, and ${rows.length} command(s) answer --help offline with their table descriptions and no redis resolved`);
  }
}

// ---------------------------------------------------------------------------
// Check 4 — a TypeScript consumer type-checks against the shipped .d.ts and
// then authorizes correctly.
//
// The fixture asserts the security-relevant thing rather than that it loads:
// a permission the subject holds allows, one it does not holds denies, and the
// Promise facade agrees with the Effect path. `check` resolving `false` on a
// denial rather than rejecting is INV-QD-006 seen from a consumer's position.
// ---------------------------------------------------------------------------

const FIXTURE = `import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import {
  type ActedOutcome,
  actedOutcomeFromEvents,
  addDropped,
  type AnswerOf,
  type ArgsOf,
  type AskedOf,
  AttributeResolver,
  AttributeResolverNone,
  attributeResolverPort,
  causeMessage,
  currentSubjectLayer,
  CustomPredicateNone,
  type DeclaredPoliciesShape,
  DeclaredPolicies,
  declaredPolicies,
  Decided,
  DecisionCache,
  decisionCacheLayer,
  type DecisionCacheShape,
  decisionHistoryPort,
  DecisionHistoryUnknown,
  decisionIdOf,
  DecisionOutcome,
  DecisionRecord,
  type DecisionRecordOutcome,
  decodeDecisionStream,
  decodeStoredRecordString,
  denyWhen,
  describeKeyRefusal,
  diffTraces,
  type DroppedRecords,
  effectiveEffect,
  encodeStoredRecordString,
  ERASED_TEXT,
  type ErrorOf,
  evaluate,
  EVALUATE_SPAN_NAME,
  EvaluationIdLive,
  EvaluationServicesNone,
  fromRoles,
  GapCount,
  type GateBinding,
  type GateHandle,
  type GateInstance,
  type GateKind,
  gateKeyOf,
  GatePolicy,
  type GateRegistry,
  type GateRegistryOptions,
  type GateWriter,
  gateWriterFor,
  gte,
  hasActed,
  hasAttribute,
  hasPermission,
  hasRelationship,
  hasRole,
  hasSignature,
  isHeld,
  KeyRefusal,
  type LeafOutcome,
  type LeafRequests,
  makeDecisionLog,
  makeGateRegistry,
  makeSubjectId,
  MissingResourceId,
  NO_DROPS,
  NO_REDACTION,
  permission,
  permitWhen,
  policyHashOf,
  PORT_FIXTURES,
  PORT_NAMES,
  PortReply,
  type PortDescription,
  type PortFixtureData,
  PORTS,
  type PortSpanName,
  type PortSpanOf,
  type ReadSite,
  type Redaction,
  redactPortRow,
  redactRecord,
  redaction,
  RelationshipResolverNever,
  ResourceRedaction,
  role,
  rules,
  type ServiceOf,
  type ShapeOf,
  SignatureHistoryNone,
  scriptedPort,
  signatureHistoryPort,
  type SignatureOutcome,
  signatureOutcomeFromSignatures,
  type SpanOf,
  StoredRecord,
  type SubjectAttributesRedaction,
  tabulatePorts,
  thrownMessage,
  toPredicate,
  type UndeterminedChanged,
  WIRE_VERSION,
  WIRE_VERSIONS,
  Withheld,
  type WithheldKept,
} from "@qadi/core";
import { SubjectState, sandboxSeamOf } from "@qadi/effect-ui";
import { makeQadi } from "@qadi/promise";
import { qadiTestLayer } from "@qadi/testing";
import {
  dehydrateDecisions,
  type DehydratedDecisions,
  hydrateDecisions,
  makeQadiAtoms,
  type ProvidedDevtoolsFeed,
  QadiProvider,
  useProvidedDevtoolsFeed,
} from "@qadi/react";
import {
  AffectedSubject,
  announcesStop,
  applyFaults,
  type CalibrationRefusal,
  CallsView,
  callsOf,
  type CardTone,
  type ChangeKind,
  type ChangedQuestion,
  ConnectionView,
  type Coverage,
  coverageText,
  CATALOGUE_TEXT_BOUND,
  CatalogueWire,
  type CatalogueWireRead,
  CausedBy,
  causedBy,
  COMMAND_INDEX_BOUND,
  type CommandIndex,
  type CliText,
  cliText,
  DEFAULT_QUESTIONS_INTERVAL_MILLIS,
  decodeCatalogue,
  decodeDiagnostics,
  decodeStoredPins,
  Deployment,
  type Diagnostics,
  type DiagnosticsOptions,
  type DiagnosticsReadOptions,
  DEVTOOLS_CAPABILITIES,
  type DevtoolsCapability,
  DiagnosticsWire,
  DisconnectCause,
  describeDrops,
  DiffBase,
  DiffLimit,
  type DiffQuestion,
  type DiffVerdict,
  displayOfGateState,
  displayOfNodeStatus,
  displayOfVerdict,
  type DisplayState,
  DockExplanation,
  type DockModel,
  type DockModelInputs,
  type DockModelOptions,
  type DockSession,
  type DockText,
  dockText,
  type DropLedger,
  DropTotal,
  dropTotal,
  dropsBetween,
  emptyTimeline,
  encodeStoredPins,
  entryKey,
  erasedInputOf,
  erasedText,
  EvaluateAllOutcome,
  type EvaluationRow,
  ExportedTest,
  ExportSource,
  exportTest,
  exportTestText,
  explanationAlert,
  explanationFix,
  type ExplanationText,
  explanationText,
  explanationTopOf,
  type ExplorerSession,
  type ExternalStore,
  FAILURE_IS_NOT_A_DENIAL,
  faultApplies,
  type FaultSet,
  type FaultsSession,
  faultsText,
  type FaultsText,
  fetchDiagnostics,
  type FetchDiagnosticsOptions,
  fetchGrant,
  GateDecisionLink,
  gateDecisionLink,
  type GateGroup,
  gateLinkReason,
  Grant,
  type Grants,
  grantsOf,
  GatesView,
  grantPath,
  type HeldChoice,
  heldIndex,
  type HeldChoiceStore,
  heldValue,
  Hold,
  HydrationDropsView,
  type HydrationView,
  InjectedFault,
  impactReplay,
  impactReplayPlan,
  type ImpactReplayReport,
  ImpactReplayState,
  type ImpactReplayText,
  impactReplayText,
  ingest,
  inspect,
  isChanged,
  isLocatable,
  isPicking,
  LensSnapshot,
  type LensSession,
  listHolds,
  type LogLine,
  locatableIds,
  logLine,
  makeDiagnosticsFeed,
  makeDiagnosticsRead,
  makeDockModel,
  makeExternalStore,
  makeGatesFeed,
  makeTimelineFeed,
  MAX_INTERVAL_MILLIS,
  MIN_INTERVAL_MILLIS,
  type ModelBounds,
  NeverAsked,
  neverAsked,
  noStops,
  type NotRetainedReason,
  pickedOf,
  type Pin,
  PinBadge,
  PinOrigin,
  PinPolicy,
  PinStorageRead,
  PinStorageRefusal,
  PinUnresolvedReason,
  PIN_TEXT_BOUND,
  PinWire,
  pinsText,
  PolicyComparison,
  PolicyDiff,
  policyDiff,
  policyDiffPlan,
  PolicyDiffState,
  policyDiffText,
  policyLabel,
  PortCallOutcome,
  type PortCallLog,
  type PortCardRow,
  PortFault,
  type QuestionRow,
  type QuestionsSnapshot,
  QuestionsView,
  RawRecordJson,
  rawRecordJson,
  readOutcome,
  type ReadableStore,
  RecordCalls,
  recordStop,
  redecidedGates,
  RemedyReport,
  RemedyResult,
  RemedyRun,
  remedyRunOf,
  type RemoteDiagnostics,
  ReplayResult,
  ReplaySeed,
  replaySeed,
  roleSummary,
  runPins,
  sandboxLayer,
  SandboxOrigin,
  sandboxText,
  type Sandbox,
  type SandboxLane,
  type SandboxText,
  sequenceOf,
  SequenceMessage,
  type ServicesView,
  simulate,
  SlowNeedsAnAnswer,
  type SourceConnection,
  sourceFromRecords,
  sourceFromStream,
  SourceState,
  type StopLedger,
  stoppedKey,
  StoppedFeed,
  StoreBound,
  type StreamSourceOptions,
  type StructuralChange,
  type TimedTrace,
  TimelineDiff,
  timelineDiff,
  type TimelineDiffText,
  timelineDiffText,
  type TimelineFeedOptions,
  type TraceCall,
  traceText,
  type TraceText,
  TraceView,
  traceView,
  UnreplayableReason,
  unwiredHydration,
  verdictOf,
  type VerifiedRemedy,
  WhyNot,
  whyNot,
  WhyNotBlocker,
  type WhyNotBranch,
  type WhyNotSession,
  WhyNotState,
  type WhyNotText,
  whyNotText,
  accessMatrix,
  CANDIDATE_BOUND,
  type CandidateSet,
  CandidateSubject,
  candidatesOf,
  DirectoryState,
  FieldCell,
  fieldsBySubjects,
  type FieldsBySubjects,
  MATRIX_CELL_BOUND,
  MatrixCell,
  type MatrixEntry,
  type MatrixOptions,
  matrixPlan,
  type MatrixPlan,
  type MatrixQuestion,
  type MatrixResult,
  type MatrixSession,
  MatrixState,
  matrixText,
  type MatrixText,
  type MeasuredSource,
  type MeasuredUnder,
  type StaleReason,
  staleReasonsOf,
  type SubjectDirectory,
  subjectsByActions,
  type SubjectsByActions,
  wayIn,
  whoCan,
  WhoCan,
  type WhoCanAnswer,
  WhoCanLimit,
  type WhoCanOptions,
  type WhoCanPlan,
  whoCanPlan,
  type WhoCanQuestion,
  type WhoCanResult,
  whoCanRun,
  type WhoCanRunOptions,
  type WhoCanSession,
  WhoCanState,
  whoCanText,
  type WhoCanText,
  whyNotOf,
  WiringRead,
  withheldSentence,
} from "@qadi/devtools";
import { devtoolsServer } from "@qadi/devtools/server";
import type { DevtoolsDeployment, DevtoolsServer, DevtoolsServerOptions } from "@qadi/devtools/server";
import type {
  DevtoolsHandle,
  DevtoolsLoad,
  DockPlacement,
  mountDevtools,
  MountDevtoolsOptions,
  ShellOptions,
  ThemeChoice,
  ToggleKey,
} from "@qadi/devtools-ui";
import { compileSql } from "@qadi/predicate-sql";
import { compilePrismaWhere } from "@qadi/predicate-prisma";
import {
  AuditDecisionSinkLive,
  AuditPortReply,
  AuditTrailPortTest,
  InterruptedStaging,
  UnwrittenStaging,
  WrittenStaging,
} from "@qadi/audit";
import {
  DEFAULT_REAUTH_INTERVAL,
  type DevtoolsCorsOptions,
  DevtoolsPermissionShared,
  devtoolsCors,
  devtoolsRoutes,
  type DiagnosticsRouteOptions,
  diagnosticsRoute,
  PermissionRegistryLive,
  remediesRoute,
  type RemediesRouteOptions,
  RequiredPermission,
  RequirePermission,
  guardApi,
  requiresPermission,
  subjectExtractorBearer,
  whoCanRoute,
  type WhoCanRouteOptions,
  whyNotRoute,
  type WhyNotRouteOptions,
} from "@qadi/http";

const read = permission("document", "read");
const write = permission("document", "write");
const editor = role({ name: "editor", permissions: [read] });
const alice = fromRoles({ id: "alice", roles: [editor] });

const services = Layer.mergeAll(
  AttributeResolverNone,
  CustomPredicateNone,
  DecisionHistoryUnknown,
  EvaluationIdLive,
  RelationshipResolverNever,
  SignatureHistoryNone,
);

const decide = (policy: Parameters<typeof evaluate>[0]) =>
  Effect.runPromise(
    evaluate(policy).pipe(
      Effect.provide(currentSubjectLayer(alice)),
      Effect.provide(services),
    ),
  );

const expect = (label: string, actual: unknown, wanted: unknown) => {
  if (actual !== wanted) {
    throw new Error(\`consumer: \${label} was \${String(actual)}, wanted \${String(wanted)}\`);
  }
};

// A value the run needs to read next, or the failure that names what was missing.
const required = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(\`consumer: \${what} was missing\`);
  return value;
};

// The Effect path: a held permission allows, an unheld one denies.
expect("effect allow", (await decide(hasPermission(read)))._tag, "Allow");
expect("effect deny", (await decide(hasPermission(write)))._tag, "Deny");

// The Promise facade agrees, and a denial resolves rather than rejecting.
const qadi = makeQadi(services);
expect("promise allow", await qadi.check(alice, hasPermission(read)), true);
expect("promise deny", await qadi.check(alice, hasPermission(write)), false);
await qadi.dispose();

// The other public packages are imported and referenced, so a broken
// declaration file in any of them is a compile error here.
expect("testing layer", typeof qadiTestLayer, "function");
expect("react provider", typeof QadiProvider, "function");
expect("effect-ui subject state not yet known", Schema.is(SubjectState)(undefined), true);
expect("effect-ui sandbox seam is absent outside development", sandboxSeamOf(makeGateRegistry()), undefined);

// hydrateDecisions takes the atom set or any value with its hydrate capability, and refuses one without. The payload
// crosses as the JSON text a page embeds, so both hydrations read the decoded payload, not the in-memory object.
const hydrationAtoms = makeQadiAtoms(EvaluationServicesNone);
const hydrationSent = dehydrateDecisions([
  { policy: hasPermission(read), decision: await decide(hasPermission(read)) },
  { policy: hasPermission(write), decision: await decide(hasPermission(write)) },
]);
const hydrationPayload: DehydratedDecisions = JSON.parse(JSON.stringify(hydrationSent));
const seededByAtoms = [...hydrateDecisions(hydrationAtoms, hydrationPayload, alice)];
const seededByCapability = [...hydrateDecisions({ hydrate: hydrationAtoms.hydrate }, hydrationPayload, alice)];
expect("hydration payload carries entries", hydrationPayload.entries.length > 0, true);
expect("hydration seeds every entry through the atom set", seededByAtoms.length, hydrationPayload.entries.length);
expect("hydration seeds every entry through the capability alone", seededByCapability.length, hydrationPayload.entries.length);
expect("hydration seeds the same atoms either way", seededByAtoms.every(([atom], at) => atom === seededByCapability[at]?.[0]), true);
const refusedHydrationTarget = () =>
  // @ts-expect-error a value without hydrate is not a hydrate target
  hydrateDecisions({}, hydrationPayload, alice);
// The two new public names answer in the packed artifact.
expect("thrown message of an Error", thrownMessage(new Error("boom")), "boom");
expect("thrown message of a value that cannot be described", thrownMessage({ toString: () => { throw new Error("no"); } }), "a value that could not be described");
expect("cause message of a failure that renders", causeMessage(Cause.fail("plain")), Cause.pretty(Cause.fail("plain")));
expect("cause message of a defect that cannot be rendered", causeMessage(Cause.die({ get message(): string { throw new Error("no"); }, toString: () => { throw new Error("no"); } })), "a value that could not be described");
// The fixture judgements answer in the packed artifact.
const anyLeaf = hasSignature("approved", { scope: "Any" });
const resourceLeaf = hasSignature("approved", { scope: "Resource" });
if (anyLeaf._tag !== "HasSignature" || resourceLeaf._tag !== "HasSignature") {
  throw new Error("consumer: hasSignature built another node");
}
const noResource = { subject: alice, resource: undefined };
const heldOf = (outcome: LeafOutcome): boolean => isHeld(outcome);
const answered = {
  onSuccess: (outcome: SignatureOutcome) => heldOf(outcome),
  onFailure: (failure: { readonly _tag: string }) => failure._tag,
};
expect(
  "signature outcome of a matching Any row is held",
  Result.match(
    signatureOutcomeFromSignatures(
      [{ subjectId: "alice", meaning: "approved" }],
      anyLeaf,
      noResource,
    ),
    answered,
  ),
  true,
);
expect(
  "signature outcome of a Resource leaf at a site with no resource",
  Result.match(signatureOutcomeFromSignatures([], resourceLeaf, noResource), answered),
  "MissingResourceId",
);
const actedAny = hasActed("approved", { scope: "Any" });
const actedResource = hasActed("approved", { scope: "Resource" });
if (actedAny._tag !== "HasActed" || actedResource._tag !== "HasActed") {
  throw new Error("consumer: hasActed built another node");
}
const actedOf = {
  onSuccess: (outcome: ActedOutcome) => outcome,
  onFailure: (failure: { readonly _tag: string }) => failure._tag,
};
expect(
  "acted outcome of an Any leaf over an event on another resource",
  Result.match(
    actedOutcomeFromEvents(
      [{ subjectId: "alice", event: "approved", resourceId: "doc-9" }],
      actedAny,
      { subject: alice, resource: { id: "doc-1" } },
    ),
    actedOf,
  ),
  "Held",
);
expect(
  "acted outcome of a Resource leaf at a site with no resource",
  Result.match(actedOutcomeFromEvents([], actedResource, noResource), actedOf),
  "MissingResourceId",
);
// Each fixture judgement's ask takes the members the judgement reads guarded, so a value holding those members alone,
// read off a built leaf, is asked with as the judgement asks with its guarded read.
const membersSite: ReadSite = { subject: alice, resource: { id: "doc-1" } };
expect(
  "the acted ask of the leaf's members alone asks about their event",
  decisionHistoryPort.asks.HasActed({ event: actedAny.event, scope: actedAny.scope }, membersSite)[0].event,
  "approved",
);
expect(
  "the signature ask of the leaf's members alone asks about their meaning",
  signatureHistoryPort.asks.HasSignature(
    { meaning: resourceLeaf.meaning, signerRole: resourceLeaf.signerRole, scope: resourceLeaf.scope },
    membersSite,
  )[0].meaning,
  "approved",
);
// \`MissingResourceId.relation\` is optional: this compiles only when \`undefined\` is one of
// its values, the error a leaf whose name is not a string fails with.
const absentRelation: Extract<MissingResourceId["relation"], undefined> = undefined;
expect("a MissingResourceId's relation may be absent", absentRelation, undefined);
// The key may be left out, not only hold \`undefined\`: an error built with no \`relation\`
// compiles only while the key is optional, and holds no such key.
const bare: MissingResourceId = new MissingResourceId({});
expect("a MissingResourceId built without a relation holds no relation key", Object.hasOwn(bare, "relation"), false);

// @qadi/devtools ships TWO entry points, and check 3's import probe only
// reaches package roots — so the second one is exercised here or nowhere.
const decided = await decide(hasPermission(read));
const stored = new StoredRecord({
  environment: "Server",
  record: new DecisionRecord({
    evaluationId: decided.evaluationId,
    at: 0,
    subjectId: decided.subjectId,
    policy: hasPermission(read),
    outcome: new Decided({ decision: decided }),
  }),
});
const timeline = ingest(emptyTimeline(), stored);
const [only] = timeline.entries;
expect("devtools timeline", timeline.entries.length, 1);
expect("devtools verdict", only === undefined ? "missing" : verdictOf(only), "Allow");
expect("a verdict is displayed as itself", displayOfVerdict("Deny"), "Deny");

// A denial reads as one: \`whyNot\` answers from the recorded trace alone and runs nothing, so a packed consumer reads a
// denial's branches and a decision that allowed reads as no denial.
const deniedDecision = await decide(hasPermission(write));
const deniedStored = new StoredRecord({
  environment: "Server",
  record: new DecisionRecord({
    evaluationId: deniedDecision.evaluationId,
    at: 1,
    subjectId: deniedDecision.subjectId,
    policy: hasPermission(write),
    outcome: new Decided({ decision: deniedDecision }),
  }),
});
const [deniedEntry] = ingest(emptyTimeline(), deniedStored).entries;
if (deniedEntry === undefined || only === undefined) throw new Error("consumer: the timeline holds no entry to read");
const deniedReading: WhyNot = whyNot(deniedEntry);
expect("a denied decision reads as a denial", deniedReading._tag, "Denied");
expect("a reading is told from the others by its tag", WhyNot.$is("Denied")(deniedReading) && WhyNot.$is("NotADenial")(whyNot(only)), true);
expect("an allowed decision reads as no denial", whyNot(only)._tag, "NotADenial");
if (deniedReading._tag !== "Denied") throw new Error("consumer: a denied decision did not read as a denial");
const closest: WhyNotBranch = required(deniedReading.branches[0], "a branch of the denial");
expect("a denial's closest branch is ranked first", closest.rank, 1);
expect("a denial's summary is worded", whyNotText.summary(deniedReading).length > 0, true);
expect("a branch line leads with its rank", whyNotText.branchLine(closest).startsWith("1."), true);
const wording: WhyNotText = whyNotText;
const undeterminedRow: WhyNotBlocker = WhyNotBlocker.DenyRowUndetermined({ path: "rules[0]", label: "a deny row" });
expect("a deny row that could not be established is worded as a warning", wording.blocker(undeterminedRow).startsWith("!"), true);
expect("a blocker is told from the others by its tag", WhyNotBlocker.$is("DenyRowUndetermined")(undeterminedRow), true);
const calibrationRefusal: CalibrationRefusal = { simulated: "Allow", recorded: "Deny", unseeded: ["clearance"] };
const notCalibrated: EvaluateAllOutcome = EvaluateAllOutcome.NotCalibrated({ refusal: calibrationRefusal });
const evaluatedAll: EvaluateAllOutcome = EvaluateAllOutcome.Evaluated({ whyNot: deniedReading });
expect("a run that was not calibrated carries its refusal, worded", EvaluateAllOutcome.$is("NotCalibrated")(notCalibrated) && wording.calibrationRefusal(calibrationRefusal).fix.startsWith("Fix:"), true);
expect("a run that evaluated carries the reading", EvaluateAllOutcome.$is("Evaluated")(evaluatedAll), true);
const remedySuffices: RemedyResult = RemedyResult.VerifiedAllow();
const verifiedRemedy: VerifiedRemedy = { kind: "single", branchRank: undefined, label: "grant document:write", edits: [], result: remedySuffices };
const remedyReport: RemedyReport = RemedyReport.Verified({ remedies: [verifiedRemedy], skipped: [] });
expect("a verified remedy is worded", wording.remedyResult(remedySuffices).length > 0, true);
expect("a report lists the remedies it verified", RemedyReport.$is("Verified")(remedyReport) && remedyReport.remedies.length === 1, true);

// A stored pin list is read back by the packed codec (DVPOL-01); the other pin names follow in their own block below.
expect("a stored pin list round-trips through the packed codec", decodeStoredPins(encodeStoredPins([]))._tag, "Stored");

// The CLI's shared readings (DVCLI-01, DVCLI-03, DVMCP-03), each called once through the packed root: a timeline row's cells are read
// once, the terminal's words are one record, a deployment is told by its tag, and the catalogue file's codec refuses text past its
// bound before any parse, refuses what is not JSON and reads a well-formed catalogue, with nothing of the text in a refusal.
const logged: LogLine = logLine(only);
expect("a timeline row keeps its entry's key and the dock's word for its verdict", logged.key === entryKey(only) && logged.verdictLabel === dockText.verdicts[logged.verdict], true);
const terminalWords: CliText = cliText;
expect("the terminal words a blank cell as one dash", terminalWords.blankCell, "-");
expect("a deployment is told from the others by its tag", Deployment.$is("Development")(Deployment.Development()) && !Deployment.$is("Production")(Deployment.Development()), true);
const tooLong: CatalogueWireRead = decodeCatalogue("x".repeat(CATALOGUE_TEXT_BOUND + 1));
expect("catalogue text past its bound is refused before any parse", tooLong._tag === "Refused" && tooLong.stage === "TooLong", true);
const notCatalogue: CatalogueWireRead = decodeCatalogue("not json");
expect("catalogue text that is not JSON is refused by its stage alone", notCatalogue._tag === "Refused" && notCatalogue.stage === "NotJson", true);
const catalogueRead: CatalogueWireRead = decodeCatalogue('{"version":1,"policies":{},"roles":[]}');
expect("a well-formed catalogue is read", catalogueRead._tag === "Decoded" && catalogueRead.catalogue.roles?.length === 0, true);
expect("the catalogue text bound is one million characters", CATALOGUE_TEXT_BOUND, 1_000_000);

// A recorded decision is replayed (DVPOL-04): the seed reproduces the allow, the plan counts the decisions of the base
// revision, an identical draft changes none of them, and every refusal, result and state is told apart by its tag.
if (only._tag !== "TimelineDecision") throw new Error("consumer: the timeline entry is not a decision");
const seed: ReplaySeed = await Effect.runPromise(replaySeed(only));
expect("a recorded allow is seeded and reproduces", seed._tag, "Calibrated");
expect("a seed is told from a refusal by its tag", ReplaySeed.$is("Calibrated")(seed) && !ReplaySeed.$is("Unreplayable")(seed), true);
const refusal: UnreplayableReason = UnreplayableReason.UnrecordedLeaf({ count: 2 });
expect("a refusal names its reason", UnreplayableReason.$is("UnrecordedLeaf")(refusal) && refusal.count === 2, true);
const replayPlan = impactReplayPlan({ policy: hasPermission(read) }, timeline.entries);
expect("a plan counts the base revision's decisions and reaches no port", replayPlan.records === 1 && !replayPlan.causesIO, true);
const replayReport: ImpactReplayReport = await Effect.runPromise(impactReplay(hasPermission(read), replayPlan));
expect("an identical draft changes no recorded decision", replayReport.calibrated === 1 && replayReport.same === 1 && replayReport.changed === 0, true);
expect("a replay result is told from the others by its tag", ReplayResult.$is("Same")(ReplayResult.Same({ evaluationId: "e1" })), true);
const replayWords: ImpactReplayText = impactReplayText;
expect("a replay's summary is worded", replayWords.summary({ changed: replayReport.changed, same: replayReport.same, calibrated: replayReport.calibrated }).length > 0, true);
const replayPlanned = ImpactReplayState.Planned({ plan: replayPlan, scope: { drops: DropTotal.Exact({ count: 0 }), retained: 1 } });
expect("a replay state is told from the others by its tag", ImpactReplayState.$is("Planned")(replayPlanned) && !ImpactReplayState.$is("Done")(replayPlanned), true);

// A pin is a question kept with the verdict it is expected to answer (DVPOL-01): it round-trips through the packed
// codec, its badge and storage states are told apart by their tags, and every refusal is a state, never a throw.
const pinnedPolicy = hasPermission(read);
const pinnedInput = { subject: { id: "alice", permissions: ["document:read" as const] } };
const pinnedOne: Pin = { id: 1, label: "alice reads", policy: PinPolicy.Inline({ policy: pinnedPolicy }), input: pinnedInput, expectation: "Allow", origin: PinOrigin.Decision({ evaluationId: decided.evaluationId }) };
const pinnedBare: Pin = { id: 2, label: "alice asks", policy: PinPolicy.Inline({ policy: pinnedPolicy }), input: pinnedInput, origin: PinOrigin.Simulator() };
const pinsBack = decodeStoredPins(encodeStoredPins([pinnedOne, pinnedBare]));
expect("a stored pin list reads back both pins", PinStorageRead.$is("Stored")(pinsBack) ? pinsBack.pins.length : -1, 2);
expect("a pin is the shape its wire schema decodes", Schema.is(PinWire)(pinnedOne), true);
expect("a pin names a policy by its tag", PinPolicy.$is("Inline")(pinnedOne.policy) && !PinPolicy.$is("Named")(pinnedOne.policy), true);
expect("a pin names where it was made by its tag", PinOrigin.$is("Decision")(pinnedOne.origin) && PinOrigin.$is("Simulator")(pinnedBare.origin), true);
const noPinLeft = decodeStoredPins("not json");
expect("a stored text that is not JSON is a state, never a throw", PinStorageRead.$is("Unreadable")(noPinLeft) && PinStorageRefusal.$is("NotJson")(noPinLeft.reason), true);
expect("a store that holds nothing reads as empty", decodeStoredPins(null)._tag, "Empty");
const pinNotRun: PinBadge = PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "gone" }) });
expect("a pin that was not run says why, by its tag", PinBadge.$is("Unresolved")(pinNotRun) && PinUnresolvedReason.$is("UnknownName")(pinNotRun.reason), true);
expect("a pin that failed is not told as a denial", PinBadge.$is("Failed")(PinBadge.Failed({ error: "MissingResource" })) && !PinBadge.$is("Denied")(PinBadge.Failed({ error: "MissingResource" })), true);
expect("a pin's state is worded", pinsText.stateTag(pinNotRun), "UNRESOLVED");
expect("a refused pin command is announced", pinsText.announce.full(200).length > 0, true);

// The phase's headless runs and joins (DVMCP-01, DVMCP-02, DVJOIN-01), each called once through the packed root: a pins
// file runs with no dock, a named pin resolving only through the catalogue it is handed; a policy is simulated in the
// sealed environment; a recorded denial's remedies are planned, counted and verified over fixtures; a record is joined to
// the Command whose trace it carries, or told why none is named; and the catalogue's wire schema reads a catalogue.
const askedRead = { ...pinnedInput, action: "read" };
const inlineAsked: Pin = { id: 3, label: "alice reads", policy: PinPolicy.Inline({ policy: pinnedPolicy }), input: askedRead, expectation: "Allow", origin: PinOrigin.Simulator() };
const namedAsked: Pin = { id: 4, label: "alice reads by name", policy: PinPolicy.Named({ name: "reads", pinnedAt: "h1" }), input: askedRead, expectation: "Allow", origin: PinOrigin.Simulator() };
const pinsRun = await Effect.runPromise(runPins([inlineAsked, namedAsked], { reads: pinnedPolicy }));
expect("a pins run resolves a named pin through the catalogue it is handed", pinsRun.tally.passed === 2 && pinsRun.tally.unresolved === 0, true);
const pinsRunBare = await Effect.runPromise(runPins([inlineAsked, namedAsked]));
expect("a pins run with no catalogue leaves a named pin unresolved", pinsRunBare.tally.passed === 1 && pinsRunBare.tally.unresolved === 1, true);
expect("the pins text bound is one million characters", PIN_TEXT_BOUND, 1_000_000);
const simulated = await Effect.runPromise(simulate(pinnedPolicy, askedRead));
expect("a simulated policy is decided in the sealed environment", simulated._tag === "Decided" && simulated.decision._tag === "Allow", true);
const remedyRun: RemedyRun = remedyRunOf(deniedEntry, deniedReading);
if (!RemedyRun.$is("Planned")(remedyRun)) throw new Error("consumer: a recorded denial's remedies were not planned");
expect("a remedy run says how many evaluations it makes before it runs", remedyRun.runs > 0, true);
const verifiedRun: RemedyReport = await Effect.runPromise(remedyRun.verify);
expect("a planned remedy run verifies the denial's remedies", RemedyReport.$is("Verified")(verifiedRun) && verifiedRun.remedies.length > 0, true);
const commands: CommandIndex = { coversFrom: 10, byTrace: new Map([["trace-save", { name: "SaveDraft", path: "/drafts", seq: 1 }]]) };
const joined: CausedBy = causedBy({ at: 20, traceId: "trace-save" }, commands);
expect("a record is joined to the Command whose trace it carries", CausedBy.$is("Command")(joined) && joined.name === "SaveDraft", true);
expect("a record with no trace id is untraced, not a miss of the index", causedBy({ at: 20 }, commands)._tag, "Untraced");
expect("an unindexed trace the index covers names no Command recorded", causedBy({ at: 20, traceId: "trace-other" }, commands)._tag, "NoCommandRecorded");
expect("a record older than the index is not read as uncaused", causedBy({ at: 5, traceId: "trace-other" }, commands)._tag, "NotRecording");
expect("the model holds the newest five hundred Commands", COMMAND_INDEX_BOUND, 500);
expect("the catalogue's wire schema reads a catalogue", Schema.is(CatalogueWire)({ version: 1, policies: {}, roles: [] }), true);

// A decision or a pin is written out as a test (DVPOL-02): the text reproduces the recorded outcome, a source that cannot
// be written says why, and the words around the block are the packed package's own.
const exportedDecision = await Effect.runPromise(exportTest(ExportSource.Decision({ entry: only })));
expect("an exported decision reproduces its recorded outcome", ExportedTest.$is("Exported")(exportedDecision) && exportedDecision.reproduces, true);
const exportedPin = await Effect.runPromise(exportTest(ExportSource.Pin({ pin: pinnedOne })));
expect("an exported pin carries its text", ExportedTest.$is("Exported")(exportedPin) && exportedPin.text.length > 0, true);
const exportedPins = await Effect.runPromise(exportTest(ExportSource.Pins({ pins: [pinnedOne, pinnedBare] })));
expect("a pin list leaves out the pin with no expectation", ExportedTest.$is("Exported")(exportedPins) && exportedPins.left.noExpectation === 1, true);
const exportRefused = await Effect.runPromise(exportTest(ExportSource.Pin({ pin: pinnedOne }), { catalog: { module: "./catalog.ts", exportName: "not an identifier" } }));
expect("a catalog name that is no identifier is refused by its tag", ExportedTest.$is("NotExportable")(exportRefused) && exportRefused.reason === "CatalogNameNotIdentifier", true);
expect("a refusal is worded", ExportedTest.$is("NotExportable")(exportRefused) ? exportTestText.notExportable("Pin", exportRefused.reason).length > 0 : false, true);
expect("an export's lead is worded", exportTestText.lead("Pins").length > 0, true);

// A draft is diffed against the loaded policy on the questions the dock knows (DVPOL-03): a draft that no longer grants
// what the loaded one did narrows access, the row names the subject it reaches, and the limits say what was not asked.
const diffQuestion: DiffQuestion = { from: "Pin", subjectId: "alice", input: pinnedInput };
const diffPlan = policyDiffPlan([diffQuestion]);
expect("a diff plan counts two evaluations a question", diffPlan.candidates === 1 && diffPlan.evaluations === 2, true);
const policyDiffed = await Effect.runPromise(policyDiff(pinnedPolicy, hasPermission(write), [diffQuestion]));
if (!PolicyDiff.$is("Diffed")(policyDiffed)) throw new Error("consumer: two different policies did not diff");
expect("a draft that no longer grants a permission narrows access", policyDiffed.narrowings.length === 1 && policyDiffed.widenings.length === 0, true);
const narrowedRow = required(policyDiffed.narrowings[0], "the narrowing row");
const reached = required(narrowedRow.affected[0], "the subject the row reaches");
expect("a row names the subject it reaches", AffectedSubject.$is("Known")(reached) && !AffectedSubject.$is("Synthesised")(reached), true);
const structural: ReadonlyArray<StructuralChange> = policyDiffed.structural;
expect("a diff of two different leaves lists the one node that changed", structural.length, 1);
expect("a diff says what it did not ask", policyDiffed.limits.some(DiffLimit.$is("ClockFixed")) && policyDiffText.limit(DiffLimit.ClockFixed()).length > 0, true);
expect("a row's subjects are worded", policyDiffText.affected(narrowedRow.affected).length > 0, true);
expect("a diff plan is worded", policyDiffText.plan(diffPlan).length > 0, true);
expect("two equal policies are no diff", (await Effect.runPromise(policyDiff(pinnedPolicy, pinnedPolicy, [diffQuestion])))._tag, "Identical");
const diffBase: DiffBase = DiffBase.Draft({ name: undefined, hash: undefined, how: "Pasted" });
expect("a diff state is told from the others by its tag", PolicyDiffState.$is("Identical")(PolicyDiffState.Identical({ base: diffBase })) && !PolicyDiffState.$is("Done")(PolicyDiffState.Identical({ base: diffBase })), true);
expect("a diff base is told from the other by its tag and worded", DiffBase.$is("Draft")(diffBase) && policyDiffText.base(diffBase).length > 0, true);

// Coverage says what no decision asked (DVPOL-05): with no decision counted nothing is listed, and a catalogue with no role says so.
const nothingCounted: Coverage = { _tag: "NoDecision", source: "Recorded", lost: DropTotal.Exact({ count: 0 }) };
expect("a window with no decision lists nothing never asked", NeverAsked.$is("NoDecision")(neverAsked(nothingCounted, [editor])), true);
expect("a catalogue with no role has nothing to compare", NeverAsked.$is("NoDeclaredRoles")(neverAsked(nothingCounted, [])), true);
expect("coverage is worded when no decision was counted", coverageText.noDecision.length > 0 && coverageText.times(2).length > 0, true);

// The feeds are the headless interface (ADR-QD-099's closed map still reaches them from the root). A feed only
// forks its read, and \`Reading\` is also what a feed that read nothing says, so the entry is asserted too:
// the fiber is let run for fixed turns (no clock), the way the devtools suite's \`settleTurns\` does.
const fed = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed();
      feed.configure({ source: sourceFromRecords([stored]) });
      for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
      return {
        status: feed.status.getSnapshot()._tag,
        entries: feed.timeline.getSnapshot().entries.length,
        drops: describeDrops(feed.drops.getSnapshot()),
      };
    }),
  ),
);
expect("devtools feed", fed.status, "Reading");
expect("devtools feed entries", fed.entries, 1);
expect("a feed over a source that lost nothing says so", fed.drops, "no records lost");

// A ledger with a gap of unknown size reads as unknown and as at least, never as nothing lost: the words and the
// total are the probes, and the ledger's type is what the packed declaration names.
const unsizedGap: DropLedger = {
  serverQueue: GapCount.Exact({ count: 0 }),
  disconnectGap: GapCount.Unknown(),
  clientRing: GapCount.Exact({ count: 0 }),
  backgrounded: GapCount.Exact({ count: 0 }),
};
const unsizedWords = describeDrops(unsizedGap);
expect("an unsized gap reads as unknown", unsizedWords.includes("unknown"), true);
expect("an unsized gap is never read as nothing lost", unsizedWords.includes("no records lost"), false);
expect("an unsized gap's total is at least, not exact", DropTotal.$is("AtLeast")(dropTotal(unsizedGap)), true);

// A store's bound is one of three kinds, and the packed declaration names the model's row type: a ring states its
// capacity beside what it holds, a mirror only what it holds.
const timelineBound: ModelBounds["timeline"] = StoreBound.Ring({ capacity: 10, occupancy: 3 });
const rolesBound: ModelBounds["roles"] = StoreBound.Mirror({ occupancy: 2 });
expect("a ring states its capacity", StoreBound.$is("Ring")(timelineBound) ? timelineBound.capacity : 0, 10);
expect("a mirror states no capacity", StoreBound.$is("Ring")(rolesBound), false);

// The dock model is public (ADR-QD-241): a consumer builds it in a scope, hands it a source through \`configure\` and
// reads three of its stores with nothing rendered, and drives the lens it owns through the public session. The
// annotations name every member's type from the packed declaration, so a member whose type the root stopped
// exporting is a compile error here and not a private path in a consumer's editor.
type RolesAreAHeldChoiceStore = DockModel["roles"] extends HeldChoiceStore<infer _Role> ? true : false;
const rolesAreAHeldChoiceStore: RolesAreAHeldChoiceStore = true;
const modelOptions: DockModelOptions = {};
const modelInputs: DockModelInputs = {};
const modelRead = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel(modelOptions);
      model.configure({ ...modelInputs, source: sourceFromRecords([stored]), grants: grantsOf(() => Grant.Granted()) });
      for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
      const dock: DockSession = model.dock;
      const explorer: ExplorerSession = model.explorer;
      const lens: LensSession = model.lens;
      const whyNotSession: WhyNotSession = model.whyNot;
      const whyNotState: WhyNotState = whyNotSession.getSnapshot();
      const questions: ReadableStore<QuestionsSnapshot> = model.questions;
      const services: ReadableStore<ServicesView> = model.services;
      const hydration: ReadableStore<HydrationView> = model.hydration;
      const rows: ReadonlyArray<QuestionRow> = [];
      const groups: ReadonlyArray<GateGroup> = questions.getSnapshot().groups;
      const bound = model.bounds.getSnapshot().timeline;
      lens.toggle();
      const picking = isPicking(lens.getSnapshot());
      lens.choose("g1");
      return {
        entries: model.timeline.getSnapshot().entries.length,
        exact: DropTotal.$is("Exact")(dropTotal(model.drops.getSnapshot())),
        ring: StoreBound.$is("Ring")(bound) ? bound.occupancy : -1,
        picking,
        picked: pickedOf(lens.getSnapshot()),
        idle: LensSnapshot.$is("Idle")(lens.getSnapshot()),
        gatesAbsent: GatesView.$is("Absent")(questions.getSnapshot().gates),
        questionsAbsent: QuestionsView.$is("Absent")(questions.getSnapshot().questions),
        members: [dock, explorer, services, hydration].length + rows.length + groups.length,
        granted: Grant.$is("Granted")(model.grants.getSnapshot().remedies),
        noDenial: WhyNotState.$is("NoDenial")(whyNotState),
      };
    }),
  ),
);
expect("a packed model holds the record its source read", modelRead.entries, 1);
expect("a packed model's drops are exact when nothing was lost", modelRead.exact, true);
expect("a packed model's timeline is a ring holding the record", modelRead.ring, 1);
expect("a packed model's lens is picking after a toggle", modelRead.picking, true);
expect("a pick leaves picking holding the guard", modelRead.picked, "g1");
expect("a pick leaves the lens idle", modelRead.idle, true);
expect("a packed model with no registry says its gates are absent", modelRead.gatesAbsent, true);
expect("a packed model with no thunk says its questions are absent", modelRead.questionsAbsent, true);
expect("a packed model's members are nameable", modelRead.members, 4);
expect("a packed model holds the remedies grant it was configured with", modelRead.granted, true);
expect("a packed model with nothing selected has no denial to explain", modelRead.noDenial, true);
expect("a packed model's roles are a held-choice store", rolesAreAHeldChoiceStore, true);

// The matrix is public (ADR-QD-248): a consumer asks core's decisions of the declared roles, the no-role subject and a
// typed subject through the packed \`accessMatrix\`, reads the plan before it runs, the cells it holds, both projections,
// the sentences and what a result says it was measured under, and holds the model's \`matrix\` member by its public type.
const matrixGrants: Grants = grantsOf(() => Grant.NotGranted());
const matrixCandidates: CandidateSet = candidatesOf({ catalogue: { roles: [editor] }, typed: [alice] });
const matrixResource = { id: "doc-1" };
const matrixQuestion: MatrixQuestion = {
  policy: hasPermission(read),
  candidates: matrixCandidates.candidates,
  actions: ["read"],
  resources: [matrixResource],
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
};
const matrixOptions: MatrixOptions = { catalogue: { roles: [editor] }, grants: matrixGrants };
const matrixPlanned: MatrixPlan = matrixPlan(matrixQuestion);
const matrixResult: MatrixResult = await Effect.runPromise(accessMatrix(matrixQuestion, matrixOptions));
const matrixEntries: ReadonlyArray<MatrixEntry> = matrixResult.entries;
const matrixByActions: SubjectsByActions = subjectsByActions(matrixResult, matrixResource);
const matrixFields: FieldsBySubjects = fieldsBySubjects(matrixResult, "read", matrixResource);
const matrixMeasured: MeasuredUnder<MatrixQuestion> = matrixResult.measured;
const matrixSource: MeasuredSource = matrixMeasured.source;
const matrixStale: ReadonlyArray<StaleReason> = staleReasonsOf(matrixMeasured, matrixMeasured);
const matrixWords: MatrixText = matrixText;
const matrixRead = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const matrix: MatrixSession = model.matrix;
      const directory: SubjectDirectory = { list: () => Effect.succeed([]) };
      model.configure({ catalogue: { policies: { canRead: hasPermission(read) }, roles: [editor] }, subjects: directory });
      return { idle: MatrixState.$is("Idle")(matrix.getSnapshot().state), planned: matrix.getSnapshot().plan?._tag };
    }),
  ),
);
// Port faults (ADR-QD-248): the dock arms one fault per port, a source refuses the one it cannot apply, and the model's own store holds them.
const packedFaults: FaultSet = HashMap.set(HashMap.empty(), "AttributeResolver", PortFault.Fail());
const faultsOnFixtures = applyFaults("Fixtures", packedFaults);
const slowOnLive = applyFaults("Live", HashMap.set(HashMap.empty(), "AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) })));
const faultWords: FaultsText = faultsText;
const injected = new InjectedFault({ port: "AttributeResolver", fault: PortFault.Fail() });
const faultsRead = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const store: FaultsSession = model.faults;
      store.arm("AttributeResolver", PortFault.Kill());
      const armed = HashMap.size(store.getSnapshot());
      store.reset();
      return { armed, left: HashMap.size(store.getSnapshot()) };
    }),
  ),
);
expect("a packed fault set that applies comes back unchanged", Result.isSuccess(faultsOnFixtures) && faultsOnFixtures.success === packedFaults, true);
expect("a packed Slow under Live is refused and names the port", Result.isFailure(slowOnLive) && slowOnLive.failure instanceof SlowNeedsAnAnswer ? slowOnLive.failure.port : "", "AttributeResolver");
expect("a packed fault table refuses Slow only under Live", [faultApplies.Slow.Live, faultApplies.Slow.Snapshot, faultApplies.Fail.Live].join(), "false,true,true");
expect("a packed fault says its sentence in faultsText's words", faultWords.phrases(packedFaults), "AttributeResolver fails");
expect("a packed injected fault names its port", injected.port, "AttributeResolver");
expect("a packed model arms a fault and a reset empties the store", [faultsRead.armed, faultsRead.left].join(), "1,0");
// The sandbox (ADR-QD-248): a consumer decides a guard from fixtures in the packed \`sandboxLayer\`, reads what it decided from the model's
// \`sandboxLane\` with the origin each row carries, holds a question with a latch, and says the banner in sandboxText's words.
const packedSandbox: Sandbox = {
  subject: CandidateSubject.Role({ role: editor }),
  asYourself: false,
  source: { _tag: "Fixtures" },
  faults: packedFaults,
  holds: HashMap.set(HashMap.empty(), "unheld:key", Hold.Pending()),
  activatedAt: 0,
};
const sandboxWords: SandboxText = sandboxText;
expect("a packed hold list reads the registry's order, then a hold no guard has registered", [listHolds(packedSandbox.holds, ["other:key", "unheld:key"]).join(), listHolds(packedSandbox.holds, []).join()].join(), "unheld:key,unheld:key");
const sandboxRead = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const lane: SandboxLane = model.sandboxLane;
      const decision = yield* evaluate(hasRole("editor"), { action: "read" }).pipe(
        Effect.provide(sandboxLayer(packedSandbox, { lane, latches: new Map() })),
      );
      const [row] = lane.getSnapshot();
      return { decided: decision._tag, rows: lane.getSnapshot().length, origin: row?.origin instanceof SandboxOrigin ? row.origin.operator : "" };
    }),
  ),
);
expect("a packed sandbox decides as a role on fixtures", sandboxRead.decided, "Allow");
expect("a packed sandbox keeps its decision in the model's lane under its origin", [sandboxRead.rows, sandboxRead.origin].join(), "1,this page");
expect(
  "a packed sandbox says its banner in sandboxText's words",
  \`\${sandboxWords.banner(packedSandbox, undefined).lead}\${sandboxWords.banner(packedSandbox, undefined).detail}\`,
  "This page is decided by devtools — as any subject holding role editor, on fixtures · AttributeResolver fails · 1 hold",
);
expect("a packed matrix plan is ready for a question that names each part", matrixPlanned._tag, "Ready");
expect("a packed matrix is bounded at the cell and the candidate bound", [MATRIX_CELL_BOUND, CANDIDATE_BOUND].join(), "2000,200");
expect("a packed matrix names the declared role, no role and the typed subject", matrixCandidates.candidates.map((candidate) => candidate._tag).join(), "Role,NoRole,Typed");
expect("a packed matrix holds core's three decisions", matrixEntries.map((entry) => entry.cell._tag).join(), "Allow,Deny,Allow");
expect("a packed matrix cell is an allow by its own guard", MatrixCell.$is("Allow")(matrixEntries[0]?.cell), true);
expect("a packed matrix is completed when no cell failed", matrixResult.completed, true);
expect("a packed matrix says its sentence in matrixText's words", matrixWords.summary(matrixResult), "3 cells: 2 allowed, 1 denied.");
expect("a packed matrix projection holds a row for each candidate", matrixByActions.rows.length, 3);
expect("a packed field projection holds a row for each candidate", matrixFields.rows.length, 3);
expect("a packed matrix result states the source it was measured under", matrixSource._tag, "Fixtures");
expect("a packed matrix result is not stale against itself", matrixStale.length, 0);
expect("a packed directory is not loaded until it is asked for", DirectoryState.$is("NotLoaded")(DirectoryState.NotLoaded()), true);
expect("a packed field cell is its own tag", FieldCell.$is("Visible")(FieldCell.Visible()), true);
expect("a packed candidate is its own tag", CandidateSubject.$is("NoRole")(CandidateSubject.NoRole()), true);
expect("a packed model's matrix starts idle", matrixRead.idle, true);
expect("a packed model's matrix asks nothing until an action and a resource are written", matrixRead.planned, "NotReady");

// Who can is public (ADR-QD-248): a consumer asks core's decisions of the same candidates under the who-can grant through the
// packed \`whoCan\`, reads the plan before it runs, the three lists it holds, the limits it always carries and the way in and
// the closest branch it read, says the sentences in whoCanText's words, and holds the model's \`whoCan\` member by its type.
const whoCanGrants: Grants = grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted()));
const whoCanQuestion: WhoCanQuestion = {
  policy: hasPermission(read),
  action: "read",
  resource: matrixResource,
  candidates: matrixCandidates.candidates,
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
};
const whoCanRunOptions: WhoCanOptions = { catalogue: { roles: [editor] }, grants: whoCanGrants, omitted: 0 };
const whoCanPlanned: WhoCanPlan = whoCanPlan(whoCanQuestion);
const whoCanAnswer: WhoCanAnswer = await Effect.runPromise(whoCan(whoCanQuestion, whoCanRunOptions));
// The run a host with no dock makes: the same rows, with no record of what it was measured under.
const whoCanBareOptions: WhoCanRunOptions = { omitted: 0 };
const whoCanRan: WhoCanResult = await Effect.runPromise(whoCanRun(whoCanQuestion, whoCanBareOptions));
const whoCanWords: WhoCanText = whoCanText;
const whoCanAllowed = whoCanAnswer.allowed[0];
const whoCanDenied = whoCanAnswer.denied[0];
const whoCanWayIn = whoCanAllowed === undefined ? [] : wayIn(inspect(hasPermission(read), whoCanAllowed.decision.trace));
const whoCanWhyNot = whoCanDenied === undefined ? undefined : whyNotOf(hasPermission(read), whoCanDenied.decision.trace);
const whoCanRead = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const session: WhoCanSession = model.whoCan;
      model.configure({ catalogue: { policies: { canRead: hasPermission(read) }, roles: [editor] }, grants: whoCanGrants });
      return { idle: WhoCanState.$is("Idle")(session.getSnapshot().state), offered: session.getSnapshot().offered };
    }),
  ),
);
expect("a packed who-can plan is ready for the candidates it names", whoCanPlanned._tag, "Ready");
expect("a packed who-can answer holds core's three decisions as two lists", whoCanAnswer.allowed.length + "," + whoCanAnswer.denied.length, "2,1");
expect("a packed who-can answer is completed when no row failed", whoCanAnswer.completed, true);
expect("a packed who-can run answers the same lists with no measured record", whoCanRan.allowed.length + "," + whoCanRan.denied.length + "," + ("measured" in whoCanRan), "2,1,false");
expect("a packed who-can answer always carries the candidates-only limit", WhoCanLimit.$is("CandidatesOnly")(whoCanAnswer.limits[0]), true);
expect("a packed who-can row is an allow by its own guard", WhoCan.$is("Allowed")(whoCanAllowed), true);
expect("a packed who-can way in reaches the deciding node", whoCanWayIn.length > 0, true);
expect("a packed who-can denial reads as a denial in why-not's words", whoCanWhyNot?._tag, "Denied");
expect("a packed who-can says its heading in whoCanText's words", whoCanWords.allowedHeading(whoCanAnswer, false), "Allowed among 3 candidates (2)");
expect("a packed who-can says its sentence in whoCanText's words", whoCanWords.summary(whoCanAnswer), "2 of 3 candidates allowed, 1 denied.");
expect("a packed model's who-can asks nothing until it is run", whoCanRead.idle, true);
expect("a packed model's who-can is offered under the who-can grant", whoCanRead.offered, true);

// Both readers of a decision stream bound their live half by \`capacity\` and never the prelude, and refuse a
// capacity that is not a positive integer at the call. Five live frames follow a \`synced\`; a capacity of two
// keeps the newest two. The hook counts these calls, so the probe cannot be deleted into silence.
const frameData = (decision: Awaited<ReturnType<typeof decide>>, at: number) =>
  Result.match(
    encodeStoredRecordString(
      new StoredRecord({
        environment: "Server",
        record: new DecisionRecord({
          evaluationId: decision.evaluationId,
          at,
          subjectId: decision.subjectId,
          policy: hasPermission(read),
          outcome: new Decided({ decision }),
        }),
      }),
    ),
    {
      onFailure: () => {
        throw new Error("consumer: a stored record did not encode");
      },
      onSuccess: (data) => data,
    },
  );
// Each frame is its own evaluation: a record whose id differs from its decision's is refused on decode.
const liveDecisions = await Promise.all([1, 2, 3, 4, 5].map(() => decide(hasPermission(read))));
const streamFrames = [
  { event: "synced" as const, data: '{"backlog":0}' },
  ...liveDecisions.map((decision, at) => ({ event: "message" as const, data: frameData(decision, at) })),
];
const decodeRecord = (data: string) => Effect.succeed(Result.getSuccess(decodeStoredRecordString(data)));
const refusalOf = (call: () => unknown): string => {
  try {
    call();
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const decodedLive = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const read = yield* decodeDecisionStream(Stream.fromIterable(streamFrames), { capacity: 2, decodeRecord });
      return Array.from(yield* Stream.runCollect(read.live)).map((record) => record.record.evaluationId);
    }),
  ),
);
expect(
  "decodeDecisionStream keeps the newest capacity live frames",
  decodedLive.join(),
  liveDecisions.slice(3).map((decision) => decision.evaluationId).join(),
);
expect(
  "decodeDecisionStream refuses a capacity of zero",
  refusalOf(() => decodeDecisionStream(Stream.empty, { capacity: 0, decodeRecord })).includes(
    "capacity must be a positive integer",
  ),
  true,
);

// A scripted client that answers every request with the frames as one SSE body that stays open, and counts the
// requests it was asked for, so nothing here is timed and nothing reaches a network.
// An absolute URL, because a client resolves the request url before it executes.
const STREAM_URL = "http://localhost/__decisions";
let requested = 0;
const scriptedClient = Layer.succeed(
  HttpClient.HttpClient,
  HttpClient.make((request) =>
    Effect.sync(() => {
      requested += 1;
      const text = streamFrames.map((frame) => Sse.encoder.write({ _tag: "Event", ...frame, id: undefined })).join("");
      const body = new ReadableStream<Uint8Array>({
        start: (controller) => controller.enqueue(new TextEncoder().encode(text)),
      });
      return HttpClientResponse.fromWeb(request, new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } }));
    }),
  ),
);
const sourcedLive = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const read = yield* sourceFromStream({ url: STREAM_URL, httpClient: scriptedClient, capacity: 2 }).read;
      const live = yield* Stream.runCollect(Stream.take(read.live, 2));
      return Array.from(live).map((record) => record.record.evaluationId);
    }),
  ),
);
expect(
  "sourceFromStream keeps the newest capacity live frames",
  sourcedLive.join(),
  liveDecisions.slice(3).map((decision) => decision.evaluationId).join(),
);
const requestedBefore = requested;
const sourceRefusal = refusalOf(() =>
  sourceFromStream({ url: STREAM_URL, httpClient: scriptedClient, capacity: 0 }),
);
expect(
  "sourceFromStream refuses a capacity of zero",
  sourceRefusal.includes("sourceFromStream: capacity must be a positive integer"),
  true,
);
expect("sourceFromStream refuses before it requests anything", requested, requestedBefore);

// A feed takes its inputs only through \`configure\`: each alias is \`true\` only when the packed constructor
// has the parameters named, so a constructor that takes another makes the \`true\` below a compile error. The
// timeline feed takes exactly its options, fixed at construction, and the other two feeds take nothing.
type TimelineFeedTakesOnlyOptions = [Parameters<typeof makeTimelineFeed>] extends [[options?: TimelineFeedOptions]]
  ? [[options?: TimelineFeedOptions]] extends [Parameters<typeof makeTimelineFeed>]
    ? true
    : false
  : false;
type DiagnosticsFeedIsBare = [Parameters<typeof makeDiagnosticsFeed>] extends [[]] ? true : false;
type GatesFeedIsBare = [Parameters<typeof makeGatesFeed>] extends [[]] ? true : false;
const timelineFeedTakesOnlyOptions: TimelineFeedTakesOnlyOptions = true;
const diagnosticsFeedTakesNothing: DiagnosticsFeedIsBare = true;
const gatesFeedTakesNothing: GatesFeedIsBare = true;
expect(
  "the diagnostics and gates feeds take no parameter, and the timeline feed takes only its options",
  timelineFeedTakesOnlyOptions && diagnosticsFeedTakesNothing && gatesFeedTakesNothing,
  true,
);
const frameOptions: TimelineFeedOptions = { nextFrame: Effect.void };
expect("the timeline feed's options name a frame effect", frameOptions.nextFrame === undefined, false);

// A feed built over a registry says what the registry holds, which is not what a feed over none says.
// \`makeGatesFeed\` reads synchronously, so no turn is needed; the registry is core's own, which needs no DOM, and
// a guard is written into it through \`gateWriterFor\`. The wrapper only counts the feed's subscriptions: closing
// the scope must release the one it took.
const gateStore: GateRegistry = makeGateRegistry();
const gateStoreWriter = gateWriterFor(gateStore);
if (gateStoreWriter === undefined) throw new Error("a registry core built has no writer");
const gate: GateInstance = {
  id: "gate-1",
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: hasPermission(read) }),
  resource: undefined,
  state: "Allowed",
  decisionId: undefined,
  element: undefined,
};
gateStoreWriter.register(gate);
const gateListeners = new Set<() => void>();
const gateRegistry: GateRegistry = {
  instances: gateStore.instances,
  subscribe: (listener) => {
    gateListeners.add(listener);
    const release = gateStore.subscribe(listener);
    return () => {
      gateListeners.delete(listener);
      release();
    };
  },
};

// The model's reading vocabulary is public so the dock island paints from it and never from a private path
// (ADR-QD-242). Each name is called or read, and each type annotates a value, so a name the packed root stopped
// exporting, or one whose declaration the packed package cannot resolve, fails here.
const outcomeRead = readOutcome(hasPermission(read), new Decided({ decision: decided }), undefined);
expect("an allowed outcome in hand reads as allowed", outcomeRead._tag, "Allowed");
expect("a policy has a label", policyLabel(hasPermission(read)).length > 0, true);
const gateShown: DisplayState = displayOfGateState("Failed");
expect("a failed guard is shown as an error, never a denial", gateShown, "Error");
expect("a guard state this build does not know is shown as itself", displayOfGateState("Brand new"), "Unrecognised");
const nodeShown: DisplayState = displayOfNodeStatus("NeverResolved");
expect("a node never resolved is not a denial", nodeShown, "NotReached");
expect("a guard with no element is not locatable", isLocatable(gate), false);
expect("a guard with no element is not listed", locatableIds([gate]).length, 0);
expect("a failure is not a denial", FAILURE_IS_NOT_A_DENIAL.includes("not a denial"), true);
expect("a withheld record says what its redaction kept", withheldSentence("Allow").includes("Allow"), true);
expect("a record that lost nothing a replay seeds from says nothing", erasedInputOf(undefined), undefined);
const held: HeldChoice<string> = { _tag: "Listed", value: "editor", index: 2 };
expect("a listed held choice has its index", heldIndex(held), 2);
expect("a listed held choice has its value", heldValue(held), "editor");
expect("an empty held choice has no index", heldIndex({ _tag: "Empty" }), undefined);
expect("an empty held choice has no value", heldValue({ _tag: "Empty" }), undefined);
const summary = roleSummary(editor);
expect("a role's own grants are counted", summary.ownCount, 1);
const [firstGrant] = summary.grants;
expect("a role's own grant reads as own", firstGrant === undefined ? "missing" : grantPath(firstGrant), "own");
expect("an edit that made no difference is not a change", isChanged({ _tag: "Compared", differences: [], flipped: undefined }), false);
const stopped: StopLedger<string> = recordStop(noStops, "stopped");
expect("a new stop is announced", announcesStop(noStops, "stopped"), true);
expect("a recorded stop is not announced again", announcesStop(stopped, "stopped"), false);
expect("a stop keeps its key once recorded", stoppedKey(stopped, "stopped"), stoppedKey(noStops, "stopped"));
const hydrationDrops: HydrationDropsView = HydrationDropsView.None({ text: "no drops" });
expect("a hydration block with no drops says so", HydrationDropsView.$is("None")(hydrationDrops), true);
const callsView: CallsView = CallsView.Hidden();
expect("a port card with no calls says nothing", CallsView.$is("Hidden")(callsView), true);
const noSourceView: ConnectionView = ConnectionView.NoSource();
expect("a model with no source says so", noSourceView._tag, "NoSource");
const noSourceCard: ExplanationText = explanationText(DockExplanation.NoSource()) ?? { title: "", body: "" };
expect("an explanation with no source has a title", noSourceCard.title, "No decision source is connected.");
const stoppedTimeline: StoppedFeed = StoppedFeed.Timeline();
const stoppedExplanation: DockExplanation = DockExplanation.Stopped({ feed: stoppedTimeline, reason: "" });
expect("a stopped timeline names its restart", explanationFix(stoppedExplanation), "press Restart timeline.");
expect("a refusal is announced as one sentence", explanationAlert(DockExplanation.Refused({ status: 403 })), "The decision stream refused this viewer (403).");
const cardTone: CardTone = "Plain";
const cardRow: PortCardRow = { port: "CurrentSubject", defaulted: undefined, state: "wired", activity: "none", consequence: "none", tone: cardTone, calls: callsView };
expect("a port card is in words", cardRow.tone, "Plain");
const unwired: ReadableStore<HydrationView> = unwiredHydration;
expect("a panel rendered alone holds one value", unwired.getSnapshot() === unwired.getSnapshot(), true);
expect("the empty stop ledger is frozen", Object.isFrozen(noStops), true);
expect("the store of a panel rendered alone is frozen", Object.isFrozen(unwiredHydration), true);
const external: ExternalStore<number> = makeExternalStore(1);
external.set(2);
expect("an external store holds what it was set to", external.getSnapshot(), 2);

// The island's root names its one mount and the types around it, each written against here so a broken declaration is a compile error.
const islandPlacement: DockPlacement = "right";
const islandTheme: ThemeChoice = "dark";
const islandKey: ToggleKey = { code: "KeyQ", alt: true, shift: true };
const islandShell: ShellOptions = { placement: islandPlacement, theme: islandTheme, toggleKey: islandKey };
const islandOptions: MountDevtoolsOptions = { shell: islandShell };
// The sixteenth option, ADR-QD-247's test export: a dropped or renamed \`testExport\` is a compile error here.
const islandExport: MountDevtoolsOptions = { shell: islandShell, testExport: { catalog: { module: "./catalog.ts", exportName: "newsroomCatalog" } } };
// The seventeenth option, ADR-QD-248's subject directory: a dropped or renamed \`subjects\` is a compile error here.
const islandSubjects: MountDevtoolsOptions = { shell: islandShell, subjects: { list: () => Effect.succeed([]) } };
// The eighteenth option, ADR-QD-249's upstream labels: a dropped or renamed \`upstreams\` is a compile error here.
const islandUpstreams: MountDevtoolsOptions = { shell: islandShell, upstreams: ["https://a.example.test"] };
const islandHandle: DevtoolsHandle = {
  configure: (options) => {
    expect("an island handle is configured with the shell it was given", options.shell, islandShell);
    // Only the second call carries a test export, under a name no default could be mistaken for.
    if (options.testExport !== undefined) {
      expect("an island handle is configured with the catalog it was given", options.testExport.catalog.exportName, "newsroomCatalog");
    }
    // The directory is the host's own function and is only held here, never called.
    if (options.subjects !== undefined) {
      expect("an island handle is configured with the directory it was given", typeof options.subjects.list, "function");
    }
    if (options.upstreams !== undefined) {
      expect("an island handle is configured with the upstream labels it was given", options.upstreams[0], "https://a.example.test");
    }
  },
  open: () => {},
  unmount: () => {},
};
islandHandle.configure(islandOptions);
islandHandle.configure(islandExport);
islandHandle.configure(islandSubjects);
islandHandle.configure(islandUpstreams);
// The one runtime value of the island's root is run by the mount probe (check 3d); its declared signature is held here.
const islandMount: typeof mountDevtools = (_element, options) => {
  islandHandle.configure(options);
  return islandHandle;
};
expect("the island's mount is a function of its declared signature", typeof islandMount, "function");
const linkedGate: GateInstance = { ...gate, decisionId: decided.evaluationId };
const gateLink: GateDecisionLink = gateDecisionLink(linkedGate, timeline);
expect("a gate links to the timeline entry of the decision it rendered", gateLink._tag, "Linked");
expect("a linked gate states no reason", gateLinkReason(gateLink), undefined);
expect("a gate naming a decision the log lacks says so", gateLinkReason(gateDecisionLink({ ...gate, decisionId: "gone" }, timeline)), "not in this log: evicted or not yet arrived");
expect("a settled gate with no decision id reports none", GateDecisionLink.$is("Unreported")(gateDecisionLink(gate, timeline)), true);
expect("a decision with one requirement is its own first level", only === undefined ? -1 : explanationTopOf(only).lines.length, 1);
// The memory is keyed by the gate's stable key, so the probe asks \`redecidedGates\` for it rather than building one.
const flashMemory = redecidedGates(new Map(), [{ ...gate, decisionId: "e-0" }]).last;
expect("a gate whose decision id changed is flashed", redecidedGates(flashMemory, [linkedGate]).flashed.has(gate.id), true);

// Built here: the probe below shadows \`read\` with its own.
const suppliedPolicy = hasPermission(read);
const gated = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const bare = yield* makeGatesFeed();
      const feed = yield* makeGatesFeed();
      feed.configure({ gates: gateRegistry });
      const read = feed.getSnapshot().registry;
      const watching = gateListeners.size;
      gateStoreWriter.register({ ...gate, id: "gate-2" });
      const changed = feed.getSnapshot().registry;
      // A supplied list wins over the thunk, which is then not read.
      const asked = { calls: 0 };
      const supplying = yield* makeGatesFeed();
      supplying.configure({
        questions: () => {
          asked.calls += 1;
          return [];
        },
        supplied: [{ policy: suppliedPolicy }],
      });
      return {
        supplied: supplying.getSnapshot().asked._tag,
        thunkCalls: asked.calls,
        initial: bare.getSnapshot().registry._tag,
        read: read._tag,
        count: read._tag === "Read" ? read.instances.length : -1,
        watching,
        changed: changed._tag === "Read" ? changed.instances.length : -1,
      };
    }),
  ),
);
expect("gates feed with no registry", gated.initial, "Unwatched");
expect("gates feed over one instance", gated.read, "Read");
expect("gates feed instance count", gated.count, 1);
expect("gates feed subscribes once", gated.watching, 1);
expect("gates feed follows its registry", gated.changed, 2);
expect("gates feed releases on close", gateListeners.size, 0);
expect("gates feed reads a supplied list", gated.supplied, "Read");
expect("gates feed does not read the thunk beside a supplied list", gated.thunkCalls, 0);
expect("questions default cadence", DEFAULT_QUESTIONS_INTERVAL_MILLIS, 2000);

// An interval outside the range is refused at \`configure\`, naming the option, and the two bounds are the numbers
// the refusal states. A bounded poll cannot be a hot loop (zero) or one that never fires.
const refusedInterval = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const feed = yield* makeGatesFeed();
      try {
        feed.configure({ intervalMillis: 0 });
        return undefined;
      } catch (thrown) {
        return thrown instanceof Error ? thrown.message : String(thrown);
      }
    }),
  ),
);
expect("gates feed refuses an interval of zero, naming the option", refusedInterval?.includes("intervalMillis"), true);
expect("the smallest interval", MIN_INTERVAL_MILLIS, 1);
expect("the largest interval", MAX_INTERVAL_MILLIS, 600000);

// \`Live\` is set only by an accepted first sample, so a feed that read nothing stays \`Starting\`. A bounded
// yield loop, no clock, that also ends on \`Stopped\` so its reason is reported; closing the scope interrupts
// the poll's wait for its next sample.
const LIVE_TURNS = 200;
const diagnosed = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const off = yield* makeDiagnosticsFeed();
      const feed = yield* makeDiagnosticsFeed();
      feed.configure({});
      let turns = 0;
      while (!["Live", "Stopped"].includes(feed.getSnapshot().status._tag) && turns < LIVE_TURNS) {
        yield* Effect.yieldNow;
        turns += 1;
      }
      const after = feed.getSnapshot();
      const stopped = after.status._tag === "Stopped" ? after.status.reason : undefined;
      return { off: off.getSnapshot().status._tag, after: after.status._tag, stopped, hydration: after.reading.hydration !== undefined, questions: "questions" in after.reading, turns };
    }),
  ),
);
expect("diagnostics feed handed no options", diagnosed.off, "Off");
console.log(\`consumer: the diagnostics feed was read for \${diagnosed.turns} of at most \${LIVE_TURNS} turns\`);
expect("diagnostics feed stop reason", diagnosed.stopped, undefined);
expect("diagnostics feed reached Live", diagnosed.after, "Live");
expect("diagnostics feed first read sets hydration", diagnosed.hydration, true);
expect("diagnostics feed reading carries no questions", diagnosed.questions, false);

// DiagnosticsOptions has a cadence in milliseconds and no \`schedule\`.
const noSchedule: DiagnosticsOptions = {
  // @ts-expect-error schedule is not an option, a cadence is a number
  schedule: "immediate",
};

// Diagnostics is what the poll samples, so it has no \`questions\` field.
const noQuestions: Diagnostics = {
  wiring: WiringRead.NotHanded(),
  activity: [],
  hydration: undefined,
  portCalls: undefined,
  // @ts-expect-error questions is not a field: the poll does not sample them
  questions: [],
};

// @qadi/core's DecisionCacheShape is type-only, so only the compiler reaches it. A host cache wraps
// decisionCacheLayer() and delegates; the walk runs once and the second ask is a hit.
const cacheOutcomes: Array<string> = [];
let resolverCalls = 0;
const hostCache = Layer.effect(
  DecisionCache,
  Effect.gen(function* () {
    const inner = yield* DecisionCache;
    const shape: DecisionCacheShape = {
      getOrCompute: (question, options) =>
        inner.getOrCompute(question, options).pipe(
          Effect.tap((lookup) =>
            Effect.sync(() => {
              cacheOutcomes.push(lookup.outcome);
            }),
          ),
        ),
      size: inner.size,
      clear: inner.clear,
    };
    return DecisionCache.of(shape);
  }),
).pipe(Layer.provide(decisionCacheLayer()));
const countingResolver = Layer.succeed(AttributeResolver, {
  resolve: () =>
    Effect.sync(() => {
      resolverCalls += 1;
      return 5;
    }),
});
const needsLookup = hasAttribute("clearance", gte(1));
const cached = await Effect.runPromise(
  Effect.gen(function* () {
    const first = yield* evaluate(needsLookup);
    const second = yield* evaluate(needsLookup);
    const cache = yield* DecisionCache;
    return { tags: [first._tag, second._tag].join(), size: yield* cache.size };
  }).pipe(
    Effect.provide(hostCache),
    Effect.provide(currentSubjectLayer(alice)),
    Effect.provide(Layer.mergeAll(countingResolver, CustomPredicateNone, DecisionHistoryUnknown, EvaluationIdLive, RelationshipResolverNever, SignatureHistoryNone)),
  ),
);
expect("host cache decisions", cached.tags, "Allow,Allow");
expect("host cache lookups", cacheOutcomes.join(), "miss,hit");
expect("host cache walked once", resolverCalls, 1);
expect("host cache holds one entry", cached.size, 1);

// A scripted reply may wait before it answers: \`PortReply.after\` delays the reply by a duration, so a simulation or a test can
// state a slow port. The evaluation still allows once the wait is over, and the double saw exactly one request.
const slowAttributes = scriptedPort(attributeResolverPort, () => PortReply.after(Duration.millis(1), PortReply.answer(5)));
const waited = await Effect.runPromise(
  evaluate(needsLookup).pipe(
    Effect.provide(currentSubjectLayer(alice)),
    Effect.provide(Layer.mergeAll(slowAttributes.layer, CustomPredicateNone, DecisionHistoryUnknown, EvaluationIdLive, RelationshipResolverNever, SignatureHistoryNone)),
  ),
);
expect("a scripted reply that waits answers once it has waited", waited._tag, "Allow");
expect("the port that waited was asked once", slowAttributes.calls.length, 1);

// @qadi/core's port registry. Each description states its span and its fixture, so one built from the shipped
// AttributeResolver description is typed by the whole PortDescription, its last two type arguments the port's span
// literal and fixture data.
type AttributePort = (typeof PORTS)["AttributeResolver"];
const { fixture: shippedAttributeFixture, ...attributeFacts } = PORTS.AttributeResolver;
const attributeDescription: PortDescription<
  "AttributeResolver",
  ServiceOf<AttributePort>,
  ShapeOf<AttributePort>,
  ArgsOf<AttributePort>,
  AnswerOf<AttributePort>,
  ErrorOf<AttributePort>,
  AskedOf<AttributePort>,
  SpanOf<AttributePort>,
  LeafRequests<AskedOf<AttributePort>>,
  PortSpanOf<"AttributeResolver">,
  PortFixtureData["AttributeResolver"]
> = { ...attributeFacts, fixture: shippedAttributeFixture };

// The pre-0.13 shape, every member but \`fixture\`, is refused. Leaving \`fixture\` out is TS2741 on the declaration,
// which the probe guard cannot read as a refusal, so the literal states it \`undefined\`.
const preFixture: PortDescription<
  "AttributeResolver",
  ServiceOf<AttributePort>,
  ShapeOf<AttributePort>,
  ArgsOf<AttributePort>,
  AnswerOf<AttributePort>,
  ErrorOf<AttributePort>,
  AskedOf<AttributePort>,
  SpanOf<AttributePort>,
  LeafRequests<AskedOf<AttributePort>>,
  PortSpanOf<"AttributeResolver">,
  PortFixtureData["AttributeResolver"]
> = {
  ...attributeFacts,
  // @ts-expect-error fixture is required: a description states how a test or a simulation fills its port
  fixture: undefined,
};

const attributeSpan: PortSpanName = attributeDescription.span;
expect("attribute port span", attributeSpan, "qadi.attribute");
expect("port names in registry order", PORT_NAMES.join(), Object.keys(PORTS).join());
expect("each port opens its own span", new Set(PORT_NAMES.map((name) => PORTS[name].span)).size, PORT_NAMES.length);

// The published walk, translation and rendering read this normaliser (ADR-QD-213).
expect("rule effect outside the union reads as Deny", effectiveEffect(JSON.parse('"Xor"')), "Deny");
expect("Permit reads as Permit", effectiveEffect("Permit"), "Permit");

// A deny row whose condition cannot be established refuses: alice holds the role the permit row names, yet the
// relationship the deny row asks has no resolver wired (RelationshipResolverNever), so the table is a Deny that
// says so. The mark crosses the packed core, the sink wire's versions, the trace diff, the facade and the inspector.
const memberTable = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("editor"))], { combining: "DenyOverrides" });
const refused = await Effect.runPromise(
  evaluate(memberTable, { resource: { id: "r1" } }).pipe(
    Effect.provide(currentSubjectLayer(alice)),
    Effect.provide(services),
  ),
);
expect("deny row that cannot be established refuses", refused._tag, "Deny");
expect("the refusal names the row", refused.trace.reason, "rules[0] could not be established");
expect("the refusal carries the mark", refused.trace.undetermined, true);
expect("the sink wire writes version 1", WIRE_VERSION, 1);
expect("the sink wire reads version 1 only", WIRE_VERSIONS.join(","), "1");
const { undetermined: refusedMark, ...unmarked } = refused.trace;
const markDiffs = diffTraces(refused.trace, unmarked);
expect("a mark-only change is one difference", markDiffs.map((difference) => difference._tag).join(","), "UndeterminedChanged");
const markFound = markDiffs.find(
  (difference): difference is UndeterminedChanged => difference._tag === "UndeterminedChanged",
);
if (markFound === undefined) throw new Error("consumer: the diff holds no UndeterminedChanged");
const markChange: UndeterminedChanged = markFound;
expect("the diff says the mark was present before", markChange.before === refusedMark, true);
const memberFacade = makeQadi(services);
expect("the promise facade resolves false for a refusal", await memberFacade.check(alice, memberTable, { resource: { id: "r1" } }), false);
await memberFacade.dispose();
expect("the inspector shows the mark at the root", inspect(memberTable, refused.trace).undetermined, true);

// The fixture overload of tabulatePorts: one builder per port, each from that port's own data, which only that
// overload types, so each call below compiles only through it.
const builders = tabulatePorts((d) => d.fixture);
expect("fixture builders in registry order", Object.keys(builders).join(), PORT_NAMES.join());
expect("fixture builders are the shipped table", PORT_NAMES.every((name) => builders[name] === PORT_FIXTURES[name]), true);
const fixtureData: PortFixtureData = {
  AttributeResolver: { clearance: 5 },
  DecisionHistory: [],
  RelationshipResolver: [],
  CustomPredicate: {},
  SignatureHistory: [],
};
const decideFixed = (policy: Parameters<typeof evaluate>[0], attributes: Layer.Layer<AttributeResolver>) =>
  Effect.runPromise(
    evaluate(policy).pipe(
      Effect.provide(currentSubjectLayer(alice)),
      Effect.provide(
        Layer.mergeAll(
          attributes,
          builders.DecisionHistory(fixtureData.DecisionHistory),
          builders.RelationshipResolver(fixtureData.RelationshipResolver),
          builders.CustomPredicate(fixtureData.CustomPredicate),
          builders.SignatureHistory(fixtureData.SignatureHistory),
          EvaluationIdLive,
        ),
      ),
    ),
  );
expect("fixture overload's attribute builder answers", (await decideFixed(needsLookup, builders.AttributeResolver(fixtureData.AttributeResolver)))._tag, "Allow");
expect("description's own fixture answers", (await decideFixed(needsLookup, attributeDescription.fixture({ clearance: 0 })))._tag, "Deny");

// The pre-0.13 shape took the computation and stored its result under the question. It is refused: the
// second parameter is now the options, so running it as an Effect is TS2345.
const preThirteen: DecisionCacheShape = {
  // @ts-expect-error getOrCompute(question, compute) no longer exists
  getOrCompute: (_question, compute) => Effect.map(compute, (trace) => ({ trace, outcome: "miss" })),
  size: Effect.succeed(0),
  clear: Effect.void,
};

// @qadi/predicate-sql and @qadi/predicate-prisma compile what toPredicate
// emits — a held permission folds to True, so both compile to their own
// vacuous-true identity rather than refusing.
const predicate = await Effect.runPromise(
  toPredicate(hasPermission(read)).pipe(
    Effect.provide(currentSubjectLayer(alice)),
    Effect.provide(services),
  ),
);
const sqlFragment = await Effect.runPromise(compileSql(predicate, { dialect: "postgres" }));
expect("predicate-sql fragment", sqlFragment.text, "TRUE");
const prismaWhere = await Effect.runPromise(compilePrismaWhere(predicate, { nullable: new Set(), floating: new Set() }));
expect("predicate-prisma where", JSON.stringify(prismaWhere), JSON.stringify({ AND: [] }));

// @qadi/audit's assembled pipeline: a real evaluation, recorded through
// AuditDecisionSinkLive into a deterministic in-memory AuditTrailPort.
const { layer: auditTrailLayer, written } = AuditTrailPortTest();
const auditDecision = await Effect.runPromise(
  evaluate(hasPermission(read)).pipe(
    Effect.provide(currentSubjectLayer(alice)),
    Effect.provide(services),
    Effect.provide(AuditDecisionSinkLive()),
    Effect.provide(auditTrailLayer),
  ),
);
expect("audit decision allow", auditDecision._tag, "Allow");
expect("audit trail wrote one entry", written().length, 1);

// The audit outcome unions and the held replies. An exhaustive match over each union compiles only while every arm
// is present, so a packed declaration that lost a shed arm, or a consumer's match that missed one, fails at compile.
const writtenTag = Match.type<WrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => "NotWired",
    StageFailed: () => "StageFailed",
    StageShed: () => "StageShed",
    Committed: () => "Committed",
    CommitFailed: () => "CommitFailed",
    CommitShed: () => "CommitShed",
    CommitInterrupted: () => "CommitInterrupted",
  }),
);
const unwrittenTag = Match.type<UnwrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => "NotWired",
    Staged: () => "Staged",
    StageFailed: () => "StageFailed",
    StageShed: () => "StageShed",
  }),
);
expect("written stage shed", writtenTag(WrittenStaging.StageShed()), "StageShed");
expect("written commit shed", writtenTag(WrittenStaging.CommitShed()), "CommitShed");
expect("unwritten stage shed", unwrittenTag(UnwrittenStaging.StageShed()), "StageShed");
const interruptedTag = Match.type<InterruptedStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => "NotWired",
    Staged: () => "Staged",
    StageFailed: () => "StageFailed",
    StageShed: () => "StageShed",
    StageUnanswered: () => "StageUnanswered",
  }),
);
expect("written commit interrupted", writtenTag(WrittenStaging.CommitInterrupted()), "CommitInterrupted");
expect("interrupted stage unanswered", interruptedTag(InterruptedStaging.StageUnanswered()), "StageUnanswered");

// An exhaustive match over KeyRefusal compiles only while its four members are what the packed declaration says;
// the port bound ships in the packed key, so a request past it is refused rather than keyed.
const refusalTag = Match.type<KeyRefusal>().pipe(
  Match.tagsExhaustive({
    Circular: () => "Circular",
    Unkeyable: () => "Unkeyable",
    Unreadable: () => "Unreadable",
    TooLarge: (r) => \`TooLarge \${r.limit}\`,
  }),
);
expect("key refusal too large", refusalTag(KeyRefusal.TooLarge({ path: [], limit: 1 })), "TooLarge 1");
expect(
  "key refusal sentence",
  describeKeyRefusal(KeyRefusal.TooLarge({ path: [], limit: 1 })),
  "the request: too large to key within 1 code units",
);
const overBound = attributeResolverPort.key([makeSubjectId("alice"), "x".repeat(300_000)]);
expect(
  "port key refuses past its bound",
  Result.isFailure(overBound) ? refusalTag(overBound.failure) : "keyed",
  "TooLarge 262144",
);
const heldLatches = {
  started: await Effect.runPromise(Latch.make()),
  release: await Effect.runPromise(Latch.make()),
};
expect("held reply", AuditPortReply.Held(heldLatches)._tag, "Held");
expect("held uninterruptibly reply", AuditPortReply.HeldUninterruptibly(heldLatches)._tag, "HeldUninterruptibly");

// @qadi/http: a real request/response round trip through HttpRouter.toWebHandler
// (standard Web Request/Response, no @effect/platform-node dependency needed) —
// the ninth and last public package, previously the only one this fixture never
// imported.
const HttpFixtureGroup = HttpApiGroup.make("documents").add(
  HttpApiEndpoint.get("read", "/documents").pipe((endpoint) =>
    endpoint.annotate(
      RequiredPermission,
      requiresPermission(endpoint, { permission: read, policy: hasPermission(read) }),
    ),
  ),
);
const HttpFixtureApi = HttpApi.make("consumer-fixture").add(HttpFixtureGroup).middleware(RequirePermission);
const HttpFixtureHandlers = HttpApiBuilder.group(HttpFixtureApi, "documents", (handlers) =>
  handlers.handle("read", () => Effect.void),
);
const HttpFixtureRoutes = HttpApiBuilder.layer(HttpFixtureApi).pipe(
  Layer.provide(HttpFixtureHandlers),
  Layer.provide(guardApi(HttpFixtureApi)),
);
const HttpFixtureLayer = HttpFixtureRoutes.pipe(
  Layer.provideMerge(PermissionRegistryLive),
  Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
  Layer.provideMerge(services),
  Layer.provideMerge(HttpServer.layerServices),
);
const { handler } = HttpRouter.toWebHandler(HttpFixtureLayer);
const httpAllowed = await handler(new Request("http://localhost/documents", { headers: { authorization: "Bearer any" } }));
expect("http allowed request", httpAllowed.status, 204);
const httpDenied = await handler(new Request("http://localhost/documents"));
expect("http anonymous request denied", httpDenied.status, 403);

// The closed surface (ADR-QD-099, ARCH-36): the layers that enforced without
// registering are not importable from the published package.
const httpSurface = Object.keys(await import("@qadi/http"));
for (const removed of ["RequirePermissionLive", "registerApi", "guardRoute"]) {
  expect(\`\${removed} is not exported\`, httpSurface.includes(removed), false);
}

// The data plane (ADR-QD-234 to ADR-QD-237) crosses the packed artifact: a record redacted for its audience, the
// dropped count, a policy named by its hash, a diagnostics reading served and read back, a record's port calls
// joined or not retained, a source's states, and the devtools routes' CORS and reauth default. Each name is used
// by the run, and the hook counts it, so none can be deleted into silence.
const droppedAttributes: SubjectAttributesRedaction = "Dropped";
const audience: Redaction = redaction({
  resource: ResourceRedaction.Paths({ paths: ["kind"] }),
  subjectAttributes: droppedAttributes,
});
const sensitive = new DecisionRecord({
  evaluationId: decided.evaluationId,
  at: 0,
  subjectId: decided.subjectId,
  policy: hasPermission(read),
  resource: { id: "secret-17", kind: "document", ssn: "078-05-1120" },
  outcome: new Decided({ decision: decided }),
});
expect("no redaction returns the record itself", redactRecord(NO_REDACTION, sensitive), sensitive);
const redacted = redactRecord(audience, sensitive);
expect("a redacted record keeps what its audience may see", JSON.stringify(redacted).includes("document"), true);
expect("a redacted record holds no withheld value", /secret-17|078-05-1120/.test(JSON.stringify(redacted)), false);
expect("a redacted record says what was erased", redacted._tag === "Decision" && redacted.erased?.resourceId === 1, true);
expect("a port row loses its resource id under that redaction", Object.hasOwn(redactPortRow(audience, { resourceId: "secret-17", port: "AttributeResolver" }), "resourceId"), false);
expect("the typed placeholder", ERASED_TEXT, "[erased]");
const keptKind: WithheldKept = "Deny";
const withheldOutcome: DecisionRecordOutcome = new Withheld({ kept: keptKind });
expect("a withheld outcome names what it kept", withheldOutcome._tag === "Withheld" && withheldOutcome.kept === "Deny", true);
expect("the evaluate span's name", EVALUATE_SPAN_NAME, "qadi.evaluate");

const lost: DroppedRecords = addDropped(NO_DROPS, { serverQueue: 2, disconnectGap: GapCount.Unknown() });
expect("queue drops add", lost.serverQueue, 2);
expect("an unknown gap stays unknown", lost.disconnectGap._tag, "Unknown");
const policyHash = policyHashOf(hasPermission(read));
expect("a policy has an eight digit hash", Option.isSome(policyHash) && /^[0-9a-f]{8}$/.test(policyHash.value), true);
// A gate registry core built: the one writer is reachable only through \`gateWriterFor\`, a hand-built registry has none, and a
// guard's body joins a reference to the same policy by \`gateKeyOf\`.
const gateRegistryOptions: GateRegistryOptions = { onIdCollision: () => undefined };
const coreGates: GateRegistry = makeGateRegistry(gateRegistryOptions);
const foundGateWriter = gateWriterFor(coreGates);
if (foundGateWriter === undefined) throw new Error("a registry core built has no writer");
const coreGateWriter: GateWriter = foundGateWriter;
const coreGateBinding: GateBinding = "react";
const coreGateKind: GateKind = "Can";
const coreGate: GateInstance = {
  id: "core-gate-1",
  binding: coreGateBinding,
  kind: coreGateKind,
  policy: GatePolicy.Body({ policy: hasPermission(read) }),
  resource: undefined,
  state: "Allowed",
  decisionId: undefined,
  element: undefined,
};
const coreGateHandle: GateHandle = coreGateWriter.register(coreGate);
expect("a core registry lists what its writer registered", coreGates.instances().length, 1);
expect("a registered gate has a key", Option.isSome(gateKeyOf(coreGate.policy, coreGate.resource)), true);
expect("a hand-built registry has no writer", gateWriterFor({ instances: () => [], subscribe: () => () => undefined }) === undefined, true);
coreGateHandle.unregister();
expect("an unregistered gate leaves the registry", coreGates.instances().length, 0);
// \`decisionIdOf\` is the one rule a gate's decision id comes from: the id of the evaluation an \`Allowed\` outcome holds,
// and nothing while the outcome is still \`Pending\`.
const allowedDecision = await decide(hasPermission(read));
if (allowedDecision._tag !== "Allow") throw new Error("consumer: decisionIdOf has no allow to read");
expect("decisionIdOf answers an allow's evaluation id", decisionIdOf(DecisionOutcome.Allowed({ decision: allowedDecision })), allowedDecision.evaluationId);
expect("decisionIdOf answers nothing for a pending outcome", decisionIdOf(DecisionOutcome.Pending()), undefined);
// \`declaredPolicies\` asks each catalog for every ref its names give a policy (\`refsOf\`); the service it provides is a
// \`DeclaredPoliciesShape\`, the one question the emitter asks.
const declaringNothing = { refsOf: () => [] };
expect(
  "a host that declares no name for a policy gets no ref",
  await Effect.runPromise(
    Effect.gen(function* () {
      const declared: DeclaredPoliciesShape = yield* DeclaredPolicies;
      return Option.isNone(declared.refOf(hasPermission(read)));
    }).pipe(Effect.provide(declaredPolicies(declaringNothing))),
  ),
  true,
);

const noCalls: PortCallLog = { calls: [], dropped: 0, capacity: 200, evaluations: [{ spanId: "span-1", at: 1 }] };
const unseen = callsOf(sensitive, noCalls);
expect("a record with no span id has no calls collected", RecordCalls.$is("NotRetained")(unseen) && unseen.reason === "NotCollected", true);
const seenRecord = new DecisionRecord({
  evaluationId: decided.evaluationId,
  at: 1,
  subjectId: decided.subjectId,
  policy: hasPermission(read),
  spanId: "span-1",
  outcome: new Decided({ decision: decided }),
});
const seen = callsOf(seenRecord, noCalls);
expect("a seen evaluation that asked no port has an empty list of calls", RecordCalls.$is("Calls")(seen) && seen.calls.length === 0, true);
const reason: NotRetainedReason = "CacheHit";
expect("a not-retained reason is one of four", ["CacheHit", "Coalesced", "Evicted", "NotCollected"].includes(reason), true);

// The trace of a record: its calls placed on the evaluation's own timeline, the same numbers as a sequence, and the words
// for both. A record the collector never saw reads as not retained, never as a trace of no calls.
const answeredOutcome: PortCallOutcome = PortCallOutcome.Answered();
const evaluationRow: EvaluationRow = { spanId: "span-1", at: 1, durationMillis: 6, outcome: answeredOutcome };
const timedLog: PortCallLog = {
  calls: [
    {
      _tag: "AttributeResolver",
      span: "qadi.attribute",
      traceId: "trace-1",
      spanId: "call-1",
      parentSpanId: "span-1",
      interpreter: undefined,
      at: 3,
      durationMillis: 2,
      outcome: answeredOutcome,
      subjectId: "alice",
      attribute: "clearance",
      resolved: true,
    },
  ],
  dropped: 0,
  capacity: 200,
  evaluations: [evaluationRow],
};
const seenEntry = required(ingest(emptyTimeline(), new StoredRecord({ environment: "Server", record: seenRecord })).entries[0], "the seen record's entry");
const timedView: TraceView = traceView(seenEntry, timedLog);
if (timedView._tag !== "Timed") throw new Error("consumer: a record whose calls were seen did not read as a timed trace");
const timedTrace: TimedTrace = timedView;
const placedCall: TraceCall = required(timedTrace.calls[0], "the trace's call");
expect("a call is placed on its evaluation's own timeline", placedCall.offsetMillis, 2);
const sequence = sequenceOf(timedTrace);
expect("a finished call is a call and a return", sequence.messages.map((message) => message._tag).join(), "Call,Return");
const goingOut: SequenceMessage = required(sequence.messages[0], "the sequence's first message");
expect("the sequence opens with the call going out", SequenceMessage.$is("Call")(goingOut), true);
const traceWords: TraceText = traceText;
expect("a trace is summarised in words", traceWords.summary(timedTrace).endsWith("1 port call"), true);
expect("a trace's first row is the evaluation", traceWords.evaluateRow(timedTrace).step, "evaluate");
expect("a record no collector saw reads as not retained", TraceView.$is("NotRetained")(traceView(only, noCalls)), true);

// The raw record is the sink's canonical JSON text, or says why there is none; what a redaction erased is one sentence.
const rawJson: RawRecordJson = rawRecordJson(only);
expect("a decision's raw record encodes to JSON text", RawRecordJson.$is("Encoded")(rawJson) && rawJson.text.startsWith("{"), true);
expect("a redaction's erasure is worded", erasedText(redacted._tag === "Decision" ? redacted.erased : undefined)?.includes("the resource id"), true);
expect("a record that erased nothing says nothing", erasedText(undefined), undefined);

// Two points of one log compared: the verdict that turned between them, which policy it was, and what the log dropped
// meanwhile. A pair is never an empty diff when the comparison could not be made.
const laterDecision = await decide(hasPermission(read));
const laterStored = new StoredRecord({
  environment: "Server",
  record: new DecisionRecord({
    evaluationId: laterDecision.evaluationId,
    at: 5,
    subjectId: laterDecision.subjectId,
    policy: hasPermission(read),
    outcome: new Withheld({ kept: "Deny" }),
  }),
});
const comparedLog = ingest(ingest(emptyTimeline(), stored), laterStored);
const comparedA = required(comparedLog.entries[0], "the earlier point");
const comparedB = required(comparedLog.entries[1], "the later point");
const nothingLost: DropLedger = {
  serverQueue: GapCount.Exact({ count: 0 }),
  disconnectGap: GapCount.Exact({ count: 0 }),
  clientRing: GapCount.Exact({ count: 0 }),
  backgrounded: GapCount.Exact({ count: 0 }),
};
const droppedBetween = dropsBetween(dropTotal(nothingLost), dropTotal(unsizedGap));
expect("a gap of unknown size between two points is at least, never exact", DropTotal.$is("AtLeast")(droppedBetween), true);
const comparison: TimelineDiff = timelineDiff(comparedLog, entryKey(comparedA), entryKey(comparedB), droppedBetween);
if (comparison._tag !== "Diff") throw new Error("consumer: two points of one log did not compare");
const turned: ChangedQuestion = required(comparison.changed[0], "the question that changed");
const verdictBefore: DiffVerdict = turned.before;
const changeKind: ChangeKind = turned.kind;
const samePolicy: PolicyComparison = turned.comparison;
expect("an allow that was then withheld is a change of verdict", [verdictBefore, turned.after, changeKind].join(), "Allow,Withheld,verdict");
expect("a question whose policy did not change is compared as one", PolicyComparison.$is("SamePolicy")(samePolicy), true);
expect("a comparison of a row with itself is no diff", TimelineDiff.$is("SamePoint")(timelineDiff(comparedLog, entryKey(comparedA), entryKey(comparedA), droppedBetween)), true);
expect("a point the log no longer holds is named", TimelineDiff.$is("PointEvicted")(timelineDiff(comparedLog, "gone", entryKey(comparedB), droppedBetween)), true);
const dockWords: DockText = dockText;
expect("the dock's own words say how a pause ends", dockWords.page.resumed, "Page resumed.");
expect("a mark button names the row it clears", dockWords.points.markLabel(true), "Clear point A");
const diffWords: TimelineDiffText = timelineDiffText;
expect("a changed question is worded by its subject", diffWords.question(turned).startsWith("alice"), true);
expect("a diff is summarised in words", diffWords.summary(comparison).length > 0, true);

const unavailable = SourceState.Disconnected({ cause: DisconnectCause.Status({ status: 503 }) });
expect("a source state says why it disconnected", SourceState.$is("Disconnected")(unavailable) && DisconnectCause.$is("Status")(unavailable.cause) ? unavailable.cause.status : 0, 503);
const connection: SourceConnection = { current: Effect.succeed(SourceState.Connecting()), changes: Stream.empty };
expect("a connection reads its state", (await Effect.runPromise(connection.current))._tag, "Connecting");
const streamOptions: StreamSourceOptions = {
  url: STREAM_URL,
  httpClient: scriptedClient,
  headers: Effect.succeed({ authorization: "Bearer refreshed" }),
};
const connected = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const sourced = yield* sourceFromStream(streamOptions).read;
      yield* Stream.runCollect(Stream.take(sourced.live, 1));
      const [only] = sourced.connections ?? [];
      return only === undefined ? "none" : (yield* only.current)._tag;
    }),
  ),
);
expect("a source that read a frame is connected", connected, "Connected");

const readOptions: DiagnosticsReadOptions = { redaction: audience };
const diagnosticsBody = await Effect.runPromise(
  Effect.scoped(
    Effect.gen(function* () {
      const reading = yield* makeDiagnosticsRead(readOptions);
      return JSON.stringify(yield* reading);
    }),
  ),
);
const readBack = decodeDiagnostics(diagnosticsBody);
expect("a diagnostics body reads back", Result.isSuccess(readBack) && Schema.is(DiagnosticsWire)(readBack.success), true);
expect("a diagnostics body with a key it does not name is refused", Result.isFailure(decodeDiagnostics('{"wiring":{"_tag":"NotHanded"},"activity":[],"extra":1}')), true);
expect("a diagnostics body that is not JSON is refused", Result.isFailure(decodeDiagnostics("not json")), true);

// \`fetchDiagnostics\` is the one reading of the route a client makes: an exact decodable 200 is \`Read\`, any other status is
// \`Refused\` with it, and a transport failure is \`Unreachable\`, never a rejection.
const answering = (status: number, body: string) =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => Effect.sync(() => HttpClientResponse.fromWeb(request, new Response(status === 204 ? null : body, { status })))),
  );
const remoteOptions: FetchDiagnosticsOptions = { url: "http://localhost/__diagnostics", httpClient: answering(200, diagnosticsBody) };
const remoteRead: RemoteDiagnostics = await Effect.runPromise(fetchDiagnostics(remoteOptions));
expect("a decodable 200 from the diagnostics route is a reading", remoteRead._tag, "Read");
const remoteRefused: RemoteDiagnostics = await Effect.runPromise(fetchDiagnostics({ ...remoteOptions, httpClient: answering(403, "") }));
expect("a 403 from the diagnostics route is a refusal that names the status", remoteRefused._tag === "Refused" ? remoteRefused.status : -1, 403);
// \`fetchGrant\` grants a capability only for the exact 204 its route answers its permission's holder with; every other
// answer, a 200 that is some other page included, grants nothing, for every capability alike.
const grantOptions: FetchDiagnosticsOptions = { url: "http://localhost/__remedies", httpClient: answering(204, "") };
for (const capability of DEVTOOLS_CAPABILITIES) {
  const route: DevtoolsCapability = capability;
  const grantedRead: Grant = await Effect.runPromise(fetchGrant(route, grantOptions));
  expect(\`an exact 204 from the \${route} route grants\`, Grant.$is("Granted")(grantedRead), true);
  for (const status of [200, 403, 404]) {
    const refusedRead: Grant = await Effect.runPromise(fetchGrant(route, { ...grantOptions, httpClient: answering(status, "") }));
    expect(\`a \${status} from the \${route} route grants nothing\`, Grant.$is("NotGranted")(refusedRead), true);
  }
}
const grantsRead: Grants = grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted()));
expect("a grants row is read by its capability", grantsRead.whoCan._tag + grantsRead.remedies._tag, "GrantedNotGranted");
const loaded: DevtoolsLoad = { _tag: "Refused", status: 403 };
expect("a load outcome names the status a refusal was answered", loaded._tag === "Refused" ? loaded.status : -1, 403);

// The diagnostics route and the CORS allowlist answer over a real round trip: the route is guarded like every
// devtools route, the allowlisted origin is echoed and no other origin gets an access-control header.
const dock = "https://dock.example.test";
const corsOptions: DevtoolsCorsOptions = { origins: [dock], credentials: true };
const diagnosticsOptions: DiagnosticsRouteOptions = {};
const DiagnosticsFixtureLayer = Layer.mergeAll(
  diagnosticsRoute(read, hasPermission(read), Effect.succeed({ wiring: "none" }), diagnosticsOptions),
  devtoolsCors(corsOptions),
).pipe(
  Layer.provideMerge(PermissionRegistryLive),
  Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
  Layer.provideMerge(services),
  Layer.provideMerge(HttpServer.layerServices),
);
const { handler: diagnosticsHandler } = HttpRouter.toWebHandler(DiagnosticsFixtureLayer);
const diagnosticsAllowed = await diagnosticsHandler(
  new Request("http://localhost/__diagnostics", { headers: { authorization: "Bearer any", origin: dock } }),
);
expect("the diagnostics route answers a permitted reader", diagnosticsAllowed.status, 200);
expect("the diagnostics body is the host's reading", await diagnosticsAllowed.text(), '{"wiring":"none"}');
expect("an allowlisted origin is echoed", diagnosticsAllowed.headers.get("access-control-allow-origin"), dock);
const diagnosticsStranger = await diagnosticsHandler(
  new Request("http://localhost/__diagnostics", { headers: { authorization: "Bearer any", origin: "https://other.example.test" } }),
);
expect("another origin gets no access-control header", diagnosticsStranger.headers.get("access-control-allow-origin"), null);
expect("the diagnostics route refuses an anonymous request", (await diagnosticsHandler(new Request("http://localhost/__diagnostics"))).status, 403);
expect("a decision stream re-checks its reader every minute", DEFAULT_REAUTH_INTERVAL, "1 minute");

// The remedies route answers a subject its permission names with an empty 204 that no shared cache keeps, and everyone else
// with the guard's 403: a second mount, behind a permission alice lacks, is the refused viewer.
const remediesOptions: RemediesRouteOptions = {};
const RemediesFixtureLayer = Layer.mergeAll(
  remediesRoute(read, hasPermission(read), remediesOptions),
  remediesRoute(write, hasPermission(write), { prefix: "/other" }),
).pipe(
  Layer.provideMerge(PermissionRegistryLive),
  Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
  Layer.provideMerge(services),
  Layer.provideMerge(HttpServer.layerServices),
);
const { handler: remediesHandler } = HttpRouter.toWebHandler(RemediesFixtureLayer);
const remediesGranted = await remediesHandler(new Request("http://localhost/__remedies", { headers: { authorization: "Bearer any" } }));
expect("the remedies route grants its permission's holder with a 204", remediesGranted.status, 204);
expect("the grant is one viewer's and no cache keeps it", remediesGranted.headers.get("cache-control"), "private, no-store");
expect("the grant carries no body", await remediesGranted.text(), "");
const remediesRefused = await remediesHandler(new Request("http://localhost/other/__remedies", { headers: { authorization: "Bearer any" } }));
expect("the remedies route refuses a subject without its permission", remediesRefused.status, 403);
expect("the remedies route refuses an anonymous request", (await remediesHandler(new Request("http://localhost/__remedies"))).status, 403);

// The who-can route answers exactly as the remedies route does, an empty 204 to its permission's holder and the guard's 403 to
// everyone else, and \`devtoolsRoutes\` mounts it only behind the read policy and its own permission together.
const whoCanOptions: WhoCanRouteOptions = {};
const WhoCanFixtureLayer = Layer.mergeAll(
  whoCanRoute(read, hasPermission(read), whoCanOptions),
  whoCanRoute(write, hasPermission(write), { prefix: "/other" }),
).pipe(
  Layer.provideMerge(PermissionRegistryLive),
  Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
  Layer.provideMerge(services),
  Layer.provideMerge(HttpServer.layerServices),
);
const { handler: whoCanHandler } = HttpRouter.toWebHandler(WhoCanFixtureLayer);
const whoCanGranted = await whoCanHandler(
  new Request("http://localhost/__who-can?subject=alice&policy=x", { headers: { authorization: "Bearer any" } }),
);
expect("the who-can route grants its permission's holder with a 204", whoCanGranted.status, 204);
expect("the who-can grant is one viewer's and no cache keeps it", whoCanGranted.headers.get("cache-control"), "private, no-store");
expect("the who-can grant carries no body whatever the query", await whoCanGranted.text(), "");
expect(
  "the who-can route refuses a subject without its permission",
  (await whoCanHandler(new Request("http://localhost/other/__who-can", { headers: { authorization: "Bearer any" } }))).status,
  403,
);
expect("the who-can route refuses an anonymous request", (await whoCanHandler(new Request("http://localhost/__who-can"))).status, 403);
// The why-not route answers as the who-can route does, an empty 204 to its permission's holder and the guard's 403 to everyone
// else, with the same two cache headers, and \`devtoolsRoutes\` mounts it only behind the read policy and its own permission
// together: a viewer holding the read permission alone is refused (DVMCP-02).
const whyNotOptions: WhyNotRouteOptions = {};
const WhyNotFixtureLayer = Layer.mergeAll(
  whyNotRoute(read, hasPermission(read), whyNotOptions),
  whyNotRoute(write, hasPermission(write), { prefix: "/other" }),
).pipe(
  Layer.provideMerge(PermissionRegistryLive),
  Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
  Layer.provideMerge(services),
  Layer.provideMerge(HttpServer.layerServices),
);
const { handler: whyNotHandler } = HttpRouter.toWebHandler(WhyNotFixtureLayer);
const whyNotGranted = await whyNotHandler(new Request("http://localhost/__why-not", { headers: { authorization: "Bearer any" } }));
expect("the why-not route grants its permission's holder with a 204", whyNotGranted.status, 204);
expect("the why-not grant is one viewer's and no cache keeps it", whyNotGranted.headers.get("cache-control"), "private, no-store");
expect("the why-not grant varies on the cookie", whyNotGranted.headers.get("vary"), "Cookie");
expect("the why-not grant carries no body", await whyNotGranted.text(), "");
expect(
  "the why-not route refuses a subject without its permission",
  (await whyNotHandler(new Request("http://localhost/other/__why-not", { headers: { authorization: "Bearer any" } }))).status,
  403,
);
expect("the why-not route refuses an anonymous request", (await whyNotHandler(new Request("http://localhost/__why-not"))).status, 403);
const routesLog = await Effect.runPromise(makeDecisionLog({ environment: "Consumer" }));
// The who-can grant is behind a permission of its own, never the read permission (IN-A-06): the viewer here holds both, and
// \`devtoolsRoutes\` refuses a grant given the read permission at the call.
const routesViewer = fromRoles({ id: "alice", roles: [role({ name: "routes-viewer", permissions: [read, write] })] });
let sharedRefusal;
try {
  devtoolsRoutes(read, hasPermission(read), routesLog, { whoCan: { permission: read } });
} catch (error) {
  sharedRefusal = error;
}
expect(
  "devtoolsRoutes refuses a who-can permission equal to the read permission with a DevtoolsPermissionShared",
  sharedRefusal instanceof DevtoolsPermissionShared && sharedRefusal.grant === "whoCan",
  true,
);
const { handler: routesHandler } = HttpRouter.toWebHandler(
  devtoolsRoutes(read, hasPermission(read), routesLog, { whoCan: { permission: write } }).pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(routesViewer))),
    Layer.provideMerge(services),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
expect(
  "devtoolsRoutes mounts the who-can route when it is given",
  (await routesHandler(new Request("http://localhost/__who-can", { headers: { authorization: "Bearer any" } }))).status,
  204,
);
const { handler: routesWithoutHandler } = HttpRouter.toWebHandler(
  devtoolsRoutes(read, hasPermission(read), routesLog).pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(alice))),
    Layer.provideMerge(services),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
expect(
  "devtoolsRoutes mounts no who-can route when it is not given",
  (await routesWithoutHandler(new Request("http://localhost/__who-can", { headers: { authorization: "Bearer any" } }))).status,
  404,
);

const whyNotRoutes = (viewer: typeof alice) =>
  HttpRouter.toWebHandler(
    devtoolsRoutes(read, hasPermission(read), routesLog, { whyNot: { permission: write } }).pipe(
      Layer.provideMerge(PermissionRegistryLive),
      Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(viewer))),
      Layer.provideMerge(services),
      Layer.provideMerge(HttpServer.layerServices),
    ),
  ).handler;
expect(
  "devtoolsRoutes mounts the why-not route for a viewer holding its permission as well as the read permission",
  (await whyNotRoutes(routesViewer)(new Request("http://localhost/__why-not", { headers: { authorization: "Bearer any" } }))).status,
  204,
);
expect(
  "devtoolsRoutes refuses the why-not route to a viewer holding the read permission alone",
  (await whyNotRoutes(alice)(new Request("http://localhost/__why-not", { headers: { authorization: "Bearer any" } }))).status,
  403,
);

// The server preset (\`@qadi/devtools/server\`): one call, and its routes are guarded by the permission it was given.
const presetDeployment: DevtoolsDeployment = { deployment: "development" };
// The who-can grant is behind a permission of its own, never the read permission (IN-A-06): the viewer here holds both.
const explore = permission("document", "explore");
const explorer = fromRoles({ id: "alice", roles: [role({ name: "explorer", permissions: [read, explore] })] });
const presetOptions: DevtoolsServerOptions = {
  environment: "Consumer",
  redact: NO_REDACTION,
  permission: read,
  whoCan: { permission: explore },
  ...presetDeployment,
};
const preset: DevtoolsServer = devtoolsServer(presetOptions);
const { handler: presetHandler } = HttpRouter.toWebHandler(
  preset.routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(explorer))),
    Layer.provideMerge(services),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
expect(
  "the preset serves the diagnostics route to a permitted reader",
  (await presetHandler(new Request("http://localhost/__diagnostics", { headers: { authorization: "Bearer any" } }))).status,
  200,
);
expect("the preset refuses an anonymous reader", (await presetHandler(new Request("http://localhost/__diagnostics"))).status, 403);
expect(
  "the preset serves the who-can grant to a holder of both permissions",
  (await presetHandler(new Request("http://localhost/__who-can", { headers: { authorization: "Bearer any" } }))).status,
  204,
);
const { handler: presetRefusedHandler } = HttpRouter.toWebHandler(
  devtoolsServer({ ...presetOptions, whoCan: { permission: write } }).routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(explorer))),
    Layer.provideMerge(services),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
expect(
  "the preset refuses the who-can grant to a reader without the who-can permission",
  (await presetRefusedHandler(new Request("http://localhost/__who-can", { headers: { authorization: "Bearer any" } }))).status,
  403,
);
const sharedGrant = (() => {
  try {
    devtoolsServer({ ...presetOptions, whoCan: { permission: read } });
    return undefined;
  } catch (thrown) {
    return thrown;
  }
})();
expect("the preset refuses a who-can permission equal to the read permission at the call", sharedGrant instanceof DevtoolsPermissionShared, true);
expect("that refusal names the grant", sharedGrant instanceof DevtoolsPermissionShared ? sharedGrant.grant : undefined, "whoCan");
// The hook that reads the provider's feed has no render to run in here; the gate holds that the run uses it as the function it is.
const providedFeed: ProvidedDevtoolsFeed = {
  gates: coreGates,
  onInvalidate: () => {},
  questions: () => [],
  diagnostics: { layer: EvaluationServicesNone },
  subjectKey: "alice",
  sandbox: undefined,
};
expect("a devtools wrapper reads the provider's feed through a hook", typeof useProvidedDevtoolsFeed, "function");
expect("a provided feed carries the key of the provider's subject", providedFeed.subjectKey, "alice");
// The seam is undefined outside development, so a feed built by hand states it and a production page's holds no slot.
expect("a provided feed's sandbox seam is absent outside development", providedFeed.sandbox, undefined);

console.log("consumer: the published artifact authorizes correctly");
`;

writeFileSync(join(SANDBOX, "consumer.ts"), FIXTURE);

// The two-call setup (ADR-QD-245, DVPRE-05): a server file that uses `devtoolsServer` alone, and one client file per
// host kind (`<QadiDevtools url="/api" />`, `mountDevtools(element, { url: "/api" })`, `devtoolsMount({ url: "/api" })`),
// each using no other devtools name, type-checked against the shipped declarations. None runs: a wrapper's run needs a
// React or an Effect UI host, the island's own mount is what checks 3d and 3f run, and the preset's round trip is
// check 4's own consumer; the three server refusals are held by the compile, where an unused directive is an error.
const REACT_WRAPPER_CONSUMER = `import { QadiDevtools } from "@qadi/devtools-ui/react";

// The whole client setup of a React host: one element, which reads a QadiProvider's feed when it sits inside one.
export const element = <QadiDevtools url="/api" />;
`;
const EFFECT_UI_WRAPPER_CONSUMER = `import { DevtoolsTimeTravel, devtoolsMount, devtoolsTimeTravel } from "@qadi/devtools-ui/effect-ui";
import type { TimeTravelOptions } from "@qadi/devtools-ui/effect-ui";
import { Html } from "effect/ui/html";
import { Schema } from "effect";
import type * as Layer from "effect/Layer";

// The time-travel layer is one value whichever condition resolves it, and its service is a keyed \`Context.Service\`;
// check 3g runs it under both conditions, so this compile holds the types a host writes against.
const timeTravelOptions: TimeTravelOptions = { size: 500 };
export const timeTravel: Layer.Layer<never> = devtoolsTimeTravel(timeTravelOptions);
export const timeTravelKey: string = DevtoolsTimeTravel.key;

// The mount is issued with the one option a host writes and given to an element's \`onMount\`, which types its node.
export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(devtoolsMount({ url: "/api" })),
});
`;
// A page with neither framework mounts into an element itself (ADR-QD-245).
const PLAIN_WRAPPER_CONSUMER = `import { mountDevtools } from "@qadi/devtools-ui";

export const mount = (element: Element) => mountDevtools(element, { url: "/api" });
`;
// The whole server setup (ADR-QD-245): one call, whose \`layer\` the host provides to its evaluator and whose \`routes\` its
// router serves. Each of the three refusals is a call the preset's types refuse, held by the compile: an unused directive is an error.
const SERVER_CONSUMER = `import { NO_REDACTION, permission } from "@qadi/core";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import { devtoolsServer } from "@qadi/devtools/server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";

const viewer = permission("devtools", "read");
const server = devtoolsServer({ environment: "App", redact: NO_REDACTION, permission: viewer, deployment: "development" });

/** Provided to whatever evaluates, so the log sees every decision. */
export const sink = server.layer;

/** The guarded routes, served through the host's router. */
export const { handler } = HttpRouter.toWebHandler(
  server.routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.die("no subject extractor in this consumer"))),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);

// @ts-expect-error \`redact\` is required: no default decides what the log's readers may see
devtoolsServer({ environment: "App", permission: viewer, deployment: "development" });
// @ts-expect-error \`permission\` is required: no default decides who may read
devtoolsServer({ environment: "App", redact: NO_REDACTION, deployment: "development" });
// @ts-expect-error production names the routes it exposes: \`allowInProduction\` is required
devtoolsServer({ environment: "App", redact: NO_REDACTION, permission: viewer, deployment: "production" });
`;
writeFileSync(join(SANDBOX, "consumer-react.tsx"), REACT_WRAPPER_CONSUMER);
writeFileSync(join(SANDBOX, "consumer-effect-ui.ts"), EFFECT_UI_WRAPPER_CONSUMER);
writeFileSync(join(SANDBOX, "consumer-plain.ts"), PLAIN_WRAPPER_CONSUMER);
writeFileSync(join(SANDBOX, "consumer-server.ts"), SERVER_CONSUMER);
writeFileSync(
  join(SANDBOX, "tsconfig.json"),
  `${JSON.stringify(
    {
      compilerOptions: {
        module: "nodenext",
        moduleResolution: "nodenext",
        target: "es2022",
        // `esnext.disposable` is required by effect's own declarations; `dom`
        // supplies `console`. Neither is a qadi requirement.
        lib: ["es2023", "esnext.disposable", "dom"],
        strict: true,
        skipLibCheck: false,
        verbatimModuleSyntax: true,
        types: ["react"],
        // The React wrapper's consumer is a `.tsx`; `consumer.ts` has no JSX, so the setting is inert there.
        jsx: "react-jsx",
        // A comment that names a probe is no use of it, so none reaches `mentionedBeyondImport`.
        removeComments: true,
        outDir: "out",
      },
      files: ["consumer.ts", "consumer-react.tsx", "consumer-effect-ui.ts", "consumer-plain.ts", "consumer-server.ts"],
    },
    null,
    2,
  )}\n`,
);

// The consumer's compile, run and probe guard read the sandbox only when the install had no failure.
const consumerReady = failures.length === 0;

if (failures.length === 0) {
  try {
    execFileSync("npx", ["tsc", "-p", join(SANDBOX, "tsconfig.json")], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: "pipe",
      timeout: CHILD_TIMEOUT_MS,
    });
  } catch (error) {
    fail(`the consumer does not type-check against the shipped .d.ts:\n${why(error)}`);
  }
}

// The consumer runs under a module hook that hands it `@qadi/devtools` with each make*Feed wrapped
// to record its name when called (and each `DEVTOOLS_RUNTIME_PROBES` name beside it), `@qadi/core` with each `RUNTIME_PROBES` name wrapped to record
// its name when called, constructed or read, `@qadi/http` with each `HTTP_RUNTIME_PROBES` name wrapped the same way,
// and `@qadi/react` with each `REACT_RUNTIME_PROBES` function wrapped
// to record its name and the shape of its first argument when called, so the probe guard below
// reads what the run used rather than what the fixture spells. The hook reads the feed names from
// the module it wraps.
const PROBE_CALLS = join(SANDBOX, "probe-calls.txt");
writeFileSync(
  join(SANDBOX, "probe-hooks.mjs"),
  `const SCHEMES = { "@qadi/devtools": "qadi-feed-calls:", "@qadi/core": "qadi-core-reads:", "@qadi/http": "qadi-http-reads:", "@qadi/react": "qadi-react-calls:", "@qadi/devtools/server": "qadi-server-calls:" };
const RUNTIME_PROBES = ${JSON.stringify(RUNTIME_PROBES)};
const DEVTOOLS_RUNTIME_PROBES = ${JSON.stringify(DEVTOOLS_RUNTIME_PROBES)};
const HTTP_RUNTIME_PROBES = ${JSON.stringify(HTTP_RUNTIME_PROBES)};
const SERVER_RUNTIME_PROBES = ${JSON.stringify(SERVER_RUNTIME_PROBES)};
const REACT_FUNCTIONS = ${JSON.stringify([...new Set(REACT_RUNTIME_PROBES.map((probe) => probe.split(":")[0]))])};
const OUT = ${JSON.stringify(new URL(`file://${join(SANDBOX, "out")}/`).href)};
export const resolve = async (specifier, context, next) => {
  if (!Object.hasOwn(SCHEMES, specifier) || !context.parentURL?.startsWith(OUT)) return next(specifier, context);
  const real = await next(specifier, context);
  return { url: SCHEMES[specifier] + encodeURIComponent(real.url), shortCircuit: true };
};
export const load = async (url, context, next) => {
  const scheme = Object.values(SCHEMES).find((prefix) => url.startsWith(prefix));
  if (scheme === undefined) return next(url, context);
  const real = decodeURIComponent(url.slice(scheme.length));
  const keys = Object.keys(await import(real));
  const names =
    scheme === SCHEMES["@qadi/devtools"]
      ? keys.filter((key) => /^make\\w*Feed$/.test(key) || DEVTOOLS_RUNTIME_PROBES.includes(key))
      : scheme === SCHEMES["@qadi/react"]
        ? REACT_FUNCTIONS.filter((name) => keys.includes(name))
        : scheme === SCHEMES["@qadi/http"]
          ? HTTP_RUNTIME_PROBES.filter((name) => keys.includes(name))
          : scheme === SCHEMES["@qadi/devtools/server"]
            ? SERVER_RUNTIME_PROBES.filter((name) => keys.includes(name))
            : RUNTIME_PROBES.filter((name) => keys.includes(name));
  // A first argument holding hydrate alone is the capability; one holding hydrate and more is the atom set.
  const shape = \`(first) => first !== null && typeof first === "object" && "hydrate" in first ? (Object.keys(first).length === 1 ? "capability" : "atoms") : "other"\`;
  const source = [
    \`import * as real from \${JSON.stringify(real)};\`,
    \`import { appendFileSync } from "node:fs";\`,
    \`export * from \${JSON.stringify(real)};\`,
    \`const recorded = new Set();\`,
    \`const record = (name) => { if (!recorded.has(name)) { recorded.add(name); appendFileSync(\${JSON.stringify(${JSON.stringify(PROBE_CALLS)})}, name + "\\\\n"); } };\`,
    \`const shapeOf = \${shape};\`,
    ...names.map((name) =>
      scheme === SCHEMES["@qadi/react"]
        ? \`export const \${name} = (...args) => { record("\${name}:" + shapeOf(args[0])); return real.\${name}(...args); };\`
        : \`export const \${name} = typeof real.\${name} === "function" || (typeof real.\${name} === "object" && real.\${name} !== null) ? new Proxy(real.\${name}, { apply: (target, self, args) => { record("\${name}"); return Reflect.apply(target, self, args); }, construct: (target, args, newTarget) => { record("\${name}"); return Reflect.construct(target, args, newTarget); }, get: (target, key, receiver) => { record("\${name}"); return Reflect.get(target, key, receiver); } }) : real.\${name};\`,
    ),
  ].join("\\n");
  return { format: "module", source, shortCircuit: true };
};
`,
);
writeFileSync(
  join(SANDBOX, "probe-calls.mjs"),
  'import { register } from "node:module";\nregister("./probe-hooks.mjs", import.meta.url);\n',
);

/** The make*Feed and runtime probe names the consumer's run used, or undefined when it did not complete. */
let called;
if (failures.length === 0) {
  try {
    rmSync(PROBE_CALLS, { force: true });
    execFileSync("node", ["--import", "./probe-calls.mjs", "out/consumer.js"], {
      cwd: SANDBOX,
      encoding: "utf8",
      stdio: "pipe",
      timeout: CHILD_TIMEOUT_MS,
    });
    called = new Set(existsSync(PROBE_CALLS) ? readFileSync(PROBE_CALLS, "utf8").split("\n").filter(Boolean) : []);
  } catch (error) {
    fail(`the consumer failed at runtime:\n${why(error)}`);
  }
}

// The probe guard checks that the fixture exercises every public name it must.
//
// A public name the consumer never compiles can ship broken. The feed set is read
// from the installed artifact, so a new feed is caught without editing this
// script, and TypeScript's parse decides what is a call, a type use or a refusal.
// It runs after the compile and the run, so a guard failure never hides theirs.
if (consumerReady) {
  let feeds;
  try {
    const output = execFileSync(
      "node",
      [
        "--input-type=module",
        "-e",
        'console.log(JSON.stringify({ devtools: Object.keys(await import("@qadi/devtools")), core: Object.keys(await import("@qadi/core")), http: Object.keys(await import("@qadi/http")), react: Object.keys(await import("@qadi/react")), server: Object.keys(await import("@qadi/devtools/server")) }))',
      ],
      { cwd: SANDBOX, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS },
    );
    const packed = JSON.parse(output.trim().split("\n").at(-1) ?? "{}");
    feeds = (packed.devtools ?? []).filter((key) => /^make\w*Feed$/.test(key));
    if (feeds.length === 0) {
      fail("the packed @qadi/devtools root exports no make*Feed; the probe guard would be vacuous");
    }
    const absent = RUNTIME_PROBES.filter((name) => !(packed.core ?? []).includes(name));
    if (absent.length > 0) {
      fail(`the packed @qadi/core root does not export ${absent.join(", ")}; its runtime probe would be vacuous`);
    }
    const devtoolsAbsent = DEVTOOLS_RUNTIME_PROBES.filter((name) => !(packed.devtools ?? []).includes(name));
    if (devtoolsAbsent.length > 0) {
      fail(`the packed @qadi/devtools root does not export ${devtoolsAbsent.join(", ")}; its runtime probe would be vacuous`);
    }
    const httpAbsent = HTTP_RUNTIME_PROBES.filter((name) => !(packed.http ?? []).includes(name));
    if (httpAbsent.length > 0) {
      fail(`the packed @qadi/http root does not export ${httpAbsent.join(", ")}; its runtime probe would be vacuous`);
    }
    const serverAbsent = SERVER_RUNTIME_PROBES.filter((name) => !(packed.server ?? []).includes(name));
    if (serverAbsent.length > 0) {
      fail(`the packed @qadi/devtools/server entry does not export ${serverAbsent.join(", ")}; its runtime probe would be vacuous`);
    }
    const reactFunctions = [...new Set([...REACT_RUNTIME_PROBES.map((probe) => probe.split(":")[0]), ...REFUSED_CALL_PROBES.keys(), ...REACT_VALUE_PROBES])];
    const reactAbsent = reactFunctions.filter((name) => !(packed.react ?? []).includes(name));
    if (reactAbsent.length > 0) {
      fail(`the packed @qadi/react root does not export ${reactAbsent.join(", ")}; its probe would be vacuous`);
    }
  } catch (error) {
    feeds = undefined;
    fail(`reading the packed @qadi/devtools, @qadi/core and @qadi/react exports failed:\n${why(error)}`);
  }

  let seen;
  try {
    const output = runTypescriptChild(
      join(ROOT, "scripts", "lib", "probe-guard-parse.mjs"),
      [SANDBOX, JSON.stringify([...REFUSED_SHAPE_PROBES]), JSON.stringify([...REFUSED_CALL_PROBES])],
      { cwd: ROOT, timeoutMs: CHILD_TIMEOUT_MS },
    );
    let parsed;
    try {
      parsed = JSON.parse(output);
    } catch {
      fail(`the probe guard's parse printed something other than one line of JSON:\n${output}`);
    }
    if (parsed === null) fail("the probe guard could not read consumer.ts from the sandbox project");
    else if (parsed !== undefined) {
      seen = { typed: new Set(parsed.typed), refused: new Set(parsed.refused), refusedCalls: new Set(parsed.refusedCalls) };
    }
  } catch (error) {
    const version = installedTypescriptVersion(ROOT);
    fail(
      `the probe guard could not load or run the TypeScript parser, typescript@${version}'s unstable API, ` +
        `which a TypeScript upgrade can move: ${why(error)}`,
    );
  }

  // The calls the run made, read only when it completed; a run that failed is reported above.
  if (called !== undefined) {
    const unprobed = (feeds ?? []).filter((name) => !called.has(name));
    if (unprobed.length > 0) {
      fail(
        `the consumer fixture never calls ${unprobed.join(", ")}: every make*Feed the packed @qadi/devtools root exports must be probed`,
      );
    }
    // A string value cannot be wrapped, so it counts when the compiled consumer names it beyond its import.
    const compiled = existsSync(join(SANDBOX, "out", "consumer.js")) ? readFileSync(join(SANDBOX, "out", "consumer.js"), "utf8") : "";
    // The emit has no comments (`removeComments`), and the text of a string is blanked too, so a name in an
    // `expect` title is no use. shortcut: a template literal's text is read as code, none in the consumer names a probe.
    const codeOnly = compiled.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
    const mentionedBeyondImport = (name) => (codeOnly.match(new RegExp(`\\b${name}\\b`, "g")) ?? []).length >= 2;
    const used = (name) => called.has(name) || (VALUE_PROBES.has(name) && mentionedBeyondImport(name));
    const devtoolsUncalled = DEVTOOLS_RUNTIME_PROBES.filter((name) => !used(name));
    if (devtoolsUncalled.length > 0) {
      fail(
        `the consumer fixture never calls ${devtoolsUncalled.join(", ")}: every devtools runtime probe of the packed @qadi/devtools root must be called by the run`,
      );
    }
    const httpUnused = HTTP_RUNTIME_PROBES.filter((name) => !used(name));
    if (httpUnused.length > 0) {
      fail(
        `the consumer fixture never uses ${httpUnused.join(", ")} when it runs: every runtime probe of the packed @qadi/http root must be called, or read, by the run`,
      );
    }
    const serverUnused = SERVER_RUNTIME_PROBES.filter((name) => !used(name));
    if (serverUnused.length > 0) {
      fail(
        `the consumer fixture never calls ${serverUnused.join(", ")} when it runs: every runtime probe of the packed @qadi/devtools/server entry must be called by the run`,
      );
    }
    const reactValuesUnused = REACT_VALUE_PROBES.filter((name) => !mentionedBeyondImport(name));
    if (reactValuesUnused.length > 0) {
      fail(
        `the consumer fixture never uses ${reactValuesUnused.join(", ")} beyond its import: every hook probe of the packed @qadi/react root must be named where the consumer reads it`,
      );
    }
    const unused = RUNTIME_PROBES.filter((name) => !used(name));
    if (unused.length > 0) {
      fail(
        `the consumer fixture never uses ${unused.join(", ")} when it runs: every runtime probe of the packed @qadi/core root must be called, or read, by the run`,
      );
    }
    const uncalled = REACT_RUNTIME_PROBES.filter((probe) => !called.has(probe));
    if (uncalled.length > 0) {
      fail(
        `the consumer fixture never makes the call ${uncalled.join(", ")} when it runs: hydrateDecisions of the packed @qadi/react root must be called through the atom set and through a value holding only hydrate`,
      );
    }
  }

  // No comparison runs against a parse that did not produce the fixture.
  if (seen !== undefined) {
    const untyped = TYPE_ONLY_PROBES.filter((name) => !seen.typed.has(name));
    if (untyped.length > 0) {
      fail(
        `the consumer fixture never declares a value typed ${untyped.join(", ")}: every type-only probe name must annotate a declared value outside a refused literal`,
      );
    }
    const unrefused = [...REFUSED_SHAPE_PROBES.keys()].filter((name) => !seen.refused.has(name));
    if (unrefused.length > 0) {
      fail(
        `the consumer fixture never refuses a literal typed ${unrefused.join(", ")}: every refused-shape probe name must annotate a literal whose property named by its refused member carries a @ts-expect-error`,
      );
    }
    const unrefusedCalls = [...REFUSED_CALL_PROBES].filter(([name]) => !seen.refusedCalls.has(name));
    if (unrefusedCalls.length > 0) {
      fail(
        `the consumer fixture never refuses ${unrefusedCalls.map(([name, member]) => `${name} on a value without ${member}`).join(", ")}: every refused-call probe must be a call whose first argument is an object literal with no property of that name, led by a @ts-expect-error`,
      );
    }
  }
}

// ---------------------------------------------------------------------------

if (failures.length > 0) {
  for (const failure of failures) console.error(`  ${failure}`);
  console.error(
    `\npackage-install: ${failures.length} failure(s) across ${installed.length} package(s).`,
  );
  console.error(`Sandbox kept in .package-check/ for inspection.`);
  process.exit(1);
}

rmSync(SANDBOX, { recursive: true, force: true });
console.log(
  `package-install: ${installed.length} package(s) pack, resolve and authorize ` +
    `(${runtimeExports} runtime export(s))`,
);
