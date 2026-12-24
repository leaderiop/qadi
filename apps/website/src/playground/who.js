// @ts-check
/**
 * The Who can tab's controller: the subject list's request and the rows and count line it shows (PLAY-08).
 *
 * The list is decided in the worker by core's `decideSubjects`; this file only turns the Subjects field into a request
 * and the answer into text nodes, through `whoView`. Every row is built with `createElement`, written with `textContent`
 * and marked from `<template id="marks">`, because a subject id, a reason and an engine message are visitor text.
 */
import { byId, setStatus } from "./tabs.js";
import { countListEntries, statusLifecycleView, whoRunningView, whoView } from "./view.js";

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
 * @param {(outcome: import("./engine.js").Refused<"subjects" | "policy" | "resource" | "action">) => void} options.markRefused Marks the field a refusal names.
 * @returns {import("./tabs.js").TabController}
 */
export const whoController = ({ fields, markRefused }) => {
  const subjects = byId("subjects");
  if (!(subjects instanceof HTMLTextAreaElement)) throw new Error("playground: #subjects is not a textarea");
  const status = byId("who-status");
  const list = byId("who-list");
  const marks = byId("marks");
  /** The action the last request asked, so the count line names it whatever was typed since. */
  let askedAction = "";
  /** The entries the last request's text appears to hold, for the Running sentence; the engine alone decides what the text means. */
  let askedCount = 0;

  /** @param {string} name */
  const mark = (name) =>
    marks instanceof HTMLTemplateElement ? marks.content.querySelector(`[data-mark="${name}"]`) : null;

  /** @param {import("./view.js").WhoRowView} row */
  const buildRow = (row) => {
    const item = make("li");
    item.className = "who-row";
    const line = make("div");
    line.className = "line";
    const glyph = mark(row.mark === "notice" ? "attention" : row.mark);
    if (glyph !== null) line.append(glyph.cloneNode(true));
    const id = make("code", row.id);
    id.className = "who-id";
    const word = make("span", row.word);
    word.className = "who-word";
    const where = make("span", row.where);
    where.className = "who-where";
    line.append(id, word, where);
    item.append(line);
    if (row.sentence !== undefined) {
      const sentence = make("p", row.sentence);
      sentence.className = "sentence";
      item.append(sentence);
    }
    if (row.mono !== undefined) {
      const mono = make("p", row.mono);
      mono.className = "mono";
      item.append(mono);
    }
    return item;
  };

  /** @param {ReadonlyArray<import("./view.js").WhoRowView>} rows */
  const writeRows = (rows) => {
    list.textContent = "";
    list.append(...rows.map(buildRow));
    list.closest(".panel")?.toggleAttribute("hidden", rows.length === 0);
  };

  return {
    kind: "who",
    status,
    inputsKey: () => {
      const { policy, resource, action } = fields();
      return JSON.stringify([policy, resource, action, subjects.value]);
    },
    request: () => {
      const { policy, resource, action } = fields();
      askedAction = action;
      askedCount = countListEntries(subjects.value);
      return { kind: "who", input: { policy, resource, action, subjects: subjects.value } };
    },
    show: (outcome) => {
      if (outcome === undefined) {
        setStatus(status, { state: "empty", sentence: "" });
        writeRows([]);
        return;
      }
      const view = whoView(outcome, askedAction);
      setStatus(status, view.status);
      writeRows(view.rows);
      if (outcome._tag === "Refused") markRefused(outcome);
    },
    showLifecycle: (kind, message) => {
      setStatus(status, kind === "running" ? whoRunningView(askedCount) : statusLifecycleView(kind, "", message));
      // Loading and Running wait for a reply and keep the last answer; every other state made none.
      if (kind !== "loading" && kind !== "running") writeRows([]);
    },
  };
};
