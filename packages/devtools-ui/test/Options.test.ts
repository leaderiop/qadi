import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { DEFAULT_SHELL, MAX_UPSTREAMS, validateMountOptions } from "../src/Options.ts";
import type { DockPlacement, MountDevtoolsOptions, ThemeChoice } from "../src/Options.ts";

/** Hands `validateMountOptions` a value the types would refuse, as untyped host code can. */
const validateUntyped = (options: unknown): void => Reflect.apply(validateMountOptions, undefined, [options]);

describe("validateMountOptions (DVISL-02, ADR-QD-242)", () => {
  it("accepts the defaults, an empty record and every placement and theme", () => {
    const placements: ReadonlyArray<DockPlacement> = ["bottom", "right"];
    const themes: ReadonlyArray<ThemeChoice> = ["system", "light", "dark"];
    const accepted: ReadonlyArray<MountDevtoolsOptions> = [
      {},
      { shell: DEFAULT_SHELL },
      ...placements.map((placement) => ({ shell: { placement } })),
      ...themes.map((theme) => ({ shell: { theme } })),
      { shell: { styleNonce: "n0nce", toggleKey: { code: "KeyD", ctrl: true, meta: false } } },
    ];
    for (const options of accepted) expect(() => validateMountOptions(options)).not.toThrow();
  });

  it("freezes the defaults to the dock's pre-agreed placement, key and theme", () => {
    expect(DEFAULT_SHELL).toEqual({
      placement: "bottom",
      toggleKey: { code: "KeyQ", alt: true, shift: true },
      theme: "system",
    });
    expect(Object.isFrozen(DEFAULT_SHELL)).toBe(true);
    expect(Object.isFrozen(DEFAULT_SHELL.toggleKey)).toBe(true);
  });

  it("refuses an empty toggle code and one that is not a KeyboardEvent.code shape, naming the field", () => {
    for (const code of ["", "q", "key q", "1Q", "Key-Q", 81, undefined]) {
      expect(() => validateUntyped({ shell: { toggleKey: { code } } })).toThrow(/shell\.toggleKey\.code/);
    }
  });

  it("refuses a modifier that is not a boolean", () => {
    expect(() => validateUntyped({ shell: { toggleKey: { code: "KeyQ", alt: "yes" } } })).toThrow(
      /shell\.toggleKey\.alt/,
    );
  });

  it("refuses a non-string styleNonce, a placement or theme outside the unions, and a shell that is not a record", () => {
    expect(() => validateUntyped({ shell: { styleNonce: 7 } })).toThrow(/shell\.styleNonce/);
    expect(() => validateUntyped({ shell: { placement: "left" } })).toThrow(/shell\.placement/);
    expect(() => validateUntyped({ shell: { theme: "sepia" } })).toThrow(/shell\.theme/);
    expect(() => validateUntyped({ shell: "bottom" })).toThrow(/shell/);
    expect(() => validateUntyped({ shell: null })).toThrow(/shell/);
  });

  it("refuses an inherited placement name, which a plain property read would admit", () => {
    expect(() => validateUntyped({ shell: { placement: "toString" } })).toThrow(/shell\.placement/);
  });

  it("refuses a url that is not a non-empty string and headers that are not an Effect, each naming its field (ADR-QD-245, DVPRE-02)", () => {
    for (const url of [3, "", null, {}]) {
      expect(() => validateUntyped({ url })).toThrow(/mountDevtools: url must be a non-empty string/);
    }
    for (const headers of ["x", {}, () => ({}), null]) {
      expect(() => validateUntyped({ headers })).toThrow(/mountDevtools: headers must be an Effect/);
    }
  });

  it("refuses credentials that are not one of the three fetch modes, an inherited name included, and accepts each mode (ADR-QD-245, DVPRE-02)", () => {
    for (const credentials of ["x", "toString", 3, true, null, {}]) {
      expect(() => validateUntyped({ credentials })).toThrow(/mountDevtools: credentials must be "omit", "same-origin" or "include"/);
    }
    for (const credentials of ["omit", "same-origin", "include"] as const) {
      expect(() => validateMountOptions({ url: "/api", credentials })).not.toThrow();
    }
  });

  it("accepts a url, headers that are an Effect, and neither", () => {
    const headers = Effect.succeed({ authorization: "Bearer t" });
    for (const options of [{}, { url: "/api" }, { url: "https://x.test/api/", headers }, { headers }]) {
      expect(() => validateMountOptions(options)).not.toThrow();
    }
  });

  it("refuses an onLoad that is not a function and accepts one that is (ADR-QD-245, DVPRE-03)", () => {
    for (const onLoad of ["x", {}, 3, null]) {
      expect(() => validateUntyped({ onLoad })).toThrow(/mountDevtools: onLoad must be a function/);
    }
    expect(() => validateMountOptions({ onLoad: () => {} })).not.toThrow();
  });

  it("refuses a testExport that is no record with a catalog of a module and an export name, naming the field, and accepts one that is (ADR-QD-247, DVPOL-02)", () => {
    expect(() => validateUntyped({ testExport: "x" })).toThrow(/mountDevtools: testExport must be a record with a catalog/);
    expect(() => validateUntyped({ testExport: {} })).toThrow(/mountDevtools: testExport.catalog must be a record/);
    expect(() => validateUntyped({ testExport: { catalog: { module: "", exportName: "policies" } } })).toThrow(
      /mountDevtools: testExport.catalog.module must be a non-empty string/,
    );
    expect(() => validateUntyped({ testExport: { catalog: { module: "./policies.ts", exportName: 3 } } })).toThrow(
      /mountDevtools: testExport.catalog.exportName must be a non-empty string/,
    );
    expect(() => validateMountOptions({ testExport: { catalog: { module: "./policies.ts", exportName: "policies" } } })).not.toThrow();
    expect(() => validateMountOptions({ testExport: undefined })).not.toThrow();
  });

  it("refuses a subjects that is no record with a list function, naming the field, and accepts a directory and none (ADR-QD-248, BEH-QD-1021)", () => {
    for (const subjects of ["x", 3, null]) {
      expect(() => validateUntyped({ subjects })).toThrow(/mountDevtools: subjects must be a record with a list function/);
    }
    expect(() => validateUntyped({ subjects: {} })).toThrow(/mountDevtools: subjects.list must be a function/);
    expect(() => validateUntyped({ subjects: { list: "x" } })).toThrow(/mountDevtools: subjects.list must be a function/);
    expect(() => validateMountOptions({ subjects: { list: () => Effect.succeed([]) } })).not.toThrow();
    expect(() => validateMountOptions({ subjects: undefined })).not.toThrow();
  });

  it("refuses an upstreams that is no array of strings or holds more than the bound, naming the field, and accepts labels and none (DVCLI-03, ADR-QD-249)", () => {
    for (const upstreams of ["https://a.example.test", 3, null, {}]) {
      expect(() => validateUntyped({ upstreams })).toThrow(/mountDevtools: upstreams must be an array of labels/);
    }
    expect(() => validateUntyped({ upstreams: ["https://a.example.test", 7] })).toThrow(
      /mountDevtools: upstreams\[1\] must be a string label, got 7/,
    );
    const labels = (count: number): ReadonlyArray<string> => Array.from({ length: count }, (_, at) => `https://u${at}.example.test`);
    expect(() => validateMountOptions({ upstreams: labels(MAX_UPSTREAMS + 1) })).toThrow(
      new RegExp(`mountDevtools: upstreams must be at most ${MAX_UPSTREAMS} labels`),
    );
    expect(() => validateMountOptions({ upstreams: labels(MAX_UPSTREAMS) })).not.toThrow();
    expect(() => validateMountOptions({ upstreams: [] })).not.toThrow();
    expect(() => validateMountOptions({ upstreams: undefined })).not.toThrow();
  });
});
