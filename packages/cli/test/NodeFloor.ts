/**
 * The Node release the bin's server layers need, which is `@effect/platform-node`'s own `engines.node`.
 *
 * A test that spawns the bin, serves HTTP from it or speaks stdio to it skips below it with
 * `it.skipIf(belowNodeFloor)(...)`, so a 22.12 leg still runs every pure `src` test.
 *
 * The floor is real for the server, not only for the engines field: `NodeHttpServer` sets `strictContentLength` on every
 * response, and Node before 22.15 compares that header's string to the body's byte count and throws "content-length of 7
 * byte(s) does not match the content-length of 7 byte(s)", so the socket closes with no answer (`UND_ERR_SOCKET` in the
 * client). A whole-body answer with a content length, the page's `index.html` and `/qadi-cli/config`, is what the tests
 * read through a real listener; those skip here.
 */
const NODE_FLOOR = { major: 22, minor: 19 } as const;

const [major = 0, minor = 0] = process.versions.node.split(".").map(Number);

export const belowNodeFloor: boolean =
  major < NODE_FLOOR.major || (major === NODE_FLOOR.major && minor < NODE_FLOOR.minor);

export const NODE_FLOOR_REASON = `needs Node >= ${NODE_FLOOR.major}.${NODE_FLOOR.minor}.0, which @effect/platform-node requires`;
