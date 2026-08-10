import * as React from "react";

import { ScrollView } from "../../lib/scroll-area";
import { type ScrollAxis } from "../../lib/scroll-fade";

export interface PopupScrollViewportProps {
  /** Scroll axis. @default "vertical" */
  axis?: ScrollAxis;
  /** CSS length for the cap along the scroll axis (max-height for vertical, max-width for horizontal),
   *  e.g. `"var(--available-height)"`. */
  max?: string;
  /** Extra classes for the viewport (padding, etc.). */
  className?: string;
  children: React.ReactNode;
}

/** Inner scroll viewport for Base UI popups (Menu/Combobox/…). It owns the `overflow` + the
 *  max-height cap and carries the house overlay scrollbar plus a `useScrollFade` mask, so the
 *  surrounding `Popup` can keep border / shadow / radius / padding / open-close motion on its own
 *  (un-masked) shell — the mask never fades the border, and never rides the Popup's translate
 *  transform.
 *
 *  The cap goes on the VIEWPORT rather than the ScrollView Root: the Root then shrink-wraps it, which
 *  is what keeps a popup's content-driven width (`w-fit` on DropdownMenu, `--anchor-width` on Select)
 *  reporting the row list's max-content width. */
export function PopupScrollViewport({ axis = "vertical", max, className, children }: PopupScrollViewportProps) {
  const capKey = axis === "vertical" ? "maxHeight" : "maxWidth";
  return (
    // `composite` unconditionally: every caller of this wraps a `role="menu"` or `role="listbox"`
    // row list, and those roles both own their own keyboard model and constrain what their children
    // may be. A focusable wrapper there is a second tab stop AND an axe violation.
    <ScrollView composite axis={axis} viewportClassName={className} viewportStyle={{ [capKey]: max }}>
      {children}
    </ScrollView>
  );
}
