/* Presentational pieces shared by `Tag` and `TagGroup`'s internal selectable pill — the
 * persistent mini checkbox that conveys selection on a selectable pill (a 1:1 port of UUI's
 * TagCheckbox). The leading marker (dot/avatar) is no longer a Tag piece: callers compose it
 * as a node in the `leading` slot (`<Indicator size="sm"/>`, `<Avatar size="xxs"/>`, an icon).
 * Internal — NOT re-exported by the barrel. */

import { tagCheckboxBoxClass, tagCheckboxGlyphClass, type TagSize } from "./shared";

/** The tag close X — UUI's XClose geometry (a 10/24 span), deliberately lighter than the
 *  shared `icons/XIcon` (12/24) that the field-level clear button uses. Shared so every
 *  removable pill draws the SAME glyph: `Tag`'s own close AND Combobox's `ChipRemove`
 *  (which must stay a Base UI part — it owns the removal behavior — so it borrows the
 *  glyph + `tagCloseClass` rather than rendering a whole `<Tag>`). Sized by the
 *  `[&_svg]:` classes on `tagCloseClass`; takes no props. */
export function TagCloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 7 7 17M7 7l10 10" />
    </svg>
  );
}

/** Persistent mini checkbox (UUI TagCheckbox 1:1) — rendered by a `TagGroup` pill
 *  whenever `showCheck` is on. Purely presentational (`aria-hidden`): the parent
 *  Toggle's `data-pressed` / `data-disabled` drive the fill + glyph fade; selection
 *  is conveyed to assistive tech by the Toggle's `aria-pressed`. */
export function TagCheckbox({ size }: { size: TagSize }) {
  return (
    <span aria-hidden="true" data-tag-checkbox className={tagCheckboxBoxClass(size)}>
      <svg viewBox="0 0 14 14" fill="none" className={tagCheckboxGlyphClass(size)}>
        <path d="M11.6666 3.5 5.24992 9.91667 2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
