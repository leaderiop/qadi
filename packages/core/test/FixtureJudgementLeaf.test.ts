/**
 * What the two fixture judgements do with a leaf one of whose members cannot be read.
 *
 * An untyped caller can hand over a leaf whose `meaning`, `signerRole`, `event` or
 * `scope` getter throws. Each judgement reads the leaf first, once, each member
 * through its own guarded read, so the refusal names that member of the leaf, is a
 * typed port error with no member a request would have named, and never throws. The
 * site is read only once the leaf is, so the site's refusal is the site's alone.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { actedOutcomeFromEvents } from "../src/DecisionHistory.ts";
import type { ReadSite } from "../src/PortDescription.ts";
import { signatureOutcomeFromSignatures } from "../src/SignatureHistory.ts";
import { alice, causeText, HOSTILE_RECORDS, SITES } from "./fixtureJudgement.ts";
import { leafOf } from "./helpers.ts";

const SCOPES = ["Resource", "Any"] as const;
const SITE_NAMES = ["withId", "withoutId", "withNonStringId", "withoutResource"] as const;

/** A signature leaf of `scope` whose `field` getter throws `boom`. */
const signatureThrowing = (scope: "Resource" | "Any", field: string) =>
  leafOf(
    "HasSignature",
    HOSTILE_RECORDS.throwingGetter(
      JSON.stringify({ _tag: "HasSignature", meaning: "approved", scope }),
      field,
      "boom",
    ),
  );

/** An acted leaf of `scope` whose `field` getter throws `boom`. */
const actedThrowing = (scope: "Resource" | "Any", field: string) =>
  leafOf(
    "HasActed",
    HOSTILE_RECORDS.throwingGetter(JSON.stringify({ _tag: "HasActed", event: "approved", scope }), field, "boom"),
  );

/** A site whose subject's `id` getter throws `site boom`. */
const unreadableSite: ReadSite = {
  subject: HOSTILE_RECORDS.throwingGetter(JSON.stringify(alice), "id", "site boom"),
  resource: undefined,
};

const signatures = [{ subjectId: "alice", meaning: "approved", resourceId: "doc-1", signerId: "bob", signedAt: 0 }];
const events = [{ subjectId: "alice", event: "approved", resourceId: "doc-1" }];

describe("a fixture judgement over a leaf whose member getter throws", () => {
  it("fails the signature judgement typed, naming the member, at every scope and site", () => {
    for (const field of ["meaning", "signerRole", "scope"]) {
      for (const scope of SCOPES) {
        for (const site of SITE_NAMES) {
          const name = `${field} ${scope} ${site}`;
          const judged = signatureOutcomeFromSignatures(signatures, signatureThrowing(scope, field), SITES[site]);
          if (Result.isSuccess(judged)) return assert.fail(`${name}: answered`);
          if (judged.failure._tag !== "SignatureHistoryUnavailable") {
            return assert.fail(`${name}: ${judged.failure._tag}`);
          }
          assert.isFalse(Object.hasOwn(judged.failure, "subjectId"), name);
          assert.isFalse(Object.hasOwn(judged.failure, "resourceId"), name);
          assert.strictEqual(causeText(judged.failure), `leaf.${field}: reading it threw: boom`, name);
        }
      }
    }
  });

  it("fails the acted judgement typed, naming the scope, at every scope and site", () => {
    for (const scope of SCOPES) {
      for (const site of SITE_NAMES) {
        const name = `${scope} ${site}`;
        const judged = actedOutcomeFromEvents(events, actedThrowing(scope, "scope"), SITES[site]);
        if (Result.isSuccess(judged)) return assert.fail(`${name}: answered`);
        if (judged.failure._tag !== "DecisionHistoryUnavailable") {
          return assert.fail(`${name}: ${judged.failure._tag}`);
        }
        assert.isFalse(Object.hasOwn(judged.failure, "event"), name);
        assert.strictEqual(causeText(judged.failure), "leaf.scope: reading it threw: boom", name);
      }
    }
  });

  it("names the leaf and not the site when both cannot be read, since the site is read only after the leaf", () => {
    for (const field of ["meaning", "scope"]) {
      const judged = signatureOutcomeFromSignatures(signatures, signatureThrowing("Any", field), unreadableSite);
      if (Result.isSuccess(judged)) return assert.fail(`${field}: answered`);
      if (judged.failure._tag !== "SignatureHistoryUnavailable") {
        return assert.fail(`${field}: ${judged.failure._tag}`);
      }
      assert.strictEqual(causeText(judged.failure), `leaf.${field}: reading it threw: boom`, field);
    }
    for (const field of ["event", "scope"]) {
      const judged = actedOutcomeFromEvents(events, actedThrowing("Any", field), unreadableSite);
      if (Result.isSuccess(judged)) return assert.fail(`${field}: answered`);
      if (judged.failure._tag !== "DecisionHistoryUnavailable") {
        return assert.fail(`${field}: ${judged.failure._tag}`);
      }
      assert.isFalse(Object.hasOwn(judged.failure, "event"), field);
      assert.strictEqual(causeText(judged.failure), `leaf.${field}: reading it threw: boom`, field);
    }
  });

  it("names the site alone when only the site cannot be read, keeping the leaf's event", () => {
    const signed = signatureOutcomeFromSignatures(
      signatures,
      leafOf("HasSignature", JSON.parse(JSON.stringify({ _tag: "HasSignature", meaning: "approved", scope: "Any" }))),
      unreadableSite,
    );
    if (Result.isSuccess(signed)) return assert.fail("signature: answered");
    if (signed.failure._tag !== "SignatureHistoryUnavailable") return assert.fail(signed.failure._tag);
    assert.strictEqual(causeText(signed.failure), "site: reading it threw: site boom");
    const acted = actedOutcomeFromEvents(
      events,
      leafOf("HasActed", JSON.parse(JSON.stringify({ _tag: "HasActed", event: "approved", scope: "Any" }))),
      unreadableSite,
    );
    if (Result.isSuccess(acted)) return assert.fail("acted: answered");
    if (acted.failure._tag !== "DecisionHistoryUnavailable") return assert.fail(acted.failure._tag);
    assert.strictEqual(acted.failure.event, "approved");
    assert.strictEqual(causeText(acted.failure), "site: reading it threw: site boom");
  });
});
