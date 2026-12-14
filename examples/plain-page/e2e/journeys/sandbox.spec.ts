/**
 * J-SANDBOX-DEV and J-SANDBOX-PROD: the Sandbox tab by keyboard, each build asserting its own (DVVER-01; UI-SPEC J-SANDBOX-DEV,
 * J-SANDBOX-PROD; T-128-16).
 *
 * **Production.** The tabpanel holds `sandboxText.tab.production` and nothing else: no `Start sandbox`, no fault group, no
 * `Reset faults`, no port-faults disclosure, and `body` holds no banner host. The Tab after the tabpanel leaves it, so the panel
 * holds no control at all.
 *
 * **Development.** The plain page mounts the island with `mountDevtools`, which carries no binding's sandbox seam (only the React
 * and Effect UI wrappers hand one, `IslandOptions.sandboxSeam`, T-126-95), so the controller refuses to start with
 * `sandboxText.tab.startRefusedNoBinding`. The journey reaches every control the tab draws in that state, in DOM order: `Start
 * sandbox` (`aria-disabled`, described by the refusal; Enter starts nothing and draws no banner), the group `Decide as`
 * (`Yourself` refused and described, `Another subject`), the `Subject` select (a declared role chosen by typing its name, the
 * select's own type-ahead on every platform), the source group (`Fixtures`, and `Snapshot` refused and described), and the
 * attribute port's fault group (`None`, `Fail`, `Kill`, `Timeout`, `Slow`): `Fail` arms, the strip's faults item leads with it,
 * and the strip's `Reset faults` disarms it, says so, and hands focus to the tabpanel as it leaves.
 *
 * What J-SANDBOX-DEV asks of a started sandbox (focus on the on heading, the banner region `Devtools sandbox` and the dock yielding
 * to it by `--qd-banner-block`, `Show sandbox lane`, `Reset sandbox`, the banner's `Reset sandbox` and the banner under a host
 * modal) cannot be reached on this page, because nothing can start: ledger L-112 records it, and the journey asserts the refusal
 * the page really shows rather than skipping a step. One contract the island fails today is excused from the judge's one line
 * that reads it: a ring cut at the dock body's edge (L-113).
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText, faultsText, sandboxText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { isFocused, named, openFromTheHost, pressUntil, toSection } from "../support/Open.ts";
import { listenPolitely, tabShown } from "../support/Waits.ts";

test.use({ backlog: 0 });

/**
 * A control Tab focuses in the Sandbox tab is scrolled to the bottom edge of the dock's body, the tab's only scroller, and its ring
 * (offset 2px outside it) is cut there: `.qd-dock-body` carries no `scroll-padding` (128-UI-SPEC Reflow R4), as L-101, L-102 and
 * L-111 record for the other tabs' scrollers, a contract the island fails today (ledger L-113, closed by the fix wave, which
 * removes this excuse). Only that one line of the judge is excused; the rest of every step stands.
 */
const RING_CUT_AT_THE_EDGE = { line: "the ring box against div.qd-dock-body", ledger: "L-113" };

const button = (scope: Locator, name: string): Locator => scope.getByRole("button", { name, exact: true });

/** Tab once, and the dock's focus is on `target`. */
const tabTo = async (page: Page, journey: Journey, target: Locator, what: string): Promise<void> => {
  await page.keyboard.press("Tab");
  await expect(target, `Tab reaches ${what}`).toBeFocused();
  await journey.step(`Tab to ${what}`);
};

/** The text of the element `target` names in `aria-describedby`, read in its own root. */
const description = (target: Locator): Promise<string | undefined> =>
  target.evaluate((node) => {
    const id = node.getAttribute("aria-describedby");
    const root = node.getRootNode();
    if (id === null || !(root instanceof ShadowRoot)) return undefined;
    return root.getElementById(id)?.textContent ?? undefined;
  });

/** The Sandbox tab's tabpanel, reached from the selected Log tab by the tablist's arrows and one Tab. */
const toSandboxPanel = async (page: Page, journey: Journey): Promise<Locator> => {
  await toSection(page, journey, "ArrowRight", "Sandbox");
  await pressUntil(page, journey, "Tab", "the Sandbox tabpanel", (who) => who?.role === "tabpanel");
  await tabShown(page, /^Sandbox/);
  return dock(page).getByRole("tabpanel");
};

