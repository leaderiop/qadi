/**
 * JOB 7 ledger, E7.1 to E7.8, with the broken-run announcement and the broken-run reason block.
 *
 * Ported from `@qadi/devtools`'s `Simulator.test.tsx`, `Simulator.announce.test.tsx` and `Simulator.broke.test.tsx`, one
 * `describe` per original file. The one screen that runs an evaluation, so these tests do too: every result below comes
 * out of `simulate` rather than out of a hand-built outcome, because the claim the screen makes is about what the
 * evaluator says and a fabricated decision would prove only that the renderer agrees with the test author. The session
 * owns every run and the view forks nothing: a click hands the run to the session, which settles it a few scheduler
 * ticks later, so `run` waits on real ticks and each test reads the settled screen.
 *
 * Owner row 2 mounts the island in place of rendering `<Simulator session>`: the session a test builds from
 * `{ sightings, seed, ports }` in a scope it owns reaches the renderer as the model's `simulation`, the Simulator is a
 * `tab` (row 4), and queries are scoped into the dock's root. A disabled control is `aria-disabled` and ignores the press
 * (plan 20's owner note), where the old panel set `disabled`. The reason block's inline style is the stylesheet's
 * `.qd-stop-reason` rule, one class that both the stopped card and the broken run carry.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { vi } from "vitest";
import {
  AttributeResolver,
  Failed,
  MissingAction,
  PortReply,
  allOf,
  attributeResolverPort,
  gte,
  hasAction,
  hasAttribute,
  hasPermission,
  hasRelationship,
  hasRole,
  obligation,
  obliged,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { inAct } from "../dock/act.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { decisionRecord, failedRecord, mountOpen, obligationRecord, read } from "../support/fixtures.ts";
import { all, chip, choose, click, entryOf, maybe, mountSimulator, one, run, sighting, typeInto } from "../support/simulation.ts";
import type { MountedSimulator } from "../support/simulation.ts";

const brokenPorts = portsLayer({
  AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("the store is down"), "broken").layer,
});

const dying = portsLayer({
  AttributeResolver: Layer.effect(AttributeResolver, Effect.die(new Error("the layer exploded"))),
});

const text = (element: Element | null | undefined): string => element?.textContent ?? "";

describe("Simulator", () => {
  describe("the empty state — E7.1", () => {
    it("explains rather than showing a form nothing can run", async () => {
      const { dock } = await mountSimulator({ sightings: [] });

      assert.isNotNull(maybe(dock, "qadi-simulator-empty"));
      assert.isNull(maybe(dock, "qadi-simulator-run"));
      assert.include(text(one(dock, "qadi-simulator-empty")), "Replay in simulator");
    });
  });

  describe("running one simulation", () => {
    it("allows once the reviewer grants what the policy asks for", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasPermission(read))] });
      await chip(dock, "permissions", "doc:read");
      await run(dock);

      assert.include(text(one(dock, "qadi-simulator-result")), "ALLOW");
    });
  });

  describe("the check card", () => {
    // E7.3
    it("reports malformed resource JSON inline and keeps running", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasPermission(read))] });

      await typeInto(one(dock, "qadi-resource"), "{oops");

      assert.isNotNull(maybe(dock, "qadi-resource-error"));
      // The panel survives, and the run button still works.
      await run(dock);
      assert.isNotNull(maybe(dock, "qadi-simulator-result"));
    });
  });

  describe("the result", () => {
    // E7.4
    it("marks a result stale once the form has moved", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasPermission(read))] });
      await run(dock);
      assert.isNull(maybe(dock, "qadi-simulator-stale"));

      await typeInto(one(dock, "qadi-subject-id"), "bob");

      assert.isNotNull(maybe(dock, "qadi-simulator-stale"));
    });

    // E7.5
    it("shows an error panel and no requirement tree when the evaluation broke", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(5)))], ports: brokenPorts });

      await click(one(dock, "qadi-source-Live"));
      await run(dock);

      const result = one(dock, "qadi-simulator-result");
      assert.isNotNull(result.querySelector("[data-testid=qadi-simulator-error]"));
      assert.isEmpty(result.querySelectorAll("[data-testid=qadi-node]"));
      assert.include(text(result), "This is not a denial");
    });

    // E7.6
    it("lists duties and says no handler ran", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(obliged(obligation("audit"), hasPermission(read)))] });
      await chip(dock, "permissions", "doc:read");
      await run(dock);

      const duties = text(one(dock, "qadi-simulator-obligations"));
      assert.include(duties, "audit");
      assert.include(duties, "binding");
      assert.include(duties, "runs no obligation handler");
    });

    // E7.7: `undefined` is the top of the lattice, and rendering it as an empty list would understate a full grant into a
    // grant of nothing.
    it("renders absent visible fields as every field, and a narrowed set as the fields", async () => {
      const first = await mountSimulator({ sightings: [sighting(hasPermission(read))] });
      await chip(first.dock, "permissions", "doc:read");
      await run(first.dock);

      assert.isNotNull(maybe(first.dock, "qadi-fields-all"));
      assert.isNull(maybe(first.dock, "qadi-fields-none"));
      first.dock.handle.unmount();

      const second = await mountSimulator({ sightings: [sighting(hasPermission(read, { fields: ["title"] }))] });
      await chip(second.dock, "permissions", "doc:read");
      await run(second.dock);

      assert.strictEqual(text(one(second.dock, "qadi-fields-some")), "title");
    });

    // E6.1 / E6.2: labelled, never inferred from the number.
    it("says which clock measured the duration", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasPermission(read))] });
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-duration")), "in this browser");

      await click(dock.within.getByRole("button", "Deterministic clock"));
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-duration")), "not measured");
    });
  });

  describe("a source that cannot be honoured — C2", () => {
    it("shows Live disabled with its reason, then refuses a run once the host drops the ports", async () => {
      const policy = sighting(hasAttribute("clearance", gte(5)));
      const { dock, session } = await mountSimulator({ sightings: [policy] });
      const live = one(dock, "qadi-source-Live");
      assert.strictEqual(live.getAttribute("aria-disabled"), "true");
      assert.include(live.getAttribute("title") ?? "", "did not pass a `ports` layer");

      await inAct(() => session.setPorts(brokenPorts));
      await chip(dock, "resolver attributes", "clearance:9");
      await click(one(dock, "qadi-source-Live"));
      await inAct(() => session.setPorts(undefined));
      await run(dock);

      // Fixtures would have answered ALLOW; nothing was evaluated instead.
      assert.isNull(maybe(dock, "qadi-simulator-result"));
      const refused = text(one(dock, "qadi-simulator-refused"));
      assert.include(refused, "Live");
      assert.include(refused, "`ports` layer");
      assert.include(text(one(dock, "qadi-simulator-cost")), "would be refused");
    });
  });

  describe("the cost line is the cost — C7", () => {
    it("states what it runs, with pairs off and on, and warns before a live sweep", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(allOf([hasRole("a"), hasRole("b")]))], ports: brokenPorts });
      await chip(dock, "roles", "a");
      await chip(dock, "roles", "b");
      const stated = (): number => Number(/runs (\d+) evaluations/.exec(text(one(dock, "qadi-simulator-cost")))?.[1]);
      const ranCount = (): number => Number(/of (\d+) evaluations/.exec(text(one(dock, "qadi-whatif-count")))?.[1]);

      const off = stated();
      await run(dock, "qadi-simulator-sweep");
      assert.strictEqual(ranCount(), off);

      await click(one(dock, "qadi-simulator-pairs"));
      const on = stated();
      assert.isAbove(on, off);
      await run(dock, "qadi-simulator-sweep");
      assert.strictEqual(ranCount(), on);

      // Before the sweep, never after it.
      assert.include(text(one(dock, "qadi-simulator-cost")), "in this process");
      await click(one(dock, "qadi-source-Live"));
      assert.include(text(one(dock, "qadi-simulator-cost")), "against your live resolvers");
    });
  });

  describe("a run left behind — C4", () => {
    it("is dropped when the policy changes while it runs", async () => {
      // The resolver waits on a latch the test opens after the switch, so the run is known to be in flight when the policy
      // changes and to be released after, however loaded the machine is.
      let release: () => void = () => undefined;
      const latch = new Promise<void>((resolve) => {
        release = resolve;
      });
      const asked = { value: false };
      const slowPorts = portsLayer({
        AttributeResolver: Layer.succeed(AttributeResolver, {
          name: "slow",
          resolve: () =>
            Effect.sync(() => void (asked.value = true)).pipe(
              Effect.andThen(Effect.promise(() => latch)),
              Effect.as(9),
            ),
        }),
      });
      const { dock } = await mountSimulator({
        sightings: [sighting(hasAttribute("clearance", gte(5))), sighting(hasRole("x"))],
        ports: slowPorts,
      });
      await click(one(dock, "qadi-source-Live"));
      await click(one(dock, "qadi-simulator-run"));
      await inAct(() => vi.waitFor(() => assert.isTrue(asked.value)));
      await choose(one(dock, "qadi-simulator-policy"), "1");
      release();
      // The scheduler hops a stale result would need after the resolver returns are ordered, not timed.
      await inAct(async () => {
        for (let tick = 0; tick < 10; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
      });

      assert.isNull(maybe(dock, "qadi-simulator-result"));
      // And the buttons are not left disabled by the run that never reported.
      assert.notStrictEqual(one(dock, "qadi-simulator-run").getAttribute("aria-disabled"), "true");
    });
  });

  // The chip rules (attribution, duplicates, refusals, replacement) are the session's, and are proved there
  // (SimulationSession.test.ts). What only a render can show is the wiring: one chip per card reaches the session, and its
  // refusal comes back to the buffer that typed it.
  describe("the fixtures as the codec writes them — C5, C6", () => {
    it("adds a chip to each card, shows a string value faithfully, and shows a refusal", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasRelationship("org:admin"))] });

      await chip(dock, "subject attributes", 'level:"7"');
      assert.include(text(one(dock, "qadi-subject-attributes")), 'level="7"');

      // `signatures` has a control, which a replay's "yours to supply" points at.
      await chip(dock, "signatures", "approved:doc-1");
      assert.include(text(one(dock, "qadi-signatures")), "approved:doc-1");
      await chip(dock, "signatures", "approved:doc-1");
      assert.include(text(one(dock, "qadi-signatures-error")), "already there");
    });

    it("shows why a blank commit adds nothing, rather than ignoring it", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasRole("a"))] });
      await chip(dock, "roles", "   ");
      assert.include(text(one(dock, "qadi-roles-error")), "nothing to add");
    });
  });

  describe("the what-if table", () => {
    it("runs a sweep and names the node that flipped", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(allOf([hasRole("a"), hasRole("b")]))] });
      await chip(dock, "roles", "a");
      await chip(dock, "roles", "b");
      // The sweep honours the toggle: pairs are off by default, so a pair row is asked for.
      await click(one(dock, "qadi-simulator-pairs"));
      await run(dock, "qadi-simulator-sweep");

      const rows = all(dock, "qadi-whatif-row");
      assert.strictEqual(rows.length, 3); // two drops plus their pair
      assert.isNotEmpty(all(dock, "qadi-whatif-flipped"));
    });
  });

  describe("seeding from a logged row — JOB 5 on screen", () => {
    const decided = () => entryOf(decisionRecord({ evaluationId: "ev-91", policy: hasPermission(read), action: "read" }));

    it("fills the policy, the action and the fields it could not fill", async () => {
      const { dock } = await mountSimulator({ sightings: [], seed: decided() });

      assert.strictEqual(one(dock, "qadi-action").getAttribute("value"), "read");
      const unseeded = text(one(dock, "qadi-unseeded"));
      assert.include(unseeded, "roles");
      assert.include(unseeded, "relationships");
      assert.include(unseeded, "carries nothing else about them");
    });

    it("reports a reconstruction that reproduces the row, and one that does not", async () => {
      const first = await mountSimulator({ sightings: [], seed: decided() });
      await chip(first.dock, "permissions", "doc:read");
      await run(first.dock);

      const baseline = text(one(first.dock, "qadi-baseline"));
      assert.include(baseline, "ev-91");
      assert.include(baseline, "reproduces the logged decision");
      first.dock.handle.unmount();

      const second = await mountSimulator({ sightings: [], seed: decided() });
      await run(second.dock);

      assert.include(text(one(second.dock, "qadi-baseline-state")), "differs");
      assert.include(text(one(second.dock, "qadi-baseline-state")), "HasPermission");
    });
  });

  describe("unmounting mid-run — E7.8", () => {
    // The session owns the run, so unmounting the view alone stops nothing; closing the scope does, and the test closes it.
    // A fixture run is settled by the time `run` returns, so this cannot catch a late write by timing. What it does check is
    // that the cleanup path runs without throwing and that nothing is written afterwards, which is the observable half. The
    // interrupt itself is what matters for a live source, and it is the reason a run is a fiber the session holds rather
    // than a promise.
    it("unmounts cleanly while a result is on screen", async () => {
      const { dock, scope } = await mountSimulator({ sightings: [sighting(hasPermission(read))] });
      await run(dock);
      assert.isNotNull(maybe(dock, "qadi-simulator-result"));

      // The view never owned the session, so unmounting it alone stops nothing: closing the scope is what the host does to
      // stop a run.
      await inAct(() => {
        dock.handle.unmount();
        Effect.runSync(Scope.close(scope, Exit.void));
      });

      assert.isNull(maybe(dock, "qadi-simulator-result"));
    });
  });

  describe("the fixtures card", () => {
    it("removes a chip and a pair again", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(5)))] });
      await chip(dock, "subject attributes", "clearance:9");
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-result")), "ALLOW");

      await click(dock.root.querySelector<HTMLElement>('[aria-label="Remove clearance"]'));
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-result")), "DENY");
    });
  });

  describe("choosing a policy", () => {
    it("runs whichever one the rail names", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasRole("a")), sighting(hasPermission(read))] });
      await chip(dock, "permissions", "doc:read");
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-result")), "DENY");

      await choose(one(dock, "qadi-simulator-policy"), "1");
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-result")), "ALLOW");
    });

    it("keeps the dropdown on the chosen policy when the rail reverses", async () => {
      const a = sighting(hasRole("a"));
      const b = sighting(hasPermission(read));
      const { dock, session } = await mountSimulator({ sightings: [a, b] });
      await choose(one(dock, "qadi-simulator-policy"), "1");
      const dropdown = (): HTMLSelectElement => {
        const element = one(dock, "qadi-simulator-policy");
        if (!(element instanceof HTMLSelectElement)) throw new Error("expected a <select>");
        return element;
      };
      assert.strictEqual(dropdown().value, "1");

      await inAct(() => session.setSightings([b, a]));

      assert.strictEqual(dropdown().value, "0");
      assert.include(dropdown().options[0]?.textContent ?? "", "doc:read");
    });

    it("says when the chosen policy is no longer in the log, and still runs it", async () => {
      const a = sighting(hasRole("a"));
      const b = sighting(hasPermission(read));
      const { dock, session } = await mountSimulator({ sightings: [a, b] });
      await choose(one(dock, "qadi-simulator-policy"), "1");

      await inAct(() => session.setSightings([a]));

      const dropdown = one(dock, "qadi-simulator-policy");
      assert.strictEqual(dropdown instanceof HTMLSelectElement ? dropdown.value : undefined, "evicted");
      assert.include(text(dropdown), "doc:read — no longer in the log");
      await chip(dock, "permissions", "doc:read");
      await run(dock);
      assert.include(text(one(dock, "qadi-simulator-result")), "ALLOW");
    });
  });

  describe("the baseline card, in each of its states", () => {
    const seedOf = (policy: Policy, options?: { readonly failed?: boolean }) =>
      entryOf(options?.failed === true ? failedRecord({ evaluationId: "ev-7" }) : decisionRecord({ evaluationId: "ev-91", policy }));

    it("caveats a row whose evaluation failed, and claims no match", async () => {
      const { dock } = await mountSimulator({
        sightings: [sighting(hasPermission(read))],
        seed: seedOf(hasPermission(read), { failed: true }),
      });
      await run(dock);

      assert.include(text(one(dock, "qadi-baseline-caveat")), "produced no trace to compare against");
      assert.include(text(one(dock, "qadi-baseline-state")), "decided where the logged one failed");
    });

    it("reports a reconstruction that broke where the logged row decided", async () => {
      const { dock } = await mountSimulator({
        sightings: [sighting(hasAttribute("clearance", gte(5)))],
        seed: seedOf(hasAttribute("clearance", gte(5))),
        ports: brokenPorts,
      });

      await click(one(dock, "qadi-source-Live"));
      await run(dock);

      assert.include(text(one(dock, "qadi-baseline-state")), "failed with AttributeResolveError");
    });

    // Replaying an outage: the logged run failed and so does the reconstruction. The two agree, and the card still refuses
    // to call it a match, since the record has no trace to vouch for one.
    it("reports the same failure twice without calling it a match", async () => {
      const failedOnAction = entryOf(
        decisionRecord({
          evaluationId: "ev-7",
          policy: hasAction("publish"),
          // The very error `hasAction("publish")` raises when nothing was supplied, so the reconstruction reproduces it
          // field for field.
          outcome: new Failed({ error: new MissingAction({ expected: "publish" }) }),
        }),
      );
      const { dock } = await mountSimulator({ sightings: [], seed: failedOnAction });
      await run(dock);

      assert.include(text(one(dock, "qadi-baseline-state")), "the same failure");
      assert.include(text(one(dock, "qadi-baseline-state")), "MissingAction");
      assert.isNotNull(maybe(dock, "qadi-baseline-caveat"));
    });

    it("says a comparison is unavailable for a row that carries no decision", async () => {
      const { dock } = await mountSimulator({
        sightings: [sighting(hasPermission(read))],
        seed: entryOf(obligationRecord({ evaluationId: "ev-orphan" })),
      });
      await run(dock);

      assert.include(text(one(dock, "qadi-baseline")), "an orphan carries no decision");
    });
  });

  describe("a defect in the layer the host supplied", () => {
    // `simulate` cannot fail, since a broken resolver is a `Failed` outcome, so the only way to reach the fiber's failure
    // path is a defect, and a `ports` layer that dies while building is the realistic one. A panel that showed nothing would
    // look merely unresponsive.
    it("is reported rather than swallowed", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(5)))], ports: dying });

      await click(one(dock, "qadi-source-Live"));
      await run(dock);

      assert.include(text(one(dock, "qadi-simulator-broke")), "the layer exploded");
    });
  });
});

describe("Simulator.announce", () => {
  describe("the broken-run box announcement", () => {
    it("SA1 a broken simulation's heading is the one alert in its box, and the reason block is not", async () => {
      const { dock } = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(5)))], ports: dying });
      await click(one(dock, "qadi-source-Live"));
      await run(dock);

      const box = one(dock, "qadi-simulator-broke");
      const alerts = box.querySelectorAll("[role=alert]");
      assert.strictEqual(alerts.length, 1);
      assert.strictEqual(alerts[0]?.textContent, "the simulation itself failed");
      const why = box.querySelector('[role=group][aria-label="Why the simulation failed"]');
      assert.isNotNull(why);
      assert.isFalse(alerts[0]?.contains(why) ?? true);
    });
  });
});

describe("Simulator.broke", () => {
  /** A timeline that stops with a two-line reason: the stopped card whose reason block the broken run shares its look with. */
  const stoppedTimeline = async () => {
    const source: Source = {
      read: Effect.succeed({ backlog: [], live: Stream.die(new Error("first line of the reason\nsecond line of the reason")) }),
    };
    const dock = await mountOpen([], { source });
    await inAct(() => vi.waitFor(() => assert.isNotNull(dock.root.querySelector("[data-testid=qadi-stop-card]"))));
    return dock;
  };

  /** The reason block of the broken-run box, found by its role and label. */
  const whyBroke = (scope: MountedSimulator) =>
    one(scope.dock, "qadi-simulator-broke").querySelector<HTMLElement>('[role=group][aria-label="Why the simulation failed"]');

  const broken = async (): Promise<MountedSimulator> => {
    const mounted = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(5)))], ports: dying });
    await click(one(mounted.dock, "qadi-source-Live"));
    await run(mounted.dock);
    return mounted;
  };

  describe("the stopped box reason", () => {
    it("SB1 the stopped box shows its reason in a labelled focusable pre whose style is the reason style", async () => {
      const dock = await stoppedTimeline();
      const block = dock.root.querySelector<HTMLElement>('[role=group][aria-label="Why the timeline stopped"]');
      assert.strictEqual(block?.tagName, "PRE");
      assert.strictEqual(block?.tabIndex, 0);
      assert.include(block?.textContent ?? "", "first line of the reason\nsecond line of the reason");
      assert.isTrue(block?.classList.contains("qd-stop-reason"));
      // The reason style is the stylesheet's one rule, where the old row compared the inline style attribute to a literal.
      const rule = declarationsOf(ISLAND_CSS, ".qd-stop-reason");
      assert.strictEqual(rule.get("margin"), "var(--qd-space-sm) 0 0");
      assert.strictEqual(rule.get("padding"), "var(--qd-space-sm)");
      assert.strictEqual(rule.get("border-radius"), "4px");
      assert.strictEqual(rule.get("font-size"), "11px");
      assert.strictEqual(rule.get("white-space"), "pre-wrap");
      assert.strictEqual(rule.get("overflow-wrap"), "anywhere");
      assert.strictEqual(rule.get("max-height"), "96px");
      assert.strictEqual(rule.get("overflow"), "auto");
      assert.strictEqual(rule.get("background"), "var(--qd-surface)");
      assert.strictEqual(rule.get("border"), "1px solid var(--qd-border)");
    });
  });

  describe("a broken simulation", () => {
    it("SB2 a broken simulation shows its message in a labelled focusable pre", async () => {
      const mounted = await broken();

      const block = whyBroke(mounted);
      assert.strictEqual(block?.tagName, "PRE");
      assert.strictEqual(block?.tabIndex, 0);
      assert.include(text(one(mounted.dock, "qadi-simulator-broke")), "the simulation itself failed");
    });

    it("SB3 the broken simulation pre holds the message exactly, its first line the error", async () => {
      const mounted = await broken();

      const state = mounted.session.getSnapshot().run;
      assert.strictEqual(state._tag, "Broke");
      const message = state._tag === "Broke" ? state.message : "";
      const block = whyBroke(mounted);
      assert.strictEqual(block?.textContent, message);
      assert.strictEqual((block?.textContent ?? "").split("\n")[0], "Error: the layer exploded");
    });

    it("SB4 the broken simulation pre has the stopped box reason style", async () => {
      const mounted = await broken();
      const stopped = await stoppedTimeline();

      const stoppedBox = stopped.root.querySelector<HTMLElement>('[role=group][aria-label="Why the timeline stopped"]');
      // One class carries the one rule, on both blocks: the style they share is the stylesheet's.
      assert.isTrue(whyBroke(mounted)?.classList.contains("qd-stop-reason"));
      assert.isTrue(stoppedBox?.classList.contains("qd-stop-reason"));
    });
  });
});
