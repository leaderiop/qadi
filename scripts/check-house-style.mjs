#!/usr/bin/env node
/**
 * Enforces the AGENTS.md rules that the linter cannot express.
 *
 * oxlint has no `no-restricted-syntax`, so the bans on async/await, raw
 * Promises, barrel `effect` imports and type assertions are checked here.
 * Deliberately dumb and deterministic: a regex sweep over production source.
 *
 * Scope: `no-type-assertion` and `no-non-null-assertion` run over
 * `packages/<pkg>/src` AND `packages/<pkg>/test` — AGENTS.md §6 states no test
 * exemption, and a read-only audit found the previous src-only scope was
 * silently hiding exactly the class of violation it names (54 casts, 21
 * non-null assertions, none of them written down as an EXEMPTIONS entry or
 * anywhere else — CCR-QD-105). Every other rule stays src-only, and that is a
 * considered split, not an oversight: `no-async`/`no-await`/`no-raw-promise`
 * are legitimate vitest/Testing-Library idiom in a test body (`await
 * waitFor(...)`, a timer-driven `it("...", async () => {...})`) that AGENTS.md
 * §6 never meant to reach, and `no-nondeterministic-time`'s regex cannot tell
 * `new Date()` (an ambient clock read) from `new Date("2026-01-01")` (a fixed
 * fixture value) — extending it as-is would fail on ordinary test fixtures,
 * not find a real violation. `no-extensionless-relative-import` has the same
 * problem in reverse: it fails `import manifest from "../package.json"`,
 * a real, correct import with no `.ts` extension to add. `SWITCH_BUDGET`,
 * `HAS_CUSTOM_BUDGET`, `UNTRACED_BUDGET`, `ANY_BUDGET` and `SCHEMA_ERROR_BUDGET`
 * below apply to every `src`-scope file, `features/step-definitions` included
 * (see "Scope beyond `packages`" below) — a `test`-scope file
 * (`packages/<pkg>/test`) never contributes to any of the five, since
 * `testScope`-only rules apply there and a vitest body's
 * `switch`/`hasCustom`/`Effect.fnUntraced`/`any`/`Schema.TaggedError` usage, if
 * one ever appeared, is not what any of the budgets track.
 * `DECISION_READ_BUDGET` is narrower still: `packages/*\/src` only, since a raw
 * `AsyncResult` read is a library-surface concern and a test reads one on
 * purpose to pin what `outcomeOf` makes of it. The seventh,
 * `PORT_DOUBLE_BUDGET`, is the reverse: test-scope only (`packages/<pkg>/test`,
 * `packages/<pkg>/bench`, `features/step-definitions`), because what it
 * guards is how a test describes a broken port. The eighth,
 * `METRIC_ID_LITERAL_BUDGET`, is test-scope too (`packages/<pkg>/test` and
 * `bench`); it and its two sibling metric rules are described where they run,
 * below (ADR-QD-123). The ninth, `AUDIT_HAND_LAYER_BUDGET`, has
 * `PORT_DOUBLE_BUDGET`'s scope and guards the same thing for the audit ports
 * (ARCH-62).
 * The tenth, `UNTRUSTED_DECODE_BUDGET`, is `packages/*\/src` only like
 * `DECISION_READ_BUDGET`, because a test decodes on purpose to pin what the
 * untrusted decoder makes of an input (ADR-QD-143).
 * The eleventh, `NOT_CALLABLE_PIN_BUDGET`, is test-scope over its own walk of
 * every file tstyche selects, because `collect()` skips `.tst.ts` files; a
 * negative type pin is counted there (ADR-QD-175).
 * The twelfth, `MODULE_STATE_BUDGET`, is `packages/*\/src` only: a `let` or `var`
 * binding declared outside every function and class body is state every caller in the
 * process shares, and a test's own is not library state (ADR-QD-184). Unlike the others
 * it reads each file's syntax tree (`scripts/lib/module-state-scan.mjs`) and not its
 * lines, so an indented declaration and each name of `let a, b` count; a `const` holding
 * a mutable container, a `static` class field, a `declare`d binding and anything a
 * function declares do not.
 * The thirteenth, `SPAN_KEY_LITERAL_BUDGET`, is test-scope like
 * `METRIC_ID_LITERAL_BUDGET` (`packages/<pkg>/test` and `bench`), and also walks
 * `features/features` and every type-test file tstyche selects; it and
 * `[span-key-source]` are described where they run, below (ADR-QD-188).
 * The fourteenth, `HYDRATION_SEAM_BUDGET`, is `packages/*\/src` only: the hydration
 * planners and their event emitters are named only in the hydration engine, the
 * event module and the seeded question, so no in-package caller can take a plan's
 * payload or seeds without its report (ADR-QD-206, AGENTS.md section 13). A count
 * is per file, so `[hydration-seam-calls]` also reads each entry point's own body
 * for its planner call and its emitter call.
 * The fifteenth, `AUDIT_ROW_RECORD_BUDGET`, is `packages/audit/src` only: the record
 * of the rows the audit codec made has one declaration, one write and one read, and
 * only the admission step asks the guard that reads it, so no host can record a row of
 * its own (ADR-QD-207, AGENTS.md section 6). Its counts are per file, so
 * `[audit-row-record-calls]` also reads the body of each function that writes, reads
 * or asks the record, and the rule reads the syntax tree and not the text.
 * The sixteenth, `GUARDED_STORE_CALL_BUDGET`, is `packages/audit/src` only: the audit breaker
 * is built, and an audit store call bounded, only by the guarded store call, so no second
 * caller can choose its own probe bound (AGENTS.md section 6).
 *
 * **`effect-ui-imports`** reads every module reach of `packages/{core,devtools,http,react,testing}/src`
 * and of `packages/effect-ui/{src,test}` from the syntax tree (`scripts/lib/signature-leaf-scan.mjs`:
 * an import, `import type`, `export … from`, `import()`, `require()`, an `import("…")` type and a
 * triple-slash reference, whatever the line break). The five sibling packages may reach no
 * `effect/ui*` module at all; `@qadi/effect-ui` may reach `effect/ui` and `effect/ui/testing` and no
 * other `effect/ui` path, and no specifier that is not a string literal. One allowance:
 * a file under `packages/effect-ui/test/hydration/` may also reach `effect/ui/html` and
 * `effect/ui/html/testing`, because only the html testing module adopts a server render
 * (ADR-QD-230, AGENTS.md section 13a). A specifier is compared whole: `effect/uikit` is not under
 * `effect/ui`. The companion `effect-ui-no-run-sync` is a line rule scoped by `under`. Both
 * carry planted self-tests.
 *
 * **`devtools-ui-imports`** reads every module reach of `packages/devtools-ui/{src,test}` from the same
 * syntax tree and holds each directory of the island to its own import set, so the headless state and
 * lens code reaches neither React nor `effect/ui*`, the React wrapper reaches `react` only, the Effect UI
 * wrapper reaches `effect/ui` and, as a namespace import for the time-travel layer, `effect/ui/html` (ADR-QD-246),
 * and every other file reaches neither. The rows are matched
 * first-match-wins from the longest path prefix, a specifier is compared whole, and a specifier that is
 * not a string literal is refused in every row. It fails when its walk of `src` finds no file or its scan
 * cannot run, and it carries planted self-tests in both directions (BEH-QD-935, INV-QD-478, AGENTS.md
 * section 13b). Its `src/sandbox/` row, and the tests beside it, hold the sandbox controller to the headless set of `state/`
 * (no `react*`, no `effect/ui*`), as its `src/banner/` row holds the banner's framework-free host. The `@qadi/effect-ui` root, an optional peer of the island, is reached by `src/effect-ui/`
 * and `test/effect-ui/` alone and by no path under it (ADR-QD-248). Its `src/dock/` row is the renderer's, from the spike's verdict: `react` and
 * `react-dom/client` only, no `effect/ui*`. Three test directories have a row of their own, because a test
 * of a wrapper drives its framework: `test/react/` reaches `react`, `react-dom/client` and
 * `@testing-library/react`, `test/effect-ui/` the four `effect/ui` modules a test may name and no React, and
 * `test/host-kinds/`, the one test that renders every host kind, the union of both. Every other test
 * directory follows its source directory's row and gains nothing: no `@testing-library/*` and no `effect/ui*`
 * module beyond what that row allows.
 *
 * **`cli-imports`** reads every module reach of `packages/cli/{src,bin,island,test}` from the same syntax tree and
 * holds each directory to its own closed import set: `src/` reaches `effect/*` namespaces (no `effect/ui*`),
 * `@qadi/core`, `@qadi/http`, `@qadi/devtools` and relative `.ts` paths inside `src/` and nothing else, so no Node
 * built-in and no platform runtime enters it; `bin/`, the one runtime file, reaches `@effect/platform-node`
 * subpaths (never the root barrel), `effect/*` namespaces, relative paths into `src/`, and
 * a `node:*` module only where `CLI_BIN_BUDGET` counts it; `island/`, the browser entry of the page it serves, reaches `effect/*`
 * namespaces (no `effect/ui*`), `@qadi/core`, `@qadi/devtools` and the `@qadi/devtools-ui` root, each by its root and no path under
 * it, and relative `.ts` paths inside `island/`, with `vite` in `vite.config.ts` alone, so no Node built-in, no framework and no
 * development-only subpath can enter the production page; `test/` also reaches `@effect/vitest`, `vitest`, `node:*`,
 * the platform subpaths and `@qadi/devtools/server`, which the fixture upstream serves a real `devtoolsServer` from. A specifier that is not a string literal is refused in every row. It fails when its
 * walk of `src` finds no file or its scan cannot run, and it carries planted self-tests in both directions
 * (BEH-QD-1043, INV-QD-506, AGENTS.md section 13c). `CLI_BIN_BUDGET` counts the bin's `node:*` reaches per
 * file, checked in both directions with a names guard and a check against section 13c's table, and
 * `POLICY_WALK_PREFIXES` covers `packages/cli/src/` with no budget row, so the CLI cannot walk a policy.
 *
 * **`sandbox-dev-only`** reads every module reach of `packages/{devtools-ui,react,effect-ui}/{src,test}` from the same
 * syntax tree and refuses any reach whose specifier ends in a `Sandbox…Live` module (`SandboxLive`, `SandboxSeamLive`)
 * or in `JoinsLive`, the island's live joins, which `#joins` reaches as `#sandbox` reaches the sandbox (ADR-QD-249),
 * with or without an extension, and any reach whose specifier is not a string literal. A live sandbox module is
 * reached only through the package `imports` specifier `#sandbox`, which a production condition resolves to an off
 * module; the one allowance is a test of a package naming a live module of its own `src/` by a relative path, to
 * unit-test it. It fails when its walk finds no file or its scan cannot run, and every run plants a relative `.ts`
 * import, a `.js` import, a dynamic `import()` and a re-export that it must refuse, and the `#sandbox` form and a
 * same-package test import that it must accept (ADR-QD-248, INV-QD-501, T-126-14, AGENTS.md section 13b).
 *
 * **`devtools-ui-renderer`** reads the syntax tree of every file under `packages/devtools-ui/src/dock/`
 * (`scripts/lib/renderer-sink-scan.mjs`) and refuses an identifier `runSync` (and `runSyncExit`,
 * `runSyncWith`, `runSyncExitWith`), `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
 * `dangerouslySetInnerHTML`, `setHTMLUnsafe`, `parseHTMLUnsafe`, `srcdoc` or `createContextualFragment`;
 * one of the HTML names as the string index of an element access, an object-literal key (quoted or
 * computed) or a string argument of `Reflect.*`, `set`, `defineProperty` or `setAttribute`; and a
 * `document.write` or `document.writeln` call. A comment or any other string names nothing. It fails when its walk finds no
 * file or its scan cannot run, and carries planted self-tests in both directions (INV-QD-478).
 *
 * **`dock-panel-words`** reads the syntax tree of every `.ts` and `.tsx` file under `packages/devtools-ui/src/dock/` (the walk is the list, so a
 * new panel is read the day it is written; `[dock-panel-words-walk]` fails when it stops short of a file it must read)
 * (`scripts/lib/panel-words-scan.mjs`), and refuses an ASCII letter in JSX text, in a string or template that is a JSX child
 * (directly or as a branch of a conditional or logical expression, behind `as`, `satisfies` or `!`), and in the string value of
 * `aria-label`, `aria-description`, `title`, `placeholder`, `alt`, `label` or a component's `group`, `all`, `heading` or `idLabel`;
 * a module-level `const` that is directly a string of letters only (`const LENS = "Lens"`, read in every dock file, `.ts` included);
 * and, in any file, a string that reads as a sentence or a label of several words. So a panel's English words live in
 * `@qadi/devtools`' text modules and the panel paints them as text nodes (ADR-QD-248 section i., INV-QD-478). Punctuation and glyphs are
 * not words. A walk that finds no file is `[dock-panel-words-missing]`, a scan that cannot run is `[dock-panel-words-scan]`, and every
 * run plants one violation per form and one accepted form each, failing `[dock-panel-words-self-test]` when the reading disagrees
 * with a plant.
 *
 * **`state-words`** gives every `.ts` file under `packages/devtools-ui/src/state/` the one form of the scan above that needs no JSX: a
 * string that reads as a sentence or a label of several words (a one-word label is a key by its text and is held by review, so the
 * module-level const form is not read there). It fails `[state-words-missing]` when its walk finds no file, and plants violations and
 * accepted controls on every run (`[state-words-self-test]`).
 *
 * **`e2e-waits`** reads the syntax tree (`scripts/lib/e2e-waits-scan.mjs`) of every file under an example's `e2e/` directory and every
 * `playwright*.config.ts` of an example (the one rule that reads the examples' code), and refuses `networkidle` in any string or template
 * part, a `waitForTimeout` outside a function bound to `quietFor`, a `setTimeout` or `setInterval` there too, a `retries` whose value
 * is not the numeric literal `0`, and any `retries` set per project or through `test.describe.configure`, even at zero (ADR-QD-251). The
 * `waitForTimeout`s and timers inside `quietFor` are counted per file against `E2E_QUIET_BUDGET` (AGENTS.md section 6), checked in
 * both directions (`[e2e-waits-table]`), and every run plants one violation of each form and five controls (`[e2e-waits-self-check]`).
 *
 * **`credential-on-argv`** reads every `README.md` under `packages/` and `examples/` and every `.md` and `.mdx` under
 * `apps/website/src/content/docs/` from text (`scripts/lib/credential-argv-scan.mjs`) and refuses a documented `qadi` (or `npx @qadi/cli`)
 * command, of a fenced block or an inline code span, whose argv holds a `--header` naming one of the CLI's own `CREDENTIAL_HEADERS` (read from
 * `packages/cli/src/Credentials.ts`) or a URL with userinfo, the two things the CLI refuses (`CredentialOnArgv`, `CredentialInUrl`). A header
 * passed through `QADI_HEADERS` and a variable filled by `read -rs` are not on argv. A walk that finds no file or no `qadi` command is
 * `[credential-on-argv-walk]`, and every run plants violations and accepted controls (`[credential-on-argv-self-check]`) (CCR-QD-627, AGENTS.md
 * section 13c). It runs inside this gate, so `pnpm check`'s steps do not change.
 *
 * **`axe-judge-copies`** compares the two copies of the e2e axe helper (`examples/plain-page/e2e/support/Axe.ts` and
 * `examples/effect-ui-newsroom/e2e/support/Axe.ts`, which share no package) between their `qadi-axe-judge` marker lines: the two sections
 * (the helpers with the accepted-row table, and the incomplete-result loop of `violationsIn`) must be byte-identical, so an undecided node
 * is decided alike in both (INV-QD-517). A copy with another count of sections, or a marker with no partner, is refused, and every run
 * plants pairs that agree and pairs that do not (`[axe-judge-copies-self-check]`).
 *
 * **`effect-ui-hydration-counts`** is an allow-list: in `packages/effect-ui/src` only
 * `HydrationCounts.ts` (its one `EXEMPTIONS` entry) may name core's five hydration counters, which
 * it writes to the default registry the dock reads, so an on-fiber write cannot detach the reader
 * (ADR-QD-240, ADR-QD-052). It carries planted self-tests in both directions.
 *
 * The three whole-file, cross-line-break checks below (`no-prefixed-error-tag`,
 * `no-catchtags-object-form`, `no-named-effect-submodule-import`) already run
 * over the merged src+test file list — unlike the per-line rules above, none of
 * them has a legitimate test-only form, so there was no reason to hold them
 * back once the file list included tests. Verified free: zero matches in any
 * test file at the time this scope changed.
 *
 * **`no-ambient-console`** is a plain rule over `src` scope with one exempt
 * file, `packages/react/src/DeveloperSignals.ts` (ADR-QD-041): no other library
 * module writes to the console or reads `process.env`. Its exemption, like every
 * `EXEMPTIONS` entry, must name a file that exists (`[stale-exemption]`).
 *
 * **Scope beyond `packages`.** `pnpm-workspace.yaml` lists `features`,
 * `examples/*` and `apps/*` as workspace members too, and only `features/
 * step-definitions` is scanned here (as a test-scoped tree, alongside
 * `packages/<pkg>/test`). That is a deliberate, considered split rather than
 * an oversight of the same shape CCR-QD-105 already found and fixed once for
 * `packages/<pkg>/test`:
 *
 *   - `features/step-definitions` implements the BDD acceptance suite
 *     against `@qadi/core`'s own public API — it is library-adjacent code
 *     this repository owns, written to the same AGENTS.md conventions
 *     (`Effect.fn`, no `switch` on a dispatch, `hasCustom` as a reviewed
 *     escape hatch), and a violation there hides in acceptance tests the
 *     same way one hid in `packages/<pkg>/test` before CCR-QD-105.
 *   - `examples/*` and `apps/*` are deliberately **not** scanned. They are
 *     consumer-facing code — a Next.js app, an Effect UI app and an Astro site — that
 *     legitimately uses idioms AGENTS.md bans everywhere else in this
 *     repository (`async`/`await` route handlers, `new Date()` in a blog
 *     frontmatter helper, framework-mandated `switch`es): a stranger
 *     consuming the published packages, not this library's own
 *     implementation. `examples/nextjs-newsroom` and `examples/effect-ui-newsroom`
 *     are exercised instead by `pnpm --filter @qadi/example-nextjs check`
 *     (step 15 of `pnpm check`), `pnpm --filter @qadi/example-effect-ui check`
 *     (step 16) and `pnpm --filter @qadi/example-plain-page check` (step 17), and `apps/website` by `node scripts/check-website-build.mjs`
 *     (step 30) — each holds its code to its own toolchain's rules, not this
 *     library's. `e2e-waits` is the one rule that reads `examples/*` (their
 *     `e2e/` trees and Playwright configs), because an e2e wait is a property
 *     of the gate, not of the consumer code the examples otherwise are.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { credentialsOnArgv, qadiCommandCount } from "./lib/credential-argv-scan.mjs";
import { planningIdComments, planningIdTitles } from "./lib/planning-id-scan.mjs";
import { RAW_DECISION_READ } from "./lib/raw-decision-read.mjs";
import { CHARACTERISATION, walkTypeTests } from "./lib/type-tests.mjs";
import {
  failureCause,
  installedTypescriptVersion,
  runTypescriptChild,
} from "./lib/typescript-server-child.mjs";

const ROOT = new URL("..", import.meta.url).pathname;

/**
 * `raw: true` tests the unstripped line. Needed for rules that match inside
 * string literals (import specifiers), which `strip()` blanks out.
 *
 * Every rule here (`no-type-assertion` and `no-non-null-assertion` included)
 * matches one physical source line at a time (see the `lines.forEach` loop
 * below). AGENTS.md §17 documents this codebase's own convention of
 * hand-wrapping long lines at ~90 columns rather than reformatting, so an
 * `as <Type>` or a trailing `!` whose keyword and operand a hand-wrap splits
 * across two lines is invisible to these two rules — the opening line ends in
 * a bare `as` with no operand for the pattern to match, and the continuation
 * line carries no `as`/`!` token at all. No file today does this (241 files
 * scan clean), so this is a structural blind spot in the mechanism, not a
 * live bypass — a future reviewer should not assume line-by-line regex
 * matching here is exhaustive.
 *
 * **Tried and reverted, not merely theorized.** `no-catchtags-object-form` and
 * `no-named-effect-submodule-import` closed this identical blind spot by
 * moving to a whole-file, cross-line regex (CCR-QD-104), and porting
 * `no-type-assertion`/`no-non-null-assertion` the same way was tried directly
 * against this repository's real tree. Both conversions produced live false
 * positives rather than closing a live gap: joining stripped lines with their
 * newlines intact — so `\s+` bridges a hand-wrapped split the same way it
 * already bridges ordinary whitespace — also lets `\bas\s+[A-Za-z_$]` match
 * ordinary English prose spanning a line break in JSX text content
 * (`packages/devtools/src/react/PolicyExplorer.tsx`: "...so it fills
 * as\n  decisions arrive..." is not a `strip()`-blankable string literal, so
 * nothing distinguishes it from `value as\n  SomeType`), and loosening
 * `no-non-null-assertion`'s lookbehind to tolerate the same gap matches
 * `return\n  !ok` — an ordinary logical NOT starting the next line, not a
 * split non-null assertion — because the identifier ending the *previous*,
 * unrelated word (`return`'s `n`) satisfies the lookbehind just as well as a
 * real operand would. `no-catchtags-object-form`'s `\.catchTags\s*\(\s*\{` and
 * `no-named-effect-submodule-import`'s `import\s+\{...\}\s+from "effect/…"`
 * never faced this because both match multi-token syntactic shapes with no
 * English-prose or single-operator homograph; `as`/`!` are exactly the two
 * bans built from a common word and a common operator, which is why — unlike
 * those two — they stay per-line rather than getting the same conversion.
 *
 * `files`, when present, scopes a rule to exactly those repo-relative paths, `under`
 * to the paths that start with that prefix, and `skipLineComments` makes a `raw` rule
 * ignore a line that is only a comment: a `//` line, or a `*` line inside a block comment.
 *
 * @type {ReadonlyArray<{ id: string, re: RegExp, message: string, raw?: boolean, testScope?: boolean, files?: ReadonlyArray<string>, under?: string, skipLineComments?: boolean }>}
 */
const RULES = [
  {
    id: "no-async",
    re: /\basync\s+(?:function\b|\(|[A-Za-z_$][\w$]*\s*(?:=>|\())/,
    message: "No async functions — use Effect.fn(function* ...).",
  },
  {
    id: "no-await",
    re: /(^|[^.\w])await\s/,
    message: "No await — use yield* inside Effect.gen/Effect.fn.",
  },
  {
    id: "no-raw-promise",
    // The type-argument branch matters: `new Promise<void>(...)` is the form
    // that actually gets written, and without it the rule passes everything.
    re: /\bnew\s+Promise\s*(?:<[^>]*>)?\s*\(|\.then\s*\(/,
    message: "No raw Promises — use Effect.",
  },
  {
    id: "no-barrel-effect-import",
    re: /from\s+["']effect["']/,
    message: 'Import submodules: import * as Effect from "effect/Effect".',
    raw: true,
  },
  {
    id: "no-type-assertion",
    // Matches any `as <Type>` assertion, `as const` excepted — AGENTS.md §6 bans
    // `as` outright, not just the any/unknown/never forms. `{`/`[` catch a cast
    // to an inline object or tuple type (`as { id: string }`, `as [string,
    // number]`), which a named-identifier-only class would silently miss.
    // Import/export rename clauses (`import { assert as assertCore } from
    // "..."`) use the same `as` keyword for something else entirely, so they're
    // exempted below rather than matched here — this regex alone can't tell the
    // two apart.
    re: /\bas\s+(?!const\b)(?:[A-Za-z_$]|[([{])/,
    message: "No type assertions — fix the underlying type.",
    testScope: true,
  },
  {
    id: "no-nondeterministic-time",
    re: /\bDate\.now\s*\(|\bnew\s+Date\s*\(|performance\.now\s*\(/,
    message: "No ambient clocks — use Clock/DateTime so traces are testable.",
  },
  {
    id: "no-ambient-uuid",
    re: /crypto\.randomUUID\s*\(/,
    message: "No ambient UUIDs — use the EvaluationId service.",
  },
  {
    id: "no-ambient-console",
    // `console` and `process.env` are ambient globals, and every developer signal
    // `@qadi/react` raises reaches the console through one module,
    // `packages/react/src/DeveloperSignals.ts` (ADR-QD-041). The confinement was
    // a convention until it leaked once, through `QadiProvider`'s three direct
    // `console.warn` calls (DA-06, ticket 153), and nobody noticed. A plain rule,
    // not a budget: zero exceptions outside the one exempted module. Runs on the
    // stripped line, so prose that mentions `console.warn` never trips it, and
    // not `testScope`: tests spy on `console` legitimately.
    re: /\bconsole\s*\.|\bprocess\.env\b|\btypeof\s+process\b/,
    message:
      "Developer signals go through @qadi/react's DeveloperSignals.ts (ADR-QD-041); a library module never writes to the console or reads process.env.",
  },
  {
    id: "no-non-null-assertion",
    // `x!` — an identifier or a closing `)`/`]` immediately followed by `!`,
    // not itself followed by `=` (which rules out `!=`/`!==`, tokenized as one
    // operator, never a non-null assertion in that position). A leading unary
    // `!x` never matches: there is no operand-ending character immediately
    // before it for the lookbehind to anchor on.
    //
    // Deliberately NOT an allow-list of what can follow `!` (`;`, `.`, `)`,
    // end of line, …): a non-null assertion can be followed by *any* binary
    // operator too — `x! + 1`, `x! && y`, `x! < 5` — and an allow-list that
    // enumerates punctuation misses exactly those, silently passing the gate
    // this rule exists to close (found by code review, not by symptom).
    re: /(?<=[A-Za-z0-9_)\]])!(?!=)/,
    message: "No non-null assertions — fix the type (AGENTS.md §6).",
    testScope: true,
  },
  {
    id: "no-extensionless-relative-import",
    re: /from\s+["']\.\.?\/[^"']*(?<!\.ts)(?<!\.tsx)["']/,
    message: "Relative imports need an explicit .ts/.tsx extension.",
    raw: true,
  },
  {
    id: "no-legacy-service-api",
    re: /\bContext\.(?:Tag|GenericTag|Reference)\b|\bEffect\.Service\b/,
    message: "Use Context.Service, never Effect.Service/Context.Tag/GenericTag/Reference.",
  },
  {
    id: "no-static-layer-or-default",
    // `.Default` here means the `Effect.Service`-derived static accessor this
    // rule exists to forbid. AGENTS.md §3 also sanctions naming a plain,
    // standalone layer `Default` ("the layer of a namespace-imported
    // module") — if one were ever read back as `ModuleName.Default` rather
    // than destructured on import, this regex cannot tell the two apart and
    // would flag the sanctioned form. Latent, not live: no such usage exists
    // today (`grep -rn "\.Default\b" packages/*/src packages/*/test` is
    // empty). The rule is deliberately left broad rather than narrowed to a
    // heuristic that could itself miss the real `XxxService.Default` case —
    // a future namespace-imported `Default` layer should destructure it on
    // import (`import { Default } from "./Foo.ts"`) to stay outside this
    // pattern entirely.
    re: /\bstatic\s+layer\b|\.Default\b/,
    message: 'No "static layer" or ".Default" on a service — layers are standalone consts.',
  },
  {
    id: "no-schema-tagged-error-class",
    re: /\bTaggedErrorClass\b/,
    message: "Use Data.TaggedError, not Schema.TaggedErrorClass.",
  },
  // no-prefixed-error-tag lives outside this array, as a whole-file regex —
  // see below. A per-line rule here would miss a tag string on the line after
  // `Data.TaggedError(`, which is how most of Errors.ts is actually formatted.
  {
    id: "no-effect-ordie",
    // The die-producing family, not just the bare call: `Effect.orDieWith(...)`
    // performs the identical fail-to-defect conversion with a message
    // function, and a name-only `\bEffect\.orDie\b` boundary match does not
    // see it (found by review, not by a live violation — grep across
    // packages finds `orDie` only in comments and tests today).
    re: /\bEffect\.orDie(?:With)?\b/,
    message: "Never Effect.orDie/orDieWith in evaluation/enforcement paths — a decision must not become a defect.",
  },
  {
    id: "no-node-fs-import",
    // Both the `node:`-prefixed and legacy unprefixed specifiers reach the
    // identical banned API, as does the `/promises` subpath — `"fs"` and
    // `"node:fs/promises"` were previously invisible to this rule despite
    // being the same violation AGENTS.md §6 bans.
    re: /from\s+["'](?:node:)?fs(?:\/promises)?["']/,
    message: "Use the FileSystem service, not node:fs (or node:fs/promises) directly.",
    raw: true,
  },
  {
    id: "no-node-builtin-import",
    // Qadi is an Effect-native library for any JavaScript runtime (browsers, edge
    // workers, Deno, Bun, Node), so its package source names no Node built-in: an
    // Effect platform service or a runtime-neutral API does the job instead. Every
    // `node:` specifier, and the bare spellings of the built-ins, in a static or
    // dynamic import, an `export … from` or a `require`. `under` keeps it off
    // `features/step-definitions`, which run on Node by design (`node:assert`). The
    // rule reads one line at a time, so a specifier written on the line after
    // `from` is out of its reach.
    re: /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s*)["'](?:node:[^"']+|(?:assert|async_hooks|buffer|child_process|cluster|console|constants|crypto|dgram|diagnostics_channel|dns|domain|events|fs|http|http2|https|inspector|module|net|os|path|perf_hooks|process|punycode|querystring|readline|repl|stream|string_decoder|sys|timers|trace_events|tls|tty|url|util|v8|vm|wasi|worker_threads|zlib)(?:\/[^"']*)?)["']/,
    message:
      "Qadi runs on any JavaScript runtime: no Node built-in in package source. Use an Effect platform service (FileSystem, Path, …) or a runtime-neutral API.",
    raw: true,
    skipLineComments: true,
    under: "packages/",
  },
  {
    id: "effect-ui-no-run-sync",
    // A component's work runs on the host's fiber, never synchronously on a fresh one, so
    // `runSync` (`Effect.runSync`, `Runtime.runSync`, an import of the name) is refused in
    // the binding's source. `under` scopes it; a token is enough, so it is a line rule and
    // not part of `effect-ui-imports`' syntax-tree reading.
    re: /\brunSync\b/,
    message:
      "@qadi/effect-ui never runs an Effect synchronously: a component's work runs on the host's fiber (BEH-QD-889, AGENTS.md section 13a).",
    raw: true,
    skipLineComments: true,
    under: "packages/effect-ui/src/",
  },
  {
    id: "effect-ui-hydration-counts",
    // Core's five hydration counters are written by one effect-ui module, `HydrationCounts.ts`
    // (its `EXEMPTIONS` entry), into the default registry the dock reads (ADR-QD-240). A
    // second module naming one is a second write path, and an on-fiber `Metric.update` there
    // would land in whatever `MetricRegistry` the fiber carries and detach the reader. A
    // line rule over the raw text, so a name on a line of its own in a multi-line import is
    // caught; a comment may name one.
    re: /\bhydration(?:Dehydrated|Seeded|Dropped|Rechecks|Mismatches)Total\b/,
    message:
      "Core's five hydration counters are written only by packages/effect-ui/src/HydrationCounts.ts, into the default registry the dock reads (ADR-QD-240). Call countDehydrated, countSeeded, countDropped, countRecheck or countMismatch.",
    raw: true,
    skipLineComments: true,
    under: "packages/effect-ui/src/",
  },
  {
    id: "no-refusal-annotation-outside-core",
    // A refused record's path and annotations are read once, in
    // `packages/core/src/JsonRefusal.ts` (`encodeRefusalPath`,
    // `encodeRefusalAnnotations`) and, for the decode side, in
    // `packages/core/src/SinkWire.ts` (`decodeRefusalAnnotations`), and reported once
    // (`reportEncodeRefusal`). Three adapters each rebuilt the same three
    // keys and a `"path" in` check before ARCH-25, and the second copy arrived
    // through review ("mirrors the stream route"). A plain rule, not a budget:
    // zero exceptions outside the one exempted module. Test files are not
    // scanned by non-`testScope` rules, so tests may assert the keys.
    re: /"qadi\.(?:refusal|path)"|"path"\s+in\s/,
    message:
      'A refusal is read through @qadi/core (encodeRefusalAnnotations / decodeRefusalAnnotations / encodeRefusalPath / reportEncodeRefusal), not by restating "qadi.refusal", "qadi.path" or a `"path" in` check.',
    raw: true,
  },
  {
    id: "no-decision-constructor-outside-decision",
    // A `Decision` is built from its trace by `makeDecision`
    // (`packages/core/src/Decision.ts`, ARCH-32): its verdict, `visibleFields`,
    // `obligations` and `reason` are readings of the trace root, and `Allow`'s
    // and `Deny`'s constructors take a stamp and a trace and derive them. Two
    // modules (`Evaluate.ts`, `DecisionWire.ts`) each filled those fields by
    // hand and nothing compared them. A plain rule, not a budget: zero
    // exceptions outside the one exempted module, and test files are not
    // scanned, so a fixture may still write `new Allow({ ...stamp, trace })`.
    re: /\bnew\s+(?:Allow|Deny)\s*\(/,
    message:
      "A Decision is built from its trace by makeDecision (packages/core/src/Decision.ts), never field by field.",
    raw: true,
  },
  {
    id: "no-port-span-key-literals",
    // A port span's keys are stated once, in the port's description
    // (`PortDescription.attributes`, ARCH-21): `PortAccess.ts` writes through
    // it, the retrying wrappers write `qadi.attempts` through `attemptsStruct`,
    // and `@qadi/devtools`' collector reads through `decodePortSpan`. A
    // `"qadi.<key>"` literal in any of the three is a fourth spelling, and the
    // writer and the reader drifted twice while each spelled their own (a
    // signature span's `qadi.scope`/`qadi.resource_id` and every retried call's
    // `qadi.attempts` were written and never read). A fixed file list with zero
    // allowed, not a counted budget: nothing here is an exception to be
    // measured. Span *names* are not literals in these files (they come from
    // `d.span`), and a `//` comment may name a key.
    files: [
      "packages/core/src/PortAccess.ts",
      "packages/core/src/PortDerivation.ts",
      "packages/devtools/src/model/PortCalls.ts",
    ],
    skipLineComments: true,
    re: /["'`]qadi\.[a-z_]+["'`]/,
    message:
      "A port span's keys are stated once, in its description (`attributes`). Write through `annotateQuestion`/`annotateAnswer`/`attemptsStruct` and read through `decodePortSpan`; do not spell a `qadi.<key>` here.",
    raw: true,
  },
  {
    id: "react-free-write-side",
    // The gate write side is core's registry contract (`GateRegistry.ts`, which every
    // binding registers into), react's `GateWriter.ts`, the lower layer both
    // `useGate.ts` and the atom set stand on, and effect-ui's `GateRegistration.ts`, the
    // one module a mounted `Can` or `Cannot` registers through (ADR-QD-239, ADR-QD-140,
    // ADR-QD-240). A React import
    // into any of them is a layering break no
    // behaviour test sees, and this rule alone holds the claim that the leaf is
    // React-free. A fixed file list with zero allowed, and a raw per-line
    // pattern over `from` and `import` (a static, side-effect, multi-line or
    // dynamic form each carries one of the two words and the quoted specifier on
    // one line), so a `//` comment naming a module is not exempt: the rule reads
    // every line of the file.
    files: [
      "packages/core/src/GateRegistry.ts",
      "packages/react/src/GateWriter.ts",
      "packages/effect-ui/src/GateRegistration.ts",
    ],
    re: /\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`](?:react|react-dom|@effect\/atom-react)(?:\/[^"'`]*)?["'`]/,
    message:
      "The gate write side is React-free (ADR-QD-140, ADR-QD-239, ADR-QD-240): GateRegistry.ts, GateWriter.ts and GateRegistration.ts import nothing from react, react-dom or @effect/atom-react. React-aware code belongs in useGate.ts or a component module.",
    raw: true,
  },
  {
    id: "signature-row-leaf",
    // `SignatureMatch.ts` is the leaf both the signature span's `disclose` and the
    // verdict row import, and it imports only the types of `Policy.ts` and
    // `Signature.ts`. `pnpm circular` finds a cycle only once a loop closes, and a
    // forward import of a port module or of `LeafNeeds.ts` closes none, yet it
    // stops the module being a leaf, so this rule holds the import list itself. A
    // fixed one-file list, and an allow-list read line by line over the raw text:
    // every line carrying `from` or `import` before a quoted specifier is refused
    // unless the whole line is a single-line `import type` of one of the two
    // modules, so a value, re-export, side-effect, multi-line, dynamic or
    // template-literal form fails closed, and a `//` comment naming a module is
    // not exempt. A line-by-line pattern cannot see a specifier on a different
    // line from its `from` or `import(`, so the file is read as a whole too, twice
    // and independently: `signatureLeafReaches`, near the self-test below, reads its
    // text, and `scripts/lib/signature-leaf-scan.mjs` reads its syntax tree, which a
    // regex literal holding a quote cannot hide an import from.
    files: ["packages/core/src/SignatureMatch.ts"],
    re: /^(?!import type \{[^}]*\} from "\.\/(?:Policy|Signature)\.ts";$).*\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`]/,
    message:
      "SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.",
    raw: true,
  },
  {
    id: "gate-registry-leaf",
    // `GateRegistry.ts` is the contract every binding registers into, and it imports `effect`
    // namespaces, `GateState.ts`, `PolicyCatalog.ts` and `PortKey.ts`, and the types of
    // `Policy.ts` and `Resource.ts`, and nothing else (ADR-QD-239, ADR-QD-140). `pnpm
    // circular` finds a cycle only once a loop closes, and a forward import of a port or
    // evaluation module closes none, yet it stops the module being a leaf, so this rule
    // holds the import list itself. Built like `signature-row-leaf`: a fixed one-file list,
    // an allow-list over the raw text (every line carrying `from` or `import` before a
    // quoted specifier is refused unless the whole line is one allowed single-line import),
    // and the file read as a whole through `scripts/lib/signature-leaf-scan.mjs`, below.
    files: ["packages/core/src/GateRegistry.ts"],
    re: /^(?!(?:import \* as \w+ from "effect\/\w+";|import (?:type )?\{[^}]*\} from "\.\/(?:GateState|PolicyCatalog|PortKey)\.ts";|import type \{[^}]*\} from "\.\/(?:Policy|Resource)\.ts";)$).*\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`]/,
    message:
      "GateRegistry.ts is a leaf that imports only `effect/*` namespaces, GateState.ts, PolicyCatalog.ts, PortKey.ts and the types of Policy.ts and Resource.ts, each as a single-line import. Another core module imported here passes `pnpm circular` and still ends the leaf.",
    raw: true,
  },
  {
    id: "no-effect-either",
    re: /from\s+["']effect\/Either["']|\bEffect\.either\b/,
    message: "Use Effect.result + Result.isSuccess/isFailure, not Effect.either/effect/Either.",
    raw: true,
  },
];

/** A line that is only a `//` comment or a `*` line inside a block comment, which a `skipLineComments` rule ignores. */
const isCommentOnlyLine = (raw) => {
  const text = raw.trimStart();
  return text.startsWith("//") || text.startsWith("*");
};

/**
 * Files exempt from specific rules, with the reason.
 *
 * A service that exists precisely to encapsulate a nondeterministic call is the
 * sanctioned place to make it. Keeping the exemption to one named file means
 * the boundary stays visible rather than dissolving into convention.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const EXEMPTIONS = {
  "packages/core/src/Decision.ts": ["no-decision-constructor-outside-decision"],
  "packages/core/src/JsonRefusal.ts": ["no-refusal-annotation-outside-core"],
  // The decode side's annotation key, stated once beside `DecodeRefusal` by
  // `decodeRefusalAnnotations` (ADR-QD-153).
  "packages/core/src/SinkWire.ts": ["no-refusal-annotation-outside-core"],
  "packages/core/src/EvaluationId.ts": ["no-ambient-uuid"],
  // The one module that writes to the console or reads `process.env`: every
  // developer signal `@qadi/react` raises, including `QadiProvider`'s three,
  // goes through it (ADR-QD-041). An exemption naming a file that does not exist
  // fails the gate (`[stale-exemption]` below), so a rename cannot silently
  // ungate the new name.
  "packages/react/src/DeveloperSignals.ts": ["no-ambient-console"],
  // The one effect-ui module that names core's five hydration counters (ADR-QD-240).
  "packages/effect-ui/src/HydrationCounts.ts": ["effect-ui-hydration-counts"],
};

/**
 * Deliberate `switch` statements, by file and exact count (AGENTS.md §5a).
 *
 * A **count** rather than a per-file pass, because a blanket exemption would let
 * the next `switch` into an already-exempt file unseen — and both files that
 * hold one are the two hottest in the library, so they are exactly where one
 * would be added. Any deviation fails, in both directions: one *fewer* means a
 * dispatcher was converted to `Match` and §5a now overstates the exceptions,
 * which is a documentation change this gate should insist on rather than allow.
 *
 * The three here all dispatch once per policy node or matcher node per
 * evaluation — and in `filter` and `decideSubjects`, once per element on top of
 * that — with handlers closing over per-call state, so the matcher cannot be
 * hoisted to module scope the way §5a's preferred form requires. **Now
 * measured** (`packages/core/bench/Dispatch.bench.ts`, ADR-QD-034, AGENTS.md
 * §5a): a `switch` is 1.6–2.4× faster than a hoisted `Match` whose arms return
 * a closure at the dispatch site, and 3.5–7.7× faster than a `Match.value`
 * rebuilt per call — the form a naive conversion produces — so the exception
 * stands on a measured cost, not an absent one.
 *
 * @type {Readonly<Record<string, number>>}
 */
const SWITCH_BUDGET = {
  // `evaluateNode` on `policy._tag`. (`mergeFields` on the `FieldStrategy`
  // literal union was the second until ARCH-12 replaced it with
  // `FieldLattice.ts`'s own-property law table, measured first: ADR-QD-092.)
  "packages/core/src/Walk.ts": 1,
  // `judgeMatcher` on `self._tag` (it hosted in `evaluateMatcher` until
  // ARCH-08 T8, which made `evaluateMatcher` its one-line adapter), and
  // `resolveRef` on `ref._tag`.
  "packages/core/src/Matcher.ts": 2,
};

const SWITCH = /\bswitch\s*\(/;

/**
 * The function names AGENTS.md §5a's table names for each `SWITCH_BUDGET`
 * file — checked to still exist verbatim (BS-06): a pure count cannot see a
 * rename, only a change in how many `switch`es there are, so `evaluateNode`
 * renamed to something else would leave `SWITCH_BUDGET` satisfied while
 * AGENTS.md §5a's table quietly points at a symbol that no longer exists.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const SWITCH_BUDGET_NAMES = {
  "packages/core/src/Walk.ts": ["evaluateNode"],
  "packages/core/src/Matcher.ts": ["judgeMatcher", "resolveRef"],
};

/**
 * `hasCustom(...)` call sites outside `packages/core/src` and
 * `packages/testing/src`, by file and exact count (ADR-QD-055).
 *
 * `HasCustom` is Qadi's one deliberate escape hatch — a policy node whose
 * condition is opaque, externally-registered logic rather than a declarative
 * matcher, so a policy reaching for it forfeits `explain()`'s ability to
 * decompose the check and `toPredicate`'s ability to compile it to a row
 * filter. An escape hatch with no friction becomes the default path, so
 * adopting it anywhere outside core/testing is a conscious, reviewed edit to
 * this list — the same discipline `SWITCH_BUDGET` enforces for `switch`, not a
 * convention left to be remembered. No *shipped package* outside core/testing
 * reaches for it — the one entry below is the BDD acceptance suite, not a
 * package (see its own comment for why that is in scope at all).
 *
 * @type {Readonly<Record<string, number>>}
 */
const HAS_CUSTOM_BUDGET = {
  // The BDD acceptance step that exercises `hasCustom` itself — the feature
  // this ADR's own escape hatch describes needs a scenario, and this is the
  // one call site that drives it. Newly visible rather than newly written:
  // `features/step-definitions` was not scanned by this gate until this
  // budget's own file also gained it in scope.
  "features/step-definitions/CustomPredicateWhenSteps.ts": 1,
};

const HAS_CUSTOM_CALL = /\bhasCustom\s*\(/;

/** `hasCustom` is defined and fixture-used here; only usage elsewhere is budgeted. */
const HAS_CUSTOM_EXEMPT_PREFIXES = ["packages/core/src/", "packages/testing/src/"];

/**
 * `Effect.fnUntraced(...)` call sites, by file and exact count (ADR-QD-073,
 * AGENTS.md §5).
 *
 * AGENTS.md §5 defaults every effectful function to a *named* `Effect.fn`, so
 * it always gets a span. `Effect.fnUntraced` is the deliberate, measured
 * exception — issue #101's `EffectFn.bench.ts` found the named form costs
 * ≈2.7–2.9 µs/call more (a second `Error()` capture, a span allocation, a
 * `CurrentStackFrame` record) than the untraced one, and issue #102 spent
 * that saving on exactly three per-policy-node dispatch functions in
 * `Evaluate.ts` (now `Walk.ts`, ARCH-16) — `evaluateAllOf`, `evaluateAnyOf`, `evaluateRules` — after
 * confirming with `Evaluate.bench.ts` that the end-to-end improvement actually
 * shows up, not just the isolated per-call number — see AGENTS.md §5's table
 * for the current per-workload figures rather than a number restated here,
 * which drifted from it once already ("≈28–74%" against a table that
 * actually measures ≈18–74%, corrected by review). This is the same
 * discipline `SWITCH_BUDGET` and
 * `HAS_CUSTOM_BUDGET` enforce for their own exceptions: an escape hatch with
 * no friction becomes the default, so a new `Effect.fnUntraced` call site
 * anywhere is a conscious, reviewed edit to this list and to AGENTS.md §5's
 * table, not a convention left to be remembered. The port reads in
 * `PortAccess.ts` (`LEAF_READS`, read through `readLeaf`: each scoped and
 * custom entry its port's own `Effect.fn`, the attribute entry a plain function
 * whose miss calls `resolveAttribute`) and the root
 * `evaluate` are deliberately **not** in this budget — ADR-QD-051 keeps those
 * traced as product observability, not incidental cost — and neither is
 * `readScoped`, a plain function that opens no span of its own (ARCH-70,
 * ADR-QD-134).
 *
 * @type {Readonly<Record<string, number>>}
 */
const UNTRACED_BUDGET = {
  // evaluateAllOf, evaluateAnyOf, evaluateRules — see the doc comment above
  // each in Walk.ts (moved there from Evaluate.ts by ARCH-16).
  "packages/core/src/Walk.ts": 3,
};

const UNTRACED_CALL = /\bEffect\.fnUntraced\s*\(/;

/**
 * The function names AGENTS.md §5's table names for each `UNTRACED_BUDGET`
 * file — checked the same way, and for the same reason, as
 * `SWITCH_BUDGET_NAMES` above (BS-06).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const UNTRACED_BUDGET_NAMES = {
  "packages/core/src/Walk.ts": ["evaluateAllOf", "evaluateAnyOf", "evaluateRules"],
};

/**
 * `any` type usages, by file and exact count (ADR-QD-075).
 *
 * AGENTS.md §6 forbids `any` except the one measured, budgeted exception
 * this file enforces: `passthroughClientLayer` (`HttpApiMiddlewareClient.ts`)
 * must stay generic over any `HttpApiMiddleware.AnyId`, and `effect`'s own
 * `HttpApiMiddleware<Provides, E, Requires>`/`HttpApiMiddlewareSecurity<...>`
 * constraint shapes reject `unknown` in `Provides`'s position for a concrete
 * middleware's real type (tried first and confirmed broken — `unknown` does
 * not bypass variance checking the way `any` does), leaving `any` as the only
 * way to accept "any middleware service" generically. `.oxlintrc.json` scopes
 * a `no-explicit-any` override to this one file — so oxlint's `no-explicit-any`
 * enforces the ban everywhere *else* — and this budget is the same discipline
 * `SWITCH_BUDGET`/`HAS_CUSTOM_BUDGET`/`UNTRACED_BUDGET` enforce for their own
 * exceptions, checked in both directions, so that override cannot silently
 * grow to cover an unrelated, unreviewed `any` added to the same file later.
 *
 * **Counts occurrences of the word, not type positions.** The regex below is
 * `/\bany\b/g` over comment-and-string-stripped lines, scoped to this one
 * file — safe here specifically because the pinned count (7) is known to be
 * exactly the type-position `any`s at this file's two constraint expressions
 * (see the budget's own comment). It is not a general claim that word-count
 * equals type-count: a future edit that renamed a local to the bare
 * identifier `any`, or restructured the constraint so the count changed
 * without the type-level fact changing, would still just move the number
 * this budget re-pins, not silently pass — the both-directions check below
 * still requires a reviewed update either way.
 *
 * @type {Readonly<Record<string, number>>}
 */
const ANY_BUDGET = {
  // The seven `any`s in passthroughClientLayer's `Context.Key` parameter
  // type — three in `HttpApiMiddleware<any, any, any>`, four in
  // `HttpApiMiddlewareSecurity<any, any, any, any>`. See the doc comment above.
  "packages/http/src/HttpApiMiddlewareClient.ts": 7,
};

const ANY_TYPE = /\bany\b/g;

/**
 * `Schema.TaggedError` class declarations, by file and exact count
 * (AGENTS.md §4, ADR-QD-060 narrowed by ADR-QD-072).
 *
 * §4's default is `Data.TaggedError`; `Schema.TaggedError` is the measured,
 * named exception — an error earns it when it is part of a codec (a
 * `SinkRecord` `SinkCodec.ts` must decode/encode structurally, or an
 * `@qadi/http` response body `httpApiStatus` annotates, a decisions answer
 * row included), not merely because it happens to leave the process. Every member lives in
 * `packages/core/src/Errors.ts` — see that file's own header doc comment and
 * AGENTS.md §4's table for which crosses which boundary. Same discipline
 * `SWITCH_BUDGET`/`HAS_CUSTOM_BUDGET`/`UNTRACED_BUDGET`/`ANY_BUDGET` enforce
 * for their own exceptions, checked in both directions: another
 * `Schema.TaggedError` class added without updating AGENTS.md §4's table and
 * this budget together fails the gate, and so does the count silently
 * dropping back down. The table's class names are checked against the
 * declared classes by name, not only by count (`[schema-error-table]`).
 *
 * @type {Readonly<Record<string, number>>}
 */
const SCHEMA_ERROR_BUDGET = {
  "packages/core/src/Errors.ts": 13,
};

const SCHEMA_TAGGED_ERROR = /\bextends\s+Schema\.TaggedError\b/;

/**
 * Raw reads of a decision result's `AsyncResult` state in library source, by
 * file and exact count (ADR-QD-017 as amended by ARCH-14, AGENTS.md §13).
 *
 * `outcomeOf` (`packages/core/src/DecisionOutcome.ts`, `@qadi/core`'s since ADR-QD-228)
 * is the one read of a `DecisionResult`: every surface renders from the outcome it returns, and the
 * outcome has no field through which a re-check's stale value or a failure's
 * `previousSuccess` can leak. Before it there were three hand-kept readers of
 * the same rule (`currentDecision`, `components.tsx`'s `classify`, `useGate.ts`'s
 * `renderStateOf`) and a published guide that got it wrong — convention is what
 * failed. What counts as a raw read is `RAW_DECISION_READ`
 * (`scripts/lib/raw-decision-read.mjs`), the pattern the doc-fence gates use
 * too. Same discipline as `SWITCH_BUDGET`, checked in both directions: a new
 * read anywhere in `packages/*\/src` fails, and so does a budgeted one
 * disappearing without this table changing.
 *
 * @type {Readonly<Record<string, number>>}
 */
const SINK_READ = /serviceOption\(\s*DecisionSink\s*\)/;

/**
 * The files allowed to read `DecisionSink` with `serviceOption`, by exact
 * count (INV-QD-035, ARCH-16): the one emitter, and devtools' wiring report,
 * which only learns whether a sink is present and never emits.
 *
 * @type {Readonly<Record<string, number>>}
 */
const SINK_READ_ALLOWED = {
  "packages/core/src/SinkEmit.ts": 1,
  "packages/devtools/src/model/Wiring.ts": 1,
};

/** A call of a method named `record`: a sink's `record(`, or another module's own. */
const SINK_DELIVER_TOKEN = /\.record\(/g;

/**
 * Where a sink's `record(` is called in `packages/*\/src`, by exact count: `deliverRecord`, the
 * one delivery, which projects each record by the sink's redaction first (ADR-QD-235,
 * INV-QD-467). A second call hands a sink a record that was never projected.
 *
 * @type {Readonly<Record<string, number>>}
 */
const SINK_DELIVER_BUDGET = {
  "packages/core/src/SinkEmit.ts": 1,
};

/**
 * `PolicyTooDeep` is constructed where a question is admitted, once for both
 * interpreters (`Admission.ts`, ARCH-41), plus `evaluateNode`'s per-node guard,
 * kept as defense in depth (ADR-QD-090).
 *
 * @type {Readonly<Record<string, number>>}
 */
const ADMISSION_ALLOWED = {
  "packages/core/src/Admission.ts": 1,
  "packages/core/src/Walk.ts": 1,
};
const POLICY_TOO_DEEP_NEW = /new PolicyTooDeep\(/;
/** The one place `maxDepth` defaults; a second `?? DEFAULT_MAX_DEPTH` is a second default. */
const MAX_DEPTH_DEFAULT = /maxDepth\b.*\?\?\s*DEFAULT_MAX_DEPTH/;
const MAX_DEPTH_DEFAULT_HOME = "packages/core/src/Question.ts";

const DECISION_READ_BUDGET = {
  // `outcomeOf`'s `AsyncResult.isInitial(` and `result.waiting` — the read itself.
  "packages/core/src/DecisionOutcome.ts": 2,
  // Seed precedence and mismatch reporting (`makeSeededQuestion`'s `read`):
  // one `isInitial` deciding whether the computed result replaces the seed, and
  // one `isSuccess` deciding whether it disagrees with it (the `Rechecked`
  // event's `mismatch`, ARCH-60; it was two before the event carried it).
  // Upstream of what a consumer reads — it chooses which result the atom holds
  // (ADR-QD-039) — so not a second reading of one.
  "packages/react/src/SeededQuestion.ts": 2,
  // `awaitingSubject`'s one call that marks a result as a re-check, the write
  // that `outcomeOf`'s read is fed by.
  "packages/react/src/SubjectPending.ts": 1,
};

/**
 * How many raw decision reads one source line holds where `DECISION_READ_BUDGET` applies: library
 * source under `packages/`, never a test file, which reads raw results on purpose to pin what
 * `outcomeOf` reads them as. Every read on the line counts: `AsyncResult.isSuccess(r) && !r.waiting`
 * is two.
 *
 * A function and not inline in the scan so `[decision-read-budget-self-test]` can plant a line in
 * any path and see what the scan would make of it.
 *
 * @param {string} rel
 * @param {string} line
 * @param {boolean} isTestFile
 * @returns {number}
 */
const rawDecisionReadsIn = (rel, line, isTestFile) =>
  !isTestFile && rel.startsWith("packages/") ? (line.match(RAW_DECISION_READ) ?? []).length : 0;

/**
 * The function each `DECISION_READ_BUDGET` file's reads belong to, checked to
 * exist verbatim — the rename guard `SWITCH_BUDGET_NAMES` gives its own table
 * (BS-06).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const DECISION_READ_BUDGET_NAMES = {
  "packages/core/src/DecisionOutcome.ts": ["outcomeOf"],
  "packages/react/src/SeededQuestion.ts": ["makeSeededQuestion"],
  "packages/react/src/SubjectPending.ts": ["awaitingSubject"],
};

/**
 * Strict decodes of untrusted input in library source, by file and exact count
 * of the tokens one needs (ADR-QD-143, INV-QD-305, AGENTS.md section 7a).
 *
 * `untrustedDecoder` (`packages/core/src/UntrustedDecode.ts`) is the one way
 * untrusted JSON is decoded: depth guard, preparation, strict decode. Eight
 * seams used to assemble that by hand and one of them skipped the guard, so a
 * strict `onExcessProperty`, a call to `exceedsJsonDepth`, a `Schema.decode*`
 * call or a `JSON.parse` anywhere else in `packages/*\/src` fails, and so does a budgeted file's
 * count moving without this table changing. Checked in both directions, with a
 * names guard and a check that AGENTS.md section 7a's table lists exactly these
 * files, like `SCHEMA_ERROR_BUDGET` and `DECISION_READ_BUDGET`.
 *
 * @type {Readonly<Record<string, number>>}
 */
const UNTRUSTED_DECODE_BUDGET = {
  // The decoder: the depth-guard import and its call, the strict option, the one `Schema.decodeUnknownResult`, and `decodeText`'s `JSON.parse`.
  "packages/core/src/UntrustedDecode.ts": 5,
  // The depth walk's declaration: package-private, reached only from the untrusted decoder.
  "packages/core/src/DecodeDepthGuard.ts": 1,
  // `spanStruct` reads only its own named keys, and every leaf is a SpanValue primitive (INV-QD-044), so there is no nesting or excess key for a guard to bound; not an untrusted seam regardless of who supplies the map; the public `decodePortSpan` reads through the same per-field struct decode, with no counted token.
  "packages/core/src/PortSpanEncode.ts": 2,
  // `SinkRecordWithJson`'s `Schema.decodeTo` is the transformation that gives `decodeSinkRecordWithJson` the record and its JSON form from one strict decode, run only through `untrustedDecoder` (ADR-QD-153); the stored envelope is read by `untrustedDecoder` itself (ADR-QD-170).
  "packages/core/src/SinkCodec.ts": 1,
  // Each seed arm's `Schema.decodeTo` is the transformation from the allow-listed wire to the seed class, run only through `untrustedDecoder`; the agreement rule runs inside it.
  "packages/core/src/ClientDecisionWire.ts": 4,
  // `parseJson` parses the simulation form's own typed text for the form's own validation; nothing crosses a trust boundary.
  "packages/devtools/src/model/SimulationForm.ts": 1,
};

/**
 * The declaration each `UNTRUSTED_DECODE_BUDGET` file's tokens belong to,
 * checked to exist verbatim (the rename guard `DECISION_READ_BUDGET_NAMES` gives its table).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const UNTRUSTED_DECODE_BUDGET_NAMES = {
  "packages/core/src/UntrustedDecode.ts": ["untrustedDecoder"],
  "packages/core/src/DecodeDepthGuard.ts": ["exceedsJsonDepth"],
  "packages/core/src/PortSpanEncode.ts": ["spanStruct"],
  "packages/core/src/SinkCodec.ts": ["SinkRecordWithJson"],
  "packages/core/src/ClientDecisionWire.ts": ["ClientDecisionWire"],
  "packages/devtools/src/model/SimulationForm.ts": ["parseJson"],
};

/** What counts as an untrusted strict decode: global, so a line with two tokens counts two. */
const UNTRUSTED_DECODE_TOKEN = /\bonExcessProperty\b|\bexceedsJsonDepth\b|\bSchema\.decode\w*|\bJSON\.parse\b/g;

/** @type {Map<string, number[]>} */
const UNTRUSTED_DECODE_LINES = new Map();

/**
 * The hydration seam in library source, by file and exact count of the tokens
 * that name a planner or one of the three event emitters (ADR-QD-206, AGENTS.md section 13).
 *
 * The planners are exported from `HydrationEngine.ts` so a test can read a plan
 * as a value, and kept out of the barrel and the `exports` map (ADR-QD-099), so a
 * consumer cannot reach them. In package source this rule holds what their
 * privacy once did: each entry point calls its planner and then its emitter, and
 * a planner or an emitter (`emitDehydrate`, `emitHydrate`, `emitRecheck`) named
 * anywhere else in `packages/*\/src` fails, so no
 * caller can take a plan's payload or seeds without its report. A budgeted
 * file's count moving fails too. Checked in both directions, with a names guard
 * and a check that AGENTS.md section 13's table lists exactly these files, like
 * `UNTRUSTED_DECODE_BUDGET`. Test scope is exempt: a test calls the planners on
 * purpose.
 *
 * @type {Readonly<Record<string, number>>}
 */
const HYDRATION_SEAM_BUDGET = {
  // The two planner declarations, each planner's one call in its entry point, the two emitters' names on the import line, and each emitter's one call.
  "packages/react/src/HydrationEngine.ts": 8,
  // The three emitters' declarations, one per side.
  "packages/react/src/HydrationEvent.ts": 3,
  // The re-check's import of its emitter and its one call.
  "packages/react/src/SeededQuestion.ts": 2,
};

/**
 * The declaration each `HYDRATION_SEAM_BUDGET` file's tokens belong to,
 * checked to exist verbatim (the rename guard `UNTRUSTED_DECODE_BUDGET_NAMES` gives its table).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const HYDRATION_SEAM_BUDGET_NAMES = {
  "packages/react/src/HydrationEngine.ts": ["planDehydration", "planHydration", "dehydrateDecisions", "hydrateWith"],
  "packages/react/src/HydrationEvent.ts": ["emitDehydrate", "emitHydrate", "emitRecheck"],
  "packages/react/src/SeededQuestion.ts": ["makeSeededQuestion"],
};

/**
 * The two calls each entry point of `HydrationEngine.ts` makes, its planner and then its side's emitter. The count above
 * cannot see a call moved to another function of the same file, because the file's total stays the same, so the body of
 * each entry point is read for both calls (`[hydration-seam-calls]`). A body runs from its declaration to the next
 * top-level declaration, read on comment-blanked text.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const HYDRATION_ENTRY_CALLS = {
  dehydrateDecisions: ["planDehydration", "emitDehydrate"],
  hydrateWith: ["planHydration", "emitHydrate"],
};

/** What names the hydration seam: global, so a line with two tokens counts two. */
const HYDRATION_SEAM_TOKEN = /\bplanDehydration\b|\bplanHydration\b|\bemitDehydrate\b|\bemitHydrate\b|\bemitRecheck\b/g;

/** @type {Map<string, number[]>} */
const HYDRATION_SEAM_LINES = new Map();

/**
 * The audit package's one guarded store call, by file and exact token count (AGENTS.md section 6).
 *
 * A guarded store call owns a store call's permit, its deadline inside the attempt and a probe bound
 * equal to that deadline. A second caller of the breaker's constructor, or a second bound on a store
 * call, would choose its own probe bound again, so in `packages/audit/src`, with comments and strings
 * blanked, `makeCircuitBreaker` and the whole timeout family (`timeout`, `timeoutOption`,
 * `timeoutOrElse`, which is every timeout combinator `effect/Effect` exports) are counted per file and
 * allowed only in the files below. Checked in both directions, with a names guard and a check that AGENTS.md section 6's table
 * lists exactly these files. Test scope is exempt: the breaker's own tests build it directly.
 *
 * @type {Readonly<Record<string, number>>}
 */
const GUARDED_STORE_CALL_BUDGET = {
  // The constructor's declaration.
  "packages/audit/src/CircuitBreaker.ts": 1,
  // The constructor's import, its one call, and the one `Effect.timeoutOrElse`.
  "packages/audit/src/GuardedStoreCall.ts": 3,
};

/**
 * The declaration each `GUARDED_STORE_CALL_BUDGET` file's tokens belong to, checked to exist verbatim
 * (the rename guard `UNTRUSTED_DECODE_BUDGET_NAMES` gives its table).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const GUARDED_STORE_CALL_BUDGET_NAMES = {
  "packages/audit/src/CircuitBreaker.ts": ["makeCircuitBreaker"],
  "packages/audit/src/GuardedStoreCall.ts": ["makeGuardedStoreCall"],
};

/** What names the breaker's construction or any timeout combinator of `effect/Effect`: global, so a line with two tokens counts two. */
const GUARDED_STORE_CALL_TOKEN = /\bmakeCircuitBreaker\b|\btimeout(?:Option|OrElse)?\b/g;

/** @type {Map<string, number[]>} */
const GUARDED_STORE_CALL_LINES = new Map();

/**
 * The audit package's record of the rows its codec made, by file and exact token count
 * (ADR-QD-207, AGENTS.md section 6).
 *
 * A row is a value only the codec makes (ADR-QD-190). The type refuses a literal, but a store
 * client hands rows back as `any`, so the codec records each row it makes in one weak set,
 * and the admission step asks the one guard that reads it, by identity. The record is useful
 * only while nobody else can write it, and the guard only while nothing else narrows a value
 * to a row, so in `packages/audit/src` what names, reaches or imitates it is counted per file,
 * read from the file's syntax tree (`scripts/lib/audit-row-record-scan.mjs`) and not from its
 * text, so a line break, an alias or a string is not a way round: any type predicate, the name
 * of any weak registry (`WeakSet`, `WeakMap`, `WeakRef`, `FinalizationRegistry`), `codecMade`
 * and `isCodecMade` as an identifier or as a string whose whole text is that name, a namespace
 * import, `export *` or dynamic `import()` of the row's module or whose specifier is not a
 * string literal, and `instanceof`,
 * `globalThis` and `Symbol.for`, which count nothing in a budgeted file because a class check
 * is answered by a prototype and a registry shared by every loaded copy would let a host
 * record a row. Checked in both directions, with a names guard, a check that AGENTS.md
 * section 6's table lists exactly these files, and, because a count is per file, a read of
 * the body of the function that writes the record, the one that reads it and the one that
 * asks the guard. Test scope is exempt: a test builds a foreign row on purpose.
 *
 * @type {Readonly<Record<string, number>>}
 */
const AUDIT_ROW_RECORD_BUDGET = {
  // `WeakSet` and `codecMade` in the declaration, `codecMade.add` in `madeByCodec`, `isCodecMade` and its type predicate in the guard's signature, `codecMade.has` in its body.
  "packages/audit/src/AuditEntry.ts": 6,
  // The guard's import and its one call in `admitRows`.
  "packages/audit/src/HostBatch.ts": 2,
};

/**
 * The declaration each `AUDIT_ROW_RECORD_BUDGET` file's tokens belong to, checked to exist verbatim
 * (the rename guard `UNTRUSTED_DECODE_BUDGET_NAMES` gives its table).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const AUDIT_ROW_RECORD_BUDGET_NAMES = {
  "packages/audit/src/AuditEntry.ts": ["codecMade", "madeByCodec", "isCodecMade"],
  "packages/audit/src/HostBatch.ts": ["admitRows"],
};

/**
 * The call each function of the record makes, in the file that declares it. The count above cannot see
 * a write moved to another function of the same file, because the file's total stays the same, so the
 * body of each is read (`[audit-row-record-calls]`). A body runs from its declaration to the next
 * top-level declaration, read on comment-blanked text.
 *
 * @type {ReadonlyArray<{ readonly file: string, readonly fn: string, readonly call: string }>}
 */
const AUDIT_ROW_RECORD_CALLS = [
  { file: "packages/audit/src/AuditEntry.ts", fn: "madeByCodec", call: "codecMade.add" },
  { file: "packages/audit/src/AuditEntry.ts", fn: "isCodecMade", call: "codecMade.has" },
  { file: "packages/audit/src/HostBatch.ts", fn: "admitRows", call: "isCodecMade" },
];

/**
 * Where the scan of the audit row record reads each file, and how long it may take: the TypeScript server
 * behind it has no timeout of its own, so a call that never returns is killed here, with that server
 * (`scripts/lib/typescript-server-child.mjs`), and fails the check.
 */
const AUDIT_ROW_RECORD_SCAN = join(ROOT, "scripts", "lib", "audit-row-record-scan.mjs");
const AUDIT_ROW_RECORD_SCAN_TIMEOUT_MS = 120_000;

/**
 * Module-scope `let` and `var` bindings in library source, by file and exact count
 * (ADR-QD-184).
 *
 * A binding is counted when a `let` or `var` declares it outside every function and class
 * body, read from the file's syntax tree (`scripts/lib/module-state-scan.mjs`) and not from
 * its text: `export let`, an indented declaration, one inside a top-level block, a loop's own
 * `let`, and each name of `let a, b` or of a destructuring pattern. A `const` is not counted,
 * and neither is a `const` holding a mutable container (`Policy.ts`'s depth memo, a metric),
 * a `static` class field, a `declare`d binding (a type's statement about a global, no
 * runtime binding of the module) or anything a function declares: rebinding a module-scope
 * name is what makes it state a caller cannot see.
 *
 * The production-instrumentation line is printed once per process however many
 * providers mount, so the latch that remembers it cannot live under an atom set
 * or a provider, both of which are narrower than a process. Checked in both directions,
 * with a names guard and a check that AGENTS.md section 6's table lists exactly these files,
 * like `UNTRUSTED_DECODE_BUDGET`.
 *
 * @type {Readonly<Record<string, number>>}
 */
const MODULE_STATE_BUDGET = {
  // The latch that lets the production-instrumentation default speak once per process.
  "packages/react/src/DeveloperSignals.ts": 1,
};

/**
 * The binding each `MODULE_STATE_BUDGET` file's count belongs to, checked to be one of the
 * bindings the scan counted there (the rename guard `UNTRUSTED_DECODE_BUDGET_NAMES` gives
 * its table).
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const MODULE_STATE_BUDGET_NAMES = {
  "packages/react/src/DeveloperSignals.ts": ["warnedInstrumentedInProduction"],
};

/**
 * Where the scan of module-scope bindings reads each file, and how long it may take: the
 * TypeScript server behind it has no timeout of its own, so a call that never returns is
 * killed here, with that server (`scripts/lib/typescript-server-child.mjs`), and fails the
 * check.
 */
const MODULE_STATE_SCAN = join(ROOT, "scripts", "lib", "module-state-scan.mjs");
const MODULE_STATE_SCAN_TIMEOUT_MS = 120_000;

/**
 * Type-test files holding a negative `toBeCallableWith` or `toBeConstructableWith` pin, by
 * file and exact count of each (ADR-QD-175).
 *
 * tstyche checks such a pin by compiling the call and reading any diagnostic on it as "not
 * callable", so a pin whose subject returns an `Effect` passed whatever its arguments were
 * while the Effect language service's `floatingEffect` rule was on in tstyche's compile.
 * tstyche now compiles under `tsconfig.tstyche.json`, with that rule off, and this budget makes
 * each new negative pin a reviewed edit rather than an unread one. Test-scope like
 * `PORT_DOUBLE_BUDGET`, but over its own walk: every file tstyche selects, from the repository
 * root. Checked in both directions, and AGENTS.md section 6's table must list exactly these
 * files with the same counts.
 *
 * @type {Readonly<Record<string, { readonly callable: number, readonly constructable: number }>>}
 */
const NOT_CALLABLE_PIN_BUDGET = {
  "packages/audit/test/AuditPortReply.tst.ts": { callable: 3, constructable: 0 },
  "packages/audit/test/AuditWriteOutcome.tst.ts": { callable: 3, constructable: 0 },
  "packages/audit/test/GuardedStoreCall.tst.ts": { callable: 1, constructable: 0 },
  "packages/audit/test/Retention.tst.ts": { callable: 3, constructable: 0 },
  "packages/core/test/Decision.tst.ts": { callable: 0, constructable: 7 },
  "packages/core/test/DecisionCache.tst.ts": { callable: 3, constructable: 0 },
  "packages/core/test/EvaluationEnvironment.tst.ts": { callable: 4, constructable: 0 },
  "packages/core/test/EvaluationSpan.tst.ts": { callable: 6, constructable: 0 },
  "packages/core/test/Explanation.tst.ts": { callable: 2, constructable: 0 },
  // The characterisation of tstyche's reading under each `floatingEffect` setting: its bare negative pins pin the tool, not an API.
  [CHARACTERISATION]: { callable: 7, constructable: 3 },
  "packages/core/test/HydrationMetrics.tst.ts": { callable: 2, constructable: 0 },
  "packages/core/test/LeafReadUnion.tst.ts": { callable: 2, constructable: 0 },
  "packages/core/test/Matcher.tst.ts": { callable: 2, constructable: 0 },
  "packages/core/test/Policy.tst.ts": { callable: 2, constructable: 0 },
  "packages/core/test/PolicyCatalog.tst.ts": { callable: 1, constructable: 0 },
  "packages/core/test/PortAccess.tst.ts": { callable: 9, constructable: 0 },
  "packages/core/test/PortDefault.tst.ts": { callable: 1, constructable: 0 },
  "packages/core/test/PortSpan.tst.ts": { callable: 4, constructable: 0 },
  "packages/core/test/Ports.tst.ts": { callable: 1, constructable: 0 },
  "packages/core/test/Qadi.tst.ts": { callable: 4, constructable: 0 },
  "packages/core/test/SeededDecision.tst.ts": { callable: 1, constructable: 0 },
  "packages/core/test/UntrustedDecode.tst.ts": { callable: 9, constructable: 0 },
  "packages/core/test/WalkEnvironment.tst.ts": { callable: 2, constructable: 0 },
  "packages/devtools/test/model/Diagnostics.tst.ts": { callable: 3, constructable: 0 },
  "packages/devtools/test/model/ExportTest.tst.ts": { callable: 2, constructable: 0 },
  "packages/devtools/test/model/Gates.tst.ts": { callable: 2, constructable: 0 },
  "packages/devtools/test/server/DevtoolsServer.tst.ts": { callable: 7, constructable: 0 },
  "packages/devtools/test/surface.tst.ts": { callable: 1, constructable: 0 },
  "packages/effect-ui/test/Asking.tst.ts": { callable: 4, constructable: 0 },
  "packages/effect-ui/test/Gates.tst.ts": { callable: 2, constructable: 0 },
  "packages/effect-ui/test/Reading.tst.ts": { callable: 1, constructable: 0 },
  "packages/effect-ui/test/Subject.tst.ts": { callable: 1, constructable: 0 },
  "packages/effect-ui/test/v4-ui-smoke.tst.ts": { callable: 1, constructable: 0 },
  "packages/http/test/DecisionLogHttp.tst.ts": { callable: 1, constructable: 0 },
  "packages/http/test/DecisionStreamRoute.tst.ts": { callable: 4, constructable: 0 },
  "packages/http/test/DevtoolsRouteAddress.tst.ts": { callable: 6, constructable: 0 },
  "packages/http/test/GuardApi.tst.ts": { callable: 3, constructable: 0 },
  "packages/http/test/GuardRoute.tst.ts": { callable: 1, constructable: 0 },
  "packages/http/test/RequirePermission.tst.ts": { callable: 3, constructable: 0 },
  "packages/promise/test/Facade.tst.ts": { callable: 5, constructable: 0 },
  "packages/react/test/DevtoolsFeed.tst.ts": { callable: 3, constructable: 0 },
};

/** A negative pin in code with comments and strings blanked: global, so two on a line count two. */
const NOT_CALLABLE_PIN = /\.\s*not\s*\.\s*toBeCallableWith\b/g;
const NOT_CONSTRUCTABLE_PIN = /\.\s*not\s*\.\s*toBeConstructableWith\b/g;

/**
 * `source` with every comment, and the text of every string and template literal, replaced
 * by spaces. Newlines and length are kept, so an offset or a line number still points into the
 * original. A template literal's `${…}` holds code, not text, so it is read as code: a pin
 * written inside one is counted. With `keepStrings`, strings and template text stay as written:
 * that is the JSONC reading.
 * shortcut: a regex literal is read as code; none in a type test holds a quote or a pin, revisit if one does.
 *
 * @param {string} source
 * @param {{ readonly keepStrings?: boolean }} [options]
 * @returns {string}
 */
const blankCode = (source, { keepStrings = false } = {}) => {
  const out = source.split("");
  /** @param {number} from @param {number} to */
  const blank = (from, to) => {
    for (let k = from; k < to; k += 1) if (out[k] !== "\n") out[k] = " ";
  };
  // The brace depth at which each open `${` began, innermost last.
  /** @type {number[]} */
  const interpolations = [];
  let depth = 0;
  let i = 0;
  while (i < source.length) {
    const pair = source.slice(i, i + 2);
    const c = source[i];
    if (pair === "//" || pair === "/*") {
      const end = pair === "//" ? source.indexOf("\n", i) : source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : pair === "//" ? end : end + 2;
      blank(i, stop);
      i = stop;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < source.length && source[j] !== c) j += source[j] === "\\" ? 2 : 1;
      if (!keepStrings) blank(i + 1, Math.min(j, source.length));
      i = j + 1;
    } else if (c === "`" || (c === "}" && interpolations.at(-1) === depth - 1)) {
      // Template text runs to the closing backtick or to the next `${`, whose inside is code.
      if (c === "}") {
        interpolations.pop();
        depth -= 1;
      }
      let j = i + 1;
      while (j < source.length && source[j] !== "`" && !source.startsWith("${", j)) j += source[j] === "\\" ? 2 : 1;
      if (!keepStrings) blank(i + 1, Math.min(j, source.length));
      if (source.startsWith("${", j)) {
        interpolations.push(depth);
        depth += 1;
        i = j + 2;
      } else {
        i = j + 1;
      }
    } else {
      if (c === "{") depth += 1;
      else if (c === "}") depth -= 1;
      i += 1;
    }
  }
  return out.join("");
};

const typeTests = walkTypeTests(ROOT);

/**
 * A JSON-with-comments file, repository-relative: comments blanked, strings kept, trailing
 * commas dropped. The tsconfig files are JSONC.
 *
 * @param {string} rel
 * @returns {{ readonly tsconfig?: unknown, readonly extends?: unknown, readonly compilerOptions?: { readonly plugins?: unknown } }}
 */
const readJsonc = (rel) =>
  JSON.parse(blankCode(readFileSync(join(ROOT, rel), "utf8"), { keepStrings: true }).replace(/,(\s*[}\]])/g, "$1"));

/**
 * The `compilerOptions.plugins` a tsconfig compiles with, following a single relative `extends`
 * to the nearest file that states them, and that file's repository-relative path.
 *
 * @param {string} rel
 * @returns {{ readonly from: string, readonly plugins: unknown }}
 */
const nearestPlugins = (rel) => {
  const config = readJsonc(rel);
  if (config.compilerOptions?.plugins !== undefined) return { from: rel, plugins: config.compilerOptions.plugins };
  if (typeof config.extends !== "string" || !config.extends.startsWith(".")) return { from: rel, plugins: undefined };
  return nearestPlugins(join(dirname(rel), config.extends));
};

/**
 * Test files that construct a port's typed error by hand, by file and exact
 * count of lines doing so (ARCH-10, ADR-QD-094).
 *
 * Every port's description builds its own error (`failure`), and
 * `@qadi/core`'s `scriptedPort` derives a failing, dying or throwing double
 * from it — so a test that needs a broken port writes
 * `scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer`
 * rather than a hand-written `Layer.succeed(AttributeResolver, { … new
 * AttributeResolveError(…) … })`. Before ARCH-10 there were 65 such failing
 * layers in 27 files plus 19 dying ones, each restating the port's error
 * shape; a port whose error gained a field broke every one of them.
 *
 * The **seventh budget, and the only test-scope one**: the six above guard
 * shipped source, this guards how tests describe a broken port. The files
 * below construct an error as a *value* the test needs to hold — an
 * instance-identity check, a codec round trip, an error a registered predicate
 * or an HTTP fixture returns, a cause matrix driven without a port — or a
 * double the scripted one cannot express (a latch). Checked in both
 * directions like the others: a new file, or a count that moves either way,
 * fails until this table is edited with its reason.
 *
 * Scope is the test-scope set this script already scans (`packages/<pkg>/test`,
 * `packages/<pkg>/bench`) plus `features/step-definitions`. The Gherkin
 * step files under `features/features/` are not scanned by this script at all.
 *
 * The audit ports' errors (`AuditWriteError`, `AuditStagingError`) are counted
 * too, read from their port modules (ARCH-62, D-07). The audit ports stay out of
 * core's five-port registry, so their doubles are scripted by `AuditPortReply`
 * (`AuditTrailPortTest({ write: () => AuditPortReply.Fail({ cause }) })`) rather
 * than `scriptedPort`, and the double builds the error itself.
 *
 * @type {Readonly<Record<string, number>>}
 */
const PORT_DOUBLE_BUDGET = {
  // A `Failed` record's resolver error, as one of the record shapes whose
  // encode cost is measured (ARCH-09 T5).
  "packages/core/bench/SinkCodec.bench.ts": 1,
  // A registered predicate's own failure, returned through the registry —
  // the value under test is what `customPredicateFromRecord` passes on.
  "packages/core/test/CustomPredicate.test.ts": 1,
  // A failure after a latch opens, so N concurrent asks share one in-flight
  // compute; a script answers synchronously and cannot wait on the latch.
  "packages/core/test/DecisionCache.test.ts": 1,
  // Errors as values: `EvaluationError`/`QadiError` membership and codes.
  "packages/core/test/Errors.test.ts": 5,
  // The port's own error must reach the caller as the same instance.
  "packages/core/test/Evaluate.test.ts": 1,
  // `catchPortDefect`'s cause matrix, driven on raw effects without a port.
  "packages/core/test/PortAccess.test.ts": 2,
  // The port's own error must survive translation as the same instance.
  "packages/core/test/Predicate.test.ts": 1,
  // A redaction replaces an error's host `cause` and its resource id, so each error
  // must exist as a value to be projected (ADR-QD-235).
  "packages/core/test/Redaction.test.ts": 8,
  // The same errors as generated records' host text, planted with sentinels the record exit must not carry.
  "packages/core/test/Redaction.property.test.ts": 5,
  // The port's own error must reach the caller as the same instance.
  "packages/core/test/SignatureHistory.test.ts": 1,
  // Every error round-trips through the wire codec, and a resolver error's
  // `cause` is the position the record codec must carry or refuse (ARCH-09);
  // and the golden bytes of a resolver error carrying an `Error` cause (ARCH-15).
  "packages/core/test/SinkCodec.test.ts": 11,
  // An error as a value, for its `_tag`/code.
  "packages/core/test/Tokens.test.ts": 1,
  // A `Failed` record carrying a resolver `cause`, as data the audit encoder
  // must persist or refuse (ARCH-09).
  "packages/audit/test/helpers.ts": 1,
  // A staging error as a value: the `CommitFailed` cause the outcome carries.
  "packages/audit/test/AuditWriteOutcome.test.ts": 1,
  // A comparison row's error, as data handed to the table.
  // The same row, in the island: a comparison row's error, as data handed to the table. Plan 34 deletes the old row with the old file.
  "packages/devtools-ui/test/ported/WhatIfTable.test.ts": 1,
  // Every enforcement error's response mapping.
  "packages/http/test/QadiHttpError.test.ts": 12,
  // A `Failed` record carrying a resolver `cause`, as data a frame must carry
  // or refuse without ending the feed (ARCH-09).
  "packages/http/test/decisionStream.test.ts": 1,
  // The fixture every HTTP enforcement test iterates over.
  "packages/http/test/fixtures/everyHttpEnforcementFailure.ts": 5,
};

/**
 * The port-error class names, read from `ENFORCEMENT_ERROR_CLASSES`'s
 * `"outage"` rows in `packages/core/src/Errors.ts` rather than restated here
 * (ARCH-27). `packages/core/test/Ports.tst.ts` pins "a port's error tag" equal
 * to the outage tags, so the text read here and the port registry name the
 * same set. A parse that finds nothing fails the gate loudly: a renamed table
 * must not leave a pattern that matches nothing.
 *
 * @returns {ReadonlyArray<string>}
 */
const readPortErrorClassNames = () => {
  const file = "packages/core/src/Errors.ts";
  const text = readFileSync(join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
  const start = text.indexOf("export const ENFORCEMENT_ERROR_CLASSES = {");
  const end = start === -1 ? -1 : text.indexOf("} as const satisfies", start);
  const names =
    end === -1
      ? []
      : text
          .slice(start, end)
          .split("\n")
          .filter((line) => !/^\s*\/\//.test(line))
          .flatMap((line) => {
            const m = /^\s*(\w+):\s*"outage",/.exec(line);
            return m?.[1] === undefined ? [] : [m[1]];
          });
  if (names.length === 0) {
    console.error(
      `${file}  [port-error-list] no "outage" row found in ENFORCEMENT_ERROR_CLASSES. ` +
        `PORT_DOUBLE_BUDGET reads the port-error class names from there; fix the parse in scripts/check-house-style.mjs.`,
    );
    process.exit(1);
  }
  return names;
};

/**
 * The audit port-error class names, read from the two audit port modules
 * rather than restated here (ARCH-62, D-07). A module that yields none fails
 * the gate loudly, as `readPortErrorClassNames` does.
 *
 * @returns {ReadonlyArray<string>}
 */
const readAuditPortErrorClassNames = () =>
  ["packages/audit/src/AuditTrailPort.ts", "packages/audit/src/AuditStagingPort.ts"].flatMap((file) => {
    const text = readFileSync(join(ROOT, file), "utf8");
    const names = [...text.matchAll(/export class (\w+) extends Data\.TaggedError\(/g)].map((m) => m[1]);
    if (names.length === 0) {
      console.error(
        `${file}  [port-error-list] no \`export class … extends Data.TaggedError(\` found. ` +
          `PORT_DOUBLE_BUDGET reads the audit port-error class names from there; fix the parse in scripts/check-house-style.mjs.`,
      );
      process.exit(1);
    }
    return names;
  });

const PORT_ERROR_CONSTRUCTION = new RegExp(
  `\\bnew\\s+(${[...readPortErrorClassNames(), ...readAuditPortErrorClassNames()].join("|")})\\s*\\(`,
);

/**
 * Test files that build an audit port (`AuditTrailPort`, `AuditStagingPort`)
 * by hand, by file and exact count of lines doing so (ARCH-62, D-07).
 *
 * A broken audit store in a test is a reply script on the shipped double —
 * `AuditTrailPortTest({ write: () => AuditPortReply.Fail({ cause }) }).layer`,
 * or `AuditStagingPortTest({ stage, commit })` — which covers Ok, Fail, Die,
 * Interrupt, Never and Latch. Before 14-04 there were eleven hand-written
 * audit layers in `packages/audit/test` plus `driveExit.ts`'s own mode table,
 * and they drifted from the doubles. Every one moved onto a script, so this
 * starts empty.
 *
 * A separate budget, not a RULES entry: RULES with `testScope` also apply to
 * `src`, where the shipped doubles build these layers legitimately. Same scope
 * as `PORT_DOUBLE_BUDGET`, checked in both directions.
 *
 * @type {Readonly<Record<string, number>>}
 */
const AUDIT_HAND_LAYER_BUDGET = {};

const AUDIT_HAND_LAYER = /\bLayer\.(succeed|sync|effect)\(\s*Audit(Trail|Staging)Port\b|\bAudit(Trail|Staging)Port\.of\(/;

// This is not a narrow edge case: `import * as Effect from "effect/Effect"`
// — AGENTS.md §1's own mandated import style, on line 1 of nearly every file
// this script scans — reuses the identical `as` keyword for namespacing, not
// type assertion. Disable this exemption and the gate fails on its own
// codebase's house style, every file, immediately (verified directly: it did
// — 86 violations, most of them `import * as X from "..."` lines). The
// second, narrower case this also covers — `import { assert as assertCore }
// from "..."` renaming, where a multi-line named-import list can put the
// rename on a continuation line the start-of-statement regex never sees on
// its own — is real too (`Policy as PolicySchema` in
// `packages/react/src/HydrationEngine.ts`), just far less visible than the first.
// So this is tracked as a small span, like the block-comment state below:
// once a line opens an import or re-export-from clause, every line up to and
// including the one closing it is exempt from no-type-assertion specifically
// — every other rule still applies as normal.
//
// Deliberately narrower than "starts with `export`": `export interface`,
// `export const`, `export class` etc. never carry a `from` clause, so a naive
// `/^\s*(?:import|export)\b/` start test never closes on those declarations
// and silently exempts everything after the first one in the file — caught by
// hand while writing this rule. Only the forms that can legitimately end in
// `from "..."` open the span.
//
// Closing tracks brace depth, not a line count: a first version capped the
// span at a fixed line count as a backstop against a from-less local rename
// (`export { X as Y };`, which cannot be told apart from a real multi-line
// import by the start pattern alone) — but this codebase has had a genuine
// 13-line named import, one line past that cap, so the backstop closed the
// exemption a line before the real `from` and would have unexempted a rename
// landing on that last line (that import has since been split up, but a
// future one just as long is exactly the case this had to hold for). Braces
// close exactly when the
// statement does, for both shapes, at any length, so depth tracking has no
// such boundary to misjudge — `from` closes it in the normal case, and depth
// returning to zero without ever seeing `from` closes it in the rename case.
// IMPORT_MAX_LINES is a last-resort backstop only, for a file too malformed to
// balance its own braces; it is not the mechanism doing the real work anymore.
const IMPORT_START = /^\s*(?:import\b|export\s+(?:\*|\{|type\s*\{))/;
const IMPORT_END = /\bfrom\s+["']/;
const IMPORT_MAX_LINES = 200;

/**
 * Recursively collect .ts/.tsx files under a directory.
 *
 * `.tst.ts` stays excluded even where `includeTests` is set: a tstyche
 * type-level test file exists to exercise the type system at compile time and
 * has no runtime behavior a cast or a non-null assertion could hide a defect
 * behind.
 */
const collect = (dir, { includeTests = false } = {}) => {
  /** @type {string[]} */
  const out = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...collect(full, { includeTests }));
    } else if (/\.tsx?$/.test(full) && !full.endsWith(".tst.ts")) {
      if (includeTests || !/\.test\.tsx?$/.test(full)) out.push(full);
    }
  }
  return out;
};

const packagesDir = join(ROOT, "packages");
const srcSources = [
  ...readdirSync(packagesDir).flatMap((pkg) => collect(join(packagesDir, pkg, "src"))),
  // `features/step-definitions` gets `src`-scope treatment, not `test`-scope:
  // these are `Effect.fn`/`function*` implementations written to the same
  // conventions as library source (no async, no raw Promise, no ambient
  // time), not vitest bodies with a legitimate `await waitFor(...)` idiom —
  // see the doc comment above. `examples/*`/`apps/*` stay deliberately
  // excluded entirely, for the reason given there.
  ...collect(join(ROOT, "features", "step-definitions")),
];
const testSources = readdirSync(packagesDir).flatMap((pkg) =>
  collect(join(packagesDir, pkg, "test"), { includeTests: true })
);
// `packages/<pkg>/bench` gets the same `testScope`-rule treatment as `test`:
// AGENTS.md §6's ban on `as`/`as any`/`!`/`any` states no bench carve-out, and
// `pnpm check`'s typecheck step already covers it (`tsconfig.test.json`
// includes `packages/*/bench/**/*.ts`) — this closes the matching house-style
// gap rather than leaving it a silent omission (CCR-QD-119). Folded into the
// same set as `test/`, not a third bucket: nothing here needs `SWITCH_BUDGET`/
// `HAS_CUSTOM_BUDGET`/`UNTRACED_BUDGET` tracking or the non-`testScope` rules
// (`no-async` and friends are as legitimate in a bench body as in a test
// one), so treating bench as test-scoped is exactly the right amount of
// coverage.
const benchSources = readdirSync(packagesDir).flatMap((pkg) =>
  collect(join(packagesDir, pkg, "bench"), { includeTests: true })
);
const testSourceSet = new Set([...testSources, ...benchSources]);
const sources = [...srcSources, ...testSources, ...benchSources];

/**
 * A conservative regex-literal matcher, blanked out before line-comment
 * stripping below.
 *
 * Without this, a regex literal containing `//` (e.g. `/https?:\/\//`) gets
 * cut by the very next `.replace(/\/\/.*$/, "")` — `strip()` sees the
 * literal's own escaped `\/\/` as a line-comment opener and truncates the
 * line there, silently hiding whatever the rest of it held from every rule
 * below. Anchored on the character immediately preceding the `/` (`=`, `(`,
 * `:`, `,`, or start of line — the syntactic positions a regex literal
 * actually starts from: an assignment, an argument, an object value, a list
 * item) rather than matching every bare `/.../ `, so an ordinary division
 * expression (`x = a / b`) is never mistaken for one: the character right
 * after that anchor is required to be `/` itself, which a division's left
 * operand never is. Latent, not live — no regex literal containing `//`
 * exists in the scanned tree today.
 */
const REGEX_LITERAL = /(^|[=(:,])(\s*)(\/(?:[^/\\\n]|\\.)+\/[a-z]*)/g;

/** Strip line comments, block comments, string and regex literals to cut false positives. */
const strip = (line) =>
  line
    .replace(REGEX_LITERAL, (_m, pre, ws, lit) => pre + ws + "_".repeat(lit.length))
    .replace(/\/\/.*$/, "")
    .replace(/\/\*.*?\*\//g, "")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    // A single-line template literal: blank its text, keep each `${…}` expression,
    // because code in an interpolation is still code. Without this the word "as"
    // in a message (`wrote as ${name}`) read as a type assertion. A template that
    // spans lines is not handled here, as with every other literal in this function.
    .replace(/`((?:[^`\\]|\\.)*)`/g, (_m, inner) =>
      `\`${inner
        .split(/(\$\{[^}]*\})/)
        .map((part) => (part.startsWith("${") ? part : ""))
        .join("")}\``,
    );

let failures = 0;

/** @type {Map<string, number[]>} */
const switchLines = new Map();

/** @type {Map<string, number[]>} */
const hasCustomLines = new Map();

/** @type {Map<string, number[]>} */
const untracedLines = new Map();

/** @type {Map<string, number[]>} */
const anyLines = new Map();

/** @type {Map<string, number[]>} */
const schemaErrorLines = new Map();
/** Names of the `Schema.TaggedError` classes found in src, for the AGENTS.md §4 table check. @type {Set<string>} */
const schemaErrorNames = new Set();

/** @type {Map<string, number[]>} */
const decisionReadLines = new Map();
const sinkReadLines = new Map();
/** @type {Map<string, number[]>} */
const sinkDeliverLines = new Map();
const admissionLines = new Map();
const maxDepthDefaultLines = new Map();
const portDoubleLines = new Map();
const auditHandLayerLines = new Map();

for (const file of sources) {
  const rel = relative(ROOT, file);
  const isTestFile = testSourceSet.has(file);
  const exempt = EXEMPTIONS[rel] ?? [];
  // Normalized once, up front: a CRLF-terminated line's trailing `\r` survives
  // a plain `.split("\n")`, and `.` never matches `\r` — so every `$`-anchored
  // check below (strip()'s own `//.*$`, no-extensionless-relative-import,
  // etc.) would silently fail to match all the way to the true end of line on
  // a file saved with Windows line endings. This repo has no
  // .gitattributes/.editorconfig forcing LF, so a CRLF-authored file is a real
  // possibility, not a hypothetical.
  const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
  let inBlockComment = false;
  let inImport = false;
  let importSpan = 0;
  let importBraceDepth = 0;

  lines.forEach((raw, index) => {
    // Track multi-line comments so prose in doc blocks never trips a rule.
    const opens = (raw.match(/\/\*/g) ?? []).length;
    const closes = (raw.match(/\*\//g) ?? []).length;
    const wasInComment = inBlockComment;
    inBlockComment = inBlockComment ? closes < opens || closes === 0 : opens > closes;
    if (wasInComment) return;

    const line = strip(raw);
    if (line.trim() === "" || line.trimStart().startsWith("*")) return;

    // A new import/export-from clause always starts its own span, even when it
    // follows another one with no blank line between — otherwise back-to-back
    // clauses share one accumulating brace depth and the second closes on the
    // first's leftover balance instead of its own.
    const startsImport = IMPORT_START.test(line);
    if (startsImport) {
      importBraceDepth = 0;
      importSpan = 0;
    }
    const importActive = inImport || startsImport;
    if (importActive) {
      importSpan += 1;
      const braceOpens = (line.match(/\{/g) ?? []).length;
      const braceCloses = (line.match(/\}/g) ?? []).length;
      importBraceDepth += braceOpens - braceCloses;
      const sawFrom = IMPORT_END.test(line);
      // Closes on `from` (the normal case) or on the statement's own braces
      // balancing back to zero without ever seeing one (the from-less local
      // rename case) — whichever this particular line actually is.
      inImport = !sawFrom && importBraceDepth > 0 && importSpan < IMPORT_MAX_LINES;
    } else {
      importSpan = 0;
    }

    // These five budgets are src-only by design (SWITCH_BUDGET/HAS_CUSTOM_BUDGET/
    // UNTRACED_BUDGET/ANY_BUDGET/SCHEMA_ERROR_BUDGET are keyed to specific src
    // files) — a test
    // file's switch, hasCustom, Effect.fnUntraced or any usage, if one ever
    // appears, is not what any budget tracks.
    if (!isTestFile && SWITCH.test(line)) {
      const found = switchLines.get(rel) ?? [];
      found.push(index + 1);
      switchLines.set(rel, found);
    }

    if (
      !isTestFile &&
      HAS_CUSTOM_CALL.test(line) &&
      !HAS_CUSTOM_EXEMPT_PREFIXES.some((prefix) => rel.startsWith(prefix))
    ) {
      const found = hasCustomLines.get(rel) ?? [];
      found.push(index + 1);
      hasCustomLines.set(rel, found);
    }

    // Src-only, like the two budgets above — a test file's own use of
    // `Effect.fnUntraced` (none exists today) is not what this budget tracks.
    if (!isTestFile && UNTRACED_CALL.test(line)) {
      const found = untracedLines.get(rel) ?? [];
      found.push(index + 1);
      untracedLines.set(rel, found);
    }

    // Scoped to ANY_BUDGET's own files only, unlike the other budgets above:
    // oxlint's `no-explicit-any` (AST-based, no false positives) already
    // enforces "no `any` anywhere except a file-scoped `.oxlintrc.json`
    // override" across the whole codebase — this only needs to catch a
    // silent, unreviewed *growth* of `any` usage inside an already-exempted
    // file. A codebase-wide regex sweep for the plain English word "any"
    // is not safe to run more broadly than that: it false-positives on
    // ordinary prose in doc comments (confirmed — it matched "reach back to
    // any sink's own log" in a JSX comment of the old React dock). Counts every
    // `any` token on the line, not just whether the line has one — a single
    // line here (`HttpApiMiddleware<any, any, any>`) legitimately carries
    // several.
    if (!isTestFile && rel in ANY_BUDGET) {
      const matches = line.match(ANY_TYPE) ?? [];
      if (matches.length > 0) {
        const found = anyLines.get(rel) ?? [];
        for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
        anyLines.set(rel, found);
      }
    }

    // Src-only, like UNTRACED_BUDGET above — a test file declaring its own
    // error class (none does today) is not what this budget tracks.
    if (!isTestFile && SCHEMA_TAGGED_ERROR.test(line)) {
      const found = schemaErrorLines.get(rel) ?? [];
      found.push(index + 1);
      schemaErrorLines.set(rel, found);
      const declared = /\bexport\s+class\s+(\w+)\s+extends\s+Schema\.TaggedError\b/.exec(line);
      if (declared?.[1] !== undefined) schemaErrorNames.add(declared[1]);
    }

    // Library source only (`packages/*/src`): a test reads raw results on
    // purpose, to pin what `outcomeOf` reads them as. Every read on the line
    // counts — `AsyncResult.isSuccess(r) && !r.waiting` is two.
    {
      const reads = rawDecisionReadsIn(rel, line, isTestFile);
      if (reads > 0) {
        const found = decisionReadLines.get(rel) ?? [];
        for (let i = 0; i < reads; i += 1) found.push(index + 1);
        decisionReadLines.set(rel, found);
      }
    }
    // Library source only, like the decision-read scan above: a test decodes
    // untrusted input on purpose, to pin what the untrusted decoder makes of it.
    if (!isTestFile && rel.startsWith("packages/")) {
      const matches = line.match(UNTRUSTED_DECODE_TOKEN) ?? [];
      if (matches.length > 0) {
        const found = UNTRUSTED_DECODE_LINES.get(rel) ?? [];
        for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
        UNTRUSTED_DECODE_LINES.set(rel, found);
      }
    }
    // Library source only, like the scans above: a test calls the planners on purpose.
    if (!isTestFile && rel.startsWith("packages/")) {
      const matches = line.match(HYDRATION_SEAM_TOKEN) ?? [];
      if (matches.length > 0) {
        const found = HYDRATION_SEAM_LINES.get(rel) ?? [];
        for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
        HYDRATION_SEAM_LINES.set(rel, found);
      }
    }
    // The audit package's source only: a test builds the breaker directly on purpose.
    if (!isTestFile && rel.startsWith("packages/audit/src/")) {
      const matches = line.match(GUARDED_STORE_CALL_TOKEN) ?? [];
      if (matches.length > 0) {
        const found = GUARDED_STORE_CALL_LINES.get(rel) ?? [];
        for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
        GUARDED_STORE_CALL_LINES.set(rel, found);
      }
    }
    // Library source only: the sink is read in one place (`SinkEmit.ts`), so
    // "an observer can never deny" (INV-QD-035) has locality. A presence read
    // for reporting, not an emission, is allowlisted by file.
    if (!isTestFile && rel.startsWith("packages/") && SINK_READ.test(line)) {
      const found = sinkReadLines.get(rel) ?? [];
      found.push(index + 1);
      sinkReadLines.set(rel, found);
    }
    // Library source only: a record reaches a sink in one place, `deliverRecord`, so the sink's
    // declared redaction is applied before any sink sees it (ADR-QD-235, INV-QD-467).
    if (!isTestFile && /^packages\/[^/]+\/src\//.test(rel)) {
      const matches = line.match(SINK_DELIVER_TOKEN) ?? [];
      if (matches.length > 0) {
        const found = sinkDeliverLines.get(rel) ?? [];
        for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
        sinkDeliverLines.set(rel, found);
      }
    }
    // Library source only: admission (the depth gate and the `maxDepth` default)
    // is shared by both interpreters, so it has one home (ARCH-41).
    if (!isTestFile && rel.startsWith("packages/")) {
      if (POLICY_TOO_DEEP_NEW.test(line)) {
        const found = admissionLines.get(rel) ?? [];
        found.push(index + 1);
        admissionLines.set(rel, found);
      }
      if (MAX_DEPTH_DEFAULT.test(line)) {
        const found = maxDepthDefaultLines.get(rel) ?? [];
        found.push(index + 1);
        maxDepthDefaultLines.set(rel, found);
      }
    }
    // Test-scope only, unlike every budget above: PORT_DOUBLE_BUDGET is about
    // how tests describe a broken port, and shipped source constructs these
    // errors legitimately (each port's description, `PortAccess.ts`).
    if ((isTestFile || rel.startsWith("features/")) && PORT_ERROR_CONSTRUCTION.test(line)) {
      const found = portDoubleLines.get(rel) ?? [];
      found.push(index + 1);
      portDoubleLines.set(rel, found);
    }
    if ((isTestFile || rel.startsWith("features/")) && AUDIT_HAND_LAYER.test(line)) {
      const found = auditHandLayerLines.get(rel) ?? [];
      found.push(index + 1);
      auditHandLayerLines.set(rel, found);
    }

    for (const rule of RULES) {
      if (isTestFile && !rule.testScope) continue;
      if (exempt.includes(rule.id)) continue;
      if (rule.files !== undefined && !rule.files.includes(rel)) continue;
      if (rule.under !== undefined && !rel.startsWith(rule.under)) continue;
      if (rule.skipLineComments === true && isCommentOnlyLine(raw)) continue;
      if (rule.id === "no-type-assertion" && importActive) continue;
      if (rule.re.test(rule.raw === true ? raw : line)) {
        failures += 1;
        console.error(
          `${rel}:${index + 1}  [${rule.id}] ${rule.message}\n    ${raw.trim()}`
        );
      }
    }
  });
}

// ---------------------------------------------------------------------------
// §5a — dispatch through `Match`, not `switch`. Checked against the declared
// budget, so an exception has to be written down to survive.
// ---------------------------------------------------------------------------

let declaredSwitches = 0;

for (const [rel, budget] of Object.entries(SWITCH_BUDGET)) {
  const found = switchLines.get(rel) ?? [];
  declaredSwitches += budget;
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [no-switch] declares ${budget} deliberate switch(es), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    ${
          found.length > budget
            ? "A new switch needs a reason in AGENTS.md §5a and this budget, or Match instead."
            : "One was converted — update AGENTS.md §5a and this budget so the two agree."
        }`,
    );
  }
}

for (const [rel, found] of switchLines) {
  if (rel in SWITCH_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [no-switch] Dispatch with effect/Match, not switch — AGENTS.md §5a.\n` +
      `    A hot path that genuinely needs one is declared in SWITCH_BUDGET with its reason.`,
  );
}

// `SWITCH_BUDGET` keys on file + exact count alone, which a rename cannot
// trip: `evaluateNode`/`mergeFields`/`judgeMatcher`/`resolveRef` renamed to
// anything else would still leave the count matching, while AGENTS.md §5a's
// table (and the prose comment above `SWITCH_BUDGET` itself) silently name a
// symbol that no longer exists. Checked here as a plain grep-per-name against
// the budgeted file's own text, so a rename fails the gate the same way a
// count drift already does, rather than rotting the table unnoticed.
for (const [rel, names] of Object.entries(SWITCH_BUDGET_NAMES)) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  for (const name of names) {
    if (new RegExp(`\\b${name}\\b`).test(content)) continue;
    failures += 1;
    console.error(
      `${rel}  [switch-budget-names] AGENTS.md §5a's table names \`${name}\` for this file's ` +
        `declared switch(es), but no such identifier appears in it any more — the function was ` +
        `renamed without updating AGENTS.md §5a's table and SWITCH_BUDGET_NAMES together.`,
    );
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-055 — `hasCustom(...)` usage outside core/testing is a named
// allowlist, not a grep. An escape hatch with no friction becomes the default
// path; this makes reaching for it anywhere new a conscious, reviewed edit,
// checked in both directions like SWITCH_BUDGET above.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(HAS_CUSTOM_BUDGET)) {
  const found = hasCustomLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [hasCustom-budget] declares ${budget} hasCustom(...) call(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update HAS_CUSTOM_BUDGET in scripts/check-house-style.mjs so the two agree.`,
    );
  }
}

for (const [rel, found] of hasCustomLines) {
  if (rel in HAS_CUSTOM_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [hasCustom-budget] New hasCustom(...) usage outside core/testing.\n` +
      `    Add it to HAS_CUSTOM_BUDGET in scripts/check-house-style.mjs with its exact count — a ` +
      `conscious, reviewed opt-in, not a silent grep hit (ADR-QD-055).`,
  );
}

// ---------------------------------------------------------------------------
// ADR-QD-073 — `Effect.fnUntraced(...)` is AGENTS.md §5's measured, budgeted
// exception to "every effectful function is a named Effect.fn". Checked in
// both directions like SWITCH_BUDGET/HAS_CUSTOM_BUDGET above: too few means a
// declared site was converted back or removed and AGENTS.md §5 now overstates
// the exception; too many means a new, unreviewed site adopted it without
// updating the table and the budget together.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(UNTRACED_BUDGET)) {
  const found = untracedLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [untraced-budget] declares ${budget} Effect.fnUntraced(...) call(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update UNTRACED_BUDGET in scripts/check-house-style.mjs and AGENTS.md §5's table so all three agree.`,
    );
  }
}

for (const [rel, found] of untracedLines) {
  if (rel in UNTRACED_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [untraced-budget] New Effect.fnUntraced(...) usage.\n` +
      `    Add it to UNTRACED_BUDGET in scripts/check-house-style.mjs and AGENTS.md §5's table with a ` +
      `benchmark backing it — a conscious, reviewed opt-in, not a silent grep hit (ADR-QD-073).`,
  );
}

// Same rename-proofing as SWITCH_BUDGET_NAMES above, for AGENTS.md §5's table
// (BS-06).
for (const [rel, names] of Object.entries(UNTRACED_BUDGET_NAMES)) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  for (const name of names) {
    if (new RegExp(`\\b${name}\\b`).test(content)) continue;
    failures += 1;
    console.error(
      `${rel}  [untraced-budget-names] AGENTS.md §5's table names \`${name}\` for this file's ` +
        `declared Effect.fnUntraced(...) call(s), but no such identifier appears in it any more — ` +
        `the function was renamed without updating AGENTS.md §5's table and UNTRACED_BUDGET_NAMES together.`,
    );
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-075 — `any` is AGENTS.md §6's flat ban, except the one measured
// exception below. oxlint's `no-explicit-any` (AST-based, correct everywhere)
// already enforces it codebase-wide except for the file(s) `.oxlintrc.json`
// scopes an override to; this budget adds the same both-directions discipline
// `SWITCH_BUDGET`/`HAS_CUSTOM_BUDGET`/`UNTRACED_BUDGET` give their own
// exceptions, so an override cannot silently grow to cover an unrelated,
// unreviewed `any` added to that same file later. Deliberately scoped to only
// the files ANY_BUDGET names (see the scan loop above) rather than a
// codebase-wide sweep, which a plain-English word like "any" is not safe to
// regex-match against prose-heavy doc comments.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(ANY_BUDGET)) {
  const found = anyLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [any-budget] declares ${budget} any(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update ANY_BUDGET in scripts/check-house-style.mjs so the two agree.`,
    );
  }
}

// ---------------------------------------------------------------------------
// The `any` ban's two enforcement halves — `.oxlintrc.json`'s override scope
// and this file's `ANY_BUDGET` keys — are two independently maintained lists
// describing the same set of files, and nothing before this compared them.
// `ANY_BUDGET`'s scan loop only counts `any` inside a file already in
// `ANY_BUDGET` (`rel in ANY_BUDGET` above), so a *second* `.oxlintrc.json`
// override naming a new file disables oxlint's AST-based check there while
// this budget never counts it at all — an unpoliced `any`-zone that would
// pass every gate. Checked as a plain set-equality, both directions: an
// override with no budget entry, or a budget entry with no override, is
// exactly the drift `SWITCH_BUDGET`/`UNTRACED_BUDGET`/`ANY_BUDGET` itself
// exist to make impossible for their own axes.
// ---------------------------------------------------------------------------

const oxlintConfig = JSON.parse(readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"));
const oxlintAnyOverrideFiles = new Set(
  (oxlintConfig.overrides ?? [])
    .filter((override) => override.rules?.["no-explicit-any"] === "off")
    .flatMap((override) => override.files ?? []),
);
const anyBudgetFiles = new Set(Object.keys(ANY_BUDGET));

for (const rel of oxlintAnyOverrideFiles) {
  if (anyBudgetFiles.has(rel)) continue;
  failures += 1;
  console.error(
    `.oxlintrc.json  [any-budget-oxlint-mismatch] "${rel}" disables no-explicit-any but has no ` +
      `ANY_BUDGET entry in scripts/check-house-style.mjs — an unpoliced any-zone. Add it with its exact count.`,
  );
}

for (const rel of anyBudgetFiles) {
  if (oxlintAnyOverrideFiles.has(rel)) continue;
  failures += 1;
  console.error(
    `scripts/check-house-style.mjs  [any-budget-oxlint-mismatch] ANY_BUDGET names "${rel}", but ` +
      `.oxlintrc.json has no matching no-explicit-any override there — oxlint would already fail it.`,
  );
}

// ---------------------------------------------------------------------------
// AGENTS.md §4 — `Schema.TaggedError` is the measured, budgeted exception to
// `Data.TaggedError` (ADR-QD-060, narrowed by ADR-QD-072). Checked in both
// directions like UNTRACED_BUDGET above: too few means a declared class was
// migrated back or removed and AGENTS.md §4's table now overstates the
// exception; too many means a new, unreviewed class adopted it without
// updating the table and the budget together.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(SCHEMA_ERROR_BUDGET)) {
  const found = schemaErrorLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [schema-error-budget] declares ${budget} Schema.TaggedError class(es), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update SCHEMA_ERROR_BUDGET in scripts/check-house-style.mjs and AGENTS.md §4's table so all three agree.`,
    );
  }
}

for (const [rel, found] of schemaErrorLines) {
  if (rel in SCHEMA_ERROR_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [schema-error-budget] New Schema.TaggedError class.\n` +
      `    Add it to SCHEMA_ERROR_BUDGET in scripts/check-house-style.mjs and AGENTS.md §4's table, ` +
      `naming which boundary it crosses — a conscious, reviewed opt-in, not a silent grep hit.`,
  );
}

// AGENTS.md §4's table is checked by name, not only by count: a row naming a
// class that is not declared, or a declared class with no row, fails (ARCH-27).
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Class\s*\|\s*Crosses\s*\|/.test(l));
  const listed = new Set();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`(\w+)`/.exec(agents[i]);
      if (m?.[1] !== undefined) listed.add(m[1]);
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [schema-error-table] the §4 `| Class | Crosses |` table was not found.");
  }
  for (const name of listed) {
    if (schemaErrorNames.has(name)) continue;
    failures += 1;
    console.error(`AGENTS.md  [schema-error-table] §4 lists ${name} but no Schema.TaggedError class ${name} is declared.`);
  }
  for (const name of schemaErrorNames) {
    if (listed.has(name)) continue;
    failures += 1;
    console.error(`AGENTS.md  [schema-error-table] ${name} is a declared Schema.TaggedError class with no row in §4's table.`);
  }
}

// ---------------------------------------------------------------------------
// INV-QD-035 / ADR-QD-044 / ARCH-16 — the DecisionSink is read once, by
// `SinkEmit.ts`'s `sinkEmitter`, which carries the guard that stops a sink
// from denying. A second read is a second copy of that guard to forget.
// Checked in both directions: `SinkEmit.ts` must hold exactly one.
// ---------------------------------------------------------------------------

for (const [rel, found] of sinkReadLines) {
  if (rel in SINK_READ_ALLOWED) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [sink-read-once] serviceOption(DecisionSink) outside SinkEmit.ts.\n` +
      `    Emit through sinkEmitter (packages/core/src/SinkEmit.ts) so an observer can never deny (INV-QD-035).`,
  );
}

for (const [rel, count] of Object.entries(SINK_READ_ALLOWED)) {
  const found = sinkReadLines.get(rel) ?? [];
  if (found.length !== count) {
    failures += 1;
    console.error(
      `${rel}  [sink-read-once] declares ${count} DecisionSink read(s), found ${found.length}.\n` +
        `    Update SINK_READ_ALLOWED in scripts/check-house-style.mjs so it agrees with the code.`,
    );
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-235 / INV-QD-467 — a record reaches a sink through `deliverRecord` only,
// which projects it by the sink's declared redaction first. A `.record(` call in
// package source outside `SinkEmit.ts` is a second delivery path that skips the
// projection. Checked in both directions like sink-read-once above.
// ---------------------------------------------------------------------------

for (const [rel, found] of sinkDeliverLines) {
  if (rel in SINK_DELIVER_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [sink-deliver-once] a \`.record(\` call outside deliverRecord.\n` +
      `    Hand a record to a sink through deliverRecord (packages/core/src/SinkEmit.ts) so its redaction applies (INV-QD-467).`,
  );
}

for (const [rel, count] of Object.entries(SINK_DELIVER_BUDGET)) {
  const found = sinkDeliverLines.get(rel) ?? [];
  if (found.length !== count) {
    failures += 1;
    console.error(
      `${rel}  [sink-deliver-once] declares ${count} \`.record(\` call(s), found ${found.length}.\n` +
        `    Update SINK_DELIVER_BUDGET in scripts/check-house-style.mjs so it agrees with the code.`,
    );
  }
}

// ---------------------------------------------------------------------------
// INV-QD-037 / ADR-QD-100 / ARCH-41 — a question is admitted once, by
// `Admission.ts`, for `walk` and `toPredicate` alike; the `maxDepth` default
// lives in `questionOf`. A second `new PolicyTooDeep(` or `?? DEFAULT_MAX_DEPTH`
// is a second copy of a rule the two interpreters must agree on. Checked in both
// directions like sink-read-once above.
// ---------------------------------------------------------------------------

for (const [rel, found] of admissionLines) {
  if (rel in ADMISSION_ALLOWED) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [admission-once] new PolicyTooDeep outside Admission.ts.\n` +
      `    Admit through admit (packages/core/src/Admission.ts) so evaluate and toPredicate share one depth gate (INV-QD-037).`,
  );
}

for (const [rel, count] of Object.entries(ADMISSION_ALLOWED)) {
  const found = admissionLines.get(rel) ?? [];
  if (found.length !== count) {
    failures += 1;
    console.error(
      `${rel}  [admission-once] declares ${count} PolicyTooDeep construction(s), found ${found.length}.\n` +
        `    Update ADMISSION_ALLOWED in scripts/check-house-style.mjs so it agrees with the code.`,
    );
  }
}

for (const [rel, found] of maxDepthDefaultLines) {
  if (rel === MAX_DEPTH_DEFAULT_HOME) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [admission-once] a second maxDepth default.\n` +
      `    questionOf (${MAX_DEPTH_DEFAULT_HOME}) is the only place maxDepth defaults; ask through a Question (ARCH-41).`,
  );
}
if ((maxDepthDefaultLines.get(MAX_DEPTH_DEFAULT_HOME) ?? []).length !== 1) {
  failures += 1;
  console.error(
    `${MAX_DEPTH_DEFAULT_HOME}  [admission-once] expected exactly one \`?? DEFAULT_MAX_DEPTH\`.`,
  );
}

// ---------------------------------------------------------------------------
// AGENTS.md §13 / ADR-QD-017 — a decision result is read once, by `outcomeOf`.
// Checked in both directions like SWITCH_BUDGET above: a new raw read anywhere
// in library source is a second home for the stale-allow rule, and a budgeted
// read disappearing means the table above describes code that moved.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(DECISION_READ_BUDGET)) {
  const found = decisionReadLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [decision-read-budget] declares ${budget} raw decision read(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update DECISION_READ_BUDGET in scripts/check-house-style.mjs, with the reason, so the two agree.`,
    );
  }
}

for (const [rel, found] of decisionReadLines) {
  if (rel in DECISION_READ_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [decision-read-budget] Raw read of a decision result's AsyncResult state.\n` +
      `    Read it with outcomeOf (or its projection currentDecision) instead — a waiting result still ` +
      `holds the previous answer, and a failure keeps it as previousSuccess (ADR-QD-017, AGENTS.md §13).`,
  );
}

// A declaration, not a mention: both files name their function in prose too,
// so a bare word match would survive the rename it exists to catch.
for (const [rel, names] of Object.entries(DECISION_READ_BUDGET_NAMES)) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  for (const name of names) {
    if (new RegExp(`\\b(?:const|function)\\s+${name}\\b`).test(content)) continue;
    failures += 1;
    console.error(
      `${rel}  [decision-read-budget-names] DECISION_READ_BUDGET's reason names \`${name}\`, but no ` +
        `such identifier appears in this file any more — renamed without updating the budget's names.`,
    );
  }
}

// ---------------------------------------------------------------------------
// AGENTS.md section 7a / ADR-QD-143 / INV-QD-305 — untrusted JSON is decoded
// once, by `untrustedDecoder`. Checked in both directions like the budgets
// above: a strict decode, a depth-guard call or a `Schema.decode*` anywhere
// else in library source is a seam assembling the recipe by hand, and a
// budgeted count moving means the table describes code that changed.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(UNTRUSTED_DECODE_BUDGET)) {
  const found = UNTRUSTED_DECODE_LINES.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [untrusted-decode] declares ${budget} untrusted-decode token(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update UNTRUSTED_DECODE_BUDGET in scripts/check-house-style.mjs and AGENTS.md section 7a's table, with the reason, so they agree.`,
    );
  }
}

for (const [rel, found] of UNTRUSTED_DECODE_LINES) {
  if (rel in UNTRUSTED_DECODE_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [untrusted-decode] Strict decode options, a depth-guard call, a Schema decode or a JSON.parse outside UntrustedDecode.ts.\n` +
      `    Decode untrusted input with untrustedDecoder (ADR-QD-143, AGENTS.md section 7a).`,
  );
}

for (const [rel, names] of Object.entries(UNTRUSTED_DECODE_BUDGET_NAMES)) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  for (const name of names) {
    if (new RegExp(`\\b(?:const|function)\\s+${name}\\b`).test(content)) continue;
    failures += 1;
    console.error(
      `${rel}  [untrusted-decode-names] UNTRUSTED_DECODE_BUDGET's reason names \`${name}\`, but no ` +
        `such declaration appears in this file any more: renamed without updating the budget's names.`,
    );
  }
}

// AGENTS.md section 7a's table is the budget stated for readers: its file column must be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Location\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [untrusted-decode-table] the section 7a `| Location | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in UNTRUSTED_DECODE_BUDGET && UNTRUSTED_DECODE_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [untrusted-decode-table] section 7a lists ${rel} (${count}), which UNTRUSTED_DECODE_BUDGET does not match.`);
  }
  for (const rel of Object.keys(UNTRUSTED_DECODE_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [untrusted-decode-table] ${rel} is in UNTRUSTED_DECODE_BUDGET with no row in section 7a's table.`);
  }
}

// ---------------------------------------------------------------------------
// AGENTS.md section 13 / ADR-QD-206 — the hydration planners and the event emitter are named
// only where each side's entry point calls them. Checked in both directions like the budgets
// above: a planner or emitter anywhere else in library source is a caller that can take a plan
// without its report, and a budgeted count moving means the table describes code that changed.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(HYDRATION_SEAM_BUDGET)) {
  const found = HYDRATION_SEAM_LINES.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [hydration-seam] declares ${budget} hydration seam token(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Call the planner only from its entry point; update HYDRATION_SEAM_BUDGET and AGENTS.md section 13's table together.`,
    );
  }
}

for (const [rel, found] of HYDRATION_SEAM_LINES) {
  if (rel in HYDRATION_SEAM_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [hydration-seam] A hydration planner or the event emitter outside the hydration engine, the event module and the seeded question.\n` +
      `    Call the planner only from its entry point; update HYDRATION_SEAM_BUDGET and AGENTS.md section 13's table together.`,
  );
}

for (const [rel, names] of Object.entries(HYDRATION_SEAM_BUDGET_NAMES)) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  for (const name of names) {
    if (new RegExp(`\\b(?:const|function)\\s+${name}\\b`).test(content)) continue;
    failures += 1;
    console.error(
      `${rel}  [hydration-seam-names] HYDRATION_SEAM_BUDGET_NAMES names \`${name}\`, but no ` +
        `such declaration appears in this file: it was renamed without the budget's names following.`,
    );
  }
}

// A count is per file, so a call moved to another function of the engine keeps it. Each entry point's own body must hold both of
// its side's calls.
{
  const engine = "packages/react/src/HydrationEngine.ts";
  const code = blankCode(readFileSync(join(ROOT, engine), "utf8").replace(/\r\n/g, "\n"));
  const nextDeclaration = /^(?:export\s+)?(?:const|function|interface|type|class)\b/m;
  for (const [entry, calls] of Object.entries(HYDRATION_ENTRY_CALLS)) {
    const at = code.search(new RegExp(`^(?:export\\s+)?const\\s+${entry}\\b`, "m"));
    if (at === -1) {
      failures += 1;
      console.error(`${engine}  [hydration-seam-calls] no top-level declaration of \`${entry}\` was found.`);
      continue;
    }
    const rest = code.slice(at + 1);
    const next = rest.search(nextDeclaration);
    const body = next === -1 ? rest : rest.slice(0, next);
    for (const call of calls) {
      if (new RegExp(`\\b${call}\\(`).test(body)) continue;
      failures += 1;
      console.error(
        `${engine}  [hydration-seam-calls] \`${entry}\` does not call \`${call}\`.\n` +
          `    An entry point calls its planner and then its emitter itself; a call moved elsewhere in the file keeps the count and loses the report.`,
      );
    }
  }
}

// AGENTS.md section 13's table is the budget stated for readers: its file column must be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Hydration seam\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [hydration-seam-table] the section 13 `| Hydration seam | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in HYDRATION_SEAM_BUDGET && HYDRATION_SEAM_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [hydration-seam-table] section 13 lists ${rel} (${count}), which HYDRATION_SEAM_BUDGET does not match.`);
  }
  for (const rel of Object.keys(HYDRATION_SEAM_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [hydration-seam-table] ${rel} is in HYDRATION_SEAM_BUDGET with no row in section 13's table.`);
  }
}

// ---------------------------------------------------------------------------
// AGENTS.md section 6 / ADR-QD-207 — the audit codec's record of the rows it made has one
// declaration, one write and one read, and only the admission step asks the guard that reads
// it. Checked in both directions like the budgets above: a second writer, reader or predicate
// is a way for a host to record or claim a row, and a budgeted count moving means the table
// describes code that changed.
// ---------------------------------------------------------------------------

/**
 * What the scan found naming, reaching or imitating the audit row record, by repo-relative path.
 *
 * @type {Map<string, Array<{ kind: string, text: string, line: number }>>}
 */
const AUDIT_ROW_RECORD_FOUND = new Map();
{
  const auditSources = srcSources.filter((file) => relative(ROOT, file).startsWith("packages/audit/src/"));
  try {
    const out = runTypescriptChild(AUDIT_ROW_RECORD_SCAN, [ROOT, ...auditSources], {
      timeoutMs: AUDIT_ROW_RECORD_SCAN_TIMEOUT_MS,
    });
    const scanned = JSON.parse(out);
    for (const [file, tokens] of Object.entries(scanned.tokens)) {
      AUDIT_ROW_RECORD_FOUND.set(relative(ROOT, file), tokens);
    }
    for (const file of scanned.unparsed) {
      failures += 1;
      console.error(
        `${relative(ROOT, file)}  [audit-row-record-scan] is in no packages/audit/tsconfig.src.json ` +
          `project, so what it says about the audit row record was not read.`,
      );
    }
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/audit-row-record-scan.mjs  [audit-row-record-scan] could not read the audit source ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a ` +
        `TypeScript upgrade can move: ${failureCause(error, AUDIT_ROW_RECORD_SCAN_TIMEOUT_MS)}`,
    );
  }
}

/** A file's tokens as `text (line n)`, for a failure message. */
const describeAuditTokens = (found) => found.map(({ text, line }) => `\`${text}\` (line ${line})`).join(", ");

for (const [rel, budget] of Object.entries(AUDIT_ROW_RECORD_BUDGET)) {
  const found = AUDIT_ROW_RECORD_FOUND.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [audit-row-record] declares ${budget} audit row record token(s), found ${found.length}` +
        `${found.length > 0 ? `: ${describeAuditTokens(found)}` : ""}.\n` +
        `    The record has one declaration, one write and one read; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.`,
    );
  }
}

for (const [rel, found] of AUDIT_ROW_RECORD_FOUND) {
  if (rel in AUDIT_ROW_RECORD_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, \`instanceof\`, \`globalThis\`, \`Symbol.for\` or a whole-module reach of the row's module outside the row's module and the admission step: ${describeAuditTokens(found)}.\n` +
      `    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.`,
  );
}

/**
 * A budgeted file's code with comments and strings blanked, or `undefined` when it is not there.
 *
 * A budgeted file that was renamed or removed is a failure of the rule that read it, reported once
 * per file under `tag`, and the rules after it still run.
 */
const auditRowRecordMissing = new Set();
const readAuditRowRecordCode = (rel, tag) => {
  const path = join(ROOT, rel);
  if (existsSync(path)) return blankCode(readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
  if (!auditRowRecordMissing.has(rel)) {
    auditRowRecordMissing.add(rel);
    failures += 1;
    console.error(
      `${rel}  [${tag}] ${rel} is named by AUDIT_ROW_RECORD_BUDGET but does not exist: ` +
        `it was renamed or removed without the budget following.`,
    );
  }
  return undefined;
};

for (const [rel, names] of Object.entries(AUDIT_ROW_RECORD_BUDGET_NAMES)) {
  const code = readAuditRowRecordCode(rel, "audit-row-record-names");
  if (code === undefined) continue;
  for (const name of names) {
    if (new RegExp(`\\b(?:const|function)\\s+${name}\\b`).test(code)) continue;
    failures += 1;
    console.error(
      `${rel}  [audit-row-record-names] AUDIT_ROW_RECORD_BUDGET_NAMES names \`${name}\`, but no ` +
        `such declaration appears in this file's code: it was renamed without the budget's names following.`,
    );
  }
}

// A count is per file, so a call moved to another function of the file keeps it. Each function's own body must hold its call,
// and the record itself is a `const` that is not exported.
{
  const nextDeclaration = /^(?:export\s+)?(?:const|function|interface|type|class)\b/m;
  for (const { file, fn, call } of AUDIT_ROW_RECORD_CALLS) {
    const code = readAuditRowRecordCode(file, "audit-row-record-calls");
    if (code === undefined) continue;
    const at = code.search(new RegExp(`^(?:export\\s+)?const\\s+${fn}\\b`, "m"));
    if (at === -1) {
      failures += 1;
      console.error(`${file}  [audit-row-record-calls] no top-level declaration of \`${fn}\` was found.`);
      continue;
    }
    const rest = code.slice(at + 1);
    const next = rest.search(nextDeclaration);
    const body = next === -1 ? rest : rest.slice(0, next);
    if (new RegExp(`\\b${call.replace(".", "\\.")}\\(`).test(body)) continue;
    failures += 1;
    console.error(
      `${file}  [audit-row-record-calls] \`${fn}\` does not call \`${call}\`.\n` +
        `    The record is written only by the codec's own function and read only by the guard; a call moved elsewhere in the file keeps the count and loses the rule.`,
    );
  }
  const entry = readAuditRowRecordCode("packages/audit/src/AuditEntry.ts", "audit-row-record-calls");
  if (entry !== undefined && !/^const\s+codecMade\s*=\s*new\s+WeakSet\b/m.test(entry)) {
    failures += 1;
    console.error(
      "packages/audit/src/AuditEntry.ts  [audit-row-record-calls] `codecMade` is not declared as a top-level `const` that is not exported.\n" +
        "    The record is module-private: an exported or rebound record lets a host record a row of its own.",
    );
  }
}

// AGENTS.md section 6's table is the budget stated for readers: its file column must be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Audit row record\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [audit-row-record-table] the section 6 `| Audit row record | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in AUDIT_ROW_RECORD_BUDGET && AUDIT_ROW_RECORD_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [audit-row-record-table] section 6 lists ${rel} (${count}), which AUDIT_ROW_RECORD_BUDGET does not match.`);
  }
  for (const rel of Object.keys(AUDIT_ROW_RECORD_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [audit-row-record-table] ${rel} is in AUDIT_ROW_RECORD_BUDGET with no row in section 6's table.`);
  }
}

// ---------------------------------------------------------------------------
// AGENTS.md section 6 / ADR-QD-223 — the audit breaker is built, and an audit store call bounded,
// only by the guarded store call. Checked in both directions like the budgets above: the
// constructor or the timeout anywhere else in `packages/audit/src` is a second caller that can
// choose its own probe bound, and a budgeted count moving means the table describes code that
// changed.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(GUARDED_STORE_CALL_BUDGET)) {
  const found = GUARDED_STORE_CALL_LINES.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [guarded-store-call] declares ${budget} guarded store call token(s), found ${found.length}` +
        `${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Call the breaker only through the guarded store call; update GUARDED_STORE_CALL_BUDGET and AGENTS.md section 6's table together.`,
    );
  }
}

for (const [rel, found] of GUARDED_STORE_CALL_LINES) {
  if (rel in GUARDED_STORE_CALL_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [guarded-store-call] The audit breaker's constructor or a store call's timeout outside the guarded store call.\n` +
      `    Call the breaker only through the guarded store call; update GUARDED_STORE_CALL_BUDGET and AGENTS.md section 6's table together.`,
  );
}

for (const [rel, names] of Object.entries(GUARDED_STORE_CALL_BUDGET_NAMES)) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) {
    failures += 1;
    console.error(
      `${rel}  [guarded-store-call-names] ${rel} is named by GUARDED_STORE_CALL_BUDGET_NAMES but does not exist: ` +
        `it was renamed or removed without the budget following.`,
    );
    continue;
  }
  const code = blankCode(readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
  for (const name of names) {
    if (new RegExp(`\\b(?:const|function)\\s+${name}\\b`).test(code)) continue;
    failures += 1;
    console.error(
      `${rel}  [guarded-store-call-names] GUARDED_STORE_CALL_BUDGET_NAMES names \`${name}\`, but no ` +
        `such declaration appears in this file's code: it was renamed without the budget's names following.`,
    );
  }
}

// AGENTS.md section 6's table is the budget stated for readers: its file column must be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Guarded store call\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [guarded-store-call-table] the section 6 `| Guarded store call | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in GUARDED_STORE_CALL_BUDGET && GUARDED_STORE_CALL_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [guarded-store-call-table] section 6 lists ${rel} (${count}), which GUARDED_STORE_CALL_BUDGET does not match.`);
  }
  for (const rel of Object.keys(GUARDED_STORE_CALL_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [guarded-store-call-table] ${rel} is in GUARDED_STORE_CALL_BUDGET with no row in section 6's table.`);
  }
}

// ---------------------------------------------------------------------------
// AGENTS.md section 6 / ADR-QD-184 — module-scope `let` and `var` bindings in library
// source are counted per file and allowed only where the table lists them with a reason.
// Checked in both directions like the budgets above: a new `let` or `var` is a
// reviewed edit, and a count moving means the table describes code that changed.
// ---------------------------------------------------------------------------

/**
 * The module-scope `let` and `var` bindings of every library source file, by repo-relative path,
 * each with the line it is declared on.
 *
 * @type {Map<string, Array<{ name: string, line: number }>>}
 */
const MODULE_STATE_FOUND = new Map();
{
  const libraryFiles = srcSources.filter((file) => relative(ROOT, file).startsWith("packages/"));
  try {
    const out = runTypescriptChild(MODULE_STATE_SCAN, [ROOT, ...libraryFiles], {
      timeoutMs: MODULE_STATE_SCAN_TIMEOUT_MS,
    });
    const scanned = JSON.parse(out);
    for (const [file, bindings] of Object.entries(scanned.bindings)) {
      MODULE_STATE_FOUND.set(relative(ROOT, file), bindings);
    }
    for (const file of scanned.unparsed) {
      failures += 1;
      console.error(
        `${relative(ROOT, file)}  [module-state-scan] is in no packages/*/tsconfig.src.json ` +
          `project, so its module-scope bindings were not read.`,
      );
    }
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/module-state-scan.mjs  [module-state-scan] could not read library source ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a ` +
        `TypeScript upgrade can move: ${failureCause(error, MODULE_STATE_SCAN_TIMEOUT_MS)}`,
    );
  }
}

/** A file's bindings as `name (line n)`, for a failure message. */
const describeBindings = (found) =>
  found.map(({ name, line }) => `${name} (line ${line})`).join(", ");

for (const [rel, budget] of Object.entries(MODULE_STATE_BUDGET)) {
  const found = MODULE_STATE_FOUND.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [module-state] declares ${budget} module-scope let/var binding(s), ` +
        `found ${found.length}${found.length > 0 ? `: ${describeBindings(found)}` : ""}.\n` +
        `    Update MODULE_STATE_BUDGET in scripts/check-house-style.mjs and AGENTS.md ` +
        `section 6's module-state table, with the reason, so they agree.`,
    );
  }
}

for (const [rel, found] of MODULE_STATE_FOUND) {
  if (rel in MODULE_STATE_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}  [module-state] A module-scope let or var in library source: ` +
      `${describeBindings(found)}.\n` +
      `    A rebindable module-scope name is allowed only where AGENTS.md section 6 lists ` +
      `it with a reason (ADR-QD-184).`,
  );
}

for (const [rel, names] of Object.entries(MODULE_STATE_BUDGET_NAMES)) {
  const counted = (MODULE_STATE_FOUND.get(rel) ?? []).map(({ name }) => name);
  for (const name of names) {
    if (counted.includes(name)) continue;
    failures += 1;
    console.error(
      `${rel}  [module-state-names] MODULE_STATE_BUDGET's reason names \`${name}\`, ` +
        `but the scan counts no such let or var binding in this file any more: renamed ` +
        `without updating the budget's names.`,
    );
  }
}

// AGENTS.md section 6's module-state table is the budget stated for readers: its file
// column must be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) =>
    /^\|\s*Module-scope state\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l),
  );
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*`?(\d+)`?\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error(
      "AGENTS.md  [module-state-table] the section 6 `| Module-scope state | Count | Why |` " +
        "table was not found.",
    );
  }
  for (const [rel, count] of listed) {
    if (rel in MODULE_STATE_BUDGET && MODULE_STATE_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(
      `AGENTS.md  [module-state-table] section 6 lists ${rel} (${count}), ` +
        `which MODULE_STATE_BUDGET does not match.`,
    );
  }
  for (const rel of Object.keys(MODULE_STATE_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(
      `AGENTS.md  [module-state-table] ${rel} is in MODULE_STATE_BUDGET ` +
        `with no row in section 6's table.`,
    );
  }
}

// ---------------------------------------------------------------------------
// §4 — Data.TaggedError tags carry no "qadi/" prefix, checked across line
// breaks. A per-line regex here would miss `Data.TaggedError(\n  "qadi/X",\n)`
// — most of Errors.ts's classes are written exactly that way — so this reads
// each file's full text with a dotAll regex instead of scanning line by line.
// ---------------------------------------------------------------------------

const TAGGED_ERROR_TAG = /Data\.TaggedError\(\s*["'`]([^"'`]*)["'`]/gs;

for (const file of sources) {
  const rel = relative(ROOT, file);
  const content = readFileSync(file, "utf8");
  for (const m of content.matchAll(TAGGED_ERROR_TAG)) {
    if (m[1].startsWith("qadi/")) {
      failures += 1;
      console.error(
        `${rel}  [no-prefixed-error-tag] Error tags are unprefixed — no "qadi/" ` +
          `(that's for service ids).\n    ${m[0].replace(/\s+/g, " ")}`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// §4 — Effect.catchTag array form only, checked across line breaks. The
// per-line rule this replaced matched `\.catchTags\s*\(\s*\{` against one line
// at a time and missed `Effect.catchTags(\n  {`, which is how this reads at
// AGENTS.md's own ~90-column hand-wrap width — the exact form the previous
// version's own doc comment claimed it enforced (CCR-QD-104).
// ---------------------------------------------------------------------------

const CATCHTAGS_OBJECT_FORM = /\.catchTags\s*\(\s*\{/g;

for (const file of sources) {
  const rel = relative(ROOT, file);
  const content = readFileSync(file, "utf8");
  for (const m of content.matchAll(CATCHTAGS_OBJECT_FORM)) {
    failures += 1;
    console.error(
      `${rel}  [no-catchtags-object-form] Effect.catchTag array form only — ` +
        `there is no catchTags({...}) here.\n    ${m[0].replace(/\s+/g, " ")}`,
    );
  }
}

// ---------------------------------------------------------------------------
// §1 — effect submodules import via `import * as X from "effect/X"`, checked
// across line breaks. The per-line rule this replaced tested one raw line at
// a time against a pattern requiring `import`, `{...}` and `from "effect/…"`
// all on it, so a named import wrapped across several lines — this codebase's
// own hand-wrap convention for a long specifier list — matched nothing on any
// single line (CCR-QD-104). `[^}]*` already spans newlines; only the `^`
// anchor needed multiline mode to find a match starting on any line, not just
// the file's first.
//
// `import type { X } from "effect/Y"` stays exempt for the same reason as
// before: "type " between `import` and `{` means `\s+\{` never matches right
// after `import`.
//
// One more exemption, exactly two specifiers: a file under `packages/effect-ui/` or
// `packages/devtools-ui/` (whose Effect UI wrapper and its tests are the other `effect/ui` caller) may
// import `effect/ui` and `effect/ui/testing` by name (D-07, AGENTS.md section 1, BEH-QD-889, BEH-QD-956),
// the form the installed guide uses. Anything else there, and either specifier anywhere else, is still
// refused. Planted self-tests keep both edges honest.
// ---------------------------------------------------------------------------

const NAMED_EFFECT_SUBMODULE_IMPORT = /^[ \t]*import\s+\{[^}]*\}\s+from\s+["'](effect\/[^"']+)["']/gm;

// The one exemption (D-07, AGENTS.md section 1, BEH-QD-889): `@qadi/effect-ui` and `@qadi/devtools-ui`
// import `effect/ui` and `effect/ui/testing`, and only those two specifiers, by name, as the installed
// guide does. Nothing else is exempt: not `effect/ui/<anything>`, not a named `effect/<Module>` import in
// the same package, and not either specifier in a sibling package, which `effect-ui-imports` refuses
// outright anyway.
const NAMED_EFFECT_UI_SPECIFIERS = new Set(["effect/ui", "effect/ui/testing"]);
const NAMED_EFFECT_UI_PACKAGES = ["packages/effect-ui/", "packages/devtools-ui/"];

/** The named `effect/*` imports of `text` this rule refuses, for a file at repo-relative path `rel`. */
const namedEffectSubmoduleImportRefusals = (rel, text) =>
  [...text.matchAll(NAMED_EFFECT_SUBMODULE_IMPORT)].filter(
    (m) => !(NAMED_EFFECT_UI_PACKAGES.some((root) => rel.startsWith(root)) && NAMED_EFFECT_UI_SPECIFIERS.has(m[1])),
  );

for (const file of sources) {
  const rel = relative(ROOT, file);
  const content = readFileSync(file, "utf8");
  for (const m of namedEffectSubmoduleImportRefusals(rel, content)) {
    failures += 1;
    console.error(
      `${rel}  [no-named-effect-submodule-import] Namespace-import effect ` +
        `submodules: import * as X from "effect/X".\n    ${m[0].replace(/\s+/g, " ")}`,
    );
  }
}

// Planted self-test: the exemption is exactly the two specifiers in effect-ui, and the rule still bites elsewhere.
for (const plant of [
  { what: "a named `effect/ui` import in effect-ui", rel: "packages/effect-ui/src/P.ts", text: 'import { Query } from "effect/ui";\n', refused: false },
  { what: "a named `effect/ui/testing` import in effect-ui", rel: "packages/effect-ui/test/P.ts", text: 'import { TestQuery } from "effect/ui/testing";\n', refused: false },
  { what: "a named `effect/Effect` import in effect-ui", rel: "packages/effect-ui/src/P.ts", text: 'import { Effect } from "effect/Effect";\n', refused: true },
  { what: "a named `effect/ui/Query` import in effect-ui", rel: "packages/effect-ui/src/P.ts", text: 'import { Query } from "effect/ui/Query";\n', refused: true },
  { what: "a named `effect/ui` import in devtools-ui", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: 'import { Mount } from "effect/ui";\n', refused: false },
  { what: "a named `effect/ui/testing` import in devtools-ui", rel: "packages/devtools-ui/test/effect-ui/P.ts", text: 'import { Scene } from "effect/ui/testing";\n', refused: false },
  { what: "a named `effect/ui/html` import in devtools-ui", rel: "packages/devtools-ui/test/effect-ui/P.ts", text: 'import { BrowserHost } from "effect/ui/html";\n', refused: true },
  { what: "a named `effect/Effect` import in devtools-ui", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: 'import { Effect } from "effect/Effect";\n', refused: true },
  { what: "a named `effect/ui` import in packages/react/src", rel: "packages/react/src/P.ts", text: 'import { Query } from "effect/ui";\n', refused: true },
]) {
  const refused = namedEffectSubmoduleImportRefusals(plant.rel, plant.text).length > 0;
  if (refused !== plant.refused) {
    failures += 1;
    console.error(
      `${JSON.stringify(plant.text)}  [no-named-effect-submodule-import-self-test] the rule ` +
        `${plant.refused ? "did not refuse" : "refused"} ${plant.what}.`,
    );
  }
}

// ---------------------------------------------------------------------------
// ARCH-10 — a test that needs a broken port scripts it from the port's
// description (`scriptedPort`), rather than hand-writing the port's error.
// Checked in both directions like the budgets above.
// ---------------------------------------------------------------------------

for (const [rel, budget] of Object.entries(PORT_DOUBLE_BUDGET)) {
  const found = portDoubleLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [port-double-budget] declares ${budget} line(s) constructing a port error, found ` +
        `${found.length}${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update PORT_DOUBLE_BUDGET in scripts/check-house-style.mjs so the two agree.`,
    );
  }
}

for (const [rel, found] of portDoubleLines) {
  if (rel in PORT_DOUBLE_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [port-double-budget] A test constructs a port error by hand.\n` +
      `    A broken port is \`scriptedPort(<port>Port, () => PortReply.fail(cause)).layer\` ` +
      `(@qadi/core), and a broken audit store is \`AuditTrailPortTest({ write: () => ` +
      `AuditPortReply.Fail({ cause }) }).layer\` (@qadi/audit); a test that needs the error as a ` +
      `value is added to PORT_DOUBLE_BUDGET in scripts/check-house-style.mjs with its exact count and reason.`,
  );
}

// ARCH-62 — the audit ports' own counterpart: a test scripts the shipped
// double (`AuditPortReply`) rather than building the port by hand.
for (const [rel, budget] of Object.entries(AUDIT_HAND_LAYER_BUDGET)) {
  const found = auditHandLayerLines.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(
      `${rel}  [audit-hand-layer-budget] declares ${budget} line(s) building an audit port, found ` +
        `${found.length}${found.length > 0 ? ` at line(s) ${found.join(", ")}` : ""}.\n` +
        `    Update AUDIT_HAND_LAYER_BUDGET in scripts/check-house-style.mjs so the two agree.`,
    );
  }
}

for (const [rel, found] of auditHandLayerLines) {
  if (rel in AUDIT_HAND_LAYER_BUDGET) continue;
  failures += 1;
  console.error(
    `${rel}:${found.join(", ")}  [audit-hand-layer-budget] A test builds an audit port by hand. ` +
      `A broken audit store is \`AuditTrailPortTest({ write: () => AuditPortReply.Fail({ cause }) }).layer\` ` +
      `(or \`AuditStagingPortTest\`); a test that cannot be scripted is added to AUDIT_HAND_LAYER_BUDGET ` +
      `with its exact count and reason.`,
  );
}

// ---------------------------------------------------------------------------
// ARCH-42 — `@qadi/core`'s test helpers cannot import `@qadi/testing` (it depends
// on core), so three observation helpers exist twice: `@qadi/testing`'s is the
// definition, core's `test/helpers.ts` is a twin. Each twin's body must equal
// the definition's once comments and whitespace are normalized, so a divergence
// fails here rather than showing up as a span or a log line a core test
// stopped seeing.
// ---------------------------------------------------------------------------

const TEST_HELPER_TWINS = [
  { name: "collectingTracer", definition: "packages/testing/src/CollectingTracer.ts" },
  { name: "collectingLogger", definition: "packages/testing/src/CollectingLogger.ts" },
  { name: "isolatedMetrics", definition: "packages/testing/src/IsolatedMetrics.ts" },
];
const TEST_HELPER_TWIN_HOME = "packages/core/test/helpers.ts";

/** `export const <name> = …;` as one whitespace-free string with comments removed, or undefined. */
const exportedConstBody = (source, name) => {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
  const start = code.search(new RegExp(`\\bexport\\s+const\\s+${name}\\b`));
  if (start === -1) return undefined;
  let depth = 0;
  for (let i = code.indexOf("=", start); i < code.length; i += 1) {
    const c = code[i];
    if ("([{".includes(c)) depth += 1;
    else if (")]}".includes(c)) depth -= 1;
    else if (c === ";" && depth === 0) {
      return code
        .slice(start, i + 1)
        .replace(/\s+/g, "")
        .replace(/,([)\]}>])/g, "$1");
    }
  }
  return undefined;
};

for (const { name, definition } of TEST_HELPER_TWINS) {
  const defined = exportedConstBody(readFileSync(join(ROOT, definition), "utf8"), name);
  const twin = exportedConstBody(readFileSync(join(ROOT, TEST_HELPER_TWIN_HOME), "utf8"), name);
  if (defined === undefined || twin === undefined || defined !== twin) {
    failures += 1;
    const why =
      defined === undefined
        ? `is not exported by ${definition}.`
        : twin === undefined
          ? "is not exported here."
          : `differs from ${definition}.`;
    console.error(
      `${TEST_HELPER_TWIN_HOME}  [test-helper-twin] \`${name}\` ${why}\n` +
        `    Core's test helpers cannot import @qadi/testing; a twin's body must equal the ` +
        `definition's (comments and whitespace aside). Edit them together.`,
    );
  }
}

// ---------------------------------------------------------------------------
// §9 — barrel `export * from` lines are alphabetical (case-sensitive ASCII).
// Only checked on files that are *purely* a barrel: `packages/promise/src/index.ts`
// is deliberately the implementation itself (ADR-QD-032), not a re-export list, so
// it is not one and is skipped.
// ---------------------------------------------------------------------------

const BARREL_LINE = /^export \* from ["'](\.\/[^"']+)["'];?$/;

// A leading doc comment (AGENTS.md's own "one-line summary" guidance
// encourages exactly this) must not silently disable the check for the rest
// of the file — only actual code lines decide whether this is a pure barrel.
const COMMENT_LINE = /^(\/\/|\/\*|\*\/|\*)/;

for (const rel of sources
  .map((file) => relative(ROOT, file))
  .filter((rel) => /(^|\/)index\.tsx?$/.test(rel))) {
  const lines = readFileSync(join(ROOT, rel), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !COMMENT_LINE.test(l));
  const specifiers = lines.map((line) => BARREL_LINE.exec(line)?.[1]);
  if (specifiers.some((s) => s === undefined)) continue; // not a pure barrel — skip

  for (let i = 1; i < specifiers.length; i += 1) {
    if (specifiers[i - 1] > specifiers[i]) {
      failures += 1;
      console.error(
        `${rel}  [barrel-order] "${specifiers[i]}" sorts before "${specifiers[i - 1]}" — ` +
          "keep barrel exports alphabetical (AGENTS.md §9).",
      );
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// §9 — the named barrels (ARCH-40, ADR-QD-047's amendment, ADR-QD-099, ADR-QD-204).
// A package whose root names modules that are only partly public names its
// exports per module, so a module's other names stay package-private (out of the
// barrel means not importable). An `export *` would silently re-widen the root
// to every name a module declares, and `barrel-order` above cannot see these
// barrels because they are not pure `export *` lists. NAMED_BARRELS is the
// record of which barrels are named, checked both ways. A listed barrel holds
// nothing but module groups, `export { … } from "./…"` and
// `export type { … } from "./…"`: no `export *`, no declaration, import or
// `export { … }` without a `from`, and no group whose module is outside the
// package's own `src/`. Each module has at most one value group and then at most
// one type group, a value group carries no inline `type` modifier, the groups run
// in module-path order and the names inside a group in name order (both
// case-sensitive ASCII, the order `barrel-order` asks of every other barrel). An
// index outside the list holding a relative named group is a named barrel nobody
// listed, and one mixing any named group with an `export *` is refused too. The
// same mixed shape is loud at `node scripts/check-api-surface.mjs`, so this is
// the second line behind it.
//
// Each index is read with TypeScript's own parse (`scripts/lib/barrel-scan.mjs`),
// not with a line pattern, so a statement after another on one line, a comment
// that says "export", or a group wrapped over many lines reads as what it is.
// `namedBarrelProblems` is a pure function of the path and the parsed statements,
// and every run plants one violation per reason into a copy of each listed barrel
// (and an unlisted named barrel, a mixed index, and two indexes the rule must
// leave alone) to see each refused: a reason that stopped matching would
// otherwise pass the real tree in silence.
// ---------------------------------------------------------------------------

const NAMED_BARRELS = [
  "packages/audit/src/index.ts",
  "packages/core/src/index.ts",
  "packages/devtools-ui/src/effect-ui/index.ts",
  "packages/devtools-ui/src/index.ts",
  "packages/devtools-ui/src/react/index.ts",
  "packages/devtools/src/index.ts",
  "packages/devtools/src/react/index.ts",
  "packages/devtools/src/server/index.ts",
  "packages/effect-ui/src/index.ts",
  "packages/react/src/index.ts",
];

/**
 * The parse of the barrels, and how long it may take: the TypeScript server behind it has no
 * timeout of its own, so a call that never returns is killed here, with that server, and fails
 * the check (`scripts/lib/typescript-server-child.mjs`).
 */
const BARREL_SCAN = join(ROOT, "scripts", "lib", "barrel-scan.mjs");
const BARREL_SCAN_TIMEOUT_MS = 120_000;

/** Case-sensitive ASCII order, the order every barrel's lists run in. */
const byAscii = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Whether `specifier`, written in the index at `rel`, names a module under that package's own `src/`. */
const inOwnSource = (rel, specifier) => {
  const src = /^packages\/[^/]+\/src\//.exec(rel)?.[0];
  if (src === undefined || !/^\.{1,2}\//.test(specifier)) return false;
  return posix.normalize(posix.join(posix.dirname(rel), specifier)).startsWith(src);
};

/**
 * The reasons the index at `rel`, read as `statements` (`scripts/lib/barrel-scan.mjs`), breaks
 * the named-barrel rule. Empty when it holds, which includes an index that is not a named barrel
 * at all.
 */
const namedBarrelProblems = (rel, statements) => {
  const groups = statements.filter((s) => s.form === "group");
  const stars = statements.filter((s) => s.form === "star");
  const problems = [];
  if (!NAMED_BARRELS.includes(rel)) {
    if (stars.length > 0 && groups.length > 0) {
      problems.push("mixes `export *` with a named group: name every export of the root, or none of them");
    } else if (groups.some((g) => /^\.{1,2}\//.test(g.specifier))) {
      problems.push("is a named barrel that NAMED_BARRELS does not list: add it there, or export `*`");
    }
    return problems;
  }
  for (const star of stars) {
    problems.push(
      `line ${star.line}: \`export *\` re-widens the interface to every name a module declares: name the exports per module`,
    );
  }
  for (const other of statements.filter((s) => s.form === "other")) {
    problems.push(
      `line ${other.line}: ${other.what} is not a module group: a named barrel holds only ` +
        "`export { … } from` and `export type { … } from` groups",
    );
  }
  if (groups.length === 0) problems.push("holds no named group");
  /** The value and type groups seen so far for each module. */
  const kinds = new Map();
  groups.forEach((group, i) => {
    const at = `line ${group.line}: "${group.specifier}"`;
    if (!inOwnSource(rel, group.specifier)) {
      problems.push(`line ${group.line}: re-exports "${group.specifier}", which is not a module of this package`);
    }
    const seen = kinds.get(group.specifier) ?? { value: 0, type: 0 };
    if (group.typeOnly) seen.type += 1;
    else {
      if (seen.type > 0) problems.push(`${at}: its type group comes before its value group: one value group, then one type group`);
      seen.value += 1;
      const inline = group.names.find((n) => n.typeOnly);
      if (inline !== undefined) {
        problems.push(`${at}: \`type ${inline.name}\` inside a value group: name it in the module's \`export type { … }\` group`);
      }
    }
    kinds.set(group.specifier, seen);
    if (seen.value > 1 || seen.type > 1) {
      problems.push(`${at}: more than one ${group.typeOnly ? "type" : "value"} group: one value group, then one type group, per module`);
    }
    for (let j = 1; j < group.names.length; j += 1) {
      if (byAscii(group.names[j - 1].name, group.names[j].name) >= 0) {
        problems.push(`${at}: ${group.names[j].name} sorts before ${group.names[j - 1].name} or repeats it: keep a group's names in name order`);
        break;
      }
    }
    const previous = groups[i - 1];
    if (previous !== undefined && byAscii(previous.specifier, group.specifier) > 0) {
      problems.push(`${at} sorts before "${previous.specifier}": keep the named groups in module-path order`);
    }
  });
  return problems;
};

/**
 * One planted violation per reason, appended to a listed barrel's text: `{ what, text, expect }`,
 * where every string of `expect` must be in one of the reasons the plant is refused with.
 */
const namedBarrelPlants = (text) => [
  { what: "`export *` after another statement on its line", text: `${text}\nexport { zz } from "./zz.ts"; export * from "./zz.ts";\n`, expect: ["`export *` re-widens"] },
  { what: "group out of module-path order", text: `${text}\nexport { zz } from "./zz.ts";\nexport { a } from "./!.ts";\n`, expect: ["module-path order"] },
  { what: "group from another package", text: `${text}\nexport { zz } from "@qadi/zz";\n`, expect: ["not a module of this package"] },
  { what: "relative group outside the package's source", text: `${text}\nexport { zz } from "../../zz/src/zz.ts";\n`, expect: ["not a module of this package"] },
  { what: "second value group for one module", text: `${text}\nexport { zy } from "./zz.ts";\nexport { zz } from "./zz.ts";\n`, expect: ["more than one value group"] },
  { what: "second type group for one module", text: `${text}\nexport type { Zy } from "./zz.ts";\nexport type { Zz } from "./zz.ts";\n`, expect: ["more than one type group"] },
  { what: "type group before its module's value group", text: `${text}\nexport type { Zz } from "./zz.ts";\nexport { zz } from "./zz.ts";\n`, expect: ["comes before its value group"] },
  { what: "inline type inside a value group", text: `${text}\nexport { type Zz, zz } from "./zz.ts";\n`, expect: ["inside a value group"] },
  { what: "group whose names are out of order", text: `${text}\nexport { zz, zy } from "./zz.ts";\n`, expect: ["keep a group's names in name order"] },
  { what: "declaration in the barrel", text: `${text}\nexport const leaked = 1;\n`, expect: ["a declaration or statement of its own is not a module group"] },
  { what: "name imported and re-exported with no from clause", text: `${text}\nimport { z } from "@qadi/core";\nexport { z };\n`, expect: ["an import declaration is not a module group", "an export with no from clause is not a module group"] },
  { what: "barrel with no group", text: "// nothing is named here\n", expect: ["holds no named group"] },
];

/** Indexes off the list: two the rule refuses, and two it must leave alone (a pure barrel, an implementation that re-exports a dependency's name). */
const UNLISTED_INDEX = "packages/zz/src/index.ts";
const namedBarrelUnlisted = [
  { what: "unlisted named barrel", text: 'export { a } from "./A.ts";\n', expect: ["NAMED_BARRELS does not list"] },
  { what: "index mixing `export *` with a group from another package", text: 'export * from "./A.ts";\nexport { x } from "@qadi/core";\n', expect: ["mixes `export *`"] },
  { what: "pure barrel", text: 'export * from "./A.ts";\nexport * from "./B.ts";\n', expect: [] },
  { what: "implementation re-exporting a dependency's name", text: 'export { PredicateNotRenderable } from "@qadi/core";\nexport const x = 1;\n', expect: [] },
];

const namedBarrelRels = new Set([
  ...NAMED_BARRELS,
  ...sources
    .map((file) => relative(ROOT, file))
    .filter((rel) => /^packages\/[^/]+\/src\/(?:.+\/)?index\.tsx?$/.test(rel)),
]);

{
  /** Every text the rule reads in this run: `{ rel, text, what?, expect? }`, a plant carrying what it plants. */
  const jobs = [];
  for (const rel of [...namedBarrelRels].sort()) {
    if (!existsSync(join(ROOT, rel))) {
      failures += 1;
      console.error(`${rel}  [named-barrel] is listed in NAMED_BARRELS and does not exist.`);
      continue;
    }
    const text = readFileSync(join(ROOT, rel), "utf8");
    jobs.push({ rel, text });
    if (NAMED_BARRELS.includes(rel)) {
      for (const plant of namedBarrelPlants(text)) jobs.push({ rel, ...plant });
    }
  }
  for (const plant of namedBarrelUnlisted) jobs.push({ rel: UNLISTED_INDEX, ...plant });

  const scratch = mkdtempSync(join(tmpdir(), "named-barrel-"));
  try {
    const names = jobs.map((job, i) => `f${i}${job.rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    jobs.forEach((job, i) => writeFileSync(join(scratch, names[i]), job.text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], jsx: "preserve", allowImportingTsExtensions: true },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(BARREL_SCAN, [scratch, ...names], { timeoutMs: BARREL_SCAN_TIMEOUT_MS }),
    );
    jobs.forEach((job, i) => {
      const problems = namedBarrelProblems(job.rel, parsed[i]);
      if (job.expect === undefined) {
        for (const problem of problems) {
          failures += 1;
          console.error(`${job.rel}  [named-barrel] ${problem} (AGENTS.md §9).`);
        }
        return;
      }
      const missed = job.expect.filter((want) => !problems.some((p) => p.includes(want)));
      if (missed.length > 0 || (job.expect.length === 0 && problems.length > 0)) {
        failures += 1;
        console.error(
          job.expect.length === 0
            ? `${job.rel}  [named-barrel-self-test] a planted ${job.what} was refused: ${problems.join("; ")}`
            : `${job.rel}  [named-barrel-self-test] a planted ${job.what} was not refused as: ${missed.join("; ")}`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/barrel-scan.mjs  [named-barrel] could not read the barrels with ` +
        `typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, BARREL_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-123 — a metric is declared once, where its readers can import it, and
// listed where its operators can read it. Three rules, none of which is a new
// gate number (they run inside this script, which `pnpm lint` runs):
//
//   [metric-declaration]  every `Metric.<ctor>(` in `packages/*/src` is the
//     initializer of a module-scope `const` whose first argument is a
//     `"qadi_…"` literal, and in `@qadi/core` that const is exported (an
//     untagged base counter re-exported as its tagged series is the one
//     reviewed exception, METRIC_BASE_UNEXPORTED). No test, feature or example
//     declares a `qadi_*` metric: a reader that re-declares one reads zero
//     forever, because the registry key includes the description (ADR-QD-052).
//   [metric-table]  the `| Metric | Type | Series | Declared in | Reader |`
//     table under "Every metric Qadi declares" in
//     `spec/behaviors/25-inspection.md` and the declarations agree in both
//     directions on id, type and file.
//   [metric-id-literal]  METRIC_ID_LITERAL_BUDGET: a test reads a metric
//     through its export, and a literal `"qadi_…"` id belongs in a pin.
// ---------------------------------------------------------------------------

/**
 * Untagged base counters `@qadi/core` deliberately does not export, because
 * reading the base gives zero and registers a phantom untagged series (ADR-QD-123).
 * Each is exported as its tagged series instead.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const METRIC_BASE_UNEXPORTED = {
  "packages/core/src/EvaluationMetrics.ts": ["decisionsBase"],
};

/**
 * The exact count of `"qadi_…"` id literals per test file, outside a
 * `describe(`/`it(`/`test(` title. Each is a pin or a golden row: the one place
 * a test restates an id (ADR-QD-123). Checked in both directions like
 * `SWITCH_BUDGET`, so a string-matched read added anywhere fails until it is
 * written down with its reason.
 *
 * @type {Readonly<Record<string, number>>}
 */
const METRIC_ID_LITERAL_BUDGET = {
  // The six audit pins: writes, the trail's, the stage's and the commit's circuit-breaker transitions, staging, entries lost.
  "packages/audit/test/Metrics.test.ts": 6,
  // Seven golden rows (the registry key an exporter sees), six declaration pins and
  // the `"qadi_port_"` prefix that keeps the port metrics out of the golden.
  "packages/core/test/EvaluationMetrics.test.ts": 14,
  // The five hydration pins (ADR-QD-052).
  "packages/core/test/HydrationMetrics.test.ts": 5,
  // One declaration pin and one exported-attributes check each.
  "packages/predicate-prisma/test/Metrics.test.ts": 2,
  "packages/predicate-sql/test/Metrics.test.ts": 2,
};

const METRIC_CTOR = /\bMetric\.(counter|frequency|histogram|gauge|summary|timer)\(/;
const METRIC_DECLARATION = /^(export )?const (\w+)(?::[^=]+)? = Metric\.(counter|frequency|histogram|gauge|summary|timer)\(\s*"(qadi_[a-z_]+)"/;
const METRIC_ID_LITERAL =
  /(?<!\b(?:describe|it|test|it\.effect|it\.scoped|it\.live|it\.layer)\(\s*)"qadi_[a-z_]+"/g;
const isCommentLine = (line) => /^\s*(\/\/|\/\*|\*)/.test(line);

/** @type {Array<{ id: string, type: string, file: string }>} */
const declaredMetrics = [];
for (const file of srcSources) {
  const rel = relative(ROOT, file);
  if (!rel.startsWith("packages/")) continue;
  readFileSync(file, "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .forEach((raw, index) => {
      if (isCommentLine(raw) || !METRIC_CTOR.test(raw)) return;
      const m = METRIC_DECLARATION.exec(raw);
      if (m === null) {
        failures += 1;
        console.error(
          `${rel}:${index + 1}  [metric-declaration] A metric is a module-scope \`const x = Metric.<ctor>("qadi_…", …)\` ` +
            `with its id on that line (ADR-QD-123).\n    ${raw.trim()}`,
        );
        return;
      }
      const [, exported, name, ctor, id] = m;
      if (
        rel.startsWith("packages/core/src/") &&
        exported === undefined &&
        !(METRIC_BASE_UNEXPORTED[rel] ?? []).includes(name)
      ) {
        failures += 1;
        console.error(
          `${rel}:${index + 1}  [metric-declaration] ${name} is a \`@qadi/core\` metric and must be \`export const\`, ` +
            `so a reader imports it instead of matching its id (ADR-QD-123).\n    ${raw.trim()}`,
        );
      }
      declaredMetrics.push({ id, type: ctor[0].toUpperCase() + ctor.slice(1), file: rel });
    });
}

{
  const seen = new Set();
  for (const { id, file } of declaredMetrics) {
    if (seen.has(id)) {
      failures += 1;
      console.error(`${file}  [metric-declaration] ${id} is declared twice; a metric has one declaration (ADR-QD-052, ADR-QD-123).`);
    }
    seen.add(id);
  }
}

// A reader that re-declares reads zero: nothing outside `packages/*/src` may declare a `qadi_*` metric.
{
  const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "dist-e2e", "dist-dev", "lib", ".turbo"]);
  const walk = (dir) => {
    /** @type {string[]} */
    const out = [];
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return out;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry)) continue;
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) out.push(...walk(full));
      else if (/\.[cm]?[jt]sx?$/.test(full)) out.push(full);
    }
    return out;
  };
  const redeclaring = /\bMetric\.(counter|frequency|histogram|gauge|summary|timer)\(\s*"qadi_/;
  const outside = [
    ...readdirSync(packagesDir).flatMap((pkg) => walk(join(packagesDir, pkg, "test"))),
    ...walk(join(ROOT, "features")),
    ...walk(join(ROOT, "examples")),
  ];
  for (const file of outside) {
    const rel = relative(ROOT, file);
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((raw, index) => {
        if (isCommentLine(raw) || !redeclaring.test(raw)) return;
        failures += 1;
        console.error(
          `${rel}:${index + 1}  [metric-declaration] A reader that re-declares a metric reads zero (ADR-QD-052); ` +
            `import the one declaration instead.\n    ${raw.trim()}`,
        );
      });
  }
}

{
  const spec = readFileSync(join(ROOT, "spec/behaviors/25-inspection.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const heading = spec.findIndex((l) => /^### Every metric Qadi declares\s*$/.test(l));
  if (heading === -1) {
    failures += 1;
    console.error("spec/behaviors/25-inspection.md  [metric-table] the `### Every metric Qadi declares` table was not found.");
  } else {
    /** @type {Map<string, { type: string, file: string }>} */
    const rows = new Map();
    let i = heading + 1;
    while (i < spec.length && !spec[i].startsWith("|")) i += 1;
    for (i += 2; i < spec.length && spec[i].startsWith("|"); i += 1) {
      const cells = spec[i].split("|").slice(1, -1).map((c) => c.trim().replace(/^`|`$/g, ""));
      const [id, type, , file] = cells;
      if (id === undefined || type === undefined || file === undefined) continue;
      rows.set(id, { type, file });
    }
    const byId = new Map(declaredMetrics.map((d) => [d.id, d]));
    for (const [id, row] of rows) {
      const d = byId.get(id);
      if (d === undefined) {
        failures += 1;
        console.error(`spec/behaviors/25-inspection.md  [metric-table] lists ${id} but no module-scope metric of that id is declared.`);
      } else if (d.type !== row.type || d.file !== row.file) {
        failures += 1;
        console.error(
          `spec/behaviors/25-inspection.md  [metric-table] ${id} is a ${d.type} declared in ${d.file}, ` +
            `but the table says ${row.type} in ${row.file}.`,
        );
      }
    }
    for (const d of declaredMetrics) {
      if (rows.has(d.id)) continue;
      failures += 1;
      console.error(`${d.file}  [metric-table] ${d.id} is declared with no row in 25-inspection.md's "Every metric Qadi declares" table.`);
    }
  }
}

{
  /** @type {Map<string, number>} */
  const literalCounts = new Map();
  for (const file of testSourceSet) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, "utf8")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => (isCommentLine(l) ? "" : l))
      .join("\n");
    const n = (text.match(METRIC_ID_LITERAL) ?? []).length;
    if (n > 0) literalCounts.set(rel, n);
  }
  for (const [rel, budget] of Object.entries(METRIC_ID_LITERAL_BUDGET)) {
    const found = literalCounts.get(rel) ?? 0;
    if (found !== budget) {
      failures += 1;
      console.error(
        `${rel}  [metric-id-literal] declares ${budget} \`"qadi_…"\` id literal(s), found ${found}.\n` +
          `    Update METRIC_ID_LITERAL_BUDGET in scripts/check-house-style.mjs so the two agree.`,
      );
    }
  }
  for (const [rel, found] of literalCounts) {
    if (rel in METRIC_ID_LITERAL_BUDGET) continue;
    failures += 1;
    console.error(
      `${rel}  [metric-id-literal] ${found} \`"qadi_…"\` id literal(s) outside a test title.\n` +
        `    A test reads a metric through its export (\`Metric.value(decisionsTotal.Allow)\`); a literal id ` +
        `belongs in a pin, added to METRIC_ID_LITERAL_BUDGET with its exact count (ADR-QD-123).`,
    );
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-188 — a span key of the evaluate family is declared once, in
// `EvaluationSpan.ts`, and read through that declaration. Three rules, none of
// which is a new gate number (they run inside this script, which `pnpm lint` runs):
//
//   [span-key-source]  the key set is read from the declaration, never from a
//     list of this script's own, and no other library file spells or mentions a key.
//   [span-key-literal]  SPAN_KEY_LITERAL_BUDGET: a test builds a record with
//     `encodeSpan` (a log line's with `logAnnotations`) and reads one with
//     `decodeSpan`, and a key typed by hand belongs in a golden, counted per file. A
//     key that opens the title of a `describe`, `it`, `it.<effect|scoped|live|layer>`
//     or `test` call is not counted; one passed to a method call is. It walks
//     `packages/<pkg>/test` and `bench`, `features/features` (its `.test.ts` step
//     files included) and every type-test file tstyche selects
//     (`scripts/lib/type-tests.mjs`).
//   [span-key-literal-table]  AGENTS.md section 6's table and the budget agree.
// ---------------------------------------------------------------------------

/** The one file that spells each key of the family. */
const SPAN_KEY_DECLARATION = "packages/core/src/EvaluationSpan.ts";

/** The file whose `sharedQuestionKeys.subjectId` is the family's subject id key. */
const SPAN_KEY_SHARED = "packages/core/src/PortSpanEncode.ts";

/**
 * The size of the family's key set when the rule was written.
 *
 * An extraction that finds fewer fails, so renaming the declaration cannot empty the
 * rule and let every check below pass with nothing to compare.
 */
const SPAN_KEY_MIN = 11;

/**
 * The exact count of quoted family-key literals per test file, outside a
 * `describe(`/`it(`/`test(` title. Each is a golden row: the one place a test
 * restates a key (ADR-QD-188). Checked in both directions like
 * `METRIC_ID_LITERAL_BUDGET`, so a key typed anywhere else fails until it is written
 * down with its reason.
 *
 * @type {Readonly<Record<string, number>>}
 */
const SPAN_KEY_LITERAL_BUDGET = {
  // The port-span golden: it pins the shared subject id key of the port spans.
  "packages/core/test/Evaluate.test.ts": 12,
  // The tracer-facing golden: it writes every key literally on purpose.
  "packages/core/test/EvaluationSpan.contract.test.ts": 99,
  // The port-span golden for the attribute read: the shared subject id key.
  "packages/core/test/PortAccess.test.ts": 3,
  // The port-span golden for a served port: the shared subject id key.
  "packages/core/test/PortServe.test.ts": 5,
  // The port-span golden for the span struct: the shared subject id key.
  "packages/core/test/PortSpan.test.ts": 9,
  // The port-span golden for a translation: the shared subject id key.
  "packages/core/test/Predicate.test.ts": 3,
  // It pins the shared subject id key on a port call.
  "packages/devtools/test/model/PortCalls.test.ts": 1,
  // It pins that devtools' own log line carries no reason key.
  "packages/devtools/test/model/StreamSource.test.ts": 2,
  // An arbitrary attribute in a tracer test.
  "packages/testing/test/CollectingTracer.test.ts": 2,
};

// A key in any quote form, double, single or backtick, with digits allowed after its
// first letter, so the declaration cannot hold a key this script does not see.
const SPAN_KEY_LITERAL_SHAPE = /(["'`])(qadi\.[a-z][a-z0-9_]*)\1/g;
const SPAN_KEY_SHARED_SHAPE =
  /sharedQuestionKeys[^{]*\{[^}]*\bsubjectId:\s*(["'`])(qadi\.[a-z][a-z0-9_]*)\1/;

// The key set is read from the declaration: every quoted key on a line that is neither a
// comment nor a `name:` line (the span names), plus the shared subject id key. Any other
// `qadi.` on such a line is one the extraction cannot read (a key built from parts, an
// interpolated template, a capital letter), and is refused, so a declaration the rule
// reads only partly fails rather than shrinking the key set.
/** @type {Map<string, number[]>} */
const declaredSpanKeys = new Map();
/** @type {Array<{ readonly line: number, readonly text: string }>} */
const unreadSpanKeys = [];
/** @type {string | undefined} */
let sharedSpanKey;
{
  const read = (rel) => readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
  read(SPAN_KEY_DECLARATION)
    .split("\n")
    .forEach((line, index) => {
      if (isCommentLine(line) || /^\s*name:/.test(line)) return;
      for (const m of line.matchAll(SPAN_KEY_LITERAL_SHAPE)) {
        declaredSpanKeys.set(m[2], [...(declaredSpanKeys.get(m[2]) ?? []), index + 1]);
      }
      const rest = line.replace(SPAN_KEY_LITERAL_SHAPE, "");
      if (/qadi\./.test(rest)) {
        unreadSpanKeys.push({ line: index + 1, text: line.trim() });
      }
    });
  sharedSpanKey = SPAN_KEY_SHARED_SHAPE.exec(read(SPAN_KEY_SHARED))?.[2];
}
const spanKeys = new Set(declaredSpanKeys.keys());
if (sharedSpanKey !== undefined) spanKeys.add(sharedSpanKey);
const spanKeyRule = spanKeys.size >= SPAN_KEY_MIN;
const spanKeyAlternation = [...spanKeys]
  .map((k) => k.replaceAll(".", "\\."))
  .join("|");

{
  const through = "read it through EvaluationSpan.ts (ADR-QD-188)";
  if (sharedSpanKey === undefined) {
    failures += 1;
    console.error(
      `${SPAN_KEY_SHARED}  [span-key-source] \`sharedQuestionKeys.subjectId\` ` +
        "cannot be read, so the key set is incomplete.",
    );
  }
  for (const { line, text } of unreadSpanKeys) {
    failures += 1;
    console.error(
      `${SPAN_KEY_DECLARATION}:${line}  [span-key-source] holds a \`qadi.\` the key ` +
        "extraction cannot read; spell each key whole, as one quoted literal of " +
        `lower-case letters, digits and underscores.\n    ${text}`,
    );
  }
  if (!spanKeyRule) {
    failures += 1;
    console.error(
      `${SPAN_KEY_DECLARATION}  [span-key-source] the key set holds ${spanKeys.size} ` +
        `key(s), fewer than SPAN_KEY_MIN (${SPAN_KEY_MIN}); the declaration moved or ` +
        "was emptied, so no key is checked.",
    );
  }
  for (const [key, lines] of declaredSpanKeys) {
    if (lines.length > 1) {
      failures += 1;
      console.error(
        `${SPAN_KEY_DECLARATION}:${lines.join(",")}  [span-key-source] \`${key}\` is ` +
          "spelled more than once; a key is spelled once and every field reads it.",
      );
    }
    if (key === sharedSpanKey) {
      failures += 1;
      console.error(
        `${SPAN_KEY_DECLARATION}:${lines.join(",")}  [span-key-source] spells the ` +
          `shared key \`${key}\`; read it from sharedQuestionKeys in ${SPAN_KEY_SHARED}.`,
      );
    }
  }
  if (spanKeys.size > 0) {
    const mention = new RegExp(
      `(?<![A-Za-z0-9_.$])(?:${spanKeyAlternation})(?![A-Za-z0-9_.])`,
    );
    for (const file of srcSources) {
      const rel = relative(ROOT, file);
      if (rel === SPAN_KEY_DECLARATION) continue;
      const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
      let shared = 0;
      lines.forEach((raw, index) => {
        const m = mention.exec(raw);
        if (m === null) return;
        if (rel === SPAN_KEY_SHARED && m[0] === sharedSpanKey) {
          shared += 1;
          if (shared === 1) return;
        }
        failures += 1;
        console.error(
          `${rel}:${index + 1}  [span-key-source] mentions the span key \`${m[0]}\`; ` +
            `${through}.\n    ${raw.trim()}`,
        );
      });
    }
  }
}

if (spanKeyRule) {
  // A title is the first argument of a test call head, never of a method call: the head
  // follows neither a `.` nor a name character, so `pattern.test("qadi.…")` is counted.
  const literal = new RegExp(
    "(?<!(?:^|[^.\\w$])(?:describe|it|test|it\\.effect|it\\.scoped|it\\.live|it\\.layer)" +
      `\\(\\s*)(["'\`])(?:${spanKeyAlternation})\\1`,
    "g",
  );
  /** @type {Map<string, number>} */
  const literalCounts = new Map();
  // A set: `collect` keeps a `.tst.tsx` file, which the type-test walk finds too.
  const spanKeyTestFiles = new Set([
    ...testSourceSet,
    ...collect(join(ROOT, "features", "features"), { includeTests: true }),
    ...typeTests.map((rel) => join(ROOT, rel)),
  ]);
  for (const file of spanKeyTestFiles) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, "utf8")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => (isCommentLine(l) ? "" : l))
      .join("\n");
    const n = (text.match(literal) ?? []).length;
    if (n > 0) literalCounts.set(rel, n);
  }
  for (const [rel, budget] of Object.entries(SPAN_KEY_LITERAL_BUDGET)) {
    const found = literalCounts.get(rel) ?? 0;
    if (found !== budget) {
      failures += 1;
      console.error(
        `${rel}  [span-key-literal] declares ${budget} quoted span key literal(s), ` +
          `found ${found}.\n    Update SPAN_KEY_LITERAL_BUDGET in ` +
          "scripts/check-house-style.mjs and AGENTS.md section 6's table so they agree.",
      );
    }
  }
  for (const [rel, found] of literalCounts) {
    if (rel in SPAN_KEY_LITERAL_BUDGET) continue;
    failures += 1;
    console.error(
      `${rel}  [span-key-literal] ${found} quoted span key literal(s) outside a test ` +
        "title.\n    A test builds a record with `encodeSpan` and reads a value with " +
        "`decodeSpan` or `struct.keys`; a literal key belongs in a golden, added to " +
        "SPAN_KEY_LITERAL_BUDGET with its exact count (ADR-QD-188).",
    );
  }
}

// AGENTS.md section 6's table is the budget stated for readers: its file column must be
// exactly the budget's keys, with the same count.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const header = agents.findIndex((l) =>
    /^\|\s*Test file\s*\|\s*Span-key literals\s*\|\s*Why\s*\|/.test(l)
  );
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header === -1) {
    failures += 1;
    console.error(
      "AGENTS.md  [span-key-literal-table] the section 6 " +
        "`| Test file | Span-key literals | Why |` table was not found.",
    );
  } else {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|\s*\S/.exec(agents[i]);
      if (m === null) {
        failures += 1;
        console.error(
          `AGENTS.md:${i + 1}  [span-key-literal-table] a row that is not ` +
            "`file` | count | why.",
        );
        continue;
      }
      if (listed.has(m[1])) {
        failures += 1;
        console.error(
          `AGENTS.md:${i + 1}  [span-key-literal-table] lists ${m[1]} a second time; ` +
            "one row per file.",
        );
        continue;
      }
      listed.set(m[1], Number(m[2]));
    }
  }
  for (const [rel, n] of listed) {
    const budget = Object.hasOwn(SPAN_KEY_LITERAL_BUDGET, rel)
      ? SPAN_KEY_LITERAL_BUDGET[rel]
      : undefined;
    if (budget === n) continue;
    failures += 1;
    console.error(
      `AGENTS.md  [span-key-literal-table] section 6 lists ${rel} (${n}), which ` +
        "SPAN_KEY_LITERAL_BUDGET does not match.",
    );
  }
  for (const rel of Object.keys(SPAN_KEY_LITERAL_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(
      `AGENTS.md  [span-key-literal-table] ${rel} is in SPAN_KEY_LITERAL_BUDGET with ` +
        "no row in section 6's table.",
    );
  }
}

// `[no-numbering-placeholder]`: an id is reserved before it is written
// (`scripts/next-id.mjs`), so `ADR-QD-NEXT` and its CCR/BEH/INV siblings
// (suffixed forms like `BEH-QD-NEXT-a` included) never reach shipped source,
// a test or a BDD scenario. Lost commit 4b1ed49 resolved fourteen of them and
// was itself lost, which is why this is a rule and not a convention (ARCH-61,
// CCR-QD-403). Raw lines, not `strip()`ed: the placeholders live in comments
// and test titles. Its own walk rather than `sources`, because it must also
// see `.tst.ts` titles and `features/features` (`.feature` files included).
// `spec/` is out of scope: its change history quotes old placeholders on purpose.
{
  const PLACEHOLDER = /\b(?:ADR|CCR|BEH|INV)-QD-NEXT\b/;
  /** @param {string} dir @returns {string[]} */
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return [];
    }
    return entries.flatMap((entry) => {
      if (entry === "node_modules" || entry === "lib") return [];
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) return walk(full);
      return /\.(?:tsx?|feature)$/.test(entry) ? [full] : [];
    });
  };
  const roots = [
    ...readdirSync(packagesDir).flatMap((pkg) =>
      ["src", "test", "bench"].map((d) => join(packagesDir, pkg, d))
    ),
    join(ROOT, "features", "step-definitions"),
    join(ROOT, "features", "features"),
  ];
  for (const file of roots.flatMap(walk)) {
    const rel = relative(ROOT, file);
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (!PLACEHOLDER.test(line)) return;
        failures += 1;
        console.error(
          `${rel}:${i + 1}  [no-numbering-placeholder] a placeholder id is not a citation; ` +
            `reserve a number with scripts/next-id.mjs and write that.`,
        );
      });
  }
}

// `[no-planning-id]`: a test title, a BDD scenario name or a comment in shipped source, a test or an
// example never carries a phase decision id (`D-04`, `D-11-g`). Decision ids restart at D-01 in every
// phase's CONTEXT.md, so one names nothing a reader can find; the audit of v1.15 found 77 of them in
// 40 test files' titles (CCR-QD-515), and its review 144 more in comments.
// A title cites an id that is stable across the project (`ARCH-NN`, an ADR, BEH, INV or CCR id) or
// says what it pins. No budget: the count it allows is zero, so there is no table to keep in step.
// Titles and comments are read by `scripts/lib/planning-id-scan.mjs`, and every run first checks it on
// built-in samples (`[no-planning-id-self-check]`), because one that silently stopped matching
// would pass everything. Its own walk, like `[no-numbering-placeholder]`: `.tst.ts` titles and
// `.feature` files are in scope, and so are the examples' tests.
{
  const FIXED_SAMPLES = [
    { name: "it title", file: "a.ts", text: 'it("x (D-04)", f)', lines: [1] },
    { name: "title on the next line", file: "a.ts", text: 'it.effect(\n  "D-08a: y",\n  f)', lines: [2] },
    { name: "describe with a stable id beside it", file: "a.ts", text: 'describe("z (ARCH-02 D-02-e)", f)', lines: [1] },
    { name: "it.each table", file: "a.ts", text: 'it.each([1, 2])("w (D-11-g) %s", f)', lines: [1] },
    { name: "a paren in an each table string", file: "a.ts", text: 'it.each([")"])("v (D-03)", f)', lines: [1] },
    { name: "it.layer title", file: "a.ts", text: 'it.layer(L)("t (D-05)", () => { it("ok", f); })', lines: [1] },
    { name: "test.describe", file: "a.ts", text: 'test.describe("v (D-07)", f)', lines: [1] },
    { name: "template title, id after an interpolation", file: "a.ts", text: "it(`${d.port}: x (D-07)`, f)", lines: [1] },
    { name: "template title, id inside an interpolation", file: "a.ts", text: 'it(`${"D-07"}: x`, f)', lines: [1] },
    { name: "title in a nested describe", file: "a.ts", text: 'describe("a", () => {\n  it("b (D-09)", f);\n})', lines: [2] },
    { name: "it.for table", file: "a.ts", text: 'it.for([1])("a (D-04)", f)', lines: [1] },
    { name: "it.skipIf", file: "a.ts", text: 'it.skipIf(c)("a (D-04)", f)', lines: [1] },
    { name: "it.runIf", file: "a.ts", text: 'it.runIf(c)("a (D-04)", f)', lines: [1] },
    { name: "it.fails", file: "a.ts", text: 'it.fails("a (D-04)", f)', lines: [1] },
    { name: "describe.sequential", file: "a.ts", text: 'describe.sequential("a (D-04)", f)', lines: [1] },
    { name: "it.effect.prop", file: "a.ts", text: 'it.effect.prop("a (D-04)", arbs, f)', lines: [1] },
    { name: "tagged-template each table", file: "a.ts", text: 'it.each`a | b\n${1} | ${2}`("a (D-04)", f)', lines: [2] },
    { name: "bench title", file: "a.ts", text: 'bench("a (D-04)", f)', lines: [1] },
    { name: "suite title", file: "a.ts", text: 'suite("a (D-04)", f)', lines: [1] },
    { name: "scenario line", file: "a.feature", text: "Feature: a\n  Scenario: u (D-02)\n    Given a step", lines: [2] },
    { name: "line comment", file: "a.ts", text: "const a = 1;\n// as decided (D-07)", lines: [2] },
    { name: "block comment, id on its second line", file: "a.ts", text: "/**\n * the D-05 rule\n */", lines: [2] },
    { name: "comment after a string holding //", file: "a.ts", text: 'const u = "http://x"; // D-03', lines: [1] },
    { name: "feature comment", file: "a.feature", text: "Feature: a\n  # D-02 says so", lines: [2] },
    { name: "a // inside a string is not a comment", file: "a.ts", text: 'const u = "x // D-04";', lines: [] },
    { name: "stable id in a comment", file: "a.ts", text: "// (ADR-QD-230)", lines: [] },
    { name: "stable id in a title", file: "a.ts", text: 'it("x (ARCH-28)", f)', lines: [] },
    { name: "template title without an id", file: "a.ts", text: "it(`${d.port}: x`, f)", lines: [] },
    { name: "id in a variable", file: "a.ts", text: 'const id = "D-04"', lines: [] },
    { name: "id in a method call", file: "a.ts", text: 'pattern.test("D-04")', lines: [] },
    { name: "id in a step line", file: "a.feature", text: "Scenario: u\n    Given D-02", lines: [] },
  ];
  for (const sample of FIXED_SAMPLES) {
    const got = [
      ...new Set([
        ...planningIdTitles(sample.file, sample.text).map((hit) => hit.line),
        ...planningIdComments(sample.file, sample.text).map((hit) => hit.line),
      ]),
    ].sort((a, b) => a - b);
    if (isDeepStrictEqual(got, sample.lines)) continue;
    failures += 1;
    console.error(
      `scripts/lib/planning-id-scan.mjs  [no-planning-id-self-check] ${sample.name}: ` +
        `expected lines [${sample.lines}], read [${got}].`,
    );
  }

  /** @param {string} dir @returns {string[]} */
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return [];
    }
    return entries.flatMap((entry) => {
      if (entry === "node_modules" || entry === "lib" || entry === "dist" || entry === "dist-e2e" || entry === "dist-dev") return [];
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) return walk(full);
      return /\.(?:tsx?|feature)$/.test(entry) ? [full] : [];
    });
  };
  const examplesDir = join(ROOT, "examples");
  const roots = [
    ...readdirSync(packagesDir).flatMap((pkg) =>
      ["src", "test", "bench"].map((d) => join(packagesDir, pkg, d))
    ),
    ...readdirSync(examplesDir).flatMap((example) =>
      ["src", "app", "test", "e2e"].map((d) => join(examplesDir, example, d))
    ),
    join(ROOT, "features", "step-definitions"),
    join(ROOT, "features", "features"),
  ];
  const files = roots.flatMap(walk);
  if (files.length === 0) {
    failures += 1;
    console.error("scripts/check-house-style.mjs  [no-planning-id] found no test file to read; the roots moved.");
  }
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const { line, title } of planningIdTitles(file, text)) {
      failures += 1;
      console.error(
        `${relative(ROOT, file)}:${line}  [no-planning-id] a phase decision id names nothing ` +
          `outside its phase; say what the test pins.\n    ${title}`,
      );
    }
    for (const { line, comment } of planningIdComments(file, text)) {
      failures += 1;
      console.error(
        `${relative(ROOT, file)}:${line}  [no-planning-id] a phase decision id names nothing ` +
          `outside its phase; cite a stable id (ARCH, ADR, BEH, INV, CCR) or say what was decided.\n    ${comment}`,
      );
    }
  }
}

// `[not-callable-pin]`: AGENTS.md section 6, a negative type pin is counted per file against
// `NOT_CALLABLE_PIN_BUDGET`, in both directions (ADR-QD-175). An empty walk fails rather than
// passing with nothing counted, and so does a `testFileMatch` that would make tstyche select
// files the walk does not.
{
  if (typeTests.length === 0) {
    failures += 1;
    console.error(
      "[not-callable-pin] found no type-test files from the repository root, so no pin was counted; " +
        "scripts/lib/type-tests.mjs no longer matches what tstyche selects.",
    );
  }
  if (Object.hasOwn(readJsonc("tstyche.json"), "testFileMatch")) {
    failures += 1;
    console.error(
      "tstyche.json  [not-callable-pin] sets testFileMatch; TYPE_TEST_FILE (scripts/lib/type-tests.mjs) mirrors tstyche's default, " +
        "so update it with the same patterns before setting one.",
    );
  }
  /** @type {Map<string, { readonly callable: number, readonly constructable: number }>} */
  const found = new Map();
  for (const rel of typeTests) {
    const code = blankCode(readFileSync(join(ROOT, rel), "utf8"));
    const callable = (code.match(NOT_CALLABLE_PIN) ?? []).length;
    const constructable = (code.match(NOT_CONSTRUCTABLE_PIN) ?? []).length;
    if (callable + constructable > 0) found.set(rel, { callable, constructable });
  }
  for (const [rel, n] of found) {
    const budget = Object.hasOwn(NOT_CALLABLE_PIN_BUDGET, rel) ? NOT_CALLABLE_PIN_BUDGET[rel] : undefined;
    if (budget !== undefined && budget.callable === n.callable && budget.constructable === n.constructable) continue;
    failures += 1;
    console.error(
      `${rel}  [not-callable-pin] ${n.callable} negative callable and ${n.constructable} negative constructable pin(s); ` +
        `NOT_CALLABLE_PIN_BUDGET says ${budget === undefined ? "none" : `${budget.callable} and ${budget.constructable}`}.\n` +
        "    A negative pin on a function that returns an Effect states its refusal through the parameter type, " +
        "and every negative pin has a positive twin; then update the budget and AGENTS.md section 6's table together.",
    );
  }
  for (const rel of Object.keys(NOT_CALLABLE_PIN_BUDGET)) {
    if (found.has(rel)) continue;
    failures += 1;
    console.error(
      `${rel}  [not-callable-pin] is in NOT_CALLABLE_PIN_BUDGET but holds no negative pin; ` +
        "remove its row here and in AGENTS.md section 6's table.",
    );
  }
}

// AGENTS.md section 6's table is the budget stated for readers: its file column must be exactly
// the budget's keys, with the same two counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) =>
    /^\|\s*Type-test file\s*\|\s*Callable pins\s*\|\s*Constructable pins\s*\|\s*Why\s*\|/.test(l)
  );
  /** @type {Map<string, { readonly callable: number, readonly constructable: number }>} */
  const listed = new Map();
  if (header === -1) {
    failures += 1;
    console.error(
      "AGENTS.md  [not-callable-pin-table] the section 6 `| Type-test file | Callable pins | Constructable pins | Why |` table was not found.",
    );
  } else {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m === null) {
        failures += 1;
        console.error(`AGENTS.md:${i + 1}  [not-callable-pin-table] a row that is not \`file\` | callable | constructable | why.`);
        continue;
      }
      if (listed.has(m[1])) {
        failures += 1;
        console.error(`AGENTS.md:${i + 1}  [not-callable-pin-table] lists ${m[1]} a second time; one row per file.`);
        continue;
      }
      listed.set(m[1], { callable: Number(m[2]), constructable: Number(m[3]) });
    }
  }
  for (const [rel, n] of listed) {
    const budget = Object.hasOwn(NOT_CALLABLE_PIN_BUDGET, rel) ? NOT_CALLABLE_PIN_BUDGET[rel] : undefined;
    if (budget !== undefined && budget.callable === n.callable && budget.constructable === n.constructable) continue;
    failures += 1;
    console.error(
      `AGENTS.md  [not-callable-pin-table] section 6 lists ${rel} (${n.callable}, ${n.constructable}), which NOT_CALLABLE_PIN_BUDGET does not match.`,
    );
  }
  for (const rel of Object.keys(NOT_CALLABLE_PIN_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [not-callable-pin-table] ${rel} is in NOT_CALLABLE_PIN_BUDGET with no row in section 6's table.`);
  }
}

// `[not-callable-control]`: every negative pin has a positive twin in its file, with the same
// form (callable or constructable), the same kind (a value `expect(x)` or a type `expect<T>()`)
// and the same subject text, whitespace collapsed. A floor, not a proof: the single-variable
// property of each twin is reviewed by hand. Every counted pin must be one the parse read, so a
// pin written in a shape the parse cannot follow fails rather than going unchecked. And a twin
// must run: a file holding a negative pin may not skip, focus or mark a test as to-do, and may
// not carry a tstyche directive (an expected failure or a run condition), because a positive
// pin that tstyche does not run, or runs expecting it to fail, shows nothing. The
// characterisation is the one exception: it pins the tool with expected failures, and each
// tstyche pass skips one of its three blocks by title.
{
  const RUN_MODE = /\.\s*(skip|only|todo)\b/g;
  const DIRECTIVE = /@tstyche\b/g;
  const MATCHER = /\s*\.\s*type\s*\.\s*(not\s*\.\s*)?(toBeCallableWith|toBeConstructableWith)\b/y;
  /**
   * The offset just past the bracket that closes the one at `start`, or -1. In type arguments,
   * the `>` of an arrow `=>` does not close.
   * @param {string} code @param {number} start @param {string} open @param {string} close
   */
  const closing = (code, start, open, close) => {
    let depth = 0;
    for (let k = start; k < code.length; k += 1) {
      if (code[k] === open) depth += 1;
      else if (code[k] === close && !(close === ">" && code[k - 1] === "=")) {
        depth -= 1;
        if (depth === 0) return k + 1;
      }
    }
    return -1;
  };
  /** @param {string} code @param {number} k */
  const skipSpace = (code, k) => {
    let at = k;
    while (at < code.length && /\s/.test(code[at])) at += 1;
    return at;
  };
  /** @param {string} text @param {number} offset */
  const lineAt = (text, offset) => text.slice(0, offset).split("\n").length;
  for (const rel of typeTests) {
    const raw = readFileSync(join(ROOT, rel), "utf8");
    const code = blankCode(raw);
    const expected = (code.match(NOT_CALLABLE_PIN) ?? []).length + (code.match(NOT_CONSTRUCTABLE_PIN) ?? []).length;
    if (expected === 0) continue;
    if (rel !== CHARACTERISATION) {
      const ran =
        "; every positive twin must run, and pass, in both tstyche passes, and only " +
        `${CHARACTERISATION} skips a block or expects a failure.`;
      for (const m of code.matchAll(RUN_MODE)) {
        failures += 1;
        console.error(`${rel}:${lineAt(code, m.index)}  [not-callable-control] \`.${m[1]}\` in a file with a negative pin${ran}`);
      }
      for (const m of raw.matchAll(DIRECTIVE)) {
        failures += 1;
        console.error(`${rel}:${lineAt(raw, m.index)}  [not-callable-control] a tstyche directive in a file with a negative pin${ran}`);
      }
    }
    /** @type {Array<{ readonly line: number, readonly not: boolean, readonly key: string }>} */
    const pins = [];
    for (const m of code.matchAll(/\bexpect\b/g)) {
      let at = skipSpace(code, m.index + m[0].length);
      let typeArg = "";
      if (code[at] === "<") {
        const end = closing(code, at, "<", ">");
        if (end === -1) continue;
        typeArg = raw.slice(at + 1, end - 1);
        at = skipSpace(code, end);
      }
      if (code[at] !== "(") continue;
      const end = closing(code, at, "(", ")");
      if (end === -1) continue;
      const value = raw.slice(at + 1, end - 1);
      MATCHER.lastIndex = end;
      const tail = MATCHER.exec(code);
      if (tail === null) continue;
      const kind = typeArg === "" ? "value" : "type";
      const text = (kind === "type" ? typeArg : value).replace(/\s+/g, " ").trim();
      pins.push({
        line: lineAt(code, m.index),
        not: tail[1] !== undefined,
        key: `${tail[2]} ${kind} ${text}`,
      });
    }
    const negatives = pins.filter((p) => p.not);
    if (negatives.length !== expected) {
      failures += 1;
      console.error(
        `${rel}  [not-callable-control] read ${negatives.length} of ${expected} negative pin(s); ` +
          "write each as `expect(subject)` or `expect<Type>()` followed by `.type.not.` and the matcher.",
      );
    }
    const positives = new Set(pins.filter((p) => !p.not).map((p) => p.key));
    for (const p of negatives) {
      if (positives.has(p.key)) continue;
      failures += 1;
      console.error(
        `${rel}:${p.line}  [not-callable-control] a negative pin with no positive twin (${p.key}); ` +
          "add the same subject with the arguments made valid, so the pin is seen to fail for the reason it names.",
      );
    }
  }
}

// `[tstyche-plugin-drift]`: tstyche compiles under `tsconfig.tstyche.json`, which extends
// `tsconfig.test.json` and restates the Effect language service's plugin entry, because
// `extends` replaces `compilerOptions.plugins` wholesale. That file holds nothing but `extends`
// and `compilerOptions.plugins`, so the two compiles differ by that one setting. The restated
// entry must stay the one `tsconfig.test.json` inherits from `tsconfig.base.json`, with only
// `floatingEffect` off: a setting changed in the base and not here would make the two compiles
// disagree silently. And the base must keep `floatingEffect` on, since the second tstyche pass
// compiles under `tsconfig.test.json` and catches a bare negative pin on an `Effect` only while
// the rule is on there; comparing the entries without `floatingEffect` cannot see the base turn
// it off (ADR-QD-175).
{
  /** @param {string} file @param {string} message */
  const drift = (file, message) => {
    failures += 1;
    console.error(`${file}  [tstyche-plugin-drift] ${message}`);
  };
  /** @param {unknown} plugins @returns {unknown} */
  const withoutFloatingEffect = (plugins) => {
    const copy = structuredClone(plugins);
    if (Array.isArray(copy)) {
      for (const entry of copy) {
        const severity = typeof entry === "object" && entry !== null ? entry.diagnosticSeverity : undefined;
        if (typeof severity === "object" && severity !== null) delete severity.floatingEffect;
      }
    }
    return copy;
  };
  const tstyche = readJsonc("tstyche.json");
  if (tstyche.tsconfig !== "tsconfig.tstyche.json") {
    drift("tstyche.json", `names ${JSON.stringify(tstyche.tsconfig)}, not "tsconfig.tstyche.json"; tstyche must compile with floatingEffect off.`);
  }
  const child = readJsonc("tsconfig.tstyche.json");
  if (child.extends !== "./tsconfig.test.json") {
    drift("tsconfig.tstyche.json", `extends ${JSON.stringify(child.extends)}, not "./tsconfig.test.json".`);
  }
  // The file may say nothing else: a relaxed `strict`, a narrowed `include` or another compiler
  // option would make tstyche's pins pass or fail differently from `pnpm typecheck` unseen.
  const childKeys = Object.keys(child).sort().join();
  if (childKeys !== "compilerOptions,extends") {
    drift("tsconfig.tstyche.json", `has the keys ${JSON.stringify(childKeys)}; only extends and compilerOptions may be set.`);
  }
  const optionKeys = Object.keys(child.compilerOptions ?? {}).sort().join();
  if (optionKeys !== "plugins") {
    drift("tsconfig.tstyche.json", `compilerOptions holds ${JSON.stringify(optionKeys)}; only plugins may differ from tsconfig.test.json.`);
  }
  const own = child.compilerOptions?.plugins;
  const inherited = nearestPlugins("tsconfig.test.json");
  if (!Array.isArray(own)) {
    drift("tsconfig.tstyche.json", "states no compilerOptions.plugins of its own, so floatingEffect is not off.");
  } else if (inherited.from !== "tsconfig.base.json" || !Array.isArray(inherited.plugins)) {
    drift(
      "tsconfig.test.json",
      `takes its plugins from ${inherited.from}, not tsconfig.base.json; restate them in tsconfig.tstyche.json and update this check.`,
    );
  } else {
    if (own.length !== 1 || own[0]?.diagnosticSeverity?.floatingEffect !== "off") {
      drift("tsconfig.tstyche.json", `must hold one plugin entry with diagnosticSeverity.floatingEffect "off" (found ${own.length} entr(ies)).`);
    }
    if (!isDeepStrictEqual(withoutFloatingEffect(own), withoutFloatingEffect(inherited.plugins))) {
      drift("tsconfig.tstyche.json", "its plugin entry differs from tsconfig.base.json's by more than floatingEffect; restate the base entry.");
    }
    const base = inherited.plugins.find((entry) => entry?.name === "@effect/language-service");
    const severity = base?.diagnosticSeverity?.floatingEffect;
    if (base === undefined) {
      drift("tsconfig.base.json", "states no @effect/language-service plugin entry, so the second tstyche pass runs without the rule.");
    } else if (severity !== undefined && severity !== "error") {
      drift(
        "tsconfig.base.json",
        `sets floatingEffect to ${JSON.stringify(severity)}; the second tstyche pass compiles under tsconfig.test.json, ` +
          'which inherits it, and needs the rule on: unset (its default, an error) or "error".',
      );
    }
  }
}

// `no-node-builtin-import` plants: each `hit` line must be refused and each other line
// must pass, read through the same comment skip the scan uses, so an edit to the
// pattern, the built-in list or the comment skip that stops seeing a spelling fails here.
{
  const rule = RULES.find((candidate) => candidate.id === "no-node-builtin-import");
  const plants = [
    { raw: 'import x from "node:fs";', hit: true },
    { raw: 'import x from "path";', hit: true },
    { raw: 'import x from "domain";', hit: true },
    { raw: 'import x from "wasi";', hit: true },
    { raw: 'export * from "node:crypto";', hit: true },
    { raw: 'const x = await import("node:os");', hit: true },
    { raw: 'const x = require("sys");', hit: true },
    { raw: 'import "node:process";', hit: true },
    { raw: ' * import x from "path";', hit: false },
    { raw: '// import x from "node:fs";', hit: false },
    { raw: 'import x from "effect/Path";', hit: false },
    { raw: 'import x from "./path.ts";', hit: false },
  ];
  for (const { raw, hit } of plants) {
    const refused = rule !== undefined && !isCommentOnlyLine(raw) && rule.re.test(raw);
    if (refused !== hit) {
      failures += 1;
      console.error(
        `scripts/check-house-style.mjs  [no-node-builtin-import-self-test] a planted ${hit ? "violation was not refused" : "clean line was refused"}: ${raw}`,
      );
    }
  }
}

// `DECISION_READ_BUDGET` plants: the scan's own function reads each planted line at its path, so a
// raw read added to the Effect UI binding is proven refused, a test file and `outcomeOf` are proven
// not counted, and a budgeted file is proven counted without being refused for being there.
{
  const rawLine = "if (AsyncResult.isSuccess(result) && !result.waiting) {";
  const plants = [
    { rel: "packages/effect-ui/src/Reading.ts", line: rawLine, isTestFile: false, counted: 2, refused: true },
    { rel: "packages/effect-ui/test/Reading.test.ts", line: rawLine, isTestFile: true, counted: 0, refused: false },
    {
      rel: "packages/effect-ui/src/Reading.ts",
      line: "const outcome = outcomeOf(result, subject?.key);",
      isTestFile: false,
      counted: 0,
      refused: false,
    },
    {
      rel: "packages/core/src/DecisionOutcome.ts",
      line: "if (AsyncResult.isInitial(result)) {",
      isTestFile: false,
      counted: 1,
      refused: false,
    },
  ];
  for (const { rel, line, isTestFile, counted, refused } of plants) {
    const reads = rawDecisionReadsIn(rel, line, isTestFile);
    const wasRefused = reads > 0 && !(rel in DECISION_READ_BUDGET);
    if (reads !== counted || wasRefused !== refused) {
      failures += 1;
      console.error(
        `${rel}  [decision-read-budget-self-test] planted \`${line}\` counts ${reads} and is ${wasRefused ? "" : "not "}refused; ` +
          `expected ${counted} and ${refused ? "" : "not "}refused.`,
      );
    }
  }
  if (!plants.some(({ rel }) => rel.startsWith("packages/effect-ui/"))) {
    failures += 1;
    console.error("[decision-read-budget-self-test] no plant is under packages/effect-ui/.");
  }
}

// `effect-ui-no-run-sync` plants, read the way the `no-node-builtin-import` ones are.
{
  const rule = RULES.find((candidate) => candidate.id === "effect-ui-no-run-sync");
  const plants = [
    { raw: "Effect.runSync(program);", hit: true },
    { raw: "const value = Runtime.runSync(runtime)(program);", hit: true },
    { raw: 'import { runSync } from "effect/Effect";', hit: true },
    { raw: "Effect.runPromise(program);", hit: false },
    { raw: "// runSync is refused here", hit: false },
  ];
  for (const { raw, hit } of plants) {
    const refused = rule !== undefined && !isCommentOnlyLine(raw) && rule.re.test(raw);
    if (refused !== hit) {
      failures += 1;
      console.error(
        `scripts/check-house-style.mjs  [effect-ui-no-run-sync-self-test] a planted ${hit ? "violation was not refused" : "clean line was refused"}: ${raw}`,
      );
    }
  }
}

// `effect-ui-hydration-counts` plants, in both directions: a counter named in another module is
// refused, a comment naming one and an unrelated metric are not, and the counts file is the one
// module the rule exempts.
{
  const rule = RULES.find((candidate) => candidate.id === "effect-ui-hydration-counts");
  const plants = [
    { raw: 'import { hydrationRechecksTotal } from "@qadi/core";', hit: true },
    { raw: "  hydrationDroppedTotal,", hit: true },
    { raw: "yield* Metric.update(hydrationMismatchesTotal, 1);", hit: true },
    { raw: "const seeded = hydrationSeededTotal.valueUnsafe(registry);", hit: true },
    { raw: "hydrationDehydratedTotal.updateUnsafe(1, registry);", hit: true },
    { raw: "yield* Metric.update(subjectMismatchesTotal, 1);", hit: false },
    { raw: " * counts hydrationDroppedTotal under its mapped reason", hit: false },
    { raw: "// hydrationSeededTotal is written by HydrationCounts.ts", hit: false },
  ];
  for (const { raw, hit } of plants) {
    const refused = rule !== undefined && !isCommentOnlyLine(raw) && rule.re.test(raw);
    if (refused !== hit) {
      failures += 1;
      console.error(
        `scripts/check-house-style.mjs  [effect-ui-hydration-counts-self-test] a planted ${hit ? "violation was not refused" : "clean line was refused"}: ${raw}`,
      );
    }
  }
  const exempted = Object.entries(EXEMPTIONS)
    .filter(([, ids]) => ids.includes("effect-ui-hydration-counts"))
    .map(([file]) => file);
  if (
    rule === undefined ||
    rule.raw !== true ||
    rule.under !== "packages/effect-ui/src/" ||
    exempted.join() !== "packages/effect-ui/src/HydrationCounts.ts"
  ) {
    failures += 1;
    console.error(
      "scripts/check-house-style.mjs  [effect-ui-hydration-counts-self-test] the rule is not raw, not scoped to packages/effect-ui/src/, or exempts anything but HydrationCounts.ts.",
    );
  }
}

// An exemption is a path, and a path outlives the file it named: renaming or
// deleting the exempted module leaves a dead entry that silently ungates
// whatever takes its place (an orphan `settled.ts` entry sat here for exactly
// that reason). Each key must name a file on disk.
for (const key of Object.keys(EXEMPTIONS)) {
  let exists = false;
  try {
    exists = statSync(join(ROOT, key)).isFile();
  } catch {
    exists = false;
  }
  if (!exists) {
    failures += 1;
    console.error(
      `${key}  [stale-exemption] names no file; delete the entry or fix the path.`,
    );
  }
}

// A rule's file list is a set of paths, and a path outlives the file it named:
// renaming a listed file would leave the rule gating nothing under the new name.
// Each listed file must exist.
for (const rule of RULES) {
  if (rule.files?.length === 0) {
    failures += 1;
    console.error(
      `${rule.id}  [rule-file-missing] a rule's file list is empty, so it gates nothing; list a file or delete the list.`,
    );
  }
  for (const path of rule.files ?? []) {
    let exists = false;
    try {
      exists = statSync(join(ROOT, path)).isFile();
    } catch {
      exists = false;
    }
    if (!exists) {
      failures += 1;
      console.error(
        `${path}  [rule-file-missing] a rule's file list names no file; fix the path or delete the entry.`,
      );
    }
  }
}

// The `react-free-write-side` rule is checked against fixed lines: each form a React
// import takes in the write side must be refused, and an import it is allowed to
// make must pass. An edit to the pattern that stops it reading one form fails here
// and not in a review.
const reactFreeRule = RULES.find((rule) => rule.id === "react-free-write-side");
const reactFreeRefused = [
  'import type { ReactNode } from "react";',
  '} from "react";',
  'import "react-dom/client";',
  'const hooks = import("@effect/atom-react/Hooks");',
  "const hooks = import(`react`);",
  'const hooks = import(/* c */ "react");',
  'export * from "react";',
];
const reactFreeAllowed = [
  'import { CurrentSubject } from "@qadi/core";',
  'import { warnOnce } from "./DeveloperSignals.ts";',
  'import * as Atom from "effect/reactivity/Atom";',
];
for (const line of reactFreeRefused) {
  if (reactFreeRule === undefined || !reactFreeRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [react-free-write-side-self-test] the rule did not refuse this line.`);
  }
}
for (const line of reactFreeAllowed) {
  if (reactFreeRule === undefined || reactFreeRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [react-free-write-side-self-test] the rule refused this line.`);
  }
}
// The scan loop tests the unprocessed line only for a `raw` rule, and reads only the
// files it lists; a rule that loses either stops firing where it is meant to.
if (
  reactFreeRule === undefined ||
  reactFreeRule.raw !== true ||
  reactFreeRule.files?.join() !==
    "packages/core/src/GateRegistry.ts,packages/react/src/GateWriter.ts,packages/effect-ui/src/GateRegistration.ts"
) {
  failures += 1;
  console.error(
    "[react-free-write-side-self-test] the rule is not raw, or does not list exactly GateRegistry.ts, GateWriter.ts and GateRegistration.ts.",
  );
}

// The `signature-row-leaf` rule is an allow-list, so it is checked against fixed lines
// in both directions: each form that is not a single-line type import of `Policy.ts` or
// `Signature.ts` must be refused, and the three allowed ones must pass.
const signatureLeafRule = RULES.find((rule) => rule.id === "signature-row-leaf");
const signatureLeafRefused = [
  'import { LEAF_NEEDS } from "./LeafNeeds.ts";',
  'import { anything } from "./SignatureHistory.ts";',
  'import { readLeaf } from "./PortAccess.ts";',
  'const loaded = import("./PortAccess.ts");',
  "const loaded = import(`./PortAccess.ts`);",
  'import type { Port } from "./PortAccess.ts";',
  'import { isLeaf } from "./Policy.ts";',
  'export { LEAF_NEEDS } from "./LeafNeeds.ts";',
  '} from "./Policy.ts";',
];
const signatureLeafAllowed = [
  'import type { Signature } from "./Signature.ts";',
  'import type { Policy } from "./Policy.ts";',
  'import type { HasSignature, Policy } from "./Policy.ts";',
];
for (const line of signatureLeafRefused) {
  if (signatureLeafRule === undefined || !signatureLeafRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [signature-row-leaf-self-test] the rule did not refuse this line.`);
  }
}
for (const line of signatureLeafAllowed) {
  if (signatureLeafRule === undefined || signatureLeafRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [signature-row-leaf-self-test] the rule refused this line.`);
  }
}
if (
  signatureLeafRule === undefined ||
  signatureLeafRule.raw !== true ||
  signatureLeafRule.files?.join() !== "packages/core/src/SignatureMatch.ts"
) {
  failures += 1;
  console.error(
    "[signature-row-leaf-self-test] the rule is not raw, or does not list exactly SignatureMatch.ts.",
  );
}

// The per-line pattern above reads one line at a time, so a specifier on a different line from
// its `from` or `import(` passes it. This reads the leaf as a whole and fails closed: with
// comments blanked, every single-line `import type` of `Policy.ts` or `Signature.ts` is
// removed, then the text of every string, and any `import`, `from` or `require` left is a way
// into another module, however its lines are broken. `Array.from` is refused too, which the
// leaf has no use for. `blankCode` reads a regex literal as code, so one holding a quote
// opens a string that is not there and can blank an import after it: the syntax-tree reading
// below does not have that gap, and this one is kept as a second, independent reading.
/** Each `import`, `from` or `require` of `source` outside an allowed single-line `import type`, as `{ line, word }`. */
const leafReaches = (source, allowed) => {
  const withoutAllowed = blankCode(source, { keepStrings: true }).replace(allowed, (statement) =>
    " ".repeat(statement.length),
  );
  const code = blankCode(withoutAllowed);
  return [...code.matchAll(/\b(?:import|from|require)\b/g)].map((found) => ({
    line: code.slice(0, found.index).split("\n").length,
    word: found[0],
  }));
};
const signatureLeafReaches = (source) =>
  leafReaches(source, /^import type \{[^}\n]*\} from "\.\/(?:Policy|Signature)\.ts";[ \t]*$/gm);
// Each source is a whole file, so a break inside a statement is a form the per-line refused
// list above cannot hold. Every refused line above is read here too, as a one-line file.
const signatureLeafRefusedFiles = [
  'import { LEAF_NEEDS } from\n  "./LeafNeeds.ts";\n',
  'const loaded = await import(\n  "./PortAccess.ts",\n);\n',
  'import\n  "./PortAccess.ts";\n',
  'export * from\n  "./LeafNeeds.ts";\n',
  'export type { Port }\n  from "./PortAccess.ts";\n',
  'import type {\n  Policy,\n} from "./Policy.ts";\n',
  'const loaded = require("./PortAccess.ts");\n',
  'import type { Policy } from "./Policy.ts"; import { LEAF_NEEDS } from "./LeafNeeds.ts";\n',
  ...signatureLeafRefused.map((line) => `${line}\n`),
];
const signatureLeafAllowedFiles = [
  // A comment or a string that names a module or says `from` is not an import.
  '// import { LEAF_NEEDS } from "./LeafNeeds.ts";\n/* from\n  "./PortAccess.ts" */\nimport type { Policy } from "./Policy.ts";\nexport const word = "import from";\n',
  ...signatureLeafAllowed.map((line) => `${line}\n`),
];
for (const source of signatureLeafRefusedFiles) {
  if (signatureLeafReaches(source).length === 0) {
    failures += 1;
    console.error(
      `${JSON.stringify(source)}  [signature-row-leaf-self-test] the whole-file reading did not refuse this file.`,
    );
  }
}
for (const source of signatureLeafAllowedFiles) {
  if (signatureLeafReaches(source).length > 0) {
    failures += 1;
    console.error(
      `${JSON.stringify(source)}  [signature-row-leaf-self-test] the whole-file reading refused this file.`,
    );
  }
}
for (const rel of signatureLeafRule?.files ?? []) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) continue; // `[rule-file-missing]` reports a listed file that is gone
  for (const reach of signatureLeafReaches(readFileSync(path, "utf8").replace(/\r\n/g, "\n"))) {
    failures += 1;
    console.error(
      `${rel}:${reach.line}  [signature-row-leaf] \`${reach.word}\` outside a single-line \`import type\`. ` +
        signatureLeafRule.message,
    );
  }
}

// The same leaf read through its syntax tree (`scripts/lib/signature-leaf-scan.mjs`), the way
// module state and the audit row record are read. It lists every import declaration,
// `import x =`, `export … from`, `import()`, `require()` and `import("…")` type and every
// `/// <reference path>` and `/// <reference types>` directive, and the leaf
// may hold only a `import type { … }` of `./Policy.ts` or `./Signature.ts` with no inline
// `type`, no attributes and no default or namespace.
const SIGNATURE_LEAF_SCAN = join(ROOT, "scripts", "lib", "signature-leaf-scan.mjs");
const SIGNATURE_LEAF_SCAN_TIMEOUT_MS = 120_000;
const SIGNATURE_LEAF_MODULES = new Set(["./Policy.ts", "./Signature.ts"]);
/** What a reach found by the scan is, for a failure message. */
const describeSignatureLeafReach = (reach) =>
  `${reach.form}${reach.specifier === null ? "" : ` of \`${reach.specifier}\``}`;
/** Whether the leaf may hold this reach: a named `import type` of one of its two modules. */
const signatureLeafMayHold = (reach) =>
  reach.form === "import" &&
  reach.typeOnly === true &&
  reach.bindings === "named" &&
  reach.attributes === false &&
  SIGNATURE_LEAF_MODULES.has(reach.specifier);
const signatureLeafScanPlants = [
  { what: "value import of a port module", text: 'import { readLeaf } from "./PortAccess.ts";\n', refused: true },
  { what: "value import of an allowed module", text: 'import { isLeaf } from "./Policy.ts";\n', refused: true },
  { what: "type import of a port module", text: 'import type { Port } from "./PortAccess.ts";\n', refused: true },
  { what: "inline `type` in an import of an allowed module", text: 'import { type Policy } from "./Policy.ts";\n', refused: true },
  { what: "default type import of an allowed module", text: 'import type Policy from "./Policy.ts";\n', refused: true },
  { what: "namespace type import of an allowed module", text: 'import type * as Policy from "./Policy.ts";\n', refused: true },
  { what: "import with attributes", text: 'import type { Policy } from "./Policy.ts" with { type: "json" };\n', refused: true },
  { what: "`from` and its specifier on two lines", text: 'import { LEAF_NEEDS } from\n  "./LeafNeeds.ts";\n', refused: true },
  { what: "side-effect import with the specifier on the next line", text: 'import\n  "./PortAccess.ts";\n', refused: true },
  { what: "`await import(` with the specifier on the next line", text: 'const loaded = await import(\n  "./PortAccess.ts",\n);\n', refused: true },
  { what: "dynamic import of a template literal", text: "const loaded = import(`./PortAccess.ts`);\n", refused: true },
  { what: "dynamic import of a name", text: "const loaded = import(specifier);\n", refused: true },
  { what: "`export * from` with the specifier on the next line", text: 'export * from\n  "./LeafNeeds.ts";\n', refused: true },
  { what: "`export … from`", text: 'export { LEAF_NEEDS } from "./LeafNeeds.ts";\n', refused: true },
  { what: "`export type … from`", text: 'export type { Port }\n  from "./PortAccess.ts";\n', refused: true },
  { what: "`require`", text: 'const loaded = require("./PortAccess.ts");\n', refused: true },
  { what: "`import x = require`", text: 'import loaded = require("./PortAccess.ts");\n', refused: true },
  { what: "`typeof import(…)` type", text: 'type Loaded = typeof import("./PortAccess.ts");\n', refused: true },
  { what: "`import(…)` type", text: 'type Port = import("./PortAccess.ts").Port;\n', refused: true },
  {
    what: "import after a regex literal holding a quote",
    text: "const quote = /'/; import x from \"./PortAccess.ts\"; const again = /'/;\n",
    refused: true,
  },
  {
    what: "both allowed modules, and a comment and a string that name others",
    text: '// import { LEAF_NEEDS } from "./LeafNeeds.ts";\nimport type { Policy } from "./Policy.ts";\nimport type {\n  Signature,\n} from "./Signature.ts";\nexport const word = "import from ./PortAccess.ts";\n',
    refused: false,
  },
  { what: "`/// <reference path>` to a port module", text: '/// <reference path="./PortAccess.ts" />\nexport const none = 1;\n', refused: true },
  { what: "`/// <reference types>`", text: '/// <reference types="node" />\nexport const none = 1;\n', refused: true },
  { what: "`/// <reference lib>`, which names no module", text: '/// <reference lib="es2020" />\nexport const none = 1;\n', refused: false },
  { what: "a file with no import", text: "export const none = 1;\n", refused: false },
];
/**
 * Reads `rule`'s one file, and each plant, through the syntax-tree scan, and fails for a reach `mayHold`
 * refuses in the file or for a plant the reading judges differently from `plant.refused`.
 */
const scanLeafSyntax = ({ rule, mayHold, plants, allowedText }) => {
  const scratch = mkdtempSync(join(tmpdir(), `${rule.id}-`));
  try {
    const realRels = rule.files ?? [];
    const texts = [
      ...realRels.map((rel) => (existsSync(join(ROOT, rel)) ? readFileSync(join(ROOT, rel), "utf8") : undefined)),
      ...plants.map((plant) => plant.text),
    ];
    const names = texts.map((_, i) => `f${i}.ts`);
    texts.forEach((text, i) => {
      if (text !== undefined) writeFileSync(join(scratch, names[i]), text);
    });
    const present = names.filter((_, i) => texts[i] !== undefined);
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true },
        files: present,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...present], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    const reachesOf = (i) => parsed[present.indexOf(names[i])];
    realRels.forEach((rel, i) => {
      // `[rule-file-missing]` reports a listed file that is gone
      if (texts[i] === undefined) return;
      for (const reach of reachesOf(i).filter((one) => !mayHold(one))) {
        failures += 1;
        console.error(
          `${rel}:${reach.line}  [${rule.id}] a ${describeSignatureLeafReach(reach)} outside ${allowedText}. ` +
            rule.message,
        );
      }
    });
    plants.forEach((plant, j) => {
      const refused = reachesOf(realRels.length + j).some((one) => !mayHold(one));
      if (refused !== plant.refused) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [${rule.id}-self-test] the syntax-tree reading ` +
            `${plant.refused ? "did not refuse" : "refused"} a planted ${plant.what}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/signature-leaf-scan.mjs  [${rule.id}-scan] could not read the leaf with ` +
        `typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};
scanLeafSyntax({
  rule: signatureLeafRule,
  mayHold: signatureLeafMayHold,
  plants: signatureLeafScanPlants,
  allowedText: "a named `import type` of Policy.ts or Signature.ts",
});

// The `gate-registry-leaf` rule is an allow-list too, read three ways like `signature-row-leaf`: per
// line over the raw text, as a whole file through the text reader, and through the syntax tree.
// Each form that is not an allowed single-line import must be refused, and each allowed one pass.
const gateLeafRule = RULES.find((rule) => rule.id === "gate-registry-leaf");
const gateLeafRefused = [
  'import { walk } from "./Walk.ts";',
  'import type { Port } from "./PortAccess.ts";',
  'import { isLeaf } from "./Policy.ts";',
  'import { type Policy } from "./Policy.ts";',
  'import { Effect } from "effect";',
  'import { Effect } from "effect/Effect";',
  'export { policyHashOf } from "./PolicyCatalog.ts";',
  'const loaded = import("./Walk.ts");',
  "const loaded = import(`./Walk.ts`);",
  '} from "./PolicyCatalog.ts";',
];
const gateLeafAllowed = [
  'import * as Option from "effect/Option";',
  'import type { GateState } from "./GateState.ts";',
  'import { policyHashOf } from "./PolicyCatalog.ts";',
  'import type { PolicyRefWire } from "./PolicyCatalog.ts";',
  'import { canonicalKey } from "./PortKey.ts";',
  'import type { Policy } from "./Policy.ts";',
  'import type { Resource } from "./Resource.ts";',
];
for (const line of gateLeafRefused) {
  if (gateLeafRule === undefined || !gateLeafRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [gate-registry-leaf-self-test] the rule did not refuse this line.`);
  }
}
for (const line of gateLeafAllowed) {
  if (gateLeafRule === undefined || gateLeafRule.re.test(line)) {
    failures += 1;
    console.error(`${line}  [gate-registry-leaf-self-test] the rule refused this line.`);
  }
}
if (
  gateLeafRule === undefined ||
  gateLeafRule.raw !== true ||
  gateLeafRule.files?.join() !== "packages/core/src/GateRegistry.ts"
) {
  failures += 1;
  console.error("[gate-registry-leaf-self-test] the rule is not raw, or does not list exactly GateRegistry.ts.");
}
const gateLeafReaches = (source) =>
  leafReaches(
    source,
    /^(?:import \* as \w+ from "effect\/\w+";|import (?:type )?\{[^}\n]*\} from "\.\/(?:GateState|PolicyCatalog|PortKey)\.ts";|import type \{[^}\n]*\} from "\.\/(?:Policy|Resource)\.ts";)[ \t]*$/gm,
  );
const gateLeafRefusedFiles = [
  'import { walk } from\n  "./Walk.ts";\n',
  'const loaded = await import(\n  "./Walk.ts",\n);\n',
  'import type {\n  Policy,\n} from "./Policy.ts";\n',
  'import { policyHashOf,\n  canonicalKey } from "./PolicyCatalog.ts";\n',
  'export * from\n  "./Walk.ts";\n',
  ...gateLeafRefused.map((line) => `${line}\n`),
];
const gateLeafAllowedFiles = [
  '// import { walk } from "./Walk.ts";\n/* from\n  "./Walk.ts" */\nimport type { Policy } from "./Policy.ts";\nexport const word = "import from";\n',
  ...gateLeafAllowed.map((line) => `${line}\n`),
];
for (const source of gateLeafRefusedFiles) {
  if (gateLeafReaches(source).length === 0) {
    failures += 1;
    console.error(
      `${JSON.stringify(source)}  [gate-registry-leaf-self-test] the whole-file reading did not refuse this file.`,
    );
  }
}
for (const source of gateLeafAllowedFiles) {
  if (gateLeafReaches(source).length > 0) {
    failures += 1;
    console.error(
      `${JSON.stringify(source)}  [gate-registry-leaf-self-test] the whole-file reading refused this file.`,
    );
  }
}
for (const rel of gateLeafRule?.files ?? []) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) continue; // `[rule-file-missing]` reports a listed file that is gone
  for (const reach of gateLeafReaches(readFileSync(path, "utf8").replace(/\r\n/g, "\n"))) {
    failures += 1;
    console.error(
      `${rel}:${reach.line}  [gate-registry-leaf] \`${reach.word}\` outside an allowed single-line import. ` +
        gateLeafRule.message,
    );
  }
}
/** Whether the leaf may hold this reach: an `effect/*` namespace, a named import of its three modules, or a named type import of two. */
const gateLeafMayHold = (reach) =>
  reach.form === "import" &&
  reach.attributes === false &&
  ((reach.bindings === "other" && reach.typeOnly === false && /^effect\/\w+$/.test(reach.specifier ?? "")) ||
    (reach.bindings === "named" &&
      (["./GateState.ts", "./PolicyCatalog.ts", "./PortKey.ts"].includes(reach.specifier) ||
        (reach.typeOnly === true && ["./Policy.ts", "./Resource.ts"].includes(reach.specifier)))));
scanLeafSyntax({
  rule: gateLeafRule,
  mayHold: gateLeafMayHold,
  plants: [
    { what: "value import of an evaluation module", text: 'import { walk } from "./Walk.ts";\n', refused: true },
    { what: "type import of a port module", text: 'import type { Port } from "./PortAccess.ts";\n', refused: true },
    { what: "value import of Policy.ts", text: 'import { isLeaf } from "./Policy.ts";\n', refused: true },
    { what: "inline `type` in an import of Policy.ts", text: 'import { type Policy } from "./Policy.ts";\n', refused: true },
    { what: "namespace import of an allowed module", text: 'import * as Catalog from "./PolicyCatalog.ts";\n', refused: true },
    { what: "named import of the `effect` barrel", text: 'import { Effect } from "effect";\n', refused: true },
    { what: "import with attributes", text: 'import type { Policy } from "./Policy.ts" with { type: "json" };\n', refused: true },
    { what: "`from` and its specifier on two lines", text: 'import { walk } from\n  "./Walk.ts";\n', refused: true },
    { what: "`await import(` with the specifier on the next line", text: 'const loaded = await import(\n  "./Walk.ts",\n);\n', refused: true },
    { what: "dynamic import of a name", text: "const loaded = import(specifier);\n", refused: true },
    { what: "`export … from`", text: 'export { policyHashOf } from "./PolicyCatalog.ts";\n', refused: true },
    { what: "`require`", text: 'const loaded = require("./Walk.ts");\n', refused: true },
    { what: "`import(…)` type", text: 'type Port = import("./PortAccess.ts").Port;\n', refused: true },
    { what: "`/// <reference path>`", text: '/// <reference path="./Walk.ts" />\nexport const none = 1;\n', refused: true },
    {
      what: "every allowed form, and a comment and a string that name others",
      text: '// import { walk } from "./Walk.ts";\nimport * as Option from "effect/Option";\nimport type { GateState } from "./GateState.ts";\nimport { policyHashOf } from "./PolicyCatalog.ts";\nimport type {\n  Policy,\n} from "./Policy.ts";\nimport type { Resource } from "./Resource.ts";\nimport { canonicalKey } from "./PortKey.ts";\nexport const word = "import from ./Walk.ts";\n',
      refused: false,
    },
    { what: "a file with no import", text: "export const none = 1;\n", refused: false },
  ],
  allowedText: "an `effect/*` namespace import, a named import of GateState.ts, PolicyCatalog.ts or PortKey.ts, or a named `import type` of Policy.ts or Resource.ts",
});

// No other core module may import `GateRegistry.ts`: the contract is the barrel's to export and a
// binding's to build on, and a core module reaching it would put the registry under the evaluator.
/** Whether `source` names `./GateRegistry.ts` as a module, in any quote form, however its lines are broken. */
const importsGateRegistry = (source) => /["'`]\.\/GateRegistry\.ts["'`]/.test(blankCode(source, { keepStrings: true }));
for (const [text, imports] of [
  ['import { makeGateRegistry } from "./GateRegistry.ts";\n', true],
  ['export * from\n  "./GateRegistry.ts";\n', true],
  ["const loaded = import(`./GateRegistry.ts`);\n", true],
  ['// import { makeGateRegistry } from "./GateRegistry.ts";\nexport const none = 1;\n', false],
  ['import { policyHashOf } from "./PolicyCatalog.ts";\n', false],
]) {
  if (importsGateRegistry(text) !== imports) {
    failures += 1;
    console.error(
      `${JSON.stringify(text)}  [gate-registry-importers-self-test] the reading ${imports ? "did not refuse" : "refused"} this file.`,
    );
  }
}
for (const name of readdirSync(join(ROOT, "packages", "core", "src"))) {
  if (!name.endsWith(".ts") || name === "index.ts" || name === "GateRegistry.ts") continue;
  if (importsGateRegistry(readFileSync(join(ROOT, "packages", "core", "src", name), "utf8"))) {
    failures += 1;
    console.error(
      `packages/core/src/${name}  [gate-registry-importers] imports ./GateRegistry.ts. Only the barrel (index.ts) may: the registry is a leaf the bindings build on, and an importer inside core puts it under the evaluator.`,
    );
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-230 / AGENTS.md section 13a — which `effect/ui*` modules each package may reach.
// `@qadi/effect-ui` reaches `effect/ui` and `effect/ui/testing` and nothing else under
// `effect/ui` (with the one `test/hydration/` allowance), and no sibling package reaches
// `effect/ui*` at all. The reaches are read from the syntax tree, through the same scan the
// signature leaf uses, so a specifier on the line after `from`, a type-only import and a
// dynamic import are all seen.
// ---------------------------------------------------------------------------
const EFFECT_UI_PACKAGE_ROOTS = ["packages/effect-ui/src/", "packages/effect-ui/test/"];
const EFFECT_UI_SIBLING_ROOTS = [
  "packages/core/src/",
  "packages/devtools/src/",
  "packages/http/src/",
  "packages/react/src/",
  "packages/testing/src/",
];
const EFFECT_UI_HYDRATION_TESTS = "packages/effect-ui/test/hydration/";
const EFFECT_UI_ALLOWED = new Set(["effect/ui", "effect/ui/testing"]);
const EFFECT_UI_HYDRATION_ALLOWED = new Set(["effect/ui/html", "effect/ui/html/testing"]);
/** Whether a specifier is `effect/ui` or a path under it, compared whole: `effect/uikit` is neither. */
const underEffectUi = (specifier) => specifier === "effect/ui" || specifier.startsWith("effect/ui/");
/** Why this reach is refused in the file at `rel`, or `undefined` when it may stand. */
const effectUiImportRefusal = (rel, reach) => {
  const specifier = reach.specifier;
  if (EFFECT_UI_PACKAGE_ROOTS.some((root) => rel.startsWith(root))) {
    if (specifier === null) return `${reach.form} with a non-literal module specifier`;
    if (!underEffectUi(specifier) || EFFECT_UI_ALLOWED.has(specifier)) return undefined;
    if (rel.startsWith(EFFECT_UI_HYDRATION_TESTS) && EFFECT_UI_HYDRATION_ALLOWED.has(specifier)) return undefined;
    return `${describeSignatureLeafReach(reach)}: only effect/ui and effect/ui/testing may be reached`;
  }
  if (EFFECT_UI_SIBLING_ROOTS.some((root) => rel.startsWith(root)) && specifier !== null && underEffectUi(specifier)) {
    return `${describeSignatureLeafReach(reach)}: no effect/ui import outside @qadi/effect-ui`;
  }
  return undefined;
};
/** Each `.ts`, `.tsx` and `.tst.ts` file under `dir`, so a type test is read too. */
const listEffectUiFiles = (dir) => {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return entry === "node_modules" ? [] : listEffectUiFiles(full);
    return /\.tsx?$/.test(entry) ? [full] : [];
  });
};
const EFFECT_UI_PLANT_SRC = "packages/effect-ui/src/P.ts";
const effectUiImportPlants = [
  { what: "`effect/ui/html` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { Html } from "effect/ui/html";\n', refused: true },
  { what: "`effect/ui/html/testing` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { Ssr } from "effect/ui/html/testing";\n', refused: true },
  { what: "`effect/ui/kit` export-from in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'export { Button } from "effect/ui/kit";\n', refused: true },
  { what: "type-only `effect/ui/internal` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import type { X } from "effect/ui/internal/x";\n', refused: true },
  { what: "`effect/ui/Query` deep import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import * as Query from "effect/ui/Query";\n', refused: true },
  { what: "dynamic import of a name in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: "const m = import(name);\n", refused: true },
  { what: "`from` and a refused specifier on two lines in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { Query } from\n  "effect/ui/html";\n', refused: true },
  { what: "`await import(` with a refused specifier on the next line in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'const m = await import(\n  "effect/ui/kit",\n);\n', refused: true },
  { what: "`import(…)` type of `effect/ui/Query` in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'type Q = import("effect/ui/Query").Query;\n', refused: true },
  { what: "`require` of `effect/ui/kit` in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'const m = require("effect/ui/kit");\n', refused: true },
  { what: "`/// <reference types>` of `effect/ui/html` in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: '/// <reference types="effect/ui/html" />\nexport const none = 1;\n', refused: true },
  { what: "`effect/ui/html` import in an effect-ui test outside test/hydration", rel: "packages/effect-ui/test/Gate.test.ts", text: 'import { Html } from "effect/ui/html";\n', refused: true },
  { what: "`effect/ui/html/testing` import in an effect-ui test outside test/hydration", rel: "packages/effect-ui/test/Other.test.ts", text: 'import { Ssr } from "effect/ui/html/testing";\n', refused: true },
  { what: "`effect/ui` import in core src", rel: "packages/core/src/P.ts", text: 'import type { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui` import in http src", rel: "packages/http/src/P.ts", text: 'import type { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui` import in react src", rel: "packages/react/src/P.tsx", text: 'import type { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui` import in devtools src", rel: "packages/devtools/src/P.ts", text: 'import type { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui` import in testing src", rel: "packages/testing/src/P.ts", text: 'import type { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui`, `effect/ui/testing`, `effect/Effect` and `effect/http/HttpClient` in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { Query, Command, Component, UiAtom } from "effect/ui";\nimport { TestQuery } from "effect/ui/testing";\nimport * as Effect from "effect/Effect";\nimport * as HttpClient from "effect/http/HttpClient";\n', refused: false },
  { what: "`effect/ui` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { Query } from "effect/ui";\n', refused: false },
  { what: "`effect/ui/testing` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { TestQuery } from "effect/ui/testing";\n', refused: false },
  { what: "`effect/Effect` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import * as Effect from "effect/Effect";\n', refused: false },
  { what: "`effect/http/HttpClient` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import * as HttpClient from "effect/http/HttpClient";\n', refused: false },
  { what: "`@qadi/core` import in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { outcomeOf } from "@qadi/core";\n', refused: false },
  { what: "`effect/ui/html/testing` import in effect-ui test/hydration", rel: "packages/effect-ui/test/hydration/Adopt.test.ts", text: 'import { Ssr } from "effect/ui/html/testing";\n', refused: false },
  { what: "`effect/ui` import in effect-ui test", rel: "packages/effect-ui/test/Gate.test.ts", text: 'import { Query } from "effect/ui";\n', refused: false },
  { what: "`effect/Effect` import in core src", rel: "packages/core/src/P.ts", text: 'import * as Effect from "effect/Effect";\n', refused: false },
  { what: "`effect/uikit`, a different module not under `effect/ui`, in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: 'import { x } from "effect/uikit";\n', refused: false },
  { what: "a comment and a string that name `effect/ui/html` in effect-ui src", rel: EFFECT_UI_PLANT_SRC, text: '// import { Html } from "effect/ui/html";\nexport const word = "effect/ui/html";\n', refused: false },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "effect-ui-imports-"));
  try {
    const real = [...EFFECT_UI_PACKAGE_ROOTS, ...EFFECT_UI_SIBLING_ROOTS]
      .flatMap((root) => listEffectUiFiles(join(ROOT, root)))
      .map((file) => relative(ROOT, file));
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...effectUiImportPlants,
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    const refusalsOf = (i) =>
      parsed[i].flatMap((reach) => {
        const reason = effectUiImportRefusal(judged[i].rel, reach);
        return reason === undefined ? [] : [{ reach, reason }];
      });
    real.forEach((rel, i) => {
      for (const { reach, reason } of refusalsOf(i)) {
        failures += 1;
        console.error(`${rel}:${reach.line}  [effect-ui-imports] ${reason} (BEH-QD-889, AGENTS.md section 13a).`);
      }
    });
    effectUiImportPlants.forEach((plant, j) => {
      const refused = refusalsOf(real.length + j).length > 0;
      if (refused !== plant.refused) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [effect-ui-imports-self-test] the syntax-tree reading ` +
            `${plant.refused ? "did not refuse" : "refused"} a planted ${plant.what}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/signature-leaf-scan.mjs  [effect-ui-imports-scan] could not read the effect-ui reaches ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-242 / INV-QD-478 — the import set of each directory of `@qadi/devtools-ui`. The island's
// headless state reaches neither React nor `effect/ui*`, so the two wrappers stay thin and the
// renderer stays swappable. Read from the syntax tree through the scan `effect-ui-imports` uses.
// ---------------------------------------------------------------------------
const DEVTOOLS_UI_SRC = "packages/devtools-ui/src/";
const DEVTOOLS_UI_TEST = "packages/devtools-ui/test/";
/**
 * Whether a specifier is `react`, `react-dom`, `@qadi/react` or a path under one, compared whole: `react-is` is
 * none of them. `@qadi/react` counts as React because it is React's binding (ADR-QD-245): only the React wrapper
 * and the tests that drive it may reach it.
 */
const underReact = (specifier) =>
  specifier === "react" ||
  specifier.startsWith("react/") ||
  specifier === "react-dom" ||
  specifier.startsWith("react-dom/") ||
  specifier === "@qadi/react" ||
  specifier.startsWith("@qadi/react/");
/**
 * One row per directory of the island: the path prefix it governs, what it may reach, and whether a
 * specifier is refused there. The rows are sorted longest prefix first below, so first-match-wins is the
 * most specific row by construction and a row for `src/` never shadows `src/state/`.
 */
const DEVTOOLS_UI_ROWS = [
  {
    prefix: `${DEVTOOLS_UI_SRC}state/`,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
  {
    prefix: `${DEVTOOLS_UI_SRC}lens/`,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
  // The sandbox banner's host row: framework-free like `lens/`, a second island host the renderer draws its content into (ADR-QD-248).
  {
    prefix: `${DEVTOOLS_UI_SRC}banner/`,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
  // The sandbox controller's row: headless like `state/`, so what it holds is the same under either binding (ADR-QD-248).
  {
    prefix: `${DEVTOOLS_UI_SRC}sandbox/`,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
  // The joins' row, headless like `state/`: the cause join is the same under either binding, and a React host holds none (ADR-QD-249).
  {
    prefix: `${DEVTOOLS_UI_SRC}joins/`,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
  {
    prefix: `${DEVTOOLS_UI_SRC}react/`,
    description: "react and @qadi/react only among react*, no effect/ui*",
    refuses: (specifier) =>
      (underReact(specifier) && specifier !== "react" && specifier !== "@qadi/react") || underEffectUi(specifier),
  },
  {
    prefix: `${DEVTOOLS_UI_SRC}effect-ui/`,
    qadiEffectUi: true,
    description: "effect/ui and effect/ui/html only among effect/ui*, @qadi/effect-ui, no react*",
    refuses: (specifier) =>
      underReact(specifier) || (underEffectUi(specifier) && specifier !== "effect/ui" && specifier !== "effect/ui/html"),
  },
  // The renderer's row, from the spike's verdict (react): `react` and `react-dom/client` only, no
  // `effect/ui*`. More specific than the general `src/` row, so it wins for `src/dock/` and its tests.
  {
    prefix: `${DEVTOOLS_UI_SRC}dock/`,
    description: "react and react-dom/client only among react*, no effect/ui*",
    refuses: (specifier) =>
      (underReact(specifier) && specifier !== "react" && specifier !== "react-dom/client") || underEffectUi(specifier),
  },
  // Every other file of src, `src/dock/` excepted: it has the row above.
  {
    prefix: DEVTOOLS_UI_SRC,
    description: "no react*, no effect/ui*",
    refuses: (specifier) => underReact(specifier) || underEffectUi(specifier),
  },
].sort((a, b) => b.prefix.length - a.prefix.length);
/** The `effect/ui` modules a test of the Effect UI wrapper may name: the vocabulary and its testing modules. */
const EFFECT_UI_TEST_MODULES = new Set(["effect/ui", "effect/ui/testing", "effect/ui/html", "effect/ui/html/testing"]);
/** The React modules the one test that renders every host kind may name. */
const HOST_KINDS_REACT_MODULES = new Set(["react", "react-dom/client", "@testing-library/react", "@qadi/react"]);
/** The React modules a test of the React wrapper may name: React, its client renderer, its testing library and the binding. */
const REACT_WRAPPER_TEST_MODULES = HOST_KINDS_REACT_MODULES;
/**
 * The test directories that have a row of their own, longest prefix first like the source rows. Every
 * other test directory is held to the row of the source directory it sits beside and gains nothing:
 * a test of `state/` or `lens/` reaches neither React nor `effect/ui*`, and a test of `dock/` reaches
 * `react` and `react-dom/client` only. A wrapper's test drives its framework, so `test/react/` reaches
 * `react`, `react-dom/client` and `@testing-library/react` and `test/effect-ui/` reaches the
 * `effect/ui` testing modules; `test/host-kinds/` is the one test that renders every host kind, so it
 * reaches both, and no other directory gains that union (BEH-QD-955, BEH-QD-956, INV-QD-478,
 * AGENTS.md section 13b).
 */
const DEVTOOLS_UI_TEST_ROWS = [
  {
    prefix: `${DEVTOOLS_UI_TEST}react/`,
    testingLibrary: true,
    description: "react, react-dom/client, @testing-library/react and @qadi/react among react*, no effect/ui*",
    refuses: (specifier) =>
      (underReact(specifier) && !REACT_WRAPPER_TEST_MODULES.has(specifier)) ||
      (specifier.startsWith("@testing-library/") && !REACT_WRAPPER_TEST_MODULES.has(specifier)) ||
      underEffectUi(specifier),
  },
  {
    prefix: `${DEVTOOLS_UI_TEST}effect-ui/`,
    qadiEffectUi: true,
    description: "effect/ui, effect/ui/testing, effect/ui/html and effect/ui/html/testing, no react*",
    refuses: (specifier) =>
      underReact(specifier) ||
      specifier === "@testing-library/react" ||
      (underEffectUi(specifier) && !EFFECT_UI_TEST_MODULES.has(specifier)),
  },
  {
    prefix: `${DEVTOOLS_UI_TEST}host-kinds/`,
    testingLibrary: true,
    description:
      "react, react-dom/client, @testing-library/react and @qadi/react among react*, effect/ui, effect/ui/testing, effect/ui/html and effect/ui/html/testing among effect/ui*",
    refuses: (specifier) =>
      (underReact(specifier) && !HOST_KINDS_REACT_MODULES.has(specifier)) ||
      (underEffectUi(specifier) && !EFFECT_UI_TEST_MODULES.has(specifier)),
  },
].sort((a, b) => b.prefix.length - a.prefix.length);
/** The row that governs the file at `rel`: a test is held to the row of the source directory it sits beside. */
const devtoolsUiRowOf = (rel) => {
  const own = rel.startsWith(DEVTOOLS_UI_TEST) ? DEVTOOLS_UI_TEST_ROWS.find((row) => rel.startsWith(row.prefix)) : undefined;
  if (own !== undefined) return { ...own, own: true };
  const asSource = rel.startsWith(DEVTOOLS_UI_TEST) ? DEVTOOLS_UI_SRC + rel.slice(DEVTOOLS_UI_TEST.length) : rel;
  return DEVTOOLS_UI_ROWS.find((row) => asSource.startsWith(row.prefix));
};
/** Why this reach is refused in the file at `rel`, or `undefined` when it may stand. */
const devtoolsUiImportRefusal = (rel, reach) => {
  const row = devtoolsUiRowOf(rel);
  if (row === undefined) return undefined;
  if (reach.specifier === null) return `${reach.form} with a non-literal module specifier`;
  // The React testing library belongs to the two test directories that render React and to nothing else.
  if (reach.specifier.startsWith("@testing-library/") && row.testingLibrary !== true) {
    return `${describeSignatureLeafReach(reach)}: this directory reaches ${row.description}, and no @testing-library module`;
  }
  // The Effect UI binding's root belongs to the Effect UI wrapper and the tests that drive it (ADR-QD-248): an optional
  // peer, so no other directory may name it, and no path under it is reachable at all.
  if (underQadiEffectUi(reach.specifier) && (row.qadiEffectUi !== true || reach.specifier !== "@qadi/effect-ui")) {
    return `${describeSignatureLeafReach(reach)}: only src/effect-ui and test/effect-ui reach the \`@qadi/effect-ui\` root, the optional peer`;
  }
  return row.refuses(reach.specifier)
    ? `${describeSignatureLeafReach(reach)}: this directory reaches ${row.description}`
    : undefined;
};
/** Whether a specifier is the Effect UI binding or a path under it, compared whole. */
const underQadiEffectUi = (specifier) => specifier === "@qadi/effect-ui" || specifier.startsWith("@qadi/effect-ui/");
const DEVTOOLS_UI_PLANT_STATE = `${DEVTOOLS_UI_SRC}state/P.ts`;
const devtoolsUiImportPlants = [
  { what: "`useState` import from `react` in src/state", rel: DEVTOOLS_UI_PLANT_STATE, text: 'import { useState } from "react";\n', refused: true },
  { what: "namespace import of `effect/Effect` in src/state", rel: DEVTOOLS_UI_PLANT_STATE, text: 'import * as Effect from "effect/Effect";\n', refused: false },
  { what: "`useState` import from `react` in src/joins", rel: `${DEVTOOLS_UI_SRC}joins/P.ts`, text: 'import { useState } from "react";\n', refused: true },
  { what: "`effect/ui` import in src/joins", rel: `${DEVTOOLS_UI_SRC}joins/P.ts`, text: 'import { Mount } from "effect/ui";\n', refused: true },
  { what: "`@qadi/devtools` import in src/joins", rel: `${DEVTOOLS_UI_SRC}joins/P.ts`, text: 'import { causedBy } from "@qadi/devtools";\n', refused: false },
  { what: "`import type` of `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import type { ReactNode } from \"react\";\n", refused: true },
  { what: "`react-dom/server` import in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { renderToString } from \"react-dom/server\";\n", refused: true },
  { what: "`effect/ui` import in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`export … from` of `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "export { useState } from \"react\";\n", refused: true },
  { what: "`from` and `react` on two lines in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { useState } from\n  \"react\";\n", refused: true },
  { what: "`require` of `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "const r = require(\"react\");\n", refused: true },
  { what: "`import(…)` type of `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "type R = import(\"react\").ReactNode;\n", refused: true },
  { what: "`/// <reference types>` of `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "/// <reference types=\"react\" />\nexport const none = 1;\n", refused: true },
  { what: "`effect/uikit`, a different module not under `effect/ui`, in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { x } from \"effect/uikit\";\n", refused: false },
  { what: "a file with no import in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "export const none = 1;\n", refused: false },
  { what: "a comment and a string that name `react` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "// import { useState } from \"react\";\nexport const word = \"react\";\n", refused: false },
  { what: "`@qadi/react` import in src/state, which counts as React", rel: "packages/devtools-ui/src/state/P.ts", text: "import { useProvidedDevtoolsFeed } from \"@qadi/react\";\n", refused: true },
  { what: "`@qadi/react` import in src/dock, where only `react` and `react-dom/client` are allowed", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { useProvidedDevtoolsFeed } from \"@qadi/react\";\n", refused: true },
  { what: "`@qadi/react` import in src/react, the React wrapper's row", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { useProvidedDevtoolsFeed } from \"@qadi/react\";\n", refused: false },
  { what: "`@qadi/react` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { QadiProvider } from \"@qadi/react\";\n", refused: false },
  { what: "`react-is`, a different package not under `react`, in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { isElement } from \"react-is\";\n", refused: false },
  { what: "`react` import in src/lens", rel: "packages/devtools-ui/src/lens/P.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`effect/ui` import in src/lens", rel: "packages/devtools-ui/src/lens/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/Effect` import in src/lens", rel: "packages/devtools-ui/src/lens/P.ts", text: "import * as Effect from \"effect/Effect\";\n", refused: false },
  { what: "`react` import in src/banner", rel: "packages/devtools-ui/src/banner/P.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`react-dom/client` import in src/banner, where the renderer's row does not reach", rel: "packages/devtools-ui/src/banner/P.ts", text: "import { createRoot } from \"react-dom/client\";\n", refused: true },
  { what: "`effect/ui` import in src/banner", rel: "packages/devtools-ui/src/banner/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/Effect` and `@qadi/devtools` imports in src/banner", rel: "packages/devtools-ui/src/banner/P.ts", text: "import * as Effect from \"effect/Effect\";\nimport type { ReadableStore } from \"@qadi/devtools\";\n", refused: false },
  { what: "`react` import in a test of src/banner", rel: "packages/devtools-ui/test/banner/P.test.ts", text: "import { useState } from \"react\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/banner", rel: "packages/devtools-ui/test/banner/P.test.ts", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`react` import in src/sandbox", rel: "packages/devtools-ui/src/sandbox/P.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`@qadi/react` import in src/sandbox", rel: "packages/devtools-ui/src/sandbox/P.ts", text: "import { useProvidedDevtoolsFeed } from \"@qadi/react\";\n", refused: true },
  { what: "`effect/ui` import in src/sandbox", rel: "packages/devtools-ui/src/sandbox/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/Effect` and `@qadi/devtools` imports in src/sandbox", rel: "packages/devtools-ui/src/sandbox/P.ts", text: "import * as Effect from \"effect/Effect\";\nimport type { Hold } from \"@qadi/devtools\";\n", refused: false },
  { what: "`react` import in a test of src/sandbox", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: "import { useState } from \"react\";\n", refused: true },
  { what: "`effect/ui` import in a test of src/sandbox", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/sandbox", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`effect/Effect` import in a test of src/sandbox", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: "import * as Effect from \"effect/Effect\";\n", refused: false },
  { what: "`@qadi/effect-ui` import in src/dock, the renderer", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in src/sandbox, the headless controller", rel: "packages/devtools-ui/src/sandbox/P.ts", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in src/react", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in a file of src outside every directory row", rel: "packages/devtools-ui/src/P.ts", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` root import in src/effect-ui, the Effect UI wrapper's row", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { sandboxSeamOf } from \"@qadi/effect-ui\";\n", refused: false },
  { what: "`@qadi/effect-ui` deep path import in src/effect-ui, where only the root is reachable", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { sandboxSeamLayer } from \"@qadi/effect-ui/SandboxSeamLive\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { Can } from \"@qadi/effect-ui\";\n", refused: false },
  { what: "`@qadi/effect-ui` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { Can } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`@qadi/effect-ui` import in a test of src/sandbox", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: "import { Can } from \"@qadi/effect-ui\";\n", refused: true },
  { what: "`react` import in src/react", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { useRef } from \"react\";\n", refused: false },
  { what: "`react-dom/server` import in src/react, where only `react` is allowed", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { renderToString } from \"react-dom/server\";\n", refused: true },
  { what: "`react-dom` import in src/react, where only `react` is allowed", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { createRoot } from \"react-dom\";\n", refused: true },
  { what: "`effect/ui` import in src/react", rel: "packages/devtools-ui/src/react/P.tsx", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/ui` import in src/effect-ui", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: false },
  { what: "`effect/ui/kit` import in src/effect-ui, where only `effect/ui` and `effect/ui/html` are allowed", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { Button } from \"effect/ui/kit\";\n", refused: true },
  { what: "`effect/ui/html` namespace import in src/effect-ui, the time-travel layer's reach (ADR-QD-246)", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import * as UiHtml from \"effect/ui/html\";\n", refused: false },
  { what: "`effect/ui/html/testing` import in src/effect-ui, which stays refused", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { Ssr } from \"effect/ui/html/testing\";\n", refused: true },
  { what: "`effect/ui/html` import in src/state, where no `effect/ui*` is allowed", rel: "packages/devtools-ui/src/state/P.ts", text: "import * as UiHtml from \"effect/ui/html\";\n", refused: true },
  { what: "`react` import in src/effect-ui", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`react` import in src, outside every named directory", rel: "packages/devtools-ui/src/P.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`effect/ui` import in src, where the same import in src/effect-ui stands", rel: "packages/devtools-ui/src/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`react` import in src/dock, the renderer's row", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { useRef } from \"react\";\n", refused: false },
  { what: "`react-dom/client` import in src/dock, the renderer's row", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { createRoot } from \"react-dom/client\";\n", refused: false },
  { what: "`react-dom/server` import in src/dock, where only `react` and `react-dom/client` are allowed", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { renderToString } from \"react-dom/server\";\n", refused: true },
  { what: "`react-dom` import in src/dock, where only `react` and `react-dom/client` are allowed", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { flushSync } from \"react-dom\";\n", refused: true },
  { what: "`effect/ui` import in src/dock, the renderer's row", rel: "packages/devtools-ui/src/dock/P.ts", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/ui/html` import in src/dock, where no `effect/ui*` is allowed", rel: "packages/devtools-ui/src/dock/P.ts", text: "import { Html } from \"effect/ui/html\";\n", refused: true },
  { what: "`effect/ui/kit` import in src/dock, where no `effect/ui*` is allowed", rel: "packages/devtools-ui/src/dock/P.ts", text: "import { Tabs } from \"effect/ui/kit\";\n", refused: true },
  { what: "`effect/ui/internal` import in src/dock, where no `effect/ui*` is allowed", rel: "packages/devtools-ui/src/dock/P.ts", text: "import { host } from \"effect/ui/internal/host\";\n", refused: true },
  { what: "`react/jsx-runtime` import in src/dock, where only `react` and `react-dom/client` are allowed", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import { jsx } from \"react/jsx-runtime\";\n", refused: true },
  { what: "`import type` of `react-dom/client` in src/dock, the renderer's row", rel: "packages/devtools-ui/src/dock/P.tsx", text: "import type { Root } from \"react-dom/client\";\n", refused: false },
  { what: "`effect/Effect` import in src/dock, which is not under `effect/ui`", rel: "packages/devtools-ui/src/dock/P.ts", text: "import * as Effect from \"effect/Effect\";\n", refused: false },
  { what: "a non-literal `import(name)` in src/dock", rel: "packages/devtools-ui/src/dock/P.tsx", text: "const m = import(name);\n", refused: true },
  { what: "`react` import in src/support, which falls under the general src row", rel: "packages/devtools-ui/src/support/P.ts", text: "import { act } from \"react\";\n", refused: true },
  { what: "`react` import in a test of src/dock", rel: "packages/devtools-ui/test/dock/P.test.ts", text: "import { act } from \"react\";\n", refused: false },
  { what: "a non-literal `import(name)` in src", rel: "packages/devtools-ui/src/P.ts", text: "const m = import(name);\n", refused: true },
  { what: "a non-literal `import(name)` in src/react", rel: "packages/devtools-ui/src/react/P.tsx", text: "const m = import(name);\n", refused: true },
  { what: "a non-literal `import(name)` in src/effect-ui", rel: "packages/devtools-ui/src/effect-ui/P.ts", text: "const m = import(name);\n", refused: true },
  { what: "a non-literal `import(name)` in src/state", rel: "packages/devtools-ui/src/state/P.ts", text: "const m = import(name);\n", refused: true },
  { what: "a non-literal `import(name)` in a test", rel: "packages/devtools-ui/test/P.test.ts", text: "const m = import(name);\n", refused: true },
  { what: "`effect/ui/testing` import in a test outside `test/effect-ui/` and `test/host-kinds/`", rel: "packages/devtools-ui/test/P.test.ts", text: "import { TestQuery } from \"effect/ui/testing\";\n", refused: true },
  { what: "`effect/ui/html/testing` import in a test outside `test/effect-ui/` and `test/host-kinds/`", rel: "packages/devtools-ui/test/P.test.ts", text: "import { Ssr } from \"effect/ui/html/testing\";\n", refused: true },
  { what: "`effect/ui/testing` import in a test of src/state", rel: "packages/devtools-ui/test/state/P.test.ts", text: "import { TestQuery } from \"effect/ui/testing\";\n", refused: true },
  { what: "`effect/ui/testing` import in a test of src/lens", rel: "packages/devtools-ui/test/lens/P.test.ts", text: "import { TestQuery } from \"effect/ui/testing\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/state", rel: "packages/devtools-ui/test/state/P.test.ts", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/lens", rel: "packages/devtools-ui/test/lens/P.test.ts", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/dock", rel: "packages/devtools-ui/test/dock/P.test.tsx", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`@testing-library/dom` import in a test of src/react, where only the React testing library is named", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { screen } from \"@testing-library/dom\";\n", refused: true },
  { what: "`react-dom/server` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { renderToString } from \"react-dom/server\";\n", refused: true },
  { what: "`react/jsx-runtime` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { jsx } from \"react/jsx-runtime\";\n", refused: true },
  { what: "`@testing-library/react` import in a test", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { render } from \"@testing-library/react\";\n", refused: false },
  { what: "`effect/ui/html` import in a test outside the two directories that name it", rel: "packages/devtools-ui/test/P.test.ts", text: "import { Html } from \"effect/ui/html\";\n", refused: true },
  { what: "`react` import in a test of src/state", rel: "packages/devtools-ui/test/state/P.test.ts", text: "import { useState } from \"react\";\n", refused: true },
  { what: "`react` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { useState } from \"react\";\n", refused: false },
  { what: "`react-dom/client` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { createRoot } from \"react-dom/client\";\n", refused: false },
  { what: "`effect/ui` import in a test of src/react", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { Query } from \"effect/ui\";\n", refused: true },
  { what: "`effect/ui/testing` import in a test of src/react, which the row does not name", rel: "packages/devtools-ui/test/react/P.test.tsx", text: "import { TestQuery } from \"effect/ui/testing\";\n", refused: true },
  { what: "`effect/ui` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { Mount } from \"effect/ui\";\n", refused: false },
  { what: "`effect/ui/testing` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { Scene } from \"effect/ui/testing\";\n", refused: false },
  { what: "`effect/ui/html` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { BrowserHost } from \"effect/ui/html\";\n", refused: false },
  { what: "`effect/ui/html/testing` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { HtmlPlay } from \"effect/ui/html/testing\";\n", refused: false },
  { what: "`effect/ui/kit` import in a test of src/effect-ui, which the row does not name", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { Tabs } from \"effect/ui/kit\";\n", refused: true },
  { what: "`react` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { useRef } from \"react\";\n", refused: true },
  { what: "`@testing-library/react` import in a test of src/effect-ui", rel: "packages/devtools-ui/test/effect-ui/P.test.ts", text: "import { render } from \"@testing-library/react\";\n", refused: true },
  { what: "`react`, `react-dom/client` and `@testing-library/react` imports in the host-kinds test", rel: "packages/devtools-ui/test/host-kinds/P.test.tsx", text: "import { StrictMode } from \"react\";\nimport { createRoot } from \"react-dom/client\";\nimport { render } from \"@testing-library/react\";\n", refused: false },
  { what: "`effect/ui`, `effect/ui/testing`, `effect/ui/html` and `effect/ui/html/testing` imports in the host-kinds test", rel: "packages/devtools-ui/test/host-kinds/P.test.tsx", text: "import { Mount } from \"effect/ui\";\nimport { Scene } from \"effect/ui/testing\";\nimport { BrowserHost } from \"effect/ui/html\";\nimport { HtmlPlay } from \"effect/ui/html/testing\";\n", refused: false },
  { what: "`react-dom/server` import in the host-kinds test, which the union does not name", rel: "packages/devtools-ui/test/host-kinds/P.test.tsx", text: "import { renderToString } from \"react-dom/server\";\n", refused: true },
  { what: "`effect/ui/kit` import in the host-kinds test, which the union does not name", rel: "packages/devtools-ui/test/host-kinds/P.test.tsx", text: "import { Tabs } from \"effect/ui/kit\";\n", refused: true },
  { what: "the host-kinds union, `effect/ui` and `react-dom/client`, in a test of src/state", rel: "packages/devtools-ui/test/state/P.test.ts", text: "import { Mount } from \"effect/ui\";\nimport { createRoot } from \"react-dom/client\";\n", refused: true },
  { what: "`react-dom/client` import in a test of src/dock, where the source row allows it", rel: "packages/devtools-ui/test/dock/P.test.tsx", text: "import { createRoot } from \"react-dom/client\";\n", refused: false },
  { what: "`effect/ui` import in a test of src/dock", rel: "packages/devtools-ui/test/dock/P.test.tsx", text: "import { Mount } from \"effect/ui\";\n", refused: true },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "devtools-ui-imports-"));
  try {
    const real = [DEVTOOLS_UI_SRC, DEVTOOLS_UI_TEST]
      .flatMap((root) => listEffectUiFiles(join(ROOT, root)))
      .map((file) => relative(ROOT, file));
    if (!real.some((rel) => rel.startsWith(DEVTOOLS_UI_SRC))) {
      throw new Error(`the walk of ${DEVTOOLS_UI_SRC} found no file, so there is nothing to judge`);
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...devtoolsUiImportPlants,
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    const refusalsOf = (i) =>
      parsed[i].flatMap((reach) => {
        const reason = devtoolsUiImportRefusal(judged[i].rel, reach);
        return reason === undefined ? [] : [{ reach, reason }];
      });
    real.forEach((rel, i) => {
      for (const { reach, reason } of refusalsOf(i)) {
        failures += 1;
        console.error(`${rel}:${reach.line}  [devtools-ui-imports] ${reason} (BEH-QD-935, AGENTS.md section 13b).`);
      }
    });
    devtoolsUiImportPlants.forEach((plant, j) => {
      const refused = refusalsOf(real.length + j).length > 0;
      if (refused !== plant.refused) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [devtools-ui-imports-self-test] the syntax-tree reading ` +
            `${plant.refused ? "did not refuse" : "refused"} a planted ${plant.what}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/signature-leaf-scan.mjs  [devtools-ui-imports-scan] could not read the island's reaches ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-250 / INV-QD-506 — the import set of each directory of `@qadi/cli`. `src` is runtime-neutral:
// it reaches `effect/*` namespaces (no `effect/ui*`), the three Qadi roots it serves and its own files, so
// no Node built-in and no platform runtime can enter a module a test drives without a process. The bin is
// the one runtime file. Read from the syntax tree through the scan `effect-ui-imports` uses, so a line break,
// an alias or a string is not a way round it.
// ---------------------------------------------------------------------------
/**
 * The `node:*` reaches of the CLI's bin, by file and exact count (ADR-QD-250, AGENTS.md section 13c).
 *
 * The bin is the one runtime file of `@qadi/cli`, and its `node:*` reaches are counted so a second
 * runtime reach is a reviewed edit and not a drive-by import. Its one row is `packages/cli/bin/qadi.ts: 1`,
 * `createServer` from `node:http`, the dock's loopback listener, because every `NodeHttpServer` layer takes a
 * server factory. A file with no row may reach no `node:*` module
 * (`[cli-imports]`), a row's count is checked in both directions (`[cli-bin-budget]`), the
 * declaration each row's reach binds is checked to exist (`[cli-bin-budget-names]`), and AGENTS.md
 * section 13c's table is checked against it (`[cli-bin-budget-table]`). `src/` and `test/` are not
 * counted: `src` reaches no `node:*` module at all, and a test reaches them freely.
 *
 * @type {Readonly<Record<string, number>>}
 */
const CLI_BIN_BUDGET = { "packages/cli/bin/qadi.ts": 1 };

/**
 * The name each `CLI_BIN_BUDGET` file's reach binds, checked to appear in the file's code (the rename
 * guard `GUARDED_STORE_CALL_BUDGET_NAMES` gives its table). A budget row with no entry here fails too.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const CLI_BIN_BUDGET_NAMES = { "packages/cli/bin/qadi.ts": ["createServer"] };

const CLI_SRC = "packages/cli/src/";
const CLI_BIN = "packages/cli/bin/";
const CLI_TEST = "packages/cli/test/";
const CLI_ISLAND = "packages/cli/island/";
const CLI_ISLAND_CONFIG = `${CLI_ISLAND}vite.config.ts`;
/** The one file of `src/` the page reaches: the session header's name and the configuration body, which both sides read. */
const CLI_ISLAND_CONTRACT = `${CLI_SRC}IslandContract.ts`;
const CLI_MANIFEST = "packages/cli/package.json";
/** The Qadi packages the CLI's `src` and tests reach, each by its root and no path under it. */
const CLI_QADI_ROOTS = new Set(["@qadi/core", "@qadi/http", "@qadi/devtools"]);
/**
 * The one Qadi subpath a CLI test reaches: the fixture upstream serves a real `devtoolsServer` (`test/support/FixtureUpstream.ts`),
 * which only `@qadi/devtools/server` exports. `src/` stays on the roots, so the CLI itself never links the server preset.
 */
const CLI_TEST_QADI_SUBPATHS = new Set(["@qadi/devtools/server"]);
/** Whether a specifier is a namespace of `effect/` that is not `effect/ui` or a path under it. */
const cliEffectNamespace = (specifier) => specifier.startsWith("effect/") && !underEffectUi(specifier);
/** Whether a specifier is a `@effect/platform-node` subpath: the root barrel loads every runtime, so it is no subpath. */
const cliPlatformSubpath = (specifier) => /^@effect\/platform-node\/[A-Za-z][A-Za-z0-9/._-]*$/.test(specifier);
/** The page's own Qadi reaches: each package by its root, and `@qadi/devtools-ui`'s root with no subpath, the development-only ones included. */
const CLI_ISLAND_QADI_ROOTS = new Set(["@qadi/core", "@qadi/devtools", "@qadi/devtools-ui"]);
/** Whether a relative `.ts` specifier written in the file at `rel` lands under one of `within` (or is exactly `manifest`). */
const cliRelativeWithin = (rel, specifier, within, manifest) => {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return false;
  const landed = posix.join(posix.dirname(rel), specifier);
  if (manifest === true && landed === CLI_MANIFEST) return true;
  return specifier.endsWith(".ts") && within.some((dir) => landed.startsWith(dir));
};
/**
 * One row per directory of the package: the path prefix it governs, what it may reach, and whether a
 * specifier stands there. A row allows only what it names, so a runtime, a framework or a Node built-in
 * is refused by default. `bin/` also allows a `node:*` reach in a file `CLI_BIN_BUDGET` counts (the
 * budget check holds the count).
 */
const CLI_ROWS = [
  {
    prefix: CLI_SRC,
    description:
      "effect/* namespaces outside effect/ui*, @qadi/core, @qadi/http, @qadi/devtools and relative .ts paths inside src/",
    allows: (rel, specifier) =>
      cliEffectNamespace(specifier) || CLI_QADI_ROOTS.has(specifier) || cliRelativeWithin(rel, specifier, [CLI_SRC]),
  },
  {
    prefix: CLI_BIN,
    description:
      "@effect/platform-node subpaths, effect/* namespaces outside effect/ui*, relative paths into src/, and a node:* reach only where CLI_BIN_BUDGET counts it",
    allows: (rel, specifier, budget) =>
      cliPlatformSubpath(specifier) ||
      cliEffectNamespace(specifier) ||
      cliRelativeWithin(rel, specifier, [CLI_SRC]) ||
      (specifier.startsWith("node:") && (budget[rel] ?? 0) > 0),
  },
  {
    prefix: CLI_ISLAND,
    description:
      "effect/* namespaces outside effect/ui*, @qadi/core, @qadi/devtools and @qadi/devtools-ui by their roots, relative .ts paths inside island/ and src/IslandContract.ts alone of src/, and vite in vite.config.ts alone",
    allows: (rel, specifier) =>
      cliEffectNamespace(specifier) ||
      CLI_ISLAND_QADI_ROOTS.has(specifier) ||
      cliRelativeWithin(rel, specifier, [CLI_ISLAND]) ||
      (specifier.endsWith(".ts") && posix.join(posix.dirname(rel), specifier) === CLI_ISLAND_CONTRACT) ||
      (rel === CLI_ISLAND_CONFIG && specifier === "vite"),
  },
  {
    prefix: CLI_TEST,
    description:
      "@effect/vitest, vitest, fast-check, tstyche (in a .tst.ts file only), node:*, @effect/platform-node subpaths, effect/* namespaces outside effect/ui*, @qadi/core, @qadi/http, @qadi/devtools, @qadi/devtools/server and relative .ts paths inside the package",
    allows: (rel, specifier) =>
      specifier === "@effect/vitest" ||
      specifier === "vitest" ||
      specifier === "fast-check" ||
      (specifier === "tstyche" && rel.endsWith(".tst.ts")) ||
      specifier.startsWith("node:") ||
      cliPlatformSubpath(specifier) ||
      cliEffectNamespace(specifier) ||
      CLI_QADI_ROOTS.has(specifier) ||
      CLI_TEST_QADI_SUBPATHS.has(specifier) ||
      cliRelativeWithin(rel, specifier, [CLI_SRC, CLI_BIN, CLI_ISLAND, CLI_TEST], true),
  },
];
/** Why this reach is refused in the file at `rel`, or `undefined` when it may stand. */
const cliImportRefusal = (rel, reach, budget = CLI_BIN_BUDGET) => {
  const row = CLI_ROWS.find((one) => rel.startsWith(one.prefix));
  if (row === undefined) return undefined;
  if (reach.specifier === null) return `${reach.form} with a non-literal module specifier`;
  return row.allows(rel, reach.specifier, budget)
    ? undefined
    : `${describeSignatureLeafReach(reach)}: this directory reaches ${row.description}`;
};
/**
 * The rows of `budget` whose count disagrees with the `node:*` reaches counted per file, as
 * `[rel, budgeted, found]`: a count above and a count below both, and a row whose file has none.
 * A file with reaches and no row is `cli-imports`' to refuse, with its line.
 */
const cliBinBudgetMismatches = (budget, counts) =>
  Object.entries(budget).flatMap(([rel, budgeted]) => {
    const found = counts.get(rel) ?? 0;
    return found === budgeted ? [] : [[rel, budgeted, found]];
  });
const cliBinBudgetPlants = [
  { what: "a count that matches", budget: { "b.ts": 1 }, counts: new Map([["b.ts", 1]]), mismatches: 0 },
  { what: "a count above its row", budget: { "b.ts": 1 }, counts: new Map([["b.ts", 2]]), mismatches: 1 },
  { what: "a count below its row", budget: { "b.ts": 2 }, counts: new Map([["b.ts", 1]]), mismatches: 1 },
  { what: "a row whose file has no reach", budget: { "b.ts": 1 }, counts: new Map(), mismatches: 1 },
  { what: "a reach in a file with no row, which `cli-imports` refuses instead", budget: {}, counts: new Map([["b.ts", 1]]), mismatches: 0 },
];
const CLI_PLANT_SRC = `${CLI_SRC}P.ts`;
const CLI_PLANT_BIN = `${CLI_BIN}P.ts`;
const CLI_PLANT_TEST = `${CLI_TEST}P.test.ts`;
const CLI_PLANT_TYPE_TEST = `${CLI_TEST}P.tst.ts`;
const CLI_PLANT_ISLAND = `${CLI_ISLAND}P.ts`;
/** A budget that counts the planted bin file, so a plant can show a counted `node:*` reach standing. */
const CLI_PLANT_BIN_BUDGET = { [CLI_PLANT_BIN]: 1 };
// A plant is one file the reading must answer refused or not; `budget` replaces `CLI_BIN_BUDGET` for it.
const cliImportPlants = [
  { what: "`node:fs` import in src", rel: CLI_PLANT_SRC, text: 'import * as Fs from "node:fs";\n', refused: true },
  { what: "`import type` of `node:fs` in src", rel: CLI_PLANT_SRC, text: 'import type { Stats } from "node:fs";\n', refused: true },
  { what: "`export … from` of `node:path` in src", rel: CLI_PLANT_SRC, text: 'export { join } from "node:path";\n', refused: true },
  { what: "`import(\"node:fs\")` in src", rel: CLI_PLANT_SRC, text: 'const m = import("node:fs");\n', refused: true },
  { what: "`require(\"node:fs\")` in src", rel: CLI_PLANT_SRC, text: 'const m = require("node:fs");\n', refused: true },
  { what: "`import(\"node:fs\")` type in src", rel: CLI_PLANT_SRC, text: 'type S = import("node:fs").Stats;\n', refused: true },
  { what: "`/// <reference types>` of `node` in src", rel: CLI_PLANT_SRC, text: '/// <reference types="node" />\nexport const none = 1;\n', refused: true },
  { what: "a bare `fs` import in src", rel: CLI_PLANT_SRC, text: 'import * as Fs from "fs";\n', refused: true },
  { what: "`@effect/platform-node` subpath import in src", rel: CLI_PLANT_SRC, text: 'import * as NodeRuntime from "@effect/platform-node/NodeRuntime";\n', refused: true },
  { what: "`effect/ui` import in src", rel: CLI_PLANT_SRC, text: 'import { Query } from "effect/ui";\n', refused: true },
  { what: "`effect/ui/html` import in src", rel: CLI_PLANT_SRC, text: 'import * as Html from "effect/ui/html";\n', refused: true },
  { what: "`react` import in src", rel: CLI_PLANT_SRC, text: 'import { useState } from "react";\n', refused: true },
  { what: "`@qadi/react` import in src", rel: CLI_PLANT_SRC, text: 'import { QadiProvider } from "@qadi/react";\n', refused: true },
  { what: "`@qadi/devtools-ui` import in src, a different package from `@qadi/devtools`", rel: CLI_PLANT_SRC, text: 'import { mountDevtools } from "@qadi/devtools-ui";\n', refused: true },
  { what: "`@qadi/devtools/server` import in src, where only the root stands", rel: CLI_PLANT_SRC, text: 'import { devtoolsServer } from "@qadi/devtools/server";\n', refused: true },
  { what: "`@qadi/audit` import in src", rel: CLI_PLANT_SRC, text: 'import { Retention } from "@qadi/audit";\n', refused: true },
  { what: "a relative import out of src, into the bin", rel: CLI_PLANT_SRC, text: 'import { run } from "../bin/qadi.ts";\n', refused: true },
  { what: "a relative `.js` import in src", rel: CLI_PLANT_SRC, text: 'import { run } from "./Flags.js";\n', refused: true },
  { what: "a non-literal `import(name)` in src", rel: CLI_PLANT_SRC, text: "const m = import(name);\n", refused: true },
  { what: "`effect/Effect`, `effect/cli/Command`, the three Qadi roots and a relative `.ts` import in src", rel: CLI_PLANT_SRC, text: 'import * as Effect from "effect/Effect";\nimport * as Command from "effect/cli/Command";\nimport { guard } from "@qadi/core";\nimport { guardApi } from "@qadi/http";\nimport { simulate } from "@qadi/devtools";\nimport { qadiCommand } from "./Program.ts";\n', refused: false },
  { what: "a comment and a string that name `node:fs` and `react` in src", rel: CLI_PLANT_SRC, text: '// import * as Fs from "node:fs";\nexport const word = "react";\n', refused: false },
  { what: "`@effect/platform-node` root barrel import in bin", rel: CLI_PLANT_BIN, text: 'import * as NodeContext from "@effect/platform-node";\n', refused: true },
  { what: "`@effect/platform-node` subpath imports in bin", rel: CLI_PLANT_BIN, text: 'import * as NodeRuntime from "@effect/platform-node/NodeRuntime";\nimport * as NodeServices from "@effect/platform-node/NodeServices";\n', refused: false },
  { what: "an unbudgeted `node:http` import in bin", rel: CLI_PLANT_BIN, text: 'import { createServer } from "node:http";\n', refused: true },
  { what: "an unbudgeted `export … from` of `node:http` in bin", rel: CLI_PLANT_BIN, text: 'export { createServer } from "node:http";\n', refused: true },
  { what: "an unbudgeted `import(\"node:http\")` in bin", rel: CLI_PLANT_BIN, text: 'const m = import("node:http");\n', refused: true },
  { what: "a budgeted `node:http` import in bin", rel: CLI_PLANT_BIN, text: 'import { createServer } from "node:http";\n', refused: false, budget: CLI_PLANT_BIN_BUDGET },
  { what: "a budgeted `node:http` import in another bin file", rel: `${CLI_BIN}Q.ts`, text: 'import { createServer } from "node:http";\n', refused: true, budget: CLI_PLANT_BIN_BUDGET },
  { what: "a bare `http` import in bin, even where a `node:*` reach is budgeted", rel: CLI_PLANT_BIN, text: 'import { createServer } from "http";\n', refused: true, budget: CLI_PLANT_BIN_BUDGET },
  { what: "`effect/ui` import in bin", rel: CLI_PLANT_BIN, text: 'import { Query } from "effect/ui";\n', refused: true },
  { what: "`react` import in bin", rel: CLI_PLANT_BIN, text: 'import { useState } from "react";\n', refused: true },
  { what: "`@qadi/core` import in bin, which the runtime file has no use for", rel: CLI_PLANT_BIN, text: 'import { guard } from "@qadi/core";\n', refused: true },
  { what: "a relative import of a bin sibling", rel: CLI_PLANT_BIN, text: 'import { other } from "./Other.ts";\n', refused: true },
  { what: "`effect/*` and relative imports into src in bin", rel: CLI_PLANT_BIN, text: 'import * as Command from "effect/cli/Command";\nimport { qadiCommand } from "../src/Program.ts";\n', refused: false },
  { what: "a `../package.json` import in bin, which nothing needs since the manifest is read as a file", rel: CLI_PLANT_BIN, text: 'import manifest from "../package.json" with { type: "json" };\n', refused: true },
  { what: "a non-literal `import(name)` in bin", rel: CLI_PLANT_BIN, text: "const m = import(name);\n", refused: true },
  { what: "`react` import in island", rel: CLI_PLANT_ISLAND, text: 'import { createRoot } from "react";\n', refused: true },
  { what: "`react-dom/client` import in island", rel: CLI_PLANT_ISLAND, text: 'import { createRoot } from "react-dom/client";\n', refused: true },
  { what: "`@qadi/devtools-ui/react` import in island, the wrapper subpath a Vue or plain page has no use for", rel: CLI_PLANT_ISLAND, text: 'import { QadiDevtools } from "@qadi/devtools-ui/react";\n', refused: true },
  { what: "`@qadi/devtools-ui/effect-ui` import in island", rel: CLI_PLANT_ISLAND, text: 'import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";\n', refused: true },
  { what: "`@qadi/devtools/server` import in island, the server preset a page cannot run", rel: CLI_PLANT_ISLAND, text: 'import { devtoolsServer } from "@qadi/devtools/server";\n', refused: true },
  { what: "`@qadi/http` import in island", rel: CLI_PLANT_ISLAND, text: 'import { devtoolsPath } from "@qadi/http";\n', refused: true },
  { what: "`node:fs` import in island", rel: CLI_PLANT_ISLAND, text: 'import * as Fs from "node:fs";\n', refused: true },
  { what: "`import(\"node:url\")` in island", rel: CLI_PLANT_ISLAND, text: 'const m = import("node:url");\n', refused: true },
  { what: "`effect/ui` import in island", rel: CLI_PLANT_ISLAND, text: 'import { Query } from "effect/ui";\n', refused: true },
  { what: "`@effect/platform-node` subpath import in island", rel: CLI_PLANT_ISLAND, text: 'import * as NodeRuntime from "@effect/platform-node/NodeRuntime";\n', refused: true },
  { what: "a relative import out of island, into src beyond the one contract file", rel: CLI_PLANT_ISLAND, text: 'import { qadiCommand } from "../src/Program.ts";\n', refused: true },
  { what: "a relative import of `src/Secret`-like sibling of the contract, which is no contract", rel: CLI_PLANT_ISLAND, text: 'import { mintSecret } from "../src/devtools/Secret.ts";\n', refused: true },
  { what: "a relative `.js` import of the contract file in island", rel: CLI_PLANT_ISLAND, text: 'import { SESSION_HEADER } from "../src/IslandContract.js";\n', refused: true },
  { what: "the contract file's own import in island", rel: CLI_PLANT_ISLAND, text: 'import { SESSION_HEADER } from "../src/IslandContract.ts";\n', refused: false },
  { what: "the contract file imported by a test of the page", rel: CLI_PLANT_TEST, text: 'import { SESSION_HEADER } from "../src/IslandContract.ts";\n', refused: false },
  { what: "`vite` import in an island module other than vite.config.ts", rel: CLI_PLANT_ISLAND, text: 'import { defineConfig } from "vite";\n', refused: true },
  { what: "a non-literal `import(name)` in island", rel: CLI_PLANT_ISLAND, text: "const m = import(name);\n", refused: true },
  { what: "`effect/*`, `@qadi/core`, `@qadi/devtools`, the `@qadi/devtools-ui` root and a relative `.ts` import in island", rel: CLI_PLANT_ISLAND, text: 'import * as Effect from "effect/Effect";\nimport * as FetchHttpClient from "effect/http/FetchHttpClient";\nimport { untrustedDecoder } from "@qadi/core";\nimport { cliText } from "@qadi/devtools";\nimport { mountDevtools } from "@qadi/devtools-ui";\nimport { readSession } from "./Session.ts";\n', refused: false },
  { what: "`vite` import in island/vite.config.ts", rel: CLI_ISLAND_CONFIG, text: 'import { defineConfig } from "vite";\n', refused: false },
  { what: "`react` import in island/vite.config.ts, where only `vite` stands", rel: CLI_ISLAND_CONFIG, text: 'import react from "react";\n', refused: true },
  { what: "`fast-check` import in a test, the sentinel arbitraries' generator", rel: CLI_PLANT_TEST, text: 'import * as FastCheck from "fast-check";\n', refused: false },
  { what: "`fast-check` import in src, where only a test generates", rel: CLI_PLANT_SRC, text: 'import * as FastCheck from "fast-check";\n', refused: true },
  { what: "`tstyche` import in a type test, where a type pin is written", rel: CLI_PLANT_TYPE_TEST, text: 'import { expect, test } from "tstyche";\n', refused: false },
  { what: "`tstyche` import in a runtime test, which pins no type", rel: CLI_PLANT_TEST, text: 'import { expect, test } from "tstyche";\n', refused: true },
  { what: "`react` import in a test", rel: CLI_PLANT_TEST, text: 'import { useState } from "react";\n', refused: true },
  { what: "`@testing-library/react` import in a test", rel: CLI_PLANT_TEST, text: 'import { render } from "@testing-library/react";\n', refused: true },
  { what: "`effect/ui/testing` import in a test", rel: CLI_PLANT_TEST, text: 'import { TestQuery } from "effect/ui/testing";\n', refused: true },
  { what: "`@effect/platform-node` root barrel import in a test", rel: CLI_PLANT_TEST, text: 'import * as NodeContext from "@effect/platform-node";\n', refused: true },
  { what: "`@qadi/devtools-ui` import in a test", rel: CLI_PLANT_TEST, text: 'import { mountDevtools } from "@qadi/devtools-ui";\n', refused: true },
  { what: "`@qadi/devtools/server` import in a test, the fixture upstream's one subpath", rel: CLI_PLANT_TEST, text: 'import { devtoolsServer } from "@qadi/devtools/server";\n', refused: false },
  { what: "`@qadi/devtools/server/DevtoolsServer` deep import in a test, where only the one subpath stands", rel: CLI_PLANT_TEST, text: 'import { devtoolsServer } from "@qadi/devtools/server/DevtoolsServer";\n', refused: true },
  { what: "`@qadi/devtools/react` import in a test, a subpath the CLI has no use for", rel: CLI_PLANT_TEST, text: 'import { useDevtoolsFeed } from "@qadi/devtools/react";\n', refused: true },
  { what: "a non-literal `import(name)` in a test", rel: CLI_PLANT_TEST, text: "const m = import(name);\n", refused: true },
  { what: "`@effect/vitest`, `node:child_process`, platform-node subpath, `effect/*` and relative imports in a test", rel: CLI_PLANT_TEST, text: 'import { it } from "@effect/vitest";\nimport { spawnSync } from "node:child_process";\nimport * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";\nimport * as Effect from "effect/Effect";\nimport { qadiCommand } from "../src/Program.ts";\nimport { belowNodeFloor } from "./NodeFloor.ts";\n', refused: false },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "cli-imports-"));
  try {
    const real = [CLI_SRC, CLI_BIN, CLI_ISLAND, CLI_TEST]
      .flatMap((root) => listEffectUiFiles(join(ROOT, root)))
      .map((file) => relative(ROOT, file));
    if (!real.some((rel) => rel.startsWith(CLI_SRC))) {
      throw new Error(`the walk of ${CLI_SRC} found no file, so there is nothing to judge`);
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...cliImportPlants,
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    const refusalsOf = (i) =>
      parsed[i].flatMap((reach) => {
        const reason = cliImportRefusal(judged[i].rel, reach, judged[i].budget);
        return reason === undefined ? [] : [{ reach, reason }];
      });
    real.forEach((rel, i) => {
      for (const { reach, reason } of refusalsOf(i)) {
        failures += 1;
        console.error(`${rel}:${reach.line}  [cli-imports] ${reason} (BEH-QD-1043, AGENTS.md section 13c).`);
      }
    });
    cliImportPlants.forEach((plant, j) => {
      const refused = refusalsOf(real.length + j).length > 0;
      if (refused !== plant.refused) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [cli-imports-self-test] the syntax-tree reading ` +
            `${plant.refused ? "did not refuse" : "refused"} a planted ${plant.what}.`,
        );
      }
    });
    // The bin's `node:*` reaches against `CLI_BIN_BUDGET`, counted from the same reaches, in both directions.
    const nodeReaches = new Map(
      real.flatMap((rel, i) =>
        rel.startsWith(CLI_BIN)
          ? [[rel, parsed[i].filter((reach) => reach.specifier?.startsWith("node:") === true).length]]
          : [],
      ),
    );
    for (const rel of Object.keys(CLI_BIN_BUDGET)) {
      if (nodeReaches.has(rel)) continue;
      failures += 1;
      console.error(`${rel}  [cli-bin-budget] is in CLI_BIN_BUDGET but is no file of ${CLI_BIN}.`);
    }
    for (const [rel, budgeted, found] of cliBinBudgetMismatches(CLI_BIN_BUDGET, nodeReaches)) {
      if (!nodeReaches.has(rel)) continue;
      failures += 1;
      console.error(
        `${rel}  [cli-bin-budget] reaches ${found} node:* module(s) where CLI_BIN_BUDGET allows ${budgeted}.\n` +
          `    The bin is the one runtime file; update CLI_BIN_BUDGET and AGENTS.md section 13c's table together (ADR-QD-250).`,
      );
    }
    for (const plant of cliBinBudgetPlants) {
      const found = cliBinBudgetMismatches(plant.budget, plant.counts).length;
      if (found !== plant.mismatches) {
        failures += 1;
        console.error(
          `${JSON.stringify([...plant.counts])}  [cli-imports-self-test] the bin budget check found ${found} ` +
            `mismatch(es) in a planted ${plant.what}, expected ${plant.mismatches}.`,
        );
      }
    }
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/signature-leaf-scan.mjs  [cli-imports-scan] could not read the CLI's reaches ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// The declaration each `CLI_BIN_BUDGET` file's reach binds must appear in the file's code, so a rename cannot leave
// the budget describing nothing; a budget row with no names entry escapes that guard and fails too.
for (const rel of Object.keys(CLI_BIN_BUDGET)) {
  if (rel in CLI_BIN_BUDGET_NAMES) continue;
  failures += 1;
  console.error(`${rel}  [cli-bin-budget-names] is in CLI_BIN_BUDGET with no entry in CLI_BIN_BUDGET_NAMES.`);
}
for (const [rel, names] of Object.entries(CLI_BIN_BUDGET_NAMES)) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) {
    failures += 1;
    console.error(
      `${rel}  [cli-bin-budget-names] ${rel} is named by CLI_BIN_BUDGET_NAMES but does not exist: ` +
        `it was renamed or removed without the budget following.`,
    );
    continue;
  }
  const code = blankCode(readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
  for (const name of names) {
    if (new RegExp(`\\b${name}\\b`).test(code)) continue;
    failures += 1;
    console.error(
      `${rel}  [cli-bin-budget-names] CLI_BIN_BUDGET_NAMES names \`${name}\`, but it appears nowhere in ` +
        `this file's code: it was renamed without the budget's names following.`,
    );
  }
}

// AGENTS.md section 13c's table is the budget stated for readers: its file column must be exactly the budget's keys,
// with the same counts. The table may be empty, and its header may not be missing.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Bin runtime reach\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [cli-bin-budget-table] the section 13c `| Bin runtime reach | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in CLI_BIN_BUDGET && CLI_BIN_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [cli-bin-budget-table] section 13c lists ${rel} (${count}), which CLI_BIN_BUDGET does not match.`);
  }
  for (const rel of Object.keys(CLI_BIN_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [cli-bin-budget-table] ${rel} is in CLI_BIN_BUDGET with no row in section 13c's table.`);
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-248 / INV-QD-501 / T-126-14 — a live sandbox module is reached only through `#sandbox`. Each of
// `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` resolves `#sandbox` by its package `imports`
// map to the live module under `development` and to an off module elsewhere, so any other way of naming a
// module called `Sandbox…Live` puts the development-only sandbox into a production bundle. Every reach of
// `packages/{devtools-ui,react,effect-ui}/{src,test}` is read from the syntax tree through the scan
// `effect-ui-imports` uses: an import, `export … from`, `import()`, `require()`, an `import("…")` type, whatever the
// line break and the extension. A specifier whose last segment, without `.ts`, `.tsx`, `.js` or the like, is
// `Sandbox` then any letters or digits then `Live` is refused, and so is a reach whose specifier is not a string
// literal, in any form. The one allowance: a test of a package may name a live module of its own `src/`
// by a relative path, to unit-test it. `#sandbox` names no such module and stands everywhere.
// ---------------------------------------------------------------------------
const SANDBOX_DEV_ONLY_ROOTS = ["devtools-ui", "react", "effect-ui"].flatMap((pkg) => [
  `packages/${pkg}/src/`,
  `packages/${pkg}/test/`,
]);
/**
 * Whether the last segment of a specifier, extension dropped, names a live sandbox module or the live joins (`JoinsLive`).
 *
 * The joins' live module is reached only through `#joins` as the sandbox's is through `#sandbox`, so one rule holds both
 * (ADR-QD-249, INV-QD-516).
 */
const namesLiveSandboxModule = (specifier) =>
  /^(?:Sandbox[A-Za-z0-9]*|Joins[A-Za-z0-9]*)Live$/.test((specifier.split("/").at(-1) ?? "").replace(/\.[cm]?[jt]sx?$/, ""));
/** Why this reach is refused in the file at `rel`, or `undefined` when it may stand. */
const sandboxDevOnlyRefusal = (rel, reach) => {
  if (reach.specifier === null) return `${reach.form} with a non-literal module specifier, which could name a live sandbox module`;
  if (!namesLiveSandboxModule(reach.specifier)) return undefined;
  const own = /^(packages\/[^/]+\/)test\//.exec(rel);
  if (own !== null && reach.specifier.startsWith(".")) {
    const target = posix.normalize(posix.join(posix.dirname(rel), reach.specifier));
    if (target.startsWith(`${own[1]}src/`)) return undefined;
  }
  return `${describeSignatureLeafReach(reach)}: a live sandbox module is reached only through \`#sandbox\`, and the live joins only through \`#joins\``;
};
const SANDBOX_PLANT_SRC = "packages/devtools-ui/src/sandbox/Sandbox.ts";
const sandboxDevOnlyPlants = [
  { what: "relative `.ts` import of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'import { sandboxController } from "./SandboxLive.ts";\n', refused: true },
  { what: "relative `.js` import of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'import { sandboxController } from "./SandboxLive.js";\n', refused: true },
  { what: "extensionless import of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'import { sandboxController } from "./SandboxLive";\n', refused: true },
  { what: "type-only import of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'import type { sandboxController } from "./SandboxLive.ts";\n', refused: true },
  { what: "dynamic `import()` of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'const live = await import("./SandboxLive.ts");\n', refused: true },
  { what: "dynamic `import()` of `SandboxLive` with the specifier on the next line", rel: SANDBOX_PLANT_SRC, text: 'const live = await import(\n  "./SandboxLive.ts",\n);\n', refused: true },
  { what: "`export * from` of `SandboxLive` in src", rel: SANDBOX_PLANT_SRC, text: 'export * from "./SandboxLive.ts";\n', refused: true },
  { what: "named `export … from` of `SandboxLive` in src", rel: SANDBOX_PLANT_SRC, text: 'export { sandboxController } from "./SandboxLive.ts";\n', refused: true },
  { what: "`import(…)` type of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'type Live = import("./SandboxLive.ts").X;\n', refused: true },
  { what: "`require` of `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'const live = require("./SandboxLive.js");\n', refused: true },
  { what: "import of `SandboxSeamLive` in react src", rel: "packages/react/src/P.tsx", text: 'import { slot } from "./SandboxSeamLive.ts";\n', refused: true },
  { what: "import of `SandboxSeamLive` in effect-ui src", rel: "packages/effect-ui/src/P.ts", text: 'import { slot } from "./SandboxSeamLive.ts";\n', refused: true },
  { what: "package import of the packed `SandboxLive.js` in react src", rel: "packages/react/src/P.tsx", text: 'import { sandboxController } from "@qadi/devtools-ui/lib/sandbox/SandboxLive.js";\n', refused: true },
  { what: "non-literal `import(name)` in react src", rel: "packages/react/src/P.tsx", text: "const m = import(name);\n", refused: true },
  { what: "import of `SandboxLive` in a test of another package", rel: "packages/react/test/P.test.tsx", text: 'import { sandboxController } from "../../devtools-ui/src/sandbox/SandboxLive.ts";\n', refused: true },
  { what: "import of `SandboxLive` by a test, from the test directory and not its own `src`", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: 'import { sandboxController } from "./SandboxLive.ts";\n', refused: true },
  { what: "package import of `SandboxLive.js` in a test of its own package", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: 'import { sandboxController } from "@qadi/devtools-ui/lib/sandbox/SandboxLive.js";\n', refused: true },
  { what: "relative `.ts` import of `JoinsLive`", rel: "packages/devtools-ui/src/joins/Joins.ts", text: 'import { joins } from "./JoinsLive.ts";\n', refused: true },
  { what: "dynamic `import()` of `JoinsLive`", rel: "packages/devtools-ui/src/Mount.ts", text: 'const live = await import("./joins/JoinsLive.ts");\n', refused: true },
  { what: "package import of the packed `JoinsLive.js` in effect-ui src", rel: "packages/effect-ui/src/P.ts", text: 'import { joins } from "@qadi/devtools-ui/lib/joins/JoinsLive.js";\n', refused: true },
  { what: "import of `JoinsLive` in a test of another package", rel: "packages/react/test/P.test.tsx", text: 'import { joins } from "../../devtools-ui/src/joins/JoinsLive.ts";\n', refused: true },
  { what: "`#joins` import in src", rel: "packages/devtools-ui/src/joins/Joins.ts", text: 'import { joins } from "#joins";\n', refused: false },
  { what: "import of `JoinsLive` by a test of its own package", rel: "packages/devtools-ui/test/joins/P.test.ts", text: 'import { joins } from "../../src/joins/JoinsLive.ts";\n', refused: false },
  { what: "import of `JoinsOff`", rel: "packages/devtools-ui/src/joins/Joins.ts", text: 'import { joins } from "./JoinsOff.ts";\n', refused: false },
  { what: "import of a module whose name only begins with `JoinsLive`", rel: "packages/devtools-ui/src/joins/Joins.ts", text: 'import { x } from "./JoinsLiveness.ts";\n', refused: false },
  { what: "`#sandbox` import in src", rel: SANDBOX_PLANT_SRC, text: 'import { sandboxController } from "#sandbox";\n', refused: false },
  { what: "`#sandbox` import in a test", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: 'import { sandboxController } from "#sandbox";\n', refused: false },
  { what: "import of `SandboxLive` by a test of its own package", rel: "packages/devtools-ui/test/sandbox/P.test.ts", text: 'import { sandboxController } from "../../src/sandbox/SandboxLive.ts";\n', refused: false },
  { what: "import of `SandboxSeamLive` by a test of its own package", rel: "packages/react/test/P.test.tsx", text: 'import { slot } from "../src/SandboxSeamLive.ts";\n', refused: false },
  { what: "import of `SandboxOff`", rel: SANDBOX_PLANT_SRC, text: 'import { sandboxController } from "./SandboxOff.ts";\n', refused: false },
  { what: "import of `SandboxService`", rel: SANDBOX_PLANT_SRC, text: 'import type { SandboxController } from "./SandboxService.ts";\n', refused: false },
  { what: "import of a module whose name only begins with `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: 'import { x } from "./SandboxLiveness.ts";\n', refused: false },
  { what: "import of a module whose name only ends with `Live`", rel: SANDBOX_PLANT_SRC, text: 'import { x } from "./TimeTravelLive.ts";\n', refused: false },
  { what: "a comment and a string that name `SandboxLive`", rel: SANDBOX_PLANT_SRC, text: '// import { x } from "./SandboxLive.ts";\nexport const word = "./SandboxLive.ts";\n', refused: false },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "sandbox-dev-only-"));
  try {
    const real = SANDBOX_DEV_ONLY_ROOTS.flatMap((root) => listEffectUiFiles(join(ROOT, root))).map((file) => relative(ROOT, file));
    if (!real.some((rel) => rel.startsWith("packages/devtools-ui/src/"))) {
      throw new Error("the walk of packages/devtools-ui/src/ found no file, so there is nothing to judge");
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...sandboxDevOnlyPlants,
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    const refusalsOf = (i) =>
      parsed[i].flatMap((reach) => {
        const reason = sandboxDevOnlyRefusal(judged[i].rel, reach);
        return reason === undefined ? [] : [{ reach, reason }];
      });
    real.forEach((rel, i) => {
      for (const { reach, reason } of refusalsOf(i)) {
        failures += 1;
        console.error(`${rel}:${reach.line}  [sandbox-dev-only] ${reason} (ADR-QD-248, INV-QD-501, AGENTS.md section 13b).`);
      }
    });
    sandboxDevOnlyPlants.forEach((plant, j) => {
      const refused = refusalsOf(real.length + j).length > 0;
      if (refused !== plant.refused) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [sandbox-dev-only-self-test] the syntax-tree reading ` +
            `${plant.refused ? "did not refuse" : "refused"} a planted ${plant.what}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/signature-leaf-scan.mjs  [sandbox-dev-only-scan] could not read the sandbox reaches ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-242 / INV-QD-478 — what the island's renderer may not name. `runSync` runs an effect
// without letting a fiber interrupt it, and the eight HTML sinks turn a string into markup; either one
// in `packages/devtools-ui/src/dock/` is refused, read from the syntax tree
// (`scripts/lib/renderer-sink-scan.mjs`) so a comment or an unrelated string names nothing.
// ---------------------------------------------------------------------------
const RENDERER_SINK_SCAN = join(ROOT, "scripts", "lib", "renderer-sink-scan.mjs");
const RENDERER_SINK_PREFIX = `${DEVTOOLS_UI_SRC}dock/`;
const RENDERER_SINK_PLANT = `${RENDERER_SINK_PREFIX}P.tsx`;
const rendererSinkPlants = [
  { what: "`Effect.runSync` call", text: "const x = Effect.runSync(program);\n", token: "runSync" },
  { what: "`runSync` import binding", text: 'import { runSync } from "effect/Effect";\n', token: "runSync" },
  { what: "`innerHTML` assignment", text: 'el.innerHTML = "<b>x</b>";\n', token: "innerHTML" },
  { what: "`outerHTML` read", text: "const h = el.outerHTML;\n", token: "outerHTML" },
  { what: "`insertAdjacentHTML` call", text: 'el.insertAdjacentHTML("beforeend", s);\n', token: "insertAdjacentHTML" },
  { what: "`dangerouslySetInnerHTML` JSX attribute", text: "export const v = <div dangerouslySetInnerHTML={{ __html: s }} />;\n", token: "dangerouslySetInnerHTML" },
  { what: "`dangerouslySetInnerHTML` object key", text: "export const p = { dangerouslySetInnerHTML: { __html: s } };\n", token: "dangerouslySetInnerHTML" },
  { what: '`el["innerHTML"]` element access', text: 'el["innerHTML"] = s;\n', token: "innerHTML" },
  { what: "`runSyncExit` call", text: "const x = Effect.runSyncExit(program);\n", token: "runSyncExit" },
  { what: "`runSyncWith` call", text: "const x = Effect.runSyncWith(refs)(program);\n", token: "runSyncWith" },
  { what: "`setHTMLUnsafe` call", text: "el.setHTMLUnsafe(s);\n", token: "setHTMLUnsafe" },
  { what: "`parseHTMLUnsafe` call", text: "const d = Document.parseHTMLUnsafe(s);\n", token: "parseHTMLUnsafe" },
  { what: "`srcdoc` assignment", text: "frame.srcdoc = s;\n", token: "srcdoc" },
  { what: "`createContextualFragment` call", text: "const f = range.createContextualFragment(s);\n", token: "createContextualFragment" },
  { what: "`document.write` call", text: "document.write(s);\n", token: "document.write" },
  { what: "`document.writeln` call", text: "document.writeln(s);\n", token: "document.writeln" },
  { what: "`globalThis.document.write` call", text: "globalThis.document.write(s);\n", token: "document.write" },
  { what: "`el[`innerHTML`]` template-literal element access", text: "el[`innerHTML`] = s;\n", token: "innerHTML" },
  { what: "quoted object-literal key", text: 'Object.assign(el, { "innerHTML": s });\n', token: "innerHTML" },
  { what: "computed object-literal key", text: 'Object.assign(el, { ["outerHTML"]: s });\n', token: "outerHTML" },
  { what: "`Reflect.set` with the property name as a string", text: 'Reflect.set(el, "innerHTML", s);\n', token: "innerHTML" },
  { what: "`Object.defineProperty` with the property name as a string", text: 'Object.defineProperty(el, "outerHTML", { value: s });\n', token: "outerHTML" },
  { what: '`setAttribute("srcdoc", …)` call', text: 'frame.setAttribute("srcdoc", s);\n', token: "srcdoc" },
  { what: "a comment, a string and a template that name every token", text: '// el.innerHTML = s; Effect.runSync(p); dangerouslySetInnerHTML outerHTML insertAdjacentHTML\nexport const w = "innerHTML runSync";\nexport const t = `outerHTML`;\n', token: null },
  { what: "`textContent` assignment and an `Effect.runPromise` call", text: "el.textContent = s;\nEffect.runPromise(p);\n", token: null },
  { what: "a stream's `write`, a keyed `textContent` and a `Reflect.get` of an unrelated name", text: 'stream.write(s);\nObject.assign(el, { "textContent": s });\nReflect.get(el, "id");\nel.setAttribute("class", c);\nmap.set("srcdocs", 1);\n', token: null },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "devtools-ui-renderer-"));
  try {
    const real = listEffectUiFiles(join(ROOT, RENDERER_SINK_PREFIX)).map((file) => relative(ROOT, file));
    if (real.length === 0) {
      throw new Error(`the walk of ${RENDERER_SINK_PREFIX} found no file, so there is nothing to judge`);
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...rendererSinkPlants.map(({ text }) => ({ rel: RENDERER_SINK_PLANT, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(RENDERER_SINK_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    real.forEach((rel, i) => {
      for (const { line, token } of parsed[i]) {
        failures += 1;
        console.error(
          `${rel}:${line}  [devtools-ui-renderer] \`${token}\` is named in the island's renderer, which may ` +
            `neither run an effect synchronously nor render an HTML string (INV-QD-478, AGENTS.md section 13b).`,
        );
      }
    });
    rendererSinkPlants.forEach((plant, j) => {
      const tokens = parsed[real.length + j].map(({ token }) => token);
      const ok = plant.token === null ? tokens.length === 0 : tokens.length === 1 && tokens[0] === plant.token;
      if (!ok) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [devtools-ui-renderer-self-test] the syntax-tree reading found ` +
            `${JSON.stringify(tokens)} in a planted ${plant.what}, expected ${plant.token === null ? "nothing" : plant.token}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/renderer-sink-scan.mjs  [devtools-ui-renderer-scan] could not read the renderer's ` +
        `names with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-248 section i. / INV-QD-478 — a dock panel writes no English word. Every label, sentence and card of a new
// panel is `@qadi/devtools`' (`dockText` and the `*Text` modules), which the CLI and an MCP server read too, so a panel
// that wrote a word itself would be a second wording nothing tests. Every `.ts` and `.tsx` file under `dock/` is read
// from the syntax tree (`scripts/lib/panel-words-scan.mjs`); every run plants one violation per form and one accepted form
// each, and a planted violation the reading does not refuse fails the gate.
// ---------------------------------------------------------------------------
const PANEL_WORDS_SCAN = join(ROOT, "scripts", "lib", "panel-words-scan.mjs");
// Every `.ts` and `.tsx` file under `src/dock/`: a new panel is judged the day it is written, with no list to join (ADR-QD-248 section i.,
// dated note 2026-12-16).
const PANEL_WORDS_DIR = `${DEVTOOLS_UI_SRC}dock/`;
const PANEL_WORDS_WALK_MUST_HOLD = [
  `${DEVTOOLS_UI_SRC}dock/Shell.tsx`,
  `${DEVTOOLS_UI_SRC}dock/Log.tsx`,
  `${DEVTOOLS_UI_SRC}dock/Popover.tsx`,
  `${DEVTOOLS_UI_SRC}dock/panels/ServicesPanel.tsx`,
  `${DEVTOOLS_UI_SRC}dock/panels/PolicyExplorer.tsx`,
];
const PANEL_WORDS_PLANT = `${DEVTOOLS_UI_SRC}dock/Shell.tsx`;
const PANEL_WORDS_PLANT_TS = `${DEVTOOLS_UI_SRC}dock/Store.ts`;
const panelWordsPlants = [
  { what: "JSX text", text: "export const v = <p>Planted words</p>;\n", forms: ["JSX text"] },
  { what: "string-literal JSX child", text: 'export const v = <p>{"Planted"}</p>;\n', forms: ["string child"] },
  { what: "template-literal JSX child", text: "export const v = <p>{`Planted`}</p>;\n", forms: ["string child"] },
  { what: "template with a substitution as a JSX child", text: "export const v = <p>{`Planted ${n}`}</p>;\n", forms: ["string child"] },
  { what: "string in a conditional JSX child", text: 'export const v = <p>{open ? "Hide" : label}</p>;\n', forms: ["string child"] },
  { what: "string in a logical JSX child", text: 'export const v = <p>{open && "Open"}</p>;\n', forms: ["string child"] },
  { what: "`aria-label` string", text: 'export const v = <p aria-label="Planted" />;\n', forms: ["`aria-label`"] },
  { what: "`aria-description` string", text: 'export const v = <p aria-description="Planted" />;\n', forms: ["`aria-description`"] },
  { what: "`title` string", text: 'export const v = <p title="Planted" />;\n', forms: ["`title`"] },
  { what: "`placeholder` string", text: 'export const v = <input placeholder="Planted" />;\n', forms: ["`placeholder`"] },
  { what: "`alt` string", text: 'export const v = <img alt="Planted" />;\n', forms: ["`alt`"] },
  { what: "`label` string", text: 'export const v = <option label="Planted" />;\n', forms: ["`label`"] },
  { what: "`group` string", text: 'export const v = <Segment group="Planted" />;\n', forms: ["`group`"] },
  { what: "`all` string", text: 'export const v = <Segment all="Planted" />;\n', forms: ["`all`"] },
  { what: "`heading` string", text: 'export const v = <Card heading="planted" />;\n', forms: ["`heading`"] },
  { what: "`idLabel` string", text: 'export const v = <Card idLabel="id" />;\n', forms: ["`idLabel`"] },
  { what: "`title` expression holding a string", text: 'export const v = <p title={"Planted"} />;\n', forms: ["`title`"] },
  { what: "string in an `||` JSX child", text: 'export const v = <p>{label || "Planted"}</p>;\n', forms: ["string child"] },
  { what: "string in a `+` JSX child", text: 'export const v = <p>{"Planted " + n}</p>;\n', forms: ["string child"] },
  { what: "a string compared in the condition of an `&&` and `?:` child", text: 'export const v = <p>{tab === "log" && <b>{n}</b>}{kind === "a" ? <i /> : null}</p>;\n', forms: [] },
  { what: "string behind `as` in a JSX child", text: 'export const v = <p>{"Planted" as string}</p>;\n', forms: ["string child"] },
  { what: "string behind `satisfies` in a JSX child", text: 'export const v = <p>{"Planted" satisfies string}</p>;\n', forms: ["string child"] },
  { what: "string behind `!` in a JSX child", text: 'export const v = <p>{"Planted"!}</p>;\n', forms: ["string child"] },
  { what: "`title` string behind `as`", text: 'export const v = <p title={"Planted" as string} />;\n', forms: ["`title`"] },
  { what: "`aria-label` string behind `satisfies`", text: 'export const v = <p aria-label={"Planted" satisfies string} />;\n', forms: ["`aria-label`"] },
  { what: "a model word behind `as`, `satisfies` and `!`", text: 'export const v = <p title={words.title as string}>{words.a satisfies string}{words.b!}</p>;\n', forms: [] },
  { what: "an expression child, a class name, a data attribute and punctuation", text: 'export const v = <p className="qd-card" data-label="Planted" title={words.title}>{words.body} · ›</p>;\n', forms: [] },
  { what: "glyphs, whitespace and a non-word attribute", text: 'export const v = <div id="access" role="tabpanel"> ✓ <b>{n}</b> </div>;\n', forms: [] },
  { what: "a module-level string const of letters only", text: 'const name = "Planted"; export const v = <p>{name}</p>;\n', forms: ["module-level string const"] },
  { what: "a module-level string const that reads as a sentence", text: 'const NOTE = "Waiting for the first sample.";\n', forms: ["string that reads as a sentence"] },
  { what: "a module-level object holding a two-word label", text: 'const FLAG = { label: "not keyable" };\n', forms: ["string that reads as a sentence"] },
  { what: "a sentence returned by an arm of a module-level match", text: 'export const line = Match.type<S>().pipe(Match.tagsExhaustive({ A: () => "Outcome not yet reported." }));\n', forms: ["string that reads as a sentence"] },
  { what: "a sentence in a template with a substitution, in a function", text: "export const f = (n: number) => `Gate outcome: ${n}`;\n", forms: ["string that reads as a sentence"] },
  { what: "a sentence in a `.ts` file of the dock", ext: ".ts", text: 'export const sentence = "Nothing to show here.";\n', forms: ["string that reads as a sentence"] },
  { what: "class lists, an id, a selector, an enum value and a string type in module-level consts", text: 'export const TONE = { error: "qd-ink--error", plain: "qd-muted qd-small" }; const PANEL_ID = "qadi-panel"; const AXIS = { h: "horizontal" }; const SELECTOR = \'[data-focus="pill"]\'; type Key = "not keyable" | "x"; const ON = (a: boolean) => (a ? "qd-button qd-button--on" : "qd-button");\n', forms: [] },
  { what: "a module-level letters-only const in a `.ts` file of the dock", ext: ".ts", text: 'export const LABEL = "Pin";\n', forms: ["module-level string const"] },
  { what: "an id and a dotted name in a `.ts` file of the dock", ext: ".ts", text: 'export const SPAN = "qadi.devtoolsUi.say"; export const ids = ["matrix", "qadi-id"];\n', forms: [] },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "dock-panel-words-"));
  try {
    const present = listEffectUiFiles(join(ROOT, PANEL_WORDS_DIR)).map((file) => relative(ROOT, file));
    if (present.length === 0) {
      failures += 1;
      console.error(`${PANEL_WORDS_DIR}  [dock-panel-words-missing] the walk found no file, so there is nothing to judge.`);
    }
    // The files a closed list once left out must be in the walk, so a walk that stops short of a directory is refused.
    for (const rel of PANEL_WORDS_WALK_MUST_HOLD) {
      if (!present.includes(rel)) {
        failures += 1;
        console.error(`${rel}  [dock-panel-words-walk] the walk of ${PANEL_WORDS_DIR} did not reach a file the rule must read.`);
      }
    }
    const judged = [
      ...present.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...panelWordsPlants.map(({ text, ext }) => ({ rel: ext === ".ts" ? PANEL_WORDS_PLANT_TS : PANEL_WORDS_PLANT, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(PANEL_WORDS_SCAN, ["--module-consts", scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    present.forEach((rel, i) => {
      for (const { line, form } of parsed[i]) {
        failures += 1;
        console.error(
          `${rel}:${line}  [dock-panel-words] a ${form} writes an English word in a dock panel: the words are ` +
            `\`@qadi/devtools\`' text modules, which the panel paints as text nodes (INV-QD-478, AGENTS.md section 13b).`,
        );
      }
    });
    panelWordsPlants.forEach((plant, j) => {
      const forms = parsed[present.length + j].map(({ form }) => form);
      if (JSON.stringify(forms) !== JSON.stringify(plant.forms)) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [dock-panel-words-self-test] the syntax-tree reading found ` +
            `${JSON.stringify(forms)} in a planted ${plant.what}, expected ${JSON.stringify(plant.forms)}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/panel-words-scan.mjs  [dock-panel-words-scan] could not read the panels' words ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// INV-QD-478 — the island's `state/` modules compose no sentence of their own. They turn a model's values into views, labels and
// accessible names, and every word of one is `@qadi/devtools`' (`dockText` and the `*Text` modules). `state/` has no JSX, so the
// JSX forms of `dock-panel-words` cannot read it; what can be read exactly is a string that reads as a sentence or a label of
// several words (`scripts/lib/panel-words-scan.mjs`, the same reading `dock-panel-words` gives a `.ts` file of `dock/`): two or more
// whitespace-separated parts, one of them letters with the punctuation of prose. A class list, an id, a selector or a dotted name
// has a code character in every part and is not read. A one-word label is indistinguishable from a key by its text and is held by
// review; AGENTS.md section 13b says so. Every `.ts` file under `packages/devtools-ui/src/state/` is read, and every run plants
// violations and accepted controls and fails when the reading disagrees with one.
// ---------------------------------------------------------------------------
const STATE_WORDS_DIR = `${DEVTOOLS_UI_SRC}state/`;
const STATE_WORDS_PLANT = `${DEVTOOLS_UI_SRC}state/P.ts`;
const stateWordsPlants = [
  { what: "a sentence in a module-level const", text: 'export const NOTE = "Nothing to show here.";\n', forms: ["string that reads as a sentence"] },
  { what: "a two-word label in an object", text: 'export const LABELS = { a: "not keyable" };\n', forms: ["string that reads as a sentence"] },
  { what: "a sentence in a template with a substitution", text: "export const say = (n: number) => `Closest: ${n} requirements away`;\n", forms: ["string that reads as a sentence"] },
  { what: "a sentence behind `??`", text: 'export const at = (a?: string) => [a ?? "no action"];\n', forms: ["string that reads as a sentence"] },
  { what: "a module-level letters-only const, which `state/` does not read (its one-word labels are held by review)", text: 'export const LABEL = "Pin";\n', forms: [] },
  { what: "ids, tags, a dotted name, a class list and a string type", text: 'export const ID = "qadi-id"; export const SPAN = "qadi.devtoolsUi.say"; export const TAGS = ["matrix", "whoCan"]; export const CLASS = "qd-muted qd-small"; export type Kind = "not keyable" | "x";\n', forms: [] },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "state-words-"));
  try {
    const present = listEffectUiFiles(join(ROOT, STATE_WORDS_DIR)).map((file) => relative(ROOT, file));
    if (present.length === 0) {
      failures += 1;
      console.error(`${STATE_WORDS_DIR}  [state-words-missing] the walk found no file, so there is nothing to judge.`);
    }
    const judged = [
      ...present.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...stateWordsPlants.map(({ text }) => ({ rel: STATE_WORDS_PLANT, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(PANEL_WORDS_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    present.forEach((rel, i) => {
      for (const { line, form } of parsed[i]) {
        failures += 1;
        console.error(
          `${rel}:${line}  [state-words] a ${form} writes English words in a state module: the words are ` +
            `\`@qadi/devtools\`' text modules (INV-QD-478, AGENTS.md section 13b).`,
        );
      }
    });
    stateWordsPlants.forEach((plant, j) => {
      const forms = parsed[present.length + j].map(({ form }) => form);
      if (JSON.stringify(forms) !== JSON.stringify(plant.forms)) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [state-words-self-test] the syntax-tree reading found ` +
            `${JSON.stringify(forms)} in a planted ${plant.what}, expected ${JSON.stringify(plant.forms)}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/panel-words-scan.mjs  [state-words-scan] could not read the state modules' words ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-246 / ADR-QD-004 — no second evaluator. Devtools explains and simulates, and a verdict
// comes only from core's `evaluate` through `simulate`, so a module of `@qadi/devtools`,
// `@qadi/devtools-ui` or `@qadi/cli` (whose `src` serves the MCP tools, ADR-QD-249) that walks policy tags
// or trace tags could become one. The CLI's `src` has no budget row. The six names that
// walk (`foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases`,
// `childrenOf`) are counted per file, read from the syntax tree
// (`scripts/lib/policy-walk-scan.mjs`) so a comment or a string names nothing (a string used as an
// element index, `core["childrenOf"]`, is the one string that does), and allowed only
// where AGENTS.md section 6's table lists the file with a reason. Checked in both directions;
// every run plants one violation per name and form into a scratch copy and requires the reading
// to count each (`[policy-walk-self-check]`).
// ---------------------------------------------------------------------------
const POLICY_WALK_SCAN = join(ROOT, "scripts", "lib", "policy-walk-scan.mjs");
const POLICY_WALK_PREFIXES = ["packages/devtools/src/", DEVTOOLS_UI_SRC, "packages/cli/src/"];
/** @type {Readonly<Record<string, number>>} */
const POLICY_WALK_BUDGET = {
  // Enumerating the candidate requirements of a policy: the `PolicyCases` annotation of
  // `requirementCases`, the `foldPolicyCases` call of `requirementsOf` and the two import bindings.
  "packages/devtools/src/model/Remedies.ts": 4,
  // Addressing the sub-policy at a branch's path: the `childrenOf` import binding and its one call in
  // `subPolicyAt`, so evaluate-all runs exactly that part through `simulate`.
  "packages/devtools/src/model/WhyNot.ts": 2,
};
/**
 * The declarations each `POLICY_WALK_BUDGET` file's count belongs to, checked to be top-level
 * declarations of the file, so a rename cannot leave the reason describing nothing.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const POLICY_WALK_BUDGET_NAMES = {
  "packages/devtools/src/model/Remedies.ts": ["requirementCases", "requirementsOf"],
  "packages/devtools/src/model/WhyNot.ts": ["subPolicyAt"],
};
const POLICY_WALK_PLANT = "packages/devtools/src/model/P.ts";
const POLICY_WALK_PLANT_DOCK = `${DEVTOOLS_UI_SRC}dock/P.tsx`;
const POLICY_WALK_PLANT_CLI = `${CLI_SRC}P.ts`;
// A plant is one file the reading must count exactly once as `name`; a `name` of null is a control
// it must count as nothing.
const policyWalkPlants = [
  { what: "`childrenOf` import binding", rel: POLICY_WALK_PLANT, text: 'import { childrenOf } from "@qadi/core";\n', name: "childrenOf" },
  { what: "`foldPolicyCases` call", rel: POLICY_WALK_PLANT, text: "export const n = foldPolicyCases(p, cases);\n", name: "foldPolicyCases" },
  { what: "`PolicyCases` type annotation", rel: POLICY_WALK_PLANT, text: "export const c: PolicyCases<number> = cases;\n", name: "PolicyCases" },
  { what: "`POLICY_TAGS` reference", rel: POLICY_WALK_PLANT, text: "export const t = POLICY_TAGS;\n", name: "POLICY_TAGS" },
  { what: "`foldTraceCases` call", rel: POLICY_WALK_PLANT, text: "export const n = foldTraceCases(t, cases);\n", name: "foldTraceCases" },
  { what: "`TraceCases` type annotation", rel: POLICY_WALK_PLANT, text: "export const c: TraceCases<number> = cases;\n", name: "TraceCases" },
  { what: "`childrenOf` call in a `.tsx` file under devtools-ui's dock", rel: POLICY_WALK_PLANT_DOCK, text: "export const v = <ul>{childrenOf(p).map(render)}</ul>;\n", name: "childrenOf" },
  { what: "`childrenOf` call in the CLI's src, which no budget row allows", rel: POLICY_WALK_PLANT_CLI, text: "export const n = childrenOf(p).length;\n", name: "childrenOf" },
  { what: "`foldPolicyCases` call in the CLI's src", rel: POLICY_WALK_PLANT_CLI, text: "export const n = foldPolicyCases(p, cases);\n", name: "foldPolicyCases" },
  { what: "a string-literal element access that names a walk", rel: POLICY_WALK_PLANT, text: 'export const n = core["childrenOf"](p);\n', name: "childrenOf" },
  { what: "a template-literal element access that names a walk", rel: POLICY_WALK_PLANT, text: "export const n = core[`foldPolicyCases`](p, cases);\n", name: "foldPolicyCases" },
  { what: "an element access that names no walk", rel: POLICY_WALK_PLANT, text: 'export const n = core["other"](p) + words["childrenOf is a name"];\n', name: null },
  { what: "a line comment that names every walk", rel: POLICY_WALK_PLANT, text: "// foldPolicyCases PolicyCases POLICY_TAGS foldTraceCases TraceCases childrenOf\nexport const a = 1;\n", name: null },
  { what: "a doc comment and a string that name every walk", rel: POLICY_WALK_PLANT, text: '/** childrenOf(p) and foldPolicyCases(p, c) */\nexport const w = "foldTraceCases TraceCases POLICY_TAGS";\nexport const t = `PolicyCases`;\n', name: null },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "devtools-policy-walk-"));
  try {
    const real = POLICY_WALK_PREFIXES.flatMap((prefix) =>
      listEffectUiFiles(join(ROOT, prefix)).map((file) => relative(ROOT, file)),
    );
    if (real.length === 0) {
      throw new Error(`the walk of ${POLICY_WALK_PREFIXES.join(" and ")} found no file, so there is nothing to judge`);
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...policyWalkPlants.map(({ rel, text }) => ({ rel, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(POLICY_WALK_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    real.forEach((rel, i) => {
      const { count, names: found } = parsed[i];
      const budget = POLICY_WALK_BUDGET[rel] ?? 0;
      if (count === budget) return;
      failures += 1;
      const where = found.map(({ line, name }) => `${name} (line ${line})`).join(", ");
      console.error(
        `${rel}  [policy-walk] names ${count} policy or trace walk identifier(s) where POLICY_WALK_BUDGET allows ${budget}` +
          `${count > 0 ? `: ${where}` : ""}.\n` +
          `    A walk over policy or trace tags could become a second evaluator (ADR-QD-246, AGENTS.md section 6). ` +
          `Update POLICY_WALK_BUDGET in scripts/check-house-style.mjs and section 6's policy-walk table, ` +
          `with the reason, so they agree.`,
      );
    });
    for (const rel of Object.keys(POLICY_WALK_BUDGET)) {
      const at = real.indexOf(rel);
      if (at === -1) {
        failures += 1;
        console.error(`${rel}  [policy-walk] is in POLICY_WALK_BUDGET but is no file of @qadi/devtools, @qadi/devtools-ui or @qadi/cli src.`);
        continue;
      }
      for (const name of POLICY_WALK_BUDGET_NAMES[rel] ?? []) {
        if (parsed[at].declared.includes(name)) continue;
        failures += 1;
        console.error(
          `${rel}  [policy-walk-names] POLICY_WALK_BUDGET's reason names \`${name}\`, but the file declares no ` +
            `such top-level binding any more: renamed without updating the budget's names.`,
        );
      }
    }
    policyWalkPlants.forEach((plant, j) => {
      if (!POLICY_WALK_PREFIXES.some((prefix) => plant.rel.startsWith(prefix))) {
        failures += 1;
        console.error(
          `${plant.rel}  [policy-walk-self-check] a planted ${plant.what} lies under no prefix of POLICY_WALK_PREFIXES, ` +
            `so the walk would not read a file like it.`,
        );
      }
      const found = parsed[real.length + j].names.map(({ name }) => name);
      const ok = plant.name === null ? found.length === 0 : found.length === 1 && found[0] === plant.name;
      if (!ok) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [policy-walk-self-check] the syntax-tree reading found ` +
            `${JSON.stringify(found)} in a planted ${plant.what}, expected ${plant.name === null ? "nothing" : plant.name}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/policy-walk-scan.mjs  [policy-walk-scan] could not read the devtools packages' and the CLI's source ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// AGENTS.md section 6's policy-walk table is the budget stated for readers: its file column must be
// exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*Policy walk\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*`?(\d+)`?\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [policy-walk-table] the section 6 `| Policy walk | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in POLICY_WALK_BUDGET && POLICY_WALK_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [policy-walk-table] section 6 lists ${rel} (${count}), which POLICY_WALK_BUDGET does not match.`);
  }
  for (const rel of Object.keys(POLICY_WALK_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [policy-walk-table] ${rel} is in POLICY_WALK_BUDGET with no row in section 6's table.`);
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-251 — an example's e2e waits on named states, never on the network going quiet or on a
// fixed sleep. `networkidle` never settles while the dock holds its decision stream open, and a
// sleep passes or fails by the host's load, so either turns a failing claim into a flaky one. In
// every `.ts` file under an `examples/*/e2e/` directory, read from the syntax tree
// (`scripts/lib/e2e-waits-scan.mjs`) so a comment names nothing, `networkidle` in any string or
// template part is refused, and so is a `waitForTimeout`, a `setTimeout` or a `setInterval` (an
// identifier, or a member of a global object) outside a function bound to `quietFor`, the one
// absence window each example's `e2e/support/Waits.ts` declares. `test.setTimeout` sets a test's
// deadline and `page.clock` moves the page's time, so neither is read. A retry turns a flaky
// claim into a passing one, so in those files and in every `examples/*/playwright*.config.ts` a
// `retries` whose value is not the numeric literal `0` is refused, and so is any `retries` set per
// project or through `test.describe.configure`. The `waitForTimeout`s and timers
// inside `quietFor` are counted per file and allowed only where AGENTS.md section 6's
// `E2E quiet window` table lists the file. Checked in both directions; every run plants one
// violation per form into a scratch copy and requires each refused (`[e2e-waits-self-check]`).
// ---------------------------------------------------------------------------
const E2E_WAITS_SCAN = join(ROOT, "scripts", "lib", "e2e-waits-scan.mjs");
// Every example that has an e2e tree, so a new example is read without an edit here.
const E2E_WAITS_PREFIXES = readdirSync(join(ROOT, "examples"))
  .filter((example) => existsSync(join(ROOT, "examples", example, "e2e")))
  .map((example) => `examples/${example}/e2e/`);
/** @type {Readonly<Record<string, number>>} */
const E2E_QUIET_BUDGET = {
  // The plain page's `quietFor`: the windows in which nothing may be fetched or drawn.
  "examples/plain-page/e2e/support/Waits.ts": 1,
  // The Effect UI newsroom's `quietFor`, which `decideQuiet` also waits through for its request path.
  "examples/effect-ui-newsroom/e2e/support/Waits.ts": 1,
  // The Next.js newsroom's `quietFor`: the windows after a refusal in which nothing is fetched.
  "examples/nextjs-newsroom/e2e/support/Waits.ts": 1,
};
// Every example's Playwright configs, `playwright.config.ts` and any `playwright.<name>.config.ts`.
const E2E_WAITS_CONFIGS = readdirSync(join(ROOT, "examples")).flatMap((example) =>
  statSync(join(ROOT, "examples", example)).isDirectory()
    ? readdirSync(join(ROOT, "examples", example))
        .filter((entry) => /^playwright[^/]*\.config\.ts$/.test(entry))
        .map((entry) => `examples/${example}/${entry}`)
    : [],
);
const isE2eWaitsConfig = (rel) => /^examples\/[^/]+\/playwright[^/]*\.config\.ts$/.test(rel);
/**
 * The declaration each `E2E_QUIET_BUDGET` file's count belongs to, checked to be a top-level
 * declaration of the file, so a rename cannot leave the reason describing nothing.
 *
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const E2E_QUIET_BUDGET_NAMES = {
  "examples/plain-page/e2e/support/Waits.ts": ["quietFor"],
  "examples/effect-ui-newsroom/e2e/support/Waits.ts": ["quietFor"],
  "examples/nextjs-newsroom/e2e/support/Waits.ts": ["quietFor"],
};
const E2E_WAITS_PLANT = "examples/plain-page/e2e/P.ts";
const E2E_WAITS_PLANT_CONFIG = "examples/plain-page/playwright.planted.config.ts";
// A plant is one file the reading must answer with exactly the forms in `refused`, and with `quiet`
// windows inside `quietFor` (0 when absent); an empty `refused` is a control it must pass.
const e2eWaitsPlants = [
  { what: "`networkidle` as a `waitForLoadState` argument", rel: E2E_WAITS_PLANT, text: 'await page.waitForLoadState("networkidle");\n', refused: ["networkidle"] },
  { what: "`networkidle` as a `goto` option's `waitUntil`", rel: E2E_WAITS_PLANT, text: 'await page.goto("/", { waitUntil: "networkidle" });\n', refused: ["networkidle"] },
  { what: "`networkidle` in a template literal", rel: E2E_WAITS_PLANT, text: "await page.waitForLoadState(`networkidle`);\n", refused: ["networkidle"] },
  { what: "`networkidle` in a template part", rel: E2E_WAITS_PLANT, text: "await page.waitForLoadState(`networkidle${suffix}`);\n", refused: ["networkidle"] },
  { what: "`networkidle` in a variable later passed", rel: E2E_WAITS_PLANT, text: 'const state = "networkidle";\nawait page.waitForLoadState(state);\n', refused: ["networkidle"] },
  { what: "`waitForTimeout` in a spec body", rel: E2E_WAITS_PLANT, text: 'test("t", async ({ page }) => {\n  await page.waitForTimeout(300);\n});\n', refused: ["waitForTimeout"] },
  { what: "`waitForTimeout` in a helper not named `quietFor`", rel: E2E_WAITS_PLANT, text: "export const settle = async (page: Page) => {\n  await page.waitForTimeout(300);\n};\n", refused: ["waitForTimeout"] },
  { what: "`waitForTimeout` as a string-literal element access", rel: E2E_WAITS_PLANT, text: 'await page["waitForTimeout"](300);\n', refused: ["waitForTimeout"] },
  { what: "config with `retries: 1`", rel: E2E_WAITS_PLANT_CONFIG, text: "export default defineConfig({ retries: 1 });\n", refused: ["retries"] },
  { what: "config with `retries: process.env.CI ? 2 : 0`", rel: E2E_WAITS_PLANT_CONFIG, text: 'export default defineConfig({ retries: process.env["CI"] ? 2 : 0 });\n', refused: ["retries"] },
  { what: "config with a project's `retries: 0`", rel: E2E_WAITS_PLANT_CONFIG, text: 'export default defineConfig({ retries: 0, projects: [{ name: "p", retries: 0 }] });\n', refused: ["retries per project"] },
  { what: "`test.describe.configure({ retries: 1 })` in a spec", rel: E2E_WAITS_PLANT, text: "test.describe.configure({ retries: 1 });\n", refused: ["retries in describe.configure"] },
  { what: "`test.describe.configure({ retries: 0 })` in a spec, refused even at zero", rel: E2E_WAITS_PLANT, text: "test.describe.configure({ retries: 0 });\n", refused: ["retries in describe.configure"] },
  { what: "a shorthand `retries` in a config", rel: E2E_WAITS_PLANT_CONFIG, text: "export default defineConfig({ retries });\n", refused: ["retries"] },
  { what: "comment naming `networkidle` and `waitForTimeout`", rel: E2E_WAITS_PLANT, text: '// networkidle, page.waitForTimeout(300)\n/** page.waitForLoadState("networkidle") and page.waitForTimeout(300) */\nexport const a = 1;\n', refused: [] },
  { what: "`waitForTimeout` inside `quietFor`", rel: E2E_WAITS_PLANT, text: "export const quietFor = async (page: Page, millis: number, reason: string): Promise<void> => {\n  await page.waitForTimeout(millis);\n};\n", refused: [], quiet: 1 },
  { what: "`setTimeout` sleep in a spec body", rel: E2E_WAITS_PLANT, text: "await new Promise((resolve) => setTimeout(resolve, 25));\n", refused: ["timer"] },
  { what: "`setInterval` in a helper not named `quietFor`", rel: E2E_WAITS_PLANT, text: "export const poll = (check: () => void) => setInterval(check, 25);\n", refused: ["timer"] },
  { what: "`globalThis.setTimeout`", rel: E2E_WAITS_PLANT, text: "globalThis.setTimeout(() => undefined, 300);\n", refused: ["timer"] },
  { what: "`window.setTimeout` inside `page.evaluate`", rel: E2E_WAITS_PLANT, text: "await page.evaluate(() => new Promise((resolve) => window.setTimeout(resolve, 300)));\n", refused: ["timer"] },
  { what: "`setInterval` as a string-literal element access on `window`", rel: E2E_WAITS_PLANT, text: 'window["setInterval"](() => undefined, 300);\n', refused: ["timer"] },
  { what: "`setTimeout` from `node:timers/promises`", rel: E2E_WAITS_PLANT, text: 'import { setTimeout as sleep } from "node:timers/promises";\nawait sleep(300);\n', refused: ["timer"] },
  { what: "`test.setTimeout`, `testInfo.setTimeout` and `page.clock`", rel: E2E_WAITS_PLANT, text: 'test("t", async ({ page }, testInfo) => {\n  test.setTimeout(90_000);\n  testInfo.setTimeout(90_000);\n  await page.clock.install();\n  await page.clock.fastForward(5_000);\n});\n', refused: [] },
  { what: "`setTimeout` inside `quietFor`", rel: E2E_WAITS_PLANT, text: "export const quietFor = async (millis: number, reason: string): Promise<void> => {\n  await new Promise((resolve) => setTimeout(resolve, millis));\n};\n", refused: [], quiet: 1 },
  { what: "config with `retries: 0`", rel: E2E_WAITS_PLANT_CONFIG, text: 'export default defineConfig({ retries: 0, projects: [{ name: "p" }] });\n', refused: [] },
];
/** The refused forms of one file's reading, one entry per finding. */
const e2eWaitsFindings = ({ networkidle, stray, timer, retries }) => [
  ...networkidle.map((line) => ({ form: "networkidle", line })),
  ...stray.map((line) => ({ form: "waitForTimeout", line })),
  ...timer.map((line) => ({ form: "timer", line })),
  ...retries.flatMap(({ line, kind, zero }) =>
    kind === "describe"
      ? [{ form: "retries in describe.configure", line }]
      : kind === "project"
        ? [{ form: "retries per project", line }]
        : zero
          ? []
          : [{ form: "retries", line }],
  ),
];
const E2E_WAITS_SAYS = {
  networkidle: "`networkidle` names a wait",
  waitForTimeout: "`waitForTimeout` outside `quietFor`",
  timer: "`setTimeout` or `setInterval` outside `quietFor` is a timer sleep",
  retries: "`retries` is not the literal `0`",
  "retries per project": "`retries` is set per project",
  "retries in describe.configure": "`retries` is set through `test.describe.configure`",
};
{
  const scratch = mkdtempSync(join(tmpdir(), "e2e-waits-"));
  try {
    const specs = E2E_WAITS_PREFIXES.flatMap((prefix) =>
      listEffectUiFiles(join(ROOT, prefix)).map((file) => relative(ROOT, file)),
    );
    if (specs.length === 0) {
      throw new Error(`the walk of ${E2E_WAITS_PREFIXES.join(" and ") || "examples/*/e2e/"} found no file, so there is nothing to judge`);
    }
    if (E2E_WAITS_CONFIGS.length === 0) {
      throw new Error("the walk of examples/*/playwright*.config.ts found no config, so there is nothing to judge");
    }
    const real = [...specs, ...E2E_WAITS_CONFIGS];
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...e2eWaitsPlants.map(({ rel, text }) => ({ rel, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(E2E_WAITS_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    real.forEach((rel, i) => {
      for (const { form, line } of e2eWaitsFindings(parsed[i])) {
        failures += 1;
        console.error(
          `${rel}:${line}  [e2e-waits] ${E2E_WAITS_SAYS[form]}.\n` +
            `    An e2e wait is a named state from the example's e2e/support/Waits.ts, an absence window its one ` +
            `\`quietFor\`, and a run is never retried (ADR-QD-251, AGENTS.md section 6).`,
        );
      }
      const { quiet } = parsed[i];
      const budget = E2E_QUIET_BUDGET[rel] ?? 0;
      if (quiet === budget) return;
      failures += 1;
      console.error(
        `${rel}  [e2e-waits] holds ${quiet} \`waitForTimeout\`(s) or timer(s) inside \`quietFor\` where E2E_QUIET_BUDGET allows ${budget}.\n` +
          `    Update E2E_QUIET_BUDGET in scripts/check-house-style.mjs and section 6's E2E quiet window table, ` +
          `with the reason, so they agree.`,
      );
    });
    for (const rel of Object.keys(E2E_QUIET_BUDGET)) {
      const at = real.indexOf(rel);
      if (at === -1) {
        failures += 1;
        console.error(`${rel}  [e2e-waits] is in E2E_QUIET_BUDGET but is no file of an example's e2e tree.`);
        continue;
      }
      for (const name of E2E_QUIET_BUDGET_NAMES[rel] ?? []) {
        if (parsed[at].declared.includes(name)) continue;
        failures += 1;
        console.error(
          `${rel}  [e2e-waits-names] E2E_QUIET_BUDGET's reason names \`${name}\`, but the file declares no ` +
            `such top-level binding any more: renamed without updating the budget's names.`,
        );
      }
    }
    e2eWaitsPlants.forEach((plant, j) => {
      if (!E2E_WAITS_PREFIXES.some((prefix) => plant.rel.startsWith(prefix)) && !isE2eWaitsConfig(plant.rel)) {
        failures += 1;
        console.error(
          `${plant.rel}  [e2e-waits-self-check] a planted ${plant.what} lies under no prefix of E2E_WAITS_PREFIXES ` +
            `and is no Playwright config, so the walk would not read a file like it.`,
        );
      }
      const reading = parsed[real.length + j];
      const found = e2eWaitsFindings(reading).map(({ form }) => form);
      if (isDeepStrictEqual(found, plant.refused) && reading.quiet === (plant.quiet ?? 0)) return;
      failures += 1;
      console.error(
        `${JSON.stringify(plant.text)}  [e2e-waits-self-check] the syntax-tree reading found ` +
          `${JSON.stringify(found)} and ${reading.quiet} quiet window(s) in a planted ${plant.what}, ` +
          `expected ${JSON.stringify(plant.refused)} and ${plant.quiet ?? 0}.`,
      );
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/e2e-waits-scan.mjs  [e2e-waits-scan] could not read the examples' e2e files and Playwright configs ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// AGENTS.md section 6's E2E quiet window table is the budget stated for readers: its file column must
// be exactly the budget's keys, with the same counts.
{
  const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").split("\n");
  const header = agents.findIndex((l) => /^\|\s*E2E quiet window\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
  /** @type {Map<string, number>} */
  const listed = new Map();
  if (header !== -1) {
    for (let i = header + 2; i < agents.length && agents[i].startsWith("|"); i += 1) {
      const m = /^\|\s*`([^`]+)`\s*\|\s*`?(\d+)`?\s*\|/.exec(agents[i]);
      if (m !== null) listed.set(m[1], Number(m[2]));
    }
  }
  if (header === -1) {
    failures += 1;
    console.error("AGENTS.md  [e2e-waits-table] the section 6 `| E2E quiet window | Count | Why |` table was not found.");
  }
  for (const [rel, count] of listed) {
    if (rel in E2E_QUIET_BUDGET && E2E_QUIET_BUDGET[rel] === count) continue;
    failures += 1;
    console.error(`AGENTS.md  [e2e-waits-table] section 6 lists ${rel} (${count}), which E2E_QUIET_BUDGET does not match.`);
  }
  for (const rel of Object.keys(E2E_QUIET_BUDGET)) {
    if (listed.has(rel)) continue;
    failures += 1;
    console.error(`AGENTS.md  [e2e-waits-table] ${rel} is in E2E_QUIET_BUDGET with no row in section 6's table.`);
  }
}

// ---------------------------------------------------------------------------
// ADR-QD-245 / INV-QD-483 — nothing global. A write to a property of a global object, or a
// `Symbol.for` key, would let any script on the page enumerate what a package registered, so
// `packages/*/src` makes neither, read from the syntax tree (`scripts/lib/global-write-scan.mjs`).
// There is no budget: no write to a global is legitimate, so a finding is a defect to remove.
// ---------------------------------------------------------------------------
const GLOBAL_WRITE_SCAN = join(ROOT, "scripts", "lib", "global-write-scan.mjs");
const GLOBAL_WRITE_PLANT = "packages/core/src/P.ts";
// A plant is one file the reading must answer with exactly its `form`; a `form` of null is a
// control it must answer with nothing.
const globalWritePlants = [
  { what: "`globalThis` assignment", text: "globalThis.__qadi = 1;\n", form: "=" },
  { what: "`window` assignment two properties deep", text: "window.a.b = 1;\n", form: "=" },
  { what: "`self` assignment", text: "self.x = 1;\n", form: "=" },
  { what: "`global` assignment", text: "global.x = 1;\n", form: "=" },
  { what: "`top` assignment", text: "top.x = 1;\n", form: "=" },
  { what: "`parent` assignment", text: "parent.x = 1;\n", form: "=" },
  { what: "`frames` assignment", text: "frames.x = 1;\n", form: "=" },
  { what: "`opener` assignment", text: "opener.x = 1;\n", form: "=" },
  { what: "`document.defaultView` assignment", text: "document.defaultView.x = 1;\n", form: "=" },
  { what: '`document["defaultView"]` assignment', text: 'document["defaultView"].x = 1;\n', form: "=" },
  { what: "element-access assignment", text: 'globalThis["k"] = 1;\n', form: "=" },
  { what: "computed element-access assignment", text: "window[key] = 1;\n", form: "=" },
  { what: "assignment through a type assertion", text: "(globalThis as { x?: number }).x = 1;\n", form: "=" },
  { what: "assignment inside a function", text: "export const f = () => { window.x = 1; };\n", form: "=" },
  { what: "`+=` assignment", text: "globalThis.x += 1;\n", form: "+=" },
  { what: "`**=` assignment", text: "globalThis.x **= 2;\n", form: "**=" },
  { what: "`>>>=` assignment", text: "globalThis.x >>>= 1;\n", form: ">>>=" },
  { what: "`??=` assignment", text: "globalThis.x ??= 1;\n", form: "??=" },
  { what: "`||=` assignment", text: "globalThis.x ||= 1;\n", form: "||=" },
  { what: "`&&=` assignment", text: "globalThis.x &&= 1;\n", form: "&&=" },
  { what: "`++` on a property", text: "globalThis.x++;\n", form: "++" },
  { what: "`--` on a property", text: "--window.x;\n", form: "--" },
  { what: "`delete` of a property", text: "delete globalThis.x;\n", form: "delete" },
  { what: "`delete` of a property two deep", text: 'delete self.a["b"];\n', form: "delete" },
  { what: "`Object.defineProperty` call", text: 'Object.defineProperty(globalThis, "x", { value: 1 });\n', form: "Object.defineProperty" },
  { what: "`Object.defineProperties` call", text: "Object.defineProperties(window, {});\n", form: "Object.defineProperties" },
  { what: "`Object.assign` call", text: "Object.assign(self, { x: 1 });\n", form: "Object.assign" },
  { what: "`Object.assign` call on a property of a global", text: "Object.assign(window.registry, {});\n", form: "Object.assign" },
  { what: "`Object.setPrototypeOf` call", text: "Object.setPrototypeOf(globalThis, {});\n", form: "Object.setPrototypeOf" },
  { what: "`Reflect.setPrototypeOf` call", text: "Reflect.setPrototypeOf(window, {});\n", form: "Reflect.setPrototypeOf" },
  { what: "`Reflect.set` call", text: 'Reflect.set(global, "x", 1);\n', form: "Reflect.set" },
  { what: "`Reflect.defineProperty` call", text: 'Reflect.defineProperty(document.defaultView, "x", { value: 1 });\n', form: "Reflect.defineProperty" },
  { what: "`Reflect.deleteProperty` call", text: 'Reflect.deleteProperty(globalThis, "x");\n', form: "Reflect.deleteProperty" },
  { what: '`Object["assign"]` call', text: 'Object["assign"](globalThis, {});\n', form: "Object.assign" },
  { what: "`Symbol.for` call", text: 'export const k = Symbol.for("qadi.x");\n', form: "Symbol.for" },
  { what: '`Symbol["for"]` call', text: 'export const k = Symbol["for"]("qadi.x");\n', form: "Symbol.for" },
  { what: "array destructuring target", text: "[globalThis.a] = [1];\n", form: "=" },
  { what: "object destructuring target", text: "({ k: window.b } = o);\n", form: "=" },
  { what: "`for...of` variable", text: "for (globalThis.k of ks) {}\n", form: "for...of" },
  { what: "`for...in` variable", text: "for (self.k in o) {}\n", form: "for...in" },
  { what: "a `self` parameter written to", text: "export const f = (self: { x: number }) => { self.x = 1; };\n", form: null },
  { what: "a `self` parameter of a method and of a nested closure", text: "export class A { m(self: { x: number }) { return () => { self.x = 1; }; } }\n", form: null },
  { what: "a `window` variable of the module", text: "const window = { x: 0 };\nwindow.x = 1;\nObject.assign(window, {});\ndelete window.x;\n", form: null },
  { what: "a `top` parameter and a `parent` variable written to", text: "const parent = { x: 0 };\nparent.x = 1;\nexport const f = (top: { x: number }) => { top.x = 1; };\n", form: null },
  { what: "a `global` function parameter", text: "export function f(global: { x: number }) { global.x = 1; }\n", form: null },
  { what: "a `catch` binding called `self`", text: "try { f(); } catch (self) { self.x = 1; }\n", form: null },
  { what: "an import called `self`", text: 'import self from "x";\nself.x = 1;\n', form: null },
  { what: "a `var` called `self` hoisted out of a block", text: "export function f() { { var self = { x: 0 }; } self.x = 1; }\n", form: null },
  { what: "a `window` parameter written from an inner closure", text: "export const f = (window: { x: number }) => () => { window.x = 1; };\n", form: null },
  { what: "a read of `window.location` and `globalThis.fetch`", text: "export const a = window.location;\nexport const b = globalThis.fetch;\nexport const c = document.defaultView;\n", form: null },
  { what: "writes to a local object", text: 'const o = { x: 1 };\no.x = 2;\nObject.assign(o, {});\ndelete o.x;\nObject.defineProperty(o, "y", {});\nReflect.set(o, "z", 1);\n', form: null },
  { what: "a comment, a string and a template that name every form", text: '// globalThis.x = 1; delete window.x; Object.assign(self, {}); Symbol.for("k")\nexport const s = "globalThis.x = 1; Symbol.for(k)";\nexport const t = `Reflect.set(global, k, 1)`;\n', form: null },
];
{
  const scratch = mkdtempSync(join(tmpdir(), "no-global-write-"));
  try {
    const real = readdirSync(packagesDir)
      .flatMap((pkg) => collect(join(packagesDir, pkg, "src")))
      .map((file) => relative(ROOT, file));
    if (real.length === 0) {
      throw new Error("the walk of packages/*/src found no file, so there is nothing to judge");
    }
    const judged = [
      ...real.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") })),
      ...globalWritePlants.map(({ text }) => ({ rel: GLOBAL_WRITE_PLANT, text })),
    ];
    const names = judged.map(({ rel }, i) => `f${i}${rel.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    judged.forEach(({ text }, i) => writeFileSync(join(scratch, names[i]), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const parsed = JSON.parse(
      runTypescriptChild(GLOBAL_WRITE_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS }),
    );
    real.forEach((rel, i) => {
      for (const { line, form } of parsed[i]) {
        failures += 1;
        console.error(
          `${rel}:${line}  [no-global-write] \`${form}\` writes to, or mints a key in, a global that every ` +
            `script on the page can read (INV-QD-483, ADR-QD-245).`,
        );
      }
    });
    globalWritePlants.forEach((plant, j) => {
      const forms = parsed[real.length + j].map(({ form }) => form);
      const ok = plant.form === null ? forms.length === 0 : forms.length === 1 && forms[0] === plant.form;
      if (!ok) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [no-global-write-self-test] the syntax-tree reading found ` +
            `${JSON.stringify(forms)} in the planted case (${plant.what}), expected ${plant.form === null ? "nothing" : plant.form}.`,
        );
      }
    });
  } catch (error) {
    failures += 1;
    console.error(
      `scripts/lib/global-write-scan.mjs  [no-global-write-scan] could not read the global writes ` +
        `with typescript@${installedTypescriptVersion(ROOT)}'s unstable API, which a TypeScript ` +
        `upgrade can move: ${failureCause(error, SIGNATURE_LEAF_SCAN_TIMEOUT_MS)}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// INV-QD-517 — the plain page and the Effect UI newsroom each carry a copy of the axe helper (the examples share no package), and the
// two must judge alike: the same accepted rows, the same measurements, the same decision of an undecided node. Each copy marks its
// judging with `// qadi-axe-judge:begin` and `// qadi-axe-judge:end` lines (two sections: the helpers and the table, and the
// incomplete-result loop of `violationsIn`), and the text between the markers must be byte-identical in the two files. Only the dock's
// host, the header comment and `scanBoth`'s options may differ, and they lie outside the markers. A copy with a section missing, or with
// another count of them, is refused too. Every run plants a pair that agrees and pairs that do not (`[axe-judge-copies-self-check]`).
// ---------------------------------------------------------------------------
const AXE_JUDGE_COPIES = [
  "examples/plain-page/e2e/support/Axe.ts",
  "examples/effect-ui-newsroom/e2e/support/Axe.ts",
];
const AXE_JUDGE_SECTIONS = 2;
/** The text between each pair of `qadi-axe-judge` marker lines, or a reason the markers are not a clean run of pairs. */
const axeJudgeSections = (text) => {
  const sections = [];
  let open;
  for (const line of text.split("\n")) {
    if (line.includes("// qadi-axe-judge:begin")) {
      if (open !== undefined) return { refused: "a begin marker inside a section" };
      open = [];
    } else if (line.includes("// qadi-axe-judge:end")) {
      if (open === undefined) return { refused: "an end marker with no begin" };
      sections.push(open.join("\n"));
      open = undefined;
    } else if (open !== undefined) open.push(line);
  }
  if (open !== undefined) return { refused: "a begin marker with no end" };
  return sections.length === AXE_JUDGE_SECTIONS ? { sections } : { refused: `${sections.length} section(s), not ${AXE_JUDGE_SECTIONS}` };
};
/** What differs between two copies' judging, or `undefined` when they judge alike. */
const axeJudgeDifference = (a, b) => {
  const left = axeJudgeSections(a);
  const right = axeJudgeSections(b);
  if (left.refused !== undefined) return `the first copy holds ${left.refused}`;
  if (right.refused !== undefined) return `the second copy holds ${right.refused}`;
  for (let i = 0; i < AXE_JUDGE_SECTIONS; i += 1) {
    const x = (left.sections[i] ?? "").split("\n");
    const y = (right.sections[i] ?? "").split("\n");
    const at = x.findIndex((line, index) => line !== y[index]);
    if (at >= 0 || x.length !== y.length) return `section ${i + 1} differs at its line ${(at >= 0 ? at : Math.min(x.length, y.length)) + 1}`;
  }
  return undefined;
};
{
  const marked = (...parts) => parts.map((part) => `// qadi-axe-judge:begin\n${part}\n// qadi-axe-judge:end\n`).join("const between = 1;\n");
  const plants = [
    { what: "two copies that agree, with different text outside the markers", a: `// one\n${marked("A", "B")}`, b: `// two\nmore();\n${marked("A", "B")}`, differs: false },
    { what: "a character changed in the first section", a: marked("A", "B"), b: marked("A!", "B"), differs: true },
    { what: "a line added to the second section", a: marked("A", "B"), b: marked("A", "B\nC"), differs: true },
    { what: "a copy with one section", a: marked("A"), b: marked("A", "B"), differs: true },
    { what: "a begin marker with no end", a: "// qadi-axe-judge:begin\nA\n", b: marked("A", "B"), differs: true },
    { what: "an end marker with no begin", a: marked("A", "B"), b: "A\n// qadi-axe-judge:end\n", differs: true },
  ];
  const texts = AXE_JUDGE_COPIES.map((rel) => {
    try {
      return readFileSync(join(ROOT, rel), "utf8");
    } catch {
      failures += 1;
      console.error(`${rel}  [axe-judge-copies] is missing, so the two copies of the axe helper cannot be compared.`);
      return undefined;
    }
  });
  const [plain, newsroom] = texts;
  if (plain !== undefined && newsroom !== undefined) {
    const difference = axeJudgeDifference(plain, newsroom);
    if (difference !== undefined) {
      failures += 1;
      console.error(
        `${AXE_JUDGE_COPIES[1]}  [axe-judge-copies] the judging between the \`qadi-axe-judge\` markers is not byte-identical to ` +
          `${AXE_JUDGE_COPIES[0]}: ${difference}. The two copies must decide an undecided node alike (INV-QD-517, AGENTS.md section 13b); ` +
          `edit both.`,
      );
    }
  }
  for (const plant of plants) {
    const found = axeJudgeDifference(plant.a, plant.b) !== undefined;
    if (found !== plant.differs) {
      failures += 1;
      console.error(
        `${JSON.stringify(plant.a)}  [axe-judge-copies-self-check] the comparison ${found ? "refused" : "accepted"} a planted ` +
          `${plant.what}, expected it to ${plant.differs ? "refuse" : "accept"} it.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// T-127-04 / CCR-QD-627 — a documented `qadi` command line never puts a credential on argv, because argv lands in shell history and
// `ps`. The CLI refuses it itself (`CredentialOnArgv`, `CredentialInUrl`); this holds the docs a user copies from to the same
// refusal: every `README.md` under `packages/` and `examples/`, and every `.md` and `.mdx` under
// `apps/website/src/content/docs/`. A `qadi` (or `npx @qadi/cli`) command of a fenced block or an inline code span is refused when its
// argv holds a `--header` naming one of the CLI's `CREDENTIAL_HEADERS` (read from `packages/cli/src/Credentials.ts`, so the two
// cannot drift) or a URL with userinfo. A header passed through `QADI_HEADERS` or `QADI_TOKEN`, and a variable filled by
// `read -rs`, is not on argv and is not read (`scripts/lib/credential-argv-scan.mjs`, from text, since the inputs are Markdown). A
// walk that finds no file or no `qadi` command is `[credential-on-argv-walk]`, and every run plants violations and accepted controls
// and fails `[credential-on-argv-self-check]` when the reading disagrees with one.
// ---------------------------------------------------------------------------
const CREDENTIAL_ARGV_SOURCE = "packages/cli/src/Credentials.ts";
const CREDENTIAL_ARGV_SKIP = new Set(["node_modules", "lib", "dist", ".next", "dist-dev", "dist-e2e", "island-dist", "test-results"]);
const credentialArgvDocs = (dir, accept) => {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    if (CREDENTIAL_ARGV_SKIP.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return credentialArgvDocs(path, accept);
    return accept(name) ? [path] : [];
  });
};
const credentialArgvPlants = [
  { what: "a `--header` naming Authorization", text: "```sh\nqadi tail https://api.example.test/__qadi --header 'Authorization: Bearer abc'\n```\n", forms: ["--header authorization"] },
  { what: "a `--header=` form naming a cookie", text: "```sh\nqadi tail https://x.test --header=Cookie:a=b\n```\n", forms: ["--header cookie"] },
  { what: "a credential header whose value is a shell variable, which the shell expands onto argv", text: '```sh\nqadi tail https://x.test --header "X-Api-Key: $KEY"\n```\n', forms: ["--header x-api-key"] },
  { what: "a credential header cased and padded", text: "```sh\nqadi tail https://x.test --header ' PROXY-Authorization : Basic x'\n```\n", forms: ["--header proxy-authorization"] },
  { what: "a credential header on a continuation line", text: "```sh\nqadi tail https://x.test \\\n  --header 'X-Auth-Token: t'\n```\n", forms: ["--header x-auth-token"] },
  { what: "a command run through npx", text: "```sh\nnpx @qadi/cli tail https://x.test --header 'Cookie: s=1'\n```\n", forms: ["--header cookie"] },
  { what: "a command in an inline code span", text: "Run `qadi tail https://x.test --header 'Authorization: Bearer t'` to read it.\n", forms: ["--header authorization"] },
  { what: "a URL with a password", text: "```sh\nqadi tail https://user:pw@api.example.test/__qadi\n```\n", forms: ["a URL with userinfo"] },
  { what: "a URL with a user and no password", text: "```sh\nqadi devtools https://token@api.example.test\n```\n", forms: ["a URL with userinfo"] },
  { what: "a credential after a command separator of another qadi command", text: "```sh\nqadi tail https://a.test && qadi tail https://b.test --header 'Cookie: x'\n```\n", forms: ["--header cookie"] },
  { what: "a header passed through QADI_HEADERS", text: "```sh\nQADI_HEADERS='Authorization: Bearer x' qadi tail https://x.test\n```\n", forms: [] },
  { what: "a token read without echo and exported", text: "```sh\nread -rs QADI_TOKEN && export QADI_TOKEN\nqadi tail https://x.test\n```\n", forms: [] },
  { what: "a plain header", text: "```sh\nqadi tail https://x.test --header 'X-Request-Id: 1' --header=Accept:text/plain\n```\n", forms: [] },
  { what: "a credential header on a command that is not qadi", text: "```sh\ncurl --header 'Authorization: Bearer x' https://x.test\n```\n", forms: [] },
  { what: "prose naming the flag and a header", text: "`--header` refuses `Authorization`; pass it through `QADI_TOKEN`.\n", forms: [] },
  { what: "an at-sign in a URL path, a package name and a config path", text: "```sh\nqadi tail https://x.test/a@b\nnpm i @qadi/core\nless ~/.config/qadi/headers\n```\n", forms: [] },
];
{
  const source = readFileSync(join(ROOT, CREDENTIAL_ARGV_SOURCE), "utf8");
  const declared = /export const CREDENTIAL_HEADERS = \[([^\]]*)\] as const;/.exec(source)?.[1];
  const names = [...(declared ?? "").matchAll(/"([^"]+)"/g)].map((match) => match[1] ?? "");
  if (names.length === 0) {
    failures += 1;
    console.error(`${CREDENTIAL_ARGV_SOURCE}  [credential-on-argv-names] holds no \`CREDENTIAL_HEADERS\` list the rule can read, so the docs are not judged.`);
  } else {
    const docs = [
      ...credentialArgvDocs(join(ROOT, "packages"), (name) => name === "README.md"),
      ...credentialArgvDocs(join(ROOT, "examples"), (name) => name === "README.md"),
      ...credentialArgvDocs(join(ROOT, "apps", "website", "src", "content", "docs"), (name) => /\.mdx?$/.test(name)),
    ].map((path) => relative(ROOT, path));
    let commands = 0;
    for (const rel of docs) {
      const text = readFileSync(join(ROOT, rel), "utf8");
      commands += qadiCommandCount(text);
      for (const { line, what } of credentialsOnArgv(text, names)) {
        failures += 1;
        console.error(
          `${rel}:${line}  [credential-on-argv] a documented \`qadi\` command puts a credential on argv (${what}): argv lands in shell history ` +
            `and \`ps\`, so a credential comes from \`QADI_TOKEN\` or \`QADI_HEADERS\` and nowhere else (AGENTS.md section 13c).`,
        );
      }
    }
    if (docs.length === 0 || commands === 0) {
      failures += 1;
      console.error(
        `docs  [credential-on-argv-walk] the walk found ${docs.length} file(s) and ${commands} \`qadi\` command(s), so there is nothing to judge.`,
      );
    }
    for (const plant of credentialArgvPlants) {
      const forms = credentialsOnArgv(plant.text, names).map(({ what }) => what);
      if (JSON.stringify(forms) !== JSON.stringify(plant.forms)) {
        failures += 1;
        console.error(
          `${JSON.stringify(plant.text)}  [credential-on-argv-self-check] the reading found ${JSON.stringify(forms)} in a planted ` +
            `${plant.what}, expected ${JSON.stringify(plant.forms)}.`,
        );
      }
    }
  }
}

if (failures > 0) {
  console.error(`\n${failures} house-style violation(s). See AGENTS.md.`);
  process.exit(1);
}

console.log(
  `house-style: ${sources.length} file(s) clean ` +
    `(${declaredSwitches} declared switch(es), ${typeTests.length} type-test file(s))`,
);
