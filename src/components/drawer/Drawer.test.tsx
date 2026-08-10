import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";
import { ALL_CLOSE_REASONS, EXPLICIT_CLOSE } from "../overlay/close-reasons";

import { Drawer, type DrawerSide, type DrawerSize } from "./Drawer";

import type { PanelDividers } from "../../lib/panel";

/** Assert on the class LIST, not the string: `max-w-full` contains `w-full` as a
 *  substring, so a `toContain` check on the raw className passes on exactly the
 *  markup it is meant to reject. */
const classesOf = (el: Element) => new Set(el.className.split(/\s+/));

/* The header ROW — `PanelChrome` nests the title in a text COLUMN so `leading`/`trailing` have a
 * row to sit in, so the row that carries the divider and the close gutter is two levels up from the
 * title text. See `src/lib/panel.tsx`. */
const headerRow = (titleText: string) => screen.getByText(titleText).parentElement!.parentElement as HTMLElement;

/** A drawer scoped to a panel. The container element does not exist on the first
 *  render, so the ref must be STATE — a plain `useRef` would hand the drawer
 *  `null` and it would quietly portal to the body instead. */
function Contained() {
  const [panel, setPanel] = React.useState<HTMLElement | null>(null);
  return (
    <div>
      <p>outside-panel</p>
      <section ref={setPanel} data-testid="panel" className="relative overflow-hidden">
        {panel ? (
          <Drawer defaultOpen container={panel} side="right" title="Details">
            <p>contained-body</p>
          </Drawer>
        ) : null}
      </section>
    </div>
  );
}

