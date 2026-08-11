import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Table } from "./Table";
import { useTable } from "./use-table";

import type { TableColumns } from "./columns";
import type { TableProps } from "./Table";
import type { UseTableOptions } from "./use-table";

interface Member {
  id: string;
  name: string;
  role: string;
  seats: number;
}

const ROWS: Member[] = [
  { id: "1", name: "Olivia Rhye", role: "Admin", seats: 4 },
  { id: "2", name: "Phoenix Baker", role: "Member", seats: 2 },
  { id: "3", name: "Lana Steiner", role: "Viewer", seats: 7 },
];

const COLUMNS: TableColumns<Member, "name" | "role" | "seats"> = [
  { key: "name", header: "Name", sortable: true, width: "grow" },
  { key: "role", header: "Role" },
  { key: "seats", header: "Seats", align: "end", sortable: true },
];

const base = { rows: ROWS, columns: COLUMNS, getRowId: (row: Member) => row.id } as const;
const noRows = { ...base, rows: [] as Member[] };
// `selection` is engine config (it decides what selecting MEANS), so it is a hook option.
const multi = { ...base, selection: "multiple" } as const;
const single = { ...base, selection: "single" } as const;

/**
 * `<Table>` is a pure view over a `useTable()` instance, and a hook can only be called from a
 * component — so every case builds its engine here instead of repeating the hook 30 times. The
 * split is the API's own: `options` is the ENGINE (data + behaviour), the rest is the VIEW.
 */
function Demo<Row, K extends string>({ options, ...view }: { options: UseTableOptions<Row, K> } & Omit<TableProps<Row, K>, "table">) {
  const table = useTable<Row, K>(options);
  return <Table table={table} {...view} />;
}

/** The toolbar band, found by the geometry it keeps after the seam moved out of its const. */
const toolbarBand = (c: HTMLElement) => c.querySelector<HTMLElement>("[class*='after:rule-y'], [class*='after:rule-x']");

describe("Table — chrome seams", () => {
  it.each([
    ["line", "[--rule-image:initial]"],
    ["dot", "radial-gradient"],
    ["dashed", "repeating-linear-gradient"],
  ] as const)("draws the chrome band seams at dividers=%s", (dividers, ink) => {
    const { container } = render(<Demo options={base} toolbar={{ search: true }} dividers={dividers} />);
    const band = toolbarBand(container);
    expect(band).not.toBeNull();
    // The border box survives (transparent) so the band's gutter arithmetic is unchanged; only the
    // paint moved to a `::after`, which is the one place a texture can live.
    expect(band!.className).toContain("border-transparent");
    expect(band!.className).toContain(ink);
  });

  it("drops every chrome seam at dividers='none'", () => {
    const { container } = render(<Demo options={base} toolbar={{ search: true }} dividers="none" />);
    expect(toolbarBand(container)).toBeNull();
  });

  /* `dividers` is the CHROME; `treatment` is the BODY. The two must not reach into each other —
   * a dotted toolbar seam is a quiet-chrome choice, 200 dotted row rules are noise. */
  it("leaves the body rows to `treatment`, whatever the chrome seam is", () => {
    const { container } = render(<Demo options={base} toolbar={{ search: true }} dividers="dot" treatment="divided" />);
    const bodyRow = container.querySelector(":scope tbody tr")!;
    expect(bodyRow.className).toContain("after:h-px");
    expect(bodyRow.className).not.toContain("radial-gradient");
  });
});

describe("Table — rendering", () => {
  it("renders a header cell per column and a row per record", () => {
    render(<Demo options={base} caption="Members" />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /seats/i })).toBeInTheDocument();
    // 1 header row + 3 data rows
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("Olivia Rhye")).toBeInTheDocument();
  });

  it("styles from semantic tokens only — no raw ramp stops", () => {
    const { container } = render(<Demo options={base} />);
    const html = container.innerHTML;
    expect(html).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
    // `closest`, not a fixed walk up: the shell is the nearest ancestor carrying the surface fill,
    // and the number of boxes between it and the <table> is an implementation detail (the scroll
    // region is a ScrollView, which is two).
    expect(container.querySelector("table")?.closest(".bg-primary")).not.toBeNull();
  });

  it("scrolls its rows through the shared `ScrollView`, not a hand-rolled overflow box", () => {
    // The half of the wheel-chaining contract jsdom CAN hold. `tests/visual/scroll-overscroll.spec.ts`
    // proves the recipe contains only the axis a viewport can actually scroll — a browser is the only
    // place that can, since jsdom has no layout and nothing ever overflows there. This asserts the
    // other link: that a table's rows really do sit in that recipe, so the fix reaches them. A table
    // that grew its own `overflow-x-auto` div would pass every visual test and re-freeze the page.
    const { container } = render(<Demo options={base} />);
    expect(container.querySelector("table")?.closest("[data-scroll-viewport]")).not.toBeNull();
  });

  it("applies tabular-nums to an end-aligned column, because it holds quantities", () => {
    render(<Demo options={base} />);
    const cell = screen.getByText("4").closest("td");
    expect(cell?.className).toMatch(/tabular-nums/);
  });

  it("renders a visually-hidden caption when given one", () => {
    render(<Demo options={base} caption="Team members" />);
    expect(screen.getByText("Team members")).toHaveClass("sr-only");
  });
});

