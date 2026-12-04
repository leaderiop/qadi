---
"@qadi/react": patch
---

`makeQadiAtoms` refuses a `maxTrackedQuestions` that is not a positive integer itself, before it builds anything, under the option's own name. The internal question book it builds no longer names `makeQadiAtoms` in its own refusal. The message a caller sees is unchanged.