function renderDrawer(ui?: {
  side?: DrawerSide;
  size?: DrawerSize;
  showClose?: boolean;
  dividers?: PanelDividers;
  dismissible?: boolean;
  description?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { side, size, showClose, dividers, dismissible, description = true, onOpenChange } = ui ?? {};
  return render(
    <Drawer
      defaultOpen
      side={side}
      size={size}
      showClose={showClose}
      dividers={dividers}
      dismissible={dismissible}
      onOpenChange={onOpenChange}
      title="Filters"
      description={description ? "Narrow down the result set." : undefined}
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
    </Drawer>
  );
}

// Hoisted out of the `it` below (eslint unicorn/consistent-function-scoping): closes over nothing local.
const persistedDrawer = (open: boolean, keepMounted: boolean) => (
  <Drawer open={open} keepMounted={keepMounted} title="Persisted" footer={(close) => <Button onClick={close}>Done</Button>}>
    <p>persisted-body</p>
  </Drawer>
);

describe("Drawer", () => {
  it("renders role=dialog and wires aria-labelledby / aria-describedby", () => {
    renderDrawer();
    const drawer = screen.getByRole("dialog", { name: "Filters" });
    expect(drawer).toHaveAttribute("aria-labelledby");
    expect(drawer).toHaveAttribute("aria-describedby");
    expect(drawer).toHaveAccessibleDescription("Narrow down the result set.");
  });

  it("falls back to aria-label when no title is rendered", () => {
    render(
      <Drawer defaultOpen aria-label="Navigation">
        <p>nav</p>
      </Drawer>
    );
    expect(screen.getByRole("dialog", { name: "Navigation" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = renderDrawer();
    expect(await axe(container)).toHaveNoViolations();
  });

  /* ------------------------------------------------------------------ side */

  // `side` is the whole reason this component exists next to Dialog: it must pin
  // the panel to that edge AND aim the closed-state slide out through it. A
  // mismatch (right-anchored panel sliding in from the left) is invisible to a
  // typecheck and to every other assertion here.
  it.each([
    ["left", "left-0", "-translate-x-full"],
    ["right", "right-0", "translate-x-full"],
    ["top", "top-0", "-translate-y-full"],
    ["bottom", "bottom-0", "translate-y-full"],
  ] as const)("anchors and slides out of the %s edge", (side, anchor, slide) => {
    renderDrawer({ side });
    const panel = screen.getByRole("dialog", { name: "Filters" });
    expect(panel.className).toContain(anchor);
    expect(panel.className).toContain(`data-[starting-style]:${slide}`);
    expect(panel.className).toContain(`data-[ending-style]:${slide}`);
  });

  it("bounds width on a horizontal side and height on a vertical one", () => {
    const { unmount } = renderDrawer({ side: "right", size: "lg" });
    expect(screen.getByRole("dialog", { name: "Filters" }).className).toContain("max-w-128");
    unmount();

    renderDrawer({ side: "bottom", size: "lg" });
    expect(screen.getByRole("dialog", { name: "Filters" }).className).toContain("max-h-128");
  });

  // `fit` inverts the sizing rule: a fixed step GROWS the panel to a cap (`w-full`
  // + `max-w-*`), so a child that declares its own width gets stretched past it —
  // that is what forced a 280px `<SidebarNavigation>` to `w-full` inside a 400px panel. `fit`
  // must therefore drop the fill entirely, not merely raise the cap; asserting the
  // ABSENCE of `w-full` is the whole point, since re-adding it would silently
  // restore the stretch while `max-w-full` still looked correct.
  it("shrinks to the child at size=fit instead of filling the cross axis", () => {
    const { unmount } = renderDrawer({ side: "left", size: "fit" });
    const horizontal = classesOf(screen.getByRole("dialog", { name: "Filters" }));
    expect(horizontal).toContain("w-auto");
    expect(horizontal).not.toContain("w-full"); // the fill is DROPPED, not just re-capped
    expect(horizontal).toContain("max-w-full"); // still clamped to the viewport edge
    expect(horizontal).toContain("h-full"); // main axis still fills
    unmount();

    renderDrawer({ side: "bottom", size: "fit" });
    const vertical = classesOf(screen.getByRole("dialog", { name: "Filters" }));
    expect(vertical).toContain("h-auto");
    expect(vertical).not.toContain("h-full");
    expect(vertical).toContain("w-full"); // transpose: main axis is width here
  });

  /* --------------------------------------------------------------- closing */

  it("closes from the close icon", async () => {
    const onOpenChange = vi.fn();
    renderDrawer({ onOpenChange });
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("closes from a footer render-fn's close()", async () => {
    const onOpenChange = vi.fn();
    renderDrawer({ onOpenChange });
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("closes on Escape by default", async () => {
    const onOpenChange = vi.fn();
    renderDrawer({ onOpenChange });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("does not close on Escape when dismissible=false, but the close icon still works", async () => {
    const onOpenChange = vi.fn();
    renderDrawer({ dismissible: false, onOpenChange });

    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("omits the close icon when showClose=false", () => {
    renderDrawer({ showClose: false });
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  /* ------------------------------------------------------------ open state */

  it("opens from a trigger and returns focus to it on close", async () => {
    render(
      <Drawer trigger={<Button>Open filters</Button>} title="Filters">
        <p>Body content</p>
      </Drawer>
    );
    const trigger = screen.getByRole("button", { name: "Open filters" });

    await userEvent.click(trigger);
    expect(await screen.findByRole("dialog", { name: "Filters" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("keepMounted preserves body state across a close/reopen", async () => {
    const { rerender } = render(persistedDrawer(true, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();

    rerender(persistedDrawer(false, true));
    // Still mounted (hidden) rather than torn down.
    await waitFor(() => expect(screen.queryByText("persisted-body")).toBeInTheDocument());

    rerender(persistedDrawer(true, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
  });

  it("keepMounted: the closed scrim goes transparent + click-through, and still owns an exit fade", () => {
    render(persistedDrawer(false, true));
    const backdrop = document.querySelector(".bg-overlay") as HTMLElement;
    expect(backdrop).not.toBeNull();
    // The resting-closed scrim must not blanket (or click-block) the page. That was once a
    // `data-[closed]:hidden`, but `display: none` CANCELS a running transition and Base UI stamps
    // `data-closed` on the same frame as `data-ending-style` — so the scrim was hidden from frame 1
    // of every dismissal and the exit fade never played. Opacity says the same thing without
    // killing the transition. Token-matched: a substring check for `opacity-0` also passes on the
    // `data-[ending-style]:opacity-0` right beside it.
    const tokens = backdrop.className.split(/\s+/);
    expect(tokens).toContain("data-[closed]:opacity-0");
    expect(tokens).toContain("data-[closed]:pointer-events-none");
    expect(tokens).not.toContain("data-[closed]:hidden");
    // Scrim and panel share one clock, so the darkening can't finish while the panel still moves —
    // and it is the SAME clock the theme exposes for retuning, not a copy of its current value.
    expect(tokens).toContain("duration-[var(--drawer-duration-in)]");
    expect(tokens).toContain("data-[ending-style]:duration-[var(--drawer-duration-out)]");
    expect(tokens).toContain("ease-drawer");
  });

  it("unmounts the body on close when keepMounted=false", async () => {
    const { rerender } = render(persistedDrawer(true, false));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();

    rerender(persistedDrawer(false, false));
    await waitFor(() => expect(screen.queryByText("persisted-body")).not.toBeInTheDocument());
  });

  /* ---------------------------------------------------------------- chrome */

  it("drops the header/footer hairlines when dividers=false", () => {
    const { unmount } = renderDrawer({ dividers: "line" });
    expect(headerRow("Filters").className).toContain("border-b");
    unmount();

    renderDrawer({ dividers: "none" });
    expect(headerRow("Filters").className).not.toContain("border-b");
  });

  it("renders no header block when neither title nor description is given", () => {
    render(
      <Drawer defaultOpen aria-label="Bare">
        <p>only-body</p>
      </Drawer>
    );
    expect(screen.getByText("only-body")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  /* ------------------------------------------------------------- contained */

  it("renders into its container instead of document.body", async () => {
    render(<Contained />);

    const panel = await screen.findByTestId("panel");
    expect(panel).toContainElement(screen.getByText("contained-body"));
  });

  it("anchors to the container, not the viewport", async () => {
    render(<Contained />);

    // `fixed` would escape the panel and cover the page — the whole point of the
    // contained mode is that it does not.
    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).toContain("absolute");
    expect(dialog.className).not.toContain("fixed");
  });

  it("keeps the rest of the page reachable — a contained drawer traps focus but does not go inert", async () => {
    render(<Contained />);
    await screen.findByRole("dialog");

    // Full modality marks siblings `aria-hidden`/inert; a region overlay must not,
    // or the surrounding app disappears from the accessibility tree.
    expect(screen.getByText("outside-panel")).toBeVisible();
  });
});

describe("Drawer — `dismissible={false}` vetoes every gesture, not just Escape", () => {
  it("vetoes every gesture reason Base UI can emit, and no explicit one", () => {
    // The old veto named `escape-key` alone, so `swipe` and `close-watcher` (Android's back
    // gesture — a distinct Base UI reason from Esc) still closed a panel declared
    // non-dismissible. Neither gesture is reachable in jsdom: there is no touch pointer sequence
    // for `useSwipeDismiss`, and `CloseWatcher` does not exist, so Base UI falls back to keydown
    // and reports `escape-key`. So this asserts the PARTITION over the real reason list the
    // component consults, which is why `EXPLICIT_CLOSE` lives in its own module.
    const vetoed = ALL_CLOSE_REASONS.filter((r) => !EXPLICIT_CLOSE.has(r));
    expect([...vetoed]).toEqual(["outside-press", "focus-out", "escape-key", "close-watcher", "swipe"]);
    expect(ALL_CLOSE_REASONS.filter((r) => EXPLICIT_CLOSE.has(r))).toHaveLength(EXPLICIT_CLOSE.size);
  });

  it("still closes on the ✕ while dismissible=false", async () => {
    const onOpenChange = vi.fn();
    renderDrawer({ dismissible: false, onOpenChange });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(await screen.findByRole("button", { name: /close/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
