import { Popover } from "@base-ui/react/popover";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { ScrollView } from "../../lib/scroll-area";
import { POPUP_MOTION } from "../overlay/motion";
import { Skeleton } from "../skeleton/Skeleton";

import { AVATAR_LABELS, type AvatarLabels } from "./labels";
import { AVATAR_SIZE, AVATAR_SHAPE } from "./shared";

import type { AvatarSize, AvatarShape } from "./shared";

export interface AvatarGroupProps {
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
  const {
    max,
    total,
    size = "md",
    shape = "circle",
    spacing = "normal",
    "aria-label": ariaLabel,
    onReveal,
    revealing = false,
    labels,
    children,
    className,
  } = props;
  const t = useLabels("avatar", AVATAR_LABELS, labels);

  if (!ariaLabel) devWarn("<AvatarGroup> should have an `aria-label` to name the list of avatars.");

  const items = React.Children.toArray(children).filter(React.isValidElement) as AvatarChild[];
  const limit = max != null ? Math.max(0, max) : items.length;
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);
  // Overflow count: an explicit `total` wins (so 4 avatars can read "+196"); otherwise it is the
  // count of children beyond `max`.
  //
  // `hidden.length` is a FLOOR, not a hint. The old `Math.max(0, …)` clamp let a `total` at or
  // below the visible count drive `overflow` to 0 — and `overflow > 0` is the ONLY condition that
  // renders the "+N" tile, which in turn is the only thing that renders the hidden children. So
  // `<AvatarGroup max={4} total={4}>` over ten children DROPPED six avatars, showed no tile, and
  // reported nothing: exactly the "a clamp hides the mistake" case AGENTS §4 names. The floor makes
  // the render lossless whatever `total` says, and the warning below reports the contradiction
  // instead of absorbing it.
  const stated = total != null ? total : items.length;
  const overflow = Math.max(hidden.length, stated - visible.length);
  if (total != null && total < items.length) {
    devWarn(
      `<AvatarGroup> \`total\` is ${total} but ${items.length} avatars were passed — \`total\` counts the WHOLE group, so it can never be below the children. Showing +${overflow} so none is dropped.`
    );
  }
  // The "+N" opens a popover when there are real hidden avatars behind it (client-side), OR when an
  // `onReveal` handler is wired up to fetch them on demand (server-side lazy reveal).
  const canReveal = hidden.length > 0 || onReveal != null;
  // Rows to skeleton while a server fetch is in flight — sized to the "+N", capped so the popover
  // stays compact.
  const pendingRows = Math.min(overflow, 6);

  const radius = AVATAR_SHAPE[shape];
  const overlap = OVERLAP[size][spacing];
  const sizing = AVATAR_SIZE[size];

  const tile = cn("inline-flex items-center justify-center bg-tertiary font-semibold text-quaternary select-none", sizing.box, sizing.text, radius);

  return (
    <ul role="list" aria-label={ariaLabel} className={cn("flex items-center", className)}>
      {visible.map((child, i) => (
        <li
          key={i}
          style={{ zIndex: items.length - i }}
          className={cn(
            "relative inline-flex ring-[1.5px] ring-bg-primary transition-transform duration-100 ease-linear focus-within:z-10 hover:z-10",
            radius,
            i > 0 && overlap
          )}
        >
          {React.cloneElement(child, { size, shape })}
        </li>
      ))}

      {overflow > 0 ? (
        <li style={{ zIndex: 0 }} className={cn("relative inline-flex ring-[1.5px] ring-bg-primary", radius, visible.length > 0 && overlap)}>
          {canReveal ? (
            <Popover.Root onOpenChange={(open) => open && onReveal?.()}>
              <Popover.Trigger
                aria-label={t.showMore({ count: overflow })}
                className={cn(
                  tile,
                  "cursor-pointer transition-colors duration-100 ease-linear outline-none hover:bg-quaternary focus-visible:ring-2 focus-visible:ring-focus-ring"
                )}
              >
                +{overflow}
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner side="top" sideOffset={8} className="z-50 outline-none">
                  <Popover.Popup
                    // `min-w-36` (144px) is DropdownMenu's floor — the two popups are deliberately one
                    // family, so they move together. Measured naturals here are 141–160px, i.e. the
                    // old 192px floor was padding every reveal by 32–51px.
                    className={cn("min-w-36 rounded-lg bg-primary p-1 text-sm text-primary shadow-lg ring-1 ring-secondary_alt ring-inset", POPUP_MOTION)}
                  >
                    {/* The cap + the scroll sit on an inner viewport, not on the Popup: the house
                        overlay bar positions against the ScrollView Root, and a mask on the Popup
                        would fade its own ring and ride the open/close translate. Same shape as
                        `PopupScrollViewport`, which Select and DropdownMenu already use. */}
                    <ScrollView viewportClassName="max-h-72">
                      <ul role="list" aria-busy={revealing || undefined} className="flex flex-col gap-0.5">
                        {revealing ? (
                          Array.from({ length: pendingRows }, (_, i) => (
                            <li key={i} className="flex items-center gap-2 rounded-md px-2 py-1.5">
                              {/* The avatar placeholder keeps the group's own `radius` (a square group
                                must not reveal circles), which is why it passes one rather than
                                taking `shape="circle"` — the name bar takes the house bar corner. */}
                              <Skeleton className={cn(AVATAR_SIZE.sm.box, radius)} />
                              <Skeleton className="h-3 w-24" />
                            </li>
                          ))
                        ) : hidden.length > 0 ? (
                          hidden.map((child, i) => (
                            <li key={i} className="flex items-center gap-2 rounded-md px-2 py-1.5">
                              {React.cloneElement(child, { size: "sm", shape })}
                              <span className="truncate text-secondary">{child.props.name ?? t.unknownName}</span>
                            </li>
                          ))
                        ) : (
                          <li className="px-2 py-1.5 text-tertiary">{t.empty}</li>
                        )}
                      </ul>
                    </ScrollView>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          ) : (
            <span role="img" aria-label={t.overflowCount({ count: overflow })} className={tile}>
              +{overflow}
            </span>
          )}
        </li>
      ) : null}
    </ul>
  );
}
