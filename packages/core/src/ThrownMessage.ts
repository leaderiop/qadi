import * as Cause from "effect/Cause";

/** The words a value that cannot be read is written as; they carry none of it. */
const UNDESCRIBABLE = "a value that could not be described";

/**
 * A caught value as text a reader sees. It never throws.
 *
 * An `Error` is its `message` when that is a string, anything else is its `String`
 * form (a string comes back unchanged), and where neither can be read, because a
 * getter, a `toString` or a proxy trap throws or the value has no string form, it is
 * the fixed words. Every place that turns a value a caller's code threw into text
 * reads through this one function (core's encode, key and custom predicate
 * refusals, and `@qadi/http`, `@qadi/react` and `@qadi/devtools`), so none of them
 * can be the thing that falls over on the value a caller's code threw. It is the
 * thrown-value sibling of `valueText` (ADR-QD-154), and public because the packages
 * above core need it (ADR-QD-099, ADR-QD-182).
 *
 * Two reads stay outside it, each safe for its own stated reason: a `JSON.parse`
 * catch (`UntrustedDecode`, `SimulationForm`), because `JSON.parse` throws only its
 * own `SyntaxError`; and `String` of an Effect `Cause`, which Effect guards
 * and which the core report sites that log a cause use. The devtools model
 * renders every run's cause with `causeMessage` and has no such call. A read of a
 * thrown value's name alone is this module's `thrownName`, below (ADR-QD-182).
 */
export const thrownMessage = (thrown: unknown): string => {
  try {
    if (thrown instanceof Error) {
      const message: unknown = thrown.message;
      if (typeof message === "string") return message;
    }
  } catch {
    // A throwing `instanceof` (a proxy's prototype trap) or `message` getter: fall to the string form.
  }
  try {
    return String(thrown);
  } catch {
    // A throwing `toString`, a value with none, a revoked proxy: the fixed words.
  }
  return UNDESCRIBABLE;
};

/**
 * An Effect `Cause` as text a reader sees. It never throws.
 *
 * A cause that renders keeps its `Cause.pretty` text. `Cause.pretty` throws for a
 * cause that failed or died with a value whose `message` getter, `toString` or proxy
 * traps throw, and then the text is `thrownMessage` of the value `Cause.squash`
 * returns, which is the failed or died value itself, so the fallback is the same rule
 * as for a caught value. Every place that renders a cause with `Cause.pretty` reads
 * through it (core's custom predicate defect and `@qadi/devtools`' feeds), so a
 * defect the caller's code raised cannot become a defect of ours, the simulation
 * session's broken run included. `String` of a `Cause` stands in the core report
 * sites that log one and in `@qadi/audit`'s write report, and Effect guards it itself
 * (ADR-QD-182).
 */
export const causeMessage = (cause: Cause.Cause<unknown>): string => {
  try {
    return Cause.pretty(cause);
  } catch {
    // The rendering read a member of the failed or died value that threw.
  }
  return thrownMessage(Cause.squash(cause));
};

/**
 * A caught value's name or type, for a log line that must not carry its message. It never throws.
 *
 * An `Error` whose `name` is an identifier of at most 64 characters reads as that name,
 * anything else as its `typeof`, and `unknown` where reading either throws (a revoked proxy,
 * a `getPrototypeOf` trap or a `name` getter). A defect's or a host callback's message can
 * hold a subject id, a key or store detail, so a log line names only the name
 * (INV-QD-104, ADR-QD-182); and a `name` a host built from data (`` `StoreDown ${id}` ``),
 * or a long or multi-line one, is not a class name, so it is not read either. Read by
 * `@qadi/devtools`' `Source`, `@qadi/http`'s decisions route and `@qadi/effect-ui`'s
 * `decisionLayer`, so none of them keeps a guarded reader of its own.
 */
const TYPE_NAME = /^[A-Za-z_$][\w$]{0,63}$/;

export const thrownName = (thrown: unknown): string => {
  try {
    if (thrown instanceof Error) {
      const name: unknown = thrown.name;
      if (typeof name === "string" && TYPE_NAME.test(name)) return name;
    }
    return typeof thrown;
  } catch {
    // A revoked Proxy or a throwing `name` getter: a defect here would end the caller's stream.
    return "unknown";
  }
};
