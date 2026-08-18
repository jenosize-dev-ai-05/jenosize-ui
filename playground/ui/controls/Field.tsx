import * as React from "react";

import { Tooltip } from "../../../src";
import { CircleHelpIcon } from "../../../src/components/icons/core";

export interface FieldProps {
  label: string;
  htmlFor?: string;
  /**
   * Id stamped on the `<label>`, for a control that cannot be reached by `htmlFor` — a
   * `<button role="switch">` or a Select trigger, which point `aria-labelledby` at it instead.
   */
  labelId?: string;
  /** What the prop does. Rendered as a help tooltip on the label, never as text under the control. */
  hint?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Label + control — the ONE cell shape every playground control renders through.
 *
 * It is one shape, and it is now one HEIGHT. The panel used to mix three cell shapes; that got fixed
 * to label-over-control, but the hint stayed as text UNDER the control, so a cell was two heights
 * depending on whether its prop happened to carry a sentence — and a grid row is as tall as its
 * tallest cell, so a 4-column panel read as ragged prose rather than a control surface. The hint is
 * now a `CircleHelpIcon` tooltip beside the label (the same affordance the library's own `FieldFrame`
 * ships as `tooltip`): the sentence is still one hover/focus away, the cell is always
 * label-row + control, and every row in the panel lines up.
 */
export function Field({ label, htmlFor, labelId, hint, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-1">
        <label id={labelId} htmlFor={htmlFor} className="truncate font-sans text-sm font-medium text-primary">
          {label}
        </label>
        {hint ? (
          <Tooltip content={hint} side="top">
            <button
              type="button"
              aria-label={`About ${label}`}
              className="flex shrink-0 cursor-pointer text-fg-quaternary transition-colors outline-none hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover"
            >
              <CircleHelpIcon className="size-3.5" />
            </button>
          </Tooltip>
        ) : null}
      </div>
      {children}
    </div>
  );
}
