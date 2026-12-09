/**
 * What the catalogue declares and no decision of the window asked about (ADR-QD-247, BEH-QD-1016, INV-QD-496).
 *
 * Read from each reached leaf's kept requirement (`kind` and key) and never from its words, so the match
 * between a permission leaf and a declared permission is core's `permissionKey` on both sides.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasPermission, permission, permissionKey, role } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { NeverAsked, neverAsked } from "../../src/model/Coverage.ts";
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
const asking = (p: typeof read) =>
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
});
