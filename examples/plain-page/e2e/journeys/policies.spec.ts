/**
 * J-POLICIES: the Policies tab's rail, views, diff, replay and coverage by keyboard on 5,042 rows, in both builds (DVVER-01;
 * UI-SPEC J-POLICIES).
 *
 * The page hands what each control needs through its mount options (`src/main.ts`). Its catalogue declares `docReview`, and
 * two of its forty records were decided by two earlier revisions of that name, so choosing the declared one offers a Diff of
 * revisions with `Compare with` (two earlier ones to choose from). Its own policy, `docRead`, decides every backlog record, so
 * a draft of it loaded from the JSON view gives the diff its bound of 500 recorded questions, which runs long enough for
 * `Stop the diff`, and the replay of its 5,038 recorded decisions runs for seconds, long enough to leave the tab while it runs.
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText, impactReplayText, policyDiffText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { named, onSectionTab, openFromTheHost, pressUntil, toSection } from "../support/Open.ts";
import type { LeftOut } from "../support/Open.ts";
import { listenPolitely } from "../support/Waits.ts";

/** The plan's sentence before any question is known: the diff is still asking the records' seeds. */
const NO_QUESTIONS_YET = policyDiffText.plan({ candidates: 0, evaluations: 0, omitted: 0, causesIO: false });

/** What the draft of `docRead` (its action `read` made `write`) finds among its 500 recorded questions. */
const DRAFT_FINDS = policyDiffText.summary({ widenings: 0, narrowings: 1, failures: 0, evaluated: 500 });

/**
 * What the replay of that draft says: it asks `doc:write`, which no record answered, so none of the decisions that reproduce
 * can run under it.
 */
const REPLAY_FINDS = impactReplayText.finishedAnnouncement({ changed: 0, same: 0, calibrated: 3_602 });

/**
 * A button Tab focuses is scrolled to the edge of the explorer's scroller, and its ring (offset 2px outside it) is cut there:
 * `.qd-explorer-main` carries no `scroll-padding` (128-UI-SPEC Reflow R4), a contract the island fails today (ledger L-102,
 * as L-101 records for the Inspector's, the Pins' and the Changes' scrollers; closed by the fix wave, which removes this
 * excuse). Only that one line of the judge is excused; the rest of every step stands.
 */
const RING_CUT_AT_THE_EDGE = { line: "the ring box against div.qd-explorer-main", ledger: "L-102" };

/**
 * The `Policy JSON` textbox (160px high) is not scrolled wholly into view when Tab focuses it: Chromium reveals only its caret,
 * so its border box lies past the explorer's scroller and the viewport's bottom edge, a contract the island fails today
 * (ledger L-103, closed by the fix wave, which judges these stops again). Focus must still be on it.
 */
const JSON_BOX: LeftOut = { when: (who) => who?.tag === "textarea", ledger: "L-103" };

/** The polite region's summary of arriving records (`{n} new: {a} allowed, {d} denied`), said once the backlog has loaded. */
const RECORD_SUMMARY = /^[\d,]+ new: /;

const button = (page: Page, name: string): Locator => dock(page).getByRole("button", { name, exact: true });

/** Enter on a toggle that keeps focus, and its `aria-pressed` reads true. */
const press = async (page: Page, journey: Journey, name: string): Promise<void> => {
  await page.keyboard.press("Enter");
  await expect(button(page, name)).toBeFocused();
  await expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
  await journey.step(`Enter on ${name}`);
};

/**
 * Moves the focused `select` to its next option by keyboard. Chromium on macOS opens a select's menu on an arrow key instead
 * of moving its value (and a headless browser draws no menu), so there the option is chosen by typing its text, the select's
 * own type-ahead; elsewhere ArrowDown moves it.
 */
const nextOption = async (page: Page, select: Locator): Promise<void> => {
  const options = await select.locator("option").evaluateAll((all) => all.map((one) => ({ value: one.getAttribute("value") ?? "", text: one.textContent ?? "" })));
  const current = await select.inputValue();
  const next = options[(options.findIndex(({ value }) => value === current) + 1) % options.length];
  if (next === undefined) throw new Error("the select has no option");
  if (process.platform === "darwin") await page.keyboard.type(next.text);
  else await page.keyboard.press("ArrowDown");
  await expect(select).toHaveValue(next.value);
};

