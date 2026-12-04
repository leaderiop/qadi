---
"@qadi/http": minor
---

`portRoutes` and `portRoutesUnguarded` answer a question whose body is not declared `application/json` with `Refused: Malformed` (400) and read neither the body nor any port, as the decisions route already did. A cross-site form or `text/plain` post carries the session cookie with no preflight, so it could otherwise ask a host's ports about the signed-in user. `remotePortsLayer` already sends the header; a hand-written client that posts without it must now declare it.
