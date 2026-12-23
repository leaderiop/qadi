// @ts-check
/**
 * The install block of a package page, derived from the packed manifests' facts (LEARN-05, NPMD-02).
 *
 * Server-only like `site-packages.js`: a component's frontmatter calls it with `readFacts`' result and the landing's
 * package cards. It reads nothing itself, so a test drives it with fixture facts.
 */

/** The closed set of install kinds a card may state (D-25). */
export const INSTALL_KINDS = /** @type {const} */ (["dependency", "dev", "bin"]);

/** The package managers of the install tabs, in the order shown; each is `[label, add verb, dev flag]`. */
const MANAGERS = /** @type {const} */ ([
  ["pnpm", "pnpm add", "-D"],
  ["npm", "npm install", "-D"],
  ["yarn", "yarn add", "-D"],
  ["bun", "bun add", "--dev"],
]);

/**
 * @typedef {object} PeerFact
 * @property {string} name
 * @property {string} range
 * @property {boolean} optional
 */

/**
 * @typedef {object} InstallFacts
 * @property {string} nodeFloor
 * @property {ReadonlyArray<{ name: string, floor: string }>} applicationNodeFloors
 * @property {ReadonlyArray<{
 *   name: string, released: boolean, binOnly: boolean, peers: ReadonlyArray<PeerFact>,
 *   qadiDependencies?: ReadonlyArray<string>,
 * }>} packages
 */

/**
 * What the install block of one package shows.
 *
 * @typedef {object} InstallBlock
 * @property {string} name
 * @property {"dependency" | "dev" | "bin"} kind
 * @property {boolean} released
 * @property {string} captionTail the words after the name in the caption, empty when there are none
 * @property {{ pnpm: string, npm: string, yarn: string, bun: string } | undefined} commands undefined while unreleased
 * @property {string | undefined} run the one-off run command, for a released `bin` package
 * @property {string | undefined} floor the Node range a `bin` package requires
 * @property {ReadonlyArray<PeerFact>} peers
 */

/**
 * Checks the whole card table against the facts, both ways: a kind outside the closed set, a `bin` card on a package
 * that is not bin-only and a bin-only package whose card is not `bin` each throw, naming the card.
 *
 * @param {InstallFacts} facts
 * @param {ReadonlyArray<{ name: string, installAs?: string }>} cards
 */
const checkKinds = (facts, cards) => {
  for (const card of cards) {
    const kind = card.installAs;
    if (!INSTALL_KINDS.some((allowed) => allowed === kind)) {
      throw new Error(`[package-install] card ${card.name} states installAs ${JSON.stringify(kind)}, not one of ${INSTALL_KINDS.join(", ")}`);
    }
    const fact = facts.packages.find((p) => p.name === card.name);
    if (fact === undefined) {
      throw new Error(`[package-install] card ${card.name} is not a public package in facts`);
    }
    if (kind === "bin" && !fact.binOnly) {
      throw new Error(`[package-install] card ${card.name} is bin but the package is not bin-only`);
    }
    if (kind !== "bin" && fact.binOnly) {
      throw new Error(`[package-install] card ${card.name} is bin-only but its card states installAs ${kind}`);
    }
  }
};

/**
 * The install block of `pkg`: its commands, one-off run, Node floor and peers, all from `facts`.
 *
 * A Qadi dependency and a required Qadi peer are bare in the command and a required third-party peer is quoted with its
 * range, so a narrow peer is never widened to latest; an optional peer is in the table only. A dev package gets two
 * lines: what it needs at run time is installed without the dev flag, because `npm install -D` and `pnpm add -D` move a
 * package the project already depends on into `devDependencies`. A package that is not released has no command (D-26).
 *
 * @param {InstallFacts} facts
 * @param {ReadonlyArray<{ name: string, installAs?: string }>} cards
 * @param {string} pkg
 * @returns {InstallBlock}
 */
export const installBlockOf = (facts, cards, pkg) => {
  const fact = facts.packages.find((p) => p.name === pkg);
  if (fact === undefined) throw new Error(`[package-install] no public package "${pkg}" in facts`);
  checkKinds(facts, cards);
  const kind = /** @type {"dependency" | "dev" | "bin"} */ (cards.find((card) => card.name === pkg)?.installAs);
  const needed = [
    ...(fact.qadiDependencies ?? []),
    ...fact.peers
      .filter((peer) => !peer.optional)
      .map((peer) => (peer.name.startsWith("@qadi/") ? peer.name : `"${peer.name}@${peer.range}"`)),
  ];
  /**
   * The argument lists of one manager's lines; `bin` is run on its own, so it names only itself.
   *
   * @param {string} devFlag
   */
  const lines = (devFlag) =>
    kind === "dependency"
      ? [[pkg, ...needed]]
      : [...(kind === "dev" && needed.length > 0 ? [needed] : []), [devFlag, pkg]];
  const commands = fact.released
    ? Object.fromEntries(
        MANAGERS.map(([label, verb, devFlag]) => [label, lines(devFlag).map((args) => [verb, ...args].join(" ")).join("\n")]),
      )
    : undefined;
  return {
    name: pkg,
    kind,
    released: fact.released,
    captionTail: kind === "dev" ? " as a dev dependency" : "",
    commands: /** @type {InstallBlock["commands"]} */ (commands),
    run: kind === "bin" && fact.released ? `npx ${pkg} --help` : undefined,
    floor: kind === "bin" ? (facts.applicationNodeFloors.find((f) => f.name === pkg)?.floor ?? facts.nodeFloor) : undefined,
    peers: fact.peers,
  };
};
