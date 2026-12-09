/**
 * Export as a test, as view state: the session that runs `exportTest` for one source at a time, and the pure
 * function that turns what it holds into what the export block shows (ADR-QD-247, DVPOL-02, BEH-QD-1003).
 *
 * The session runs in the caller's scope and holds `Preparing`, `Ready` or `Failed` for the last source it was
 * asked about, with the host's catalogue as it stood when the export began, so a `configure` that names another
 * catalogue is used by the next export and never rewrites a text already shown. A new request interrupts the one in
 * flight. It holds no decision: the text, whether it reproduces its recorded outcome and what was left out are
 * `exportTest`'s answer, and every sentence is `exportTestText`'s (INV-QD-478). The block's lines are chosen here from
 * that answer and the source, so the renderer paints them and counts nothing.
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Predicate from "effect/Predicate";
import { ExportSource, exportTest, exportTestText, makeExternalStore, verdictOf } from "@qadi/devtools";
import type { ExportPlaceholder, ExportedTest, Pin, PinBadge, ReadableStore, TestExportCatalog, TimelineEntry } from "@qadi/devtools";
import type { CopyResult } from "../Clipboard.ts";
import { COPY_VIEWS } from "./InspectorView.ts";
import type { CopyView } from "./InspectorView.ts";

/** Where an export is: being written, written, or unable to be. */
export type TestExportPhase = Data.TaggedEnum<{
  Preparing: {};
  Ready: { readonly exported: ExportedTest };
  Failed: { readonly reason: string };
}>;

/** Constructors and guards for {@link TestExportPhase}. */
export const TestExportPhase = Data.taggedEnum<TestExportPhase>();

/** The last request: its source (compared by identity), the catalogue its export used and where it is. */
export interface HeldExport {
  readonly source: ExportSource | undefined;
  readonly catalog: TestExportCatalog | undefined;
  readonly phase: TestExportPhase;
}

/** What a renderer reads and commands. */
export interface TestExportSession {
  readonly state: ReadableStore<HeldExport>;
  /** Starts the export of `source`, interrupting the one in flight; its answer replaces the held state. */
  readonly request: (source: ExportSource) => void;
}

/** What the session needs of its mount: the catalogue as the host last handed it, read when an export starts. */
export interface TestExportOptions {
  readonly catalog: () => TestExportCatalog | undefined;
}

const NOTHING_HELD: HeldExport = Object.freeze({ source: undefined, catalog: undefined, phase: TestExportPhase.Preparing() });

/** Builds the session in the caller's scope; closing the scope interrupts the export in flight. */
export const makeTestExportSession = Effect.fn("qadi.devtoolsUi.makeTestExportSession")(function* (options: TestExportOptions) {
  const held = makeExternalStore<HeldExport>(NOTHING_HELD);
  let running: Fiber.Fiber<void> | undefined;
  let closed = false;
  const stop = (): void => {
    if (running !== undefined) Effect.runFork(Fiber.interrupt(running));
    running = undefined;
  };
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => {
      closed = true;
      stop();
    }),
  );
  const session: TestExportSession = {
    state: { subscribe: held.subscribe, getSnapshot: held.getSnapshot },
    request: (source) => {
      if (closed) return;
      stop();
      const catalog = options.catalog();
      held.set({ source, catalog, phase: TestExportPhase.Preparing() });
      // An answer of a request this one has since replaced is not the current source's.
      const settle = (phase: TestExportPhase): void => {
        if (held.getSnapshot().source === source) held.set({ source, catalog, phase });
      };
      running = Effect.runFork(
        exportTest(source, { catalog }).pipe(
          Effect.matchCause({
            onSuccess: (exported) => settle(TestExportPhase.Ready({ exported })),
            onFailure: (cause) => {
              const failure = Cause.squash(cause);
              settle(TestExportPhase.Failed({ reason: Predicate.isError(failure) ? failure.message : String(failure) }));
            },
          }),
        ),
      );
    },
  };
  return session;
});

/** The word a case's outcome is called by in the reproduces and skipped lines. */
export type VerdictWord = Parameters<typeof exportTestText.reproduces>[0];

/** The verdict word of a logged entry, or `undefined` for one with no outcome to name (an orphan). */
export const entryVerdictWord = (entry: TimelineEntry): VerdictWord | undefined => {
  const verdict = verdictOf(entry);
  return verdict === "Allow" ? "allow" : verdict === "Deny" ? "deny" : verdict === "Error" ? "failure" : undefined;
};

/** The verdict word of a pin: what it asserts, else what the dock's own run of it gave. */
export const pinVerdictWord = (pin: Pin, badge: PinBadge): VerdictWord | undefined => {
  if (pin.expectation !== undefined) return pin.expectation === "Allow" ? "allow" : "deny";
  return badge._tag === "Allowed" ? "allow" : badge._tag === "Denied" ? "deny" : badge._tag === "Failed" ? "failure" : undefined;
};

/** What a panel paints for one source. */
export type BlockView = Data.TaggedEnum<{
  /** The export has not answered for this source yet. */
  Preparing: { readonly sentence: string };
  /** The export could not be run at all. */
  Failed: { readonly sentence: string };
  /** The source has no test to write; only the sentence shows, with no block and no buttons. */
  NotExportable: { readonly sentence: string };
  Block: {
    readonly lead: string;
    readonly policy: ReadonlyArray<string>;
    readonly placeholders: ReadonlyArray<{ readonly name: string; readonly rest: string }> | undefined;
    readonly heading: string;
    readonly reproduces: { readonly text: string; readonly tone: "muted" | "warn" } | undefined;
    readonly blockLabel: string;
    readonly text: string;
  };
}>;

