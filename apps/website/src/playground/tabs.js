// @ts-check
/**
 * The workbench frame: the tab strip's keyboard and the shared status block (PLAY-09).
 *
 * It imports nothing but its own JSDoc types, decides nothing, and writes the page only through `textContent`,
 * `createElement`, `cloneNode` and attributes that are not event handlers, because every sentence it places
 * may carry visitor or engine text, never markup.
 */

/**
 * What a status block shows: a state with its mark, word and sentence, or a plain count line (`answered`), or
 * nothing at all (an empty sentence and no word leaves the block empty, which hides it).
 *
 * @typedef {object} StatusView
 * @property {"empty" | "answered" | "loading" | "running" | "refused" | "failed" | "stopped" | "crashed" | "not-loaded" | "not-compilable"} state The `data-state` the CSS keys off.
 * @property {string} [word] The Label-role word; absent for `answered` and `empty`.
 * @property {string} sentence
 * @property {string} [mono] Engine text in a mono block; absent hides it.
 */

/**
 * One tab's controller. The page owns the worker, the ids and the caps and never renders a tab's answer; the
 * controller turns its tab's inputs into a request and a reply into its panel.
 *
 * @typedef {object} TabController
 * @property {string} kind The request kind the tab asks and the tab's name (`tab-<kind>`).
 * @property {HTMLElement} status The tab's status block, for scrolling it into view.
 * @property {() => string} inputsKey Every input the tab's answer depends on, as one string; equal keys, same answer.
 * @property {() => { readonly kind: string, readonly input: unknown } | undefined} request The request the tab asks now; `undefined` when it has nothing to ask (no rows), and the page then shows the tab with no outcome.
 * @property {(outcome: any) => void} show Writes an answer into the tab; `undefined` writes the tab's empty state.
 * @property {(kind: import("./view.js").LifecycleKind, message?: string) => void} showLifecycle Writes an evaluator state into the tab's status block.
 */

/** @param {string} id */
export const byId = (id) => {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`playground: #${id} is missing`);
  return element;
};

/** The tabs in strip order; a tab's name is its id without `tab-`. */
const TAB_NAMES = /** @type {const} */ (["result", "assertions", "diff", "who", "sql"]);

/** @typedef {(typeof TAB_NAMES)[number]} TabName */

/** @type {TabName} */
let selected = "result";

/** The selected tab: Result on every load, kept for the life of the page and never written to the address. */
export const selectedTab = () => selected;

/**
 * Wires the strip: manual activation, roving tabindex (one tab stop), arrows with wrapping, Home and End. Arrows
 * move focus and never select; Enter and Space reach a button's own click. `onSelect` hears a change only.
 *
 * @param {{ readonly onSelect: (name: TabName) => void }} options
 */
export const mountTabs = ({ onSelect }) => {
  const strip = byId("tabs");
  const tabs = TAB_NAMES.map((name) => ({ name, tab: byId(`tab-${name}`), panel: byId(`panel-${name}`) }));
  strip.hidden = false;

  /** @param {TabName} name */
  const choose = (name) => {
    if (name === selected) return;
    selected = name;
    for (const entry of tabs) {
      const on = entry.name === name;
      entry.tab.setAttribute("aria-selected", on ? "true" : "false");
      entry.tab.setAttribute("tabindex", on ? "0" : "-1");
      entry.panel.hidden = !on;
    }
    onSelect(name);
  };

  for (const entry of tabs) entry.tab.addEventListener("click", () => choose(entry.name));

  strip.addEventListener("keydown", (event) => {
    const at = tabs.findIndex((entry) => entry.tab === document.activeElement);
    if (at < 0) return;
    const last = tabs.length - 1;
    const to =
      event.key === "ArrowRight" ? (at === last ? 0 : at + 1)
      : event.key === "ArrowLeft" ? (at === 0 ? last : at - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : undefined;
    if (to === undefined) return;
    event.preventDefault();
    tabs[to]?.tab.focus();
  });
};

/** The mark a state shows: Footnote while waiting, Seal Gold for every other state, none for a count or nothing. */
const markFor = (/** @type {StatusView["state"]} */ state) =>
  state === "loading" || state === "running"
    ? "idle"
    : state === "answered" || state === "empty"
      ? undefined
      : "attention";

/**
 * Writes a status block: its state, then a mark cloned from `<template id="marks">`, the word, the sentence and
 * the mono block. A view with no word and no sentence empties the block.
 *
 * @param {HTMLElement} block
 * @param {StatusView} view
 */
export const setStatus = (block, view) => {
  block.dataset["state"] = view.state;
  block.textContent = "";
  if (view.sentence === "" && view.word === undefined) return;
  const markName = markFor(view.state);
  if (view.word !== undefined) {
    const line = document.createElement("div");
    line.className = "line";
    const template = byId("marks");
    const mark = template instanceof HTMLTemplateElement && markName !== undefined
      ? template.content.querySelector(`[data-mark="${markName}"]`)
      : null;
    if (mark !== null) line.append(mark.cloneNode(true));
    const word = document.createElement("span");
    word.className = "word";
    word.textContent = view.word;
    line.append(word);
    block.append(line);
  }
  const sentence = document.createElement("p");
  sentence.className = "sentence";
  sentence.textContent = view.sentence;
  block.append(sentence);
  if (view.mono !== undefined && view.mono !== "") {
    const mono = document.createElement("p");
    mono.className = "mono";
    mono.textContent = view.mono;
    block.append(mono);
  }
};
