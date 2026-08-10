import * as React from "react";

import { cn } from "../../lib/cn";
import { PanelChrome, type PanelDividers } from "../../lib/panel";
import { SURFACE_BASE, SURFACE_EDGE_OVERLAY, SURFACE_PADDING, SURFACE_VARIANT, type SurfacePadding, type SurfaceVariant } from "../../lib/surface";

/*  Card — the in-flow panel surface.                                          */
/*                                                                             */
/*  No compound parts: the whole surface is prop-driven, exactly like Dialog    */
/*  (`title`/`description`/`footer` + a `children` body). A Card is Dialog      */
/*  minus the portal, so it needs no Tier-B exception — see docs/api-policy.md. */
/*                                                                             */
/*  Card authors NEITHER half of what it renders, and that is the point:        */
/*  the edge/fill recipe lives in `src/lib/surface.ts` (shared with Table's     */
/*  shell and the `bordered` option row) and the [header][body][footer] chrome  */
/*  lives in `src/lib/panel.tsx` (shared with Dialog and Drawer). All Card      */
/*  owns is the pairing of the two — so neither can drift here alone.           */

export type CardVariant = SurfaceVariant;
export type CardPadding = SurfacePadding;

/** `title` is a `ReactNode` here, which collides with the DOM's `title?: string` tooltip attribute. */
export interface CardProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
  /**
   * Edge + fill. Every member differs from its neighbours by FILL — `elevated` is a raised surface
   * (＋ `shadow-sm` in light, where a shadow can be seen) · `outlined` sits flush with the page,
   * for a card nested in an already-elevated surface or repeated in a dense list · `subtle` is a
   * sunken well that reads as background rather than as an object. @default "elevated"
   */
  variant?: CardVariant;
  /**
   * Inner gutter. `none` hands ALL spacing to the caller — use it for full-bleed content that must
   * reach the radius (a table, a media header). @default "md"
   */
  padding?: CardPadding;
  /**
   * Full-bleed rule between the header and body, and the body and footer — in the library-wide
   * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
   * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
   * @default "none"
   */
  dividers?: PanelDividers;
  /**
   * The card's headline. A `ReactNode`, so pass a heading element (`<h3>`) when the card should sit
   * in the document outline — the wrapper is a `<div>` precisely so that stays valid HTML.
   */
  title?: React.ReactNode;
  /** One supporting line under the title. */
  description?: React.ReactNode;
  /** Leading header node — an `<Avatar>`, an icon. The node keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing header node — a `<Badge>`, a `<DropdownMenu>` trigger, an action `<Button>`. */
  trailing?: React.ReactNode;
  /** Footer row, below the body. */
  footer?: React.ReactNode;
  /** **Layout/spacing only** (width, margin, grid/flex), merged via `cn()`. Never restyles the surface. */
  className?: string;
  /** The body. */
  children?: React.ReactNode;
}

export function Card({
  variant = "elevated",
  padding = "md",
  dividers = "none",
  title,
  description,
  leading,
  trailing,
  footer,
  className,
  children,
  ...rest
}: CardProps) {
  const hasHeader = title != null || description != null || leading != null || trailing != null;
  const hasChrome = hasHeader || footer != null;

  // `padding="none"` means a child reaches the border box — and an inset ring is a box-shadow on
  // the Card's OWN background layer, so any child that paints a fill covers it. Measured on the
  // playground's Overview tile (a full-bleed <Link> with `hover:bg-secondary`): at rest the left
  // edge was #EAECF0, on hover #F9FAFB — the hairline gone for as long as the pointer was over it.
  // Redraw the edge ABOVE the content there, the same fix Table's SHELL already ships for its
  // full-bleed <thead>. A padded Card cannot hit this, so it does not pay for the pseudo-element.
  const surface = cn(SURFACE_BASE, SURFACE_VARIANT[variant], padding === "none" && SURFACE_EDGE_OVERLAY, className);

  // No chrome ⇒ the Card is PURELY a box: it imposes no display or gap, so the caller's own
  // layout className (`grid`, `flex`, …) governs its children directly — which is also why this
  // branch does not go through `PanelChrome` (that scaffold always stacks). With chrome, the panel
  // owns the [header][body][footer] stack and the rhythm between them.
  if (!hasChrome) {
    return (
      <div {...rest} className={cn(surface, SURFACE_PADDING[padding])}>
        {children}
      </div>
    );
  }

  return (
    <PanelChrome
      render={<div {...rest} />}
      className={surface}
      padding={padding}
      dividers={dividers}
      title={title}
      description={description}
      leading={leading}
      trailing={trailing}
      footer={footer}
    >
      {children}
    </PanelChrome>
  );
}

Card.displayName = "Card";
