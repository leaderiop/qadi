---
"@qadi/devtools": minor
---

**Breaking.** The dock's questions have their own cadence, `questionsIntervalMillis`, which defaults to the new `DEFAULT_QUESTIONS_INTERVAL_MILLIS` (two seconds). `diagnostics.intervalMillis` no longer paces them, so a host that set it to pace its questions sets `questionsIntervalMillis` instead; a host that set it to pace the poll changes nothing.

The Questions tab now shows the questions while the diagnostics poll is starting, and after the poll stopped before its first sample, where before it showed nothing: the gates feed alone reads what has been asked.

Additive: `GatesFeedInputs.supplied`, a list of questions asked elsewhere that wins over `questions`, whose thunk is then neither read nor ticked, and `DEFAULT_QUESTIONS_INTERVAL_MILLIS`.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
