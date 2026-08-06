import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, afterEach } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";

import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";

/** Home › Settings › Workspace › Members › Team — deep enough to exercise every collapse split. */
const TRAIL: BreadcrumbItem[] = [
  { label: "Home", href: "/" },
  { label: "Settings", href: "/settings" },
  { label: "Workspace", href: "/settings/workspace" },
  { label: "Members", href: "/settings/workspace/members" },
  { label: "Team" },
];

/** The visible crumb texts, in order — the single assertion that proves a collapse split. */
function crumbTexts() {
  return within(screen.getByRole("navigation"))
    .getAllByRole("listitem")
    .map((li) => li.textContent);
}

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * The text a screen reader reads from a subtree: descendants minus any `aria-hidden` branch.
 *
 * Needed because the CURRENT crumb is a role-less <span>. A generic element has no accessible
 * NAME — `aria-label` is prohibited on it and `toHaveAccessibleName` computes "" — so AT falls
 * back to reading its text in document order. That text is the contract to assert.
 */
function readAloud(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  for (const hidden of clone.querySelectorAll("[aria-hidden='true']")) hidden.remove();
  return (clone.textContent ?? "").replaceAll(/\s+/g, " ").trim();
}

describe("Breadcrumb", () => {
  it("is a named <nav> landmark wrapping an ordered list — the WAI-ARIA breadcrumb pattern", () => {
    render(<Breadcrumb items={TRAIL} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav.tagName).toBe("NAV");
    const list = within(nav).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(TRAIL.length);
  });

  it("takes an aria-label override for a page with more than one trail", () => {
    render(<Breadcrumb aria-label="File path" items={TRAIL} />);
    expect(screen.getByRole("navigation", { name: "File path" })).toBeInTheDocument();
  });

  it("renders nothing at all for an empty trail (rather than a bare landmark)", () => {
    const { container } = render(<Breadcrumb items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  /* --------------------------------------------------------------- current page */

  it("marks ONLY the last crumb aria-current=page, and never makes it a link", () => {
    render(<Breadcrumb items={TRAIL} />);
    const current = screen.getByText("Team");
    expect(current.closest("[aria-current='page']")).not.toBeNull();
    // The four ancestors are links; the current page is not one of them.
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("link", { name: "Team" })).toBeNull();
    expect(document.querySelectorAll("[aria-current='page']")).toHaveLength(1);
  });

  it("warns instead of silently swallowing an href on the current page", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Team", href: "/team" },
        ]}
      />
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("the last item is the current page"));
    expect(screen.queryByRole("link", { name: "Team" })).toBeNull();
  });

  /* ----------------------------------------------------------------- link forms */

  it("renders href as a real <a>, and fires onClick alongside it", async () => {
    const onClick = vi.fn();
    render(<Breadcrumb items={[{ label: "Home", href: "/home", onClick }, { label: "Team" }]} />);
    const link = screen.getByRole("link", { name: "Home" });
    expect(link).toHaveAttribute("href", "/home");
    // A link must not carry a button's `type` — that was the reason for the conditional spread.
    expect(link).not.toHaveAttribute("type");
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders a crumb with neither href nor render as a real <button type=button>", () => {
    render(<Breadcrumb items={[{ label: "Home", onClick: () => {} }, { label: "Team" }]} />);
    const button = screen.getByRole("button", { name: "Home" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
  });

  it("`render` wins over `href` — the router escape hatch replaces the plain <a>", () => {
    render(<Breadcrumb items={[{ label: "Settings", href: "/ignored", render: <a data-router="" href="/settings" /> }, { label: "Team" }]} />);
    const link = screen.getByRole("link", { name: "Settings" });
    expect(link).toHaveAttribute("href", "/settings");
    expect(link).toHaveAttribute("data-router");
  });

  /* -------------------------------------------------------------------- collapse */

  it("renders every crumb when the trail is at or under maxItems", () => {
    render(<Breadcrumb maxItems={5} items={TRAIL} />);
    expect(crumbTexts()).toEqual(["Home", "Settings", "Workspace", "Members", "Team"]);
    expect(screen.queryByRole("button", { name: /hidden breadcrumb/ })).toBeNull();
  });

  it("maxItems=3 keeps one leading crumb, the …, and the current page", () => {
    render(<Breadcrumb maxItems={3} items={TRAIL} />);
    expect(crumbTexts()).toEqual(["Home", "...", "Team"]);
  });

  it("maxItems=4 keeps two leading crumbs — Untitled UI's Home › Settings › … › Team row", () => {
    render(<Breadcrumb maxItems={4} items={TRAIL} />);
    expect(crumbTexts()).toEqual(["Home", "Settings", "...", "Team"]);
  });

  it("clicking the … EXPANDS the trail in place — the hidden crumbs come back as crumbs", async () => {
    render(<Breadcrumb maxItems={3} items={TRAIL} />);
    await userEvent.click(screen.getByRole("button", { name: "Show 3 hidden breadcrumbs" }));

    expect(crumbTexts()).toEqual(["Home", "Settings", "Workspace", "Members", "Team"]);
    // No menu is involved — that is the whole point of expanding rather than collapsing into one.
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByRole("button", { name: /hidden breadcrumb/ })).toBeNull();
  });

  it("an expanded crumb is a real link again, keeping its own router `render`", async () => {
    render(
      <Breadcrumb
        maxItems={3}
        items={[
          { label: "Home", href: "/" },
          { label: "Settings", render: <a data-router="" href="/settings" /> },
          { label: "Workspace", href: "/settings/workspace" },
          { label: "Team" },
        ]}
      />
    );
    expect(screen.queryByRole("link", { name: "Settings" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Show 2 hidden breadcrumbs" }));
    const link = screen.getByRole("link", { name: "Settings" });
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("href", "/settings");
  });

  it("warns on a maxItems below the 3-crumb minimum a collapse needs, and still renders a usable trail", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Breadcrumb maxItems={2} items={TRAIL} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`maxItems` must be at least 3"));
    expect(crumbTexts()).toEqual(["Home", "...", "Team"]);
  });

  it("warns on a non-positive maxItems (the house scalar tripwire, not a silent clamp)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Breadcrumb maxItems={0} items={TRAIL} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`maxItems` must be a positive integer"));
  });

  /* ----------------------------------------------------------------------- slots */

  it("announces a caller's trailing node — a slot never hides what the caller composed", () => {
    render(
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          {
            label: "Members",
            trailing: (
              <Badge seamless shape="pill" size="sm">
                8
              </Badge>
            ),
          },
        ]}
      />
    );
    const chip = screen.getByText("8");
    expect(chip.closest("[aria-hidden='true']")).toBeNull();
  });

  it("ariaLabel names an icon-only crumb and wins over the composed content", () => {
    render(
      <Breadcrumb
        items={[
          { leading: <svg />, ariaLabel: "Home", href: "/" },
          {
            label: "Members",
            ariaLabel: "Members, 8 people",
            trailing: (
              <Badge seamless shape="pill" size="sm">
                8
              </Badge>
            ),
          },
        ]}
      />
    );
    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    // Assert what a screen reader READS, not that an attribute exists.
    //
    // The old assertion checked `aria-label` on the element and passed while doing nothing: the
    // current crumb is a role-less <span>, `aria-label` is prohibited on `role=generic`, and a
    // generic element has no accessible NAME at all — AT just reads its text in document order.
    // So the crumb said "Members8" and the `ariaLabel` prop was inert. (`toHaveAccessibleName`
    // returns "" here for the same reason, which is why it is the wrong matcher for this element.)
    const current = screen.getByRole("navigation").querySelector<HTMLElement>(":scope [aria-current='page']")!;
    expect(readAloud(current)).toBe("Members, 8 people");
  });

  /* -------------------------------------------------------------------- variants */

  it("the two variants differ in how the CURRENT page is marked (brand text vs a filled chip)", () => {
    const { rerender } = render(<Breadcrumb items={TRAIL} />);
    expect(screen.getByText("Team").closest("[aria-current='page']")!.className).toContain("text-brand-secondary");

    rerender(<Breadcrumb variant="button" items={TRAIL} />);
    const chip = screen.getByText("Team").closest("[aria-current='page']")!.className;
    expect(chip).toContain("bg-secondary");
    expect(chip).not.toContain("text-brand-secondary");
  });

  it("dividers are the component's own glyphs — hidden from AT and absent after the current page", () => {
    const { container } = render(<Breadcrumb items={TRAIL} />);
    // One divider per crumb EXCEPT the last: 5 crumbs → 4 dividers.
    expect(container.querySelectorAll(":scope span[aria-hidden='true'] > svg")).toHaveLength(4);
  });

  it("bordered adds the top/bottom rule to the list, not to each crumb", () => {
    render(<Breadcrumb bordered items={TRAIL} />);
    expect(screen.getByRole("list").className).toContain("border-y");
  });

  /* ---------------------------------------------------------------------- a11y */

  it("has no axe violations in either variant", async () => {
    const text = render(<Breadcrumb items={TRAIL} />);
    expect(await axe(text.container)).toHaveNoViolations();
    text.unmount();

    const button = render(<Breadcrumb variant="button" divider="slash" maxItems={3} items={TRAIL} />);
    expect(await axe(button.container)).toHaveNoViolations();
  });
});
