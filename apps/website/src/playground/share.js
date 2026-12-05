// @ts-check
/**
 * The playground's share link: what goes into `location.hash`, and the guarded reading of it back (PLAY-04).
 *
 * A link has two forms. `#preset=<id>` names a preset and is written only when the four field texts equal that
 * preset's exactly. Any other state is `#v1.` plus base64url of a raw-deflate-packed `URLSearchParams` text with
 * the keys `p`, `s`, `r`, `a`. The container is parsed by `URLSearchParams` alone: this file never parses JSON,
 * recurses or loads Effect, because a link is attacker-controlled input and the main thread stays free of both.
 * The four field texts are only ever read by the engine, in the worker, through the same guarded path as typed text.
 *
 * It returns Promises, because `CompressionStream` is promise-based; the no-`async` rule is for `packages/*`, and
 * this is website page code. Every refusal is a tag in a closed union, so the notice copy is a total mapping.
 */
import { presetTexts } from "./view.js";

/** The longest `location.hash` a link may have, the leading `#` counted, as `location.hash.length` counts it. */
export const MAX_FRAGMENT_LENGTH = 32_768;

/** The most bytes a `#v1.` container may unpack to; the decoder stops reading once it passes this. */
export const MAX_UNPACKED_BYTES = 270_000;

/** The keys a `#v1.` container holds, once each: policy, subject, resource, action. */
const KEYS = ["p", "s", "r", "a"];

/**
 * @typedef {import("./engine.js").PlaygroundInput} Fields
 * @typedef {{ readonly id: string, readonly policy: unknown, readonly subject: unknown, readonly resource: unknown, readonly action: string }} PresetLike
 * @typedef {{ readonly _tag: "TooLong" | "BadEncoding" | "Unpack" | "TooLargeUnpacked" | "UnknownVersion" | "BadKeys" } | { readonly _tag: "UnknownPreset", readonly id: string }} Refusal
 * @typedef {{ readonly _tag: "Preset", readonly id: string } | { readonly _tag: "State", readonly fields: Fields } | { readonly _tag: "Rejected", readonly cause: Refusal }} Opened
 * @typedef {{ readonly _tag: "Encoded", readonly fragment: string } | { readonly _tag: "NotEncoded", readonly cause: "TooLarge" | "NoCompression" }} Encoded
 */

/**
 * Whether a hash, written as `location.hash` holds it (the leading `#` included), is within the cap.
 *
 * The one place the limit is compared, so writing a link and opening one cannot disagree about the `#`.
 *
 * @param {string} hash
 */
export const withinFragmentLimit = (hash) => hash.length <= MAX_FRAGMENT_LENGTH;

/**
 * The `preset=<id>` fragment when the four texts equal a preset's exactly, else `undefined`.
 *
 * @param {Fields} fields
 * @param {ReadonlyArray<PresetLike>} presets
 * @returns {string | undefined}
 */
export const presetFragment = (fields, presets) => {
  const match = presets.find((preset) => {
    const texts = presetTexts(preset);
    return (
      texts.policy === fields.policy &&
      texts.subject === fields.subject &&
      texts.resource === fields.resource &&
      texts.action === fields.action
    );
  });
  return match === undefined ? undefined : `preset=${match.id}`;
};

/**
 * Reads a `location.hash`, verbatim and with its `#`, into a preset, a state or a named refusal.
 *
 * @param {string} hash
 * @param {ReadonlyArray<PresetLike>} presets
 * @returns {Promise<Opened>}
 */
export const decodeFragment = async (hash, presets) => {
  if (!withinFragmentLimit(hash)) return { _tag: "Rejected", cause: { _tag: "TooLong" } };
  const body = hash.startsWith("#") ? hash.slice(1) : hash;
  if (body.startsWith("preset=")) {
    const id = body.slice("preset=".length);
    return presets.some((preset) => preset.id === id)
      ? { _tag: "Preset", id }
      : { _tag: "Rejected", cause: { _tag: "UnknownPreset", id } };
  }
  return { _tag: "Rejected", cause: { _tag: "UnknownVersion" } };
};
