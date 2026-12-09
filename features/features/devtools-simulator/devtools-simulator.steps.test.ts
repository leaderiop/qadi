/**
 * Steps for `devtools-simulator.feature`.
 *
 * A dedicated `Context.Service` World, scoped to this Feature only — these
 * scenarios are about *simulations and sweeps* rather than about one
 * evaluation, the same reasoning as `devtools.steps.test.ts`.
 *
 * Every assertion goes through the real engine. The scenarios that matter most
 * are the first three — a panel that runs evaluations beside a live application
 * has to be provably unable to touch it.
 *
 * `capturedPolicy` lived as a module-level `let` in the Cucumber-CLI version of
 * this file, declared after the `Before` hook — never reset between scenarios,
 * a real state leak. It is now a field of this Feature's Ref-backed World,
 * reset alongside everything else on every `Before`. ADR-EC-009 requires this
 * anyway: a value shared across steps has to live in the World's Ref, not a
 * closure variable.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import {
  Allow,
  anyOf,
  attributeResolverFromRecord,
  makeDecisionLog,
  Decided,
  DecisionRecord,
  diffTraces,
  gte,
  hasAttribute,
  hasPermission,
  hasRole,
  hasSignature,
  makeSubjectId,
  ObligationRecord,
  permission,
  StoredRecord,
  portsLayer,
  scriptedPort,
  PortReply,
  attributeResolverPort,
  relationshipResolverPort,
  decisionHistoryPort,
  signatureHistoryPort,
} from "@qadi/core";
import type { AllowingTrace, DecisionLog, EvaluationOutcome, Policy } from "@qadi/core";
import {
  catalogueOf,
  emptyTimeline,
  ingest,
  makeSimulationSession,
  type Baseline,
  type EvaluationPortsLayer,
  type RunState,
  type SimulationInput,
  type SimulationSession,
  type Timeline,
  type TimelineEntry,
  type WhatIfReport,
} from "@qadi/devtools";

const feature = await loadFeature(
  fileURLToPath(new URL("./devtools-simulator.feature", import.meta.url)),
);

const read = permission("doc", "read");

const policies: Record<string, Policy> = {
  "doc:read": hasPermission(read),
  "doc:write": hasPermission(permission("doc", "write")),
  "editor role": hasRole("editor"),
  clearance: hasAttribute("clearance", gte(5)),
  "either way": anyOf([hasRole("editor"), hasPermission(read)]),
  approval: hasSignature("approved"),
};

/** Ports whose every answer fails, so a run that reaches one cannot decide. */
const brokenPorts: EvaluationPortsLayer = portsLayer({
  AttributeResolver: scriptedPort(
    attributeResolverPort,
    () => PortReply.fail("the store is down"),
    "broken",
  ).layer,
  RelationshipResolver: scriptedPort(
    relationshipResolverPort,
    () => PortReply.fail("the store is down"),
    "broken",
  ).layer,
  DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down"), "broken").layer,
  // `CustomPredicate` stays at its fail-closed default: an unwired registry
  // denies rather than fails, which is what the scenarios expect of it.
  SignatureHistory: scriptedPort(
    signatureHistoryPort,
    () => PortReply.fail("the store is down"),
    "broken",
  ).layer,
});

const policyNamed = (name: string): Policy => {
  const found = policies[name];
  if (found === undefined) throw new Error(`no policy named ${name}`);
  return found;
};

/**
 * A session over one policy, the way a host builds one: the interface a host
 * crosses (`makeSimulationSession`), not the mechanics under it. It is built in
 * the scenario's scope, so it lives as long as the steps that read it.
 *
 * Every scenario here drives the session and reads its snapshot. The sweep
 * planner, the capture decorator and the replay reconstruction are
 * package-private since ARCH-40, and keep their own unit tests.
 */
const sessionFor = (
  policy: Policy,
  input: SimulationInput,
  ports?: EvaluationPortsLayer,
) =>
  Effect.gen(function* () {
    const session = yield* makeSimulationSession({
      sightings: [{ policy, label: "the policy", count: 1, allows: 1, denies: 0, errors: 0, lastAt: 1, firstAt: 1 }],
      ...(ports === undefined ? {} : { ports }),
    });
    session.edit(input);
    return session;
  });

