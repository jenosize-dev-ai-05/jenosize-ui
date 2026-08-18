import { cn } from "../../src";

import { BlockAnchor, slugify } from "./anchor";
import { PROSE } from "./prose";

import type * as React from "react";

/** Where the section rule sits, and the spacing that goes with it. ONE table, because the two
 *  co-vary: a rule above a heading needs room above it, a rule below needs room below. Splitting
 *  them into two props would let a caller ask for a top rule with bottom padding. */
const DIVIDER = {
  top: "border-t border-secondary pt-10",
  bottom: "border-b border-secondary pb-3",
} as const;

export interface CategoryProps {
  /** Section heading. */
  title: string;
  /** Optional sub-line under the heading. */
  description?: React.ReactNode;
  /**
   * Which side carries the rule separating this section from the last. @default "top"
   *
   * `top` is the page-section divider used throughout; `bottom` is the tighter variant the newest
   * pages use where the heading sits directly above a single block.
   */
  divider?: keyof typeof DIVIDER;
}

/**
 * A demo-page section heading — the `<h2>` + optional sub-line + the rule between sections.
 *
 * Was copy-pasted into 28 of the 31 pages, in three variants that differed only by the
 * `description` type being needlessly narrowed (`string` in 4 of them, so a page could not pass a
 * `<code>` in its own sub-line) and by the divider side. 21 were byte-identical.
 */
export function Category({ title, description, divider = "top" }: CategoryProps) {
  return (
    <div id={slugify(title)} className={cn("group/anchor flex scroll-mt-28 flex-col gap-1", DIVIDER[divider])}>
      {/* The marker is positioned against the HEADING's own box, not this one: `divider="top"` puts
          `pt-10` on the outer box, and a marker anchored there would float ten spare units above the
          text it names. The group stays on the outer box so hovering the sub-line reveals it too. */}
      <div className="relative">
        <BlockAnchor id={slugify(title)} title={title} />
        <h2 className="text-xl font-semibold text-primary">{title}</h2>
      </div>
      {description ? <p className={cn(PROSE, "text-sm text-tertiary")}>{description}</p> : null}
    </div>
  );
}
