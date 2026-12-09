/**
 * What the catalogue declares and no decision of the window asked about (ADR-QD-247, BEH-QD-1016, INV-QD-496).
 *
 * Read from each reached leaf's kept requirement (`kind` and key) and never from its words, so the match
 * between a permission leaf and a declared permission is core's `permissionKey` on both sides.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, hasPermission, hasRole, permission, permissionKey, role } from "@qadi/core";
import type { Permission, StoredRecord } from "@qadi/core";
import { Coverage, NeverAsked, neverAsked } from "../../src/model/Coverage.ts";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { recordedAt } from "../coverageFixtures.ts";
import { settleTurns } from "../helpers.ts";

const read = permission("doc", "read");
const write = permission("doc", "write");
const logRead = permission("log", "read");

const editor = role({ name: "editor", permissions: [read, write] });
const auditor = role({ name: "auditor", permissions: [logRead] });

/** The recorded coverage of a model fed these records through its source. */
const coverageOf = (records: ReadonlyArray<StoredRecord>) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    model.configure({ source: sourceFromRecords(records) });
    yield* settleTurns;
    return model.coverage.getSnapshot();
  });

/** A decision that reached `hasPermission(p)`, the subject holding it. */
const asking = (p: Permission) =>
  recordedAt(hasPermission(p), { subject: { id: "dave", permissions: [permissionKey(p)] }, action: p.action });

describe("never asked this session", () => {
  it.effect("one decision asking doc:read lists the other permissions, sorted, and the role none of whose permissions was asked", () =>
    Effect.gen(function* () {
      const coverage = yield* coverageOf([yield* asking(read)]);

      assert.deepStrictEqual(
        neverAsked(coverage, [editor, auditor]),
        NeverAsked.Listed({ permissions: ["doc:write", "log:read"], roles: [{ name: "auditor", permissions: 1 }] }),
      );
    }),
  );

  it.effect("a reached leaf is matched by its requirement key, which is core's permissionKey of the permission", () =>
    Effect.gen(function* () {
      const coverage = yield* coverageOf([yield* asking(read)]);
      if (coverage._tag !== "Counted") throw new Error("expected Counted");
      const requirement = coverage.revisions[0]?.nodes.get("$")?.requirement;

      assert.deepStrictEqual(requirement, { kind: "Permission", key: permissionKey(read) });
      const listed = neverAsked(coverage, [editor]);
      assert.isTrue(NeverAsked.$is("Listed")(listed));
      if (NeverAsked.$is("Listed")(listed)) assert.notInclude(listed.permissions, permissionKey(read));
    }),
  );

  it.effect("no declared role is NoDeclaredRoles, and a window with no decision is NoDecision", () =>
    Effect.gen(function* () {
      const counted = yield* coverageOf([yield* asking(read)]);

      assert.deepStrictEqual(neverAsked(counted, []), NeverAsked.NoDeclaredRoles());
      assert.deepStrictEqual(neverAsked(Coverage.NoDecision({ source: "Recorded", lost: DropTotal.Exact({ count: 0 }) }), [editor]), NeverAsked.NoDecision());
      assert.deepStrictEqual(neverAsked(Coverage.NoDecision({ source: "Recorded", lost: DropTotal.Exact({ count: 0 }) }), []), NeverAsked.NoDeclaredRoles());
    }),
  );

  it.effect("every declared permission asked leaves two empty lists", () =>
    Effect.gen(function* () {
      const both = yield* recordedAt(allOf([hasPermission(read), hasPermission(write)]), {
        subject: { id: "dave", permissions: [permissionKey(read), permissionKey(write)] },
        action: "read",
      });
      const coverage = yield* coverageOf([both]);

      assert.deepStrictEqual(neverAsked(coverage, [editor]), NeverAsked.Listed({ permissions: [], roles: [] }));
    }),
  );

  it.effect("a role a hasRole leaf named is not listed though none of its permissions was asked, and its permissions still are", () =>
    Effect.gen(function* () {
      const coverage = yield* coverageOf([
        yield* recordedAt(hasRole("auditor"), { subject: { id: "erin", roles: ["auditor"] }, action: "read" }),
      ]);

      assert.deepStrictEqual(
        neverAsked(coverage, [auditor]),
        NeverAsked.Listed({ permissions: ["log:read"], roles: [] }),
      );
    }),
  );

  it.effect("a role one of whose inherited permissions was asked is not listed, and a role with none asked counts its flattened permissions", () =>
    Effect.gen(function* () {
      const lead = role({ name: "lead", permissions: [logRead], inherits: [editor] });
      const coverage = yield* coverageOf([yield* asking(write)]);

      assert.deepStrictEqual(
        neverAsked(coverage, [lead, auditor, editor]),
        NeverAsked.Listed({ permissions: ["doc:read", "log:read"], roles: [{ name: "auditor", permissions: 1 }] }),
      );
    }),
  );

  it.effect("both lists are in code-unit order whatever the order of the catalogue", () =>
    Effect.gen(function* () {
      const zed = role({ name: "Zed", permissions: [permission("z", "go")] });
      const ann = role({ name: "ann", permissions: [permission("a", "go")] });
      const coverage = yield* coverageOf([yield* asking(read)]);

      assert.deepStrictEqual(
        neverAsked(coverage, [ann, zed]),
        NeverAsked.Listed({
          permissions: ["a:go", "z:go"],
          roles: [
            { name: "Zed", permissions: 1 },
            { name: "ann", permissions: 1 },
          ],
        }),
      );
    }),
  );
});
