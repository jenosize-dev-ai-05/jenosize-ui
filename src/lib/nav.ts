import type { RuleTexture } from "./rule";
import type { DropdownMenuItem } from "../components/dropdown-menu/DropdownMenu";
import type * as React from "react";

/* -------------------------------------------------------------------------- */
/*  The navigation data channel — ONE recursive model, shared by every nav.     */
/*                                                                             */
/*  `SidebarNavigation` and `HeaderNavigation` describe the same thing (an app  */
/*  menu: labels, destinations, nesting, which row is current) and differ only  */
/*  in how they lay it out. So the model and the "which row is current?" solver */
/*  live here in foundation rather than inside either component — two copies    */
/*  would be two spellings of one contract, and the matcher below is the part   */
/*  that is genuinely hard to get right (see `resolveActive`).                  */
/*                                                                             */
/*  `NavLink.items` holds more `NavLink`s, so a section nests as deep as the    */
/*  app's information architecture actually goes — the same shape               */
/*  `DropdownMenuItem` already uses, which is why a collapsed section can be    */
/*  handed to `DropdownMenu` wholesale and come back as nested submenus.        */
/*                                                                             */
/*  Depth is expressed STRUCTURALLY, never as a number: each level renders its  */
/*  children inside a nested `<ul>` that carries the indent and the guide       */
/*  line, so there is no `depth` prop to thread and no per-level style table    */
/*  to keep in sync. Separators and titled groups stay top-level only — a rule  */
/*  inside a nested cluster has nothing to separate.                            */
/*                                                                             */
/*  `import type` on `DropdownMenuItem` is deliberate and load-bearing: a type  */
/*  erases at build time, so this foundation module still has no runtime edge   */
/*  into `src/components/**` (same reasoning as `lib/surface.ts`).              */
/* -------------------------------------------------------------------------- */

/** How a row's `href` is compared against the nav's `activeHref`. */
export type NavMatch = "exact" | "prefix";

/**
 * When a row's `action` is visible. `hover` keeps the row quiet until you point
 * at it (UUI's recipe, and the default); `always` pins the control down for a
 * nav whose actions are the point — a "+" per section you are meant to see
 * without hunting, or a touch surface where there is no hover at all.
 */
export type NavActionReveal = "hover" | "always";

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
export interface NavRowAction {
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
  reveal?: NavActionReveal;
}

/** One navigation row. With `items` it becomes a disclosure (expanded) or a
 *  flyout menu (collapsed) instead of a plain link. */
export interface NavLink {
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
  match?: NavMatch;
  /** Leading node — an icon, an `<Indicator>`, an `<Avatar size="xxs">`. The caller owns its size and a11y. */
  leading?: React.ReactNode;
  /** Trailing node — a count is `<Badge seamless shape="pill" size="sm">N</Badge>`, which inherits the
   *  row's color. That is the same chip a tab strip uses (UUI ships one badge for both): the row label
   *  is `text-sm`, so a `size="md"` chip would sit a text step too large and 2px too tall in the line. */
  trailing?: React.ReactNode;
  /** Hover-revealed interactive control at the row's trailing edge. */
  action?: NavRowAction;
  /** Renders inert: no link, no focus, faded. */
  disabled?: boolean;
  /** Fires in addition to the nav's `onNavigate`. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /**
   * Render the row as THIS element instead — the router escape hatch
   * (`render={<Link href="/members" />}`), per the house `useRender` doctrine (AGENTS §4). Wins
   * over {@link NavLink.href}, and over the app-wide `link` on `<JenosizeUIProvider>`, which is
   * the same escape hatch declared once for every row instead of per row.
   *
   * Same shape and same name as `BreadcrumbItem.render`, deliberately: a caller who learned it on
   * one nav surface must not have to learn a second spelling on another.
   */
  render?: React.ReactElement;
  /** Layout/spacing overrides for this row only (merged via `cn()`). */
  className?: string;
  /** Nested rows. Recursive — a child may own children of its own. */
  items?: NavLink[];
  /** Start this section expanded, even when it holds no current row. @default false */
  defaultOpen?: boolean;
}

/** A horizontal rule between clusters. */
export interface NavSeparator {
  separator: true;
  /**
   * How the break is drawn — the library-wide texture vocabulary, the same one
   * `<Separator>` and a panel's `dividers` take. `line` is the solid hairline;
   * `dot` and `dashed` are the same rule and the same token laying down less
   * ink, so a nav can mark a major seam and a minor one without introducing a
   * second colour. Texture, never colour. See `docs/rule-policy.md`.
   * @default "line"
   */
  texture?: RuleTexture;
}

/** A titled cluster of rows, rendered under an uppercase subheading. */
export interface NavGroup {
  /** The subheading. */
  group: React.ReactNode;
  /** Rows in this cluster. */
  items: NavLink[];
}

export type NavItem = NavSeparator | NavGroup | NavLink;