/** Resumes once no run is in flight: at once when none is, else on the notification that ends it. */
const settled = (session: SimulationSession) =>
  Effect.callback<void>((resume) => {
    const idle = () => session.getSnapshot().run._tag !== "Running";
    if (idle()) {
      resume(Effect.void);
      return;
    }
    const off = session.subscribe(() => {
      if (!idle()) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

/** One run or sweep, waited for: `run` is a command, and the answer is in the snapshot. */
const ran = (session: SimulationSession, kind: "Run" | "Sweep") =>
  Effect.suspend(() => {
    session.run(kind);
    return settled(session);
  });

type Ran = Extract<RunState, { readonly _tag: "Ran" }>;

/** The run the session finished, or a failure naming what it was in instead. */
const ranOf = (session: SimulationSession): Ran => {
  const run = session.getSnapshot().run;
  if (run._tag !== "Ran") throw new Error(`expected a finished run, found ${run._tag}`);
  return run;
};

/**
 * `matchesBaseline`'s whole rule, read off the public `Baseline`: a comparison
 * the record can attest to (no caveat) in which nothing differed.
 */
const reproduces = (baseline: Baseline | undefined): boolean =>
  baseline?._tag === "Checked" &&
  baseline.caveat === undefined &&
  baseline.comparison._tag === "Compared" &&
  baseline.comparison.differences.length === 0;

const decided = (self: EvaluationOutcome | undefined) => {
  if (self?._tag !== "Decided") throw new Error("expected a decision");
  return self.decision;
};

/** One logged allow, decided at `at`, against `policy`. */
const decisionAt = (at: number, policy: Policy): StoredRecord => {
  const evaluationId = `ev-${at}`;
  return new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId,
      at,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({
        decision: new Allow({
          evaluationId,
          subjectId: makeSubjectId("alice"),
          durationMillis: 1,
          trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
        }),
      }),
    }),
  });
};

const entryOf = (record: StoredRecord): TimelineEntry => {
  const [only] = ingest(emptyTimeline(), record).entries;
  if (only === undefined) throw new Error("expected an entry");
  return only;
};

interface DevtoolsSimulatorWorldState {
  readonly input: SimulationInput;
  readonly ports: EvaluationPortsLayer | undefined;
  readonly ring: DecisionLog | undefined;
  readonly outcome: EvaluationOutcome | undefined;
  readonly secondOutcome: EvaluationOutcome | undefined;
  readonly report: WhatIfReport | undefined;
  readonly entry: TimelineEntry | undefined;
  readonly replayed: EvaluationOutcome | undefined;
  readonly session: SimulationSession | undefined;
  readonly timeline: Timeline;
}

const initialState: DevtoolsSimulatorWorldState = {
  input: { subject: { id: "alice" } },
  ports: undefined,
  ring: undefined,
  outcome: undefined,
  secondOutcome: undefined,
  report: undefined,
  entry: undefined,
  replayed: undefined,
  session: undefined,
  timeline: emptyTimeline(),
};

const sessionOf = (s: DevtoolsSimulatorWorldState): SimulationSession => {
  if (s.session === undefined) throw new Error("no simulation session");
  return s.session;
};

export interface WorldShape {
  readonly state: Ref.Ref<DevtoolsSimulatorWorldState>;
}

export class World extends Context.Service<World, WorldShape>()(
  "features/devtools-simulator/World",
) {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return World.of({ state: yield* Ref.make(initialState) });
    }),
  );
}

const readState = Effect.fn("devtools-simulator.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const patch = Effect.fn("devtools-simulator.patch")(function* (
  fn: (s: DevtoolsSimulatorWorldState) => Partial<DevtoolsSimulatorWorldState>,
) {
  const { state } = yield* World;
  yield* Ref.update(state, (s) => ({ ...s, ...fn(s) }));
});

