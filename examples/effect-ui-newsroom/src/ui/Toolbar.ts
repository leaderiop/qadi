/**
 * The toolbar card: who the page is for, and the one polite live region.
 *
 * The label reads the `Viewer` query for the current subject's key, so after a subject switch it is
 * `…` until the new answer arrives and never the previous user's name. `Not signed in` is the answer
 * for core's `anonymous`, a known state. The live region is present and empty until something is
 * announced: the toolbar's own messages (a sign-in, a sign-out, a re-check) arrive with its interactive
 * controls, and the page's (a publish) through the shared `LiveMessage`. The label carries no
 * `data-state`: that attribute marks a decision element, and the label is not a decision.
 */
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Router, Subscription, UiSchema } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { SubjectKey } from "@qadi/core";
import { RecheckDecisions, SetSubject, qadiReads } from "@qadi/effect-ui";
import { Persona, userOf, users } from "../domain/users.ts";
import { SignIn, SignOut } from "./Commands.ts";
import { Announce, LiveMessage } from "./Live.ts";
import { routes } from "./routes.ts";
import { viewerEntry } from "./Viewer.ts";

/** What the picker holds: a persona, or `""` for the blank `Anonymous` option and for "nothing chosen yet". */
const Choice = Schema.Literals(["", ...Persona.literals]);

/** Where the session command is: not running, running, or ended without changing the subject. */
const SessionState = Schema.Literals(["Idle", "SigningIn", "SigningOut", "SignInFailed", "SignOutFailed"]);

/** A sign-in or a sign-out is running: the buttons that start one are off, so a second press is the same request. */
const busy = (session: typeof SessionState.Type): boolean => session === "SigningIn" || session === "SigningOut";

const Message = UiSchema.TaggedEnum({
  Ready: {},
  Chose: { choice: Choice },
  ClickedSwitch: {},
  SignedIn: { user: Persona, key: SubjectKey },
  Switched: { user: Persona },
  FailedSignIn: {},
  ClickedSignOut: {},
  SignedOut: { key: SubjectKey },
  SwitchedOut: {},
  FailedSignOut: {},
  ClickedRecheck: {},
});

