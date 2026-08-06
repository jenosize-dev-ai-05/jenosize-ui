/* How a multi-select renders its selection inside the control — the ONE contract shared by
 * `Select` and `Combobox`.
 *
 * Both controls take `display` with the same two values and the same default, and both render the
 * count summary from the SAME component here, so the two can never drift (the frame-parity
 * principle of AGENTS §6 applied to the list family). The pill/chip alternative is NOT here: each
 * control renders its own pill (a view-only `<Tag>` for Select, a Base UI `Combobox.Chip` for
 * Combobox) and shares only the row container, which lives in `./tag-row`.
 */

import * as React from "react";

/** How a multi-selection is shown inside the control.
 *  - `"tags"` (default) — one pill per selected value, laid out by `useTagRow` (`./tag-row`), so
 *    `maxRows` governs whether the control wraps and grows or holds a bar height and scrolls.
 *  - `"count"` — a compact `"N selected"` summary (+ optional `supportingText`). The control keeps
 *    its fixed bar height at any selection size, and `maxRows` does not apply. */
export type MultiDisplay = "count" | "tags";

/** The `display="count"` summary: `"N selected"` plus an optional muted trailing note.
 *  The label keeps priority — it truncates only after the supporting text has given up its width. */
export function MultiValueCount({ count, supportingText }: { count: number; supportingText?: React.ReactNode }): React.ReactElement {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate font-medium text-primary">{count} selected</span>
      {supportingText ? <span className="shrink-0 truncate text-tertiary">{supportingText}</span> : null}
    </span>
  );
}
