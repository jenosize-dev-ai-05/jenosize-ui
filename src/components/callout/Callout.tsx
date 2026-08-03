import * as React from "react";

import { cn } from "../../lib/cn";
import { FG, SUBTLE, type SemanticColor } from "../../lib/color";
import { Button } from "../button/Button";

/**
 * A full-panel state block: the final, intended UI for a region that has no content.
 *
 * It covers four situations that look identical and read differently — nothing matched a search,
 * there is no data yet, a request failed, you are offline — so the component is one shape with a
 * `tone` and a caller-supplied `icon`/copy rather than four components.
 *
 * **Naming.** `Callout` here is the FULL-PANEL block. An inline banner/alert (a form-level notice,
 * a docs admonition) is a different component and must take a different name — `Banner` or
 * `Notice`. Do not overload this one.
 *
 * Drop it into a `<Table empty>`, an empty tab, an empty list, a 404 body — anywhere a region
 * would otherwise render nothing and leave the user wondering whether it broke.
 */
export interface CalloutAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /** `primary` is the one thing you want pressed; everything else is `secondary`. @default "secondary" */
  variant?: "primary" | "secondary";
}

export type CalloutSize = "sm" | "md" | "lg";

export interface CalloutProps {
  /** The headline. Say what is true, not what is missing — "No approvals waiting" beats "Empty". */
  title: React.ReactNode;
  /** One line explaining what would put content here, or what to do next. */
  description?: React.ReactNode;
  /** A glyph, shown in a tone-tinted round container. Sized by the component. */
  icon?: React.ReactNode;
  /** Tints the icon container. @default "neutral" */
  tone?: SemanticColor;
  /** @default "md" */
  size?: CalloutSize;
  /**
   * Bounded action rows — a label plus a handler or an href. Deliberately not a node slot: an
   * empty state offers a next step, it is not a layout surface.
   */
  actions?: readonly CalloutAction[];
  /** Layout/spacing only. Never restyles internals. */
  className?: string;
}

const ROOT_SIZE: Record<CalloutSize, string> = {
  sm: "gap-3 px-6 py-10",
  md: "gap-4 px-8 py-16",
  lg: "gap-5 px-8 py-20",
};

const ICON_BOX: Record<CalloutSize, string> = {
  sm: "size-10 [&>svg]:size-5",
  md: "size-12 [&>svg]:size-6",
  lg: "size-14 [&>svg]:size-7",
};

const TITLE_SIZE: Record<CalloutSize, string> = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-lg",
};

const DESC_SIZE: Record<CalloutSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-md",
};

export function Callout({ title, description, icon, tone = "neutral", size = "md", actions, className }: CalloutProps) {
  return (
    <div className={cn("mx-auto flex w-full max-w-md flex-col items-center justify-center text-center", ROOT_SIZE[size], className)}>
      {icon ? (
        // The glyph is the component's own chrome, not a caller slot, so it is aria-hidden and
        // does NOT go through <Slot>: the title already carries the accessible message.
        <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full", ICON_BOX[size], SUBTLE[tone], FG[tone])}>
          {icon}
        </span>
      ) : null}

      <div className="flex flex-col gap-1">
        <p className={cn("font-semibold text-fg", TITLE_SIZE[size])}>{title}</p>
        {description ? <p className={cn("text-fg-muted", DESC_SIZE[size])}>{description}</p> : null}
      </div>

      {actions && actions.length > 0 ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actions.map((action) => (
            <Button
              key={action.label}
              size="sm"
              variant={action.variant === "primary" ? "primary" : "secondary"}
              onClick={action.onClick}
              {...(action.href ? { render: <a href={action.href} /> } : null)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

Callout.displayName = "Callout";
