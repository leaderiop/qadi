/**
 * The collapsed pill as a pure view: the counts, the drop short form, the toggle hint and the
 * one accessible name that states the same things (ADR-QD-242, DVISL-02).
 *
 * The name opens with the one word the button's text carries, `Qadi`, so the visible label is part of the
 * name (WCAG 2.5.3); the counts, the glyphs and the chord are drawn around it as decoration.
 *
 * Numbers are formatted in `en-US`, so a host's locale never moves a word. The drop short form
 * follows the ledger's rule that an unknown total never reads as a zero: it is absent only when
 * the total is exactly zero, and `dropped: unknown` when a gap of unknown size holds nothing known.
 */
import * as Match from "effect/Match";
import { DropTotal } from "@qadi/devtools";
import type { ToggleKey } from "../Options.ts";
import { toggleHint } from "./Shell.ts";
import { formatCount } from "./Words.ts";

/** What the pill is made from. */
export interface PillInput {
  readonly allowed: number;
  readonly denied: number;
  readonly failed: number;
  readonly drops: DropTotal;
  readonly toggleKey: ToggleKey;
  readonly isMac: boolean;
}

/** What the pill shows, as strings: `dropped` is `undefined` when there is nothing to say. */
export interface PillView {
  readonly allowed: string;
  readonly denied: string;
  readonly failed: string;
  readonly dropped: string | undefined;
  readonly hint: string;
  readonly name: string;
}

const count = formatCount;

// The announcer keeps its own table (`droppedSentence`): the two agree except on an unknown gap that has not grown,
// which the pill says as `dropped: unknown` and the announcement leaves out.
const droppedOf: (total: DropTotal) => string | undefined = Match.type<DropTotal>().pipe(
  Match.tagsExhaustive({
    Exact: ({ count: n }) => (n === 0 ? undefined : `${count(n)} dropped`),
    AtLeast: ({ count: n }) => (n === 0 ? "dropped: unknown" : `at least ${count(n)} dropped`),
  }),
);

/** The pill's counts, drop short form, hint and accessible name. */
export const pillView = ({ allowed, denied, failed, drops, toggleKey, isMac }: PillInput): PillView => {
  const dropped = droppedOf(drops);
  const hint = toggleHint(toggleKey, isMac);
  return {
    allowed: count(allowed),
    denied: count(denied),
    failed: count(failed),
    dropped,
    hint,
    name: `Qadi devtools: ${count(allowed)} allowed, ${count(denied)} denied, ${count(failed)} failed${
      dropped === undefined ? "" : `, ${dropped}`
    }. Open with ${hint}.`,
  };
};
