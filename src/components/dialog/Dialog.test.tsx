import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";
import { EXPLICIT_CLOSE, ALL_CLOSE_REASONS } from "../overlay/close-reasons";

import { AlertDialog } from "./AlertDialog";
import { Dialog } from "./Dialog";

import type { PanelDividers } from "../../lib/panel";

/* The header ROW — `PanelChrome` nests the title in a text COLUMN so `leading`/`trailing` have a
 * row to sit in, so the row that carries the divider and the close gutter is two levels up from the
 * title text. See `src/lib/panel.tsx`. */
const headerRow = (titleText: string) => screen.getByText(titleText).parentElement!.parentElement as HTMLElement;

function renderDialog(ui?: {
  size?: "sm" | "md" | "lg";
  showClose?: boolean;
  dividers?: PanelDividers;
  dismissible?: boolean;
  description?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { size, showClose, dividers, dismissible, description = true, onOpenChange } = ui ?? {};
  return render(
    <Dialog
      defaultOpen
      dismissible={dismissible}
      onOpenChange={onOpenChange}
      size={size}
      showClose={showClose}
      dividers={dividers}
      title="Edit profile"
      description={description ? "Make changes to your profile." : undefined}
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button>Save</Button>
        </>
      )}
    >
      <p>Body content</p>
    </Dialog>
  );
}

// Hoisted out of the `it` below (eslint unicorn/consistent-function-scoping): closes over nothing local.
const persistedDialog = (open: boolean, keepMounted: boolean) => (
  <Dialog open={open} keepMounted={keepMounted} title="Persisted" footer={(close) => <Button onClick={close}>Done</Button>}>
    <p>persisted-body</p>
  </Dialog>
);

