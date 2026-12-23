/**
 * The types of `@qadi/devtools`' interface (ARCH-40, ADR-QD-047's amendment).
 *
 * Every public type is importable from its entry point (the re-export below
 * fails to compile for a name that is not there), and a representative private
 * name from each private module is refused, since out of the barrel means not
 * importable (ADR-QD-099). The values are pinned by `surface.test.ts`.
 */
import type * as Effect from "effect/Effect";
import type * as HashMap from "effect/HashMap";
import type * as Headers from "effect/http/Headers";
import type * as HttpClient from "effect/http/HttpClient";
import type * as Layer from "effect/Layer";
import type * as Result from "effect/Result";
import type * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import { expect, test } from "tstyche";
import type * as Arr from "effect/Array";
import type {
  DecisionSink,
  EvaluationOutcome,
  GapCount,
  GateInstance,
  GateRegistry,
  Permission,
  Policy,
  PortName,
  Question,
  Redaction,
  Role,
  SinkRecord,
} from "@qadi/core";
import type { DecisionStreamOptions, DevtoolsCorsOptions, DevtoolsRoute } from "@qadi/http";
import {
  COMMAND_INDEX_BOUND,
  CausedBy,
  causedBy,
  cliText,
  describeDrops,
  dropTotal,
  explanationTopOf,
  fetchDiagnostics,
  accessMatrix,
  applyFaults,
  faultsText,
  sandboxLayer,
  sandboxText,
  fetchGrant,
  gateDecisionLink,
  gateLinkReason,
  grantsOf,
  isPicking,
  logLine,
  makeDiagnosticsFeed,
  makeDiagnosticsRead,
  makeDockModel,
  makeGatesFeed,
  makeTimelineFeed,
  matrixPlan,
  matrixText,
  pickedOf,
  rawRecordJson,
  redecidedGates,
  runPins,
  simulate,
  staleReasonsOf,
  wayIn,
  whoCan,
  whoCanPlan,
  whoCanRun,
  whoCanText,
  whyNotOf,
  type AskedQuestionLike,
  type AffectedSubject,
  type CallRow,
  type CardTone,
  type ChangeKind,
  type ConnectionView,
  type CoverageSource,
  type CoverageStore,
  type DiffLimit,
  type Deployment,
  type Diagnostics,
  type DiagnosticsFeed,
  type DiagnosticsOptions,
  type DiagnosticsReadOptions,
  type DiagnosticsReading,
  type DiagnosticsReadout,
  type DisplayState,
  type DockExplanation,
  type DockModel,
  type DockModelInputs,
  type DockModelOptions,
  type DockSession,
  type DropLedger,
  type DropTotal,
  type ExplanationText,
  type ExplorerSession,
  type ExplorerSnapshot,
  type ExplorerView,
  type EvaluationRow,
  type ExportPlaceholder,
  type ExportSource,
  type ExportedTest,
  type ExternalStore,
  type FaultSet,
  type FaultsSession,
  type FaultsText,
  type FetchDiagnosticsOptions,
  type GateDecisionLink,
  type GatesFeed,
  type GatesSnapshot,
  type HeldChoiceStore,
  type HydrationView,
  type ImpactReplaySession,
  type ImpactReplayState,
  type CliText,
  type LensSession,
  type LensSnapshot,
  type LogLine,
  type ModelBounds,
  type NeverAsked,
  type NotExportableReason,
  type Pin,
  type PinBadge,
  type PinOrigin,
  type PinPolicy,
  type PinSession,
  type PinStorage,
  type PinStorageMode,
  type CatalogueWireRead,
  type CommandIndex,
  type PinStorageRead,
  type PinStorageRefusal,
  type PinsSnapshot,
  type PinUnresolvedReason,
  type PolicyDiff,
  type PolicyDiffSession,
  type PolicyDiffState,
  type PortCallCollector,
  type PortCallLog,
  type PortCallOutcome,
  type QuestionsSnapshot,
  type RawRecordJson,
  type ReadableStore,
  type DevtoolsCapability,
  type Grant,
  type Grants,
  type RemedyResult,
  type RemedyRun,
  type RemoteDiagnostics,
  type ReplayResult,
  type ReplaySeed,
  type ServicesView,
  type SourceState,
  type StopLedger,
  type StoppedFeed,
  type StoreBound,
  type StreamSourceOptions,
  type StructuralChange,
  type Timeline,
  type TimelineDiff,
  type TimelineEntry,
  type TimelineFeed,
  type TimelineFeedInputs,
  type TimelineFeedOptions,
  type TimelineStatusReadout,
  type TimelineStore,
  type TraceView,
  type Verdict,
  type WhoCanAnswer,
  type WhoCanOptions,
  type WhoCanPlan,
  type WhoCanQuestion,
  type WhoCanResult,
  type WhoCanRunOptions,
  type WhoCanSession,
  type WhoCanState,
  type WhoCanText,
  type WhoCan,
  type WhoCanLimit,
  type MatrixPlan,
  type MatrixQuestion,
  type MatrixResult,
  type MatrixSession,
  type MatrixState,
  type MeasuredSource,
  type MeasuredUnder,
  type SimulationInput,
  type SimulationOptions,
  type StaleReason,
  type SubjectDirectory,
  type InjectedFault,
  type PortFault,
  type SlowNeedsAnAnswer,
  type Hold,
  type Holds,
  type Sandbox,
  type SandboxLane,
  type SandboxLaneEntry,
  type SandboxOrigin,
  type SandboxSource,
  type SandboxText,
  type CandidateSet,
  type CandidateSubject,
  type UnreplayableReason,
  type WhyNot,
  type WhyNotSession,
  type WhyNotState,
} from "../src/index.ts";
import type { DevtoolsDeployment, DevtoolsServer, DevtoolsServerOptions } from "../src/server/index.ts";
import type {
  AskedQuestionLike as ReactAskedQuestionLike,
  DiagnosticsOptions as ReactDiagnosticsOptions,
} from "../src/react/index.ts";

