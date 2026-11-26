import * as React from "react";

/**
 * INTERNAL — never exported from a barrel. How a host that wraps a `<DateInput>` learns that the
 * field holds a day its month does not have (`isImpossibleDate`), which the public surface only
 * expresses as a `null` value plus an invalid field.
 *
 * `DatePicker`'s typed row needs exactly this and nothing more: the row emits `null`, the draft
 * stays put, and Apply must not then confirm the OLD draft under a row that is visibly red. A
 * public `onInvalidChange` prop would be a second channel for a state the field already reports.
 */
export const ImpossibleDateReport = React.createContext<((impossible: boolean) => void) | null>(null);
