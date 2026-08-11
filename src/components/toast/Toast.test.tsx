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
    expect(title.className).toContain("text-primary");
    const description = within(card).getByText("Your profile was updated.");
    expect(description.className).toContain("text-sm");
    expect(description.className).toContain("text-tertiary");
  });

  it("maps each type to its soft icon-circle tint, with the icon aria-hidden", () => {
    render(<ToastProvider limit={5} />);
    fire(() => {
      toast.neutral("n");
      toast.info("i");
      toast.success("s");
      toast.warning("w");
      toast.error("e");
    });

    const tint: Record<ToastType, [string, string]> = {
      // `neutral` has no hue to carry — the quiet wash + the muted glyph `FG.neutral` resolves to.
      neutral: ["bg-secondary", "text-tertiary"],
      // Blue, not brand. Toast used to map `info`→`brand`, which collapsed onto `error` for any
      // product whose brand sits near red — the two washes measured ΔE 1.0 apart.
      info: ["bg-utility-blue-50", "text-utility-blue-600"],
      success: ["bg-success-primary", "text-success-primary"],
      warning: ["bg-warning-primary", "text-warning-primary"],
      error: ["bg-error-primary", "text-utility-red-700"],
    };
    for (const type of ["neutral", "info", "success", "warning", "error"] as const) {
      const circle = cardFor(type).querySelector<HTMLElement>('span[aria-hidden="true"]');
      expect(circle, `${type} icon circle`).not.toBeNull();
      expect(circle!.className).toContain(tint[type][0]);
      expect(circle!.className).toContain(tint[type][1]);
      expect(circle!.className).toContain("rounded-full");
    }
  });

  it("gives ONLY `neutral` a hairline — the four tinted circles delineate by hue, it cannot", () => {
    render(<ToastProvider limit={2} />);
    fire(() => {
      toast.neutral("n");
      toast.success("s");
    });

    // Measured in the browser: `bg-secondary` on `bg-primary` is 1.05:1 in light and 1.06:1 in dark, so
    // the fill alone renders no visible container at all. The ring is `--color-border-secondary`, the same
    // hairline every outlined Card draws — not a new value.
    const neutral = cardFor("neutral").querySelector<HTMLElement>('span[aria-hidden="true"]');
    const tokens = (neutral?.className ?? "").split(/\s+/);
    expect(tokens).toContain("ring-1");
    expect(tokens).toContain("ring-secondary");
    expect(tokens).toContain("ring-inset");

    const success = cardFor("success").querySelector<HTMLElement>('span[aria-hidden="true"]');
    expect((success?.className ?? "").split(/\s+/)).not.toContain("ring-1");
  });

  it("card surface is the locked floating edge; root/action/close use the CSS-outline focus recipe (no ring-offset)", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Focus check", { actions: [{ label: "Undo", onClick: () => {} }] }));

    const card = screen.getByRole("dialog");
    for (const cls of ["rounded-xl", "bg-primary", "shadow-lg", "ring-1", "ring-inset", "ring-secondary_alt"]) {
      expect(card.className).toContain(cls);
    }
    const action = screen.getByRole("button", { name: "Undo" });
    const close = closeButton();
    for (const el of [card, action, close]) {
      expect(el.className).toContain("outline-focus-ring");
      expect(el.className).toContain("focus-visible:outline-2");
      expect(el.className).toContain("focus-visible:outline-offset-2");
      expect(el.className).not.toContain("ring-offset");
    }
    expect(card.className).not.toContain("border-secondary");
  });

  it("action follows the Button link recipe; close is a ghost square; both pin transition timing", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Recipes", { actions: [{ label: "Undo", onClick: () => {} }] }));

    const action = screen.getByRole("button", { name: "Undo" });
    for (const cls of ["text-sm", "font-semibold", "text-brand-secondary", "hover:text-brand-secondary_hover", "rounded-sm"]) {
      expect(action.className).toContain(cls);
    }
    const close = closeButton();
    // `hover:bg-ghost-hover`, not a ramp stop: the ✕ is a ghost, so its wash steps off the card's
    // own fill (which differs per theme) rather than naming a stop that some host also uses.
    for (const cls of ["text-quaternary", "hover:text-primary", "hover:bg-ghost-hover", "rounded-lg"]) {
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
    fire(() => toast.info("With action", { actions: [{ label: "Retry", onClick }] }));
    expect(within(screen.getByRole("dialog")).getAllByRole("button", { hidden: true })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("an action with href renders a real anchor (and defaults rel for a new tab)", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);

    fire(() => toast.success("Invoice paid", { actions: [{ label: "View invoice", href: "/invoices/8412" }] }));
    const link = screen.getByRole("link", { name: "View invoice" });
    expect(link).toHaveAttribute("href", "/invoices/8412");
    expect(link.tagName).toBe("A");
    // Same link recipe as the button form — the visual must not fork.
    expect(link.className).toContain("text-brand-secondary");
    expect(link.className).toContain("cursor-pointer");
    fire(() => toast.dismiss());

    const onClick = vi.fn();
    fire(() =>
      toast.info("Changelog", {
        actions: [{ label: "Read it", href: "https://base-ui.com", target: "_blank", onClick }],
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
        actions: [{ label: "Read it", href: "https://base-ui.com", target: "_blank", rel: ["noopener", "noreferrer"] }],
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
    fire(() => toast.error("Raw ramp check", { description: "d", actions: [{ label: "Retry", onClick: () => {} }] }));

    const card = cardFor("error");
    expect(card.className).not.toMatch(RAW_RAMP);
    for (const el of card.querySelectorAll("*")) {
      // SVG className is an SVGAnimatedString — read the attribute instead.
      expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });

  it("has no axe violations with an open toast", async () => {
    render(<ToastProvider />);
    fire(() => toast.success("Accessible", { description: "All good.", actions: [{ label: "View", onClick: () => {} }] }));
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("has no axe violations on a card carrying every content slot", async () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("Katherine Moss mentioned you", {
        description: "“can you take a look at the Q3 deck?”",
        meta: "2 mins ago",
        leading: <img src="/a.png" alt="Katherine Moss" />,
        trailing: <span>3</span>,
        addOn: <img src="/deck.png" alt="The Q3 deck cover slide" className="aspect-video" />,
        actions: [{ label: "Dismiss" }, { label: "Reply", variant: "primary", onClick: () => {} }],
      })
    );
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("Toast — neutral type", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("announces politely, like info/success", () => {
    render(<ToastProvider />);
    fire(() => toast.neutral("Release notes are up"));
    // `role="dialog"` = the polite live region; `alertdialog` is the assertive one.
    expect(cardFor("neutral")).toBeInTheDocument();
    expect(document.querySelectorAll('[role="alertdialog"]')).toHaveLength(0);
  });

  it("is reachable from the bare toast() call only via the method, not as the default", () => {
    render(<ToastProvider />);
    fire(() => toast("Plain"));
    // The bare call still defaults to `info` — adding a 5th type must not change that.
    expect(cardFor("info")).toBeInTheDocument();
  });
});

describe("Toast — content slots", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("renders `leading` INSTEAD of the type glyph, and never aria-hidden it", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("Katherine Moss mentioned you", {
        leading: <img src="/a.png" alt="Katherine Moss" />,
      })
    );

    const card = cardFor("neutral");
    // The caller's node is announced — the whole point of the slot policy.
    const avatar = within(card).getByAltText("Katherine Moss");
    expect(avatar).toBeInTheDocument();
    expect(avatar.closest("[aria-hidden='true']")).toBeNull();
    // …and the component's own glyph is gone, not merely hidden behind it.
    expect(card.querySelector("span[aria-hidden='true']")).toBeNull();
  });

  it("keeps the type glyph when `leading` is omitted", () => {
    render(<ToastProvider />);
    fire(() => toast.success("Saved"));
    const circle = cardFor("success").querySelector<HTMLElement>("span[aria-hidden='true']");
    expect(circle).not.toBeNull();
    expect(circle?.querySelector("svg")).not.toBeNull();
  });

  it("renders `meta` next to the title, not pinned to the far edge", () => {
    render(<ToastProvider />);
    fire(() => toast.neutral("Katherine Moss", { meta: "2 mins ago" }));

    const meta = screen.getByText("2 mins ago");
    const tokens = meta.className.split(/\s+/);
    expect(tokens).toContain("text-xs");
    expect(tokens).toContain("text-tertiary");
    expect(tokens).toContain("tabular-nums");

    // The row must NOT be `justify-between`: that pinned the timestamp to the right edge, where it
    // read as a second column, and a wrapping title left it stranded above its own text.
    const row = meta.parentElement as HTMLElement;
    const rowTokens = row.className.split(/\s+/);
    expect(rowTokens).toContain("items-baseline");
    expect(rowTokens).not.toContain("justify-between");
  });

  it("lets a long `meta` truncate rather than squeeze the title", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("Katherine Moss commented on the Q3 revenue consolidation roadmap", {
        meta: "about 2 hours ago, on the shared workbook",
      })
    );

    const meta = screen.getByText("about 2 hours ago, on the shared workbook");
    const tokens = meta.className.split(/\s+/);
    // `shrink-0` was wrong in exactly this case: measured in the browser, a long timestamp took the
    // whole row, squeezed the title to a ~90px column of one-word lines, and ran under the dismiss ✕
    // (the content box is `overflow-hidden`, so it clipped rather than wrapped).
    expect(tokens).toContain("truncate");
    expect(tokens).toContain("min-w-0");
    expect(tokens).not.toContain("shrink-0");
    // The title is the message, so it must be able to give way too.
    expect(screen.getByText(/Katherine Moss commented/).className.split(/\s+/)).toContain("min-w-0");
  });

  it("renders `trailing` on the title row, pushed to the right edge", () => {
    render(<ToastProvider />);
    fire(() => toast.neutral("3 new comments", { trailing: <span data-testid="chip">3</span> }));

    const chip = screen.getByTestId("chip");
    // The caller's node is announced — a count chip that is silent is the exact defect the slot
    // policy exists to prevent.
    expect(chip.closest("[aria-hidden='true']")).toBeNull();
    // `ml-auto` rather than `justify-between` so trailing is the ONLY thing pushed right.
    const slot = chip.parentElement as HTMLElement;
    expect(slot.className.split(/\s+/)).toContain("ml-auto");
  });

  it("shares the title row when `meta` and `trailing` are both set", () => {
    render(<ToastProvider />);
    fire(() => toast.neutral("Deploy finished", { meta: "just now", trailing: <span data-testid="chip">ok</span> }));

    const row = screen.getByText("just now").parentElement as HTMLElement;
    const order = [...row.children].map((el) => el.textContent);
    expect(order).toEqual(["Deploy finished", "just now", "ok"]);
  });

  it("renders `addOn` after the description, in the text column", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("We shipped an update", {
        description: "Check out the new dashboard.",
        addOn: <img src="/release.png" alt="The new dashboard" className="aspect-video" />,
      })
    );

    const img = screen.getByAltText("The new dashboard");
    expect(img).toHaveAttribute("src", "/release.png");
    // The caller's own element, untouched — the component contributes only the block's PLACE.
    expect(img.className.split(/\s+/)).toContain("aspect-video");
    // …and it sits after the description, not before it.
    const wrapper = img.parentElement as HTMLElement;
    const prev = wrapper.previousElementSibling;
    expect(prev?.textContent).toBe("Check out the new dashboard.");
  });

  it("takes any node in `addOn`, not just media", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Uploading", { addOn: <div data-testid="custom">a chart, a diff, anything</div> }));
    expect(screen.getByTestId("custom")).toBeInTheDocument();
  });

  it("centres a title-only card but top-aligns one carrying only `meta`", () => {
    render(<ToastProvider limit={2} />);
    fire(() => toast.info("Bare"));
    expect(cardFor("info").firstElementChild?.className).toContain("items-center");

    act(() => {
      toast.dismiss();
    });
    fire(() => toast.success("With meta", { meta: "just now" }));
    // The old predicate only looked at description + action, so a meta-only card was centred
    // against content taller than the icon.
    expect(cardFor("success").firstElementChild?.className).toContain("items-start");
  });

  it("top-aligns a card carrying only an addOn", () => {
    render(<ToastProvider />);
    fire(() => toast.info("Uploading", { addOn: <div style={{ height: 40 }} /> }));
    expect(cardFor("info").firstElementChild?.className).toContain("items-start");
  });
});

