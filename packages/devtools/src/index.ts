/**
 * The headless devtools model.
 *
 * Everything here is pure and Effect-native: it decodes records, merges them
 * into one ordered timeline, pairs the rows that describe one evaluation, and
 * zips a policy against its trace so a short-circuited branch can be told from a
 * denied one. Nothing in it imports React.
 *
 * The dock that renders it is `@qadi/devtools-ui`; `@qadi/devtools/react` holds the hooks
 * over the feeds. Neither is imported here, so a backend aggregator can consume the model without
 * pulling in a UI.
 *
 * **The list below is the interface** (ADR-QD-047's amendment, ARCH-40): the
 * three feeds a shell builds in a scope (`makeTimelineFeed`,
 * `makeDiagnosticsFeed`, `makeGatesFeed`) and the dock model that holds all
 * three, each with the statuses and types its handles name, the
 * simulation session, the host wiring the dock takes, and the timeline readings
 * ADR-QD-047 lists. The model is public so a host or an island builds it in a
 * scope and reads its stores without rendering (ADR-QD-241, amending ADR-QD-099
 * and ADR-QD-173). The reading vocabulary the dock island paints
 * from (display states, a role's grants, the stop ledger, the external store) is public
 * for the same reason (ADR-QD-242). The feeds' engines and a screen's
 * mechanics (form codecs, sweep planning, remedies, capture,
 * gate grouping) are reachable inside the package only: out of the barrel means
 * not importable (ADR-QD-099, ADR-QD-173). Adding a value is a line here, a row in
 * `spec/overview.md` and a line in `test/surface.test.ts`'s value list; adding a
 * type is a line here, a row in `spec/overview.md` and a line in
 * `test/surface.tst.ts` (AGENTS.md §9).
 */
