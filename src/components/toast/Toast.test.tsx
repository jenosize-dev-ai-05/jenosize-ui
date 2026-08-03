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
    expect(screen.getByRole("region", { name: "Notifications" })).toBeInTheDocument();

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

  it("an action with href renders a real anchor (and defaults rel for a new tab)", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);

    fire(() => toast.success("Invoice paid", { action: { label: "View invoice", href: "/invoices/8412" } }));
    const link = screen.getByRole("link", { name: "View invoice" });
    expect(link).toHaveAttribute("href", "/invoices/8412");
    expect(link.tagName).toBe("A");
    // Same link recipe as the button form — the visual must not fork.
    expect(link.className).toContain("text-fg-brand");
    expect(link.className).toContain("cursor-pointer");
    fire(() => toast.dismiss());

    const onClick = vi.fn();
    fire(() =>
      toast.info("Changelog", {
        action: { label: "Read it", href: "https://base-ui.com", target: "_blank", onClick },
      })
    );
    const external = screen.getByRole("link", { name: "Read it" });
    expect(external).toHaveAttribute("target", "_blank");
    // A new tab without rel leaks the referrer — the facade fills it in.
    expect(external).toHaveAttribute("rel", "noreferrer");
    // href + onClick is the analytics case: both run, then the toast dismisses.
    await user.click(external);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // `rel` is a NAMED token array, not a raw string, so a misspelling can't type-check. The tokens
  // are joined at the one boundary that writes the DOM attribute.
  it("joins explicit `rel` tokens into the attribute (overriding the new-tab default)", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.info("Changelog", {
        action: { label: "Read it", href: "https://base-ui.com", target: "_blank", rel: ["noopener", "noreferrer"] },
      })
    );
    expect(screen.getByRole("link", { name: "Read it" })).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("a title-only card centers its row; adding a description or action top-aligns it", () => {
    render(<ToastProvider limit={2} />);
    fire(() => toast.info("Copied to clipboard"));
    // The Content element is the card's only child.
    const compact = cardFor("info").firstElementChild as HTMLElement;
    expect(compact.className).toContain("items-center");
    expect(compact.className).not.toContain("items-start");
    fire(() => toast.dismiss());

    fire(() => toast.success("Changes saved", { description: "Your profile was updated." }));
    const tall = cardFor("success").firstElementChild as HTMLElement;
    expect(tall.className).toContain("items-start");
  });

  it("position drives the viewport anchor, the stack direction and the swipe axis", () => {
    const { unmount } = render(<ToastProvider />);
    fire(() => toast.info("Default"));
    const viewport = screen.getByRole("region", { name: "Notifications" });
    // Default: top-right, stack grows down (+1), swipe off the right edge.
    expect(viewport.className).toContain("top-4");
    expect(viewport.className).toContain("right-4");
    expect(cardFor("info").className).toContain("[--dir:1]");
    // Base UI only stamps data-swipe-direction mid-gesture, so assert the axis
    // through the exit rule the card carries for it.
    expect(cardFor("info").className).toContain("data-[swipe-direction=right]");
    fire(() => toast.dismiss());
    unmount();

    render(<ToastProvider position="bottom-center" />);
    fire(() => toast.info("Bottom"));
    const bottomViewport = screen.getByRole("region", { name: "Notifications" });
    expect(bottomViewport.className).toContain("bottom-4");
    expect(bottomViewport.className).toContain("left-1/2");
    const card = cardFor("info");
    // Bottom family: the whole stack progression is negated, anchored bottom.
    expect(card.className).toContain("[--dir:-1]");
    expect(card.className).toContain("bottom-0");
    expect(card.className).toContain("origin-bottom");
    // A centered stack has no near side edge — it leaves through the bottom.
    expect(card.className).toContain("data-[swipe-direction=down]");
  });

  it("a per-toast position gets its own region, uniquely labelled, without moving the default", () => {
    render(<ToastProvider />);

    fire(() => toast.info("Stays put"));
    fire(() => toast.error("Over there", { position: "bottom-left" }));

    // The provider's own region keeps the plain landmark name; the override's says
    // where it is (two same-named landmarks would fail axe's landmark-unique).
    const primary = screen.getByRole("region", { name: "Notifications" });
    const override = screen.getByRole("region", { name: "Notifications (bottom left)" });
    expect(primary.className).toContain("top-4");
    expect(primary.className).toContain("right-4");
    expect(override.className).toContain("bottom-4");
    expect(override.className).toContain("left-4");

    // Each card lives in its own region — with its own stack geometry.
    expect(within(primary).getByText("Stays put")).toBeInTheDocument();
    expect(within(override).getByText("Over there")).toBeInTheDocument();
    expect(cardFor("error").className).toContain("[--dir:-1]");
    expect(cardFor("info").className).toContain("[--dir:1]");

    // update/dismiss find a toast wherever it landed.
    const id = fire(() => toast.warning("Elsewhere", { position: "bottom-left" }));
    fire(() => toast.update(id, { title: "Renamed elsewhere" }));
    expect(within(override).getByText("Renamed elsewhere")).toBeInTheDocument();
    fire(() => toast.dismiss(id));
    expect(screen.queryByText("Renamed elsewhere")).not.toBeInTheDocument();
    expect(within(primary).getByText("Stays put")).toBeInTheDocument();
  });

  it("stacked={false} lays the cards out as a plain flow list", () => {
    render(<ToastProvider stacked={false} limit={3} />);
    fire(() => {
      toast.info("First");
      toast.success("Second");
    });

    const viewport = screen.getByRole("region", { name: "Notifications" });
    expect(viewport.className).toContain("flex-col");

    const card = cardFor("success");
    // In-flow, natural height, and never scaled/tucked behind the front card.
    expect(card.className).toContain("relative");
    expect(card.className).not.toContain("absolute");
    expect(card.className).not.toContain("scale(var(--scale))");
    // Every card stays fully readable — no behind-the-stack fade on the content.
    expect((card.firstElementChild as HTMLElement).className).not.toContain("data-[behind]:opacity-0");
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

describe("Toast — overlapping providers do not mute the app", () => {
  it("keeps showing toasts after one of two providers unmounts", async () => {
    // `mounted` used to be a BOOLEAN. Two providers overlap for a commit on any route transition
    // that mounts the new layout before unmounting the old one — and the departing one cleared the
    // flag while the other was still subscribed. From then on every toast was buffered instead of
    // shown: the app went permanently, silently mute with no error anywhere.
    const first = render(<ToastProvider />);
    const second = render(<ToastProvider />);

    second.unmount();

    act(() => {
      toast.info("still here");
    });

    expect(await screen.findByText("still here")).toBeInTheDocument();
    first.unmount();
  });

  it("does not buffer without bound while no provider is mounted", async () => {
    // The buffer is for the first toast to a NEW position, not a mailbox for an unmounted app.
    // Unbounded, a background poller retained every onClose/action closure and then flushed the
    // whole backlog at once when a provider finally appeared.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (let i = 0; i < 40; i += 1) act(() => void toast.info(`buffered ${i}`));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("more than 24 toasts have been buffered"));
    warn.mockRestore();
  });
});
