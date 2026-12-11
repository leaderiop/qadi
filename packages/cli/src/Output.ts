import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";
import { clockText } from "./TailLine.ts";

/**
 * One line on a standard stream. A failed write (a closed pipe) is a defect and not an outcome, whatever the run was
 * doing: none of the CLI's designed outcomes (`ExitCode`) says "the reader went away".
 */
export const write = (stream: "stdout" | "stderr", text: string): Effect.Effect<void, never, Stdio.Stdio> =>
  Effect.flatMap(Stdio.Stdio, (stdio) => Stream.run(Stream.make(`${text}\n`), stdio[stream]())).pipe(
    Effect.catch(Effect.die),
  );

/** The record's time as `HH:MM:SS.mmm` in the current zone, which the bin provides as the local one. */
export const timeOf = (at: number): Effect.Effect<string, never, DateTime.CurrentTimeZone> =>
  Option.match(DateTime.make(at), {
    onNone: () => Effect.succeed(clockText(undefined)),
    onSome: (instant) => Effect.map(DateTime.setZoneCurrent(instant), (zoned) => clockText(DateTime.toParts(zoned))),
  });
