---
"@qadi/react": patch
---
A hydration seed is now read only while the provider's subject is the one it was hydrated for, or none is known yet. When the subject becomes another, or a signed-in subject signs out, the seed is spent for that registry and the question waits for the new subject's own answer; before, the first subject's allow could show for the second subject's first frames. A spent seed never comes back, through a return of the first subject or a recycle of the registry. The spend is silent: there is no new `HydrationEvent` and no mismatch is reported. No export is added and no signature changes (ADR-QD-217).
