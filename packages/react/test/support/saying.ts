/**
 * What an act returned, and the lines it wrote with `console.warn`.
 *
 * `environment.ts`'s `said` reads the lines alone; the hydration tests also compare what the call
 * returned with what it would have returned silently, so the value comes back with them.
 */
import { vi } from "vitest";

/** What `act` returned, and the lines it wrote with `console.warn`, in order. */
export const saying = <A,>(act: () => A): { readonly value: A; readonly lines: ReadonlyArray<string> } => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const value = act();
    return { value, lines: warn.mock.calls.map((call) => String(call[0])) };
  } finally {
    warn.mockRestore();
  }
};
