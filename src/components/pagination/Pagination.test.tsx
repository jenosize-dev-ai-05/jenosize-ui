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
    render(<Pagination {...base} onPageChange={onPageChange} />);
    const field = screen.getByRole("textbox", { name: /go to page/i });
    await user.clear(field);
    await user.type(field, "999{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(12);
  });

  it("silently reverts junk rather than reporting an out-of-range page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination {...base} onPageChange={onPageChange} />);
    const field = screen.getByRole("textbox", { name: /go to page/i });
    await user.clear(field);
    await user.type(field, "abc{Enter}");
    expect(onPageChange).not.toHaveBeenCalled();
    expect(field).toHaveValue("3");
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
    expect(container.innerHTML).not.toMatch(/-(gray|brand|success|warning|error)-\d{2,3}\b/);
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
    // `variant="minimal"` renders exactly ONE copy of the field. The `numbered` variant keeps two
    // in the DOM — one per container-query tier, mutually exclusive by `display:none` — and jsdom
    // has no layout to hide either.
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} goto variant="minimal" />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.tab();
    expect(onPageChange).not.toHaveBeenCalled();
    expect(field.value).toBe("7");
  });

  it("reverts on a fractional page rather than calling back with 3.5", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} goto variant="minimal" />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.type(field, "3.5{Enter}");
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("still commits a real page number", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={7} pageCount={12} onPageChange={onPageChange} goto variant="minimal" />);
    const field = screen.getByLabelText("Go to page") as HTMLInputElement;

    await user.clear(field);
    await user.type(field, "3{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
