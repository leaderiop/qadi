---
"@qadi/devtools-ui": minor
---

`DevtoolsLoad`'s `Failed` stage is now `"probe" | "chunk" | "options"`. A dock whose model refuses the options it is handed at load (a bad `capacity`, say) is reported as `Failed { stage: "options" }` instead of `"chunk"`; its error, which names the field, still reaches the page's error handler. A host that matched `stage: "chunk"` to catch every post-probe failure should match `"options"` too; a failed import is still `"chunk"`.
