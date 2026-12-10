---
"@qadi/devtools-ui": minor
---

**Breaking.** The dock gains an **Access** tab and the mount a seventeenth option (ADR-QD-248). `Access` sits between `Pins` and `Guards`, so the dock has ten tabs; with no policy to ask about (the catalogue names none and the Simulator holds none) it shows one card that says so and names its fix. Every word of the tab is `@qadi/devtools`' (`dockText` and the `matrixText` and `whoCanText` sentences), and a house rule, `dock-panel-words`, refuses an English word written in a panel.

`MountDevtoolsOptions`, and `devtoolsMount`'s args, gain `subjects`, the host's list of subjects (`{ list(limit) }`). The mount hands it to the model and never calls it, at mount or on a `configure`: the dock reads it only when the viewer presses `Load directory subjects`, only under the who-can grant, and a read that fails is shown as a failure, not an empty list. A `subjects` that is not a record with a `list` function is refused by name before anything moves.

Upgrade: a test or an end-to-end spec that counts or reads the dock's tabs expects ten and finds `Access` ninth, before `Guards`; a structural copy of the options type (a hand-written type that must stay equal to `MountDevtoolsOptions`) adds `readonly subjects?: SubjectDirectory | undefined`. A host that does not use the Access tab needs nothing.

`@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui` (ADR-QD-248): the Effect UI wrapper, `@qadi/devtools-ui/effect-ui`, reads the decision layer's sandbox seam through it, and a host that renders with React or a plain page installs the island without it. Upgrade: an Effect UI host already has `@qadi/effect-ui`; nothing else changes.

**Breaking.** The dock gains a **Sandbox** tab (ADR-QD-248, BEH-QD-1039): `Sandbox` sits between `Access` and `Guards`, so the dock has eleven tabs, and the tab reads `on` while a sandbox is active. It starts the sandbox from `Start sandbox`, decides as yourself on fixtures or a snapshot, lists the port faults and the held questions, and ends with `Reset sandbox`; the status strip leads with `sandbox` while it is on. Outside development the tab is one sentence and no control. Upgrade: a test or an end-to-end spec that counts the dock's tabs expects eleven.

While a sandbox is active the page carries a **sandbox banner** (ADR-QD-248, BEH-QD-1038): a region labelled `Devtools sandbox` on the top layer, outside the dock, in a shadow root of its own, with the sandbox's words and a `Reset sandbox` control, visible whether the dock is open or collapsed and over a host's `!important` rules. The dock and the lens legend start under it, and a pick's popover is held below it; the banner is gone with every way the sandbox ends. It exists only under the `development` condition and a production bundle holds no part of it. `dockText.sandbox` gains `bannerRegion`.
