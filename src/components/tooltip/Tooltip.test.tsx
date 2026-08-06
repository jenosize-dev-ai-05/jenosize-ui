import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";

import { Tooltip } from "./Tooltip";

const RAW_RAMP = /(?:^|\s)(?:bg|text|border|ring|fill|stroke)-(?:gray|brand|success|warning|error)-\d+(?:\s|$)/;

function renderTooltip(ui?: {
  description?: string;
  size?: "md" | "lg";
  showArrow?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  disabled?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, event: Event) => void;
  className?: string;
}) {
  const { description, size, showArrow, side, align, disabled, defaultOpen = true, open, onOpenChange, className } = ui ?? {};
  return render(
    <Tooltip
      content="Tooltip title"
      description={description}
      size={size}
      side={side}
      align={align}
      showArrow={showArrow}
      defaultOpen={defaultOpen}
      open={open}
      disabled={disabled}
      onOpenChange={onOpenChange}
      className={className}
    >
      <Button variant="secondary">Trigger</Button>
    </Tooltip>
  );
}

/** The styled Base UI Popup — parent of the title span. */
function getPopup(): HTMLElement {
  return screen.getByText("Tooltip title").parentElement as HTMLElement;
}

/**
 * Exact class TOKENS, never a substring. `toContain` on the raw className string cannot
 * assert padding here: "py-2.5" contains "py-2", so a substring check both passes for the
 * wrong size and fails a correct one. Split on whitespace and compare whole tokens.
 */
function classes(el: HTMLElement): string[] {
  return el.className.split(/\s+/).filter(Boolean);
}