describe("Toast — the action row", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("renders two actions, the primary as a real Button and the default as link-style text", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("Version 1.4.1 is available", {
        actions: [{ label: "Later" }, { label: "Install now", variant: "primary", onClick: () => {} }],
      })
    );

    const secondary = screen.getByRole("button", { name: "Later" });
    const primary = screen.getByRole("button", { name: "Install now" });

    // `secondary` keeps the recipe a single toast action already shipped with — brand text, no box.
    const sTokens = secondary.className.split(/\s+/);
    expect(sTokens).toContain("text-brand-secondary");
    expect(sTokens).toContain("font-semibold");
    expect(sTokens).not.toContain("bg-brand-solid");

    // `primary` is a Button: it carries a fill and a bar height, which the text form never does.
    const pTokens = primary.className.split(/\s+/);
    expect(pTokens).toContain("bg-brand-solid");
    expect(pTokens).toContain("h-9");
  });

  it("preserves array order — secondary first, the UUI convention", () => {
    render(<ToastProvider />);
    fire(() => toast.neutral("Update", { actions: [{ label: "Dismiss" }, { label: "Changelog", variant: "primary", onClick: () => {} }] }));

    const row = screen.getByRole("button", { name: "Dismiss" }).parentElement as HTMLElement;
    const labels = [...row.querySelectorAll("button, a")].map((el) => el.textContent);
    expect(labels).toEqual(["Dismiss", "Changelog"]);
  });

  it("fires each action's handler and dismisses the card", async () => {
    const user = userEvent.setup();
    const onInstall = vi.fn();
    render(<ToastProvider />);
    fire(() => toast.neutral("Update", { actions: [{ label: "Later" }, { label: "Install", variant: "primary", onClick: onInstall }] }));

    await user.click(screen.getByRole("button", { name: "Install" }));
    expect(onInstall).toHaveBeenCalledOnce();
    expect(allCards()).toHaveLength(0);
  });

  it("dismisses on a handler-less action — every action closes the card, so `{ label }` alone is a real row", async () => {
    const user = userEvent.setup();
    render(<ToastProvider />);
    fire(() => toast.neutral("Update", { actions: [{ label: "Later" }] }));

    await user.click(screen.getByRole("button", { name: "Later" }));
    expect(allCards()).toHaveLength(0);
  });

  it("renders an href action as an anchor in both variants, defaulting rel for a new tab", () => {
    render(<ToastProvider limit={2} />);
    fire(() =>
      toast.neutral("Docs", {
        actions: [
          { label: "Read more", href: "https://base-ui.com", target: "_blank" },
          { label: "Open app", href: "/app", variant: "primary" },
        ],
      })
    );

    const text = screen.getByRole("link", { name: "Read more" });
    expect(text.tagName).toBe("A");
    expect(text).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByRole("link", { name: "Open app" }).tagName).toBe("A");
  });

  it("places an action's `leading` node through the shared Slot", () => {
    render(<ToastProvider />);
    fire(() =>
      toast.neutral("Update", {
        actions: [{ label: "Changelog", leading: <svg data-testid="glyph" /> }],
      })
    );
    expect(screen.getByTestId("glyph")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Changelog" })).toBeInTheDocument();
  });
});