export type {
  ActedCall,
  Answer,
  AskedQuestionLike,
  AskedRead,
  AttributeCall,
  Baseline,
  AffectedSubject,
  BaselineCaveat,
  BaselineReading,
  BecameError,
  CacheReport,
  CalibrationRefusal,
  CallRow,
  CallsView,
  CapturedAnswers,
  CardTone,
  Catalogue,
  CatalogueWireRead,
  CliText,
  ChangeKind,
  ChangedQuestion,
  ChipAdded,
  ChipView,
  Compared,
  Comparison,
  ConnectionView,
  Counts,
  Coverage,
  CoverageSource,
  CoverageStore,
  CoverageText,
  CustomPredicateCall,
  DepthReading,
  Deployment,
  Diagnostics,
  DiagnosticsFeed,
  DiagnosticsOptions,
  DiagnosticsReadOptions,
  DiagnosticsReading,
  DiagnosticsReadout,
  DiagnosticsSnapshot,
  DiagnosticsStatus,
  DiffBase,
  DiffCounts,
  DiffFailure,
  DiffLimit,
  DiffQuestion,
  DiffResult,
  DiffRow,
  DiffVerdict,
  DisconnectCause,
  DisplayState,
  DockExplanation,
  DockModel,
  DockModelInputs,
  DockModelOptions,
  DockSession,
  DockSnapshot,
  DockText,
  DraftOrigin,
  DropLedger,
  DropTotal,
  EditDirection,
  EditKind,
  DevtoolsCapability,
  EvaluateAllOutcome,
  EvaluationPorts,
  EvaluationPortsLayer,
  EvaluationRow,
  ExplanationText,
  ExplorerSession,
  ExplorerShown,
  ExplorerSnapshot,
  ExplorerView,
  ExportPlaceholder,
  ExportSource,
  ExportTestOptions,
  ExportTestText,
  ExportedTest,
  ExternalStore,
  FaultSet,
  FaultsSession,
  FaultsText,
  FetchDiagnosticsOptions,
  FieldView,
  Filters,
  GateDecisionLink,
  GateGroup,
  GateStateCount,
  GatesFeed,
  GatesFeedInputs,
  GatesSnapshot,
  GatesView,
  HeldChoice,
  HeldChoiceSnapshot,
  HeldChoiceStore,
  Hold,
  Holds,
  HydrationActivity,
  HydrationDrops,
  HydrationDropsView,
  HydrationView,
  ImpactReplayOptions,
  ImpactReplayPlan,
  ImpactReplayReport,
  ImpactReplaySession,
  ImpactReplayState,
  ImpactReplayText,
  InjectedFault,
  InspectKind,
  InspectNode,
  JsonPane,
  LeadParts,
  LensSession,
  LensSnapshot,
  LogLine,
  ModelBounds,
  NeverAsked,
  NodeCoverage,
  NodeLabels,
  NodeStatus,
  NotRunCell,
  NotComparedCaveat,
  NotExportableReason,
  NotRetainedReason,
  ObligationState,
  PairRole,
  PairedEntry,
  Pin,
  PinAssertion,
  PinBadge,
  PinExpectation,
  PinOrigin,
  PinPolicy,
  PinRow,
  PinSession,
  PinStorage,
  PinStorageMode,
  PinStorageRead,
  PinStorageRefusal,
  PinTally,
  PinUnresolvedReason,
  PinWire,
  PinsSnapshot,
  PinsText,
  PolicyChoice,
  PolicyComparison,
  PolicyDiff,
  PolicyDiffPlan,
  PolicyDiffSession,
  PolicyDiffState,
  PolicyDiffText,
  PolicyMenu,
  PolicyMenuOption,
  PolicySighting,
  PortActivity,
  PortCall,
  PortCallBase,
  PortCallCollector,
  PortCallInterpreter,
  PortCallLog,
  PortCallOf,
  PortCallOutcome,
  PortCallPort,
  PortCardRow,
  PortFault,
  PortReport,
  QuestionParts,
  QuestionRow,
  QuestionSources,
  QuestionsSnapshot,
  QuestionsView,
  RawRecordJson,
  ReadableStore,
  RecordCalls,
  RecordOutcome,
  Recovered,
  RegistryRead,
  RelationshipCall,
  Grant,
  Grants,
  RemedyReport,
  RemedyResult,
  RemedyRun,
  RemoteDiagnostics,
  ReplayBase,
  ReplayEnvironment,
  ReplayPartial,
  ReplayPass,
  ReplayPassName,
  ReplayPlanWords,
  ReplayResult,
  ReplayScope,
  ReplaySeed,
  ReplayWindow,
  ReplayedParts,
  ResourceText,
  RevisionCoverage,
  RunKind,
  RunState,
  Sandbox,
  SandboxLane,
  SandboxLaneEntry,
  SandboxOrigin,
  SandboxSource,
  SandboxText,
  Selection,
  SequenceMessage,
  ServicesView,
  SignatureHistoryCall,
  Simplification,
  SimulatedSubject,
  SimulationEdit,
  SimulationField,
  SimulationInput,
  SimulationOptions,
  SimulationQuestion,
  SimulationSession,
  SimulationSessionInit,
  SimulationSnapshot,
  SkippedRemedy,
  SlowNeedsAnAnswer,
  Source,
  SourceChoice,
  SourceConnection,
  SourceOption,
  SourceRead,
  SourceRefusal,
  SourceState,
  StillFailed,
  StopLedger,
  StoppedFeed,
  StoreBound,
  StreamSourceOptions,
  StructuralChange,
  SweepCost,
  SweepPlan,
  TabId,
  TestExportCatalog,
  TimedTrace,
  Timeline,
  TimelineDiff,
  TimelineDiffText,
  TimelineEntry,
  TimelineFeed,
  TimelineFeedInputs,
  TimelineFeedOptions,
  TimelineStatus,
  TimelineStatusReadout,
  TimelineStore,
  TraceCall,
  TraceText,
  TraceView,
  UnreplayableReason,
  UnseededField,
  Verdict,
  VerifiedRemedy,
  WhatIfReport,
  WhatIfRow,
  WhyNot,
  WhyNotBlocker,
  WhyNotBranch,
  WhyNotSession,
  WhyNotState,
  WhyNotText,
  WiredServiceName,
  WiringRead,
  WiringReport,
  CandidateSet,
  CandidateSubject,
  DirectoryState,
  FieldCell,
  FieldsBySubjects,
  GridCell,
  MatrixCell,
  MatrixEntry,
  MatrixOptions,
  MatrixPlan,
  MatrixQuestion,
  MatrixResult,
  MatrixSession,
  MatrixState,
  MatrixText,
  MeasuredSource,
  MeasuredUnder,
  StaleReason,
  SubjectDirectory,
  SubjectsByActions,
  WhoCan,
  WhoCanAnswer,
  WhoCanLimit,
  WhoCanOptions,
  WhoCanPlan,
  WhoCanQuestion,
  WhoCanSession,
  WhoCanState,
  WhoCanText,
} from "../src/index.ts";

// The root now exports four of these names too; aliasing keeps both lists in one module.
export type {
  DiagnosticsOptions as ReactDiagnosticsOptions,
  DiagnosticsSnapshot as ReactDiagnosticsSnapshot,
  DiagnosticsStatus as ReactDiagnosticsStatus,
  SimulationSessionView,
  TimelineStatus as ReactTimelineStatus,
  UseSimulationSessionInput,
  UseTimeline,
} from "../src/react/index.ts";

// Representative private names, one or more per private module. Each import
// below must fail.
// The drop word was core's `DecodeRefusal` all along (ADR-QD-153): not an export of this package.
// @ts-expect-error no exported member
export type { MalformedReason } from "../src/index.ts";

// @ts-expect-error no exported member
export { whatIf } from "../src/index.ts";

// @ts-expect-error no exported member
export { sweepPlan } from "../src/index.ts";

// @ts-expect-error no exported member
export { edgeCodec } from "../src/index.ts";

// @ts-expect-error no exported member
export { capturing } from "../src/index.ts";

// @ts-expect-error no exported member
export { gateGroups } from "../src/index.ts";

// @ts-expect-error no exported member
export { joinQuestions } from "../src/index.ts";

// @ts-expect-error no exported member
export { makePinSession } from "../src/index.ts";

// @ts-expect-error no exported member
export { makePin } from "../src/index.ts";

