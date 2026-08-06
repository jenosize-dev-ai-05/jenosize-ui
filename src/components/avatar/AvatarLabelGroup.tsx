import * as React from "react";

import { cn } from "../../lib/cn";

import { Avatar } from "./Avatar";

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

export function AvatarLabelGroup(props: AvatarLabelGroupProps) {
  const { src, alt, title, subtitle, size = "md", shape = "circle", status, verified, placeholderIcon, imageProps, className } = props;

  const text = LABEL_TEXT[size];
  const name = typeof title === "string" ? title : undefined;

  return (
    <div className={cn("inline-flex items-center font-sans", LABEL_GAP[size], className)}>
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
