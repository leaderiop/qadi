---
"@qadi/http": minor
---

**Breaking.** An open decision stream is now re-authorized by default. `decisionStreamRoute`, and `devtoolsRoutes` over it, re-run the guard against a fresh extraction from the original request every `DEFAULT_REAUTH_INTERVAL`, one minute, and end the stream at the first tick the check no longer passes, so a revoked reader's stream ends within a minute, with no terminal frame, and its client's next connection meets the guard's refusal. Before, a stream with no `reauth` option was never re-checked and outlived its authorization for as long as the connection stayed open.

`reauth` is now a closed option: `{ interval }` for another interval, or `"off"` to restore the old behaviour; `undefined` no longer means off, and a zero or negative interval still throws when the route is built. A host whose `SubjectExtractor` consults a live store pays one lookup a minute per open connection; a host whose extractor only validates a static token sees no revocation, because a token that is still valid stays valid. To keep the previous behaviour, pass `reauth: "off"`. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
