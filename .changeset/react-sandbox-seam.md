---
"@qadi/react": minor
---

The provider has a development-only override slot (ADR-QD-248). `@qadi/react` gains an internal `#sandbox` import condition, shaped like `@qadi/devtools-ui`'s: under `development` the provider builds a slot that can hold an override, a second atom set in a registry of its own seeded with one subject, and under every other condition it builds none. While an override is set, every guard (`Can`, `Cannot`, `useCan`, `useDecision`, `usePolicies`, `useQuestions` and `useProjected`) renders the override's answer, keeps its question with the host mounted so leaving asks the host nothing again, and keeps registering with the provider's gate registry. The override ends when it is left, when the provider's subject id changes and when the provider unmounts, and a hydration seed of the real subject is never read for it.

`ProvidedDevtoolsFeed` gains a `sandbox` member, the seam the devtools island enters the override through, and it is `undefined` outside development, so a production page's feed has no slot for a script to set. No export is added: the seam's type is package-private, `useDecisionSuspense` keeps reading the host's answer while an override is set, and a host that does not mount the dock needs nothing.
