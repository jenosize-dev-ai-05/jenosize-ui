import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";

import { Popover } from "./Popover";

import type { PopoverSize } from "./shared";
import type { PanelDividers } from "../../lib/panel";

/* The header ROW — `PanelChrome` nests the title in a text COLUMN so `leading`/`trailing` have a
 * row to sit in, so the row that carries the divider and the close gutter is two levels up from
 * the title text. Same helper as `Dialog.test.tsx`. See `src/lib/panel.tsx`. */
const headerRow = (titleText: string) => screen.getByText(titleText).parentElement!.parentElement as HTMLElement;

/** Base UI renders the popup with `role="dialog"` in both modal and non-modal mode. */
const popup = (name?: string) => (name === undefined ? screen.getByRole("dialog") : screen.getByRole("dialog", { name }));

function renderPopover(ui?: {
  size?: PopoverSize;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  showClose?: boolean;
  dividers?: PanelDividers;
  dismissible?: boolean;
  modal?: boolean;
  description?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { size, side, align, showClose, dividers, dismissible, modal, description = true, onOpenChange } = ui ?? {};
  return render(
    <Popover
      defaultOpen
      size={size}
      side={side}
      align={align}
      showClose={showClose}
      dividers={dividers}
      dismissible={dismissible}
      modal={modal}
      onOpenChange={onOpenChange}
      title="Filter results"
      description={description ? "Narrow the list down." : undefined}
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button>Apply</Button>
        </>
      )}
    >
      <p>Body content</p>
    </Popover>
  );
}

// Hoisted (eslint unicorn/consistent-function-scoping): closes over nothing local.
const persistedPopover = (open: boolean, keepMounted: boolean) => (
  <Popover open={open} keepMounted={keepMounted} title="Persisted" footer={(close) => <Button onClick={close}>Done</Button>}>
    <p>persisted-body</p>
  </Popover>
);

