import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { DropdownMenu, type DropdownMenuItem } from "./DropdownMenu";

/** Opens a menu rendered by `ui` by clicking its trigger. */
async function openMenu(name: string | RegExp) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.click(screen.getByRole("button", { name }));
  return user;
}

const BASIC_ITEMS: DropdownMenuItem[] = [
  { label: "Profile", leading: <svg data-testid="lead" />, shortcut: "⌘P" },
  { label: "Locked", disabled: true },
  { separator: true },
  { label: "Delete", variant: "destructive" },
];

function BasicMenu(props: { size?: "sm" | "md" | "lg" }) {
  return <DropdownMenu size={props.size} trigger={<button type="button">Options</button>} items={BASIC_ITEMS} />;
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

  it("a checkbox item is role=menuitemcheckbox and toggles aria-checked via onCheckedChange", async () => {
    const onCheckedChange = vi.fn();
    render(
      <DropdownMenu trigger={<button type="button">View</button>} items={[{ type: "checkbox", label: "Word wrap", defaultChecked: true, onCheckedChange }]} />
    );
    const user = await openMenu("View");
    const item = await screen.findByRole("menuitemcheckbox", { name: "Word wrap" });
    expect(item).toHaveAttribute("aria-checked", "true");
    await user.click(item);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it("a radio cluster is role=menuitemradio with exactly one aria-checked", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Sort</button>}
        items={[
          {
            type: "radio",
            defaultValue: "name",
            options: [
              { value: "name", label: "Name" },
              { value: "date", label: "Date" },
            ],
          },
        ]}
      />
    );
    await openMenu("Sort");
    const radios = await screen.findAllByRole("menuitemradio");
    expect(radios).toHaveLength(2);
    expect(radios.filter((r) => r.getAttribute("aria-checked") === "true")).toHaveLength(1);
  });

  it("a group entry is aria-labelledby-wired to its heading", async () => {
    render(
      <DropdownMenu trigger={<button type="button">Workspace</button>} items={[{ group: "My account", items: [{ label: "Profile" }, { label: "Billing" }] }]} />
    );
    await openMenu("Workspace");
    const group = await screen.findByRole("group");
    const label = screen.getByText("My account");
    expect(group).toHaveAttribute("aria-labelledby", label.id);
  });

  it("header + footer node slots render pinned around the item list", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Account</button>}
        header={<div>Olivia Rhye</div>}
        footer={<button type="button">Sign out</button>}
        items={[{ label: "Settings" }]}
      />
    );
    await openMenu("Account");
    await screen.findByRole("menu");
    expect(screen.getByText("Olivia Rhye")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  // The band seam is the SAME recipe Card/Dialog/Drawer/Popover use (`ruleEdge` in `src/lib/rule.ts`):
  // a transparent border box keeping the 1px of layout, with the paint on a `::after` so it can carry
  // a texture at all. `"none"` must remove the paint and leave no stray rule behind.
  it.each([
    ["line", "[--rule-image:initial]"],
    ["dot", "radial-gradient"],
    ["dashed", "repeating-linear-gradient"],
  ] as const)("draws the header/footer band rules at dividers=%s", async (dividers, ink) => {
    render(
      <DropdownMenu
        trigger={<button type="button">Account</button>}
        header={<div>Olivia Rhye</div>}
        footer={<button type="button">Sign out</button>}
        dividers={dividers}
        items={[{ label: "Settings" }]}
      />
    );
    await openMenu("Account");
    await screen.findByRole("menu");
    const band = screen.getByText("Olivia Rhye").parentElement as HTMLElement;
    expect(band.className).toContain("after:rule-y");
    expect(band.className).toContain("border-transparent");
    expect(band.className).toContain(ink);
  });

  it("drops both band rules at dividers='none'", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Account</button>}
        header={<div>Olivia Rhye</div>}
        footer={<button type="button">Sign out</button>}
        dividers="none"
        items={[{ label: "Settings" }]}
      />
    );
    await openMenu("Account");
    await screen.findByRole("menu");
    const band = screen.getByText("Olivia Rhye").parentElement as HTMLElement;
    expect(band.className).not.toContain("after:rule-y");
    expect(band.className).not.toContain("border-b");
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

  it("popup shell: content width (fit, floored, capped) + rounded-lg + shadow-lg + inset border-alt ring (no solid border)", async () => {
    render(<BasicMenu />);
    await openMenu("Options");
    const popup = await screen.findByRole("menu");
    for (const cls of [
      "w-fit",
      "min-w-36",
      "max-w-[min(var(--available-width),22rem)]",
      "rounded-lg",
      "shadow-lg",
      "ring-1",
      "ring-secondary_alt",
      "ring-inset",
    ]) {
      // TOKEN matching, not `toContain`: a substring check passes a near-miss (`min-w-36` would be
      // satisfied by `min-w-360`, `ring-1` by `ring-10`) — the exact failure this repo has been
      // burned by before.
      expect(popup.className.split(/\s+/)).toContain(cls);
    }
    // The fixed 248px is gone — the rows are the width now. jsdom has no layout, so the class
    // contract is the only thing assertable here; the shape itself is a browser check.
    expect(popup.className).not.toContain("w-62");
    expect(popup.className).not.toContain("rounded-xl");
    expect(popup.className).not.toContain("border-secondary ");
  });

  it("lets a caller's width className win the merge", async () => {
    // The documented escape hatch: `className` is layout-only, and tailwind-merge must drop `w-fit`
    // for it — otherwise pinning a width would silently do nothing.
    render(<DropdownMenu trigger={<button type="button">Options</button>} items={BASIC_ITEMS} className="w-80" />);
    await openMenu("Options");
    const popup = await screen.findByRole("menu");
    expect(popup.className).toContain("w-80");
    expect(popup.className).not.toContain("w-fit");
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
      "text-secondary",
      "data-[highlighted]:bg-secondary",
      "data-[highlighted]:text-secondary_hover",
      "transition",
      "duration-100",
      "ease-linear",
      "focus-visible:outline-2",
      "focus-visible:-outline-offset-2",
    ]) {
      expect(item.className).toContain(cls);
    }
    // No non-UUI press restyle.
    expect(item.className).not.toContain("active:bg-tertiary");

    // Label span is semibold; shortcut is the UUI addon recipe; icon wrapper rests at fg-quaternary.
    expect(screen.getByText("Profile").className).toContain("font-semibold");
    const shortcut = screen.getByText("⌘P");
    for (const cls of ["ml-1", "pr-1", "text-xs", "font-medium", "text-quaternary"]) {
      expect(shortcut.className).toContain(cls);
    }
    const lead = screen.getByTestId("lead").parentElement!;
    expect(lead.className).toContain("text-fg-quaternary");
    // DIRECT-child, and explicitly NOT the blanket descendant form. A caller slot receives a node
    // they composed — an <Avatar> or <Indicator> carries svgs of its own, and because Tailwind
    // emits `[&_svg]:size-4` and `:size-5` adjacently, two equal-specificity descendant rules are
    // resolved by class-emission order rather than DOM proximity: this outer rule would beat the
    // nested owner's own smaller one. The negative assertion is the point — it is what stops the
    // banned form coming back (AGENTS §4, src/components/field/control-size.ts).
    expect(lead.className).toContain("[&>svg]:size-4");
    expect(lead.className).not.toContain("[&_svg]:");
  });

  it("destructive + disabled: error tones, opacity-50/cursor-not-allowed, and NO fg-disabled swaps", async () => {
    render(<BasicMenu />);
    await openMenu("Options");
    const destructive = await screen.findByRole("menuitem", { name: "Delete" });
    expect(destructive.className).toContain("text-error-primary");
    expect(destructive.className).toContain("data-[highlighted]:bg-error-primary");
    // highlighted row sits on the error soft wash → text flips to the on-tint token to stay ≥AA
    expect(destructive.className).toContain("data-[highlighted]:text-utility-red-700");

    const disabled = screen.getByRole("menuitem", { name: "Locked" });
    expect(disabled).toHaveAttribute("data-disabled");
    expect(disabled.className).toContain("data-[disabled]:opacity-50");
    expect(disabled.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(disabled.className).not.toContain("pointer-events-none");

    const menu = screen.getByRole("menu");
    expect(menu.outerHTML).not.toContain("text-fg-disabled");

    // Base UI's `Menu.Separator` (only a menu-scoped part may live in `role="menu"`), wearing the
    // shared paint from `src/lib/rule.ts` so it matches every other rule in the library.
    const separator = screen.getByRole("separator");
    expect(separator.className).toContain("h-px");
    expect(separator.className).toContain("rule-y");
    expect(separator.className).toContain("[--rule:var(--color-border-secondary)]");
  });

  it("active: the current-destination row takes the brand mark and aria-current, holding it while highlighted", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Options</button>}
        items={[
          { label: "All employees", href: "/employee", leading: <svg data-testid="idle-lead" /> },
          { label: "Create", href: "/employee/create", active: true, leading: <svg data-testid="active-lead" /> },
        ]}
      />
    );
    await openMenu("Options");

    const current = await screen.findByRole("menuitem", { name: "Create" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.className).toContain("bg-brand-primary");
    expect(current.className).toContain("text-brand-secondary");
    // The neutral highlight must NOT win it back the moment the pointer lands on it.
    expect(current.className).toContain("data-[highlighted]:bg-utility-brand-100");
    expect(current.className).not.toContain("data-[highlighted]:bg-secondary");
    // The leading glyph follows the row rather than keeping its resting gray.
    expect(screen.getByTestId("active-lead").parentElement?.className).toContain("text-brand-secondary");

    const idle = screen.getByRole("menuitem", { name: "All employees" });
    expect(idle).not.toHaveAttribute("aria-current");
    expect(idle.className).toContain("data-[highlighted]:bg-secondary");
    expect(screen.getByTestId("idle-lead").parentElement?.className).toContain("text-fg-quaternary");
  });

  it("active: a submenu row is marked as the trail but never claims aria-current", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Options</button>}
        items={[{ label: "Contracts", active: true, items: [{ label: "Signed", href: "/contracts/signed", active: true }] }]}
      />
    );
    await openMenu("Options");

    const branch = await screen.findByRole("menuitem", { name: "Contracts" });
    expect(branch.className).toContain("bg-brand-primary");
    // An open submenu must not drop back to the neutral highlight — the trail is the
    // only thing saying where the current row lives once it is a level down.
    expect(branch.className).not.toContain("data-[popup-open]:bg-secondary");
    expect(branch).not.toHaveAttribute("aria-current");
  });

  it("size sm changes item geometry", async () => {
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

  it('selectionIndicator "checkbox" renders the box marker (ring-primary, brand fill on checked)', async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">Assign</button>}
        items={[{ type: "checkbox", selectionIndicator: "checkbox", label: "Olivia", defaultChecked: true }]}
      />
    );
    await openMenu("Assign");
    const item = await screen.findByRole("menuitemcheckbox", { name: "Olivia" });
    const box = item.querySelector("span[aria-hidden]")!;
    for (const cls of ["ring-primary", "rounded-sm", "group-data-[checked]:bg-brand-solid", "group-data-[checked]:ring-brand-solid"]) {
      expect(box.className).toContain(cls);
    }
  });

  it("checkmark indicator renders LEADING without an icon and TRAILING with one, pinned at size-4", async () => {
    render(
      <DropdownMenu
        trigger={<button type="button">View</button>}
        items={[
          { type: "checkbox", label: "No icon", defaultChecked: true },
          { type: "checkbox", label: "With icon", leading: <svg data-testid="cb-lead" />, defaultChecked: true },
        ]}
      />
    );
    await openMenu("View");
    const noIcon = await screen.findByRole("menuitemcheckbox", { name: "No icon" });
    const withIcon = screen.getByRole("menuitemcheckbox", { name: "With icon" });

    // Leading: indicator is the first child, before the label span.
    const first = noIcon.firstElementChild!;
    expect(first.className).toContain("text-brand-secondary");
    expect(first.className).toContain("[&_svg]:size-4");

    // Trailing: the label span comes after the icon wrapper; the indicator is last.
    const last = withIcon.lastElementChild!;
    expect(last.className).toContain("text-brand-secondary");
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

  /* ── submenus ─────────────────────────────────────────────────────────── */

  it("an entry with nested items renders a submenu trigger (aria-haspopup=menu)", async () => {
    render(<DropdownMenu trigger={<button type="button">File</button>} items={[{ label: "Share", items: [{ label: "Email link" }, { label: "Message" }] }]} />);
    await openMenu("File");
    const subTrigger = await screen.findByRole("menuitem", { name: /Share/ });
    expect(subTrigger).toHaveAttribute("aria-haspopup", "menu");
  });
});

