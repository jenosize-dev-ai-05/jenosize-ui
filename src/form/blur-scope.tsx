/* "The user is done with this field" — the ONE definition, for every bound control.
 *
 * RHF learns a field was blurred only when the binding calls `field.onBlur()`, and with
 * `Controller` (which is how every jenosize-ui control is bound) nothing calls it for you.
 * That is why `mode: "onBlur"` / `"onTouched"` used to work on `Form.Input` alone: it was
 * the only control that happened to wire a handler — the Select, the DateInput, the
 * NumberInput and every group silently validated on submit no matter what `mode` said.
 *
 * The obvious fix — forward an `onBlur` to each component — is wrong twice over. It is a
 * public prop on nine components, and a raw blur is not the question we are asking:
 *
 *   - a DateInput hops between its own segments,
 *   - a TagInput moves focus to a chip's ✕,
 *   - a Select moves focus INTO the listbox it just opened, which lives in a portal, so
 *     "is the new focus a DOM descendant?" answers *no* while the popup is plainly the
 *     same control.
 *
 * Each of those would mark the field blurred mid-interaction and, under `mode: "onBlur"`,
 * paint "required" over a control the user is still using. So the scope asks the real
 * question — *did focus land somewhere that is no longer this control?* — one task later,
 * once the browser has settled on the new `activeElement` (`focusout` fires BEFORE it).
 */

import * as React from "react";

/** Is `active` inside a popup that something in `root` owns? A portal breaks DOM
 *  containment, but the trigger still names its popup via `aria-controls`/`aria-owns` —
 *  and focus may land on the POSITIONER that wraps that popup, so test both directions. */
function ownsPopupWithFocus(root: HTMLElement, active: Element) {
  for (const owner of root.querySelectorAll("[aria-controls],[aria-owns]")) {
    for (const attribute of ["aria-controls", "aria-owns"] as const) {
      const id = owner.getAttribute(attribute);
      const popup = id ? root.ownerDocument.querySelector(`#${CSS.escape(id)}`) : null;
      if (popup && (popup.contains(active) || active.contains(popup))) return true;
    }
  }
  return false;
}

function stillFocused(root: HTMLElement) {
  const active = root.ownerDocument.activeElement;
  if (!active || active === root.ownerDocument.body) return false;
  return root.contains(active) || ownsPopupWithFocus(root, active);
}

export interface BlurScopeProps {
  /** Called once focus has actually left the control — this is `field.onBlur`. */
  onBlur: () => void;
  children: React.ReactNode;
}

/**
 * Wraps one bound control and reports when focus leaves it for good.
 *
 * The wrapper is `display: contents`, so it has no box: the control it holds stays the
 * layout child its parent expects (a `fullWidth` field still fills a grid cell, a row in
 * `flex gap-3` still gets the gap). It costs one element in the DOM tree, which is the
 * price of not putting the same focus bookkeeping on nine public prop surfaces.
 */
export function BlurScope({ onBlur, children }: BlurScopeProps) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const onBlurRef = React.useRef(onBlur);
  onBlurRef.current = onBlur;
  const pending = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (pending.current !== null) clearTimeout(pending.current);
    },
    []
  );

  const handleBlur = () => {
    if (pending.current !== null) clearTimeout(pending.current);
    // A macrotask, not a frame: `activeElement` is updated synchronously by the browser,
    // and a timeout also runs in jsdom (where rAF is not guaranteed to be scheduled).
    pending.current = setTimeout(() => {
      pending.current = null;
      const root = ref.current;
      if (root && !stillFocused(root)) onBlurRef.current();
    }, 0);
  };

  return (
    <span ref={ref} onBlur={handleBlur} style={{ display: "contents" }}>
      {children}
    </span>
  );
}
