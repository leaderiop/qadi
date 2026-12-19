/**
 * The `Grants` a test hands a model or a session when only the remedies capability is under test: `grant` for
 * remedies and `NotGranted` for every other capability, so a test of one capability grants nothing else (ADR-QD-248).
 */
import { Grant, grantsOf } from "../src/model/Grants.ts";
import type { Grants } from "../src/model/Grants.ts";

export const onlyRemedies = (remedies: Grant): Grants => grantsOf((capability) => (capability === "remedies" ? remedies : Grant.NotGranted()));
