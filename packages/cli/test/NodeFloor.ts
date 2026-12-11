/**
 * The Node release the bin's server layers need, which is `@effect/platform-node`'s own `engines.node`.
 *
 * A test that spawns the bin, serves HTTP from it or speaks stdio to it skips below it with
 * `it.skipIf(belowNodeFloor)(...)`, so a 22.12 leg still runs every pure `src` test.
 */
const NODE_FLOOR = { major: 22, minor: 19 } as const;

const [major = 0, minor = 0] = process.versions.node.split(".").map(Number);

export const belowNodeFloor: boolean =
  major < NODE_FLOOR.major || (major === NODE_FLOOR.major && minor < NODE_FLOOR.minor);

export const NODE_FLOOR_REASON = `needs Node >= ${NODE_FLOOR.major}.${NODE_FLOOR.minor}.0, which @effect/platform-node requires`;
