/**
 * Every host kind mounts through `mountDevtools`, and each wrapper only forwards (BEH-QD-955, BEH-QD-956,
 * INV-QD-479, DVISL-08).
 *
 * A plain `mountDevtools`, a `<QadiDevtools>` and an element carrying `devtoolsMount` each leave their
 * container with exactly one island host with an open root, and `mountDevtools` called on each one's mount
 * point throws the island's already-mounted error: the wrapper went through the same mount record, so a
 * wrapper that built its own host would not be refused. The static cases read each wrapper's imports from
 * its syntax tree, so a wrapper that reached for anything else fails here before it can diverge.
 */
import { assert, describe, it } from "@effect/vitest";
import { cleanup, render } from "@testing-library/react";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeAll } from "vitest";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import { mountPage } from "../effect-ui/support.ts";

const plain: Array<{ readonly container: HTMLElement; readonly unmount: () => void }> = [];

// Released after the test, whether or not its body reached the end (`unmount` is idempotent).
afterEach(() => {
  cleanup();
  for (const { container, unmount } of plain.splice(0)) {
    unmount();
    container.remove();
  }
});

const hostsOf = (container: Element): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll("div")).filter((element) => element.shadowRoot !== null);

/** Asserts the one-host shape and that a second `mountDevtools` on `point` is refused. */
const assertMountedThroughTheIsland = (container: Element, point: Element): void => {
  const hosts = hostsOf(container);
  assert.strictEqual(hosts.length, 1);
  assert.strictEqual(hosts[0]?.shadowRoot?.mode, "open");
  assert.throws(() => mountDevtools(point, {}), /already holds a mounted dock/);
};

describe("every host kind mounts through mountDevtools (DVISL-08)", () => {
  it("a plain mountDevtools leaves one host with an open root, and the element refuses a second mount", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const handle = mountDevtools(container, {});
    plain.push({ container, unmount: handle.unmount });

    assertMountedThroughTheIsland(container, container);
  });

  it("a <QadiDevtools> leaves one host with an open root, and its mount point refuses a second mount", () => {
    const { container } = render(<QadiDevtools />);
    const point = container.firstElementChild;
    if (point === null) throw new Error("no mount point");

    assertMountedThroughTheIsland(container, point);
  });

  it.effect("an element carrying devtoolsMount leaves one host with an open root, and refuses a second mount", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({}));
      const point = hostsOf(page.container)[0]?.parentElement;
      if (point === null || point === undefined) return yield* Effect.die(new Error("no mount point"));

      assertMountedThroughTheIsland(page.container, point);
    }),
  );
});

/** One place a wrapper reaches another module, as `scripts/lib/signature-leaf-scan.mjs` reads it from the syntax tree. */
interface Reach {
  readonly form: string;
  readonly specifier: string | null;
  readonly typeOnly: boolean | null;
}

const SCAN = resolve(import.meta.dirname, "../../../../scripts/lib/signature-leaf-scan.mjs");
const WRAPPERS = ["../../src/react/QadiDevtools.tsx", "../../src/effect-ui/DevtoolsMount.ts"] as const;

/**
 * The reaches of each wrapper, in `WRAPPERS` order, read by the scan the house-style rules use.
 *
 * TypeScript 7 has no in-process parse a test can call, so the scan runs as the child process the rules run
 * it as, over a scratch copy of each wrapper.
 */
const reachesOfWrappers = (): ReadonlyArray<ReadonlyArray<Reach>> => {
  const scratch = mkdtempSync(join(tmpdir(), "host-kinds-"));
  try {
    const names = WRAPPERS.map((wrapper, i) => `w${i}${wrapper.endsWith(".tsx") ? ".tsx" : ".ts"}`);
    WRAPPERS.forEach((wrapper, i) =>
      writeFileSync(join(scratch, names[i] ?? ""), readFileSync(resolve(import.meta.dirname, wrapper), "utf8")),
    );
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const out = execFileSync(process.execPath, [SCAN, scratch, ...names], { encoding: "utf8", timeout: 120_000 });
    return Schema.decodeUnknownSync(
      Schema.Array(
        Schema.Array(
          Schema.Struct({
            form: Schema.String,
            specifier: Schema.NullOr(Schema.String),
            typeOnly: Schema.NullOr(Schema.Boolean),
          }),
        ),
      ),
    )(JSON.parse(out));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};

/** What a wrapper reaches that its row does not allow: anything but an import of its framework, the one mount or option types. */
const strays = (reaches: ReadonlyArray<Reach>, framework: ReadonlySet<string>): ReadonlyArray<string> =>
  reaches.flatMap(({ form, specifier, typeOnly }) => {
    if (form !== "import" || specifier === null) return [`${form} ${String(specifier)}`];
    if (framework.has(specifier) || specifier === "../MountDevtools.ts") return [];
    if (specifier === "../Options.ts" && typeOnly === true) return [];
    return [specifier];
  });

describe("each wrapper imports only its framework, the one mount and the option types", () => {
  // Read when the file runs, not while it is collected: a missing scan or a slow child fails these cases, not the file.
  let reaches: ReadonlyArray<ReadonlyArray<Reach>> = [];
  beforeAll(() => {
    reaches = reachesOfWrappers();
  });

  it("src/react/QadiDevtools.tsx reaches `react`, `@qadi/react`, ../MountDevtools.ts, ./ReactSandboxSeam.ts and types of ../Options.ts", () => {
    const own = reaches[0] ?? [];

    assert.deepStrictEqual(strays(own, new Set(["react", "@qadi/react", "./ReactSandboxSeam.ts"])), []);
    assert.isTrue(own.some(({ specifier }) => specifier === "../MountDevtools.ts"));
  });

  it("src/effect-ui/DevtoolsMount.ts reaches `effect/ui`, the effect modules its body is written in, `@qadi/core`, ../MountDevtools.ts, ./TimeTravelService.ts, ./EffectUiSandboxSeam.ts and types of ../Options.ts", () => {
    const own = reaches[1] ?? [];
    const framework = new Set([
      "effect/ui",
      "effect/Effect",
      "effect/Option",
      "effect/Predicate",
      "effect/Schema",
      "effect/Stream",
      "@qadi/core",
      "./TimeTravelService.ts",
      "./EffectUiSandboxSeam.ts",
    ]);

    assert.deepStrictEqual(strays(own, framework), []);
    assert.isTrue(own.some(({ specifier }) => specifier === "../MountDevtools.ts"));
  });

  it("the reading sees a stray reach, so an empty answer is not the scan failing", () => {
    const planted: ReadonlyArray<Reach> = [
      { form: "import", specifier: "../dock/Renderer.tsx", typeOnly: false },
      { form: "import", specifier: "../Options.ts", typeOnly: false },
      { form: "import-call", specifier: "react", typeOnly: null },
    ];

    assert.deepStrictEqual(strays(planted, new Set(["react"])), ["../dock/Renderer.tsx", "../Options.ts", "import-call react"]);
  });
});
