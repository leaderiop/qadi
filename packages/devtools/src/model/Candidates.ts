/**
 * The subjects the dock asks about: declared roles, no role, typed subjects, and the host's directory under the who-can grant.
 *
 * One closed union, shared by the matrix, who-can and the sandbox's subject choice (ADR-QD-248, BEH-QD-1020). The dock
 * evaluates only an `AuthSubject` it holds: a record carries no grants (ADR-QD-234), so a recorded `subjectId` is never a
 * candidate by itself, because the model would have to invent that subject's roles and an answer would name a subject it did
 * not ask about. A directory entry whose id the log holds is marked `seenInLog`, as a link of identity and never as evidence.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import { fromRoles, makeSubject } from "@qadi/core";
import type { AuthSubject, Role } from "@qadi/core";
import type { Catalogue } from "./Catalogue.ts";
import type { Grant } from "./Grants.ts";

/** A subject the dock asks about, by where it came from. */
export type CandidateSubject = Data.TaggedEnum<{
  /** Any subject holding exactly this declared role and the permissions it flattens to. */
  Role: { readonly role: Role };
  /** A subject with no role. */
  NoRole: {};
  /**
   * A subject the viewer wrote in the Simulator's subject form.
   *
   * `ordinal` is set by `candidatesOf` on a typed subject that shares its id with an earlier one: the position among
   * the typed subjects of that id (1 for the second, 2 for the third), so two typed subjects that differ in roles,
   * permissions or attributes are two keys. The first of an id has none, so a key is the same as it was before there was a
   * second (WR-B-04).
   */
  Typed: { readonly subject: AuthSubject; readonly ordinal?: number | undefined };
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

/**
 * The key a candidate is switched off, looked up and keyed by: its tag and its subject's id, and for a typed subject that
 * repeats an earlier one's id the ordinal `candidatesOf` gave it, so a typed and a directory subject sharing an id are two
 * keys and so are two typed subjects sharing one (WR-B-04).
 */
export const candidateKeyOf = (candidate: CandidateSubject): string =>
  candidate._tag === "Typed" && candidate.ordinal !== undefined
    ? `Typed:${subjectOf(candidate).id}#${String(candidate.ordinal)}`
    : `${candidate._tag}:${subjectOf(candidate).id}`;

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
 * then the directory's subjects in list order, at most {@link CANDIDATE_BOUND} of them.
 *
 * No role is a candidate when the catalogue declares a role, and a set with no role, typed or directory subject is
 * empty. A directory id the list repeats keeps its first entry, a typed subject equal to an earlier one (`Equal.equals` on the
 * whole subject) is that candidate once, and a typed and a directory subject with one id are two candidates, never merged. Every input entry is a candidate or counted in `omitted`: what the bound cuts, each repeated
 * directory id, each repeated typed subject, and what the directory read itself left out.
 */
export const candidatesOf = (parts: CandidateParts): CandidateSet => {
  const roles = parts.catalogue?.roles ?? [];
  const seen = parts.seen ?? (() => false);
  const loaded = parts.directory?._tag === "Loaded" ? parts.directory : undefined;

  // The first entry of an id wins, and a `Map` keeps insertion order.
  const first = new Map<string, AuthSubject>();
  for (const subject of loaded?.subjects ?? []) if (!first.has(subject.id)) first.set(subject.id, subject);
  const repeated = (loaded?.subjects.length ?? 0) - first.size;

  // A typed subject equal to an earlier one (the same id, roles, permissions and attributes) is the same candidate, counted in `omitted`;
  // one that shares an id and differs is another, told apart by its ordinal among that id's typed subjects.
  const typed: Array<CandidateSubject> = [];
  const perId = new Map<string, Array<AuthSubject>>();
  for (const subject of parts.typed ?? []) {
    const same = perId.get(subject.id) ?? [];
    if (same.some((held) => Equal.equals(held, subject))) continue;
    typed.push(CandidateSubject.Typed(same.length === 0 ? { subject } : { subject, ordinal: same.length }));
    perId.set(subject.id, [...same, subject]);
  }
  const duplicated = (parts.typed?.length ?? 0) - typed.length;

  const everyone: ReadonlyArray<CandidateSubject> = [
    ...roles.map((role) => CandidateSubject.Role({ role })),
    ...(roles.length === 0 ? [] : [CandidateSubject.NoRole()]),
    ...typed,
    ...[...first.values()].map((subject) => CandidateSubject.Directory({ subject, seenInLog: seen(subject.id) })),
  ];
  const candidates = everyone.slice(0, CANDIDATE_BOUND);
  return { candidates, omitted: everyone.length - candidates.length + repeated + duplicated + (loaded?.omitted ?? 0) };
};

/**
 * Reads the host's directory once, under the who-can grant, and answers what the dock holds of it (BEH-QD-1021).
 *
 * Package-private. `list` is never called without a `Granted` who-can grant and a directory the host gave: a missing
 * grant answers `NotLoaded` and a missing directory `NoDirectory`. It is called once with `CANDIDATE_BOUND + 1`, the
 * dock keeps the bound and counts the rest in `omitted` (a host that ignores the limit is counted the same), and the
 * list is held by the caller's session only. A failure, a defect or a throw of `list` is `DirectoryFailed { cause }`,
 * never an empty list. It never fails, and an interruption is not an answer and passes through.
 */
export const readDirectory = Effect.fn("qadi.devtools.readDirectory")(function* (
  directory: SubjectDirectory | undefined,
  grant: Grant,
): Effect.fn.Return<DirectoryState> {
  if (grant._tag === "NotGranted") return DirectoryState.NotLoaded();
  if (directory === undefined) return DirectoryState.NoDirectory();
  return yield* Effect.suspend(() => directory.list(CANDIDATE_BOUND + 1)).pipe(
    Effect.map((subjects) =>
      DirectoryState.Loaded({
        subjects: subjects.slice(0, CANDIDATE_BOUND),
        omitted: Math.max(0, subjects.length - CANDIDATE_BOUND),
      }),
    ),
    Effect.catch((cause) => Effect.succeed(DirectoryState.DirectoryFailed({ cause }))),
    Effect.catchDefect((cause) => Effect.succeed(DirectoryState.DirectoryFailed({ cause }))),
  );
});
