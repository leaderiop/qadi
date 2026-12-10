/**
 * The subject key the dock holds once a host hands it `next`, with a key a sandbox of its own minted set aside.
 *
 * Pure. An Effect UI page's shared subject value, `QadiSubject`, stays the page's real subject while a sandbox is on, so
 * the natural wiring (`subjectKey: h.reads.qadiSubject.key`) hands the dock the page's own key. A host that hands it the
 * sandbox's per-activation key instead (the binding's private asking subject) hands the sandbox's own key, not a change of
 * subject, and reading it as one would end the sandbox the instant it began (ADR-QD-248). `owns` answers for every key the
 * binding minted in its life, not only the active one: a host's key reaches `configure` a render and a fiber after it
 * changed, so it may be one an earlier command minted, or one a reset has since cleared, and either is the same sandbox's
 * own (WR-B-02). It is absent when the binding keys nothing (React's seam does not).
 * Any other key, a third subject's included, is a real change and comes back as itself; so does the real key coming
 * back when the sandbox ends, which equals the key held before it started and so changes nothing.
 */
export const heldSubjectKey = (
  held: string | undefined,
  next: string | undefined,
  owns: ((key: string) => boolean) | undefined,
): string | undefined => (next !== undefined && owns?.(next) === true ? held : next);
