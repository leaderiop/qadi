/**
 * The Inspector's Raw JSON sub-view (ADR-QD-246, DVEXP-07).
 *
 * The block shows `rawRecordJson`'s text and nothing else: the bytes shown, selected and copied are one string,
 * the encoding of the record the sink delivered, never pretty-printed, trimmed or given a newline. A record the
 * encoder refuses shows its reason in one sentence and no block, no buttons.
 *
 * Copying runs `Clipboard.ts` from the button's click handler only. Where the Clipboard API is missing or
 * refused the result says so, and `Select JSON` selects the block's contents and focuses it, so the reader can
 * copy with the platform's own shortcut. The result is local state that the Inspector's per-entry `key` resets.
 */
import * as Effect from "effect/Effect";
import { useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { RawRecordJson, dockText, rawRecordJson } from "@qadi/devtools";
import type { SandboxLaneEntry, TimelineEntry } from "@qadi/devtools";
import { copyText } from "../../Clipboard.ts";
import type { CopyResult } from "../../Clipboard.ts";
import { COPY_VIEWS, RAW_JSON_BLOCK_LABEL, RAW_JSON_LEAD, notEncodableText } from "../../state/InspectorView.ts";
import type { CopyView } from "../../state/InspectorView.ts";
import { focusWithRing } from "../../Focus.ts";

/** What the Raw JSON view is drawn from. */
export interface RawJsonPanelProps {
  /** A page entry, or a sandbox lane entry, whose text carries the lane tag. */
  readonly entry: TimelineEntry | SandboxLaneEntry;
  /** Says a copy's result in the dock's polite region. */
  readonly announce: (text: string) => void;
}

const TONE_CLASS: Readonly<Record<CopyView["tone"], string>> = { muted: "qd-muted", warn: "qd-ink--error" };

/** The raw record of `entry`, or the sentence that says it has none. */
export function RawJsonPanel({ entry, announce }: RawJsonPanelProps): ReactElement {
  const raw = useMemo(() => rawRecordJson(entry), [entry]);
  return (
    <div className="qd-raw-json-view" data-testid="qadi-raw-json">
      {RawRecordJson.$match(raw, {
        Encoded: ({ text }) => <Encoded text={text} announce={announce} />,
        NotEncodable: ({ reason }) => (
          <p className="qd-muted qd-insp-lead" data-testid="qadi-raw-json-refused">
            {notEncodableText(reason)}
          </p>
        ),
      })}
    </div>
  );
}

function Encoded({ text, announce }: { readonly text: string; readonly announce: (text: string) => void }): ReactElement {
  const [result, setResult] = useState<CopyResult | undefined>(undefined);
  const block = useRef<HTMLPreElement>(null);
  const view = result === undefined ? undefined : COPY_VIEWS[result];
  const copy = (): void => {
    Effect.runFork(
      Effect.tap(copyText(text), (outcome) =>
        Effect.sync(() => {
          setResult(outcome);
          announce(COPY_VIEWS[outcome].sentence);
        }),
      ),
    );
  };
  const select = (): void => {
    const pre = block.current;
    if (pre === null) return;
    globalThis.getSelection()?.selectAllChildren(pre);
    focusWithRing(pre);
  };
  return (
    <>
      <p className="qd-muted qd-insp-lead">{RAW_JSON_LEAD}</p>
      <div className="qd-raw-json-actions">
        <button className="qd-button" type="button" data-testid="qadi-raw-json-copy" onClick={copy}>
          {dockText.rawJson.copyButton}
        </button>
        <button className="qd-button" type="button" data-testid="qadi-raw-json-select" onClick={select}>
          {dockText.rawJson.selectButton}
        </button>
        {view !== undefined && (
          <span className={TONE_CLASS[view.tone]} data-testid="qadi-raw-json-result">
            {view.sentence}
          </span>
        )}
      </div>
      <pre className="qd-raw-json" tabIndex={0} role="region" aria-label={RAW_JSON_BLOCK_LABEL} ref={block} data-testid="qadi-raw-json-text">
        {text}
      </pre>
    </>
  );
}
