/**
 * Who can be signed in to the Effect UI newsroom.
 *
 * The session cookie and the user picker carry a `Persona`, never a subject id, so
 * another user's id cannot reach a page's chrome. Nobody signed in is core's
 * `anonymous`, a known state that holds nothing, not a missing one.
 *
 * Authentication is outside Qadi: a persona is an unsigned selector, as in the
 * Next.js newsroom. The editor and the auditor hold `devtools:read`, which the dock's decision stream asks
 * for; only the editor also holds `devtools:remedies`, `devtools:whoCan` and `devtools:whyNot`, so the auditor is the
 * reader-only viewer: the dock shows it why a decision was denied, but no remedy and no Who can view, and `qadi explain`
 * and the MCP `explain` tool refuse it the why-not and remedies sections.
 */
import { makeSubject, permissionKey } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Schema from "effect/Schema";
import { readDevtools, readRemedies, readWhoCan, readWhyNot } from "./devtools.ts";

export const Persona = Schema.Literals(["editor", "reporter", "reader", "auditor"]);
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
      permissions: [
        permissionKey(readDevtools),
        permissionKey(readRemedies),
        permissionKey(readWhoCan),
        permissionKey(readWhyNot),
      ],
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
  // Read-only: `devtools:read` and nothing else. Not `karim`, the staff author id `listing.ts` uses, which is
  // no demo user: a demo user named so would own that author's articles.
  auditor: {
    persona: "auditor",
    label: "Hana — Auditor",
    subject: makeSubject({ id: "hana", roles: ["auditor"], permissions: [permissionKey(readDevtools)] }),
  },
};

/** The demo user a persona names. */
export const userOf = (persona: Persona): DemoUser => demoUsers[persona];

/** Every demo user, in the picker's order. */
export const users: ReadonlyArray<DemoUser> = Persona.literals.map(userOf);