describeFeature(feature, World.layer, ({ Before, Given, When, Then }) => {
  Before(function* () {
    const { state } = yield* World;
    yield* Ref.set(state, initialState);
  });

  // -------------------------------------------------------------------------
  // Given
  // -------------------------------------------------------------------------

  Given("a simulated subject {string} holding nothing", function* (id: string) {
    yield* patch(() => ({ input: { subject: { id } } }));
  });

  Given(
    "a simulated subject {string} holding the role {string}",
    function* (id: string, role: string) {
      yield* patch(() => ({ input: { subject: { id, roles: [role] } } }));
    },
  );

  Given(
    "a simulated subject {string} holding the permission {string}",
    function* (id: string, key: string) {
      assert.match(key, /^[^:]+:[^:]+$/);
      yield* patch(() => ({
        input: {
          subject: { id, permissions: [`${key.split(":")[0] ?? ""}:${key.split(":")[1] ?? ""}`] },
        },
      }));
    },
  );

  Given("the subject also holds the permission {string}", function* (key: string) {
    const s = yield* readState();
    yield* patch(() => ({
      input: {
        ...s.input,
        subject: {
          ...s.input.subject,
          permissions: [`${key.split(":")[0] ?? ""}:${key.split(":")[1] ?? ""}`],
        },
      },
    }));
  });

  Given(
    "a simulated subject {string} holding the signature {string} on {string}",
    function* (id: string, meaning: string, resourceId: string) {
      yield* patch(() => ({
        input: {
          subject: { id },
          resource: { id: resourceId },
          signatures: [{ subjectId: id, meaning, resourceId }],
        },
      }));
    },
  );

  Given("a decision sink is recording", function* () {
    const ring = yield* makeDecisionLog({ environment: "Server" });
    yield* patch(() => ({ ring }));
  });

  Given("every real resolver is broken", function* () {
    yield* patch(() => ({ ports: brokenPorts }));
  });

  Given(
    "a real resolver answering {string} with {int}",
    function* (attribute: string, value: number) {
      yield* patch(() => ({
        ports: portsLayer({ AttributeResolver: attributeResolverFromRecord({ [attribute]: value }) }),
      }));
    },
  );

  Given(
    "a logged decision {string} against the {string} policy for {string}",
    function* (evaluationId: string, name: string, subjectId: string) {
      const trace: AllowingTrace = {
        policyTag: "HasPermission",
        allowed: true,
        children: [],
        obligations: [],
      };
      const record = new DecisionRecord({
        evaluationId,
        at: 1_000,
        subjectId: makeSubjectId(subjectId),
        policy: policyNamed(name),
        outcome: new Decided({
          decision: new Allow({
            evaluationId,
            subjectId: makeSubjectId(subjectId),
            durationMillis: 1,
            trace,
          }),
        }),
      });
      yield* patch(() => ({ entry: entryOf(new StoredRecord({ environment: "Server", record })) }));
    },
  );

  Given("the log also saw a decision against the {string} policy", function* (name: string) {
    yield* patch((s) => ({ timeline: ingest(s.timeline, decisionAt(2, policyNamed(name))) }));
  });

    Given("a logged obligation outcome {string} with no decision", function* (evaluationId: string) {
    yield* patch(() => ({
      entry: entryOf(
        new StoredRecord({
          environment: "Server",
          record: new ObligationRecord({
            evaluationId,
            at: 1_000,
            outcome: "Discharged",
            obligationIds: ["audit"],
          }),
        }),
      ),
    }));
  });

  // -------------------------------------------------------------------------
  // When
  // -------------------------------------------------------------------------

  /** The source a host with these resolvers would have picked: Live when it supplied some. */
  const chooseHostSource = (session: SimulationSession, ports: EvaluationPortsLayer | undefined) => {
    session.chooseSource(ports === undefined ? "Fixtures" : "Live");
  };

  When("the {string} policy is simulated", function* (name: string) {
    const s = yield* readState();
    // A run sees the services its session was built under, so the ring goes in here.
    const built = sessionFor(policyNamed(name), s.input, s.ports);
    const session = yield* s.ring === undefined ? built : built.pipe(Effect.provide(s.ring.layer));
    chooseHostSource(session, s.ports);
    yield* ran(session, "Run");
    yield* patch(() => ({ session, outcome: ranOf(session).outcome }));
  });

  When("the {string} policy is simulated against the live resolvers", function* (name: string) {
    const s = yield* readState();
    if (s.ports === undefined) throw new Error("no live resolvers were given");
    const session = yield* sessionFor(policyNamed(name), s.input, s.ports);
    session.chooseSource("Live");
    yield* ran(session, "Run");
    yield* patch(() => ({ session, outcome: ranOf(session).outcome }));
  });

  When("a what-if sweep runs against the {string} policy", function* (name: string) {
    const s = yield* readState();
    const built = sessionFor(policyNamed(name), s.input, s.ports);
    const session = yield* s.ring === undefined ? built : built.pipe(Effect.provide(s.ring.layer));
    chooseHostSource(session, s.ports);
    yield* ran(session, "Sweep");
    yield* patch(() => ({ session, report: ranOf(session).report }));
  });

  When("a paired what-if sweep runs against the {string} policy", function* (name: string) {
    const s = yield* readState();
    const session = yield* sessionFor(policyNamed(name), s.input, s.ports);
    chooseHostSource(session, s.ports);
    session.setPairs(true);
    yield* ran(session, "Sweep");
    yield* patch(() => ({ session, report: ranOf(session).report }));
  });

  When("that row is replayed", function* () {
    const s = yield* readState();
    const { entry } = s;
    if (entry === undefined) throw new Error("no row to replay");
    // The rail is what the log saw beside the row, usually nothing: the policy
    // the session runs can only come from the row.
    const session = yield* makeSimulationSession({ sightings: catalogueOf(s.timeline) });
    session.replay(entry);
    yield* patch(() => ({ session }));
  });

  When("the reviewer chooses the {string} policy from the rail", function* (name: string) {
    const session = sessionOf(yield* readState());
    session.choosePolicy(policyNamed(name));
    // The row's policy is left behind, so the next replay has something to undo.
    assert.equal(session.getSnapshot().policy._tag, "Listed");
  });

  // A replay is an act (ARCH-63): the same row again re-seeds, where `seed`'s
  // same-entry guard would keep the policy the reviewer chose since.
  When("that row is replayed again", function* () {
    const s = yield* readState();
    if (s.entry === undefined) throw new Error("no row to replay");
    sessionOf(s).replay(s.entry);
  });

  When("the reviewer supposes the subject held the permission {string}", function* (key: string) {
    const session = sessionOf(yield* readState());
    const { policy, draft } = session.getSnapshot();
    if (policy._tag !== "Seeded") throw new Error("the row was not replayable");
    const [resource = "", action = ""] = key.split(":");
    session.edit({
      ...draft,
      subject: { ...draft.subject, permissions: [`${resource}:${action}`] },
    });
    yield* ran(session, "Run");
    yield* patch(() => ({ outcome: ranOf(session).outcome }));
  });

  When("the {string} policy is captured against the live resolvers", function* (name: string) {
    const s = yield* readState();
    if (s.ports === undefined) throw new Error("no live resolvers were given");
    // A Live run records what the resolvers answered; that capture is what the
    // Snapshot source replays.
    const session = yield* sessionFor(policyNamed(name), s.input, s.ports);
    session.chooseSource("Live");
    yield* ran(session, "Run");
    yield* patch(() => ({ session, outcome: ranOf(session).outcome }));
  });

  When("the capture is replayed", function* () {
    const session = sessionOf(yield* readState());
    // Through the Snapshot source, the one a panel offers once a Live run has
    // captured — which is why choosing it is refused before that run.
    session.chooseSource("Snapshot");
    yield* ran(session, "Run");
    yield* patch(() => ({ replayed: ranOf(session).outcome }));
  });

  When("the {string} policy is simulated under each clock", function* (name: string) {
    const s = yield* readState();
    const session = yield* sessionFor(policyNamed(name), s.input);
    session.setClock("live");
    yield* ran(session, "Run");
    const outcome = ranOf(session).outcome;
    session.setClock("deterministic");
    yield* ran(session, "Run");
    const secondOutcome = ranOf(session).outcome;
    yield* patch(() => ({ session, outcome, secondOutcome }));
  });

  // -------------------------------------------------------------------------
  // Then
  // -------------------------------------------------------------------------

  Then("the sink has recorded {int} decisions", function* (count: number) {
    const s = yield* readState();
    if (s.ring === undefined) throw new Error("no sink was recording");
    const snap = yield* s.ring.snapshot;
    assert.equal(snap.length, count);
  });

  Then("the simulation allows", function* () {
    const s = yield* readState();
    assert.equal(decided(s.outcome)._tag, "Allow");
  });

  Then("the decision names the subject {string}", function* (id: string) {
    const s = yield* readState();
    assert.equal(decided(s.outcome).subjectId, id);
  });

  Then("the simulation fails rather than denying", function* () {
    const s = yield* readState();
    assert.equal(s.outcome?._tag, "Failed");
  });

  Then("the replay fails rather than denying", function* () {
    const s = yield* readState();
    assert.equal(s.replayed?._tag, "Failed");
  });

  Then("the sweep reports {string} as flipping the verdict", function* (label: string) {
    const s = yield* readState();
    const row = s.report?.rows.find((one) => one.edit.label === label);
    assert.ok(row, `no row ${label}`);
    assert.equal(row.comparison._tag, "Compared");
    if (row.comparison._tag !== "Compared") return;
    assert.ok(row.comparison.flipped, "the verdict did not flip");
  });

  Then("no single edit flips the verdict", function* () {
    const s = yield* readState();
    const singles = s.report?.rows.filter((one) => one.edit.parts === undefined) ?? [];
    assert.ok(singles.length > 0);
    for (const row of singles) {
      assert.equal(decided(row.outcome)._tag, "Allow", row.edit.label);
    }
  });

  Then("the pair of both flips the verdict", function* () {
    const s = yield* readState();
    const pair = s.report?.rows.find((one) => one.edit.parts !== undefined);
    assert.ok(pair, "no pair was swept");
    assert.equal(decided(pair.outcome)._tag, "Deny");
  });

  Then("the sweep offers {string} as a strengthening", function* (label: string) {
    const s = yield* readState();
    const row = s.report?.rows.find((one) => one.edit.label === label);
    assert.ok(row, `no row ${label}`);
    assert.equal(row.edit.direction, "Strengthen");
  });

  Then("that row allows", function* () {
    const s = yield* readState();
    const row = s.report?.rows.find((one) => one.edit.direction === "Strengthen");
    assert.ok(row);
    assert.equal(decided(row.outcome)._tag, "Allow");
  });

  Then("a sweep against the live resolvers is reported as performing lookups", function* () {
    const s = yield* readState();
    if (s.ports === undefined) throw new Error("no live resolvers were given");
    const session = yield* sessionFor(policyNamed("editor role"), s.input, s.ports);
    session.chooseSource("Live");
    const { plan } = session.getSnapshot();
    assert.ok(plan !== undefined, "no plan");
    assert.equal(plan.causesIO, true);
    assert.ok(plan.evaluations > 1);
  });

  Then("a sweep against fixtures is reported as performing none", function* () {
    const s = yield* readState();
    const { plan } = (yield* sessionFor(policyNamed("editor role"), s.input)).getSnapshot();
    assert.ok(plan !== undefined, "no plan");
    assert.equal(plan.causesIO, false);
  });

  Then("the replayed policy is the logged one", function* () {
    const { policy } = sessionOf(yield* readState()).getSnapshot();
    assert.equal(policy._tag, "Seeded");
    if (policy._tag !== "Seeded") return;
    assert.deepEqual(policy.policy, policies["doc:read"]);
  });

  Then("the replay names {string} among the fields it could not seed", function* (field: string) {
    const { policy } = sessionOf(yield* readState()).getSnapshot();
    if (policy._tag !== "Seeded") throw new Error("the row was not replayable");
    assert.ok(
      policy.unseeded.some((one) => one.field === field),
      field,
    );
  });

  Then("the replay is refused", function* () {
    // An orphan carries no policy, so the session stays on its empty rail
    // instead of seeding from it.
    const { policy } = sessionOf(yield* readState()).getSnapshot();
    assert.equal(policy._tag, "Empty");
  });

  Then("the reconstruction matches the baseline", function* () {
    const { baseline } = sessionOf(yield* readState()).getSnapshot();
    assert.equal(reproduces(baseline), true);
  });

  Then("the reconstruction does not match the baseline", function* () {
    const { baseline } = sessionOf(yield* readState()).getSnapshot();
    assert.equal(reproduces(baseline), false);
  });

  Then("the difference names the node {string}", function* (tag: string) {
    const { baseline } = sessionOf(yield* readState()).getSnapshot();
    if (baseline?._tag !== "Checked" || baseline.comparison._tag !== "Compared") {
      throw new Error("expected a compared baseline");
    }
    assert.equal(baseline.comparison.flipped?.policyTag, tag);
  });

  Then("the replayed trace is identical to the captured one", function* () {
    const s = yield* readState();
    assert.deepEqual(diffTraces(decided(s.outcome).trace, decided(s.replayed).trace), []);
  });

  Then("both traces are identical", function* () {
    const s = yield* readState();
    assert.deepEqual(diffTraces(decided(s.outcome).trace, decided(s.secondOutcome).trace), []);
  });

  Then("the deterministic run reports a duration of {int}", function* (millis: number) {
    const s = yield* readState();
    assert.equal(decided(s.secondOutcome).durationMillis, millis);
  });

  // -------------------------------------------------------------------------
  // The simulation session — headless, no DOM
  // -------------------------------------------------------------------------

  Given(
    "a simulation session for the {string} policy, whose fixtures would allow",
    function* (name: string) {
      const session = yield* sessionFor(policyNamed(name), {
        subject: { id: "alice" },
        attributes: { clearance: 9 },
      });
      yield* patch(() => ({ session }));
    },
  );

  Given(
    "a simulation session for the {string} policy with a subject holding the role {string}",
    function* (name: string, role: string) {
      const session = yield* sessionFor(policyNamed(name), { subject: { id: "alice", roles: [role] } });
      yield* patch(() => ({ session }));
    },
  );

  When("the reviewer chooses the Live source and runs", function* () {
    const session = sessionOf(yield* readState());
    session.chooseSource("Live");
    yield* ran(session, "Run");
  });

  When("the reviewer turns the pair sweep on and runs a sweep", function* () {
    const session = sessionOf(yield* readState());
    session.setPairs(true);
    yield* ran(session, "Sweep");
  });

  Then("the run is refused because the host supplied no resolvers", function* () {
    const run = sessionOf(yield* readState()).getSnapshot().run;
    assert.equal(run._tag, "Refused");
    assert.equal(run._tag === "Refused" && run.refusal._tag, "LiveWithoutPorts");
  });

  Then("nothing was evaluated in its place", function* () {
    const run = sessionOf(yield* readState()).getSnapshot().run;
    // A fixture answer would have arrived as a `Ran` state with an outcome.
    assert.notEqual(run._tag, "Ran");
  });

  Then("the sweep ran exactly the evaluations the plan stated", function* () {
    const snapshot = sessionOf(yield* readState()).getSnapshot();
    const { run, plan } = snapshot;
    if (run._tag !== "Ran" || run.report === undefined || plan === undefined) {
      throw new Error("expected a sweep that ran");
    }
    assert.equal(run.report.evaluations, plan.evaluations);
    assert.equal(run.report.rows.length + 1, plan.evaluations);
  });

  // -------------------------------------------------------------------------
  // A chosen policy is held by value
  // -------------------------------------------------------------------------

  Given(
    "a simulation session over a log that saw {string} and then {string}, with {string} chosen",
    function* (first: string, second: string, chosen: string) {
      const timeline = ingest(
        ingest(emptyTimeline(), decisionAt(1, policyNamed(first))),
        decisionAt(2, policyNamed(second)),
      );
      const session = yield* makeSimulationSession({ sightings: catalogueOf(timeline) });
      session.edit({ subject: { id: "alice" }, attributes: { clearance: 9 } });
      session.choosePolicy(policyNamed(chosen));
      yield* patch(() => ({ session, timeline }));
    },
  );

  When(
    "a newer decision on {string} is logged and the session is told the new rail",
    function* (name: string) {
      const s = yield* readState();
      const timeline = ingest(s.timeline, decisionAt(3, policyNamed(name)));
      sessionOf(s).setSightings(catalogueOf(timeline));
      yield* patch(() => ({ timeline }));
    },
  );

  Then("the chosen policy is still {string}", function* (name: string) {
    const policy = sessionOf(yield* readState()).getSnapshot().policy;
    assert.equal(policy._tag, "Listed");
    assert.ok(policy._tag === "Listed" && Equal.equals(policy.value.policy, policyNamed(name)));
    // The rail now lists it first, which is the reorder the scenario is about.
    assert.equal(policy._tag === "Listed" && policy.index, 0);
  });

  Then("a run evaluates {string}", function* (name: string) {
    const session = sessionOf(yield* readState());
    yield* ran(session, "Run");
    const run = session.getSnapshot().run;
    assert.equal(run._tag, "Ran");
    assert.ok(run._tag === "Ran" && Equal.equals(run.question.policy, policyNamed(name)));
  });
});
