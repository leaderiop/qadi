/**
 * The diagnostics poll's status as the two screens that read it say it: a quiet note while it has not
 * sampled, and the stop card once it stopped (ADR-QD-242, DVISL-05, DVISL-06).
 *
 * A stop turns a live-looking screen stale with no action by the reviewer, so it is said once, with the way
 * out, while `Starting` is the expected first moment and stays plain text. The stop's one sentence is the dock
 * root's alert region's; the card is not live, and the reason stays in its collapsed block (T-122-76).
 */
import type { ReactElement } from "react";
import type { DockModel } from "@qadi/devtools";
import { diagnosticsStopCardOf } from "../../state/StopCard.ts";
import { useStore } from "../Store.ts";
import { StoppedBox } from "./StoppedBox.tsx";

const STARTING_LEAD = "Waiting for the first sample.";
const STARTING_BODY =
  "Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.";

/** The note and the card for the model's diagnostics status; nothing while it is off or live. */
export function DiagnosticsNotice({ model }: { readonly model: DockModel }): ReactElement {
  const { status } = useStore(model.diagnostics);
  const stop = diagnosticsStopCardOf(status);
  return (
    <>
      {status._tag === "Starting" && (
        <div className="qd-card qd-wrap" data-testid="qadi-diagnostics-starting">
          <strong>{STARTING_LEAD}</strong> {STARTING_BODY}
        </div>
      )}
      {stop !== undefined && <StoppedBox view={stop} onRestart={() => model.diagnostics.restart()} />}
    </>
  );
}
