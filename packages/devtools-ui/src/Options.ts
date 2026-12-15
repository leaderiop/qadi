/**
 * What a host hands the island: the preset's address, the dock model's inputs, the host's invalidate
 * function and the shell's own options (ADR-QD-242, BEH-QD-933).
 *
 * Every option is a closed literal union or a value of a stated shape, so a typed caller
 * cannot name an option that can never be right; `validateMountOptions` refuses the same
 * values from untyped code before anything moves.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Predicate from "effect/Predicate";
import type * as Headers from "effect/http/Headers";
import type { DockModelInputs, TestExportCatalog } from "@qadi/devtools";

/** Where the dock sits against the page. */
export type DockPlacement = "bottom" | "right";

/** Which colours the dock draws: the host's preference, or a fixed set. */
export type ThemeChoice = "system" | "light" | "dark";

/** A keyboard chord, the key named by its `KeyboardEvent.code`. */
export interface ToggleKey {
  readonly code: string;
  readonly alt?: boolean;
  readonly shift?: boolean;
  readonly ctrl?: boolean;
  readonly meta?: boolean;
}

/** The shell's options: all optional, each defaulting to `DEFAULT_SHELL`. */
export interface ShellOptions {
  readonly placement?: DockPlacement;
  readonly toggleKey?: ToggleKey;
  readonly theme?: ThemeChoice;
  /** A CSP nonce for the `<style>` fallback only. */
  readonly styleNonce?: string;
}

/**
 * What a host hands the island: exactly these eighteen options, each typed from its source (ADR-QD-245, DVPRE-02, ADR-QD-247, ADR-QD-248).
 *
 * The role graph's dropped parents and a reading taken elsewhere are not options: the mount resolves the
 * catalogue's roles itself and the preset's `url` is where its reading comes from, so neither is a host's to hand.
 * The list is frozen by a type pin (`surface.tst.ts`).
 */
