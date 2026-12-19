/**
 * The fault list as a pure view of the model's faults store (DVEXR-04, BEH-QD-1032, INV-QD-478): which rows, which segment is
 * pressed, which duration is selected, what a press arms, and the toolbar's summary. Words are the model's, so the tests read
 * them from `dockText` and `faultsText` and pin only what the view decides.
 */
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { describe, expect, it, vi } from "vitest";
import { PORT_NAMES } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { PortFault, dockText, faultsText } from "@qadi/devtools";
import type { FaultSet } from "@qadi/devtools";
import { faultListView, faultsToolbar, resetFaults, setFault } from "../../src/state/FaultsView.ts";

const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet => HashMap.fromIterable(entries);

const row = (faults: FaultSet, port: PortName, live = false) => {
  const found = faultListView(faults, live).rows.find((one) => one.port === port);
  if (found === undefined) throw new Error(`no row for ${port}`);
  return found;
};

describe("faultListView: the rows", () => {
  it("lists all five ports in PORT_NAMES order, whatever is armed", () => {
    const view = faultListView(armed(["RelationshipResolver", PortFault.Kill()], ["AttributeResolver", PortFault.Fail()]), false);

    expect(view.rows.map(({ port }) => port)).toEqual([...PORT_NAMES]);
    expect(view.rows.map(({ armed: on }) => on)).toEqual(PORT_NAMES.map((port) => port === "RelationshipResolver" || port === "AttributeResolver"));
    expect(view.heading).toBe(faultsText.heading);
    expect(view.lead).toBe(faultsText.lead);
  });

  it("offers None, Fail, Kill, Timeout and Slow under the row's group label, with None pressed for a port holding no fault", () => {
    const one = row(HashMap.empty(), "AttributeResolver");

    expect(one.group).toBe("Fault for AttributeResolver");
    expect(one.buttons.map(({ text }) => text)).toEqual(["None", "Fail", "Kill", "Timeout", "Slow"]);
    expect(one.buttons.map(({ pressed }) => pressed)).toEqual([true, false, false, false, false]);
    expect(one.buttons[0]?.fault).toBeUndefined();
  });

  it("presses exactly the held fault's segment, and None when it holds none", () => {
    for (const [fault, pressed] of [
      [PortFault.Fail(), "Fail"],
      [PortFault.Kill(), "Kill"],
      [PortFault.Timeout({ after: Duration.seconds(1) }), "Timeout"],
      [PortFault.Slow({ by: Duration.seconds(10) }), "Slow"],
    ] as const) {
      const one = row(armed(["AttributeResolver", fault]), "AttributeResolver");
      expect(one.buttons.filter((button) => button.pressed).map(({ text }) => text)).toEqual([pressed]);
      expect(one.armed).toBe(true);
    }
  });

  it("describes each row with the model's words, answers normally when nothing is armed", () => {
    expect(row(HashMap.empty(), "AttributeResolver").description).toBe("answers normally");
    expect(row(armed(["AttributeResolver", PortFault.Fail()]), "AttributeResolver").description).toBe("fails at once");
    expect(row(armed(["AttributeResolver", PortFault.Kill()]), "AttributeResolver").description).toBe("dies with a defect");
    expect(row(armed(["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) })]), "AttributeResolver").description).toBe(
      "times out after 5 s",
    );
    expect(row(armed(["AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) })]), "AttributeResolver").description).toBe("answers 2 s late");
  });
});

describe("faultListView: the duration selects", () => {
  it("shows none for no fault, Fail and Kill", () => {
    expect(row(HashMap.empty(), "AttributeResolver").duration).toBeUndefined();
    expect(row(armed(["AttributeResolver", PortFault.Fail()]), "AttributeResolver").duration).toBeUndefined();
    expect(row(armed(["AttributeResolver", PortFault.Kill()]), "AttributeResolver").duration).toBeUndefined();
  });

  it("labels a Timeout's `after` and a Slow's `by`, over the model's closed list, each option arming that duration", () => {
    const timeout = row(armed(["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) })]), "AttributeResolver").duration;
    const slow = row(armed(["AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) })]), "AttributeResolver").duration;

    expect([timeout?.label, slow?.label]).toEqual(["after", "by"]);
    expect(timeout?.name).toBe("Fault for AttributeResolver: after");
    expect(timeout?.options.map(({ label }) => label)).toEqual(["500 ms", "1 s", "2 s", "5 s", "10 s"]);
    expect(timeout?.options.map(({ fault }) => fault)).toEqual(faultsText.durations.map(({ duration }) => PortFault.Timeout({ after: duration })));
    expect(slow?.options.map(({ fault }) => fault)).toEqual(faultsText.durations.map(({ duration }) => PortFault.Slow({ by: duration })));
  });

  it("selects the armed duration", () => {
    const options = row(armed(["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(10) })]), "AttributeResolver").duration?.options;

    expect(options?.filter(({ selected }) => selected).map(({ label }) => label)).toEqual(["10 s"]);
  });

  it("selects no option for a duration outside the closed list, rather than naming another", () => {
    const options = row(armed(["AttributeResolver", PortFault.Slow({ by: Duration.millis(750) })]), "AttributeResolver").duration?.options;

    expect(options?.some(({ selected }) => selected)).toBe(false);
  });
});

describe("faultListView: what a press arms", () => {
  it("arms a fresh Timeout at the model's default of 5 s and a fresh Slow at 2 s", () => {
    const buttons = row(HashMap.empty(), "AttributeResolver").buttons;

    expect(buttons.find(({ text }) => text === "Timeout")?.fault).toEqual(PortFault.Timeout({ after: faultsText.defaultDuration.Timeout }));
    expect(buttons.find(({ text }) => text === "Slow")?.fault).toEqual(PortFault.Slow({ by: faultsText.defaultDuration.Slow }));
    expect(faultsText.defaultDuration.Timeout).toEqual(Duration.seconds(5));
    expect(faultsText.defaultDuration.Slow).toEqual(Duration.seconds(2));
  });

  it("re-arms the held fault when its own segment is pressed, which keeps the duration the viewer chose", () => {
    const held = PortFault.Timeout({ after: Duration.seconds(10) });
    const buttons = row(armed(["AttributeResolver", held]), "AttributeResolver").buttons;

    expect(buttons.find(({ text }) => text === "Timeout")?.fault).toBe(held);
  });

  it("starts a Slow at its own default after a Timeout the viewer lengthened, rather than carrying the duration over", () => {
    const buttons = row(armed(["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(10) })]), "AttributeResolver").buttons;

    expect(buttons.find(({ text }) => text === "Slow")?.fault).toEqual(PortFault.Slow({ by: Duration.seconds(2) }));
  });
});

describe("faultListView: Slow under a Live source", () => {
  it("states the model's sentence under a Slow row only while the source is Live", () => {
    const slow = armed(["AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) })]);

    expect(row(slow, "AttributeResolver", true).slowLive).toBe(faultsText.slowLive);
    expect(row(slow, "AttributeResolver", false).slowLive).toBeUndefined();
    expect(row(armed(["AttributeResolver", PortFault.Fail()]), "AttributeResolver", true).slowLive).toBeUndefined();
  });

  it("keeps the Slow segment as pressable as any other: the run is refused, the press is not", () => {
    const slow = row(HashMap.empty(), "AttributeResolver", true).buttons.find(({ text }) => text === "Slow");

    expect(slow?.fault).toEqual(PortFault.Slow({ by: Duration.seconds(2) }));
  });
});

describe("faultsToolbar", () => {
  it("reads no faults, then a count in warn, with the disclosure's two labels", () => {
    expect(faultsToolbar(HashMap.empty(), false)).toEqual({ summary: "no faults", warn: false, toggle: "Show port faults", open: false });
    expect(faultsToolbar(armed(["AttributeResolver", PortFault.Fail()]), true)).toEqual({
      summary: "1 port fault",
      warn: true,
      toggle: "Hide port faults",
      open: true,
    });
    expect(faultsToolbar(armed(["AttributeResolver", PortFault.Fail()], ["RelationshipResolver", PortFault.Kill()]), false).summary).toBe(
      "2 port faults",
    );
  });
});

describe("setFault and resetFaults", () => {
  const session = () => ({ arm: vi.fn(), disarm: vi.fn(), reset: vi.fn() });

  it("arms a fault, and disarms the port for undefined", () => {
    const store = session();

    setFault(store, "AttributeResolver", PortFault.Fail());
    setFault(store, "RelationshipResolver", undefined);

    expect(store.arm).toHaveBeenCalledExactlyOnceWith("AttributeResolver", PortFault.Fail());
    expect(store.disarm).toHaveBeenCalledExactlyOnceWith("RelationshipResolver");
  });

  it("resets and says the model's sentence once", () => {
    const store = { ...session(), getSnapshot: () => armed(["AttributeResolver", PortFault.Fail()]) };
    const announce = vi.fn();

    resetFaults(store, announce);

    expect(store.reset).toHaveBeenCalledOnce();
    expect(announce).toHaveBeenCalledExactlyOnceWith("Port faults reset. Results measured under them are now stale.");
    expect(announce).toHaveBeenCalledWith(faultsText.resetAnnounced);
  });

  it("says nothing and resets nothing for an empty set", () => {
    const store = { ...session(), getSnapshot: () => HashMap.empty<PortName, PortFault>() };
    const announce = vi.fn();

    resetFaults(store, announce);

    expect(store.reset).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
  });

  it("labels the reset button the model's word", () => {
    expect(dockText.faults.reset).toBe("Reset faults");
  });
});
