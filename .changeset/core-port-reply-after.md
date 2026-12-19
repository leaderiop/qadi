---
"@qadi/core": minor
---

0.13: a scripted port can reply after a stated time. `PortReply` gains an `After` member, built by `PortReply.after(duration, reply)`, which delivers an answer, a failure or a die once `Effect.sleep(duration)` has elapsed on the clock, so a test under `TestClock.adjust` reads every offset and duration as an exact number: a delayed answer is not read a millisecond early and is read exactly at its duration, a delayed failure is the port's own typed error at its duration (a failed decision, never a denial) and a delayed die is a defect at its duration. The inner reply is an `Answer`, `Fail` or `Die`, enforced by the type: `Throw` is synchronous and has no time to delay, and an `After` inside an `After` would be one longer wait stated twice.

This is the primitive `@qadi/devtools`' trace view's exact numbers are pinned with, and what a later "slow port" fault will reuse. `scriptedPort` and `replyTable` deliver it for every port.

Upgrade: nothing to change for a host that scripts ports with `answer`, `fail`, `die` and `throw`. Only code that matches `PortReply`'s `_tag` exhaustively gains an `After` case, and `PortReply` is consumed by `scriptedPort` and `replyTable`, not by an application. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.
