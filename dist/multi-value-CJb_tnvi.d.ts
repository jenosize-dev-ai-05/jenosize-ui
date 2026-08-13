/** How a multi-selection is shown inside the control.
 *  - `"tags"` (default) — one pill per selected value, laid out by `useTagRow` (`./tag-row`), so
 *    `maxRows` governs whether the control wraps and grows or holds a bar height and scrolls.
 *  - `"count"` — a compact `"N selected"` summary (+ optional `supportingText`). The control keeps
 *    its fixed bar height at any selection size, and `maxRows` does not apply. */
type MultiDisplay = "count" | "tags";

export type { MultiDisplay as M };