/** Native hover (floating-ui's hover hook listens for mouseenter/mousemove). */
function hover(el: HTMLElement) {
  act(() => {
    fireEvent.pointerEnter(el, { pointerType: "mouse" });
    fireEvent.mouseEnter(el);
    fireEvent.mouseMove(el);
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Tooltip", () => {
  it("popup carries the fixed dark-surface recipe (size-independent parts)", () => {
    renderTooltip();
    const popup = getPopup();
    for (const cls of ["bg-primary-solid", "rounded-lg", "shadow-lg", "max-w-xs", "gap-1", "flex-col", "items-start"]) {
      expect(classes(popup)).toContain(cls);
    }
    expect(popup.className).not.toContain("border");
  });

  /**
   * The whole size ladder, asserted as a table. `md` is the default and the ONLY thing that
   * changes between the two steps is padding — radius and text stay put, which is what makes
   * this a geometry ladder rather than a second visual variant.
   */
  const SIZE_CASES = [
    { size: undefined, label: "default (md)", base: "px-2.5 py-1.5", withDescription: "px-2.5 py-2.5" },
    { size: "md" as const, label: "md", base: "px-2.5 py-1.5", withDescription: "px-2.5 py-2.5" },
    { size: "lg" as const, label: "lg", base: "px-3 py-2", withDescription: "px-3 py-3" },
  ];

  for (const { size, label, base, withDescription } of SIZE_CASES) {
    it(`size ${label}: title-only → ${base}, +description → ${withDescription}`, () => {
      const { unmount } = renderTooltip({ size });
      const titleOnly = classes(getPopup());
      for (const cls of base.split(" ")) expect(titleOnly).toContain(cls);
      // The two-line padding must NOT be present on a one-line tooltip, and vice versa.
      for (const cls of withDescription.split(" ")) {
        if (!base.split(" ").includes(cls)) expect(titleOnly).not.toContain(cls);
      }
      expect(titleOnly).toContain("rounded-lg");
      unmount();

      renderTooltip({ size, description: "Supporting line" });
      const twoLine = classes(getPopup());
      for (const cls of withDescription.split(" ")) expect(twoLine).toContain(cls);
      for (const cls of base.split(" ")) {
        if (!withDescription.split(" ").includes(cls)) expect(twoLine).not.toContain(cls);
      }
      expect(twoLine).toContain("rounded-lg");
    });
  }

  it("lg preserves the geometry the component shipped with before the ladder existed", () => {
    renderTooltip({ size: "lg" });
    expect(classes(getPopup())).toEqual(expect.arrayContaining(["px-3", "py-2", "rounded-lg", "max-w-xs", "gap-1"]));
  });

  it("title span: text-xs font-semibold text-fg-white", () => {
    renderTooltip();
    const title = screen.getByText("Tooltip title");
    for (const cls of ["text-xs", "font-semibold", "text-fg-white"]) {
      expect(title.className).toContain(cls);
    }
  });

  it("description renders the muted supporting line", () => {
    renderTooltip({ description: "Supporting line" });
    const description = screen.getByText("Supporting line");
    for (const cls of ["text-xs", "font-medium", "text-tooltip-supporting-text"]) {
      expect(description.className).toContain(cls);
    }
  });

  it("arrow is absent by default (UUI's canonical tooltip is arrowless)", () => {
    renderTooltip();
    expect(document.querySelector('svg[viewBox="0 0 100 100"]')).toBeNull();
  });

  it("showArrow renders the 10×10 UUI arrow, aria-hidden, filled with the inverse token", () => {
    renderTooltip({ showArrow: true });
    const svg = document.querySelector('svg[viewBox="0 0 100 100"]') as SVGSVGElement;
    expect(svg).not.toBeNull();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("class")).toContain("size-2.5");
    expect(svg.querySelector("path")?.getAttribute("fill")).toBe("var(--color-bg-primary-solid)");
  });

  it("arrow sits 9px (not 10px) off the popup edge so its base overlaps by 1px — no hairline seam", () => {
    // Deliberate 1px overlap from 943392f: the 10px arrow box is offset 9px, so its base tucks
    // inside the same-colored popup and the two fills always share a pixel. The visual harness
    // cannot see this (sub-tolerance), so the offsets are asserted here — a change is intentional.
    renderTooltip({ showArrow: true });
    const arrow = (document.querySelector('svg[viewBox="0 0 100 100"]') as SVGSVGElement).parentElement as HTMLElement;
    for (const cls of ["data-[side=top]:bottom-[-9px]", "data-[side=bottom]:top-[-9px]", "data-[side=left]:right-[-9px]", "data-[side=right]:left-[-9px]"]) {
      expect(arrow.className).toContain(cls);
    }
  });

  it("className merges as layout-only (max-w override wins via cn)", () => {
    renderTooltip({ className: "max-w-sm" });
    const popup = getPopup();
    expect(popup.className).toContain("max-w-sm");
    expect(popup.className).not.toContain("max-w-xs");
  });

  it("side + align flow to the positioner (data-side / data-align)", async () => {
    renderTooltip({ side: "bottom", align: "end" });
    await waitFor(() => {
      const popup = getPopup();
      const positioner = popup.parentElement as HTMLElement;
      expect(positioner.dataset["side"] ?? popup.dataset["side"]).toBe("bottom");
      expect(positioner.dataset["align"] ?? popup.dataset["align"]).toBe("end");
    });
  });

  it("disabled Root never opens — not even on keyboard focus", async () => {
    const user = userEvent.setup();
    renderTooltip({ disabled: true, defaultOpen: false });
    await user.tab();
    expect(screen.getByRole("button", { name: "Trigger" })).toHaveFocus();
    expect(screen.queryByText("Tooltip title")).not.toBeInTheDocument();
  });

  it("controlled: open renders the popup, open=false removes it", async () => {
    const { rerender } = renderTooltip({ open: true, defaultOpen: undefined });
    expect(screen.getByText("Tooltip title")).toBeInTheDocument();
    rerender(
      <Tooltip open={false} content="Tooltip title">
        <Button variant="secondary">Trigger</Button>
      </Tooltip>
    );
    await waitFor(() => expect(screen.queryByText("Tooltip title")).not.toBeInTheDocument());
  });

  it("onOpenChange fires with true on keyboard focus", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    renderTooltip({ defaultOpen: false, onOpenChange });
    await user.tab();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
  });

  it("standalone hover waits UUI's 300ms default delay (not Base UI's 600ms)", () => {
    vi.useFakeTimers();
    renderTooltip({ defaultOpen: false });
    hover(screen.getByRole("button", { name: "Trigger" }));
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(screen.queryByText("Tooltip title")).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(screen.getByText("Tooltip title")).toBeInTheDocument();
  });

  it("the 300ms trigger default yields to a Tooltip.Provider grouped delay", () => {
    vi.useFakeTimers();
    render(
      <Tooltip.Provider delay={50}>
        <Tooltip content="Grouped tooltip">
          <Button variant="secondary">Trigger</Button>
        </Tooltip>
      </Tooltip.Provider>
    );
    hover(screen.getByRole("button", { name: "Trigger" }));
    act(() => {
      vi.advanceTimersByTime(49);
    });
    expect(screen.queryByText("Grouped tooltip")).not.toBeInTheDocument();
    act(() => {
      // Opens at the Provider's 50ms — well before the 300ms standalone default.
      vi.advanceTimersByTime(10);
    });
    expect(screen.getByText("Grouped tooltip")).toBeInTheDocument();
  });

  it("an explicit per-trigger delay still wins inside a Provider", () => {
    vi.useFakeTimers();
    render(
      <Tooltip.Provider delay={1000}>
        <Tooltip delay={500} content="Slow tooltip">
          <Button variant="secondary">Trigger</Button>
        </Tooltip>
      </Tooltip.Provider>
    );
    hover(screen.getByRole("button", { name: "Trigger" }));
    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(screen.queryByText("Slow tooltip")).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(screen.getByText("Slow tooltip")).toBeInTheDocument();
  });

  it("uses only semantic tokens — no raw ramp classes on popup, title, or description", () => {
    renderTooltip({ description: "Supporting line", showArrow: true });
    const popup = getPopup();
    const nodes = [popup, ...popup.querySelectorAll<HTMLElement>("*")];
    for (const node of nodes) {
      expect(node.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = renderTooltip({ description: "Supporting line" });
    // The popup portals to <body>; landmark containment is an app-level concern,
    // so axe's page-level "region" rule is a test artifact here (same as DropdownMenu).
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});

describe("Tooltip — composition and ARIA", () => {
  it("forwards props it does not own onto the trigger", async () => {
    // `<Tooltip>` used to destructure its 15 named props with no rest, silently dropping
    // everything else. So a parent that renders its trigger THROUGH a tooltip —
    // `<DropdownMenu trigger={<Tooltip …><button/></Tooltip>} />`, the composition sidebar.md
    // documents — lost `aria-haspopup`, `id`, `type`, the ref and every handler, and the menu
    // never opened at all.
    const onClick = vi.fn();
    render(
      // @ts-expect-error — these arrive at runtime from a composing parent, not from TSX.
      <Tooltip content="Filter" aria-haspopup="menu" id="composed-trigger" onClick={onClick}>
        <button type="button">Open</button>
      </Tooltip>
    );

    const trigger = screen.getByRole("button", { name: "Open" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("id", "composed-trigger");

    await userEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("describes its trigger, so a screen reader announces the content", async () => {
    // Base UI 1.6 ships neither `role="tooltip"` nor `aria-describedby` — verified by grepping
    // the primitive — while tooltip.md advertised both as free. Focusing the trigger announced
    // nothing: the content existed only for sighted pointer users.
    const user = userEvent.setup();
    render(
      <Tooltip content="Copy to clipboard">
        <button type="button">Copy</button>
      </Tooltip>
    );

    const trigger = screen.getByRole("button", { name: "Copy" });
    await user.hover(trigger);

    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("Copy to clipboard");
    expect(trigger).toHaveAttribute("aria-describedby", tip.id);
    expect(trigger).toHaveAccessibleDescription("Copy to clipboard");
  });
});
