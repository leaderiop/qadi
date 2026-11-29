/**
 * What a scoped read and its fixture judgement do with each kind of name a
 * leaf can hold, one literal row per case.
 *
 * The scoped leaves are the two acted leaves, the relationship leaf and the
 * signature leaf. Each is asked at the scopes its port admits (`Resource` and
 * `Any` for the acted and signature leaves, none for the relationship leaf),
 * at the four sites of `fixtureJudgement.ts`, and under eight names: three
 * strings and five values a typed caller cannot write. A row goes through the
 * read (the `evaluate` interpreter, over fixture ports with no data), through
 * the judgement (`actedOutcomeFromEvents`, `signatureOutcomeFromSignatures`),
 * or through `evaluate` itself, once per scoped port.
 *
 * A string name is compared as the code units the leaf holds, so the empty
 * string is a name and a string with combining characters is not normalised.
 * A leaf asked about one resource at a site with no usable id fails with
 * `MissingResourceId`: its `relation` is the name when the name is a string,
 * and it carries no `relation` at all when the name is not one, as a typed
 * failure and never a throw or a defect. Every row with a usable id, and every
 * `Any`-scoped row, answers what the port answers.
 *
 * An untyped leaf is built the way an untyped caller hands one over: a valid
 * leaf parsed from JSON, the name assigned, and `leafOf` (no `as`). A row's
 * expectation is written out; a throw or a defect is an outcome no row
 * expects, so it fails the row.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import type * as Result from "effect/Result";
import { currentSubjectLayer } from "../src/CurrentSubject.ts";
import { actedOutcomeFromEvents } from "../src/DecisionHistory.ts";
import { MissingResourceId } from "../src/Errors.ts";
import { evaluate } from "../src/Evaluate.ts";
import { EvaluationIdLive } from "../src/EvaluationId.ts";
import type { EvaluationServices } from "../src/EvaluationServices.ts";
import type { Policy } from "../src/Policy.ts";
import { askActed, askRelationship, askSignature } from "../src/PortAccess.ts";
import type { ReadSite } from "../src/PortDescription.ts";
import { fixturePortsLayer } from "../src/Ports.ts";
import type { PortServices } from "../src/Ports.ts";
import type { Resource } from "../src/Resource.ts";
import { signatureOutcomeFromSignatures } from "../src/SignatureHistory.ts";
import { alice, SITES, untypedWith } from "./fixtureJudgement.ts";
import { leafOf } from "./helpers.ts";

/** The names a leaf is asked under: three strings, then five values that are not one. */
const NAMES = {
  approved: "approved",
  empty: "",
  combining: "résumé",
  five: 5,
  symbol: Symbol("approved"),
  undefined: undefined,
  null: null,
  object: {},
} as const;

/** How a row's case reads in its title. */
const NAME_WORDS: { readonly [N in keyof typeof NAMES]: string } = {
  approved: 'named "approved"',
  empty: "named the empty string",
  combining: "named a string with combining characters",
  five: "named 5",
  symbol: "named a symbol",
  undefined: "named undefined",
  null: "named null",
  object: "named an object",
};

const SITE_WORDS: { readonly [S in keyof typeof SITES]: string } = {
  withoutResource: "at a site with no resource",
  withoutId: "on a resource with no id",
  withNonStringId: "on a resource whose id is not a string",
  withId: "on a resource with a usable id",
};

type ScopedTag = "HasActed" | "HasNotActed" | "HasRelationship" | "HasSignature";
type JudgedTag = "HasActed" | "HasSignature";
type Scope = "Resource" | "Any" | "none";

/** The member of each scoped leaf that holds its name. */
const MEMBER: { readonly [T in ScopedTag]: string } = {
  HasActed: "event",
  HasNotActed: "event",
  HasRelationship: "relation",
  HasSignature: "meaning",
};

/** What a row expects: an answer, a `MissingResourceId` with or without a relation, or another error's tag. */
type Expected =
  | { readonly _tag: "Answered"; readonly answer: unknown }
  | { readonly _tag: "MissingResourceId"; readonly relation: string }
  | { readonly _tag: "MissingResourceId"; readonly hasRelation: false }
  | { readonly _tag: "DecisionHistoryUnavailable" };

