/**
 * Port faults: a port made to fail, die, time out or answer late in the dock's own sealed runs, as a scripted double.
 *
 * A fault is a closed value (`PortFault`), a set of them is one fault per port (`FaultSet`), and applying one builds
 * `@qadi/core`'s `scriptedPort` over the port's description, inside the sealed environment and nowhere else
 * (ADR-QD-248, BEH-QD-1031, INV-QD-500). The faulted port is **replaced**: under `Live` the host's port is never called and
 * never wrapped, which is why a delayed live answer cannot exist and `Slow` is refused there. A fault never reaches the
 * host's runtime, ports or stores, and no evidence entry point takes one (INV-QD-500, T-126-08, T-126-09).
 *
 * Every failure a fault raises is an `InjectedFault` that says devtools injected it, so no failure the dock shows imitates
 * a real store's text (T-126-26).
 */
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import { PORT_NAMES, PortReply, mergePorts, scriptedPort, tabulatePorts } from "@qadi/core";
import type { DescriptionOf, PortName, PortTypes, ServiceOf, ShapeOf } from "@qadi/core";
import { inVirtualTime } from "./AdvancingClock.ts";
import { renderError } from "./Capture.ts";
import type { EvaluationPorts } from "./SimulationInput.ts";

/**
 * One way a port can misbehave, closed.
 *
 * - `Fail`: every request fails with the port's own typed error, its cause an `InjectedFault`.
 * - `Kill`: every request dies with an `InjectedFault`, which core turns into the port's typed error as it does a real defect.
 * - `Timeout`: every request fails as `Fail` does, after `after`.
 * - `Slow`: every request answers what the port would have answered, after `by`.
 */
export type PortFault = Data.TaggedEnum<{
  Fail: {};
  Kill: {};
  Timeout: { readonly after: Duration.Duration };
  Slow: { readonly by: Duration.Duration };
}>;

export const PortFault = Data.taggedEnum<PortFault>();

/**
 * The faults armed, one per port.
 *
 * A map keyed by `PortName` and never by a string, so arming a second fault on a port replaces the first and no key can fall
 * outside the five ports. The parameter narrows the fault a set may hold, which is how `simulate` keeps `Slow` out of a `Live`
 * run by type.
 */
export type FaultSet<F extends PortFault = PortFault> = HashMap.HashMap<PortName, F>;

/**
 * No fault armed: the store's starting value and a question built outside the model. An empty set leaves every answer equal
 * to the unfaulted answer.
 */
export const NO_FAULTS: FaultSet = HashMap.empty();

/** The seconds or milliseconds a duration reads as: `5 s`, `500 ms`. Package-private: `FaultsText.ts` words faults with it. */
export const durationText = (duration: Duration.Duration): string => {
  const millis = Duration.toMillis(duration);
  return millis % 1000 === 0 ? `${String(millis / 1000)} s` : `${String(millis)} ms`;
};

/** What a fault does, as the phrase an `InjectedFault` reads after the port's name. */
const faultPhrase: (fault: PortFault) => string = PortFault.$match({
  Fail: () => "fails",
  Kill: () => "dies",
  Timeout: ({ after }) => `times out after ${durationText(after)}`,
  Slow: ({ by }) => `answers ${durationText(by)} late`,
});

/**
 * The cause every failing fault carries.
 *
 * Worded as devtools' own ("injected by devtools: AttributeResolver times out after 5 s") and never as a store's, and not
 * `timingOutPort`'s message, which presents an injected failure as a real one.
 */
export class InjectedFault extends Data.TaggedError("InjectedFault")<{
  readonly port: PortName;
  readonly fault: PortFault;
}> {
  override get message(): string {
    return `injected by devtools: ${this.port} ${faultPhrase(this.fault)}`;
  }
}

/**
 * What a port would have answered, as a reply a double can delay.
 *
 * The call is settled synchronously: `Slow` is built only over a sealed base (fixtures or a snapshot's replay), whose ports
 * answer from memory. A typed failure is carried as its rendered text, the way a capture keeps one and a replay rebuilds it
 * (`renderError`, INV-QD-043), so a snapshot's miss is still a miss after it is delayed.
 */
const settled = <A, E>(call: Effect.Effect<A, E>) => {
  const exit = Effect.runSyncExit(call);
  if (Exit.isSuccess(exit)) return PortReply.answer(exit.value);
  const squashed = Cause.squash(exit.cause);
  return Cause.hasFails(exit.cause) ? PortReply.fail(renderError(squashed)) : PortReply.die(squashed);
};