describe("Popover", () => {
  it("renders nothing until opened; the trigger opens it and returns focus on close", async () => {
    const user = userEvent.setup();
    render(
      <Popover trigger={<Button variant="secondary">Open</Button>} title="Triggered" footer={(close) => <Button onClick={close}>Got it</Button>}>
        <p>Body content</p>
      </Popover>
    );
    const trigger = screen.getByRole("button", { name: "Open" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(trigger);
    expect(await screen.findByRole("dialog", { name: "Triggered" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // Focus-return is the whole reason `trigger` exists rather than a controlled `open`.
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("controlled: onOpenChange fires on outside-press and on Esc", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <>
        <button type="button">outside</button>
        <Popover open onOpenChange={onOpenChange} title="Controlled">
          <p>Body content</p>
        </Popover>
      </>
    );
    expect(popup("Controlled")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "outside" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("dismissible={false} survives Esc and outside-press but still closes via showClose and the footer close()", async () => {
    const user = userEvent.setup();
    // The veto is an ALLOWLIST of explicit close reasons (`overlay/close-reasons.ts`) — the whole
    // point is that a gesture is vetoed while a real close-press is not.
    render(
      <>
        <button type="button">outside</button>
        <Popover defaultOpen dismissible={false} showClose title="Sticky" footer={(close) => <Button onClick={close}>Apply</Button>}>
          <p>Body content</p>
        </Popover>
      </>
    );
    await user.keyboard("{Escape}");
    expect(popup("Sticky")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "outside" }));
    expect(popup("Sticky")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("dismissible={false}: the footer close() closes too", async () => {
    const user = userEvent.setup();
    render(
      <Popover defaultOpen dismissible={false} title="Sticky" footer={(close) => <Button onClick={close}>Apply</Button>}>
        <p>Body content</p>
      </Popover>
    );
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("title wires aria-labelledby + aria-describedby; aria-label alone names it when there is no title", () => {
    const { unmount } = renderPopover();
    const el = popup("Filter results");
    expect(el).toHaveAttribute("aria-labelledby");
    expect(el).toHaveAttribute("aria-describedby");
    expect(el).toHaveAccessibleDescription("Narrow the list down.");
    unmount();

    render(
      <Popover defaultOpen aria-label="Untitled popover">
        <p>Body content</p>
      </Popover>
    );
    expect(popup("Untitled popover")).toBeInTheDocument();
  });

  it("footer as a render-fn receives a working close()", async () => {
    const user = userEvent.setup();
    renderPopover();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  /* Asserted STRUCTURALLY, not by driving Tab: jsdom does not run Base UI's focus-guard
   * handlers, so a `user.tab()` there measures jsdom's DOM-order emulation rather than the
   * component (the same reason `Tabs`' roving focus is verified in a real browser). What the
   * two modes actually differ by, read off the rendered tree:
   *
   *   non-modal — the background container is `data-base-ui-inert` but NOT `aria-hidden`, and
   *               `data-type="outside"` guards wrap it, which is the mechanism that lets Tab
   *               leave the popup and walk the page.
   *   modal     — the background container IS `aria-hidden`, and a fixed inset-0 layer inside
   *               the portal blocks pointer interaction with it. Both absent when non-modal.
   *
   * Neither mode draws a SCRIM: `modal` here is a trap plus a pointer block, not Dialog's
   * page-blanking overlay. */
  it("modal={false} (the default): background stays reachable — no aria-hidden, no blocking layer, no scrim", () => {
    render(
      <>
        <Popover defaultOpen title="Non-modal">
          <button type="button">inside</button>
        </Popover>
        <button type="button">after</button>
      </>
    );
    const background = screen.getByRole("button", { name: "after" }).closest("[data-base-ui-inert]") as HTMLElement;
    expect(background).not.toHaveAttribute("aria-hidden");
    expect(document.querySelectorAll('[data-base-ui-focus-guard][data-type="outside"]').length).toBeGreaterThan(0);
    expect(document.querySelector(".bg-overlay")).toBeNull();
  });

  it("modal: background goes aria-hidden behind a pointer-blocking layer — still with no scrim", () => {
    render(
      <>
        {/* Base UI enables the focus trap only when a `Close` part renders inside the popup,
            which `showClose` does — so a modal popover owes its visible exit. */}
        <Popover defaultOpen modal showClose title="Modal">
          <button type="button">inside</button>
        </Popover>
        <button type="button">after</button>
      </>
    );
    // `getByRole` cannot even see the background button now — being hidden from the
    // accessibility tree IS the assertion, so reach for it through the DOM instead.
    const background = screen.getByText("after").closest("[data-base-ui-inert]") as HTMLElement;
    expect(background).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button", { name: "after" })).not.toBeInTheDocument();
    const blocker = document.querySelector('[data-base-ui-portal] [role="presentation"][data-base-ui-inert]') as HTMLElement;
    expect(blocker).not.toBeNull();
    expect(blocker.style.position).toBe("fixed");
    expect(document.querySelector(".bg-overlay")).toBeNull();
  });

  it("keepMounted keeps body state across a close/open cycle (default unmounts it)", () => {
    const { rerender, unmount } = render(persistedPopover(true, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
    rerender(persistedPopover(false, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
    rerender(persistedPopover(true, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
    unmount();

    const { rerender: rerender2 } = render(persistedPopover(true, false));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
    rerender2(persistedPopover(false, false));
    expect(screen.queryByText("persisted-body")).not.toBeInTheDocument();
  });

  it.each([
    ["top", "start"],
    ["right", "end"],
    ["left", "center"],
  ] as const)("side=%s align=%s reaches the positioner", (side, align) => {
    renderPopover({ side, align });
    const el = popup("Filter results");
    expect(el).toHaveAttribute("data-side", side);
    expect(el).toHaveAttribute("data-align", align);
  });

  it("carries the house FLOATING-surface recipe (not the in-flow card one) and the default md cap", () => {
    renderPopover();
    // `rounded-lg` + `shadow-lg` + an INSET alpha ring — deliberately different from the
    // in-flow `<Card>` recipe (`src/lib/surface.ts`) and from Dialog's `rounded-2xl`/`shadow-xl`.
    const tokens = popup("Filter results").className.split(/\s+/);
    for (const cls of ["rounded-lg", "bg-primary", "p-4", "shadow-lg", "ring-1", "ring-inset", "ring-secondary_alt", "max-w-80"]) {
      expect(tokens).toContain(cls);
    }
    for (const cls of ["rounded-2xl", "shadow-xl", "border"]) expect(tokens).not.toContain(cls);
  });

  it.each([
    ["sm", "max-w-64"],
    ["lg", "max-w-96"],
  ] as const)("size=%s caps the surface at %s", (size, cls) => {
    renderPopover({ size });
    expect(popup("Filter results").className.split(/\s+/)).toContain(cls);
  });

  it("defaults differ from Dialog: no close icon, no dividers", () => {
    renderPopover();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    const header = headerRow("Filter results");
    for (const cls of ["border-b", "pr-10", "pr-14"]) expect(header.className.split(/\s+/)).not.toContain(cls);
  });

  it("showClose + dividers opt back into Dialog's chrome (bled header keeps the wider gutter)", () => {
    renderPopover({ showClose: true, dividers: "line" });
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    const tokens = headerRow("Filter results").className.split(/\s+/);
    expect(tokens).toContain("border-b");
    // md padding → the bled gutter is pr-14 (see `panel.tsx`'s close-icon derivation).
    expect(tokens).toContain("pr-14");
    expect(tokens).not.toContain("pr-10");
  });

  it("className merges as layout-only and cannot recolour the surface", () => {
    render(
      <Popover defaultOpen className="mt-2 w-72" title="Layout">
        <p>Body content</p>
      </Popover>
    );
    const tokens = popup("Layout").className.split(/\s+/);
    expect(tokens).toContain("mt-2");
    expect(tokens).toContain("w-72");
    // The surface roles survive — a layout override never restyles internals.
    expect(tokens).toContain("bg-primary");
    expect(tokens).toContain("ring-secondary_alt");
  });

  it("body is the scrolling region, bounded by --available-height", () => {
    renderPopover();
    const tokens = popup("Filter results").className.split(/\s+/);
    // The bound is on the popup (Dialog's shape); the scroll MASK stays on the body, so the
    // ring and the open/close translate are never faded.
    expect(tokens).toContain("max-h-[min(var(--available-height),24rem)]");
    const body = screen.getByText("Body content").parentElement as HTMLElement;
    // Overflow is set inline by the ScrollView viewport; the class it used to carry is gone.
    expect(body.style.overflow).toBe("scroll");
  });

  it('size="panel" lifts BOTH house caps, and keeps the viewport bound on each', () => {
    renderPopover({ size: "panel" });
    const tokens = popup("Filter results").className.split(/\s+/);
    // The 24rem rungs are what make a calendar's last week row scroll and a colour slider's track
    // move mid-drag; a panel is bounded by Base UI's real measurement instead. Both axes are asserted
    // because the three in-repo panels used to hand-write the pair and the DOCS half-wrote it —
    // `max-w-none` with no height lift is the exact defect that reads as "the picker scrolls".
    expect(tokens).toContain("max-h-[var(--available-height)]");
    expect(tokens).toContain("max-w-[var(--available-width)]");
    // Not `max-w-none`: an uncapped width can push a wide panel off a narrow viewport, which is what
    // the hand-written strings this member replaces were missing. And the ladder is genuinely gone.
    expect(tokens).not.toContain("max-w-none");
    expect(tokens).not.toContain("max-w-96");
    expect(tokens).not.toContain("max-h-[min(var(--available-height),24rem)]");
    // `w-max` is what makes the lifted cap mean "hug the content" rather than "stretch".
    expect(tokens).toContain("w-max");
  });

  it("a11y: axe clean open and closed", async () => {
    const { unmount } = renderPopover();
    // Portalled popup → scope to the body; `region` is a page-level rule, not a component one.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
    unmount();

    render(
      <Popover trigger={<Button variant="secondary">Open</Button>} title="Closed">
        <p>Body content</p>
      </Popover>
    );
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});