// @ts-expect-error no exported member
export { fixtures } from "../src/index.ts";

// @ts-expect-error no exported member
export { remedyEdits } from "../src/index.ts";

// @ts-expect-error no exported member
export { singleEdits } from "../src/index.ts";

// @ts-expect-error no exported member
export { replayInput } from "../src/index.ts";

// @ts-expect-error no exported member
export { prepareSource } from "../src/index.ts";

// @ts-expect-error no exported member
export { applyEdits } from "../src/index.ts";

// @ts-expect-error no exported member
export { subjectOf } from "../src/index.ts";

// The field table and what is derived from it are package-private (ARCH-61,
// porting lost ARCH-48 `950977f`); only the types the session's interface names
// are exported.
// @ts-expect-error no exported member
export { SIMULATION_FIELDS } from "../src/index.ts";

// @ts-expect-error no exported member
export { fieldOps } from "../src/index.ts";

// @ts-expect-error no exported member
export { formOf } from "../src/index.ts";

// @ts-expect-error no exported member
export { FIELD_ORDER } from "../src/index.ts";

// @ts-expect-error no exported member
export { FIXTURE_DATA } from "../src/index.ts";

// @ts-expect-error no exported member
export { Simulator } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { PolicyTree } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { drawLens } from "../src/react/index.ts";

// The stores' runners and the feeds' private readouts are package-private (ADR-QD-173):
// a host builds a feed, it does not run a store.

// @ts-expect-error no exported member
export { makeTimelineStore } from "../src/index.ts";

// The lens is public through the model and built only by it (ADR-QD-241, amending ADR-QD-193).
// @ts-expect-error no exported member
export { makeLensSession } from "../src/index.ts";

// @ts-expect-error no exported member
export { runSource } from "../src/index.ts";

// @ts-expect-error no exported member
export { makeDiagnosticsStore } from "../src/index.ts";

// @ts-expect-error no exported member
export { runDiagnostics } from "../src/index.ts";

// @ts-expect-error no exported member
export { noDiagnostics } from "../src/index.ts";

// @ts-expect-error no exported member
export { foldReading } from "../src/index.ts";

// @ts-expect-error no exported member
export { idleTimeline } from "../src/index.ts";

// @ts-expect-error no exported member
export { idleTimelineStatus } from "../src/index.ts";

// @ts-expect-error no exported member
export { idleDiagnostics } from "../src/index.ts";

// @ts-expect-error no exported member
export { isUnsampled } from "../src/index.ts";

// @ts-expect-error no exported member
export type { DiagnosticsStore } from "../src/index.ts";

// @ts-expect-error no exported member
export type { DiagnosticsSink } from "../src/index.ts";

// One option shape, `DiagnosticsOptions`; the dock-only name is gone from both entries.
// @ts-expect-error no exported member
export type { DiagnosticsDockOptions } from "../src/index.ts";

// @ts-expect-error no exported member
export type { DiagnosticsDockOptions as ReactDiagnosticsDockOptions } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { useStoreSnapshot } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { DiagnosticsNotice } from "../src/react/index.ts";

// @ts-expect-error no exported member
export type { Configurable } from "../src/index.ts";

// @ts-expect-error no exported member
export type { Configurable as ReactConfigurable } from "../src/react/index.ts";

// @ts-expect-error no exported member
export type { UseLens } from "../src/index.ts";

// @ts-expect-error no exported member
export type { UseLens as ReactUseLens } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { useStopNotice } from "../src/index.ts";

// @ts-expect-error no exported member
export { useStopNotice as reactUseStopNotice } from "../src/react/index.ts";

// @ts-expect-error no exported member
export type { StopNoticeProps } from "../src/index.ts";

// @ts-expect-error no exported member
export type { StopNoticeProps as ReactStopNoticeProps } from "../src/react/index.ts";

// @ts-expect-error no exported member
export type { StopLedger as ReactStopLedger } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { noStops as reactNoStops } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { stoppedKey as reactStoppedKey } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { announcesStop as reactAnnouncesStop } from "../src/react/index.ts";

// @ts-expect-error no exported member
export { recordStop as reactRecordStop } from "../src/react/index.ts";

// @ts-expect-error no exported member
export type { AnnouncedStops } from "../src/index.ts";

// @ts-expect-error no exported member
export type { AnnouncedStops as ReactAnnouncedStops } from "../src/react/index.ts";

test("the React entry's AskedQuestionLike is the model's", () => {
  expect<ReactAskedQuestionLike>().type.toBe<AskedQuestionLike>();
});

test("the dock model reads core's GateRegistry", () => {
  expect<DockModelInputs["gates"]>().type.toBe<GateRegistry | undefined>();
});

test("React's DiagnosticsOptions is the root's", () => {
  expect<ReactDiagnosticsOptions>().type.toBe<DiagnosticsOptions>();
});

test("DiagnosticsOptions is a layer, a collector and an interval, and nothing else", () => {
  expect<DiagnosticsOptions>().type.toBe<{
    readonly layer?: Layer.Layer<never, unknown> | undefined;
    readonly collector?: PortCallCollector | undefined;
    readonly intervalMillis?: number | undefined;
  }>();
});

test("DiagnosticsReadOptions is the poll's layer and collector and a redaction", () => {
  expect<DiagnosticsReadOptions>().type.toHaveProperty("layer");
  expect<DiagnosticsReadOptions>().type.toHaveProperty("collector");
  expect<DiagnosticsReadOptions["redaction"]>().type.toBe<Redaction | undefined>();
  expect<DiagnosticsReadOptions["layer"]>().type.toBe<DiagnosticsOptions["layer"]>();
  expect<DiagnosticsReadOptions["collector"]>().type.toBe<DiagnosticsOptions["collector"]>();
});

test("FetchDiagnosticsOptions is a url, the host's client and an optional headers effect", () => {
  expect<FetchDiagnosticsOptions["url"]>().type.toBe<string>();
  expect<FetchDiagnosticsOptions["httpClient"]>().type.toBe<Layer.Layer<HttpClient.HttpClient>>();
  expect<FetchDiagnosticsOptions["headers"]>().type.toBe<Effect.Effect<Headers.Input> | undefined>();
  expect<FetchDiagnosticsOptions["credentials"]>().type.toBe<RequestCredentials | undefined>();
  expect<Parameters<typeof fetchDiagnostics>[0]>().type.toBe<FetchDiagnosticsOptions>();
});

test("Grant is exactly granted or not granted, one row per capability, and the probe takes the diagnostics read's options and never fails", () => {
  expect<Grant["_tag"]>().type.toBe<"Granted" | "NotGranted">();
  expect<DevtoolsCapability>().type.toBe<"remedies" | "whoCan" | "whyNot">();
  expect<keyof Grants>().type.toBe<DevtoolsCapability>();
  expect<Grants[DevtoolsCapability]>().type.toBe<Grant>();
  expect<Parameters<typeof fetchGrant>[0]>().type.toBe<DevtoolsCapability>();
  expect<Parameters<typeof fetchGrant>[1]>().type.toBe<FetchDiagnosticsOptions>();
  expect<ReturnType<typeof fetchGrant>>().type.toBe<Effect.Effect<Grant>>();
  expect<Parameters<typeof grantsOf>[0]>().type.toBe<(capability: DevtoolsCapability) => Grant>();
  expect<DockModelInputs["grants"]>().type.toBe<Grants | undefined>();
});

