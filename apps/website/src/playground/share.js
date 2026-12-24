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

/** The keys a `#v1.` container holds, once each (policy, subject, resource, action), sorted and joined. */
const KEYS = "a,p,r,s";

/**
 * @typedef {import("./engine.js").PlaygroundInput} Fields
 * @typedef {{ readonly id: string, readonly policy: unknown, readonly subject: unknown, readonly resource: unknown, readonly action: string }} PresetLike
 * @typedef {{ readonly _tag: "TooLong" | "BadEncoding" | "Unpack" | "NoDecompression" | "TooLargeUnpacked" | "UnknownVersion" | "BadKeys" } | { readonly _tag: "UnknownPreset", readonly id: string }} Refusal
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
export function withinFragmentLimit(hash) {
  return hash.length <= MAX_FRAGMENT_LENGTH;
}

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

/** @param {Uint8Array} bytes */
const toBase64url = (bytes) => {
  let binary = "";
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};

/** @param {string} text Already checked against `^[A-Za-z0-9_-]*$` with a length that is not 1 mod 4. */
const fromBase64url = (text) => {
  const standard = text.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(standard.padEnd(Math.ceil(standard.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

/**
 * Packs a state into a `v1.` fragment (without the `#`), or says why it cannot.
 *
 * The container is refused above the same 270,000 bytes the opener reads, so a link this page writes is one it
 * would open. `Promise`-based because `CompressionStream` is; a browser without it gets `NoCompression`.
 *
 * @param {Fields} fields
 * @returns {Promise<Encoded>}
 */
export const encodeState = async (fields) => {
  if (typeof CompressionStream === "undefined") return { _tag: "NotEncoded", cause: "NoCompression" };
  const text = new URLSearchParams([
    ["p", fields.policy],
    ["s", fields.subject],
    ["r", fields.resource],
    ["a", fields.action],
  ]).toString();
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_UNPACKED_BYTES) return { _tag: "NotEncoded", cause: "TooLarge" };
  let packed;
  try {
    packed = new Uint8Array(
      await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
    );
  } catch {
    return { _tag: "NotEncoded", cause: "NoCompression" };
  }
  const fragment = `v1.${toBase64url(packed)}`;
  return withinFragmentLimit(`#${fragment}`)
    ? { _tag: "Encoded", fragment }
    : { _tag: "NotEncoded", cause: "TooLarge" };
};

/**
 * Unpacks raw-deflate bytes, counting while it streams and cancelling the reader once the count passes the bound,
 * so a decompression bomb is never fully expanded.
 *
 * @param {Uint8Array<ArrayBuffer>} packed
 * @returns {Promise<{ readonly _tag: "Bytes", readonly bytes: Uint8Array } | { readonly _tag: "Refused", readonly cause: Refusal }>}
 */
const unpack = async (packed) => {
  if (typeof DecompressionStream === "undefined") return { _tag: "Refused", cause: { _tag: "NoDecompression" } };
  const chunks = [];
  let size = 0;
  try {
    const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_UNPACKED_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { _tag: "Refused", cause: { _tag: "TooLargeUnpacked" } };
      }
      chunks.push(value);
    }
  } catch {
    return { _tag: "Refused", cause: { _tag: "Unpack" } };
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return { _tag: "Bytes", bytes };
};

/**
 * @param {Refusal} cause
 * @returns {Opened}
 */
const rejected = (cause) => ({ _tag: "Rejected", cause });

/**
 * Reads a `location.hash`, verbatim and with its `#`, into a preset, a state or a named refusal.
 *
 * @param {string} hash
 * @param {ReadonlyArray<PresetLike>} presets
 * @returns {Promise<Opened>}
 */
export const decodeFragment = async (hash, presets) => {
  if (!withinFragmentLimit(hash)) return rejected({ _tag: "TooLong" });
  const body = hash.startsWith("#") ? hash.slice(1) : hash;
  if (body.startsWith("preset=")) {
    const id = body.slice("preset=".length);
    return presets.some((preset) => preset.id === id) ? { _tag: "Preset", id } : rejected({ _tag: "UnknownPreset", id });
  }
  if (!body.startsWith("v1.")) return rejected({ _tag: "UnknownVersion" });
  const data = body.slice("v1.".length);
  if (!/^[A-Za-z0-9_-]*$/.test(data) || data.length % 4 === 1) return rejected({ _tag: "BadEncoding" });
  const unpacked = await unpack(fromBase64url(data));
  if (unpacked._tag === "Refused") return rejected(unpacked.cause);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(unpacked.bytes);
  } catch {
    return rejected({ _tag: "Unpack" });
  }
  const params = new URLSearchParams(text);
  if ([...params.keys()].sort().join(",") !== KEYS) return rejected({ _tag: "BadKeys" });
  return {
    _tag: "State",
    fields: {
      policy: params.get("p") ?? "",
      subject: params.get("s") ?? "",
      resource: params.get("r") ?? "",
      action: params.get("a") ?? "",
    },
  };
};