const rows = (checked: string): DropdownMenuItem[] => [
  { type: "checkbox", id: "email", label: "Email", defaultChecked: checked === "email" },
  { type: "checkbox", id: "sms", label: "SMS", defaultChecked: checked === "sms" },
];

describe("DropdownMenu — `id` keys a row to the item, not the slot", () => {
  it("keeps uncontrolled checked state with its row when the list is filtered", async () => {
    // Keying by array POSITION meant React reused the instance that had been at that index, so
    // the uncontrolled `defaultChecked` state stayed with the SLOT. Drop the first row and the
    // second one inherits its toggle: the wrong row reads as checked, with nothing reported.
    const { rerender } = render(<DropdownMenu trigger={<button>Notify</button>} items={rows("sms")} />);
    await openMenu("Notify");
    await waitFor(() => expect(screen.getByRole("menuitemcheckbox", { name: "SMS" })).toHaveAttribute("aria-checked", "true"));
    expect(screen.getByRole("menuitemcheckbox", { name: "Email" })).toHaveAttribute("aria-checked", "false");

    // …now filter "Email" out. "SMS" moves to index 0 and must keep its own state.
    rerender(<DropdownMenu trigger={<button>Notify</button>} items={rows("sms").slice(1)} />);
    await waitFor(() => expect(screen.getByRole("menuitemcheckbox", { name: "SMS" })).toHaveAttribute("aria-checked", "true"));
  });

  it("keys radio rows by their own value", async () => {
    const items: DropdownMenuItem[] = [
      {
        type: "radio",
        id: "sort",
        options: [
          { value: "az", label: "A–Z" },
          { value: "za", label: "Z–A" },
        ],
        defaultValue: "za",
      },
    ];
    render(<DropdownMenu trigger={<button>Sort</button>} items={items} />);
    await openMenu("Sort");
    await waitFor(() => expect(screen.getByRole("menuitemradio", { name: "Z–A" })).toHaveAttribute("aria-checked", "true"));
  });
});