/* Structural discrimination, in the same order `DropdownMenu`'s `ItemList` uses,
 * so the library's data-driven navs read identically. Order matters: a group
 * also has `items`, so it must be tested before the link case. */

export const isNavSeparator = (item: NavItem): item is NavSeparator => "separator" in item;

export const isNavGroup = (item: NavItem): item is NavGroup => "group" in item;

/* -------------------------------------------------------------------------- */
/*  Which row is current? — the whole reason a nav isn't just a styled <ul>.    */
/*                                                                             */
/*  A nav menu lists SECTIONS, but a router reports the exact ROUTE. Those are */
/*  different granularities: a menu with `/employee` on it must still light up */
/*  that row at `/employee/create`, a URL it has never heard of. So matching is */
/*  prefix-by-default and LONGEST-MATCH-WINS, not equality.                    */
/* -------------------------------------------------------------------------- */

/** Query and hash are routing detail, not identity; a trailing slash is noise.
 *  `"/"` is preserved (it has no trailing slash to strip — it IS the slash).
 *
 *  EXCEPT under a hash router, where the fragment IS the route (`#/reports`,
 *  `/#/reports`) rather than a fragment to discard. Stripping it turned every
 *  href into `""` — including `activeHref` — so every row "matched" at length 0
 *  and the FIRST row considered in DFS order won the fill and `aria-current`.
 *  A hash-routed app therefore got a confidently wrong current row rather than
 *  an empty nav, which is the harder failure to notice. This repo's own
 *  playground is hash-routed.
 *
 *  A `#` NOT followed by `/` is still an ordinary in-page anchor: `/docs#intro`
 *  is the `/docs` route. */
function normalize(href: string): string {
  const hashRoute = /#(\/.*)$/.exec(href);
  const raw = hashRoute?.[1] ?? href;
  const path = raw.split(/[?#]/, 1)[0] ?? raw;
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

/**
 * Does `activeHref` fall under `link`?
 *
 * The boundary is `href + "/"`, never a bare `startsWith` — that is what keeps
 * `/employee` from swallowing `/employees-archive`. It also makes the root item
 * behave with no special case: `normalize("/")` is `"/"`, so the prefix test
 * becomes `startsWith("//")`, which nothing matches — a bare `/` is therefore
 * exact-only by construction rather than by a hidden `href === "/"` branch.
 * (Deriving a second behaviour from a string's SHAPE is exactly what AGENTS §4
 * `Typing` forbids; that is why `match` is an explicit union instead.)
 */
export function linkMatches(activeHref: string, link: NavLink): boolean {
  if (!link.href) return false;
  const active = normalize(activeHref);
  const href = normalize(link.href);
  if (link.match === "exact") return active === href;
  return active === href || active.startsWith(`${href}/`);
}

export interface ActiveResolution {
  /** The single deepest matching row. Renders `aria-current="page"`. */
  current: NavLink | null;
  /**
   * Every ANCESTOR of `current`, at any depth. Each one auto-expands, and takes
   * the trail treatment (emphasised label, and the active fill only while it is
   * collapsed) — but never `aria-current`, which may appear once per page.
   */
  trail: ReadonlySet<NavLink>;
}

const EMPTY: ActiveResolution = { current: null, trail: new Set() };

/**
 * Resolve the active row across the whole tree. Every row competes at every
 * depth, and the longest `href` wins, so adding a more specific row later takes
 * over automatically and demotes its ancestors to trail state with no config
 * change.
 */
export function resolveActive(items: NavItem[], activeHref: string | undefined): ActiveResolution {
  if (!activeHref) return EMPTY;

  let best: NavLink | null = null;
  let bestTrail: NavLink[] = [];
  let bestLength = -1;

  const consider = (link: NavLink, ancestors: NavLink[]) => {
    if (!linkMatches(activeHref, link)) return;
    const length = normalize(link.href ?? "").length;
    // `>` not `>=`: on a tie the row considered FIRST wins, which makes the walk
    // order below the tiebreak rule rather than an accident.
    if (length > bestLength) {
      bestLength = length;
      best = link;
      bestTrail = ancestors;
    }
  };

  // Depth-first, children BEFORE their parent — deliberately. A row that owns
  // children renders as a disclosure, not a destination, so when a section
  // repeats its own href on a child ("Employee" → "All employees", exactly how
  // Untitled UI's navs are authored) the CHILD must win the tie or nothing
  // on the page is marked current.
  const walk = (link: NavLink, ancestors: NavLink[]) => {
    const children = link.items ?? [];
    if (children.length > 0) {
      const nested = [...ancestors, link];
      for (const child of children) walk(child, nested);
    }
    consider(link, ancestors);
  };

  for (const item of items) {
    if (isNavSeparator(item)) continue;
    if (isNavGroup(item)) {
      for (const link of item.items) walk(link, []);
      continue;
    }
    walk(item, []);
  }

  return { current: best, trail: new Set(bestTrail) };
}
