/**
 * The words of every explanation case: title, body, fix and alert (DVISL-06, BEH-QD-947).
 *
 * One test per row of UI-SPEC's self-explaining states table, each asserting its exact strings, so a
 * word changed in the model is a failing test and not a silent edit. The strings are copied from the
 * table; where a placeholder renders ambiguously the test's string is the wording, and the phase
 * summary lists it for the spec to follow.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  DockExplanation,
  explanationAlert,
  explanationFix,
  explanationText,
  firstSentence,
  StoppedFeed,
} from "../../src/model/Explanation.ts";
import { DisconnectCause } from "../../src/model/Source.ts";

/** Title, body and fix of one case, as the card shows them. */
const card = (explanation: DockExplanation) => ({
  ...explanationText(explanation),
  fix: explanationFix(explanation),
});

describe("the words of an explanation case (DVISL-06)", () => {
  it("NoSource says no source was handed over and how to hand one", () => {
    assert.deepStrictEqual(card(DockExplanation.NoSource()), {
      title: "No decision source is connected.",
      body: "This dock was mounted without a source, so no decisions can arrive. Guards and policies on this page still work; they are just not logged here.",
      fix: "pass a source to mountDevtools, for example sourceFromStream for a server's stream.",
    });
  });

  it("Refused 401 asks for a sign-in and says the dock will not retry", () => {
    assert.deepStrictEqual(card(DockExplanation.Refused({ status: 401 })), {
      title: "The decision stream asked for a sign-in (401).",
      body: "The server answered 401, so it does not know who is asking. No records are sent, and the dock will not retry.",
      fix: "sign in, then reload the page.",
    });
  });

  it("Refused 403 says the session lacks the devtools permission and that this is not a transport failure", () => {
    assert.deepStrictEqual(card(DockExplanation.Refused({ status: 403 })), {
      title: "The decision stream refused this viewer (403).",
      body: "The dock reached the server, and the server answered 403. This session lacks the devtools permission, so no records are sent. This is not a transport failure, and the dock will not retry.",
      fix: "grant the devtools permission to this session, or sign in as someone who has it, then reload the page.",
    });
  });

  it("Refused with another 4xx names its status in the title, the body and the fix", () => {
    assert.deepStrictEqual(card(DockExplanation.Refused({ status: 418 })), {
      title: "The decision stream was refused (418).",
      body: "The server answered 418 and sends no records to this viewer. The dock will not retry.",
      fix: "check the stream's URL and the server's route for status 418, then reload the page.",
    });
  });

  it("every Refused body says the dock will not retry, and none of them offers a retry", () => {
    for (const status of [400, 401, 403, 404, 418]) {
      const { body, fix } = card(DockExplanation.Refused({ status }));
      assert.include(body, "will not retry");
      assert.notInclude(`${body} ${fix}`, "retries");
    }
  });

  it("Stopped for the timeline says what is kept and names the restart", () => {
    assert.deepStrictEqual(card(DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "boom" })), {
      title: "Timeline stopped.",
      body: "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.",
      fix: "press Restart timeline.",
    });
  });

  it("Stopped for the diagnostics after a sample says the reading is the last one taken", () => {
    assert.deepStrictEqual(
      card(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: true }), reason: "boom" })),
      {
        title: "Diagnostics stopped.",
        body: "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.",
        fix: "press Restart diagnostics.",
      },
    );
  });

  it("Stopped for the diagnostics before any sample says nothing below was sampled", () => {
    assert.deepStrictEqual(
      card(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: false }), reason: "boom" })),
      {
        title: "Diagnostics stopped.",
        body: "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.",
        fix: "press Restart diagnostics.",
      },
    );
  });

  it("a stop's reason is in no word of any stop", () => {
    const reason = "Error: kaboom at /home/dev/app/src/secret.ts:12";
    for (const feed of [StoppedFeed.Timeline(), StoppedFeed.Diagnostics({ sampled: true })]) {
      const text = card(DockExplanation.Stopped({ feed, reason }));
      assert.notInclude(`${text.title} ${text.body} ${text.fix}`, "kaboom");
      assert.notInclude(explanationAlert(DockExplanation.Stopped({ feed, reason })) ?? "", "kaboom");
    }
  });

  it("Reconnecting says the connection dropped, why, that the dock retries, and how many records it keeps", () => {
    assert.deepStrictEqual(
      card(DockExplanation.Reconnecting({ cause: DisconnectCause.Status({ status: 503 }), kept: 12 })),
      {
        title: "Reconnecting to the decision stream.",
        body: "The connection dropped (the server answered 503). The dock retries with a growing delay and keeps the 12 records it already has.",
        fix: "nothing to do. If this lasts, check that the server is reachable at the stream's URL.",
      },
    );
  });

  it("Reconnecting says 1 record, never 1 records, and gives each cause its own words", () => {
    assert.include(
      explanationText(DockExplanation.Reconnecting({ cause: DisconnectCause.Transport(), kept: 1 }))?.body,
      "(the request failed before the server answered). The dock retries with a growing delay and keeps the 1 record it already has.",
    );
    assert.include(
      explanationText(DockExplanation.Reconnecting({ cause: DisconnectCause.Ended(), kept: 0 }))?.body,
      "(the server closed the stream). The dock retries with a growing delay and keeps the 0 records it already has.",
    );
  });

  it("Connecting says the dock is waiting and what to check if it lasts", () => {
    assert.deepStrictEqual(card(DockExplanation.Connecting()), {
      title: "Connecting to the decision stream.",
      body: "Waiting for the server to answer. Records appear here as they arrive.",
      fix: "if this lasts more than a few seconds, check the stream's URL.",
    });
  });

  it("SinkAbsent with no guard names the environment and says nothing is recorded there", () => {
    assert.deepStrictEqual(card(DockExplanation.SinkAbsent({ environment: "server", guards: 0 })), {
      title: "The server has no DecisionSink.",
      body: "The stream is connected, but that process's layer has no decision sink, so nothing is recorded there.",
      fix: "provide a DecisionSink in that process's application layer.",
    });
  });

  it("SinkAbsent with guards adds that the browser side is wired", () => {
    assert.deepStrictEqual(card(DockExplanation.SinkAbsent({ environment: "edge", guards: 2 })), {
      title: "The edge has no DecisionSink.",
      body: "The stream is connected, but that process's layer has no decision sink, so nothing is recorded there. The guards on this page are registered, which shows the browser side is wired.",
      fix: "provide a DecisionSink in that process's application layer.",
    });
  });

  it("SinkAbsent with exactly one guard adds the sentence, the threshold being one", () => {
    assert.include(
      explanationText(DockExplanation.SinkAbsent({ environment: "server", guards: 1 }))?.body,
      "The guards on this page are registered",
    );
  });

  it("ForeignLog with one call says 1 port call, never 1 port calls", () => {
    assert.deepStrictEqual(card(DockExplanation.ForeignLog({ environment: "server", calls: 1 })), {
      title: "Decisions are being made in the server, but not in this log.",
      body: "1 port call ran there since this stream connected, and none of their decisions reached it. This stream shows a different log from the one that process writes to. Two loaded copies of the library, each with its own log, is the usual cause.",
      fix: "make both sides share one decision log per process, then reload the page.",
    });
  });

  it("ForeignLog with seven calls says 7 port calls", () => {
    assert.deepStrictEqual(card(DockExplanation.ForeignLog({ environment: "edge", calls: 7 })), {
      title: "Decisions are being made in the edge, but not in this log.",
      body: "7 port calls ran there since this stream connected, and none of their decisions reached it. This stream shows a different log from the one that process writes to. Two loaded copies of the library, each with its own log, is the usual cause.",
      fix: "make both sides share one decision log per process, then reload the page.",
    });
  });

  it("Silent names the 30 seconds and both causes it cannot tell apart", () => {
    assert.deepStrictEqual(card(DockExplanation.Silent({ since: 5_000 })), {
      title: "Connected. Nothing received in 30 s.",
      body: "The stream and the sink are wired, and no decision has arrived. Either nothing has asked a question yet, or this page reads a different process's log than the one its API writes to.",
      fix: "load a page that renders a guard, or call the API once. If records still do not arrive, make both sides share one decision log per process.",
    });
  });

  it("Showing has no card, no fix and no alert", () => {
    assert.isUndefined(explanationText(DockExplanation.Showing()));
    assert.isUndefined(explanationFix(DockExplanation.Showing()));
    assert.isUndefined(explanationAlert(DockExplanation.Showing()));
  });
});

