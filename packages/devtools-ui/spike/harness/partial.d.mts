export type JsonValue = string | number | boolean | null | ReadonlyArray<JsonValue> | Readonly<Record<string, JsonValue>>;

/** `{ scope: { name: value } }`, `notes` being one more scope that no criterion reads. */
export type PartialResults = Readonly<Record<string, Readonly<Record<string, JsonValue>>>>;

export type Candidate = "effect-ui" | "react";

export declare const SPIKE_RESULTS_DIR: string;

export declare const partialPath: (candidate: Candidate) => string;

/** Sets `values` under `scope` and writes the file; returns what the file now holds. */
export declare const mergePartial: (
  candidate: Candidate,
  scope: string,
  values: Readonly<Record<string, JsonValue>>,
) => PartialResults;
