/**
 * `--catalogue` (DVCLI-03, ADR-QD-249): a file read once through the `FileSystem` service, decoded strictly, and handed to the
 * served page; a refusal names the path and the stage and never a byte of the file (T-127-85).
 */
import { hasPermission, MAX_DECODE_DEPTH, permission } from "@qadi/core";
import { CATALOGUE_TEXT_BOUND, CatalogueWire, cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as PlatformError from "effect/PlatformError";
import * as Schema from "effect/Schema";
import * as CliError from "effect/cli/CliError";
import { CatalogueRefused, readCatalogue } from "../src/Files.ts";
import type { CatalogueStage } from "../src/Files.ts";
import { SESSION_HEADER } from "../src/IslandContract.ts";
import { fixtureUpstream } from "./support/FixtureUpstream.ts";
import { codeOf, fileOver, LoopbackListener, startDevtools } from "./support/RunningDevtools.ts";

/** A marker no refusal, line or log may repeat: it sits in every hostile text below. */
const MARKER = "marker-4c1e9b07";

const PATH = "/catalogue/qadi.json";

const viewer = { name: "viewer", permissions: [{ resource: "doc", action: "read" }], inherits: [] };
const editor = { name: "editor", permissions: [{ resource: "doc", action: "write" }], inherits: [viewer] };
const GOOD = Schema.encodeSync(CatalogueWire)({
  version: 1,
  policies: { "doc-read": hasPermission(permission("doc", "read")) },
  roles: [editor],
});
const GOOD_TEXT = JSON.stringify(GOOD);

/** Text each stage refuses, every one carrying {@link MARKER}. */
const HOSTILE: ReadonlyArray<{ readonly stage: CatalogueStage; readonly text: string }> = [
  { stage: "NotJson", text: `${MARKER} is not json` },
  { stage: "TooDeep", text: `${"[".repeat(MAX_DECODE_DEPTH + 2)}"${MARKER}"${"]".repeat(MAX_DECODE_DEPTH + 2)}` },
  { stage: "Malformed", text: JSON.stringify({ version: 1, policies: {}, roles: [], leak: MARKER }) },
  { stage: "TooLong", text: `${MARKER}${" ".repeat(CATALOGUE_TEXT_BOUND)}` },
];

const reading = (text: string) =>
  readCatalogue(PATH).pipe(
    Effect.provide(FileSystem.layerNoop({ readFileString: () => Effect.succeed(text) })),
    Effect.exit,
  );

const messageOf = (failure: unknown): string =>
  Predicate.hasProperty(failure, CliError.userMessage) ? String(failure[CliError.userMessage]) : "";

describe("readCatalogue", () => {
  it.effect("reads a good file into the wire form the page decodes", () =>
    Effect.gen(function* () {
      const exit = yield* reading(GOOD_TEXT);
      expect(Exit.isSuccess(exit) ? Schema.encodeSync(CatalogueWire)(exit.value) : exit).toEqual(GOOD);
    }),
  );

  it.effect("reads an empty catalogue", () =>
    Effect.gen(function* () {
      const exit = yield* reading(JSON.stringify({ version: 1, policies: {}, roles: [] }));
      expect(Exit.isSuccess(exit) ? exit.value : exit).toEqual({ version: 1, policies: {}, roles: [] });
    }),
  );

  it.effect.each(HOSTILE)("refuses a $stage file by its stage, with no byte of the file in the refusal", ({ stage, text }) =>
    Effect.gen(function* () {
      const failure = Option.getOrUndefined(Exit.findErrorOption(yield* reading(text)));
      expect(failure).toBeInstanceOf(CatalogueRefused);
      expect(failure).toMatchObject({ path: PATH, stage });
      expect(messageOf(failure)).toBe(cliText.startup.catalogue(PATH, stage));
      expect(JSON.stringify(failure)).not.toContain(MARKER);
      expect(String(failure)).not.toContain(MARKER);
      expect(messageOf(failure)).not.toContain(MARKER);
    }),
  );

  it.effect("refuses a file that cannot be read as Unreadable, and repeats nothing of the system's message", () =>
    Effect.gen(function* () {
      const exit = yield* readCatalogue(PATH).pipe(
        Effect.provide(
          FileSystem.layerNoop({
            readFileString: () =>
              Effect.fail(
                PlatformError.systemError({ _tag: "NotFound", module: "FileSystem", method: "readFileString", description: MARKER }),
              ),
          }),
        ),
        Effect.exit,
      );
      const failure = Option.getOrUndefined(Exit.findErrorOption(exit));
      expect(failure).toMatchObject({ _tag: "CatalogueRefused", path: PATH, stage: "Unreadable" });
      expect(JSON.stringify(failure) + String(failure) + messageOf(failure)).not.toContain(MARKER);
    }),
  );
});

describe("qadi devtools --catalogue", () => {
  it.live("hands the page the catalogue in its configuration, beside the upstream labels", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const run = yield* startDevtools(
          fixture,
          ["--catalogue", PATH],
          undefined,
          LoopbackListener,
          fixture.fetchLayer,
          fileOver(PATH, GOOD_TEXT),
        );
        yield* run.until(() => run.out().length === 1);
        const served = /at (http:\/\/127\.0\.0\.1:\d+)\/#s=([A-Za-z0-9_-]{43}) /.exec(run.out()[0] ?? "");
        const config = yield* Effect.promise(() =>
          fetch(`${served?.[1]}/qadi-cli/config`, { headers: { [SESSION_HEADER]: served?.[2] ?? "" } }).then((response) =>
            response.json(),
          ),
        );
        expect(config).toEqual({ upstreams: [{ label: fixture.text }], catalogue: GOOD });
        yield* run.stop;
      }),
    ),
  );

  it.live.each(HOSTILE)("exits 2 for a $stage file, names the stage, asks no upstream and prints no byte of the file", ({ stage, text }) =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const run = yield* startDevtools(
          fixture,
          ["--catalogue", PATH],
          undefined,
          LoopbackListener,
          fixture.fetchLayer,
          fileOver(PATH, text),
        );
        const exit = yield* run.exit;
        expect(codeOf(exit)).toBe(2);
        const failure = Option.getOrUndefined(Exit.findErrorOption(exit));
        expect(failure).toBeInstanceOf(CatalogueRefused);
        expect(failure).toMatchObject({ path: PATH, stage });
        expect(messageOf(failure)).toBe(cliText.startup.catalogue(PATH, stage));
        expect(fixture.requests).toHaveLength(0);
        const printed = [...run.out(), ...run.err(), ...(yield* run.consoleLines).map(String), JSON.stringify(failure), String(failure)];
        expect(printed.join("\n")).not.toContain(MARKER);
        expect(run.out()).toEqual([]);
      }),
    ),
  );

  it.live("exits 2 as Unreadable for a path that names no file", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const missing = "/qadi-no-such-directory/catalogue.json";
        const run = yield* startDevtools(fixture, ["--catalogue", missing]);
        const exit = yield* run.exit;
        expect(codeOf(exit)).toBe(2);
        expect(Option.getOrUndefined(Exit.findErrorOption(exit))).toMatchObject({ _tag: "CatalogueRefused", path: missing, stage: "Unreadable" });
        expect(fixture.requests).toHaveLength(0);
      }),
    ),
  );
});
