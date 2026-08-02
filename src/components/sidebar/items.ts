import type { DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import type * as React from "react";

/* -------------------------------------------------------------------------- */
/*  The Sidebar data channel — a RECURSIVE tree.                              */
/*                                                                             */
/*  `SidebarLink.items` holds more `SidebarLink`s, so a section can nest as    */
/*  deep as the app's information architecture actually goes — the same shape  */
/*  `DropdownMenuItem` already uses, which is why a collapsed section can be   */
/*  handed to `DropdownMenu` wholesale and come back as nested submenus.       */
/*                                                                             */
/*  Depth is expressed STRUCTURALLY, never as a number: each level renders its */
/*  children inside a nested `<ul>` that carries the indent and the guide      */
/*  line, so there is no `depth` prop to thread and no per-level style table   */
/*  to keep in sync. Separators and titled groups stay top-level only — a rule */
/*  inside a nested cluster has nothing to separate.                           */
/* -------------------------------------------------------------------------- */

/** How a row's `href` is compared against `Sidebar.activeHref`. */
export type SidebarMatch = "exact" | "prefix";

/**
 * When a row's `action` is visible. `hover` keeps the row quiet until you point
 * at it (UUI's recipe, and the default); `always` pins the control down for a
 * sidebar whose actions are the point — a "+" per section you are meant to see
 * without hunting, or a touch surface where there is no hover at all.
 */
export type SidebarActionReveal = "hover" | "always";

/**
 * The interactive control at a row's trailing edge — a "+" that creates
 * something in that section, or a "⋯" that opens a row menu. Revealed on hover
 * by default; `reveal: "always"` pins it down.
 *
 * Distinct from `trailing`, which is display-only (a count chip, a status dot).
 * This one is interactive, so it renders as a SIBLING of the row rather than
 * inside it: a `<button>` nested in an `<a>` is invalid HTML and the browser
 * silently drops one of the two activations.
 */
export interface SidebarRowAction {
  /** Accessible name and tooltip. Required — an icon-only control must be named. */
  label: string;
  /** The glyph. Sized by the action itself; the caller supplies a bare icon. */
  icon: React.ReactNode;
  /** Fires on press. Ignored when `items` is set — the menu owns the press. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Turns the action into a `DropdownMenu` trigger instead of a plain button. */
  items?: readonly DropdownMenuItem[];
  /**
   * Whether the control waits for a hover. `always` never fades it out — the
   * focus / open-menu escapes below become inert rather than wrong.
   * @default "hover"
   */
  reveal?: SidebarActionReveal;
}

/** One navigation row. With `items` it becomes a disclosure (expanded) or a
 *  flyout menu (collapsed) instead of a plain link. */
export interface SidebarLink {
  /** Row text. Also the accessible name, and the tooltip label when collapsed. */
  label: string;
  /** Destination. Renders the row as an `<a>`; omit it for a pure `onClick` row. */
  href?: string;
  /**
   * `prefix` (the default) also matches deeper routes, so a `/employee` row stays
   * current at `/employee/create`. Use `exact` for a row that must NOT own its
   * descendants — typically because a sibling row already covers them.
   * @default "prefix"
   */
  match?: SidebarMatch;
  /** Leading node — an icon, an `<Indicator>`, an `<Avatar size="xxs">`. The caller owns its size and a11y. */
  leading?: React.ReactNode;
  /** Trailing node — a count is `<Badge seamless shape="pill" size="sm">N</Badge>`, which inherits the
   *  row's color. That is the same chip a tab strip uses (UUI ships one badge for both): the row label
   *  is `text-sm`, so a `size="md"` chip would sit a text step too large and 2px too tall in the line. */
  trailing?: React.ReactNode;
  /** Hover-revealed interactive control at the row's trailing edge. */
  action?: SidebarRowAction;
  /** Renders inert: no link, no focus, faded. */
  disabled?: boolean;
  /** Fires in addition to `Sidebar.onNavigate`. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Layout/spacing overrides for this row only (merged via `cn()`). */
  className?: string;
  /** Nested rows. Recursive — a child may own children of its own. */
  items?: SidebarLink[];
  /** Start this section expanded, even when it holds no current row. @default false */
  defaultOpen?: boolean;
}

/**
 * How the break between two clusters is drawn. `line` is the solid hairline
 * (Untitled UI's only divider); `dot` is the same rule drawn as dots — a
 * quieter break for a nav that already uses `line` to mark its major seams,
 * so the two weights can read as two levels of separation.
 */
export type SidebarSeparatorVariant = "line" | "dot";

/** A horizontal rule between clusters. */
export interface SidebarSeparator {
  separator: true;
  /**
   * The rule's texture — a solid hairline or a dotted one. Same footprint and
   * same token either way; the dots simply lay down less ink.
   * @default "line"
   */
  variant?: SidebarSeparatorVariant;
}

/** A titled cluster of rows, rendered under an uppercase subheading. */
export interface SidebarGroup {
  /** The subheading. */
  group: React.ReactNode;
  /** Rows in this cluster. */
  items: SidebarLink[];
}

export type SidebarItem = SidebarSeparator | SidebarGroup | SidebarLink;

/* Structural discrimination, in the same order `DropdownMenu`'s `ItemList` uses,
 * so the library's two data-driven nav components read identically. Order matters:
 * a group also has `items`, so it must be tested before the link case. */

export const isSidebarSeparator = (item: SidebarItem): item is SidebarSeparator => "separator" in item;

export const isSidebarGroup = (item: SidebarItem): item is SidebarGroup => "group" in item;
