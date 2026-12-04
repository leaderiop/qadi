# Qadi in an Effect UI app

A newsroom whose pages are rendered by a per-request server handler, hydrated in the
browser without a flash of the wrong state, and enforced by `@qadi/http`. It is the
runnable evidence for [`@qadi/effect-ui`](../../apps/website/src/content/docs/docs/packages/effect-ui.md):
a decision is a query, a decisions allow is presentation, and enforcement is the
server's.

```bash
pnpm build                                          # the packages this consumes
pnpm --filter @qadi/example-effect-ui dev           # http://localhost:3221
pnpm --filter @qadi/example-effect-ui check         # step 16 of `pnpm check`
```

`dev` is a production build followed by the server (`PORT` overrides 3221; the
Next.js newsroom uses 3211). The example consumes `@qadi/*` through their `exports`
maps against the emitted `lib/`, as any other consumer does, so `pnpm build` comes
first.

---

## What it shows

- **Four policies** (`src/domain/policies.ts`): `readArticle`, `editArticle`,
  `publishArticle` and `publishWithSignOff`, the last an obligated allow for the
  editor. `editArticle` reads the article's id for a legal hold on four articles, so
  every row of the desk is a distinct question.
- **A desk of 200 rows**, each with its own gate. After the adoption window the desk
  re-checks all of them in two `/__decide` requests of 100 for `editArticle`, and
  again after a switch of user.
- **An article page whose publish action is hidden.** A reporter and a reader get
  HTML with no publish button, served and hydrated; an editor gets one. The sign-off
  chip renders the `obligated` arm, never the `allowed` one.
- **A late details gate** on the article page that asks `/__decide` on its own after
  adoption.
- **A fresh branch.** A page state that does not read as ours (another subject's
  entry, a missing or tampered payload) is refused whole and the app renders once
  from an emptied container.
- **Switching user and going back.** Sign-out, sign-in and the browser's back button
  never show the previous subject's allow in any frame.

## The session is an unsigned demo selector

`qadi_session` holds a persona name (`editor`, `reporter` or `reader`). It is
**unsigned**: authentication is outside Qadi, and a real application puts its own
session, a signed cookie or a token, behind `SubjectExtractor` instead. Copying this
cookie into production would let any visitor name themselves an editor. A missing,
empty or unknown value is core's `anonymous`.

There are two cookies, both `Secure` and `SameSite=Lax` on `/`:

| Cookie | `HttpOnly` | Who writes it | What it is |
| ------ | ---------- | ------------- | ---------- |
| `qadi_session` | yes | `POST /session`, cleared by sign-out | The persona. Read by the page render and by `/__decide`, never from a header. |
| `qadi_subject` | no | the server, on every render and on `GET /session` | The key of the subject the page was rendered for. The browser's only source of its own key. |

The key is an HMAC of the subject id, so it reveals nothing about who is asking. The
secret is `QADI_SUBJECT_SECRET` when set, and otherwise random bytes held for the life
of the process (so keys do not survive a restart, which is fine for a demo and wrong
for a deployment with more than one instance).

## Where enforcement lives

`src/server/api.ts` mounts two guarded routes with `addGuardedRoute`
(`GET /api/articles/:id` and `POST /api/articles/:id/publish`). Each evaluates the
policy against the article **the server holds**, on every request.

`/__decide` answers for the resource a client *describes*, because that is what a
decisions answer is: a question about what to show. A forged projection can make it
say `Allow`, and the same caller is still refused `403` by both guarded routes. A
decisions allow is presentation, never enforcement (see the page's "What the binding
does not do").

Nothing secret rides in page state. The canary is a sentinel string, `CANARY` in
`src/domain/articles.ts`, in the body of a draft the reader may not read; the tests
look for it in every place a browser could receive it.

---

## What is where

| Path | What it is |
| ---- | ---------- |
| `src/server/app.ts` | The app as one layer: the pages, the session routes, `/__decide`, the two guarded routes. Runtime-neutral; tests drive it through `HttpRouter.toWebHandler`. |
| `src/server/main.ts` | The Node entry: the server, the signal handling and the build's files. The only Node file. |
| `src/server/page.ts` | One render per request: the markup, the embedded page state and the cache headers (`private, no-store`, `Vary: Cookie`). |
| `src/server/session.ts` | The two cookies, the demo subject extractor and the session routes. |
| `src/client/start.ts` | `readPageState`, then `Adopt` hydrates and `Fresh` empties the container and mounts. |
| `src/ui/` | The components: `Desk`, `Article`, `Toolbar`, and `App`, whose subscriptions re-read the cookie on `pageshow`, `visibilitychange` and `focus`. |
| `src/domain/` | The catalog, the 200 deterministic articles and the three demo users. |

---

## Testing

Three layers, each claim tested where it can be observed deterministically. Titles
are the claims; run `pnpm --filter @qadi/example-effect-ui test` for the first two
and `test:e2e` for the third.

1. **Server render**, node, no socket (`Catalog`, `Session`, `Headers`,
   `Concurrency`, `Enforcement`). The real app layer through
   `HttpRouter.toWebHandler`. `a forged projection that /__decide allows is still
   refused 403 by both guarded routes`; `50 interleaved renders for two subjects
   each hold only their own subject's decisions`; every HTML status carries
   `private, no-store` and `Vary: Cookie`.
2. **In-process client** (`Hydration`, `Adoption.ssr`, `Fresh`, `Desk`, `Article`,
   `Canary`, `Switch.play`), happy-dom. The server half renders through the same
   handler; the client half hydrates the served HTML through a `fetch` that is that
   handler, with every `/__decide` call counted. `Ssr adopts every instance of the
   desk and the article page with no stored fetch inside the window`; `a page state
   that does not read as ours renders the app once from an emptied container`;
   `signing out shows Allowed in no frame and asks nothing as the previous subject`.
3. **Chromium against the production build** (`e2e/`): what only a real browser
   shows. The cookie attributes as stored, the requests by URL and time (nothing
   before the window closes, then the desk's two), a back-forward restore with its
   `pageshow`, and the hidden publish button served with JavaScript off.

`pnpm check` runs all of it as one step, named by command:
`pnpm --filter @qadi/example-effect-ui check` (typecheck, the vitest suite, the
build, then Playwright on port 3221).
