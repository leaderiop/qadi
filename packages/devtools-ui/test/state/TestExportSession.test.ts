/**
 * Export as a test as view state (ADR-QD-247, DVPOL-02, BEH-QD-1003): the session that runs `exportTest` for one source
 * at a time, and the pure function that turns what it holds into the lines the block paints.
 */
import { describe, expect, it, vi } from "vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";
import { ExportSource, ExportedTest, PinBadge, PinUnresolvedReason, emptyTimeline, exportTest, exportTestText, ingestAll } from "@qadi/devtools";
import { hasRole, policyHashOf } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { TestExportCatalog, TimelineEntry } from "@qadi/devtools";
import {
  BlockView,
  TestExportPhase,
  blockView,
  entryVerdictWord,
  exportCopyView,
  failedSentence,
  leftOutLine,
  makeTestExportSession,
  pinVerdictWord,
  policyLines,
} from "../../src/state/TestExportSession.ts";
import type { HeldExport, TestExportSession } from "../../src/state/TestExportSession.ts";
import { aPin } from "../support/pinFixtures.ts";
import { decisionRecord, failedRecord, obligationRecord } from "../support/records.ts";

const entryOf = (...records: Parameters<typeof ingestAll>[1]): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), records).entries;
  if (entry === undefined) throw new Error("expected an entry");
  return entry;
};

const CATALOG: TestExportCatalog = { module: "./policies.ts", exportName: "policies" };

/** A session in its own scope, closed after `body`. */
const withSession = <A>(
  catalog: () => TestExportCatalog | undefined,
  body: (session: TestExportSession) => Promise<A>,
  declared: () => Readonly<Record<string, Policy>> | undefined = () => undefined,
): Promise<A> =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const session = yield* makeTestExportSession({ catalog, declared });
        return yield* Effect.promise(() => body(session));
      }),
    ),
  );

const ready = (held: HeldExport): ExportedTest => {
  if (held.phase._tag !== "Ready") throw new Error(`expected Ready, got ${held.phase._tag}`);
  return held.phase.exported;
};

describe("the export session (DVPOL-02)", () => {
  it("holds Preparing for the source it was asked about, then Ready with exactly exportTest's answer", async () => {
    const source = ExportSource.Decision({ entry: entryOf(decisionRecord()) });
    const expected = await Effect.runPromise(exportTest(source));
    await withSession(
      () => undefined,
      async (session) => {
        session.request(source);
        expect(session.state.getSnapshot().source).toBe(source);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Ready"));
        expect(ready(session.state.getSnapshot())).toEqual(expected);
      },
    );
  });

  it("holds the catalogue the export began with, read when it starts, so a later configure is used by the next export", async () => {
    let catalog: TestExportCatalog | undefined = undefined;
    const source = ExportSource.Decision({ entry: entryOf(decisionRecord({ policyRef: "docs#0123abcd" })) });
    await withSession(
      () => catalog,
      async (session) => {
        session.request(source);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Ready"));
        const embedded = session.state.getSnapshot();
        expect(embedded.catalog).toBeUndefined();
        catalog = CATALOG;
        expect(session.state.getSnapshot()).toBe(embedded);
        session.request(source);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Ready"));
        expect(session.state.getSnapshot().catalog).toBe(CATALOG);
        expect(ready(session.state.getSnapshot())).not.toEqual(ready(embedded));
      },
    );
  });

  it("reads the declared policies when an export starts, so a named pin is written once its name resolves", async () => {
    const pin = aPin();
    const body = pin.policy._tag === "Inline" ? pin.policy.policy : hasRole("a");
    const named = ExportSource.Pin({ pin: { ...pin, expectation: "Allow" as const, policy: { _tag: "Named" as const, name: "docs", pinnedAt: "0123abcd" } } });
    let declared: Readonly<Record<string, Policy>> | undefined = undefined;
    await withSession(
      () => CATALOG,
      async (session) => {
        session.request(named);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Ready"));
        expect(ready(session.state.getSnapshot())).toEqual({ _tag: "NotExportable", reason: "PolicyUnresolved" });
        declared = { docs: body };
        session.request(named);
        await vi.waitFor(() => expect(ready(session.state.getSnapshot())._tag).toBe("Exported"));
      },
      () => declared,
    );
  });

  it("replaces the export in flight: only the last request's source is ever held as answered", async () => {
    const first = ExportSource.Decision({ entry: entryOf(decisionRecord({ evaluationId: "ev-first" })) });
    const second = ExportSource.Decision({ entry: entryOf(decisionRecord({ evaluationId: "ev-second" })) });
    await withSession(
      () => undefined,
      async (session) => {
        session.request(first);
        session.request(second);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Ready"));
        expect(session.state.getSnapshot().source).toBe(second);
        expect(ready(session.state.getSnapshot())).toMatchObject({ _tag: "Exported" });
        const held = ready(session.state.getSnapshot());
        expect(held._tag === "Exported" && held.text.includes("ev-second")).toBe(true);
      },
    );
  });

  it("holds Failed with the reason when the export itself dies, and never calls it a refusal", async () => {
    const entry = entryOf(decisionRecord());
    const dying = Object.create(entry, {
      decision: {
        get: () => {
          throw new Error("the record could not be read");
        },
      },
    });
    const source = ExportSource.Decision({ entry: dying });
    await withSession(
      () => undefined,
      async (session) => {
        session.request(source);
        await vi.waitFor(() => expect(session.state.getSnapshot().phase._tag).toBe("Failed"));
        expect(session.state.getSnapshot().phase).toEqual(TestExportPhase.Failed({ reason: "the record could not be read" }));
      },
    );
  });

  it("answers nothing after its scope closes", async () => {
    const source = ExportSource.Decision({ entry: entryOf(decisionRecord()) });
    const session = await Effect.runPromise(
      Effect.gen(function* () {
        const scope = yield* Scope.make();
        const made = yield* Scope.provide(makeTestExportSession({ catalog: () => undefined, declared: () => undefined }), scope);
        yield* Scope.close(scope, Exit.void);
        return made;
      }),
    );
    session.request(source);
    expect(session.state.getSnapshot().source).toBeUndefined();
  });
});

