import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnExclusive } from "../../lib/dev-warn";
import { UserIcon } from "../icons/core";

import { AvatarIndicator, ContrastBorder } from "./indicators";
import { AVATAR_SIZE, AVATAR_SHAPE, BORDER_PAD, INDICATOR_BOX, getInitials } from "./shared";

export type { AvatarSize, AvatarShape, AvatarStatus } from "./shared";
export * from "./AvatarAddButton";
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

/** Fallback de-flicker window: only applied while a real `src` is loading so a
 *  cached image that resolves instantly never flashes the initials/icon. */
const FALLBACK_DELAY = 600;

export function Avatar(props: AvatarProps) {
  const {
    src,
    alt,
    name,
    size = "md",
    shape = "circle",
    border = false,
    status,
    verified = false,
    count,
    placeholderIcon,
    placeholder,
    badge,
    focusable = false,
    imageProps,
    className,
  } = props;

  // FOUR props target ONE bottom-right slot, resolved by a documented priority chain
  // (badge › verified › status › count). A discriminated union would be more honest but materially
  // worse to write — `verified` as a boolean is the whole appeal — so the chain stays and the
  // contradiction is reported instead. See `docs/type-safety-policy.md` (Tier 5).
  warnExclusive("Avatar", "indicator slot", [
    ["badge", badge != null],
    ["verified", verified],
    ["status", status != null],
    ["count", count != null],
  ]);

  // Mirrors Untitled UI's `canShowImage`: the white gloss must never render over
  // the fallback, so it is gated on the image having actually LOADED (a broken
  // `src` keeps showing plain initials/icon).
  const [imageLoaded, setImageLoaded] = React.useState(false);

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
  // A custom badge and the numeric count both carry a page-bg cutout ring, so they sit
  // slightly outset (their ring would otherwise clip the avatar edge); the verified seal
  // nudges out a hair only at the smallest boxes; the presence dot stays flush.
  const indicatorPosition =
    badge != null || count != null ? "-right-0.5 -bottom-0.5" : verified && (size === "xxs" || size === "xs") ? "-right-px -bottom-px" : undefined;

  return (
    <AvatarPrimitive.Root
      // Exposes the initials/icon fallback as a single named image. A bare
      // Base UI `Avatar.Root` <span> is role=generic, where `aria-label` is not
      // reliably announced — so we set role="img" explicitly whenever there is
      // an accessible name. With no name (the icon-only case) the avatar stays
      // decorative with no role/label.
      role={hasName ? "img" : undefined}
      aria-label={hasName ? name : undefined}
      className={cn(
        "relative inline-flex shrink-0 align-middle select-none",
        sizing.box,
        radius,
        // UUI `focusable`: group-scoped CSS outline for link/button-wrapped avatars
        // (transparent 2px gap, never clipped — the OUTSET focus convention).
        focusable && "outline-transparent group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus-ring",
        // UUI `border`: outer hairline frame + per-size inner padding.
        border && "ring-1 ring-secondary_alt",
        border && BORDER_PAD[size],
        className
      )}
    >
      {/* Inner content circle — shrinks inside the `border` frame padding. */}
      <span className={cn("relative inline-flex size-full items-center justify-center overflow-hidden", radius)}>
        {src ? (
          <AvatarPrimitive.Image
            {...imageProps}
            src={src}
            alt={alt ?? name ?? ""}
            onLoadingStatusChange={(imageStatus) => setImageLoaded(imageStatus === "loaded")}
            className={cn("absolute inset-0 size-full object-cover", radius, imageProps?.className)}
          />
        ) : null}

        <AvatarPrimitive.Fallback
          delay={src ? FALLBACK_DELAY : undefined}
          className={cn("absolute inset-0 flex items-center justify-center overflow-hidden", "bg-tertiary font-semibold text-quaternary", sizing.text, radius)}
        >
          {useInitials ? (
            initials
          ) : placeholderIcon != null ? (
            <span aria-hidden="true" className={cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon)}>
              {placeholderIcon}
            </span>
          ) : (
            (placeholder ?? (
              <span aria-hidden="true" className={cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon)}>
                <UserIcon />
              </span>
            ))
          )}
        </AvatarPrimitive.Fallback>

        {/* Untitled UI contrast border (dark hairline + masked top/bottom white gloss).
            The gloss shows only over a LOADED image and only on the larger boxes
            (skipped at xxs/xs, where a white edge would overwhelm the avatar). */}
        <ContrastBorder radius={radius} gloss={src != null && imageLoaded && size !== "xxs" && size !== "xs"} />
      </span>

      {/* Single bottom-right indicator slot — badge > verified > status > count. */}
      <AvatarIndicator
        badge={badge}
        verified={verified}
        status={status}
        count={count}
        boxClass={INDICATOR_BOX[size]}
        dotClass={sizing.dot}
        positionClass={indicatorPosition}
      />
    </AvatarPrimitive.Root>
  );
}
