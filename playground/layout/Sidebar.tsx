import * as React from "react";

import { Badge, cn, SidebarNavigation } from "../../src";
import { REGISTRY } from "../components-registry";
import { useChangedComponents } from "../dev/useChangedComponents";
import { useHashRoute } from "../router";

import type { NavItem, NavLink } from "../../src";
import type { ChangeFlag } from "../dev/changed-components";

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

/** Three distinct `SemanticColor`s so new / updated / soon never read alike. NOT `seamless`:
 *  a seamless chip inherits the row's colour, which is exactly the distinction we need here. */
function tag(flag: ChangeFlag | undefined, soon: boolean): React.ReactNode {
  if (flag) {
    return (
      <Badge color={flag === "new" ? "success" : "brand"} variant="subtle" size="sm">
        {flag}
      </Badge>
    );
  }
  if (soon) {
    return (
      <Badge color="neutral" variant="subtle" size="sm">
        soon
      </Badge>
    );
  }
  return null;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const route = useHashRoute();
  // Dev-only, derived from `git status` — empty (and never fetched) in a build or with
  // `?changed=off`. See `playground/dev/`.
  const changed = useChangedComponents();

  const items = React.useMemo<NavItem[]>(() => {
    // One NavLink object per component, REUSED by both the pinned cluster and the real group
    // below. `SidebarNavigation` resolves the current row by IDENTITY (`link === current`), so
    // sharing the object is what keeps both copies lit; two structurally-equal objects would
    // light only whichever one the walk reached first.
    const linkOf = (slug: string, title: string, todo: boolean): NavLink => ({
      label: title,
      href: `#/components/${slug}`,
      match: "exact",
      trailing: tag(changed[slug], todo),
    });

    const groups = REGISTRY.map((group) => ({
      label: group.label,
      links: group.items.map((item) => linkOf(item.slug, item.title, item.status === "todo")),
    }));

    const allLinks = groups.flatMap((group) => group.links);
    const flagged = (want: ChangeFlag) => allLinks.filter((link) => changed[slugOf(link)] === want);

    // The manual-test list: every component that differs from HEAD, pinned so it takes no
    // scrolling. `new` leads — it has never been reviewed at all. Each row is deliberately
    // shown twice: here and in its real group.
    const pinned: NavItem[] = [];
    for (const [label, flag] of [
      ["New", "new"],
      ["Updated", "updated"],
    ] as const) {
      const links = flagged(flag);
      if (links.length > 0) pinned.push({ group: `${label} (${links.length})`, items: links });
    }

    return [{ label: "Overview", href: "#/" }, ...pinned, ...groups.map((group) => ({ group: group.label, items: group.links }))];
  }, [changed]);

  return (
    <>
      {open ? <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-30 bg-overlay md:hidden" /> : null}

      {/* The frame only — positioning and the off-canvas slide. It must NOT scroll: the nav owns
          one internal scroller, and an `overflow-y-auto` here would stack a second scrollbar
          against it (which is what the hand-rolled sidebar did). */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-70 overflow-hidden transition-transform",
          "md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarNavigation
          aria-label="Components"
          items={items}
          activeHref={route}
          onNavigate={onClose}
          brand={{
            logo: <div className="grid size-8 place-items-center rounded-md bg-brand-solid font-sans text-sm font-semibold text-fg-white">J</div>,
            name: "jenosize-ui",
            href: "#/",
          }}
          className="h-full"
        />
      </aside>
    </>
  );
}

/** The slug back out of a row's href — the links are built from the registry, so this always hits. */
function slugOf(link: NavLink): string {
  return link.href?.replace("#/components/", "") ?? "";
}
