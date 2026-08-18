/**
 * The staged-draft engine every picker-in-a-popover shares.
 *
 * Lives in `src/lib/` for the same reason `use-controllable.ts`, `drag.ts` and `scroll-area.tsx` do:
 * it is a foundation TWO families need, and the alternative is one family importing the other. The
 * date family wrote it first, and importing it from `date-picker/` would be legal (the graph gate
 * forbids cycles and foundation→control, not this) while dragging date-fns, `DateInput` and the
 * preset rail into a colour-only bundle — exactly the transitive closure `graph.json` publishes.
 *
 * The Cancel/Apply ROW stays per component: it is copy plus Buttons, and copy comes from that
 * component's own `labels.ts`.
 */
import * as React from "react";

/**
 * When a change reaches the caller.
 *
 * ONE union rather than a `staged?: boolean`, so the "neither" state has a name and the default is a
 * real member. `DateCommit` is a published alias of this type.
 */
export type CommitMode = "instant" | "confirm";

export interface PickerDraft<T> {
  open: boolean;
  /** What the popover edits. Equal to the committed value under `commit="instant"`. */
  draft: T;
  /** Write the draft — and commit it immediately under `commit="instant"`. */
  setDraft: (next: T) => void;
  /** Hand this to `<Popover onOpenChange>`; it re-seeds the draft on every open. */
  onOpenChange: (next: boolean) => void;
  /** Commit the draft and close — the Apply button. */
  apply: () => void;
  close: () => void;
}

/**
 * The staged-draft engine, shared by every picker.
 *
 * Three things it settles, all of which were bugs waiting to happen:
 *
 * 1. **The draft is seeded from `value` on EVERY open, not once on mount.** Reopening after a Cancel
 *    must show the value, not the abandoned draft.
 * 2. **Cancel is not a callback.** It discards and closes, and the discard is implicit in (1) — so
 *    there is no `onCancel`/`onApply` pair, which would encode one question as two props and make
 *    presence imply UI.
 * 3. **Esc and outside-press behave as Cancel** under `commit="confirm"`. They close without
 *    committing, and (1) throws the draft away. The alternative — silently committing on dismissal —
 *    is a data-loss bug, so it is spelled out here and in the spec rather than left to inference.
 *
 * `onOpen` is where a panel re-seeds its own local state from the freshly staged value: the date
 * pickers use it for the visible month, and `ColorPicker`'s abandoned-tab stash occupies the same
 * slot — panel-local, dying with the draft it belonged to.
 */
export function usePickerDraft<T>(committed: T, commit: CommitMode, setCommitted: (next: T) => void, onOpen?: (seeded: T) => void): PickerDraft<T> {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraftState] = React.useState<T>(committed);

  const onOpenChange = (next: boolean) => {
    if (next) {
      setDraftState(committed);
      onOpen?.(committed);
    }
    setOpen(next);
  };

  const setDraft = (next: T) => {
    setDraftState(next);
    if (commit === "instant") setCommitted(next);
  };

  return {
    open,
    draft,
    setDraft,
    onOpenChange,
    apply: () => {
      setCommitted(draft);
      setOpen(false);
    },
    close: () => setOpen(false),
  };
}