/**
 * The countdown fill — the animated element at the bottom of the card.
 *
 * Matched by `.origin-left` rather than by nesting depth: the bar sits two levels down (a card-sized
 * rounded clip, then the 4px track), and a `>` chain here broke the moment that clip was introduced.
 */
const countdownFill = (card: HTMLElement) => card.querySelector<HTMLElement>(":scope .origin-left");

describe("Toast — the auto-dismiss countdown", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("runs for the toast's own duration, with no prop to ask for it", () => {
    render(<ToastProvider />);
    fire(() => toast.success("Changes saved", { duration: 9000 }));

    const bar = countdownFill(cardFor("success"));
    expect(bar).not.toBeNull();
    // The duration is a runtime value, so it arrives as an inline CSS var the keyframe reads.
    expect(bar?.style.getPropertyValue("--toast-countdown")).toBe("9000ms");
  });

  it("falls back to the provider's duration", () => {
    render(<ToastProvider duration={7000} />);
    fire(() => toast.success("Saved"));
    expect(countdownFill(cardFor("success"))?.style.getPropertyValue("--toast-countdown")).toBe("7000ms");
  });

  it("draws no bar on a persistent toast — there is nothing to count down", () => {
    render(<ToastProvider />);
    fire(() => toast.error("Upload failed", { duration: Infinity }));
    expect(countdownFill(cardFor("error"))).toBeNull();
  });

  it("pauses off the same state that pauses the dismiss timer", () => {
    render(<ToastProvider />);
    fire(() => toast.success("Saved"));

    // Base UI marks hover/focus of the viewport `data-expanded` on the root and pauses the timer
    // there; the animation has to pause off the same signal or the bar drains while the card waits.
    const tokens = (countdownFill(cardFor("success"))?.className ?? "").split(/\s+/);
    expect(tokens).toContain("group-data-[expanded]/toast:[animation-play-state:paused]");
    expect(cardFor("success").className.split(/\s+/)).toContain("group/toast");
  });

  it("restarts when `toast.update` resets the timer", () => {
    render(<ToastProvider />);
    const id = fire(() => toast.info("Uploading", { duration: 5000 }));
    const before = countdownFill(cardFor("info"));

    fire(() => toast.update(id, { title: "Still uploading" }));

    // Keyed on `updateKey`, so the fill REMOUNTS — otherwise the bar keeps draining from wherever it
    // had got to while the real deadline has moved.
    expect(countdownFill(cardFor("info"))).not.toBe(before);
  });

  it("clips to the CARD's radius, not its own — a 4px bar cannot hold a 12px corner", () => {
    render(<ToastProvider />);
    fire(() => toast.success("Saved"));

    const fill = countdownFill(cardFor("success")) as HTMLElement;
    const track = fill.parentElement as HTMLElement;
    const clip = track.parentElement as HTMLElement;

    // A border radius clamps to half the box height, so `rounded-b-xl` on the 4px bar rendered as a
    // 2px corner while the card's edge had already swept well inward — both ends stuck out past the
    // curve. The clip therefore has to be a box the CARD's size. Verified at 3× zoom in the browser.
    const clipTokens = clip.className.split(/\s+/);
    expect(clipTokens).toContain("rounded-xl");
    expect(clipTokens).toContain("overflow-hidden");
    expect(clipTokens).toContain("inset-0");
    // …and the bar must NOT try to round itself, which is the thing that did not work.
    expect(track.className.split(/\s+/)).not.toContain("rounded-b-xl");
  });

  it("is hidden from assistive tech — the timer is not information a reader can act on", () => {
    render(<ToastProvider />);
    fire(() => toast.success("Saved"));
    // `closest`, not `parentElement`: what matters is that the bar is INSIDE a hidden subtree, and
    // which element carries the attribute is an implementation detail that already moved once.
    expect(countdownFill(cardFor("success"))?.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("can be switched off app-wide on the provider", () => {
    render(<ToastProvider countdown={false} />);
    fire(() => toast.success("Saved"));
    expect(countdownFill(cardFor("success"))).toBeNull();
  });
});

describe("Toast — update merges the data channel", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("updating ONE field does NOT wipe the card's other content", () => {
    render(<ToastProvider />);
    const id = fire(() =>
      toast.info("Uploading", {
        meta: "just now",
        trailing: <span data-testid="chip">1</span>,
        addOn: <img src="/p.png" alt="Preview" className="aspect-video" />,
        actions: [{ label: "Cancel", onClick: () => {} }],
      })
    );

    fire(() => toast.update(id, { meta: "a moment ago" }));

    // `data` is ONE Base UI field, so an assign-instead-of-merge here would drop the other three.
    expect(screen.getByText("a moment ago")).toBeInTheDocument();
    expect(screen.getByTestId("chip")).toBeInTheDocument();
    expect(screen.getByAltText("Preview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("clears a field when it is passed as undefined explicitly", () => {
    render(<ToastProvider />);
    const id = fire(() =>
      toast.info("Uploading", { addOn: <img src="/p.png" alt="Preview" className="aspect-video" />, actions: [{ label: "Cancel", onClick: () => {} }] })
    );
    expect(screen.getByAltText("Preview")).toBeInTheDocument();

    fire(() => toast.update(id, { type: "success", title: "Upload complete", addOn: undefined }));

    // Presence, not value, is what `dataFor` keys on — so this is a real clear, and the action
    // it did not mention survives.
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(cardFor("success")).toBeInTheDocument();
  });

  it("replaces the action row wholesale when a new one is given", () => {
    render(<ToastProvider />);
    const id = fire(() => toast.info("Uploading", { actions: [{ label: "Cancel", onClick: () => {} }] }));
    fire(() => toast.update(id, { type: "error", title: "Upload failed", actions: [{ label: "Retry", onClick: () => {} }] }));

    // Resolving to `error` makes this a HIGH-priority card, and Base UI keeps those aria-hidden
    // until focused (the announcement rides its own `role="alert"` region) — so a role+name query
    // finds nothing here even though the button is in the DOM. Same reason `closeButton()` exists
    // and the priority test queries `{ hidden: true }`.
    const row = within(cardFor("error")).getAllByRole("button", { hidden: true });
    const labels = row.map((el) => el.textContent);
    expect(labels).toContain("Retry");
    expect(labels).not.toContain("Cancel");
  });

  it("forgets a card's data payload once it closes, so a reused id starts clean", () => {
    render(<ToastProvider />);
    fire(() => toast.info("First", { id: "dedupe", meta: "2 mins ago" }));
    expect(screen.getByText("2 mins ago")).toBeInTheDocument();

    act(() => {
      toast.dismiss("dedupe");
    });
    fire(() => toast.info("Second", { id: "dedupe" }));

    expect(screen.queryByText("2 mins ago")).not.toBeInTheDocument();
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
