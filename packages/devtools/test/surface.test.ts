/**
 * The interface of `@qadi/devtools`, as a list (ARCH-40, ADR-QD-047's amendment).
 *
 * The barrels name their exports, so the list of values below *is* the
 * interface a host crosses: the three feeds a shell builds in a scope and the
 * dock model over them, the simulation session, the host wiring the dock takes, and the timeline
 * readings, and the reading vocabulary the dock island paints from (ADR-QD-242). The stores'
 * engines and a screen's mechanics (form codecs, sweep planning, remedies, capture, replay's
 * seeding, gate grouping, lens geometry) are package-private.
 *
 * Changing the list is three deliberate edits, not one: the barrel line, a
 * `spec/overview.md` row (gate 13), and this file. The types are pinned by
 * `surface.tst.ts`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as ReactEntry from "../src/react/index.ts";
import * as ServerEntry from "../src/server/index.ts";
import * as Root from "../src/index.ts";

const ROOT_VALUES: ReadonlyArray<string> = [
  "AffectedSubject",
  "AskedRead",
  "CallsView",
  "ConnectionView",
  "DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS",
  "DEFAULT_PORT_CALL_CAPACITY",
  "DEFAULT_QUESTIONS_INTERVAL_MILLIS",
  "DEFAULT_TIMELINE_CAPACITY",
  "DiagnosticsStatus",
  "DiagnosticsWire",
  "DiffBase",
  "DiffLimit",
  "DisconnectCause",
  "DockExplanation",
  "DropTotal",
  "EvaluateAllOutcome",
  "Evicted",
  "ExportSource",
  "ExportedTest",
  "FAILURE_IS_NOT_A_DENIAL",
  "GateDecisionLink",
  "GatesView",
  "HydrationDropsView",
  "LensSnapshot",
  "MAX_INTERVAL_MILLIS",
  "MIN_INTERVAL_MILLIS",
  "NeverAsked",
  "NoSelection",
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
  "QuestionsView",
  "RawRecordJson",
  "RecordCalls",
  "RegistryRead",
  "RemediesGrant",
  "RemedyReport",
  "RemedyResult",
  "Selected",
  "SequenceMessage",
  "SourceState",
  "StoppedFeed",
  "StoreBound",
  "TimelineDecision",
  "TimelineDiff",
  "TimelineOrphan",
  "TimelineStatus",
  "TraceView",
  "WhyNot",
  "WhyNotBlocker",
  "WhyNotState",
  "WiringRead",
  "announcesStop",
  "applyFilters",
  "callsOf",
  "catalogueOf",
  "collectPortCalls",
  "countsOf",
  "coverageText",
  "decodeDiagnostics",
  "decodeStoredPins",
  "describeDrops",
  "describeTracePath",
  "displayOfGateState",
  "displayOfNodeStatus",
  "displayOfVerdict",
  "dockText",
  "dropTotal",
  "dropsBetween",
  "emptyTimeline",
  "encodeStoredPins",
  "entryKey",
  "environmentsOf",
  "erasedInputOf",
  "erasedText",
  "explanationAlert",
  "explanationFix",
  "explanationText",
  "explanationTopOf",
  "exportTest",
  "exportTestText",
  "fetchDiagnostics",
  "fetchRemediesGrant",
  "flattenTree",
  "gateDecisionLink",
  "gateLinkReason",
  "grantPath",
  "hasHydrated",
  "heldIndex",
  "heldValue",
  "hydrationActivity",
  "ingest",
  "ingestAll",
  "inspect",
  "inspectEntry",
  "isChanged",
  "isLocatable",
  "isNeverResolved",
  "isPicking",
  "isTruncated",
  "isUnfiltered",
  "locatableIds",
  "makeDiagnosticsFeed",
  "makeDiagnosticsRead",
  "makeDockModel",
  "makeExternalStore",
  "makeGatesFeed",
  "makeSimulationSession",
  "makeTimelineFeed",
  "mergeReading",
  "mergeSources",
  "neverAsked",
  "noFilters",
  "noStops",
  "pairedEntries",
  "pairsOf",
  "pickedOf",
  "pinsText",
  "policyDiff",
  "policyDiffPlan",
  "policyDiffText",
  "policyLabel",
  "portActivity",
  "rawRecordJson",
  "readOutcome",
  "recordStop",
  "redecidedGates",
  "roleSummary",
  "searchTextOf",
  "selectionOf",
  "sequenceOf",
  "sourceFromRecords",
  "sourceFromStream",
  "stoppedKey",
  "timelineDiff",
  "timelineDiffText",
  "traceText",
  "traceView",
  "unaccountedEntries",
  "unwiredHydration",
  "verdictOf",
  "verdictOfOutcome",
  "whyNot",
  "whyNotText",
  "wiringReport",
  "withheldSentence",
];

const REACT_VALUES: ReadonlyArray<string> = [
  "DiagnosticsStatus",
  "TimelineStatus",
  "useDiagnostics",
  "useSimulationSession",
  "useSimulationSnapshot",
  "useTimeline",
  "useTimelineStore",
];

const SERVER_VALUES: ReadonlyArray<string> = ["devtoolsServer"];

describe("@qadi/devtools' interface (ADR-QD-047, ADR-QD-099)", () => {
  it("the root exports exactly the feeds, the session, the host wiring and the timeline readings", () => {
    assert.deepStrictEqual(Object.keys(Root).sort(), [...ROOT_VALUES].sort());
  });

  it("the React entry exports exactly the dock and the stores' hooks", () => {
    assert.deepStrictEqual(Object.keys(ReactEntry).sort(), [...REACT_VALUES].sort());
  });

  it("the server entry exports exactly the server preset (ADR-QD-245)", () => {
    assert.deepStrictEqual(Object.keys(ServerEntry).sort(), [...SERVER_VALUES].sort());
  });
});
