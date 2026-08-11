import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { SEMANTIC_COLORS } from "../../lib/color";
import { SeamlessProvider } from "../../lib/seamless";

import { Button } from "./Button";
import { ButtonUtility } from "./ButtonUtility";
import { CloseButton } from "./CloseButton";

describe("Button", () => {
  it("renders its label as a <button>", () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAttribute("type", "button");
  });

  it("resolves variant + size to the expected token classes", () => {
    render(<Button variant="primary">Go</Button>);
    const btn = screen.getByRole("button", { name: "Go" });
    expect(btn.className).toContain("bg-brand-solid");
    expect(btn.className).toContain("text-fg-white");
    expect(btn.className).toContain("h-10"); // md default
  });

  it("applies the lg size geometry", () => {
    render(<Button size="lg">Go</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("h-11");
    expect(btn.className).toContain("rounded-lg"); // uniform 8px control radius (Untitled UI 1:1)
  });

  it("a bare variant keeps its pre-color-axis default tone (DEFAULT_COLOR)", () => {
    // The variant-aware default is the no-regression guarantee of the color axis:
    // brand for primary/link, neutral for the quiet secondary/tertiary.
    render(
      <div>
        <Button variant="secondary">Outlined</Button>
        <Button variant="tertiary">Ghost</Button>
      </div>
    );
    const outlined = screen.getByRole("button", { name: "Outlined" });
    expect(outlined.className).toContain("ring-primary");
    expect(outlined.className).toContain("text-secondary");
    const ghost = screen.getByRole("button", { name: "Ghost" });
    expect(ghost.className).toContain("text-tertiary");
    expect(ghost.className).toContain("hover:bg-secondary");
  });

  it("color='error' recolors each variant to the error roles (variant × color)", () => {
    render(
      <div>
        <Button variant="secondary" color="error">
          Outlined
        </Button>
        <Button variant="tertiary" color="error">
          Ghost
        </Button>
        <Button variant="link" color="error">
          Link
        </Button>
      </div>
    );
    const outlined = screen.getByRole("button", { name: "Outlined" });
    expect(outlined.className).toContain("text-error-primary");
    expect(outlined.className).toContain("ring-error_subtle");
    expect(outlined.className).toContain("shadow-skeuomorphic");
    expect(outlined.className).toContain("outline-focus-ring-error");
    const ghost = screen.getByRole("button", { name: "Ghost" });
    expect(ghost.className).toContain("hover:bg-error-primary");
    const link = screen.getByRole("button", { name: "Link" });
    expect(link.className).toContain("text-error-primary");
    expect(link.className).not.toContain("h-10"); // links have no box
  });

  it("color='neutral' on a link is the boxless gray link (the old link-gray)", () => {
    render(
      <Button variant="link" color="neutral">
        Learn more
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Learn more" });
    expect(btn.className).toContain("text-tertiary");
    expect(btn.className).not.toContain("h-10");
    // The label span carries the fade-in underline. Its hover colour is `currentColor` for EVERY
    // tone — the line inherits the label, exactly as the glyph does, so it follows the label's own
    // hover step instead of restating a ramp. UUI pins a lighter decoration for gray and brand; we
    // deliberately do not, which is the one thing this pair of assertions is guarding.
    const label = screen.getByText("Learn more");
    expect(label.className).toContain("decoration-transparent");
    expect(label.className).toContain("group-hover:decoration-current");
  });

  it("primary color=success/warning/info fill the AA-safe solids with a white label", () => {
    render(
      <div>
        <Button color="success">Save</Button>
        <Button color="warning">Warn</Button>
        <Button color="info">Info</Button>
      </div>
    );
    expect(screen.getByRole("button", { name: "Save" }).className).toContain("bg-success-solid");
    expect(screen.getByRole("button", { name: "Warn" }).className).toContain("bg-warning-solid");
    const info = screen.getByRole("button", { name: "Info" });
    expect(info.className).toContain("bg-utility-blue-600");
    expect(info.className).toContain("text-fg-white");
  });

  /* A glyph INHERITS the label — no icon tint at any variant. This asserts the ABSENCE, because the
   * thing that regresses is someone re-adding a `[&_svg]:text-*` layer: UUI ships one (an icon one
   * ramp step lighter than the label, plus `white/60` over a solid fill) and it is the obvious thing
   * to reach for. The only `[&_svg]` classes a Button may carry are geometry and the transition. */
  it("gives a glyph no colour of its own — it inherits the label, at every variant", () => {
    render(
      <div>
        <Button variant="secondary">Gray</Button>
        <Button variant="primary">Solid</Button>
        <Button variant="link">Brand</Button>
      </div>
    );
    for (const name of ["Gray", "Solid", "Brand"]) {
      const tinted = screen
        .getByRole("button", { name })
        .className.split(" ")
        .filter((c) => /^(hover:)?\[&_svg\]:text-/.test(c));
      expect(tinted, `${name} button tints its glyph`).toEqual([]);
    }
  });

  it("wraps the box-variant label in a px-0.5 span; noTextPadding drops it; links never get it", () => {
    render(
      <div>
        <Button>Padded</Button>
        <Button noTextPadding>Tight</Button>
        <Button variant="link">Linky</Button>
      </div>
    );
    expect(screen.getByText("Padded").className).toContain("px-0.5");
    expect(screen.getByText("Tight").className).not.toContain("px-0.5");
    expect(screen.getByText("Linky").className).not.toContain("px-0.5");
  });

  it("iconOnly renders a square button and keeps the label as sr-only text", () => {
    render(
      <Button iconOnly aria-label="Settings" leading={<svg data-testid="icon" />}>
        Settings
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Settings" });
    expect(btn.className).toContain("w-10");
    expect(screen.getByText("Settings")).toHaveClass("sr-only");
  });

  it("loading sets aria-busy and disables the button", () => {
    render(<Button loading>Save</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("loading keeps full opacity, hides content invisibly, and centers the spinner (UUI default)", () => {
    const { container } = render(
      <Button loading leading={<svg data-testid="lead" />} trailing={<svg data-testid="trail" />}>
        Save
      </Button>
    );
    const btn = screen.getByRole("button");
    expect(btn).toHaveAttribute("data-loading");
    expect(btn.className).toContain("pointer-events-none");
    expect(btn.className).not.toContain("disabled:opacity-50"); // no faded loading state
    // content stays in the DOM (width-stable) but invisible
    expect(screen.getByText("Save").className).toContain("invisible");
    expect(screen.getByTestId("lead").parentElement?.className).toContain("invisible");
    expect(screen.getByTestId("trail").parentElement?.className).toContain("invisible");
    /* spinner: an absolutely centered `LoaderCircleIcon` spun by `animate-spin`. The class is
     * asserted because it is the whole animation — the catalogue glyph is a static arc, unlike the
     * two-layer house spinner it replaced, which spun its arc against a dimmed track internally. */
    const spinner = container.querySelector("svg.absolute");
    expect(spinner).not.toBeNull();
    expect(spinner?.getAttribute("class")?.split(/\s+/)).toContain("animate-spin");
  });

  it("showTextWhileLoading keeps the label visible with an inline spinner and drops the icons", () => {
    const { container } = render(
      <Button loading showTextWhileLoading leading={<svg data-testid="lead" />}>
        Saving
      </Button>
    );
    expect(screen.getByText("Saving").className).not.toContain("invisible");
    expect(screen.queryByTestId("lead")).toBeNull();
    expect(container.querySelector("svg.absolute")).toBeNull(); // spinner is in-flow
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("fires onClick when enabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Tap</Button>);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire onClick while loading (disabled)", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Tap
      </Button>
    );
    await user.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("render-prop polymorphism renders the given element (anchor)", () => {
    render(<Button render={<a href="/docs" />}>Docs</Button>);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/docs");
    expect(link.className).toContain("bg-brand-solid"); // styling still applied
  });

  it("warns in dev when iconOnly has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Button iconOnly leading={<svg />}>
        X
      </Button>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("iconOnly"));
    warn.mockRestore();
  });

  it("has no axe violations (default + disabled)", async () => {
    const { container } = render(
      <div>
        <Button>Enabled</Button>
        <Button disabled>Disabled</Button>
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("ButtonUtility", () => {
  it("renders a compact utility button named by its tooltip", () => {
    render(<ButtonUtility icon={<svg data-testid="icon" />} tooltip="Copy" />);
    const btn = screen.getByRole("button", { name: "Copy" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("p-1.5");
    expect(btn.className).toContain("rounded-md"); // UUI 6px utility corner
    expect(btn.className).toContain("shadow-skeuomorphic"); // secondary default
    expect(btn.className).toContain("[&_svg]:size-5"); // sm default
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("supports the tertiary ghost + xs size", () => {
    render(<ButtonUtility variant="tertiary" size="xs" icon={<svg />} tooltip="Edit" />);
    const btn = screen.getByRole("button", { name: "Edit" });
    expect(btn.className).not.toContain("shadow-skeuomorphic");
    expect(btn.className).toContain("text-fg-quaternary");
    expect(btn.className).toContain("[&_svg]:size-4");
  });

  it("an explicit aria-label overrides the tooltip-derived name", () => {
    render(<ButtonUtility icon={<svg />} tooltip="Copy" aria-label="Copy invite link" />);
    expect(screen.getByRole("button", { name: "Copy invite link" })).toBeInTheDocument();
  });

  /* `variant` owns the BOX and `color` the GLYPH, so a destructive utility button is a ghost with a
   * red mark rather than a red box. Both halves of the pair are asserted: the hover step is not
   * polish — success/warning at rest measure 2.95–2.97 over `bg-ghost-hover`, i.e. under §1.4.11's
   * 3:1 at the exact moment the pointer is on the control. */
  it("tints only the glyph, leaving the box to the variant", () => {
    render(<ButtonUtility variant="tertiary" color="error" icon={<svg />} tooltip="Delete" />);
    const classes = screen.getByRole("button", { name: "Delete" }).className.split(/\s+/);
    expect(classes).toContain("text-fg-error-primary");
    expect(classes).toContain("hover:text-fg-error-primary_hover");
    // The box is untouched — still the ghost's wash, no tone fill and no tone ring.
    expect(classes).toContain("hover:bg-ghost-hover");
    expect(classes.some((c) => /^(bg|ring)-.*error/.test(c))).toBe(false);
  });

  it("gives every semantic tone a distinct glyph pair", () => {
    const emitted = SEMANTIC_COLORS.map((color) => {
      const { unmount } = render(<ButtonUtility color={color} icon={<svg />} tooltip={color} />);
      const classes = screen.getByRole("button", { name: color }).className.split(/\s+/);
      const rest = classes.find((c) => c.startsWith("text-"))!;
      const hover = classes.find((c) => c.startsWith("hover:text-"))!;
      unmount();
      return `${rest} ${hover}`;
    });
    expect(emitted.every(Boolean)).toBe(true);
    expect(new Set(emitted).size).toBe(SEMANTIC_COLORS.length);
  });

  /* The colour axis was added by SPLITTING the glyph out of `VARIANT`, so the untoned default has to
   * emit exactly what it emitted before — that is what keeps all 34 existing call sites, and their
   * pixel baselines, from moving. */
  it("defaults to the resting icon gray, unchanged, on both variants", () => {
    render(
      <>
        <ButtonUtility variant="secondary" icon={<svg />} tooltip="Sec" />
        <ButtonUtility variant="tertiary" icon={<svg />} tooltip="Ter" />
      </>
    );
    for (const name of ["Sec", "Ter"]) {
      const classes = screen.getByRole("button", { name }).className.split(/\s+/);
      expect(classes).toContain("text-fg-quaternary");
      expect(classes).toContain("hover:text-fg-quaternary_hover");
    }
  });

  it("warns in dev when neither tooltip nor aria-label is given", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<ButtonUtility icon={<svg />} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("ButtonUtility"));
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<ButtonUtility icon={<svg />} tooltip="Copy" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** The label span is the button's only child span in the non-iconOnly, non-loading case. */
const labelOf = (name: string) => screen.getByRole("button", { name }).querySelector("span") as HTMLElement;

describe("Button — overflow", () => {
  it('defaults to "truncate": the label span clips, but the ROOT never gains min-w-0', () => {
    render(<Button>Save changes</Button>);
    const btn = screen.getByRole("button", { name: "Save changes" });
    expect(labelOf("Save changes").className).toContain("truncate");
    expect(btn.className).toContain("whitespace-nowrap");
    // The load-bearing half of the default: `min-w-0` would let every button shrink below its
    // content in a flex row and ellipsize labels in any merely-tight row. Bounded callers opt in.
    expect(btn.className).not.toContain("min-w-0");
  });

  it('"wrap" drops nowrap, releases the fixed height to min-h + padding, and left-aligns', () => {
    render(<Button overflow="wrap">Save changes</Button>);
    const btn = screen.getByRole("button", { name: "Save changes" });
    expect(btn.className).not.toContain("whitespace-nowrap");
    // h-10 must be GONE, not merely accompanied by min-h-10 — a second line would overflow it.
    // classList, not a substring: "h-10 " is also a substring of "min-h-10 ".
    expect(btn.classList.contains("h-10")).toBe(false);
    expect(btn.classList.contains("h-auto")).toBe(true);
    expect(btn.className).toContain("min-h-10");
    expect(btn.className).toContain("py-2.5");
    const label = labelOf("Save changes");
    expect(label.className).toContain("break-words");
    expect(label.className).toContain("text-left");
    expect(label.className).not.toContain("truncate");
  });

  it('"wrap" picks the padding that reproduces each size’s fixed height', () => {
    // (height − line-height) / 2; text-sm is 20px through md, text-md is 24px at lg/xl.
    for (const [size, minH, py] of [
      ["xs", "min-h-8", "py-1.5"],
      ["sm", "min-h-9", "py-2"],
      ["lg", "min-h-11", "py-2.5"],
      ["xl", "min-h-12", "py-3"],
    ] as const) {
      const { unmount } = render(
        <Button size={size} overflow="wrap">
          Go
        </Button>
      );
      const cls = screen.getByRole("button", { name: "Go" }).className;
      expect(cls, size).toContain(minH);
      expect(cls, size).toContain(py);
      unmount();
    }
  });

  it('"visible" keeps nowrap and adds no clipping — the pre-union behaviour, now opt-in', () => {
    render(<Button overflow="visible">Save changes</Button>);
    const btn = screen.getByRole("button", { name: "Save changes" });
    expect(btn.className).toContain("whitespace-nowrap");
    expect(labelOf("Save changes").className).not.toContain("truncate");
  });

  it("iconOnly pins to visible — a sr-only label must not get truncate/min-w-0 on a square box", () => {
    render(<Button iconOnly aria-label="Add" leading={<svg />} overflow="truncate" />);
    const btn = screen.getByRole("button", { name: "Add" });
    expect(btn.className).not.toContain("min-w-0");
    expect(btn.querySelector("span.sr-only")?.className).not.toContain("truncate");
  });

  it("link variant wraps without a height release (it has no fixed height to release)", () => {
    render(
      <Button variant="link" overflow="wrap">
        Read more
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Read more" });
    expect(btn.className).not.toContain("whitespace-nowrap");
    expect(btn.className).not.toContain("min-h-");
  });
});

describe("Button — seamless", () => {
  it("drops its own box (radius/shadow/ring/bg) so it can sit flush in an addon", () => {
    render(
      <Button variant="secondary" seamless>
        Copy
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Copy" });
    expect(btn.className).toContain("rounded-none");
    expect(btn.className).toContain("shadow-none");
    expect(btn.className).toContain("ring-0");
    expect(btn.className).toContain("bg-transparent");
    // never emits the OUTSET focus outline (the source of the lingering-3px-outline bug)
    expect(btn.className).not.toContain("focus-visible:outline-offset-2");
  });

  it("standalone seamless keeps a visible INSET focus ring (never focus-invisible)", () => {
    render(
      <Button variant="secondary" seamless>
        Copy
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Copy" });
    expect(btn.className).toContain("focus-visible:-outline-offset-2");
  });

  it("inside a host slot it fills the height, drops its box, and defers focus to the host", () => {
    render(
      <SeamlessProvider value={{ side: "trailing", size: "lg" }}>
        <Button variant="secondary" iconOnly seamless leading={<svg />} aria-label="Copy" />
      </SeamlessProvider>
    );
    const btn = screen.getByRole("button", { name: "Copy" });
    expect(btn.className).toContain("self-stretch");
    expect(btn.className).toContain("outline-hidden"); // host owns the focus ring in-slot
    expect(btn.className).not.toContain("focus-visible:-outline-offset-2");
    // the divider + bleed are the HOST slot's job, NOT the (position:relative) button — else the
    // divider would paint over the field's inset outline. See the Input integration test.
    expect(btn.className).not.toContain("border-l");
    expect(btn.className).not.toContain("-mr-3.5");
  });

  it("in a slot it ADOPTS the field size (from context), not its own default, so it matches the input at every size", () => {
    // No explicit `size` on the button (default md) — the lg slot must win → w-11, not w-10.
    const { rerender } = render(
      <SeamlessProvider value={{ side: "trailing", size: "lg" }}>
        <Button variant="secondary" iconOnly seamless leading={<svg />} aria-label="Copy" />
      </SeamlessProvider>
    );
    expect(screen.getByRole("button", { name: "Copy" }).className).toContain("w-11");
    rerender(
      <SeamlessProvider value={{ side: "trailing", size: "sm" }}>
        <Button variant="secondary" iconOnly seamless leading={<svg />} aria-label="Copy" />
      </SeamlessProvider>
    );
    expect(screen.getByRole("button", { name: "Copy" }).className).toContain("w-9");
  });
});

describe("CloseButton", () => {
  it("renders a square dismiss button with the built-in X glyph and default name", () => {
    const { container } = render(<CloseButton />);
    const btn = screen.getByRole("button", { name: "Close" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("size-9"); // sm default
    expect(btn.className).toContain("rounded-lg"); // UUI 8px corner
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("scales through the size map and accepts a custom label", () => {
    render(<CloseButton size="lg" label="Dismiss banner" />);
    const btn = screen.getByRole("button", { name: "Dismiss banner" });
    expect(btn.className).toContain("size-11");
    expect(btn.className).toContain("[&_svg]:size-6");
  });

  it("dark theme uses the constant-white treatment", () => {
    render(<CloseButton theme="dark" />);
    const btn = screen.getByRole("button", { name: "Close" });
    expect(btn.className).toContain("text-white/70");
    expect(btn.className).toContain("hover:bg-white/20");
  });

  it("fires onClick and supports disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<CloseButton onClick={onClick} />);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<CloseButton onClick={onClick} disabled />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(<CloseButton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Button — a caller's composed node keeps its own icon size", () => {
  it("caps the slot by DIRECT child, and the shell carries no blanket svg size rule", () => {
    // The shell used to carry `[&_svg]:size-5`. Tailwind emits `[&_svg]:size-4` and `:size-5`
    // adjacently, so two equal-specificity descendant rules are decided by class-EMISSION ORDER,
    // not DOM proximity — the outer rule therefore beat a nested owner's own smaller one. A
    // `<Badge seamless>` chip in a Button slot had its 12px glyph rendered at 20px, blowing the
    // chip's line box open.
    const { container } = render(
      <Button
        leading={
          <span data-testid="composed">
            <svg />
          </span>
        }
      >
        Inbox
      </Button>
    );

    const shell = container.querySelector("button")!;
    expect(shell.className).not.toMatch(/\[&_svg\]:size-/);

    // The cap lives on the slot wrapper, and only reaches a DIRECT child svg.
    const slot = screen.getByTestId("composed").parentElement!;
    expect(slot.className).toContain("[&>svg]:size-5");
  });

  it("still sizes a bare icon the caller passes", () => {
    // The auto-size affordance for a plain <svg> (AGENTS §4) must survive the move.
    render(<Button leading={<svg data-testid="bare" />}>Save</Button>);
    expect(screen.getByTestId("bare").parentElement!.className).toContain("[&>svg]:size-5");
  });

  it("sizes the xs step to 16px, not 20px", () => {
    render(
      <Button size="xs" leading={<svg data-testid="xs-icon" />}>
        Tiny
      </Button>
    );
    expect(screen.getByTestId("xs-icon").parentElement!.className).toContain("[&>svg]:size-4");
  });
});

const classesOf = (name: string) => screen.getByRole("button", { name }).className.split(/\s+/);

describe("Button — `seamless` on a fill-coupled variant", () => {
  it("drops `primary`'s on-fill foreground, which the box recipe never conflicted with", () => {
    // `seamless` strips the box, and `bg-transparent` beats `bg-brand-solid` because they conflict.
    // `text-fg-white` conflicts with NOTHING in the box recipe, so it survived the fill it
    // depends on — a near-white label on the field's white background, on the DEFAULT variant.
    // Asserting the resolved class list is asserting the real mechanism here: the defect was a
    // class surviving `cn()`'s merge, not a layout the environment would have to render.
    render(<Button seamless>Browse</Button>);
    const cls = classesOf("Browse");
    expect(cls).not.toContain("text-fg-white");
    expect(cls).not.toContain("[&_svg]:text-fg-white/60");
    expect(cls).toContain("text-inherit");
  });

  it("neutralises the skeuomorphic gloss and the loading fill", () => {
    // The `before:` gloss drew a `rounded-[7px]` bordered box INSIDE a control whose whole contract
    // is "no box", and `data-[loading]:bg-*` is a different modifier from `bg-*`, so the fill came
    // back the moment the button went into its loading state — on every variant.
    render(<Button seamless>Browse</Button>);
    expect(classesOf("Browse")).toContain("before:hidden");
    expect(classesOf("Browse")).toContain("data-[loading]:bg-transparent");
    expect(classesOf("Browse")).not.toContain("data-[loading]:bg-brand-solid_hover");
  });

  it("leaves `secondary` — the shipped add-on look — its own foreground", () => {
    // Only variants whose foreground is coupled to their own fill get the inherit treatment; the
    // verified secondary add-on must render exactly as before.
    render(
      <Button seamless variant="secondary">
        Pick
      </Button>
    );
    const cls = classesOf("Pick");
    expect(cls).toContain("text-secondary");
    expect(cls).not.toContain("text-inherit");
  });

  it("changes nothing when not seamless", () => {
    render(<Button>Save</Button>);
    const cls = classesOf("Save");
    expect(cls).toContain("text-fg-white");
    expect(cls).not.toContain("before:hidden");
  });
});