test("the matrix is asked a question, answers a result that says what it was measured under, and is held by the model as a session (ADR-QD-248)", () => {
  expect<Parameters<typeof accessMatrix>[0]>().type.toBe<MatrixQuestion>();
  expect<Parameters<typeof matrixPlan>[0]>().type.toBe<MatrixQuestion>();
  expect<ReturnType<typeof matrixPlan>>().type.toBe<MatrixPlan>();
  expect<MatrixResult["measured"]>().type.toBe<MeasuredUnder<MatrixQuestion>>();
  expect<MeasuredUnder["source"]>().type.toBe<MeasuredSource>();
  expect<MeasuredSource["_tag"]>().type.toBe<"Fixtures" | "Snapshot" | "Live">();
  expect<StaleReason>().type.toBe<"question" | "source" | "faults" | "catalogue">();
  expect<ReturnType<typeof staleReasonsOf>>().type.toBe<ReadonlyArray<StaleReason>>();
  expect<MatrixState["_tag"]>().type.toBe<"Idle" | "Running" | "Held" | "RunFailed">();
  expect<CandidateSubject["_tag"]>().type.toBe<"Role" | "NoRole" | "Typed" | "Directory">();
  expect<CandidateSet["candidates"]>().type.toBe<ReadonlyArray<CandidateSubject>>();
  expect<DockModel["matrix"]>().type.toBe<MatrixSession>();
  expect<DockModelInputs["subjects"]>().type.toBe<SubjectDirectory | undefined>();
  expect<keyof MatrixSession>().type.toBe<
    | "subscribe"
    | "getSnapshot"
    | "setQuestion"
    | "chooseSource"
    | "loadDirectory"
    | "addSubjectChip"
    | "removeSubjectChip"
    | "observed"
    | "run"
    | "stop"
  >();
  expect(matrixText.candidate).type.toBe<(candidate: CandidateSubject) => string>();
});

test("a port fault is one of four, a set holds one per port, the model's store arms and resets it, and a source refuses the fault it cannot apply (ADR-QD-248)", () => {
  expect<PortFault["_tag"]>().type.toBe<"Fail" | "Kill" | "Timeout" | "Slow">();
  expect<FaultSet>().type.toBe<HashMap.HashMap<PortName, PortFault>>();
  expect<DockModel["faults"]>().type.toBe<FaultsSession>();
  expect<FaultsSession>().type.toBeAssignableTo<ReadableStore<FaultSet>>();
  expect<keyof FaultsSession>().type.toBe<"subscribe" | "getSnapshot" | "arm" | "disarm" | "reset">();
  expect<InjectedFault["port"]>().type.toBe<PortName>();
  expect<SlowNeedsAnAnswer["port"]>().type.toBe<PortName>();
  expect<ReturnType<typeof applyFaults>>().type.toBe<Result.Result<FaultSet, SlowNeedsAnAnswer>>();
  expect<MeasuredUnder["faults"]>().type.toBe<FaultSet>();
  expect(faultsText).type.toBe<FaultsText>();
  expect<ReturnType<FaultsText["underFaults"]>>().type.toBe<string | undefined>();
});

test("the sandbox is decided from fixtures or a snapshot, holds one of two states, keeps its decisions in the model's lane and says its own words (ADR-QD-248)", () => {
  expect<SandboxSource["_tag"]>().type.toBe<"Fixtures" | "Snapshot">();
  expect<Hold["_tag"]>().type.toBe<"Pending" | "Rechecking">();
  expect<Holds>().type.toBe<HashMap.HashMap<string, Hold>>();
  expect<Sandbox["holds"]>().type.toBe<Holds>();
  expect<Sandbox["faults"]>().type.toBe<FaultSet>();
  expect<Parameters<typeof sandboxLayer>[0]>().type.toBe<Sandbox>();
  expect<DockModel["sandboxLane"]>().type.toBe<SandboxLane>();
  expect<keyof SandboxLane>().type.toBe<"subscribe" | "getSnapshot" | "append" | "clear">();
  expect<SandboxLane>().type.toBeAssignableTo<ReadableStore<ReadonlyArray<SandboxLaneEntry>>>();
  expect<SandboxLaneEntry["origin"]>().type.toBe<SandboxOrigin>();
  expect<SandboxOrigin["faults"]>().type.toBe<FaultSet>();
  expect<ReturnType<SandboxText["banner"]>>().type.toBe<{ readonly lead: string; readonly detail: string }>();
  expect(sandboxText).type.toBe<SandboxText>();
});

test("who can is asked a question, answers three lists with limits it always carries, and is held by the model as a session (ADR-QD-248)", () => {
  expect<Parameters<typeof whoCan>[0]>().type.toBe<WhoCanQuestion>();
  expect<Parameters<typeof whoCan>[1]>().type.toBe<WhoCanOptions>();
  // The run a host with no dock makes: the same question, no stale-check record in its options or its result.
  expect<Parameters<typeof whoCanRun>[0]>().type.toBe<WhoCanQuestion>();
  expect<Parameters<typeof whoCanRun>[1]>().type.toBe<WhoCanRunOptions>();
  expect<Effect.Success<ReturnType<typeof whoCanRun>>>().type.toBe<WhoCanResult>();
  expect<"measured" | "catalogue" | "grants" | "capturedAt">().type.not.toBeAssignableTo<keyof WhoCanResult | keyof WhoCanRunOptions>();
  expect<WhoCanAnswer>().type.toBeAssignableTo<WhoCanResult>();
  expect<WhoCanOptions>().type.toBeAssignableTo<WhoCanRunOptions>();
  expect<Parameters<typeof whoCanPlan>[0]>().type.toBe<WhoCanQuestion>();
  expect<ReturnType<typeof whoCanPlan>>().type.toBe<WhoCanPlan>();
  expect<WhoCanAnswer["measured"]>().type.toBe<MeasuredUnder<WhoCanQuestion>>();
  expect<WhoCanAnswer["limits"]>().type.toBe<ReadonlyArray<WhoCanLimit>>();
  expect<WhoCan["_tag"]>().type.toBe<"Allowed" | "Denied" | "Failed" | "NotCaptured">();
  expect<WhoCanState["_tag"]>().type.toBe<"Idle" | "Running" | "Held" | "RunFailed">();
  expect<DockModel["whoCan"]>().type.toBe<WhoCanSession>();
  expect<keyof WhoCanSession>().type.toBe<
    | "subscribe"
    | "getSnapshot"
    | "chooseAction"
    | "chooseResource"
    | "run"
    | "stop"
    | "remedyPlan"
    | "verifyRemedies"
    | "remediesOf"
  >();
  expect(whoCanText).type.toBe<WhoCanText>();
  expect(wayIn).type.toBe<typeof wayIn>();
  expect(whyNotOf).type.toBe<typeof whyNotOf>();
});

test("StreamSourceOptions takes the same optional credentials as the diagnostics read", () => {
  expect<StreamSourceOptions["credentials"]>().type.toBe<RequestCredentials | undefined>();
  expect<StreamSourceOptions["credentials"]>().type.toBe<FetchDiagnosticsOptions["credentials"]>();
});

