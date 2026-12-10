/**
 * The subject key the dock holds once a host hands it `next`, with the key a sandbox of its own minted set aside.
 *
 * Pure. An Effect UI page's shared subject value, `QadiSubject`, stays the page's real subject while a sandbox is on, so
 * the natural wiring (`subjectKey: h.reads.qadiSubject.key`) hands the dock the page's own key. A host that hands it the
 * sandbox's per-activation key instead (the binding's private asking subject) hands the sandbox's own key, not a change of
 * subject, and reading it as one would end the sandbox the instant it began (ADR-QD-248). `own` is the key
 * the active sandbox minted, and absent when none is active or the binding keys nothing (React's seam does not).
 * Any other key, a third subject's included, is a real change and comes back as itself; so does the real key coming
 * back when the sandbox ends, which equals the key held before it started and so changes nothing.
 */
export const heldSubjectKey = (
  held: string | undefined,
  next: string | undefined,
  own: string | undefined,
): string | undefined => (own !== undefined && next === own ? held : next);
