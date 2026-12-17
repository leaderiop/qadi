---
"@qadi/devtools-ui": minor
---

An Effect UI host can pause its page at a log row. `devtoolsTimeTravel(options?)` from `@qadi/devtools-ui/effect-ui` records the page into a log of 1,000 entries (`TimeTravelOptions.size` changes it) and registers its roots, and the `DevtoolsTimeTravel` service carries the pause to the dock. With it, the Inspector gains **Pause page here**: the page paints as it was when the dock first held that row, through Effect UI's frozen copy, which runs no Command, query, fetch, subscription or element mount, so nothing on a paused page can act. The status strip leads with `page paused at {time}` and a **Resume page** button, the lens is off while paused, and the page resumes on that button, a collapse, an unmount and a `subjectKey` change, one pause at a time. A host that keeps its own log composes the two with `MessageLog.fanout`, and mounts the dock in a root of its own, because pausing hides the paused root's container.

The layer resolves through the package `imports` condition `#timeTravel` to the real one under `development` and to an empty one under every other condition, so a production bundle has no pause, and a React host has none either. New names: `devtoolsTimeTravel`, `DevtoolsTimeTravel` and the type `TimeTravelOptions`. Nothing existing changes.
