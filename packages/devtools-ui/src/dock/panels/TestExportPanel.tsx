/**
 * The export block, shared by the Inspector's `Test` sub-view and the Pins tab (ADR-QD-247, DVPOL-02, BEH-QD-1003).
 *
 * It asks the export session for its source once and paints `blockView`'s answer: the lead and the policy-form line, the
 * placeholders to fill, the reproduce or skip line, the actions and the `<pre>` whose one text node is exactly
 * `ExportedTest.text`. A source with no test to write shows its sentence and nothing else. The copy runs
 * `Clipboard.ts` from the button's click handler only, and `Select test` selects the block and focuses it so a page
 * with no Clipboard API can still be copied by hand, as the Raw JSON view's does. Every string reaches the DOM as a text
 * node; nothing here words, counts or decides.
 */
import * as Effect from "effect/Effect";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { dockText } from "@qadi/devtools";
import type { ExportSource } from "@qadi/devtools";
import { copyText } from "../../Clipboard.ts";
import type { CopyResult } from "../../Clipboard.ts";
import { BlockView, blockView, exportCopyView } from "../../state/TestExportSession.ts";
import type { TestExportSession, VerdictWord } from "../../state/TestExportSession.ts";
import { focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";

/** What the export block is drawn from. */
export interface TestExportPanelProps {
  readonly session: TestExportSession;
  /** The source to export; hold it stable (a `useMemo`), because a new identity is a new export. */
  readonly source: ExportSource;
  /** The word the recorded or asserted outcome is called by, when the source is one case. */
  readonly verdict: VerdictWord | undefined;
  /** Says a copy's result in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** The Pins tab's close button; absent in the Inspector, where the sub-view's tab is the way out. */
  readonly onHide?: (() => void) | undefined;
  /** The `<pre>`'s height rule: the Pins tab bounds it, the Inspector lets it fill the panel. */
  readonly bounded?: boolean;
}

const TONE_CLASS = { muted: "qd-muted", warn: "qd-ink--error" } as const;

/** The block for `source`, or the sentence that says why there is none. */
export function TestExportPanel({ session, source, verdict, announce, onHide, bounded }: TestExportPanelProps): ReactElement {
  const held = useStore(session.state);
  useEffect(() => session.request(source), [session, source]);
  const view = blockView(held, source, verdict);
  return (
    <div className="qd-export" data-testid="qadi-test-export">
      {paint(view, announce, onHide, bounded === true)}
    </div>
  );
}

const paint = (view: BlockView, announce: (text: string) => void, onHide: (() => void) | undefined, bounded: boolean): ReactElement =>
  BlockView.$match(view, {
    Preparing: ({ sentence }) => (
      <p className="qd-muted qd-insp-lead" role="status" data-testid="qadi-test-export-preparing">
        {sentence}
      </p>
    ),
    Failed: ({ sentence }) => (
      <p className="qd-ink--error qd-insp-lead" data-testid="qadi-test-export-failed">
        {sentence}
      </p>
    ),
    NotExportable: ({ sentence }) => (
      <p className="qd-muted qd-insp-lead" data-testid="qadi-test-export-refused">
        {sentence}
      </p>
    ),
    Block: (block) => <Block block={block} announce={announce} onHide={onHide} bounded={bounded} />,
  });

function Block(props: {
  readonly block: Extract<BlockView, { readonly _tag: "Block" }>;
  readonly announce: (text: string) => void;
  readonly onHide: (() => void) | undefined;
  readonly bounded: boolean;
}): ReactElement {
  const { block, announce, onHide, bounded } = props;
  const [result, setResult] = useState<CopyResult | undefined>(undefined);
  const pre = useRef<HTMLPreElement>(null);
  const copied = result === undefined ? undefined : exportCopyView(result);
  const copy = (): void => {
    Effect.runFork(
      Effect.tap(copyText(block.text), (outcome) =>
        Effect.sync(() => {
          setResult(outcome);
          announce(exportCopyView(outcome).sentence);
        }),
      ),
    );
  };
  const select = (): void => {
    const node = pre.current;
    if (node === null) return;
    globalThis.getSelection()?.selectAllChildren(node);
    focusWithRing(node);
  };
  return (
    <>
      <p className="qd-muted qd-insp-lead" data-testid="qadi-test-export-lead">
        {block.lead}
      </p>
      {block.policy.map((line) => (
        <p key={line} className="qd-muted qd-insp-lead" data-testid="qadi-test-export-policy">
          {line}
        </p>
      ))}
      {block.placeholders === undefined ? null : (
        <section data-testid="qadi-test-export-placeholders">
          <div className="qd-insp-heading">{block.heading}</div>
          <ul className="qd-export-list">
            {block.placeholders.map(({ name, rest }) => (
              <li key={name} className="qd-wrap">
                <code>{name}</code>
                {rest}
              </li>
            ))}
          </ul>
        </section>
      )}
      {block.reproduces === undefined ? null : (
        <p className={TONE_CLASS[block.reproduces.tone]} data-testid="qadi-test-export-reproduces">
          {block.reproduces.text}
        </p>
      )}
      <div className="qd-raw-json-actions">
        <button className="qd-button" type="button" data-testid="qadi-test-export-copy" onClick={copy}>
          {dockText.exportTest.copy}
        </button>
        <button className="qd-button" type="button" data-testid="qadi-test-export-select" onClick={select}>
          {dockText.exportTest.select}
        </button>
        {copied === undefined ? null : (
          <span className={TONE_CLASS[copied.tone]} data-testid="qadi-test-export-result">
            {copied.sentence}
          </span>
        )}
        {onHide === undefined ? null : (
          <button className="qd-button" type="button" data-testid="qadi-test-export-hide" onClick={onHide}>
            {dockText.exportTest.hide}
          </button>
        )}
      </div>
      <pre
        className={bounded ? "qd-raw-json qd-export-text qd-export-text--bounded" : "qd-raw-json qd-export-text"}
        tabIndex={0}
        role="region"
        aria-label={block.blockLabel}
        ref={pre}
        data-testid="qadi-test-export-text"
      >
        {block.text}
      </pre>
    </>
  );
}