export interface MountDevtoolsOptions {
  /**
   * The base of the host's devtools routes, such as `"/api"`: the mount streams `<url>/__decisions`,
   * merges it with `source` when one is given, and polls `<url>/__diagnostics` for the server's reading.
   *
   * A host constant, never read from the page's URL or a query string: the page's session (a
   * same-origin cookie, and `headers`) is sent to this address, so an address an attacker chose would
   * receive it (T-123-09). A trailing `/` is trimmed. A reading the poll gets takes the place of the
   * host's own reading while it is served.
   */
  readonly url?: string | undefined;
  /**
   * Request headers for both routes, such as an `authorization` token, run once per request so a
   * refreshed token is the next request's. Sent only to `url`'s two routes and never placed in a URL.
   *
   * Hold it stable (module scope or `useMemo`): a new effect is a new identity, which reopens the stream and
   * restarts the poll (and an on-demand probe in flight) on each `configure`, so an inline `Effect.succeed({...})`
   * in a render reopens them every render.
   */
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  /**
   * Whether the requests carry cookies, for the stream, the poll and the on-demand probe alike: `"include"` for a
   * `url` on another origin that authenticates by session cookie, which also needs the server's `cors` option to
   * name this page's origin with `credentials: true`. Absent, a host's `FetchHttpClient.RequestInit` in scope is
   * left as it is and the fetch default sends cookies to the same origin only. Only a token in `headers` needs
   * neither.
   */
  readonly credentials?: RequestCredentials | undefined;
  /** An in-process decision source, such as the feed's; merged with `url`'s stream when both are given. */
  readonly source?: DockModelInputs["source"];
  /** Policies and roles the application names; the mount resolves the roles and says which parents it dropped. */
  readonly catalogue?: DockModelInputs["catalogue"];
  /** The registry of live guards, usually the feed's `gates`; needs `instrument` on the provider to list anyone. */
  readonly gates?: DockModelInputs["gates"];
  /** The questions asked so far, usually the feed's `questions`; read on `questionsIntervalMillis`, never by the poll. */
  readonly questions?: DockModelInputs["questions"];
  /** How often `questions` is read, in milliseconds; an integer the model's `configure` bounds. */
  readonly questionsIntervalMillis?: DockModelInputs["questionsIntervalMillis"];
  /** What to sample while the dock is mounted: the application's layer and the port-call collector, each optional. */
  readonly diagnostics?: DockModelInputs["diagnostics"];
  /** The application's own resolvers, for the simulator's `Live` source; opt-in, since it is the one way the dock performs I/O. */
  readonly ports?: DockModelInputs["ports"];
  /** Usually the host's invalidate function; the Guards tab offers `Invalidate all` while one is held. */
  readonly onInvalidate?: (() => void) | undefined;
  /** How many log rows to keep; defaults to the timeline's own bound. */
  readonly capacity?: DockModelInputs["capacity"];
  /** The shell's own options. */
  readonly shell?: ShellOptions | undefined;
  /**
   * An opaque key naming whose dock this is, the subject's id in practice; a `configure` that changes it rebuilds the dock.
   *
   * The rebuild drops every record, the inspector's selection and the log's filter before any record of the next
   * subject shows, and opens the stream and the poll again, so a record seen under one subject is never shown under
   * the next (ADR-QD-245, DVPRE-02). The open state, the selected tab, placement, size and theme are kept. Key on the
   * id, never on the subject object: a new object each render would reopen the stream each render.
   */
  readonly subjectKey?: string | undefined;
  /**
   * Told how each attempt to load the dock came out; called by the on-demand mount only, which is what a host gets
   * unless its toolchain resolves the `development` condition (ADR-QD-245, DVPRE-03).
   *
   * The page shows nothing for a refusal or a failure, so this is where a host learns of one: `Loaded` once the dock is
   * mounted, `Refused` with the status the diagnostics route answered (0 for a redirect, 200 for a body that is no
   * diagnostics), and `Failed` for a probe that could not be made (no `url`, or a `headers` effect that died) or could not
   * reach the route, or a chunk that did not load (`"chunk"`), or a model that refuses the options it is handed
   * (`"options"`; that error, which names the field, is also rethrown on a fresh microtask for the page's own handler). The eager mount
   * never calls it. A callback that throws cannot strand the mount: its error is rethrown on a fresh microtask, where the
   * page's own error handling sees it.
   */
  readonly onLoad?: ((outcome: DevtoolsLoad) => void) | undefined;
  /**
   * Where the host's policy catalogue lives, so an exported test imports a named policy from it instead of embedding its
   * JSON: `module` is the specifier the test imports from and `exportName` the catalogue's export there (ADR-QD-247, DVPOL-02).
   *
   * Host code, never read from the page's URL, storage or a query string: its two strings are written into the text the
   * viewer copies, so an `exportName` that is not a plain identifier is refused by the export, which says why. A
   * `configure` with another value is used by the next export; one already shown keeps its text. Absent, every export
   * embeds its policy, and a pin made from a named policy cannot be exported.
   */
  readonly testExport?: { readonly catalog: TestExportCatalog } | undefined;
  /**
   * The host's list of subjects, which the Access tab names as candidates once the viewer asks for them and the who-can grant is
   * held: `list(limit)` answers at most that many subjects (ADR-QD-248, BEH-QD-1021).
   *
   * Host code, handed through to the model and never called at mount, on a `configure` or by the page: the dock reads it only when
   * the viewer presses `Load directory subjects`, bounded, and a read that fails is shown as a failure, never as an empty list. The
   * subjects it names are real people's, so a host that has no business showing them to a viewer omits the option, and the who-can
   * route's permission is what lets a viewer read them. Absent, the Access tab evaluates the catalogue's roles and the subjects the
   * viewer types.
   */
  readonly subjects?: DockModelInputs["subjects"];
  /**
   * The labels of the upstreams a CLI-served dock reads, each the scheme, host and prefix of one upstream and never a
   * credential, query or userinfo (DVCLI-03, ADR-QD-249): with two or more the strip says the dock is merged and that
   * its grants come from the first.
   *
   * Host code, written by the CLI from its own configuration, never read from the page's URL, storage or a query string.
   * Not a model input: it only changes what the strip says, and at most `MAX_UPSTREAMS` labels are accepted.
   */
  readonly upstreams?: ReadonlyArray<string> | undefined;
}

