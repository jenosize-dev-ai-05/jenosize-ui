import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";
import { PlusIcon } from "../icons";

import { Sidebar, SidebarProvider, SidebarTrigger, useSidebar, type SidebarItem, type SidebarLink } from "./Sidebar";

const BASIC: SidebarItem[] = [
  { label: "Dashboard", href: "/" },
  { label: "Employee", href: "/employee" },
  { label: "Employees archive", href: "/employees-archive" },
  { label: "Settings", href: "/settings" },
];

const NESTED: SidebarItem[] = [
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

const DEEP: SidebarItem[] = [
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

const GROUPED: SidebarItem[] = [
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
 *  false-positive on every idle row, whose recipe contains `bg-bg-subtle` as the
 *  variant `group-hover/row:bg-bg-subtle`. */
function isFilled(el: Element | null | undefined): boolean {
  const tokens = new Set((el?.className ?? "").split(/\s+/));
  return tokens.has("bg-bg-brand-soft") || tokens.has("bg-bg-subtle");
}

/** Does this row's LABEL carry the accent colour? (The trail treatment: accented
 *  text with no fill, so it is `isFilled === false` but still visibly active.) */
function isAccented(label: string): boolean {
  const tokens = new Set(screen.getByText(label).className.split(/\s+/));
  return tokens.has("text-fg-brand");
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

describe("Sidebar", () => {
  it("renders a named nav landmark with one row per item", () => {
    render(<Sidebar items={BASIC} aria-label="Main" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
  });

  it("defaults the landmark name to Main", () => {
    render(<Sidebar items={BASIC} />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" aria-label="Main" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  /* ------------------------------------------------- active-route matching */

  // The headline case. The menu lists sections; the router reports routes. A
  // `/employee` row must own `/employee/create` even though no such row exists.
  it("marks a parent route current for a deeper route that is not in the menu", () => {
    render(<Sidebar items={BASIC} activeHref="/employee/create" />);
    expect(current()).toHaveTextContent("Employee");
  });

  it("matches an exact route", () => {
    render(<Sidebar items={BASIC} activeHref="/employee" />);
    expect(current()).toHaveTextContent("Employee");
  });

  // The bug a bare `startsWith` would ship: the boundary must be a path segment.
  it("does not let /employee swallow /employees-archive", () => {
    render(<Sidebar items={BASIC} activeHref="/employees-archive" />);
    expect(current()).toHaveTextContent("Employees archive");
  });

  // `normalize("/") === "/"`, so the prefix test becomes `startsWith("//")` and
  // nothing matches — root is exact-only WITHOUT a special case for its shape.
  it("does not let a root row match every route", () => {
    render(<Sidebar items={BASIC} activeHref="/settings" />);
    expect(current()).toHaveTextContent("Settings");
  });

  it("still matches the root row at the root route", () => {
    render(<Sidebar items={BASIC} activeHref="/" />);
    expect(current()).toHaveTextContent("Dashboard");
  });

  it("ignores query and hash, and a trailing slash", () => {
    const { unmount } = render(<Sidebar items={BASIC} activeHref="/employee/?tab=active#top" />);
    expect(current()).toHaveTextContent("Employee");
    unmount();

    render(<Sidebar items={BASIC} activeHref="/settings/" />);
    expect(current()).toHaveTextContent("Settings");
  });

  it("honours match=exact so a row does not own its descendants", () => {
    render(<Sidebar items={[{ label: "Employee", href: "/employee", match: "exact" }]} activeHref="/employee/create" />);
    expect(current()).toBeNull();
  });

  it("marks nothing current when no row matches", () => {
    render(<Sidebar items={BASIC} activeHref="/nowhere" />);
    expect(current()).toBeNull();
  });

  // Longest-match-wins: adding a more specific row must take over automatically.
  it("gives a deeper child priority over its parent, and the parent gets trail state only", () => {
    render(<Sidebar items={NESTED} activeHref="/employee/create" />);

    // Exactly one element carries aria-current, and it is the child.
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(current()).toHaveTextContent("Create");

    // The parent is a disclosure, auto-expanded because the route is inside it.
    const parent = section("Employee");
    expect(parent).not.toHaveAttribute("aria-current");
    expect(parent).toHaveAttribute("aria-expanded", "true");
  });

  it("prefers the child that exactly matches over its equally-prefixed parent", () => {
    render(<Sidebar items={NESTED} activeHref="/employee" />);
    // Parent and child share the href; the child (walked first) wins the tie, and
    // only one element is ever marked.
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(current()).toHaveTextContent("All employees");
  });

  /* ------------------------------------------------------- recursive depth */

  it("nests past two levels and expands the whole trail to the current row", () => {
    render(<Sidebar items={DEEP} activeHref="/employee/contracts/signed" />);

    expect(current()).toHaveTextContent("Signed");
    // Every ANCESTOR opens, not just the immediate parent.
    expect(section("Employee")).toHaveAttribute("aria-expanded", "true");
    expect(section("Contracts")).toHaveAttribute("aria-expanded", "true");
  });

  it("resolves a route deeper than the deepest row, at any level", () => {
    render(<Sidebar items={DEEP} activeHref="/employee/contracts/drafts/2026-01" />);
    expect(current()).toHaveTextContent("Drafts");
  });

  it("wires each disclosure to its own content region", () => {
    render(<Sidebar items={DEEP} activeHref="/employee/contracts/signed" />);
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
    render(<Sidebar items={NESTED} activeHref="/employee/create" />);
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
      <Sidebar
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
      <Sidebar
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
    render(<Sidebar items={NESTED} activeHref="/employee/create" />);
    const parent = section("Employee");
    expect(parent).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(parent);
    expect(parent).toHaveAttribute("aria-expanded", "false");
  });

  it("opens a section on defaultOpen even with no current row inside it", () => {
    render(<Sidebar items={[{ label: "Employee", items: [{ label: "Create", href: "/employee/create" }], defaultOpen: true }]} />);
    expect(section("Employee")).toHaveAttribute("aria-expanded", "true");
  });

  /* ----------------------------------------------------------------- accent */

  it("paints the current row with the brand accent by default", () => {
    render(<Sidebar items={BASIC} activeHref="/settings" />);
    expect(current()?.className).toContain("bg-bg-brand-soft");
  });

  it("falls back to the neutral fill when asked", () => {
    render(<Sidebar items={BASIC} activeHref="/settings" accent="neutral" />);
    const row = current();
    expect(row?.className).toContain("bg-bg-subtle");
    expect(row?.className).not.toContain("bg-bg-brand-soft");
  });

  /* ------------------------------------------------------------------ guide */

  // The guide's contract is "same indent, same axis, different mark" — so what is
  // worth pinning is that only the MARK changes between the three variants.

  it("draws a continuous rule for the nested level by default", () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" />);
    expect(nestedList(container)?.className).toContain("border-l");
    expect(dots(container)).toHaveLength(0);
  });

  it("swaps the rule for one dot per nested row under guide=dot", () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" guide="dot" />);
    expect(nestedList(container)?.className).not.toContain("border-l");
    // Both children, not just the current one.
    expect(dots(container)).toHaveLength(2);
  });

  it("leaves the gutter bare under guide=none", () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" guide="none" />);
    expect(nestedList(container)?.className).not.toContain("border-l");
    expect(dots(container)).toHaveLength(0);
  });

  // A dot is a mark, not content: it must never reach the accessible name, or every
  // nested row would announce a bullet ahead of its label.
  it("keeps the dot out of the row's accessible name", () => {
    render(<Sidebar items={NESTED} activeHref="/employee/create" guide="dot" />);
    expect(screen.getByRole("link", { name: "All employees" })).toBeInTheDocument();
  });

  // The dot takes the row's own tone, which is what lets the current child's dot
  // light up with its label instead of staying a dead gray pip.
  it("colours the current row's dot with the accent", () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" guide="dot" />);
    const [idle, active] = [...dots(container)];
    expect(idle?.className).toContain("text-fg-quaternary");
    expect(active?.className).toContain("text-fg-brand");
  });

  // The mark belongs to the row, so the row's box has to reach back over it —
  // otherwise hover and the current fill stop short and leave the dot stranded
  // outside its own pill. `-ml-7` pays back the level's indent; `pl-9` puts the
  // content back on the ladder, so nothing but the fill moves.
  it("reaches the row's fill back over its own dot", () => {
    const { container } = render(<Sidebar items={NESTED} activeHref="/employee/create" guide="dot" />);
    const row = container.querySelector('a[href="/employee/create"]');
    expect(row?.className).toContain("-ml-7");
    expect(row?.className).toContain("pl-9");
  });

  // `line` must NOT: that rule is continuous and belongs to the level, so a fill
  // reaching over it would slice it into segments.
  it("never reaches the fill over a continuous rule", () => {
    for (const guide of ["line", "none"] as const) {
      const { container, unmount } = render(<Sidebar items={NESTED} activeHref="/employee/create" guide={guide} />);
      expect(container.querySelector('a[href="/employee/create"]')?.className).not.toContain("-ml-7");
      unmount();
    }
  });

  it("marks every depth, not just the first", () => {
    const { container } = render(<Sidebar items={DEEP} activeHref="/employee/contracts/signed" guide="dot" />);
    // Contracts (depth 1) + Drafts and Signed (depth 2).
    expect(dots(container)).toHaveLength(3);
  });

  // Top-level rows are not a nested level and must stay unmarked, otherwise the
  // dot stops meaning "this row is inside something".
  it("never marks a top-level row", () => {
    const { container } = render(<Sidebar items={BASIC} guide="dot" />);
    expect(dots(container)).toHaveLength(0);
  });

  it("has no axe violations with dots", async () => {
    const { container } = render(<Sidebar items={DEEP} activeHref="/employee/contracts/signed" guide="dot" aria-label="Main" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  /* -------------------------------------------------------------- structure */

  it("renders groups with a subheading and a separator between them", () => {
    const { container } = render(<Sidebar items={GROUPED} />);
    expect(screen.getByText("Workspace")).toBeInTheDocument();
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(container.querySelectorAll("hr")).toHaveLength(1);
  });

  it("draws a separator as a solid rule by default and as dots on request", () => {
    const { container, rerender } = render(<Sidebar items={[{ label: "Home", href: "/" }, { separator: true }, { label: "Settings", href: "/settings" }]} />);
    const line = container.querySelector("hr");
    expect(line?.className).toContain("bg-border");
    expect(line?.className).not.toContain("radial-gradient");

    rerender(
      <Sidebar
        items={[
          { label: "Home", href: "/" },
          { separator: true, variant: "dot" },
          { label: "Settings", href: "/settings" },
        ]}
      />
    );
    const dotted = container.querySelector("hr");
    // Same token either way — the variant changes the texture, never the color.
    expect(dotted?.className).toContain("radial-gradient(circle,var(--color-border)");
    expect(dotted?.className).not.toContain("bg-border");
  });

  it("resolves the active row inside a group", () => {
    render(<Sidebar items={GROUPED} activeHref="/billing/invoices" />);
    expect(current()).toHaveTextContent("Billing");
  });

  it("renders header and footer slots", () => {
    render(<Sidebar items={BASIC} header={<span>logo</span>} footer={<span>account</span>} />);
    expect(screen.getByText("logo")).toBeInTheDocument();
    expect(screen.getByText("account")).toBeInTheDocument();
  });

  it("renders footerItems as real rows that still resolve as current", () => {
    render(<Sidebar items={BASIC} footerItems={[{ label: "Support", href: "/support" }]} activeHref="/support/tickets" />);
    expect(screen.getByRole("link", { name: "Support" })).toBeInTheDocument();
    expect(current()).toHaveTextContent("Support");
  });

  it("announces a trailing count chip as part of the row name", () => {
    render(
      <Sidebar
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

  it("replaces the rows with placeholders while loading", () => {
    render(<Sidebar items={BASIC} loading />);
    expect(screen.getByRole("navigation")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  /* ------------------------------------------------------------ row actions */

  it("renders a row action as a sibling control with its own name", async () => {
    const onClick = vi.fn();
    render(<Sidebar items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon />, onClick } }]} />);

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
      <Sidebar items={[{ label: "Projects", href: "/projects", action: { label: "Project options", icon: <PlusIcon />, items: [{ label: "Rename" }] } }]} />
    );

    const trigger = screen.getByRole("button", { name: "Project options" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);
    expect(within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
  });

  it("hides a row action until hover by default, and pins it with reveal=always", () => {
    const { rerender } = render(<Sidebar items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon /> } }]} />);

    // jsdom has no hover, so assert the class contract rather than the paint: the
    // fade is what `reveal` switches, and the focus / open-menu escapes ride along
    // with it (they exist only to undo the fade).
    const hidden = screen.getByRole("button", { name: "New project" });
    expect(hidden.className).toContain("opacity-0");
    expect(hidden.className).toContain("group-hover/row:opacity-100");
    expect(hidden.className).toContain("focus-visible:opacity-100");

    rerender(<Sidebar items={[{ label: "Projects", href: "/projects", action: { label: "New project", icon: <PlusIcon />, reveal: "always" } }]} />);
    const pinned = screen.getByRole("button", { name: "New project" });
    expect(pinned.className).not.toContain("opacity-0");
    expect(pinned.className).not.toContain("group-hover/row:opacity-100");
  });

  it("drops the action on a disabled row", () => {
    render(<Sidebar items={[{ label: "Projects", disabled: true, action: { label: "New project", icon: <PlusIcon /> } }]} />);
    expect(screen.queryByRole("button", { name: "New project" })).not.toBeInTheDocument();
  });

  /* ------------------------------------------------------------ interaction */

  it("fires onNavigate then the row's own onClick", async () => {
    const order: string[] = [];
    const seen: SidebarLink[] = [];
    const onNavigate = (item: SidebarLink) => {
      seen.push(item);
      order.push("sidebar");
    };
    const onClick = vi.fn(() => {
      order.push("row");
    });

    render(<Sidebar items={[{ label: "Projects", href: "#projects", onClick }]} onNavigate={onNavigate} />);
    await userEvent.click(screen.getByRole("link", { name: "Projects" }));

    // The callback receives the item itself, so a router can read `href`/`match`
    // without re-looking it up.
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ label: "Projects", href: "#projects" });
    expect(order).toEqual(["sidebar", "row"]);
  });

  it("renders a row with no href as a button", async () => {
    const onClick = vi.fn();
    render(<Sidebar items={[{ label: "Sign out", onClick }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders a disabled row as inert — not a link, not focusable", async () => {
    const onClick = vi.fn();
    render(<Sidebar items={[{ label: "Billing", href: "/billing", disabled: true, onClick }]} />);

    expect(screen.queryByRole("link", { name: "Billing" })).not.toBeInTheDocument();
    const row = screen.getByText("Billing").parentElement;
    expect(row).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(screen.getByText("Billing"));
    expect(onClick).not.toHaveBeenCalled();
  });

  /* -------------------------------------------------------------- collapsed */

  it("collapsed: rows become icon-only but keep their label as the accessible name", () => {
    render(<Sidebar items={BASIC} collapsed activeHref="/employee" />);
    const nav = screen.getByRole("navigation");
    // Still four destinations, each named — a rail must never ship a nameless control.
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
    expect(within(nav).getByRole("link", { name: "Employee" })).toHaveAttribute("aria-current", "page");
  });

  it("collapsed: a row with children becomes a menu trigger, not a link", async () => {
    render(<Sidebar items={NESTED} collapsed />);
    const trigger = screen.getByRole("button", { name: "Employee" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Create" })).toBeInTheDocument();
  });

  it("collapsed: a deeper branch survives as a nested submenu", async () => {
    render(<Sidebar items={DEEP} collapsed />);
    await userEvent.click(screen.getByRole("button", { name: "Employee" }));

    // "Contracts" owns children, so it is a submenu row rather than a destination.
    const submenu = within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Contracts" });
    expect(submenu).toHaveAttribute("aria-haspopup", "menu");
  });

  it("collapsed: a rail row lights up for a route anywhere inside its branch", () => {
    render(<Sidebar items={DEEP} collapsed activeHref="/employee/contracts/signed" />);
    expect(isFilled(screen.getByRole("button", { name: "Employee" }))).toBe(true);
  });

  it("collapsed: the flyout marks the current child, since it is the branch's only visible form", async () => {
    render(<Sidebar items={NESTED} collapsed activeHref="/employee/create" />);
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
    render(<Sidebar items={DEEP} collapsed activeHref="/employee/contracts/signed" />);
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
  beforeEach(() => localStorage.clear());

  it("throws when useSidebar is called outside a provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/SidebarProvider/);
    spy.mockRestore();
  });

  it("drives the sidebar from an external trigger", async () => {
    render(
      <SidebarProvider>
        <SidebarTrigger />
        <Sidebar items={NESTED} />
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
        <Sidebar items={BASIC} toggle />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("omits the built-in handle outside a provider", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Sidebar items={BASIC} toggle />);
    expect(screen.queryByRole("button", { name: /sidebar/i })).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("lets an explicit collapsed prop win over the provider", () => {
    render(
      <SidebarProvider defaultCollapsed>
        <Sidebar items={NESTED} collapsed={false} />
      </SidebarProvider>
    );
    // Not the rail: the section still renders as an inline disclosure.
    expect(screen.getByRole("button", { name: "Employee" })).toHaveAttribute("aria-expanded");
  });

  it("persists the user's choice and reads it back", async () => {
    const { unmount } = render(
      <SidebarProvider storageKey="jz-test-sidebar">
        <SidebarTrigger />
        <Sidebar items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(localStorage.getItem("jz-test-sidebar")).toBe("true");
    unmount();

    render(
      <SidebarProvider storageKey="jz-test-sidebar">
        <SidebarTrigger />
        <Sidebar items={BASIC} />
      </SidebarProvider>
    );
    // Seeded in the FIRST commit — a persisted rail must never render wide for a
    // frame and then snap, which would animate the width on every page load.
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("reports every change, including ones the user did not make", async () => {
    const onCollapsedChange = vi.fn();
    render(
      <SidebarProvider onCollapsedChange={onCollapsedChange}>
        <SidebarTrigger />
        <Sidebar items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });

  it("toggles on the keyboard shortcut", async () => {
    render(
      <SidebarProvider>
        <SidebarTrigger />
        <Sidebar items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.keyboard("{Meta>}b{/Meta}");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("leaves the shortcut unbound when asked", async () => {
    render(
      <SidebarProvider shortcut={false}>
        <SidebarTrigger />
        <Sidebar items={BASIC} />
      </SidebarProvider>
    );

    await userEvent.keyboard("{Meta>}b{/Meta}");
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });
});

describe("Sidebar — hash-router routes", () => {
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
    render(<Sidebar aria-label="Main" activeHref="#/reports" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Reports" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll("[aria-current='page']")).toHaveLength(1);
  });

  it("matches when the app writes the leading slash (`/#/reports`)", () => {
    render(<Sidebar aria-label="Main" activeHref="/#/reports" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Reports" })).toHaveAttribute("aria-current", "page");
  });

  it("still prefix-matches a deeper hash route onto its parent row", () => {
    // The whole point of prefix matching: a URL the menu has never heard of still lights its parent.
    render(<Sidebar aria-label="Main" activeHref="#/employee/create" items={HASH_ITEMS} />);
    expect(screen.getByRole("link", { name: "Employee" })).toHaveAttribute("aria-current", "page");
  });

  it("treats a plain in-page anchor as its route, not as a hash route", () => {
    // `#intro` is a fragment; `#/intro` is a route. Only the second form is a hash router.
    render(<Sidebar aria-label="Main" activeHref="/docs#intro" items={[{ label: "Docs", href: "/docs" }]} />);
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page");
  });
});
