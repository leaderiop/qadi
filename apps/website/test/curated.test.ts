import { describe, expect, it } from "vitest";
import {
  curatedFeatures,
  curatedModels,
  curatedPackageNames,
  curatedPackages,
  features,
  modelsExcluded,
  modelsShipped,
  modelsWiring,
  packages,
  pageSections,
  pickNamed,
  slugOf,
  withDemos,
} from "../src/data/landing-content.js";

const items = [{ name: "a" }, { name: "b" }, { name: "c" }];
const byName = (item: { name: string }) => item.name;

describe("pickNamed (LAND-03)", () => {
  it("returns the items in the order of the names, not the order of the list", () => {
    expect(pickNamed(items, ["c", "a"], byName, "items").map(byName)).toStrictEqual(["c", "a"]);
  });

  it("throws, naming the name and the list, when a name is not in the list", () => {
    expect(() => pickNamed(items, ["a", "z"], byName, "items")).toThrow('[curated] "z" is not in items');
  });

  it("throws, naming the name, when a name is given twice", () => {
    expect(() => pickNamed(items, ["a", "b", "a"], byName, "items")).toThrow('[curated] "a" is named twice');
  });

  it("throws when no name is given", () => {
    expect(() => pickNamed(items, [], byName, "items")).toThrow("[curated] no names for items");
  });

  it("throws on an empty list, since every name is then missing", () => {
    expect(() => pickNamed([], ["a"], byName, "items")).toThrow('[curated] "a" is not in items');
  });
});

describe("withDemos (IN-02)", () => {
  it("pairs each card with the demo at its position", () => {
    expect(withDemos([{ a: 1 }, { a: 2 }], ["x", "y"])).toStrictEqual([{ a: 1, demo: "x" }, { a: 2, demo: "y" }]);
  });

  it("throws on a card without a demo and on a demo without a card", () => {
    expect(() => withDemos([{ a: 1 }, { a: 2 }], ["x"])).toThrow("2 feature cards but 1 demo lines");
    expect(() => withDemos([{ a: 1 }], ["x", "y"])).toThrow("1 feature cards but 2 demo lines");
  });

  it("gives every shipped feature a demo", () => {
    for (const feature of features) expect(feature.demo).toBeTypeOf("string");
  });
});

describe("the landing's curated sets (LAND-03)", () => {
  it("resolve to six features, eight models and five packages", () => {
    expect(curatedFeatures).toHaveLength(6);
    expect(curatedModels).toHaveLength(8);
    expect(curatedPackages).toHaveLength(5);
  });

  it("show each feature once, in the declared order, and only features the full list has", () => {
    expect(curatedFeatures.map((feature) => feature.title)).toStrictEqual([
      "Field-level projection",
      "Explainable decisions",
      "Query-side enforcement",
      "Typed witnesses",
      "React, hydration included",
      "Obligations",
    ]);
    for (const feature of curatedFeatures) expect(features).toContain(feature);
  });

  it("show the five packages in the declared order", () => {
    expect(curatedPackages.map((pkg) => pkg.name)).toStrictEqual(curatedPackageNames);
    for (const pkg of curatedPackages) expect(packages).toContain(pkg);
  });

  it("link each model to an anchor /models/ sets, so none dangles", () => {
    const bare = (label: string) => label.replace(/\*$/, "");
    const anchors = new Set([...modelsShipped, ...modelsWiring, ...modelsExcluded].map((label) => slugOf(bare(label))));
    for (const label of curatedModels) expect(anchors).toContain(slugOf(bare(label)));
  });

  it("link each feature to an anchor /features/ sets", () => {
    const anchors = new Set(features.map((feature) => slugOf(feature.title)));
    for (const feature of curatedFeatures) expect(anchors).toContain(slugOf(feature.title));
  });
});

describe("pageSections (LAND-03)", () => {
  it("is the ten sections in the order the landing reads", () => {
    expect(pageSections.map(({ id }) => id)).toStrictEqual([
      "problem",
      "surfaces",
      "devtools",
      "ships",
      "packages",
      "sits",
      "api",
      "architecture",
      "proof",
      "status",
    ]);
  });

  it("numbers each section from its position, so two cannot share a number", () => {
    expect(pageSections.map(({ n }) => n)).toStrictEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]);
  });
});