interface Case {
  readonly scope: Scope;
  readonly site: keyof typeof SITES;
  readonly name: keyof typeof NAMES;
  readonly expect: Expected;
}

/** Every error a row's route can fail with is a tagged one. */
interface Refusal {
  readonly _tag: string;
}

type Row =
  | (Case & { readonly route: "read"; readonly tag: ScopedTag })
  | (Case & { readonly route: "judgement"; readonly tag: JudgedTag })
  | (Case & { readonly route: "evaluate"; readonly tag: ScopedTag });

const ROWS: ReadonlyArray<Row> = [
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Resource", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutResource", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withoutId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasActed", scope: "Any", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Resource", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutResource", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withoutId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withNonStringId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasNotActed", scope: "Any", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotActed" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "five", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "symbol", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "null", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasRelationship", scope: "none", site: "withId", name: "object", expect: { _tag: "Answered", answer: "Unrelated" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "approved", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "empty", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "combining", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "five", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "symbol", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "null", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Resource", site: "withId", name: "object", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "approved", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "empty", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "combining", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "five", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "symbol", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "undefined", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "null", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "object", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "approved", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "empty", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "combining", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "five", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "symbol", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "undefined", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "null", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withoutId", name: "object", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "approved", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "empty", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "combining", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "five", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "symbol", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "undefined", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "null", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "object", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "approved", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "empty", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "combining", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "five", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "symbol", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "null", expect: { _tag: "Answered", answer: [] } },
  { route: "read", tag: "HasSignature", scope: "Any", site: "withId", name: "object", expect: { _tag: "Answered", answer: [] } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Resource", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "approved", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "empty", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "combining", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "five", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "undefined", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "null", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutResource", name: "object", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "approved", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "empty", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "combining", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "five", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "undefined", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "null", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withoutId", name: "object", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "approved", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "empty", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "combining", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "five", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "undefined", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "null", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withNonStringId", name: "object", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "symbol", expect: { _tag: "DecisionHistoryUnavailable" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasActed", scope: "Any", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NotPerformed" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withoutId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "approved", expect: { _tag: "MissingResourceId", relation: "approved" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "empty", expect: { _tag: "MissingResourceId", relation: "" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "combining", expect: { _tag: "MissingResourceId", relation: "re\u0301sume\u0301" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "symbol", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "undefined", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "null", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withNonStringId", name: "object", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "symbol", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Resource", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "approved", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "empty", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "combining", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "five", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "symbol", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "undefined", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "null", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutResource", name: "object", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "approved", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "empty", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "combining", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "five", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "symbol", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "undefined", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "null", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withoutId", name: "object", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "approved", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "empty", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "combining", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "five", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "symbol", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "undefined", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "null", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withNonStringId", name: "object", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "approved", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "empty", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "combining", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "five", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "symbol", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "undefined", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "null", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "judgement", tag: "HasSignature", scope: "Any", site: "withId", name: "object", expect: { _tag: "Answered", answer: "NoneOnFile" } },
  { route: "evaluate", tag: "HasActed", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "evaluate", tag: "HasRelationship", scope: "none", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
  { route: "evaluate", tag: "HasSignature", scope: "Resource", site: "withoutResource", name: "five", expect: { _tag: "MissingResourceId", hasRelation: false } },
];

/** The leaf a row asks: a valid one of its tag and scope, parsed from JSON, with the row's name assigned. */
const leafFor = (row: Row): Policy =>
  untypedWith(
    JSON.stringify(
      row.scope === "none"
        ? { _tag: row.tag, [MEMBER[row.tag]]: "" }
        : { _tag: row.tag, [MEMBER[row.tag]]: "", scope: row.scope },
    ),
    MEMBER[row.tag],
    NAMES[row.name],
  );

const READS: {
  readonly [T in ScopedTag]: (
    leaf: Policy,
    resource: Resource | undefined,
  ) => Effect.Effect<unknown, Refusal, PortServices>;
} = {
  HasActed: (leaf, resource) => askActed("evaluate", alice, leafOf("HasActed", leaf), resource),
  HasNotActed: (leaf, resource) =>
    askActed("evaluate", alice, leafOf("HasNotActed", leaf), resource),
  HasRelationship: (leaf, resource) =>
    askRelationship(alice, leafOf("HasRelationship", leaf), resource),
  HasSignature: (leaf, resource) => askSignature(alice, leafOf("HasSignature", leaf), resource),
};

const JUDGEMENTS: {
  readonly [T in JudgedTag]: (leaf: Policy, site: ReadSite) => Result.Result<unknown, Refusal>;
} = {
  HasActed: (leaf, site) => actedOutcomeFromEvents([], leafOf("HasActed", leaf), site),
  HasSignature: (leaf, site) =>
    signatureOutcomeFromSignatures([], leafOf("HasSignature", leaf), site),
};

/** A row's route run as one Effect, so a throw or a defect is an exit to read rather than an escape. */
const run: (row: Row) => Effect.Effect<unknown, Refusal, EvaluationServices> = Match.type<Row>().pipe(
  Match.discriminatorsExhaustive("route")({
    read: (row) => READS[row.tag](leafFor(row), SITES[row.site].resource),
    judgement: (row) =>
      Effect.flatMap(
        Effect.sync(() => JUDGEMENTS[row.tag](leafFor(row), SITES[row.site])),
        Effect.fromResult,
      ),
    evaluate: (row) => {
      const resource = SITES[row.site].resource;
      return Effect.map(
        evaluate(leafFor(row), resource === undefined ? {} : { resource }),
        (decision) => decision._tag,
      );
    },
  }),
);

/** An exit in a row's terms: a defect is `Died`, which no row expects. */
const outcomeOf = (exit: Exit.Exit<unknown, Refusal>) =>
  Exit.match(exit, {
    onSuccess: (answer) => ({ _tag: "Answered", answer }),
    onFailure: (cause) =>
      Option.match(Cause.findErrorOption(cause), {
        onNone: () => ({ _tag: "Died", cause: Cause.pretty(cause) }),
        onSome: (error) =>
          error instanceof MissingResourceId
            ? Object.hasOwn(error, "relation")
              ? { _tag: error._tag, relation: error.relation }
              : { _tag: error._tag, hasRelation: false }
            : { _tag: error._tag },
      }),
  });

const ENVIRONMENT = Layer.mergeAll(
  fixturePortsLayer({
    DecisionHistory: { answers: [] },
    RelationshipResolver: { answers: [] },
    SignatureHistory: { answers: [] },
  }),
  EvaluationIdLive,
  currentSubjectLayer(alice),
);

const lacksRelation = (expected: Expected): boolean =>
  expected._tag === "MissingResourceId" && "hasRelation" in expected;

const caseWords = (row: Row): string =>
  `the ${row.route} of a ${row.tag} leaf${row.scope === "none" ? "" : ` at ${row.scope} scope`} ${NAME_WORDS[row.name]}, ${SITE_WORDS[row.site]},`;

const outcomeWords = (expected: Expected): string =>
  expected._tag === "Answered"
    ? `answers ${JSON.stringify(expected.answer)}`
    : expected._tag === "MissingResourceId"
      ? "fails with a MissingResourceId naming it"
      : `fails with ${expected._tag}`;

const check = (row: Row) =>
  Effect.gen(function* () {
    const exit = yield* Effect.exit(Effect.suspend(() => run(row)));
    assert.deepStrictEqual(outcomeOf(exit), row.expect);
  }).pipe(Effect.provide(ENVIRONMENT));

describe("a scoped read and its judgement, under each kind of leaf name", () => {
  for (const row of ROWS.filter((row) => !lacksRelation(row.expect))) {
    it.effect(`${caseWords(row)} ${outcomeWords(row.expect)}`, () => check(row));
  }

  for (const row of ROWS.filter((row) => lacksRelation(row.expect))) {
    it.effect(
      `${caseWords(row)} fails typed with a MissingResourceId without a relation`,
      () => check(row),
    );
  }
});