describe("what the block shows (DVPOL-02)", () => {
  const decision = (policyRef?: string): ExportSource =>
    ExportSource.Decision({ entry: entryOf(decisionRecord(policyRef === undefined ? {} : { policyRef })) });

  it("is Preparing for a source the session has not answered, whatever it holds for another", () => {
    const held: HeldExport = { source: decision(), catalog: undefined, phase: TestExportPhase.Preparing() };
    expect(blockView(held, decision(), "allow")).toEqual(BlockView.Preparing({ sentence: "Preparing the test." }));
    expect(blockView({ ...held, source: undefined }, decision(), "allow")._tag).toBe("Preparing");
  });

  it("words a failure of the export as one sentence", () => {
    const source = decision();
    const held: HeldExport = { source, catalog: undefined, phase: TestExportPhase.Failed({ reason: "boom" }) };
    expect(blockView(held, source, "allow")).toEqual(BlockView.Failed({ sentence: failedSentence("boom") }));
  });

  it("shows only the sentence for an orphan and for a withheld record, with the source's own noun", async () => {
    const orphan = ExportSource.Decision({ entry: entryOf(obligationRecord()) });
    const held: HeldExport = {
      source: orphan,
      catalog: undefined,
      phase: TestExportPhase.Ready({ exported: await Effect.runPromise(exportTest(orphan)) }),
    };
    expect(blockView(held, orphan, undefined)).toEqual(
      BlockView.NotExportable({ sentence: "This decision cannot be exported as a test: only an obligation outcome arrived for this row." }),
    );
  });

  it("paints a decision's block from the answer: lead, the embedded line, the label, the text, and a reproduces line in its verdict word", async () => {
    const source = decision();
    const exported = await Effect.runPromise(exportTest(source));
    const view = blockView({ source, catalog: undefined, phase: TestExportPhase.Ready({ exported }) }, source, "allow");
    if (view._tag !== "Block" || exported._tag !== "Exported") throw new Error("expected a block");
    expect(view.lead).toBe(exportTestText.lead("Decision"));
    expect(view.policy).toEqual([exportTestText.embeddedPolicy]);
    expect(view.blockLabel).toBe("Exported test for this decision");
    expect(view.text).toBe(exported.text);
    expect(view.reproduces).toEqual(
      exported.reproduces ? { text: exportTestText.reproduces("allow"), tone: "muted" } : { text: exportTestText.skipped("allow", exported.placeholders.length > 0), tone: "warn" },
    );
  });

  it("splits each placeholder line after its identifier, so the identifier can be drawn as code and the line reads whole", async () => {
    // A seed that reproduces the record leaves nothing unseeded, so the placeholder is the value the redaction erased.
    const source = ExportSource.Decision({
      entry: entryOf(decisionRecord({ resource: { id: "doc-1" }, erased: { text: 1, paths: ["note"] } })),
    });
    const exported = await Effect.runPromise(exportTest(source));
    if (exported._tag !== "Exported") throw new Error("expected an export");
    const view = blockView({ source, catalog: undefined, phase: TestExportPhase.Ready({ exported }) }, source, "allow");
    if (view._tag !== "Block" || view.placeholders === undefined) throw new Error("expected placeholders");
    expect(view.placeholders.map(({ name, rest }) => `${name}${rest}`)).toEqual(exported.placeholders.map((one) => exportTestText.placeholder(one)));
  });

  it("states the warn skip line for a case that does not reproduce, and no line without a verdict word", async () => {
    const source = ExportSource.Decision({ entry: entryOf(failedRecord()) });
    const exported: ExportedTest = exportedWith(false);
    const held: HeldExport = { source, catalog: undefined, phase: TestExportPhase.Ready({ exported }) };
    expect(blockView(held, source, "failure")).toMatchObject({ reproduces: { text: exportTestText.skipped("failure", false), tone: "warn" } });
    expect(blockView(held, source, undefined)).toMatchObject({ reproduces: undefined });
  });
});

