import * as React from "react";

import { cn } from "../../lib/cn";
import { type ScrollAxis, useScrollFade } from "../../lib/scroll-fade";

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
 *  max-height cap and carries a {@link useScrollFade} mask, so the surrounding `Popup` can keep
 *  border / shadow / radius / padding / open-close motion on its own (un-masked) shell — the mask
 *  never fades the border, and never rides the Popup's translate transform. */
export function PopupScrollViewport({ axis = "vertical", max, className, children }: PopupScrollViewportProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(ref, { axis });
  const overflow = axis === "vertical" ? "overflow-y-auto" : "overflow-x-auto";
  const capKey = axis === "vertical" ? "maxHeight" : "maxWidth";

  return (
    <div
      ref={ref}
      className={cn(overflow, "overscroll-contain outline-none", className)}
      style={{ [capKey]: max, ...(maskImage && { maskImage, WebkitMaskImage: maskImage }) }}
    >
      {children}
    </div>
  );
}
