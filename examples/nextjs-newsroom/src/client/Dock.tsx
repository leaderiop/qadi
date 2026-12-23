"use client";
/**
 * The dock the pages mount: the server's stream and this page's own log in one.
 *
 * A client component of its own because a decision log is live client state, which a Server Component
 * cannot pass as a prop. The catalogue is plain data, so it crosses from `Shell.tsx`.
 */
import { QadiDevtools } from "@qadi/devtools-ui/react";
import type { QadiDevtoolsProps } from "@qadi/devtools-ui/react";
import { clientLog } from "./atoms.ts";

export const Dock = ({ catalogue }: { readonly catalogue: NonNullable<QadiDevtoolsProps["catalogue"]> }) => (
  <QadiDevtools url="/api" catalogue={catalogue} source={clientLog} />
);
