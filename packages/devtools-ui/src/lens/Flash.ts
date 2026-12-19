/**
 * The flash on a re-decision, as pure state (DVISL-07, ADR-QD-243).
 *
 * A gate whose decision id changed pulses for 600 ms. What is kept is the moment each flash ends,
 * so the driver's one fiber sleeps until the earliest end and the class's lifetime follows the
 * island's `Clock`, never `animationend`: a user who prefers reduced motion gets a static highlight
 * and no animation fires one. A second re-decision while a flash is running restarts its 600 ms.
 */

/** How long a flash lasts. The UI contract allows a small drift per its motion budget; this is exact. */
export const FLASH_MS = 600;

/** Each flashing gate's id and the millisecond at which its flash ends. */
export type FlashState = ReadonlyMap<string, number>;

/** `state` with every gate in `ids` flashing until `FLASH_MS` after `now`, restarting any that already were. */
export const startFlashes = (state: FlashState, ids: Iterable<string>, now: number): FlashState => {
  const next = new Map(state);
  for (const id of ids) next.set(id, now + FLASH_MS);
  return next;
};

/** `state` without the gates whose flash ends at or before `now`; the same state when none does. */
export const expire = (state: FlashState, now: number): FlashState => {
  const live = [...state].filter(([, until]) => until > now);
  return live.length === state.size ? state : new Map(live);
};
