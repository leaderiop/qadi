"use client";
/**
 * The React wrapper over the island: one mount point, and `mountDevtools` called on it.
 *
 * It holds no decision and draws nothing of its own (ADR-QD-242, BEH-QD-955). The dock lives in
 * the open shadow root `mountDevtools` attaches under the mount point, so a host's React tree and
 * the dock's never share a root. The component only starts the island when the point is in the page,
 * hands it each change of props, and ends it with the component.
 *
 * The mount is a layout effect, so the island is in place before the browser paints, and its cleanup
 * is the handle's `unmount`: StrictMode's mount, unmount, mount ends with one host, because the island
 * clears its record on `unmount`. Hand the dock only to a page that may see it (INV-QD-479): this
 * component decides nothing about who that is.
 *
 * Inside a `QadiProvider` it reads the provider's feed (`useProvidedDevtoolsFeed`): `gates`, `questions`,
 * `onInvalidate`, `diagnostics` and `subjectKey` come from the provider unless a prop that is not `undefined`
 * gives them, so a React host writes `<QadiDevtools url="/api" />` alone and a subject change rebuilds the dock
 * (ADR-QD-245). Outside a provider the props are the options, as before.
 */
import { useProvidedDevtoolsFeed } from "@qadi/react";
import type { ProvidedDevtoolsFeed } from "@qadi/react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { mountDevtools } from "../MountDevtools.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "../Options.ts";

/** What `<QadiDevtools>` takes: the island's own options, as props. */
export type QadiDevtoolsProps = MountDevtoolsOptions;

/** The props over the provider's feed: a prop that is not `undefined` wins, field by field. */
const overProvided = (props: QadiDevtoolsProps, provided: ProvidedDevtoolsFeed | undefined): QadiDevtoolsProps =>
  provided === undefined
    ? props
    : {
        ...props,
        gates: props.gates ?? provided.gates,
        questions: props.questions ?? provided.questions,
        onInvalidate: props.onInvalidate ?? provided.onInvalidate,
        diagnostics: props.diagnostics ?? provided.diagnostics,
        subjectKey: props.subjectKey ?? provided.subjectKey,
      };

/** Mounts the Qadi devtools dock inside this component's place in the page. */
export function QadiDevtools(ownProps: QadiDevtoolsProps) {
  const provided = useProvidedDevtoolsFeed();
  const props = useMemo(() => overProvided(ownProps, provided), [ownProps, provided]);
  const point = useRef<HTMLDivElement>(null);
  const handle = useRef<DevtoolsHandle | undefined>(undefined);
  // The props object the island was last handed, compared by identity: a re-render of the same props object configures
  // nothing, and a parent that renders again hands a new object, so `configure` runs and compares per field itself.
  const applied = useRef<QadiDevtoolsProps>(props);
  const latest = useRef<QadiDevtoolsProps>(props);

  // Declared first, so it runs first: a remount (StrictMode, `Activity`) reads the props of now.
  useLayoutEffect(() => {
    latest.current = props;
  });

  useLayoutEffect(() => {
    const node = point.current;
    if (node === null) return undefined;
    node.style.setProperty("display", "contents");
    const mounted = mountDevtools(node, latest.current);
    handle.current = mounted;
    applied.current = latest.current;
    return () => {
      handle.current = undefined;
      mounted.unmount();
    };
  }, []);

  useEffect(() => {
    if (handle.current === undefined || applied.current === props) return;
    applied.current = props;
    handle.current.configure(props);
  }, [props]);

  return <div ref={point} />;
}
