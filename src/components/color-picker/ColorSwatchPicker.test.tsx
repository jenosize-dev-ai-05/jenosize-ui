import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { token } from "../../lib/token";

import { ColorPalettePicker } from "./ColorPalettePicker";
import { ColorSwatchPicker } from "./ColorSwatchPicker";

afterEach(() => {
  vi.restoreAllMocks();
});

const BRAND = ["#7f56d9", "#f04438", "#12b76a", "#fff59d"] as const;
const RAMP = [
  ["#fef3f2", "#fee4e2", "#fecdca"],
  ["#f0f9ff", "#e0f2fe", "#b9e6fe"],
] as const;

/** Scoped to the LISTBOX on purpose: the value row's native `<select>` also publishes `option`s, so
 *  a bare `getAllByRole("option")` picks up the five format rows as well. */
const options = () => within(screen.getByRole("listbox", { name: "Color swatches" })).getAllByRole("option");

describe("ColorSwatchPicker", () => {
  it("has no axe violations", async () => {
    const { container } = render(<ColorSwatchPicker swatches={BRAND} defaultValue="#7f56d9" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("selects a chip and reports the colour", () => {
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={BRAND} defaultValue="#7f56d9" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("option", { name: "Color #12b76a" }));
    expect(onValueChange).toHaveBeenCalledWith("#12b76a");
  });

  it("marks selection by COLOUR, so the caller's own spelling still matches", () => {
    render(<ColorSwatchPicker swatches={["#7F56D9", "#f04438"]} defaultValue="rgb(127, 86, 217)" />);
    expect(screen.getByRole("option", { name: "Color #7F56D9" })).toHaveAttribute("aria-selected", "true");
  });

  it("picks the readout tone from the swatch's luminance, not a hard-coded white", () => {
    // Pale yellow — white text on it fails contrast, which is why the reference's version is wrong.
    const pale = render(<ColorSwatchPicker swatches={BRAND} defaultValue="#fff59d" />);
    expect(screen.getByText("fff59d").className).toMatch(/\btext-primary\b/);
    pale.unmount();

    // A second `render`, not a `rerender`: `defaultValue` is read once by design, so re-passing it
    // proves nothing about the readout.
    render(<ColorSwatchPicker swatches={BRAND} defaultValue="#1a1a1a" />);
    expect(screen.getByText("1a1a1a").className).toMatch(/\btext-fg-white\b/);
  });

  it("drops the preview when asked", () => {
    render(<ColorSwatchPicker swatches={BRAND} defaultValue="#7f56d9" preview={false} />);
    expect(screen.queryByText("7f56d9")).toBeNull();
  });

  it("navigates the grid with ONE tab stop and the arrow keys", () => {
    render(<ColorSwatchPicker swatches={BRAND} defaultValue="#7f56d9" />);
    const [first, second] = options();
    expect(first).toHaveAttribute("tabindex", "0");
    expect(second).toHaveAttribute("tabindex", "-1");

    first!.focus();
    fireEvent.keyDown(first!, { key: "ArrowRight" });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("tabindex", "0");

    fireEvent.keyDown(second!, { key: "End" });
    expect(options().at(-1)).toHaveFocus();
  });

  it("still accepts a colour that is not in the grid, because the chips are shortcuts", () => {
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={BRAND} defaultValue="#7f56d9" onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Color value" }), { target: { value: "#123456" } });
    expect(onValueChange).toHaveBeenCalledWith("#123456");
    expect(options().every((o) => o.getAttribute("aria-selected") === "false")).toBe(true);
  });
});

describe("ColorPalettePicker", () => {
  it("has no axe violations", async () => {
    const { container } = render(<ColorPalettePicker palette={RAMP} defaultValue="#fee4e2" swatches={["#7f56d9"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("derives the column count from the first row rather than taking a prop", () => {
    render(<ColorPalettePicker palette={RAMP} />);
    expect(screen.getByRole("listbox", { name: "Color swatches" })).toHaveStyle({
      gridTemplateColumns: "repeat(3, 1fr)",
    });
    expect(options()).toHaveLength(6);
  });

  it("reports a ragged palette by row index instead of quietly reflowing it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<ColorPalettePicker palette={[["#000000", "#111111"], ["#222222"]]} />);
    expect(String(warn.mock.calls[0]?.[0])).toContain("row 1 has 1 colors but row 0 has 2");
  });

  it("says why there is nothing to pick rather than drawing an empty box", () => {
    render(<ColorPalettePicker />);
    expect(screen.getByText("No colors to choose from")).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("moves DOWN a whole row, which is the point of a 2-D grid", () => {
    render(<ColorPalettePicker palette={RAMP} />);
    const cells = options();
    cells[0]!.focus();
    fireEvent.keyDown(cells[0]!, { key: "ArrowDown" });
    expect(cells[3]).toHaveFocus();
  });

  it("edits opacity through its own labelled track", () => {
    const onValueChange = vi.fn();
    render(<ColorPalettePicker palette={RAMP} defaultValue="#fee4e2" onValueChange={onValueChange} />);
    expect(screen.getByText("Opacity")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Alpha" }), { key: "Home" });
    expect(onValueChange).toHaveBeenCalledWith("#fee4e200");
  });

  it("drops the track and the segment together when `alpha` is false", () => {
    render(<ColorPalettePicker palette={RAMP} alpha={false} />);
    expect(screen.queryByRole("slider", { name: "Alpha" })).toBeNull();
    expect(screen.queryByText("Opacity")).toBeNull();
  });
});

/**
 * A swatch's colour may be a `var()` — a theme token or the app's own — and jsdom is the wrong place
 * to resolve one: it accepts `var(--x)` into `style.color` and hands the same string straight back out
 * of `getComputedStyle`, resolving nothing. That is not a gap in the component; it is what the DOM the
 * probe talks to has to be, so it is stubbed HERE rather than worked around in `swatches.ts`.
 *
 * The stub keys on the string the real `getComputedStyle` returns, which is only ever the probe's own
 * inline value — so every other caller (RTL, axe, the layout code) still gets jsdom's real answer.
 */
/* Bound ONCE, at import time. Re-reading it inside the helper would capture the spy on the second
 * call — `vi.spyOn` hands back the EXISTING spy rather than wrapping it again — and the stub would then
 * delegate to itself. It does not fail as a wrong colour; it fails as a stack overflow. */
const REAL_COMPUTED_STYLE = globalThis.getComputedStyle.bind(globalThis);
let stubbedVars: Record<string, string> = {};

function stubCustomProperties(vars: Record<string, string>) {
  stubbedVars = vars;
  vi.spyOn(globalThis, "getComputedStyle").mockImplementation(((element: Element, pseudo?: string | null) => {
    const style = REAL_COMPUTED_STYLE(element, pseudo ?? undefined);
    const resolved = stubbedVars[style.color];
    return resolved === undefined ? style : ({ color: resolved } as CSSStyleDeclaration);
  }) as typeof globalThis.getComputedStyle);
}

/* Built with `token()`, the supported spelling, so this pins the interop too: whatever the helper
 * emits has to be exactly what the resolver looks up and what `meta.token` echoes back. */
const BRAND_TOKEN = token("brand-600");

describe("ColorSwatchPicker — token and custom-property swatches", () => {
  it("announces a swatch's own label instead of its hex, and hands it back on the pick", () => {
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={[{ color: "#7f56d9", label: "Brand" }, "#f04438"]} onValueChange={onValueChange} />);
    // The whole reason to offer a token is its NAME — "Color #7f56d9" withholds the only part that matters.
    const chip = screen.getByRole("option", { name: "Brand" });
    expect(chip).toHaveAttribute("title", "Brand");
    fireEvent.click(chip);
    expect(onValueChange).toHaveBeenCalledWith("#7f56d9", { label: "Brand" });
  });

  it("leaves an unlabelled literal announcing the caller's OWN spelling, exactly as before", () => {
    render(<ColorSwatchPicker swatches={["#7F56D9"]} defaultValue="#7F56D9" />);
    expect(screen.getByRole("option", { name: "Color #7F56D9" })).toBeInTheDocument();
  });

  it("resolves a var() swatch, matches the value against the RESOLVED colour, and reports the token", () => {
    stubCustomProperties({ [BRAND_TOKEN]: "rgb(127, 86, 217)" });
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={[{ color: BRAND_TOKEN, label: "Brand" }, "#f04438"]} value="#7f56d9" onValueChange={onValueChange} />);
    // The caller's value is a hex and the swatch is a var: only resolution can tell they are one colour.
    expect(screen.getByRole("option", { name: "Brand" })).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("option", { name: "Brand" }));
    // Canonical hex in the value; the REFERENCE on its own channel, which is what a caller stores to
    // get the theme axis back (a token is a different colour in dark; a stored hex never is).
    expect(onValueChange).toHaveBeenCalledWith("#7f56d9", { token: BRAND_TOKEN, label: "Brand" });
  });

  it("paints a var() swatch from the caller's own string, so CSS resolves it with or without us", () => {
    render(<ColorSwatchPicker swatches={[{ color: "var(--brand-hero)" }]} />);
    // Unresolved is not unpainted: the chip looks right on the first frame because the browser reads
    // the custom property itself. Resolution only ever buys the MATCH and the announced hex.
    const chip = options()[0]!;
    expect(chip.style.getPropertyValue("--swatch-color")).toBe("var(--brand-hero)");
    expect(chip.firstElementChild).toHaveAttribute("style", expect.stringContaining("var(--brand-hero)") as unknown as string);
  });

  it("warns once and refuses the pick when a var() resolves to nothing real", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={[{ color: "var(--typo)", label: "Nope" }]} defaultValue="#000000" onValueChange={onValueChange} />);
    expect(String(warn.mock.calls[0]?.[0])).toContain('A color swatch of "var(--typo)" could not be resolved');

    fireEvent.click(screen.getByRole("option", { name: "Nope" }));
    // A pick with no colour behind it must emit NOTHING — writing the raw `var()` into the value would
    // poison it (`parseColor` refuses a var, so the panel would jump to black).
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("takes a NAMED CSS colour swatch, because the probe asks the browser rather than parseColor", () => {
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={[{ color: "rebeccapurple", label: "Purple" }]} defaultValue="#000000" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("option", { name: "Purple" }));
    // `parseColor` refuses `rebeccapurple`, so this is NOT a legal `value.color` — and the swatch still
    // works, emitting the hex the browser resolved. `token` carries the name for the same reason a
    // var-backed chip does: the literal parse failed, so the caller's own string is what there is to
    // report. The pair of them is the asymmetry `docs/components/color-picker.md` now writes down.
    expect(onValueChange).toHaveBeenCalledWith("#663399", { token: "rebeccapurple", label: "Purple" });
  });

  it("takes a var() as the VALUE too, displayed resolved and still emitted as canonical hex", () => {
    stubCustomProperties({ [BRAND_TOKEN]: "rgb(127, 86, 217)" });
    const onValueChange = vi.fn();
    render(<ColorSwatchPicker swatches={["#f04438"]} value={BRAND_TOKEN} onValueChange={onValueChange} />);
    // Resolved for display — the preview overlays the hex, and it must not read #000000.
    expect(screen.getByText("7f56d9")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "Color #f04438" }));
    expect(onValueChange).toHaveBeenCalledWith("#f04438");
  });

  it("re-resolves when the theme flips, because a token is a different colour in dark", async () => {
    stubCustomProperties({ [BRAND_TOKEN]: "rgb(127, 86, 217)" });
    render(<ColorSwatchPicker swatches={[{ color: BRAND_TOKEN, label: "Brand" }]} value="#7f56d9" />);
    expect(screen.getByRole("option", { name: "Brand" })).toHaveAttribute("aria-selected", "true");

    // The dark value of the same token. A cache that survived the flip would leave the wrong chip lit.
    stubCustomProperties({ [BRAND_TOKEN]: "rgb(240, 68, 56)" });
    document.documentElement.classList.add("dark");
    await waitFor(() => expect(screen.getByRole("option", { name: "Brand" })).toHaveAttribute("aria-selected", "false"));
    document.documentElement.classList.remove("dark");
  });
});