describe("Table — sorting", () => {
  it("cycles asc → desc → none and reports it through aria-sort", async () => {
    const user = userEvent.setup();
    render(<Demo options={base} />);
    const header = screen.getByRole("columnheader", { name: /name/i });
    expect(header).toHaveAttribute("aria-sort", "none");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "ascending");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "descending");

    await user.click(within(header).getByRole("button", { name: /name/i }));
    expect(header).toHaveAttribute("aria-sort", "none");
  });

  it("actually reorders the rows", async () => {
    const user = userEvent.setup();
    render(<Demo options={base} />);
    await user.click(screen.getByRole("button", { name: /name/i }));
    const firstNameCell = screen.getAllByRole("cell").find((c) => /Rhye|Baker|Steiner/.test(c.textContent ?? ""));
    expect(firstNameCell?.textContent).toBe("Lana Steiner");
  });

  it("does not make a non-sortable column look sortable", () => {
    render(<Demo options={base} />);
    const role = screen.getByRole("columnheader", { name: /role/i });
    expect(role).not.toHaveAttribute("aria-sort");
    expect(within(role).queryByRole("button")).toBeNull();
  });
});

describe("Table — selection", () => {
  it("multiple renders a checkbox column with a working select-all", async () => {
    const user = userEvent.setup();
    render(<Demo options={multi} />);

    const selectAll = screen.getByRole("checkbox", { name: /select all rows on this page/i });
    // Base UI's Checkbox is a button with `role="checkbox"`, so the state lives in `aria-checked`
    // — which is also the contract assistive tech actually reads.
    expect(selectAll).toHaveAttribute("aria-checked", "false");

    await user.click(selectAll);
    const rowBoxes = screen.getAllByRole("checkbox", { name: /select row/i });
    for (const box of rowBoxes) {
      expect(box).toHaveAttribute("aria-checked", "true");
    }
    expect(selectAll).toHaveAttribute("aria-checked", "true");

    await user.click(selectAll);
    expect(selectAll).toHaveAttribute("aria-checked", "false");
  });

  it("reports a partial page selection as indeterminate on the select-all box", async () => {
    const user = userEvent.setup();
    render(<Demo options={multi} />);
    await user.click(screen.getAllByRole("checkbox", { name: /select row/i })[0]!);
    expect(screen.getByRole("checkbox", { name: /select all rows on this page/i })).toHaveAttribute("aria-checked", "mixed");
  });

  it("single renders radios and NO select-all — there is nothing to select all of", () => {
    render(<Demo options={single} />);
    expect(screen.queryByRole("checkbox", { name: /select all/i })).toBeNull();
    expect(screen.getAllByRole("radio", { name: /select row/i })).toHaveLength(3);
  });

  it("single selection replaces rather than accumulates", async () => {
    const user = userEvent.setup();
    render(<Demo options={single} />);
    const radios = screen.getAllByRole("radio", { name: /select row/i });
    await user.click(radios[0]!);
    await user.click(radios[2]!);
    expect((radios[0] as HTMLInputElement).checked).toBe(false);
    expect((radios[2] as HTMLInputElement).checked).toBe(true);
  });

  it("marks a selected row distinctly from a hovered one", async () => {
    const user = userEvent.setup();
    render(<Demo options={multi} />);
    await user.click(screen.getAllByRole("checkbox", { name: /select row/i })[0]!);
    const row = screen.getByText("Olivia Rhye").closest("tr");
    expect(row).toHaveAttribute("data-selected");
    // The selected fill is the brand wash, NOT the same subtle surface hover uses.
    expect(row?.className).toMatch(/bg-brand-primary/);
  });

  it("renders no selection column when selection is none", () => {
    render(<Demo options={base} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});

describe("Table — states", () => {
  it("shows skeleton rows while loading and keeps the header mounted", () => {
    render(<Demo options={noRows} loading loadingRows={3} />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
  });

  it("distinguishes 'no data' from 'nothing matched'", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Demo options={noRows} />);
    expect(screen.getByText(/nothing here yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /clear filters/i })).toBeNull();

    rerender(<Demo options={base} toolbar={{ search: true }} />);
    await user.type(screen.getByRole("textbox", { name: /search/i }), "zzzz");
    expect(screen.getByText(/no matching results/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /clear filters/i })).toBeInTheDocument();
  });

  it("names the search term when there is one — 'no results' should say what found none", async () => {
    const user = userEvent.setup();
    render(<Demo options={base} toolbar={{ search: true }} />);
    await user.type(screen.getByRole("textbox", { name: /search/i }), "Stripe");
    expect(screen.getByText(/your search “Stripe” did not match any rows/i)).toBeInTheDocument();
  });

  it("does not quote an empty query when only a filter is narrowing", async () => {
    const user = userEvent.setup();
    const columns: TableColumns<Member, "name" | "role" | "seats"> = [
      { key: "name", header: "Name", width: "grow" },
      { key: "role", header: "Role", filter: { kind: "text" } },
      { key: "seats", header: "Seats", align: "end" },
    ];
    render(<Demo options={{ ...base, columns }} toolbar={{ search: true }} />);
    // Narrow via the FILTER, leaving the search box untouched — `isFiltered` is true either way.
    await user.type(screen.getByRole("textbox", { name: /role/i }), "zzzz");
    expect(screen.getByText(/no matching results/i)).toBeInTheDocument();
    expect(screen.getByText(/try a different search, or clear the filters to see everything/i)).toBeInTheDocument();
    expect(screen.queryByText(/your search/i)).toBeNull();
  });

  it("renders an error state with a retry", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<Demo options={noRows} error="Couldn't load members" onRetry={onRetry} />);
    expect(screen.getByText("Couldn't load members")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

/* An `icon` slot renders the glyph AS the button, so the type requires one on every such slot —
 * an icon-less one there is a blank square. Any stand-in node satisfies it. */
const GLYPH = <svg aria-hidden="true" />;

const linkAction = (display: "icon" | "link") => (row: Member) => [{ display, label: "Open", icon: GLYPH, href: `/members/${row.id}` }] as const;

describe("Table — row actions", () => {
  /* `disabledReason` — the explanation a PAGE cannot add. A disabled control emits no pointer events
   * and leaves the tab order, so the reason has to hang off a wrapper; `Table` builds the trigger, so
   * only `Table` can render that wrapper. These four assertions are the contract. */
  describe("disabledReason", () => {
    it("puts a disabled icon action's reason in a focusable wrapper AND its accessible name", async () => {
      render(
        <Demo
          options={base}
          rowActions={() => [{ display: "icon", label: "Delete", icon: GLYPH, disabled: true, disabledReason: "No permission to manage", onClick: () => {} }]}
        />
      );
      // The name carries it, so it is announced without a hover — a disabled control's tooltip
      // never opens, which is exactly why the name has to say it.
      const button = screen.getAllByRole("button", { name: "Delete — No permission to manage" })[0]!;
      expect(button).toBeDisabled();
      // …and the reason stays REACHABLE: the button is out of the tab order, the wrapper is not.
      expect(button.parentElement).toHaveAttribute("tabindex", "0");
    });

    it("adds no wrapper and no name override when the action is not disabled", () => {
      render(
        <Demo
          options={base}
          rowActions={() => [{ display: "icon", label: "Delete", icon: GLYPH, disabledReason: "ignored while enabled", onClick: () => {} }]}
        />
      );
      const button = screen.getAllByRole("button", { name: "Delete" })[0]!;
      expect(button).not.toBeDisabled();
      expect(button.parentElement).not.toHaveAttribute("tabindex");
    });

    it("states a disabled MENU row's reason as supporting text, not a tooltip inside a popover", async () => {
      const user = userEvent.setup();
      render(
        <Demo
          options={base}
          rowActions={() => [{ display: "menu", items: [{ label: "Delete", disabled: true, disabledReason: "No permission to manage", onClick: () => {} }] }]}
        />
      );
      await user.click(screen.getAllByRole("button", { name: "Row actions" })[0]!);
      const item = await screen.findByRole("menuitem", { name: /Delete/ });
      expect(item).toHaveAccessibleName("Delete, No permission to manage");
      expect(item).toHaveAttribute("aria-disabled", "true");
    });

    it("explains a disabled ⋮ trigger without mounting a menu that can never open", () => {
      render(
        <Demo
          options={base}
          rowActions={() => [{ display: "menu", disabled: true, disabledReason: "Read-only role", items: [{ label: "Delete", onClick: () => {} }] }]}
        />
      );
      const trigger = screen.getAllByRole("button", { name: "Row actions — Read-only role" })[0]!;
      expect(trigger).toBeDisabled();
      expect(trigger.parentElement).toHaveAttribute("tabindex", "0");
      // No menu was mounted, so there is nothing between the trigger and its wrapper to absorb
      // `aria-haspopup` — the failure this branch exists to avoid.
      expect(trigger).not.toHaveAttribute("aria-haspopup");
    });
  });

  /* The confirm dialog's CANCEL button. `confirmLabel` has always been per action; its neighbour was
   * a hard-coded English literal, so a translated app rendered a translated question, a translated
   * description, a translated red button — and then "Cancel" on the one that means stop. */
  it("labels the confirm dialog's cancel from the label bundle, and lets the action override it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Demo
        options={base}
        labels={{ cancel: "ยกเลิก" }}
        rowActions={() => [{ display: "icon", label: "Delete", icon: GLYPH, onClick: () => {}, confirm: { title: "Delete member?" } }]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
    expect(await screen.findByRole("button", { name: "ยกเลิก" })).toBeInTheDocument();
    unmount();

    render(
      <Demo
        options={base}
        labels={{ cancel: "ยกเลิก" }}
        rowActions={() => [{ display: "icon", label: "Delete", icon: GLYPH, onClick: () => {}, confirm: { title: "Delete member?", cancelLabel: "เก็บไว้" } }]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
    expect(await screen.findByRole("button", { name: "เก็บไว้" })).toBeInTheDocument();
  });

  it("renders one labelled control per action", () => {
    render(
      <Demo
        options={base}
        rowActions={() => [
          { display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} },
          { display: "icon", label: "Delete", icon: GLYPH, color: "error", onClick: () => {} },
        ]}
      />
    );
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(3);
  });

  /* THE headline: presentation moved from the column to the slot, so one row can mix all three.
   * The old `variant` was a property of the COLUMN, which made this unexpressible. */
  it("mixes icon, link and menu presentations in a single row", async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={base}
        rowActions={(row) => [
          { display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} },
          { display: "icon", label: "Copy", icon: GLYPH, onClick: () => {} },
          { display: "link", label: "View report", href: `/reports/${row.id}` },
          { display: "menu", items: [{ label: "Duplicate", onClick: () => {} }] },
        ]}
      />
    );

    // Four controls per row, in the order the caller wrote them — the array IS the composition.
    const firstRow = screen.getAllByRole("row")[1]!;
    const actionsCell = [...firstRow.querySelectorAll("td")].at(-1)!;
    const controls = [...actionsCell.querySelectorAll("button, a")];
    expect(controls.map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim())).toEqual(["Edit", "Copy", "View report", "Row actions"]);

    // …and each keeps its own presentation: the link is a real `<a>`, the menu really opens.
    expect(controls[2]!.tagName).toBe("A");
    expect(controls[2]).toHaveAttribute("href", "/reports/1");
    await user.click(controls[3]!);
    expect(await screen.findByRole("menuitem", { name: "Duplicate" })).toBeInTheDocument();
  });

  /* The deleted `max` defaulted to 3 and `slice(0, max - 1)` kept the HEAD, so this row used to
   * render two buttons and swallow the other four — including the trailing destructive one — into a
   * ⋮ nobody asked for. The row is the table's overflow mechanism; the cell renders what it was given. */
  it("renders every slot, with no auto-overflow menu", () => {
    render(
      <Demo
        options={base}
        rowActions={() => [1, 2, 3, 4, 5, 6].map((n) => ({ display: "icon" as const, label: `Action ${n}`, icon: GLYPH, onClick: () => {} }))}
      />
    );
    const firstRow = screen.getAllByRole("row")[1]!;
    expect(within(firstRow).getAllByRole("button")).toHaveLength(6);
    expect(within(firstRow).queryByRole("button", { name: /more actions/i })).not.toBeInTheDocument();
    expect(within(firstRow).queryByRole("button", { name: /row actions/i })).not.toBeInTheDocument();
  });

  /* `tone` reached `links` (Button has `color`) and `menu` (a destructive row), but was SILENTLY
   * dropped on the icon path — `ButtonUtility` had no colour axis at all, so the one action the
   * three presentations disagreed about was the destructive one. Note the token family: an icon is
   * NON-TEXT foreground (`fg-*`), a menu row is TYPE (`text-*`). The two carry the same value in
   * light and diverge in dark (AGENTS §7), so this asymmetry is correct, not drift. */
  it("tints an icon action with its tone", () => {
    render(
      <Demo
        options={base}
        rowActions={() => [
          { display: "icon", label: "Delete", icon: GLYPH, color: "error", onClick: () => {} },
          { display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} },
        ]}
      />
    );
    const destructive = screen.getAllByRole("button", { name: "Delete" })[0]!.className.split(/\s+/);
    expect(destructive).toContain("text-fg-error-primary");
    expect(destructive).toContain("hover:text-fg-error-primary_hover");

    const plain = screen.getAllByRole("button", { name: "Edit" })[0]!.className.split(/\s+/);
    expect(plain).toContain("text-fg-quaternary");
    expect(plain).not.toContain("text-fg-error-primary");
  });

  /* `icon` on a link slot used to be accepted by the type and then thrown away by the renderer —
   * the same silent-drop class as `href` and `tone` before them. */
  it("renders a link action's icon as a leading glyph", () => {
    render(<Demo options={base} rowActions={() => [{ display: "link", label: "Open", icon: GLYPH, onClick: () => {} }]} />);
    expect(screen.getAllByRole("button", { name: "Open" })[0]!.querySelector("svg")).not.toBeNull();
  });

  /* Two different "no menu here" states, and they are not the same: an empty `items` removes the
   * control, while `disabled` keeps it so the column's right edge does not jitter row to row. */
  it("renders no slot for an empty menu, leaving its siblings alone", () => {
    render(
      <Demo
        options={base}
        rowActions={() => [
          { display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} },
          { display: "menu", items: [] },
        ]}
      />
    );
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /row actions/i })).not.toBeInTheDocument();
  });

  it("keeps a disabled menu's trigger in place but never opens it", async () => {
    const user = userEvent.setup();
    render(<Demo options={base} rowActions={() => [{ display: "menu", disabled: true, items: [{ label: "Duplicate" }] }]} />);
    const trigger = screen.getAllByRole("button", { name: /row actions/i })[0]!;
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  /* The trigger's name was the hard-coded literal "Row actions", so a domain that says something
   * else — or a row carrying two menus — had no spelling for it. */
  it("lets a menu slot name its own trigger", () => {
    render(<Demo options={base} rowActions={() => [{ display: "menu", label: "Member actions", items: [{ label: "Duplicate" }] }]} />);
    expect(screen.getAllByRole("button", { name: "Member actions" })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /^row actions$/i })).not.toBeInTheDocument();
  });

  /* A ghost, and the affordance answers the GLYPH: the wash is on the button's own `hover:`, never
   * on the row's. A `group-hover/row` box was built and rejected — every row the pointer crosses
   * lighting up its controls is louder than the data, and says nothing about which one you are on. */
  it("renders its icons as ghosts that respond to their OWN hover, not the row's", () => {
    render(<Demo options={base} rowActions={() => [{ display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} }]} />);

    const button = screen.getAllByRole("button", { name: "Edit" })[0]!;
    // A TRANSLUCENT wash, so it steps relative to whatever row fill is under it. Every fixed ramp
    // stop collides with one of them: `bg-subtle` is ROW_HOVER, and `bg-tertiary` is
    // ROW_HOVER_STRIPED — that one washed the icon to the exact colour of the row it sat on.
    const classes = button.className.split(/\s+/);
    expect(classes).toContain("hover:bg-ghost-hover");
    expect(classes).not.toContain("hover:bg-secondary");
    expect(classes).not.toContain("hover:bg-tertiary");
    expect(button.className).not.toContain("group-hover/row:");
    // No box at rest either — a ghost is a ghost until the pointer is on it.
    expect(button.className).not.toMatch(/(^|\s)ring-1/);
  });

  it("routes a confirm-guarded action through a dialog instead of firing straight away", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Demo
        options={base}
        rowActions={() => [
          { display: "icon", label: "Delete", icon: GLYPH, color: "error", onClick, confirm: { title: "Delete member?", confirmLabel: "Delete" } },
        ]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
    expect(onClick).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete member?")).toBeInTheDocument();
  });

  /* `href` was declared, documented and published in the API snapshot while NOTHING read it — the
   * inline paths rendered a `<Button>`/`<ButtonUtility>`, neither of which takes one, so a link
   * action silently did nothing. Both inline presentations are asserted, because that is exactly the
   * kind of gap a single-presentation test leaves open. */
  it.each(["icon", "link"] as const)("renders a %s action with an href as a real link", (display) => {
    render(<Demo options={base} rowActions={linkAction(display)} />);
    const links = screen.getAllByRole("link", { name: "Open" });
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("href", "/members/1");
  });

  it("renders an href action inside the menu as a real link", async () => {
    const user = userEvent.setup();
    render(<Demo options={base} rowActions={(row) => [{ display: "menu", items: [{ label: "Open", href: `/members/${row.id}` }] }]} />);
    await user.click(screen.getAllByRole("button", { name: /row actions/i })[0]!);
    expect(await screen.findByRole("menuitem", { name: "Open" })).toHaveAttribute("href", "/members/1");
  });

  it("still fires onClick alongside the navigation", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Demo options={base} rowActions={() => [{ display: "link", label: "Open", href: "/members/1", onClick }]} />);
    await user.click(screen.getAllByRole("link", { name: "Open" })[0]!);
    expect(onClick).toHaveBeenCalledOnce();
  });

  /* `<a>` has no disabled state, so dropping the href is what actually makes it inert — otherwise a
   * "disabled" action stays navigable by click, middle-click and Enter. */
  it("renders a disabled href action as an inert button, not a link", () => {
    render(<Demo options={base} rowActions={() => [{ display: "link", label: "Open", href: "/members/1", disabled: true }]} />);
    expect(screen.queryByRole("link", { name: "Open" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Open" })[0]).toBeDisabled();
  });

  /* A `menu` slot IS a `<DropdownMenu>`, so it has to be able to say what a DropdownMenu says.
   * Every item kind used to flatten to a plain action row, which meant a ⋮ menu could not group its
   * rows or rule a line above the destructive one. */
  it("renders the whole DropdownMenu item vocabulary in a row menu", async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={base}
        rowActions={() => [
          {
            display: "menu",
            items: [
              { group: "Manage", items: [{ label: "Edit", icon: GLYPH, onClick: () => {} }] },
              { separator: true },
              { label: "Move to", items: [{ label: "Archive", onClick: () => {} }] },
              { type: "checkbox", label: "Pinned", defaultChecked: true },
            ],
          },
        ]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: /row actions/i })[0]!);

    const menu = await screen.findByRole("menu");
    expect(screen.getByText("Manage")).toBeInTheDocument();
    expect(menu.querySelector('[role="separator"]')).not.toBeNull();
    // A submenu row, not an action row — it opens rather than firing.
    expect(screen.getByRole("menuitem", { name: /Move to/ })).toHaveAttribute("aria-haspopup", "menu");
    expect(screen.getByRole("menuitemcheckbox", { name: "Pinned" })).toHaveAttribute("aria-checked", "true");
  });

  /* A nested action keeps its row-action semantics — that is the whole reason `group`/`submenu`
   * recurse into `RowMenuItem` rather than reusing DropdownMenu's own recursive type. */
  it("routes a confirm-guarded action nested inside a group through the dialog", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Demo
        options={base}
        rowActions={() => [
          { display: "menu", items: [{ group: "Danger", items: [{ label: "Delete", color: "error", onClick, confirm: { title: "Delete member?" } }] }] },
        ]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: /row actions/i })[0]!);
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));

    expect(onClick).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete member?")).toBeInTheDocument();
  });

  /* `color` was dropped on the way into the menu, so the SAME `color: "error"` action rendered red
   * inline and plain in a menu — the destructive action was the one thing the presentations
   * disagreed about. A menu row is TYPE, so it takes `text-error-primary`; the icon slot above takes
   * the NON-TEXT `text-fg-error-primary`. Same colour, two token families (AGENTS §7). */
  it("carries tone=error into the menu as a destructive row", async () => {
    const user = userEvent.setup();
    render(
      <Demo
        options={base}
        rowActions={() => [
          {
            display: "menu",
            items: [
              { label: "Edit", onClick: () => {} },
              { label: "Delete", color: "error", onClick: () => {} },
            ],
          },
        ]}
      />
    );
    await user.click(screen.getAllByRole("button", { name: /row actions/i })[0]!);

    const destructive = await screen.findByRole("menuitem", { name: "Delete" });
    expect(destructive.className).toContain("text-error-primary");
    expect(screen.getByRole("menuitem", { name: "Edit" }).className).not.toContain("text-error-primary");
  });
});

