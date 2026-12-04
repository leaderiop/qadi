/**
 * The one polite live region's message: a shared value the toolbar reads and a command that writes it.
 *
 * A region announces what its text becomes, so it is one element for the whole page (the toolbar's),
 * and a page that has something to say (a publish succeeded) has to reach it from outside the toolbar.
 * The value is read-only to every component, as the binding's subject is, and `Announce` is its one write.
 */
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, UiAtom } from "effect/ui";

/** The writable atom behind the message: module-private, so only {@link announceLayer} can write it. */
const liveAtom = Atom.make("").pipe(Atom.keepAlive);

/** The message as a value shared with every component that lists it in `reads`, read-only. */
export const LiveMessage = UiAtom.share(
  Atom.readable((get) => get(liveAtom)),
  { name: "newsroom/Live", schema: Schema.String },
);

/** Says `text` in the live region. */
export class Announce extends Command.Service<Announce>()("newsroom/Announce", {
  args: { text: Schema.String },
}) {}

/** The one write of the message, capturing the registry at build: built per request on the server, once in a browser. */
export const announceLayer = Announce.toLayer(
  Effect.gen(function* () {
    const registry = yield* AtomRegistry.AtomRegistry;
    return ({ text }) => Effect.sync(() => registry.set(liveAtom, text));
  }),
);
