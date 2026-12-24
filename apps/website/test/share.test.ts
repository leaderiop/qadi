import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  decodeFragment,
  encodeState,
  MAX_FRAGMENT_LENGTH,
  MAX_UNPACKED_BYTES,
  presetFragment,
  withinFragmentLimit,
} from "../src/playground/share.js";
import { presetTexts } from "../src/playground/view.js";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const [first] = presets;
if (first === undefined) throw new Error("no presets");

afterEach(() => vi.unstubAllGlobals());

const bytesOf = async (stream: ReadableStream<Uint8Array>): Promise<Uint8Array> =>
  new Uint8Array(await new Response(stream).arrayBuffer());

/** Raw-deflate bytes, built here and not through the codec under test. */
const deflate = (bytes: Uint8Array): Promise<Uint8Array> =>
  bytesOf(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw")));

const base64url = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/** A `#v1.` hash holding the given container text, packed as a page would pack it. */
const packed = async (text: string): Promise<string> =>
  `#v1.${base64url(await deflate(new TextEncoder().encode(text)))}`;

/** Text no deflate can shrink much: a seeded linear congruential sequence over a 62-character alphabet. */
const incompressible = (length: number): string => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let seed = 12_345;
  let out = "";
  for (let index = 0; index < length; index += 1) {
    seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
    out += alphabet.charAt((seed >>> 16) % alphabet.length);
  }
  return out;
};

const awkward = {
  policy: '{\n  "note": "é 🙂 & = # % +"\n}\n',
  subject: "line one\nline two\ttabbed é",
  resource: "a=b&c=d#e%20f+g",
  action: "",
};

const rejected = (opened: Awaited<ReturnType<typeof decodeFragment>>) =>
  opened._tag === "Rejected" ? opened.cause : undefined;

describe("the share limits (PLAY-04)", () => {
  it("counts the leading # against the cap, as location.hash.length does", () => {
    expect(MAX_FRAGMENT_LENGTH).toBe(32_768);
    expect(withinFragmentLimit(`#${"x".repeat(32_767)}`)).toBe(true);
    expect(withinFragmentLimit(`#${"x".repeat(32_768)}`)).toBe(false);
  });

  it("refuses a hash of 32,769 characters for length and not one of exactly 32,768", async () => {
    const atCap = `#v1.${"A".repeat(MAX_FRAGMENT_LENGTH - 4)}`;
    expect(atCap.length).toBe(32_768);
    expect(rejected(await decodeFragment(atCap, presets))?._tag).not.toBe("TooLong");
    const over = `${atCap}A`;
    expect(over.length).toBe(32_769);
    expect(rejected(await decodeFragment(over, presets))).toEqual({ _tag: "TooLong" });
  });
});

describe("presetFragment", () => {
  it("names the preset whose four texts are all equal", () => {
    expect(presetFragment(presetTexts(first), presets)).toBe("preset=editor-reads-title");
    for (const preset of presets) {
      expect(presetFragment(presetTexts(preset), presets)).toBe(`preset=${preset.id}`);
    }
  });

  it("returns undefined when one character differs", () => {
    const texts = presetTexts(first);
    expect(presetFragment({ ...texts, action: `${texts.action}x` }, presets)).toBeUndefined();
    expect(presetFragment({ ...texts, policy: texts.policy.replace("{", "{ ") }, presets)).toBeUndefined();
  });
});

describe("the #v1. codec", () => {
  it("round trips four texts holding newlines, non-ASCII, & = # % + and an empty action byte for byte", async () => {
    const encoded = await encodeState(awkward);
    if (encoded._tag !== "Encoded") throw new Error("not encoded");
    expect(encoded.fragment.startsWith("v1.")).toBe(true);
    expect(await decodeFragment(`#${encoded.fragment}`, presets)).toEqual({ _tag: "State", fields: awkward });
  });

  it("round trips four empty texts", async () => {
    const empty = { policy: "", subject: "", resource: "", action: "" };
    const encoded = await encodeState(empty);
    if (encoded._tag !== "Encoded") throw new Error("not encoded");
    expect(await decodeFragment(`#${encoded.fragment}`, presets)).toEqual({ _tag: "State", fields: empty });
  });

  it("writes only url-safe characters and no padding", async () => {
    const encoded = await encodeState({ ...awkward, policy: "????>>>>".repeat(50) });
    if (encoded._tag !== "Encoded") throw new Error("not encoded");
    expect(encoded.fragment).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
  });

  it("only produces a fragment that is within the cap, and the longest it makes opens again", async () => {
    let longest: { readonly fields: typeof awkward; readonly fragment: string } | undefined;
    for (let length = 33_500; length > 30_000 && longest === undefined; length -= 1) {
      const fields = { ...awkward, policy: incompressible(length) };
      const encoded = await encodeState(fields);
      if (encoded._tag === "Encoded") longest = { fields, fragment: encoded.fragment };
    }
    if (longest === undefined) throw new Error("nothing fit under the cap");
    expect(withinFragmentLimit(`#${longest.fragment}`)).toBe(true);
    // The cap is applied, not an earlier guess: the longest one that fits is within a few characters of it.
    expect(longest.fragment.length + 1).toBeGreaterThan(MAX_FRAGMENT_LENGTH - 16);
    expect(await decodeFragment(`#${longest.fragment}`, presets)).toEqual({ _tag: "State", fields: longest.fields });
  });

  it("refuses to encode a state whose link would exceed 32,768 characters", async () => {
    const encoded = await encodeState({ ...awkward, policy: incompressible(40_000) });
    expect(encoded).toEqual({ _tag: "NotEncoded", cause: "TooLarge" });
  });

  it("refuses to encode a container over 270,000 bytes, though it packs small", async () => {
    const encoded = await encodeState({ ...awkward, policy: "a".repeat(MAX_UNPACKED_BYTES + 1) });
    expect(encoded).toEqual({ _tag: "NotEncoded", cause: "TooLarge" });
  });

  it("says so when the browser has no CompressionStream", async () => {
    vi.stubGlobal("CompressionStream", undefined);
    expect(await encodeState(awkward)).toEqual({ _tag: "NotEncoded", cause: "NoCompression" });
  });
});

