/** What an image may never hold: a personal path, an address, a phone number, a full evaluation, trace or span id. */
const FORBIDDEN: ReadonlyArray<readonly [string, RegExp]> = [
  ["a path", /\/Users\/|\/home\/|[A-Z]:\\/],
  ["an email address", /[\w.+-]+@[\w-]+\.\w+/],
  ["a phone number", /\+\d{1,3}(?:[ -]\d{1,4}){2,}/],
  ["an evaluation id", /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i],
  ["a trace id", /[0-9a-f]{32}/i],
  ["a span id", /span [0-9a-f]{16}/i],
];

/** The kinds of forbidden text `text` holds, by name. */
export const forbiddenIn = (text: string): ReadonlyArray<string> =>
  FORBIDDEN.flatMap(([what, pattern]) => (pattern.test(text) ? [what] : []));
