import * as React from "react";

import { cn } from "../../lib/cn";
import { PlusIcon } from "../icons/core";
import { Tooltip } from "../tooltip/Tooltip";

/** Matches the avatar boxes it sits beside: xs 24px · sm 32px · md 40px. */
export type AvatarAddButtonSize = "xs" | "sm" | "md";

const ADD_SIZE: Record<AvatarAddButtonSize, { root: string; icon: string }> = {
  xs: { root: "size-6", icon: "size-4" },
  sm: { root: "size-8", icon: "size-4" },
  md: { root: "size-10", icon: "size-5" },
};

export interface AvatarAddButtonProps extends Omit<React.ComponentPropsWithoutRef<"button">, "className" | "children" | "title"> {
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
export function AvatarAddButton(props: AvatarAddButtonProps) {
  const { size = "md", title = "Add user", className, type = "button", ...rest } = props;

  return (
    <Tooltip content={title}>
      <button
        // ABOVE the spread on purpose. `aria-label` is an OVERRIDE — a caller who writes one is
        // saying the composed name is wrong — so the caller wins outright, and putting the default
        // first is what lets `{...rest}` beat it. Written AFTER the spread (where it used to sit)
        // it deleted the caller's value unconditionally, since `title` always has a default.
        // AGENTS §4: a value written after a spread merges or falls back, never overwrites.
        aria-label={title}
        {...rest}
        type={type}
        className={cn(
          // UUI: border-dashed border-primary bg-primary text-fg-quaternary →
          // gray-300 dashed ring-slot border on the page surface, resting-icon gray.
          "flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-dashed border-primary bg-primary text-fg-quaternary",
          "transition duration-100 ease-linear hover:bg-secondary hover:text-fg-quaternary_hover",
          // OUTSET focus convention: CSS outline, 2px ring + 2px transparent gap.
          "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          ADD_SIZE[size].root,
          className
        )}
      >
        <PlusIcon className={ADD_SIZE[size].icon} />
      </button>
    </Tooltip>
  );
}