test("RemoteDiagnostics is exactly a reading, a refusal with its status, or unreachable", () => {
  expect<Extract<RemoteDiagnostics, { readonly _tag: "Read" }>["reading"]>().type.toBe<DiagnosticsReading>();
  expect<Extract<RemoteDiagnostics, { readonly _tag: "Refused" }>["status"]>().type.toBe<number>();
  expect<RemoteDiagnostics["_tag"]>().type.toBe<"Read" | "Refused" | "Unreachable">();
  expect<ReturnType<typeof fetchDiagnostics>>().type.toBe<Effect.Effect<RemoteDiagnostics>>();
});

test("simulate runs one policy against one input in the sealed environment and never fails (ADR-QD-004, INV-QD-042)", () => {
  expect(simulate).type.toBe<
    (policy: Policy, input: SimulationInput, options?: SimulationOptions) => Effect.Effect<EvaluationOutcome>
  >();
});

test("runPins runs each pin once and answers the rows and the tally the session would show, and never fails (INV-QD-491)", () => {
  expect<Parameters<typeof runPins>[0]>().type.toBe<ReadonlyArray<Pin>>();
  expect<Parameters<typeof runPins>[1]>().type.toBe<Readonly<Record<string, Policy>> | undefined>();
  expect<ReturnType<typeof runPins>>().type.toBe<Effect.Effect<Pick<PinsSnapshot, "rows" | "tally">>>();
});

test("Deployment is exactly development, production or undeclared, and a Read carries one", () => {
  expect<Deployment["_tag"]>().type.toBe<"Development" | "Production" | "Undeclared">();
  expect<Extract<RemoteDiagnostics, { readonly _tag: "Read" }>["deployment"]>().type.toBe<Deployment>();
});

test("DiagnosticsReading names the log its server serves, or none", () => {
  expect<DiagnosticsReading["log"]>().type.toBe<{ readonly environment: string; readonly epoch: number } | undefined>();
});

test("the diagnostics read is built in a scope and yields one JSON value per run", () => {
  expect(makeDiagnosticsRead()).type.toBe<
    Effect.Effect<Effect.Effect<Schema.Json>, never, Scope.Scope>
  >();
});

test("the root's Diagnostics holds exactly the four sampled fields", () => {
  expect<Diagnostics>().type.not.toHaveProperty("questions");
  expect<keyof Diagnostics>().type.toBe<"activity" | "hydration" | "portCalls" | "wiring">();
});

test("the root's DiagnosticsReading carries questions", () => {
  expect<DiagnosticsReading>().type.toHaveProperty("questions");
});

test("each feed is built in a scope and fails with nothing", () => {
  expect(makeTimelineFeed()).type.toBe<Effect.Effect<TimelineFeed, never, Scope.Scope>>();
  expect(makeDiagnosticsFeed()).type.toBe<Effect.Effect<DiagnosticsFeed, never, Scope.Scope>>();
  expect(makeGatesFeed()).type.toBe<Effect.Effect<GatesFeed, never, Scope.Scope>>();
  expect<Parameters<typeof makeTimelineFeed>>().type.toBe<[options?: TimelineFeedOptions]>();
  expect<Parameters<typeof makeDiagnosticsFeed>>().type.toBe<[]>();
  expect<Parameters<typeof makeGatesFeed>>().type.toBe<[]>();
});

test("a timeline feed's options hold the frame effect, fixed at construction", () => {
  expect<TimelineFeedOptions>().type.toHaveProperty("nextFrame");
  expect<TimelineFeedOptions["nextFrame"]>().type.toBe<Effect.Effect<void> | undefined>();
  expect<TimelineFeedInputs>().type.not.toHaveProperty("nextFrame");
});

test("a handle's parts are nameable (TS2883)", () => {
  expect<TimelineFeed["status"]>().type.toBe<TimelineStatusReadout>();
  expect<DiagnosticsFeed>().type.toBeAssignableTo<DiagnosticsReadout>();
  expect<ReturnType<GatesFeed["getSnapshot"]>>().type.toBe<GatesSnapshot>();
});

test("a feed's drops are four stages, each a core gap count, and a total that is exact or at least", () => {
  expect<DropLedger>().type.toBe<{
    readonly serverQueue: GapCount;
    readonly disconnectGap: GapCount;
    readonly clientRing: GapCount;
    readonly backgrounded: GapCount;
  }>();
  expect<ReturnType<TimelineFeed["drops"]["getSnapshot"]>>().type.toBe<DropLedger>();
  expect<ReturnType<typeof dropTotal>>().type.toBe<DropTotal>();
  expect<Parameters<typeof describeDrops>>().type.toBe<[ledger: DropLedger]>();
  expect<ReturnType<typeof describeDrops>>().type.toBe<string>();
});

test("a model's bounds are one row per store, each a ring, a mirror or a fixed", () => {
  expect<StoreBound["_tag"]>().type.toBe<"Ring" | "Mirror" | "Fixed">();
  expect<Extract<StoreBound, { readonly _tag: "Ring" }>>().type.toBe<{
    readonly _tag: "Ring";
    readonly capacity: number;
    readonly occupancy: number;
  }>();
  expect<Extract<StoreBound, { readonly _tag: "Mirror" }>>().type.toBe<{
    readonly _tag: "Mirror";
    readonly occupancy: number;
  }>();
  expect<ModelBounds[keyof ModelBounds]>().type.toBe<StoreBound>();
  expect<keyof ModelBounds>().type.toBe<
    | "timeline"
    | "dock"
    | "lens"
    | "explorer"
    | "roles"
    | "simulation"
    | "diagnostics"
    | "timelineStatus"
    | "drops"
    | "connection"
    | "explanation"
    | "questions"
    | "services"
    | "hydration"
    | "grants"
    | "whyNot"
    | "pins"
    | "policyDiff"
    | "impactReplay"
    | "matrix"
    | "whoCan"
    | "faults"
    | "sandboxLane"
    | "coverage"
    | "bounds"
    | "pendingBatch"
    | "pairIndex"
    | "sightings"
    | "portCalls"
    | "storedPins"
    | "coverageNodes"
    | "candidates"
    | "commands"
  >();
});

test("the explorer's view is exactly the tree, the JSON or the diff, and the diff is offered by a flag the snapshot carries", () => {
  expect<ExplorerView>().type.toBe<"Tree" | "Json" | "Diff">();
  expect<ExplorerSession["setView"]>().type.toBe<(view: ExplorerView) => void>();
  expect<Extract<ExplorerSnapshot, { readonly _tag: "Showing" }>["diffAvailable"]>().type.toBe<boolean>();
});

test("a dock model is built in a scope from a frame option and fails with nothing", () => {
  expect(makeDockModel()).type.toBe<Effect.Effect<DockModel, never, Scope.Scope>>();
  expect<Parameters<typeof makeDockModel>>().type.toBe<[options?: DockModelOptions]>();
  expect<DockModelOptions["nextFrame"]>().type.toBe<Effect.Effect<void> | undefined>();
  expect<DockModelOptions["pinStorage"]>().type.toBe<PinStorage | undefined>();
});

