import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";

import { Combobox, type ComboboxOption } from "./Combobox";

const PEOPLE: Record<string, string> = { ada: "Ada Lovelace", alan: "Alan Turing" };

const PEOPLE_ITEMS: ComboboxOption[] = [
  { value: "ada", label: "Ada Lovelace", supporting: "ada@example.com", leading: <img src="https://example.com/ada.jpg" alt="Ada Lovelace" /> },
  { value: "alan", label: "Alan Turing", supporting: "alan@example.com" },
];

// A caller's leading node is the only svg that could carry a <circle> (Combobox's own chevron is
// path-only), so this is a robust proxy that survives the always-present trailing chevron.
const hasCircleIcon = (c: HTMLElement) => [...c.querySelectorAll("svg")].some((svg) => svg.querySelector("circle") !== null);

const MagnifierIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
  </svg>
);

describe("Combobox", () => {
  it("labels the input via the field label (aria-labelledby wiring)", () => {
    render(<Combobox label="Fruit" options={[]} />);
    expect(screen.getByRole("combobox", { name: "Fruit" })).toBeInTheDocument();
  });

  it("renders the error message and hides the hint when error is set", () => {
    render(<Combobox label="Fruit" hint="Type to search" error="Required" options={[]} />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Type to search")).not.toBeInTheDocument();
  });

  it("has no axe violations (with a label)", async () => {
    const { container } = render(<Combobox label="Fruit" options={[]} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("ships NO leading glyph by default — a magnifier is the caller's to opt into", () => {
    // A combobox is not inherently a search field (country picker, assignee picker, …), so the
    // magnifier that `searchIcon` used to force is gone entirely rather than moved behind a default.
    // Pinning the empty case is what stops it creeping back in as "1:1 fidelity".
    const { container, rerender } = render(<Combobox label="Fruit" options={[]} />);
    expect(hasCircleIcon(container)).toBe(false);

    rerender(<Combobox label="Fruit" leading={<MagnifierIcon />} options={[]} />);
    expect(hasCircleIcon(container)).toBe(true);

    rerender(<Combobox label="Fruit" leading={<span>GLOBE</span>} options={[]} />);
    expect(hasCircleIcon(container)).toBe(false);
    expect(screen.getByText("GLOBE")).toBeInTheDocument();
  });

  it("renderChip maps a value to a labelled + avatar pill with a remove button", () => {
    render(
      <Combobox
        label="People"
        multiple
        defaultValue={["ada"]}
        options={[]}
        renderChip={(v) => ({ label: PEOPLE[v], leading: <img src={`https://example.com/${v}.jpg`} alt={PEOPLE[v]} /> })}
      />
    );
    // The pill shows the mapped label + avatar, not the raw "ada" value.
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByAltText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Ada Lovelace" })).toBeInTheDocument();
  });

  it("derives chips from the `options` metadata channel when no renderChip is given", () => {
    render(<Combobox label="People" multiple options={PEOPLE_ITEMS} defaultValue={["ada"]} />);
    // The chip label + avatar come from `options` (value → metadata), not the raw value.
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByAltText("Ada Lovelace")).toBeInTheDocument();
  });

  it("removing a chip drops that value from the selection", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Combobox label="People" multiple defaultValue={["ada", "alan"]} onValueChange={onValueChange} options={[]} renderChip={(v) => ({ label: PEOPLE[v] })} />
    );

    await user.click(screen.getByRole("button", { name: "Remove Ada Lovelace" }));
    expect(onValueChange).toHaveBeenCalled();
    const [value] = onValueChange.mock.calls.at(-1)!;
    expect(value).not.toContain("ada");
  });

  it("multi-select DEFAULTS to tags (the shared display contract with Select)", () => {
    render(<Combobox label="People" multiple options={PEOPLE_ITEMS} defaultValue={["ada", "alan"]} />);
    // Removable chips, not the count summary — `display="count"` is the opt-in.
    expect(screen.getByRole("button", { name: "Remove Ada Lovelace" })).toBeInTheDocument();
    expect(screen.queryByText("2 selected")).not.toBeInTheDocument();
  });

  it('display="count" renders the summary instead of chips (removal moves to the popup rows)', () => {
    render(<Combobox label="People" multiple display="count" options={PEOPLE_ITEMS} defaultValue={["ada", "alan"]} />);
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    // No chips at all, so no per-value ✕ — the documented trade for a fixed bar height.
    expect(screen.queryByRole("button", { name: "Remove Ada Lovelace" })).not.toBeInTheDocument();
  });

  it("count display renders supportingText and stays typeable", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" multiple display="count" supportingText="of 2" options={PEOPLE_ITEMS} defaultValue={["ada"]} />);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByText("of 2")).toBeInTheDocument();

    // The count replaces the chips, not the search field.
    const input = screen.getByRole("combobox", { name: "People" }) as HTMLInputElement;
    await user.type(input, "al");
    expect(input.value).toBe("al");
  });

  it("maxRows drives the chip row's wrap-vs-scroll mode", () => {
    // Assert on CLASSES, never computed height: the cap measures via getBoundingClientRect, which
    // is 0 in jsdom, so `useRowCap` deliberately bails without setting a maxHeight.
    const { container, rerender } = render(<Combobox label="People" multiple options={PEOPLE_ITEMS} defaultValue={["ada", "alan"]} />);
    const row = () => container.querySelector("[class*='overflow-x-auto']");
    // Unset = fit: chips wrap and the field grows (the UUI TagSelect default).
    expect(row()?.className).toContain("flex-wrap");

    rerender(<Combobox label="People" multiple maxRows={1} options={PEOPLE_ITEMS} defaultValue={["ada", "alan"]} />);
    expect(row()?.className).toContain("flex-nowrap");

    rerender(<Combobox label="People" multiple maxRows={2} options={PEOPLE_ITEMS} defaultValue={["ada", "alan"]} />);
    expect(row()?.className).toContain("flex-wrap");
    expect(row()?.className).toContain("overflow-y-auto");
    expect(row()?.className).toContain("scrollbar-none");
  });

  it("enriches a row's supporting text + avatar from `options`", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={PEOPLE_ITEMS} />);
    await user.click(screen.getByRole("combobox", { name: "People" }));
    // supportingText comes from the `options` entry, not a hand-written row.
    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
  });

  it("ghost-text keeps the input opaque and shows a preselected value's LABEL (not a blank field or raw value)", () => {
    render(<Combobox label="Fruit" options={[{ value: "apple", label: "Apple" }]} defaultValue="apple" />);
    const input = screen.getByRole("combobox", { name: "Fruit" }) as HTMLInputElement;
    // The opaque input is the source of truth: it must NOT be text-transparent (which blanked
    // a preselected value in the old mirror design), and it shows the LABEL via itemToStringLabel.
    expect(input.className).toContain("font-medium");
    expect(input.className).not.toContain("text-transparent");
    expect(input.value).toBe("Apple");
  });

  it("shows the inline-autocomplete remainder as the user types", async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" filter={null} options={[{ value: "apple", label: "Apple" }]} />);
    await user.type(screen.getByRole("combobox", { name: "Fruit" }), "Ap");
    // Overlay renders the typed part + the muted remainder ("ple").
    expect(screen.getByText("ple")).toBeInTheDocument();
  });

  it("a ⌘K chip is just a <Badge> in the trailing slot (the `shortcut` prop is gone)", () => {
    render(
      <Combobox
        label="Fruit"
        trailing={
          <Badge variant="outline" size="sm" className="pointer-events-none">
            ⌘K
          </Badge>
        }
        options={[]}
      />
    );
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });

  it("renders an option's trailing node in the popup", async () => {
    const user = userEvent.setup();
    render(<Combobox label="Command" options={[{ value: "new", label: "New file", leading: <span>L</span>, trailing: <span>⌘N</span> }]} />);
    await user.click(screen.getByRole("combobox", { name: "Command" }));
    expect(await screen.findByText("⌘N")).toBeInTheDocument();
  });

  it("multi-select defaults to the checkbox indicator (no trailing checkmark)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Combobox label="Roles" multiple options={PEOPLE_ITEMS} defaultValue={["ada"]} />);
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

  it("field shell carries the UUI edge recipe (inset OUTLINE, focus-within 2px, error swap, no hover step)", () => {
    const { container } = render(<Combobox label="Fruit" options={[]} />);
    const shell = container.querySelector('[class*="outline-border-strong"]')!;
    const cls = shell.className;
    // An outline, not a ring: it paints on TOP of children so a full-height add-on divider can't
    // cover it (a ring is an inset box-shadow child borders paint over). Same recipe as Input.
    expect(cls).toContain("outline-1");
    expect(cls).toContain("-outline-offset-1");
    expect(cls).toContain("outline-border-strong");
    expect(cls).toContain("shadow-xs");
    expect(cls).toContain("focus-within:outline-2");
    expect(cls).toContain("focus-within:outline-ring");
    expect(cls).toContain("data-[invalid]:outline-border-error");
    expect(cls).toContain("data-[invalid]:focus-within:outline-ring-error");
    expect(cls).toContain("transition-all");
    expect(cls).toContain("duration-100");
    expect(cls).toContain("ease-linear");
    expect(cls).toContain("rounded-md");
    // The outline IS the border now — no `outline-none` reset may survive on the shell.
    expect(cls).not.toContain("outline-none");
    expect(cls).not.toContain("ring-1");
    // LOCKED disabled = uniform opacity fade; text-entry controls have no hover step.
    expect(cls).toContain("data-[disabled]:opacity-50");
    expect(cls).not.toContain("hover:");
  });

  it.each([
    ["sm", ["min-h-9", "pl-3", "pr-2.5", "gap-1.5", "text-sm"]],
    ["md", ["min-h-10", "px-3", "gap-2", "text-md"]],
    ["lg", ["min-h-11", "px-3.5", "gap-2", "text-md"]],
  ] as const)("size %s shell geometry (sm = asymmetric listbox padding)", (size, expected) => {
    const { container } = render(<Combobox label="Fruit" size={size} options={PEOPLE_ITEMS} />);
    const cls = container.querySelector('[class*="outline-border-strong"]')!.className;
    for (const c of expected) expect(cls).toContain(c);
  });

  // REGRESSION GUARD. `CONTROL_ICON` is a DESCENDANT rule (`[&_svg]:size-*`), so on the outer
  // shell it resizes every svg at any depth — including a chip's own 12px ✕, whose
  // equal-specificity `[&_svg]:size-3` then loses on nothing but Tailwind's class-emission
  // order (a 24px chip silently rendered at 28px). Icon size belongs on the element that OWNS
  // the icon; the shell must stay free of any `[&_svg]` rule. See SHELL_SIZE's note.
  it.each(["sm", "md", "lg"] as const)("size %s: icon sizing lives on each adornment, never on the shell", (size) => {
    // `leading` is supplied explicitly — Combobox ships no glyph on that edge, and the caller-slot
    // half of this guard needs a caller node to measure.
    const { container } = render(<Combobox label="Fruit" size={size} clearable defaultValue="ada" leading={<MagnifierIcon />} options={PEOPLE_ITEMS} />);
    const shell = container.querySelector('[class*="outline-border-strong"]')!;
    expect(shell.className).not.toContain("[&_svg]");

    // Component-OWNED glyphs (the chevron, the clear ✕) size via CONTROL_ICON on their own button.
    const iconSize = size === "sm" ? "[&_svg]:size-4" : "[&_svg]:size-5";
    for (const el of [document.querySelector('[aria-label="Show options"]'), document.querySelector('[aria-label="Clear"]')]) {
      expect(el).not.toBeNull();
      expect(el!.className).toContain(iconSize);
      if (size === "sm") expect(el!.className).toContain("[&_svg]:[stroke-width:2.25px]");
    }

    // A CALLER's node sizes through the shared `Affix`/`Slot` cap instead — DIRECT-child form
    // (`[&>svg]`), which is what a caller-composed node needs: it caps a bare <svg> without
    // reaching inside an <Avatar>/<Badge>.
    const slotIcon = size === "sm" ? "[&>svg]:size-4" : "[&>svg]:size-5";
    const callerSlot = [...container.querySelectorAll("span")].find((el) => el.querySelector(":scope > svg circle") !== null);
    expect(callerSlot).not.toBeNull();
    expect(callerSlot!.className).toContain(slotIcon);
  });

  // The chip's remove glyph is sized by `tagCloseClass`, whose `[&_svg]:` classes must be
  // written as LITERALS in tag/shared.ts — Tailwind scans source text, so a variant composed
  // at runtime emits no css at all (sm's ✕ rendered at 0px).
  it.each([
    ["sm", "[&_svg]:size-2.5"],
    ["md", "[&_svg]:size-3"],
    ["lg", "[&_svg]:size-3"],
  ] as const)("size %s: the chip remove button carries its own literal icon-size class", (size, expected) => {
    render(<Combobox multiple label="People" size={size} defaultValue={["ada"]} options={PEOPLE_ITEMS} />);
    const remove = document.querySelector('[aria-label="Remove Ada Lovelace"]');
    expect(remove).not.toBeNull();
    expect(remove!.className).toContain(expected);
  });

  it("trailing trigger/clear icons rest at fg-quaternary with a quaternary-hover step (no fg-disabled swap)", () => {
    render(<Combobox label="Fruit" clearable defaultValue="apple" options={[{ value: "apple", label: "Apple" }]} />);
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

  it("a ⌘K chip stays pointer-inert so it cannot eat clicks meant for the field", () => {
    // The chip is a `<Badge>` now, so its LOOK is Badge's contract and is tested there. What this
    // control cares about is the one thing the old bespoke chip gave for free and Badge does not:
    // sitting in a field's trailing slot, it must not swallow presses aimed at the input.
    render(
      <Combobox
        label="Fruit"
        trailing={
          <Badge variant="outline" size="sm" className="pointer-events-none">
            ⌘K
          </Badge>
        }
        options={[]}
      />
    );
    expect(screen.getByText("⌘K").className).toContain("pointer-events-none");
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
    render(<Combobox label="Fruit" options={[]} />);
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

  // Mirrors the Select-side guard: `List` is the `role="listbox"` element and a
  // <button> is not a legal listbox child, so the footer must sit OUTSIDE it.
  it("actions render bounded footer rows OUTSIDE role=listbox that fire onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Combobox label="Tags" options={PEOPLE_ITEMS} actions={[{ label: "Create new tag", onClick }]} />);

    await user.click(screen.getByRole("combobox", { name: "Tags" }));
    const action = await screen.findByRole("button", { name: /Create new tag/ });
    expect(action.closest('[role="listbox"]')).toBeNull();

    const listbox = screen.getByRole("listbox");
    expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(PEOPLE_ITEMS.length);
    expect(listbox.querySelector("button")).toBeNull();

    await user.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  /* ── multi-select stays open while picking ───────────────────────────────── */

  // Base UI closes the popup on an item press whenever the input was filtering, which turned
  // a tag picker into one re-open per pick as soon as the user typed — while the untyped case
  // stayed open. Both paths must keep the popup, and the query must reset to the full list.
  it("multi-select keeps the popup open after picking a FILTERED row, and clears the query", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" multiple options={PEOPLE_ITEMS} />);

    const input = screen.getByRole("combobox", { name: "People" });
    await user.type(input, "alan");
    await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));

    // Still open, query cleared, so the FULL list is back for the next pick.
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(await screen.findByRole("option", { name: /Ada Lovelace/ })).toBeInTheDocument();

    // …and the second pick lands without re-opening.
    await user.click(screen.getByRole("option", { name: /Ada Lovelace/ }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Alan Turing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Ada Lovelace" })).toBeInTheDocument();
  });

  it("multi-select still closes on Escape and on an outside press (only the item-press close is swallowed)", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Combobox label="People" multiple options={PEOPLE_ITEMS} />
        <button type="button">outside</button>
      </>
    );

    const input = screen.getByRole("combobox", { name: "People" });
    await user.type(input, "alan");
    await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    // Grab the outside target BEFORE re-opening: an open popup marks the rest of the tree
    // inert, so a role query would no longer see it.
    const outside = screen.getByRole("button", { name: "outside" });
    await user.type(input, "ada");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.click(outside);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("single-select still closes on pick (the stay-open rule is multi-only)", async () => {
    const user = userEvent.setup();
    render(<Combobox label="People" options={PEOPLE_ITEMS} />);

    const input = screen.getByRole("combobox", { name: "People" });
    await user.type(input, "alan");
    await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).toHaveValue("Alan Turing");
  });

  it("callable <Combobox options> has no axe violations", async () => {
    const { container } = render(<Combobox label="People" options={PEOPLE_ITEMS} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  /* ── creatable: coin a value that isn't in `options` ─────────────────────── */

  it("creatable offers a Create row for an unknown query, as the LAST option (matches win)", async () => {
    const user = userEvent.setup();
    render(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable />);

    const input = screen.getByRole("combobox", { name: "Tags" });
    await user.type(input, "al");

    // Row text includes each option's supporting line, so match on the label prefix.
    const rows = [...screen.getByRole("listbox").querySelectorAll('[role="option"]')];
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toMatch(/^Alan Turing/);
    expect(rows[1]?.textContent).toBe("Create “al”");
  });

  it("creatable hides the Create row for an empty query, an existing option, and an already-selected value", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable />);

    const input = screen.getByRole("combobox", { name: "Tags" });
    // Empty query — nothing to create.
    await user.click(input);
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.queryByText(/^Create /)).not.toBeInTheDocument();

    // Exact match on an existing option label — it is already a choice, not a new value.
    await user.type(input, "Alan Turing");
    expect(screen.queryByText(/^Create /)).not.toBeInTheDocument();

    // Already selected (multiple) — re-choosing would toggle it back off.
    await user.clear(input);
    rerender(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable multiple value={["urgent"]} />);
    await user.type(screen.getByRole("combobox", { name: "Tags" }), "urgent");
    expect(screen.queryByText(/^Create /)).not.toBeInTheDocument();
  });

  it("choosing the Create row selects the raw query and fires onCreate before onValueChange", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const onCreate = vi.fn((v: string) => {
      calls.push(`create:${v}`);
    });
    const onValueChange = vi.fn((v: unknown) => {
      calls.push(`value:${JSON.stringify(v)}`);
    });

    render(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable multiple onCreate={onCreate} onValueChange={onValueChange} />);

    await user.type(screen.getByRole("combobox", { name: "Tags" }), "urgent");
    await user.click(await screen.findByText("Create “urgent”"));

    expect(onCreate).toHaveBeenCalledExactlyOnceWith("urgent");
    expect(calls).toEqual(["create:urgent", 'value:["urgent"]']);
    // The coined value renders as a chip from the raw value (no `options` entry needed).
    expect(screen.getByRole("button", { name: "Remove urgent" })).toBeInTheDocument();
  });

  it("creatable makes Enter coin a query that matches nothing, and pick the match when there is one", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    const onValueChange = vi.fn();
    render(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable onCreate={onCreate} onValueChange={onValueChange} />);

    const input = screen.getByRole("combobox", { name: "Tags" });
    // Nothing matches → the create row is the only (auto-highlighted) row.
    await user.type(input, "zzz{Enter}");
    expect(onCreate).toHaveBeenCalledExactlyOnceWith("zzz");

    // A real match is auto-highlighted first, so Enter selects it and coins nothing.
    await user.clear(input);
    await user.type(input, "alan{Enter}");
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith("alan", expect.anything());
  });

  it("validateCreate gates the Create row (and therefore Enter-to-create)", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <Combobox
        label="Recipients"
        options={PEOPLE_ITEMS}
        creatable
        onCreate={onCreate}
        validateCreate={(q) => /^\S+@\S+\.\S+$/.test(q)}
        createLabel={(q) => `Invite ${q}`}
      />
    );

    const input = screen.getByRole("combobox", { name: "Recipients" });
    await user.type(input, "not-an-email");
    expect(screen.queryByText(/^Invite /)).not.toBeInTheDocument();
    await user.type(input, "{Enter}");
    expect(onCreate).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "new@acme.com");
    expect(await screen.findByText("Invite new@acme.com")).toBeInTheDocument();
  });

  it("creatable has no axe violations with the Create row open", async () => {
    const user = userEvent.setup();
    const { container } = render(<Combobox label="Tags" options={PEOPLE_ITEMS} creatable />);
    await user.type(screen.getByRole("combobox", { name: "Tags" }), "brand");
    expect(await screen.findByText("Create “brand”")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** The documented async shape: the caller owns filtering, so `options` empties as you type. */
function AsyncCombobox() {
  const [query, setQuery] = React.useState("");
  const all = ["Argentina", "Australia", "Austria"];
  const options = all.filter((c) => c.toLowerCase().includes(query.toLowerCase())).map((c) => ({ value: c }));
  return <Combobox label="Country" options={options} filter={null} onInputChange={setQuery} />;
}

describe("Combobox — an async search that finds nothing keeps focus", () => {
  it("does not destroy the input when the option list empties", async () => {
    // `ghost` is derived from `optionMap.size > 0`, and the ghost and plain inputs were two sibling
    // JSX branches — so the element at that position changed type from <span> to
    // <BaseCombobox.Input> the moment a query stopped matching. React cannot reconcile across a
    // type change, so it unmounted the focused <input>: focus fell to <body>, the popup closed, and
    // the keystroke that caused it was lost.
    const user = userEvent.setup();
    render(<AsyncCombobox />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "Aus");
    expect(input).toHaveFocus();

    // …now type something that matches nothing. Same node, still focused, text intact.
    await user.type(input, "zzz");
    expect(screen.getByRole("combobox")).toBe(input);
    expect(input).toHaveFocus();
    expect((input as HTMLInputElement).value).toBe("Auszzz");

    // …and back to matching again — the other direction of the same transition.
    await user.type(input, "{Backspace}{Backspace}{Backspace}");
    expect(screen.getByRole("combobox")).toBe(input);
    expect(input).toHaveFocus();
  });
});

/* `searchDebounce` lags the EMISSION only. The input is Combobox's own state, so the thing under
 * test is that typing stays instant while the callback that would spend a request does not. */
describe("Combobox — searchDebounce", () => {
  // Real timers, not fake ones: `userEvent` drives its own scheduler, and swapping in fake timers
  // deadlocks `user.type` — which then never restores them and takes the next test down with it.
  // A 500ms window is far longer than four jsdom keystrokes, so the pre-flush assertion is stable.
  it("holds `onInputChange` until typing settles, without lagging the input", async () => {
    const user = userEvent.setup();
    const onInputChange = vi.fn();
    render(<Combobox label="Country" options={PEOPLE_ITEMS} filter={null} searchDebounce={500} onInputChange={onInputChange} />);

    const input = screen.getByRole("combobox", { name: "Country" });
    await user.type(input, "Aust");
    // Four keystrokes are in the box immediately — a lagged input would drop letters.
    expect((input as HTMLInputElement).value).toBe("Aust");
    // …and not one of them has cost a request yet.
    expect(onInputChange).not.toHaveBeenCalled();

    // ONE call, carrying the final value — never an intermediate prefix.
    await waitFor(() => expect(onInputChange).toHaveBeenCalledTimes(1), { timeout: 2000 });
    expect(onInputChange).toHaveBeenCalledWith("Aust", expect.anything());
  });

  it("fires per keystroke at the default — the debounce is opt-in", async () => {
    const user = userEvent.setup();
    const onInputChange = vi.fn();
    render(<Combobox label="Country" options={PEOPLE_ITEMS} filter={null} onInputChange={onInputChange} />);

    await user.type(screen.getByRole("combobox", { name: "Country" }), "Aus");
    expect(onInputChange).toHaveBeenCalledTimes(3);
  });
});
