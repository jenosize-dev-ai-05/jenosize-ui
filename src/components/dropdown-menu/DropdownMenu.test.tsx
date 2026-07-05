import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { DropdownMenu } from "./DropdownMenu";

/** Opens a menu rendered by `ui` by clicking its trigger. */
async function openMenu(name: string | RegExp) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.click(screen.getByRole("button", { name }));
  return user;
}

function BasicMenu(props: { size?: "sm" | "md" | "lg" }) {
  return (
    <DropdownMenu.Root size={props.size}>
      <DropdownMenu.Trigger>Options</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item leadingIcon={<svg data-testid="lead" />} shortcut="⌘P">
          Profile
        </DropdownMenu.Item>
        <DropdownMenu.Item disabled>Locked</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item variant="destructive">Delete</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

describe("DropdownMenu", () => {
  /* ── roles & a11y ─────────────────────────────────────────────────────── */

  it("wires trigger aria-haspopup/aria-expanded and opens a role=menu popup", async () => {
    render(<BasicMenu />);
    const trigger = screen.getByRole("button", { name: "Options" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await openMenu("Options");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    // Accessible name includes the visible shortcut ("Profile ⌘P").
    expect(screen.getByRole("menuitem", { name: /Profile/ })).toBeInTheDocument();
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("CheckboxItem is role=menuitemcheckbox and toggles aria-checked via onCheckedChange", async () => {
    const onCheckedChange = vi.fn();
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>View</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.CheckboxItem defaultChecked onCheckedChange={onCheckedChange}>
            Word wrap
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    const user = await openMenu("View");
    const item = await screen.findByRole("menuitemcheckbox", { name: "Word wrap" });
    expect(item).toHaveAttribute("aria-checked", "true");
    await user.click(item);
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("RadioItems are role=menuitemradio with exactly one aria-checked", async () => {
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>Sort</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.RadioGroup defaultValue="name">
            <DropdownMenu.RadioItem value="name">Name</DropdownMenu.RadioItem>
            <DropdownMenu.RadioItem value="date">Date</DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    await openMenu("Sort");
    const radios = await screen.findAllByRole("menuitemradio");
    expect(radios).toHaveLength(2);
    expect(radios.filter((r) => r.getAttribute("aria-checked") === "true")).toHaveLength(1);
  });

  it("Group is aria-labelledby-wired to Label; a standalone Label renders without crashing", async () => {
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>Workspace</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Label>Standalone</DropdownMenu.Label>
          <DropdownMenu.Group>
            <DropdownMenu.Label>My account</DropdownMenu.Label>
            <DropdownMenu.Item>Profile</DropdownMenu.Item>
          </DropdownMenu.Group>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    await openMenu("Workspace");
    const group = await screen.findByRole("group");
    const label = screen.getByText("My account");
    expect(group).toHaveAttribute("aria-labelledby", label.id);
    // Standalone label fell back to a plain presentational div (no GroupLabel throw).
    expect(screen.getByText("Standalone")).toBeInTheDocument();
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = render(<BasicMenu />);
    await openMenu("Options");
    await screen.findByRole("menu");
    // The popup portals to document.body; a bare test DOM has no landmark
    // regions, so axe's page-level "region" rule is a test artifact here.
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  /* ── key classes (UUI 1:1 contract) ───────────────────────────────────── */

  it("popup shell: w-62 + rounded-md + shadow-lg + inset border-alt ring (no solid border)", async () => {
    render(<BasicMenu />);
    await openMenu("Options");
    const popup = await screen.findByRole("menu");
    for (const cls of ["w-62", "rounded-md", "shadow-lg", "ring-1", "ring-border-alt", "ring-inset"]) {
      expect(popup.className).toContain(cls);
    }
    expect(popup.className).not.toContain("rounded-xl");
    expect(popup.className).not.toContain("border-border ");
  });

  it("item md: UUI row geometry, wrapper margins, semibold secondary label, pinned motion", async () => {
    render(<BasicMenu />);
    await openMenu("Options");
    const item = await screen.findByRole("menuitem", { name: /Profile/ });
    for (const cls of [
      "px-2.5",
      "py-2",
      "text-sm",
      "mx-1.5",
      "my-px",
      "text-fg-secondary",
      "data-[highlighted]:bg-bg-subtle",
      "data-[highlighted]:text-fg-secondary-hover",
      "transition",
      "duration-100",
      "ease-linear",
      "focus-visible:outline-2",
      "focus-visible:-outline-offset-2",
    ]) {
      expect(item.className).toContain(cls);
    }
    // No non-UUI press restyle.
    expect(item.className).not.toContain("active:bg-bg-muted");

    // Label span is semibold; shortcut is the UUI addon recipe; icon wrapper rests at fg-quaternary.
    expect(screen.getByText("Profile").className).toContain("font-semibold");
    const shortcut = screen.getByText("⌘P");
    for (const cls of ["ml-1", "pr-1", "text-xs", "font-medium", "text-fg-subtle"]) {
      expect(shortcut.className).toContain(cls);
    }
    const lead = screen.getByTestId("lead").parentElement!;
    expect(lead.className).toContain("text-fg-quaternary");
    expect(lead.className).toContain("[&_svg]:size-4");
  });

  it("destructive + disabled: error tones, opacity-50/cursor-not-allowed, and NO fg-disabled swaps", async () => {
    render(<BasicMenu />);
    await openMenu("Options");
    const destructive = await screen.findByRole("menuitem", { name: "Delete" });
    expect(destructive.className).toContain("text-fg-error");
    expect(destructive.className).toContain("data-[highlighted]:bg-bg-error-soft");

    const disabled = screen.getByRole("menuitem", { name: "Locked" });
    expect(disabled).toHaveAttribute("data-disabled");
    expect(disabled.className).toContain("data-[disabled]:opacity-50");
    expect(disabled.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(disabled.className).not.toContain("pointer-events-none");

    const menu = screen.getByRole("menu");
    expect(menu.outerHTML).not.toContain("text-fg-disabled");

    const separator = screen.getByRole("separator");
    expect(separator.className).toContain("h-px");
    expect(separator.className).toContain("bg-border");
  });

  it("size context: Root size=sm changes item geometry", async () => {
    render(<BasicMenu size="sm" />);
    await openMenu("Options");
    const item = await screen.findByRole("menuitem", { name: /Profile/ });
    expect(item.className).toContain("px-2");
    expect(item.className).toContain("py-1.5");
    expect(item.className).toContain("gap-1.5");
  });

  it("contains no raw Tailwind ramp stops anywhere in the open menu", async () => {
    const { baseElement } = render(<BasicMenu />);
    await openMenu("Options");
    await screen.findByRole("menu");
    expect(baseElement.innerHTML).not.toMatch(
      /(?:bg|text|border|ring|outline|fill|stroke)-(?:gray|brand|success|warning|error|neutral|red|green|blue|purple)-(?:25|50|[1-9]00|950)/
    );
  });

  /* ── selection indicators ─────────────────────────────────────────────── */

  it('selectionIndicator="checkbox" renders the box marker (ring-border-strong, brand fill on checked)', async () => {
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>Assign</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.CheckboxItem selectionIndicator="checkbox" defaultChecked>
            Olivia
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    await openMenu("Assign");
    const item = await screen.findByRole("menuitemcheckbox", { name: "Olivia" });
    const box = item.querySelector("span[aria-hidden]")!;
    for (const cls of ["ring-border-strong", "rounded-xs", "group-data-[checked]:bg-bg-brand", "group-data-[checked]:ring-border-brand-solid"]) {
      expect(box.className).toContain(cls);
    }
  });

  it("checkmark indicator renders LEADING without an icon and TRAILING with one, pinned at size-4", async () => {
    render(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>View</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.CheckboxItem defaultChecked>No icon</DropdownMenu.CheckboxItem>
          <DropdownMenu.CheckboxItem leadingIcon={<svg data-testid="cb-lead" />} defaultChecked>
            With icon
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    await openMenu("View");
    const noIcon = await screen.findByRole("menuitemcheckbox", { name: "No icon" });
    const withIcon = screen.getByRole("menuitemcheckbox", { name: "With icon" });

    // Leading: indicator is the first child, before the label span.
    const first = noIcon.firstElementChild!;
    expect(first.className).toContain("text-fg-brand");
    expect(first.className).toContain("[&_svg]:size-4");

    // Trailing: the label span comes after the icon wrapper; the indicator is last.
    const last = withIcon.lastElementChild!;
    expect(last.className).toContain("text-fg-brand");
    expect(last.className).toContain("ml-1");
    expect(withIcon.firstElementChild!.contains(screen.getByTestId("cb-lead"))).toBe(true);
  });

  /* ── behavior ─────────────────────────────────────────────────────────── */

  it("arrow-key navigation highlights items; disabled items stay focusable but not activatable", async () => {
    render(<BasicMenu />);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const trigger = screen.getByRole("button", { name: "Options" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    // Keyboard-open highlights the first item.
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Profile/ })).toHaveAttribute("data-highlighted"));
    await user.keyboard("{ArrowDown}");
    // Base UI keeps disabled items focusable (ARIA guidance): "Locked" is
    // highlighted + aria-disabled, but activating it does nothing.
    const locked = screen.getByRole("menuitem", { name: "Locked" });
    expect(locked).toHaveAttribute("data-highlighted");
    expect(locked).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument(); // menu did not close
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("data-highlighted");
  });

  it("Escape closes the menu and returns focus to the trigger", async () => {
    render(<BasicMenu />);
    const user = await openMenu("Options");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Options" })).toHaveFocus();
  });

  /* ── DotsTrigger ──────────────────────────────────────────────────────── */

  it("DotsTrigger: accessible name + bare-icon recipe (fg-quaternary → hover darken, outset outline)", () => {
    render(
      <DropdownMenu.Root>
        <DropdownMenu.DotsTrigger />
        <DropdownMenu.Content>
          <DropdownMenu.Item>Edit</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    );
    const trigger = screen.getByRole("button", { name: "Open menu" });
    for (const cls of [
      "text-fg-quaternary",
      "hover:text-fg-quaternary-hover",
      "rounded-md",
      "outline-ring",
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
    ]) {
      expect(trigger.className).toContain(cls);
    }
    expect(trigger.querySelector("svg")).toBeInTheDocument();
  });
});
