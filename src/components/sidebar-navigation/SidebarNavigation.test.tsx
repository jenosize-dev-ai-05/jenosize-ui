import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { axe } from "vitest-axe";

import { readCookie } from "../../lib/cookie";
import { Badge } from "../badge/Badge";
import { PlusIcon } from "../icons/core";

import { SidebarNavigation, SidebarProvider, SidebarTrigger, useSidebar, type NavItem, type NavLink } from "./SidebarNavigation";
import { readSidebarState } from "./state";

/** jsdom has no `cookieStore.clear()`, and a cookie left behind leaks into the next test's first
 *  render — which is now the render that decides everything. Expire every name we can see. */
/* eslint-disable unicorn/no-document-cookie -- see the note in `src/lib/cookie.ts`. */
function clearCookies(): void {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=", 1)[0]?.trim();
    if (name) document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
}
/* eslint-enable unicorn/no-document-cookie */

const BASIC: NavItem[] = [
  { label: "Dashboard", href: "/" },
  { label: "Employee", href: "/employee" },
  { label: "Employees archive", href: "/employees-archive" },
  { label: "Settings", href: "/settings" },
];

const NESTED: NavItem[] = [
  { label: "Dashboard", href: "/" },
  {
    label: "Employee",
    href: "/employee",
    items: [
      { label: "All employees", href: "/employee" },
      { label: "Create", href: "/employee/create" },
    ],
  },
];

const DEEP: NavItem[] = [
  {
    label: "Employee",
    href: "/employee",
    items: [
      {
        label: "Contracts",
        href: "/employee/contracts",
        items: [
          { label: "Drafts", href: "/employee/contracts/drafts" },
          { label: "Signed", href: "/employee/contracts/signed" },
        ],
      },
    ],
  },
];

const GROUPED: NavItem[] = [
  { group: "Workspace", items: [{ label: "Projects", href: "/projects" }] },
  { separator: true },
  { group: "Account", items: [{ label: "Billing", href: "/billing" }] },
];

/** The one row carrying `aria-current="page"`, or null. */
function current(): HTMLElement | null {
  return document.querySelector('[aria-current="page"]');
}

/** Is this row painted with the current-row fill?
 *
 *  Splits on whitespace and compares WHOLE class tokens. A substring test would
 *  false-positive on every idle row, whose recipe contains `bg-secondary` as the
 *  variant `group-hover/row:bg-secondary`. */
function isFilled(el: Element | null | undefined): boolean {
  const tokens = new Set((el?.className ?? "").split(/\s+/));
  return tokens.has("bg-brand-primary") || tokens.has("bg-secondary");
}

/** Whole class tokens, split on whitespace — NEVER `toContain`, which matches variants as substrings. */
function classes(el: Element | null | undefined): Set<string> {
  return new Set((el?.className ?? "").split(/\s+/).filter(Boolean));
}

/** Every background-FILL class on an element, variants included (`group-hover/row:bg-tertiary`), so a
 *  row's fills and a ghost's hover wash can be compared as whole tokens. */