describe("the one alert sentence of a terminal event (DVISL-06, owner approval row 12)", () => {
  it("a refusal is its title: 403, 401 and any other status", () => {
    assert.strictEqual(
      explanationAlert(DockExplanation.Refused({ status: 403 })),
      "The decision stream refused this viewer (403).",
    );
    assert.strictEqual(
      explanationAlert(DockExplanation.Refused({ status: 401 })),
      "The decision stream asked for a sign-in (401).",
    );
    assert.strictEqual(
      explanationAlert(DockExplanation.Refused({ status: 404 })),
      "The decision stream was refused (404).",
    );
  });

  it("a stopped timeline is the stop notice's lead and the first sentence of its body, byte for byte", () => {
    assert.strictEqual(
      explanationAlert(DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: "" })),
      "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.",
    );
  });

  it("stopped diagnostics are the lead and the first sentence of the sampled or the unsampled body", () => {
    assert.strictEqual(
      explanationAlert(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: true }), reason: "" })),
      "Diagnostics stopped. The sampler failed with an unexpected error and is no longer polling.",
    );
    assert.strictEqual(
      explanationAlert(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: false }), reason: "" })),
      "Diagnostics stopped. The sampler failed with an unexpected error before it took a reading, and is no longer polling.",
    );
  });

  it("no other case has an alert", () => {
    const others = [
      DockExplanation.NoSource(),
      DockExplanation.Reconnecting({ cause: DisconnectCause.Ended(), kept: 3 }),
      DockExplanation.Connecting(),
      DockExplanation.SinkAbsent({ environment: "server", guards: 1 }),
      DockExplanation.ForeignLog({ environment: "server", calls: 2 }),
      DockExplanation.Silent({ since: 0 }),
      DockExplanation.Showing(),
    ];
    for (const explanation of others) assert.isUndefined(explanationAlert(explanation));
  });
});

describe("the first sentence of an alert body (IN-60)", () => {
  it("ends at the first full stop followed by a space, and is the whole text when there is none", () => {
    assert.strictEqual(firstSentence("One. Two."), "One.");
    assert.strictEqual(firstSentence("Only one sentence."), "Only one sentence.");
    assert.strictEqual(firstSentence("no full stop at all"), "no full stop at all");
  });
});
