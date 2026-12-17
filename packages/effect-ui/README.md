# @qadi/effect-ui

Effect UI binding for [`@qadi/core`](https://www.npmjs.com/package/@qadi/core).
Decisions asked as queries and read through core.

```sh
pnpm add @qadi/effect-ui @qadi/core effect
```

**The guide, with examples that compile against this package, is
[`@qadi/effect-ui` on the website](https://qadi.dev/docs/packages/effect-ui/).**
The contract of each part is in
[`spec/behaviors/35-effect-ui.md`](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/35-effect-ui.md).

## What it is, and what it is not

A binding over `effect/ui`, which is `@stability unstable` and may change in a minor
release of `effect`, so this package peers `effect ~4.2.0` and not the caret range the
other packages use. A decision's state is read through `@qadi/core`'s `outcomeOf`, never
directly, so a decision being re-checked is not a decision.

**A decisions allow is presentation, never enforcement.** It decides what a page shows,
and the server still enforces every request itself (`addGuardedRoute`, `guardApi`).

**`projectFor` keeps the whole resource for a policy it cannot narrow.** A policy with a
`HasCustom` leaf or a root `ResourceRef` cannot be cut to the keys it reads, so its resource
travels whole in the entry's arguments, in page state and in the decisions POST body. Such a
resource should hold nothing the page may not see.

**An allow that owes a binding obligation is not visible.** `visibleOf` is `undefined` and
`isVisible` is `false` for it, as `gate` and `isAllowed` already read it; an advisory-only allow
still shows its fields.

**A hydrated page re-checks its seeds once it is adopted.** A seed a server rendered is a
projection, never this client's answer. A layer cannot re-check it, so every `Can` and `Cannot`
does: after the page adopts its server render, the first gate to start re-checks every hydrated
decision once (and, on a page that was not hydrated, does nothing). A page that asks only through
`decision` or `decisions`, with no gate, places `RecheckOnAdoption(h, { props: {} })` once under
its root instead; without either, the client layer warns once when a held seed is re-checked late.
Pass `onSeedSuperseded` to `decisionLayer`'s client role to hear of each seed whose verdict
changed (a throw from it is contained and logged as one warning naming the thrown value),
and list `QadiDecision` in the `invalidates` of any mutation that can change a
decision, or issue `RecheckDecisions`, to re-check on demand.

**The sandbox seam is development only, and `sandboxSeamOf(gates)` is its one public name.** The devtools
dock's Sandbox tab decides a page's `Can`, `Cannot` and `decision` entries as another subject through a seam
a client-role `decisionLayer({ gates })` registers under the `development` package condition (`#sandbox`); every other
condition resolves to an empty layer, `sandboxSeamOf` answers `undefined`, and a production bundle holds no override.
While one is set the entries are decided in its own services under a key minted for the activation, never
through `evaluate`, the decisions route or `SetSubject`, and no seed of the real subject is read for it. `QadiSubject`
stays the page's real subject for the whole sandbox: only the binding's own entries read the sandbox's key, through
`qadiReads.qadiAsking`, so list `reads: qadiReads` and pass `h.reads.qadiAsking` to the readers (`gate`, `isAllowed`,
`decisionAt`, `visibleOf`, `isVisible`), and leaving the sandbox asks the host nothing again. Its key is made with Web
Crypto, so a development page needs a secure context (`https` or `localhost`) or `enter` is refused with `KeyNotMinted`.
The guide has the page's `Yourself` limit and an example.

**On a refused page state, empty the container before mounting fresh.** `readPageState`
answers `Adopt` or `Fresh`; on `Fresh` call `container.replaceChildren()` before
`BrowserHost.mountEffect`, which appends and does not adopt what is there.