test("the why-not state is exactly no denial, ready or running, and the session is a store with three commands", () => {
  expect<WhyNotState["_tag"]>().type.toBe<"NoDenial" | "Ready" | "Running">();
  expect<WhyNotSession>().type.toBeAssignableTo<ReadableStore<WhyNotState>>();
  expect<keyof WhyNotSession>().type.toBe<"subscribe" | "getSnapshot" | "evaluateAll" | "verifyRemedies" | "stop">();
  expect<WhyNotSession["evaluateAll"]>().type.toBe<() => void>();
  expect<WhyNotSession["verifyRemedies"]>().type.toBe<() => void>();
  expect<WhyNotSession["stop"]>().type.toBe<() => void>();
});

test("every member of the model is a public type, so a host names what it reads (ADR-QD-241)", () => {
  expect<DockModel["timeline"]>().type.toBe<TimelineStore>();
  expect<DockModel["dock"]>().type.toBe<DockSession>();
  expect<DockModel["lens"]>().type.toBe<LensSession>();
  expect<DockModel["explorer"]>().type.toBe<ExplorerSession>();
  expect<DockModel["roles"]>().type.toBe<HeldChoiceStore<Role>>();
  expect<DockModel["timelineStatus"]>().type.toBe<TimelineStatusReadout>();
  expect<DockModel["drops"]>().type.toBe<ReadableStore<DropLedger>>();
  expect<DockModel["bounds"]>().type.toBe<ReadableStore<ModelBounds>>();
  expect<DockModel["questions"]>().type.toBe<ReadableStore<QuestionsSnapshot>>();
  expect<DockModel["services"]>().type.toBe<ReadableStore<ServicesView>>();
  expect<DockModel["hydration"]>().type.toBe<ReadableStore<HydrationView>>();
  expect<DockModel["grants"]>().type.toBe<ReadableStore<Grants>>();
  expect<DockModel["whyNot"]>().type.toBe<WhyNotSession>();
  expect<DockModel["pins"]>().type.toBe<PinSession>();
  expect<DockModel["policyDiff"]>().type.toBe<PolicyDiffSession>();
  expect<DockModel["impactReplay"]>().type.toBe<ImpactReplaySession>();
});

test("a model's coverage is a store with a reset and a choice of source, and no way to count a record", () => {
  expect<keyof DockModel["coverage"]>().type.toBe<"subscribe" | "getSnapshot" | "reset" | "setSource">();
  expect<ReturnType<DockModel["coverage"]["getSnapshot"]>["_tag"]>().type.toBe<"NoDecision" | "Counted">();
  expect<ReturnType<DockModel["coverage"]["getSnapshot"]>["source"]>().type.toBe<"Recorded" | "Pins">();
  expect<DockModel["coverage"]["setSource"]>().type.toBe<(source: "Recorded" | "Pins") => void>();
  expect<DockModel["coverage"]["reset"]>().type.toBe<() => void>();
  expect<DockModel["coverage"]>().type.toBe<CoverageStore>();
});

test("coverage's source is two words, and a never-asked reading is one of three cases", () => {
  expect<CoverageSource>().type.toBe<"Recorded" | "Pins">();
  expect<NeverAsked["_tag"]>().type.toBe<"NoDeclaredRoles" | "NoDecision" | "Listed">();
});

test("the lens is a store of its snapshot, read by two functions", () => {
  expect<LensSession>().type.toBeAssignableTo<ReadableStore<LensSnapshot>>();
  expect<LensSnapshot["_tag"]>().type.toBe<"Idle" | "Picking">();
  expect<Parameters<typeof pickedOf>>().type.toBe<[snapshot: LensSnapshot]>();
  expect<ReturnType<typeof pickedOf>>().type.toBe<string | undefined>();
  expect<ReturnType<typeof isPicking>>().type.toBe<boolean>();
});

test("a row's cells are one closed record, read from a timeline entry", () => {
  expect<keyof LogLine>().type.toBe<
    | "key"
    | "at"
    | "environment"
    | "subject"
    | "action"
    | "resource"
    | "erased"
    | "verdict"
    | "verdictLabel"
    | "duration"
    | "evaluationId"
    | "traceId"
    | "spanId"
    | "policy"
    | "erasedDetail"
    | "ids"
  >();
  expect<LogLine["verdict"]>().type.toBe<Verdict>();
  expect<Parameters<typeof logLine>>().type.toBe<[entry: TimelineEntry]>();
  expect<ReturnType<typeof logLine>>().type.toBe<LogLine>();
});

test("the CLI's words are one closed record of sentences, each a function of the values it names", () => {
  expect<keyof CliText>().type.toBe<
    | "blankCell"
    | "pageTitle"
    | "upstreamsStrip"
    | "upstreamsDescription"
    | "servingLine"
    | "upstreamLine"
    | "duplicateEnvironment"
    | "portInUse"
    | "stateLines"
    | "refusals"
    | "startup"
    | "page"
    | "remediesPlan"
  >();
  expect(cliText).type.toBe<CliText>();
  expect<CliText["page"]>().type.toBe<{ readonly noSession: string; readonly configUnavailable: string }>();
  expect<CliText["servingLine"]>().type.toBe<(upstreams: number, url: string) => string>();
  expect<CliText["startup"]["credentialOnArgv"]>().type.toBe<(name: string) => string>();
  expect<CliText["startup"]["credentialInUrl"]>().type.toBe<(scheme: string, host: string) => string>();
  expect<CliText["startup"]["headersLine"]>().type.toBe<(line: number) => string>();
  expect<CliText["startup"]["headerFlag"]>().type.toBe<(position: number) => string>();
  expect<CliText["startup"]["duplicateCredential"]>().type.toBe<(name: string) => string>();
  expect<CliText["startup"]["upstreamNotUrl"]>().type.toBe<string>();
  expect<CliText["startup"]["upstreamScheme"]>().type.toBe<string>();
  expect<CliText["startup"]["tooManyUpstreams"]>().type.toBe<(given: number, max: number) => string>();
  expect<CliText["startup"]["listenFailed"]>().type.toBe<(port: number, cause: string) => string>();
  expect<CliText["startup"]["devWritesRefused"]>().type.toBe<(deployment: "Production" | "Undeclared") => string>();
  expect<CliText["startup"]["mcpMode"]>().type.toBe<(devWrites: boolean) => string>();
  expect<CliText["refusals"]["malformed"]>().type.toBe<(stage: "NotJson" | "TooDeep" | "Malformed") => string>();
});

test("a timeline store resizes itself and answers whether it did", () => {
  expect<TimelineStore["resize"]>().type.toBe<(capacity: number) => boolean>();
  expect<Omit<TimelineStore, "resize">>().type.not.toBeAssignableTo<TimelineStore>();
  expect<TimelineFeed["timeline"]>().type.toBe<TimelineStore>();
});

test("the display vocabulary a renderer paints with is public (ADR-QD-242)", () => {
  expect<DisplayState>().type.toBe<
    "Allow" | "Deny" | "Error" | "Unknown" | "Pending" | "Rechecking" | "NotReached" | "Unrecognised"
  >();
  expect<CardTone>().type.toBe<"Warning" | "Plain">();
  expect<CallRow["duration"]>().type.toBe<string>();
  expect<StopLedger<string>["count"]>().type.toBe<number>();
  expect<StopLedger<string>["stop"]>().type.toBe<string | undefined>();
});

