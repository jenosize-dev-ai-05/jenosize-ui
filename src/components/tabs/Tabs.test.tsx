import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";

import { Tabs, type TabItem } from "./Tabs";

/** Fixed three-tab harness — Overview (default), Members (trailing count Badge), Billing (disabled).
 *  The Members tab carries `ariaLabel` because its count chip is ANNOUNCED (slots never hide the
 *  caller's node — `docs/slot-policy.md`), so the composed name would be the run-together
 *  "Members8"; this is the pattern the policy tells callers to use. The raw composed name is
 *  locked by its own test below. */
function Harness({ variant, onValueChange }: { variant?: "underline" | "pill"; onValueChange?: (value: string) => void }) {
  const items: TabItem[] = [
    { value: "overview", label: "Overview", content: "Overview content" },
    {
      value: "members",
      label: "Members",
      ariaLabel: "Members, 8 people",
      trailing: (
        <Badge seamless shape="pill" size="sm">
          8
        </Badge>
      ),
      content: "Members content",
    },
    { value: "billing", label: "Billing", disabled: true, content: "Billing content" },
  ];
  return <Tabs aria-label="Sections" defaultValue="overview" variant={variant} onValueChange={onValueChange} items={items} />;
}

describe("Tabs", () => {
  it("renders a named tablist; the default tab is selected and only its panel is shown", () => {
    render(<Harness />);
    expect(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Overview content");
    expect(screen.queryByText("Members content")).not.toBeInTheDocument();
  });

  it("clicking a tab activates it and swaps the visible panel", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    await user.click(screen.getByRole("tab", { name: "Members, 8 people" }));

    expect(onValueChange).toHaveBeenCalledWith("members", expect.anything());
    expect(screen.getByRole("tab", { name: "Members, 8 people" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Members content");
    expect(screen.queryByText("Overview content")).not.toBeInTheDocument();
  });

  it("arrow keys move the active tab (activateOnFocus) and never land on the disabled tab", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab(); // roving tabindex → focuses the selected (Overview) tab
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Members, 8 people" })).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowRight}"); // next enabled tab is Billing (disabled) → skipped
    expect(screen.queryByText("Billing content")).not.toBeInTheDocument();
  });

  it("a disabled tab is marked, skipped, and non-interactive", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    const billing = screen.getByRole("tab", { name: "Billing" });
    expect(billing).toHaveAttribute("data-disabled");
    expect(billing.className).toContain("data-[disabled]:opacity-50");

    await user.click(billing);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByText("Billing content")).not.toBeInTheDocument();
  });

  it("resolves the fixed states to semantic token classes (no raw ramp)", () => {
    render(<Harness variant="underline" />);
    const tab = screen.getByRole("tab", { name: "Overview" });

    // semibold at every state (no weight-change reflow), outset outline focus, brand active color
    expect(tab.className).toContain("font-semibold");
    expect(tab.className).toContain("outline-focus-ring");
    expect(tab.className).toContain("focus-visible:outline-2");
    expect(tab.className).toContain("data-[active]:text-brand-secondary");
    // motion pinned to the house recipe (Button/Checkbox/Radio parity), not the Tailwind default
    expect(tab.className).toContain("transition-colors");
    expect(tab.className).toContain("duration-100");
    expect(tab.className).toContain("ease-linear");
    // hover moves ONE ramp step (fg-muted -> fg-secondary), never all the way to text-primary
    expect(tab.className).toContain("enabled:not-data-[active]:hover:text-secondary");
    expect(tab.className).not.toContain("hover:text-primary ");
    // disabled fades via opacity (keeps the label color), not a gray swap
    expect(tab.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(tab.className).toContain("data-[disabled]:opacity-50");
    expect(tab.className).not.toContain("text-fg-disabled");
    // no raw ramp stops leaked through the semantic layer
    expect(tab.className).not.toMatch(/(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("steps the icon 16px → 20px → 20px and text sm → sm → md across the three sizes", () => {
    const items: TabItem[] = [{ value: "a", label: "A", leading: <svg data-testid="i" />, content: "A content" }];
    const { rerender } = render(<Tabs aria-label="Sizes" defaultValue="a" size="sm" items={items} />);
    // The bare-`<svg>` cap lives on the SLOT in DIRECT-CHILD form (`[&>svg]`), never as a blanket
    // `[&_svg]` on the tab — a descendant rule there resizes svgs nested inside a composed node.
    let slot = screen.getByTestId("i").parentElement!;
    expect(slot.className).toContain("[&>svg]:size-4"); // sm → 16px icon
    expect(screen.getByRole("tab", { name: "A" }).className).toContain("text-sm");
    expect(screen.getByRole("tab", { name: "A" }).className).not.toContain("[&_svg]:size-");

    rerender(<Tabs aria-label="Sizes" defaultValue="a" size="md" items={items} />);
    slot = screen.getByTestId("i").parentElement!;
    expect(slot.className).toContain("[&>svg]:size-5"); // md → 20px icon
    expect(screen.getByRole("tab", { name: "A" }).className).toContain("text-sm");

    rerender(<Tabs aria-label="Sizes" defaultValue="a" size="lg" items={items} />);
    slot = screen.getByTestId("i").parentElement!;
    expect(slot.className).toContain("[&>svg]:size-5"); // lg → 20px icon
    expect(screen.getByRole("tab", { name: "A" }).className).toContain("text-md"); // lg → 16px text
  });

  it("`fitted` releases the flex min-width floor and truncates the label, so equal width survives an overflow", () => {
    const items: TabItem[] = [
      { value: "a", label: "A very long tab label", leading: <svg data-testid="lead" />, content: "A content" },
      { value: "b", label: "B", content: "B content" },
    ];
    const { rerender } = render(<Tabs aria-label="Fit" defaultValue="a" items={items} />);

    // Unfitted: content width, no shrink, no ellipsis.
    let tab = screen.getByRole("tab", { name: /A very long tab label/ });
    expect(tab.className).not.toContain("flex-1");
    expect(tab.className).not.toContain("min-w-0");
    expect(screen.queryByText("A very long tab label")?.className ?? "").not.toContain("truncate");

    rerender(<Tabs aria-label="Fit" defaultValue="a" items={items} fitted />);
    tab = screen.getByRole("tab", { name: /A very long tab label/ });
    // `flex-1` alone is NOT enough: a flex item's automatic minimum size floors it at its own
    // min-content width, and the label is `whitespace-nowrap` — so on an already-overflowing strip
    // there is no free space to distribute and `fitted` renders identically to an unfitted strip.
    // `min-w-0` + a truncating label is what makes equal width a guarantee rather than a hint.
    expect(tab.className).toContain("flex-1");
    expect(tab.className).toContain("min-w-0");
    expect(screen.getByText("A very long tab label").className).toContain("truncate");
    // Only the label gives — the slot stays shrink-0, so an icon/count chip is never squeezed.
    expect(screen.getByTestId("lead").parentElement!.className).toContain("shrink-0");

    // Vertical shares the column's HEIGHT, so the width floor and the ellipsis stay off.
    rerender(<Tabs aria-label="Fit" defaultValue="a" items={items} fitted orientation="vertical" />);
    tab = screen.getByRole("tab", { name: /A very long tab label/ });
    expect(tab.className).toContain("flex-1");
    expect(tab.className).not.toContain("min-w-0");
    expect(screen.getByText("A very long tab label").className).not.toContain("truncate");
  });

  it("a <Badge seamless> in the trailing slot inherits the TAB's color (no color of its own)", () => {
    render(<Harness />);

    const badge = screen.getByText("8");
    // The slot does NOT hide it: a count is real information, so the chip is reachable by AT and
    // joins the composed name (see the accessible-name test below).
    expect(badge.parentElement).not.toHaveAttribute("aria-hidden");
    // `seamless` = the fill/hairline derive from the INHERITED text color, so the chip tracks
    // whatever the tab tints itself (idle fg-muted → brand on `underline`, fg on `pill`).
    expect(badge.className).toContain("text-inherit");
    expect(badge.className).toContain("bg-current/10");
    expect(badge.className).toContain("ring-current/20");
    // …and it never carries a token color pair of its own (that is the host's job now)
    expect(badge.className).not.toContain("bg-utility-neutral-50");
    expect(badge.className).not.toContain("text-utility-neutral-700");
  });

  it("the tab itself carries the color the seamless chip inherits — brand on underline, fg on pill", () => {
    const { rerender } = render(<Harness />);
    const underline = screen.getByRole("tab", { name: "Members, 8 people" }).className;
    expect(underline).toContain("text-tertiary");
    expect(underline).toContain("data-[active]:text-brand-secondary");

    rerender(<Harness variant="pill" />);
    const pill = screen.getByRole("tab", { name: "Members, 8 people" }).className;
    expect(pill).toContain("text-tertiary");
    expect(pill).toContain("data-[active]:text-primary");
  });

  it("the slots never hide the caller's node; a bare <svg> still contributes no name", () => {
    const items: TabItem[] = [
      { value: "home", label: "Home", leading: <svg data-testid="lead" />, trailing: <svg data-testid="trail" />, content: "Home content" },
    ];
    render(<Tabs aria-label="Nav" defaultValue="home" items={items} />);
    // `aria-hidden` on the slot would be a ONE-WAY DOOR — a caller could not un-hide a count chip
    // from inside it. Decorative nodes stay silent on their own: a bare `<svg>` has no accessible
    // name, so the tab is still just "Home".
    expect(screen.getByTestId("lead").parentElement).not.toHaveAttribute("aria-hidden");
    expect(screen.getByTestId("trail").parentElement).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("tab", { name: "Home" })).toHaveAccessibleName("Home");
  });

  it("a trailing count chip JOINS the composed accessible name, and `ariaLabel` overrides it", () => {
    const items: TabItem[] = [
      {
        value: "members",
        label: "Members",
        trailing: (
          <Badge seamless shape="pill" size="sm">
            8
          </Badge>
        ),
        content: "Members content",
      },
    ];
    const { rerender } = render(<Tabs aria-label="Nav" defaultValue="members" items={items} />);
    // No `ariaLabel`: the count is announced as part of the tab (adjacent inline text, so the
    // composed name runs together — which is exactly why `ariaLabel` exists).
    expect(screen.getByRole("tab", { name: "Members8" })).toBeInTheDocument();

    // `ariaLabel` wins even though the tab HAS a label (not just for icon-only tabs).
    rerender(<Tabs aria-label="Nav" defaultValue="members" items={[{ ...items[0]!, ariaLabel: "Members, 8 people" }]} />);
    expect(screen.getByRole("tab", { name: "Members, 8 people" })).toBeInTheDocument();
  });

  it("an icon-only tab (no label) takes its accessible name from `ariaLabel`", () => {
    const items: TabItem[] = [{ value: "home", ariaLabel: "Home", leading: <svg data-testid="lead" />, content: "Home content" }];
    render(<Tabs aria-label="Icon nav" defaultValue="home" items={items} />);
    expect(screen.getByRole("tab", { name: "Home" })).toBeInTheDocument();
  });

  it("keepMounted keeps a hidden panel in the DOM (per-item override)", () => {
    const items: TabItem[] = [
      { value: "a", label: "A", content: "Panel A" },
      { value: "b", label: "B", keepMounted: true, content: "Panel B" },
    ];
    render(<Tabs aria-label="Kept" defaultValue="a" items={items} />);
    // B is inactive but keepMounted → its content stays rendered (just hidden)
    expect(screen.getByText("Panel B")).toBeInTheDocument();
  });

  it("a lazy `content` function is not evaluated until the panel activates", async () => {
    const user = userEvent.setup();
    const renderB = vi.fn(() => "Panel B");
    const items: TabItem[] = [
      { value: "a", label: "A", content: "Panel A" },
      { value: "b", label: "B", content: renderB },
    ];
    render(<Tabs aria-label="Lazy" defaultValue="a" items={items} />);
    expect(renderB).not.toHaveBeenCalled();

    await user.click(screen.getByRole("tab", { name: "B" }));
    expect(renderB).toHaveBeenCalled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel B");
  });

  it("renders a strip-only nav (no panels) when every item omits `content`", () => {
    const items: TabItem[] = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ];
    render(<Tabs aria-label="Nav only" defaultValue="a" items={items} />);
    expect(screen.getByRole("tablist", { name: "Nav only" })).toBeInTheDocument();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it("warns in dev when the tablist has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Tabs defaultValue="a" items={[{ value: "a", label: "A", content: "A content" }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("aria-label"));
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Tabs — the initial tab is never a disabled one", () => {
  it("opens on the first ENABLED tab when no `defaultValue` is given", () => {
    // Base UI ships a "first enabled tab" default, but it is keyed on `defaultValue === undefined`
    // and this wrapper always passed an explicit `items[0].value` — so the default could never run
    // and a disabled first tab opened selected, panel showing, unable to be clicked away from.
    render(
      <Tabs
        aria-label="Sections"
        items={[
          { value: "archive", label: "Archive", disabled: true, content: <p>Archived items</p> },
          { value: "active", label: "Active", content: <p>Live items</p> },
        ]}
      />
    );
    expect(screen.getByRole("tab", { name: "Active" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Archive" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("Live items")).toBeInTheDocument();
  });

  it("still honours an explicit `defaultValue`, disabled or not", () => {
    // The caller asked for it; the type allows it, and overriding would be the component deciding
    // it knows better. Only the FALLBACK is opinionated.
    render(
      <Tabs
        aria-label="Sections"
        defaultValue="archive"
        items={[
          { value: "archive", label: "Archive", disabled: true, content: <p>Archive panel</p> },
          { value: "active", label: "Active", content: <p>Active panel</p> },
        ]}
      />
    );
    expect(screen.getByRole("tab", { name: "Archive" })).toHaveAttribute("aria-selected", "true");
  });
});

/* Class assertions here split on whitespace and compare TOKENS: `toContain("sticky")` is a
   substring test, and every one of these classes contains another as a substring
   (`top-[…]` ⊂ nothing, but `flex` ⊂ `flex-col`, `z-4` ⊂ nothing, `sticky` ⊂ nothing today and
   `sticky-top` tomorrow), which is how a size-ladder assertion once passed wrong AND failed right
   in the same file. */
const tokens = (el: Element | null | undefined) => (el?.className ?? "").split(/\s+/).filter(Boolean);

/** The three elements the sticky contract is spread across: wrapper › strip chrome › tablist. */
function stripChain() {
  const list = screen.getByRole("tablist");
  return { list, chrome: list.parentElement, above: list.parentElement?.parentElement };
}

describe("Tabs — the strip's overflow stays DETECTABLE", () => {
  const MANY: TabItem[] = Array.from({ length: 12 }, (_, i) => ({ value: `t${i}`, label: `Tab number ${i}`, content: `Panel ${i}` }));

  // `useScrollFade` decides to clip from a measurement of this element's own box, so the box must
  // never be floored at its CONTENT size — where the list is a flex item (every `pill` track is
  // `inline-flex`), `min-width: auto` did exactly that: box === scrollWidth, "no overflow", no clip,
  // and the tabs spilled into the nearest scrollable ancestor, sliding the whole panel sideways.
  // Measured in Chromium: unclipped pill list box 1337px (=content) without `min-w-0`, 792px with it.
  it.each([
    ["underline", "horizontal", "min-w-0"],
    ["pill", "horizontal", "min-w-0"],
    ["underline", "vertical", "min-h-0"],
    ["pill", "vertical", "min-h-0"],
  ] as const)("%s · %s releases the automatic minimum size (%s)", (variant, orientation, cls) => {
    render(<Tabs aria-label="Overflowing" variant={variant} orientation={orientation} items={MANY} />);
    expect(tokens(screen.getByRole("tablist"))).toContain(cls);
  });
});

describe("Tabs — sticky strip", () => {
  const ITEMS: TabItem[] = [
    { value: "a", label: "A", content: "Panel A" },
    { value: "b", label: "B", content: "Panel B" },
  ];

  it("adds a positioning WRAPPER around the strip — offset var, z-4, and a backdrop", () => {
    const { container } = render(<Tabs aria-label="Sections" sticky items={ITEMS} />);
    const { above } = stripChain();

    for (const cls of ["sticky", "top-[var(--tabs-sticky-top,0px)]", "z-4", "bg-[var(--tabs-sticky-bg,var(--color-bg-primary))]"]) {
      expect(tokens(above)).toContain(cls);
    }
    // The wrapper mirrors the root's axis so the extra flex level cannot change the strip's width.
    expect(tokens(above)).toContain("flex");
    expect(tokens(above)).toContain("flex-col");
    // …and it really is a wrapper INSIDE the root, not the root itself.
    expect(above).not.toBe(container.firstElementChild);
  });

  it("renders NO wrapper when `sticky` is unset — the strip is a direct child of the root", () => {
    const { container } = render(<Tabs aria-label="Sections" items={ITEMS} />);
    const { above } = stripChain();

    expect(above).toBe(container.firstElementChild);
    expect(tokens(above)).not.toContain("sticky");
    expect(tokens(above)).not.toContain("z-4");
  });

  it("leaves the variant chrome untouched — a pinned pill keeps its muted track", () => {
    // The fill lives on the wrapper precisely so it cannot win the `bg-*` merge against the track.
    render(<Tabs aria-label="Sections" variant="pill" sticky items={ITEMS} />);
    const { chrome, above } = stripChain();

    expect(tokens(chrome)).toContain("bg-tertiary");
    expect(tokens(chrome)).not.toContain("sticky");
    expect(tokens(above)).toContain("bg-[var(--tabs-sticky-bg,var(--color-bg-primary))]");
  });

  it("a vertical rail pins with `self-start` and NO backdrop", () => {
    render(<Tabs aria-label="Sections" orientation="vertical" sticky items={ITEMS} />);
    const { above } = stripChain();

    expect(tokens(above)).toContain("sticky");
    // Without this the rail is stretched to the panel's height and its sticky range is zero.
    expect(tokens(above)).toContain("self-start");
    // A fill here would be an opaque patch the size of the rail, in the wrong surface role on any
    // host that isn't `bg` — and nothing scrolls under a rail that sits beside the panel.
    expect(tokens(above)).not.toContain("bg-[var(--tabs-sticky-bg,var(--color-bg-primary))]");
  });

  it("warns in dev when a clipped ancestor captures the strip, so it can never pin", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <div style={{ overflowY: "hidden" }}>
        <Tabs aria-label="Sections" sticky items={ITEMS} />
      </div>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no scrollable ancestor"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("overflow-y: hidden"));
    warn.mockRestore();
  });

  it("stays quiet for the two hosts that DO work: a scrollable box, and the document", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    render(
      <div style={{ overflowY: "auto" }}>
        <Tabs aria-label="Scroll box" sticky items={ITEMS} />
      </div>
    );
    // Plain blocks all the way up: the document is the scrollport, which is the common case.
    render(<Tabs aria-label="Page flow" sticky items={ITEMS} />);

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("does not warn when `sticky` is unset, whatever the host clips", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <div style={{ overflowY: "hidden" }}>
        <Tabs aria-label="Sections" items={ITEMS} />
      </div>
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("bounds a pinned VERTICAL rail to its scrollport, so a long rail can dock at all", () => {
    // A rail taller than the box it docks to has nowhere to travel: measured at 524px inside a 256px
    // scrollport it simply made the box taller and rode up with the content. The bound is the
    // scrollport's height (measured onto `--tabs-sticky-port`) minus the dock offset, with `100dvh`
    // standing in for the document — which is also what jsdom, where nothing has a layout, keeps.
    render(<Tabs aria-label="Rail" orientation="vertical" sticky items={ITEMS} />);
    expect(tokens(stripChain().above)).toContain("max-h-[calc(var(--tabs-sticky-port,100dvh)-var(--tabs-sticky-top,0px))]");
  });

  it("does not bound a horizontal strip — it is one line tall", () => {
    render(<Tabs aria-label="Strip" sticky items={ITEMS} />);
    expect(tokens(stripChain().above).join(" ")).not.toContain("max-h-");
  });

  it("has no axe violations while pinned", async () => {
    const { container } = render(<Tabs aria-label="Sections" sticky items={ITEMS} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
