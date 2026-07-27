/* Presentational pieces shared by `Tag` and `TagGroup`'s internal selectable pill — the
 * persistent mini checkbox that conveys selection on a selectable pill (a 1:1 port of UUI's
 * TagCheckbox). The leading marker (dot/avatar) is no longer a Tag piece: callers compose it
 * as a node in the `leading` slot (`<Indicator size="sm"/>`, `<Avatar size="xxs"/>`, an icon).
 * Internal — NOT re-exported by the barrel. */

import { tagCheckboxBoxClass, tagCheckboxGlyphClass, type TagSize } from "./shared";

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
