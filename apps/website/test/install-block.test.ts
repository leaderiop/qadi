import { describe, expect, it } from "vitest";
import { installBlockOf } from "../src/data/install-block.js";

const peer = (name: string, range: string, optional = false) => ({ name, range, optional });
const pkg = (name: string, released: boolean, peers: ReturnType<typeof peer>[], binOnly = false, ...qadi: string[]) => ({
  name,
  released,
  binOnly,
  peers,
  qadiDependencies: qadi,
});
const facts = {
  nodeFloor: ">=22.12.0",
  applicationNodeFloors: [{ name: "@qadi/cli", floor: ">=22.19.0" }],
  packages: [
    pkg("@qadi/core", true, [peer("effect", "^4.0.0")]),
    pkg(
      "@qadi/react",
      true,
      [peer("effect", "^4.0.0"), peer("scheduler", ">=0.25.0 <0.29.0"), peer("react-dom", ">=19.2.4", true)],
      false,
      "@qadi/core",
    ),
    pkg("@qadi/testing", true, [peer("effect", "^4.0.0")], false, "@qadi/core"),
    pkg("@qadi/soon", false, [peer("effect", "^4.0.0")]),
    pkg("@qadi/cli", true, [], true),
    pkg("@qadi/soon-cli", false, [], true),
  ],
};
const cards = [
  { name: "@qadi/core", installAs: "dependency" },
  { name: "@qadi/react", installAs: "dependency" },
  { name: "@qadi/testing", installAs: "dev" },
  { name: "@qadi/soon", installAs: "dependency" },
  { name: "@qadi/cli", installAs: "bin" },
  { name: "@qadi/soon-cli", installAs: "bin" },
];
const withCard = (name: string, installAs: string) =>
  cards.map((card) => (card.name === name ? { ...card, installAs } : card));

describe("the install block (LEARN-05, NPMD-02)", () => {
  it("names the package and its quoted third-party peer for each manager", () => {
    expect(installBlockOf(facts, cards, "@qadi/core").commands).toEqual({
      pnpm: 'pnpm add @qadi/core "effect@^4.0.0"',
      npm: 'npm install @qadi/core "effect@^4.0.0"',
      yarn: 'yarn add @qadi/core "effect@^4.0.0"',
      bun: 'bun add @qadi/core "effect@^4.0.0"',
    });
  });

  it("names a Qadi dependency bare and leaves an optional peer out of the command, keeping it in the table", () => {
    const block = installBlockOf(facts, cards, "@qadi/react");
    expect(block.commands?.pnpm).toBe('pnpm add @qadi/react @qadi/core "effect@^4.0.0" "scheduler@>=0.25.0 <0.29.0"');
    expect(block.peers.map((p) => [p.name, p.optional])).toContainEqual(["react-dom", true]);
  });

  it("leaves a required Qadi peer bare", () => {
    const withQadiPeer = { ...facts, packages: [...facts.packages, pkg("@qadi/ui", true, [peer("@qadi/core", "^1.0.0")])] };
    const block = installBlockOf(withQadiPeer, [...cards, { name: "@qadi/ui", installAs: "dependency" }], "@qadi/ui");
    expect(block.commands?.pnpm).toBe("pnpm add @qadi/ui @qadi/core");
  });

  it("installs a dev package with each manager's dev flag, and what it needs at run time without it", () => {
    expect(installBlockOf(facts, cards, "@qadi/testing")).toMatchObject({
      captionTail: " as a dev dependency",
      commands: {
        pnpm: 'pnpm add @qadi/core "effect@^4.0.0"\npnpm add -D @qadi/testing',
        npm: 'npm install @qadi/core "effect@^4.0.0"\nnpm install -D @qadi/testing',
        yarn: 'yarn add @qadi/core "effect@^4.0.0"\nyarn add -D @qadi/testing',
        bun: 'bun add @qadi/core "effect@^4.0.0"\nbun add --dev @qadi/testing',
      },
    });
  });

  it("gives a bin package the dev installs, a one-off run and its own Node floor", () => {
    expect(installBlockOf(facts, cards, "@qadi/cli")).toMatchObject({
      commands: { pnpm: "pnpm add -D @qadi/cli", bun: "bun add --dev @qadi/cli" },
      run: "npx @qadi/cli --help",
      floor: ">=22.19.0",
    });
  });

  it("falls back to the library floor for a bin package that states none of its own", () => {
    expect(installBlockOf({ ...facts, applicationNodeFloors: [] }, cards, "@qadi/cli").floor).toBe(">=22.12.0");
  });

  it("gives an unreleased package no command and no run, and keeps a bin package's floor", () => {
    expect(installBlockOf(facts, cards, "@qadi/soon")).toMatchObject({ released: false, commands: undefined, run: undefined });
    expect(installBlockOf(facts, cards, "@qadi/soon-cli")).toMatchObject({ commands: undefined, run: undefined, floor: ">=22.12.0" });
  });

  it("gives a library no floor", () => {
    expect(installBlockOf(facts, cards, "@qadi/core").floor).toBeUndefined();
  });

  it("throws on a package facts do not hold", () => {
    expect(() => installBlockOf(facts, cards, "@qadi/ghost")).toThrow('[package-install] no public package "@qadi/ghost" in facts');
  });

  it("throws on a bin card for a library package", () => {
    expect(() => installBlockOf(facts, withCard("@qadi/core", "bin"), "@qadi/core")).toThrow(
      "card @qadi/core is bin but the package is not bin-only",
    );
  });

  it("throws on a bin-only package whose card is another kind", () => {
    expect(() => installBlockOf(facts, withCard("@qadi/cli", "dev"), "@qadi/core")).toThrow(
      "card @qadi/cli is bin-only but its card states installAs dev",
    );
  });

  it("throws on a kind outside the three, and on a card with none", () => {
    expect(() => installBlockOf(facts, withCard("@qadi/react", "global"), "@qadi/core")).toThrow('card @qadi/react states installAs "global"');
    expect(() => installBlockOf(facts, [...cards.slice(1), { name: "@qadi/core" }], "@qadi/core")).toThrow("card @qadi/core states installAs undefined");
  });

  it("throws on a card for a package facts do not hold", () => {
    expect(() => installBlockOf(facts, [...cards, { name: "@qadi/ghost", installAs: "dependency" }], "@qadi/core")).toThrow(
      "card @qadi/ghost is not a public package in facts",
    );
  });
});
