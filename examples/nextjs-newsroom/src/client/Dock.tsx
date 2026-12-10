"use client";
/**
 * The dock, handed the catalogue its Sandbox tab needs (ADR-QD-248, DVEXR-03).
 *
 * A client component for one reason: the catalogue holds `Role` values and policies, which are not serialisable props, so a
 * Server Component cannot hand them across the boundary. Imported here, they are the client bundle's own. Roles are what
 * the Sandbox tab offers as `any subject holding role {name}`; the policies are the Policies tab's named list. Everything
 * else (the gates, the questions, the subject's key and the sandbox seam) is the enclosing `QadiProvider`'s, which
 * `QadiDevtools` reads itself.
 */
import { QadiDevtools } from "@qadi/devtools-ui/react";
import { catalogue } from "../domain/policies.ts";
import { allRoles } from "../domain/roles.ts";

const dockCatalogue = { policies: catalogue, roles: allRoles };

export const Dock = () => <QadiDevtools url="/api" catalogue={dockCatalogue} />;
