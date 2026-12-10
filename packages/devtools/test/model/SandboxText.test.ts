/**
 * Every sentence the sandbox says, exact (ADR-QD-248, BEH-QD-1038, INV-QD-478, UI-SPEC's Sandbox tables): the banner, the strip, the
 * tab, the lens popover's lines, the lane's caption and origin line, and the announcements.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { makeSubject, permission, role } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { emptyAnswers } from "../../src/model/Capture.ts";
import { PortFault } from "../../src/model/PortFaults.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { Hold } from "../../src/model/SandboxHolds.ts";
import { SandboxOrigin } from "../../src/model/SandboxLane.ts";
import { sandboxText } from "../../src/model/SandboxText.ts";
import { fixtures, snapshot } from "../../src/model/SimulationSource.ts";

const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });

const base: Sandbox = {
  subject: CandidateSubject.Role({ role: editor }),
  asYourself: false,
  source: fixtures,
  faults: HashMap.empty(),
  holds: HashMap.empty(),
  activatedAt: 0,
};
const faulted = HashMap.make(["AttributeResolver", PortFault.Fail()] as const);
const full: Sandbox = { ...base, faults: faulted, holds: HashMap.make(["k", Hold.Pending()] as const) };
const yourself: Sandbox = {
  ...base,
  subject: CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) }),
  asYourself: true,
};
const held = (n: number): Sandbox["holds"] =>
  HashMap.fromIterable(Array.from({ length: n }, (_, index) => [`k${index}`, Hold.Pending()] as const));

describe("the banner", () => {
  it("reads the spec's example sentence for a role on fixtures with a fault and one hold", () => {
    const { lead, detail } = sandboxText.banner(full, undefined);
    assert.strictEqual(lead, "This page is decided by devtools");
    assert.strictEqual(`${lead}${detail}`, "This page is decided by devtools — as any subject holding role editor, on fixtures · AttributeResolver fails · 1 hold");
  });

  it("leaves out the fault part and the hold part when each is empty, and pluralises the holds", () => {
    assert.strictEqual(sandboxText.banner(base, undefined).detail, " — as any subject holding role editor, on fixtures");
    assert.strictEqual(sandboxText.banner({ ...base, faults: faulted }, undefined).detail, " — as any subject holding role editor, on fixtures · AttributeResolver fails");
    assert.strictEqual(sandboxText.banner({ ...base, holds: held(2) }, undefined).detail, " — as any subject holding role editor, on fixtures · 2 holds");
  });

  it("reads the as-yourself form", () => {
    assert.strictEqual(sandboxText.banner(yourself, undefined).detail, " — as yourself (alice), on fixtures");
  });

  it("reads a pin's subject as its id and the pin's label", () => {
    const pinned: Sandbox = { ...base, subject: CandidateSubject.Typed({ subject: makeSubject({ id: "carol" }) }), pin: "carol reads" };
    assert.strictEqual(sandboxText.banner(pinned, undefined).detail, " — as carol (pin: carol reads), on fixtures");
    assert.strictEqual(sandboxText.strip(pinned, undefined), "sandbox · as carol (pin: carol reads), on fixtures");
    // Yourself outranks a pin label: the page's own subject is never a pin.
    assert.strictEqual(sandboxText.banner({ ...yourself, pin: "x" }, undefined).detail, " — as yourself (alice), on fixtures");
  });

  it("names a snapshot by its capture time, or alone where the time is not known", () => {
    const onSnapshot: Sandbox = { ...base, source: snapshot(emptyAnswers) };
    assert.match(sandboxText.banner(onSnapshot, Date.UTC(2026, 11, 10, 10, 2)).detail, /^ — as any subject holding role editor, on the snapshot of \d\d:\d\d$/);
    assert.strictEqual(sandboxText.banner(onSnapshot, undefined).detail, " — as any subject holding role editor, on the snapshot");
  });
});

describe("the strip, the popover and the lane", () => {
  it("says the sandbox item, the popover note and the held line", () => {
    assert.strictEqual(sandboxText.strip(base, undefined), "sandbox · as any subject holding role editor, on fixtures");
    assert.strictEqual(sandboxText.strip(yourself, undefined), "sandbox · as yourself (alice), on fixtures");
    assert.strictEqual(sandboxText.popoverNote, "Decided by the devtools sandbox.");
    assert.strictEqual(sandboxText.heldLine(Hold.Pending()), "Held Pending.");
    assert.strictEqual(sandboxText.heldLine(Hold.Rechecking()), "Held Rechecking.");
  });

  it("says the lane caption, the empty lane and an origin line with or without faults", () => {
    assert.strictEqual(
      sandboxText.laneCaption,
      "Sandbox lane: decisions devtools made for this page while sandboxed. They are not page traffic and are never sent anywhere.",
    );
    assert.strictEqual(sandboxText.laneEmpty, "The sandbox has decided nothing yet.");
    const origin = new SandboxOrigin({
      subjectPhrase: "any subject holding role editor",
      faults: faulted,
      holds: HashMap.empty(),
      activatedAt: 0,
      operator: "this page",
    });
    assert.strictEqual(
      sandboxText.laneOrigin(origin),
      "devtools sandbox · as any subject holding role editor · AttributeResolver fails · operator: this page",
    );
    assert.strictEqual(
      sandboxText.laneOrigin(new SandboxOrigin({ ...origin, faults: HashMap.empty(), operator: "alice" })),
      "devtools sandbox · as any subject holding role editor · operator: alice",
    );
  });
});

describe("the tab", () => {
  it("says the production sentence, the off card and the refusals", () => {
    assert.strictEqual(sandboxText.tab.production, "The sandbox is available in development builds only.");
    assert.strictEqual(sandboxText.tab.offTitle, "The sandbox is off.");
    assert.strictEqual(
      sandboxText.tab.offBody,
      "Start it and devtools decides this page's guards itself, from fixtures or a snapshot, with the faults and holds you choose. The page's own subject, stores, cache, log and server are not touched, and nothing is kept after a reload.",
    );
    assert.strictEqual(sandboxText.tab.startRefusedPaused, "Resume the page first: a paused page shows a recorded moment, not the sandbox.");
    assert.strictEqual(sandboxText.tab.startRefusedNoSubject, "Choose a subject to decide as: this page's own subject is not known to the dock.");
    assert.strictEqual(sandboxText.tab.startRefusedNoChoice, "Choose a subject to decide as.");
  });

  it("says why a page the dock cannot sandbox refuses a start, in plain sentences with no internal name", () => {
    const { startRefusedNoBinding, subjectRefused, keyNotMinted } = sandboxText.tab;
    assert.strictEqual(startRefusedNoBinding, "This page gave the dock no sandbox to enter: its guards are not wired to the dock.");
    assert.strictEqual(subjectRefused, "The page refused this subject: it holds an attribute the sandbox's key cannot carry, or it is too large.");
    assert.strictEqual(
      keyNotMinted,
      "The page could not make a sandbox key, so the sandbox did not start. An Effect UI page makes it with Web Crypto, which a browser offers only over https or on localhost.",
    );
  });

  it("says the on heading and detail, the yourself lines and the source notes", () => {
    assert.strictEqual(sandboxText.tab.onHeading, "Sandbox on: this page is decided by devtools.");
    assert.strictEqual(sandboxText.tab.onDetail(full, undefined), "As any subject holding role editor, on fixtures · AttributeResolver fails · 1 hold");
    assert.strictEqual(sandboxText.tab.onDetail(yourself, undefined), "As yourself (alice), on fixtures");
    assert.strictEqual(sandboxText.tab.yourselfLine("alice", fixtures, undefined), "As yourself: alice's own grants, answered from fixtures, never from the page's stores.");
    assert.match(
      sandboxText.tab.yourselfLine("alice", snapshot(emptyAnswers), Date.UTC(2026, 11, 10, 10, 2)),
      /^As yourself: alice's own grants, answered from the snapshot of \d\d:\d\d, never from the page's stores\.$/,
    );
    assert.strictEqual(
      sandboxText.tab.yourselfUnavailable,
      "Deciding as yourself is unavailable: this page's shared subject is a key, not a subject, so its grants are not known here. Choose another subject.",
    );
    assert.strictEqual(sandboxText.tab.snapshotUnavailable, "Take a snapshot with a live run in the Simulator first.");
    assert.strictEqual(sandboxText.tab.noLive, "The sandbox never reads the page's real stores, so it has no live source.");
  });

  it("says the holds' words and the lane line by its count", () => {
    assert.strictEqual(sandboxText.tab.heldHeading, "held questions");
    assert.strictEqual(
      sandboxText.tab.holdsLead,
      "A hold keeps one of this page's questions Pending, or Rechecking over its last answer, until you release it.",
    );
    assert.strictEqual(sandboxText.tab.holdsWhileOff, "Holds are set while the sandbox is on.");
    assert.strictEqual(sandboxText.tab.directoryNotGranted, "Directory subjects need the who-can permission, which this viewer does not hold.");
    assert.strictEqual(sandboxText.tab.noGuard, "This page has no guard registered, so there is nothing to hold.");
    assert.strictEqual(sandboxText.tab.laneLine(0), "0 decisions in the sandbox lane.");
    assert.strictEqual(sandboxText.tab.laneLine(1), "1 decision in the sandbox lane.");
    assert.strictEqual(sandboxText.tab.laneLine(1_234), "1,234 decisions in the sandbox lane.");
  });
});

describe("the announcements", () => {
  it("says each trigger's sentence", () => {
    assert.strictEqual(sandboxText.startedAnnounced(base), "Sandbox on: this page is decided by devtools as any subject holding role editor.");
    assert.strictEqual(sandboxText.switchedAnnounced(yourself, undefined), "Sandbox now decides as yourself (alice), on fixtures.");
    assert.strictEqual(sandboxText.resetAnnounced, "Sandbox reset: the page is live again, faults disarmed and holds released.");
    assert.strictEqual(sandboxText.endedAnnounced, "Sandbox ended: the page's subject changed.");
    assert.strictEqual(sandboxText.withdrawnAnnounced, "Sandbox ended: the who-can permission was withdrawn.");
    assert.strictEqual(sandboxText.heldAnnounced(Hold.Pending(), "admin · doc-1"), "Held Pending: admin · doc-1.");
    assert.strictEqual(sandboxText.heldAnnounced(Hold.Rechecking(), "admin · doc-1"), "Held Rechecking: admin · doc-1.");
    assert.strictEqual(sandboxText.releasedAnnounced("admin · doc-1"), "Released: admin · doc-1.");
  });

  it("names a timeout the way the faults say it, in the banner and the strip", () => {
    const slow: Sandbox = { ...base, faults: HashMap.make(["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) })] as const) };
    assert.strictEqual(sandboxText.banner(slow, undefined).detail, " — as any subject holding role editor, on fixtures · AttributeResolver times out after 5 s");
  });
});
