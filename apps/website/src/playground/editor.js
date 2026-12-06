// @ts-check
/**
 * The playground's lazy JSON editor: a CodeMirror view over a textarea that stays the source of truth (PLAY-10).
 *
 * `page.js` loads this module with a dynamic `import()` on the first focus of a JSON field, never at page load, and
 * it is the only module that imports `@codemirror/*` or `@lezer/*`. It imports nothing from Effect, the Qadi packages,
 * the engine or the worker, so the evaluator's graph and every other page stay free of the editor; the claims gate's
 * `[editor-isolation]` rule holds that from the built output.
 *
 * The textarea keeps its value: every document change is written back into it and announced with a bubbling
 * `input` event, so Run, Copy link and the preset-to-Custom switch read the field exactly as they did before the
 * editor existed. The set is lean on purpose (no bundled preset, no gutter, no search, no autocomplete, no lint, no
 * drawn selection), because the whole route shares one gzip budget and a native caret needs no animation.
 */
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";

/**
 * A mounted editor: its editable element, a way to put text in without echoing it back, and a way to take it down.
 *
 * @typedef {{ readonly content: HTMLElement, push: (text: string) => void, destroy: () => void }} EditorHandle
 */

/** The hero code panel's syntax colours, every value a site token. */
const siteHighlight = HighlightStyle.define([
  { tag: tags.propertyName, color: "var(--code-function)" },
  { tag: tags.string, color: "var(--gold)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--teal-bright)" },
  { tag: [tags.punctuation, tags.brace, tags.squareBracket], color: "var(--parchment-code)" },
]);

/**
 * 13px from 40rem up and 16px below it, the page's textarea rule. It is a `clamp` and not an `@media` rule because
 * style-mod reads an `&` key nested in an at-rule as the at-rule itself, so `"@media ...": { "&": ... }` renders a
 * rule with no selector and never applies; a step in `clamp` (a huge positive value under 40rem, negative at and
 * above it) keeps the root's font size, and with it the `em` height, equal to the textarea's at every width.
 */
const FONT_SIZE = "clamp(13px, calc(13px + (40rem - 100vw) * 1000), 16px)";

/**
 * The editor's look, all of it here because Astro scopes the page's own styles to elements it rendered and never
 * reaches CodeMirror's nodes. The height is the textarea's: `--cm-rows` is its `rows`, and the font size sits on
 * `&` so one `em` is one content line (on `.cm-content` alone the box measured 218 px against the textarea's 182).
 */
const siteTheme = EditorView.theme(
  {
    "&": {
      fontSize: FONT_SIZE,
      height: "calc(var(--cm-rows, 8) * 1.5em + 24px + 2px)",
      backgroundColor: "var(--ink-void)",
      color: "var(--parchment-code)",
      border: "1px solid var(--footnote)",
      borderRadius: "6px",
    },
    "&:hover": { borderColor: "var(--testimony-bright)" },
    // A refused field: `page.js` mirrors `aria-invalid` onto the content element, and the box wears the textarea's gold border.
    '&:has(.cm-content[aria-invalid="true"])': { borderColor: "var(--gold)" },
    "&.cm-focused": { outline: "2px solid var(--gold)", outlineOffset: "2px" },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      lineHeight: "1.5",
      overflow: "auto",
      scrollBehavior: "auto",
    },
    ".cm-content": {
      padding: "12px 0",
      caretColor: "var(--teal-bright)",
      fontVariantLigatures: "none",
      fontFeatureSettings: '"liga" 0',
    },
    ".cm-line": { padding: "0 16px" },
    "& ::selection": { backgroundColor: "oklch(0.72 0.15 195 / 0.3)" },
  },
  { dark: true },
);

/**
 * Puts an editor in place of `textarea`, which is hidden while the editor lives.
 *
 * The document starts as the textarea's text and selection, and the editor takes focus when the textarea had it.
 * Ctrl+Enter and Meta+Enter submit `form` and stop there, before `defaultKeymap` can read `Mod-Enter` as "insert
 * a blank line" and before the form's own handler can submit a second time.
 *
 * @param {HTMLTextAreaElement} textarea
 * @param {HTMLFormElement} form
 * @returns {EditorHandle}
 */
export const mountEditor = (textarea, form) => {
  const submit = () => {
    form.requestSubmit();
    return true;
  };
  /** True while `push` writes, so a preset fill is not announced as typing. */
  let pushing = false;
  const container = document.createElement("div");
  container.style.setProperty("--cm-rows", String(textarea.rows));
  const view = new EditorView({
    parent: container,
    state: EditorState.create({
      doc: textarea.value,
      selection: { anchor: textarea.selectionStart, head: textarea.selectionEnd },
      extensions: [
        history(),
        indentUnit.of("  "),
        EditorState.tabSize.of(2),
        syntaxHighlighting(siteHighlight),
        // A long line wraps inside the box rather than scrolling out of it: at 320px a 280px box shows about 22 characters.
        EditorView.lineWrapping,
        json(),
        keymap.of([
          { key: "Ctrl-Enter", run: submit, stopPropagation: true },
          { key: "Meta-Enter", run: submit, stopPropagation: true },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.contentAttributes.of({
          "aria-labelledby": `${textarea.id}-label`,
          "aria-describedby": `${textarea.id}-hint ${textarea.id}-keys`,
        }),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged || pushing) return;
          textarea.value = update.state.doc.toString();
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
        }),
        siteTheme,
      ],
    }),
  });
  const hadFocus = document.activeElement === textarea;
  textarea.after(container);
  textarea.hidden = true;
  if (hadFocus) view.focus();
  return {
    content: view.contentDOM,
    push: (text) => {
      if (view.state.doc.toString() === text) return;
      pushing = true;
      try {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
      } finally {
        pushing = false;
      }
    },
    destroy: () => {
      const { anchor, head } = view.state.selection.main;
      textarea.value = view.state.doc.toString();
      view.destroy();
      container.remove();
      textarea.hidden = false;
      textarea.setSelectionRange(Math.min(anchor, head), Math.max(anchor, head));
    },
  };
};
