/* Internal context linking `CheckboxGroup` to its child `Checkbox`es — the same
 * inheritance RadioGroup gives its items (size / disabled / invalid / bordered),
 * plus an `inGroup` flag so a grouped Checkbox drops its standalone `value`
 * default ("on") and lets its explicit `value` be the identity in the group's
 * `value` array.
 *
 * Intentionally NOT re-exported by the package barrel — internal plumbing,
 * exactly like `field/option-row.tsx` / `avatar/shared.ts`. */

import * as React from "react";

import type { CheckboxSize } from "./Checkbox";

export interface CheckboxGroupStyleContextValue {
  /** True inside a `CheckboxGroup` — children then require an explicit `value`. */
  inGroup: boolean;
  /** Group-level size inherited by every child (a child's own `size` wins). */
  size?: CheckboxSize;
  /** Group-level disabled — ORed into every child. */
  disabled: boolean;
  /** Group-level invalid — ORed into every child. */
  invalid: boolean;
  /** Group-level bordered default (a child's own `bordered` wins). */
  bordered: boolean;
}

export const CheckboxGroupStyleContext = React.createContext<CheckboxGroupStyleContextValue>({
  inGroup: false,
  disabled: false,
  invalid: false,
  bordered: false,
});
