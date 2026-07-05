import * as React from "react";

import { type ScrollAxis, useScrollFade } from "../../lib/scroll-fade";

export interface ControlScrollFade<T extends HTMLElement> {
  /** Attach to the element that actually scrolls (native `<input>`/`<textarea>` or a segment row). */
  ref: React.RefObject<T | null>;
  /** Spread onto that element; carries the fade `mask-image` (undefined when not overflowing). */
  style: React.CSSProperties | undefined;
}

/** Shared scroll-fade wiring for bar-style controls (Input, NumberInput, PaymentInput, DateInput,
 *  Combobox input, Textarea). Fades the overflowing edge of a single-line control's content as a
 *  scroll hint instead of a hard clip. The element you attach `ref`/`style` to must NOT carry its
 *  own border (border belongs on a parent shell — a masked element's border fades too). Inert while
 *  `enabled` is false or the content fits. Pass `externalRef` to reuse a ref the control already
 *  owns (e.g. Textarea's autoResize ref). */
export function useControlScrollFade<T extends HTMLElement = HTMLInputElement>(
  enabled: boolean,
  axis: ScrollAxis = "horizontal",
  externalRef?: React.RefObject<T | null>
): ControlScrollFade<T> {
  const localRef = React.useRef<T | null>(null);
  const ref = externalRef ?? localRef;
  const { maskImage } = useScrollFade(ref, { axis, enabled });
  return {
    ref,
    style: maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined,
  };
}
