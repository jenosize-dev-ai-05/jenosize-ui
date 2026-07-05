import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { NativeSelect, Select, type SelectOption } from "./Select";

const ROLES: SelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
];

const getRoleTrigger = () => screen.getByRole("combobox", { name: "Role" });
const getRoleByLabel = () => screen.getByLabelText("Role");

describe("Select", () => {
  it("labels the trigger via the field label (aria-labelledby wiring)", () => {
    render(
      <Select.Root label="Country">
        <Select.Trigger />
        <Select.Content>
          <Select.Item value="th">Thailand</Select.Item>
        </Select.Content>
      </Select.Root>
    );
    // The trigger is a button, not a Field.Control, so association is our own
    // aria-labelledby → the Field.Label id. Prove it resolves by accessible name.
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("renders the error message and hides the hint when error is set", () => {
    render(
      <Select.Root label="Country" hint="Pick one" error="Required">
        <Select.Trigger />
      </Select.Root>
    );
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Pick one")).not.toBeInTheDocument();
  });

  it("has no axe violations (with a label)", async () => {
    const { container } = render(
      <Select.Root label="Country">
        <Select.Trigger />
      </Select.Root>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("multi-select count trigger shows the number of selected values", () => {
    render(
      <Select.Root multiple options={ROLES} defaultValue={["admin", "editor"]}>
        <Select.Trigger display="count" />
        <Select.Content>
          {ROLES.map((r) => (
            <Select.Item key={r.value} value={r.value}>
              {r.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    );
    expect(screen.getByText("2 selected")).toBeInTheDocument();
  });

  it("multi-select tags trigger mirrors each selected value as a pill", () => {
    render(
      <Select.Root multiple options={ROLES} defaultValue={["admin", "editor"]}>
        <Select.Trigger display="tags" />
        <Select.Content>
          {ROLES.map((r) => (
            <Select.Item key={r.value} value={r.value}>
              {r.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    );
    // Trigger pills reflect the item labels from `options`.
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger).toHaveTextContent("Editor");
  });

  it("single trigger mirrors the selected option's label and supporting text", () => {
    render(
      <Select.Root options={[{ value: "admin", label: "Admin", supportingText: "Full access" }]} defaultValue="admin">
        <Select.Trigger />
      </Select.Root>
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger).toHaveTextContent("Full access");
  });

  it("emits an array payload when selecting in multiple mode", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select.Root multiple options={ROLES} onValueChange={onValueChange} label="Roles">
        <Select.Trigger display="count" />
        <Select.Content>
          {ROLES.map((r) => (
            <Select.Item key={r.value} value={r.value}>
              {r.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    );

    await user.click(screen.getByRole("combobox", { name: "Roles" }));
    await user.click(await screen.findByRole("option", { name: "Admin" }));

    expect(onValueChange).toHaveBeenCalled();
    const [value] = onValueChange.mock.calls.at(-1)!;
    expect(Array.isArray(value)).toBe(true);
    expect(value).toContain("admin");
  });

  it("renders an item's trailingIcon in the popup", async () => {
    const user = userEvent.setup();
    render(
      <Select.Root label="Command">
        <Select.Trigger />
        <Select.Content>
          <Select.Item value="new" leadingIcon={<span>L</span>} trailingIcon={<span>⌘N</span>}>
            New file
          </Select.Item>
        </Select.Content>
      </Select.Root>
    );
    await user.click(screen.getByRole("combobox", { name: "Command" }));
    expect(await screen.findByText("⌘N")).toBeInTheDocument();
  });

  // ── Callable data-first form: `<Select options=… />` ─────────────────────
  // NOTE: querying the popup rows by text (not `role="option"`). Base UI Select's
  // ARIA roles need real layout/positioning, which jsdom lacks — so only the very
  // first popup opened in a file reliably exposes `role="option"`. The existing
  // "trailingIcon" test above uses the same text-based approach for this reason.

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

  it("trigger rests on an inset border-strong ring with shadow-xs and fires the 2px ring on any focus AND while open", () => {
    render(<Select label="Role" options={ROLES} />);
    const cls = screen.getByRole("combobox", { name: "Role" }).className;
    expect(cls).toContain("ring-1");
    expect(cls).toContain("ring-inset");
    expect(cls).toContain("ring-border-strong");
    expect(cls).toContain("shadow-xs");
    // UUI `(isFocused || isOpen) && "ring-2 ring-brand"` — any focus, not just focus-visible.
    expect(cls).toContain("focus:ring-2");
    expect(cls).toContain("data-[popup-open]:ring-2");
    expect(cls).toContain("focus:ring-ring");
    expect(cls).toContain("data-[popup-open]:ring-ring");
    expect(cls).toContain("transition-shadow");
    expect(cls).toContain("duration-100");
    expect(cls).toContain("ease-linear");
    // Dropped by the 2026-07-03 audit: no hover lift, no disabled shadow drop.
    expect(cls).not.toContain("hover:");
    expect(cls).not.toContain("shadow-none");
  });

  it("trigger sizes: md h-10 px-3 · sm h-9 with the asymmetric pl-3/pr-2.5 · lg h-11", () => {
    const { rerender } = render(<Select label="Role" options={ROLES} />);
    const trigger = getRoleTrigger;
    expect(trigger().className).toContain("h-10");
    expect(trigger().className).toContain("rounded-md");

    rerender(<Select label="Role" size="sm" options={ROLES} />);
    expect(trigger().className).toContain("h-9");
    // UUI select-shared sm: `pl-3 pr-2.5` (chevron edge 2px tighter — select family only).
    expect(trigger().className).toContain("pl-3");
    expect(trigger().className).toContain("pr-2.5");

    rerender(<Select label="Role" size="lg" options={ROLES} />);
    expect(trigger().className).toContain("h-11");
  });

  it("invalid recolors the resting ring and the focus/open ring to error", () => {
    render(<Select label="Role" invalid options={ROLES} />);
    const trigger = screen.getByRole("combobox", { name: "Role" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger.className).toContain("ring-border-error");
    expect(trigger.className).toContain("focus:ring-ring-error");
    expect(trigger.className).toContain("data-[popup-open]:ring-ring-error");
  });

  it("chevron is static fg-quaternary, 16px at md (no rotation, no disabled color swap)", () => {
    render(<Select label="Role" options={ROLES} />);
    const trigger = screen.getByRole("combobox", { name: "Role" });
    const icon = trigger.querySelector('[class*="text-fg-quaternary"]');
    expect(icon).not.toBeNull();
    // UUI select.tsx line 87: chevron is size-4 + 2.25 stroke at sm AND md; only lg is size-5.
    expect(icon!.className).toContain("[&_svg]:size-4!");
    expect(icon!.className).toContain("[stroke-width:2.25px]");
    expect(icon!.className).not.toContain("rotate-180");
    expect(icon!.className).not.toContain("text-fg-disabled");
  });

  it("disabled trigger keeps its shadow (opacity-50 + cursor only, like Button)", () => {
    render(<Select label="Role" disabled options={ROLES} />);
    const cls = screen.getByRole("combobox", { name: "Role" }).className;
    expect(cls).toContain("data-[disabled]:opacity-50");
    expect(cls).toContain("data-[disabled]:cursor-not-allowed");
    expect(cls).not.toContain("shadow-none");
  });

  it("required renders a brand asterisk; hideRequiredIndicator suppresses it while staying required", () => {
    const { rerender } = render(<Select label="Role" required options={ROLES} />);
    expect(screen.getByText("*").className).toContain("text-fg-brand-tertiary");

    rerender(<Select label="Role" required hideRequiredIndicator options={ROLES} />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("selectionIndicatorAlign moves the checkbox marker to the trailing edge per item", () => {
    const { container } = render(
      <Select.Root defaultOpen selectionIndicator="checkbox" options={ROLES} label="Roles">
        <Select.Trigger />
        <Select.Content>
          <Select.Item value="owner">Owner</Select.Item>
          <Select.Item value="admin" selectionIndicatorAlign="right">
            Admin
          </Select.Item>
        </Select.Content>
      </Select.Root>
    );
    // The presentational checkbox marker is the aria-hidden span with the border-strong ring
    // (the trigger is a <button>, so a span query only matches row markers).
    const markerOf = (label: string) => {
      const row = screen.getByText(label).closest('[class*="group"]')!;
      return row.querySelector('span[aria-hidden="true"][class*="ring-border-strong"]')!;
    };
    const owner = screen.getByText("Owner");
    const admin = screen.getByText("Admin");
    // Default (left): marker precedes the label. align="right": marker follows it.
    expect(markerOf("Owner").compareDocumentPosition(owner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(admin.compareDocumentPosition(markerOf("Admin")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container).toBeInTheDocument();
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

  it("matches the styled trigger's bar contract: inset border-strong ring, shadow-xs, brand focus ring", () => {
    render(<NativeSelect label="Role" options={OPTS} />);
    const cls = screen.getByLabelText("Role").className;
    expect(cls).toContain("appearance-none");
    expect(cls).toContain("ring-1");
    expect(cls).toContain("ring-inset");
    expect(cls).toContain("ring-border-strong");
    expect(cls).toContain("shadow-xs");
    expect(cls).toContain("focus-visible:ring-2");
    expect(cls).toContain("focus-visible:ring-ring");
    expect(cls).toContain("rounded-md");
    expect(cls).toContain("font-medium");
    expect(cls).toContain("disabled:opacity-50");
  });

  it("sizes step the padding/text (UUI select-native styles map)", () => {
    const { rerender } = render(<NativeSelect label="Role" size="sm" options={OPTS} />);
    const select = getRoleByLabel;
    expect(select().className).toContain("py-2");
    expect(select().className).toContain("pl-3");
    expect(select().className).toContain("text-sm");

    rerender(<NativeSelect label="Role" options={OPTS} />);
    expect(select().className).toContain("text-md");

    rerender(<NativeSelect label="Role" size="lg" options={OPTS} />);
    expect(select().className).toContain("py-2.5");
    expect(select().className).toContain("pl-3.5");
  });

  it("wires the Field validity contract: error swaps the hint and recolors the ring", () => {
    render(<NativeSelect label="Role" hint="Pick one" error="Required" options={OPTS} />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Pick one")).not.toBeInTheDocument();
    const select = screen.getByLabelText("Role");
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select.className).toContain("ring-border-error");
    expect(select.className).toContain("focus-visible:ring-ring-error");
  });

  it("has no axe violations", async () => {
    const { container } = render(<NativeSelect label="Role" options={OPTS} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
