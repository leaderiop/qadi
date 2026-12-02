/**
 * Pins that the breaker's handed permit carries only its attempt: the probe flag and the
 * window's generation stay in the breaker, where its span annotation and its release read
 * them, so no caller can see or forge the bookkeeping that guards a probe's release.
 */
import { expect, test } from "tstyche";
import type { Admitted } from "../src/CircuitBreaker.ts";

test("a handed permit carries its attempt and neither the probe flag nor the generation", () => {
  expect<Admitted>().type.toHaveProperty("attempt");
  expect<Admitted>().type.not.toHaveProperty("probe");
  expect<Admitted>().type.not.toHaveProperty("generation");
});