describe('DropdownMenu — pinned chrome lives OUTSIDE `role="menu"`', () => {
  const ROWS: DropdownMenuItem[] = [{ label: "Profile" }, { label: "Settings" }];

  it("passes axe with a footer that holds a real control", async () => {
    // `role="menu"` may own only rows, groups and separators. With the chrome inside it, a `footer`
    // holding a control put a focusable <button> in there — axe `aria-required-children`, "Element
    // has children which are not allowed: button", on the shipped account-menu demo. A screen
    // reader in menu mode has no way to reach a child that is not a row.
    render(<DropdownMenu trigger={<button>Account</button>} items={ROWS} header={<div>Olivia Rhye</div>} footer={<button type="button">Sign out</button>} />);
    await openMenu("Account");
    await waitFor(() => expect(screen.getByRole("menu")).toBeInTheDocument());
    const results = await axe(document.body);
    expect(results.violations?.filter((v) => v.id === "aria-required-children") ?? []).toHaveLength(0);
  });

  it("keeps the footer control reachable and out of the menu", async () => {
    render(<DropdownMenu trigger={<button>Account</button>} items={ROWS} footer={<button type="button">Sign out</button>} />);
    await openMenu("Account");
    const menu = await screen.findByRole("menu");
    const signOut = screen.getByRole("button", { name: "Sign out" });
    // A normal focusable element in the popup, NOT a non-row inside the menu.
    expect(menu.contains(signOut)).toBe(false);
    expect(signOut).not.toHaveAttribute("role", "menuitem");
  });

  it("keeps the rows inside the menu", async () => {
    // The split must not cost the menu its contents — the box moved out, the items did not.
    render(<DropdownMenu trigger={<button>Account</button>} items={ROWS} header={<div>Olivia Rhye</div>} />);
    await openMenu("Account");
    const menu = await screen.findByRole("menu");
    for (const row of screen.getAllByRole("menuitem")) expect(menu.contains(row)).toBe(true);
  });

  it("leaves an unframed menu as the box itself", async () => {
    // No chrome means no reason to split: `Menu.Popup` stays the box, so the plain path is
    // byte-identical to before.
    render(<DropdownMenu trigger={<button>Plain</button>} items={ROWS} />);
    await openMenu("Plain");
    const menu = await screen.findByRole("menu");
    expect(menu.className).toContain("w-fit");
  });

  it("puts the width contract on the box, not the menu, when framed", async () => {
    // The branch that would regress silently: with the box moved out to a wrapper, a width left on
    // `Menu.Popup` would size the item list inside a wrapper that had already shrink-wrapped it.
    render(<DropdownMenu trigger={<button>Account</button>} items={ROWS} header={<div>Olivia Rhye</div>} />);
    await openMenu("Account");
    const menu = await screen.findByRole("menu");
    const box = menu.parentElement;
    expect(box).not.toBeNull();
    for (const cls of ["w-fit", "min-w-36", "max-w-[min(var(--available-width),22rem)]"]) {
      expect(box?.className.split(/\s+/)).toContain(cls);
    }
    expect(menu.className).not.toContain("w-fit");
  });
});