/** An export answer with nothing in it but whether it reproduces; the block reads only those fields. */
const exportedWith = (reproduces: boolean, left = { noExpectation: 0, unresolved: 0 }): ExportedTest =>
  ExportedTest.Exported({ text: "text", placeholders: [], left, reproduces, policies: [] });

describe("how the policy is reached (DVPOL-02)", () => {
  const entryWith = (policyRef?: string): ExportSource =>
    ExportSource.Decision({ entry: entryOf(decisionRecord(policyRef === undefined ? {} : { policyRef })) });

  /** The lines the block states for an export of `source`, read from exportTest's own answer. */
  const linesOf = async (source: ExportSource, options?: Parameters<typeof exportTest>[1]): Promise<ReadonlyArray<string>> => {
    const exported = await Effect.runPromise(exportTest(source, options));
    if (exported._tag !== "Exported") throw new Error("expected an export");
    return policyLines(exported);
  };

  it("says embedded for a decision with no catalogue, or no name and hash in its ref", async () => {
    expect(await linesOf(entryWith("docs#0123abcd"))).toEqual([exportTestText.embeddedPolicy]);
    expect(await linesOf(entryWith(), { catalog: CATALOG })).toEqual([exportTestText.embeddedPolicy]);
    expect(await linesOf(entryWith("docs#not-a-hash"), { catalog: CATALOG })).toEqual([exportTestText.embeddedPolicy]);
  });

  it("says imported by name, with the revision, for a decision whose ref carries a name and hash and a catalogue", async () => {
    expect(await linesOf(entryWith("docs#0123abcd"), { catalog: CATALOG })).toEqual([
      exportTestText.declaredPolicy("./policies.ts", "docs", "0123abcd"),
    ]);
  });

  it("agrees with the text exportTest writes: the catalogue line exactly when the text imports from the catalogue's module", async () => {
    for (const [ref, catalog] of [
      ["docs#0123abcd", CATALOG],
      ["docs#0123abcd", undefined],
      [undefined, CATALOG],
      ["docs#zzzz", CATALOG],
    ] as const) {
      const exported = await Effect.runPromise(exportTest(entryWith(ref), { catalog }));
      if (exported._tag !== "Exported") throw new Error("expected an export");
      const [line] = policyLines(exported);
      expect(line === exportTestText.embeddedPolicy).toBe(!exported.text.includes(`from "${CATALOG.module}"`));
    }
  });

  it("names a pin by what its export did: an inline body is embedded, and a named pin is imported when a catalogue is given", async () => {
    const pin = { ...aPin(), expectation: "Allow" as const };
    expect(await linesOf(ExportSource.Pin({ pin }), { catalog: CATALOG })).toEqual([exportTestText.embeddedPolicy]);
    const named = { ...pin, policy: { _tag: "Named" as const, name: "docs", pinnedAt: "0123abcd" } };
    const declared = { docs: pin.policy._tag === "Inline" ? pin.policy.policy : hasRole("a") };
    const hash = Option.getOrThrow(policyHashOf(declared.docs));
    expect(await linesOf(ExportSource.Pin({ pin: named }), { catalog: CATALOG, declared })).toEqual([
      exportTestText.declaredPolicy("./policies.ts", "docs", hash),
    ]);
    // With no catalogue the resolved body is embedded, and a name the declared policies lack has no export to word.
    expect(await linesOf(ExportSource.Pin({ pin: named }), { declared })).toEqual([exportTestText.embeddedPolicy]);
    const refused = await Effect.runPromise(exportTest(ExportSource.Pin({ pin: named }), { catalog: CATALOG }));
    expect(refused).toEqual({ _tag: "NotExportable", reason: "PolicyUnresolved" });
  });

  it("names each distinct form of a suite once, over the asserted pins only", async () => {
    const pin = { ...aPin(), expectation: "Allow" as const };
    const body = pin.policy._tag === "Inline" ? pin.policy.policy : hasRole("a");
    const named = { ...pin, id: 2, policy: { _tag: "Named" as const, name: "docs", pinnedAt: "0123abcd" } };
    const { expectation: _none, ...bare } = aPin();
    const unasserted = { ...bare, id: 3, policy: { _tag: "Named" as const, name: "other", pinnedAt: "89abcdef" } };
    const lines = await linesOf(ExportSource.Pins({ pins: [pin, { ...pin, id: 4 }, named, unasserted] }), {
      catalog: CATALOG,
      declared: { docs: body, other: body },
    });
    expect(lines).toEqual([exportTestText.embeddedPolicy, exportTestText.declaredPolicy("./policies.ts", "docs", Option.getOrThrow(policyHashOf(body)))]);
  });
});

