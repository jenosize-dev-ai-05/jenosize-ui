import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { JenosizeUIProvider } from "../../provider/Provider";

import { Slider } from "./Slider";

/** Every thumb is a real `input[type=range]`, so the value trio and the names are all readable. */
const thumbs = () => screen.getAllByRole("slider");
const thumb = (index = 0) => thumbs()[index] as HTMLInputElement;
const tokens = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

/** `Slider.Root` is the outermost element Base UI stamps `data-orientation` on — the readout
 *  clearance is padding on IT, not on the `Field.Root` column above it. */
const clearance = (el: HTMLElement) => tokens(el.querySelector("[data-orientation]") ?? el);

/* The mark band is the LAST child of `Slider.Root`, and a notch inside it is scoped that way rather
 * than by its paint class. A notch now MIRRORS THE BAR (`bg-quaternary`, the rail's own role), so a
 * bare `.bg-quaternary` query would also match the rail itself — one extra hit per slider, silently
 * inflating every count below. Structure is the honest selector here; the paint is asserted once,
 * on purpose, in its own case below rather than being smuggled into every lookup. */
const band = (el: HTMLElement) => el.querySelector("[data-orientation]")?.lastElementChild ?? null;
const ticks = (el: HTMLElement) => [...(band(el)?.querySelectorAll("span.bg-quaternary") ?? [])];

const RAW_RAMP = /\b(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/;

/** `format` is a FUNCTION now, so a currency scale writes the `Intl` call itself — the cost the
 *  one-prop collapse accepted. Hoisted so the assertions read against the same formatter. */
const MONEY = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const TIERS = [
  { value: 150, label: "150 Users" },
  { value: 300, label: "300 Users" },
  { value: 500, label: "500 Users" },
  { value: "unlimited", label: "500+" },
] as const;

/** The reference uneven scale: six boundaries, five bands of 20% each, a uniform grid of 1 — and a
 *  tail that steps by its own whole width, so the last band offers 500 and 1000 and nothing between. */
const SEATS = [
  { value: 0 },
  { value: 150, label: "150 Users" },
  { value: 300, label: "300 Users" },
  { value: 400, label: "400 Users" },
  { value: 500, label: "500 Users", step: 500 },
  { value: 1000, label: "500+" },
] as const;

/** jsdom lays nothing out, so the reachability warning — the one tripwire here that MEASURES —
 *  needs a track with a real length. Stubbed on the prototype (the calendar-drag precedent):
 *  the helper reads the control element only, and every other rect in the tree is unread. */
const withTrack = (width: number, height: number) =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    width,
    height,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    toJSON: () => ({}),
  } as DOMRect);

