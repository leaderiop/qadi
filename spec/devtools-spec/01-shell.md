# Devtools 01 — Shell: dock + lens

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-DVT-01                                    |
> | Revision       | 0.9 (draft)                                    |
> | Effective Date | 2026-08-24                                     |
> | Status         | Draft — pending CCR                            |
> | Author         | Qadi Engineering                               |
> | Classification | Design Specification (draft)                    |
> | Change History | 0.9 (2026-12-07): the host's mount is on demand in every build but development (CCR-QD-553)<br>0.8 (2026-12-06): the form factor, the tabs and the lens note describe the island of @qadi/devtools-ui, the old text kept as blockquotes (CCR-QD-546)<br>0.7 (2026-11-24): the built lens lives in the React panel, so leaving that panel is the exit the lens-mode section names; it ends picking and clears the highlight, and the pick is kept (ARCH-127, ADR-QD-193, CCR-QD-472)<br>0.6 (2026-11-10): the inspector's "Replay in simulator" re-seeds every time, as a command on the simulation session rather than a prop (ARCH-63, BEH-QD-390, CCR-QD-405)<br>0.5 (2026-08-24): The lens is built; the gap saying it was blocked on a design change to `@qadi/react` closed, and the dock's "apart from the lens" qualifier withdrawn (CCR-QD-074)<br>0.4 (2026-08-24): The dock is built; its normative rules are BEH-QD-210 (CCR-QD-067)<br>0.3 (2026-08-24): The non-page topologies now have a data path, though still no surface (CCR-QD-066)<br>0.2 (2026-08-24): The dock recorded as one surface among several, not the only one (CCR-QD-060)<br>0.1 (2026-08-22): Initial draft from devtools design session |

---


## Form factor

An **in-page overlay dock** sliding up from the bottom of the host
application, plus an **element-picking lens** merged into its toolbar.