/** Constructors and guards for {@link BlockView}. */
export const BlockView = Data.taggedEnum<BlockView>();

/** What the polite region and the view say when the export itself failed. */
export const failedSentence = (reason: string): string => `The test could not be prepared: ${reason}`;

const HASH = /^[0-9a-f]{8}$/;

/** The name and hash a record's `policyRef` carries, as `exportTest` reads them; `undefined` for a ref the catalogue form cannot use. */
const declaredOf = (ref: string | undefined): { readonly name: string; readonly hash: string } | undefined => {
  if (ref === undefined) return undefined;
  const at = ref.lastIndexOf("#");
  const hash = ref.slice(at + 1);
  return at > 0 && HASH.test(hash) ? { name: ref.slice(0, at), hash } : undefined;
};

const pinPolicyLine = (pin: Pin, catalog: TestExportCatalog | undefined): string | undefined =>
  pin.policy._tag === "Inline"
    ? exportTestText.embeddedPolicy
    : catalog === undefined
      ? undefined
      : exportTestText.declaredPolicy(catalog.module, pin.policy.name, HASH.test(pin.policy.pinnedAt) ? pin.policy.pinnedAt : undefined);

/**
 * The muted lines that say how the text reaches its policy: embedded as JSON, or imported by name from the host's catalogue.
 *
 * A suite names each distinct form once. The rule is `exportTest`'s own (a name and an eight-hex hash in a record's
 * `policyRef` with a catalogue given; a named pin with one), restated because the answer does not carry it.
 */
export const policyLines = (source: ExportSource, catalog: TestExportCatalog | undefined): ReadonlyArray<string> =>
  ExportSource.$match(source, {
    Decision: ({ entry }) => {
      const declared = entry._tag === "TimelineDecision" ? declaredOf(entry.decision.policyRef) : undefined;
      return [
        catalog !== undefined && declared !== undefined
          ? exportTestText.declaredPolicy(catalog.module, declared.name, declared.hash)
          : exportTestText.embeddedPolicy,
      ];
    },
    Pin: ({ pin }) => [pinPolicyLine(pin, catalog)].filter(Predicate.isNotUndefined),
    Pins: ({ pins }) => [
      ...new Set(pins.filter((pin) => pin.expectation !== undefined).flatMap((pin) => [pinPolicyLine(pin, catalog)].filter(Predicate.isNotUndefined))),
    ],
  });

/**
 * What the panel for `source` paints now.
 *
 * `verdict` names the outcome a single case reproduces or fails to, and a suite has none: its cases each carry their own
 * note and `.skip` in the text, so a suite shows no one reproduces line. A held state for another source reads as
 * `Preparing`, so a panel never shows the last source's text for a source whose request has not begun.
 */
export const blockView = (held: HeldExport, source: ExportSource, verdict: VerdictWord | undefined): BlockView => {
  if (held.source !== source) return BlockView.Preparing({ sentence: exportTestText.preparing });
  return TestExportPhase.$match(held.phase, {
    Preparing: () => BlockView.Preparing({ sentence: exportTestText.preparing }),
    Failed: ({ reason }) => BlockView.Failed({ sentence: failedSentence(reason) }),
    Ready: ({ exported }) => exportedView(exported, source, held.catalog, verdict),
  });
};

const exportedView = (exported: ExportedTest, source: ExportSource, catalog: TestExportCatalog | undefined, verdict: VerdictWord | undefined): BlockView => {
  if (exported._tag === "NotExportable") return BlockView.NotExportable({ sentence: exportTestText.notExportable(source._tag, exported.reason) });
  return BlockView.Block({
    lead: exportTestText.lead(source._tag),
    policy: policyLines(source, catalog),
    placeholders: exported.placeholders.length === 0 ? undefined : exported.placeholders.map((one) => placeholderLine(one)),
    heading: exportTestText.placeholdersHeading,
    reproduces:
      verdict === undefined
        ? undefined
        : exported.reproduces
          ? { text: exportTestText.reproduces(verdict), tone: "muted" }
          : { text: exportTestText.skipped(verdict), tone: "warn" },
    blockLabel: exportTestText.blockName(source._tag),
    text: exported.text,
  });
};

/** A placeholder line split after its identifier, which the panel draws as code. */
const placeholderLine = (placeholder: ExportPlaceholder): { readonly name: string; readonly rest: string } => ({
  name: placeholder.name,
  rest: exportTestText.placeholder(placeholder).slice(placeholder.name.length),
});

/** What a suite's export left out, as one line, or `undefined` when it left nothing out or is not the held suite. */
export const leftOutLine = (held: HeldExport, source: ExportSource): string | undefined => {
  if (held.source !== source || held.phase._tag !== "Ready" || held.phase.exported._tag !== "Exported") return undefined;
  const line = exportTestText.leftOut(held.phase.exported.left);
  return line === "" ? undefined : line;
};

/** How a copy's result reads in the export block: the export's sentence in the Raw JSON view's tone. */
export const exportCopyView = (result: CopyResult): CopyView => ({ sentence: exportTestText.copyResult(result), tone: COPY_VIEWS[result].tone });
