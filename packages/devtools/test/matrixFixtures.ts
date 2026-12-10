/**
 * The helpers the matrix tests share.
 *
 * Read by `model/DockModel.matrix.test.ts`, `model/MatrixSession.test.ts` and the who-can tests: the wait on a matrix state, the catalogue and
 * policies the questions ask, and the written question that asks one action on one resource.
 */
import * as Effect from "effect/Effect";
import { gte, hasAttribute, hasPermission, permission, role } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { Catalogue } from "../src/model/Catalogue.ts";
import type { DockModel } from "../src/model/DockModel.ts";
import { EMPTY_DRAFT } from "../src/model/MatrixSession.ts";
import type { MatrixDraft, MatrixSnapshot } from "../src/model/MatrixSession.ts";
import type { WhoCanSnapshot } from "../src/model/WhoCanSession.ts";

export const editorRole = role({ name: "editor", permissions: [permission("docs", "edit"), permission("docs", "read")] });
export const readerRole = role({ name: "reader", permissions: [permission("docs", "read")] });
export const mayEdit: Policy = hasPermission(permission("docs", "edit"));
export const needsClearance: Policy = hasAttribute("clearance", gte(1));

/** A catalogue naming `mayEdit` and the two roles: its first policy is the one a matrix asks by default. */
export const editCatalogue: Catalogue = { policies: { docsEdit: mayEdit }, roles: [editorRole, readerRole] };

/** The draft that asks `edit` on `doc-1`, and nothing else. */
export const askEdit: MatrixDraft = { ...EMPTY_DRAFT, actions: ["edit"], resources: [{ id: "doc-1" }] };

/** Resumes once the matrix satisfies `done`: at once when it does, else on the notification that makes it so. */
export const untilMatrix = (model: DockModel, done: (snapshot: MatrixSnapshot) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(model.matrix.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = model.matrix.subscribe(() => {
      if (!done(model.matrix.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

/** Resumes once who can satisfies `done`: at once when it does, else on the notification that makes it so. */
export const untilWhoCan = (model: DockModel, done: (snapshot: WhoCanSnapshot) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(model.whoCan.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = model.whoCan.subscribe(() => {
      if (!done(model.whoCan.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });
