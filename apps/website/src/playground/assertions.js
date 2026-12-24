// @ts-check
/**
 * The Assertions tab's controller: its rows, Add row and Remove row, its request and the mark on each row (PLAY-06).
 *
 * A row is a subject text and an expected decision. The decisions are made in the worker by `decideSubject`; this file
 * only turns the rows into a request and the answer into text nodes, through `assertionsView`. Every row is built
 * with `createElement`, written with `textContent` and marked from `<template id="marks">`, because a row's text
 * and the engine's reply are visitor text, never markup.
 */
import { MAX_ROWS } from "./limits.js";
import { byId, setStatus } from "./tabs.js";
import { assertionsEmptyView, assertionsRunningView, assertionsView, statusLifecycleView } from "./view.js";

/**
 * @typedef {object} Row
 * @property {HTMLLIElement} item
 * @property {HTMLLegendElement} legend
 * @property {HTMLTextAreaElement} subject
 * @property {HTMLSelectElement} expected
 * @property {HTMLElement} result
 * @property {HTMLButtonElement} remove
 */

/**
 * @typedef {object} RowSeed
 * @property {string} subject The subject text the row shows.
 * @property {string} expect `Allow` or `Deny`; any other text leaves the select on `Allow`.
 */

/** @param {string} value @returns {"Allow" | "Deny"} */
const verdictOf = (value) => (value === "Deny" ? "Deny" : "Allow");

/**
 * @template {keyof HTMLElementTagNameMap} T
 * @param {T} tag
 * @param {string} [text]
 */
const make = (tag, text = "") => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

/**
 * @param {object} options
 * @param {() => import("./engine.js").PlaygroundInput} options.fields The four fields as typed.
 * @param {(outcome: import("./engine.js").Refused) => void} options.markRefused Marks the left-column field a refusal names.
 * @returns {import("./tabs.js").TabController & { readonly setRows: (seeds: ReadonlyArray<RowSeed>) => void }}
 */
export const assertionsController = ({ fields, markRefused }) => {
  const add = byId("add-row");
  const note = byId("rows-note");
  const status = byId("assertions-status");
  const list = byId("rows");
  const marks = byId("marks");

  /** @type {Array<Row>} */
  let rows = [];
  /** The rows the last request held, in request order: an answer is read against them, whatever was edited since. @type {Array<Row>} */
  let asked = [];
  /** @type {Array<"Allow" | "Deny">} */
  let expectations = [];
  let nextKey = 0;

  const renumber = () => {
    for (const [index, row] of rows.entries()) {
      row.legend.textContent = `Row ${index + 1}`;
      row.remove.setAttribute("aria-label", `Remove row ${index + 1}`);
    }
  };

  /** @param {Row} row */
  const clearResult = (row) => {
    row.result.textContent = "";
    row.result.hidden = true;
    row.subject.removeAttribute("aria-invalid");
    row.subject.removeAttribute("aria-describedby");
  };

  /** @param {Row} row @param {import("./view.js").RowView} view */
  const writeResult = (row, view) => {
    clearResult(row);
    row.result.dataset["mark"] = view.mark;
    const line = make("div");
    line.className = "line";
    const mark = marks instanceof HTMLTemplateElement ? marks.content.querySelector(`[data-mark="${view.mark === "matches" ? "match" : "attention"}"]`) : null;
    if (mark !== null) line.append(mark.cloneNode(true));
    const word = make("span", view.word);
    word.className = "word";
    line.append(word);
    const sentence = make("p", view.sentence);
    sentence.className = "sentence";
    row.result.append(line, sentence);
    if (view.mono !== undefined) {
      const mono = make("p", view.mono);
      mono.className = "mono";
      row.result.append(mono);
    }
    row.result.hidden = false;
    if (view.invalid === true) {
      row.subject.setAttribute("aria-invalid", "true");
      row.subject.setAttribute("aria-describedby", row.result.id);
    }
  };

  /** The empty sentence while there are no rows, and nothing in its place once one exists. */
  const syncEmpty = () => {
    if (rows.length === 0) setStatus(status, assertionsEmptyView());
    else if (status.dataset["state"] === "empty") setStatus(status, { state: "empty", sentence: "" });
  };

  /** @param {RowSeed} seed */
  const buildRow = ({ subject: text, expect }) => {
    const key = nextKey++;
    const item = make("li");
    const card = make("fieldset");
    card.className = "row-card";
    const legend = make("legend");
    const subjectLabel = make("label", "Subject (JSON)");
    subjectLabel.htmlFor = `row-${key}-subject`;
    const subject = make("textarea");
    subject.id = `row-${key}-subject`;
    subject.rows = 5;
    subject.wrap = "off";
    subject.value = text;
    subject.spellcheck = false;
    subject.setAttribute("autocapitalize", "off");
    subject.setAttribute("autocorrect", "off");
    subject.setAttribute("autocomplete", "off");
    const expectedLabel = make("label", "Expected decision");
    expectedLabel.htmlFor = `row-${key}-expected`;
    const expected = make("select");
    expected.id = `row-${key}-expected`;
    for (const verdict of ["Allow", "Deny"]) expected.append(new Option(verdict, verdict));
    expected.value = verdictOf(expect);
    const result = make("div");
    result.id = `row-${key}-result`;
    result.className = "row-result";
    result.hidden = true;
    const remove = make("button", "Remove row");
    remove.type = "button";
    remove.className = "remove-row";
    card.append(legend, subjectLabel, subject, expectedLabel, expected, result, remove);
    item.append(card);
    /** @type {Row} */
    const row = { item, legend, subject, expected, result, remove };
    remove.addEventListener("click", () => {
      const at = rows.indexOf(row);
      if (at < 0) return;
      rows = rows.filter((other) => other !== row);
      item.remove();
      renumber();
      note.textContent = `Row ${at + 1} removed.`;
      syncEmpty();
      (rows[at]?.subject ?? rows[at - 1]?.subject ?? add).focus();
    });
    return row;
  };

  /** @param {Row} row */
  const append = (row) => {
    rows = [...rows, row];
    list.append(row.item);
    renumber();
  };

  add.addEventListener("click", () => {
    if (rows.length >= MAX_ROWS) {
      note.textContent = "";
      const label = make("span", "Refused: ");
      label.className = "label";
      note.append(label, `at most ${MAX_ROWS} rows. Remove a row before adding another.`);
      return;
    }
    const row = buildRow({ subject: fields().subject, expect: "Allow" });
    append(row);
    note.textContent = `Row ${rows.length} added.`;
    syncEmpty();
    row.subject.focus();
  });

  return {
    kind: "assertions",
    status,
    setRows: (seeds) => {
      for (const row of rows) row.item.remove();
      rows = [];
      note.textContent = "";
      for (const seed of seeds) append(buildRow(seed));
      syncEmpty();
    },
    inputsKey: () => {
      const { policy, subject, resource, action } = fields();
      return JSON.stringify([policy, subject, resource, action, rows.map((row) => [row.subject.value, row.expected.value])]);
    },
    request: () => {
      asked = rows;
      expectations = asked.map((row) => verdictOf(row.expected.value));
      if (asked.length === 0) return undefined;
      const { policy, resource, action } = fields();
      return {
        kind: "assertions",
        input: { policy, resource, action, rows: asked.map((row) => ({ subject: row.subject.value })) },
      };
    },
    show: (outcome) => {
      if (outcome === undefined || rows.length === 0) {
        setStatus(status, assertionsEmptyView());
        return;
      }
      const view = assertionsView(expectations, outcome);
      setStatus(status, view.status);
      for (const row of rows) clearResult(row);
      if (outcome._tag === "Refused") {
        const field = outcome.input;
        if (field !== "rows") markRefused({ _tag: "Refused", input: field, reason: outcome.reason, message: outcome.message });
        return;
      }
      for (const rowView of view.rows) {
        const row = asked[rowView.index];
        if (row !== undefined) writeResult(row, rowView);
      }
    },
    showLifecycle: (kind, message) => {
      setStatus(
        status,
        kind === "running" ? assertionsRunningView(asked.length) : statusLifecycleView(kind, "", message),
      );
      // Loading and Running wait for a reply and keep the last marks; every other state made none.
      if (kind !== "loading" && kind !== "running") for (const row of rows) clearResult(row);
    },
  };
};