test("an external store is a readable store with two writes, so an island's sessions reuse the model's mechanics", () => {
  expect<ExternalStore<number>>().type.toBeAssignableTo<ReadableStore<number>>();
  expect<ExternalStore<number>["set"]>().type.toBe<(next: number) => void>();
  expect<ExternalStore<number>["publish"]>().type.toBe<(next: number) => void>();
});

test("the connection view is closed: no source, in process, or a stream in the state the source reports (ADR-QD-242)", () => {
  expect<ConnectionView["_tag"]>().type.toBe<"NoSource" | "InProcess" | "Stream">();
  expect<Extract<ConnectionView, { readonly _tag: "Stream" }>["state"]>().type.toBe<SourceState>();
});

test("a gate's decision link is closed, its reason is absent for a link, and the top of an explanation and the flash fold answer plain values (DVISL-07, ADR-QD-243)", () => {
  expect<GateDecisionLink["_tag"]>().type.toBe<
    "Linked" | "NotInLog" | "Pending" | "Rechecking" | "Failed" | "Unreported"
  >();
  expect<Extract<GateDecisionLink, { readonly _tag: "Linked" }>>().type.toBe<{
    readonly _tag: "Linked";
    readonly evaluationId: string;
    readonly entryKey: string;
  }>();
  expect<Parameters<typeof gateDecisionLink>>().type.toBe<[instance: GateInstance, timeline: Timeline]>();
  expect<ReturnType<typeof gateDecisionLink>>().type.toBe<GateDecisionLink>();
  expect<ReturnType<typeof gateLinkReason>>().type.toBe<string | undefined>();
  expect<ReturnType<typeof explanationTopOf>>().type.toBe<{
    readonly lines: ReadonlyArray<string>;
    readonly more: number;
  }>();
  expect<ReturnType<typeof redecidedGates>>().type.toBe<{
    readonly flashed: ReadonlySet<string>;
    readonly last: ReadonlyMap<string, ReadonlySet<string>>;
  }>();
});

test("the dock explanation is closed: nine cases, each carrying only what its words need (DVISL-06, ADR-QD-242)", () => {
  expect<DockExplanation["_tag"]>().type.toBe<
    | "NoSource"
    | "Refused"
    | "Stopped"
    | "Reconnecting"
    | "Connecting"
    | "SinkAbsent"
    | "ForeignLog"
    | "Silent"
    | "Showing"
  >();
  expect<Extract<DockExplanation, { readonly _tag: "Refused" }>["status"]>().type.toBe<number>();
  expect<Extract<DockExplanation, { readonly _tag: "Stopped" }>["feed"]>().type.toBe<StoppedFeed>();
  expect<StoppedFeed["_tag"]>().type.toBe<"Timeline" | "Diagnostics">();
  expect<ExplanationText>().type.toBe<{ readonly title: string; readonly body: string }>();
  expect<DockModel["explanation"]>().type.toBe<ReadableStore<DockExplanation>>();
});

test("a server's deployment is exactly development, or production with the routes it names (ADR-QD-245)", () => {
  expect<DevtoolsDeployment>().type.toBe<
    | { readonly deployment: "development"; readonly allowInProduction?: never }
    | { readonly deployment: "production"; readonly allowInProduction: Arr.NonEmptyReadonlyArray<DevtoolsRoute> }
  >();
  expect<DevtoolsDeployment["deployment"]>().type.toBe<"development" | "production">();
});

