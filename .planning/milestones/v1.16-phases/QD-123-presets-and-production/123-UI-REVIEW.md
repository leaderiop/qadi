# Phase 123 — UI Review

**Audited:** 2026-12-07
**Baseline:** 123-UI-SPEC.md (approved 2026-12-07), and through it 122-UI-SPEC.md
**Screenshots:** not captured (code-only audit by constraint; runtime evidence is the e2e specs and plan 21's `pnpm check:pr` record, all 19 steps exit 0)
**Interaction captures:** off (workflow.ui_interaction_capture is false); interaction findings are code- and spec-derived

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | No pre-activation copy, as the contract requires. On the Next production page the Guards and Lens state does not match the contract's words: it shows `guards 0` and an enabled Lens, where the contract says `no guard registry` and disabled. |
| 2. Visuals | 3/4 | The dormant, probing and refused states draw nothing, and the dock opens Expanded at once. The two newsroom examples show different production Guards states for the same configuration. |
| 3. Color | 4/4 | No token or colour was added. The 122 dead `--qd-flash-color` rule is gone. |
| 4. Typography | 4/4 | Weights are only 400 and 600 (the 122 `700` is gone). The phase adds no text role. |
| 5. Spacing | 3/4 | The pill's inset is a raw `16px`, where the contract names `--qd-space-lg`. Raw px values remain in the stylesheet. |
| 6. Experience Design | 3/4 | The state machine, the focus rule and the subject teardown are fully covered. The lens geometry is no longer proven in production, the Next lens state differs from the contract, and a 10-frame focus cap can silently skip focus. |

**Overall: 20/24** (the 122 phase scored 16/24)

---

## Top 3 Priority Fixes

1. **WARNING: the Next production page shows an enabled Lens over an empty registry, where the contract says disabled with the reason `no guard registry`.**
   - Cause: with `instrument` off, the provider still hands an empty registry, so the strip reads `guards 0` and the toggle is live. The effect-ui production page instead says there is none (`examples/effect-ui-newsroom/e2e/devtools.spec.ts:156`).
   - Impact: the same build mode gives two different screens, and a viewer can arm a lens that can never find a marker.
   - Fix, either of two: have `QadiProvider` hand no registry when `instrument` is false, so the 122 disabled-with-reason state shows; or amend the UI-SPEC example row to `guards 0, lens enabled, no marker` and record it as decided. Plan 17's own deviation 1 flags this for the owner.
2. **WARNING: no production e2e proves the lens geometry.**
   - Cause: `examples/nextjs-newsroom/e2e/lens.spec.ts` now asserts only the uninstrumented state. Geometry moved to `e2e/dev/lens-geometry.spec.ts`, a development build only.
   - Impact: a regression in how the lazily loaded chunk measures a `display: contents` marker would pass the gate. The plain page's production backstop (`production.spec.ts:106`) proves the overlay is styled, not that it is placed correctly.
   - Fix: add one plain-page production spec that picks the plain page's marker and asserts the box rect equals the `Range` rect.
3. **WARNING: the pill inset is off-token.**
   - `Stylesheet.ts:97` writes `.qd-pill { right: calc(16px + …); bottom: calc(16px + …); max-width: calc(100vw - 32px) }`, while the 123 spacing table names `--qd-space-lg` as the pill's inset after a lazy load.
   - Fix: use `calc(var(--qd-space-lg) + env(safe-area-inset-right))` and `calc(100vw - 2 * var(--qd-space-lg))`.

Further recommendations (minor):

4. `mount/Eager.ts:19`: `FOCUS_FRAMES = 10` (marked `shortcut:`). On a slow first draw the selected tab is never focused, and nothing reports it. Wait for the tab through a `MutationObserver` on the root, or the renderer's first commit, instead of counting frames.
5. `dock/Renderer.tsx:56-60`: every production dock carries `data-qadi-renderer="qadi-dock-renderer"`, a gate sentinel in shipped DOM. It is harmless and goes through `setAttribute` rather than style, but it is visible in the inspector. A comment already says why; consider a less product-looking value.
6. `examples/nextjs-newsroom/src/client/HydrationDrops.tsx:16` uses an inline `style={{…}}`. This is fine for the Next demo, but anyone copying it to a strict-CSP page (the plain page's rule) breaks the policy. Move it to the example's `theme.ts`, as the rest of the Shell does.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Pre-activation, probe and refusal copy: none, as required. `mount/OnDemand.ts` renders nothing before the 200 and prints nothing. `onLoad` is the only channel (`report`, line 88), and a host callback that throws is swallowed (`catchCause`).
- The dock's `Refused 403` card replaces the Next host note (`Dock.tsx` and `DockMount.tsx` deleted, −196 lines). One explanation in one place, as the contract decided.
- `{environment}` from the wire reaches cards 6 and 7 through `DockModel.ts:540` (`supplied.log?.environment ?? ELSEWHERE_ENVIRONMENT`), with the fallback the contract specifies. The empty card wraps (`Stylesheet.ts:180`, `overflow-wrap: anywhere`). The strip's rendering of the label was not traced: not verified.
- WARNING: the Next production Guards and Lens state reads `guards 0` and enabled, where the UI-SPEC example row promises 122's `no guard registry`, disabled with a reason (123-17-SUMMARY deviation 1). Priority fix 1.

### Pillar 2: Visuals (3/4)
- The Dormant mount has no shadow content and no pill. This is asserted in all three examples' production specs (plain `production.spec.ts:17`, Next `production.spec.ts`, effect-ui `devtools.spec.ts:176`).
- `mountOpened` opens before the first render, so no pill flashes on a lazy open (`Eager.ts:30-38`). This matches "appears Expanded directly".
- Collapse after a load shows the 122 pill. The chord toggles with no new probe (`OnDemand.test.ts:202`).
- WARNING: the two newsroom production pages look different in the same build mode (Next shows `guards 0`; effect-ui shows "no registry"). The cross-example inconsistency is visible to anyone comparing the two.

### Pillar 3: Color (4/4)
- No colour, token or accent use was added. `git diff` against the base touches only `Renderer.tsx` in `dock/` (one attribute) and not `styles/`.
- The 122 dead `--qd-flash-color` rule no longer exists (grep: 0 hits).
- The deny colour is reserved for the verdict, as before. The examples add no colour.

### Pillar 4: Typography (4/4)
- `font-weight` across the stylesheet is 400 ×2 and 600 ×26. The 122 `700` defect is gone.
- The phase adds no role. `HydrationDrops` uses 12px monospace, matching Body.

### Pillar 5: Spacing (3/4)
- The 123 spacing table names `--qd-space-lg` for the pill inset, but `Stylesheet.ts:97` writes raw `16px` and `32px`. Priority fix 3.
- The stylesheet still holds many raw px values (1px ×28, 4px ×10, 2px ×7, 3px ×4 on lens outlines and the selected-row bar, 16px ×5). `var(--qd-space-*)` is now used 66 times, a large improvement on 122.
- The dormant mount occupies 0px and the dock overlays, so there is no host layout shift. Pinned by `island.spec.ts` "leaves the page's scroll height alone".

### Pillar 6: Experience Design (3/4)
- **State machine.** `OnDemand.ts:68` has Dormant, Probing, Loading and Loaded. A chord pressed outside Dormant is ignored (line 157), so one probe is in flight (`OnDemand.subject.test.ts:127`). Superseded answers are dropped by `activation` numbering, and no 200 is cached.
- **Failures.** A chunk failure returns to Dormant and re-arms (`openWith`'s `onError`), pinned by `OnDemand.test.ts:134`. Without a `url`, the chord and `open()` do nothing (`:155`). `open()` is idempotent on an open dock (`:226`).
- **Focus.** The rule is implemented through open shadow roots (`deepActiveOf`) and covered by three unit tests (`OnDemand.subject.test.ts:323-343`) and two production e2e tests (`plain-page/e2e/production.spec.ts:160,174`).
- **Subject change.** All five rows of the contract's table have a test (`SubjectRebuild.test.ts`, eight cases for development; `OnDemand.subject.test.ts:210-272` for production).
- **Strict CSP.** Cases 1 to 3 each have a named spec (`production.spec.ts:73,85,125,145`), plus a lens backstop (`:106`).
- WARNING: the Next lens enabled-over-nothing state (fix 1); lens geometry not proven in production (fix 2); the frame-count focus cap (recommendation 4).
- Plan 17 left two `/__decisions/backlog` specs red. Plan 21's `check:pr` is green, with `e2e/dev/decision-backlog.spec.ts` added, so this is resolved by moving the specs into the development project.

Registry audit: not applicable (no `components.json`; the UI-SPEC declares no third-party registry).

---

## Files Audited
- packages/devtools-ui/src/mount/OnDemand.ts, mount/Eager.ts, dock/Renderer.tsx, styles/Stylesheet.ts
- packages/devtools/src/model/DockModel.ts, Explanation.ts (diff), DiagnosticsWire.ts
- packages/devtools-ui/test/OnDemand.test.ts, OnDemand.subject.test.ts, SubjectRebuild.test.ts (titles)
- examples/nextjs-newsroom/src/ui/Shell.tsx, src/client/HydrationDrops.tsx, e2e/* (diff and titles)
- examples/effect-ui-newsroom/src/ui/Devtools.ts, e2e/devtools.spec.ts
- examples/plain-page/e2e/production.spec.ts, csp-and-modal.spec.ts, keyboard.spec.ts
- 123-UI-SPEC.md, 123-17-SUMMARY.md, 122-UI-REVIEW.md
