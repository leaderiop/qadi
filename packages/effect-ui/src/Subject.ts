/**
 * The state a binding keeps for the subject: `undefined` until it is known, then the
 * subject's key and the subject itself, redacted.
 *
 * Every decision the binding asks for is built from this one value, so there is one
 * schema for it and one place that says what "not yet known" is (ADR-QD-230,
 * BEH-QD-890). `subject` is an `Option` because a key can be known before the subject
 * behind it arrives, and `Redacted` because the state is logged and inspected and a
 * subject's grants and attributes must not print.
 *
 * No `"use client"`: a server render reads it too.
 */
import * as Schema from "effect/Schema";
import { AuthSubjectWire, SubjectKey } from "@qadi/core";

export const SubjectState = Schema.UndefinedOr(
  Schema.Struct({
    key: SubjectKey,
    subject: Schema.Option(Schema.Redacted(AuthSubjectWire)),
  }),
);
export type SubjectState = typeof SubjectState.Type;
