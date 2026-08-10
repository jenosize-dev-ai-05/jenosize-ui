import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnExclusive } from "../../lib/dev-warn";
import { UserIcon } from "../icons/core";
import { Skeleton } from "../skeleton/Skeleton";

import { AvatarIndicator, ContrastBorder } from "./indicators";
import { getInitials } from "./shared";

import type { AvatarShape, AvatarStatus } from "./shared";

/** Profile photos use a larger, profile-only scale (72 / 96 / 160px). */
export type AvatarProfilePhotoSize = "sm" | "md" | "lg";

export interface AvatarProfilePhotoProps {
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

const FALLBACK_DELAY = 600;

/** Untitled UI's two-layer frame: the root is a page-background circle with a
 *  `--color-border-secondary_alt` hairline ring and per-size padding (wider around a
 *  placeholder); the INNER circle carries the photo + shadow + contrast
 *  treatment, or the muted placeholder surface with its own hairline ring. */
const PROFILE: Record<
  AvatarProfilePhotoSize,
  {
    box: string;
    pad: string;
    padPlaceholder: string;
    icon: string;
    text: string;
    badge: string;
    dot: string;
    pos: string;
    shadow: string;
    hairline: "0.5" | "0.75";
    glossWidth: "1" | "1.5";
  }
> = {
  sm: {
    box: "size-18",
    pad: "p-[3px]",
    padPlaceholder: "p-1",
    icon: "size-9",
    // display-sm (30/38).
    text: "text-display-sm",
    badge: "size-5",
    dot: "size-4",
    pos: "right-0.5 bottom-0.5",
    // Untitled UI: sm profile photo carries no elevation.
    shadow: "",
    hairline: "0.5",
    glossWidth: "1",
  },
  md: {
    box: "size-24",
    pad: "p-1",
    padPlaceholder: "p-[5px]",
    icon: "size-12",
    // display-md (36/44, -0.02em) — the first step that carries tracking.
    text: "text-display-md",
    badge: "size-6",
    dot: "size-[1.125rem]",
    pos: "right-1 bottom-1",
    shadow: "shadow-xl",
    hairline: "0.75",
    glossWidth: "1.5",
  },
  lg: {
    box: "size-40",
    pad: "p-1.5",
    padPlaceholder: "p-[7px]",
    icon: "size-20",
    // display-xl (60/72, -0.02em).
    text: "text-display-xl",
    badge: "size-8",
    dot: "size-5",
    pos: "right-2 bottom-2",
    shadow: "shadow-2xl",
    hairline: "0.75",
    glossWidth: "1.5",
  },
};

const SHAPE: Record<AvatarShape, string> = {
  circle: "rounded-full",
  // House extension — UUI profile photos are circle-only.
  square: "rounded-2xl",
};

export function AvatarProfilePhoto(props: AvatarProfilePhotoProps) {
  const {
    src,
    alt,
    name,
    size = "md",
    shape = "circle",
    status,
    verified = false,
    placeholderIcon,
    placeholder,
    badge,
    imageProps,
    loading = false,
    className,
  } = props;

  // Mirrors Untitled UI's `!isFailed` gate: the photo treatment (hairline + gloss
  // + narrow frame padding) applies only while the image is actually shown.
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const showImage = src != null && imageLoaded;

  const hasName = typeof name === "string" && name.trim().length > 0;
  const initials = hasName ? getInitials(name!) : "";
  const sizing = PROFILE[size];
  const radius = SHAPE[shape];

  // THREE props target ONE bottom-right slot, resolved by the same documented priority chain
  // `Avatar` uses (badge › verified › status; there is no `count` here). This host reaches
  // `AvatarIndicator` directly rather than through `<Avatar>`, so it does not inherit that
  // component's check and owes its own — otherwise `verified` + `status` silently drops the status.
  warnExclusive("AvatarProfilePhoto", "indicator slot", [
    ["badge", badge != null],
    ["verified", verified],
    ["status", status != null],
  ]);

  if (loading) {
    return (
      // `aria-busy` on the region, never on the bar — it is `aria-hidden`, so this is the one place
      // the "loading" state is announced (see `src/components/skeleton/Skeleton.tsx`).
      <div aria-busy="true" className={cn("inline-flex shrink-0", className)}>
        <Skeleton shape={shape === "circle" ? "circle" : "bar"} className={cn(sizing.box, shape === "square" && SHAPE.square)} />
      </div>
    );
  }

  return (
    <AvatarPrimitive.Root
      role={hasName ? "img" : undefined}
      aria-label={hasName ? name : undefined}
      className={cn(
        // UUI frame: bg-primary + ring-1 ring-secondary_alt + per-size padding
        // (wider when showing the placeholder).
        "relative flex shrink-0 items-center justify-center bg-primary ring-1 ring-secondary_alt select-none",
        sizing.box,
        showImage ? sizing.pad : sizing.padPlaceholder,
        radius,
        className
      )}
    >
      {/* Inner content circle: photo (shadow + contrast treatment) or muted
          placeholder surface with its own hairline ring. */}
      <span
        className={cn(
          "relative flex size-full items-center justify-center overflow-hidden",
          radius,
          sizing.shadow,
          !showImage && "bg-tertiary ring-1 ring-secondary_alt"
        )}
      >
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
          className={cn("absolute inset-0 flex items-center justify-center overflow-hidden font-semibold text-quaternary", sizing.text, radius)}
        >
          {initials ? (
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

        {/* Untitled UI photo contrast treatment — hairline + gloss weights scale
            up at md/lg (0.75px outline, 1.5px gloss). Only over a loaded image. */}
        {showImage ? <ContrastBorder radius={radius} gloss hairline={sizing.hairline} glossWidth={sizing.glossWidth} /> : null}
      </span>

      <AvatarIndicator badge={badge} verified={verified} status={status} boxClass={sizing.badge} dotClass={sizing.dot} positionClass={sizing.pos} />
    </AvatarPrimitive.Root>
  );
}
