import * as React from "react";

import { cn } from "../../lib/cn";

import { AVATAR_SIZE, AVATAR_SHAPE } from "./shared";

import type { AvatarSize, AvatarShape } from "./shared";

export interface AvatarGroupProps {
  /** Visible avatars before the rest collapse into a "+N" tile. @default all (no overflow) */
  max?: number;
  /** Size applied to every avatar and the +N tile; overrides each child's own size. @default "md" */
  size?: AvatarSize;
  /** Shape applied to every avatar and the +N tile. @default "circle" */
  shape?: AvatarShape;
  /** Overlap amount between stacked avatars. @default "normal" */
  spacing?: "normal" | "tight";
  /** Accessible name for the list, e.g. "Project members". */
  "aria-label"?: string;
  /** Pass `<Avatar>` elements; their `size`/`shape` are injected by the group. */
  children?: React.ReactNode;
  /** **Layout/spacing only** (margins, alignment), merged via `cn()`. Never restyles internals. */
  className?: string;
}

/** Negative left margin per size: ≈ box×0.3 (normal) / box×0.45 (tight). */
const OVERLAP: Record<AvatarSize, { normal: string; tight: string }> = {
  xxs: { normal: "-ml-1", tight: "-ml-1.5" },
  xs: { normal: "-ml-1.5", tight: "-ml-2" },
  sm: { normal: "-ml-2", tight: "-ml-3" },
  md: { normal: "-ml-2.5", tight: "-ml-4" },
  lg: { normal: "-ml-3", tight: "-ml-5" },
  xl: { normal: "-ml-3.5", tight: "-ml-6" },
  "2xl": { normal: "-ml-4", tight: "-ml-7" },
};

export function AvatarGroup(props: AvatarGroupProps) {
  const { max, size = "md", shape = "circle", spacing = "normal", "aria-label": ariaLabel, children, className } = props;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !ariaLabel) {
    console.warn("[jenosizeui] <AvatarGroup> should have an `aria-label` to name the list of avatars.");
  }

  const items = React.Children.toArray(children).filter(React.isValidElement);
  const limit = max != null ? Math.max(0, max) : items.length;
  const visible = items.slice(0, limit);
  const overflow = items.length - visible.length;

  const radius = AVATAR_SHAPE[shape];
  const overlap = OVERLAP[size][spacing];
  const sizing = AVATAR_SIZE[size];

  return (
    <ul role="list" aria-label={ariaLabel} className={cn("flex items-center", className)}>
      {visible.map((child, i) => (
        <li
          key={i}
          style={{ zIndex: items.length - i }}
          className={cn("relative inline-flex ring-[1.5px] ring-bg transition-transform focus-within:z-10 hover:z-10", radius, i > 0 && overlap)}
        >
          {React.cloneElement(child as React.ReactElement<{ size?: AvatarSize; shape?: AvatarShape }>, {
            size,
            shape,
          })}
        </li>
      ))}

      {overflow > 0 ? (
        <li style={{ zIndex: 0 }} className={cn("relative inline-flex ring-[1.5px] ring-bg", radius, visible.length > 0 && overlap)}>
          <span
            role="img"
            aria-label={`${overflow} more`}
            className={cn("inline-flex items-center justify-center bg-bg-muted font-semibold text-fg-subtle select-none", sizing.box, sizing.text, radius)}
          >
            +{overflow}
          </span>
        </li>
      ) : null}
    </ul>
  );
}
