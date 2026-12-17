---
"@qadi/devtools": minor
---

No dock word is written in place: `dockText` gains two groups, `panels` and `views` (INV-QD-478, ADR-QD-246, ADR-QD-248). `dockText.panels` holds every word the shell, the Log, the Inspector, the Policies, Roles, Services, Guards and Simulator panels and the guard popover spelled in their own source, and `dockText.views` the sentences, labels and accessible names the island's `state/` modules composed (the announcer's, the strip's, the what-if table's, the guard popover's), so a CLI or an MCP server reads the same words as the dock. Each text is the one the dock drew before, moved, except where a correction below says otherwise.

Corrections the keyboard journeys found: every dock button label reads in sentence case; a matrix cell's accessible name (`matrixText.cellName`) leads with the visible verdict word, `ALLOW` or `DENY`, and an owing allow's duties follow it, so the name contains the label a speech user reads off the screen; the Log's counts line groups thousands as the tab does; and a Log that has heard from its source and holds no decision says it is waiting until the Silent card.

Upgrade: `dockText.diff.unavailable.full`, the sentence the `Diff` segment's `title` carried, is removed, because the segment now carries its sentence once, by `aria-describedby`; a host that read it reads `dockText.diff.unavailable.visible` instead. Three `cliText.refusals` sentences end with their fix, visible to a script that matches them: `redirected` (`; pass the URL the redirect leads to`), `startup.headersLine` (`; write the line as Name: value, or delete it`) and `startup.headerFlag` (`; pass it as --header 'Name: value'`). `useDiagnosticsStatus`, which no barrel exported, is removed.

The Log's pause toggle keeps one name: `dockText.log.live` and `dockText.log.paused` are replaced by `dockText.log.pause` (`Pause`), and `aria-pressed` alone says whether the Log is paused.
