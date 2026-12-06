/**
 * Who can be signed in to the Effect UI newsroom.
 *
 * The session cookie and the user picker carry a `Persona`, never a subject id, so
 * another user's id cannot reach a page's chrome. Nobody signed in is core's
 * `anonymous`, a known state that holds nothing, not a missing one.
 *
 * Authentication is outside Qadi: a persona is an unsigned selector, as in the
 * Next.js newsroom. Only the editor holds `devtools:read`, which the dock's decision stream asks for.
 */
import { makeSubject, permissionKey } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Schema from "effect/Schema";
import { readDevtools } from "./devtools.ts";

export const Persona = Schema.Literals(["editor", "reporter", "reader"]);
export type Persona = typeof Persona.Type;

export interface DemoUser {
  readonly persona: Persona;
  readonly label: string;
  readonly subject: AuthSubject;
}

const demoUsers: Readonly<Record<Persona, DemoUser>> = {
  editor: {
    persona: "editor",
    label: "Omar — Editor",
    subject: makeSubject({
      id: "omar",
      roles: ["editor"],
      permissions: [permissionKey(readDevtools)],
      attributes: { desk: "politics" },
    }),
  },
  reporter: {
    persona: "reporter",
    label: "Nadia — Reporter",
    subject: makeSubject({ id: "nadia", roles: ["reporter"] }),
  },
  reader: {
    persona: "reader",
    label: "Yasmine — Reader",
    subject: makeSubject({ id: "yasmine", roles: ["reader"] }),
  },
};

/** The demo user a persona names. */
export const userOf = (persona: Persona): DemoUser => demoUsers[persona];

/** Every demo user, in the picker's order. */
export const users: ReadonlyArray<DemoUser> = Persona.literals.map(userOf);