/**
 * How one attempt to load the dock came out, as the on-demand mount tells `onLoad` (ADR-QD-245, DVPRE-03).
 *
 * `Refused` carries the status the probe was answered, so a host can tell a missing permission from a missing route;
 * `Failed` names the stage that did not finish. The constructors stay package-private: a host matches on `_tag`.
 */
export type DevtoolsLoad = Data.TaggedEnum<{
  Loaded: {};
  Refused: { readonly status: number };
  Failed: { readonly stage: "probe" | "chunk" | "options" };
}>;

/** Constructors and guards for {@link DevtoolsLoad}; package-private. */
export const DevtoolsLoad = Data.taggedEnum<DevtoolsLoad>();

/**
 * What a mount hands back.
 *
 * Package-private `IslandHandle` (`Mount.ts`) is this with a `configure` that also takes the island's
 * internal inputs; a host sees only this.
 */
export interface DevtoolsHandle {
  readonly configure: (options: MountDevtoolsOptions) => void;
  /**
   * Opens a collapsed dock Expanded, focusing the selected tab; on an open dock it does nothing, and after
   * `unmount` too. It only opens: a host's own "Open devtools" button calls it and never closes the dock by
   * pressing twice.
   */
  readonly open: () => void;
  readonly unmount: () => void;
}

/**
 * The shell's options when a host names none: the dock at the bottom, toggled by Alt+Shift+Q,
 * following the system's colour scheme.
 *
 * Frozen, so no host edits what every mount reads; the sizes the placement gives are the
 * stylesheet's.
 */
export const DEFAULT_SHELL: Readonly<{
  readonly placement: DockPlacement;
  readonly toggleKey: Readonly<{ code: string; alt: boolean; shift: boolean }>;
  readonly theme: ThemeChoice;
}> = Object.freeze({
  placement: "bottom",
  toggleKey: Object.freeze({ code: "KeyQ", alt: true, shift: true }),
  theme: "system",
});

// One closed row per member, so a member added to a union is a compile error here.
const PLACEMENTS: Readonly<Record<DockPlacement, true>> = { bottom: true, right: true };
const THEMES: Readonly<Record<ThemeChoice, true>> = { system: true, light: true, dark: true };
const CREDENTIALS: Readonly<Record<RequestCredentials, true>> = { omit: true, "same-origin": true, include: true };

/** The most upstream labels a mount accepts: the CLI's own bound on the upstreams it proxies (ADR-QD-249). */
export const MAX_UPSTREAMS = 16;

/** What `KeyboardEvent.code` looks like: `KeyQ`, `Digit1`, `ArrowLeft`, `F12`. */
const KEY_CODE = /^[A-Z][A-Za-z0-9]*$/;

const show = (value: unknown): string => (Predicate.isString(value) ? JSON.stringify(value) : String(value));

const refuse = (field: string, expected: string, got: unknown): never => {
  throw new Error(`mountDevtools: ${field} must be ${expected}, got ${show(got)}`);
};

const member = (table: Readonly<Record<string, true>>, value: unknown): boolean =>
  Predicate.isString(value) && Object.hasOwn(table, value);

const checkedToggleKey = (key: unknown): void => {
  if (!Predicate.isObject(key)) return refuse("shell.toggleKey", "a record with a code", key);
  const code: unknown = key["code"];
  if (!(Predicate.isString(code) && KEY_CODE.test(code))) {
    refuse("shell.toggleKey.code", 'a KeyboardEvent.code such as "KeyQ"', code);
  }
  for (const modifier of ["alt", "shift", "ctrl", "meta"]) {
    const flag: unknown = key[modifier];
    if (flag !== undefined && !Predicate.isBoolean(flag)) refuse(`shell.toggleKey.${modifier}`, "a boolean", flag);
  }
};