/**
 * The rail button at `index` is the selected one: it carries the selected class and `aria-current="true"`, and no other rail
 * button carries an `aria-current` (BEH-QD-1076; the class draws the forced-colours bar, the attribute states it).
 */
const railSelected = async (rail: Locator, index: number): Promise<void> => {
  await expect(rail.nth(index)).toHaveClass(/qd-rail-item--selected/);
  const count = await rail.count();
  await expect
    .poll(() => rail.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-current"))), {
      message: `rail button ${String(index + 1)} alone is aria-current="true"`,
    })
    .toEqual(Array.from({ length: count }, (_, at) => (at === index ? "true" : null)));
};

/** Enter on `Run the diff`, then the finished run's summary heading takes focus and the polite region says its sentence. */
const runToSummary = async (page: Page, journey: Journey, heard: (sentence: string) => Promise<void>, finds?: string): Promise<void> => {
  await page.keyboard.press("Enter");
  const summary = dock(page).getByTestId("qadi-diff-summary");
  await expect(summary).toBeFocused({ timeout: 30_000 });
  const sentence = (await summary.textContent()) ?? "";
  if (finds !== undefined) expect(sentence, "the diff's summary").toBe(finds);
  await heard(sentence);
  await journey.step("the finished diff's summary heading");
};

