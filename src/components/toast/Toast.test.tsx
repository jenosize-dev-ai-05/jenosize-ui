import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { toast, ToastProvider, type ToastType } from "./Toast";

/** Enqueue via the imperative facade inside `act` (it updates React state). */
function fire<T>(fn: () => T): T {
  let out!: T;
  act(() => {
    out = fn();
  });
  return out;
}

/** The styled card element (Base UI Root) for a given type. */
function cardFor(type: ToastType): HTMLElement {
  // data-type is stamped on every part — the [role] filter isolates the root.
  const el = document.querySelector<HTMLElement>(`[data-type="${CSS.escape(type)}"]:is([role="dialog"], [role="alertdialog"])`);
  if (!el) throw new Error(`no toast card with data-type="${type}"`);
  return el;
}

function allCards(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')];
}

/** Base UI keeps Toast.Close aria-hidden until the stack expands or it gains
 *  focus — accname computation is empty for aria-hidden nodes, so a role+name
 *  query can never match while collapsed. Select by the aria-label attribute. */
function closeButton(): HTMLElement {
  const el = document.querySelector<HTMLElement>('button[aria-label="Dismiss"]');
  if (!el) throw new Error("no close button with aria-label 'Dismiss'");
  return el;
}

const RAW_RAMP = /\b(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/;

describe("Toast", () => {
  // The manager is a module-level singleton — clear the queue while the
  // provider is still mounted (this local afterEach runs before RTL cleanup).
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("ToastProvider renders the viewport; an enqueued toast renders title + description typography", () => {
    render(<ToastProvider />);
    expect(screen.getByRole("region", { name: /notifications/i })).toBeInTheDocument();

    fire(() => toast.success("Changes saved", { description: "Your profile was updated." }));

    const card = screen.getByRole("dialog");
    const title = within(card).getByText("Changes saved");
    expect(title.className).toContain("text-sm");
    expect(title.className).toContain("font-semibold");
    expect(title.className).toContain("text-fg");
    const description = within(card).getByText("Your profile was updated.");
    expect(description.className).toContain("text-sm");
    expect(description.className).toContain("text-fg-muted");
  });

  it("maps each type to its soft icon-circle tint, with the icon aria-hidden", () => {
    render(<ToastProvider limit={4} />);
    fire(() => {
      toast.info("i");
      toast.success("s");
      toast.warning("w");
      toast.error("e");
    });

    const tint: Record<ToastType, [string, string]> = {
      info: ["bg-bg-brand-soft", "text-fg-brand"],
      success: ["bg-bg-success-soft", "text-fg-success"],
      warning: ["bg-bg-warning-soft", "text-fg-warning"],
      error: ["bg-bg-error-soft", "text-utility-error-fg"],
    };
    for (const type of ["info", "success", "warning", "error"] as const) {
      const circle = cardFor(type).querySelector<HTMLElement>('span[aria-hidden="true"]');
      expect(circle, `${type} icon circle`).not.toBeNull();
      expect(circle!.className).toContain(tint[type][0]);
      expect(circle!.className).toContain(tint[type][1]);
      expect(circle!.className).toContain("rounded-full");
    }
  });

  it("card surface is the locked floating edge; root/action/close use the CSS-outline focus recipe (no ring-offset)", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Focus check", { action: { label: "Undo", onClick: () => {} } }));

    const card = screen.getByRole("dialog");
    for (const cls of ["rounded-xl", "bg-bg", "shadow-lg", "ring-1", "ring-inset", "ring-border-alt"]) {
      expect(card.className).toContain(cls);
    }
    const action = screen.getByRole("button", { name: "Undo" });
    const close = closeButton();
    for (const el of [card, action, close]) {
      expect(el.className).toContain("outline-ring");
      expect(el.className).toContain("focus-visible:outline-2");
      expect(el.className).toContain("focus-visible:outline-offset-2");
      expect(el.className).not.toContain("ring-offset");
    }
    expect(card.className).not.toContain("border-border");
  });

  it("action follows the Button link recipe; close follows the Dialog close recipe; both pin transition timing", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Recipes", { action: { label: "Undo", onClick: () => {} } }));

    const action = screen.getByRole("button", { name: "Undo" });
    for (const cls of ["text-sm", "font-semibold", "text-fg-brand", "hover:text-fg-brand-hover", "rounded-xs"]) {
      expect(action.className).toContain(cls);
    }
    const close = closeButton();
    for (const cls of ["text-fg-subtle", "hover:text-fg", "hover:bg-bg-muted", "rounded-md"]) {
      expect(close.className).toContain(cls);
    }
    for (const el of [action, close]) {
      expect(el.className).toContain("transition-colors");
      expect(el.className).toContain("duration-100");
      expect(el.className).toContain("ease-linear");
    }
  });

  it("close button is labelled Dismiss and clicking it removes the toast", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);
    fire(() => toast.info("Ephemeral"));

    await user.click(closeButton());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("action renders only when given, takes its accessible name from label, and onClick runs then the toast dismisses", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);

    fire(() => toast.info("No action"));
    // Only the always-present (aria-hidden while collapsed) close button.
    expect(within(screen.getByRole("dialog")).getAllByRole("button", { hidden: true })).toHaveLength(1);
    fire(() => toast.dismiss());

    const onClick = vi.fn();
    fire(() => toast.info("With action", { action: { label: "Retry", onClick } }));
    expect(within(screen.getByRole("dialog")).getAllByRole("button", { hidden: true })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("error/warning enqueue assertively (alertdialog), info/success politely (dialog)", () => {
    render(<ToastProvider limit={4} />);
    fire(() => {
      toast.info("polite 1");
      toast.success("polite 2");
      toast.warning("assertive 1");
      toast.error("assertive 2");
    });

    // High-priority toasts are aria-hidden until focused — query hidden.
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    expect(screen.getAllByRole("alertdialog", { hidden: true })).toHaveLength(2);
  });

  it("bare toast() defaults to info; update(id, …) re-renders in place; dismiss() clears all", () => {
    render(<ToastProvider />);

    const id = fire(() => toast("Uploading…"));
    expect(cardFor("info")).toBeInTheDocument();

    fire(() => toast.update(id, { type: "success", title: "Upload complete", description: "Saved." }));
    const card = cardFor("success");
    expect(within(card).getByText("Upload complete")).toBeInTheDocument();
    expect(within(card).getByText("Saved.")).toBeInTheDocument();
    expect(allCards()).toHaveLength(1);

    fire(() => toast.info("Another"));
    fire(() => toast.dismiss());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("finite duration auto-dismisses; duration: Infinity never does (fake timers)", () => {
    vi.useFakeTimers();
    try {
      render(<ToastProvider />);
      fire(() => toast.info("Short", { duration: 1000 }));
      fire(() => toast.info("Forever", { duration: Infinity }));

      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.queryByText("Short")).not.toBeInTheDocument();
      expect(screen.getByText("Forever")).toBeInTheDocument();
    } finally {
      act(() => {
        toast.dismiss();
      });
      vi.useRealTimers();
    }
  });

  it("emits no raw ramp-stop classes anywhere in the rendered card", () => {
    render(<ToastProvider />);
    fire(() => toast.error("Raw ramp check", { description: "d", action: { label: "Retry", onClick: () => {} } }));

    const card = cardFor("error");
    expect(card.className).not.toMatch(RAW_RAMP);
    for (const el of card.querySelectorAll("*")) {
      // SVG className is an SVGAnimatedString — read the attribute instead.
      expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });

  it("has no axe violations with an open toast", async () => {
    render(<ToastProvider />);
    fire(() => toast.success("Accessible", { description: "All good.", action: { label: "View", onClick: () => {} } }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