const checkedSubjects = (subjects: unknown): void => {
  if (!Predicate.isObject(subjects)) return refuse("subjects", "a record with a list function", subjects);
  const list: unknown = subjects["list"];
  if (!Predicate.isFunction(list)) refuse("subjects.list", "a function", list);
};

const checkedTestExport = (testExport: unknown): void => {
  if (!Predicate.isObject(testExport)) return refuse("testExport", "a record with a catalog", testExport);
  const catalog: unknown = testExport["catalog"];
  if (!Predicate.isObject(catalog)) return refuse("testExport.catalog", "a record with a module and an exportName", catalog);
  const { module, exportName } = catalog;
  if (!(Predicate.isString(module) && module !== "")) refuse("testExport.catalog.module", "a non-empty string", module);
  if (!(Predicate.isString(exportName) && exportName !== "")) refuse("testExport.catalog.exportName", "a non-empty string", exportName);
};

const checkedUpstreams = (upstreams: unknown): void => {
  if (!Array.isArray(upstreams)) return refuse("upstreams", "an array of labels", upstreams);
  if (upstreams.length > MAX_UPSTREAMS) refuse("upstreams", `at most ${MAX_UPSTREAMS} labels`, `${upstreams.length} labels`);
  const at = upstreams.findIndex((label: unknown) => !Predicate.isString(label));
  if (at >= 0) refuse(`upstreams[${at}]`, "a string label", upstreams[at]);
};

/**
 * Throws for an option that can never be right, before anything moves.
 *
 * A typed caller cannot reach these refusals; an untyped one can, and a configure is a
 * synchronous `void` command with no channel for a typed failure, so the refusal is an `Error`
 * naming the field, as `checkedIntervalMillis` and the timeline's capacity check do
 * (ADR-QD-191). The model's own inputs are checked by the model's `configure`.
 */
export const validateMountOptions = (options: MountDevtoolsOptions): void => {
  const url: unknown = options.url;
  if (url !== undefined && !(Predicate.isString(url) && url !== "")) refuse("url", "a non-empty string", url);
  const headers: unknown = options.headers;
  if (headers !== undefined && !Effect.isEffect(headers)) refuse("headers", "an Effect of request headers", headers);
  const credentials: unknown = options.credentials;
  if (credentials !== undefined && !member(CREDENTIALS, credentials)) {
    refuse("credentials", '"omit", "same-origin" or "include"', credentials);
  }
  const onLoad: unknown = options.onLoad;
  if (onLoad !== undefined && !Predicate.isFunction(onLoad)) refuse("onLoad", "a function", onLoad);
  const testExport: unknown = options.testExport;
  if (testExport !== undefined) checkedTestExport(testExport);
  const subjects: unknown = options.subjects;
  if (subjects !== undefined) checkedSubjects(subjects);
  const upstreams: unknown = options.upstreams;
  if (upstreams !== undefined) checkedUpstreams(upstreams);
  const shell: unknown = options.shell;
  if (shell === undefined) return;
  if (!Predicate.isObject(shell)) return refuse("shell", "a record", shell);
  const { placement, theme, toggleKey, styleNonce } = shell;
  if (placement !== undefined && !member(PLACEMENTS, placement)) {
    refuse("shell.placement", '"bottom" or "right"', placement);
  }
  if (theme !== undefined && !member(THEMES, theme)) refuse("shell.theme", '"system", "light" or "dark"', theme);
  if (toggleKey !== undefined) checkedToggleKey(toggleKey);
  if (styleNonce !== undefined && !Predicate.isString(styleNonce)) refuse("shell.styleNonce", "a string", styleNonce);
};
