---
"@qadi/react": patch
---

The hydration payload is version 3, because a disclosed trace may now carry the mark that says a denial could not be established. `hydrateDecisions` reads version 3 only: a client of the previous release refuses a version-3 payload whole as `UnsupportedPayloadVersion`, and a new client refuses a version-2 one the same way, so deploy the server and the client together. A withheld trace stays withheld, with no mark. The fixed group bumps every package to the highest level in the release, here the `@qadi/core` minor.
