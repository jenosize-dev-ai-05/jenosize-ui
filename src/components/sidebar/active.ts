import { isSidebarGroup, isSidebarSeparator } from "./items";

import type { SidebarItem, SidebarLink } from "./items";

/* -------------------------------------------------------------------------- */
/*  Which row is current? — internal, and the whole reason Sidebar isn't just  */
/*  a styled <ul>.                                                             */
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
export function linkMatches(activeHref: string, link: SidebarLink): boolean {
  if (!link.href) return false;
  const active = normalize(activeHref);
  const href = normalize(link.href);
  if (link.match === "exact") return active === href;
  return active === href || active.startsWith(`${href}/`);
}

export interface ActiveResolution {
  /** The single deepest matching row. Renders `aria-current="page"`. */
  current: SidebarLink | null;
  /**
   * Every ANCESTOR of `current`, at any depth. Each one auto-expands, and takes
   * the trail treatment (emphasised label, and the active fill only while it is
   * collapsed) — but never `aria-current`, which may appear once per page.
   */
  trail: ReadonlySet<SidebarLink>;
}

const EMPTY: ActiveResolution = { current: null, trail: new Set() };

/**
 * Resolve the active row across the whole tree. Every row competes at every
 * depth, and the longest `href` wins, so adding a more specific row later takes
 * over automatically and demotes its ancestors to trail state with no config
 * change.
 */
export function resolveActive(items: SidebarItem[], activeHref: string | undefined): ActiveResolution {
  if (!activeHref) return EMPTY;

  let best: SidebarLink | null = null;
  let bestTrail: SidebarLink[] = [];
  let bestLength = -1;

  const consider = (link: SidebarLink, ancestors: SidebarLink[]) => {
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
  // Untitled UI's sidebars are authored) the CHILD must win the tie or nothing
  // on the page is marked current.
  const walk = (link: SidebarLink, ancestors: SidebarLink[]) => {
    const children = link.items ?? [];
    if (children.length > 0) {
      const nested = [...ancestors, link];
      for (const child of children) walk(child, nested);
    }
    consider(link, ancestors);
  };

  for (const item of items) {
    if (isSidebarSeparator(item)) continue;
    if (isSidebarGroup(item)) {
      for (const link of item.items) walk(link, []);
      continue;
    }
    walk(item, []);
  }

  return { current: best, trail: new Set(bestTrail) };
}
