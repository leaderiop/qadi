/**
 * Drift canary for `effect/ui`, which is `@stability unstable`.
 *
 * `@qadi/effect-ui` peers a tilde range of `effect` (`peerUi` in `pnpm-workspace.yaml`), because
 * a minor release may move this API (ADR-QD-001's amendment, ADR-QD-230). Each test here pins one
 * behaviour the binding relies on, so a failure after an `effect` move names the behaviour that
 * moved instead of surfacing as a diffuse failure across the package's own tests.
 */
import { assert, describe, it } from "@effect/vitest";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodePath from "@effect/platform-node/NodePath";
import effectPackage from "effect/package.json";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SemVer from "effect/SemVer";
import * as SemVerRange from "effect/SemVerRange";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Query } from "effect/ui";

describe("the effect/ui drift canary", () => {
  it.effect("the installed effect satisfies the peerUi range", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const here = yield* path.fromFileUrl(new URL(import.meta.url));
      const workspace = yield* fs.readFileString(path.resolve(here, "../../../../pnpm-workspace.yaml"));
      const range = /^\s*peerUi:\s*\n\s+effect:\s*['"]?([^'"\s]+)['"]?\s*$/m.exec(workspace)?.[1];
      assert.isString(range, "the peerUi catalog names an effect range");
      if (range === undefined) return;
      const installed = SemVer.parseUnsafe(effectPackage.version);
      assert.isTrue(
        SemVerRange.matches(SemVerRange.parseUnsafe(range), installed),
        `effect ${effectPackage.version} is outside the peerUi range ${range}`,
      );
      // The check itself is pinned: a tilde range admits a later patch and refuses a later minor.
      assert.isFalse(SemVerRange.matches(SemVerRange.parseUnsafe("~4.2.0"), "4.3.0"));
      assert.isTrue(SemVerRange.matches(SemVerRange.parseUnsafe("~4.2.0"), "4.2.9"));
    }).pipe(Effect.provide(Layer.merge(NodeFileSystem.layer, NodePath.layer))),
  );

  it.effect("a Query.Service fetches through Query.layer and passes its args", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* Probe.get({ id: "a" }), "answer-a");
    }).pipe(Effect.provide(Layer.merge(ProbeLayer, Query.layer()))),
  );
});

/** The options the binding's queries use: `staleTime`, `idleTimeToLive` and a function-form `refetchInterval`. */
class Probe extends Query.Service<Probe>()("smoke/Probe", {
  args: { id: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
  idleTimeToLive: "1 minute",
  refetchInterval: (result) => (AsyncResult.isSuccess(result) ? "5 minutes" : undefined),
}) {}

const ProbeLayer = Probe.toLayer(({ id }) => Effect.succeed(`answer-${id}`));
