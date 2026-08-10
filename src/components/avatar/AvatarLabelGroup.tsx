import * as React from "react";

import { cn } from "../../lib/cn";
import { Skeleton } from "../skeleton/Skeleton";

import { Avatar } from "./Avatar";
import { AVATAR_SHAPE, AVATAR_SIZE } from "./shared";

import type { AvatarShape, AvatarStatus } from "./shared";

/** AvatarLabelGroup is laid out at three densities (matches the avatar's sm/md/lg). */
export type AvatarLabelGroupSize = "sm" | "md" | "lg";

export interface AvatarLabelGroupProps {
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

const LABEL_TEXT: Record<AvatarLabelGroupSize, { title: string; subtitle: string }> = {
  sm: { title: "text-sm", subtitle: "text-xs" },
  md: { title: "text-sm", subtitle: "text-sm" },
  lg: { title: "text-md", subtitle: "text-md" },
};

const LABEL_GAP: Record<AvatarLabelGroupSize, string> = {
  sm: "gap-2",
  md: "gap-2",
  lg: "gap-2",
};

/* Placeholder line heights, one per size, tracking `LABEL_TEXT` above: `text-xs` → h-3,
 * `text-sm` → h-3.5, `text-md` → h-4. Widths are fixed rather than staggered because a name and an
 * email are two known-ish lengths, not prose — `SkeletonText`'s rhythm is for a paragraph. */
const LABEL_SKELETON: Record<AvatarLabelGroupSize, { title: string; subtitle: string }> = {
  sm: { title: "h-3.5 w-24", subtitle: "h-3 w-32" },
  md: { title: "h-3.5 w-28", subtitle: "h-3.5 w-36" },
  lg: { title: "h-4 w-32", subtitle: "h-4 w-40" },
};

export function AvatarLabelGroup(props: AvatarLabelGroupProps) {
  const { src, alt, title, subtitle, size = "md", shape = "circle", status, verified, placeholderIcon, imageProps, loading = false, className } = props;

  if (loading) {
    const bars = LABEL_SKELETON[size];
    return (
      // `aria-busy` on the region, never on the bars — they are `aria-hidden`, so this is the one
      // place the "loading" state is announced (see `src/components/skeleton/Skeleton.tsx`).
      <div aria-busy="true" className={cn("inline-flex items-center", LABEL_GAP[size], className)}>
        <Skeleton shape={shape === "circle" ? "circle" : "bar"} className={cn(AVATAR_SIZE[size].box, shape === "square" && AVATAR_SHAPE.square)} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <Skeleton className={bars.title} />
          <Skeleton className={bars.subtitle} />
        </div>
      </div>
    );
  }

  const text = LABEL_TEXT[size];
  const name = typeof title === "string" ? title : undefined;

  return (
    <div className={cn("inline-flex items-center", LABEL_GAP[size], className)}>
      {/* UUI's AvatarLabelGroup always renders its avatar with the outer `border` frame. */}
      <Avatar
        src={src}
        alt={alt ?? name}
        name={name}
        size={size}
        shape={shape}
        border
        status={status}
        verified={verified}
        placeholderIcon={placeholderIcon}
        imageProps={imageProps}
      />
      <div className="flex min-w-0 flex-col">
        {/* UUI truncates only the subtitle — the title wraps. */}
        <span className={cn("font-semibold text-primary", text.title)}>{title}</span>
        {subtitle != null ? <span className={cn("truncate font-normal text-tertiary", text.subtitle)}>{subtitle}</span> : null}
      </div>
    </div>
  );
}
