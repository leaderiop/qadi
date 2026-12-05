# Overview

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-OVERVIEW                                  |
> | Revision       | 1.207                                           |
> | Effective Date | 2026-11-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.207 (2026-12-05): rows for MIN_INTERVAL_MILLIS and MAX_INTERVAL_MILLIS; the makeGatesFeed, DiagnosticsOptions and DevtoolsDock rows state the interval range (ADR-QD-241, CCR-QD-538)<br>1.206 (2026-12-05): rows for ModelBounds and StoreBound; the TimelineStore row names pairCount and the TimelineFeed row names pendingCount and pendingBound (ADR-QD-241, CCR-QD-538)<br>1.205 (2026-12-05): rows for DropLedger, DropTotal, dropTotal and describeDrops; the TimelineFeed row names drops and the TimelineStore row names lost (ADR-QD-241, CCR-QD-538)<br>1.204 (2026-12-05): the makeTimelineFeed row and a TimelineFeedOptions row name the frame effect a feed is built with (ADR-QD-241, CCR-QD-538)<br>1.203 (2026-12-05): the drop-reason row names eleven reasons, StaticPayload and PayloadWithFailure (ADR-QD-240, CCR-QD-536)<br>1.202 (2026-12-05): the decisionLayer and DecisionLayerOptions rows name the optional gates registry (ADR-QD-240, CCR-QD-538)<br>1.201 (2026-12-05): the two @qadi/devtools rows for the structural gate types removed, and the DevtoolsDock row says `gates` takes core's GateRegistry (CCR-QD-538)<br>1.200 (2026-12-05): the @qadi/react rows for the six names that moved to @qadi/core: makeGateRegistry, GateRegistryOptions, GateInstance, GateKind, GateRegistry and GateRenderState (ADR-QD-239, CCR-QD-538)<br>1.199 (2026-12-05): rows for the gate registry contract core exports: makeGateRegistry, gateWriterFor, gateKeyOf, GatePolicy, GateBinding, GateKind, GateInstance, GateHandle, GateWriter, GateRegistry and GateRegistryOptions (ADR-QD-239, CCR-QD-538)<br>1.198 (2026-12-05): CCR-QD-533: review fixes for the data plane<br>1.197 (2026-12-05): rows for every name the data plane adds or removes: Redaction, record ids and the declared-policy service, the dropped count, Withheld, the reauth default, the devtools CORS layer and diagnostics route, sourceFromStream and its states, the port-call join and the diagnostics wire; sourceFromEventSource and DecisionEventSource removed; the wire rows say version 1 is written and read alone (CCR-QD-530, ADR-QD-238)<br>1.196 (2026-12-04): the RecheckOnAdoption row: a gate re-checks by itself (CCR-QD-524)<br>1.195 (2026-12-04): InterruptedStaging and Durability's Unknown (BEH-QD-901, CCR-QD-523)<br>1.194 (2026-12-04): the portRoutes row: a body not declared application/json is Malformed and unread (BEH-QD-898, CCR-QD-517)<br>1.193 (2026-12-04): the thrownName row: an Error's name only when it is an identifier of at most 64 characters (CCR-QD-516)<br>1.192 (2026-12-04): the decisionsRoute row: a body not declared application/json is Malformed (CCR-QD-515)<br>1.191 (2026-12-04): @qadi/core: the thrownName row (ADR-QD-182, CCR-QD-515)<br>1.190 (2026-12-03): PolicyRefOf row: the brand and its phantom name field (BEH-QD-882, CCR-QD-511)<br>1.189 (2026-12-03): @qadi/effect-ui: the readPageState, PageStateReading, PageStateRefusal and PageState rows (BEH-QD-896, CCR-QD-511)<br>1.188 (2026-12-03): @qadi/effect-ui: the RecheckDecisions row (BEH-QD-895, CCR-QD-511)<br>1.187 (2026-12-03): @qadi/effect-ui: the SeedSuperseded and RecheckOnAdoption rows; decisionLayer's onSeedSuperseded (BEH-QD-891, BEH-QD-895, CCR-QD-511)<br>1.186 (2026-12-03): @qadi/effect-ui: the Can, Cannot and CannotArms rows (BEH-QD-894, CCR-QD-511)<br>1.185 (2026-12-03): @qadi/effect-ui: the decisionAt row (BEH-QD-893, CCR-QD-511)<br>1.184 (2026-12-03): @qadi/effect-ui: the visibleOf and isVisible rows (BEH-QD-893, CCR-QD-511)<br>1.183 (2026-12-03): @qadi/effect-ui: the gate, isAllowed, GateArms and DeniedOutcome rows (BEH-QD-893, CCR-QD-511)<br>1.182 (2026-12-03): @qadi/effect-ui: the decisions row (BEH-QD-892, CCR-QD-511)<br>1.181 (2026-12-03): @qadi/core: the PolicyRefOf row; @qadi/effect-ui: the decision, projectFor and ProjectedResource rows (BEH-QD-882, BEH-QD-892, CCR-QD-511)<br>1.180 (2026-12-03): @qadi/effect-ui: the remoteEvaluation row (BEH-QD-891, CCR-QD-511)<br>1.179 (2026-12-03): @qadi/effect-ui: the QadiDecision, DecisionArgs, decisionLayer, DecisionLayerOptions, localEvaluation and DecisionEvaluation rows (BEH-QD-891, CCR-QD-511)<br>1.178 (2026-12-03): @qadi/testing: the subjectState row (BEH-QD-890, CCR-QD-511)<br>1.177 (2026-12-03): @qadi/effect-ui: the QadiSubject, SetSubject, qadiReads and subjectInitialValue rows (BEH-QD-890, CCR-QD-511)<br>1.176 (2026-12-03): @qadi/effect-ui: the package row and its section with the SubjectState row (BEH-QD-889, BEH-QD-890, CCR-QD-511)<br>1.175 (2026-12-03): the decisionsRoute row: no unguarded-route warning is logged, and the request log lines are named (code review WR-03, CCR-QD-510)<br>1.174 (2026-12-03): @qadi/http: decisionsRoute, DecisionsRouteOptions and DECISIONS_MAX_BODY_BYTES rows: the decisions route (BEH-QD-888, ADR-QD-229, CCR-QD-510)<br>1.173 (2026-12-03): DecisionsRefusal gains TooLarge, a transport's reason (BEH-QD-886, ADR-QD-229, CCR-QD-510)<br>1.172 (2026-12-03): @qadi/testing: makeSeededAllow, makeSeededDeny and their input types (CCR-QD-509)<br>1.171 (2026-12-03): BEH-QD-886: the decisions envelope rows (DecisionsRequest, DecisionsRefusal, DecisionsAnswer, answerDecisions, decodeDecisionsAnswer, AnswerDecisionsOptions, DECISIONS_ROUTE_PATH, DECISIONS_MAX_ROWS) and DecisionUnavailable in the errors (ADR-QD-228, CCR-QD-509)<br>1.170 (2026-12-03): BEH-QD-885: decideEach and DecideEachOptions rows, and decideEach in the reporting versus enforcing table (CCR-QD-509)<br>1.169 (2026-12-03): BEH-QD-884: the resource projection rows, resourceKeyProjection, projectResource and ResourceProjection (CCR-QD-509)<br>1.168 (2026-12-03): BEH-QD-883: the subject key (subjectKeyOf) digests the id and grants through effect/crypto (CCR-QD-509)<br>1.167 (2026-12-03): The policy catalog rows: definePolicies, PolicyCatalog and PolicyRefWire (BEH-QD-882, CCR-QD-509)<br>1.166 (2026-12-03): ClientDecisionWire, ResourceWire and AuthSubjectWire rows: the seed, resource and subject wire codecs (ADR-QD-228, BEH-QD-880, BEH-QD-881, CCR-QD-509)<br>1.165 (2026-12-03): SubjectKey row; the seed rows carry an optional subjectKey; outcomeOf and currentDecision take an optional current key (ADR-QD-228, BEH-QD-879, INV-QD-463, CCR-QD-509)<br>1.164 (2026-12-03): the decision readers outcomeOf, currentDecision, DecisionOutcome and DecisionResult moved from @qadi/react to @qadi/core, generic in the error (ADR-QD-228, CCR-QD-509)<br>1.163 (2026-12-03): the seed records, their field structs and the verdict table moved from @qadi/react to @qadi/core; SeedEntry, seedEntryOf, seededDecisionOf and seedEntryAgrees rows (ADR-QD-228, BEH-QD-878)<br>1.162 (2026-12-03): the sink's outcome type is named EvaluationOutcome (ADR-QD-228, CCR-QD-509)<br>1.161 (2026-12-01): DiagnosticsReading, GatesFeedInputs and DevtoolsDock rows: a supplied list wins inside the gates feed, the questions' own cadence, eleven props and nine inputs (ARCH-147, ADR-QD-222, CCR-QD-502)<br>1.160 (2026-11-30): the hydration vocabulary's five types are named at HydrationEvent.ts, where they are declared (CCR-QD-491)<br>1.159 (2026-11-28): the fixture judgements are named actedOutcomeFromEvents and signatureOutcomeFromSignatures and answer a leaf's row outcome; SignatureOutcome and ActedOutcome replace SignatureAnswer; isHeld and LeafOutcome are named<br>1.158 (2026-11-27): the Source cells of RegistryRead, AskedRead and GatesSnapshot name model/Gates.ts, where they are declared beside the join (ARCH-139, ADR-QD-205, CCR-QD-484)<br>1.157 (2026-11-29): KeyRefusal and describeKeyRefusal rows name TooLarge; no export added or removed (ADR-QD-221, CCR-QD-501)<br>1.156 (2026-11-29): decodeDecisionStream and sourceFromEventSource take capacity (ADR-QD-220, CCR-QD-500)<br>1.155 (2026-11-29): the sink is three breakers; the AuditPortReply row names HeldUninterruptibly (ADR-QD-219, CCR-QD-499)<br>1.154 (2026-11-28): AuditDecisionSinkLive is two breakers, the trail's and staging's (ADR-QD-219, CCR-QD-499)<br>1.153 (2026-11-28): the AuditPortReply row names Held (ADR-QD-219, CCR-QD-499)<br>1.152 (2026-11-27): the hydration payload row names version 3 (ADR-QD-214, CCR-QD-493)<br>1.151 (2026-11-27): wire version 3 written, versions 2 and 3 read (ADR-QD-214, CCR-QD-493)<br>1.150 (2026-11-27): UndeterminedChanged (ADR-QD-214, CCR-QD-493)<br>1.149 (2026-11-27): effectiveEffect, the effect a rule row is evaluated as (ADR-QD-213, CCR-QD-492)<br>1.148 (2026-11-26): The Source cells of decodePortSpan, PortInterpreter, the gate registry rows, the hydration rows and the audit sequence rows name the module that declares each name, a row that said re-exported from drops it where the name is declared there, the PortInterpreter row calls its set of three a set and not a pair, and the Entry points section says a part-public module's other names are package-private (ARCH-138, ADR-QD-204, CCR-QD-483)<br>1.147 (2026-11-26): Names PORT_NAMES, the closed port names in registry order.<br>1.146 (2026-11-25): the TimelineStatus and DiagnosticsStatus rows state the stop rule (CCR-QD-479)<br>1.145 (2026-11-25): the Diagnostics, DiagnosticsReading and mergeReading rows say Diagnostics carries what the poll samples (CCR-QD-475)<br>1.144 (2026-11-25): the module and its two test files are renamed from DiagnosticsStore to Diagnostics (CCR-QD-475)<br>1.143 (2026-11-24): QadiContextValue is atoms, registry and gates (ADR-QD-193, CCR-QD-472)<br>1.142 (2026-11-24): the feeds and the dock model are built bare (ADR-QD-192, CCR-QD-471)<br>1.141 (2026-11-24): DevtoolsDockProps is the dock model's inputs plus the host's two (ADR-QD-192, CCR-QD-471)<br>1.140 (2026-11-24): TimelineStore resize, the omitted capacity and the hand-fed hook (CCR-QD-470)<br>1.139 (2026-11-24): ArchiveInputInvalid and RetentionInputInvalid carry a closed refusal enum (ArchiveInputRefusal, RetentionInputRefusal), and entries that is not a list is refused (ADR-QD-190, CCR-QD-469)<br>1.138 (2026-11-24): ArchiveInputInvalid gains the field keyMaterial and a value of unknown (ADR-QD-190, CCR-QD-469)<br>1.137 (2026-11-24): ArchiveInputInvalid and RetentionInputInvalid gain the field entries; verifySequenceIntegrity can fail ArchiveInputInvalid (ADR-QD-190, CCR-QD-469)<br>1.136 (2026-11-23): AuditEntry is a type its codec alone makes; ArchiveInputInvalid named; SequenceNumberInvalid and undated removed (ARCH-124, ADR-QD-190, CCR-QD-469)<br>1.135 (2026-11-23): actedAnswerFromEvents: named at DecisionHistory.ts; ActedEvent, ActedAnywhere and ActedAnywhereInput removed (ARCH-123, CCR-QD-468)<br>1.134 (2026-11-23): signatureAnswerFromSignatures: named at SignatureHistory.ts (ARCH-123, CCR-QD-468)<br>1.133 (2026-11-23): PolicyChoice, PolicyMenu and PolicyMenuOption: named at model/SeededChoice.ts, the module that declares them; the session's transitions and readings stay package-private (ADR-QD-187)<br>1.132 (2026-11-22): DiagnosticsStatus: a stopped reason is causeMessage's text of the failure, which never throws (ARCH-116, ADR-QD-182)<br>1.131 (2026-11-22): Named thrownMessage and causeMessage, the one total rule from a caught value or a cause to text, in @qadi/core's table (ARCH-116, ADR-QD-182)<br>1.130 (2026-11-20): the UnknownKeyPolicy and decodeStoredRecord rows: an undeclared key's value is never read (ARCH-113, CCR-QD-457)<br>1.129 (2026-11-20): the makeGatesFeed row: a listener that throws stops no other, and what they threw is rethrown (ARCH-111, ADR-QD-177, CCR-QD-455)<br>1.128 (2026-11-19): the makeGatesFeed row narrows its no-escape claim to the registry and the thunk (review iteration 2)<br>1.127 (2026-11-19): the root exports the three feeds; the four runners, noDiagnostics and DiagnosticsStore leave the surface; DiagnosticsOptions is the one option shape and DiagnosticsDockOptions is gone (ARCH-107, ADR-QD-173, CCR-QD-451)<br>1.126 (2026-11-19): a stored record is its envelope: StoredRecord is a value class and sinkRecordOrder is listed; Stamped, StoredDecisionRecord, StoredObligationRecord and stampRecord are removed (ADR-QD-171)<br>1.125 (2026-11-19): the stored record envelope is read by untrustedDecoder (ADR-QD-170)<br>1.124 (2026-11-19): untrustedDecoder takes a required unknownKeys policy; UnknownKeyPolicy listed (ADR-QD-170)<br>1.123 (2026-11-18): useDevtoolsFeed, DiagnosticsOptions, DiagnosticsDockOptions and DevtoolsDock rows: questions is a dock input (ARCH-103, CCR-QD-447)<br>1.122 (2026-11-18): getByPath lives in the package-private Operand.ts, re-exported by Matcher.ts (ARCH-100, CCR-QD-444)<br>1.121 (2026-11-16): CompilePredicateOptions row: rules refuses the two defaulted fields by type (ARCH-99, CCR-QD-443 review iteration 1 WR-01)<br>1.120 (2026-11-16): compilePredicate, CompilePredicateOptions and CompileOutcomes: the compile shell in core (ARCH-99)<br>1.119 (2026-11-16): GateRegistryLike, and the dock and the feed hand over the gate registry (ARCH-96, CCR-QD-440)<br>1.118 (2026-11-16): GateState, gateStates and isGateState: the five gate states stated once in core; GateRenderState is core's GateState (ARCH-96, CCR-QD-440)<br>1.117 (2026-11-16): durabilityOf row: the unwritten line's level and wording read the shared row (ARCH-95 review IN-02, CCR-QD-439)<br>1.116 (2026-11-16): durabilityOf reads the unwritten row the lost counter and the line's level share (ARCH-95, CCR-QD-439)<br>1.115 (2026-11-16): the audit refusal class is removed; @qadi/audit reports core's SinkRecordNotEncodable (ARCH-95, CCR-QD-439)<br>1.114 (2026-11-16): PortReport.defaulted is read from isPortDefault, not a name (BEH-QD-571, ARCH-94, CCR-QD-438)<br>1.113 (2026-11-16): isPortDefault named: a port's fail-closed default is a fact its service carries (ARCH-94, CCR-QD-438)<br>1.112 (2026-11-15): a failing sink is reported once, naming the sink (ARCH-93, CCR-QD-437)<br>1.111 (2026-11-15): @qadi/audit: AuditDecisionSinkOptions names the values refused when the layer is built (ARCH-92, CCR-QD-436)<br>1.110 (2026-11-15): @qadi/audit: InvalidAuditSinkOption, a breaker or sink option refused when built (ARCH-92)<br>1.109 (2026-11-15): @qadi/react: SeededAllow and SeededDeny carry the wire's fields; visibleFields an optional key (ARCH-91, CCR-QD-435)<br>1.108 (2026-11-15): HandoverOptions and the option types are declared in Handover.ts; guard shares enforce's handover module; the facade's filter takes no resource (ARCH-90, CCR-QD-434)<br>1.107 (2026-11-15): @qadi/core: the four collections take HandoverOptions (ARCH-90, CCR-QD-434)<br>1.106 (2026-11-15): @qadi/core: HandoverOptions replaces LoadedEnforceOptions; guard takes it (ARCH-90, CCR-QD-434)<br>1.105 (2026-11-14): @qadi/core: valueLabel added, the one label rule (ARCH-88, CCR-QD-432)<br>1.104 (2026-11-14): @qadi/core: valueText added (ARCH-88, CCR-QD-432)<br>1.103 (2026-11-14): @qadi/core: describeDecodeRefusal, decodeRefusalAnnotations, DecodeRefusalAnnotations, decodeRefusalOf, decodeSinkRecordWithJson and DecodedSinkRecord added; @qadi/devtools: MalformedReason removed (CCR-QD-431)<br>1.102 (2026-11-14): @qadi/core: HydrationDropReasonOf and HydrationDropRow added (CCR-QD-430)<br>1.101 (2026-11-14): @qadi/core: WIRE_VERSION added; WIRE_VERSIONS is readonly [2] (CCR-QD-429)<br>1.100 (2026-11-12): @qadi/devtools/react: TimelineStatus added; UseTimeline carries status and restart; SimulationSnapshot's checked baseline carries its reading (CCR-QD-427)<br>1.99 (2026-11-12): @qadi/devtools/react: DiagnosticsStatus and DiagnosticsSnapshot added; DiagnosticsDockOptions declared in model/DiagnosticsFeed.ts; useDiagnostics returns { status, reading }; useTimeline's read is scoped (ARCH-82, CCR-QD-425)<br>1.98 (2026-11-12): evaluationEnvironment, EvaluationEnvironmentOptions, EvaluationShadowing and EvaluationClock added; SimulationClock removed; qadiReviewLayer and TestLayerOptions rows name the environment and the clock (ARCH-81, CCR-QD-424)<br>1.97 (2026-11-12): EvaluateOptions' module is Question.ts; EvaluationServices' and StandingEvaluationServices' is EvaluationServices.ts (ARCH-80, CCR-QD-423)<br>1.96 (2026-11-12): untrustedDecoder and its types added; PolicyFromJson, UNTRUSTED_DECODE_OPTIONS and exceedsJsonDepth removed; MAX_DECODE_DEPTH's module; PolicyNotJson; nine hydration reasons; ArchiveRefusal.TooDeep (ARCH-78, CCR-QD-421)<br>1.95 (2026-11-12): @qadi/core: PortName, PortSpanName and PortSpanOf are declared in PortName.ts, a leaf with no metrics (ARCH-77, CCR-QD-419)<br>1.94 (2026-11-11): @qadi/http: addGuardedRoute is declared in GuardRoute.ts, the /__permissions routes in PermissionRegistryRoute.ts; no export changed (ARCH-75, CCR-QD-417)<br>1.93 (2026-11-11): @qadi/devtools: HeldChoice added (a choice from a list: Empty, Listed, Evicted; PolicyChoice's three non-seeded arms, which were None and Chosen); useOwnedSimulationSession removed, unreleased; useSimulationSession builds its session in a scope the component owns (ARCH-74, CCR-QD-416)<br>1.92 (2026-11-11): @qadi/devtools: makeSimulationSession is scoped (an Effect needing a Scope); SimulationSession loses reap, hasRetired and dispose and gains setAction and choosePolicyAt; PolicyMenu, PolicyMenuOption, SweepCost, BaselineReading, RecordOutcome and ObligationState listed; the owned hooks return undefined until their session exists (ARCH-73, ADR-QD-137)<br>1.91 (2026-11-11): SourceChoice, SourceOption and SourceRefusal listed at model/SimulationSource.ts, where they are declared; availability and the reason sentences are prepareSource's (ARCH-72, BEH-QD-455, CCR-QD-414)<br>1.90 (2026-11-11): AskedOf named beside ArgsOf (ARCH-70, ADR-QD-134, CCR-QD-412)<br>1.89 (2026-11-11): the PortServingFacet row (which also named the facet's leaf map) becomes PortServingFacet, LeafRequests, ReadSite and LeafOf; the PortDescription row names asks and its request parameter (ARCH-70, ADR-QD-134, CCR-QD-412)<br>1.88 (2026-11-10): @qadi/http: devtoolsRoutes and DevtoolsRoutesOptions, the devtools surface mounted by one guarded call (ARCH-66, CCR-QD-408)<br>1.87 (2026-11-10): @qadi/http: devtoolsPath, DevtoolsRoute, DevtoolsRouteOptions and DecisionBacklogOptions; every devtools route constructor takes a prefix (ARCH-66, CCR-QD-408)<br>1.86 (2026-11-10): KeyRefusal, UnkeyableKind and describeKeyRefusal added; PortDescription.key returns a Result (ARCH-65, CCR-QD-407)<br>1.85 (2026-11-10): core: roleWalk and RoleStep, the public projection of the role walk (ARCH-64, ADR-QD-128, BEH-QD-400, CCR-QD-406)<br>1.84 (2026-11-10): @qadi/devtools: SimulationSession's row names replay(entry), which re-seeds every time, beside seed's same-row guard (ARCH-63, BEH-QD-390, CCR-QD-405)<br>1.83 (2026-11-10): @qadi/audit: AuditDecisionSinkOptions.storeCallTimeout (ARCH-62, CCR-QD-404)<br>1.82 (2026-11-10): @qadi/audit: the doubles' legacy failWith/failStageWith/failCommitWith options are removed; the scripts are the one way (ARCH-62, CCR-QD-404)<br>1.81 (2026-11-10): @qadi/audit: AuditPortReply and the doubles' script types (ARCH-62, CCR-QD-404)<br>1.80 (2026-11-10): core: decisionsTotal, denialsByPolicyTagTotal, evaluationDurationMillis, evaluationErrorsTotal, decisionCacheLookupsTotal, predicatesTranslatedTotal added (EvaluationMetrics.ts), CacheOutcome moves there, CacheLookup stays in DecisionCache.ts (CCR-QD-401); http: addGuardedRoute's loader is optional (CCR-QD-402); devtools: SimulationField, FieldView, ChipView, ChipAdded added, EditKind gains DropSignature and AddSignature, UnseededField carries key, the session gains addChip, removeChip and SimulationSnapshot.fields (CCR-QD-400) (ARCH-61)<br>1.79 (2026-11-10): core: encodeDecisionStream, EncodeDecisionStreamOptions, DecisionStreamFrame, decodeDecisionStream, ReceivedFrame, DecisionStreamRead added; the stream vocabulary and cursor text are declared in DecisionStream.ts; DehydrationDropReason gains UnencodablePolicy (eight reasons); http: frame, syncedFrame and decisionFrames removed, decisionStreamRoute writes core's encodeDecisionStream as SSE; react: HydrationDrop and HydrationDropReporter take the reason as a second parameter and DehydrateOptions.onDropped takes a HydrationDrop; devtools: sourceFromEventSource is the EventSource adapter over decodeDecisionStream (ARCH-60, CCR-QD-397, CCR-QD-398)<br>1.78 (2026-11-10): audit: SignatureLedgerKey, LedgerPair, ledgerKeyOf, SignatureLedgerReadError, checkSignatureLedger, checkSignatureHistoryScoping, LedgerConformanceViolation, LedgerConformanceOptions added, SignatureLedger is a keyed store; http: AccessNotDeclared added, ApiGuardRefusal has three members, endpointAccess, EndpointAccess and misplacedDeclarations removed (private to AccessPlan.ts), AccessDeclarationKey sourced from GuardApi.ts (ARCH-59, ADR-QD-117, ADR-QD-118, CCR-QD-395, CCR-QD-396)<br>1.77 (2026-11-09): the record-codec vocabulary paragraph names its two leaves, SinkWire.ts and JsonRefusal.ts; no export changed (ARCH-54, ADR-QD-116, CCR-QD-393)<br>1.76 (2026-11-08): PortServing and PortServingOf move to PortServing.ts beside the new PortServingFacet and ServedLeaves; PortDescription gains serving; PortWire loses asked (ARCH-53, ADR-QD-114, CCR-QD-392)<br>1.75 (2026-11-08): tabulatePorts takes the per-port layer form and the separate layer builder is removed; PortFixtures is per-port answers or a layer and fixturePortsLayer takes one argument (ARCH-53, CCR-QD-392)<br>1.74 (2026-11-08): no export added or removed: `frame` is declared in the package-private `DecisionLogHttp.ts` and public through `DecisionStreamRoute.ts`; `DecisionStreamOptions` extends that module's options, which `decisionBacklogRoute` and `decisionFrames` take (ARCH-50, CCR-QD-389)<br>1.73 (2026-11-08): MissingQadiProviderError is declared in the leaf MissingQadiProviderError.ts and re-exported from QadiProvider.tsx; no export added or removed (ARCH-49, ADR-QD-111, CCR-QD-388)<br>1.72 (2026-11-08): verifySequenceIntegrity and SequenceIntegrityError are defined in the internal ArchiveFacts.ts and re-exported through SequenceIntegrity.ts; SequenceNumberInvalid added, the writer's refusal of a sequence number the reader cannot decode (ARCH-48, ADR-QD-110, CCR-QD-387, code review WR-01)<br>1.71 (2026-11-08): PortWireSpan removed; PortSpanAttributes gains pose and a two-argument disclose; SignatureQuery carries the asker's requirement; SignatureAnswer re-described (ARCH-47, ADR-QD-109, CCR-QD-386)<br>1.70 (2026-11-08): no export added or removed: `AuthorizeRequest.ts` is now the package-private request-enforcement module, `authorizeRequest` and `AuthorizedRequest` are public through `GuardApi.ts`; who wires each log line is corrected (ARCH-46, ADR-QD-108, CCR-QD-385)<br>1.69 (2026-10-08): the remote-port surface added — `PortWire`, `PortWireReply`, `RemotePortFailure`, `answerRemotely`, `askRemotely`, `remotePorts`, `PortServing`, `servingFor`, `servedPortCallsTotal`, `RelationshipDepth` (`@qadi/core`), `portRoutes`, `portRoutesUnguarded`, `remotePortsLayer` and `PORT_REPLY_STATUS` (`@qadi/http`); `PortDescription.wire`, `PortInterpreter`'s `"remote"` and `RelatedResult`'s value form noted (ARCH-31, ADR-QD-107, CCR-QD-382)<br>1.68 (2026-10-08): `makeDecision`, `DecisionStamp`, `AllowingTrace`, `DenyingTrace`, `isAllowingTrace`, `isDenyingTrace`, `decisionDisagreement`, `DecisionClaim` and `DecisionDisagreement` added to core; `Allow` and `Deny` are built from a stamp and a trace and derive their fields from it; `decodeDecision` returns a `Result`; `DecodeRefusal` gains `Inconsistent`; devtools `MalformedReason` gains `"inconsistent"` (**breaking**, ADR-QD-106, CCR-QD-301)<br>1.67 (2026-10-08): `@qadi/devtools`' interface is narrowed to its stores, host wiring and timeline readings (**breaking**, ADR-QD-047 and ADR-QD-099 amended, ARCH-40, CCR-QD-321). Package-private since: the simulator's mechanics (`simulate`, `simulationLayer`, `SimulationOptions`, `SimulationSource` and `fixtures`, `snapshot`, `live`, `causesIO`, `portsOf`, `capturing`, `replayLayer`, `emptyAnswers`, `answerCount`, `whatIf`, `sweepPlan`, `WhatIfOptions`, `compareOutcomes`, `isChanged`, `changedRows`, `composeEdits`, `applyEdits`, `editParts`, `Edits.ts`'s six, `remedyEdits`, `satisfyingValue`, `Synthesised`, `RemedySweep`, `Replay`, `replayInput`, `baselineDiff`, `matchesBaseline`, `unseededByReplay`, `subjectOf`, `evaluationOptionsOf`, `ResolvedSource`, `resolveSource`, `sourceOptions`, the 21 `SimulationForm` codecs), the screens' readings (`RoleNode`, `RoleSummary`, `roleSummary`, `grantPath`, `decidingSet`, `GateGroup`, `GateStateCount`, `GATE_STATES`, `gateGroups`, `isLocatable`, `locatableIds`, `instancesAsking`, `policyLabel`, `policiesSeen`) and, from `@qadi/devtools/react`, the panels (`DecisionLog`, `Inspector`, `FieldsPanel`, `ObligationList`, `PolicyExplorer`, `PolicyTree`, `QuestionsPanel`, `RoleViewer`, `ServicesPanel`, `Simulator`, `WhatIfTable`, `VerdictTag`, `EnvironmentTag`, with their props types) and the lens (`GateBox`, `isMeasurable`, `boxOf`, `boxesOf`, `drawLens`, `clearLens`, `gateIdAt`, `useLens`, `Lens`). 87 of the removed names were released in 0.11.0; 24 were not released<br>1.66 (2026-10-08): `@qadi/http`: `guardApi`, `ApiGuardRefusal`, `UnguardedEndpoints` and `EveryEndpointGuarded` added; `RequirePermissionLive`, `registerApi` and `guardRoute` removed from the surface; `MisplacedAccessDeclaration` and `RequirePermissionNotAttached` move to `GuardApi.ts` (ARCH-36, CCR-QD-311)<br>1.65 (2026-10-08): `isolatedMetrics`, `collectingLogger` and `CapturedLog` added to `@qadi/testing`; `PORT_FIXTURES` and `fixturePortsLayer` added to core; `TestLayerOptions` sets a port up through one `ports` table (`PortSetup`, `PortSetups`) and loses its `attributes`, `relationships`, `history` and `signatures` options (**breaking**, ADR-QD-094 amendment, CCR-QD-270)<br>1.64 (2026-10-08): `@qadi/devtools` gains `DiagnosticsReading` and `mergeReading`; `DevtoolsDockProps` loses `wiring`, `activity`, `portCalls`, `questions`, `hydration` and `hydrationMismatches` for one `reading`, and `QuestionsPanelProps` loses `hydrationMismatches` (**breaking**, ARCH-44, CCR-QD-241)<br>1.63 (2026-10-08): `@qadi/react` gains `useDevtoolsFeed`, `runtimeLayer`, `DevtoolsFeed` and `DevtoolsDiagnosticsFeed` (ARCH-34, BEH-QD-327, CCR-QD-240)<br>1.62 (2026-10-08): `ObligationDischarge` and `resourceIdOf` added to core; `SignatureLedger`, `SignatureLedgerShape`, `SignatureLedgerEntry`, `SignatureLedgerError`, `signatureHistoryFromLedger`, `ledgerEntryOf`, `LedgerKeySource`, `SignatureLedgerTest` and `SignatureLedgerTestHandle` added to audit; `ObligationRecord`'s optional identity keys named (ARCH-30, CCR-QD-220)<br>1.61 (2026-10-08): `@qadi/audit` gains `planPurge`, `PurgePlan`, `readAuditArchive`, `VerifiedArchive`, `ArchiveNotVerified` and `ArchiveRefusal`; `RetentionPlan.purged` is renamed `expired`; `getPurgeableEntries`, `enforceRetention` and the decommissioning checklist (`makeDecommissioningChecklist`, `completeDecommissioningStep`, `DecommissioningChecklist`, `DecommissioningStep`, `DecommissioningStepId`, `UnknownDecommissioningStep`) removed (**breaking**, ADR-QD-056 amendment, CCR-QD-230)<br>1.60 (2026-10-08): `sameVisibleFields` added; `FacadeOptions` added; the `logDenial`, `guardRoute` and `addGuardedRoute` rows follow the handler-denial log (ARCH-45, CCR-QD-264, CCR-QD-265, CCR-QD-266)<br>1.59 (2026-10-08): `enforceLoaded`, `enforceProjectedLoaded`, `LoadedEnforceOptions`, `filterProjected` and `filterStreamProjected` added to core; `@qadi/promise`'s `Qadi` gains `projected` and `filterProjected`; `enforceProjected` refuses `options.resource` (**breaking**, ADR-QD-104, CCR-QD-207)<br>1.58 (2026-10-08): `@qadi/audit` gains `AuditWriteOutcome`, `WrittenStaging`, `UnwrittenStaging`, `Durability`, `durabilityOf` and `AuditDecisionSinkOptions.onOutcome` (CCR-QD-204)<br>1.57 (2026-10-08): ARCH-37 — `hydrationDropMeaning`, `HydrationDropMeaning` and `isHydrationDropReason` added (what each hydration drop reason means is stated once, in core); `ProviderSignal` and `ProviderSignalReporter` added (`QadiProviderProps.onDeveloperSignal`); `HydrationWarning.ts` is now `DeveloperSignals.ts` (ADR-QD-041 amendment, CCR-QD-203)<br>1.56 (2026-10-07): `useQuestions` added; `AskedQuestion` is declared in `QuestionBook.ts` and re-exported from `QadiAtoms.ts`; `QadiAtoms` loses `decisionFor` and gains `decisions` (ADR-QD-103, CCR-QD-201)<br>1.55 (2026-10-07): `Diagnostics`, `DiagnosticsOptions`, `DiagnosticsStore`, `WiringRead`, `makeDiagnosticsStore`, `runDiagnostics`, `noDiagnostics`, `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS`, `useDiagnostics`, `DiagnosticsDockOptions` added; `AskedQuestionLike` is declared in the model and re-exported from the React entry point; `ServicesPanelProps.wiring` is a `WiringRead` (ARCH-24, CCR-QD-200)<br>1.54 (2026-10-07): `makeSimulationSession`, `SimulationSession`, `SimulationSnapshot`, `SimulationSessionInit`, `RunState`, `RunKind`, `SimulationQuestion`, `PolicyChoice`, `ResourceText`, `SourceChoice`, `SourceOption`, `SourceRefusal`, `ResolvedSource`, `resolveSource`, `sourceOptions` and the `SimulationForm` codecs added to `@qadi/devtools`; `useSimulationSession`, `useOwnedSimulationSession`, `useSimulationSnapshot` added to its React entry point; `SimulatorProps` gains `session` (CCR-QD-199, BEH-QD-322)<br>1.53 (2026-10-07): `decodePortSpan`, `PortSpanAttributes`, `PortSpanAttributesLike`, `PortSpanRow`, `PortSpanRowOf`, `PortInterpreter`, `SpanValue`, `SpanFields`, `SpanKey`, `SpanStruct`, `SpanType` and `SpanOf` added to core; `PortDescription` gains `attributes`; devtools' `PortCallOf` and `WiredServiceName` added, `PortReport` gains `defaulted` and its `port` is a closed union, the five port rows follow the registry's order (**breaking**, minor; ADR-QD-094 and ADR-QD-051 amendments, CCR-QD-198)<br>1.52 (2026-10-07): `authorizeRequest`, `AuthorizedRequest` and `classifyHttpEnforcementFailure` added; `toResponse` accepts all twelve tags; `reauthCheck`, `handleEnforcementErrors` and `subjectExtractionFailedResponse` removed (**breaking**, BEH-QD-321, CCR-QD-197)<br>1.51 (2026-10-07): `endpointAccess`, `EndpointAccess`, `misplacedDeclarations`, `AccessDeclarationKey` and `MisplacedAccessDeclaration` added; `registerApi` can fail with `MisplacedAccessDeclaration` and `requiresPermission`/`AnnotatedEndpoint` no longer accept a group or an API (**breaking**, BEH-QD-320, CCR-QD-196)<br>1.50 (2026-10-07): `DecisionStreamEvent`, `DecisionRecordEvent` and `DecisionStreamSynced` added to core; `@qadi/http`'s `DecisionFrameEvent` and `DecisionStreamSynced` and `@qadi/devtools`' `DecisionEventName` removed (**breaking**, ADR-QD-097 amendment, CCR-QD-195)<br>1.49 (2026-10-07): the record wire's vocabulary and the three readings of an `EncodeRefusal` are declared in the leaf `SinkWire.ts` (no export renamed or removed); the `PolicyDecodeTooDeep` import-cycle claim is corrected (ADR-QD-102, CCR-QD-194)<br>1.48 (2026-10-07): `encodeRefusalPath`, `encodeRefusalAnnotations`, `EncodeRefusalAnnotations`, `describeEncodeRefusal` and `reportEncodeRefusal` added; `AuditEntryNotEncodable` carries `evaluationId` and `AuditDecisionSinkOptions` gains `onRefused` (ADR-QD-095 amendment, CCR-QD-193)<br>1.47 (2026-10-07): `foldTrace`, `TraceCases`, `foldAligned`, `AlignedNode`, `tracePathKey` and `RenderTraceOptions.indentLimit` added; devtools' `describeTracePath` added (ADR-QD-101, CCR-QD-191)<br>1.46 (2026-10-07): `foldPolicyCases`, `foldMatcherCases`, `foldExplanationCases` and their types and leaf helpers added (ADR-QD-090 amendment, CCR-QD-190)<br>1.45 (2026-10-07): `Question`, `QuestionOptions`, `questionOf` added and `DecisionCacheKey` removed; `createGuardHealthCheck` walks the ports and is not a decision (ADR-QD-100, CCR-QD-189)<br>1.44 (2026-10-07): entry points are a closed list: the `./*` subpath is removed from seven packages and the eight "Not listed above" rows for modules reachable only through it are deleted (they are no longer reachable); an "Entry points" table is added (ADR-QD-099, CCR-QD-188)<br>1.43 (2026-10-07): `decideSubject`, `SubjectOutcome` and `FilteredSubjectOutcome` added; the streamed subject-set siblings report per element (CCR-QD-187)<br>1.42 (2026-10-07): `planRetention`, `RetentionPlan` and `RetentionInputInvalid` added (CCR-QD-186)<br>1.41 (2026-10-06): `isFieldStrategy` (`FieldLattice.ts`) and `isCombining` (`ShortCircuit.ts`) added to "Not listed above" — the one membership test per closed union, read by the evaluator's lookups and by `renderExplanation` (ADR-QD-092 amendment, CCR-QD-183)<br>1.40 (2026-10-06): Pure v2, 0.11.0 (ADR-QD-096/097/078 amendments, CCR-QD-182) — `@qadi/core`: `SinkRecordJson` is the version-2 encoded type alone; `WireVersion` is `2` and `WIRE_VERSIONS` `[2]`; `decodeSinkRecord` refuses a record with no `version` (or any but 2) as `UnsupportedVersion`; `DecodeStoredRecordOptions` removed and `decodeStoredRecord`/`decodeStoredRecordString` take no options (**breaking**). `@qadi/react`: `DehydratedPayload`, `DehydratedDecisionsV1` and `DehydratedEntryV1` removed (**breaking**). `@qadi/devtools`: `sourceFromEventSource` loses `legacyEnvironment` (**breaking**). `@qadi/audit`: `AuditEntry` rows are version 2 only, and `decodeAuditEntry` refuses a pre-0.10 row<br>1.39 (2026-10-05): ARCH-11 (ADR-QD-097, CCR-QD-181) — `@qadi/core`: `makeDecisionLog`, `DEFAULT_LOG_CAPACITY`, `DecisionLog`, `DecisionLogRead`, `DecisionLogReader`, `LogCursor`, `LogEntry`, `DecisionLogEntries`, `formatLogCursor`, `parseLogCursor`, `storedRecordOrder`, `StoredRecordJson`, `encodeStoredRecord`/`encodeStoredRecordString`, `decodeStoredRecord`/`decodeStoredRecordString` and `DecodeStoredRecordOptions` added; `Stamped`, `StoredRecord`, `StoredDecisionRecord`, `StoredObligationRecord` and `stampRecord` move to `DecisionRecord.ts`; `decisionSinkRing`, `DEFAULT_RING_CAPACITY`, `decisionSinkFeed` and `DEFAULT_FEED_CAPACITY` removed (**breaking**). `@qadi/http`: `decisionStreamRoute` takes a `DecisionLogReader` and serves the backlog prelude; `frame` takes a `DecisionFrameEvent` and a cursor; `decisionFrames` takes one read's entries; `DecisionFrameEvent`, `DecisionStreamSynced`, `syncedFrame` and `decisionBacklogRoute` added. `@qadi/devtools`: `Source` is one scoped `read` (`SourceRead` added) and `sourceFromFeed` removed; `sourceFromEventSource` loses `environment`, gains `legacyEnvironment`/`syncTimeout` and reads the prelude; `DecisionEventSource` is `onEvent` per `DecisionEventName` (added)<br>1.38 (2026-10-05): ARCH-15 (ADR-QD-096, CCR-QD-180) — the record wire is versioned: `SinkRecordJson` is the closed union of version-1 and version-2 bytes, `DecodeRefusal` gains `UnsupportedVersion`, `WireVersion`/`WIRE_VERSIONS` added; every writer writes version 2 (the staged `wireVersion` option and `DEFAULT_WIRE_VERSION` were added and removed within this change); devtools' `MalformedReason` gains `"unsupported-version"`; `AuditEntry` rows are a union of wire versions<br>1.37 (2026-10-05): ARCH-09 (ADR-QD-095, CCR-QD-179) — `@qadi/core`'s record codec is four operations, `encodeSinkRecord`/`encodeSinkRecordString`/`decodeSinkRecord`/`decodeSinkRecordString`, over `SinkRecordJson`; `SinkRecordNotEncodable`/`SinkRecordNotDecodable` (with `EncodeRefusal`, `DecodeRefusal`, `OpaqueKind`, `UnrepresentableKind`, `WirePath`, `SinkRecordTag`) join the errors; `toWire`, `fromWireUnsafe`, `isJsonSafe`, `isRecordJsonSafe`, `encodeRecord`, `encodeRecordSync`, `decodeRecordWire`, `decodeRecord`, `EvaluationErrorSchema` and `SinkRecordWire` removed. `@qadi/http` gains `decisionFrames` and `DecisionStreamOptions.onRefused`, and `frame` fails with `SinkRecordNotEncodable`; `@qadi/audit` gains `decodeAuditEntry`; `@qadi/devtools`' `MalformedReason` gains `"too-deep"`<br>1.36 (2026-10-05): ARCH-10 (ADR-QD-094, CCR-QD-177) — `@qadi/core` gains the five port descriptions (`attributeResolverPort`, …), `PortDescription`, `PortShape`, `PortReply`, `PortScript`, `PortSpanName`, the doubles `scriptedPort`/`recordingPort`/`replyTable`/`PortDouble`, the registry `PortTypes`/`PORTS`/`DescriptionOf`/`ServiceOf`/`ShapeOf`/`ArgsOf`/`AnswerOf`/`ErrorOf`, `PortServices`/`PortLayers`/`PortOverrides`, `portsLayer`/`mapPorts`/`mergePorts`/`decoratePorts`/`forEveryPort`/`tabulatePorts` and their visitor types, and the seven missing wrappers (`decisionHistory…`, `signatureHistory…`, `customPredicateTimingOut`); `RetryingPortName`/`TimingOutPortName` removed; `RetryingLayer.ts`'s "Not listed above" row becomes `PortDerivation.ts`'s. `@qadi/testing` loses its eleven per-port doubles and `CallRecorder`; `@qadi/devtools` loses its five key functions and `PortActivity` gains `timeouts`<br>1.35 (2026-10-05): `@qadi/react` gains `outcomeOf` and `DecisionOutcome`; `DecisionResult` and `currentDecision` re-sourced to `DecisionOutcome.ts` (same public names, `currentDecision` now a projection of `outcomeOf`); `GateRenderState` noted as derived from the outcome's tag; the closing paragraph names `outcomeOf` (ADR-QD-093, CCR-QD-175)<br>1.34 (2026-10-05): `mergeFields` added beside `intersectFields`/`unionFields`, whose source (with `VisibleFields`) moves to `FieldLattice.ts`; `fieldStrategyLaws`/`StrategyLaws` and `effectiveCombining` added to "Not listed above" (ADR-QD-092, CCR-QD-174)<br>1.33 (2026-10-05): `judgeMatcher` and `Verdict` added to the matcher table; `Compare.ts`'s verdict functions added to "Not listed above" (ADR-QD-091, CCR-QD-173)<br>1.32 (2026-10-05): `ColumnFiniteness`, `FiniteGuard` and `FiniteExclusion` added — a `Range` excludes non-finite rows where the target can hold them, or refuses where it cannot exclude them; `@qadi/predicate-prisma` gains a required `floating` option, `floatingFieldsOf`, `PrismaTypedModelLike` and `PrismaTypedFieldLike`; the `isRangeBound` row says both operands (CCR-QD-172)<br>1.31 (2026-10-04): the predicate-compilation surface follows ADR-QD-079 — `@qadi/core` gains `toRenderable`, `RenderableNode`, `RenderRules` and the dialect-free leaf rules (`PredicateLiteral.ts`) and declares the one `PredicateNotRenderable` (`ACL018`, a `QadiError` member); both dialect packages re-export it, `@qadi/predicate-sql` gains `nullable`/`identifiers` options, `@qadi/predicate-prisma` gains `maxInValues`/`identifiers` (CCR-QD-158)<br>1.30 (2026-10-04): `@qadi/predicate-prisma` gains `CompilePrismaWhereOptions`, `PrismaModelLike`, `PrismaFieldLike` and `nullableFieldsOf` — `compilePrismaWhere` now takes a required nullability declaration (CCR-QD-157)<br>1.29 (2026-10-04): ARCH-05 (ADR-QD-078, CCR-QD-156) — `@qadi/core` gains `DecisionWire`/`DecisionWireAllow`/`DecisionWireDeny`, `encodeDecision`/`decodeDecision` (moved out of `SinkCodec.ts`, which embeds them with its bytes unchanged), `projectVisible` and `subjectEquivalence`; `ClientHydrationDropReason` loses `UnregisteredAtoms` and gains `UnsupportedPayloadVersion` and `MalformedPayload`. `@qadi/react` gains `SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, `AllowDisclosure`, `DenyDisclosure`, `permits`, `isSeeded`, `DehydratedPayload`, `DehydratedDecisionsV1`/`DehydratedEntryV1` (deprecated) and `QadiAtoms.hydrate`; `DecisionResult`/`currentDecision`/`DeniedNode` now name a `ClientDecision`; `InitialValues` is declared in `HydrationEngine.ts`<br>1.28 (2026-10-04): `foldPolicy`, `fieldsOf` and `POLICY_TAGS` (`Policy.ts`), `foldExplanation` (`Explanation.ts`) and `foldMatcher`, `matcherDepth` (`Matcher.ts`) added to the policy-inspection table; `childrenOf`'s prose corrected; `foldTree` (`TreeFold.ts`) added to "Not listed above" (ADR-QD-090, CCR-QD-170)<br>1.27 (2026-10-04): `EnforcementError` moved to `Errors.ts` and `StandingEvaluationServices`, `EnforcementErrorClass`, `EnforcementErrorClassTable`, `EnforcementErrorTagOf`, `EnforcementDenial`, `ENFORCEMENT_ERROR_CLASSES`, `classifyEnforcementError`, `ENFORCEMENT_ERROR_TAGS`, `ENFORCEMENT_DENIAL_TAGS` added to core; `@qadi/http` drops `ENFORCEMENT_ERROR_TAGS`, `DENIAL_STATUS`, `EnforcementErrorClass`, `classifyEnforcementError` and adds `HTTP_STATUS_BY_CLASS`, `HttpEnforcementFailure`, `HttpEnforcementTag`, `EnforcementErrorWire`, `EnforcementErrorWireTable`, `ENFORCEMENT_ERROR_WIRE`, `projectHttpEnforcementFailure`, `HTTP_ENFORCEMENT_TAGS`, `HTTP_ENFORCEMENT_ERROR_SCHEMAS`, `logSubjectExtractionFailed` (ADR-QD-081, CCR-QD-155)<br>1.26 (2026-10-04): `predicatePortCallsTotal` and `PredicatePortName` added to the metrics/types tables; `PortAccess.ts` and `ShortCircuit.ts` exports added to "Not listed above" (ADR-QD-077, CCR-QD-153)<br>1.25 (2026-10-04): `Permit`, `Admitted`, `Refused` added to the `@qadi/audit/CircuitBreaker.ts` row — the breaker's interface is now `status` plus `withPermit` (CCR-QD-154)<br>1.24 (2026-09-19): `childrenOf` (`Policy.ts`) added to the policy-inspection table — `policyDepth`'s explicit-stack children lookup is now exported so `Simplify.ts`'s `simplify` and `Explanation.ts`'s `explain` can share it rather than recurse natively over a caller-held `Policy` with no depth bound (.issues/medium/radia-perlman-RP-01.md)<br>1.23 (2026-09-19): `scripts/check-api-surface.mjs`'s MISSING check narrowed to the same `## Public API surface`-through-`## Not listed above` window STALE already read — a name backticked once in `## Mission`, `## Design philosophy` or a changelog entry used to satisfy it without ever earning a table row, which the whole-document scan let pass silently (100-lens audit, corroborated by armin-ronacher/grace-hopper/maxwell-brown/orta-therox/paul-chiusano/ryan-cavanaugh/sindre-sorhus/werner-vogels). `UNSUPPORTED` also now catches `export async function|enum|abstract class|let|var|import|declare`, forms that previously matched no pattern in the checker and were silently dropped from the surface instead of raising the hard error the checker's own contract promises (ryan-cavanaugh, RC-02). Both directions' prose above and in "Not listed above" updated to match<br>1.22 (2026-09-19): `RequiredPermissionShape` added to the `@qadi/http` table — `RequiredPermission`'s own Shape is now `PermissionRequirement` branded (`Brand.nominal`), closing the silent-overwrite gap a raw `{ permission, policy }` literal passed straight to `.annotate(RequiredPermission, {...})` left open. `AccessDeniedPublic` and `toAccessDeniedPublic` added to the core Errors section — `AccessDenied`'s no-trace public projection, formalizing the ad hoc redaction `QadiHttpError.ts` and `RequirePermission.ts` each reinvented; `AccessDeniedRefused`'s row corrected to describe it as that projection, annotated, rather than an anonymous tag-only `Schema.TaggedStruct`<br>1.21 (2026-09-14): `RequirePermissionClientError` and `passthroughClientLayer` added to the `@qadi/http` table — `RequirePermission` now declares `requiredForClient: true` with a `clientError` derived from its own `error:` schemas, so a generated client's static type includes every enforcement outcome automatically (ADR-QD-075, BEH-QD-263, CCR-QD-151)<br>1.20 (2026-09-09): `collectingTracer` (`@qadi/testing/CollectingTracer.ts`) added — the span-capturing `Tracer` five test files (`SubjectSet.test.ts`, `Evaluate.test.ts`, `WhatIf.test.ts`, `PortCalls.test.ts`, the port-calls feature steps) each hand-rolled a near-identical copy of is now one shared implementation the non-`@qadi/core` call sites import; `@qadi/core`'s own two keep a hand-copied twin in `test/helpers.ts` for the same circular-import reason `testLayer`/`subjectWith` already document there (issue #108, CCR-QD-146)<br>1.19 (2026-09-09): `isJsonSafe`/`isRecordJsonSafe` rows corrected — `@qadi/audit`'s `encodeAuditEntry` called `isJsonSafe(resource)` directly, not `isRecordJsonSafe`, so `policy`'s `HasCustom.params` reached the wire unchecked; it now calls `isRecordJsonSafe` like `@qadi/http`'s decision-stream route already did, and both rows are corrected to say so (issue #104, CCR-QD-143)<br>1.18 (2026-09-08): `AccessDenied`/`UndischargedObligation` are now `Schema.TaggedError` too (ADR-QD-072, narrowing ADR-QD-060 to all eleven `EnforcementError` tags); `TraceSchema`'s Source corrected from `SinkCodec.ts` to `Decision.ts`, where it moved to avoid an import cycle. `@qadi/http`'s table gains nine `httpApiStatus`-annotated `*Response` schemas and three tag-only `*Refused` schemas (`QadiHttpError.ts`); `handleMiddlewareEnforcementErrors` removed (deleted — `RequirePermission`'s declared `error:` lets `HttpApiMiddleware` encode nine of the eleven tags itself); `subjectExtractionFailedResponse` added, now exported (issue #98, CCR-QD-141)<br>1.17 (2026-09-08): `SubjectIdSchema`/`ResourceIdSchema` (`Identity.ts`) and `EvaluationErrorSchema` (`SinkCodec.ts`) added — the nine wire-crossing `EvaluationError` tags are now `Schema.TaggedError` classes (ADR-QD-060), so `SinkCodec.ts`'s hand-mapped `ErrorSchema`/`encodeError`/`decodeError` are deleted and `EvaluationErrorSchema` is their union directly (CCR-QD-140)<br>1.16 (2026-09-08): Issue #78's untrusted-input sweep. `exceedsJsonDepth` (`DecodeDepthGuard.ts`) moved out of "Not listed above" into the Policy table: `@qadi/core`'s barrel now re-exports `DecodeDepthGuard.ts` directly, so it is reachable as `@qadi/core`'s own export, not only via the `./DecodeDepthGuard` wildcard subpath. `UNTRUSTED_DECODE_OPTIONS` (`Policy.ts`) added to the same table — previously module-private, now exported so `SinkCodec.ts`'s `decodeSinkRecordWireUnknown` can share Policy.ts's excess-property stance instead of decoding its embedded `Policy` with no `ParseOptions` at all. `hydrateDecisions` (`@qadi/react/Hydration.ts`) now runs `exceedsJsonDepth` ahead of `decodeEntryFields`/`decodePolicy`, closing the one recursive decode boundary `DecodeDepthGuard.ts`'s and `SinkCodec.ts`'s own doc comments had named as "tracked separately"; `ClientHydrationDropReason` gains a fifth member, `EntryTooDeep` (CCR-QD-139)<br>1.15 (2026-09-08): Three re-audit findings corrected (issue #73). "Not listed above" said the `Explanation` union has eight members, `Requirement`/`All`/`Any`/`Negated`/`Named`/`Owing`/`Row`/`Table` — it has seven, and `Row` is the shape of one `Table.rows` entry, not a union alternative. `mergeSources`'s Kind cell carried a description sentence instead of `function`, the same prose-in-the-wrong-cell defect this document's own header note says the gate cannot catch. `HydrationMismatch`/`HydrationMismatchReporter` and `HydrationDrop`/`HydrationDropReporter` are declared in `HydrationWarning.ts` and only re-exported from `QadiAtoms.ts`/`Hydration.ts`; their rows now say so, matching the `SignatureInput` row's existing convention (CCR-QD-123)<br>1.14 (2026-09-07): The Public API surface section's gate description scoped down further — it now also states plainly that `scripts/check-api-surface.mjs`'s STALE check reads Export-column table cells only (a name mentioned solely in prose is not staleness-checked) and that both checks are name-existence-only (no arity/parameter/return-type comparison), matching Rev 1.11's Kind/Source scoping rather than leaving those two gaps implicit (CCR-QD-111)<br>1.13 (2026-09-07): `exceedsJsonDepth` (`@qadi/core/DecodeDepthGuard.ts`) added to "Not listed above" — `Policy.ts`'s and `SinkCodec.ts`'s previously hand-duplicated depth guard is now one shared implementation both import (H6)<br>1.12 (2026-09-07): `handleEnforcementErrors`/`handleMiddlewareEnforcementErrors` added (`QadiHttpError.ts`) — the enforcement-error-to-response mapping `GuardRoute.ts` and `RequirePermission.ts` had each duplicated inline is now shared, as two monomorphic functions rather than one generic (`Effect.catchTag`'s array form cannot narrow a generic pass-through error type); `frame`/`reauthCheck` descriptions corrected to match their current implementation (`isRecordJsonSafe` covers `policy` too, `reauthCheck` now uses `assert`'s obligation-discharging semantics rather than a bare `isAllowed`)<br>1.11 (2026-09-07): Noted that `scripts/check-api-surface.mjs` (gate 13) validates the Export column only — Kind and Source are prose, unverified by the gate<br>1.10 (2026-09-06): `decisionStreamRoute` gains an optional `reauth` — a periodic re-extraction of the subject and re-evaluation of the policy against an open `/__decisions` connection, ending it on the first failed recheck; `DecisionStreamOptions` and `reauthCheck` added (CCR-QD-107)<br>1.9 (2026-09-06): Eleven exports the checker's wildcard-subpath blind spot had hidden from every review — `parseFieldPath`/`Containment`/`compareFieldPaths`/`project` (`@qadi/core/FieldPath.ts`), `wrapService` (`@qadi/core/RetryingLayer.ts`), `CircuitBreakerStatus`/`CircuitBreakerOptions`/`CircuitBreaker`/`makeCircuitBreaker` (`@qadi/audit/CircuitBreaker.ts`), `CallRecorder`/`makeCallRecorder` (`@qadi/testing/CallRecorder.ts`) — added to "Not listed above"; `scripts/check-api-surface.mjs` now expands a `./*` wildcard subpath to every `src/*.ts` module instead of skipping it, and the STALE check now covers every table through "Not listed above", not only "Public API surface" (CCR-QD-102)<br>1.8 (2026-08-25): `hasSignature` implemented end to end — `HasSignature`/`hasSignature` (`Policy.ts`), `evaluateHasSignature` wired into `evaluateNode`, `Explanation`, `Predicate` (INV-QD-056) and `SinkCodec`; `SignatureHistory` graduates to the ninth service, seventh required; `SignatureHistoryUnavailable` joins `EvaluationError`/`QadiError`; full consumer wiring across `@qadi/testing`, `@qadi/http`, `@qadi/devtools`, the Next.js example and the Gherkin suite; `@qadi/audit` harmonized — `ElectronicSignature` retired in favor of the canonical `Signature` (ADR-QD-057, ADR-QD-058, CCR-QD-089)<br>1.7 (2026-08-25): `createPermissionGroup`/`PermissionGroup` (permission-bundling ergonomics) and `createGuardHealthCheck`/`GuardHealthCheckResult` (a canary-evaluation readiness probe) added — both were ruled out of scope on both `wayfinder:map` efforts as "no open decision, build directly", so neither carries a ticket (CCR-QD-088)<br>1.6 (2026-08-25): `Signature`, `SignatureHistory` and `SignatureHistoryUnavailable` added — the canonical e-signature shape and its lookup port, resolving wayfinder ticket #13 ahead of the `hasSignature` Policy leaf itself; declared but not yet wired into `EvaluationServices` or the error unions (CCR-QD-087)<br>1.5 (2026-08-25): `@qadi/audit` added to the Packages table and given its own subsection — audit trail, staging, circuit breaker, retention and e-signature capture, composed onto `DecisionSink` (ADR-QD-056, CCR-QD-085)<br>1.4 (2026-08-25): `hasCustom`, `CustomPredicate` and its layers added — the policy tree's one escape hatch for logic the built-in matchers cannot express; eighth service, sixth required (ADR-QD-055, CCR-QD-082)<br>1.3 (2026-08-25): `@qadi/predicate-sql` and `@qadi/predicate-prisma` added to the Packages table and given their own subsections (ADR-QD-054, CCR-QD-079)<br>1.2 (2026-07-26): Drifted a second time — ten exports and `@qadi/promise` missing; the surfaces of all four public packages now listed, a "Not listed above" table added, and `scripts/check-api-surface.mjs` added as merge gate 9 so a third drift fails the build (CCR-QD-034)<br>1.1 (2026-07-26): Public API surface brought up to date — it had described the library as it was before any of the seven enablers shipped, omitting twenty-one exports and four errors; five services, not four (CCR-QD-025)<br>1.0 (2026-07-25): Initial release (CCR-QD-001) |

---

## Mission

Qadi decides whether a subject may perform an action, and which parts of the
result they may see. It is Effect-native: evaluation is an `Effect`, dependencies
are `Layer`s, and observability comes from Effect's tracing rather than a
bespoke port.

## Design philosophy

**One definition per concept.** The policy union's recursive type is
hand-written once, and the Schema — and from it the JSON codec — is built and
type-checked against that single definition. Every defect this library was
written to remove came from maintaining two representations of one thing and
letting them drift.

**Failure is not denial.** A broken attribute lookup is an error, never a
denial. Reporting an outage as "not authorized" sends engineers to audit
permissions instead of the backend.

**Defaults fail closed.** An unwired resolver denies. A missing subject holds
nothing. A wiring omission must surface as denials in testing, not as a silent
grant in production.

**Determinism is a feature.** Time and identifiers come from services, so a
decision — including its trace and duration — is reproducible under test.

**Say only what is true.** Capability that is not implemented, wired and tested
is not shipped. See [ADR-QD-016](decisions/016-gxp-out-of-scope.md).

## Packages

| Package | Description |
| ------- | ----------- |
| `@qadi/core` | Tokens, policy ADT, matchers, evaluator, enforcement |
| `@qadi/testing` | Fixtures, deterministic layers, recording resolvers |
| `@qadi/react` | `QadiProvider`, hooks, `Can`/`Cannot` |
| `@qadi/effect-ui` | Effect UI binding: decisions as queries, readers, headless `Can`/`Cannot`, page state |
| `@qadi/promise` | A Promise facade for callers who do not use Effect |
| `@qadi/http` | `effect/http`/`httpapi` bindings — enforcement middleware, subject extraction, permission registry |
| `@qadi/devtools` | A headless decision timeline, and a React dock that renders it |
| `@qadi/predicate-sql` | Compiles a `Predicate` to PostgreSQL, MySQL, or SQLite |
| `@qadi/predicate-prisma` | Compiles a `Predicate` to a Prisma `WhereInput` |
| `@qadi/audit` | Audit trail, staging, circuit breaker, retention and e-signature capture, composed onto `DecisionSink` |
| `@qadi/features` | Cucumber acceptance suite (private) |

## Public API surface

`scripts/check-api-surface.mjs` (merge gate 13) checks that the **Export**
column is complete and accurate: every export of every public package is
named somewhere between this heading and `## Worked example` — a table row
above or a "Not listed above" entry, as a backticked token — and every
backticked name in an **Export column of a table** is a real export of
something. A name backticked only in `## Mission`, `## Design philosophy` or
`## Packages` does not satisfy the first direction; both checks now read the
same window (2026-09-19 audit correction — a mention anywhere in the document
used to count, which let a name clear the gate without ever earning a table
row or a "Not listed above" reason). The **Kind** and **Source** columns are
not gated — the checker
does not confirm that a row's `Kind` matches the actual declaration form
(`function`/`type`/`interface`/`class`/…) of the export it names, or that
`Source` names the right file. Those two columns are prose, verified by
review rather than by the checker; treat a `Kind`/`Source` mismatch as a
documentation bug to fix by hand, not something a red gate would have
caught. Nor does the checker read prose outside a table's Export column —
a name mentioned only in a paragraph (a description, a cross-reference, an
example walkthrough) is not staleness-checked, so a rename that leaves a
paragraph naming the old identifier passes silently; only a table row
catches that. It is also **name-existence-only**: it confirms an
identifier resolves to *some* real export, not that the export's arity,
parameter types or return type match what the row (or any prose near it)
describes — a signature change under an unchanged name passes the gate
the same way a `Kind`/`Source` drift does. Closing either gap for real
means reading types, not text — see the checker's own top-of-file comment
for why that is a deliberate, open trade rather than an oversight.

### Tokens

| Export | Kind | Source |
| ------ | ---- | ------ |
| `permission`, `permissionKey`, `isValidSegment`, `createPermissionGroup` | function | `Permission.ts` |
| `Permission`, `PermissionKey`, `InferResource`, `InferAction`, `InferKey`, `PermissionGroup` | type | `Permission.ts` |
| `PermissionSchema` | schema | `Permission.ts` |
| `SEGMENT_PATTERN` | constant | `Permission.ts` |
| `role`, `flattenPermissions`, `flattenAll`, `roleNames`, `resolveRoleGraph` | function | `Role.ts` |
| `roleWalk`, `RoleStep` | function + type | `Role.ts` — the role walk, the one public projection of the traversal that flattening, role names and provenance read: each reachable role once by identity, pre-order, first path wins, every second edge a `Revisit` naming its first `Visit` (BEH-QD-400, ADR-QD-128) |
| `makeSubject`, `fromRoles`, `withAttributes`, `anonymous` | function | `AuthSubject.ts` |
| `AuthSubject` | type | `AuthSubject.ts` |
| `subjectEquivalence` | function | `AuthSubject.ts` — structural "same subject", the rule `DecisionCache`'s key relies on, shared with `@qadi/react`'s `subject` atom |
| `Role`, `RoleDefinition` | type | `Role.ts` |
| `SubjectId`, `ResourceId` | type | `Identity.ts` |
| `makeSubjectId`, `makeResourceId` | function | `Identity.ts` |
| `SubjectIdSchema`, `ResourceIdSchema` | schema | `Identity.ts` |
| `SUBJECT_ID_TAG` | constant | `Identity.ts` — the `"SubjectId"` brand tag as a value, so `Signature.ts`'s independently-declared `Schema.brand(...)` field imports it instead of repeating the string literal (MP-06) |

### Policy

| Export | Kind | Source |
| ------ | ---- | ------ |
| `Policy`, `FieldStrategy` | schema + type | `Policy.ts` |
| `RelationshipDepth` | schema | `Policy.ts` — `HasRelationship.depth`'s wire type, an integer in `[0, 64]`; a remote relationship question holds its `depth` to the same bound (ADR-QD-107) |
| `DEFAULT_MAX_DEPTH` | constant | `Policy.ts` — the evaluation-time bound (BEH-QD-038) |
| `MAX_DECODE_DEPTH` | constant | `UntrustedDecode.ts` — the structural bound every untrusted decode refuses past, 256, four times the evaluation-time bound; declared beside the strict options it was calibrated with (BEH-QD-059, ADR-QD-143) |
| `PolicyEncoded`, `RuleEncoded` | type | `Policy.ts` |
| `RoleName`, `ActionName`, `EventName`, `RelationName`, `LabelName` | schema + type | `Policy.ts` |
| `makeRoleName` | function | `Policy.ts` |
| `hasPermission`, `hasRole`, `hasAttribute`, `hasResourceAttribute`, `hasRelationship` | function | `Policy.ts` |
| `hasAction` | function | `Policy.ts` |
| `hasActed`, `hasNotActed` | function | `Policy.ts` |
| `hasCustom` | function | `Policy.ts` |
| `hasSignature` | function | `Policy.ts` |
| `allOf`, `anyOf`, `not`, `labeled`, `anyOfRoles`, `allOfRoles` | function | `Policy.ts` |
| `defaultFieldStrategy` | function | `Policy.ts` — the `"AllOf"`/`"AnyOf"` -> `"Intersection"`/`"First"` mapping `allOf`/`anyOf` and `Explanation.ts`'s `isDefaultFieldStrategy` both now call, instead of each restating it (EK-04) |
| `obliged` | function | `Policy.ts` |
| `rules`, `permitWhen`, `denyWhen` | function | `Policy.ts` |
| `Combining`, `RuleEffect`, `Rule` | schema + type | `Policy.ts` |
| `effectiveEffect` | function | `Policy.ts` — the effect a rule row is evaluated as: `"Permit"` for `"Permit"`, `"Deny"` for any other value, so an in-process value outside the union fails closed; `evaluate`, `toPredicate`, `explain`, `foldAligned` and `@qadi/devtools`' remedies read it (ADR-QD-213) |
| `toJson`, `fromJson`, `toJsonValue`, `fromJsonValue` | codec | `Policy.ts` — `fromJson` and `fromJsonValue` decode through the untrusted decoder (`UntrustedDecode.ts`); `PolicyFromJson`, a schema that decoded untrusted text with no depth guard, was removed (ADR-QD-143) |
| `untrustedDecoder` | function | `UntrustedDecode.ts` — the one way untrusted JSON is decoded: `JSON.parse` (text), the stated unknown-key projection, the depth guard, an optional `prepare`, then a strict decode, returning a `Result` with a closed refusal (BEH-QD-486, BEH-QD-621) |
| `UntrustedDecoder`, `UntrustedDecoderOptions` | type | `UntrustedDecode.ts` — what `untrustedDecoder` builds (`decode`, `decodeText`) and what a seam adds (`unknownKeys`, required, beside `unwalked` and `prepare`) |
| `UnknownKeyPolicy` | type | `UntrustedDecode.ts` — what an envelope does with a top-level key its schema does not declare: `refuse` it, or `ignore` it, its value never read or walked (BEH-QD-621, BEH-QD-666, ADR-QD-170) |
| `UntrustedRefusal` | type + constructors | `UntrustedDecode.ts` — `NotJson`, `TooDeep`, `Malformed`; closed, so a seam maps it with `Match.tagsExhaustive` |
| `UntrustedValueRefusal` | type | `UntrustedDecode.ts` — `UntrustedRefusal` without `NotJson`, what `decode` of an already-parsed value can say |
| `UnwalkedKey` | type | `UntrustedDecode.ts` — the keys of a decoded type that `unwalked` may name: those typed `unknown` or `ReadonlyArray<unknown>` (INV-QD-306) |
| `PolicyDecodeTooDeep`, `PolicyNotJson` | error | `Policy.ts` |
| `eq`, `neq`, `inArray`, `exists`, `gte`, `lt`, `contains`, `fieldMatch`, `someMatch`, `everyMatch`, `size` | function | `Matcher.ts` |
| `dominates` | function | `Matcher.ts` |
| `subject`, `subjectId`, `resource`, `action`, `literal` | function | `Matcher.ts` |
| `SecurityLabel`, `LabelOrdering` | type | `SecurityLabel.ts` |
| `isSecurityLabel`, `compareLabels`, `labelDominates` | function | `SecurityLabel.ts` |
| `join`, `meet` | function | `SecurityLabel.ts` |
| `Obligation`, `ObligationOptions` | schema + type | `Obligation.ts` |
| `obligation`, `unionObligations`, `bindingObligations` | function | `Obligation.ts` |
| `FieldOptions`, `CombinatorOptions`, `HistoryOptions`, `HistoryScope`, `SignatureOptions` | type | `Policy.ts` |
| `Matcher`, `ValueRef`, `MatcherContext` | schema + type | `Matcher.ts` |
| `evaluateMatcher`, `judgeMatcher`, `referencesAction`, `referencesResource`, `getByPath` | function | `Matcher.ts` — `judgeMatcher` answers with a `Verdict` (why a matcher did not hold, not only whether); `evaluateMatcher` is `holds(judgeMatcher(…))`; `getByPath` lives in the package-private `Operand.ts` and is re-exported here, unchanged ([ADR-QD-166](decisions/166-one-module-owns-the-value-a-leaf-compares.md)) |
| `Verdict` | type | `Matcher.ts` (declared in `Compare.ts`) — `Held \| NotHeld \| ValueAbsent \| ReferenceAbsent \| Incomparable`, ordered: an absent value before an absent reference, both before incomparability |
| `simplify` | function | `Simplify.ts` |
| `explain`, `renderExplanation` | function | `Explanation.ts` |
| `Explanation`, `RenderOptions`, `RequirementKind` | type | `Explanation.ts` |
| `valueText` | function | `ValueText.ts` — the JSON text of a value, or `undefined` when it has none (a function, a symbol, `undefined`, a bigint, a cycle, a `toJSON` or getter that throws); never throws. The one guarded value-to-text function: `explain`'s literals and `@qadi/devtools`' remedy labels, search text and simulator form read through it (ADR-QD-154) |
| `valueLabel` | function | `ValueText.ts` — a value as a label: a bigint as its digits and `n`, otherwise `valueText`'s text, and where there is none an object as the fixed words `a value with no JSON form` and anything else as `undefined`; never throws. The one label rule, read by `explain` and `@qadi/devtools`' remedy labels (ADR-QD-154) |
| `thrownMessage` | function | `ThrownMessage.ts` — a caught value as text: an `Error` is its `message` when that is a string, anything else its `String` form, and where neither can be read the fixed words `a value that could not be described`; never throws. The one thrown-value-to-text rule: core's encode, key and custom predicate refusals, `@qadi/http`'s transport failure, `@qadi/react`'s reporter line and `@qadi/devtools`' capture read through it (ADR-QD-182) |
| `thrownName` | function | `ThrownMessage.ts` — a caught value's name for a log line: an `Error`'s `name` when it is an identifier of at most 64 characters, otherwise its `typeof`, and `unknown` when reading either throws; never its message, never throws. Read by `@qadi/devtools`' source, `@qadi/http`'s decisions route and `@qadi/effect-ui`'s `decisionLayer` (ADR-QD-182) |
| `causeMessage` | function | `ThrownMessage.ts` — an Effect `Cause` as text: its `Cause.pretty` rendering when that renders, otherwise `thrownMessage` of the value it failed or died with; never throws. The one cause-to-text rule: `customPredicatePort`'s defect and `@qadi/devtools`' timeline, diagnostics, explorer and gates feeds read through it (ADR-QD-182) |

### Evaluation and enforcement

| Export | Kind | Source |
| ------ | ---- | ------ |
| `evaluate` | function | `Evaluate.ts` |
| `EVALUATE_SPAN_NAME` | const | `EvaluationSpan.ts` — the name of the `qadi.evaluate` span, read through the span's own declaration and spelled nowhere else (ADR-QD-188), for a reader that must tell it from the port spans beneath it: `@qadi/devtools`' collector records which evaluations it saw by it (BEH-QD-917) |
| `Decision`, `Allow`, `Deny`, `Trace`, `isAllowed`, `project` | type + function | `Decision.ts` |
| `makeDecision`, `DecisionStamp`, `AllowingTrace`, `DenyingTrace`, `isAllowingTrace`, `isDenyingTrace` | function + type | `Decision.ts` — the one constructor of a `Decision`: `makeDecision(stamp, trace)` takes the verdict, `visibleFields`, `obligations` and `reason` from the trace root, and `Allow` and `Deny` take the same `(stamp, trace)` and derive their own fields from it, so a decision that disagrees with its trace cannot be built; `AllowingTrace` and `DenyingTrace` are the traces whose root allows and denies, `DecisionStamp` the evaluation id, subject id and duration that are not in a trace (ARCH-32, ADR-QD-106) |
| `decisionDisagreement`, `DecisionClaim`, `DecisionDisagreement` | function + types | `Decision.ts` — the one agreement rule: the first way a claimed verdict, fields, duties or reason contradicts a trace root (`"Verdict"`, `"VisibleFields"`, `"Obligations"`, `"Reason"`, `"DenyObligations"`), and the closed vocabulary that also names the record-level three (`"EvaluationId"`, `"SubjectId"`, `"PolicyTag"`). The record codec and `@qadi/react`'s hydration are its two adapters (INV-QD-170) |
| `projectVisible` | function | `Decision.ts` — `project`'s body after its verdict check: projects a record to a visible-field set with no `Decision` in hand, for `@qadi/react`'s seeded allow |
| `enforce`, `enforceProjected`, `check`, `decide`, `decideEach`, `assert`, `filter`, `filterStream`, `guard` | function | `Qadi.ts` — `decideEach(policy, resources, options?)` evaluates one policy against many resources and returns one `Result<Decision, EvaluationError>` per resource, in input order, never failing the call ([BEH-QD-885](behaviors/07-enforcement.md#beh-qd-885-one-policy-over-many-resources-keeps-each-rows-own-result)) |
| `enforceLoaded`, `enforceProjectedLoaded`, `filterProjected`, `filterStreamProjected` | function | `Qadi.ts` — the one-channel reads: the first two decide against the value the wrapped effect produced and hand over that same value (whole, or projected); the last two project each admitted item by its own decision (BEH-QD-324, INV-QD-108, ADR-QD-104) |
| `DecideEachOptions` | type | `Qadi.ts` — `EvaluateOptions` with `resource` and `evaluationId` refused (`never`) and `resourceConcurrency?: number` (default 1, a value that is not a positive integer reads as 1): the options of `decideEach` |
| `HandoverOptions` | type | `Qadi.ts` (declared in the package-private `Handover.ts`, re-exported) — `EnforceOptions` with `resource` refused (`never`); the options type of every entry point that hands over a value: `enforceProjected`, `enforceLoaded`, `enforceProjectedLoaded`, `guard`, `filter`, `filterStream`, `filterProjected` and `filterStreamProjected` |
| `EvaluateOptions` | type | `Question.ts` |
| `Resource` | type | `Resource.ts` |
| `resourceIdOf` | function | `Resource.ts` — a resource's id when it has a string `id`, else `undefined`: the writer's half of the rule `hasSignature`'s history read applies (INV-QD-120) |
| `decideSubjects`, `filterSubjects`, `decideSubjectsStream`, `filterSubjectsStream`, `decideSubject` | function | `SubjectSet.ts` — `decideSubjects`/`filterSubjects` never fail; a resolver failure for one subject is reported in the returned `failures`, and the rest of the batch's decisions are no longer discarded with it (issue #107). The streamed siblings report per element too: `decideSubjectsStream` emits a `SubjectOutcome`, `filterSubjectsStream` a `FilteredSubjectOutcome`, and neither fails with `EvaluationError`. `decideSubject` is the one per-subject step all of them fold over |
| `SubjectOutcome`, `FilteredSubjectOutcome` | type, const | `SubjectSet.ts` — `Data.taggedEnum`s with their constructors: `SubjectOutcome` is `SubjectDecided { subject, decision }` or `SubjectFailed { subject, error }`; `FilteredSubjectOutcome` is `SubjectAllowed { subject }` or `SubjectFailed { subject, error }` |
| `SubjectDecision`, `SubjectSetServices`, `SubjectEvaluationFailure`, `SubjectSetOutcome`, `FilteredSubjects` | type | `SubjectSet.ts` — `SubjectEvaluationFailure` pairs a subject with the `EvaluationError` its own evaluation raised; `SubjectSetOutcome` (`decideSubjects`'s return shape) is `{ decisions, failures }`, `FilteredSubjects` (`filterSubjects`'s) is `{ subjects, failures }` |
| `toPredicate`, `evaluatePredicate` | function | `Predicate.ts` |
| `Predicate`, `CompareOp`, `PredicateOptions`, `PredicateServices` | type | `Predicate.ts` |
| `toRenderable` | function | `RenderablePredicate.ts` — classifies a `Predicate` once, under a renderer's `RenderRules`, into a closed `RenderableNode` tree, or refuses with `PredicateNotRenderable`. Core still emits no dialect text (ADR-QD-079) |
| `RenderableNode`, `EqualityLiteral` | type | `RenderablePredicate.ts` — eight tags (`Constant`, `IsNull`, `Equals`, `Range`, `OneOf`, `All`, `Any`, `Not`), every `Compare`/`MemberOf` already validated and every NULL decision already made |
| `RenderRules`, `ColumnNullability`, `Negation`, `NullGuard`, `ColumnFiniteness`, `FiniteGuard`, `FiniteExclusion` | type | `RenderablePredicate.ts` — what a renderer declares (identifier rule, reserved columns, `maxInValues`, which columns may be NULL, whether its `NOT` is two- or three-valued, which columns can hold a non-finite number, whether it can exclude one from a range) and the per-leaf NULL and finiteness treatment derived from it. A nullability declaration can only narrow or refuse (ADR-QD-079); a `Range` on a column that may hold `±Infinity`/`NaN` carries `finiteGuard: "ExcludeNonFinite"`, which only removes rows, or is refused (`NonFiniteColumn`) by a target that cannot express it (CCR-QD-172) |
| `DEFAULT_MAX_IN_VALUES` | const | `RenderablePredicate.ts` — 1000 |
| `compilePredicate` | function | `RenderablePredicate.ts` — the compile shell both dialect packages share: applies `identifiers ?? "Ascii"` and `maxInValues ?? DEFAULT_MAX_IN_VALUES`, runs `toRenderable`, counts a `PredicateNotRenderable` on `outcomes.refused`, renders, then counts `outcomes.compiled`; a plain function with no span of its own (BEH-QD-596, ADR-QD-165) |
| `CompilePredicateOptions`, `CompileOutcomes` | type | `RenderablePredicate.ts` — `compilePredicate`'s options (`rules` is a dialect's `RenderRules` minus the two defaulted fields, and a value carrying either is refused by type) and the two counter series a compile reports to, each package's own (BEH-QD-597) |
| `SafeLiteral`, `IdentifierRule` | type | `PredicateLiteral.ts` |
| `isSafeLiteral`, `isRangeBound`, `isRenderableIdentifier` | function | `PredicateLiteral.ts` — the dialect-free leaf rules; `evaluatePredicate`'s `Gte`/`Lt` check both operands with `isRangeBound`, and `toRenderable` checks the bound with the same function (CCR-QD-172) |
| `EvaluationServices` | type | `EvaluationServices.ts` — `CurrentSubject \| EvaluationId \| PortServices`; the ports come from the registry (`Ports.ts`), so a port added there reaches every alias without an edit here (ADR-QD-094) |
| `StandingEvaluationServices` | type | `EvaluationServices.ts` — `Exclude<EvaluationServices, CurrentSubject>`, the services a runtime holds while the subject travels per call; `SubjectSetServices`, `QadiRuntimeServices`, `EvaluationServicesNone`, `@qadi/promise`'s `QadiLayer`, `DecisionStreamRoute.ts` and `RequirePermissionLive` all use it (ADR-QD-081) |
| `intersectFields`, `unionFields`, `mergeFields` | function | `FieldLattice.ts`, re-exported by `Decision.ts` — `mergeFields(strategy, sets)` merges allowing children's field sets exactly as `allOf`/`anyOf` do: never wider than its inputs, `undefined` for no inputs under a known strategy, `[]` for a strategy outside the union; `Intersection` and `Union` are independent of input order, byte for byte (ADR-QD-092) |
| `sameVisibleFields` | function | `FieldLattice.ts`, re-exported by `Decision.ts` — whether two visible-field sets disclose the same fields, judged by the lattice rather than by text: `undefined` equals only `undefined`, `[]` only a set that grants nothing, otherwise mutual per-spec containment (`["title"]` equals `["title.**"]`; `["address.**", "address.street"]` equals `["address.**"]`). Sound — equal sets project any data identically — and conservative, so a set covered only by a union of the other side's specs reads as different. `diffTraces` judges `FieldsChanged` by it (ARCH-45). Not for a check that two copies must be byte-equal |
| `VisibleFields` | type | `FieldLattice.ts`, re-exported by `Decision.ts` — a named `ReadonlyArray<string> \| undefined`: `undefined` is the field-visibility lattice's top ("all fields"), not "none"; `intersectFields`/`unionFields` and `Trace`/`Allow`'s `visibleFields` field are typed against it rather than restating the union at each site (D8, issue #107) |
| `renderTrace` | function | `Decision.ts` |
| `RenderTraceOptions` | type | `Decision.ts` — `indentLimit` caps indentation at `DEFAULT_MAX_DEPTH` (`Policy.ts`) levels by default and writes the depth as a number past it (BEH-QD-144, ADR-QD-101) |
| `foldTrace` | function | `Decision.ts` — the stack-safe, case-wise walk for a caller-held `Trace` (BEH-QD-319) |
| `TraceCases` | type | `Decision.ts` |
| `EnforceOptions`, `ObligationHandler`, `ObligationDischarge` | type | `Qadi.ts` (declared in the package-private `Handover.ts`, re-exported) — a handler receives one `ObligationDischarge`, `{ question, decision }`: the `Question` the allow answered and the `Allow` itself (ADR-QD-105) |
| `EnforcementError` | type | `Errors.ts` — moved from `Qadi.ts` so the tag-keyed class table is `satisfies`-checked beside `ERROR_CODES` (BEH-QD-270, ADR-QD-081); the package barrel is unchanged |
| `EnforcementErrorClass`, `EnforcementErrorClassTable`, `EnforcementErrorTagOf`, `EnforcementDenial` | type | `Errors.ts` — the closed `"denied"`/`"outage"`/`"wiringMistake"` union, the total tag-keyed table type over any failure union, and the tags and members of a given class (BEH-QD-270) |
| `ENFORCEMENT_ERROR_CLASSES`, `classifyEnforcementError`, `ENFORCEMENT_ERROR_TAGS`, `ENFORCEMENT_DENIAL_TAGS` | const + function | `Errors.ts` — the single partition of all eleven `EnforcementError` tags into classes, and the literal tag tuples `Effect.catchTag`'s array form needs; moved from `@qadi/http` so every adapter derives from one table (INV-QD-060, ADR-QD-081) |
| `Authorized` | type | `Authorized.ts` |
| `createGuardHealthCheck` | function | `GuardHealthCheck.ts` |
| `Question`, `QuestionOptions` | type | `Question.ts` |
| `questionOf` | function | `Question.ts` |
| `GuardHealthCheckResult` | type | `GuardHealthCheck.ts` |

#### Which of the six to call

`Qadi.ts`'s own header names the line that actually divides these six: **reporting
versus enforcing**. `decide` and `check` report — they hand back an answer and run
nothing, so any obligation is the caller's to read off the decision. `assert`,
`enforce`, `enforceProjected`, `enforceLoaded`, `enforceProjectedLoaded`, `filter`,
`filterProjected` and their streamed sibling enforce — each either runs work or hands
over data, so each refuses an allow whose obligation nobody has discharged
([ADR-QD-019](decisions/019-obligations.md)).

| Call | Use when | Returns | On denial |
| ---- | -------- | ------- | --------- |
| `decide` | You need the full decision — trace, visible fields, obligations — to inspect, log, or hand to `@qadi/react`'s hydration. | `Decision` (`Allow \| Deny`) | Carried in the `Decision`, never thrown |
| `check` | You need a plain yes/no gate, **and the policy carries no obligation**. A boolean has no room to represent one, so an obligation on an `Allow` a caller reaches through `check` is silently never discharged — reach for `decide` (or an enforcing call) the moment a policy might carry one. | `boolean` | `false` |
| `assert` | You have no `Effect` to wrap — a standalone precondition before a block of otherwise-imperative code. | `void` | Fails with `AccessDenied` |
| `enforce` | You have one `Effect` to guard, and its result should pass through unchanged. | `A`, the wrapped effect's own result | Fails with `AccessDenied`; the wrapped effect never runs |
| `enforceProjected` | You have one `Effect` returning a record, and the caller on the other side of it should see only the fields the policy allows — an API response, a UI prop, anything crossing a trust boundary. | `Partial<A>` | Fails with `AccessDenied`; the wrapped effect never runs |
| `enforceLoaded` | The policy reads the resource and one `Effect` loads it: the decision must be taken on the record that is returned, and the record passes through whole. | `A`, the loaded value | Fails with `AccessDenied`; the loader has run, its value is never handed over |
| `enforceProjectedLoaded` | As `enforceLoaded`, and the caller should see only the fields the policy allows — a resource-scoped read. | `Partial<A>` | Fails with `AccessDenied`; the loader has run, its value is never handed over |
| `decideEach` | You have many resources for one policy and want every row's own answer, failures kept: the batch behind a decisions endpoint. Reports, so it is not `filter`. | `ReadonlyArray<Result<Decision, EvaluationError>>`, one per resource in input order | A denial is a `Decision` in its row; a failure is that row's `Result.fail`, and the call itself never fails |
| `filter` | You have a list of items to authorize one at a time, each as the evaluation's `resource`, and want back only the ones allowed. | `ReadonlyArray<A>` | Denied items are dropped from the result, not surfaced individually |
| `filterProjected` | As `filter`, and each admitted item should come back narrowed to the fields its own decision allows; `filter` returns items whole. | `ReadonlyArray<Partial<A>>` | Denied items are dropped from the result, not surfaced individually |

The closest pair is `check` and `decide`: both report, so the choice is purely
about how much of the decision the caller needs — reach for `decide` by default and
drop to `check` only once it's clear the policy in question never carries an
obligation. The other close pair is `enforce` and `enforceProjected`: identical
enforcement behavior, differing only in whether the wrapped effect's result is a
record whose fields the policy should filter on the way out.

`enforceLoaded` and `enforceProjectedLoaded` are the pair to reach for when the policy reads
the resource: they run the effect first and decide against the value it produced, so what is
decided and what is handed over are one record (INV-QD-108). `enforce` and `enforceProjected`
decide first and can see no resource.

`filterStream`, `decideSubjectsStream` and `filterSubjectsStream` are streamed
siblings of `filter`, `decideSubjects` and `filterSubjects` respectively — same
per-item decision, `Stream.Stream` in and out instead of `ReadonlyArray`. Reach
for one only when the collection itself is a stream (paginated rows, say) or too
large to hold in memory as an array; `filter`/`decideSubjects`/`filterSubjects`
stay the default for the common case of a collection already in hand.

`guard` doesn't fit the report-versus-enforce split the six above are built
from — sharing `enforce`'s handover module, but shaped differently: rather than wrapping an
existing `Effect`, it takes a resource and a handler function,
`guard(permission, policy)(resource, handler)`, and hands the handler an
`Authorized<P>` witness that the check succeeded, as a value rather than
through the environment. Reach for it when downstream code needs proof, not
just an unblocked effect — a handler typed to require `Authorized<typeof
writeDocument>` cannot be called without going through `guard` first, which
`enforce` alone cannot express. See [ADR-QD-035](decisions/035-witness-guard-primitive.md).

`createGuardHealthCheck` is a readiness probe, not a seventh reporting or
enforcing call: it walks a caller-supplied canary `Policy` against the wired
ports, bypassing the decision cache and recording nothing, times it, and reports
`{ healthy, checkedAt, latencyMillis, errors }` without ever failing itself. It
reports whether the ports answered; it does not make a decision. A typed
`EvaluationError` counts as unhealthy; a clean allow or deny both count as
healthy, since the question is whether the ports answered at all, not what they
answered.

### Services

| Export | Kind | Source |
| ------ | ---- | ------ |
| `CurrentSubject`, `currentSubjectLayer`, `CurrentSubjectAnonymous` | service + layer | `CurrentSubject.ts` |
| `AttributeResolver`, `AttributeResolverNone`, `attributeResolverFromRecord` | service + layer | `AttributeResolver.ts` |
| `attributeResolverRetrying`, `attributeResolverBounded`, `attributeResolverTimingOut` | layer combinator | `AttributeResolver.ts` — every port has these three, each derived from its description (`PortDerivation.ts`): `…Retrying` annotates `qadi.attempts` on the caller's span, `…Bounded` rejects a permit count that is not a positive integer with `InvalidBoundedPermits`, and `…TimingOut` turns a call that does not settle in time into the port's own typed error rather than hanging the evaluation |
| `RelationshipResolver`, `RelationshipResolverNever`, `relationshipResolverFromEdges` | service + layer | `RelationshipResolver.ts` |
| `relationshipResolverRetrying`, `relationshipResolverBounded`, `relationshipResolverTimingOut` | layer combinator | `RelationshipResolver.ts` — same timeout-to-typed-error conversion as `attributeResolverTimingOut` |
| `DecisionHistory`, `DecisionHistoryUnknown`, `decisionHistoryFromEvents` | service + layer | `DecisionHistory.ts` |
| `actedOutcomeFromEvents` | function | `DecisionHistory.ts` — the outcome the `hasActed` row gives what the history port, read for a `hasActed` leaf at a site over these fixture events, answers (`Held` or `NotPerformed`, the fixture being a closed world), as a `Result` with no Effect; the fixture layer and it read one lookup |
| `decisionHistoryRetrying`, `decisionHistoryBounded`, `decisionHistoryTimingOut` | layer combinator | `DecisionHistory.ts` — the same three wrappers every port has, derived from `decisionHistoryPort` |
| `SignatureHistory`, `SignatureHistoryNone`, `signatureHistoryFromSignatures` | service + layer | `SignatureHistory.ts` |
| `signatureOutcomeFromSignatures` | function | `SignatureHistory.ts` — the outcome the `hasSignature` row gives what the signature port, read for a `hasSignature` leaf at a site over these fixture rows, answers (`Held`, `NoneOnFile` or `NoneMatching`), as a `Result` with no Effect; the fixture layer and it read one lookup |
| `signatureHistoryRetrying`, `signatureHistoryBounded`, `signatureHistoryTimingOut` | layer combinator | `SignatureHistory.ts` — the same three wrappers every port has, derived from `signatureHistoryPort` |
| `Signature`, `SIGNATURE_MEANINGS` | schema + constant | `Signature.ts` |
| `EvaluationId`, `EvaluationIdLive`, `evaluationIdSequential` | service + layer | `EvaluationId.ts` |
| `CustomPredicate`, `CustomPredicateNone`, `customPredicateFromRecord` | service + layer | `CustomPredicate.ts` |
| `customPredicateRetrying`, `customPredicateBounded`, `customPredicateTimingOut` | layer combinator | `CustomPredicate.ts` — a timed-out call's `CustomPredicateError.reason` is the deadline message |
| `attributeResolverPort`, `relationshipResolverPort`, `customPredicatePort`, `decisionHistoryPort`, `signatureHistoryPort` | port description | each port's own module — the port described once: name, method, span, a lens onto its one method, its typed-error constructors (`failure`, `defect`), its request `key`, its fail-closed `none` answer, its `fixture` and its span's `attributes` (a question annotated before the call, an answer annotated after, and `disclose`). Every wrapper and named default above is derived from it, and `PortAccess.ts`, `@qadi/devtools`' capture/replay and the doubles below read it (ADR-QD-094) |
| `PortDescription`, `PortShape`, `PortScript` | type | `PortDescription.ts` — a description's shape (its seventh parameter, `P`, is the request as far as a read site supplies it, its eighth types `attributes`, its ninth types `asks`, its tenth, `SpanName`, is the one literal `span` the description states (a pattern is refused at the registry) and its eleventh, `FixtureData`, is the plain data `fixture` builds the port's layer from; `fixture` is a required `(data) => Layer`, so a description without one does not compile; `asks` is a required `LeafRequests<P>`, the one statement of the request each policy leaf asks the port, ARCH-70, ADR-QD-134; `wire` is a required `PortWire<Args, A>`, ADR-QD-107; `serving` is a required `PortServingFacet<N, Args, P>`, ADR-QD-114; `key` returns a `Result<string, KeyRefusal>`, never a throw, and two requests share a key exactly when every argument is `Equal.equals`, ARCH-65); `PortScript` is what a scripted double does with each request |
| `KeyRefusal`, `UnkeyableKind` | type + constructors | `PortDescription.ts` — why a request has no key: `Circular`, `Unkeyable` (a function, a symbol, a symbol key or a class instance, which `Equal.equals` compares by identity or by a rule no text can reproduce), `Unreadable` (a getter or proxy trap threw) or `TooLarge` (the key's text would pass its bound: 262,144 UTF-16 code units for a port request, 65,536 for a question), each naming the path, `TooLarge` also the limit; a closed `Data.TaggedEnum`, so a request outside the key's domain is refused rather than collided with another (ARCH-65, ADR-QD-221) |
| `describeKeyRefusal` | function | `PortDescription.ts` — one sentence for each of the four `KeyRefusal` members, naming where in the request and what kind of value (for `TooLarge`, the limit), never the value itself |
| `isPortDefault` | function | `PortDescription.ts` — whether a service is its port's fail-closed default or a wrapper that carries it, read from a mark the default carries as an own symbol-keyed property naming its port (ARCH-94); every derived wrapper and `decoratePorts` copy it, a hand-written wrapper keeps it by spreading `inner`, and one that builds a fresh object reads as a real adapter; total over any value |
| `decodePortSpan` | function | `PortSpanEncode.ts` — declared with the span machinery it calls, and that module's only public name (BEH-QD-791); reads one port span's attributes through its description, each field on its own, so a wrong-typed or out-of-union value reads as absent and the rest are kept; `@qadi/devtools`' one read of a port span (BEH-QD-228) |
| `PortSpanAttributes`, `PortSpanAttributesLike`, `PortSpanRow`, `PortSpanRowOf`, `SpanOf` | type | `PortSpan.ts` and `Ports.ts` — a port's span attributes (question, answer, `pose` — the request's question as span values — and `disclose` — an answer and its request as the answer's span values, ADR-QD-109), the structural bound `PortDescription`'s `Span` parameter defaults to, the decoded row of a question and an answer (with `attempts`), that row read from a description's type, and a description's attributes type |
| `SignatureOutcome`, `ActedOutcome` | type | `SignatureMatch.ts` and `DecisionHistory.ts` — what a signature leaf's row and an acted leaf's row give: `Held`, `NoneOnFile` or `NoneMatching` for a signature, and `Held`, `Unknown`, `Performed` or `NotPerformed` for an acted leaf (`Performed` and `NotPerformed` say which opposite answer came back); the signature span's `disclose` reads the signatures and the request, and how many were on file is never recorded |
| `isHeld`, `LeafOutcome` | function + type | `LeafNeeds.ts` — `LeafOutcome` is every outcome a leaf's row gives, and `isHeld` narrows one to `Held` and nothing else, so an `Unknown` outcome never reads as held |
| `SpanValue`, `SpanFields`, `SpanKey`, `SpanStruct`, `SpanType`, `PortInterpreter` | type | `PortSpan.ts` — `PortInterpreter` is `"evaluate" | "toPredicate" | "remote"` (stated once, here with the span types, its schema package-private, ADR-QD-107, ADR-QD-204); the field vocabulary of a span struct: every field is a string, number or boolean ([INV-QD-044](invariants.md)'s floor as a type), under a `qadi.`-namespaced key; `PortInterpreter` is the closed set `qadi.interpreter` carries |
| `PortReply` | type + constructors | `PortDescription.ts` — `Answer`, `Fail`, `Die` or `Throw`, a closed tagged union, with `PortReply.answer`/`fail`/`die`/`throw` |
| `PortWire`, `DecodedQuestion` | type | `PortWire.ts` — what a port's question and answer look like on a wire: encode and decode each as a `Result` (never a throw); the wire is JSON only, what a span says is the description's `attributes` (ADR-QD-109), and the name an allowlist admits is the description's `serving.asked` (ADR-QD-114); `PortDescription.wire` ([BEH-QD-333](behaviors/34-remote-ports.md)) |
| `PortWireReply`, `PortWireRefusal` | schema + type | `PortWire.ts` — the closed reply an answering side gives: `Answered`, `Unavailable` (no cause) or `Refused` with `SubjectMismatch`, `Malformed`, `NotServed` or `Unencodable` |
| `RemotePortFailure`, `RemotePortError`, `describeRemotePortFailure` | enum + error + function | `PortWire.ts` — why an asker got no answer (`Unavailable`, `Refused`, `Transport`, `Undecodable`), the `Data.TaggedError` that carries it as the `cause` of the port's own typed error, and its one-sentence rendering |
| `answerRemotely`, `askRemotely`, `remotePorts` | function | `PortRemote.ts` — the two transport-free halves of a remote port and the layer that asks several ports through one `send` ([BEH-QD-329](behaviors/34-remote-ports.md), [INV-QD-241](invariants.md)) |
| `PortServing`, `PortServingOf`, `servingFor` | type + function | `PortServing.ts` and `PortRemote.ts` — a host's per-port serving declaration (a required attribute and predicate-name allowlist, optional relation and event lists, the signature port by explicit opt-in), declared in `PortServing.ts` beside the facet, and `servingFor`, the declaration derived from every port's `serving` facet for the policies a client may ask about ([BEH-QD-331](behaviors/34-remote-ports.md)) |
| `PortServingFacet` | type | `PortServing.ts` — what a description states about being served: the allowlist word (checked against the port's `PortServing` slot, so a disagreeing word does not compile), the name a request asks, and how a declaration admits and is declared; `PortDescription.serving` (ADR-QD-114, [BEH-QD-331](behaviors/34-remote-ports.md)). It states no leaf map: which leaf asks the port is the description's `asks` (ADR-QD-134) |
| `LeafRequests`, `ReadSite`, `LeafOf` | type | `PortDescription.ts` — the request each policy leaf puts to one port, keyed by the leaf's tag and only for the tags that port reads (`LeafRequests<P>`, what `PortDescription.asks` is, the successor of the facet's unreleased leaf map); where a read is made, the subject asking and the resource asked about, if any (`ReadSite`); and each policy tag mapped to its own node type (`LeafOf`), so an entry receives exactly its tag's leaf ([BEH-QD-446](behaviors/34-remote-ports.md), ADR-QD-134) |
| `scriptedPort`, `recordingPort`, `replyTable`, `PortDouble` | test double | `PortDoubles.ts` — any port's scripted double (answers, fails with the port's own error, dies or throws per request; an unscripted request answers the fail-closed default) and recording decorator (observes without absorbing), each with a typed, in-order call log |
| `EvaluationServicesNone` | layer | `EvaluationServicesNone.ts` — `Layer.merge(portsLayer(), EvaluationIdLive)`: every port's fail-closed default plus `EvaluationIdLive`; excludes `CurrentSubject` (ADR-QD-022) |
| `evaluationEnvironment`, `EvaluationEnvironmentOptions`, `EvaluationShadowing`, `EvaluationClock` | function + type | `EvaluationEnvironment.ts` — the one evaluation environment without a subject: ports arrive built, sequential ids from `idPrefix`, a clock layer, and a required `shadow` of `"none"` (an outer sink and cache stay in effect) or `"sinkAndCache"` (a discarding sink and a private cache per build); `EvaluationClock` is the `"live" \| "deterministic"` word testing and devtools each map to a layer ([BEH-QD-501](behaviors/06-services.md), ADR-QD-146) |
| `PortTypes`, `PORTS` | type + constant | `Ports.ts` — the closed registry of the five port descriptions, keyed by `PortName`; a port name without an entry is a compile error wherever a derived type indexes it (ADR-QD-094) |
| `PortServices`, `PortLayers`, `PortOverrides` | type | `Ports.ts` — the five port services as one union, one layer per port, and any subset of ports replaced by a layer of their own service |
| `PortFixtureData`, `PortFixtures` | type | `Ports.ts` — the plain data a port's fixture takes, read from each description's `fixture` (an attribute record, an edge list, an event list, a signature list, fixed custom-predicate verdicts by name), and any subset of the ports, each set up by `{ answers?, layer? }`: a layer wins over the same port's answers, and neither means the fail-closed default |
| `PORT_FIXTURES`, `fixturePortsLayer` | constant + function | `Ports.ts` — each port's fixture builder, read from its description's `fixture` and closed over `PortName` (a description without `fixture` does not compile), and the one place fixture data becomes an environment; `fixturePortsLayer(setups?)` names no port, deriving every slot from the registry (a layer, else the answers, else the default), and `@qadi/testing`'s `ports` option and `@qadi/devtools`' Fixtures simulation both pass their setups to it unchanged (ADR-QD-094, CCR-QD-270, CCR-QD-392) |
| `ServiceOf`, `ShapeOf`, `ArgsOf`, `AskedOf`, `AnswerOf`, `ErrorOf` | type | `Ports.ts` — a description's service, Shape, request tuple, the request as far as a read site supplies it (`AskedOf`, the `P` its `asks` build), answer and typed error, recovered from its type |
| `DescriptionOf` | type | `Ports.ts` — the description of the port named `K`, spelled through the registry, so a function generic in the port keeps its name, service and answer correlated (`answers[d.port]` and `d.none.answer` agree) |
| `tabulatePorts` | function | `Ports.ts` — one value per port, keyed by name: either a layer per port typed by its own service (the layer form, which `portsLayer` and `remotePorts` build with) or a value uniform across ports (an empty answer map per port) |
| `portsLayer` | function | `Ports.ts` — every port at its fail-closed default unless an override names it; each override has its own slot, so order cannot matter |
| `mergePorts`, `decoratePorts`, `forEveryPort` | function | `Ports.ts` — the five port layers as one layer; every port of a built environment rebuilt through one decorator (built once); a function run over every description in `PortName` order |
| `PortVisitor`, `PortLayerVisitor`, `PortDecorator` | type | `Ports.ts` — the generic function types `forEveryPort`, `tabulatePorts`' layer form and `decoratePorts` take |
| `DecisionCache`, `decisionCacheLayer` | service + layer | `DecisionCache.ts` |
| `DecisionSink` | service | `DecisionSink.ts` |
| `makeDecisionLog`, `DEFAULT_LOG_CAPACITY` | constructor + constant | `DecisionLog.ts` — one bounded sink that is also a readable history and a live feed; `ingest` reaches the backlog and every live reader; one `capacity` (a positive integer) bounds both (ADR-QD-097) |
| `DecisionLog`, `DecisionLogRead`, `DecisionLogReader` | type | `DecisionLog.ts` — the log; what one scoped `read` returns (`backlog` in `storedRecordOrder`, then `live`, each retained record exactly once, INV-QD-100); the `read`/`readEntries` view a route takes |
| `LogCursor`, `LogEntry`, `DecisionLogEntries` | type | `DecisionLog.ts` — a record's place in one log (`epoch`, the `Clock` time the log was made, and `seq`), a record with its cursor, and what `readEntries(after?)` returns (ARCH-11 D-11-g) |
| `GapCount`, `DroppedRecords` | type + constructors (`Data.taggedEnum`), type | `DecisionLog.ts` — how many records a reader lost, computed once, in core, from cursor `seq` gaps (BEH-QD-911, ADR-QD-237): `GapCount` is `Exact{ count }` or `Unknown` (a cursor from another epoch says nothing about how far behind a reader is, so it is never `Exact(0)`, INV-QD-470); `DroppedRecords` is `{ serverQueue, disconnectGap }`, the entries a live subscription dropped and what a resume missed. A retention eviction is not a drop; `DecisionLogRead` and `decodeDecisionStream`'s read carry it as `dropped` |
| `NO_DROPS`, `addDropped` | constant + function | `DecisionLog.ts` — a reader that lost nothing (`serverQueue` 0, an exactly-zero gap), and two counts as one: queue drops add and an unknown gap absorbs whatever it is added to, total and symmetric so a merged source folds its parts in any order (BEH-QD-911) |
| `formatLogCursor`, `parseLogCursor` | function | `DecisionStream.ts` (moved from `DecisionLog.ts`, ARCH-60) — the cursor's `<epoch>.<seq>` text form, strict, since it is the SSE `id` a reconnecting reader sends back as `Last-Event-ID` |
| `DecisionStreamEvent`, `DecisionRecordEvent`, `DecisionStreamSynced` | schema + type, type, schema + type | `DecisionStream.ts` (moved from `DecisionLog.ts`, ARCH-60) — the decision stream's protocol words, declared once for the writer (`@qadi/http`) and the reader (`@qadi/devtools`): the closed event names `"backlog" \| "synced" \| "message"` in protocol order, the `"backlog" \| "message"` subset that carries a stored record, and the `synced` frame's data `{ backlog: n }` with `n` a non-negative integer |
| `encodeDecisionStream`, `EncodeDecisionStreamOptions`, `DecisionStreamFrame` | function, type, type | `DecisionStream.ts` — the stream's order, written once: one `readEntries` as transport-free frames (`{ event, id?, data }`), the backlog in cursor order whatever order the read returned it in, one `synced` counting the backlog frames kept, then live `message` frames, each record frame's `id` its cursor; `after` is a transport's resume text and `encodeRecord` the caller's record bytes (`None` drops the frame), so the module is codec-free (BEH-QD-349, INV-QD-250, ARCH-60) |
| `decodeDecisionStream`, `ReceivedFrame`, `DecisionStreamRead` | function, type, type | `DecisionStream.ts` — the reader half: frames as a reader received them (`{ event, data }`) read back as a backlog, presented in `storedRecordOrder`, or none when no `synced` arrives within `syncTimeout` (two seconds), and a live stream; a `message` before `synced` is live and a later `synced` is skipped; the live half is a sliding queue of `capacity` live frames (default `DEFAULT_LOG_CAPACITY`) and the prelude is never truncated, a bad `capacity` throwing at the call; the effect never fails, and `decodeRecord` is the caller's (BEH-QD-349, ARCH-60, ADR-QD-220) |
| `decisionSinkForwarding`, `decisionSinkAll` | layer factory | `DecisionSinkForwarding.ts` |
| `decisionsTotal`, `denialsByPolicyTagTotal`, `evaluationDurationMillis`, `evaluationErrorsTotal`, `decisionCacheLookupsTotal`, `predicatesTranslatedTotal` | metric | `EvaluationMetrics.ts` — every evaluation metric, declared once and written through by `decideQuestion` (`Lifecycle.ts`), `getOrCompute` (`DecisionCache.ts`) and `toPredicate` (`Predicate.ts`), so a reader imports the value and reads it typed (`Metric.value(decisionsTotal.Deny)`) instead of matching an id string; `decisionsTotal` is a record of its two series keyed by `Decision["_tag"]` (`Allow`, `Deny`), never the untagged base counter; `decisionCacheLookupsTotal` is `qadi_decision_cache_lookups_total` by `CacheOutcome`; ids, descriptions and attributes unchanged (BEH-QD-368, INV-QD-259, ADR-QD-123) |
| `portCallsTotal`, `portRetriesTotal`, `portTimeoutsTotal`, `predicatePortCallsTotal` | metric | `PortMetrics.ts` — `predicatePortCallsTotal` counts `toPredicate`'s reads of `AttributeResolver`/`DecisionHistory`, a sibling of `portCallsTotal` rather than an attribute on it (ADR-QD-077); `portCallsTotal`, `portRetriesTotal` and `portTimeoutsTotal` each carry the five `PortName` values as `preregisteredWords` (issue #107) — every port has a retrying and a timing-out wrapper, so the wrapper metrics need no narrower domain (ADR-QD-094); `portTimeoutsTotal` is incremented when a `…TimingOut` wrapper converts a hang into a typed timeout error |
| `servedPortCallsTotal` | metric | `PortMetrics.ts` — `qadi_port_served_calls_total`, the reads `servePortRead` made into a port to answer a remote asker, by port; the third sibling of `portCallsTotal` and `predicatePortCallsTotal` (ADR-QD-107, ADR-QD-051 amendment) |
| `PortName` | type | `PortName.ts` — a port's identity, stated once in a leaf with no imports and no metric (ARCH-77): the element type of `PORT_NAMES`, the five port names, `portCallsTotal`/`portRetriesTotal`/`portTimeoutsTotal`'s closed domain |
| `PortSpanName`, `PortSpanOf` | type | `Ports.ts` — read from the registry, each description's own span literal (BEH-QD-227): `PortSpanOf<N>` reads registry entry `N`'s own span literal (its `PortDescription.span`), and `PortSpanName` is the closed set of the five, one per port; no table beside the descriptions restates them, and two registry entries cannot share one (`DistinctSpanNames` at `PORTS` is a compile error); a description outside the registry is not checked, so it can name any `qadi.` span |
| `PORT_NAMES` | const | `PortName.ts` — the closed port names in registry order, the one tuple `PortName` is the element type of and every port metric preregisters; a name is stated here once |
| `PredicatePortName` | type | `PortMetrics.ts` — `predicatePortCallsTotal`'s closed domain (the two-member subset `toPredicate` can read) |
| `hydrationDehydratedTotal`, `hydrationSeededTotal` | metric | `HydrationMetrics.ts` |
| `hydrationDroppedTotal`, `hydrationRechecksTotal`, `hydrationMismatchesTotal` | metric | `HydrationMetrics.ts` |
| `DehydrationDropReason`, `ClientHydrationDropReason`, `HydrationDropReason`, `HydrationDropReasonOf` | type | `HydrationMetrics.ts` — the keys of one table, each with its kind (`dehydration`, `payload` or `entry`, ADR-QD-152); `HydrationDropReasonOf<K>` is the reasons of kind `K`, `DehydrationDropReason` is the first kind and `ClientHydrationDropReason` the other two. Eleven reasons across both ends: `ForeignSubject` and `UnencodablePolicy` (dehydrate; the second a policy the constructors build and the policy schema refuses, ARCH-60), then `PayloadSubjectMismatch`, `MalformedEntry`, `UndecodablePolicy`, `EntryTooDeep`, `UnsupportedPayloadVersion`, `MalformedPayload` and `PayloadTooDeep` (hydrate; the last a payload nested past the decode bound outside its entries, ARCH-78), then `StaticPayload` and `PayloadWithFailure` (kind `payload`, raised only by `@qadi/effect-ui`'s `readPageState`, ADR-QD-240); `UnregisteredAtoms` was removed when the atom set took ownership of seeding |
| `hydrationDropReasons` | constant | `HydrationMetrics.ts` — the table's keys, in declaration order (the metric's preregistered order and the devtools panel's row order) |
| `hydrationDropMeaning`, `isHydrationDropReason` | function | `HydrationMetrics.ts` — what each reason means, stated once, on its row of the table: `hydrationDropMeaning(reason)` is `{ summary, remedy }` (the panel's sentence and the console's), and `isHydrationDropReason` narrows a metric key (a `string`) to a reason without a cast, testing an own key (`Object.hasOwn`) so an inherited name is not a reason |
| `HydrationDropMeaning`, `HydrationDropRow` | type | `HydrationMetrics.ts` — `HydrationDropMeaning` is `{ summary, remedy }`; `HydrationDropRow` adds the reason's `kind` and is the shape every row of the table satisfies, so a row without a kind does not compile |
| `GateState` | type | `GateState.ts` — the five render states a guard reports, worst news first, the keys of one module-private table (ADR-QD-162 applying ADR-QD-152); `@qadi/devtools`' display is keyed by it |
| `gateStates` | constant | `GateState.ts` — the table's keys in declaration order: `Failed`, `Denied`, `Rechecking`, `Pending`, `Allowed` (the devtools panel's sort order) |
| `isGateState` | function | `GateState.ts` — narrows a string to a `GateState`; own keys only, so `toString` is not a state |
| `makeGateRegistry` | function | `GateRegistry.ts` — builds an empty gate registry that owns its writer in an ES private slot; `onIdCollision` and `onListenerThrew` report nothing when absent, and one that throws is contained and dropped (ADR-QD-239) |
| `gateWriterFor` | function | `GateRegistry.ts` — the writer of a registry `makeGateRegistry` built, and `undefined` for a hand-built `{ instances, subscribe }` or any other object; the only path to a writer (ADR-QD-239) |
| `gateKeyOf` | function | `GateRegistry.ts` — the key a panel joins a guard to the question rows by, `<policy hash>:<canonical resource key>`, so a body and a ref to the same policy are one key; `none` for an unkeyable policy or resource (ADR-QD-239) |
| `GatePolicy` | type + constructors (`Data.taggedEnum`) | `GateRegistry.ts` — the policy a guard names: `Body { policy }` for a React guard, `Ref { ref }` for an Effect UI gate that holds only a `PolicyRefWire` (ADR-QD-239) |
| `GateBinding` | type | `GateRegistry.ts` — which binding registered an instance: `"react"` or `"effect-ui"` (ADR-QD-239) |
| `GateKind` | type | `GateRegistry.ts` — which surface an instance is, the closed union of the eight (`Can`, `Cannot`, `useCan`, `useDecision`, `useDecisionSuspense`, `usePolicies`, `useProjected`, `useQuestions`), moved from `@qadi/react` (ADR-QD-239) |
| `GateInstance` | type | `GateRegistry.ts` — one guard a registry lists: `id`, `binding`, `kind`, `policy`, `resource`, `state` and `element` (an `object`, since core has no DOM) (ADR-QD-239) |
| `GateHandle` | type | `GateRegistry.ts` — one registration and the only token that can `update` or `unregister` it; a stale cleanup can touch only the entry it made (ADR-QD-239) |
| `GateWriter` | type | `GateRegistry.ts` — what a binding may do to a registry, `register`; its calls and its handle's never throw (ADR-QD-239) |
| `GateRegistry` | type | `GateRegistry.ts` — the read side of a registry, `instances()` (the same reference until a change) and `subscribe`; the write side is reached only through `gateWriterFor` (ADR-QD-239) |
| `GateRegistryOptions` | type | `GateRegistry.ts` — `makeGateRegistry`'s two optional reporters, `onIdCollision` and `onListenerThrew` (ADR-QD-239) |
| `AttributeResolverShape`, `RelationshipResolverShape`, `RelationshipCheck` | type | resolver modules |
| `CustomPredicateShape` | type | `CustomPredicate.ts` |
| `RelatedResult`, `RelationshipEdgeInput` | type (`RelatedResult` also a value) | `RelationshipResolver.ts` — `RelatedResult` is a schema-derived const and type (`Related`, `Unrelated`, `Unknown`), the wire answer too (ADR-QD-107) |
| `RelationshipEdge` | value class | `RelationshipResolver.ts` |
| `DecisionHistoryShape`, `ActedQuery`, `ActedResult` | type | `DecisionHistory.ts` |
| `ActedEventInput` | type | `DecisionHistory.ts` |
| `SignatureHistoryShape`, `SignatureQuery`, `SignatureInput` | type | `SignatureHistory.ts` — `SignatureQuery` carries the asker's optional `meaning` and `signerRole` as context (never a filter: a store returns every signature on file), which the span and the request key record (ADR-QD-109) |
| `SignatureMeaning` | type | `Signature.ts` |
| `EvaluationIdShape`, `DecisionCacheShape` | type | service modules |
| `DecisionSinkShape`, `EvaluationOutcome`, `ObligationOutcome`, `SinkRecord` | type | sink modules |
| `Withheld`, `DecisionRecordOutcome`, `WithheldKept` | class, type, type | `DecisionRecord.ts` — a decision record's outcome as it can be in memory or on the wire: `Decided`, `Failed` or `Withheld`, the form a record takes when its redaction was total or its projection failed, keeping only whether it was an `Allow`, a `Deny` or which failure tag (`WithheldKept`); a reader shows "withheld", never an empty trace or reason (BEH-QD-909, INV-QD-468, ADR-QD-235). `EvaluationOutcome` stays what an evaluation yields; `DecisionRecordOutcome` is what a record's `outcome` holds |
| `Redaction`, `ResourceRedaction`, `SubjectAttributesRedaction` | type + constructors, type + constructors (`Data.taggedEnum`), type | `Redaction.ts` — one audience's closed redaction value: `resource` is `Whole`, `IdOnly` or `Paths{ paths }` (an allowlist of `FieldPath`s, the `id` kept only if listed) and `subjectAttributes` is `"Kept"` or `"Dropped"`; declared once on a sink (`DecisionSinkShape.redaction`, `makeDecisionLog({ redaction })`, `decisionSinkForwarding({ redaction })`) and applied at the one delivery every sink is reached through (BEH-QD-906, ADR-QD-235). A record carries no subject attributes, so `Dropped` governs host-authored text and every later exit that can carry them |
| `redaction`, `NO_REDACTION` | function + constant | `Redaction.ts` — `redaction({ resource?, subjectAttributes? })` builds a `Redaction` and throws at construction for a path that can never be right (an empty path or segment, a duplicate), as `decisionStreamRoute` throws for a bad reauth interval; `NO_REDACTION` is `Whole` and `Kept`, today's behaviour and what an undeclared redaction means (BEH-QD-906) |
| `redactRecord`, `redactPortRow`, `ERASED_TEXT` | function, function, constant | `Redaction.ts` — `redactRecord(redaction, record)` is a record as its audience may see it, total, with `NO_REDACTION` returning the record itself; the policy body and `subjectId` are never touched, host-authored text is replaced whole by `ERASED_TEXT` (`"[erased]"`, a typed placeholder in a string position), the resource id's rendering inside Qadi-authored text is scrubbed, `erased` states the classes and counts of what went, and a projection that fails yields the minimal record, never the original (BEH-QD-907, BEH-QD-908, BEH-QD-909, INV-QD-467, INV-QD-468). `redactPortRow` drops a port-call row's `resourceId` under a redaction that erases the resource id, the same value through the same module; an export reads only what a sink projected (BEH-QD-908, ADR-QD-235) |
| `DecisionRecord`, `ObligationRecord`, `Decided`, `Failed` | value class | `DecisionRecord.ts` — an `ObligationRecord` carries optional `subjectId`, `action` and `resourceId`, the question's identity and never its content (ADR-QD-105). A `DecisionRecord` also carries optional `traceId`, `spanId`, `policyRef` and `erased`, an `ObligationRecord` optional `traceId`, `spanId` and `erased`: each absent rather than empty, `traceId` and `spanId` the current span's own ids and absent when no tracer is installed (BEH-QD-903, BEH-QD-904, BEH-QD-907, ADR-QD-234) |
| `StoredRecord` | value class | `DecisionRecord.ts` — the producer's `environment` beside a `SinkRecord` `record`, one `Data.Class` with structural `Equal`/`Hash` and `.pipe`; a reader narrows on `stored.record._tag`; the wire's own envelope, true in memory too (ADR-QD-171) |
| `sinkRecordOrder`, `storedRecordOrder` | `Order` | `DecisionRecord.ts` — the one order a record is read in (INV-QD-039): by `at`, an unknown (`NaN`) time after every known one, two unknowns equal so a stable sort keeps arrival order; `storedRecordOrder` is the same over `stored.record`, so each reader orders what it holds |
| `DecisionWire` | schema + type | `DecisionWire.ts` — the wire form of a `Decision`, moved out of `SinkCodec.ts` so the record wire's outcome (`outcome.decision` of a `Decided` outcome, in wire version 1) and `@qadi/react`'s hydration entry derive from one definition. A tagged union: an `Allow` cannot carry a `reason` and a `Deny` cannot lack one |
| `DecisionWireAllow`, `DecisionWireDeny` | schema | `DecisionWire.ts` — the two members of `DecisionWire`, exported so a consumer deriving its own payload (`@qadi/react`'s hydration entry) derives from one verdict's fields |
| `encodeDecision`, `decodeDecision` | function | `DecisionWire.ts` — `encodeDecision` projects a `Decision` onto `DecisionWire` (omitting `visibleFields` when `undefined`); `decodeDecision` rebuilds one from an already-validated wire value through `makeDecision`, or returns the `DecisionDisagreement` when the wire decision contradicts its own trace |
| `SeededAllow`, `SeededDeny` | class | `SeededDecision.ts` — the server's decision as a client received it: a projection whose fields are the decision wire form's minus what the payload withholds (an allow's `visibleFields` an optional key, absent when the server sent none) and a `disclosure`, never a fabricated trace or reason (ADR-QD-157), plus an optional `subjectKey` on the class and never on the wire entry, the key the seed was decided for (ADR-QD-228, INV-QD-463) |
| `SubjectKey` | schema + type | `SubjectKey.ts` — the branded key naming one subject's identity and grants: `${id}#${digest}`, the digest 43 characters of unpadded base64url, parsed at the last `#`; a seed carries one so a waiting seed is read only for the subject it was decided for (ADR-QD-228) |
| `subjectKeyOf` | function | `SubjectKey.ts` — a subject's key, `${id}#${digest}`: SHA-256 (`Digest.Digest`, error `KeyRefusal`) or, given a `Mac.Key`, HMAC-SHA-256 (`Mac.Mac`, errors `KeyRefusal` or `CryptoError`) of the UTF-8 text of `canonicalKey` over the subject's id, roles, permissions and attributes, in unpadded base64url; an attribute `canonicalKey` refuses is a typed failure, never a key; memoised per subject object, and per key for the keyed form (BEH-QD-883) |
| `resourceKeyProjection`, `projectResource` | function | `ResourceProjection.ts` — `resourceKeyProjection` says which part of a resource can change a policy's decision, folded over the policy from its leaves, its matchers' resource paths and `LEAF_NEEDS`' `resourceId` column; `projectResource` cuts a resource to it, a present resource holding none of the keys giving `{}` and an absent one `undefined` (BEH-QD-884) |
| `ResourceProjection` | type + constructors | `ResourceProjection.ts` — the closed `None`, `Paths` (top-level keys, unique and in code-unit order) or `Whole`, with `ResourceProjection.None`, `Paths`, `Whole`, `$is` and `$match` (BEH-QD-884) |
| `SeededDecision`, `ClientDecision` | type | `SeededDecision.ts` — `SeededDecision` is `SeededAllow | SeededDeny`; `ClientDecision` is the closed union `Allow | Deny | SeededAllow | SeededDeny` a decision atom holds |
| `AllowDisclosure`, `DenyDisclosure` | schema + type | `SeededDecision.ts` — `Withheld`, or `Disclosed` with the server's trace (and a denial's reason) |
| `permits`, `isSeeded` | function | `SeededDecision.ts` — `permits` is the verdict read for a `ClientDecision` (`isAllowed` rejects one, on purpose); `isSeeded` tells a seed from this client's own evaluation |
| `AllowSeedFields`, `DenySeedFields` | schema | `SeededDecision.ts` — a seed's fields, stated once: the wire verdict's own minus what it withholds, plus its `disclosure`; the payload entry and the seed class are both built from them (ADR-QD-157) |
| `ALLOW_WITHHELD`, `DENY_WITHHELD` | const | `SeededDecision.ts` — the wire keys an allow entry, and a denial entry, do not carry (ADR-QD-157) |
| `SeedEntry` | schema + type | `SeededDecision.ts` — one payload entry's decision: the allow or deny seed fields under the wire's tag, with the subject on the envelope instead |
| `seedEntryOf`, `seededDecisionOf`, `seedEntryAgrees` | function | `SeededDecision.ts` — the closed verdict table behind three functions, and the table itself module-private: `seedEntryOf` turns a wire decision into an entry (the trace, and a denial's reason, only under `includeTrace`, in `encodeDecision`'s key order); `seededDecisionOf` turns an entry into the seed a client holds; `seedEntryAgrees` is whether the entry's disclosed trace agrees with it through `decisionDisagreement`, and with a policy tag when one is given (ADR-QD-228) |
| `outcomeOf`, `currentDecision` | function | `DecisionOutcome.ts` — `outcomeOf<E = EvaluationError>(result, current?)` reads a `DecisionResult<E>` into one of five outcomes, the one read every binding's surface renders from, and a waiting seed as its verdict only when its `subjectKey` and `current` are both present and equal, `Pending` otherwise (INV-QD-463); `currentDecision<E = EvaluationError>(result, current?)` is its projection, the decision for `Allowed`/`Denied` and `undefined` otherwise (ADR-QD-093; moved from `@qadi/react` by ADR-QD-228) |
| `DecisionOutcome` | type + constructors (`Data.taggedEnum`) | `DecisionOutcome.ts` — `DecisionOutcome<E = EvaluationError>` is `Pending \| Rechecking \| Allowed{decision} \| Denied{decision} \| Failed{cause: Cause<E>}`; only `Allowed` carries an allow, and nothing carries a failure's `previousSuccess` |
| `DecisionResult` | type | `DecisionOutcome.ts` — `DecisionResult<E = EvaluationError>` is `AsyncResult<ClientDecision, E>`, what a decision atom holds |
| `ClientDecisionWire`, `encodeClientDecision`, `decodeClientDecision` | schema + type, function, function | `ClientDecisionWire.ts` — a seed's wire form: the verdict's own `Allow` or `Deny` tag over the fields `DecisionWire`'s field structs allow-list (`Struct.pick` by a carried list, never an omit), plus a `disclosure` that alone holds a trace and a denial's reason, and an optional `subjectKey`; the schema's `Type` is `SeededDecision`; `decodeClientDecision` is `untrustedDecoder` (`unknownKeys: "refuse"`) over it and refuses a disclosed trace that disagrees with the carried fields; `encodeClientDecision` is the schema's own encoder, a `Result` because that encoder's type admits a schema failure |
| `ResourceWire`, `ResourceWireRefusal`, `encodeResourceWire` | schema + type, type + constructors (`Data.taggedEnum`), function | `ResourceWire.ts` — a resource as canonical bounded JSON: keys in code-unit order, an `undefined` property omitted, `-0` written as `0`, every container rebuilt so a `__proto__` key stays data; `encodeResourceWire` never throws and answers a `Result` whose failure is the closed `ResourceWireRefusal` (`Circular`, `TooDeep`, `TooLarge`, `NonFinite`, `Unrepresentable`, `Date`, `Instance`, `Unreadable`) |
| `AuthSubjectWire`, `encodeAuthSubject`, `decodeAuthSubject` | schema + type, function, function | `AuthSubjectWire.ts` — a subject as JSON with `roles` and `permissions` as arrays sorted by code unit, so equal subjects encode to identical text, and its attributes written by `ResourceWire`'s walk; `decodeAuthSubject` is `untrustedDecoder` (`unknownKeys: "refuse"`) over the struct, then `makeSubject`, and refuses an undeclared key and a permission that is not `resource:action` |
| `definePolicies`, `PolicyCatalog` | function, type (`ref`, `resolve`) | `PolicyCatalog.ts` — a named set of policies a client refers to by `name#hash`; `ref` accepts only the record's own keys, `resolve` answers `Option.some(policy)` only for a known name with a matching hash and `Option.none()` otherwise; a plain, total, synchronous value, not a service. The hash detects drift and is not a security boundary (BEH-QD-882) |
| `PolicyRefWire` | schema + type | `PolicyCatalog.ts` — a policy reference: `name#hash`, the hash exactly eight lowercase hex digits, parsed at the last `#` |
| `PolicyRefOf` | type | `PolicyCatalog.ts` — a `PolicyRefWire` that also names its policy in its type (the `NamedPolicyRef` brand and an invariant phantom name field); `PolicyCatalog.ref` returns it, so a value made for one policy cannot be given where another is asked (BEH-QD-882) |
| `DeclaredPolicies`, `DeclaredPoliciesShape`, `declaredPolicies` | service, type, layer factory | `PolicyCatalog.ts` — the optional service a host provides so each decision record names its policy as `name#hash`: the emitter reads it with `Effect.serviceOption` beside the sink, so it adds no requirement and a host that declares none gets records with no `policyRef` key; `declaredPolicies(...catalogs)` is its layer, and a policy gets a ref only when exactly one distinct ref text results from asking every catalog, so two names for one policy name nothing rather than the wrong one. `PolicyCatalog.refOf(policy)` is the reverse lookup (`Option.some(PolicyRefWire)`) and `PolicyCatalog.refsOf(policy)` every ref the catalog's names give a policy, which `declaredPolicies` asks so that a catalog holding two names vetoes; both are memoized per policy object; `@qadi/http`'s `decisionsRoute` provides the catalog around its evaluations (BEH-QD-904, ADR-QD-234) |
| `policyHashOf` | function | `PolicyCatalog.ts` — the rendered hash of a policy, the eight hex digits after the last `#` of a ref, or `Option.none()` when `canonicalKey` refuses the policy; exported so a reader can name a record's policy by hash when no declared catalog does (BEH-QD-904) |
| `DECISIONS_ROUTE_PATH`, `DECISIONS_MAX_ROWS` | constant | `DecisionsWire.ts` — the path a decisions route is served at (`"/__decide"`, beside `PORT_ROUTE_PREFIX` and not `"/__decisions"`, which the decision log's stream serves) and the most rows one request may carry (100) |
| `DecisionsRequest`, `DecisionsRefusal`, `DecisionsAnswer` | schema + type | `DecisionsWire.ts` — what a client asks (`{ subject: SubjectKey, rows: [{ id, policy: PolicyRefWire, resource?: ResourceWire }] }`, at most `DECISIONS_MAX_ROWS` rows with the client's own unique ids), why a request was not answered at all (`TooDeep`, `Malformed`, `TooManyRows`, `DuplicateId`, `SubjectMismatch`, and `TooLarge`, a body over a transport's byte cap that `answerDecisions` never answers, a closed set), and the reply: `Answered` with the session's subject key once and one row per request row (a keyless `ClientDecisionWire` or a `DecisionUnavailable`), or `Refused` ([BEH-QD-886](behaviors/19-hydration.md#beh-qd-886-a-decisions-request-is-answered-for-the-sessions-own-subject-or-refused-before-any-evaluation)) |
| `answerDecisions`, `AnswerDecisionsOptions` | function + type | `DecisionsWire.ts` — `answerDecisions(catalog, options?)(body)` decodes a request only through `untrustedDecoder`, refuses (before any evaluation) a body that does not decode, one over the row cap, a repeated id and a subject key that is not the session's, resolves each row's ref through the catalog and decides the rows that share a policy through one `decideEach`, and never fails; with `options.key` (a `Mac.Key`) the session key is the keyed one and `Mac.Mac` is required instead of `Digest.Digest`; `options.resourceConcurrency` (default 1) bounds the rows in flight. An allow here is presentation, never enforcement |
| `decodeDecisionsAnswer` | function | `DecisionsWire.ts` — reads a reply back through `untrustedDecoder`, to the `Answered` or `Refused` value the server built, so the client half decodes through the same seam |
| `TraceSchema` | schema | `Decision.ts` — moved from `SinkCodec.ts` (ADR-QD-072), so `Errors.ts`'s `AccessDenied` can reuse it without an `Errors.ts` → `SinkCodec.ts` → `Errors.ts` import cycle; still reused by `DecisionWire.ts`, which `SinkCodec.ts` embeds and which `@qadi/react`'s hydration payload derives its entry schema from |
| `SinkRecordJson` | schema + type | `SinkCodec.ts` — the encoded wire form of a `SinkRecord`: wire-version-1 bytes (`version: 1`, one tagged `outcome` of `Decided`, `Failed` or `Withheld`, and the optional `traceId`, `spanId`, `policyRef` and `erased` keys), `Schema.toEncoded` of the wire schema. What `encodeSinkRecord` returns, what forwarding's `send` receives, what an audit row carries and what `decodeSinkRecord` reads. Bytes with no `version` key (the pre-0.10 form) are no longer a member since 0.11.0 (ARCH-09, ADR-QD-096 and its 2026-10-06 amendment), and no version but 1 is (ADR-QD-238) |
| `encodeSinkRecord`, `encodeSinkRecordString` | codec | `SinkCodec.ts` — the outbound operation: a record becomes a verified JSON wire value (or its text) as wire version 1, or a `SinkRecordNotEncodable` naming the refusal and its path. Runs the depth pre-checks, the schema encode (every resolver `cause` crosses through `Schema.Defect()`) and one walk over the encoded output; returns `Result` and never throws (ARCH-09, ADR-QD-096) |
| `reportEncodeRefusal` | function | `EncodeRefusalReport.ts` — reports a refused record for an adapter: calls its `onRefused` hook once, or logs its message annotated by `encodeRefusalAnnotations`; a hook that throws is logged, never a defect. An adapter supplies only its message and its hook (ADR-QD-095 amendment) |
| `decodeSinkRecord`, `decodeSinkRecordString` | codec | `SinkCodec.ts` — the inbound operation: untrusted `unknown` (or text) becomes a `SinkRecord`, or a `SinkRecordNotDecodable` whose `DecodeRefusal` says `NotJson`, `TooDeep`, `Malformed`, `Inconsistent` (a well-formed record whose decision contradicts its own trace, or whose ids or policy tag contradict its record) or `UnsupportedVersion`. Depth-guarded before the schema recurses; reads wire version 1 alone (`WIRE_VERSIONS` is `[1]`) — an object with no `version` (a pre-0.10 record) or any other, 2, 3 and 4 included, is `UnsupportedVersion` carrying `supported: [1]`, never upgraded — ignores a top-level envelope key it does not declare and decodes everything nested with `UNTRUSTED_DECODE_OPTIONS`; a decision naming no outcome is `Malformed`. Accepts whatever `encodeSinkRecord` emits and never throws (ARCH-09, ADR-QD-096) |
| `decodeSinkRecordWithJson`, `DecodedSinkRecord` | codec + type | `SinkCodec.ts` — the inbound operation that also returns the record's JSON form: one strict decode gives `{ record, json }`, `json` being the schema's own output (an undeclared envelope key absent, keys in the schema's order) rather than a re-encode of `record`. Refuses exactly what `decodeSinkRecord` refuses, with the same `DecodeRefusal`, because `decodeSinkRecord` reads through the same path. `@qadi/audit`'s row reader is its consumer (ADR-QD-153, INV-QD-325) |
| `StoredRecordJson` | schema + type | `SinkCodec.ts` — a stored record on the wire: `{ environment, record }`, the producer's label beside the record's `SinkRecordJson`. What a decision log's SSE frames and `/__decisions/backlog`'s elements carry; forwarding and audit never see it (ARCH-11, ADR-QD-097) |
| `encodeStoredRecord`, `encodeStoredRecordString` | codec | `SinkCodec.ts` — `encodeSinkRecord` on the record, with the environment beside it; the same refusals, never throws (ARCH-11) |
| `decodeStoredRecord`, `decodeStoredRecordString` | codec | `SinkCodec.ts` — reads the envelope through `untrustedDecoder` with `ignore` and `record` unwalked (an unknown top-level key is ignored however deep, its value never read; a refusal carries the strict decoder's message, so a bare record is `Missing key` at `environment`; an `environment` nested past the bound is `TooDeep`), decodes `record` with `decodeSinkRecord` and stamps it with the producer's label. A bare record — a server older than 0.10 — is `Malformed`; there are no options since `legacyEnvironment` and `DecodeStoredRecordOptions` were removed in 0.11.0 (ARCH-11 D-11-e, ADR-QD-097's 2026-10-06 amendment) |
| `CacheOutcome` | type | `EvaluationMetrics.ts` (moved from `DecisionCache.ts`, ARCH-61) — `"hit" \| "coalesced" \| "miss"`, the closed domain of `decisionCacheLookupsTotal`, declared beside it |
| `CacheLookup` | type | `DecisionCache.ts` |

`outcomeOf` is the one to read twice: it is the single place the rule "a decision
being re-checked is not a decision" lives
([ADR-QD-017](decisions/017-stale-decisions-are-not-decisions.md), as amended by
[ADR-QD-093](decisions/093-a-decision-is-read-once.md)), with `currentDecision` its
projection, and it is `@qadi/core`'s so every binding reads one copy
([ADR-QD-228](decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)).
A consumer reading `AsyncResult` state directly — `isSuccess`, `waiting`, or
a failure's `previousSuccess` — will report stale allows.

**Nine services, and only seven are required.** `DecisionHistory` was the one added
after the initial release, and the one whose default had to be **three-valued** — see
[BEH-QD-042](behaviors/06-services.md) and
[INV-QD-014](invariants.md#inv-qd-014-an-unwired-history-port-denies-both-polarities).

`CustomPredicate` is the sixth required service, backing `hasCustom` — the policy
tree's one escape hatch for a condition that does not reduce to a declarative
matcher. Its default, `CustomPredicateNone`, denies every name; a registry that
**is** wired but has no entry for a given name fails rather than denies, since that
is a wiring mistake, not a legitimate answer
([ADR-QD-055](decisions/055-a-named-registered-custom-predicate.md),
[INV-QD-049](invariants.md#inv-qd-049-an-unregistered-custom-predicate-name-is-an-error-never-a-denial)).

`SignatureHistory` is the seventh required service, backing `hasSignature` — the
policy tree's own signature check, decomposable (unlike `hasCustom`) since
`meaning`/`signerRole`/`scope` are public policy fields, not opaque registered
logic. Its default, `SignatureHistoryNone`, answers with no signatures on file,
the same fail-closed shape every other default in this table follows
([INV-QD-007](invariants.md#inv-qd-007-defaults-fail-closed)); `SignatureHistoryUnavailable`
is distinct — a wired store that could not be reached, not a legitimate "no
signatures" answer.

`DecisionCache` is the eighth and is **optional**: it is absent from
`EvaluationServices` and read through `Effect.serviceOption`, so an application that
never provides it is unaffected ([ADR-QD-031](decisions/031-decision-cache.md)). That
is also why it was missed — it is a service that does not appear in the type every
other service appears in.

`DecisionSink` is the ninth and is optional on the same terms
([ADR-QD-044](decisions/044-an-optional-decision-sink.md)). It is the only
**write-only** port: `evaluate` hands it every completed evaluation and reads
nothing back, and whatever happens to it — a failure or a defect — cannot change
the decision ([INV-QD-035](invariants.md#inv-qd-035-a-sink-cannot-change-a-decision)),
and is contained and reported once, naming the sink
([ADR-QD-159](decisions/159-the-sink-emitter-reports-what-it-contains.md)).

#### Inspecting a policy, a role graph and two traces

| Export | Kind | Source |
| ------ | ---- | ------ |
| `policyDepth` | function | `Policy.ts` |
| `childrenOf` | function | `Policy.ts` |
| `foldPolicy` | function | `Policy.ts` |
| `foldPolicyCases`, `leafCases` | function | `Policy.ts` |
| `PolicyCases`, `RuleResult`, `LeafPolicy` | type | `Policy.ts` |
| `fieldsOf` | function | `Policy.ts` |
| `POLICY_TAGS` | constant | `Policy.ts` |
| `foldExplanation`, `foldExplanationCases`, `foldAligned` | function | `Explanation.ts` |
| `ExplanationCases`, `RowResult`, `AlignedNode` | type | `Explanation.ts` |
| `foldMatcher`, `foldMatcherCases`, `leafMatcherCases`, `matcherDepth` | function | `Matcher.ts` |
| `MatcherCases`, `LeafMatcher` | type | `Matcher.ts` |
| `permissionProvenance`, `PermissionGrant` | function + type | `Role.ts` |
| `diffTraces`, `flippedAt`, `tracePathKey` | function | `TraceDiff.ts` |
| `TraceDifference`, `TracePath` | type | `TraceDiff.ts` |
| `VerdictChanged`, `ReasonChanged`, `UndeterminedChanged`, `PolicyTagChanged`, `LabelChanged`, `ChildCountChanged`, `FieldsChanged`, `ObligationsChanged` | type | `TraceDiff.ts` |

Each answers a question the library could pose but not answer. `policyDepth`
counts the way the evaluator counts, so `policyDepth(p) <= n` is exactly the
condition under which `evaluate(p, { maxDepth: n })` will not raise
([BEH-QD-191](behaviors/25-inspection.md)), and — since ADR-QD-090 — whichever
subject asks. `childrenOf` is the per-tag fact `foldPolicy` folds over, and
`foldPolicy` is the stack-safe bottom-up walk a caller-held `Policy` (one a smart
constructor built, with no `MAX_DECODE_DEPTH` bound) is folded through:
`foldPolicy` hands `combine` a node's children as an array, which is the right form
for a fold that treats them alike (a count, a maximum, an "any"). A fold that reads a
child by position — `policyDepth`, `simplify`, `explain`, `toPredicate`'s plan and
devtools' remedy derivation — uses `foldPolicyCases` instead, whose arms receive their
children in the tag's own shape (`Not`'s one child as `R`, a `Rules` row as a
`RuleResult`), so a missing arm or an arm that treats a wrapper's child as an array
is a compile error; `leafCases` builds the ten leaf arms from one function
([BEH-QD-300](behaviors/25-inspection.md), [BEH-QD-318](behaviors/25-inspection.md),
[BEH-QD-304](behaviors/04-matchers.md)).
`foldExplanation` and `foldExplanationCases` are the twins over an `Explanation`
([BEH-QD-303](behaviors/18-explanation.md)), and `foldMatcherCases` and
`leafMatcherCases` the twins over a `Matcher`,
`matcherDepth` counts how a matcher nests (and so how `policyDepth` counts a
matcher-bearing leaf), `fieldsOf` is a node's own `fields` restriction
([BEH-QD-301](behaviors/25-inspection.md)), and `POLICY_TAGS` is every `Policy`
tag, derived from the schema union ([BEH-QD-302](behaviors/25-inspection.md)).
`permissionProvenance` returns the
granting role and path that `flattenPermissions` computes and discards.
`diffTraces` names *which node* changed between two evaluations — the comparison
a what-if needs and that `isMismatch`, which compares verdicts alone, cannot give —
and `tracePathKey` is a path's one text form, `"$"` for the root and `"$.0.2"` below it
([BEH-QD-194](behaviors/25-inspection.md)). `foldTrace` is `foldPolicyCases`' twin over
a `Trace`, and `foldAligned` folds an `Explanation` and one evaluation's trace together
position by position, which is what `inspect` is built on
([BEH-QD-319](behaviors/18-explanation.md), [ADR-QD-101](decisions/101-the-alignment-of-an-explanation-with-a-trace-is-cores.md)).
`Wording.ts` (the field sentence and default `term` shared by `renderTrace` and
`renderExplanation`) and `TraceKey.ts` are package-private.

### Errors

`AccessDenied`, `AccessDeniedPublic`, `AttributeResolveError`,
`RelationshipResolveError`,
`MissingResource`, `MissingResourceId`, `MissingAction`, `PolicyTooDeep`,
`CircularRoleInheritance`, `DuplicateRoleDefinition`, `InvalidPermissionSegment`,
`DecisionHistoryUnavailable`, `DecisionUnavailable`, `UndischargedObligation`, `PolicyNotTranslatable`,
`CustomPredicateError`, `SignatureHistoryUnavailable`, `PolicyDecodeTooDeep`,
`InvalidBoundedPermits`, `PredicateNotRenderable` (with its `RenderRefusal` union),
`SinkRecordNotEncodable` (with `EncodeRefusal`, `OpaqueKind`, `UnrepresentableKind`,
`WirePath` and `SinkRecordTag`; read through `encodeRefusalPath`, `encodeRefusalAnnotations`
and its `EncodeRefusalAnnotations` type, and `describeEncodeRefusal`), `SinkRecordNotDecodable` (with `DecodeRefusal`, `WIRE_VERSION`, `WireVersion` and `WIRE_VERSIONS`;
read through `decodeRefusalOf`, `decodeRefusalAnnotations` and its `DecodeRefusalAnnotations` type, and `describeDecodeRefusal`),
plus `toAccessDeniedPublic`, `ERROR_CODES` and `errorCode`, and the two unions
`EvaluationError` and `QadiError`. See [ADR-QD-008](decisions/008-error-taxonomy.md).

`AccessDeniedPublic` is `AccessDenied`'s public, no-trace projection —
`subjectId`, `policyTag` and `reason` survive, `trace` (attribute values,
matched rules, policy internals) does not. `toAccessDeniedPublic` is the only
way to construct one, from a real `AccessDenied`, at the moment a denial is
about to cross a process boundary (`@qadi/http`'s response body is the current
consumer — see `AccessDeniedRefused` in the `@qadi/http` table below). Neither
joins `EvaluationError`/`QadiError`/`ERROR_CODES`: evaluation never raises
`AccessDeniedPublic` directly, so it carries no independent stable code of its
own — it shares `AccessDenied`'s `_tag` ("AccessDenied") rather than a
distinct one, since a caller on the far side of that boundary is told the same
thing either way.

`DecisionUnavailable` is a row of a decisions answer (`DecisionsWire.ts`, [BEH-QD-886](behaviors/19-hydration.md#beh-qd-886-a-decisions-request-is-answered-for-the-sessions-own-subject-or-refused-before-any-evaluation)):
a `Schema.TaggedError` carrying only its `reason`, `Evaluation` or `UnknownPolicy`, so no port error detail reaches a browser. It is the
thirteenth `Schema.TaggedError` (AGENTS.md section 4), crossing `@qadi/http`'s response body inside that answer, and like `AccessDeniedPublic` it
joins neither `EvaluationError` nor `QadiError` and has no `ERROR_CODES` row: evaluation never raises it.

`SignatureHistoryUnavailable` joins `EvaluationError`/`QadiError` the same way
`DecisionHistoryUnavailable`/`RelationshipResolveError` do — a wired store that
could not be reached, distinct from `SignatureHistoryNone`'s legitimate "no
signatures" answer. `ERROR_CODES["SignatureHistoryUnavailable"]` is `ACL014`.

`DuplicateRoleDefinition` joins `QadiError` (not `EvaluationError` — it is raised
by `resolveRoleGraph`, not by evaluation) alongside `CircularRoleInheritance`:
`resolveRoleGraph` names a role graph loaded from serialized form with a
repeated definition name, rather than letting the last definition silently
shadow the others. `ERROR_CODES["DuplicateRoleDefinition"]` is `ACL015`.

`PolicyDecodeTooDeep` joins `QadiError` (not `EvaluationError` — it is raised by
`decodePolicy`/`fromJson`, before a policy is ever evaluated). It is defined in
`Policy.ts`, not `Errors.ts`, and imported there as a type only, because only its
type is needed there; a value import would not be circular, since `Policy.ts`
does not reach `Errors.ts` (ARCH-27). It had bypassed `QadiError` and
`ERROR_CODES` entirely until now, which meant `decodePolicy` could raise an
error with no stable code — the exact guarantee
ADR-QD-008/INV-QD-010 exist to make. `ERROR_CODES["PolicyDecodeTooDeep"]` is
`ACL017`.

`PolicyNotJson` joins `QadiError` (not `EvaluationError` — it is raised by `fromJson`
for text that is not JSON, before a policy is ever evaluated). It is declared in
`Policy.ts` beside `PolicyDecodeTooDeep` and imported into `Errors.ts` as a type
only, for the same reason, and it is a `Data.TaggedError` carrying the parser's
`message`: it crosses no codec. Text that is not JSON used to be a `Schema.SchemaError`,
so a caller could not tell it from JSON that is not a policy (ADR-QD-143).
`ERROR_CODES["PolicyNotJson"]` is `ACL021`.

`PredicateNotRenderable` joins `QadiError` (not `EvaluationError` — it is raised by
`toRenderable`, a row-filter concern like `PolicyNotTranslatable`, never by
evaluation). It is declared once, in `Errors.ts`, and re-exported by
`@qadi/predicate-sql` and `@qadi/predicate-prisma`; before ADR-QD-079 each package
declared its own class with the same `_tag`. It carries `predicateTag`
(`"Compare" | "MemberOf"`), a closed `refusal: RenderRefusal` and the human
`reason`. A `Data.TaggedError`, not a `Schema.TaggedError`: it crosses no codec.
`ERROR_CODES["PredicateNotRenderable"]` is `ACL018`.

`SinkRecordNotEncodable` and `SinkRecordNotDecodable` join `QadiError` (not
`EvaluationError` — they are raised by the record codec, `SinkCodec.ts`'s
`encodeSinkRecord` and `decodeSinkRecord`, never by evaluation). Each carries a
closed `Data.TaggedEnum` reason: `EncodeRefusal` (`Circular`, `TooDeep`,
`NonFinite`, `Unrepresentable`, `Opaque`, `EncodeFailed`, each but the last with
the `WirePath` it was found at) and `DecodeRefusal` (`NotJson`, `TooDeep`,
`Malformed`, `Inconsistent` — which carries the `DecisionDisagreement` found, `UnsupportedVersion` — which carries the `version` sent and the
`supported` versions, `version` being `undefined` for a record that names none;
ADR-QD-096). `WIRE_VERSION` (`1`) is the version `encodeSinkRecord` writes, stated once;
`WIRE_VERSIONS` (`[WIRE_VERSION]`, typed `readonly [1]`) the versions `decodeSinkRecord`
reads, which is that one alone and a separate idea from the version written; and `WireVersion` their member type, kept
as the type `supported` reports (ADR-QD-151, ADR-QD-238). The vocabulary is declared in two leaves. The record
wire's own words (`DecodeRefusal`, `SinkRecordTag`, `WIRE_VERSION`, `WireVersion`, `WIRE_VERSIONS`)
are declared in the leaf `SinkWire.ts`, which also declares the decode side's three readings: `describeDecodeRefusal`, one bounded sentence for a refusal; `decodeRefusalAnnotations` with its `DecodeRefusalAnnotations` type, exactly the one key `qadi.refusal`, never what was sent; and `decodeRefusalOf`, the one mapping from an untrusted decoder's refusal (ADR-QD-153); the encode-refusal vocabulary
(`EncodeRefusal`, `OpaqueKind`, `UnrepresentableKind`, `WirePath`, and the three
readings of an `EncodeRefusal`) is declared in the leaf `JsonRefusal.ts`, which
the remote port wire reads too (ADR-QD-116). `Errors.ts` and `SinkCodec.ts` import
both: `Errors.ts` cannot import `SinkCodec.ts` or `DecisionRecord.ts` without a
cycle (ADR-QD-037), and each leaf imports only `effect` (ARCH-27, ARCH-54). The two
error classes stay in `Errors.ts`. `SinkRecordTag` restates `SinkRecord["_tag"]` for that reason and a
type test pins the two equal. `Data.TaggedError`, not `Schema.TaggedError`: a refusal is
reported where it happens and crosses no codec. `ERROR_CODES` gives them
`ACL019` and `ACL020` (branch-local numbering, renumbered at merge).

`InvalidBoundedPermits` joins `QadiError` (construction-time, not evaluation)
and is shared by every `…Bounded` port wrapper — `AttributeResolver.ts`'s
`attributeResolverBounded`, `RelationshipResolver.ts`'s
`relationshipResolverBounded`, and `CustomPredicate.ts`'s
`customPredicateBounded` all raise it: `Semaphore.make` performs no validation
of its own, so `permits <= 0` previously built a layer whose every wrapped call
deadlocked forever rather than failing. Fixing this requires each port wrapper
to fail fast instead of building the layer, which is why the error is raised
from the wrapper rather than from `Semaphore.make` itself.
`ERROR_CODES["InvalidBoundedPermits"]` is `ACL016`.

## The other packages

`@qadi/core` is the library; these are the surfaces built on it. They are listed here
because this section is called the *public API surface*, and a reader looking for
`makeQadi` should not have to know which package it lives in.

### `@qadi/react`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `QadiProvider`, `useQadiContext`, `useAtomValue` | component + hook | `QadiProvider.tsx` |
| `QadiProviderProps`, `QadiContextValue` | type | `QadiProvider.tsx` — `QadiContextValue` is `atoms`, `registry` and `gates`; whether a subtree is instrumented is `QadiProviderProps.instrument`, which the provider resolves once into the writer its guards use and keeps off the context value |
| `InitialValues` | type | declared in `HydrationEngine.ts`, re-exported from `QadiProvider.tsx` |
| `ProviderSignal`, `ProviderSignalReporter` | type | declared in `DeveloperSignals.ts`, re-exported from `QadiProvider.tsx` — what `QadiProvider` detects (`InstrumentedInProduction`, `AtomsReplaced`, `UnwritableGateRegistry`, a closed union) and the `onDeveloperSignal` prop that receives it |
| `MissingQadiProviderError` | class | declared in `MissingQadiProviderError.ts`, re-exported from `QadiProvider.tsx` |
| `makeQadiAtoms` | function | `QadiAtoms.ts` |
| `QadiAtoms`, `QadiLayer`, `QadiRuntimeServices` | type | `QadiAtoms.ts` — `QadiAtoms.decision(policy, resource?)` opens a question, `decisions(questions)` several as one record |
| `AskedQuestion` | type | declared in `QuestionBook.ts` (the question book, internal), re-exported from `QadiAtoms.ts` |
| `QadiAtomsOptions` | type | `QadiAtoms.ts` |
| `HydrationMismatch`, `HydrationMismatchReporter` | type | `HydrationEvent.ts` |
| `Can`, `Cannot` | component | `components.tsx` |
| `CanProps`, `CannotProps`, `DeniedNode` | type | `components.tsx` |
| `useSubject`, `useDecision`, `useCan`, `useDecisionSuspense` | hook | `hooks.ts` |
| `usePolicies`, `useQuestions`, `useProjected`, `useInvalidate`, `useGateInstances` | hook | `hooks.ts` — `useQuestions` takes a policy and optionally a resource per entry; `usePolicies` is its policy-only case |
| `useDevtoolsFeed` | hook | `DevtoolsFeed.ts` — what a devtools dock reads from this provider in one call: `gates` (the provider's effective registry, its `gates` prop else `atoms.gates`, which the dock subscribes to), `onInvalidate`, `questions` (`atoms.asked`, which the dock reads beside the gates) and `diagnostics` (the caller's `extra` plus `layer`); `extra` cannot set `layer` or `questions` |
| `runtimeLayer` | function | `DevtoolsFeed.ts` — the registry's own built runtime context as a layer, mounted for the building scope |
| `DevtoolsFeed`, `DevtoolsDiagnosticsFeed` | type | `DevtoolsFeed.ts` |
| `dehydrateDecisions`, `hydrateDecisions` | function | `HydrationEngine.ts` — `hydrateDecisions` takes any value with the `hydrate` capability of `QadiAtoms`: an atom set, or a copy that forwards it (BEH-QD-792) |
| `DehydratedDecisions`, `DehydratedEntry`, `DehydrateOptions` | type | `HydrationEngine.ts` — `DehydratedDecisions` carries `version: 3` and each entry nests a `decision` derived from `DecisionWire`, with a tagged `disclosure` where the withheld trace (and a denial's reason) would be; `DehydrateOptions.onDropped` is a `HydrationDropReporter<DecisionEntry, DehydrationDropReason>`, called once per reason |
| `DecisionEntry` | type | `HydrationEvent.ts` — one decision a server made, what `dehydrateDecisions` is handed |
| `HydrateOptions` | type | `HydrationEngine.ts` |
| `HydrationDrop`, `HydrationDropReporter` | type | `HydrationEvent.ts` — `HydrationDrop<A, R = ClientHydrationDropReason>` is `{ reason, entries, wholePayload }` and `HydrationDropReporter<A, R>` the hook taking one; the same shape on both ends (`HydrateOptions.onDropped`, and `DehydrateOptions.onDropped` with `R = DehydrationDropReason`, ARCH-60) |

`atoms.gates` is the registry an atom set's guards write to ([ADR-QD-080](decisions/080-a-gate-registry-belongs-to-its-atom-set.md)); its write side is internal and not in the barrel.

### `@qadi/effect-ui`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `SubjectState` | schema + type | `Subject.ts` — `undefined` while the subject is not yet known, else the subject's `SubjectKey` and the subject as an `Option` of a redacted `AuthSubjectWire` (BEH-QD-890) |
| `QadiSubject` | shared value | `Subject.ts` — `UiAtom.share` of a read-only projection of a kept-alive, module-private atom, named `qadi/Subject`; its type has no `set`, so a component cannot write the subject (BEH-QD-890) |
| `SetSubject` | command | `Subject.ts` — a `Command.Service` named `qadi/SetSubject` and the subject's only write; its args hold the subject as `Schema.Redacted`, so the message log shows a placeholder and never an attribute (BEH-QD-890) |
| `qadiReads` | value | `Subject.ts` — the `reads` a component lists to read the subject: `reads: qadiReads` (BEH-QD-890) |
| `subjectInitialValue` | function | `Subject.ts` — the `AtomRegistry.layerOptions({ initialValues })` entry that seeds the subject's state, typed as a plain `Atom` (BEH-QD-890) |
| `QadiDecision` | query | `DecisionQuery.ts` — a `Query.Service` named `qadi/Decision`, one entry per subject key, policy reference and optional resource; its success is `ClientDecisionWire` and its error `DecisionUnavailable`, fresh for 5 minutes and kept 1 minute (BEH-QD-891) |
| `DecisionArgs` | type | `DecisionQuery.ts` — the arguments of `QadiDecision`: `subject`, `policy` and an optional `resource` (BEH-QD-891) |
| `decisionLayer` | function | `DecisionLayer.ts` — `decisionLayer(catalog, { role, evaluate, disclose?, onSeedSuperseded?, gates? })`: provides `QadiDecision`'s fetcher, `SetSubject` and the layers `RecheckOnAdoption` reads; `role` is required (BEH-QD-891); a `gates` registry built by `makeGateRegistry`, under the client role, makes each mounted `Can` and `Cannot` register in it (ADR-QD-240) |
| `DecisionLayerOptions` | type | `DecisionLayer.ts` — what `decisionLayer` is built with: a required `role`, the `evaluate`, an optional development-only `disclose`, the client role's optional `onSeedSuperseded` reporter (BEH-QD-891) and an optional `gates` registry the mounted gates register in, client role only (ADR-QD-240) |
| `localEvaluation` | function | `Evaluation.ts` — `localEvaluation(services)`: evaluates in this process with core's `decide` over the services layer, and fails closed as `DecisionUnavailable("Evaluation")` when the subject state holds no subject (BEH-QD-891) |
| `remoteEvaluation` | function | `Evaluation.ts` — `remoteEvaluation({ url })`: entries asked within a 5 millisecond window go out as one `POST` of a `DecisionsRequest` through the ambient `HttpClient`, each entry completed from its own row by id (BEH-QD-891) |
| `DecisionEvaluation` | type | `Evaluation.ts` — an effect run once per layer build that yields the per-entry evaluator, so an evaluation holds what it needs for the layer's lifetime (BEH-QD-891) |
| `decision` | function | `Asking.ts` — `decision(ref, { resource? })`: a `query` entry of `QadiDecision` whose `args` are built from `reads.qadiSubject` alone (`subject`, `policy`, `resource`; an unknown subject disables it), `restore: false` and `dropPrevious: true`; a component that does not list `qadiReads` does not compile (BEH-QD-892) |
| `decisions` | function | `Asking.ts` — `decisions(ref, { resources })`: a `queryMany` entry of `QadiDecision`, one key per projected resource, `restore: false` and no `dropPrevious`; no subject known or no resources asks nothing (BEH-QD-892) |
| `projectFor` | function | `Asking.ts` — `projectFor(catalog, ref, resource)`: core's projection for the policy `ref` names, then `encodeResourceWire`, as a `Result` of a `ProjectedResource` or a typed `ResourceWireRefusal`; a reference the catalog does not resolve projects nothing (BEH-QD-892) |
| `ProjectedResource` | type | `Asking.ts` — a resource cut to the keys one policy reads, in wire form, whose type names that policy: the only resource an entry constructor takes, so a full `Resource` does not compile and a projection made for one policy is not given for another (BEH-QD-892) |
| `decisionAt` | function | `Reading.ts` — `decisionAt(results, ref, row, subject)`: one row of a `decisions` list, found by the args recomputed from the subject's key, `ref` and `row` (never by position); `Pending` for an entry the list does not hold, an `Initial` one and an unknown subject, any other entry through core's `outcomeOf` with the subject's key (BEH-QD-893) |
| `gate` | function | `Reading.ts` — `gate(result, arms, subject)`: renders the arm a decision result selects through core's `outcomeOf` with the subject's key, `undefined` for an omitted arm; `Pending` and `Rechecking` are `pending`, `Failed` is `failed` else `denied`, `Denied` is `denied`, an allow with a binding obligation is `obligated` else `denied`, any other allow is `allowed`; `allowed` is required (BEH-QD-893) |
| `isAllowed` | function | `Reading.ts` — `isAllowed(result, subject)`: `true` only for an allow with no binding obligation; `false` for an obligated allow, a denial, a failure, a re-check and an unknown subject (BEH-QD-893) |
| `visibleOf` | function | `Reading.ts` — `visibleOf(result, subject)`: an allow's `visibleFields`, `undefined` for every other outcome (and for an allow that names no restriction, which shows every field: use `isVisible` for a yes or no) (BEH-QD-893) |
| `isVisible` | function | `Reading.ts` — `isVisible(result, field, subject)`: `true` for an allow whose visible fields name `field` or name no restriction; `false` for every other outcome, a re-check and an unknown subject (BEH-QD-893) |
| `GateArms` | type | `Reading.ts` — the arms `gate` takes: `allowed` required, `denied`, `obligated`, `pending` and `failed` optional, each a function of its outcome's payload (BEH-QD-893) |
| `DeniedOutcome` | type | `Reading.ts` — the closed union of the three outcomes the `denied` arm receives: a `Denied`, a `Failed` with no `failed` arm, an obligated `Allowed` with no `obligated` arm (BEH-QD-893) |
| `Can` | headless component | `Gates.ts` — `Can(h, { props: { policy, resource? }, view })`: a `Component.define` headless component named `qadi/Can` that owns one decision query and reads `qadiReads`; its `view` receives `{ result, subject, render }`, where `render` is `gate` bound to that result and subject, so `allowed` is required (BEH-QD-894) |
| `Cannot` | headless component | `Gates.ts` — `Cannot(h, { props: { policy, resource? }, view })`: the inverse gate, named `qadi/Cannot`; its `render` requires `denied`, takes optional `pending` and `failed`, and renders nothing for an allow, obligated or not (BEH-QD-894) |
| `CannotArms` | type | `Gates.ts` — the arms `Cannot`'s `render` takes: `denied` required, `pending` and `failed` optional (BEH-QD-894) |
| `SeedSuperseded` | type | `DecisionLayer.ts` — what `onSeedSuperseded` is called with when a client-role re-check changes a hydrated seed's verdict: the question's `policy` and `resource` (refs and wire values, never policies), the `seeded` decision and the `decided` one (BEH-QD-891, BEH-QD-895) |
| `RecheckDecisions` | command | `Recheck.ts` — a `Command.Service` named `qadi/RecheckDecisions` with no arguments, whose run does nothing and whose `invalidates` is `QadiDecision`: issuing it re-fetches every watched decision and flags the rest; the primary path is a mutation that lists `QadiDecision` in its own `invalidates` (BEH-QD-895) |
| `RecheckOnAdoption` | component | `Recheck.ts` — `RecheckOnAdoption(h, { props: {} })`: the start-up re-check every `Can` and `Cannot` already issues, for a page that asks only through `decision` or `decisions`; the first to run after the page adopts its server render, and only on a hydrated page, invalidates `QadiDecision` by query once, so every hydrated seed is re-checked on its first watch (BEH-QD-895, CCR-QD-524) |
| `readPageState` | function | `PageState.ts` — `readPageState(text)`: the only parse of a server page's state, through core's `untrustedDecoder`; an `Effect` that never fails and answers a `PageStateReading`, adopting the state whole or refusing all of it, and counting every refusal itself (BEH-QD-896, INV-QD-465) |
| `PageStateReading` | tagged enum | `PageState.ts` — `Adopt({ state })`, the decoded renderer state branded `PageState`, or `Fresh({ refusal, entries })`, `entries` the number of decision entries discarded (BEH-QD-896) |
| `PageStateRefusal` | tagged enum | `PageState.ts` — the closed reasons a page state is refused: `NotJson`, `TooDeep`, `Malformed`, `Static`, `ForeignSubject`, `Failure` (BEH-QD-896) |
| `PageState` | type | `PageState.ts` — `Renderer.State` branded `qadi/PageState`, made only by `readPageState` after every check passed (BEH-QD-896) |

### `@qadi/promise`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `makeQadi` | function | `index.ts` |
| `Qadi`, `QadiLayer` | type | `index.ts` — `Qadi.projected(subject, policy, record)`, `Qadi.filter` and `Qadi.filterProjected` are the one-channel reads: the record or item is the resource, there is no `options.resource` (BEH-QD-324, BEH-QD-552) |
| `Qadi`, `QadiLayer` | type | `index.ts` |
| `FacadeOptions` | type | `index.ts` — `EvaluateOptions` plus `signal?: AbortSignal`, what each facade call takes; the signal is forwarded to `runtime.runPromise` and never read, so an aborted call interrupts the work underway and rejects with the runtime's interruption error (BEH-QD-169, ARCH-45) |

Three exports, and the package is one file with no evaluation logic in it — every
method forwards to `@qadi/core` ([ADR-QD-032](decisions/032-promise-facade.md)).

### `@qadi/http`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `requiresPermission`, `AnnotatedEndpoint` | function + type | `RequirePermission.ts` — `AnnotatedEndpoint` asks for `method` and `path`, so a group or an API (which have neither) is not accepted |
| `AccessDeclarationKey` | type | `GuardApi.ts` (declared in the package-private `AccessPlan.ts`) — the declaration key a `MisplacedAccessDeclaration` names, `"RequiredPermission"` or `"PublicEndpoint"` |
| `RequiredPermission`, `PermissionRequirement` | service + type | `RequirePermission.ts` |
| `RequiredPermissionShape` | type | `RequirePermission.ts` — `PermissionRequirement` branded (`Brand.nominal`, matching `@qadi/core`'s `Authorized<P>`) so only a value `requiresPermission` returned satisfies `RequiredPermission`'s own Shape; a raw `{ permission, policy }` literal passed straight to `.annotate(RequiredPermission, {...})` no longer type-checks, closing the silent-overwrite gap `Context` annotation's last-write-wins semantics otherwise leave open |
| `RequirePermission` | middleware | `RequirePermission.ts` — `requiredForClient: true`, with a `clientError` derived from the same schema array as `error:` (ADR-QD-075); a generated client needs `passthroughClientLayer(RequirePermission)`. The class is the declaration only: the middleware that implements it (`RequirePermissionMiddleware.ts`) is package-private and `guardApi` is the one way to obtain it (ADR-QD-099, ARCH-36) |
| `RequirePermissionClientError` | type | `RequirePermission.ts` — the full 12-tag decoded union `HttpApiMiddleware.ClientError<RequirePermission>` resolves to, derived via `ClientErrorOf` |
| `passthroughClientLayer` | function | `HttpApiMiddlewareClient.ts` — a client-side layer for any `requiredForClient` middleware with no real client-side behavior, generic over `HttpApiMiddleware.AnyId`; not `RequirePermission`-specific (ADR-QD-075) |
| `ClientErrorOf` | type | `HttpApiMiddlewareClient.ts` — derives a middleware's `clientError` union from its own `error:` schema array (`Schemas[number]["Type"]`); `RequirePermissionClientError` is this applied to `RequirePermission`'s array, and any future middleware reuses it the same way rather than re-deriving the formula (ADR-QD-075) |
| `PublicEndpoint`, `publicEndpoint`, `PublicDeclaration` | service + function + type | `RequirePermission.ts` |
| `NO_RESOURCE` | const | `NoResource.ts` (public through `RequirePermission.ts`) — the shared "no resource is available yet" placeholder, the value of `authorizeRequest`'s default loader, so every route that evaluates before a real resource exists (`RequirePermission`'s own middleware, `decisionStreamRoute`, `permissionRegistryRoute`) shares it rather than each reimplementing `{}` |
| `authorizeRequest`, `AuthorizedRequest` | function + type | `AuthorizeRequest.ts` (public through `GuardApi.ts`) — the package-private request-enforcement module every surface goes through (ARCH-46, ADR-QD-108); `authorizeRequest` and its witness type are the public part, the edge step, which extracts the subject, loads the resource (default `NO_RESOURCE`), guards it, and logs a denial or an extraction failure once; returns the witness, the evaluated resource and the subject over `HttpEnforcementFailure`. `RequirePermission`, `addGuardedRoute`, the decision stream's recheck and the two port-route forms each keep only their own answer (BEH-QD-321, BEH-QD-335, ADR-QD-036 Rev 1.5). It registers nothing: a surface built on it that should appear in `/__permissions` registers with `PermissionRegistry.register` when its layer is built (ARCH-36) |
| `addGuardedRoute` | function | `GuardRoute.ts` — enforces through the request-enforcement module (the handler's error channel is `HttpEnforcementFailure`, so a handler's own `guard` need not catch its denial; every enforcement failure is answered through `toResponse` and a handler-raised denial is logged once, annotated `"handler"`, BEH-QD-321), plus the registry registration: a bare route registers because it guards. The loader is optional: the four-argument form `addGuardedRoute(method, path, permission, policy)(handler)` evaluates against `NO_RESOURCE` (`loadNoResource`), the five-argument form takes a loader (BEH-QD-178, BEH-QD-180, ARCH-61) |
| `PermissionRegistry`, `PermissionRegistryLive` | service + layer | `PermissionRegistry.ts` |
| `guardApi` | layer factory | `GuardApi.ts` — the one layer that guards an `HttpApi`: provides `RequirePermission` for that API and, by being built, registers every endpoint it enforces with `PermissionRegistry`; reads each endpoint's access once into an access plan (`AccessPlan.ts`, package-private) that it registers from and its middleware only looks up; fails with `MisplacedAccessDeclaration` on a group or API carrying a declaration, `RequirePermissionNotAttached` on an endpoint the middleware does not cover, or `AccessNotDeclared` on an endpoint declaring neither, registering nothing; the middleware it provides refuses (500, one log line) an endpoint value outside the API value it was given, including one reusing its identifiers or a `prefix`ed copy (BEH-QD-328, INV-QD-180, ARCH-36, ARCH-59, ADR-QD-118) |
| `permissionRegistryRoute`, `permissionRegistryRouteUnguarded` | function + layer | `PermissionRegistryRoute.ts` — `/__permissions`, guarded by a policy or explicitly and loudly not |
| `portRoutes`, `portRoutesUnguarded`, `PortRoutesOptions`, `PORT_REPLY_STATUS` | function + type | `PortRoutes.ts` — `POST <prefix>/<PortName>` for each served port, guarded through `addGuardedRoute` (listed in `/__permissions`) or unguarded with a stated reason — the unguarded form enforces through the request-enforcement module's subject-only mode, so an extraction failure is logged through `logSubjectExtractionFailed` as on a guarded route (BEH-QD-336); every reply is JSON and `no-store`, its status from the closed `PORT_REPLY_STATUS` table ([BEH-QD-330](behaviors/34-remote-ports.md)); a body not declared `application/json` is `Malformed` and is neither read nor answered ([BEH-QD-898](behaviors/34-remote-ports.md)) |
| `decisionsRoute`, `DecisionsRouteOptions`, `DECISIONS_MAX_BODY_BYTES` | function + type + const | `DecisionsRoute.ts` — `POST` at `DECISIONS_ROUTE_PATH` (or `options.path`) through `answerDecisions` for the session's own subject, extracted by the request-enforcement module's subject-only mode and never read from the body; registered directly, so nothing is listed in `/__permissions` and no unguarded-route warning is logged (a request logs only core's one unkeyed-subject warning, the extraction-failure line and a defect's one error line); `Cache-Control: private, no-store` and `Vary: Cookie` on every response; the body is read under `maxBodyBytes` (default `DECISIONS_MAX_BODY_BYTES`, 262 144) and refused `TooLarge` past it; a body not declared `application/json` is `Malformed` before it is read; a decisions allow is presentation, not enforcement ([BEH-QD-888](behaviors/23-http.md)) |
| `remotePortsLayer`, `RemotePortsOptions` | function + type | `RemotePorts.ts` — the ports a host answers over HTTP as one layer over `HttpClient`; the reply body is decoded whatever the status |
| `MisplacedAccessDeclaration` | error | `GuardApi.ts` — a `RequiredPermission` or `PublicEndpoint` on a group or an API, naming the scope, its identifier and the key |
| `RequirePermissionNotAttached` | error | `GuardApi.ts` — an endpoint of a guarded API that the `RequirePermission` middleware is not attached to (`.middleware` applies only to endpoints already added); `guardApi` refuses to build, naming the group and the endpoint (ARCH-36) |
| `AccessNotDeclared` | error | `GuardApi.ts` (declared in the package-private `AccessPlan.ts`) — an endpoint of a guarded API that declares neither `RequiredPermission` nor `PublicEndpoint`; `guardApi` refuses to build, naming the group and the endpoint (BEH-QD-174, ARCH-59) |
| `ApiGuardRefusal` | type | `GuardApi.ts` — the closed union of what `guardApi` can fail with: `MisplacedAccessDeclaration | RequirePermissionNotAttached | AccessNotDeclared` |
| `UnguardedEndpoints`, `EveryEndpointGuarded` | type | `GuardApi.ts` — the compile-time half of the attachment refusal: the identifiers of an API's endpoints without `RequirePermission`, and `guardApi`'s parameter constraint built from it; written with an unconstrained `infer` because `HttpApiGroup.Top`/`HttpApiEndpoint.Top` silently match nothing (the `AnnotatedEndpoint` finding) |
| `decisionBacklogRoute` | layer factory | `DecisionBacklogRoute.ts` — `GET /__decisions/backlog`: a log's retained records as a JSON array of stored-record envelopes (`no-store`), guarded with no unguarded variant and registered with `PermissionRegistry`; not atomic with `/__decisions` (ARCH-11 D-11-f, ADR-QD-049's CLI is its reader); an optional `onRefused` (the shape `DecisionStreamOptions` extends) is told of each record the codec refuses (ARCH-50) |
| `decisionStreamRoute` | layer factory | `DecisionStreamRoute.ts` — serves a `DecisionLogReader` as SSE: `@qadi/core`'s `encodeDecisionStream` written as SSE text, so the backlog as `backlog` frames in cursor order, one `synced`, then live `message` frames, each a stored-record envelope (ADR-QD-097, BEH-QD-349); re-authorizes an open connection every `DEFAULT_REAUTH_INTERVAL` unless `DecisionStreamOptions.reauth` names another interval or `"off"`, ending it on the first failed recheck with no terminal frame, so the client's next connect is the refusal (BEH-QD-912, ADR-QD-236) |
| `DecisionStreamOptions` | type | `DecisionStreamRoute.ts` — `reauth` is its own, a closed option: `{ interval }` or `"off"`, with absent meaning `DEFAULT_REAUTH_INTERVAL` and a zero or negative interval throwing at construction; `prefix` is `DevtoolsRouteOptions`'; `onRefused` is inherited from the package-private decision-log options that `decisionBacklogRoute` also takes: called for each record that cannot be framed or served, in place of the default warning (ARCH-09, ARCH-50) |
| `DEFAULT_REAUTH_INTERVAL` | constant | `DecisionStreamRoute.ts` — `"1 minute"`, how often an open decision stream is re-authorized when `reauth` names no interval: a revocation reaches an open stream within a minute, and a host with a live `SubjectExtractor` pays one lookup a minute per connection. Reauth re-runs the guard against a fresh extraction from the original request, so a static token that is still valid stays valid (BEH-QD-912, ADR-QD-236) |
| `diagnosticsRoute`, `DiagnosticsRouteOptions` | layer factory + type | `DiagnosticsRoute.ts` — `GET /__diagnostics`: a host's diagnostics reading as one JSON answer (`read` is an `Effect` of a JSON value, so this package learns no devtools type), guarded with no unguarded variant, listed in `PermissionRegistry`, answered `private, no-store`; a 200 means the reader may see diagnostics and a 403 that it may not, which is the capability probe (BEH-QD-914, ADR-QD-236). `read` has no error channel and a defect is an empty 500 with one fixed log line; `DiagnosticsRouteOptions` is `DevtoolsRouteOptions` |
| `devtoolsCors`, `DevtoolsCorsOptions` | layer factory + type | `DevtoolsCors.ts` — an exact-origin CORS allowlist for the devtools routes, answered ahead of the guard: a global router middleware acting only on `devtoolsPath(route, prefix)` of each mounted route, calling effect's `HttpMiddleware.cors` with a predicate and only for an allowlisted origin. `origins` are exact serialized `http` or `https` origins; an empty list, `*`, `null`, a path, query or fragment, another scheme and a duplicate throw at construction. `Vary: Origin` is on every devtools response, any other origin gets no `access-control-*` header, a preflight is answered before the guard and registers no `OPTIONS` route, and credentials go only to an exact origin (BEH-QD-913, INV-QD-472, ADR-QD-236) |
| `DecisionBacklogOptions` | type | `DecisionBacklogRoute.ts` — `decisionBacklogRoute`'s options: `prefix` (`DevtoolsRouteOptions`) and `onRefused`, the decision-log options `DecisionStreamOptions` also extends (ARCH-66) |
| `devtoolsPath`, `DevtoolsRoute`, `DevtoolsRouteOptions` | function + type | `DevtoolsRouteAddress.ts` — where the devtools routes answer, one rule for the routes and their client: `devtoolsPath(route, prefix?)` is `<prefix>/__decisions`, `<prefix>/__decisions/backlog`, `<prefix>/__permissions` or `<prefix>/__diagnostics` (`/__decisions` and its siblings with no prefix, trailing slashes on the prefix dropped); every devtools route constructor takes `DevtoolsRouteOptions.prefix`, and a host's client calls the same function with the same prefix; the module imports nothing, so a browser bundle gets no router (ARCH-66) |
| `devtoolsRoutes`, `DevtoolsRoutesOptions` | layer factory + type | `DevtoolsRoutes.ts` — mounts `decisionStreamRoute`, `decisionBacklogRoute` and `permissionRegistryRoute`, and `diagnosticsRoute` when a `diagnostics` read is given, with one call, one guard pair and one `prefix`; `reauth` reaches the stream and `onRefused` the stream and the backlog, and an optional `cors` (`origins`, `credentials`) mounts `devtoolsCors` over the routes it mounted; no unguarded form (BEH-QD-202), so serving the registry unguarded stays `permissionRegistryRouteUnguarded`; the per-route constructors remain for a host that guards the routes differently (ARCH-66) |
| `EndpointDescriptor`, `PermissionRegistryData`, `PermissionRegistryShape` | type | `PermissionRegistry.ts` |
| `toResponse` | function | `QadiHttpError.ts` — the bare-`HttpRouter` adapter's answer to any `HttpEnforcementFailure`, status `HTTP_STATUS_BY_CLASS[classifyHttpEnforcementFailure(error)]`; the eleven `EnforcementError` tags get an empty body, `SubjectExtractionFailed` its tag-only JSON 502 (ADR-QD-072); logs nothing |
| `classifyHttpEnforcementFailure` | function | `QadiHttpError.ts` — the `EnforcementErrorClass` of any of the twelve tags, read from the table `ENFORCEMENT_ERROR_WIRE` derives its statuses from; the decision stream's recheck labels a failure with it, so a broken credential store is an `outage` there as it is a 502 at connect (ADR-QD-081 Rev 1.1, CCR-QD-197) |
| `HTTP_STATUS_BY_CLASS` | const | `QadiHttpError.ts` — the status each `EnforcementErrorClass` answers with on both routing shapes; replaces `DENIAL_STATUS` (ADR-QD-081) |
| `HttpEnforcementFailure`, `HttpEnforcementTag` | type | `QadiHttpError.ts` — `EnforcementError` plus the package-local `SubjectExtractionFailed`, and its twelve tags |
| `EnforcementErrorWire`, `EnforcementErrorWireTable` | interface + type | `QadiHttpError.ts` — one tag's class, status, `httpApiStatus`-annotated schema and typed projection; and the total tag-keyed table of them, generic over the failure union so a type test can model a new tag |
| `ENFORCEMENT_ERROR_WIRE`, `projectHttpEnforcementFailure` | const + function | `QadiHttpError.ts` — the one table every status, wire schema, `RequirePermission` `error:`/`clientError` entry and denial-log tag derives from, and the typed per-tag projection to the redacted wire value (BEH-QD-177, BEH-QD-260, INV-QD-060) |
| `HTTP_ENFORCEMENT_TAGS`, `HTTP_ENFORCEMENT_ERROR_SCHEMAS` | const | `QadiHttpError.ts` — the twelve tags as a literal tuple for `Effect.catchTag`, and the twelve schemas in table order (ADR-QD-075's single list) |
| `logDenial` | function | `QadiHttpError.ts` — logs `errorCode`/`subjectId`/`reason`-or-`obligationIds` (never the full `trace`) for an `AccessDenied`/`UndischargedObligation`; wired by `authorizeRequest` for the edge check and by the request-enforcement module's handler step (`RequirePermission`, `addGuardedRoute` and the decision stream's recheck all go through it) for a denial a handler's own `guard` raises, each via `Effect.tapErrorTag` and annotated `qadi.denial_site` (`"edge"`/`"handler"`), so a denial leaves one server-side record on every surface instead of only the client-visible response (JD-03, JM-05, BEH-QD-321) |
| `AttributeResolveErrorResponse`, `RelationshipResolveErrorResponse`, `DecisionHistoryUnavailableResponse`, `CustomPredicateErrorResponse`, `SignatureHistoryUnavailableResponse`, `MissingActionResponse`, `MissingResourceResponse`, `MissingResourceIdResponse`, `PolicyTooDeepResponse` | schema | `QadiHttpError.ts` — views onto `ENFORCEMENT_ERROR_WIRE`: the nine wire-crossing `EnforcementError` classes (ADR-QD-060), each `.pipe(HttpApiSchema.status(…))`-annotated in `@qadi/http` rather than in `@qadi/core`, which has no dependency on `effect/http-api`; declared in `RequirePermission.error` so `HttpApiMiddleware`'s response encoder produces the real status and body for each; the status is derived from the tag's class, never chosen here (ADR-QD-081) |
| `AccessDeniedRefused` | schema | `QadiHttpError.ts` — `@qadi/core`'s `AccessDeniedPublic` annotated with `HttpApiSchema.status(403)`; carries `subjectId`, `policyTag`, `reason`, never `trace`. A view onto `ENFORCEMENT_ERROR_WIRE.AccessDenied`; the entry's projection (`toAccessDeniedPublic`) reduces the real `AccessDenied` to it before `HttpApiMiddleware`'s encoder runs, so what OpenAPI advertises here matches what a caller actually receives |
| `UndischargedObligationRefused`, `SubjectExtractionRefused` | schema | `QadiHttpError.ts` — views onto `ENFORCEMENT_ERROR_WIRE`: tag-only `Schema.TaggedStruct`s (the body is the tag, not empty) for `UndischargedObligation`/`SubjectExtractionFailed`, declared for OpenAPI visibility only; **not** `HttpApiSchema.Empty` (`Schema.Void`) — a bare no-content schema in the same declared union "encodes" any other member's value successfully without inspecting it (`HttpApiBuilder.ts:1268`, `:1296`, `:1332` in `effect` 4.0.0), silently reverting the nine schemas above back to empty bodies (BEH-QD-260, found by the TDD test this required) |
| `logSubjectExtractionFailed` | function | `QadiHttpError.ts` — logs a `SubjectExtractionFailed`'s real reason server-side; wired once, by the request-enforcement module's extraction step via `Effect.tapErrorTag`, for every surface including `portRoutesUnguarded` (BEH-QD-336) |
| `SubjectExtractor`, `subjectExtractorBearer` | service + layer | `SubjectExtractor.ts` |
| `SubjectExtractorShape` | type | `SubjectExtractor.ts` |
| `SubjectExtractionFailed` | error | `SubjectExtractor.ts` |

Two framework adapters over one enforcement path — `RequirePermission` for
`effect/http-api`'s declarative `HttpApi` (provided through `guardApi`), `addGuardedRoute` for bare `effect/http`'s `HttpRouter` — both thin
wrappers over `@qadi/core`'s `guard`, never a second enforcement
implementation. `requiresPermission` is not `.pipe()`-composable: TypeScript
only preserves an `HttpApiEndpoint`'s literal type through an inline,
unannotated callback passed directly to `.pipe()`, so the canonical usage is

```ts
HttpApiEndpoint.get("read", "/documents").pipe((endpoint) =>
  endpoint.annotate(
    RequiredPermission,
    requiresPermission(endpoint, { permission: readPermission, policy: readPolicy }),
  ),
)
```

not a one-step `.pipe(requiresPermission({...}))`. `PermissionRegistry`
answers "which permission does which endpoint require" for a mix of both
surfaces, and both register because they guard: an `HttpApi` by providing
`guardApi(Api)` where it provided the middleware, an `HttpRouter` route by using
`addGuardedRoute` in place of a bare `HttpRouter.add`. A surface built on
`authorizeRequest` registers with `PermissionRegistry.register`. Mount `permissionRegistryRoute(permission, policy)` to expose the result at
`/__permissions`, **behind that policy**. The route publishes every guarded path
and the permission each requires, so it is guarded by default;
`permissionRegistryRouteUnguarded(reason)` is the explicit opt-out and warns on
every request.
See [ADR-QD-036](decisions/036-qadi-http-package-shape.md).

### `@qadi/predicate-sql`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `compileSql` | function | `index.ts` |
| `SqlDialect`, `SqlFragment`, `CompileSqlOptions`, `SqlSafeValue` | type | `index.ts` |
| `PredicateNotRenderable` | error | re-exported from `@qadi/core` |

`SqlSafeValue` (BC-02) is an alias of `@qadi/core`'s `SafeLiteral` — `string | number | boolean | null`, the only shapes a driver can bind as a parameter, with the rule itself (`isSafeLiteral`) living beside `evaluatePredicate` so the two dialect packages cannot drift on it — carried through to `SqlFragment.params`'s own type so an unchecked value pushed there is a compile error, not a reviewer's job. `CompileSqlOptions` takes `dialect`, `maxInValues?`, `nullable?` (which columns accept NULL; absent declares nothing) and `identifiers?` (`"Ascii"` by default). The SQLite dialect binds a boolean as `1`/`0`, since neither Node SQLite driver can bind a JavaScript boolean.

Compiles a `Predicate` into a parameterized SQL fragment for PostgreSQL, MySQL,
or SQLite, all three built at v1. Optional and separately versioned —
`@qadi/core` gains no dependency of any kind through this package existing.
Refuses rather than approximates: an unsafe `Compare`/`MemberOf` value or column,
or a `MemberOf` past `maxInValues`, fails `PredicateNotRenderable` instead of being
stringified into the fragment. A renderer of `@qadi/core`'s `toRenderable`: what a
predicate may hold and what it means is core's, and this package prints syntax. See
[ADR-QD-054](decisions/054-a-companion-package-may-compile-a-dialect.md) and
[31 — Predicate Compilation](behaviors/31-predicate-compilation.md).

### `@qadi/predicate-prisma`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `compilePrismaWhere` | function | `index.ts` |
| `CompilePrismaWhereOptions` | interface | `index.ts` |
| `PrismaModelLike` | interface | `index.ts` |
| `PrismaFieldLike` | interface | `index.ts` |
| `nullableFieldsOf` | function | `index.ts` |
| `PrismaTypedModelLike` | interface | `index.ts` |
| `PrismaTypedFieldLike` | interface | `index.ts` |
| `floatingFieldsOf` | function | `index.ts` |
| `PrismaWhereInput` | type | `index.ts` |
| `PredicateNotRenderable` | error | re-exported from `@qadi/core` |

Compiles a `Predicate` into a Prisma `WhereInput`. `compilePrismaWhere` takes a
required `CompilePrismaWhereOptions.nullable` — which columns accept NULL — that
`nullableFieldsOf` derives from a structural Prisma DMMF model
(`PrismaModelLike`); it is what lets a `Negate` over a nullable column admit the
NULL rows the evaluator does and keeps a required column from ever mentioning
`null` (CCR-QD-157). It also takes a required `floating` — which columns are
`Float`/`Decimal` fields — that `floatingFieldsOf` derives from a DMMF model's
`type` (`PrismaTypedModelLike`, which Prisma 7's runtime `Prisma.dmmf` satisfies);
a `gte`/`lt` on such a column refuses (`NonFiniteColumn`) because Prisma has no
filter that keeps an infinite row out of a range (CCR-QD-172). `PrismaWhereInput` is
`Record<string, unknown>` deliberately — this package never sees a generated
Prisma schema, so it cannot claim a narrower type; a caller assigns the result
to their own model's `WhereInput` at the call site. Same refusal discipline as
`@qadi/predicate-sql`: both are renderers of `@qadi/core`'s `toRenderable`, and the
two compile the same predicates apart from Prisma's own reserved column names.
`CompilePrismaWhereOptions` also takes `maxInValues?` (default 1000) and
`identifiers?`. See
[ADR-QD-054](decisions/054-a-companion-package-may-compile-a-dialect.md) and
[31 — Predicate Compilation](behaviors/31-predicate-compilation.md).

### `@qadi/audit`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `AuditTrailPort`, `AuditTrailPortShape` | service | `AuditTrailPort.ts` |
| `AuditWriteError` | error | `AuditTrailPort.ts` |
| `AuditStagingPort`, `AuditStagingPortShape` | service | `AuditStagingPort.ts` |
| `AuditStagingError` | error | `AuditStagingPort.ts` |
| `AuditStagingHandle` | type | `AuditStagingPort.ts` |
| `AuditEntry` | type | `AuditEntry.ts` — the persisted row, a value only `encodeAuditEntry` and `decodeAuditEntry` make (ADR-QD-190): the class is module-local and exported as a type, so an object literal or a spread is not one. `record` is `SinkRecordJson`, wire-version-1 bytes. A row written by any earlier build (a pre-0.10 row, or one of the versions numbered 2 to 4 that builds before the first release wrote) is not readable (ADR-QD-096 and its 2026-10-06 amendment, ADR-QD-238) |
| `encodeAuditEntry` | function | `AuditEntry.ts` — one `encodeSinkRecord` call: a row's `record` is the encoded wire, byte-identical to the decision stream's and forwarding's for the same record (ARCH-09), written as wire version 1 (ADR-QD-096, ADR-QD-238); a record with no safe durable representation fails `@qadi/core`'s `SinkRecordNotEncodable`, exactly as `encodeSinkRecord` returns it (ADR-QD-161) |
| `decodeAuditEntry` | function | `AuditEntry.ts` — the guarded reader for a stored row, and the one route a store's sequence number reaches a row: the envelope is read first, as untrusted with `record` unwalked, then the record through core's `decodeSinkRecordWithJson`, once, its JSON form becoming the entry's record (ADR-QD-153, ADR-QD-190); returns `Result<{ entry, record }, SinkRecordNotDecodable>` (ARCH-09). Reads version-1 rows alone, with the core decode's envelope leniency and content strictness, and refuses any other row, a pre-0.10 one included, as `UnsupportedVersion` carrying `supported: [1]` (ADR-QD-096, ADR-QD-238) |
| `AuditDecisionSinkLive` | layer | `AuditDecisionSinkLive.ts` |
| `AuditDecisionSinkOptions` | type | `AuditDecisionSinkLive.ts` — `failureThreshold`, `resetTimeoutMs`, `storeCallTimeout` (each store call's deadline, 5 seconds by default, `Duration.infinity` for none; a call that reaches it is a failed call, a failed write counts on the trail's breaker, a failed stage on the stage breaker and a failed commit on the commit breaker, and each of the three options applies to each of the three breakers), `onRefused`, called with `@qadi/core`'s `SinkRecordNotEncodable` and replacing the warning a refused record is otherwise logged with, and `onOutcome`, called once per record with its `AuditWriteOutcome`; an option that cannot work (a `failureThreshold` that is not a positive whole number, a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds, a `storeCallTimeout` that is not a positive duration) is refused when the layer is built, with `InvalidAuditSinkOption` (ADR-QD-158) |
| `InvalidAuditSinkOption` | error | `InvalidAuditSinkOption.ts` — a breaker or audit sink option that cannot work, refused when `AuditDecisionSinkLive`'s layer is built: `option` (`failureThreshold`, `resetTimeoutMs` or `storeCallTimeout`) and the raw `received` value; the layer's one error, a `Data.TaggedError` |
| `AuditWriteOutcome`, `WrittenStaging`, `UnwrittenStaging`, `InterruptedStaging` | type + constructors | `AuditWriteOutcome.ts` — what became of one record, closed and nested so an illegal staging state cannot be built (INV-QD-106); `Interrupted` and `InterruptedStaging` are a record the caller interrupted before the trail write answered (BEH-QD-901) |
| `Durability`, `durabilityOf` | type, function | `AuditWriteOutcome.ts` — `Trail`, `StagingOnly`, `Lost`, `Refused` or `Unknown` (a caller's interruption left it unanswered, BEH-QD-901); an unwritten outcome's answer is its staging's row, the same row the lost-entry counter's label and the unwritten line's level and wording read (ADR-QD-161) |
| `AuditTrailPortTest` | function | `AuditTrailPortTest.ts` |
| `AuditTrailPortTestOptions`, `AuditTrailPortTestHandle` | type | `AuditTrailPortTest.ts` — the options take a `write` script (`AuditTrailScript`), the one way to make a write misbehave; the handle logs every call in `calls` beside `written` |
| `AuditStagingPortTest` | function | `AuditStagingPortTest.ts` |
| `AuditStagingPortTestOptions`, `AuditStagingPortTestHandle` | type | `AuditStagingPortTest.ts` — the options take `stage` and `commit` scripts (`AuditStageScript`, `AuditCommitScript`), the one way to make a call misbehave; the handle logs every call in `stageCalls`/`commitCalls` |
| `AuditPortReply` | type + constructors | `AuditPortReply.ts` — a per-call answer for the shipped doubles: Ok, Fail (the double builds the port's typed error from the call), Die, Interrupt, Never, Latch (opens, then never settles), Held (opens `started`, then answers Ok once `release` opens), HeldUninterruptibly (as Held, but a store deadline waits for it); a closed union (ARCH-62, D-05) |
| `AuditTrailScript`, `AuditStageScript`, `AuditCommitScript` | type | `AuditPortReply.ts` — `(request…, call) => AuditPortReply \| undefined`; `undefined` is Ok |
| `planRetention` | function | `Retention.ts` — the one age rule (INV-QD-101); its plan is `{ retained, expired }`, a report and not a purge selection |
| `planPurge` | function | `Retention.ts` — the only function that returns rows to delete: a row is in `purge` only when `planRetention` finds it expired and the given `VerifiedArchive` holds it, counted (INV-QD-130, ADR-QD-056 amendment) |
| `RetentionPolicy`, `RetentionPlan`, `PurgePlan` | type | `Retention.ts` — `RetentionPlan.expired` was `purged` before ARCH-38; `undated` was removed from both plans, because a row's `at` is finite by construction (ADR-QD-190) |
| `RetentionInputInvalid` | class | `Retention.ts` — a `Data.TaggedError` carrying a `RetentionInputRefusal`: `planRetention` or `planPurge` refused a non-finite `now`, a `maxAgeMs` that is `NaN` or negative, `entries` that is not a list, or an entry the codec did not make (ADR-QD-190) |
| `RetentionInputRefusal` | type + constructors | `Retention.ts` — `NowNotFinite` and `MaxAgeInvalid` (each carrying the `value` given), `EntriesNotAList` (the `value` given) and `EntryNotMadeByCodec` (the `index` of the first); a closed `Data.TaggedEnum` read with `Match.tagsExhaustive` (ADR-QD-190) |
| `verifySequenceIntegrity` | function | `ArchiveFacts.ts`, where `archiveAuditTrail` and `readAuditArchive` compute the same check (ADR-QD-110, BEH-QD-794) — renamed from `verifyChainIntegrity`; gap-and-duplicate detection over caller-assigned sequence numbers, not cryptographic tamper-evidence; a row's number is a safe integer by construction (ADR-QD-190), so the failure for a sequence is `SequenceIntegrityError`, and `entries` that is not a list, or an entry the codec did not make, fails `ArchiveInputInvalid` first |
| `SequenceIntegrityError` | error | `ArchiveFacts.ts` — renamed from `ChainIntegrityError` |
| `archiveAuditTrail` | function | `AuditArchive.ts` — fails `ArchiveInputInvalid` for a non-finite `now`, a `keyMaterial` the reader would refuse, `entries` that is not a list or the first entry the codec did not make, before the sequence facts, or `SequenceIntegrityError`; writes each `keyMaterial` item as its declared fields, read once, what they mean never judged (ADR-QD-190) |
| `ArchiveInputInvalid` | error | `AuditArchive.ts` — a `Data.TaggedError` carrying an `ArchiveInputRefusal`: `archiveAuditTrail` refused a non-finite `now`, a `keyMaterial` that is not a list of key material, or `entries` that is not a list or holds an entry the codec did not make; `verifySequenceIntegrity` refused the last two; shaped like `ArchiveNotVerified` and `RetentionInputInvalid` (ADR-QD-190) |
| `ArchiveInputRefusal` | type + constructors | `AuditArchive.ts` — `NowNotFinite` (the `value` given), `KeyMaterialNotAList` (the `value` given), `KeyMaterialItemRefused` (the `index` of the first item), `EntriesNotAList` (the `value` given) and `EntryNotMadeByCodec` (the `index` of the first); a closed `Data.TaggedEnum` read with `Match.tagsExhaustive`, `unknown` only where a member holds a value the caller gave (ADR-QD-190) |
| `readAuditArchive` | function | `AuditArchive.ts` — reads a stored bundle back (`Result<VerifiedArchive, ArchiveNotVerified>`): every entry through `decodeAuditEntry`, the count, the sequence check, the writer's order and the `sequenceIntegrityVerified` claim; never sorts or repairs (BEH-QD-254) |
| `VerifiedArchive` | type | `AuditArchive.ts` — the evidence `planPurge` requires; only `readAuditArchive` produces one. Proves what the stored bytes say, not that the store is durable or untampered |
| `ArchiveNotVerified` | error | `AuditArchive.ts` — a `Data.TaggedError` carrying an `ArchiveRefusal` |
| `ArchiveRefusal` | type + constructors | `AuditArchive.ts` — `TooDeep` (the bundle nests past the decode bound outside its entries, ARCH-78), `Malformed`, `UnsupportedArchiveVersion`, `EntryNotDecodable`, `CountMismatch`, `SequenceBroken`, `NotInSequenceOrder`, `UnbackedClaim` |
| `AuditArchive`, `ArchivalOptions`, `KeyMaterial` | type | `AuditArchive.ts` |
| `SignatureCapturePort`, `SignatureCapturePortShape` | service | `SignatureCapturePort.ts` |
| `signatureObligationHandler` | function | `SignatureCapturePort.ts` — takes an `ObligationDischarge`, requires no `CurrentSubject`, and with its `ledger` option records the signature `capture` returned |
| `SignatureLedger`, `SignatureLedgerShape` | service | `SignatureLedger.ts` — a keyed store a captured signature is written to and `hasSignature` reads from: `append(key, entry)`, `entriesAt(key)`; a store, not a capture (BEH-QD-255, ADR-QD-117) |
| `SignatureLedgerEntry`, `LedgerKeySource`, `LedgerPair`, `SignatureLedgerKey` | type | `SignatureLedger.ts` — `SignatureLedgerKey` is a brand only `ledgerKeyOf` mints |
| `SignatureLedgerError`, `SignatureLedgerReadError` | error | `SignatureLedger.ts` — a write that failed, and a read that failed or whose answer was refused (cause of `SignatureHistoryUnavailable`) |
| `ledgerKeyOf` | function | `SignatureLedger.ts` — the one key for a `(subjectId, resourceId)` pair, called on both sides; a persisted format, version 1, frozen (ADR-QD-117) |
| `signatureHistoryFromLedger`, `ledgerEntryOf` | function | `SignatureLedger.ts` — the read side as `SignatureHistory`, deriving the exact-pair read from `ledgerKeyOf` and refusing a foreign row; and the one place an entry's pair is computed |
| `checkSignatureLedger`, `checkSignatureHistoryScoping` | function | `SignatureLedgerConformance.ts` — checks a deployment runs against its own store; violations as data (BEH-QD-339) |
| `LedgerConformanceViolation` | type + constructors | `SignatureLedgerConformance.ts` — `Foreign`, `Missing` |
| `LedgerConformanceOptions` | type | `SignatureLedgerConformance.ts` |
| `SignatureLedgerTest` | function | `SignatureLedgerTest.ts` |
| `SignatureLedgerTestHandle` | type | `SignatureLedgerTest.ts` |
| `SignatureCaptureError` | error | `SignatureCapturePort.ts` |
| `SignatureCaptureRequest`, `SignatureValidationResult` | type | `SignatureCapturePort.ts` |
| `SIGNATURE_MEANINGS` | constant, re-exported from `@qadi/core` | `SignatureCapturePort.ts` |
| `SignatureMeaning` | type, re-exported from `@qadi/core` | `SignatureCapturePort.ts` |

Narrows [ADR-QD-016](decisions/016-gxp-out-of-scope.md) the way ADR-QD-054
narrowed ADR-QD-024: an optional, dependency-free companion package, adding
nothing to `@qadi/core`'s dependency graph. `AuditDecisionSinkLive` is the
assembled `DecisionSink` implementation — audit-trail write, best-effort
staging and three internal circuit breakers (the trail's, and a stage breaker and a commit breaker for staging) composed into one pipeline, so the
capability is reachable through one call rather than individually correct and
never wired together, the defect ADR-QD-016 named in the predecessor and
[HexDi's own Guard](decisions/016-gxp-out-of-scope.md) still has. Retention,
archival (with its read-back) and e-signature *capture* are
structurally outside that pipeline — pure functions, and an `ObligationHandler` and the ledger it writes,
respectively. See [ADR-QD-056](decisions/056-audit-companion-package.md).

E-signature *check* — the `hasSignature` `Policy` predicate — was out of
scope for ADR-QD-056 and landed separately as its own `@qadi/core` change
(the "hasSignature" map). `SignatureCapturePort.capture`/`validate` now
operate on that map's canonical `Signature` type directly, harmonized by
**ADR-QD-057**, which retired this package's own `ElectronicSignature` in
favor of it.

### `@qadi/testing`

| Export | Kind | Source |
| ------ | ---- | ------ |
| `qadiTestLayer` | layer | `QadiTestLayer.ts` |
| `qadiReviewLayer` | layer | `QadiReviewLayer.ts` — core's `evaluationEnvironment` with `shadow: "none"`, so an outer sink and cache stay in effect (INV-QD-311) |
| `QadiTestServices`, `TestLayerOptions`, `PortSetup`, `PortSetups` | type | `QadiReviewLayer.ts` — `TestLayerOptions.ports` is the one way to set up a port: each entry is `{ answers }` (that port's `PortFixtureData`) or `{ layer }` (a layer of its service), never both (a type error). The four top-level data options are removed (**breaking**, CCR-QD-270); a failing, scripted or recording port is `@qadi/core`'s `scriptedPort`/`recordingPort`, which replaced this package's eleven per-port doubles (ADR-QD-094). `TestLayerOptions.clock` is `@qadi/core`'s `EvaluationClock`, default `live` (**breaking**, ARCH-81: `"test"` became `"deterministic"`) |
| `subjectWith`, `permissions`, `roles`, `policies` | fixture | `Fixtures.ts` |
| `nobody`, `viewer`, `administrator` | fixture | `Fixtures.ts` |
| `makeSeededAllow`, `makeSeededDeny`, `SeededAllowInput`, `SeededDenyInput` | fixture + type | `SeededFixtures.ts` — a seed built from partial fields: a fixed evaluation id, `nobody.id`, no duration, a `Withheld` disclosure and no key unless given; it returns core's `SeededAllow`/`SeededDeny` and checks no agreement (BEH-QD-887) |
| `subjectState` | fixture | `SeededFixtures.ts` — the Effect UI binding's subject state built from core types alone, every field defaulted: `nobody`'s wire form, redacted, under a fixed key; never random or clock-derived (BEH-QD-890) |
| `collectingTracer` | function | `CollectingTracer.ts` — the shared span-capturing `Tracer`; `@qadi/core`'s own tests keep a twin (`packages/core/test/helpers.ts`, which cannot import this package), held equal by `scripts/check-house-style.mjs`'s `test-helper-twin` rule |
| `collectingLogger`, `CapturedLog` | function + type | `CollectingLogger.ts` — a logger that replaces the ambient ones and records each line's message, level and annotations; it replaced 27 hand-rolled captures in 14 test files (CCR-QD-270) |
| `isolatedMetrics` | function | `IsolatedMetrics.ts` — runs an effect against its own empty `MetricRegistry`; it isolates on-fiber updates and reads, not an off-fiber write such as `@qadi/react`'s hydration counters (CCR-QD-270) |

### `@qadi/devtools`

Two entry points. `@qadi/devtools` is the headless model — decoding, merging,
ordering and pairing, with no React in it — and `@qadi/devtools/react` renders
that model and computes nothing. `react` is an **optional** peer dependency, so
a server-side aggregator can consume the model without a UI.

**The interface is narrower than the modules** (ADR-QD-047's amendment, ARCH-40).
The root exports the three feeds a shell builds in a scope (`makeTimelineFeed`,
`makeDiagnosticsFeed`, `makeGatesFeed`: each reads in the caller's scope and states its own
stop, ADR-QD-173), the simulation session, the host wiring the
dock takes (sources, collectors, hydration, the wiring report, ports and the
catalogue), the timeline readings ADR-QD-047's Decision lists (verdict, pairing, the
policy/trace zip, filters, selection) and every type those signatures name. The
React entry exports the dock and the React half of the three stores. A screen's
mechanics (form codecs, sweep planning, remedy synthesis, capture, replay, role
trees, gate grouping, lens geometry) and the panels are package-private: the barrels
name their exports, so what is not named is not importable (ADR-QD-099). Adding a
name is a barrel line, a row below and a line in `test/surface.test.ts`.

The `bun` condition of every entry point in a package's `exports` map is read by
`scripts/check-api-surface.mjs`, gate 13, so a second entry point's surface is
checked exactly as the first one's is (CCR-QD-067).

| Export | Kind | Source |
| ------ | ---- | ------ |
| `Source`, `SourceRead` | type | `model/Source.ts` — a `Source` is one scoped `read` returning `SourceRead` (`backlog?` absent when the source cannot answer for the past, then `live`, then an optional `dropped` read of `@qadi/core`'s `DroppedRecords` and the `connections` an HTTP source holds, absent for an in-process one); a frame that does not decode is reported to `onMalformed` as `@qadi/core`'s `DecodeRefusal`, unrenamed (ARCH-09, ADR-QD-096, ADR-QD-153). `DecisionEventSource` and the `EventSource` it described are gone with `sourceFromEventSource` (ADR-QD-237) |
| `sourceFromRecords` | constructor | `model/Source.ts` — a fixed set of records and nothing live. A `DecisionLog` is itself a `Source`, so an in-process log needs no constructor |
| `sourceFromStream`, `StreamSourceOptions` | constructor + type | `model/StreamSource.ts` — the one HTTP source, replacing `sourceFromEventSource` (BEH-QD-916, ADR-QD-237): `sourceFromStream({ url, httpClient, headers?, syncTimeout?, capacity?, onMalformed? })` requests `/__decisions` through the host's `HttpClient` layer (`FetchHttpClient.layer` in a browser), reads the SSE frames through `effect/encoding/Sse` and decodes each frame's data through `@qadi/core`'s `decodeDecisionStream`, so it reads the prelude as its backlog (absent when no `synced` arrives within `syncTimeout`; a `message` before it is live) and takes each record's environment off the wire. `headers` is an `Effect<Headers.Input>` run once per connection attempt, so a refreshed token is used on the next attempt, and a token never goes in the URL; cookies go through `FetchHttpClient.RequestInit`'s `credentials: "include"`. `onMalformed(frame, refusal)` receives `@qadi/core`'s `DecodeRefusal` (ADR-QD-153); `capacity` is checked at construction, which throws with a `sourceFromStream:` prefix for an option that can never be right (ADR-QD-220) |
| `SourceState`, `DisconnectCause`, `SourceConnection` | type + constructors (`Data.taggedEnum`), type + constructors, type | `model/Source.ts` — where one HTTP connection stands, a closed union a status strip can be a total match over: `Connecting`, `Connected`, `Refused{ status }` (terminal and never retried: 401, 403 and every other 4xx except 408 and 429) and `Disconnected{ cause }` (retried after capped exponential backoff, 500 ms doubling to a 30 s cap, with full jitter and `Last-Event-ID` set to the last cursor received: 408, 429, 5xx and network errors). `DisconnectCause` is `Status{ status }`, `Transport` or `Ended`, carrying no error or response text; `SourceConnection` is a connection's `current` state and its `changes` (BEH-QD-916, INV-QD-471) |
| `mergeSources` | function | `model/Source.ts` — several sources as one, so a server's decisions and a browser's re-checks share a timeline |
| `Timeline`, `TimelineEntry` | type | `model/Timeline.ts` |
| `TimelineDecision`, `TimelineOrphan` | class | `model/Timeline.ts` |
| `emptyTimeline`, `ingest`, `ingestAll`, `entryKey` | function | `model/Timeline.ts` |
| `DEFAULT_TIMELINE_CAPACITY` | constant | `model/Timeline.ts` |
| `TimelineStore` | type | `model/TimelineStore.ts` — the store a feed hands its host; `resize` changes its bound and answers whether it did, `false` for the capacity it holds, and a capacity the timeline refuses throws before anything moves (BEH-QD-726, ADR-QD-191); `lost()` counts, over the store's life, the records folded in that no snapshot ever held, evicted inside the batch that delivered them or sorted below a full ring's window, and counts no retention eviction and no repeated slot (DVDATA-07, ADR-QD-241); `pairCount()` is how many entries the pair index holds, never more than the capacity and read when the model's `bounds` recomputes (DVMOD-03, ADR-QD-241) |
| `makeTimelineFeed` | function | `model/TimelineFeed.ts` — builds the timeline, its read of a `Source` and its status bare in the caller's scope, and takes its `capacity` and `source` only through `configure`, and an optional `TimelineFeedOptions` at construction; closing the scope ends the read, and a read that ends on a defect is stated as `Stopped` (BEH-QD-636, ADR-QD-173, ADR-QD-241) |
| `TimelineFeed`, `TimelineFeedInputs`, `TimelineFeedOptions`, `TimelineStatusReadout` | type | `model/TimelineFeed.ts` — the feed's `{ timeline, status, drops, configure }`; `drops` is a read-only store of the `DropLedger` of what the current read has lost, which starts at zero in every stage with each read and which `timeline.clear` leaves alone (DVDATA-07, ADR-QD-241); `pendingCount()` is how many live records wait for a frame and `pendingBound()` the most the batch holds, each `undefined` for a feed built with no frame, and both are read when the model's `bounds` recomputes (DVMOD-03, ADR-QD-241); the `capacity` and `source` a feed is handed through `configure` (the whole set each time); `TimelineFeedOptions` is `{ nextFrame? }`, an Effect that completes at each frame, fixed when the feed is built and never a `configure` input: absent, every chunk a live stream yields is one `acceptMany`; present, live records wait in a batch bounded at the timeline's capacity (the oldest dropped and counted past it) and are folded once per frame, with no timer of the model's own (ADR-QD-241); the status's `subscribe`/`getSnapshot` and the `restart` that reads the source again; `timeline` is the feed's one store for its life, an omitted capacity is `DEFAULT_TIMELINE_CAPACITY`, and a capacity the timeline refuses throws before anything moves, in the feed and in the dock (BEH-QD-728) |
| `DropLedger` | type | `model/DropLedger.ts` — every record the current read lost, by stage: `{ serverQueue, disconnectGap, clientRing, backgrounded }`, each core's `GapCount`; the two source stages are carried from the source's own `dropped` reading, unknown in both for a source that gives none, and the two model stages are exact; a retention eviction and a repeated slot are counted nowhere (DVDATA-07, ADR-QD-241) |
| `DropTotal` | type + constructors (`Data.taggedEnum`) | `model/DropLedger.ts` — a `Data.taggedEnum`, `Exact { count }` when no stage is unknown and `AtLeast { count }`, the sum of the exact stages, when one is (INV-QD-470) |
| `dropTotal`, `describeDrops` | function | `model/DropLedger.ts` — a ledger's total, and its words: "no records lost", "n records lost (" and each stage that lost some, "records lost: unknown (a gap of unknown size: " and each unknown stage, or "at least n records lost, and a gap of unknown size (" and each stage; never a zero for a stage that cannot say |
| `StoreBound` | type + constructors (`Data.taggedEnum`) | `model/ModelBounds.ts` — how one store of the dock model is bounded: `Ring { capacity, occupancy }` for a buffer the model owns, `Mirror { occupancy }` for a store that holds one host input and adds no growth of its own, and `Fixed {}` for a store with no collection (DVMOD-03, ADR-QD-241) |
| `ModelBounds` | type | `model/ModelBounds.ts` — one `StoreBound` row per store of the dock model, keyed by the closed union of its store members and four accumulators (`pendingBatch`, `pairIndex`, `sightings`, `portCalls`); a store added to the model without a row is a compile error, and no row is a default (DVMOD-03, ADR-QD-241) |
| `Verdict`, `Counts` | type | `model/Verdict.ts` |
| `verdictOf`, `verdictOfOutcome`, `countsOf` | function | `model/Verdict.ts` |
| `PairRole`, `PairedEntry` | type | `model/Pairing.ts` |
| `PortCallOf` | type | `model/PortCalls.ts` — one port's row: what every call carries plus the fields its description states (`PortSpanRowOf`), including `attempts` |
| `PortCallPort`, `PortCallInterpreter`, `AttributeCall`, `ActedCall`, `RelationshipCall`, `CustomPredicateCall`, `SignatureHistoryCall`, `PortCall` | type | `model/PortCalls.ts` — `PortCallInterpreter` is the closed pair `"evaluate"` / `"toPredicate"` every `PortCall` carries (BEH-QD-228) |
| `PortCallLog`, `PortCallCollector` | type | `model/PortCalls.ts` |
| `callsOf`, `RecordCalls`, `NotRetainedReason` | function, type + constructors (`Data.taggedEnum`), type | `model/PortCalls.ts` — a record's port calls joined to its decision by span: `callsOf(record, log)` is `RecordCalls`, either `Calls{ calls }` (empty only when a collector saw the evaluation and it asked no port) or `NotRetained{ reason }` with `reason` one of `CacheHit`, `Coalesced`, `Evicted` or `NotCollected`, never an empty list for calls that were lost (BEH-QD-917, INV-QD-473). A `PortCall` row carries `traceId`, `spanId` and `parentSpanId`; the collector's bound is `DEFAULT_PORT_CALL_CAPACITY` (200 calls) against the log's `DEFAULT_LOG_CAPACITY` (500 records), and a record past it reads `NotRetained{ Evicted }` |
| `DEFAULT_PORT_CALL_CAPACITY` | constant | `model/PortCalls.ts` |
| `collectPortCalls` | function | `model/PortCalls.ts` |
| `pairedEntries`, `pairsOf` | function | `model/Pairing.ts` |
| `NodeStatus`, `InspectKind`, `InspectNode` | type | `model/Inspect.ts` |
| `RecordOutcome`, `ObligationState` | type | `model/Inspect.ts` — type-only: a finished simulator run carries its reading (`Ran.reading`), so the types are public; `readOutcome` and the constructors stay package-private (BEH-QD-430) |
| `inspect`, `inspectEntry`, `isNeverResolved`, `isTruncated`, `flattenTree`, `describeTracePath` | function | `model/Inspect.ts` — `describeTracePath` is the one display form of a `TracePath`: "the root" for `[]`, otherwise core's `tracePathKey` |
| `Filters` | type | `model/Filters.ts` |
| `noFilters` | constant | `model/Filters.ts` |
| `isUnfiltered`, `applyFilters`, `environmentsOf`, `searchTextOf` | function | `model/Filters.ts` |
| `SimulatedSubject`, `SimulationInput`, `EvaluationPorts`, `EvaluationPortsLayer` | type | `model/SimulationInput.ts` |
| `makeSimulationSession` | function | `model/SimulationSession.ts` — an `Effect` that needs a `Scope`: the session owns its runs in that scope, and closing it interrupts the run in flight (ADR-QD-137) |
| `SimulationSession`, `SimulationSnapshot`, `SimulationSessionInit`, `RunState`, `RunKind`, `SimulationQuestion`, `ResourceText`, `SweepCost` | type | `model/SimulationSession.ts` — `run(kind)` is a command that starts a run in the session's scope (a newer run or a superseding command interrupts it before returning), and there is no `reap`, `hasRetired` or `dispose`: a host ends a session by closing its scope (ADR-QD-137); `setAction(text)` commits the action (an empty text removes it) and `choosePolicyAt(position)` chooses from `snapshot.policyMenu`, the dropdown's options and selected entry; `snapshot.cost` is the sweep-cost sentence and whether it warns, a `Checked` `snapshot.baseline` carries its one-line `reading`, and a finished run (`Ran`) carries its `reading` (BEH-QD-322, BEH-QD-430); the session commits a chip with `addChip(field, text)`, answering `ChipAdded` (a refusal carries its reason, so a blank or unparseable commit is refused aloud), removes one with `removeChip(field, index)`, and `SimulationSnapshot.fields` is the form's reading, one `FieldView` per field (BEH-QD-322, INV-QD-257); `replay(entry)` re-seeds from a row on every call, while `seed(entry)` re-run with the row it last seeded keeps the form (BEH-QD-390) |
| `PolicyChoice`, `PolicyMenu`, `PolicyMenuOption` | type | `model/SeededChoice.ts` — the policy being simulated and where it came from (`HeldChoice`'s three arms and `Seeded`), and the dropdown's options and selected entry, read from `snapshot.policy` and `snapshot.policyMenu`; the module's transitions and readings stay package-private (ADR-QD-187) |
| `HeldChoice` | type | `model/HeldChoice.ts` — a choice held by value against a list: `Empty`, `Listed` (with its current index) or `Evicted`. `PolicyChoice`'s first three arms are its own, so a host reads one shape for "the chosen item" (ARCH-74); its cell and readers stay package-private |
| `SourceChoice`, `SourceOption`, `SourceRefusal` | type | `model/SimulationSource.ts` — which sources the simulator offers and why each is or is not usable, and a chosen source's refusal; availability and the reason sentences are `prepareSource`'s, which stays package-private (BEH-QD-455, ADR-QD-050 amendment, ARCH-72) |
| `SimulationField`, `FieldView`, `ChipView`, `ChipAdded` | type | `model/SimulationFields.ts` — the closed key of each simulation input field, a field as the form shows it, one chip, and a commit's answer; the field table itself (`SIMULATION_FIELDS`, `fieldOps`) stays package-private (INV-QD-257, ADR-QD-047 amendment, ARCH-61) |
| `Answer`, `CapturedAnswers` | type | `model/Capture.ts` — `CapturedAnswers` is keyed by port name (`AttributeResolver`, …), each map keyed by that port's description's `key`, so a capture and its replay agree about a key by construction (INV-QD-043, ADR-QD-094) |
| `EditDirection`, `EditKind`, `SimulationEdit` | type | `model/SimulationEdit.ts` — `EditKind` gains `DropSignature` and `AddSignature` (ARCH-61): a sweep drops each held signature, and a `hasSignature` denial is remedied with the signature its node names (BEH-QD-222) |
| `SkippedRemedy` | type | `model/Remedies.ts` |
| `Comparison`, `Compared`, `BecameError`, `Recovered`, `StillFailed` | type | `model/WhatIf.ts` |
| `UnseededField`, `BaselineCaveat`, `Baseline`, `BaselineReading` | type | `model/Replay.ts` — `BaselineReading` is a checked baseline in one line: whether the reconstruction reproduces the row, and the sentence that says so; `Baseline`'s `Checked` arm carries it as `reading` (BEH-QD-460). An `UnseededField` carries its field's `key` (a `SimulationField`) beside its label and reason (BEH-QD-225) |
| `SweepPlan`, `WhatIfRow`, `WhatIfReport` | type | `model/WhatIf.ts` |
| `Selection` | type | `model/Selection.ts` |
| `NoSelection`, `Selected`, `Evicted` | class | `model/Selection.ts` |
| `selectionOf` | function | `model/Selection.ts` |
| `Catalogue`, `PolicySighting` | type | `model/Catalogue.ts` |
| `catalogueOf` | function | `model/Catalogue.ts` |
| `WiredServiceName` | type | `model/Wiring.ts` — the closed union of a report row's name: the registry's `PortName` plus `EvaluationId`, `CurrentSubject`, `DecisionCache` and `DecisionSink` |
| `PortReport`, `CacheReport`, `WiringReport`, `PortActivity` | type | `model/Wiring.ts` — `PortReport.defaulted` says a port is its description's fail-closed default or a wrapper around it (read from `@qadi/core`'s `isPortDefault`, BEH-QD-571, BEH-QD-215); `PortActivity` carries `calls`, `retries`, `timeouts` (`qadi_port_timeouts_total`) and `translationCalls` |
| `wiringReport`, `portActivity` | effect | `model/Wiring.ts` |
| `AskedQuestionLike` | type | `model/Gates.ts` — declared in the model so the gates feed can read a thunk returning it (ADR-QD-037, ADR-QD-169); the React entry point re-exports it from there |
| `Diagnostics`, `DiagnosticsOptions` | type | `model/Diagnostics.ts` — one reading of what the poll samples (`wiring`, `activity`, `hydration`, `portCalls`); the one option shape the poll takes (`layer`, `collector`, `intervalMillis`), handed to the feed through `configure` and taken by the hook and the dock, re-exported by the React entry; `intervalMillis` is an integer number of milliseconds in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]`, and any other value throws at `configure` before anything moves (BEH-QD-323, BEH-QD-639, DVMOD-07, ADR-QD-241) |
| `DiagnosticsWire`, `DiagnosticsReadOptions` | schema + type, type | `model/DiagnosticsWire.ts` — the wire form of a diagnostics reading as `diagnosticsRoute` serves it: the wiring report, the port activity and the port-call rows, closed at every level so the client's strict decode refuses a key it does not name; `DiagnosticsReadOptions` is the poll's `layer` and `collector` and the audience's `redaction` (default `NO_REDACTION`), applied to every port-call row before it is encoded (BEH-QD-915, ADR-QD-236) |
| `makeDiagnosticsRead`, `decodeDiagnostics` | function | `model/DiagnosticsWire.ts` — `makeDiagnosticsRead(options?)` is a scoped `Effect` of the `Effect<Schema.Json>` that `diagnosticsRoute` takes, its error channel `never` (a wiring layer that fails to build is the wire's `Failed`, with no text); `decodeDiagnostics(text)` reads a body back through `@qadi/core`'s `untrustedDecoder` (`unknownKeys: "refuse"`), to the reading or the closed `UntrustedRefusal` (`NotJson`, `TooDeep` or `Malformed`), and never throws, so it adds no decode site (BEH-QD-915) |
| `WiringRead` | type + constructors | `model/Diagnostics.ts` — the closed wiring reading: `NotHanded`, `Failed` with the reason, `Read` with the report (BEH-QD-323) |
| `DiagnosticsReading` | type | `model/Diagnostics.ts` — a reading taken elsewhere; each of the four sampled fields wins over the sampled one and an absent field falls through, and its `questions` reach the gates feed, where they win over the questions input, and not the merged reading |
| `mergeReading` | function | `model/Diagnostics.ts` — the sampled reading with a supplied `DiagnosticsReading` laid over it, field by field; a supplied reading's `questions` is not part of it; returns the sample itself when nothing is supplied |
| `makeDiagnosticsFeed`, `DiagnosticsFeed`, `DiagnosticsReadout` | function + type | `model/DiagnosticsFeed.ts` — builds bare in the caller's scope, reading `Off` until `configure` hands it options, and returns `{ subscribe, getSnapshot, restart, configure }`; it builds a handed layer once per run, samples every `intervalMillis`, never fails (a layer that does not build reads `Failed`) and states a run that ended on a defect as `Stopped` (BEH-QD-637, ADR-QD-173) |
| `RegistryRead`, `AskedRead` | type and constructors | `model/Gates.ts` — the gates feed's two closed readings, declared beside the join that reads them: `Unwatched`, `Read`, `Failed` and `Unhanded`, `Read`, `Failed` (BEH-QD-616, BEH-QD-800) |
| `GatesSnapshot` | type | `model/Gates.ts` — `{ registry, asked }`, the two readings the gates feed publishes and the join reads, declared beside them (BEH-QD-616, BEH-QD-800) |
| `makeGatesFeed`, `GatesFeed`, `GatesFeedInputs` | function + type | `model/GatesFeed.ts` — builds bare in the caller's scope and, once `configure` hands it a gate registry and a questions thunk, watches the one and reads the other, publishing a `GatesSnapshot`; a `supplied` list wins over the thunk, which is then neither read nor ticked, and the thunk is read on the feed's own cadence, `intervalMillis`, defaulting to `DEFAULT_QUESTIONS_INTERVAL_MILLIS` and an integer number of milliseconds in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]`, any other value throwing at `configure` before anything moves (DVMOD-07); nothing the host throws from the registry or the thunk leaves the feed; a listener on the feed's own `subscribe` that throws stops no other: every listener is called, and then what they threw leaves whatever published, one value as itself and several as one `AggregateError` (BEH-QD-638, BEH-QD-656, ADR-QD-169, ADR-QD-177) |
| `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` | constant | `model/Diagnostics.ts` — the two-second default cadence of the diagnostics poll, which it alone paces |
| `DEFAULT_QUESTIONS_INTERVAL_MILLIS` | constant | `model/GatesFeed.ts` — the two-second default cadence of a questions thunk, the gates feed's own |
| `MIN_INTERVAL_MILLIS`, `MAX_INTERVAL_MILLIS` | constant | `model/IntervalBound.ts` — the bounds of a polling interval, 1 and 600000 milliseconds: `questionsIntervalMillis` and the diagnostics poll's `intervalMillis` must be an integer in that range, and 0, a fraction, a negative, `NaN`, an infinity or more than ten minutes throws at `configure` before anything moves, naming the option, the value and the range; the floor is 1, not a frame, because the danger closed is a hot loop or a poll that never fires, not a fast one (DVMOD-07, ADR-QD-241) |
| `HydrationActivity`, `HydrationDrops` | type | `model/Hydration.ts` |
| `hydrationActivity` | effect | `model/Hydration.ts` |
| `unaccountedEntries`, `hasHydrated` | function | `model/Hydration.ts` |
| `useTimeline`, `useTimelineStore`, `UseTimeline` | hook + type | `react/useTimeline.ts` — the read lives in a scope the hook holds; a capacity change keeps `store`, and `useTimelineStore` resizes its store when `capacity` changes (BEH-QD-730); `UseTimeline` carries the feed's `status` and a `restart` that reads the source again, a hand-fed store reading `Reading` with an inert `restart` (BEH-QD-519) |
| `useDiagnostics` | hook | `react/useDiagnostics.ts` — an adapter over the scoped diagnostics feed the dock model also builds; returns `DiagnosticsSnapshot`, `{ status, reading }`; `DevtoolsDock`'s `diagnostics` prop takes the same options |
| `DiagnosticsSnapshot`, `DiagnosticsStatus` | type + type and constructors | `model/DiagnosticsFeed.ts`, exported from the root and re-exported by the React entry — the feed's `{ status, reading }`; the closed status `Off`, `Starting`, `Live`, `Stopped { reason, sampled }`, whose `reason` is `causeMessage`'s text of the failure (a `Cause.pretty` trace whenever one renders) that must not cross a trust boundary; `Stopped` states a poll that ended on anything but success, one that interrupted itself included, and an interruption from outside never does (BEH-QD-506, BEH-QD-637, BEH-QD-772) |
| `TimelineStatus` | type and constructors | `model/TimelineFeed.ts`, exported from the root and re-exported by the React entry — the timeline's closed status `Reading`, `Stopped { reason }`; `Stopped` states a read that ended on anything but success, one that interrupted itself included, and an interruption from outside or a source that ends by itself stays `Reading` (BEH-QD-519, BEH-QD-520, BEH-QD-772) |
| `useSimulationSession`, `useSimulationSnapshot`, `UseSimulationSessionInput`, `SimulationSessionView` | hook + type | `react/useSimulationSession.ts` — `useSimulationSession` builds the session in a scope the component owns and returns `undefined` until it exists; unmounting closes the scope. `SimulationSessionView` is `{ session, snapshot }`: a view dispatches `session.run(kind)` itself (ADR-QD-137) |
| `DevtoolsDock`, `DevtoolsDockProps` | component + type | `react/DevtoolsDock.tsx` — eleven optional props, each accepting `undefined`: the dock model's nine inputs, stated once on its package-private `DockModelInputs` (ADR-QD-192), and the host's `unknownParents` and `onInvalidate`; `gates` takes `@qadi/core`'s `GateRegistry` (formerly an array of instances, ADR-QD-162, and then a structural `GateRegistryLike`, ADR-QD-239); `questions` takes the questions input beside it (formerly a `diagnostics` field, ADR-QD-169), read on `questionsIntervalMillis`, the questions' own cadence, which `diagnostics.intervalMillis` no longer paces (ADR-QD-222), and which with `diagnostics.intervalMillis` must be an integer number of milliseconds in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]` or `configure` throws before anything moves (DVMOD-07); a reading taken elsewhere is the one `reading` prop (formerly `wiring`, `activity`, `portCalls`, `questions`, `hydration`), and `hydrationMismatches` is gone. The panels it composes are package-private (ARCH-40) |

## Not listed above

Every export not named in the tables above appears here, with the reason. The gate in
`scripts/check-api-surface.mjs` accepts a name found anywhere between `## Public API
surface` and `## Worked example` — this table included, the rest of the document not
— so this table is what keeps an omission **explicit** rather than silent — the same
standard the rest of the specification holds itself to.

| Export | Why not listed |
| ------ | -------------- |
| `Requirement`, `All`, `Any`, `Negated`, `Named`, `Owing`, `Table` | The seven members of the `Explanation` union, plus `Row`, the shape of one entry in a `Table`'s `rows` field rather than a union alternative in its own right. A caller needs the union and the two functions over it; naming each member above would describe the shape of a tree rather than the surface of an API. They are specified in [18 — Policy Explanation](behaviors/18-explanation.md) |

## Entry points

A package's `exports` map is a closed list (ADR-QD-099): the root `.`, and the
subpaths named here, each with a reason. There is no `./*` wildcard, so a module a
package keeps out of its barrel (AGENTS.md §9) is not importable from outside it, and
its interface is free to change. A module whose barrel line names only some of its
names is part-public: the rest of its names are package-private, not importable
(ADR-QD-099, ADR-QD-204). `scripts/check-api-surface.mjs` (gate 13) fails when
a manifest declares a wildcard or a subpath missing from this table, and
`scripts/check-package-install.mjs` (gate 14, check 3b) fails when a packed module
outside this list resolves. Adding an entry point is an edit to this table, with a
reason.

| Entry point | Why it exists |
| ----------- | ------------- |
| `@qadi/devtools/react` | The React dock (`DevtoolsDock`) and the React half of the headless stores (`useTimeline`, `useDiagnostics`, the simulation session's hooks), a separate entry point so the headless model at `@qadi/devtools` carries no React dependency (ADR-QD-053) |

## Worked example

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  EvaluationIdLive,
  allOf,
  currentSubjectLayer,
  enforceProjected,
  fromRoles,
  hasPermission,
  hasRole,
  permission,
  role,
  portsLayer,
} from "@qadi/core";

const readDoc = permission("doc", "read");
const editor = role({ name: "editor", permissions: [readDoc] });

// Module-level constants: a policy built inline would be a new object per call.
const canReadTitle = allOf([
  hasRole("editor"),
  hasPermission(readDoc, { fields: ["id", "title"] }),
]);

const qadiServices = Layer.mergeAll(
  portsLayer(),
  EvaluationIdLive,
);

declare const loadDocument: (id: string) => Effect.Effect<{
  id: string;
  title: string;
  internalNotes: string;
}>;

const program = loadDocument("doc-1").pipe(
  enforceProjected(canReadTitle),
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u1", roles: [editor] }))),
  Effect.provide(qadiServices),
);
// → { id: "doc-1", title: "…" }   `internalNotes` is not returned.
```

---

_Next: [Requirement Identifier Scheme](process/requirement-id-scheme.md)_