function fills(el: Element): string[] {
  // Surface + wash fills. This used to key on the `bg-bg-` / `bg-utility-` stems; under the mirror
  // layer a surface fill is spelled `bg-<role>` with no shared stem, so the test would have found
  // ZERO fills and `toEqual([])` would have passed for the wrong reason on the negative assertions
  // below. Match any `bg-` class that is not a Tailwind keyword instead.
  const KEYWORD = /^bg-(transparent|current|inherit|white|black|none|clip-|origin-|\[)/;
  return el.className.split(/\s+/).filter((c) => /(^|:)bg-/.test(c) && !KEYWORD.test(c.replace(/^.*:/, "")));
}

/** Does this row's LABEL carry the accent colour? (The trail treatment: accented
 *  text with no fill, so it is `isFilled === false` but still visibly active.) */
function isAccented(label: string): boolean {
  const tokens = new Set(screen.getByText(label).className.split(/\s+/));
  return tokens.has("text-brand-secondary");
}

/** The disclosure panel's list — the one `<ul>` that wears the nesting indent.
 *
 *  Reached through `aria-controls` rather than by counting `ul ul`: every level adds
 *  a wrapper list, so the count is a different number at every depth. */
function nestedList(container: HTMLElement): Element | null {
  const id = container.querySelector("button[aria-expanded]")?.getAttribute("aria-controls");
  return id ? container.querySelector(`#${CSS.escape(id)} ul`) : null;
}

/** Every `guide="dot"` mark in the tree. */
function dots(container: HTMLElement): NodeListOf<Element> {
  return container.querySelectorAll('span[aria-hidden="true"].absolute.rounded-full');
}

/** The disclosure button for a section, by its label. */
function section(label: string): HTMLElement {
  const button = screen.getByText(label).closest("button");
  if (!button) throw new Error(`no disclosure button for "${label}"`);
  return button;
}

describe("SidebarNavigation", () => {
  it("renders a named nav landmark with one row per item", () => {
    render(<SidebarNavigation items={BASIC} aria-label="Main" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
  });

  it("defaults the landmark name to Main", () => {
    render(<SidebarNavigation items={BASIC} />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" aria-label="Main" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  /* ------------------------------------------------- active-route matching */

  // The headline case. The menu lists sections; the router reports routes. A
  // `/employee` row must own `/employee/create` even though no such row exists.
  it("marks a parent route current for a deeper route that is not in the menu", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/employee/create" />);
    expect(current()).toHaveTextContent("Employee");
  });

  it("matches an exact route", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/employee" />);
    expect(current()).toHaveTextContent("Employee");
  });

  // The bug a bare `startsWith` would ship: the boundary must be a path segment.
  it("does not let /employee swallow /employees-archive", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/employees-archive" />);
    expect(current()).toHaveTextContent("Employees archive");
  });

  // `normalize("/") === "/"`, so the prefix test becomes `startsWith("//")` and
  // nothing matches — root is exact-only WITHOUT a special case for its shape.
  it("does not let a root row match every route", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/settings" />);
    expect(current()).toHaveTextContent("Settings");
  });

  it("still matches the root row at the root route", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/" />);
    expect(current()).toHaveTextContent("Dashboard");
  });

  it("ignores query and hash, and a trailing slash", () => {
    const { unmount } = render(<SidebarNavigation items={BASIC} activeHref="/employee/?tab=active#top" />);
    expect(current()).toHaveTextContent("Employee");
    unmount();

    render(<SidebarNavigation items={BASIC} activeHref="/settings/" />);
    expect(current()).toHaveTextContent("Settings");
  });

  it("honours match=exact so a row does not own its descendants", () => {
    render(<SidebarNavigation items={[{ label: "Employee", href: "/employee", match: "exact" }]} activeHref="/employee/create" />);
    expect(current()).toBeNull();
  });

  it("marks nothing current when no row matches", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/nowhere" />);
    expect(current()).toBeNull();
  });

  // Longest-match-wins: adding a more specific row must take over automatically.
  it("gives a deeper child priority over its parent, and the parent gets trail state only", () => {
    render(<SidebarNavigation items={NESTED} activeHref="/employee/create" />);

    // Exactly one element carries aria-current, and it is the child.
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(current()).toHaveTextContent("Create");

    // The parent is a disclosure, auto-expanded because the route is inside it.
    const parent = section("Employee");
    expect(parent).not.toHaveAttribute("aria-current");
    expect(parent).toHaveAttribute("aria-expanded", "true");
  });

  it("prefers the child that exactly matches over its equally-prefixed parent", () => {
    render(<SidebarNavigation items={NESTED} activeHref="/employee" />);
    // Parent and child share the href; the child (walked first) wins the tie, and
    // only one element is ever marked.
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(current()).toHaveTextContent("All employees");
  });

  /* ------------------------------------------------------- recursive depth */

  it("nests past two levels and expands the whole trail to the current row", () => {
    render(<SidebarNavigation items={DEEP} activeHref="/employee/contracts/signed" />);

    expect(current()).toHaveTextContent("Signed");
    // Every ANCESTOR opens, not just the immediate parent.
    expect(section("Employee")).toHaveAttribute("aria-expanded", "true");
    expect(section("Contracts")).toHaveAttribute("aria-expanded", "true");
  });

  it("resolves a route deeper than the deepest row, at any level", () => {
    render(<SidebarNavigation items={DEEP} activeHref="/employee/contracts/drafts/2026-01" />);
    expect(current()).toHaveTextContent("Drafts");
  });

  it("wires each disclosure to its own content region", () => {
    render(<SidebarNavigation items={DEEP} activeHref="/employee/contracts/signed" />);
    const outer = section("Employee").getAttribute("aria-controls");
    const inner = section("Contracts").getAttribute("aria-controls");

    expect(outer).toBeTruthy();
    expect(inner).toBeTruthy();
    expect(outer).not.toEqual(inner);
    expect(document.querySelector(`#${outer}`)).toBeInTheDocument();
  });

  /* ------------------------------------------------------------ trail state */

  // Two filled rows read as two selections. Untitled UI's nav-list.tsx never passes
  // `current` to a collapsible parent; we suppress the header's fill only while the
  // child is visibly carrying it, and restore it the moment the section is closed.
  it("does not double-highlight an open section whose child is current", async () => {
    render(<SidebarNavigation items={NESTED} activeHref="/employee/create" />);
    const parent = section("Employee");

    expect(isFilled(parent)).toBe(false);
    // The FILL is exclusive; the COLOUR is not. Without the accent on the ancestor,
    // an open section you are inside is indistinguishable from a merely hovered one.
    expect(isAccented("Employee")).toBe(true);

    // Collapsed, the header is the only thing left that can say "you are in here".
    await userEvent.click(parent);
    expect(isFilled(parent)).toBe(true);
    expect(isAccented("Employee")).toBe(true);
  });

  it("leaves a section the route is not inside completely unmarked", () => {
    render(
      <SidebarNavigation
        items={[...NESTED, { label: "Settings", href: "/settings", items: [{ label: "Team", href: "/settings/team" }] }]}
        activeHref="/employee/create"
      />
    );
    expect(isFilled(section("Settings"))).toBe(false);
    expect(isAccented("Settings")).toBe(false);
  });

  it("does highlight a parent that matched on its own, with no child to show it", () => {
    // Both children are STRICTLY deeper than the parent, so at `/employee` the
    // parent is the only match and there is nothing below it to carry the signal.
    render(
      <SidebarNavigation
        items={[
          {
            label: "Employee",
            href: "/employee",
            items: [
              { label: "Create", href: "/employee/create" },
              { label: "Departments", href: "/employee/departments" },
            ],
          },
        ]}
        activeHref="/employee"
      />
    );

    expect(isFilled(section("Employee"))).toBe(true);
    // Still no `aria-current`: a parent with children is a disclosure, not a destination.
    expect(current()).toBeNull();
  });

  it("lets a user collapse a section they are currently inside", async () => {
    render(<SidebarNavigation items={NESTED} activeHref="/employee/create" />);
    const parent = section("Employee");
    expect(parent).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(parent);
    expect(parent).toHaveAttribute("aria-expanded", "false");
  });

  it("opens a section on defaultOpen even with no current row inside it", () => {
    render(<SidebarNavigation items={[{ label: "Employee", items: [{ label: "Create", href: "/employee/create" }], defaultOpen: true }]} />);
    expect(section("Employee")).toHaveAttribute("aria-expanded", "true");
  });

  /* ----------------------------------------------------------------- accent */

  it("paints the current row with the brand accent by default", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/settings" />);
    expect(current()?.className).toContain("bg-brand-primary");
  });

  it("falls back to the neutral fill when asked", () => {
    render(<SidebarNavigation items={BASIC} activeHref="/settings" accent="neutral" />);
    const row = current();
    expect(row?.className).toContain("bg-secondary");
    expect(row?.className).not.toContain("bg-brand-primary");
  });

  /* ------------------------------------------------------------------ guide */

  // The guide's contract is "same indent, same axis, different mark" — so what is
  // worth pinning is that only the MARK changes between the three variants.

  it("draws a continuous rule for the nested level by default", () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" />);
    expect(nestedList(container)?.className).toContain("border-l");
    expect(dots(container)).toHaveLength(0);
  });

  it("swaps the rule for one dot per nested row under guide=dot", () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide="dot" />);
    expect(nestedList(container)?.className).not.toContain("border-l");
    // Both children, not just the current one.
    expect(dots(container)).toHaveLength(2);
  });

  it("leaves the gutter bare under guide=none", () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide="none" />);
    expect(nestedList(container)?.className).not.toContain("border-l");
    expect(dots(container)).toHaveLength(0);
  });

  // A dot is a mark, not content: it must never reach the accessible name, or every
  // nested row would announce a bullet ahead of its label.
  it("keeps the dot out of the row's accessible name", () => {
    render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide="dot" />);
    expect(screen.getByRole("link", { name: "All employees" })).toBeInTheDocument();
  });

  /* The dot takes the row's ICON tone, which is what lets the current child's dot light up with its
   * label instead of staying a dead gray pip — and it is `fg-quaternary`, NOT the guide line's
   * `border-strong` (Tree spends the guide's token on its own dot; a nav's glyphs are closer to content,
   * see `ICON_IDLE`).
   *
   * TOKEN-matched, not `toContain`: `"text-fg-quaternary"` is a substring of the hover class
   * `group-hover/row:text-fg-quaternary_hover`, so the old assertion could not fail — it passed on a
   * row whose rest tone had been changed out from under it. */
  it("colours the current row's dot with the accent, and an idle one with the row's icon tone", () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide="dot" />);
    const [idle, active] = [...dots(container)];
    expect(classes(idle)).toContain("text-fg-quaternary");
    expect(classes(idle)).not.toContain("text-border-primary");
    expect(classes(active)).toContain("text-brand-secondary");
  });

  // The mark belongs to the row, so the row's box has to reach back over it —
  // otherwise hover and the current fill stop short and leave the dot stranded
  // outside its own pill. `-ml-7` pays back the level's indent; `pl-9` puts the
  // content back on the ladder, so nothing but the fill moves.
  it("reaches the row's fill back over its own dot", () => {
    const { container } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide="dot" />);
    const row = container.querySelector('a[href="/employee/create"]');
    expect(row?.className).toContain("-ml-7");
    expect(row?.className).toContain("pl-9");
  });

  // `line` must NOT: that rule is continuous and belongs to the level, so a fill
  // reaching over it would slice it into segments.
  it("never reaches the fill over a continuous rule", () => {
    for (const guide of ["line", "none"] as const) {
      const { container, unmount } = render(<SidebarNavigation items={NESTED} activeHref="/employee/create" guide={guide} />);
      expect(container.querySelector('a[href="/employee/create"]')?.className).not.toContain("-ml-7");
      unmount();
    }
  });

  it("marks every depth, not just the first", () => {
    const { container } = render(<SidebarNavigation items={DEEP} activeHref="/employee/contracts/signed" guide="dot" />);
    // Contracts (depth 1) + Drafts and Signed (depth 2).
    expect(dots(container)).toHaveLength(3);
  });

  // Top-level rows are not a nested level and must stay unmarked, otherwise the
  // dot stops meaning "this row is inside something".
  it("never marks a top-level row", () => {
    const { container } = render(<SidebarNavigation items={BASIC} guide="dot" />);
    expect(dots(container)).toHaveLength(0);
  });

  it("has no axe violations with dots", async () => {
    const { container } = render(<SidebarNavigation items={DEEP} activeHref="/employee/contracts/signed" guide="dot" aria-label="Main" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  /* -------------------------------------------------------------- structure */

  it("renders groups with a subheading and a separator between them", () => {
    const { container } = render(<SidebarNavigation items={GROUPED} />);
    expect(screen.getByText("Workspace")).toBeInTheDocument();
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(container.querySelectorAll("hr")).toHaveLength(1);
  });

  it("draws a separator as a solid rule by default and as dots on request", () => {
    const { container, rerender } = render(
      <SidebarNavigation items={[{ label: "Home", href: "/" }, { separator: true }, { label: "Settings", href: "/settings" }]} />
    );
    const line = container.querySelector("hr");
    // The shared paint (`src/lib/rule.ts`): a reader class plus the three inheriting setters.
    // `--rule-image: initial` is how `line` opts back into the reader's solid fallback.
    expect(line?.className).toContain("rule-y");
    expect(line?.className).toContain("[--rule-image:initial]");
    expect(line?.className).toContain("[--rule:var(--color-border-secondary)]");
    expect(line?.className).not.toContain("radial-gradient");

    rerender(
      <SidebarNavigation
        items={[
          { label: "Home", href: "/" },
          { separator: true, texture: "dot" },
          { label: "Settings", href: "/settings" },
        ]}
      />
    );
    const dotted = container.querySelector("hr");
    // Same token either way — the texture changes the ink, never the color.
    expect(dotted?.className).toContain("radial-gradient(circle,var(--rule,var(--color-border-secondary))");
    expect(dotted?.className).toContain("[--rule-size:5px_3px]");
    expect(dotted?.className).toContain("[--rule:var(--color-border-secondary)]");
    // 3px is the smallest box a 2px dot survives device-pixel snapping in — at an exact 2px fit it
    // loses an edge whenever the paint rect snaps (`src/lib/rule.ts` has the measurements).
    expect(dotted?.className).toContain("h-[3px]");

    rerender(
      <SidebarNavigation
        items={[
          { label: "Home", href: "/" },
          { separator: true, texture: "dashed" },
          { label: "Settings", href: "/settings" },
        ]}
      />
    );
    const dashed = container.querySelector("hr");
    expect(dashed?.className).toContain("repeating-linear-gradient(to_right,");
    expect(dashed?.className).toContain("h-px");
  });

  it("resolves the active row inside a group", () => {
    render(<SidebarNavigation items={GROUPED} activeHref="/billing/invoices" />);
    expect(current()).toHaveTextContent("Billing");
  });

  it("renders header and footer slots", () => {
    render(<SidebarNavigation items={BASIC} header={<span>logo</span>} footer={<span>account</span>} />);
    expect(screen.getByText("logo")).toBeInTheDocument();
    expect(screen.getByText("account")).toBeInTheDocument();
  });

  it("renders footerItems as real rows that still resolve as current", () => {
    render(<SidebarNavigation items={BASIC} footerItems={[{ label: "Support", href: "/support" }]} activeHref="/support/tickets" />);
    expect(screen.getByRole("link", { name: "Support" })).toBeInTheDocument();
    expect(current()).toHaveTextContent("Support");
  });

  it("announces a trailing count chip as part of the row name", () => {
    render(
      <SidebarNavigation
        items={[
          {
            label: "Inbox",
            href: "/inbox",
            trailing: (
              <Badge seamless shape="pill" size="sm">
                8
              </Badge>
            ),
          },
        ]}
      />
    );
    // The slot must NOT aria-hide the caller's node (docs/slot-policy.md).
    expect(screen.getByRole("link", { name: /Inbox\s*8/ })).toBeInTheDocument();
  });

  it("sticks the trailing chip to the label, not to the row's far edge", () => {
    render(<SidebarNavigation items={[{ label: "Inbox", href: "/inbox", trailing: <Badge seamless>8</Badge> }]} />);

    // Label + chip are ONE run: the chip is the label's next sibling, and the run —
    // not the label — is the flex-1 that eats the row's slack.
    const label = screen.getByText("Inbox");
    const chip = screen.getByText("8");
    expect(label.nextElementSibling).toContainElement(chip);

    const run = label.parentElement!;
    expect(run.className).toContain("flex-1");
    expect(label.className).not.toContain("flex-1");
  });

  it("replaces the rows with placeholders while loading", () => {
    render(<SidebarNavigation items={BASIC} loading />);
    expect(screen.getByRole("navigation")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  /* ------------------------------------------------------------ row actions */

  it("renders a row action as a sibling control with its own name", async () => {
    const onClick = vi.fn();
    render(<SidebarNavigation items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon />, onClick } }]} />);

    // Two separate controls: the destination and the action. A <button> nested in
    // an <a> would be invalid HTML and one of the two activations would be lost.
    expect(screen.getByRole("link", { name: "Projects" })).toBeInTheDocument();
    const action = screen.getByRole("button", { name: "New project" });
    // Tailwind v4 preflight sets `button { cursor: default }`, so every control in
    // the library re-asserts the pointer — the action sits ON a pointer row, and
    // an arrow appearing over it reads as "not clickable".
    expect(action.className).toContain("cursor-pointer");
    await userEvent.click(action);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("turns a row action with items into a menu trigger", async () => {
    render(
      <SidebarNavigation
        items={[{ label: "Projects", href: "/projects", action: { label: "Project options", icon: <PlusIcon />, items: [{ label: "Rename" }] } }]}
      />
    );

    const trigger = screen.getByRole("button", { name: "Project options" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);
    expect(within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
  });

  it("hides a row action until hover by default, and pins it with reveal=always", () => {
    const { rerender } = render(<SidebarNavigation items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon /> } }]} />);

    // jsdom has no hover, so assert the class contract rather than the paint: the
    // fade is what `reveal` switches, and the focus / open-menu escapes ride along
    // with it (they exist only to undo the fade).
    const hidden = screen.getByRole("button", { name: "New project" });
    expect(hidden.className).toContain("opacity-0");
    expect(hidden.className).toContain("group-hover/row:opacity-100");
    expect(hidden.className).toContain("focus-visible:opacity-100");

    rerender(<SidebarNavigation items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon />, reveal: "always" } }]} />);
    const pinned = screen.getByRole("button", { name: "New project" });
    expect(pinned.className).not.toContain("opacity-0");
    expect(pinned.className).not.toContain("group-hover/row:opacity-100");
  });

  it("drops the action on a disabled row", () => {
    render(<SidebarNavigation items={[{ label: "Projects", disabled: true, action: { label: "New project", icon: <PlusIcon /> } }]} />);
    expect(screen.queryByRole("button", { name: "New project" })).not.toBeInTheDocument();
  });

  /* The action is a ghost, so its hover wash must differ from every fill the row can have — and
   * `reveal: "hover"` means the row is ALWAYS in its hover state whenever the button is reachable, so
   * the fill it has to beat is the row's HOVER fill, not its resting one. `hover:bg-tertiary` was
   * exactly `ROW_ACTIVE.neutral`'s hover, so on the current row of a `accent="neutral"` sidebar the ✕
   * washed to the row's own colour — in the only state it could ever be hovered in. */
  it("gives the row action a hover wash no row fill can match", () => {
    const { rerender } = render(
      <SidebarNavigation
        accent="neutral"
        activeHref="/projects"
        items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon /> } }]}
      />
    );

    const action = screen.getByRole("button", { name: "New project" });
    expect(fills(action)).toEqual(["hover:bg-ghost-hover"]);
    // The current row's own fills — resting AND its group-hover step — share nothing with the wash.
    const row = screen.getByRole("link", { name: "Projects" });
    expect(fills(row)).toContain("group-hover/row:bg-tertiary"); // the stop that used to collide
    expect(fills(row).some((c) => c.endsWith("bg-ghost-hover"))).toBe(false);

    // Same on the brand accent, whose active hover is a brand tint rather than a gray.
    rerender(
      <SidebarNavigation
        accent="brand"
        activeHref="/projects"
        items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon /> } }]}
      />
    );
    expect(fills(screen.getByRole("button", { name: "New project" }))).toEqual(["hover:bg-ghost-hover"]);
    expect(fills(screen.getByRole("link", { name: "Projects" })).some((c) => c.endsWith("bg-ghost-hover"))).toBe(false);
  });

  /* ------------------------------------------------------------ interaction */

  it("fires onNavigate then the row's own onClick", async () => {
    const order: string[] = [];
    const seen: NavLink[] = [];
    const onNavigate = (item: NavLink) => {
      seen.push(item);
      order.push("sidebar");
    };
    const onClick = vi.fn(() => {
      order.push("row");
    });

    render(<SidebarNavigation items={[{ label: "Projects", href: "#projects", onClick }]} onNavigate={onNavigate} />);
    await userEvent.click(screen.getByRole("link", { name: "Projects" }));

    // The callback receives the item itself, so a router can read `href`/`match`
    // without re-looking it up.
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ label: "Projects", href: "#projects" });
    expect(order).toEqual(["sidebar", "row"]);
  });

  it("renders a row with no href as a button", async () => {
    const onClick = vi.fn();
    render(<SidebarNavigation items={[{ label: "Sign out", onClick }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders a disabled row as inert — not a link, not focusable", async () => {
    const onClick = vi.fn();
    render(<SidebarNavigation items={[{ label: "Billing", href: "/billing", disabled: true, onClick }]} />);

    expect(screen.queryByRole("link", { name: "Billing" })).not.toBeInTheDocument();
    // `closest`, not `parentElement`: the label is nested one level inside the row
    // (label + `trailing` share a wrapper so the chip sticks to the label).
    const row = screen.getByText("Billing").closest("[aria-disabled]");
    expect(row).toHaveAttribute("aria-disabled", "true");
    expect(row?.tagName).toBe("SPAN");

    await userEvent.click(screen.getByText("Billing"));
    expect(onClick).not.toHaveBeenCalled();
  });

  /* -------------------------------------------------------------- collapsed */

  it("collapsed: rows become icon-only but keep their label as the accessible name", () => {
    render(<SidebarNavigation items={BASIC} collapsed activeHref="/employee" />);
    const nav = screen.getByRole("navigation");
    // Still four destinations, each named — a rail must never ship a nameless control.
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
    expect(within(nav).getByRole("link", { name: "Employee" })).toHaveAttribute("aria-current", "page");
  });

  it("collapsed: the rail width survives a caller's `className` width", () => {
    // A caller sets a width to fit THEIR labels — the documented, layout-only use of `className`.
    // Emitted before it, the rail's own `w-16` lost the tailwind-merge `w` group and the collapsed
    // column rendered at the EXPANDED width with its icons stranded in the middle of it.
    const { rerender } = render(<SidebarNavigation items={BASIC} className="w-60" />);

    // Expanded: the caller still wins. That half is the contract, not a bug.
    expect(classes(screen.getByRole("navigation"))).toContain("w-60");
    expect(classes(screen.getByRole("navigation"))).not.toContain("w-70");

    rerender(<SidebarNavigation items={BASIC} collapsed className="w-60" />);
    expect(classes(screen.getByRole("navigation"))).toContain("w-16");
    expect(classes(screen.getByRole("navigation"))).not.toContain("w-60");
  });

  it("collapsed: a row with children becomes a menu trigger, not a link", async () => {
    render(<SidebarNavigation items={NESTED} collapsed />);
    const trigger = screen.getByRole("button", { name: "Employee" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Create" })).toBeInTheDocument();
  });

  it("collapsed: a deeper branch survives as a nested submenu", async () => {
    render(<SidebarNavigation items={DEEP} collapsed />);
    await userEvent.click(screen.getByRole("button", { name: "Employee" }));

    // "Contracts" owns children, so it is a submenu row rather than a destination.
    const submenu = within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Contracts" });
    expect(submenu).toHaveAttribute("aria-haspopup", "menu");
  });

  it("collapsed: a rail row lights up for a route anywhere inside its branch", () => {
    render(<SidebarNavigation items={DEEP} collapsed activeHref="/employee/contracts/signed" />);
    expect(isFilled(screen.getByRole("button", { name: "Employee" }))).toBe(true);
  });

  it("collapsed: the flyout marks the current child, since it is the branch's only visible form", async () => {
    render(<SidebarNavigation items={NESTED} collapsed activeHref="/employee/create" />);
    await userEvent.click(screen.getByRole("button", { name: "Employee" }));

    const menu = await screen.findByRole("menu");
    const current = within(menu).getByRole("menuitem", { name: "Create" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(isFilled(current)).toBe(true);
    // Exclusive, exactly like the column: the sibling is not also marked.
    const sibling = within(menu).getByRole("menuitem", { name: "All employees" });
    expect(sibling).not.toHaveAttribute("aria-current");
    expect(isFilled(sibling)).toBe(false);
  });

  it("collapsed: a submenu row on the trail is marked, but never claims aria-current", async () => {
    render(<SidebarNavigation items={DEEP} collapsed activeHref="/employee/contracts/signed" />);
    await userEvent.click(screen.getByRole("button", { name: "Employee" }));

    const branch = within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Contracts" });
    expect(isFilled(branch)).toBe(true);
    // The destination is a level down; only one element on a page may be current.
    expect(branch).not.toHaveAttribute("aria-current");
  });
});

/* ------------------------------------------------------------------ provider */

/** Calls the hook and nothing else, so the throw is the only observable effect. */
function Probe() {
  useSidebar();
  return null;
}

describe("SidebarProvider", () => {
  beforeEach(clearCookies);

  it("throws when useSidebar is called outside a provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/SidebarProvider/);
    spy.mockRestore();
  });

  it("drives the sidebar from an external trigger", async () => {
    render(
      <SidebarProvider>
        <SidebarTrigger />
        <SidebarNavigation items={NESTED} />
      </SidebarProvider>
    );

    // Expanded: the section is a disclosure with a visible label.
    expect(screen.getByRole("button", { name: "Employee" })).toHaveAttribute("aria-expanded");

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    // Collapsed: the same section is now a rail flyout trigger.
    expect(screen.getByRole("button", { name: "Employee" })).toHaveAttribute("aria-haspopup", "menu");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("renders the built-in handle and toggles with it", async () => {
    render(
      <SidebarProvider>
        <SidebarNavigation items={BASIC} toggle />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("omits the built-in handle outside a provider", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SidebarNavigation items={BASIC} toggle />);
    expect(screen.queryByRole("button", { name: /sidebar/i })).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("lets an explicit collapsed prop win over the provider", () => {
    render(
      <SidebarProvider defaultCollapsed>
        <SidebarNavigation items={NESTED} collapsed={false} />
      </SidebarProvider>
    );
    // Not the rail: the section still renders as an inline disclosure.
    expect(screen.getByRole("button", { name: "Employee" })).toHaveAttribute("aria-expanded");
  });

  it("persists the user's choice to the cookie it was read from, and reads it back", async () => {
    const { unmount } = render(
      <SidebarProvider state={readSidebarState(document.cookie, { key: "jz-test-sidebar" })}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(readCookie(document.cookie, "jz-test-sidebar")).toBe("true");
    unmount();

    // The read happens during RENDER, not in an effect — which is what makes the same call work on a
    // server. Nothing corrects anything afterwards.
    render(
      <SidebarProvider state={readSidebarState(document.cookie, { key: "jz-test-sidebar" })}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("SERVER-RENDERS the collapsed rail for a returning visitor", () => {
    /* THE ASSERTION THIS WHOLE MECHANISM EXISTS FOR, and the one the previous design could not make.
     *
     * `renderToString` runs no effects and cannot see `localStorage` — so while the choice lived
     * there, a stored `true` could NOT change the server's output, and the served HTML was the wide
     * rail for every visitor. The correction then landed after hydration, on top of a paint the
     * browser had already made from that HTML: a visible 240px→64px snap, animated by the nav's own
     * `transition-[width]`. It read as fixed because the console was clean and the settled screenshot
     * was right.
     *
     * A cookie is readable where the HTML is made, so the server emits the rail the user actually
     * left behind. This test used to assert the exact opposite (`not.toContain("Expand sidebar")`) —
     * it was the defect, written down as a contract. */
    const state = readSidebarState("jz-test-ssr-sidebar=true", { key: "jz-test-ssr-sidebar" });
    const html = renderToString(
      <SidebarProvider state={state}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );
    expect(html).toContain("Expand sidebar");
    expect(html).not.toContain("Collapse sidebar");
  });

  it("hydrates the server's collapsed rail with no mismatch", () => {
    /* The other half: being right on the server is worth nothing if the client then disagrees, which
     * is how the FIRST version of this feature failed (a `useState` seeded from `localStorage`).
     * React reports a hydration mismatch through `console.error`, so an empty spy IS the assertion. */
    const state = readSidebarState("jz-test-hydrate=true", { key: "jz-test-hydrate" });
    const tree = (
      <SidebarProvider state={state}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );

    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    document.body.append(host);

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    // `hydrateRoot` INSIDE `act`, not merely followed by it: React 19 hydrates concurrently, so a
    // bare call leaves the root un-hydrated and the first update switches it to client rendering —
    // which is React silently doing the thing this test is meant to prove it does not have to do.
    let root!: ReturnType<typeof hydrateRoot>;
    act(() => {
      root = hydrateRoot(host, tree);
    });
    expect(spy).not.toHaveBeenCalled();
    // Still collapsed after hydration — no restore effect ran, because there is nothing to restore.
    expect(within(host).getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();

    spy.mockRestore();
    act(() => root.unmount());
    host.remove();
  });

  it("leaves the cookie alone until the user chooses", async () => {
    // A rail that merely RENDERS collapsed (because the app defaulted it that way) has had no choice
    // made about it, and writing one would turn a default into a setting behind the user's back.
    render(
      <SidebarProvider state={readSidebarState(document.cookie, { key: "jz-test-untouched", defaultCollapsed: true })}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
    expect(readCookie(document.cookie, "jz-test-untouched")).toBeUndefined();

    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(readCookie(document.cookie, "jz-test-untouched")).toBe("false");
  });

  it("reports every change, including ones the user did not make", async () => {
    const onCollapsedChange = vi.fn();
    render(
      <SidebarProvider onCollapsedChange={onCollapsedChange}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });

  it("toggles on the keyboard shortcut", async () => {
    render(
      <SidebarProvider>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.keyboard("{Meta>}b{/Meta}");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("leaves the shortcut unbound when asked", async () => {
    render(
      <SidebarProvider shortcut={false}>
        <SidebarTrigger />
        <SidebarNavigation items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.keyboard("{Meta>}b{/Meta}");
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });
});

/** A `matchMedia` that can MOVE. `src/test/setup.ts` installs a fixed `matches: false` stub and jsdom
 *  evaluates no media feature at all, so a viewport crossing a breakpoint has to be staged. `matches`
 *  is a getter, not a captured value: the provider builds its `MediaQueryList` once on mount and must
 *  still see the new width. */
function stubViewport(initial: boolean) {
  let matches = initial;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const listen = (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener);
  const unlisten = (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener);

  vi.stubGlobal(
    "matchMedia",
    (media: string) =>
      ({
        get matches() {
          return matches;
        },
        media,
        onchange: null,
        addEventListener: listen,
        removeEventListener: unlisten,
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList
  );

  return {
    /** Cross the breakpoint. `true` = the viewport is now NARROWER than it. */
    resize(next: boolean) {
      matches = next;
      act(() => {
        for (const listener of listeners) listener({ matches: next } as MediaQueryListEvent);
      });
    },
  };
}

/** The trigger names the ACTION, so "Expand sidebar" is how the collapsed state reads. */
const isCollapsed = () => screen.queryByRole("button", { name: "Expand sidebar" }) != null;

/** A provider with a trigger to read its state off, plus the rail itself. */
const mountProvider = (props: Partial<React.ComponentProps<typeof SidebarProvider>>) =>
  render(
    <SidebarProvider {...props}>
      <SidebarTrigger />
      <SidebarNavigation items={BASIC} />
    </SidebarProvider>
  );

/** The stored choice, read the way an app reads it — through the same function a server calls. */
const storedState = (collapsed: boolean) => readSidebarState(`jz-test-below=${collapsed}`, { key: "jz-test-below" });

describe("SidebarProvider — `collapseBelow` composes with the stored choice", () => {
  beforeEach(clearCookies);
  afterEach(() => vi.unstubAllGlobals());

  it("honours a STORED collapse above the breakpoint", () => {
    // The defect: `apply()` fired unconditionally on mount, so above the breakpoint the rule
    // committed `false` straight over the stored value. The key was still written on every toggle and
    // simply never honoured, which made the two props mutually exclusive with nothing saying so.
    stubViewport(false);
    mountProvider({ state: storedState(true), collapseBelow: "xl" });
    expect(isCollapsed()).toBe(true);
  });

  it("honours `defaultCollapsed` above the breakpoint, with nothing stored", () => {
    // Same fault with no persistence in the picture at all — the mount commit beat the initial state
    // too, so `defaultCollapsed` was unreachable whenever `collapseBelow` was set.
    stubViewport(false);
    mountProvider({ defaultCollapsed: true, collapseBelow: "xl" });
    expect(isCollapsed()).toBe(true);
  });

  it("collapses below the breakpoint and hands the rail back on the way up", () => {
    const viewport = stubViewport(true);
    mountProvider({ collapseBelow: "xl" });
    expect(isCollapsed()).toBe(true);
    viewport.resize(false);
    expect(isCollapsed()).toBe(false);
  });

  it("gives back only what it TOOK — a rail the user chose survives the way up", () => {
    const viewport = stubViewport(true);
    mountProvider({ state: storedState(true), collapseBelow: "xl" });
    expect(isCollapsed()).toBe(true); // the stored choice, which the narrow viewport never claimed
    viewport.resize(false);
    expect(isCollapsed()).toBe(true);
  });

  it("never persists the collapse it imposes", () => {
    stubViewport(true);
    mountProvider({ state: storedState(false), collapseBelow: "xl" });
    expect(isCollapsed()).toBe(true);
    // A viewport that is narrow today must not write "collapsed" onto tomorrow's desktop session —
    // so the cookie still says what the USER last said.
    expect(readCookie(document.cookie, "jz-test-below")).toBeUndefined();
  });

  it("reports only the changes the viewport actually caused", async () => {
    const onCollapsedChange = vi.fn();
    const viewport = stubViewport(false);
    mountProvider({ collapseBelow: "xl", onCollapsedChange });

    // Mounting ABOVE the breakpoint is not a change: the rule has no opinion at that width.
    expect(onCollapsedChange).not.toHaveBeenCalled();

    viewport.resize(true);
    expect(onCollapsedChange).toHaveBeenCalledTimes(1);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);

    // The user overrides it while still narrow, which takes ownership back…
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(onCollapsedChange).toHaveBeenCalledTimes(2);

    // …so widening has nothing of its own to give back and stays quiet.
    viewport.resize(false);
    expect(onCollapsedChange).toHaveBeenCalledTimes(2);
    expect(isCollapsed()).toBe(false);
  });
});

describe("SidebarNavigation — hash-router routes", () => {
  const HASH_ITEMS = [
    { label: "Overview", href: "#/" },
    { label: "Employee", href: "#/employee" },
    { label: "Reports", href: "#/reports" },
  ];

  it("lights the row matching the hash route, not the first one in the tree", () => {
    // `split(/[?#]/)` treated the fragment as a fragment to DISCARD, so `#/reports` normalised to
    // "" — and so did every href. Every row then "matched" at length 0 and the first considered in
    // DFS order won the fill and `aria-current`. A hash-routed app got a confidently WRONG current
    // row rather than an empty nav, which is much harder to notice. This repo's playground is
    // hash-routed.
    render(<SidebarNavigation aria-label="Main" activeHref="#/reports" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Reports" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll("[aria-current='page']")).toHaveLength(1);
  });

  it("matches when the app writes the leading slash (`/#/reports`)", () => {
    render(<SidebarNavigation aria-label="Main" activeHref="/#/reports" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Reports" })).toHaveAttribute("aria-current", "page");
  });

  it("still prefix-matches a deeper hash route onto its parent row", () => {
    // The whole point of prefix matching: a URL the menu has never heard of still lights its parent.
    render(<SidebarNavigation aria-label="Main" activeHref="#/employee/create" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Employee" })).toHaveAttribute("aria-current", "page");
  });

  it("treats a plain in-page anchor as its route, not as a hash route", () => {
    // `#intro` is a fragment; `#/intro` is a route. Only the second form is a hash router.
    render(<SidebarNavigation aria-label="Main" activeHref="/docs#intro" items={[{ label: "Docs", href: "/docs" }]} />);
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page");
  });
});

/* -------------------------------------------------------------------------- */
/*  brand · slots · the right edge                                            */
/* -------------------------------------------------------------------------- */

/** TOKEN matching, not `toContain` — `"border-r"` is a substring of `"border-r-0"`, which is the
 *  documented way a caller DROPS this edge, so a substring assertion would pass on its own opt-out. */
const classTokens = (el: Element | null): string[] => (el?.className ?? "").split(/\s+/).filter(Boolean);

describe("SidebarNavigation — the right edge", () => {
  it("draws a border against the page", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} />);
    expect(classTokens(screen.getByRole("navigation", { name: "Main" }))).toContain("border-r");
  });

  it("lets a caller drop it through `className`, for a nav nested in a Drawer", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} className="border-r-0" />);
    const tokens = classTokens(screen.getByRole("navigation", { name: "Main" }));
    // tailwind-merge resolves both in the `border-w-r` group and the caller's wins.
    expect(tokens).toContain("border-r-0");
    expect(tokens).not.toContain("border-r");
  });
});

describe("SidebarNavigation — brand", () => {
  const LOGO = <svg data-testid="logo" />;

  it("shows the mark and the name when open", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} brand={{ logo: LOGO, name: "Acme Platform" }} />);
    expect(screen.getByTestId("logo")).toBeInTheDocument();
    expect(screen.getByText("Acme Platform")).toBeInTheDocument();
  });

  it("REMOVES the name when collapsed rather than hiding or truncating it", () => {
    // The defect this prop exists for: a static `header` lockup was clipped mid-word at 64px.
    // `aria-hidden` would be a one-way door the caller can't reopen (AGENTS §4), and `truncate`
    // would still render a sliced wordmark — so the name leaves the DOM entirely.
    render(<SidebarNavigation aria-label="Main" items={BASIC} collapsed brand={{ logo: LOGO, name: "Acme Platform" }} />);
    expect(screen.getByTestId("logo")).toBeInTheDocument();
    expect(screen.queryByText("Acme Platform")).not.toBeInTheDocument();
  });

  it("keeps the accessible name at 64px by moving it onto the link", () => {
    // Without this the rail's home link announces as bare "link" — the text is gone but the
    // destination is not.
    render(<SidebarNavigation aria-label="Main" items={BASIC} collapsed brand={{ logo: LOGO, name: "Acme Platform", href: "/" }} />);
    expect(screen.getByRole("link", { name: "Acme Platform" })).toHaveAttribute("href", "/");
  });

  it("does not label the link while the wordmark is visible — the text is the better name", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} brand={{ logo: LOGO, name: "Acme Platform", href: "/" }} />);
    expect(screen.getByRole("link", { name: "Acme Platform" })).not.toHaveAttribute("aria-label");
  });

  it("renders no link at all when there is nowhere to go", () => {
    render(<SidebarNavigation aria-label="Main" items={[]} brand={{ logo: LOGO, name: "Acme Platform" }} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("fires `onClick` without an href", async () => {
    const onClick = vi.fn();
    render(<SidebarNavigation aria-label="Main" items={[]} brand={{ logo: LOGO, name: "Acme", onClick }} />);
    // No `href` means no destination, so the lockup is a BUTTON — an `<a>` without one has no
    // role, no focus and no Enter key.
    await userEvent.click(screen.getByRole("button", { name: "Acme" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("SidebarNavigation — header/footer render-fn slots", () => {
  it("passes the collapsed state to `header`", () => {
    const { rerender } = render(<SidebarNavigation aria-label="Main" items={BASIC} header={({ collapsed }) => <p>{collapsed ? "rail" : "wide"}</p>} />);
    expect(screen.getByText("wide")).toBeInTheDocument();

    rerender(<SidebarNavigation aria-label="Main" items={BASIC} collapsed header={({ collapsed }) => <p>{collapsed ? "rail" : "wide"}</p>} />);
    expect(screen.getByText("rail")).toBeInTheDocument();
  });

  it("passes the collapsed state to `footer`", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} collapsed footer={({ collapsed }) => <p>{collapsed ? "rail" : "wide"}</p>} />);
    expect(screen.getByText("rail")).toBeInTheDocument();
  });

  it("still accepts a plain node — the function form is additive", () => {
    render(<SidebarNavigation aria-label="Main" items={BASIC} header={<p>static</p>} footer={<p>card</p>} />);
    expect(screen.getByText("static")).toBeInTheDocument();
    expect(screen.getByText("card")).toBeInTheDocument();
  });
});
