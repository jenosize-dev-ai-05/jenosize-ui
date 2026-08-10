import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Pagination, pageWindow } from "./Pagination";

describe("pageWindow", () => {
  it("shows every page while they fit", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("collapses the tail near the start", () => {
    expect(pageWindow(1, 24)).toEqual([1, 2, 3, 4, 5, "…", 24]);
    expect(pageWindow(3, 24)).toEqual([1, 2, 3, 4, 5, "…", 24]);
  });

  it("collapses the head near the end", () => {
    expect(pageWindow(24, 24)).toEqual([1, "…", 20, 21, 22, 23, 24]);
    expect(pageWindow(22, 24)).toEqual([1, "…", 20, 21, 22, 23, 24]);
  });

  it("collapses both sides in the middle", () => {
    expect(pageWindow(12, 24)).toEqual([1, "…", 11, 12, 13, "…", 24]);
  });

  it("keeps a CONSTANT width so the arrows never move", () => {
    // This is the whole reason the ellipsis occupies a full page-button square.
    const widths = new Set([1, 3, 8, 12, 18, 22, 24].map((p) => pageWindow(p, 24).length));
    expect(widths.size).toBe(1);
  });

  it("clamps a nonsense page instead of producing a broken window", () => {
    expect(pageWindow(0, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(99, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(1, 0)).toEqual([1]);
  });
});

/** The go-to field's `FieldFrame` root — the element `Input`'s layout `className` lands on. */
function gotoFieldFrame() {
  return screen.getByRole("textbox", { name: /go to page/i }).closest("div.flex.flex-col");
}

/** An element's classes as TOKENS — "gap-1.5" contains "gap-1", so a substring assert lies both ways. */
function classTokens(el: Element | null | undefined) {
  return (el?.className ?? "").split(/\s+/);
}

/** The metadata row's separators — the `aria-hidden` hairlines interleaved between its members.
 *  Selected by ROLE, not by tag: these are `<Separator decorative />`, whose element is the
 *  component's to choose. */
function metadataRules(container: HTMLElement) {
  return [...container.querySelectorAll(":scope nav > div > [role='separator'][aria-hidden]")];
}

describe("Pagination", () => {
  const base = { page: 3, pageCount: 12, onPageChange: () => {} };

  it("marks the current page with aria-current", () => {
    render(<Pagination {...base} />);
    expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page 4" })).not.toHaveAttribute("aria-current");
  });

  it("disables — rather than hides — the ends, so the strip does not reflow", () => {
    render(<Pagination page={1} pageCount={12} onPageChange={() => {}} />);
    expect(screen.getByRole("button", { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /first page/i })).toBeInTheDocument();
  });

  it("emits the next page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination {...base} onPageChange={onPageChange} />);
    await user.click(screen.getByRole("button", { name: /next page/i }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("clamps a go-to-page value above the last page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination {...base} goto variant="compact" onPageChange={onPageChange} />);
    const field = screen.getByRole("textbox", { name: /go to page/i });
    await user.clear(field);
    await user.type(field, "999{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(12);
  });

  it("silently reverts junk rather than reporting an out-of-range page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination {...base} goto variant="compact" onPageChange={onPageChange} />);
    const field = screen.getByRole("textbox", { name: /go to page/i });
    await user.clear(field);
    await user.type(field, "abc{Enter}");
    expect(onPageChange).not.toHaveBeenCalled();
    expect(field).toHaveValue("3");
  });

  it("renders the go-to field only when asked — `goto` is independent of `variant`", () => {
    // The field used to be `numbered`'s unnamed narrow-tier fallback: there was no prop that
    // could produce it, and no prop that could suppress it.
    const { rerender } = render(<Pagination {...base} />);
    expect(screen.queryByRole("textbox", { name: /go to page/i })).toBeNull();
    expect(screen.getByText(/of 12/)).toBeInTheDocument();

    // `numbered` keeps its strip AND gains the field. TWO copies are in the DOM by design — the
    // wide tier puts it in the metadata group (its strip already ends in the last page, so a
    // "Page [3] of 12" beside it would print 12 twice) and the narrow tier keeps it in the
    // readout. Exactly one is ever `display: none`, so a browser shows and focuses one; jsdom
    // loads no stylesheet, which is why the count here is 2 rather than 1.
    rerender(<Pagination {...base} goto />);
    expect(screen.getAllByRole("textbox", { name: /go to page/i })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Page 4" })).toBeInTheDocument();

    // Every other variant has no strip to move around, so it renders exactly one.
    rerender(<Pagination {...base} goto variant="compact" />);
    expect(screen.getAllByRole("textbox", { name: /go to page/i })).toHaveLength(1);

    // `minimal` renders the field alone — no "Page"/"of N" words, so it stays wordless.
    rerender(<Pagination {...base} goto variant="minimal" />);
    expect(screen.getAllByRole("textbox", { name: /go to page/i })).toHaveLength(1);
    expect(screen.queryByText(/of 12/)).toBeNull();
  });

  it("marks the current page with the brand mark, not the idle hover fill", () => {
    render(<Pagination {...base} />);
    const currentPage = screen.getByRole("button", { name: "Page 3" });
    expect(currentPage.className).toContain("bg-brand-primary");
    expect(currentPage.className).toContain("text-brand-secondary");
    // A shared hover would repaint the current page gray — the mark has to survive the pointer.
    // Both spellings the idle row has ever used, so neither can leak in here.
    const classes = currentPage.className.split(/\s+/);
    expect(classes).not.toContain("hover:bg-tertiary");
    expect(classes).not.toContain("hover:bg-ghost-hover");
  });

  it("never lets an idle hover reach the current page's RESTING fill", () => {
    // The other direction of the test above, and the one that was missing: `brand`'s idle hover used
    // to be `hover:bg-brand-primary`, byte-identical to ACTIVE's rest, so pointing at any page
    // painted "you are here" — two identical purple chips, one of them a lie. The fill is the mark
    // and it belongs to `aria-current` alone.
    for (const color of ["brand", "neutral"] as const) {
      const { unmount } = render(<Pagination {...base} color={color} />);
      const activeFill = color === "brand" ? "bg-brand-primary" : "bg-tertiary";
      expect(screen.getByRole("button", { name: "Page 3" }).className.split(/\s+/)).toContain(activeFill);
      for (const name of ["Page 4", "Previous page", "Next page"]) {
        expect(screen.getByRole("button", { name }).className.split(/\s+/)).not.toContain(`hover:${activeFill}`);
      }
      unmount();
    }
  });

  it("tints the ARROWS from the same table as the numbers — `color` cannot reach half the strip", () => {
    // The arrows were `<ButtonUtility variant="tertiary">`, whose colour lives in its own variant
    // map: a `color` prop here could only ever have tinted the numbers.
    const { rerender } = render(<Pagination {...base} />);
    for (const name of ["Previous page", "Next page", "First page", "Page 4"]) {
      // `brand` carries its colour on the TEXT, because the soft FILL is the current-page mark and a
      // hover must not impersonate it. The wash below is shared; this tint is what `color` moves.
      expect(screen.getByRole("button", { name }).className).toContain("hover:text-brand-secondary");
    }

    rerender(<Pagination {...base} color="neutral" />);
    for (const name of ["Previous page", "Next page", "First page", "Page 4"]) {
      // The neutral idle wash is the TRANSLUCENT ghost role, so it steps off whatever the pager sits
      // on (a page, a table's card footer, a `bg-subtle` toolbar) — a named stop is one of those.
      expect(screen.getByRole("button", { name }).className).toContain("hover:bg-ghost-hover");
    }
    // ACTIVE stays an opaque state fill — "you are here" is not a wash over a host.
    expect(screen.getByRole("button", { name: "Page 3" }).className).toContain("bg-tertiary");
  });

  it("boxes the arrows without letting the box's fill outrank the tone's hover", () => {
    // The four arrows are controls you press; the numbers are a value you pick. The box is what says
    // so — and it is REST STATE ONLY. Every other spelling of this recipe in the library carries
    // `hover:bg-secondary`, which tailwind-merge would collapse the tone's wash into, so `color`
    // would silently stop reaching the arrows. Token matching, not `toContain`: "ring-secondary" is a
    // substring of "ring-primary", so a substring assert passes on the wrong value.
    render(<Pagination {...base} />);
    for (const name of ["First page", "Previous page", "Next page", "Last page"]) {
      const classes = screen.getByRole("button", { name }).className.split(/\s+/);
      expect(classes).toContain("ring-1");
      expect(classes).toContain("ring-inset");
      expect(classes).toContain("ring-primary");
      expect(classes).toContain("shadow-skeuomorphic");
      expect(classes).toContain("bg-primary");
      // The tone still owns the hover — the wash replaces the box's opaque fill under the pointer.
      expect(classes).toContain("hover:bg-ghost-hover");
      expect(classes).toContain("hover:text-brand-secondary");
      expect(classes).not.toContain("hover:bg-secondary");
      // A ring, never a border: a border adds 2px and the strip's whole promise is that every
      // square measures the same, so the arrows do not move as you page.
      expect(classes.filter((c) => /^border(-|$)/.test(c))).toEqual([]);
    }

    // …and the numbers stay bare, which is the contrast the box exists to draw.
    const number = screen.getByRole("button", { name: "Page 4" }).className.split(/\s+/);
    expect(number).not.toContain("ring-primary");
    expect(number).not.toContain("shadow-skeuomorphic");
  });

  it("spaces the controls by how DIFFERENT two neighbours are — 2 / 4 / 6px, never one flat gap", () => {
    // `classTokens`, not `toContain`: "gap-1.5" CONTAINS "gap-1", so a substring assert would pass on
    // the wrong value in both directions.
    render(<Pagination {...base} />);

    // 6px at the category boundary: boxed arrows ↔ bare numbers.
    const controls = screen.getByRole("button", { name: "Previous page" }).closest("nav")?.lastElementChild;
    expect(classTokens(controls)).toContain("gap-1.5");

    // 4px between two boxed peers — one cluster each side, and a focus outline (+2…+4px outside the
    // square) then clears its neighbour's box instead of overlapping it.
    const leading = screen.getByRole("button", { name: "Previous page" }).parentElement;
    const trailing = screen.getByRole("button", { name: "Next page" }).parentElement;
    expect(classTokens(leading)).toContain("gap-1");
    expect(classTokens(trailing)).toContain("gap-1");
    expect(leading).toContainElement(screen.getByRole("button", { name: "First page" }));
    expect(trailing).toContainElement(screen.getByRole("button", { name: "Last page" }));

    // 2px inside the strip: a `size-9` box around a ~9px glyph is already ~27px of air.
    expect(classTokens(screen.getByRole("button", { name: "Page 4" }).parentElement)).toContain("gap-0.5");
  });

  it("leads the metadata row with `Page [n] of N`, before rows-per-page", () => {
    // The reference order. It used to trail the row as a separate "Go to page" label beside a bare
    // field — two wordings for one control, and the count stated nowhere on the left.
    const { container } = render(<Pagination {...base} goto pageSize={10} onPageSizeChange={() => {}} totalItems={101} />);
    const row = container.querySelector(":scope nav > div");
    // The rules are the `aria-hidden` children; everything else is a member.
    const members = [...(row?.children ?? [])].filter((el) => !el.hasAttribute("aria-hidden"));
    expect(members).toHaveLength(3);
    // The field leads, spelled inline — no separate "Go to page" label any more.
    expect(members[0]?.textContent).toBe("Pageof 12");
    expect(members[0]?.querySelector("input")).not.toBeNull();
    expect(screen.queryByText("Go to page")).toBeNull();
    expect(members[1]?.textContent).toContain("Rows per page");
    expect(members[2]?.textContent).toBe("101 results");
  });

  it("draws a separator only BETWEEN two metadata members, at the later of their two tiers", () => {
    // Eight present/absent combinations, three of which the playground renders side by side. A rule
    // with nothing on one side of it is the failure this guards.

    // Nothing, then one member — no rule either way.
    const { container, rerender } = render(<Pagination {...base} />);
    expect(metadataRules(container)).toHaveLength(0);
    rerender(<Pagination {...base} totalItems={101} />);
    expect(metadataRules(container)).toHaveLength(0);

    // Two members ⇒ one rule, revealed with the LATER of the pair (rows-per-page @30, total @42).
    rerender(<Pagination {...base} pageSize={10} onPageSizeChange={() => {}} totalItems={101} />);
    expect(metadataRules(container)).toHaveLength(1);
    expect(metadataRules(container)[0]?.className.split(/\s+/)).toContain("@[42rem]:flex");

    // Three ⇒ two rules. The page field is @46, so the rule after it waits for @46 too.
    rerender(<Pagination {...base} goto pageSize={10} onPageSizeChange={() => {}} totalItems={101} />);
    const three = metadataRules(container);
    expect(three).toHaveLength(2);
    expect(three[0]?.className.split(/\s+/)).toContain("@[46rem]:flex");
    expect(three[1]?.className.split(/\s+/)).toContain("@[42rem]:flex");

    // The page field with a total but no select: the rule between them is the field's own @46.
    rerender(<Pagination {...base} goto totalItems={101} />);
    expect(metadataRules(container)).toHaveLength(1);
    expect(metadataRules(container)[0]?.className.split(/\s+/)).toContain("@[46rem]:flex");
  });

  it("sizes the go-to field to the digits of the LAST page, not a flat width", () => {
    // A flat width is either too wide for `pageCount={12}` or too narrow for `pageCount={4832}`.
    const { rerender } = render(<Pagination page={3} pageCount={12} onPageChange={() => {}} goto variant="compact" />);
    expect(gotoFieldFrame()?.className).toContain("w-12");

    rerender(<Pagination page={3} pageCount={4832} onPageChange={() => {}} goto variant="compact" />);
    expect(gotoFieldFrame()?.className).toContain("w-16");
  });

  it("renders a real NativeSelect for rows per page — never a bare <select>", () => {
    // A hand-rolled <select> kept the platform `appearance`, so it drew the OS arrow inside our
    // ring: the one select in the library not wearing `ChevronDownIcon`.
    const { container } = render(<Pagination {...base} pageSize={10} onPageSizeChange={() => {}} />);
    const select = container.querySelector("select");
    expect(select).not.toBeNull();
    expect(select?.className).toContain("appearance-none");
    expect(select?.closest("label")).toBeNull();
  });

  it("renders no number strip in the compact and minimal variants", () => {
    const { rerender } = render(<Pagination {...base} variant="compact" />);
    expect(screen.queryByRole("button", { name: "Page 4" })).toBeNull();
    expect(screen.getByText(/of 12/)).toBeInTheDocument();

    rerender(<Pagination {...base} variant="minimal" />);
    expect(screen.queryByText(/of 12/)).toBeNull();
    expect(screen.getByRole("button", { name: /next page/i })).toBeInTheDocument();
  });

  it("uses semantic tokens only", () => {
    const { container } = render(<Pagination {...base} />);
    expect(container.innerHTML).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(<Pagination {...base} pageSize={10} onPageSizeChange={() => {}} totalItems={120} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Pagination — the go-to field treats an empty draft as junk", () => {
  it("reverts instead of jumping to page 1 when cleared", async () => {
    // `Number("")` is `0`, which is finite — so clearing the box committed page 0, clamped to 1,
    // and fired `onPageChange(1)`. Clearing it to retype a number is the normal way to use the
    // field, so tabbing away sent you to the first page.
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    // `goto` is what renders the field — these three used to pass `variant="numbered"` alone, from
    // before the prop existed, and had been failing since. `compact` rather than `numbered` because
    // `numbered` renders two copies of the field and `getByLabelText` would match both (jsdom loads
    // no stylesheet, so the `display: none` that hides one in a browser does not apply here).
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} variant="compact" goto />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.tab();
    expect(onPageChange).not.toHaveBeenCalled();
    expect(field.value).toBe("7");
  });

  it("reverts on a fractional page rather than calling back with 3.5", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} variant="compact" goto />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.type(field, "3.5{Enter}");
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("still commits a real page number", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} variant="compact" goto />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.type(field, "3{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
