import * as React from "react";

/**
 * INTERNAL — never exported from a barrel. How a host that wraps a `<DateInput>` learns the two things
 * the public surface only expresses as a `null` value:
 *
 * - **`onImpossibleChange`** — the field holds a day its month does not have (`isImpossibleDate`), or a
 *   value outside its bounds. A STATE, reported from an effect: `DatePicker` disables Apply while it is
 *   true, so it must not confirm the OLD draft under a row that is visibly red. MUST be referentially
 *   stable (a `useState` setter) — it is an effect dependency.
 * - **`onCleared`** — the user has just emptied EVERY date segment with the keyboard. An EVENT, fired
 *   from the keystroke that did it, never from an effect: a field that MOUNTS empty (a picker opened with
 *   no value) is not a clearing, and under `commit="instant"` a report on mount would commit `null` for
 *   nothing. The picker clears its draft on this, so `DD/MM/YYYY` ＋ Apply yields `null` — before it was
 *   indistinguishable from "still typing" (both emit `null`), so the draft kept the old date and Apply
 *   confirmed it silently.
 *
 * A public `onInvalidChange` / `onClear` prop would be a second channel for states the field already
 * reports through its value.
 */
export interface DateInputReportHandlers {
  onImpossibleChange: ((impossible: boolean) => void) | null;
  onCleared: (() => void) | null;
}

export const DateInputReport = React.createContext<DateInputReportHandlers | null>(null);