describe("Table — expansion", () => {
  interface Dept {
    id: string;
    name: string;
    children?: Dept[];
  }
  const DEPTS: Dept[] = [
    { id: "eng", name: "Engineering", children: [{ id: "eng-web", name: "Web" }] },
    { id: "ops", name: "Operations" },
  ];
  const DEPT_COLUMNS: TableColumns<Dept, "name"> = [{ key: "name", header: "Department" }];

  it("renders a chevron only on rows that can expand", () => {
    render(
      <Demo options={{ rows: DEPTS, columns: DEPT_COLUMNS, getRowId: (d) => d.id, expansion: (d) => (d.children?.length ? { children: d.children } : null) }} />
    );
    expect(screen.getAllByRole("button", { name: /expand row/i })).toHaveLength(1);
  });

  it("reveals children on expand and keeps a STABLE table role", async () => {
    // The table used to promote itself to `role="treegrid"` as soon as a child row rendered.
    // That was unstable — the role changed under assistive tech mid-interaction, at the exact
    // moment the user pressed Enter — and unearned, because `treegrid` promises two-dimensional
    // arrow-key navigation that this component does not implement. A native table that says
    // `aria-expanded` is honest; one that claims treegrid without the keyboard model is worse
    // than the plain table, because AT leaves browse mode and then the arrow keys do nothing.
    const user = userEvent.setup();
    render(
      <Demo options={{ rows: DEPTS, columns: DEPT_COLUMNS, getRowId: (d) => d.id, expansion: (d) => (d.children?.length ? { children: d.children } : null) }} />
    );
    expect(screen.queryByText("Web")).toBeNull();
    expect(screen.getByRole("table")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /expand row/i }));
    expect(screen.getByText("Web")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("treegrid")).toBeNull();
  });

  it("hangs a tree's disclosure in the label cell, so the chevron indents with its row", async () => {
    // A leading gutter column CANNOT indent: table columns are rigid, so padding one cell widens
    // the column for every row. The twisty stayed at a fixed x while only the label stepped right,
    // which put a nested branch's chevron at exactly a root's x — reading as the level above.
    const user = userEvent.setup();
    const nested: Dept[] = [{ id: "eng", name: "Engineering", children: [{ id: "eng-web", name: "Web", children: [{ id: "ds", name: "Design systems" }] }] }];
    render(
      <Demo
        options={{ rows: nested, columns: DEPT_COLUMNS, getRowId: (d) => d.id, expansion: (d) => (d.children?.length ? { children: d.children } : null) }}
      />
    );
    expect(screen.getByRole("button", { name: /expand row/i }).closest("td")).toHaveTextContent("Engineering");

    await user.click(screen.getByRole("button", { name: /collapse row|expand row/i }));
    const child = screen.getByText("Web").closest("td")!;
    // One depth step of indent on the cell that holds BOTH the chevron and the label.
    expect(child.style.paddingLeft).toMatch(/calc\(.*20px.*\)/);
    expect(child.querySelector("button")).not.toBeNull();
  });

  it("renders a detail panel spanning every visible column", async () => {
    const user = userEvent.setup();
    render(<Demo options={{ ...base, expansion: (row) => ({ detail: <p>Lines for {row.name}</p> }) }} />);
    await user.click(screen.getAllByRole("button", { name: /expand row/i })[0]!);
    const detail = screen.getByText(/lines for olivia rhye/i).closest("td");
    // 3 data columns + the injected chevron gutter
    expect(detail).toHaveAttribute("colspan", "4");
  });
});

