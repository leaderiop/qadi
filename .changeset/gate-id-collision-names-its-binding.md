---
"@qadi/core": patch
"@qadi/react": patch
---

`makeGateRegistry`'s `onIdCollision` is now told the binding of the registration that collided, as a second argument (`"react"` or `"effect-ui"`); a reporter that takes only the id still works. An atom set's default warning no longer says "two React roots ... give each a distinct `identifierPrefix`" for an Effect UI gate, whose ids come from its decision layer's counter and collide by design when two layers share one registry: it says both gates are kept and nothing needs fixing. The React wording is unchanged, and a supplied `onGateIdCollision` is still told every collision.
