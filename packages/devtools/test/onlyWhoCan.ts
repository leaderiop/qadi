/**
 * The `Grants` a test hands a model or a session when only the who-can capability is under test: `grant` for who-can and
 * `NotGranted` for every other capability, so a test of one capability grants nothing else (ADR-QD-248).
 */
import { Grant, grantsOf } from "../src/model/Grants.ts";
import type { Grants } from "../src/model/Grants.ts";

export const onlyWhoCan = (whoCan: Grant): Grants => grantsOf((capability) => (capability === "whoCan" ? whoCan : Grant.NotGranted()));
