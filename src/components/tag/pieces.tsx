/* Presentational pieces shared by `Tag`/`TagGroup.Item` and the Combobox
 * multi-select chips — the 16px avatar (with its icon fallback), the 8px dot, and
 * the persistent mini checkbox that conveys selection on `TagGroup.Item` (a 1:1
 * port of UUI's TagCheckbox). Internal — NOT re-exported by the package barrel. */

import * as React from "react";

import { TAG_AVATAR_BOX, TAG_DOT_COLOR, tagCheckboxBoxClass, tagCheckboxGlyphClass, type TagDotColor, type TagSize } from "./shared";

/** User-silhouette fallback shown when an avatar image is missing or fails. */
export function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

/** Leading 16px avatar (UUI's contrast hairline) with a graceful icon fallback. */
export function TagAvatar({ src, alt }: { src?: string; alt?: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <span className={TAG_AVATAR_BOX}>
      {src && !failed ? (
        <img className="size-full object-cover" src={src} alt={alt ?? ""} onError={() => setFailed(true)} />
      ) : (
        <UserIcon className="size-3 stroke-[2.25px] text-fg-quaternary" />
      )}
    </span>
  );
}

/** Leading dot (fixed 8px). Defaults to UUI's success color; the other colors map
 *  to the `--color-utility-*-accent` roles. */
export function TagDot({ color = "success" }: { color?: TagDotColor }) {
  return (
    <svg viewBox="0 0 8 8" fill="none" aria-hidden="true" className={`size-2 shrink-0 ${TAG_DOT_COLOR[color]}`}>
      <circle cx="4" cy="4" r="2.5" fill="currentColor" stroke="currentColor" />
    </svg>
  );
}

/** Leading avatar OR dot (avatar wins, Badge-style). */
export function TagLeading({ avatarSrc, avatarAlt, dot, dotColor }: { avatarSrc?: string; avatarAlt?: string; dot?: boolean; dotColor?: TagDotColor }) {
  if (avatarSrc) return <TagAvatar src={avatarSrc} alt={avatarAlt ?? ""} />;
  if (dot) return <TagDot color={dotColor} />;
  return null;
}

/** Persistent mini checkbox (UUI TagCheckbox 1:1) — rendered by `TagGroup.Item`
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
