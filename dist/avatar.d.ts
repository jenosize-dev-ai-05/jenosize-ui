import * as React from 'react';
import { A as AvatarLabels } from './labels-DPrh0se9.js';

type AvatarSize = "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
type AvatarShape = "circle" | "square";
type AvatarStatus = "online" | "offline";

/** Matches the avatar boxes it sits beside: xs 24px · sm 32px · md 40px. */
type AvatarAddButtonSize = "xs" | "sm" | "md";
interface AvatarAddButtonProps extends Omit<React.ComponentPropsWithoutRef<"button">, "className" | "children" | "title"> {
    /** Circle diameter, matching the sibling avatars. @default "md" */
    size?: AvatarAddButtonSize;
    /** Accessible name AND tooltip label. @default "Add user" */
    title?: string;
    /** **Layout/spacing only** (margins, positioning), merged via `cn()`. Never restyles internals. */
    className?: string;
}
/** Untitled UI's AvatarAddButton — the dashed-border circular "add user" button
 *  that closes a team AvatarGroup composition. A real `<button>` wrapped in our
 *  Tooltip (the `title` doubles as `aria-label` + tooltip text). */
declare function AvatarAddButton(props: AvatarAddButtonProps): React.JSX.Element;

interface AvatarProps {
    /** Image URL. When omitted or it fails to load, the fallback (initials/icon) renders. */
    src?: string;
    /** Alt text for the `<img>`. Falls back to `name`. Pass an explicit empty string for a purely decorative image. */
    alt?: string;
    /** Person's name. Drives the derived initials (up to 2 letters, uppercased) and the root `aria-label`. */
    name?: string;
    /** Fixed pixel size of the avatar. @default "md" */
    size?: AvatarSize;
    /** Outer corner radius. @default "circle" */
    shape?: AvatarShape;
    /** Outer hairline frame: a `ring-1` of `--color-border-secondary_alt` plus per-size inner padding (Untitled UI's `border`). */
    border?: boolean;
    /** Presence dot in the single bottom-right indicator slot. Hidden when `verified` or `badge` is set. */
    status?: AvatarStatus;
    /** Brand verification check in the bottom-right slot. Wins over `status`; hidden when `badge` is set. */
    verified?: boolean;
    /** Numeric micro-badge (e.g. notification count) in the bottom-right slot. Lowest priority — any of `badge`/`verified`/`status` wins. */
    count?: number;
    /** Overrides the default user-icon fallback (shown when there is no image and no initials). Auto-sized; forced `aria-hidden`. */
    placeholderIcon?: React.ReactNode;
    /** Free-form fallback node (shown when there is no image, no initials, and no `placeholderIcon`). Renders as-is — the node controls its own look. */
    placeholder?: React.ReactNode;
    /** Custom node (e.g. a company logo) in the bottom-right slot. Highest priority — wins over `verified`/`status`/`count`. Circular-cropped + contrast-ringed. */
    badge?: React.ReactNode;
    /** Draws the focus-visible outline on the avatar itself when a wrapping link/button (marked `group`) is focused. */
    focusable?: boolean;
    /** Extra attributes spread onto the underlying `<img>` — e.g. `loading="lazy"`, `decoding`,
     *  `sizes`, `referrerPolicy`, `crossOrigin`, `fetchPriority`. `src`/`alt` are **excluded**: they
     *  have dedicated props that drive the fallback wiring too, so accepting them here would be a
     *  second channel for the same thing that quietly loses. `className` is merged.
     *  See `docs/type-safety-policy.md`. */
    imageProps?: Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt">;
    /** **Layout/spacing only** (margins, positioning), merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function Avatar(props: AvatarProps): React.JSX.Element;

interface AvatarGroupProps {
    /** Visible avatars before the rest collapse into a "+N" tile. @default all (no overflow) */
    max?: number;
    /** Total people represented, when it exceeds the avatars actually passed as children — so a
     *  stack of 4 loaded avatars can still read "+196". `+N` = `total − visible`. When omitted, N
     *  is derived from the children beyond `max`. If `total` overflows past the children, the "+N"
     *  tile is static (there are no hidden avatars to reveal).
     *
     *  It counts the WHOLE group, so it can never be below the number of children: a lower value
     *  would hide avatars that were actually passed, so `+N` floors at the hidden-child count and
     *  dev-warns instead. */
    total?: number;
    /** Size applied to every avatar and the +N tile; overrides each child's own size. @default "md" */
    size?: AvatarSize;
    /** Shape applied to every avatar and the +N tile. @default "circle" */
    shape?: AvatarShape;
    /** Overlap amount between stacked avatars. @default "normal" */
    spacing?: "normal" | "tight";
    /** Accessible name for the list, e.g. "Project members". */
    "aria-label"?: string;
    /** Fires when the "+N" tile is opened. Use for **server-side lazy reveal**: you render only the
     *  first page of avatars as children and set `total` to the real group size, so "+N" reads
     *  `total − visible` even though nothing is loaded behind it. Providing `onReveal` makes that "+N"
     *  interactive; on open, fetch the rest and feed them back as children — they then appear in the
     *  popover. (Client-side needs neither: pass every avatar as a child and omit `onReveal`.) */
    onReveal?: () => void;
    /** Show a loading state inside the reveal popover — e.g. keep it `true` while `onReveal` fetches. */
    revealing?: boolean;
    /** Override the Avatar family's own copy — the overflow tile, its trigger, the reveal list's
     *  empty line and the nameless-avatar fallback. Merges under
     *  `<JenosizeUIProvider labels={{ avatar }}>`; see `docs/i18n-policy.md`. */
    labels?: AvatarLabels;
    /** Pass `<Avatar>` elements; their `size`/`shape` are injected by the group. */
    children?: React.ReactNode;
    /** **Layout/spacing only** (margins, alignment), merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function AvatarGroup(props: AvatarGroupProps): React.JSX.Element;

/** AvatarLabelGroup is laid out at three densities (matches the avatar's sm/md/lg). */
type AvatarLabelGroupSize = "sm" | "md" | "lg";
interface AvatarLabelGroupProps {
    /** Avatar image URL. */
    src?: string;
    /** Alt text for the image; defaults to `title` when it's a string. */
    alt?: string;
    /** Primary line. When a string, it also drives the avatar's initials + accessible name. */
    title: React.ReactNode;
    /** Secondary line (e.g. email or @handle). Truncates. */
    subtitle?: React.ReactNode;
    /** Avatar size + text scale. @default "md" */
    size?: AvatarLabelGroupSize;
    /** Avatar shape. @default "circle" */
    shape?: AvatarShape;
    /** Presence dot on the avatar. */
    status?: AvatarStatus;
    /** Verified badge on the avatar. */
    verified?: boolean;
    /** Override the avatar's icon fallback. */
    placeholderIcon?: React.ReactNode;
    /** Extra attributes spread onto the underlying `<img>` — e.g. `loading="lazy"`, `decoding`,
     *  `sizes`, `referrerPolicy`, `crossOrigin`, `fetchPriority`. `src`/`alt` are **excluded**: they
     *  have dedicated props that drive the fallback wiring too, so accepting them here would be a
     *  second channel for the same thing that quietly loses. `className` is merged.
     *  See `docs/type-safety-policy.md`. */
    imageProps?: Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt">;
    /**
     * Draw the placeholder instead of the person — same box, same two line heights, same gaps, so
     * nothing moves when the data lands. @default false
     *
     * The placeholder always draws BOTH lines, even though `subtitle` is optional: while loading the
     * caller usually has neither value yet, so mirroring `subtitle != null` would draw one line and
     * then jump when the second arrives. A label group that never has a subtitle pays one line of
     * over-draw for that; the jump is the worse of the two.
     */
    loading?: boolean;
    /** **Layout/spacing only** (margin, width for truncation), merged via `cn()`. */
    className?: string;
}
declare function AvatarLabelGroup(props: AvatarLabelGroupProps): React.JSX.Element;

/** Profile photos use a larger, profile-only scale (72 / 96 / 160px). */
type AvatarProfilePhotoSize = "sm" | "md" | "lg";
interface AvatarProfilePhotoProps {
    /** Image URL. When omitted or it fails to load, the fallback (initials/icon) renders. */
    src?: string;
    /** Alt text for the `<img>`. Falls back to `name`. */
    alt?: string;
    /** Person's name. Drives the derived initials and the root `aria-label`. */
    name?: string;
    /** Box size: `sm` 72px · `md` 96px · `lg` 160px. @default "md" */
    size?: AvatarProfilePhotoSize;
    /** Outer corner radius. @default "circle" */
    shape?: AvatarShape;
    /** Presence dot in the bottom-right slot. Hidden when `verified`/`badge` is set. */
    status?: AvatarStatus;
    /** Verification seal in the bottom-right slot. Wins over `status`; hidden when `badge` is set. */
    verified?: boolean;
    /** Overrides the default icon fallback. */
    placeholderIcon?: React.ReactNode;
    /** Free-form fallback node (shown when there is no image, no initials, and no `placeholderIcon`). Renders as-is. */
    placeholder?: React.ReactNode;
    /** Custom node (e.g. a company logo) in the bottom-right slot. Highest priority. */
    badge?: React.ReactNode;
    /** Extra attributes spread onto the underlying `<img>` — e.g. `loading="lazy"`, `decoding`,
     *  `sizes`, `referrerPolicy`, `crossOrigin`, `fetchPriority`. `src`/`alt` are **excluded**: they
     *  have dedicated props that drive the fallback wiring too, so accepting them here would be a
     *  second channel for the same thing that quietly loses. `className` is merged.
     *  See `docs/type-safety-policy.md`. */
    imageProps?: Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt">;
    /**
     * Draw the placeholder instead of the photo — the same outer box at the same `size`/`shape`, so
     * nothing moves when the photo lands. @default false
     *
     * It replaces the whole two-layer frame rather than filling the inner circle: the hairline, gloss
     * and shadow are the PHOTO's treatment (they already gate on `!isFailed`), and painting them
     * around a grey disc reads as a broken image rather than as a pending one.
     */
    loading?: boolean;
    /** **Layout/spacing only**, merged via `cn()`. */
    className?: string;
}
declare function AvatarProfilePhoto(props: AvatarProfilePhotoProps): React.JSX.Element;

export { Avatar, AvatarAddButton, type AvatarAddButtonProps, type AvatarAddButtonSize, AvatarGroup, type AvatarGroupProps, AvatarLabelGroup, type AvatarLabelGroupProps, type AvatarLabelGroupSize, AvatarProfilePhoto, type AvatarProfilePhotoProps, type AvatarProfilePhotoSize, type AvatarProps, type AvatarShape, type AvatarSize, type AvatarStatus };