export const Toolbar = EffectHtml.Html.component({
  name: "Toolbar",
  props: Schema.Struct({}),
  model: Schema.Struct({ ready: Schema.Boolean, choice: Choice, session: SessionState }),
  message: Message,
  reads: { ...qadiReads, live: LiveMessage },
  queries: { viewer: viewerEntry },
}).make({
  init: ($) => $.set({ ready: false, choice: "", session: "Idle" }),
  // Never runs on the server, so the picker's options (every demo user's name) are not in a page the server sends: a
  // page holds the names of its own subject only, and these arrive once the browser has taken the page over.
  subscriptions: () => [Subscription.make("toolbar/ready", Stream.make(Message.Ready()))],
  update: {
    Ready: ($) => $.evolve({ ready: true }),
    Chose: ($, { choice }) => $.evolve({ choice }),
    // The choice is not the subject: nothing happens until this press, and a second press while one runs is ignored.
    ClickedSwitch: ($) => {
      const signedIn = AsyncResult.isSuccess($.queries.viewer) ? $.queries.viewer.value : null;
      const user = Schema.decodeUnknownOption(Persona)($.model.choice === "" ? signedIn : $.model.choice);
      return Option.isNone(user) || busy($.model.session)
        ? $.model
        : $.evolve({ session: "SigningIn" }).run(
            SignIn.make({ user: user.value }).pipe(
              Command.match({
                onSuccess: (key) => Message.SignedIn({ user: user.value, key }),
                onFailure: () => Message.FailedSignIn(),
              }),
            ),
          );
    },
    // The key is the one the server set. Idle again only once the subject is the new one, so no frame shows the old
    // subject's allow beside a button that has stopped saying it is working.
    SignedIn: ($, { user, key }) =>
      $.run(
        SetSubject.make({ key, subject: Option.none() }).pipe(Command.map(() => Message.Switched({ user }))),
      ),
    Switched: ($, { user }) =>
      $.evolve({ choice: user, session: "Idle" }).run(Announce.make({ text: `Viewing as ${userOf(user).label}.` })),
    FailedSignIn: ($) => $.evolve({ session: "SignInFailed" }),
    ClickedSignOut: ($) =>
      busy($.model.session)
        ? $.model
        : $.evolve({ session: "SigningOut" }).run(
            SignOut.make().pipe(
              Command.match({
                onSuccess: (key) => Message.SignedOut({ key }),
                onFailure: () => Message.FailedSignOut(),
              }),
            ),
          ),
    // The key is anonymous's, set by the server. Then the subject is switched, and only then the app goes to the desk.
    SignedOut: ($, { key }) =>
      $.run(SetSubject.make({ key, subject: Option.none() }).pipe(Command.map(() => Message.SwitchedOut()))),
    SwitchedOut: ($) =>
      $.evolve({ choice: "", session: "Idle" })
        .run(Announce.make({ text: "Signed out." }))
        .run(Router.push(routes, routes.Desk()).pipe(Command.asNoop)),
    FailedSignOut: ($) => $.evolve({ session: "SignOutFailed" }),
    ClickedRecheck: ($) => $.run(RecheckDecisions.make()).run(Announce.make({ text: "Access re-checked." })),
  },
  view: (h, model) => {
    const signedIn = AsyncResult.isSuccess(h.queries.viewer) ? h.queries.viewer.value : null;
    const shown = model.choice === "" ? (signedIn ?? "") : model.choice;
    const options = model.ready
      ? [
          // Signed out, the first option is the state itself; signed in it is not a choice.
          ...(shown === "" ? [h.el("option").key("").attr("value", "").children("Anonymous")] : []),
          ...users.map((user) => h.el("option").key(user.persona).attr("value", user.persona).children(user.label)),
        ]
      : [];
    return h.div
      .class("toolbar")
      .attr("data-testid", "toolbar")
      .children(
        h.label.class("muted").attr("for", "viewing-as").children("Viewing as"),
        AsyncResult.match(h.queries.viewer, {
          onInitial: () => h.span.attr("data-testid", "viewer").children("…"),
          onFailure: () => h.span.class("muted").attr("data-testid", "viewer").children("Couldn't read the session."),
          onSuccess: ({ value }) =>
            h.span.attr("data-testid", "viewer").children(value === null ? "Not signed in" : userOf(value).label),
        }),
        h.select
          .attr("id", "viewing-as")
          .attr("data-testid", "user-select")
          .prop("value", shown)
          .on("change", ({ value }) => (Schema.is(Choice)(value) ? Message.Chose({ choice: value }) : undefined))
          .children(options),
        h
          .el("button")
          .attr("type", "button")
          .attr("data-testid", "switch-user")
          .prop("disabled", busy(model.session))
          .on("click", Message.ClickedSwitch())
          .children(model.session === "SigningIn" ? "Signing in…" : signedIn === null ? "Sign in" : "Switch user"),
        signedIn !== null &&
          h
            .el("button")
            .attr("type", "button")
            .attr("data-testid", "sign-out")
            .prop("disabled", busy(model.session))
            .on("click", Message.ClickedSignOut())
            .children(model.session === "SigningOut" ? "Signing out…" : "Sign out"),
        h
          .el("button")
          .attr("type", "button")
          .attr("data-testid", "recheck")
          .on("click", Message.ClickedRecheck())
          .children("Re-check access"),
        h.span.class("muted").children("The session is a cookie; every gate re-reads it."),
        model.session === "SignInFailed" &&
          h.p.attr("role", "alert").attr("data-testid", "session-alert").children("Couldn't sign in. Try again."),
        model.session === "SignOutFailed" &&
          h.p.attr("role", "alert").attr("data-testid", "session-alert").children("Couldn't sign out. Try again."),
        h.span.attr("role", "status").attr("aria-live", "polite").attr("data-testid", "live").children(h.reads.live),
      );
  },
});