describe("the verdict word and the left-out line (DVPOL-02)", () => {
  it("names a logged outcome allow, deny or failure, and an orphan nothing", () => {
    expect(entryVerdictWord(entryOf(decisionRecord()))).toBe("allow");
    expect(entryVerdictWord(entryOf(failedRecord()))).toBe("failure");
    expect(entryVerdictWord(entryOf(obligationRecord()))).toBeUndefined();
  });

  it("names a pin by its expectation, else by its own run, and an unresolved or pending one nothing", () => {
    const { expectation: _asserted, ...pin } = aPin();
    const allowed = PinBadge.Allowed({ fields: undefined, obligations: [] });
    expect(pinVerdictWord({ ...pin, expectation: "Deny" }, allowed)).toBe("deny");
    expect(pinVerdictWord({ ...pin, expectation: "Allow" }, PinBadge.Denied())).toBe("allow");
    expect(pinVerdictWord(pin, allowed)).toBe("allow");
    expect(pinVerdictWord(pin, PinBadge.Denied())).toBe("deny");
    expect(pinVerdictWord(pin, PinBadge.Failed({ error: "MissingResource" }))).toBe("failure");
    expect(pinVerdictWord(pin, PinBadge.Pending())).toBeUndefined();
    expect(pinVerdictWord(pin, PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "docs" }) }))).toBeUndefined();
  });

  it("is the export's left-out words for the held suite, and nothing when none was left out or another source is held", () => {
    const suite = ExportSource.Pins({ pins: [] });
    const left = (noExpectation: number, unresolved: number): HeldExport => ({
      source: suite,
      catalog: undefined,
      phase: TestExportPhase.Ready({ exported: exportedWith(true, { noExpectation, unresolved }) }),
    });
    expect(leftOutLine(left(1, 0), suite)).toBe("1 pin has no expectation and was left out.");
    expect(leftOutLine(left(0, 0), suite)).toBeUndefined();
    expect(leftOutLine(left(1, 0), ExportSource.Pins({ pins: [] }))).toBeUndefined();
  });

  it("copy results read in the export's words and the Raw JSON view's tones", () => {
    expect(exportCopyView("Copied")).toEqual({ sentence: "Test copied.", tone: "muted" });
    expect(exportCopyView("Unavailable").tone).toBe("warn");
    expect(exportCopyView("Refused").sentence).toBe(exportTestText.copyResult("Refused"));
  });
});
