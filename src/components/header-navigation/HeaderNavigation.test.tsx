import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";

import { HeaderNavigation } from "./HeaderNavigation";

import type { NavLink } from "../../lib/nav";

/** Class assertions here split on whitespace and compare TOKENS — `toContain` on the raw string
 *  is a substring test, and this component's classes share prefixes (`z-20` ⊄ `z-2`, but
 *  `sticky` ⊂ nothing today and `sticky-top` tomorrow). */
const tokens = (el: Element | null | undefined) => (el?.className ?? "").split(/\s+/).filter(Boolean);

const ITEMS: NavLink[] = [
  { label: "Dashboard", href: "/dashboard" },
  {
    label: "Settings",
    href: "/settings",
    items: [
      { label: "Profile", href: "/settings/profile" },
      { label: "Billing", href: "/settings/billing" },
      { label: "Archived", href: "/settings/archived", disabled: true },
    ],
  },
  { label: "Reports", href: "/reports" },
];

describe("HeaderNavigation", () => {
  it("renders a header with a named primary nav, and marks exactly one current row", () => {
    render(<HeaderNavigation items={ITEMS} activeHref="/dashboard" logo={<span>Acme</span>} />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "page")).toHaveLength(1);
  });

  it("keeps the parent current on a deeper route (longest-prefix) and shows its second tier", () => {
    render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" />);

    // Tier 1: the parent stays lit even though the route matched a child.
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
    // Tier 2 is derived from the current top-level item, and its landmark takes ITS name — so a
    // page with two nav landmarks announces "Main" and "Settings", not two "Main"s.
    const secondary = screen.getByRole("navigation", { name: "Settings" });
    expect(secondary).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Billing" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Profile" })).not.toHaveAttribute("aria-current");
  });

  it("renders no second tier when the current item has no children", () => {
    render(<HeaderNavigation items={ITEMS} activeHref="/dashboard" />);
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
  });

  it('`secondary="none"` suppresses the tier even when the current item has children', () => {
    render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" secondary="none" />);
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Billing" })).not.toBeInTheDocument();
  });

  it("`subItems` overrides the derived tier and names its landmark generically", () => {
    render(
      <HeaderNavigation
        items={ITEMS}
        activeHref="/dashboard"
        subItems={[
          { label: "Overview", href: "/dashboard" },
          { label: "Usage", href: "/dashboard/usage" },
        ]}
      />
    );
    // No parent to name it after — the sub-nav came from somewhere else.
    expect(screen.getByRole("navigation", { name: "Secondary" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Usage" })).toBeInTheDocument();
  });

  it('`secondary="tabs"` renders a named tablist with the current route selected', () => {
    render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" secondary="tabs" />);

    expect(screen.getByRole("tablist", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Billing" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Profile" })).toHaveAttribute("aria-selected", "false");
  });

  it("fires `onNavigate` before the row's own `onClick`", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const items: NavLink[] = [
      {
        label: "Reports",
        href: "#reports",
        onClick: () => {
          calls.push("row");
        },
      },
    ];

    render(
      <HeaderNavigation
        items={items}
        activeHref="/x"
        onNavigate={() => {
          calls.push("nav");
        }}
      />
    );
    await user.click(screen.getByRole("link", { name: "Reports" }));

    expect(calls).toEqual(["nav", "row"]);
  });

  it("a disabled row is inert — no link, no handlers", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const items: NavLink[] = [{ label: "Archived", href: "/archived", disabled: true }];

    render(<HeaderNavigation items={items} onNavigate={onNavigate} />);
    const row = screen.getByRole("button", { name: "Archived" });

    expect(row).toBeDisabled();
    expect(tokens(row)).toContain("opacity-50");
    await user.click(row);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("places `leading`/`trailing` nodes without hiding them (slot policy)", () => {
    const items: NavLink[] = [
      {
        label: "Inbox",
        href: "/inbox",
        leading: <svg data-testid="lead" />,
        trailing: (
          <Badge seamless shape="pill" size="sm">
            8
          </Badge>
        ),
      },
    ];
    render(<HeaderNavigation items={items} activeHref="/inbox" />);

    // The slot wrapper caps a BARE svg by direct child, and never `aria-hidden`s the caller's node.
    const slot = screen.getByTestId("lead").parentElement!;
    expect(slot.className).toContain("[&>svg]:size-5");
    expect(slot).not.toHaveAttribute("aria-hidden");
    // A count chip is real information, so it joins the row's accessible name.
    expect(screen.getByRole("link", { name: "Inbox8" })).toBeInTheDocument();
  });

  describe("mobile", () => {
    it("ships a hamburger that opens a sheet holding the same items", async () => {
      const user = userEvent.setup();
      render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" />);

      const trigger = screen.getByRole("button", { name: "Open navigation" });
      expect(trigger).toBeInTheDocument();

      await user.click(trigger);
      // The sheet is a Drawer holding a SidebarNavigation of the same tree. The modal hides the
      // bar behind it, so scope the queries to the dialog — and note the shapes differ by design:
      // in a COLUMN a row with children is a disclosure (`<button>`), where the bar renders it as
      // a plain link and pushes its children into the second tier.
      const sheet = await screen.findByRole("dialog", { name: "Main" });
      expect(within(sheet).getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
      expect(within(sheet).getByRole("button", { name: /Settings/ })).toBeInTheDocument();
    });

    it('`mobile="none"` renders no trigger at all', () => {
      render(<HeaderNavigation items={ITEMS} mobile="none" />);
      expect(screen.queryByRole("button", { name: "Open navigation" })).not.toBeInTheDocument();
    });
  });

  describe("chrome", () => {
    it("`sticky` pins the header at z-20, above the z-4 a pinned Tabs strip uses", () => {
      const { container } = render(<HeaderNavigation items={ITEMS} sticky />);
      const header = container.querySelector("header")!;

      expect(tokens(header)).toContain("sticky");
      expect(tokens(header)).toContain("top-0");
      expect(tokens(header)).toContain("z-20");
    });

    it("hands tier 1's height to a pinned tabs strip, so the two dock as a stack", () => {
      const { container } = render(<HeaderNavigation items={ITEMS} activeHref="/settings" secondary="tabs" sticky />);
      // Only the header knows its own height — which is why the offset is a var, not a prop.
      expect(tokens(container.querySelector("header"))).toContain("[--tabs-sticky-top:4rem]");
    });

    it("does not set the offset var when there is no pinned strip to receive it", () => {
      const { container } = render(<HeaderNavigation items={ITEMS} activeHref="/settings" secondary="buttons" sticky />);
      expect(tokens(container.querySelector("header"))).not.toContain("[--tabs-sticky-top:4rem]");
    });

    it("`divider` draws the bottom hairline and can be dropped", () => {
      const { container, rerender } = render(<HeaderNavigation items={ITEMS} />);
      expect(tokens(container.querySelector("header"))).toContain("border-b");

      rerender(<HeaderNavigation items={ITEMS} divider={false} />);
      expect(tokens(container.querySelector("header"))).not.toContain("border-b");
    });

    it("wraps the logo in a named home link only when `logoHref` is set", () => {
      const { rerender } = render(<HeaderNavigation items={ITEMS} logo={<span>Acme</span>} logoHref="/" />);
      expect(screen.getByRole("link", { name: "Go to homepage" })).toBeInTheDocument();

      rerender(<HeaderNavigation items={ITEMS} logo={<span>Acme</span>} />);
      expect(screen.queryByRole("link", { name: "Go to homepage" })).not.toBeInTheDocument();
    });

    it("resolves its states to semantic tokens (no raw ramp)", () => {
      render(<HeaderNavigation items={ITEMS} activeHref="/dashboard" />);
      const current = screen.getByRole("link", { name: "Dashboard" });
      const idle = screen.getByRole("link", { name: "Reports" });

      expect(tokens(current)).toContain("bg-brand-primary");
      expect(tokens(current)).toContain("text-brand-secondary");
      expect(tokens(current)).toContain("font-semibold");
      // A ghost's hover wash is the TRANSLUCENT role, so it steps off whatever the header sits on.
      expect(tokens(idle)).toContain("hover:bg-ghost-hover");
      expect(tokens(idle)).toContain("font-medium");
      expect(current.className).not.toMatch(/(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/);
    });
  });

  it("has no axe violations, in either tier mode", async () => {
    const buttons = render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" logo={<span>Acme</span>} logoHref="/" />);
    expect(await axe(buttons.container)).toHaveNoViolations();
    buttons.unmount();

    const tabs = render(<HeaderNavigation items={ITEMS} activeHref="/settings/billing" secondary="tabs" />);
    expect(await axe(tabs.container)).toHaveNoViolations();
  });
});
