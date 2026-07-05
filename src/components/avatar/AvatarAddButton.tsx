import * as React from "react";

import { cn } from "../../lib/cn";
import { Tooltip } from "../tooltip/Tooltip";

/** Matches the avatar boxes it sits beside: xs 24px · sm 32px · md 40px. */
export type AvatarAddButtonSize = "xs" | "sm" | "md";

const ADD_SIZE: Record<AvatarAddButtonSize, { root: string; icon: string }> = {
  xs: { root: "size-6", icon: "size-4" },
  sm: { root: "size-8", icon: "size-4" },
  md: { root: "size-10", icon: "size-5" },
};

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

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
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            {...rest}
            type={type}
            aria-label={title}
            className={cn(
              // UUI: border-dashed border-primary bg-primary text-fg-quaternary →
              // gray-300 dashed ring-slot border on the page surface, resting-icon gray.
              "flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-dashed border-border-strong bg-bg text-fg-quaternary",
              "transition duration-100 ease-linear hover:bg-bg-subtle hover:text-fg-quaternary-hover",
              // OUTSET focus convention: CSS outline, 2px ring + 2px transparent gap.
              "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
              ADD_SIZE[size].root,
              className
            )}
          >
            <PlusIcon className={ADD_SIZE[size].icon} />
          </button>
        }
      />
      <Tooltip.Content>{title}</Tooltip.Content>
    </Tooltip.Root>
  );
}