describe("Dialog", () => {
  it("renders role=dialog and wires aria-labelledby / aria-describedby", () => {
    renderDialog();
    // Modality (focus trap + inert background) comes from the Base UI primitive.
    const dialog = screen.getByRole("dialog", { name: "Edit profile" });
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");
    expect(dialog).toHaveAccessibleDescription("Make changes to your profile.");
  });

  it("omitting description leaves aria-describedby off (optional slot)", () => {
    renderDialog({ description: false });
    expect(screen.getByRole("dialog", { name: "Edit profile" })).not.toHaveAttribute("aria-describedby");
  });

  it("falls back to aria-label when no title is given", () => {
    render(
      <Dialog defaultOpen aria-label="Untitled dialog">
        <p>Body content</p>
      </Dialog>
    );
    expect(screen.getByRole("dialog", { name: "Untitled dialog" })).toBeInTheDocument();
  });

  it("popup carries the fixed surface recipe and the default md width", () => {
    renderDialog();
    const popup = screen.getByRole("dialog");
    for (const cls of ["rounded-2xl", "bg-primary", "p-6", "shadow-xl", "ring-1", "ring-inset", "ring-secondary_alt", "max-w-lg"]) {
      expect(popup.className).toContain(cls);
    }
  });

  it.each([
    ["sm", "max-w-sm"],
    ["lg", "max-w-2xl"],
  ] as const)("size=%s caps the popup at %s", (size, cls) => {
    renderDialog({ size });
    expect(screen.getByRole("dialog").className).toContain(cls);
  });

  it("renders the scrim backdrop (fixed inset-0 bg-overlay)", () => {
    renderDialog();
    const backdrop = document.querySelector(".bg-overlay");
    expect(backdrop).not.toBeNull();
    expect((backdrop as HTMLElement).className).toContain("fixed");
    expect((backdrop as HTMLElement).className).toContain("inset-0");
  });

  it("`scrim` and `blur` are alternatives — different wash, and only one of them blurs", () => {
    // Each member's row is its COMPLETE paint (see overlay/backdrop.ts): they use DIFFERENT washes
    // (50% vs 20%), so neither may leak into the other. Matched on token boundaries, never with
    // `toContain`, because "bg-overlay" is a substring of "bg-overlay-soft" — a `toContain` here
    // would pass for the wrong wash and prove nothing (the trap this repo has hit before).
    const tokens = (el: HTMLElement) => el.className.split(/\s+/);

    const flat = render(
      <Dialog defaultOpen title="T">
        body
      </Dialog>
    );
    const scrim = document.querySelector(".bg-overlay") as HTMLElement;
    expect(tokens(scrim)).toContain("bg-overlay");
    expect(tokens(scrim)).not.toContain("bg-overlay-soft");
    expect(scrim.className).not.toMatch(/backdrop-blur/);
    flat.unmount();

    render(
      <Dialog defaultOpen backdrop="blur" title="T">
        body
      </Dialog>
    );
    const blurred = document.querySelector(".backdrop-blur-overlay") as HTMLElement;
    expect(blurred).not.toBeNull();
    // The lighter wash, and NOT the scrim's — 20% is what buys the panel a boundary without the
    // curtain; the 50% one under a blur is the "mush" the member exists to avoid.
    expect(tokens(blurred)).toContain("bg-overlay-soft");
    expect(tokens(blurred)).not.toContain("bg-overlay");
    // The radius travels on the token, never a stock Tailwind step (6px sits between `xs` 4px and
    // `sm` 8px, so no built-in utility can express it).
    expect(tokens(blurred)).toContain("backdrop-blur-overlay");
  });

  it("close icon: renders the real <CloseButton> (36px hit, quaternary rest+hover, outset outline focus, no active restyle)", () => {
    renderDialog();
    const close = screen.getByRole("button", { name: "Close" });
    for (const cls of [
      "size-9",
      "rounded-lg",
      "cursor-pointer",
      "text-fg-quaternary",
      "hover:bg-secondary",
      "hover:text-fg-quaternary_hover",
      "duration-100",
      "ease-linear",
      "outline-focus-ring",
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
    ]) {
      expect(close.className).toContain(cls);
    }
    expect(close.className).not.toContain("active:");
    expect(close.className).not.toContain("ring-offset");
  });

  it("clicking the close icon closes the dialog", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("showClose={false} removes the icon and the header drops its reserved padding", () => {
    renderDialog({ showClose: false });
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    const header = headerRow("Edit profile");
    expect(header.className).not.toContain("pr-10");
    expect(header.className).not.toContain("pr-16");
  });

  // The gutter is measured from wherever the header box starts: un-bled it starts at the
  // padded content edge (pr-10 clears the 36px icon), bled by `dividers` it starts at the
  // popup edge, so it needs the extra 24px of bleed back (pr-16) for the same clearance.
  it.each([
    ["line", "pr-16", "pr-10"],
    ["none", "pr-10", "pr-16"],
  ] as const)("dividers=%s reserves %s for the close icon (not %s)", (dividers, expected, notExpected) => {
    renderDialog({ dividers });
    const header = headerRow("Edit profile");
    expect(header.className).toContain(expected);
    expect(header.className).not.toContain(notExpected);
  });

  it("dividers draws a hairline on the header (border-b) and footer (border-t)", () => {
    render(
      <Dialog defaultOpen dividers="line" title="Edit profile" footer={(close) => <Button onClick={close}>Save</Button>}>
        <p>Body content</p>
      </Dialog>
    );
    const header = headerRow("Edit profile");
    expect(header.className).toContain("border-b");
    const footer = screen.getByRole("button", { name: "Save" }).parentElement as HTMLElement;
    expect(footer.className).toContain("border-t");
  });

  it('dividers="none" drops both hairlines and the full-bleed', () => {
    render(
      <Dialog defaultOpen dividers="none" title="Edit profile" footer={(close) => <Button onClick={close}>Save</Button>}>
        <p>Body content</p>
      </Dialog>
    );
    const header = headerRow("Edit profile");
    for (const cls of ["border-b", "-mx-6", "px-6"]) expect(header.className).not.toContain(cls);
    const footer = screen.getByRole("button", { name: "Save" }).parentElement as HTMLElement;
    for (const cls of ["border-t", "-mx-6", "px-6"]) expect(footer.className).not.toContain(cls);
  });

  it("keepMounted leaves the body in the DOM while closed (default unmounts it)", () => {
    const { rerender } = render(persistedDialog(true, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
    // Closed but kept mounted → still in the DOM (just hidden), not removed.
    rerender(persistedDialog(false, true));
    expect(screen.getByText("persisted-body")).toBeInTheDocument();
  });

  it("keepMounted: the closed overlay never blankets the page (transparent scrim + click-through layer)", () => {
    render(persistedDialog(false, true));
    const backdrop = document.querySelector(".bg-overlay") as HTMLElement;
    expect(backdrop).not.toBeNull();
    // Resting transparency + click-through, NOT `data-[closed]:hidden`: `display: none` cancels a
    // running transition, and Base UI stamps `data-closed` on the same frame as
    // `data-ending-style`, so the `hidden` this replaced killed every exit fade. Token-matched —
    // a substring check for `opacity-0` also passes on `data-[ending-style]:opacity-0`.
    const tokens = backdrop.className.split(/\s+/);
    expect(tokens).toContain("data-[closed]:opacity-0");
    expect(tokens).toContain("data-[closed]:pointer-events-none");
    expect(tokens).not.toContain("data-[closed]:hidden");
    const popup = screen.getByText("persisted-body").closest(".rounded-2xl") as HTMLElement;
    const centering = popup.parentElement as HTMLElement;
    expect(centering.className).toContain("pointer-events-none");
    expect(popup.className).toContain("pointer-events-auto");
  });

  it("opens from a trigger (uncontrolled) and restores on close", async () => {
    const user = userEvent.setup();
    render(
      <Dialog trigger={<Button variant="secondary">Open</Button>} title="Triggered" footer={(close) => <Button onClick={close}>Got it</Button>}>
        <p>Body content</p>
      </Dialog>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByRole("dialog", { name: "Triggered" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("controlled: renders while open and reports close via onOpenChange", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} title="Controlled" footer={(close) => <Button onClick={close}>Done</Button>}>
        <p>Body content</p>
      </Dialog>
    );
    expect(screen.getByRole("dialog", { name: "Controlled" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("Esc closes when dismissible (default)", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("dismissible={false} cancels Esc but the footer close() still closes", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderDialog({ dismissible: false, onOpenChange });
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("layout slots: header row + text column, scrollable body, right-aligned footer", () => {
    renderDialog();
    // The header is a ROW (leading · text column · trailing); the title/description stack is the
    // COLUMN inside it. Before `PanelChrome` the row and the column were the same element, which is
    // why the overlays could not host a `leading`/`trailing` node at all.
    const header = headerRow("Edit profile");
    expect(header.className).toContain("gap-3");
    expect(header.className).not.toContain("flex-col");
    const column = screen.getByText("Edit profile").parentElement as HTMLElement;
    expect(column.className).toContain("flex-col");
    expect(column.className).toContain("gap-1.5");
    const body = screen.getByText("Body content").parentElement as HTMLElement;
    for (const cls of ["min-h-0", "flex-1"]) expect(body.className).toContain(cls);
    // The overflow itself is Base UI's, set inline on the ScrollView viewport — asserting the old
    // `overflow-y-auto` CLASS would only prove which library writes the rule, not that it scrolls.
    expect(body.style.overflow).toBe("scroll");
    const footer = screen.getByRole("button", { name: "Save" }).parentElement as HTMLElement;
    expect(footer.className).toContain("justify-end");
    expect(footer.className).toContain("gap-3");
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = renderDialog();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});

function renderAlert(ui?: { showClose?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { showClose, onOpenChange } = ui ?? {};
  return render(
    <AlertDialog
      defaultOpen
      onOpenChange={onOpenChange}
      showClose={showClose}
      size="sm"
      title="Delete project"
      description="This action cannot be undone."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button color="error">Delete</Button>
        </>
      )}
    />
  );
}

describe("AlertDialog", () => {
  it("renders role=alertdialog with the same styled surface as Dialog", () => {
    renderAlert();
    const dialog = screen.getByRole("alertdialog", { name: "Delete project" });
    for (const cls of ["rounded-2xl", "bg-primary", "p-6", "shadow-xl", "ring-secondary_alt", "max-w-sm"]) {
      expect(dialog.className).toContain(cls);
    }
  });

  it("hides the close icon by default (blocking confirm)", () => {
    renderAlert();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("showClose opts the close icon back in, and it dismisses the alertdialog", async () => {
    const user = userEvent.setup();
    renderAlert({ showClose: true });
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.className).toContain("size-9");
    await user.click(close);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("the footer close() closes it", async () => {
    const user = userEvent.setup();
    renderAlert();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = renderAlert();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});

describe("Dialog — `dismissible={false}` vetoes by allowlist, like Drawer", () => {
  it("refuses every gesture reason, including the Android back gesture", () => {
    // The veto named `escape-key` alone, so `close-watcher` — Android's back gesture, a separate
    // Base UI reason from Esc — still closed a dialog declared non-dismissible. `CloseWatcher` does
    // not exist in jsdom (Base UI falls back to keydown and reports `escape-key`), so what is
    // assertable is the partition over the shared reason list the component consults.
    const vetoed = ALL_CLOSE_REASONS.filter((r) => !EXPLICIT_CLOSE.has(r));
    expect([...vetoed]).toContain("close-watcher");
    expect([...vetoed]).toContain("focus-out");
    expect([...vetoed]).not.toContain("close-press");
  });

  it("still closes on the ✕ while dismissible=false", async () => {
    const onOpenChange = vi.fn();
    renderDialog({ dismissible: false, onOpenChange });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(await screen.findByRole("button", { name: /close/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