/**
 * `Slow` under `Live` has nothing to delay: the dock holds no answer there, and delaying the host's own would mean wrapping its
 * port. It reads as the sentence the dock states ("Slow replays an answer the dock holds: take a snapshot first, or disarm
 * Slow on AttributeResolver").
 */
export class SlowNeedsAnAnswer extends Data.TaggedError("SlowNeedsAnAnswer")<{ readonly port: PortName }> {
  override get message(): string {
    return `Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on ${this.port}`;
  }
}

/**
 * The answer sources a fault is applied under: `SimulationSource`'s tags, written here because `SimulationSource.ts` imports
 * this module to apply faults and a type import back would be a cycle. `portsOf` passes its own `SourceChoice` to
 * {@link applyFaults}, so a source added there and missing here does not compile.
 */
type FaultSource = "Fixtures" | "Snapshot" | "Live";

/**
 * Where each fault can apply, closed over both unions: a fault or a source added without a row is a compile error here.
 *
 * Every port is a scripted double under `Fixtures` and `Snapshot`, so all four apply. Under `Live`, `Fail`, `Kill` and
 * `Timeout` replace the faulted port with a constant double, and `Slow` is refused (BEH-QD-1031).
 */
export const faultApplies: {
  readonly [F in PortFault["_tag"]]: { readonly [S in FaultSource]: boolean };
} = {
  Fail: { Fixtures: true, Snapshot: true, Live: true },
  Kill: { Fixtures: true, Snapshot: true, Live: true },
  Timeout: { Fixtures: true, Snapshot: true, Live: true },
  Slow: { Fixtures: true, Snapshot: true, Live: false },
};

/**
 * The faults a source can take, or the first one it cannot.
 *
 * The first is the first port in `PortName`'s order, so a refusal names the same port on every run. The set comes back
 * unchanged: a fault that applies is applied by `portsOf`, and one that does not is a refusal, never a fault dropped.
 */
export const applyFaults = (
  source: FaultSource,
  faults: FaultSet,
): Result.Result<FaultSet, SlowNeedsAnAnswer> => {
  const refused = PORT_NAMES.flatMap((port) =>
    Option.match(HashMap.get(faults, port), {
      onNone: () => [],
      onSome: (fault) => (faultApplies[fault._tag][source] ? [] : [port]),
    }),
  )[0];
  return refused === undefined ? Result.succeed(faults) : Result.fail(new SlowNeedsAnAnswer({ port: refused }));
};

/**
 * One port's double for one fault: a `scriptedPort` over the port's own description.
 *
 * `inner` is read only by `Slow`, for the answer to delay; the other three never call it, so a `Live` port handed here is not
 * called.
 */
export const faultedPort = <K extends PortName>(
  d: DescriptionOf<K>,
  fault: PortFault,
  inner: ShapeOf<PortTypes[K]>,
): Layer.Layer<ServiceOf<PortTypes[K]>> => {
  const injected = new InjectedFault({ port: d.port, fault });
  const call = d.invoke(inner);
  const double = scriptedPort(
    d,
    (...args) =>
      PortFault.$match(fault, {
        Fail: () => PortReply.fail(injected),
        Kill: () => PortReply.die(injected),
        Timeout: ({ after }) => PortReply.after(after, PortReply.fail(injected)),
        Slow: ({ by }) => PortReply.after(by, settled(call(...args))),
      }),
    "injected by devtools",
  ).layer;
  // The delay above is the dock's own, so it takes virtual time and no real time under the deterministic clock.
  return Layer.effect(
    d.service,
    Effect.map(Layer.build(double), (context) => {
      const scripted = d.invoke(Context.get(context, d.service));
      return d.make("injected by devtools", (...args) => inVirtualTime(scripted(...args)));
    }),
  );
};

/**
 * `base` with each faulted port replaced by its double.
 *
 * `base` is built once and the four unfaulted ports are taken from that one context unchanged; each faulted port is replaced,
 * never wrapped. An empty set is `base` itself, so an unfaulted run is the run it always was.
 */
export const faultedPorts = (base: Layer.Layer<EvaluationPorts>, faults: FaultSet): Layer.Layer<EvaluationPorts> =>
  HashMap.isEmpty(faults)
    ? base
    : Layer.unwrap(
        Effect.map(Layer.build(base), (context) =>
          mergePorts(
            tabulatePorts((d) => {
              const inner = Context.get(context, d.service);
              return Option.match(HashMap.get(faults, d.port), {
                onNone: () => Layer.succeed(d.service, inner),
                onSome: (fault) => faultedPort(d, fault, inner),
              });
            }),
          ),
        ),
      );