describe("opening a fragment (every refusal has its own cause)", () => {
  it("opens a known preset id", async () => {
    expect(await decodeFragment("#preset=editor-reads-title", presets)).toEqual({
      _tag: "Preset",
      id: "editor-reads-title",
    });
  });

  it("gives UnknownPreset with the id for an id no preset has", async () => {
    expect(rejected(await decodeFragment("#preset=nope", presets))).toEqual({ _tag: "UnknownPreset", id: "nope" });
  });

  it("gives BadEncoding for characters outside base64url and for a length that cannot decode", async () => {
    expect(rejected(await decodeFragment("#v1.@@@", presets))).toEqual({ _tag: "BadEncoding" });
    expect(rejected(await decodeFragment("#v1.AAAAA", presets))).toEqual({ _tag: "BadEncoding" });
    expect(rejected(await decodeFragment("#v1.AB==", presets))).toEqual({ _tag: "BadEncoding" });
  });

  it("gives Unpack for base64url that is not deflate data", async () => {
    expect(rejected(await decodeFragment("#v1.AAAA", presets))).toEqual({ _tag: "Unpack" });
    expect(rejected(await decodeFragment("#v1.", presets))).toEqual({ _tag: "Unpack" });
  });

  it("gives Unpack for data that unpacks to invalid UTF-8", async () => {
    const hash = `#v1.${base64url(await deflate(new Uint8Array([0xff, 0xfe, 0xfd])))}`;
    expect(rejected(await decodeFragment(hash, presets))).toEqual({ _tag: "Unpack" });
  });

  it("gives UnknownVersion for v2 and for a body that names no version", async () => {
    expect(rejected(await decodeFragment("#v2.abc", presets))).toEqual({ _tag: "UnknownVersion" });
    expect(rejected(await decodeFragment("#abc", presets))).toEqual({ _tag: "UnknownVersion" });
  });

  it("gives BadKeys for a missing, a repeated and an unknown key", async () => {
    const cases = ["p=1&s=2&r=3", "p=1&p=2&s=&r=&a=", "p=&s=&r=&a=&x=1", "p=&s=&r=&a=&a="];
    for (const text of cases) {
      expect(rejected(await decodeFragment(await packed(text), presets))).toEqual({ _tag: "BadKeys" });
    }
  });

  it("accepts the four keys in any order", async () => {
    const opened = await decodeFragment(await packed("a=act&r=res&s=sub&p=pol"), presets);
    expect(opened).toEqual({
      _tag: "State",
      fields: { policy: "pol", subject: "sub", resource: "res", action: "act" },
    });
  });

  it("gives TooLargeUnpacked past 270,000 unpacked bytes and not at exactly that many", async () => {
    const bomb = await packed("a".repeat(MAX_UNPACKED_BYTES + 30_000));
    expect(rejected(await decodeFragment(bomb, presets))).toEqual({ _tag: "TooLargeUnpacked" });
    const atBound = "p=" + "a".repeat(MAX_UNPACKED_BYTES - 2);
    expect(rejected(await decodeFragment(await packed(atBound), presets))).toEqual({ _tag: "BadKeys" });
  });

  it("stops reading a 20 MB bomb soon after the bound and cancels it", async () => {
    const hash = await packed("a".repeat(20_000_000));
    expect(withinFragmentLimit(hash)).toBe(true);
    const Real = DecompressionStream;
    let counted = 0;
    class Counting {
      readonly writable: WritableStream<Uint8Array>;
      readonly readable: ReadableStream<Uint8Array>;
      constructor(format: CompressionFormat) {
        const real = new Real(format);
        this.writable = real.writable as WritableStream<Uint8Array>;
        this.readable = (real.readable as ReadableStream<Uint8Array>).pipeThrough(
          new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
              counted += chunk.byteLength;
              controller.enqueue(chunk);
            },
          }),
        );
      }
    }
    vi.stubGlobal("DecompressionStream", Counting);
    expect(rejected(await decodeFragment(hash, presets))).toEqual({ _tag: "TooLargeUnpacked" });
    expect(counted).toBeGreaterThan(MAX_UNPACKED_BYTES);
    // Measured at 278,528 of 20,000,000: the bound plus a few chunks, never the bomb.
    expect(counted).toBeLessThan(MAX_UNPACKED_BYTES + 262_144);
  });

  it("gives NoDecompression, not Unpack, when the browser has no DecompressionStream", async () => {
    const hash = await packed("p=&s=&r=&a=");
    vi.stubGlobal("DecompressionStream", undefined);
    expect(rejected(await decodeFragment(hash, presets))).toEqual({ _tag: "NoDecompression" });
  });
});
