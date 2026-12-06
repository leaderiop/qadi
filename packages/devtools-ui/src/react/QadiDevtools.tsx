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
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { mountDevtools } from "../MountDevtools.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "../Options.ts";

/** What `<QadiDevtools>` takes: the island's own options, as props. */
export type QadiDevtoolsProps = MountDevtoolsOptions;

/** Mounts the Qadi devtools dock inside this component's place in the page. */
export function QadiDevtools(props: QadiDevtoolsProps) {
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
