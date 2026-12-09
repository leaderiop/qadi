/**
 * The subjects the dock asks about: declared roles, no role, typed subjects, and the host's directory under the who-can grant.
 *
 * One closed union, shared by the matrix, who-can and the sandbox's subject choice (ADR-QD-248, BEH-QD-1020). The dock
 * evaluates only an `AuthSubject` it holds: a record carries no grants (ADR-QD-234), so a recorded `subjectId` is never a
 * candidate by itself, because the model would have to invent that subject's roles and an answer would name a subject it did
 * not ask about. A directory entry whose id the log holds is marked `seenInLog`, as a link of identity and never as evidence.
 */
import * as Data from "effect/Data";
import type * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { fromRoles, makeSubject } from "@qadi/core";
import type { AuthSubject, Role } from "@qadi/core";
import type { Catalogue } from "./Catalogue.ts";

/** A subject the dock asks about, by where it came from. */
export type CandidateSubject = Data.TaggedEnum<{
  /** Any subject holding exactly this declared role and the permissions it flattens to. */
  Role: { readonly role: Role };
  /** A subject with no role. */
  NoRole: {};
  /** A subject the viewer wrote in the Simulator's subject form. */
  Typed: { readonly subject: AuthSubject };
  /** A real subject the host supplied, which exists only under the who-can grant. */
  Directory: { readonly subject: AuthSubject; readonly seenInLog: boolean };
}>;

export const CandidateSubject = Data.taggedEnum<CandidateSubject>();

/** The candidates, and how many subjects the bound or a repeated id left out: counted and stated, never dropped silently. */
export interface CandidateSet {
  readonly candidates: ReadonlyArray<CandidateSubject>;
  readonly omitted: number;
}

/**
 * The host's subject directory: a bounded read of real subjects, asked only under the who-can grant (BEH-QD-1021).
 *
 * Host code, trusted as the other mount options are, and still bounded by the dock: `list` is called with
 * `CANDIDATE_BOUND + 1` so the dock can say there were more.
 */
export interface SubjectDirectory {
  readonly list: (limit: number) => Effect.Effect<ReadonlyArray<AuthSubject>, unknown>;
}

/** What the dock knows of the directory: not read, being read, read, failed, or never given by the host. */
export type DirectoryState = Data.TaggedEnum<{
  NotLoaded: {};
  Loading: {};
  Loaded: { readonly subjects: ReadonlyArray<AuthSubject>; readonly omitted: number };
  DirectoryFailed: { readonly cause: unknown };
  NoDirectory: {};
}>;

export const DirectoryState = Data.taggedEnum<DirectoryState>();

/**
 * The most candidates the dock evaluates for one question.
 *
 * 200 holds every declared role, the no-role subject and a typed page and a directory page, and the diff's chunk of 50
 * divides it, so a run is whole chunks. Subjects past it are counted in `omitted`, never evaluated.
 */
export const CANDIDATE_BOUND = 200;

/**
 * The subject a candidate stands for, the one `evaluate` is asked about.
 *
 * A `Role` candidate holds exactly that role (with the roles it inherits) and its flattened permissions, and `NoRole`
 * holds none. The ids `role:{name}` and `no-role` are synthesised; the dock shows the candidate's phrase, never the id.
 */
export const subjectOf: (candidate: CandidateSubject) => AuthSubject = Match.type<CandidateSubject>().pipe(
  Match.tagsExhaustive({
    Role: ({ role }) => fromRoles({ id: `role:${role.name}`, roles: [role] }),
    NoRole: () => makeSubject({ id: "no-role" }),
    Typed: ({ subject }) => subject,
    Directory: ({ subject }) => subject,
  }),
);

/** What the candidates are made of. */
export interface CandidateParts {
  readonly catalogue?: Catalogue | undefined;
  readonly typed?: ReadonlyArray<AuthSubject> | undefined;
  readonly directory?: DirectoryState | undefined;
  /** Whether the log holds this subject id: it marks a directory entry and makes no candidate. */
  readonly seen?: ((subjectId: string) => boolean) | undefined;
}

/**
 * The candidates for a question: the declared roles in catalogue order, then no role, then the typed subjects as given,
 * then the directory's subjects in list order.
 */
export const candidatesOf = (parts: CandidateParts): CandidateSet => {
  const roles = parts.catalogue?.roles ?? [];
  const directory = parts.directory?._tag === "Loaded" ? parts.directory.subjects : [];
  const seen = parts.seen ?? (() => false);
  return {
    candidates: [
      ...roles.map((role) => CandidateSubject.Role({ role })),
      ...(roles.length === 0 ? [] : [CandidateSubject.NoRole()]),
      ...(parts.typed ?? []).map((subject) => CandidateSubject.Typed({ subject })),
      ...directory.map((subject) => CandidateSubject.Directory({ subject, seenInLog: seen(subject.id) })),
    ],
    omitted: 0,
  };
};
