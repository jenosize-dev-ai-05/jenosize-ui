/* The SHARED footer for the two data-first listbox controls (Select + Combobox).
 *
 * Both controls pin the SAME two things under their options — a muted `meta`
 * status line and a stack of brand `actions` rows — via {@link ListboxAction}
 * (`docs/api-policy.md`: a bounded action slot, never a free-form footer). This
 * used to be copy-pasted into both files (`ACTION_ROW` + the render block),
 * which could silently drift. It now lives HERE so Select↔Combobox footer
 * parity is structural — a single source of truth, not a convention a guard
 * has to police. Add a footer capability once and both controls gain it.
 *
 * NOT shared here: the empty / loading rows. Those genuinely differ (Select
 * gates its `emptyMessage` on the flattened row count; Combobox owns
 * filter-driven empty + async loading rows), so each control renders its own.
 *
 * PLACEMENT CONTRACT: both controls render this as a SIBLING of the Base UI
 * `List` inside the popup — never inside it. The `List` is the `role="listbox"`
 * element and a `<button>` is not a legal listbox child (axe
 * `aria-required-children`). Focus still reaches the rows because the popup is
 * non-modal: one Tab out of the open list lands on the first action. */

import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";

import { CONTROL_ICON, type ControlSize } from "./control-size";

import type { ListboxAction } from "./options";
import type * as React from "react";

/** Brand-styled, keyboard-reachable footer action row — one class shared by
 *  every pinned action in both listbox controls. */
export const ACTION_ROW = cn(
  "flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 font-sans text-sm font-medium text-brand-secondary transition-colors outline-none",
  "hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
);

/** Renders the pinned `meta` line + `actions` rows shared by Select & Combobox.
 *  Emits nothing when both are absent (so callers can drop it in unconditionally). */
export function ListboxFooter({ meta, actions, size }: { meta?: React.ReactNode; actions?: ListboxAction[]; size: ControlSize }): React.ReactNode {
  return (
    <>
      {meta != null ? <div className="px-2.5 py-1.5 font-sans text-xs text-tertiary">{meta}</div> : null}
      {actions?.map((a, i) => (
        <button key={i} type="button" onClick={a.onClick} className={ACTION_ROW}>
          {/* Through the shared `Slot`, not a hand-rolled wrapper. `a.icon` is a CALLER's node, and
              AGENTS §4 is categorical that a slot never `aria-hidden`s one — that is a one-way door
              the caller cannot undo, and it is what silently dropped count chips from accessible
              names before. The carve-out is for a component's OWN fixed glyph (a chevron, a
              spinner); an action's icon is not that. `slots:check` could not see this because the
              rule keys on the literal prop names `leading`/`trailing`. */}
          {a.icon ? <Slot className={CONTROL_ICON[size]}>{a.icon}</Slot> : null}
          {a.label}
        </button>
      ))}
    </>
  );
}