export {
  CANDIDATE_BOUND,
  CandidateSubject,
  DirectoryState,
  candidateKeyOf,
  subjectOf as candidateSubjectOf,
  candidatesOf,
} from "./model/Candidates.ts";
export type { CandidateSet, SubjectDirectory } from "./model/Candidates.ts";
export type { Answer, CapturedAnswers } from "./model/Capture.ts";
export { catalogueOf, policyLabel } from "./model/Catalogue.ts";
export type { Catalogue, PolicySighting } from "./model/Catalogue.ts";
export { CATALOGUE_TEXT_BOUND, CatalogueWire, decodeCatalogue } from "./model/CatalogueWire.ts";
export type { CatalogueWireRead } from "./model/CatalogueWire.ts";
export { cliText } from "./model/CliText.ts";
export type { CliText } from "./model/CliText.ts";
export { COMMAND_INDEX_BOUND, CausedBy, causedBy } from "./model/CommandIndex.ts";
export type { CommandIndex } from "./model/CommandIndex.ts";
export { ConnectionView } from "./model/Connection.ts";
export { NeverAsked, neverAsked } from "./model/Coverage.ts";
export type {
  Coverage,
  CoverageSource,
  CoverageStore,
  NodeCoverage,
  RevisionCoverage,
} from "./model/Coverage.ts";
export { coverageText } from "./model/CoverageText.ts";
export type { CoverageText } from "./model/CoverageText.ts";
export {
  DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS,
  WiringRead,
  mergeReading,
} from "./model/Diagnostics.ts";
export type {
  Diagnostics,
  DiagnosticsOptions,
  DiagnosticsReading,
} from "./model/Diagnostics.ts";
export { DiagnosticsStatus, makeDiagnosticsFeed } from "./model/DiagnosticsFeed.ts";
export type {
  DiagnosticsFeed,
  DiagnosticsReadout,
  DiagnosticsSnapshot,
} from "./model/DiagnosticsFeed.ts";
export { DiagnosticsWire, decodeDiagnostics, makeDiagnosticsRead } from "./model/DiagnosticsWire.ts";
export type { DiagnosticsReadOptions } from "./model/DiagnosticsWire.ts";
export { makeDockModel } from "./model/DockModel.ts";
export type { DockModel, DockModelInputs, DockModelOptions } from "./model/DockModel.ts";
export type { DockSession, DockSnapshot, TabId } from "./model/DockSession.ts";
export { dockText } from "./model/DockText.ts";
export type { DockText } from "./model/DockText.ts";
export { DropTotal, describeDrops, dropTotal } from "./model/DropLedger.ts";
export type { DropLedger } from "./model/DropLedger.ts";
export {
  DockExplanation,
  StoppedFeed,
  explanationAlert,
  explanationFix,
  explanationText,
} from "./model/Explanation.ts";
export type { ExplanationText } from "./model/Explanation.ts";
export type {
  DepthReading,
  DraftOrigin,
  ExplorerSession,
  ExplorerShown,
  ExplorerSnapshot,
  ExplorerView,
  JsonPane,
  Simplification,
} from "./model/ExplorerSession.ts";
export { ExportSource, ExportedTest, exportTest } from "./model/ExportTest.ts";
export type {
  ExportPlaceholder,
  ExportTestOptions,
  NotExportableReason,
  TestExportCatalog,
} from "./model/ExportTest.ts";
export { exportTestText } from "./model/ExportTestText.ts";
export type { ExportTestText } from "./model/ExportTestText.ts";
export { makeExternalStore } from "./model/ExternalStore.ts";
export type { ExternalStore, ReadableStore } from "./model/ExternalStore.ts";
export type { FaultsSession } from "./model/FaultsSession.ts";
export { faultsText } from "./model/FaultsText.ts";
export type { FaultsText } from "./model/FaultsText.ts";
export {
  applyFilters,
  environmentsOf,
  isUnfiltered,
  noFilters,
  searchTextOf,
} from "./model/Filters.ts";
export type { Filters } from "./model/Filters.ts";
export {
  GateDecisionLink,
  explanationTopOf,
  gateDecisionLink,
  gateLinkReason,
  redecidedGates,
} from "./model/GateLink.ts";
export {
  AskedRead,
  GatesView,
  QuestionsView,
  RegistryRead,
  displayOfGateState,
  isLocatable,
  locatableIds,
} from "./model/Gates.ts";
export type {
  AskedQuestionLike,
  GateGroup,
  GateStateCount,
  GatesSnapshot,
  QuestionRow,
  QuestionsSnapshot,
} from "./model/Gates.ts";
export { DEFAULT_QUESTIONS_INTERVAL_MILLIS, makeGatesFeed } from "./model/GatesFeed.ts";
export type { GatesFeed, GatesFeedInputs } from "./model/GatesFeed.ts";
export { DEVTOOLS_CAPABILITIES, Grant, fetchGrant, grantsOf } from "./model/Grants.ts";
export type { DevtoolsCapability, Grants } from "./model/Grants.ts";
export { heldIndex, heldValue } from "./model/HeldChoice.ts";
export type { HeldChoice, HeldChoiceSnapshot, HeldChoiceStore } from "./model/HeldChoice.ts";
export { hasHydrated, hydrationActivity, unaccountedEntries } from "./model/Hydration.ts";
export type { HydrationActivity, HydrationDrops } from "./model/Hydration.ts";
export { HydrationDropsView, unwiredHydration } from "./model/HydrationView.ts";
export type { HydrationView } from "./model/HydrationView.ts";
export { ReplayResult, impactReplay, impactReplayPlan } from "./model/ImpactReplay.ts";
export type {
  ImpactReplayOptions,
  ImpactReplayPlan,
  ImpactReplayReport,
  ReplayBase,
  ReplayEnvironment,
  ReplayPass,
  ReplayWindow,
} from "./model/ImpactReplay.ts";
export { ImpactReplayState } from "./model/ImpactReplaySession.ts";
export type {
  ImpactReplaySession,
  ReplayPartial,
  ReplayPassName,
  ReplayScope,
} from "./model/ImpactReplaySession.ts";
export { impactReplayText } from "./model/ImpactReplayText.ts";
export type { ImpactReplayText, ReplayPlanWords, ReplayedParts } from "./model/ImpactReplayText.ts";
export {
  describeTracePath,
  flattenTree,
  inspect,
  inspectEntry,
  isNeverResolved,
  isTruncated,
  readOutcome,
  wayIn,
} from "./model/Inspect.ts";
export type {
  InspectKind,
  InspectNode,
  NodeStatus,
  ObligationState,
  RecordOutcome,
} from "./model/Inspect.ts";
export { MAX_INTERVAL_MILLIS, MIN_INTERVAL_MILLIS } from "./model/IntervalBound.ts";
export { LensSnapshot, isPicking, pickedOf } from "./model/LensSession.ts";
export type { LensSession } from "./model/LensSession.ts";
export { logLine } from "./model/LogLine.ts";
export type { LogLine } from "./model/LogLine.ts";
export {
  FieldCell,
  MATRIX_CELL_BOUND,
  MatrixCell,
  NotRunCell,
  accessMatrix,
  fieldsBySubjects,
  matrixPlan,
  subjectsByActions,
} from "./model/Matrix.ts";
export type {
  FieldsBySubjects,
  GridCell,
  MatrixEntry,
  MatrixOptions,
  MatrixPlan,
  MatrixQuestion,
  MatrixResult,
  SubjectsByActions,
} from "./model/Matrix.ts";
export { MatrixState } from "./model/MatrixSession.ts";
export type { MatrixSession } from "./model/MatrixSession.ts";
export { matrixText } from "./model/MatrixText.ts";
export type { MatrixText } from "./model/MatrixText.ts";
export { staleReasonsOf } from "./model/MeasuredUnder.ts";
export type { MeasuredSource, MeasuredUnder, StaleReason } from "./model/MeasuredUnder.ts";
export { StoreBound } from "./model/ModelBounds.ts";
export type { ModelBounds } from "./model/ModelBounds.ts";
export { pairedEntries, pairsOf } from "./model/Pairing.ts";
export type { PairRole, PairedEntry } from "./model/Pairing.ts";
export { runPins } from "./model/PinSession.ts";
export type { PinRow, PinSession, PinsSnapshot } from "./model/PinSession.ts";
export {
  PIN_TEXT_BOUND,
  PinBadge,
  PinOrigin,
  PinPolicy,
  PinStorageRead,
  PinStorageRefusal,
  PinUnresolvedReason,
  PinWire,
  decodeStoredPins,
  encodeStoredPins,
} from "./model/Pins.ts";
export type {
  Pin,
  PinAssertion,
  PinExpectation,
  PinStorage,
  PinStorageMode,
  PinTally,
} from "./model/Pins.ts";
export { pinsText } from "./model/PinsText.ts";
export type { PinsText } from "./model/PinsText.ts";
export { AffectedSubject, DiffLimit, PolicyDiff, policyDiff, policyDiffPlan } from "./model/PolicyDiff.ts";
export type {
  DiffFailure,
  DiffQuestion,
  DiffRow,
  PolicyDiffPlan,
  StructuralChange,
} from "./model/PolicyDiff.ts";
export { DiffBase, PolicyDiffState } from "./model/PolicyDiffSession.ts";
export type { DiffResult, PolicyDiffSession, QuestionSources } from "./model/PolicyDiffSession.ts";
export { policyDiffText } from "./model/PolicyDiffText.ts";
export type {
  DiffCounts,
  LeadParts,
  NodeLabels,
  PolicyDiffText,
  QuestionParts,
} from "./model/PolicyDiffText.ts";
export {
  DEFAULT_PORT_CALL_CAPACITY,
  PortCallOutcome,
  RecordCalls,
  callsOf,
  collectPortCalls,
} from "./model/PortCalls.ts";
export type {
  ActedCall,
  AttributeCall,
  CustomPredicateCall,
  EvaluationRow,
  NotRetainedReason,
  PortCall,
  PortCallBase,
  PortCallCollector,
  PortCallInterpreter,
  PortCallLog,
  PortCallOf,
  PortCallPort,
  RelationshipCall,
  SignatureHistoryCall,
} from "./model/PortCalls.ts";
export { CallsView } from "./model/PortCards.ts";
export type { CallRow, CardTone, PortCardRow, ServicesView } from "./model/PortCards.ts";
export {
  InjectedFault,
  PortFault,
  SlowNeedsAnAnswer,
  applyFaults,
  faultApplies,
} from "./model/PortFaults.ts";
export type { FaultSet } from "./model/PortFaults.ts";
export { RawRecordJson, erasedText, rawRecordJson } from "./model/RawRecord.ts";
export type { SkippedRemedy } from "./model/Remedies.ts";
export { Deployment, fetchDiagnostics } from "./model/RemoteDiagnostics.ts";
export type { FetchDiagnosticsOptions, RemoteDiagnostics } from "./model/RemoteDiagnostics.ts";
export { erasedInputOf } from "./model/Replay.ts";
export type {
  Baseline,
  BaselineCaveat,
  BaselineReading,
  NotComparedCaveat,
  UnseededField,
} from "./model/Replay.ts";
export { ReplaySeed, UnreplayableReason, replaySeed } from "./model/ReplaySeed.ts";
export { grantPath, roleSummary } from "./model/RoleTree.ts";
export { sandboxLayer } from "./model/Sandbox.ts";
export type { Sandbox, SandboxSource } from "./model/Sandbox.ts";
export { Hold, listHolds } from "./model/SandboxHolds.ts";
export type { Holds } from "./model/SandboxHolds.ts";
export { SandboxOrigin } from "./model/SandboxLane.ts";
export type { SandboxLane, SandboxLaneEntry } from "./model/SandboxLane.ts";
export { sandboxText } from "./model/SandboxText.ts";
export type { SandboxText } from "./model/SandboxText.ts";
export type { PolicyChoice, PolicyMenu, PolicyMenuOption } from "./model/SeededChoice.ts";
export { Evicted, NoSelection, Selected, selectionOf } from "./model/Selection.ts";
export type { Selection } from "./model/Selection.ts";
export { simulate } from "./model/Simulation.ts";
export type { SimulationOptions } from "./model/Simulation.ts";
export type { EditDirection, EditKind, SimulationEdit } from "./model/SimulationEdit.ts";
export type { ChipAdded, ChipView, FieldView, SimulationField } from "./model/SimulationFields.ts";
export type {
  EvaluationPorts,
  EvaluationPortsLayer,
  SimulatedSubject,
  SimulationInput,
} from "./model/SimulationInput.ts";
export { makeSimulationSession } from "./model/SimulationSession.ts";
export type {
  ResourceText,
  RunKind,
  RunState,
  SimulationQuestion,
  SimulationSession,
  SimulationSessionInit,
  SimulationSnapshot,
  SweepCost,
} from "./model/SimulationSession.ts";
export type { SourceChoice, SourceOption, SourceRefusal } from "./model/SimulationSource.ts";
export {
  DisconnectCause,
  SourceState,
  mergeSources,
  sourceFromRecords,
} from "./model/Source.ts";
export type { Source, SourceConnection, SourceRead } from "./model/Source.ts";
export { announcesStop, noStops, recordStop, stoppedKey } from "./model/StopLedger.ts";
export type { StopLedger } from "./model/StopLedger.ts";
export { sourceFromStream } from "./model/StreamSource.ts";
export type { StreamSourceOptions } from "./model/StreamSource.ts";
export {
  DEFAULT_TIMELINE_CAPACITY,
  TimelineDecision,
  TimelineOrphan,
  emptyTimeline,
  entryKey,
  ingest,
  ingestAll,
} from "./model/Timeline.ts";
export type { Timeline, TimelineEntry } from "./model/Timeline.ts";
export { PolicyComparison, TimelineDiff, dropsBetween, timelineDiff } from "./model/TimelineDiff.ts";
export type { ChangeKind, ChangedQuestion, DiffVerdict } from "./model/TimelineDiff.ts";
export { timelineDiffText } from "./model/TimelineDiffText.ts";
export type { TimelineDiffText } from "./model/TimelineDiffText.ts";
export { TimelineStatus, makeTimelineFeed } from "./model/TimelineFeed.ts";
export type {
  TimelineFeed,
  TimelineFeedInputs,
  TimelineFeedOptions,
  TimelineStatusReadout,
} from "./model/TimelineFeed.ts";
export type { TimelineStore } from "./model/TimelineStore.ts";
export { traceText } from "./model/TraceText.ts";
export type { TraceText } from "./model/TraceText.ts";
export { SequenceMessage, TraceView, sequenceOf, traceView } from "./model/TraceView.ts";
export type { TimedTrace, TraceCall } from "./model/TraceView.ts";
export {
  FAILURE_IS_NOT_A_DENIAL,
  countsOf,
  displayOfNodeStatus,
  displayOfVerdict,
  verdictOf,
  verdictOfOutcome,
  withheldSentence,
} from "./model/Verdict.ts";
export type { Counts, DisplayState, Verdict } from "./model/Verdict.ts";
export { isChanged } from "./model/WhatIf.ts";
export type {
  BecameError,
  Compared,
  Comparison,
  Recovered,
  StillFailed,
  SweepPlan,
  WhatIfReport,
  WhatIfRow,
} from "./model/WhatIf.ts";
export { WhoCan, WhoCanLimit, whoCan, whoCanPlan, whoCanRun } from "./model/WhoCan.ts";
export type { WhoCanAnswer, WhoCanOptions, WhoCanPlan, WhoCanQuestion, WhoCanResult, WhoCanRunOptions } from "./model/WhoCan.ts";
export { WhoCanState } from "./model/WhoCanSession.ts";
export type { WhoCanSession } from "./model/WhoCanSession.ts";
export { whoCanText } from "./model/WhoCanText.ts";
export type { WhoCanText } from "./model/WhoCanText.ts";
export { WhyNot, WhyNotBlocker, whyNot, whyNotOf } from "./model/WhyNot.ts";
export type { WhyNotBranch } from "./model/WhyNot.ts";
export { EvaluateAllOutcome, RemedyReport, RemedyResult, RemedyRun, remedyRunOf } from "./model/WhyNotRun.ts";
export type { CalibrationRefusal, VerifiedRemedy } from "./model/WhyNotRun.ts";
export { WhyNotState } from "./model/WhyNotSession.ts";
export type { WhyNotSession } from "./model/WhyNotSession.ts";
export { whyNotText } from "./model/WhyNotText.ts";
export type { WhyNotText } from "./model/WhyNotText.ts";
export { portActivity, wiringReport } from "./model/Wiring.ts";
export type {
  CacheReport,
  PortActivity,
  PortReport,
  WiredServiceName,
  WiringReport,
} from "./model/Wiring.ts";
