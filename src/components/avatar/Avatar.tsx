import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as React from "react";

import { cn } from "../../lib/cn";

import { UserIcon, AvatarIndicator } from "./indicators";
import { AVATAR_SIZE, AVATAR_SHAPE, INDICATOR_BOX, getInitials } from "./shared";

export type { AvatarSize, AvatarShape, AvatarStatus } from "./shared";
import type { AvatarSize, AvatarShape, AvatarStatus } from "./shared";

export interface AvatarProps {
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
  /** Presence dot in the single bottom-right indicator slot. Hidden when `verified` or `badge` is set. */
  status?: AvatarStatus;
  /** Brand verification check in the bottom-right slot. Wins over `status`; hidden when `badge` is set. */
  verified?: boolean;
  /** Overrides the default user-icon fallback (shown when there is no image and no initials). Auto-sized; forced `aria-hidden`. */
  placeholderIcon?: React.ReactNode;
  /** Custom node (e.g. a company logo) in the bottom-right slot. Highest priority — wins over `verified`/`status`. Circular-cropped + contrast-ringed. */
  badge?: React.ReactNode;
  /** **Layout/spacing only** (margins, positioning), merged via `cn()`. Never restyles internals. */
  className?: string;
}

/** Fallback de-flicker window: only applied while a real `src` is loading so a
 *  cached image that resolves instantly never flashes the initials/icon. */
const FALLBACK_DELAY = 600;

export function Avatar(props: AvatarProps) {
  const { src, alt, name, size = "md", shape = "circle", status, verified = false, placeholderIcon, badge, className } = props;

  const hasName = typeof name === "string" && name.trim().length > 0;
  // At 16px there is no legible room for two-letter initials, so xxs always
  // falls back to the icon — but the accessible name (role/aria-label) is kept.
  const useInitials = hasName && size !== "xxs";
  const initials = hasName ? getInitials(name!) : "";
  const sizing = AVATAR_SIZE[size];
  const radius = AVATAR_SHAPE[shape];

  // Indicator placement mirrors Untitled UI: a custom badge sits slightly outset
  // (its ring would otherwise clip the avatar edge), the verified seal is flush
  // except at the smallest boxes where it nudges out a hair; the presence dot
  // stays flush. Precedence here matches AvatarIndicator's (badge > verified).
  const indicatorPosition = badge != null ? "-right-0.5 -bottom-0.5" : verified && (size === "xxs" || size === "xs") ? "-right-px -bottom-px" : undefined;

  return (
    <AvatarPrimitive.Root
      // Exposes the initials/icon fallback as a single named image. A bare
      // Base UI `Avatar.Root` <span> is role=generic, where `aria-label` is not
      // reliably announced — so we set role="img" explicitly whenever there is
      // an accessible name. With no name (the icon-only case) the avatar stays
      // decorative with no role/label.
      role={hasName ? "img" : undefined}
      aria-label={hasName ? name : undefined}
      className={cn("relative inline-flex shrink-0 align-middle select-none", sizing.box, radius, className)}
    >
      {src ? <AvatarPrimitive.Image src={src} alt={alt ?? name ?? ""} className={cn("absolute inset-0 size-full object-cover", radius)} /> : null}

      <AvatarPrimitive.Fallback
        delay={src ? FALLBACK_DELAY : undefined}
        className={cn("absolute inset-0 flex items-center justify-center overflow-hidden", "bg-bg-muted font-semibold text-fg-subtle", sizing.text, radius)}
      >
        {useInitials ? (
          initials
        ) : (
          <span aria-hidden="true" className={cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon)}>
            {placeholderIcon ?? <UserIcon />}
          </span>
        )}
      </AvatarPrimitive.Fallback>

      {/* Untitled UI double contrast ring: outer black/10% + inner white/30 so the
          avatar pops over pale images / backgrounds in both themes. Decorative top
          layers (paint above the image/fallback). */}
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 ring-1 ring-black/10 ring-inset", radius)} />
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-px ring-1 ring-white/30 ring-inset", radius)} />

      {/* Single bottom-right indicator slot — badge > verified > status. */}
      <AvatarIndicator
        badge={badge}
        verified={verified}
        status={status}
        boxClass={INDICATOR_BOX[size]}
        dotClass={sizing.dot}
        positionClass={indicatorPosition}
      />
    </AvatarPrimitive.Root>
  );
}
