import { Popover } from "@base-ui/react/popover";
import * as React from "react";

import { cn } from "../../lib/cn";
import { POPUP_MOTION } from "../overlay/motion";

import { AVATAR_SIZE, AVATAR_SHAPE } from "./shared";

import type { AvatarSize, AvatarShape } from "./shared";

export interface AvatarGroupProps {
  /** Visible avatars before the rest collapse into a "+N" tile. @default all (no overflow) */
  max?: number;
  /** Total people represented, when it exceeds the avatars actually passed as children — so a
   *  stack of 4 loaded avatars can still read "+196". `+N` = `total − visible`. When omitted, N
   *  is derived from the children beyond `max`. If `total` overflows past the children, the "+N"
   *  tile is static (there are no hidden avatars to reveal). */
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

type AvatarChild = React.ReactElement<{ size?: AvatarSize; shape?: AvatarShape; name?: string; src?: string }>;

export function AvatarGroup(props: AvatarGroupProps) {
  const { max, total, size = "md", shape = "circle", spacing = "normal", "aria-label": ariaLabel, onReveal, revealing = false, children, className } = props;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !ariaLabel) {
    console.warn("[jenosizeui] <AvatarGroup> should have an `aria-label` to name the list of avatars.");
  }

  const items = React.Children.toArray(children).filter(React.isValidElement) as AvatarChild[];
  const limit = max != null ? Math.max(0, max) : items.length;
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);
  // Overflow count: an explicit `total` wins (so 4 avatars can read "+196"); otherwise it is the
  // count of children beyond `max`.
  const overflow = Math.max(0, (total != null ? total : items.length) - visible.length);
  // The "+N" opens a popover when there are real hidden avatars behind it (client-side), OR when an
  // `onReveal` handler is wired up to fetch them on demand (server-side lazy reveal).
  const canReveal = hidden.length > 0 || onReveal != null;
  // Rows to skeleton while a server fetch is in flight — sized to the "+N", capped so the popover
  // stays compact.
  const pendingRows = Math.min(overflow, 6);

  const radius = AVATAR_SHAPE[shape];
  const overlap = OVERLAP[size][spacing];
  const sizing = AVATAR_SIZE[size];

  const tile = cn("inline-flex items-center justify-center bg-bg-muted font-semibold text-fg-subtle select-none", sizing.box, sizing.text, radius);

  return (
    <ul role="list" aria-label={ariaLabel} className={cn("flex items-center", className)}>
      {visible.map((child, i) => (
        <li
          key={i}
          style={{ zIndex: items.length - i }}
          className={cn("relative inline-flex ring-[1.5px] ring-bg transition-transform focus-within:z-10 hover:z-10", radius, i > 0 && overlap)}
        >
          {React.cloneElement(child, { size, shape })}
        </li>
      ))}

      {overflow > 0 ? (
        <li style={{ zIndex: 0 }} className={cn("relative inline-flex ring-[1.5px] ring-bg", radius, visible.length > 0 && overlap)}>
          {canReveal ? (
            <Popover.Root onOpenChange={(open) => open && onReveal?.()}>
              <Popover.Trigger
                aria-label={`Show ${overflow} more`}
                className={cn(tile, "cursor-pointer transition-colors outline-none hover:bg-bg-muted-hover focus-visible:ring-2 focus-visible:ring-ring")}
              >
                +{overflow}
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner side="top" sideOffset={8} className="z-50 outline-none">
                  <Popover.Popup
                    className={cn(
                      "max-h-72 min-w-48 overflow-auto rounded-md bg-bg p-1 font-sans text-sm text-fg shadow-lg ring-1 ring-border-alt ring-inset",
                      POPUP_MOTION
                    )}
                  >
                    <ul role="list" aria-busy={revealing || undefined} className="flex flex-col gap-0.5">
                      {revealing ? (
                        Array.from({ length: pendingRows }, (_, i) => (
                          <li key={i} className="flex items-center gap-2 rounded-sm px-2 py-1.5">
                            <span className={cn("animate-pulse bg-bg-muted", AVATAR_SIZE.sm.box, radius)} />
                            <span className="h-3 w-24 animate-pulse rounded-full bg-bg-muted" />
                          </li>
                        ))
                      ) : hidden.length > 0 ? (
                        hidden.map((child, i) => (
                          <li key={i} className="flex items-center gap-2 rounded-sm px-2 py-1.5">
                            {React.cloneElement(child, { size: "sm", shape })}
                            <span className="truncate text-fg-secondary">{child.props.name ?? "Unknown"}</span>
                          </li>
                        ))
                      ) : (
                        <li className="px-2 py-1.5 text-fg-muted">No one to show</li>
                      )}
                    </ul>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          ) : (
            <span role="img" aria-label={`${overflow} more`} className={tile}>
              +{overflow}
            </span>
          )}
        </li>
      ) : null}
    </ul>
  );
}