**Built**, the lens included (CCR-QD-073, CCR-QD-546): the dock is the **island** of `@qadi/devtools-ui`
(ADR-QD-242), mounted by the host with `mountDevtools`, `<QadiDevtools>` or `devtoolsMount` into an **open shadow root**,
and [BEH-QD-933](../behaviors/36-devtools-island.md#beh-qd-933-mountdevtools-mounts-the-dock-into-one-open-shadow-root-per-element-and-returns-a-handle)
is where its rules are normative. Two of them constrain the form: the dock **does not mount itself** — the host mounts
it, since a module whose only job is a side effect may be dropped by a bundler under `"sideEffects": false`
([BEH-QD-210](../behaviors/27-devtools-timeline.md)) — and its styling is **one adopted stylesheet inside the shadow
root**, with no style attribute string, so a strict `style-src` renders it
([BEH-QD-934](../behaviors/36-devtools-island.md#beh-qd-934-the-islands-one-stylesheet-is-adopted-falls-back-to-one-style-and-a-style-attribute-string-is-never-written)).
The dock starts as a collapsed pill and opens at the bottom by default, or at the right.

**In every build but `development` the host's mount draws nothing until the server has said yes** (CCR-QD-553,
[BEH-QD-967](../behaviors/37-devtools-presets.md#beh-qd-967-the-on-demand-mount-draws-nothing-until-the-diagnostics-route-answers-200-then-loads-the-dock-once)):
the mount the package resolves is the on-demand one, which holds only the toggle chord until a viewer presses it, asks the guarded
diagnostics route, and loads the dock's code only on an exact 200, so a viewer the server refuses never receives it. The eager mount,
with its pill at once, is the `development` condition's. The host hands the mount one `url` and the preset reads the stream and the
diagnostics from it ([BEH-QD-963](../behaviors/37-devtools-presets.md#beh-qd-963-the-client-preset-gives-one-url-the-stream-the-merge-the-diagnostics-reading-and-the-role-graph-and-the-options-are-seventeen)).

> Superseded 2026-12-06 (CCR-QD-546): "**Built**, the lens included (CCR-QD-073): `DevtoolsDock` in
> `@qadi/devtools/react` is the dock … its styling is **inline objects**, because this repository has no CSS pipeline
> and an injected `<style>` would need exactly the import-time side effect the first rule forbids." The React component
> was replaced by the island, and the shadow root gives the isolation the inline objects gave, so a stylesheet needs no
> pipeline: it is one constant text.

**This is one surface, not the only one.** The dock presupposes a browser page
running the host application, and
[00-overview.md](./00-overview.md#environments--one-ui-several-topologies)
records three deployments where that does not hold — a backend-only service, a
serverless function, a replicated server. Their decisions are now *reachable* —
`/__decisions` serves them and `ingest` merges several processes into one
timeline — but a dock has nowhere to run, so they need a second shell.
[ADR-QD-049](../decisions/049-the-second-shell-is-a-cli.md) decided that shell is
a **CLI**, and it is not written. None of this document applies to those. What survives across all of
them is the **data plane** (`DecisionSink`, the wire form, the feed) and the
vocabulary rules; the dock is the presentation for the topologies that have a
page.

Rejected shells (kept as wireframes for the record):
- *Spine* — persistent timeline left, feature canvas right;
- *Dual lane* — server column / client column with hydration drawn across;
- *Lens-only* — popover-first with no full dock.

The dock won for familiarity (browser-devtools muscle memory) and because
the unified stream lives in the data (the pair concept), not the layout;
the dual-lane layout hard-codes one debugging posture. The lens survived as
a mode, not a shell.

## Dock anatomy

- **Toolbar**: product mark, SRV/CLI legend, live/paused indicator,
  element-pick (lens) toggle, clear.
- **Tabs**: Log · Inspector · Changes · Policies · Roles · Services · Simulator · Pins · Guards, a `tablist` with roving focus
  ([BEH-QD-941](../behaviors/36-devtools-island.md#beh-qd-941-the-tabs-are-a-tablist-with-roving-focus-and-arrow-keys)).
  All nine are built.

> Superseded 2026-12-06 (CCR-QD-546): "Tabs: Log · Inspector · Policies · Roles · Simulate · Services · React. Log and
> Inspector are built; the tab model is data-driven so the rest are additions rather than a rewrite." The seven are
> built, Services and Simulator swapped places, and the React tab is `Guards`, which also links a guard to its decision.
- **Body**: the active screen (02-screens.md).

## Lens mode

Toggling the crosshair enters element-picking mode over the host page:

- gates (`<Can>` / `<Cannot>`) and hook-driven elements are hoverable;
- picking one shows a popover: which gate, its verdict, the top of its
  explanation tree (pass/fail per node), and "Open in inspector →";
- opening the inspector exits lens mode and selects that decision.

The React panel's "highlight" action is the inverse mapping: from a gate in
the tree to its DOM element.

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-546).** The island's lens is a toolbar toggle that works from every tab, so a
> tab switch no longer ends picking and a pick's popover and highlight outlive it
> ([BEH-QD-949](../behaviors/36-devtools-island.md#beh-qd-949-the-lens-is-a-toolbar-toggle-that-works-from-every-tab)).
> An Effect UI gate has no node of its own, so it is listed as not locatable and drawn no box
> ([BEH-QD-954](../behaviors/36-devtools-island.md#beh-qd-954-an-effect-ui-gate-renders-no-marker-so-the-lens-lists-it-as-not-locatable)).
> The note below is the history.
>
> **Noted 2026-11-24 (ADR-QD-193, CCR-QD-472).** The built lens lives in the React
> panel, so leaving that panel is the exit this section names for lens mode: a tab
> switch, or any other unmount, ends picking, clears the highlight and detaches the
> document listeners, and the pick is kept, because a screen's choice survives
> leaving the screen and returning to it
> ([INV-QD-107](../invariants.md#inv-qd-107-a-screen-never-changes-what-it-shows-without-the-reviewer)).
> A highlight is an act, so it is not drawn again on the return, and the picked row
> is marked again without a second scroll
> ([BEH-QD-738](../behaviors/28-devtools-screens.md#beh-qd-738-leaving-the-react-panel-ends-picking-and-clears-the-highlight-and-the-pick-is-kept)).

**Built** ([ADR-QD-053](../decisions/053-a-gate-can-be-found.md), CCR-QD-073).
The design change this gap named is the one that was made: `@qadi/react` gained
an opt-in registry of live gate instances, each carrying the marker element
React's ref filled in. It still touches no DOM — measuring, drawing and
hit-testing are `@qadi/devtools`'s `react/Lens.ts`. The marker is
`display: contents`, so it generates no box and changes no layout, and with
`instrument` off there is no marker and no registration at all.

The original note, kept because half of it is still the design:

> **Gap.** Both directions of the lens need something `@qadi/react` does not
> have: a registry of live gate instances and a handle on their DOM nodes. The
> package never touches the DOM, and `Atom.family` keys structurally so several
> `<Can>` on one policy are a single atom — see
> [02-screens.md §7](./02-screens.md#7-react-panel-client-only). Lens mode is
> therefore blocked on a design change to `@qadi/react`, not on devtools work.

The structural keying is still true and is still why the panel is keyed by
question. What did not follow is that instances are unobtainable: the *atom
layer* cannot distinguish them, and a component knows perfectly well that it
exists.

## Cross-links (must all be wired)

- log row → inspector (selects that evaluation)
- inspector → "Replay in simulator" (re-seeds subject + check, every time: a command on the simulation session, not a prop — BEH-QD-390)
- lens popover → inspector
- React panel gate → lens highlight
- pair badge (⇅) → the paired row, either direction