test.describe("J-POLICIES: the rail, the views, the diff, the replay and coverage by keyboard (DVVER-01)", () => {
  test("every rail policy is reached; a diff of revisions runs to its summary; a draft's diff stops back to its button, runs to its pinned summary and keeps it across another tab; a replay stops, finishes on its heading and is announced while away; coverage's source and reset", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(90_000);
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    const polite = await listenPolitely(page);
    const heard = (sentence: string): Promise<void> => polite.heard(sentence);

    await toSection(page, journey, "ArrowRight", "Policies");
    await pressUntil(page, journey, "Tab", "the Policies tabpanel", (who) => who?.role === "tabpanel");

    // The rail: each policy button, in DOM order, one Tab each.
    const rail = dock(page).getByTestId("qadi-policy-rail-item");
    const names = await rail.allTextContents();
    expect(names.length, "the rail lists the page's policies").toBeGreaterThanOrEqual(5);
    for (const [index, name] of names.entries()) {
      await page.keyboard.press("Tab");
      await expect(rail.nth(index)).toBeFocused();
      expect((await focusedInDock(page))?.label, `rail button ${String(index + 1)}`).toBe(name);
      await journey.step(`Tab to the rail's ${name}`);
    }
    // The last is the declared, never-evaluated `docReview`: the newest of its three revisions.
    expect(names.at(-1), "the declared docReview is the rail's last").toBe("docReviewnever evaluated");
    await page.keyboard.press("Enter");
    await expect(rail.last()).toBeFocused();
    await railSelected(rail, names.length - 1);
    await journey.step("Enter on the declared docReview");
    await journey.scanned("the declared docReview in the Tree view");

    // The Policy view group: Tree, JSON, Diff, each by Tab, Diff by Enter.
    const views = dock(page).getByRole("group", { name: dockText.diff.policyView });
    await expect(views).toBeVisible();
    for (const name of [dockText.diff.tree, dockText.diff.json, dockText.diff.diff]) {
      await page.keyboard.press("Tab");
      await expect(button(page, name)).toBeFocused();
      await journey.step(`Tab to ${name}`);
    }
    await expect(button(page, dockText.diff.tree)).toHaveAttribute("aria-pressed", "true");
    await press(page, journey, dockText.diff.diff);
    await journey.scanned("the Diff view of docReview's revisions");

    // Compare with: the earlier revision chosen by keyboard, then Run the diff to its summary.
    await pressUntil(page, journey, "Tab", dockText.diff.compareWith, (who) => who?.tag === "select");
    const compare = dock(page).getByRole("combobox", { name: dockText.diff.compareWith });
    await expect(compare.locator("option")).toHaveCount(2);
    await nextOption(page, compare);
    await expect(compare).toBeFocused();
    await journey.step("the next earlier revision chosen in Compare with");
    await pressUntil(page, journey, "Tab", dockText.diff.run, named(dockText.diff.run));
    await expect(dock(page).getByTestId("qadi-diff-plan")).not.toHaveText(NO_QUESTIONS_YET);
    await runToSummary(page, journey, heard);
    await journey.scanned("a diff of revisions finished");

    // A draft of docRead: its JSON, edited by keyboard and loaded.
    await pressUntil(page, journey, "Shift+Tab", "the rail's docRead", (who) => (who?.label ?? "").startsWith("docRead"));
    await page.keyboard.press("Enter");
    await railSelected(rail, 0);
    await journey.step("Enter on docRead");
    await pressUntil(page, journey, "Tab", dockText.diff.json, named(dockText.diff.json));
    await press(page, journey, dockText.diff.json);
    await journey.scanned("docRead in the JSON view");
    const json = dock(page).getByRole("textbox", { name: "Policy JSON" });
    await pressUntil(page, journey, "Tab", "Policy JSON", (who) => who?.tag === "textarea", { leftOut: JSON_BOX });
    const text = await json.inputValue();
    expect(JSON.parse(text), "Policy JSON is the shown policy's encoding").toEqual({
      _tag: "HasPermission",
      permission: { resource: "doc", action: "read" },
    });
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type(text.replace('"action":"read"', '"action":"write"'));
    await expect(json).toHaveValue(text.replace('"action":"read"', '"action":"write"'));
    await expect(json).toBeFocused();
    // Not judged beyond focus: the box lies past its scroller and the viewport (ledger L-103).
    await pressUntil(page, journey, "Tab", "load", named("load"), { leftOut: JSON_BOX });
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.diff.diff)).not.toHaveAttribute("aria-disabled", "true");
    await journey.step("Enter on load holds the draft");

    // The draft's diff: Run, then Stop the diff returns focus to Run the diff and the cancel is announced.
    await pressUntil(page, journey, "Shift+Tab", dockText.diff.diff, named(dockText.diff.diff), { leftOut: JSON_BOX });
    await press(page, journey, dockText.diff.diff);
    await pressUntil(page, journey, "Tab", dockText.diff.run, named(dockText.diff.run));
    // The plan states the bound once every record's seed is known.
    await expect(dock(page).getByTestId("qadi-diff-plan")).toContainText(
      policyDiffText.plan({ candidates: 500, evaluations: 1_000, omitted: 0, causesIO: false }),
      { timeout: 20_000 },
    );
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(button(page, dockText.diff.stop)).toBeFocused();
    await journey.step("Tab to Stop the diff while the diff runs");
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.diff.run)).toBeFocused();
    await heard(policyDiffText.cancelledAnnouncement);
    await journey.step("Enter on Stop the diff, focus back on Run the diff");

    // A run to its end: focus on its summary, and the sentence pinned.
    await runToSummary(page, journey, heard, DRAFT_FINDS);
    await journey.scanned("the draft's diff finished");

    // The same run again: its sentence equals the region's last, so the announcer empties the region for a beat before saying
    // it again, and a record summary said in that beat drops it (ledger L-104, closed by the fix wave): the backlog's one
    // summary is waited for first, so none is due while this run ends.
    await polite.heard(RECORD_SUMMARY);
    await pressUntil(page, journey, "Shift+Tab", dockText.diff.run, named(dockText.diff.run));
    const again = await listenPolitely(page);
    await runToSummary(page, journey, (sentence) => again.heard(sentence), DRAFT_FINDS);

    // Away to the Roles tab and back: the diff is the model's, so its view and its result are still there.
    await pressUntil(page, journey, "Shift+Tab", "the selected section tab", () => onSectionTab(page), { limit: 60 });
    await toSection(page, journey, "ArrowRight", "Roles");
    await toSection(page, journey, "ArrowLeft", "Policies");
    await expect(button(page, dockText.diff.diff)).toHaveAttribute("aria-pressed", "true");
    await expect(dock(page).getByTestId("qadi-diff-summary")).toHaveText(DRAFT_FINDS);

    // Replay decisions: Stop replay returns focus to its button and the cancel is announced.
    const replay = button(page, dockText.replay.run);
    await pressUntil(page, journey, "Tab", dockText.replay.run, named(dockText.replay.run), { limit: 40 });
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(button(page, dockText.replay.stop)).toBeFocused();
    await journey.step("Tab to Stop replay while the replay runs");
    // The replay over the 5,042 rows in progress, scanned with its Stop control shown; it is still running after the scan.
    await journey.scanned("a replay in progress, Stop replay shown");
    await expect(button(page, dockText.replay.stop)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(replay).toBeFocused();
    await heard(impactReplayText.cancelledAnnouncement);
    await journey.step("Enter on Stop replay, focus back on Replay decisions");

    // A replay to its end: focus on its finished heading, and the sentence pinned.
    const replayed = await listenPolitely(page);
    await page.keyboard.press("Enter");
    const replaySummary = dock(page).getByTestId("qadi-replay-summary");
    await expect(replaySummary).toBeFocused({ timeout: 60_000 });
    await expect(replaySummary).toHaveText(REPLAY_FINDS);
    await replayed.heard(REPLAY_FINDS, 60_000);
    await journey.step("the finished replay's summary heading");
    await journey.scanned("a replay finished");

    // A replay left running: away to the Roles tab before it ends and back, and the mount's polite region said its finished
    // sentence, though the panel that pressed it was gone when it ended (125 item 10's target, ledger L-60).
    await pressUntil(page, journey, "Shift+Tab", dockText.replay.run, named(dockText.replay.run));
    const away = await listenPolitely(page);
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.replay.stop)).toBeVisible();
    await pressUntil(page, journey, "Shift+Tab", "the selected section tab", () => onSectionTab(page), { limit: 60 });
    await toSection(page, journey, "ArrowRight", "Roles");
    await away.heard(REPLAY_FINDS, 60_000);
    await toSection(page, journey, "ArrowLeft", "Policies");
    await expect(dock(page).getByTestId("qadi-replay-summary")).toHaveText(REPLAY_FINDS);

    // Coverage, in the Tree view: the toggle, the `Coverage from` group, and `Reset coverage`, whose first press asks and
    // focuses `Keep coverage counts`, which keeps them and gives focus back.
    await pressUntil(page, journey, "Tab", dockText.diff.tree, named(dockText.diff.tree));
    await press(page, journey, dockText.diff.tree);
    await pressUntil(page, journey, "Tab", dockText.coverage.toggle, named(dockText.coverage.toggle));
    await press(page, journey, dockText.coverage.toggle);
    const from = dock(page).getByRole("group", { name: dockText.coverage.sourceGroup });
    await expect(from).toBeVisible();
    await journey.scanned("coverage shown in the Tree view");
    await pressUntil(page, journey, "Tab", dockText.coverage.recorded, named(dockText.coverage.recorded));
    await expect(button(page, dockText.coverage.recorded)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Tab");
    await expect(button(page, dockText.coverage.pins)).toBeFocused();
    await journey.step(`Tab to ${dockText.coverage.pins}`);
    await press(page, journey, dockText.coverage.pins);
    await expect(button(page, dockText.coverage.recorded)).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Shift+Tab");
    await expect(button(page, dockText.coverage.recorded)).toBeFocused();
    await journey.step(`Shift+Tab to ${dockText.coverage.recorded}`);
    await press(page, journey, dockText.coverage.recorded);
    await pressUntil(page, journey, "Tab", dockText.coverage.reset, named(dockText.coverage.reset));
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.coverage.keep)).toBeFocused();
    await expect(dock(page).getByTestId("qadi-coverage-confirm")).toBeVisible();
    await journey.step(`Enter on ${dockText.coverage.reset} asks, focus on ${dockText.coverage.keep}`);
    await journey.scanned(`${dockText.coverage.reset} asking, ${dockText.coverage.keep} focused`);
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.coverage.reset)).toBeFocused();
    await expect(dock(page).getByTestId("qadi-coverage-confirm")).toHaveCount(0);
    await journey.step(`Enter on ${dockText.coverage.keep}, focus back on ${dockText.coverage.reset}`);

    await journey.finish();
  });
});
