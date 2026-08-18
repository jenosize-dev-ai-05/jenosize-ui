import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { SeamlessProvider } from "../../lib/seamless";

import { NativeSelect, Select, type SelectOption } from "./Select";

const ROLES: SelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
];

const getRoleTrigger = () => screen.getByRole("combobox", { name: "Role" });
const getRoleByLabel = () => screen.getByLabelText("Role");
const getRolesTrigger = () => screen.getByRole("combobox", { name: "Roles" });
/** The pill row inside the tags trigger (the only `overflow-x-auto` element in it). */
const rolesPillRow = () => getRolesTrigger().querySelector("[class*='overflow-x-auto']");

// The box (edge / height / padding / disabled fade) moved from the trigger onto the shared
// `FieldShell` that wraps it, so every visual-contract assertion reads the trigger's PARENT.
// The trigger itself is now a bare, boxless click target that fills the shell.
const shellOf = (trigger: HTMLElement) => trigger.parentElement as HTMLElement;
const roleBox = () => shellOf(getRoleTrigger());

describe("Select", () => {
  it("labels the trigger via the field label (aria-labelledby wiring)", () => {
    render(<Select label="Country" options={[{ value: "th", label: "Thailand" }]} />);
    // The trigger is a button, not a Field.Control, so association is our own
    // aria-labelledby → the Field.Label id. Prove it resolves by accessible name.
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("renders the error message and hides the hint when error is set", () => {
    render(<Select label="Country" hint="Pick one" error="Required" options={ROLES} />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Pick one")).not.toBeInTheDocument();
  });

  it("has no axe violations (with a label)", async () => {
    const { container } = render(<Select label="Country" options={ROLES} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("multi-select count trigger shows the number of selected values", () => {
    render(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} display="count" label="Roles" />);
    expect(screen.getByText("2 selected")).toBeInTheDocument();
  });

  it("multi-select tags trigger mirrors each selected value as a pill", () => {
    render(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} display="tags" label="Roles" />);
    // Trigger pills reflect the item labels from `options`.
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger).toHaveTextContent("Editor");
  });

  it("multi-select DEFAULTS to tags (the shared display contract with Combobox)", () => {
    render(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} label="Roles" />);
    const trigger = screen.getByRole("combobox");
    // Pills, not the count summary — `display="count"` is the opt-in.
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger).toHaveTextContent("Editor");
    expect(screen.queryByText("2 selected")).not.toBeInTheDocument();
  });

  it("count display renders supportingText beside the count", () => {
    render(<Select multiple options={ROLES} defaultValue={["admin"]} display="count" supportingText="of 3" label="Roles" />);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByText("of 3")).toBeInTheDocument();
  });

  it("tags trigger takes min-h (its pill row wraps and grows) while count keeps the fixed bar", () => {
    const { rerender } = render(<Select multiple options={ROLES} defaultValue={["admin"]} label="Roles" />);
    expect(shellOf(getRolesTrigger()).className).toContain("min-h-10");

    rerender(<Select multiple options={ROLES} defaultValue={["admin"]} display="count" label="Roles" />);
    expect(shellOf(getRolesTrigger()).className).toContain("h-10");
    expect(shellOf(getRolesTrigger()).className).not.toContain("min-h-10");
  });

  it("maxRows drives the pill row's wrap-vs-scroll mode", () => {
    // Assert on CLASSES, never computed height: the row cap measures via getBoundingClientRect,
    // which is 0 in jsdom, so `useRowCap` deliberately bails without setting a maxHeight.
    const { rerender } = render(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} label="Roles" />);
    // Unset = fit: the row wraps and the trigger grows.
    expect(rolesPillRow()?.className).toContain("flex-wrap");

    // 1 = one row, scrolling sideways.
    rerender(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} maxRows={1} label="Roles" />);
    expect(rolesPillRow()?.className).toContain("flex-nowrap");

    // n>1 = wrap into n rows, then scroll vertically. No visible scrollbar inside a <button>.
    rerender(<Select multiple options={ROLES} defaultValue={["admin", "editor"]} maxRows={2} label="Roles" />);
    expect(rolesPillRow()?.className).toContain("flex-wrap");
    expect(rolesPillRow()?.className).toContain("overflow-y-auto");
    expect(rolesPillRow()?.className).toContain("scrollbar-none");
    expect(rolesPillRow()?.className).not.toContain("scrollbar-thin");
  });

  it("single trigger mirrors the selected option's label and supporting text", () => {
    render(<Select options={[{ value: "admin", label: "Admin", supporting: "Full access" }]} defaultValue="admin" label="Role" />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger).toHaveTextContent("Full access");
  });

  it("renders an option's trailing node in the popup", async () => {
    const user = userEvent.setup();
    render(<Select label="Command" options={[{ value: "new", label: "New file", leading: <span>L</span>, trailing: <span>⌘N</span> }]} />);
    await user.click(screen.getByRole("combobox", { name: "Command" }));
    expect(await screen.findByText("⌘N")).toBeInTheDocument();
  });

  // ── Callable data-first form: `<Select options=… />` ─────────────────────
  // NOTE: querying the popup rows by text (not `role="option"`). Base UI Select's
  // ARIA roles need real layout/positioning, which jsdom lacks — so only the very
  // first popup opened in a file reliably exposes `role="option"`. The existing
  // "trailing node" test above uses the same text-based approach for this reason.

  it("callable <Select options> renders the trigger + rows from data", async () => {
    const user = userEvent.setup();
    render(<Select label="Role" options={ROLES} placeholder="Pick a role" />);

    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger).toHaveTextContent("Pick a role");

    await user.click(trigger);
    expect(await screen.findByText("Owner")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Editor")).toBeInTheDocument();
  });

  it("callable <Select options> emits an array payload in multiple mode", async () => {
    // Later-opened popups don't get real layout in jsdom, so the row reports
    // `pointer-events: none`; skip that guard (we're testing the value payload,
    // not hit-testing) so the click still dispatches to Base UI's handler.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onValueChange = vi.fn();
    render(<Select multiple options={ROLES} onValueChange={onValueChange} label="Roles" />);

    await user.click(screen.getByRole("combobox", { name: "Roles" }));
    await user.click(await screen.findByText("Admin"));

    const [value] = onValueChange.mock.calls.at(-1)!;
    expect(Array.isArray(value)).toBe(true);
    expect(value).toContain("admin");
  });

  it("callable <Select options> renders grouped options with group labels", async () => {
    const user = userEvent.setup();
    render(
      <Select
        label="Assignee"
        options={[
          { label: "Admins", options: [{ value: "owner", label: "Owner" }] },
          { label: "Members", options: [{ value: "editor", label: "Editor" }] },
        ]}
      />
    );

    await user.click(screen.getByRole("combobox", { name: "Assignee" }));
    // Group labels + their rows both render (nested `{ label, options }` shape).
    expect(await screen.findByText("Admins")).toBeInTheDocument();
    expect(screen.getByText("Members")).toBeInTheDocument();
    expect(screen.getByText("Owner")).toBeInTheDocument();
    expect(screen.getByText("Editor")).toBeInTheDocument();
  });

  it("callable <Select options> has no axe violations", async () => {
    const { container } = render(<Select label="Role" options={ROLES} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  // ── Visual contract (UUI 1:1) — key classes per size/state ───────────────

  it("shell rests on an inset border-strong OUTLINE with shadow-xs and fires the 2px edge on any focus AND while open", () => {
    render(<Select label="Role" options={ROLES} />);
    const cls = shellOf(screen.getByRole("combobox", { name: "Role" })).className;
    // An outline, not a ring: it paints on TOP of children so a full-height add-on divider can't
    // cover it (a ring is an inset box-shadow child borders paint over). Same recipe as Input.
    expect(cls).toContain("outline-1");
    expect(cls).toContain("-outline-offset-1");
    expect(cls).toContain("outline-primary");
    expect(cls).toContain("shadow-xs");
    // The outline IS the border now — no `outline-none` reset may survive.
    expect(cls).not.toContain("outline-none");
    expect(cls).not.toContain("ring-1");
    // UUI `(isFocused || isOpen) && "ring-2 ring-brand"` — any focus, not just focus-visible.
    expect(cls).toContain("focus-within:outline-2");
    expect(cls).toContain("has-[[data-popup-open]]:outline-2");
    expect(cls).toContain("focus-within:outline-focus-ring");
    expect(cls).toContain("has-[[data-popup-open]]:outline-focus-ring");
    expect(cls).toContain("transition-all");
    expect(cls).toContain("duration-100");
    expect(cls).toContain("ease-linear");
    // Dropped by the 2026-07-03 audit: no hover lift, no disabled shadow drop.
    expect(cls).not.toContain("hover:");
    expect(cls).not.toContain("shadow-none");
  });

  it("trigger sizes: md h-10 px-3 · sm h-9 with the asymmetric pl-3/pr-2.5 · lg h-11", () => {
    const { rerender } = render(<Select label="Role" options={ROLES} />);
    expect(roleBox().className).toContain("h-10");
    expect(roleBox().className).toContain("rounded-lg");

    rerender(<Select label="Role" size="sm" options={ROLES} />);
    expect(roleBox().className).toContain("h-9");
    // UUI select-shared sm: `pl-3 pr-2.5` (chevron edge 2px tighter — select family only).
    expect(roleBox().className).toContain("pl-3");
    expect(roleBox().className).toContain("pr-2.5");

    rerender(<Select label="Role" size="lg" options={ROLES} />);
    expect(roleBox().className).toContain("h-11");
  });

  it("invalid recolors the resting outline and the focus/open outline to error", () => {
    render(<Select label="Role" invalid options={ROLES} />);
    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    const cls = shellOf(trigger).className;
    expect(cls).toContain("outline-error_subtle");
    expect(cls).toContain("focus-within:outline-focus-ring-error");
    expect(cls).toContain("has-[[data-popup-open]]:outline-focus-ring-error");
  });

  it("chevron is static fg-quaternary, 16px at md (no rotation, no disabled color swap)", () => {
    render(<Select label="Role" options={ROLES} />);
    const trigger = screen.getByRole("combobox", { name: "Role" });
    const icon = trigger.querySelector('[class*="text-fg-quaternary"]');
    expect(icon).not.toBeNull();
    // UUI select.tsx line 87: chevron is size-4 + 2.25 stroke at sm AND md; only lg is size-5.
    // No `!`: the chevron owns its size and BAR_SIZE ships no blanket rule to beat.
    expect(icon!.className).toContain("[&_svg]:size-4");
    expect(icon!.className).not.toContain("size-4!");
    expect(icon!.className).toContain("[stroke-width:2.25px]");
    expect(icon!.className).not.toContain("rotate-180");
    expect(icon!.className).not.toContain("text-fg-disabled");
  });

  it("disabled trigger keeps its shadow (opacity-50 + cursor only, like Button)", () => {
    render(<Select label="Role" disabled options={ROLES} />);
    // The fade is on the SHELL, read off the trigger with `has-*`: a child's own `opacity` would
    // composite ABOVE the shell's inset outline and wash the edge (the NumberInput stepper bug).
    const cls = shellOf(screen.getByRole("combobox", { name: "Role" })).className;
    expect(cls).toContain("has-[[data-disabled]]:opacity-50");
    expect(cls).toContain("has-[[data-disabled]]:cursor-not-allowed");
    expect(cls).not.toContain("shadow-none");
  });

  it("required renders a brand asterisk; hideRequiredIndicator suppresses it while staying required", () => {
    const { rerender } = render(<Select label="Role" required options={ROLES} />);
    expect(screen.getByText("*").className).toContain("text-brand-tertiary");

    rerender(<Select label="Role" required hideRequiredIndicator options={ROLES} />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("selectionIndicatorAlign is a root prop that moves every row's checkbox marker to the trailing edge", () => {
    // The presentational checkbox marker is the aria-hidden span with the border-strong ring
    // (the trigger is a <button>, so a span query only matches row markers).
    const markerOf = (label: string) => {
      const row = screen.getByText(label).closest('[class*="group"]')!;
      return row.querySelector('span[aria-hidden="true"][class*="ring-primary"]')!;
    };

    // Default (left): the marker precedes the label on every row.
    const left = render(<Select defaultOpen selectionIndicator="checkbox" options={ROLES} label="Roles" />);
    expect(markerOf("Owner").compareDocumentPosition(screen.getByText("Owner")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    left.unmount();

    // align="right": the marker follows the label on every row (uniform, control-wide).
    render(<Select defaultOpen selectionIndicator="checkbox" selectionIndicatorAlign="right" options={ROLES} label="Roles" />);
    expect(screen.getByText("Admin").compareDocumentPosition(markerOf("Admin")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // ── Bounded listbox extras: actions / meta / emptyMessage ────────────────
  // The footer is deliberately a SIBLING of Base UI's `List`, not a child: the
  // List is the `role="listbox"` element and a <button> is not a legal listbox
  // child (axe `aria-required-children`). Tab still reaches it (non-modal popup).

  it("actions renders one pinned row per entry, OUTSIDE role=listbox, and fires its onClick", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onCreate = vi.fn();
    render(
      <Select
        defaultOpen
        label="Role"
        options={ROLES}
        actions={[
          { label: "Create new role", onClick: onCreate },
          { label: "See all roles", onClick: () => {} },
        ]}
      />
    );

    const create = screen.getByRole("button", { name: "Create new role" });
    expect(screen.getByRole("button", { name: "See all roles" })).toBeInTheDocument();
    expect(create.closest('[role="listbox"]')).toBeNull();

    await user.click(create);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("the trigger still drives the composite list, and Tab out of it lands on the action row", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Select defaultOpen label="Role" options={ROLES} meta="Showing 3 of 42" actions={[{ label: "Create new role", onClick: () => {} }]} />);

    // Base UI's `List` (not the popup) is now the listbox the trigger controls, so
    // arrow keys / type-ahead still target exactly the option rows.
    const listbox = screen.getByRole("listbox");
    expect(screen.getByRole("combobox", { name: "Role" })).toHaveAttribute("aria-controls", listbox.id);

    // …and the pinned row stays reachable: one Tab out of the list focuses it.
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Create new role" }));
  });

  it("meta renders a muted, non-interactive status line above the actions", () => {
    render(<Select defaultOpen label="Country" options={ROLES} meta="Showing 3 of 42" actions={[{ label: "Load 5 more", onClick: () => {} }]} />);

    const meta = screen.getByText("Showing 3 of 42");
    expect(meta.className).toContain("text-tertiary");
    expect(meta.closest("button")).toBeNull();
    // meta precedes the action rows.
    expect(meta.compareDocumentPosition(screen.getByRole("button", { name: "Load 5 more" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("emptyMessage shows whenever the FLATTENED option list is empty (groups included)", () => {
    const { rerender } = render(<Select defaultOpen label="Role" options={[]} emptyMessage="No roles yet" />);
    expect(screen.getByText("No roles yet")).toBeInTheDocument();

    // A non-empty array of EMPTY groups still yields zero rows — the copy must show.
    rerender(<Select defaultOpen label="Role" options={[{ label: "Standard", options: [] }]} emptyMessage="No roles yet" />);
    expect(screen.getByText("No roles yet")).toBeInTheDocument();

    // With rows, the copy stays hidden.
    rerender(<Select defaultOpen label="Role" options={ROLES} emptyMessage="No roles yet" />);
    expect(screen.queryByText("No roles yet")).not.toBeInTheDocument();
  });

  it("an open popup with meta + actions keeps a clean listbox (no axe violations)", async () => {
    render(
      <Select defaultOpen label="Role" options={ROLES} meta="Showing 3 of 42" actions={[{ label: "Create new role", onClick: () => {} }]} emptyMessage="—" />
    );

    // Rows are still real listbox options; the footer button is not among them.
    const listbox = screen.getByRole("listbox");
    expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(ROLES.length);
    expect(listbox.querySelector("button")).toBeNull();

    // The popup is portaled to <body>, so scan the whole document. `region` is a
    // page-level landmark rule — irrelevant to a component harness with no <main>.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it("seamless drops the trigger box and bypasses the field chrome", () => {
    const { container } = render(<Select seamless options={ROLES} defaultValue="owner" />);
    const trigger = screen.getByRole("combobox");
    expect(trigger.className).toContain("ring-0");
    expect(trigger.className).toContain("shadow-none");
    expect(trigger.className).not.toContain("ring-primary");
    // The standalone box is now an outline — seamless must drop that too, not just the old ring.
    expect(trigger.className).not.toContain("outline-primary");
    // no FieldFrame label chrome in seamless mode
    expect(container.querySelector("label")).toBeNull();
  });

  it("seamless warns in dev when field chrome is passed (the shared guard NativeSelect uses)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Select seamless label="Currency" options={ROLES} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<Select seamless> drops the field chrome"));
    warn.mockRestore();
  });

  /* `aria-label` reaching the TRIGGER — a regression guard, not a new feature.
   *
   * `Select.Root` renders no DOM node, so an ARIA attribute left to flow through `...rest` reached it
   * and vanished. That made `<Select seamless aria-label="…">` — the exact spelling the `seamless`
   * TSDoc prescribes, since a seamless select has no `label` chrome — produce a trigger with no
   * accessible name, whose computed name fell back to its VALUE. Found in a browser on
   * RichTextEditor's block-type select; invisible to axe, because a combobox whose content is its
   * value does have *a* name, just the wrong one. */
  it("aria-label names the TRIGGER — it must not be swallowed by Select.Root", () => {
    render(<Select aria-label="Text style" options={ROLES} value="admin" />);
    const trigger = screen.getByRole("combobox", { name: "Text style" });
    expect(trigger).toHaveAttribute("aria-label", "Text style");
  });

  it("aria-label works on the SEAMLESS path, which has no label chrome at all", () => {
    render(<Select seamless aria-label="Text style" options={ROLES} value="admin" />);
    expect(screen.getByRole("combobox", { name: "Text style" })).toBeInTheDocument();
  });

  it("without a name, the trigger falls back to its value — the defect, pinned so the fix stays honest", () => {
    // Asserting the UNFIXED behaviour on purpose: it documents why `aria-label` is load-bearing here
    // rather than optional politeness. A seamless select with neither `label` nor `aria-label`
    // announces its state.
    render(<Select seamless options={ROLES} value="admin" />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).not.toHaveAttribute("aria-label");
    expect(trigger.textContent).toContain("Admin");
  });

  it("an explicit aria-labelledby wins over the generated label id", () => {
    render(
      <>
        <span id="external-name">Chosen role</span>
        <Select label="Role" aria-labelledby="external-name" options={ROLES} value="admin" />
      </>
    );
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-labelledby", "external-name");
  });
});

describe("NativeSelect", () => {
  const OPTS = [
    { value: "owner", label: "Owner" },
    { value: "admin", label: "Admin" },
    { value: "locked", label: "Locked", disabled: true },
  ];

  it("renders a real native <select> associated with its label", () => {
    render(<NativeSelect label="Role" options={OPTS} />);
    const select = screen.getByLabelText("Role");
    expect(select).toHaveProperty("tagName", "SELECT");
    expect(screen.getByRole("option", { name: "Owner" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Locked" })).toBeDisabled();
  });

  it("matches the styled trigger's bar contract — the box is the shared FieldShell, not the <select>", () => {
    render(<NativeSelect label="Role" options={OPTS} />);
    const select = screen.getByLabelText("Role");
    // The <select> keeps only what is intrinsically its own; the shell owns the box.
    expect(select.className).toContain("appearance-none");
    expect(select.className).toContain("font-medium");
    expect(select.className).toContain("bg-transparent");
    expect(select.className).not.toContain("ring-1");

    // `.grid` wrapper (select + overlaid chevron) sits inside the shell.
    const shell = select.closest('[class*="outline-primary"]') as HTMLElement;
    expect(shell).not.toBeNull();
    expect(shell.className).toContain("outline-1");
    expect(shell.className).toContain("-outline-offset-1");
    expect(shell.className).toContain("shadow-xs");
    expect(shell.className).toContain("focus-within:outline-2");
    expect(shell.className).toContain("focus-within:outline-focus-ring");
    expect(shell.className).toContain("rounded-lg");
    // The fade is on the shell: a child's opacity composites ABOVE the inset outline.
    expect(shell.className).toContain("has-[:disabled]:opacity-50");
  });

  it("sizes step the height/padding/text — now via the shared bar geometry on the shell", () => {
    const shellFor = () => getRoleByLabel().closest('[class*="outline-primary"]') as HTMLElement;
    const { rerender } = render(<NativeSelect label="Role" size="sm" options={OPTS} />);
    expect(shellFor().className).toContain("h-9");
    expect(shellFor().className).toContain("px-3");
    expect(shellFor().className).toContain("text-sm");
    // The <select> only reserves room for the chevron overlaid on it.
    expect(getRoleByLabel().className).toContain("pr-6");

    rerender(<NativeSelect label="Role" options={OPTS} />);
    expect(shellFor().className).toContain("h-10");
    expect(shellFor().className).toContain("text-md");

    rerender(<NativeSelect label="Role" size="lg" options={OPTS} />);
    expect(shellFor().className).toContain("h-11");
    expect(shellFor().className).toContain("px-3.5");
  });

  it("wires the Field validity contract: error swaps the hint and recolors the ring", () => {
    render(<NativeSelect label="Role" hint="Pick one" error="Required" options={OPTS} />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Pick one")).not.toBeInTheDocument();
    const select = screen.getByLabelText("Role");
    expect(select).toHaveAttribute("aria-invalid", "true");
    const shell = select.closest('[class*="outline-error_subtle"]') as HTMLElement;
    expect(shell).not.toBeNull();
    expect(shell.className).toContain("focus-within:outline-focus-ring-error");
  });

  it("seamless drops its own box and inherits the host slot's tone (divider/bleed are host-owned)", () => {
    render(
      <SeamlessProvider value={{ side: "trailing", size: "md" }}>
        <NativeSelect seamless aria-label="Protocol" options={OPTS} />
      </SeamlessProvider>
    );
    const select = screen.getByRole("combobox", { name: "Protocol" });
    expect(select.className).toContain("ring-0");
    expect(select.className).toContain("shadow-none");
    // tone is inherited from the host slot (not hard-coded per component), and the divider/bleed
    // live on <Input>'s static slot wrapper (see Input.test) — the position:relative container
    // must NOT draw them or they'd cross the field outline.
    expect(select.className).toContain("text-inherit");
    expect(select.parentElement?.className).not.toContain("border-l");
  });

  it("has no axe violations", async () => {
    const { container } = render(<NativeSelect label="Role" options={OPTS} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  // REGRESSION GUARD — see Input.test.tsx / SLOT_ICON: no blanket `[&_svg]` on the trigger shell.
  it.each(["sm", "md", "lg"] as const)("size %s: the trigger carries no blanket [&_svg] rule", (size) => {
    render(<Select label="Role" size={size} options={ROLES} />);
    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger.className).not.toContain("[&_svg]");
  });
});
