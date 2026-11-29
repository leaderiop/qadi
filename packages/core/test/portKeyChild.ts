// Keys the one host value its argument names and writes one JSON line. `PortKeyAbort.test.ts` runs it in
// its own process because on an unbudgeted walk these values abort the process; it loads under Node's type stripping.
import * as Result from "effect/Result";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import { makeSubject } from "../src/AuthSubject.ts";
import { customPredicatePort } from "../src/CustomPredicate.ts";
import { hasRole } from "../src/Policy.ts";
import { canonicalKey } from "../src/PortKey.ts";
import { questionKey, questionOf } from "../src/Question.ts";
import type { Resource } from "../src/Resource.ts";
import {
  arrayClaimChain,
  claimedLength,
  coercingLength,
  lengthTrap,
  lyingMap,
  lyingSet,
} from "./hostileKeys.ts";

const HUGE = 2 ** 32 - 1;
// The largest bigint an engine holds: 2^30 bits, 128 MB, which writes as about 323 million digits. Built when a row
// asks, because the other rows run on a 64 MB heap that cannot hold it.
const hugeBigint = () => 1n << 1073741823n;
const policy = hasRole("admin");

const subjectOf = (attributes: Record<string, unknown>) =>
  makeSubject({ id: "alice", roles: [], permissions: [], attributes });

const custom = (attributes: Record<string, unknown>, resource: Resource | undefined, params: unknown) =>
  customPredicatePort.key(["p", subjectOf(attributes), resource, params]);

// The tuple `customPredicatePort.key` keys, written out so the expected text comes from `canonicalKey` itself.
const tupleText = (params: unknown) => {
  const subject = subjectOf({});
  return canonicalKey([
    subject.id,
    "p",
    params,
    undefined,
    { roles: subject.roles, permissions: subject.permissions, attributes: subject.attributes },
  ]);
};

const asked = (attributes: Record<string, unknown>) => questionKey(questionOf(subjectOf(attributes), policy));

const textOf = (key: Result.Result<string, unknown>): string | undefined =>
  Result.isSuccess(key) ? key.success : undefined;

const emit = (line: object) => process.stdout.write(`${JSON.stringify(line)}\n`);

const report = (key: Result.Result<string, { readonly _tag: string }>, expected?: Result.Result<string, unknown>) => {
  const refusal = Result.isFailure(key) ? key.failure : undefined;
  emit({
    outcome: refusal === undefined ? "keyed" : refusal._tag,
    limit: refusal === undefined ? undefined : Reflect.get(refusal, "limit"),
    path: refusal === undefined ? undefined : Reflect.get(refusal, "path"),
    text: textOf(key),
    expected: expected === undefined ? undefined : textOf(expected),
  });
};

const derived = () => {
  const untyped = JSON.parse('["alice", null]');
  untyped[1] = claimedLength(HUGE);
  return attributeResolverPort.key(untyped);
};

const CASES: Record<string, () => void> = {
  plain: () => report(custom({}, undefined, { x: 1 })),
  "subject-claimed-length": () => report(custom({ list: claimedLength(HUGE) }, undefined, undefined)),
  "resource-claimed-length": () => report(custom({}, { id: "doc-1", list: claimedLength(HUGE) }, undefined)),
  "params-claimed-length": () => report(custom({}, undefined, claimedLength(HUGE))),
  "derived-claimed-length": () => report(derived()),
  "port-length-trap": () => report(custom({}, undefined, lengthTrap(0, 1, HUGE)), tupleText([])),
  "question-length-trap": () => report(asked({ list: lengthTrap(1, 2, HUGE) }), asked({ list: [undefined] })),
  "port-length-valueof": () =>
    report(custom({}, undefined, coercingLength([], (n) => (n === 1 ? 0 : HUGE)).array), tupleText([])),
  "port-endless-set": () => report(custom({}, undefined, lyingSet(0, Infinity).set)),
  "port-endless-map": () => report(custom({}, undefined, lyingMap(0, Infinity).map)),
  "question-endless-set": () => report(asked({ members: lyingSet(0, Infinity).set })),
  "port-array-claim-chain": () => report(custom({}, undefined, arrayClaimChain(1_000, 30_000))),
  "port-huge-bigint": () => report(custom({ n: hugeBigint() }, undefined, undefined)),
  "question-huge-bigint": () => report(asked({ n: hugeBigint() })),
  "canonical-infinite-length": () => report(canonicalKey(claimedLength(Infinity))),
  "canonical-length-2-33": () => report(canonicalKey(claimedLength(2 ** 33))),
};

const name = process.argv[2] ?? "";
const run = Object.hasOwn(CASES, name) ? CASES[name] : undefined;
if (run === undefined) emit({ outcome: "unknown-case" });
else run();
