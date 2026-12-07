/**
 * Writes text to the system clipboard and says how it went (ADR-QD-246).
 *
 * The one place the island touches the Clipboard API, with no framework import, so a second renderer
 * copies the same way. The answer is closed: `Unavailable` when the page offers no `writeText` (an
 * insecure context, an old browser), `Refused` when it does and the browser rejects the write (a denied
 * permission, no user gesture), `Copied` otherwise. The caller shows a sentence for each and offers a way
 * to copy by hand, so a copy that cannot happen is never silent.
 *
 * Nothing here decides whether a copy may start: the dock calls it from a click handler only.
 */
import * as Effect from "effect/Effect";

/** How a copy ended. */
export type CopyResult = "Copied" | "Unavailable" | "Refused";

/** Writes `text` to the clipboard; never fails, because a refusal is an answer. */
export const copyText = Effect.fn("qadi.devtoolsUi.copyText")(function* (text: string) {
  // Read, never written: an insecure page has a `navigator` whose `clipboard` is undefined at run time though typed present.
  const clipboard: Clipboard | undefined = globalThis.navigator?.clipboard;
  if (typeof clipboard?.writeText !== "function") return "Unavailable" satisfies CopyResult;
  return yield* Effect.tryPromise(() => clipboard.writeText(text)).pipe(
    Effect.match({
      onFailure: (): CopyResult => "Refused",
      onSuccess: (): CopyResult => "Copied",
    }),
  );
});