describe("Slider", () => {
  it("has no axe violations — numeric, range, ordinal, and unlabelled-but-named", async () => {
    const { container, unmount } = render(<Slider label="Opacity" defaultValue={60} valuePosition="top-floating" marks="ends" hint="Drag to adjust." />);
    expect(await axe(container)).toHaveNoViolations();
    unmount();

    const range = render(<Slider label="Budget" min={0} max={1000} step={50} defaultValue={[200, 800]} valuePosition="top-floating" editable />);
    expect(await axe(range.container)).toHaveNoViolations();
    range.unmount();

    const ordinal = render(<Slider label="Team size" stops={TIERS} defaultValue={300} valuePosition="bottom" />);
    expect(await axe(ordinal.container)).toHaveNoViolations();
    ordinal.unmount();

    const bare = render(<Slider aria-label="Gain" orientation="vertical" defaultValue={40} className="h-48" />);
    expect(await axe(bare.container)).toHaveNoViolations();
  });

  it("wires the value + bounds and takes its name from the field label", () => {
    render(<Slider label="Opacity" defaultValue={60} min={0} max={100} />);
    // The thumb is a REAL `input[type=range]`, so the bounds ride the native `min`/`max`
    // attributes and `aria-valuemin`/`-valuemax` are correctly absent (they would be a
    // second, redundant spelling of what the input already exposes).
    expect(thumb()).toHaveAttribute("aria-valuenow", "60");
    expect(thumb()).toHaveAttribute("type", "range");
    expect(thumb().min).toBe("0");
    expect(thumb().max).toBe("100");
    expect(thumb()).toHaveAccessibleName("Opacity");
  });

  it("passes `aria-label` through when there is no visible label", () => {
    render(<Slider aria-label="Gain" defaultValue={10} />);
    expect(thumb()).toHaveAccessibleName("Gain");
  });

  it("warns when it has no accessible name at all", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider defaultValue={10} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs an accessible name"));
    warn.mockRestore();
  });

  /* ── keyboard ─────────────────────────────────────────────────────────── */

  it("moves by `step` on Arrow, by `largeStep` on Shift+Arrow and PageUp/PageDown, and jumps on Home/End", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Level" defaultValue={50} step={5} largeStep={20} onValueChange={onValueChange} />);

    await user.tab();
    expect(thumb()).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "55");
    await user.keyboard("{ArrowLeft}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "50");

    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "70");
    await user.keyboard("{PageDown}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "50");
    await user.keyboard("{PageUp}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "70");

    await user.keyboard("{End}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "100");
    await user.keyboard("{Home}");
    expect(thumb()).toHaveAttribute("aria-valuenow", "0");

    // Every one of those moves reported a `keyboard` reason and thumb 0.
    expect(onValueChange).toHaveBeenLastCalledWith(0, { reason: "keyboard", activeThumbIndex: 0 });
  });

  it("emits the SHAPE it was given — a number for one thumb, an array for a range", async () => {
    const user = userEvent.setup();
    const single = vi.fn();
    const { unmount } = render(<Slider label="One" defaultValue={10} onValueChange={single} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(single).toHaveBeenCalledWith(11, expect.objectContaining({ reason: "keyboard" }));
    unmount();

    const pair = vi.fn();
    render(<Slider label="Two" defaultValue={[10, 40]} onValueChange={pair} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(pair).toHaveBeenCalledWith([11, 40], expect.objectContaining({ reason: "keyboard", activeThumbIndex: 0 }));
  });

  /* ── range ────────────────────────────────────────────────────────────── */

  it("renders one thumb per value and names a range's two ends from `labels`", () => {
    render(<Slider label="Budget" defaultValue={[20, 80]} />);
    expect(thumbs()).toHaveLength(2);
    expect(thumb(0)).toHaveAccessibleName("Minimum");
    expect(thumb(1)).toHaveAccessibleName("Maximum");
  });

  it("names the GROUP with the field label once the thumbs carry their own names", () => {
    render(<Slider label="Budget" defaultValue={[20, 80]} />);
    expect(screen.getByRole("group")).toHaveAccessibleName("Budget");
  });

  it("respects `minStepsBetweenValues` when the thumbs are pushed together", async () => {
    const user = userEvent.setup();
    render(<Slider label="Budget" defaultValue={[40, 50]} step={1} minStepsBetweenValues={10} />);
    await user.tab();
    // The lower thumb cannot close the 10-step gap.
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(thumb(0)).toHaveAttribute("aria-valuenow", "40");
    expect(thumb(1)).toHaveAttribute("aria-valuenow", "50");
  });

  it("warns when the declared gap needs more room than the scale has", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider label="Tight" min={0} max={4} step={1} defaultValue={[1, 2]} minStepsBetweenValues={9} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs more room than the scale has"));
    warn.mockRestore();
  });

  /* ── ordinal mode ─────────────────────────────────────────────────────── */

  it("maps index ⇄ value: it emits `stops[i].value`, never the index — including an unbounded stop", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Team size" stops={TIERS} defaultValue={150} onValueChange={onValueChange} />);

    // The track is an INDEX slider: 4 stops ⇒ 0…3.
    expect(thumb().min).toBe("0");
    expect(thumb().max).toBe("3");
    expect(thumb()).toHaveAttribute("aria-valuenow", "0");

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(300, expect.objectContaining({ reason: "keyboard" }));

    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith("unlimited", expect.objectContaining({ reason: "keyboard" }));
  });

  it("announces the STOP, not the index", async () => {
    const user = userEvent.setup();
    render(<Slider label="Team size" stops={TIERS} defaultValue={150} />);
    expect(thumb()).toHaveAttribute("aria-valuetext", "150 Users");
    await user.tab();
    await user.keyboard("{End}");
    expect(thumb()).toHaveAttribute("aria-valuetext", "500+");
  });

  it("steps OVER a disabled stop in the direction of travel", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const stops = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
      { value: "c", label: "C" },
    ] as const;
    render(<Slider label="Tier" stops={stops} defaultValue="a" onValueChange={onValueChange} />);

    await user.tab();
    await user.keyboard("{ArrowRight}");
    // One arrow lands on the refused stop and is redirected past it.
    expect(onValueChange).toHaveBeenLastCalledWith("c", expect.objectContaining({ reason: "keyboard" }));
    expect(thumb()).toHaveAttribute("aria-valuenow", "2");
  });

  it("HOLDS on a refused stop under the pointer, and never flips between its neighbours", async () => {
    const rect = withTrack(300, 24);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const stops = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
      { value: "c", label: "C" },
    ] as const;
    const { container } = render(<Slider label="Tier" stops={stops} defaultValue="a" onValueChange={onValueChange} />);
    const control = container.querySelector(":scope [data-orientation] > *") as HTMLElement;

    // Four moves that DWELL in the refused stop's zone (150px of a 300px track), then one that
    // leaves it. Under a value-derived direction this emitted c, a, c, a — one flip per
    // pointermove, which is what the flashing was — because `from` was a value the correction
    // itself had just written.
    await user.pointer([
      { keys: "[MouseLeft>]", target: control, coords: { x: 0, y: 12 } },
      { target: control, coords: { x: 140, y: 12 } },
      { target: control, coords: { x: 150, y: 12 } },
      { target: control, coords: { x: 160, y: 12 } },
      { target: control, coords: { x: 145, y: 12 } },
      { target: control, coords: { x: 300, y: 12 } },
      { keys: "[/MouseLeft]", target: control, coords: { x: 300, y: 12 } },
    ]);

    // ONE change for the whole drag: `a` while the pointer crossed `b`, then `c` when it arrived.
    // Not merely "no flip" — no no-op change either, so nothing re-rendered on the way across.
    expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(["c"]);
    expect(thumb()).toHaveAttribute("aria-valuenow", "2");
    rect.mockRestore();
  });

  it("renders the option labels as the band, dimming a disabled one", () => {
    const stops = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
    ] as const;
    render(<Slider label="Tier" stops={stops} defaultValue="a" />);
    expect(tokens(screen.getByText("A"))).toContain("text-tertiary");
    expect(tokens(screen.getByText("B"))).toContain("text-quaternary");
  });

  /* ── the readout + marks ──────────────────────────────────────────────── */

  it("prints the readout through `format`, and the DEFAULT readout is still locale-grouped", () => {
    const { unmount } = render(<Slider label="Seats" min={1} max={20} defaultValue={7} valuePosition="bottom" format={(value) => `${value} seats`} />);
    expect(screen.getByText("7 seats")).toBeInTheDocument();
    unmount();

    // No `format` at all: bare `Intl.NumberFormat` still applies the runtime locale's grouping, so
    // giving up the options-bag form did not cost the default its locale awareness.
    render(<Slider label="Budget" min={0} max={20_000} defaultValue={10_000} valuePosition="bottom" />);
    expect(screen.getByText(MONEY.format(10_000).replace("$", ""))).toBeInTheDocument();
  });

  /* THE guarantee that collapsing `format` + `formatValue` into one prop bought.
   *
   * They were two props answering one question, and the priority chain between them hid a real
   * defect: the `Intl` bag was forwarded to Base UI (which derives `aria-valuetext` from it) while
   * the function was not, so a visible `7 seats` announced as a bare `7`. One prop feeding one
   * `readoutOf` — which now also feeds `getAriaValueText` unconditionally — is what makes the two
   * unable to drift. Both modes, because ordinal mode reaches it by a different path (`label`). */
  it("announces exactly what it shows — in both modes, and with or without `format`", () => {
    const cases = [
      { el: <Slider label="Seats" min={1} max={20} defaultValue={7} valuePosition="bottom" format={(v) => `${v} seats`} />, shown: "7 seats" },
      { el: <Slider label="Budget" min={0} max={1000} defaultValue={250} valuePosition="bottom" />, shown: "250" },
      { el: <Slider label="Team size" stops={TIERS} defaultValue="unlimited" valuePosition="bottom" />, shown: "500+" },
    ];
    for (const { el, shown } of cases) {
      const { unmount } = render(el);
      // `getAllBy`, not `getBy`: in ordinal mode the same string renders twice — once as the readout
      // and once as its own stop in the mark band — because both read from the one `readoutOf`.
      expect(screen.getAllByText(shown).length).toBeGreaterThan(0);
      expect(thumb()).toHaveAttribute("aria-valuetext", shown);
      unmount();
    }
  });

  it("names a range's ends through the translatable LABEL, not Base UI's English valuetext", () => {
    render(<Slider label="Budget" min={0} max={100} defaultValue={[20, 80]} />);
    // Base UI's default would have appended a hard-coded " start range" / " end range" here. The
    // designation rides `getAriaLabel` instead, which an app can localise.
    expect(thumb(0)).toHaveAttribute("aria-valuetext", "20");
    expect(thumb(0)).toHaveAccessibleName("Minimum");
    expect(thumb(1)).toHaveAttribute("aria-valuetext", "80");
    expect(thumb(1)).toHaveAccessibleName("Maximum");
  });

  it('expands `marks="ends"` into the min/max pair, formatted', () => {
    render(<Slider label="Budget" min={0} max={10_000} marks="ends" format={(value) => MONEY.format(value)} />);
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(screen.getByText("$10,000")).toBeInTheDocument();
  });

  it("draws a bare tick for an unlabelled mark and skips one outside the scale", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<Slider label="Intensity" marks={[{ value: 0, label: "Off" }, { value: 50 }, { value: 400, label: "Nope" }]} />);
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.queryByText("Nope")).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("falls outside"));
    // The unlabelled mark is the notch — a rounded bar with no text, painted from the NON-TEXT
    // foreground family (`fg-*`), not from the rail's own surface role.
    const found = ticks(container);
    expect(found).toHaveLength(1);
    expect(found[0]).toHaveTextContent("");
    warn.mockRestore();
  });

  /* ── the band's occupants (`band`) ────────────────────────────────────── */

  /* Until `band` existed the slot had ONE occupant, so a labelled stop could never carry a notch —
     which in ordinal mode meant never, since a stop's `label` is required. These four cases are the
     whole surface; the cases above are the fifth, and the fact that they are untouched is what
     proves `band="labels"` renders exactly what shipped before. */
  /* The three things the notch's drawing is, pinned in one place. Each was a deliberate change from
     what shipped first, and each is invisible to every other assertion here. */
  it("draws a notch that MIRRORS THE BAR — the rail's own role, 1px, square, pulled back toward it", () => {
    const { container } = render(<Slider label="Team size" stops={TIERS} defaultValue={300} band="both" />);
    const rail = container.querySelector(":scope [data-orientation] [class*='rounded-full'][class*='bg-quaternary']");
    const tick = ticks(container)[0] as HTMLElement;

    // The SAME role the rail paints with. A notch is the bar's scale, marked — not a second,
    // darker mark beside it, which is what `fg-quaternary` made it.
    expect(tokens(rail as Element)).toContain("bg-quaternary");
    expect(tokens(tick)).toContain("bg-quaternary");

    // 2px on the thin axis — at the bar's own weight a hairline read as an artefact of the rail
    // rather than a mark on it. Square ends: a preference at 2px, forced at 1px (see the source).
    expect(tokens(tick)).toContain("w-0.5");
    expect(tokens(tick)).not.toContain("rounded-full");

    // Pulled out of the band, back under the rail — the band's own top edge is 8-10px clear of the
    // paint the notch marks, which read as a detached second row.
    expect(tokens(tick)).toContain("-top-1.25");
  });

  it('draws a tick AND its label at `band="both"`, the tick inside its own label', () => {
    const { container } = render(<Slider label="Team size" stops={TIERS} defaultValue={300} band="both" />);
    const found = ticks(container);
    expect(found).toHaveLength(TIERS.length);
    for (const tier of TIERS) {
      const text = screen.getByText(tier.label);
      // The tick is a CHILD of the label, which is what makes it centre on the label rather than on
      // the percentage — the only way an END notch can sit under a flush label.
      expect(text.querySelector(".bg-quaternary")).not.toBeNull();
      expect(tokens(text)).toContain("pt-1.25");
    }
  });

  it("centres an END tick on its flush label, and an interior one on its true percentage", () => {
    render(<Slider label="Team size" stops={TIERS} defaultValue={300} band="both" />);
    const first = screen.getByText("150 Users");
    const last = screen.getByText("500+");
    const interior = screen.getByText("300 Users");

    // The labels keep the flush alignment they have always had, so the band never overflows the
    // track: the first is not pulled left of 0%, the last not right of 100%.
    expect(tokens(first)).toContain("translate-x-0");
    expect(tokens(last)).toContain("-translate-x-full");
    expect(tokens(interior)).toContain("-translate-x-1/2");
    expect(first).toHaveStyle({ left: "0%" });
    expect(last).toHaveStyle({ left: "100%" });

    // Every tick — the ends included — is centred on ITS LABEL and carries no percentage of its
    // own. An end tick therefore lands inside the track, under the middle of its label.
    for (const label of [first, interior, last]) {
      const tick = label.querySelector(".bg-quaternary");
      expect(tokens(tick as Element)).toEqual(expect.arrayContaining(["left-1/2", "-translate-x-1/2"]));
      expect((tick as HTMLElement).style.left).toBe("");
    }
  });

  it('suppresses the labels at `band="ticks"` — the bare ruler ordinal mode cannot otherwise draw', () => {
    const { container } = render(<Slider label="Team size" stops={TIERS} defaultValue={300} band="ticks" />);
    const found = ticks(container);
    expect(found).toHaveLength(TIERS.length);
    // A stop's `label` is REQUIRED, so unlike a `SliderMark` it can never omit its way to a notch.
    // The band is the only place the text is dropped — the readout still announces it.
    expect(screen.queryByText("300 Users")).not.toBeInTheDocument();
    expect(found[0]).toHaveStyle({ left: "0%" });
    expect(found[TIERS.length - 1]).toHaveStyle({ left: "100%" });
  });

  it("takes the cross-axis anchor when vertical, and reports a `band` with no positions to draw", () => {
    const { container, unmount } = render(<Slider label="Team size" stops={TIERS} defaultValue={300} band="both" orientation="vertical" />);
    const tick = screen.getByText("300 Users").querySelector(".bg-quaternary");
    expect(tokens(tick as Element)).toEqual(expect.arrayContaining(["top-1/2", "-translate-y-1/2", "-left-1.25", "h-0.5"]));
    expect(ticks(container)).toHaveLength(TIERS.length);
    unmount();

    // `band` says what the band SHOWS; `marks` says where its positions are. Absorbed in silence,
    // the prop would look broken — so a numeric scale with no `marks` reports it.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container: bare } = render(<Slider label="Intensity" min={0} max={100} band="both" />);
    expect(ticks(bare)).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("has no band to draw"));
    warn.mockRestore();
  });

  /* ── editable bubble ──────────────────────────────────────────────────── */

  it("commits an edited value on Enter, clamped and snapped", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(
      <Slider
        label="Budget"
        min={0}
        max={1000}
        step={25}
        defaultValue={100}
        valuePosition="top-floating"
        editable
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />
    );

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    const input = await screen.findByRole("textbox", { name: "Edit value" });
    await user.clear(input);
    await user.type(input, "312");
    await user.keyboard("{Enter}");

    // 312 snaps to the nearest 25 — which is 300, not 325 (12 below beats 13 above).
    expect(onValueChange).toHaveBeenLastCalledWith(300, { reason: "input-change", activeThumbIndex: 0 });
    expect(onValueCommitted).toHaveBeenLastCalledWith(300, { reason: "input-change" });
  });

  it("commits on blur, and clamps above `max` and below `min`", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Budget" min={10} max={90} step={1} defaultValue={50} valuePosition="top-floating" editable onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    await user.clear(await screen.findByRole("textbox", { name: "Edit value" }));
    await user.type(screen.getByRole("textbox", { name: "Edit value" }), "9999");
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(90, { reason: "input-change", activeThumbIndex: 0 });

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    await user.clear(await screen.findByRole("textbox", { name: "Edit value" }));
    await user.type(screen.getByRole("textbox", { name: "Edit value" }), "-500");
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(10, { reason: "input-change", activeThumbIndex: 0 });
  });

  it("seeds the editor with the RAW number, not the formatted readout", async () => {
    const user = userEvent.setup();
    render(
      <Slider
        label="Budget"
        min={0}
        max={10_000}
        step={100}
        defaultValue={1500}
        valuePosition="top-floating"
        editable
        format={(value) => MONEY.format(value)}
      />
    );

    // The bubble READS "$1,500" …
    expect(screen.getByRole("button", { name: "Edit value" })).toHaveTextContent("$1,500");
    await user.click(screen.getByRole("button", { name: "Edit value" }));
    // … and the input it becomes holds the number, so a digit can be typed without deleting a
    // currency mark and a grouping comma first.
    expect(await screen.findByRole("textbox", { name: "Edit value" })).toHaveValue("1500");
  });

  it("reverts on Escape", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Budget" min={0} max={100} defaultValue={40} valuePosition="top-floating" editable onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    await user.clear(await screen.findByRole("textbox", { name: "Edit value" }));
    await user.type(screen.getByRole("textbox", { name: "Edit value" }), "77");
    await user.keyboard("{Escape}");

    expect(onValueChange).not.toHaveBeenCalled();
    expect(thumb()).toHaveAttribute("aria-valuenow", "40");
  });

  it("typing in the bubble never moves the thumb", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Slider label="Budget" defaultValue={40} valuePosition="top-floating" editable onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    await user.type(await screen.findByRole("textbox", { name: "Edit value" }), "1");
    // Still 40: no drag started, no track-press landed.
    expect(thumb()).toHaveAttribute("aria-valuenow", "40");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("bounds an edited range thumb by its neighbour and `minStepsBetweenValues`", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Slider
        label="Budget"
        min={0}
        max={100}
        step={1}
        minStepsBetweenValues={5}
        defaultValue={[20, 60]}
        valuePosition="top-floating"
        editable
        onValueChange={onValueChange}
      />
    );

    const [lower] = screen.getAllByRole("button", { name: "Edit value" });
    await user.click(lower as HTMLElement);
    await user.clear(await screen.findByRole("textbox", { name: "Edit value" }));
    await user.type(screen.getByRole("textbox", { name: "Edit value" }), "80");
    await user.keyboard("{Enter}");
    // 80 would jump past the upper thumb; it stops 5 steps short of it.
    expect(onValueChange).toHaveBeenLastCalledWith([55, 60], expect.objectContaining({ reason: "input-change" }));
  });

  it("paints the FOCUSED thumb's readout over its neighbour's, editable or not", async () => {
    const user = userEvent.setup();
    // Two thumbs five steps apart: close enough that the bubbles overlap, so DOM order alone
    // decides which is legible — and DOM order always favours the LAST one.
    const { container } = render(<Slider label="Budget" min={0} max={100} step={1} defaultValue={[52, 57]} valuePosition="top-floating" />);
    const readouts = () => [...container.querySelectorAll<HTMLElement>("span.absolute.rounded-lg")];

    expect(readouts()).toHaveLength(2);
    for (const readout of readouts()) expect(readout).not.toHaveClass("z-10");

    // The FIRST thumb is the one DOM order buries; focusing it has to lift it out.
    await user.tab();
    expect(readouts()[0]).toHaveClass("z-10");
    expect(readouts()[1]).not.toHaveClass("z-10");

    await user.tab();
    expect(readouts()[0]).not.toHaveClass("z-10");
    expect(readouts()[1]).toHaveClass("z-10");
  });

  it("paints the OPEN editor over its neighbour, where the thumb has already lost focus", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Slider label="Budget" min={0} max={100} step={1} defaultValue={[52, 57]} valuePosition="top-floating" editable minStepsBetweenValues={5} />
    );
    const bubbles = screen.getAllByRole("button", { name: "Edit value" });
    expect(bubbles[0]).not.toHaveClass("z-10");

    await user.click(bubbles[0]!);
    // The editor took focus FROM the thumb, so the thumb-focus half of the rule reads false here —
    // the open input is what has to carry the raise.
    const editor = container.querySelector<HTMLElement>("span.absolute.rounded-lg");
    expect(editor).toHaveClass("z-10");
    expect(editor).toContainElement(screen.getByRole("textbox", { name: "Edit value" }));
    expect(screen.getByRole("button", { name: "Edit value" })).not.toHaveClass("z-10");
  });

  it("warns and stays read-only when `editable` has no bubble to live in", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider label="Budget" defaultValue={40} valuePosition="bottom" editable />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`editable` needs `valuePosition="top-floating"`'));
    expect(screen.queryByRole("button", { name: "Edit value" })).not.toBeInTheDocument();
    warn.mockRestore();
  });

  /* ── commit ───────────────────────────────────────────────────────────── */

  it("fires `onValueCommitted` once on release, not per keystroke of a held key", async () => {
    const user = userEvent.setup();
    const onValueCommitted = vi.fn();
    render(<Slider label="Level" defaultValue={50} onValueCommitted={onValueCommitted} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(onValueCommitted).toHaveBeenCalledWith(51, { reason: "keyboard" });
  });

  /* ── validity ─────────────────────────────────────────────────────────── */

  it("a non-empty `error` implies invalid and hides the hint; an empty one does not", () => {
    const { unmount } = render(<Slider label="Budget" defaultValue={10} hint="Pick a number." error="Too low." />);
    expect(screen.getByText("Too low.")).toBeInTheDocument();
    expect(screen.queryByText("Pick a number.")).not.toBeInTheDocument();
    unmount();

    render(<Slider label="Budget" defaultValue={10} hint="Pick a number." error="" />);
    expect(screen.getByText("Pick a number.")).toBeInTheDocument();
  });

  /* ── copy ─────────────────────────────────────────────────────────────── */

  it("resolves labels instance → provider → default", async () => {
    const { unmount } = render(<Slider label="Budget" defaultValue={[20, 80]} />);
    expect(thumb(0)).toHaveAccessibleName("Minimum");
    unmount();

    const app = render(
      <JenosizeUIProvider labels={{ slider: { minimum: "ต่ำสุด", maximum: "สูงสุด" } }}>
        <Slider label="Budget" defaultValue={[20, 80]} />
      </JenosizeUIProvider>
    );
    expect(thumb(0)).toHaveAccessibleName("ต่ำสุด");
    app.unmount();

    render(
      <JenosizeUIProvider labels={{ slider: { minimum: "ต่ำสุด" } }}>
        <Slider label="Budget" defaultValue={[20, 80]} labels={{ minimum: "Floor" }} />
      </JenosizeUIProvider>
    );
    await waitFor(() => expect(thumb(0)).toHaveAccessibleName("Floor"));
  });

  /* ── geometry + tokens ────────────────────────────────────────────────── */

  /* A readout is absolutely positioned off the track, so it has NO layout height and overhangs
   * whatever sits next to it — the field label above, the next control below. Both positions had that
   * defect and both were found by looking at the page, so the reservation is pinned here. A mark band
   * cancels it on its own side, because the band is a real element with its own height. */
  it("reserves the space a readout occupies, and lets a mark band cancel it", () => {
    const none = render(<Slider aria-label="A" defaultValue={40} />);
    expect(clearance(none.container)).not.toContain("pt-6");
    expect(clearance(none.container)).not.toContain("pb-7");
    none.unmount();

    const floating = render(<Slider aria-label="B" defaultValue={40} valuePosition="top-floating" />);
    expect(clearance(floating.container)).toContain("pt-6");
    floating.unmount();

    const bottom = render(<Slider aria-label="C" defaultValue={40} valuePosition="bottom" />);
    expect(clearance(bottom.container)).toContain("pb-7");
    bottom.unmount();

    // The band sits below the track, so it covers the `bottom` readout and nothing else.
    const bottomBanded = render(<Slider aria-label="D" defaultValue={40} valuePosition="bottom" marks="ends" />);
    expect(clearance(bottomBanded.container)).not.toContain("pb-7");
    bottomBanded.unmount();

    const floatingBanded = render(<Slider aria-label="E" defaultValue={40} valuePosition="top-floating" marks="ends" />);
    expect(clearance(floatingBanded.container)).toContain("pt-6");
  });

  it("keeps the 24px hit band at every size while the paint shrinks", () => {
    for (const [size, thumbClass] of [
      ["sm", "size-3"],
      ["md", "size-4.5"],
      ["lg", "size-6"],
    ] as const) {
      const { container, unmount } = render(<Slider aria-label="Level" size={size} defaultValue={50} />);
      // The band is the press target and never shrinks below the WCAG 2.5.8 minimum.
      expect(container.querySelector(".h-6")).toBeTruthy();
      expect(tokens(thumb().parentElement as HTMLElement)).toContain(thumbClass);
      unmount();
    }
  });

  it("paints from semantic roles only — no raw ramp stops anywhere in the tree", () => {
    const { container } = render(<Slider label="Budget" defaultValue={[20, 80]} valuePosition="top-floating" marks="ends" />);
    for (const el of container.querySelectorAll("*")) {
      expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });

  it("dims the whole band when disabled and takes the thumbs out of play", () => {
    const { container } = render(<Slider label="Budget" defaultValue={40} disabled />);
    const band = container.querySelector("[data-disabled]");
    expect(band).toBeTruthy();
    expect(thumb()).toBeDisabled();
  });

  /* ── the anchored (uneven) scale ──────────────────────────────────────── */

  it("has no axe violations on an anchored scale", async () => {
    const { container } = render(<Slider label="Seats" anchors={SEATS} defaultValue={186} valuePosition="top-floating" hint="Drag to adjust." />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("draws every boundary at an EQUAL share of the track, whatever the values between them", () => {
    const { container } = render(<Slider label="Seats" anchors={SEATS} defaultValue={186} />);

    // Six anchors, five bands: the labels land on fifths even though 0…150 spans 150 values and
    // 300…400 spans 100. That is the whole feature, and it is what no `min`/`max` pair can say.
    expect(screen.getByText("150 Users")).toHaveStyle({ left: "20%" });
    expect(screen.getByText("300 Users")).toHaveStyle({ left: "40%" });
    expect(screen.getByText("400 Users")).toHaveStyle({ left: "60%" });
    expect(screen.getByText("500 Users")).toHaveStyle({ left: "80%" });
    expect(screen.getByText("500+")).toHaveStyle({ left: "100%" });
    // The end label is pulled fully inside, exactly as an end mark is.
    expect(tokens(screen.getByText("500+"))).toContain("-translate-x-full");

    // The unlabelled first anchor is still drawn — as the bare notch an unlabelled mark renders.
    const found = ticks(container);
    expect(found).toHaveLength(1);
    expect(found[0]).toHaveStyle({ left: "0%" });
  });

  it("reads back the CALLER's value, not the band position the track runs on", () => {
    render(<Slider label="Seats" anchors={SEATS} defaultValue={186} valuePosition="bottom" />);
    // The thumb sits a quarter of the way along, at 1.24 of five bands — and both the readout and
    // the announcement say 186. A round trip through two divisions lands on 186.99999999999997
    // without the snap that launders it.
    expect(thumb()).toHaveAttribute("aria-valuetext", "186");
    expect(screen.getByText("186")).toBeInTheDocument();
  });

  it("moves ONE step per arrow — the caller's step, not a fraction of a band", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Slider label="Seats" anchors={SEATS} defaultValue={186} onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(187, { reason: "keyboard", activeThumbIndex: 0 });
    expect(thumb()).toHaveAttribute("aria-valuetext", "187");
    await user.keyboard("{ArrowLeft}");
    expect(onValueChange).toHaveBeenLastCalledWith(186, { reason: "keyboard", activeThumbIndex: 0 });

    // Base UI commits a keypress itself and this mode preempts its handler, so the commit is owed
    // here — one per press, not one per drag.
    expect(onValueCommitted).toHaveBeenCalledTimes(2);
    expect(onValueCommitted).toHaveBeenLastCalledWith(186, { reason: "keyboard" });

    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith(1000, { reason: "keyboard", activeThumbIndex: 0 });
    await user.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0, { reason: "keyboard", activeThumbIndex: 0 });
  });

  it("steps on the grid of the band it is IN, and always lands on a boundary before leaving one", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { unmount } = render(<Slider label="Seats" anchors={SEATS} defaultValue={500} onValueChange={onValueChange} />);

    await user.tab();
    // Up from 500 is the TAIL's grid, which steps by its own width: 1000, nothing between.
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(1000, { reason: "keyboard", activeThumbIndex: 0 });
    // Down from 500 is the band BELOW it, whose grid is 1 — a boundary is a member of both.
    await user.keyboard("{Home}");
    await user.keyboard("{End}");
    unmount();

    const down = vi.fn();
    render(<Slider label="Seats" anchors={SEATS} defaultValue={500} onValueChange={down} />);
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    expect(down).toHaveBeenLastCalledWith(499, { reason: "keyboard", activeThumbIndex: 0 });

    // …and a large step out of 499 stops ON 500 rather than skipping to 509. Every boundary is
    // reachable from either side, which is what makes the labelled values hittable by keyboard.
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(down).toHaveBeenLastCalledWith(500, { reason: "keyboard", activeThumbIndex: 0 });
  });

  it("runs `format` and the editable readout in the CALLER's units", async () => {
    const user = userEvent.setup();
    const onValueCommitted = vi.fn();
    render(
      <Slider
        label="Seats"
        anchors={SEATS}
        defaultValue={186}
        format={(v) => `${v} seats`}
        valuePosition="top-floating"
        editable
        onValueCommitted={onValueCommitted}
      />
    );
    expect(screen.getByRole("button", { name: "Edit value" })).toHaveTextContent("186 seats");

    await user.click(screen.getByRole("button", { name: "Edit value" }));
    await user.clear(screen.getByRole("textbox", { name: "Edit value" }));
    await user.type(screen.getByRole("textbox", { name: "Edit value" }), "800{Enter}");
    // 800 lands in the TAIL, whose grid is 500 measured from 500 — so a typed value snaps to that
    // band's own grid, not to the top-level `step`, and lands on the nearer boundary.
    expect(onValueCommitted).toHaveBeenLastCalledWith(1000, { reason: "input-change" });
  });

  /* ── warnings the type cannot reject ──────────────────────────────────── */

  it("reports a degenerate scale and a non-positive step rather than absorbing them", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider label="Broken" min={10} max={10} step={0} defaultValue={10} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("must be greater than `min`"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`step` must be a positive number"));
    warn.mockRestore();
  });

  it("reports a step grid the track cannot address, and names a coarser one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const rect = withTrack(448, 24);
    render(<Slider label="Impressions" min={0} max={1_000_000} step={1} defaultValue={250_000} valuePosition="bottom" />);
    // The numbers, not just the shape: 1,000,000 steps along 448px is 2,232 per pixel, and the
    // suggestion is rounded to a step a human would have written rather than 2,232.142857.
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("1,000,000 steps along 448px"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("one pixel is 2,232 steps"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("(≈5,000 here)"));
    rect.mockRestore();
    warn.mockRestore();
  });

  it("repairs an anchor list that runs backwards, and says which entry it dropped", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider label="Seats" anchors={[{ value: 0 }, { value: 300, label: "300" }, { value: 150, label: "150" }, { value: 500, label: "500" }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`anchors[2]` (150) is not above the anchor before it (300)"));
    // Dropped, not sorted: the three that DO ascend still draw, on thirds.
    expect(screen.getByText("300")).toHaveStyle({ left: "50%" });
    expect(screen.queryByText("150")).not.toBeInTheDocument();
    warn.mockRestore();
  });

  it("reports a `step` on the last anchor and a non-positive one anywhere", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Slider label="Seats" anchors={[{ value: 0, step: -1 }, { value: 150 }, { value: 500, step: 50 }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`anchors[0].step` must be a positive number"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("the LAST `anchors` entry's `step` is ignored"));
    warn.mockRestore();
  });

  it("measures the reachability of one BAND's grid against one BAND's travel", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const rect = withTrack(200, 24);
    // 500 steps inside a fifth of a 200px track is 40px of travel — 12.5 steps per pixel, over
    // budget. Against the WHOLE control the same band would read 2.5 and pass, which is the case
    // this measurement exists for.
    render(<Slider label="Seats" anchors={[{ value: 0 }, { value: 150 }, { value: 300 }, { value: 400 }, { value: 500 }, { value: 1000 }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("in the 500…1000 band"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("500 steps along 40px"));
    rect.mockRestore();
    warn.mockRestore();
  });

  it("stays quiet for a coarse step on the same wide scale, and measures HEIGHT when vertical", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const rect = withTrack(448, 24);
    const { unmount } = render(<Slider label="Impressions" min={0} max={1_000_000} step={1000} defaultValue={250_000} valuePosition="bottom" />);
    expect(warn).not.toHaveBeenCalled();
    unmount();

    // IDENTICAL props, and now it fires: a vertical slider's travel is its HEIGHT, so the same
    // stubbed 448×24 box is a 24px track. The bound comes off the axis, never off the props.
    render(<Slider aria-label="Impressions" orientation="vertical" min={0} max={1_000_000} step={1000} defaultValue={250_000} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("1,000 steps along 24px of travel"));
    rect.mockRestore();
    warn.mockRestore();
  });
});