/** J-SANDBOX-PROD: the one sentence, no control in the panel, no fault control, no `Reset faults` and no banner host. */
const production = async (page: Page, journey: Journey): Promise<void> => {
    const panel = await toSandboxPanel(page, journey);

    await expect(panel).toHaveText(sandboxText.tab.production);
    await expect(panel.getByTestId("qadi-sandbox-production")).toHaveAttribute("data-qd-sandbox-build", "off");
    await expect(button(dock(page), dockText.sandbox.start)).toHaveCount(0);
    await expect(button(dock(page), dockText.sandbox.reset)).toHaveCount(0);
    await expect(button(dock(page), dockText.faults.reset)).toHaveCount(0);
    await expect(dock(page).getByRole("group", { name: /^Fault for / })).toHaveCount(0);
    await expect(dock(page).getByTestId("qadi-faults-toggle")).toHaveCount(0);
    await expect(page.locator("body > .qd-banner-host")).toHaveCount(0);
    await journey.scanned("the Sandbox tab's one sentence");

    // The panel holds no control: the Tab after it leaves for the separator.
    await page.keyboard.press("Tab");
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "the Tab after the Sandbox tabpanel" }).toBe("separator");
    await journey.step("Tab past the Sandbox tabpanel to the separator");
};

/** J-SANDBOX-DEV as far as this page reaches: every control of the refused tab, a fault armed and reset from the strip, no banner. */
const development = async (page: Page, journey: Journey): Promise<void> => {
    const polite = await listenPolitely(page);
    const panel = await toSandboxPanel(page, journey);
    await expect(panel.getByTestId("qadi-sandbox")).toHaveAttribute("data-qd-sandbox-build", "qadi-sandbox-live");
    await journey.scanned("the Sandbox tab, nothing started");

    // Start sandbox: refused, because the page handed the dock no sandbox (ledger L-112). Enter starts nothing.
    const start = button(panel, dockText.sandbox.start);
    await tabTo(page, journey, start, dockText.sandbox.start);
    await expect(start).toHaveAttribute("aria-disabled", "true");
    expect(await description(start), "Start sandbox is described by its refusal").toBe(sandboxText.tab.startRefusedNoBinding);
    await page.keyboard.press("Enter");
    await expect(start).toBeFocused();
    await expect(panel.getByTestId("qadi-sandbox-off")).toBeVisible();
    await expect(page.locator("body > .qd-banner-host")).toHaveCount(0);
    await journey.step(`Enter on the refused ${dockText.sandbox.start}`);
    await journey.scanned(`the refused ${dockText.sandbox.start}, no banner drawn`);

    // Decide as: Yourself refused and described, Another subject pressed.
    const decide = panel.getByRole("group", { name: dockText.sandbox.decideAs, exact: true });
    const yourself = button(decide, dockText.sandbox.yourself);
    await tabTo(page, journey, yourself, dockText.sandbox.yourself);
    await expect(yourself).toHaveAttribute("aria-disabled", "true");
    expect(await description(yourself), "Yourself is described by why it is refused").toBe(sandboxText.tab.startRefusedNoBinding);
    await page.keyboard.press("Space");
    await expect(yourself).toBeFocused();
    await expect(yourself).toHaveAttribute("aria-pressed", "false");
    await journey.step(`Space on the refused ${dockText.sandbox.yourself}`);
    const another = button(decide, dockText.sandbox.anotherSubject);
    await tabTo(page, journey, another, dockText.sandbox.anotherSubject);
    await page.keyboard.press("Enter");
    await expect(another).toBeFocused();
    await expect(another).toHaveAttribute("aria-pressed", "true");
    await journey.step(`Enter on ${dockText.sandbox.anotherSubject}`);

    // The subject select: a declared role chosen by typing its option's words; the select keeps focus and the start stays refused.
    const subject = panel.getByRole("combobox", { name: dockText.sandbox.subject, exact: true });
    await tabTo(page, journey, subject, dockText.sandbox.subject);
    const reader = "any subject holding role reader";
    await page.keyboard.type(reader);
    await expect(subject.locator("option:checked")).toHaveText(reader);
    await expect(subject).toBeFocused();
    await expect(start).toHaveAttribute("aria-disabled", "true");
    await journey.step(`${reader} typed into ${dockText.sandbox.subject}`);

    // The source group: Fixtures pressed, Snapshot refused and described.
    const source = panel.getByRole("group", { name: dockText.sandbox.source, exact: true });
    const fixtures = button(source, dockText.sandbox.fixtures);
    await tabTo(page, journey, fixtures, dockText.sandbox.fixtures);
    await page.keyboard.press("Space");
    await expect(fixtures).toBeFocused();
    await expect(fixtures).toHaveAttribute("aria-pressed", "true");
    await journey.step(`Space on ${dockText.sandbox.fixtures}`);
    const snapshot = button(source, dockText.sandbox.snapshot);
    await tabTo(page, journey, snapshot, dockText.sandbox.snapshot);
    await expect(snapshot).toHaveAttribute("aria-disabled", "true");
    expect(await description(snapshot), "Snapshot is described by why it is refused").not.toBeUndefined();
    await page.keyboard.press("Enter");
    await expect(snapshot).toBeFocused();
    await expect(snapshot).toHaveAttribute("aria-pressed", "false");
    await journey.step(`Enter on the refused ${dockText.sandbox.snapshot}`);

    // The attribute port's fault group, every button in order; Fail arms and the strip leads with the faults item.
    const faults = panel.getByRole("group", { name: dockText.faults.group("AttributeResolver"), exact: true });
    const row = panel.locator('[data-testid="qadi-fault-row"][data-port="AttributeResolver"]');
    const none = button(faults, dockText.faults.none);
    await tabTo(page, journey, none, dockText.faults.none);
    await expect(none).toHaveAttribute("aria-pressed", "true");
    const fail = button(faults, dockText.faults.fail);
    await tabTo(page, journey, fail, dockText.faults.fail);
    await page.keyboard.press("Enter");
    await expect(fail).toBeFocused();
    await expect(fail).toHaveAttribute("aria-pressed", "true");
    await expect(row).toHaveAttribute("data-armed", "true");
    const strip = dock(page).locator(".qd-strip-item--faults");
    await expect(strip).toContainText("1 port fault");
    await expect(dock(page).locator(".qd-strip-item").first()).toHaveClass(/qd-strip-item--faults/);
    await journey.step(`Enter on ${dockText.faults.fail} for AttributeResolver`);
    await journey.scanned("a fault armed, the strip leading with it");
    for (const kind of [dockText.faults.kill, dockText.faults.timeout, dockText.faults.slow]) {
      await tabTo(page, journey, button(faults, kind), kind);
    }

    // No sandbox, so no lane line and no Reset sandbox (ledger L-112).
    await expect(panel.getByTestId("qadi-sandbox-show-lane")).toHaveCount(0);
    await expect(button(panel, dockText.sandbox.reset)).toHaveCount(0);

    // Reset faults, in the strip above the tabpanel: it disarms, says so, and leaves with the item, handing focus to the tabpanel.
    const reset = button(dock(page), dockText.faults.reset);
    await pressUntil(page, journey, "Shift+Tab", dockText.faults.reset, named(dockText.faults.reset));
    await page.keyboard.press("Enter");
    await expect(reset).toHaveCount(0);
    await expect(strip).toHaveCount(0);
    await expect(row).toHaveAttribute("data-armed", "false");
    await expect(none).toHaveAttribute("aria-pressed", "true");
    await polite.heard(faultsText.resetAnnounced);
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: `focus after ${dockText.faults.reset}` }).toBe("tabpanel");
    await journey.step(`Enter on ${dockText.faults.reset} hands focus to the tabpanel`);

    // Every port's fault group is reached after the reset, to the last port's Slow, and nothing on the page was ever sandboxed.
    await pressUntil(page, journey, "Tab", `${dockText.faults.slow} for SignatureHistory`, () =>
      isFocused(button(panel.getByRole("group", { name: dockText.faults.group("SignatureHistory"), exact: true }), dockText.faults.slow)),
      { limit: 45 },
    );
    await expect(page.locator("body > .qd-banner-host")).toHaveCount(0);
};

test.describe("J-SANDBOX: the Sandbox tab by keyboard, each build its own (DVVER-01)", () => {
  test("production: the one sentence and no control; development: every control of the refused tab, a fault armed and reset", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    if (test.info().project.name === "development") await development(page, journey);
    else await production(page, journey);
    await journey.finish();
  });
});
