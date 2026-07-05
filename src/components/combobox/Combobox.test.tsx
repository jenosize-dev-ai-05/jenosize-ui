import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Combobox, type ComboboxOption } from "./Combobox";

const PEOPLE: Record<string, string> = { ada: "Ada Lovelace", alan: "Alan Turing" };

const PEOPLE_ITEMS: ComboboxOption[] = [
  { value: "ada", label: "Ada Lovelace", supportingText: "ada@example.com", avatar: { src: "https://example.com/ada.jpg", name: "Ada Lovelace" } },
  { value: "alan", label: "Alan Turing", supportingText: "alan@example.com" },
];

describe("Combobox", () => {
  it("labels the input via the field label (aria-labelledby wiring)", () => {
    render(
      <Combobox.Root label="Fruit">
        <Combobox.Input />
      </Combobox.Root>
    );
    expect(screen.getByRole("combobox", { name: "Fruit" })).toBeInTheDocument();
  });

  it("renders the error message and hides the hint when error is set", () => {
    render(
      <Combobox.Root label="Fruit" hint="Type to search" error="Required">
        <Combobox.Input />
      </Combobox.Root>
    );
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Type to search")).not.toBeInTheDocument();
  });

  it("has no axe violations (with a label)", async () => {
    const { container } = render(
      <Combobox.Root label="Fruit">
        <Combobox.Input />
      </Combobox.Root>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows a leading search icon by default and hides it when searchIcon={false}", () => {
    const { container, rerender } = render(
      <Combobox.Root label="Fruit">
        <Combobox.Input />
      </Combobox.Root>
    );
    expect(container.querySelectorAll("svg").length).toBe(1);

    rerender(
      <Combobox.Root label="Fruit">
        <Combobox.Input searchIcon={false} />
      </Combobox.Root>
    );
    expect(container.querySelectorAll("svg").length).toBe(0);
  });

  it("renderChip maps a value to a labelled + avatar pill with a remove button", () => {
    render(
      <Combobox.Root label="People" multiple defaultValue={["ada"]}>
        <Combobox.Input renderChip={(v) => ({ label: PEOPLE[v], avatarSrc: `https://example.com/${v}.jpg`, avatarAlt: PEOPLE[v] })} />
      </Combobox.Root>
    );
    // The pill shows the mapped label + avatar, not the raw "ada" value.
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByAltText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Ada Lovelace" })).toBeInTheDocument();
  });

  it("derives chips from the `options` metadata channel when no renderChip is given", () => {
    render(
      <Combobox.Root label="People" multiple options={PEOPLE_ITEMS} defaultValue={["ada"]}>
        <Combobox.Input />
      </Combobox.Root>
    );
    // The chip label + avatar come from `options` (value → metadata), not the raw value.
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByAltText("Ada Lovelace")).toBeInTheDocument();
  });

  it("removing a chip drops that value from the selection", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Combobox.Root label="People" multiple defaultValue={["ada", "alan"]} onValueChange={onValueChange}>
        <Combobox.Input renderChip={(v) => ({ label: PEOPLE[v] })} />
      </Combobox.Root>
    );

    await user.click(screen.getByRole("button", { name: "Remove Ada Lovelace" }));
    expect(onValueChange).toHaveBeenCalled();
    const [value] = onValueChange.mock.calls.at(-1)!;
    expect(value).not.toContain("ada");
  });

  it("enriches an item's supporting text + avatar from `options` by value", async () => {
    const user = userEvent.setup();
    render(
      <Combobox.Root label="People" options={PEOPLE_ITEMS}>
        <Combobox.Input />
        <Combobox.Content>
          <Combobox.Item value="ada">Ada Lovelace</Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>
    );
    await user.click(screen.getByRole("combobox", { name: "People" }));
    // supportingText was NOT set on <Combobox.Item> — it's read from `options` by value.
    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
  });

  it("ghost-text keeps the input opaque and shows a preselected value's LABEL (not a blank field or raw value)", () => {
    render(
      <Combobox.Root label="Fruit" options={[{ value: "apple", label: "Apple" }]} defaultValue="apple">
        <Combobox.Input />
      </Combobox.Root>
    );
    const input = screen.getByRole("combobox", { name: "Fruit" }) as HTMLInputElement;
    // The opaque input is the source of truth: it must NOT be text-transparent (which blanked
    // a preselected value in the old mirror design), and it shows the LABEL via itemToStringLabel.
    expect(input.className).toContain("font-medium");
    expect(input.className).not.toContain("text-transparent");
    expect(input.value).toBe("Apple");
  });

  it("shows the inline-autocomplete remainder as the user types", async () => {
    const user = userEvent.setup();
    render(
      <Combobox.Root label="Fruit" filter={null} options={[{ value: "apple", label: "Apple" }]}>
        <Combobox.Input />
      </Combobox.Root>
    );
    await user.type(screen.getByRole("combobox", { name: "Fruit" }), "Ap");
    // Overlay renders the typed part + the muted remainder ("ple").
    expect(screen.getByText("ple")).toBeInTheDocument();
  });

  it("renders a ⌘K shortcut chip when `shortcut` is set", () => {
    render(
      <Combobox.Root label="Fruit">
        <Combobox.Input shortcut />
      </Combobox.Root>
    );
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });

  it("renders an item's trailingIcon in the popup", async () => {
    const user = userEvent.setup();
    render(
      <Combobox.Root label="Command">
        <Combobox.Input />
        <Combobox.Content>
          <Combobox.Item value="new" leadingIcon={<span>L</span>} trailingIcon={<span>⌘N</span>}>
            New file
          </Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>
    );
    await user.click(screen.getByRole("combobox", { name: "Command" }));
    expect(await screen.findByText("⌘N")).toBeInTheDocument();
  });

  it("multi-select defaults to the checkbox indicator (no trailing checkmark)", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Combobox.Root label="Roles" multiple options={PEOPLE_ITEMS} defaultValue={["ada"]}>
        <Combobox.Input />
        <Combobox.Content>
          <Combobox.Item value="ada">Ada Lovelace</Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>
    );
    await user.click(screen.getByRole("combobox", { name: "Roles" }));
    await screen.findByRole("option", { name: /Ada Lovelace/ });
    // The checkbox marker uses the 14×14 CheckGlyph; the checkmark indicator uses a 24×24
    // path. Checkbox mode must not render the trailing checkmark path.
    const checkmark = [...container.querySelectorAll("svg")].some(
      (svg) => svg.getAttribute("viewBox") === "0 0 24 24" && svg.querySelector('path[d^="M20 6"]')
    );
    expect(checkmark).toBe(false);
  });

  // ── Visual contract (UUI 1:1 class recipe) ────────────────────────────────

  it("field shell carries the UUI ring recipe (inset ring, focus-within 2px, error swap, no hover step)", () => {
    const { container } = render(
      <Combobox.Root label="Fruit">
        <Combobox.Input />
      </Combobox.Root>
    );
    const shell = container.querySelector('[class*="ring-border-strong"]')!;
    const cls = shell.className;
    expect(cls).toContain("ring-1");
    expect(cls).toContain("ring-inset");
    expect(cls).toContain("ring-border-strong");
    expect(cls).toContain("shadow-xs");
    expect(cls).toContain("focus-within:ring-2");
    expect(cls).toContain("focus-within:ring-ring");
    expect(cls).toContain("data-[invalid]:ring-border-error");
    expect(cls).toContain("data-[invalid]:focus-within:ring-ring-error");
    expect(cls).toContain("transition-shadow");
    expect(cls).toContain("duration-100");
    expect(cls).toContain("ease-linear");
    expect(cls).toContain("rounded-md");
    // LOCKED disabled = uniform opacity fade; text-entry controls have no hover step.
    expect(cls).toContain("data-[disabled]:opacity-50");
    expect(cls).not.toContain("hover:");
  });

  it.each([
    ["sm", ["min-h-9", "pl-3", "pr-2.5", "gap-1.5", "text-sm", "[stroke-width:2.25px]"]],
    ["md", ["min-h-10", "px-3", "gap-2", "text-md"]],
    ["lg", ["min-h-11", "px-3.5", "gap-2", "text-md"]],
  ] as const)("size %s shell geometry (sm = asymmetric listbox padding + 2.25 stroke)", (size, expected) => {
    const { container } = render(<Combobox label="Fruit" size={size} options={PEOPLE_ITEMS} />);
    const cls = container.querySelector('[class*="ring-border-strong"]')!.className;
    for (const c of expected) expect(cls).toContain(c);
  });

  it("trailing trigger/clear icons rest at fg-quaternary with a quaternary-hover step (no fg-disabled swap)", () => {
    render(
      <Combobox.Root label="Fruit" clearable defaultValue="apple" options={[{ value: "apple", label: "Apple" }]}>
        <Combobox.Input>
          <Combobox.Clear />
          <Combobox.Trigger />
        </Combobox.Input>
      </Combobox.Root>
    );
    // Base UI keeps the trigger/clear out of the a11y tree next to the combobox input —
    // query them by their aria-labels directly.
    const trigger = document.querySelector('[aria-label="Show options"]');
    const clear = document.querySelector('[aria-label="Clear"]');
    expect(trigger).not.toBeNull();
    expect(clear).not.toBeNull();
    for (const el of [trigger!, clear!]) {
      const cls = el.className;
      expect(cls).toContain("text-fg-quaternary");
      expect(cls).toContain("hover:text-fg-quaternary-hover");
      expect(cls).not.toContain("text-fg-muted");
      expect(cls).not.toContain("text-fg-disabled");
    }
  });

  it("shortcut chip uses the 4px corner + subtle text + border ring", () => {
    render(
      <Combobox.Root label="Fruit">
        <Combobox.Input shortcut />
      </Combobox.Root>
    );
    const cls = screen.getByText("⌘K").className;
    expect(cls).toContain("rounded-xs");
    expect(cls).toContain("text-fg-subtle");
    expect(cls).toContain("ring-border");
  });

  it("popup list caps its height per size via --available-height", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" size="sm" options={PEOPLE_ITEMS} />);
    await user.click(screen.getByRole("combobox", { name: "People" }));
    await screen.findByRole("option", { name: /Ada Lovelace/ });
    const list = document.querySelector('[class*="--available-height"]')!;
    expect(list.className).toContain("max-h-[min(var(--available-height),14rem)]");
  });

  it("selectionIndicatorAlign moves the checkbox marker to the row's trailing edge", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={PEOPLE_ITEMS} selectionIndicator="checkbox" selectionIndicatorAlign="right" defaultValue="alan" />);
    await user.click(screen.getByRole("combobox", { name: "People" }));
    const option = await screen.findByRole("option", { name: /Alan Turing/ });
    const marker = option.querySelector('span[aria-hidden="true"][class*="ring-border-strong"]')!;
    expect(option.lastElementChild).toBe(marker);
    expect(marker.className).toContain("ml-auto");
  });

  it("plain single-select input renders the value at font-medium with a normal-weight placeholder", () => {
    render(
      <Combobox.Root label="Fruit">
        <Combobox.Input />
      </Combobox.Root>
    );
    const cls = (screen.getByRole("combobox", { name: "Fruit" }) as HTMLInputElement).className;
    expect(cls).toContain("font-medium");
    expect(cls).toContain("placeholder:font-normal");
  });

  // ── Callable data-first form: `<Combobox options=… />` ───────────────────

  it("callable <Combobox options> renders + filters rows from data as the user types", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={PEOPLE_ITEMS} />);

    const input = screen.getByRole("combobox", { name: "People" });
    await user.click(input);
    // All rows before typing.
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Alan Turing")).toBeInTheDocument();

    // Built-in contains filter narrows the list.
    await user.type(input, "alan");
    expect(screen.getByText("Alan Turing")).toBeInTheDocument();
    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
  });

  it("callable <Combobox options> shows the empty message when nothing matches", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={PEOPLE_ITEMS} emptyMessage="No people found." />);

    await user.type(screen.getByRole("combobox", { name: "People" }), "zzz");
    expect(await screen.findByText("No people found.")).toBeInTheDocument();
  });

  it("callable <Combobox options loading> shows the loading row instead of results", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={[]} loading loadingMessage="Searching…" filter={null} />);

    await user.click(screen.getByRole("combobox", { name: "People" }));
    expect(await screen.findByText("Searching…")).toBeInTheDocument();
  });

  it("callable <Combobox options> has no axe violations", async () => {
    const { container } = render(<Combobox label="People" options={PEOPLE_ITEMS} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
