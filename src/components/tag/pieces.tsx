/* Presentational pieces shared by `Tag` and `TagGroup`'s internal selectable pill — the
 * persistent mini checkbox that conveys selection on a selectable pill (a 1:1 port of UUI's
 * TagCheckbox). The leading marker (dot/avatar) is no longer a Tag piece: callers compose it
 * as a node in the `leading` slot (`<Indicator size="sm"/>`, `<Avatar size="xxs"/>`, an icon).
 * Internal — NOT re-exported by the barrel.
 *
 * The close X used to live here as `TagCloseGlyph`; it is `XSmIcon` in `../icons` now, so `Tag`
 * and Combobox's `ChipRemove` (which must stay a Base UI part — it owns the removal behaviour —
 * so it borrows the glyph rather than rendering a whole `<Tag>`) both reach it from one place. */

import { CheckSmIcon } from "../icons";

import { tagCheckboxBoxClass, tagCheckboxGlyphClass, type TagSize } from "./shared";

/** Persistent mini checkbox (UUI TagCheckbox 1:1) — rendered by a `TagGroup` pill
 *  whenever `showCheck` is on. Purely presentational (`aria-hidden`): the parent
 *  Toggle's `data-pressed` / `data-disabled` drive the fill + glyph fade; selection
 *  is conveyed to assistive tech by the Toggle's `aria-pressed`. */
export function TagCheckbox({ size }: { size: TagSize }) {
  return (
    <span aria-hidden="true" data-tag-checkbox className={tagCheckboxBoxClass(size)}>
      <CheckSmIcon className={tagCheckboxGlyphClass(size)} />
    </span>
  );
}