test("DevtoolsServerOptions holds exactly these fields, each of this type (ADR-QD-245)", () => {
  expect<keyof DevtoolsServerOptions>().type.toBe<
    | "environment"
    | "capacity"
    | "redact"
    | "permission"
    | "policy"
    | "prefix"
    | "cors"
    | "reauth"
    | "services"
    | "remedies"
    | "whoCan"
    | "whyNot"
    | "deployment"
    | "allowInProduction"
  >();
  expect<DevtoolsServerOptions["environment"]>().type.toBe<string>();
  expect<DevtoolsServerOptions["capacity"]>().type.toBe<number | undefined>();
  expect<DevtoolsServerOptions["redact"]>().type.toBe<Redaction>();
  expect<DevtoolsServerOptions["permission"]>().type.toBe<Permission>();
  expect<DevtoolsServerOptions["policy"]>().type.toBe<Policy | undefined>();
  expect<DevtoolsServerOptions["prefix"]>().type.toBe<`/${string}` | undefined>();
  expect<DevtoolsServerOptions["cors"]>().type.toBe<Pick<DevtoolsCorsOptions, "origins" | "credentials"> | undefined>();
  expect<DevtoolsServerOptions["reauth"]>().type.toBe<DecisionStreamOptions["reauth"] | undefined>();
  expect<DevtoolsServerOptions["services"]>().type.toBe<DiagnosticsOptions["layer"]>();
  expect<DevtoolsServerOptions["remedies"]>().type.toBe<
    { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined
  >();
  expect<DevtoolsServerOptions["whoCan"]>().type.toBe<
    { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined
  >();
  expect<DevtoolsServerOptions["whyNot"]>().type.toBe<
    { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined
  >();
  expect<DevtoolsServerOptions>().type.toBeAssignableTo<DevtoolsDeployment>();
});

test("DevtoolsServer is a layer of the sink, the guarded routes and a way to feed the log (ADR-QD-245)", () => {
  expect<keyof DevtoolsServer>().type.toBe<"layer" | "routes" | "ingest">();
  expect<DevtoolsServer["layer"]>().type.toBe<Layer.Layer<DecisionSink>>();
  expect<DevtoolsServer["routes"]>().type.toBeAssignableTo<Layer.Layer<never, never, unknown>>();
  expect<DevtoolsServer["ingest"]>().type.toBe<(record: SinkRecord, environment?: string) => Effect.Effect<void>>();
});

test("a why-not reading is not a denial, undisclosed, or a denial with its branches (DVEXP-01, ADR-QD-246)", () => {
  expect<WhyNot["_tag"]>().type.toBe<"NotADenial" | "Undisclosed" | "Denied">();
  expect<Extract<WhyNot, { readonly _tag: "Denied" }>["blockers"][number]["_tag"]>().type.toBe<
    "DenyRowMatched" | "NegatedHeld" | "DenyRowUndetermined"
  >();
});

test("a remedy's result is a verified allow, a verdict that rests on what the record does not carry, one that does not suffice, or a run that failed (DVEXP-01, ADR-QD-246)", () => {
  expect<RemedyResult["_tag"]>().type.toBe<"VerifiedAllow" | "RestsOnUnsupplied" | "DoesNotSuffice" | "CouldNotVerify">();
});

test("a remedy run is refused with its reason, or planned with its count and its verification (DVCLI-02, ADR-QD-249)", () => {
  expect<RemedyRun["_tag"]>().type.toBe<"Refused" | "Planned">();
  expect<Extract<RemedyRun, { readonly _tag: "Planned" }>["runs"]>().type.toBe<number>();
});

test("a trace is timed, not retained, or has no evaluation (DVEXP-03, ADR-QD-246)", () => {
  expect<TraceView["_tag"]>().type.toBe<"Timed" | "NotRetained" | "NoEvaluation">();
});

test("a port call ends answered or failed, and the log holds the evaluate rows its collector saw (DVEXP-03, ADR-QD-246)", () => {
  expect<PortCallOutcome["_tag"]>().type.toBe<"Answered" | "Failed">();
  expect<keyof PortCallLog>().type.toBe<"calls" | "dropped" | "capacity" | "evictedThrough" | "evaluations">();
  expect<NonNullable<PortCallLog["evaluations"]>[number]>().type.toBe<EvaluationRow>();
});

test("a diff is a diff, the same point, or an evicted point, and a change is of one of three kinds (DVEXP-04, ADR-QD-246)", () => {
  expect<TimelineDiff["_tag"]>().type.toBe<"Diff" | "SamePoint" | "PointEvicted">();
  expect<ChangeKind>().type.toBe<"verdict" | "visibleFields" | "obligations">();
});

declare const entry: TimelineEntry;
declare const question: Question;

test("the raw JSON of a record is encoded or not encodable, and only a timeline entry is read (INV-QD-487)", () => {
  expect<RawRecordJson["_tag"]>().type.toBe<"Encoded" | "NotEncodable">();
  expect(rawRecordJson).type.toBeCallableWith(entry);
  expect(rawRecordJson).type.not.toBeCallableWith(question);
});

test("a pin's badge, policy, origin and unresolved reason are closed tagged unions (DVPOL-01, ADR-QD-247)", () => {
  expect<PinBadge["_tag"]>().type.toBe<"Pending" | "Allowed" | "Denied" | "Failed" | "Unresolved">();
  expect<PinPolicy["_tag"]>().type.toBe<"Named" | "Inline">();
  expect<PinOrigin["_tag"]>().type.toBe<"Simulator" | "Decision" | "Lens">();
  expect<PinUnresolvedReason["_tag"]>().type.toBe<"UnknownName" | "Undecodable" | "CannotRun">();
});

test("reading catalogue text answers a catalogue or the stage that refused it, and never the text (DVCLI-03, ADR-QD-249)", () => {
  expect<CatalogueWireRead["_tag"]>().type.toBe<"Decoded" | "Refused">();
  expect<Extract<CatalogueWireRead, { readonly _tag: "Refused" }>["stage"]>().type.toBe<
    "TooLong" | "NotJson" | "TooDeep" | "Malformed"
  >();
});

test("a decision's cause is a Command, none recorded, not covered or untraced, read from a record's stamp and trace id alone (DVJOIN-02, INV-QD-516)", () => {
  expect<CausedBy["_tag"]>().type.toBe<"Command" | "NoCommandRecorded" | "NotRecording" | "Untraced">();
  expect<Extract<CausedBy, { readonly _tag: "Command" }>>().type.toBe<{
    readonly _tag: "Command";
    readonly name: string;
    readonly path: string;
  }>();
  expect<Parameters<typeof causedBy>>().type.toBe<
    [record: { readonly at: number; readonly traceId?: string | undefined }, index: CommandIndex]
  >();
  expect(CausedBy.Command).type.toBeCallableWith({ name: "Publish", path: "Article/editor" });
  expect<ReturnType<typeof causedBy>>().type.toBe<CausedBy>();
  expect<CommandIndex["coversFrom"]>().type.toBe<number>();
  expect<CommandIndex["byTrace"]>().type.toBe<
    ReadonlyMap<string, { readonly name: string; readonly path: string; readonly seq: number }>
  >();
  expect(COMMAND_INDEX_BOUND).type.toBe<500>();
});

test("stored pins are read as nothing, pins, a refusal or an unavailable store, and a refusal is one of six (DVPOL-01, ADR-QD-247)", () => {
  expect<PinStorageRead["_tag"]>().type.toBe<"Empty" | "Stored" | "Unreadable" | "Unavailable">();
  expect<PinStorageRefusal["_tag"]>().type.toBe<
    "OtherVersion" | "NotJson" | "TooDeep" | "TooMany" | "TooLong" | "Malformed"
  >();
  expect<PinStorageMode>().type.toBe<"Browser" | "Tab">();
});

test("a pin store says another tab moved the page's value through `changed`, and answers how to stop listening (WR-A-06, ADR-QD-247)", () => {
  expect<PinStorage["changed"]>().type.toBe<(listener: () => void) => () => void>();
});

test("an export is a decision, a pin or pins, and writes a test or names why it cannot (DVPOL-02, ADR-QD-247)", () => {
  expect<ExportSource["_tag"]>().type.toBe<"Decision" | "Pin" | "Pins">();
  expect<ExportedTest["_tag"]>().type.toBe<"Exported" | "NotExportable">();
  expect<ExportPlaceholder["kind"]>().type.toBe<"Erased" | "Unseeded">();
  // A reason is a closed union of five words, not a tagged value, so a view maps it with an exhaustive match.
  expect<NotExportableReason>().type.toBe<
    "Withheld" | "ObligationOnly" | "FailedWithoutTrace" | "PolicyUnresolved" | "CatalogNameNotIdentifier"
  >();
});

test("a policy diff is the same policy or a diff, every limit and subject is a closed case, and the session is a store (DVPOL-03, ADR-QD-247)", () => {
  expect<PolicyDiff["_tag"]>().type.toBe<"Identical" | "Diffed">();
  expect<DiffLimit["_tag"]>().type.toBe<
    | "QuestionsOnly"
    | "Omitted"
    | "StrengtheningWithheld"
    | "Unsynthesisable"
    | "CustomAnsweredByDefault"
    | "ClockFixed"
    | "NoBase"
  >();
  expect<AffectedSubject["_tag"]>().type.toBe<"Known" | "Synthesised">();
  expect<StructuralChange["change"]>().type.toBe<"Added" | "Removed" | "Changed">();
  expect<PolicyDiffState["_tag"]>().type.toBe<
    "Unavailable" | "Identical" | "Planned" | "Running" | "Cancelled" | "Done" | "RunFailed"
  >();
  expect<PolicyDiffSession>().type.toBeAssignableTo<ReadableStore<PolicyDiffState>>();
});

test("a replay's answer is one of four cases, a seed is calibrated or refused, and a refusal is one of five reasons", () => {
  expect<ReplayResult["_tag"]>().type.toBe<"Same" | "Changed" | "Unreplayable" | "Failed">();
  expect<ReplaySeed["_tag"]>().type.toBe<"Calibrated" | "Unreplayable">();
  expect<UnreplayableReason["_tag"]>().type.toBe<
    "Withheld" | "RecordedFailure" | "Erased" | "DoesNotReproduce" | "UnrecordedLeaf"
  >();
  expect<ImpactReplayState["_tag"]>().type.toBe<
    "Unavailable" | "Empty" | "Planned" | "Calibrating" | "Replaying" | "Cancelled" | "Done" | "RunFailed"
  >();
  expect<ImpactReplaySession>().type.toBeAssignableTo<ReadableStore<ImpactReplayState>>();
});