describe("Table — a11y", () => {
  it("has no axe violations in its default state", async () => {
    const { container } = render(<Demo options={base} caption="Members" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with selection, actions and a toolbar", async () => {
    const { container } = render(
      <Demo
        options={multi}
        caption="Members"
        toolbar={{ search: true, columnVisibility: true }}
        rowActions={() => [{ display: "icon", label: "Edit", icon: GLYPH, onClick: () => {} }]}
        pagination
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

const selectAllRows = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getAllByRole("checkbox", { name: /select all/i })[0]!);
};

describe("Table — bulk actions", () => {
  it("routes a `confirm` bulk action through the dialog instead of firing it", async () => {
    // `BulkAction.confirm` was declared in the type, documented, and published in the API
    // snapshot while NOTHING read it — the shared ConfirmAction dialog was wired for row actions
    // only. A bulk Delete carrying a confirm destroyed the selection on the first click.
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Demo options={multi} bulkActions={[{ label: "Delete", color: "error", confirm: { title: "Delete 3 members?" }, onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onClick).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete 3 members?")).toBeInTheDocument();
  });

  it("fires the bulk action with the selected ids once confirmed", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Demo options={multi} bulkActions={[{ label: "Archive", confirm: { title: "Archive?" }, onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Archive" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archive" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect([...onClick.mock.calls[0]![0]]).toEqual(["1", "2", "3"]);
  });

  it("a bulk action WITHOUT `confirm` still fires immediately", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Demo options={multi} bulkActions={[{ label: "Export", onClick }]} />);

    await selectAllRows(user);
    await user.click(screen.getByRole("button", { name: "Export" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Table — the engine slices, the view shows the pager", () => {
  // Slicing lives on `useTable` (`paginate`, on by default) and the footer lives on `<Table>`, so
  // this is the one place the two have to agree. Left to disagree, a hook on its defaults rendered
  // rows 1-10 of 25 with no footer of any kind: 15 rows unreachable, no warning.
  const MANY: Member[] = Array.from({ length: 25 }, (_, i) => ({ id: String(i + 1), name: `Person ${i + 1}`, role: "Member", seats: 1 }));
  const many = { rows: MANY, columns: COLUMNS, getRowId: (r: Member) => r.id };

  it("shows the pager when the engine is slicing, even with no `pagination` prop", () => {
    render(<Demo options={many} />);
    expect(screen.getByText("Person 1")).toBeInTheDocument();
    expect(screen.queryByText("Person 25")).toBeNull(); // page 1 of 3 — genuinely sliced
    expect(screen.getByRole("navigation", { name: /pagination/i })).toBeInTheDocument();
  });

  it("shows NO pager for a table that fits on one page", () => {
    // The other half of the same invariant: `paginate` defaults on, so a short table must not
    // sprout a footer just because an engine it has to have was built with the defaults.
    render(<Demo options={base} />);
    expect(screen.getByText("Lana Steiner")).toBeInTheDocument(); // all 3 rows, nothing sliced
    expect(screen.queryByRole("navigation", { name: /pagination/i })).toBeNull();
  });

  it("still lets an explicit `pagination={false}` opt out", () => {
    render(<Demo options={{ ...many, paginate: false }} pagination={false} />);
    expect(screen.getByText("Person 25")).toBeInTheDocument(); // nothing sliced
    expect(screen.queryByRole("navigation", { name: /pagination/i })).toBeNull();
  });

  it("configures the footer's LOOK through `pagination={{ … }}`", () => {
    // `align`, `color`, `goto` and `siblingCount` were unreachable from `<Table>`: the only way to a
    // page field was to stop using `<Table>` and hand-render the footer. Same widening as
    // `toolbar.search`, so `pagination` / `pagination="compact"` / `pagination={false}` all still mean
    // what they meant.
    const { rerender } = render(<Demo options={many} pagination={{ goto: true, siblingCount: 0 }} />);
    expect(screen.getAllByRole("textbox", { name: /go to page/i }).length).toBeGreaterThan(0);
    // `siblingCount={0}` reaches the window: 5 slots, so page 2 of 3 is not elided at all.
    expect(screen.getByRole("button", { name: "Page 3" })).toBeInTheDocument();

    // An empty object is still truthy, so it draws a footer on its defaults.
    rerender(<Demo options={many} pagination={{}} />);
    expect(screen.getByRole("navigation", { name: /pagination/i })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /go to page/i })).toBeNull();

    // The string shorthand still picks the variant — no strip in `compact`.
    rerender(<Demo options={many} pagination="compact" />);
    expect(screen.queryByRole("button", { name: "Page 2" })).toBeNull();
    expect(screen.getByRole("navigation", { name: /pagination/i })).toBeInTheDocument();
  });
});

const headerRows = (container: HTMLElement) => [...container.querySelectorAll(":scope thead tr")].map((tr) => [...tr.children] as HTMLTableCellElement[]);

describe("Table — banded headers", () => {
  interface Usage {
    id: string;
    name: string;
    email: string;
    phone: string;
    seats: number;
    plan: string;
  }

  const USAGE: Usage[] = [{ id: "1", name: "Olivia Rhye", email: "olivia@x.com", phone: "+66 80", seats: 4, plan: "Team" }];

  const banded = (pin: boolean): TableColumns<Usage, "name" | "email" | "phone" | "seats" | "plan"> => [
    { key: "name", header: "Name", width: 200, pin: pin ? "start" : undefined },
    {
      header: "Contact",
      columns: [
        { key: "email", header: "Email", width: 240 },
        { key: "phone", header: "Phone", width: 180 },
      ],
    },
    { key: "seats", header: "Seats", align: "end", width: 120 },
    { key: "plan", header: "Plan", width: 140, pin: pin ? "end" : undefined },
  ];

  // Every cell without a band above it has to occupy BOTH header rows from the first one. When the
  // injected selection gutter did not, the leaf row started one cell early: every leaf header slid
  // left by one, the selection column was labelled "Email", and the last band's slot came out empty.
  it("spans the gutter and every unbanded column across both rows, so the leaves line up", () => {
    const { container } = render(<Demo options={{ rows: USAGE, columns: banded(false), getRowId: (r) => r.id, selection: "multiple" }} />);
    const [band, leaves] = headerRows(container);

    expect(band!.map((c) => c.textContent)).toEqual(["" /* the select-all gutter */, "Name", "Contact", "Seats", "Plan"]);
    expect(band!.filter((c) => c.textContent !== "Contact").every((c) => c.rowSpan === 2)).toBe(true);

    // The leaf row holds the band's leaves and NOTHING else — no gutter, no shifted column.
    expect(leaves!.map((c) => c.textContent)).toEqual(["Email", "Phone"]);
  });

  // ONE hairline per header. Two failure modes, opposite directions:
  //  · a row-level `[&>th]` divider cannot reach a cell that lives in the row ABOVE it, so the
  //    rowSpan-2 cells drew nothing and the bottom rule came out with gaps in it;
  //  · a band cell is one row tall, so the same rule on IT lands mid-header — and because adjacent
  //    bands sit edge to edge, two of them merge into one line belonging to neither, stair-stepping
  //    down to the real bottom edge at the first unbanded column.
  it("rules only the header cells that reach its bottom edge — never a band", () => {
    const { container } = render(<Demo options={{ rows: USAGE, columns: banded(false), getRowId: (r) => r.id, selection: "multiple" }} />);
    const [band, leaves] = headerRows(container);

    for (const cell of band!) {
      const reachesBottom = cell.rowSpan === 2;
      expect(cell.className.includes("after:bg-border-secondary")).toBe(reachesBottom);
    }
    // The leaf row draws its own via the row-level divider, so every column ends on one rule.
    expect(leaves![0]!.parentElement!.className).toContain("[&>th]:after:bg-border-secondary");
  });

  it("freezes the selection gutter with the pinned run — and only then", () => {
    const { container, rerender } = render(<Demo options={{ rows: USAGE, columns: banded(true), getRowId: (r) => r.id, selection: "multiple" }} />);
    // Offsets are measured FROM the gutter's width, so a scrolling gutter would slide out from
    // under the column that is offset by it.
    const gutter = () => container.querySelector(":scope thead th")!;
    expect(gutter().className).toContain("sticky");
    expect(container.querySelector(":scope tbody td")!.className).toContain("sticky");

    rerender(<Demo options={{ rows: USAGE, columns: banded(false), getRowId: (r) => r.id, selection: "multiple" }} />);
    expect(gutter().className).not.toContain("sticky");
  });

  it("takes the row's own fill on a pinned cell, so selection stays visible under it", () => {
    const { container } = render(<Demo options={{ rows: USAGE, columns: banded(true), getRowId: (r) => r.id, selection: "multiple" }} />);
    // `bg-inherit`, never a literal fill: a hard `bg-primary` here painted over hover, stripe and the
    // selected wash for exactly the frozen columns.
    for (const cell of container.querySelectorAll(":scope tbody td.sticky")) expect(cell.className).toContain("bg-inherit");
    expect(container.querySelector(":scope tbody tr")!.className).toContain("bg-primary");
  });
});

describe("Table — the card edge survives the fills that reach it", () => {
  // The surface's `ring-inset` is a box-shadow on the CARD's own background layer, so any child
  // that paints a background out to the border box covers it — the `<thead>` fill and the row-hover
  // fill both do, and they were erasing the left and right hairline for exactly their own height.
  // jsdom cannot compare paint order, so this asserts the mechanism that fixes it: the edge is
  // redrawn as a pseudo-element ABOVE the sticky header's `z-3`, isolated to the card.
  it("redraws its hairline over the content, not under it", () => {
    const { container } = render(<Demo options={base} stickyHeader />);
    const shell = container.querySelector("div");
    expect(shell).not.toBeNull();
    const cls = shell!.className;

    expect(cls).toContain("after:ring-1"); // the edge exists as an overlay at all
    expect(cls).toContain("after:ring-secondary");
    expect(cls).toContain("after:inset-0");
    expect(cls).toContain("after:z-4"); // above the sticky header below
    expect(cls).toContain("after:pointer-events-none"); // an edge must never eat a click
    expect(cls).toContain("isolate"); // that z-4 stays inside this card

    // …and the thing it has to out-paint really does sit at z-3.
    expect(container.querySelector("thead")!.className).toContain("z-3");
  });
});
