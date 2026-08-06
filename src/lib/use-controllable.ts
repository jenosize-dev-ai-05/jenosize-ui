/**
 * The standard controlled/uncontrolled `value` + `defaultValue` + `onChange` triple, in one place.
 *
 * Lives in `src/lib/` for the same reason `date.ts` and `drag.ts` do: it is invisible to the
 * dependency-graph gate, so two component families can share it without either importing the other.
 * It was written first inside `calendar/use-calendar.ts`; the date family needed the identical hook,
 * and a second copy is how two spellings of one pattern start to disagree about whether `onChange`
 * fires in controlled mode (it does — see below).
 *
 * **This is NOT the one-state-owner concern** (AGENTS §11). That rule is about a component taking a
 * second DATA channel; `value` + `defaultValue` is the ordinary React idiom every control in this
 * library already uses, and the two do not interact.
 */
import * as React from "react";

/**
 * @param controlled  the caller's `value` — `undefined` means uncontrolled
 * @param uncontrolledInitial  the caller's `defaultValue`, read once
 * @param onChange  fires in BOTH modes
 */
export function useControllable<T>(
  controlled: T | undefined,
  uncontrolledInitial: T,
  onChange: ((value: T) => void) | undefined
): readonly [T, (next: T) => void] {
  const [uncontrolled, setUncontrolled] = React.useState(uncontrolledInitial);
  const isControlled = controlled !== undefined;
  const value = isControlled ? controlled : uncontrolled;
  const set = React.useCallback(
    (next: T) => {
      // Controlled: report and let the caller drive. Uncontrolled: keep our own copy AND report, so
      // `onChange` fires either way and a consumer can log both modes with one handler.
      if (!isControlled) setUncontrolled(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );
  return [value, set] as const;
}
