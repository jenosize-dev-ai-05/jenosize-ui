import { fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { token } from "../../lib/token";
import { JenosizeUIProvider } from "../../provider/Provider";

import { ColorPicker } from "./ColorPicker";

import type { ColorPickMeta } from "./swatches";
import type { ColorPickerValue } from "../../lib/color-value";

afterEach(() => {
  vi.restoreAllMocks();
});

const PURPLE: ColorPickerValue = { kind: "solid", color: "#7f56d9" };

/** A real controlled host, because every guarantee here is about what an ECHO does. */
function Harness({
  initial = PURPLE,
  onValueChange,
  ...rest
}: { initial?: ColorPickerValue; onValueChange?: (v: ColorPickerValue, meta?: ColorPickMeta) => void } & Omit<
  React.ComponentProps<typeof ColorPicker>,
  "value" | "onValueChange"
>) {
  const [value, setValue] = React.useState(initial);
  return (
    <ColorPicker
      {...rest}
      value={value}
      onValueChange={(v, meta) => {
        setValue(v);
        // Forwarded with the SAME arity it arrived with, the way `emitPick` emits it — spelling this
        // `onValueChange?.(v, meta)` would make every ordinary edit a two-argument call and destroy
        // the one guarantee the meta channel makes about the calls that carry nothing.
        if (meta === undefined) onValueChange?.(v);
        else onValueChange?.(v, meta);
      }}
    />
  );
}

const areaThumb = () => screen.getByRole("slider", { name: "Saturation and brightness" });
const hueThumb = () => screen.getByRole("slider", { name: "Hue" });
const alphaThumb = () => screen.getByRole("slider", { name: "Alpha" });
const valueInput = () => screen.getByRole("textbox", { name: "Color value" });

describe("ColorPicker — accessibility", () => {
  it("has no axe violations in its full form", async () => {
    const { container } = render(<Harness swatches={["#7f56d9", "#f04438"]} onAddSwatch={() => {}} modes={["solid", "gradient"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with no alpha, one format and no swatches", async () => {
    const { container } = render(<Harness alpha={false} formats={["hex"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("names the plane and both tracks from the label layer", () => {
    render(
      <JenosizeUIProvider labels={{ colorPicker: { area: "พื้นที่สี", hue: "เฉดสี", alpha: "ความทึบ" } }}>
        <Harness />
      </JenosizeUIProvider>
    );
    expect(screen.getByRole("slider", { name: "พื้นที่สี" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "เฉดสี" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "ความทึบ" })).toBeInTheDocument();
  });

  it("announces the plane's two axes together, because one number cannot say where a thumb is", () => {
    render(<Harness />);
    // #7f56d9 is hsv(259, 60%, 85%).
    expect(areaThumb()).toHaveAttribute("aria-valuetext", "Saturation 60%, brightness 85%");
  });
});

describe("ColorPicker — the hue survives the corners", () => {
  it("keeps the hue when the value is dragged to BLACK and back out", () => {
    render(<Harness />);
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");

    // Straight down to v = 0 — the classic reset-to-red case.
    fireEvent.keyDown(areaThumb(), { key: "End" }); // s = 1, v = 1
    for (let i = 0; i < 100; i++) fireEvent.keyDown(areaThumb(), { key: "ArrowDown" });
    expect(areaThumb()).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 0%");
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");

    // …and coming back out paints the hue the user had, not red.
    fireEvent.keyDown(areaThumb(), { key: "PageUp" });
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");
  });

  it("keeps the hue at WHITE, where saturation is 0 and the hue is undefined", () => {
    render(<Harness />);
    fireEvent.keyDown(areaThumb(), { key: "Home" }); // s = 0, v = 0
    for (let i = 0; i < 100; i++) fireEvent.keyDown(areaThumb(), { key: "ArrowUp" });
    expect(areaThumb()).toHaveAttribute("aria-valuetext", "Saturation 0%, brightness 100%");
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");
  });

  it("moves the hue rail without touching saturation or brightness", () => {
    render(<Harness />);
    fireEvent.keyDown(hueThumb(), { key: "ArrowRight" });
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "260");
    expect(areaThumb()).toHaveAttribute("aria-valuetext", "Saturation 60%, brightness 85%");
  });
});

describe("ColorPicker — the value row", () => {
  it("shows the canonical spelling of the current colour", () => {
    render(<Harness />);
    expect(valueInput()).toHaveValue("#7f56d9");
  });

  it("does NOT move the area thumb when the typed value is the same colour spelled differently", () => {
    render(<Harness />);
    const before = areaThumb().getAttribute("aria-valuetext");
    fireEvent.change(valueInput(), { target: { value: "rgb(127, 86, 217)" } });
    expect(areaThumb()).toHaveAttribute("aria-valuetext", before!);
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");
  });

  it("leaves the thumbs and the digits alone while a value is still incomplete", () => {
    render(<Harness />);
    fireEvent.change(valueInput(), { target: { value: "#f0" } });
    // The buffer keeps what the user typed rather than snapping back mid-word…
    expect(valueInput()).toHaveValue("#f0");
    expect(valueInput()).toHaveAttribute("aria-invalid", "true");
    // …and nothing moved.
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "259");
  });

  it("drops the buffer on blur, so the field returns to the canonical spelling", () => {
    render(<Harness />);
    fireEvent.change(valueInput(), { target: { value: "#f0" } });
    fireEvent.blur(valueInput());
    expect(valueInput()).toHaveValue("#7f56d9");
  });

  it("accepts a complete typed colour and moves everything", () => {
    render(<Harness />);
    fireEvent.change(valueInput(), { target: { value: "#00ff00" } });
    expect(hueThumb()).toHaveAttribute("aria-valuenow", "120");
  });

  it("re-emits the SAME colour in the new shape when the format changes", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Color format" }), { target: { value: "rgb" } });
    expect(onValueChange).toHaveBeenCalledWith({ kind: "solid", color: "rgb(127, 86, 217)" });
  });

  it("renders a static label rather than a dropdown when there is only one format", () => {
    render(<Harness formats={["hex"]} />);
    expect(screen.queryByRole("combobox", { name: "Color format" })).toBeNull();
    expect(screen.getByText("Hex")).toBeInTheDocument();
  });

  it("falls back to the head when `formats` narrows under a live pick, and restores it when it widens", () => {
    // The pick is state but the format in force is DERIVED: seeding state from `formats[0]` once
    // left a pick the prop no longer offers, so a picker narrowed to ["hex"] rendered the static
    // "CSS" label. `useColorState`'s format effect cannot catch it — `format` itself never changed.
    const { rerender } = render(<Harness />);
    fireEvent.change(screen.getByRole("combobox", { name: "Color format" }), { target: { value: "css" } });
    expect(screen.getByRole("combobox", { name: "Color format" })).toHaveValue("css");

    rerender(<Harness formats={["hex"]} />);
    expect(screen.queryByRole("combobox", { name: "Color format" })).toBeNull();
    expect(screen.getByText("Hex")).toBeInTheDocument();
    expect(screen.queryByText("CSS")).toBeNull();

    rerender(<Harness />);
    expect(screen.getByRole("combobox", { name: "Color format" })).toHaveValue("css");
  });

  it("edits opacity through its own segment", () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole("textbox", { name: "Opacity percentage" }), { target: { value: "50" } });
    expect(alphaThumb()).toHaveAttribute("aria-valuenow", "50");
    expect(valueInput()).toHaveValue("#7f56d980");
  });

  it("drops the alpha track AND its segment together when `alpha` is false", () => {
    render(<Harness alpha={false} />);
    expect(screen.queryByRole("slider", { name: "Alpha" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Opacity percentage" })).toBeNull();
  });

  it("can never emit a translucent value with `alpha` false, even from a typed one", () => {
    const onValueChange = vi.fn();
    render(<Harness alpha={false} onValueChange={onValueChange} />);
    fireEvent.change(valueInput(), { target: { value: "#00ff0080" } });
    expect(onValueChange).toHaveBeenLastCalledWith({ kind: "solid", color: "#00ff00" });
  });
});

describe("ColorPicker — swatches", () => {
  it("omits the whole section when `swatches` is absent, and shows an empty message for []", () => {
    const { rerender } = render(<Harness />);
    expect(screen.queryByText("Saved")).toBeNull();

    rerender(<Harness swatches={[]} />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("No colors to choose from")).toBeInTheDocument();
  });

  it("marks a swatch selected by COLOUR, not by string, and leaves none selected otherwise", () => {
    render(<Harness swatches={["#7F56D9", "#f04438"]} />);
    // The picker's own spelling is lowercase; the caller's is not. Same colour either way.
    expect(screen.getByRole("option", { name: "Color #7F56D9" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Color #f04438" })).toHaveAttribute("aria-selected", "false");
  });

  it("selects a swatch on click", () => {
    const onValueChange = vi.fn();
    render(<Harness swatches={["#7f56d9", "#f04438"]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("option", { name: "Color #f04438" }));
    expect(onValueChange).toHaveBeenCalledWith({ kind: "solid", color: "#f04438" });
  });

  it("names a labelled swatch by its label and reports which reference the pick came from", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onValueChange = vi.fn();
    // `token()` rather than a hand-written `var(--color-…)`: it is the supported spelling, and using it
    // here also proves the helper's output is accepted by `swatches` unchanged.
    render(<Harness swatches={[{ color: token("utility-blue-700"), label: "Info" }, "#f04438"]} onValueChange={onValueChange} />);
    // Announced as "Info", not "Color var(--color-utility-blue-700)" — a token's whole value is its name.
    expect(screen.getByRole("option", { name: "Info" })).toBeInTheDocument();

    // jsdom resolves no custom property (it hands `var(--x)` straight back), so this chip has no colour
    // behind it and the pick is refused rather than writing an unparseable string into the value. That
    // the REFUSAL is what happens here is the point: the browser path is covered in
    // `ColorSwatchPicker.test.tsx`, where `getComputedStyle` is stubbed.
    fireEvent.click(screen.getByRole("option", { name: "Info" }));
    expect(onValueChange).not.toHaveBeenCalled();

    // A literal beside it still emits with ONE argument — nothing about the shape of an ordinary pick
    // changed when the meta channel was added.
    fireEvent.click(screen.getByRole("option", { name: "Color #f04438" }));
    expect(onValueChange).toHaveBeenCalledWith({ kind: "solid", color: "#f04438" });
  });

  it("offers Add only when the caller can receive it", () => {
    const onAddSwatch = vi.fn();
    const { rerender } = render(<Harness swatches={[]} />);
    expect(screen.queryByRole("button", { name: /Save/ })).toBeNull();

    rerender(<Harness swatches={[]} onAddSwatch={onAddSwatch} />);
    fireEvent.click(screen.getByRole("button", { name: "Save #7f56d9" }));
    expect(onAddSwatch).toHaveBeenCalledWith("#7f56d9");
  });

  it("keeps Add PRESENT but inert while a save is in flight", () => {
    const onAddSwatch = vi.fn();
    const { rerender } = render(<Harness swatches={[]} onAddSwatch={onAddSwatch} addingSwatch />);

    // Present, not withdrawn: withholding `onAddSwatch` would remove the control mid-interaction,
    // which is the whole reason this prop exists rather than being the caller's job.
    const add = screen.getByRole("button", { name: "Save #7f56d9" });
    expect(add).toBeDisabled();
    fireEvent.click(add);
    expect(onAddSwatch).not.toHaveBeenCalled();

    rerender(<Harness swatches={[]} onAddSwatch={onAddSwatch} />);
    fireEvent.click(screen.getByRole("button", { name: "Save #7f56d9" }));
    expect(onAddSwatch).toHaveBeenCalledWith("#7f56d9");
  });
});

describe("ColorPicker — gradient swatches", () => {
  const GRADIENT: ColorPickerValue = {
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color: "#ff0000", offset: 0 },
      { color: "#0000ff", offset: 1 },
    ],
  };

  it("reaches the Gradient tab and stays off the Solid one — they are two lists, not one", () => {
    render(<Harness swatches={["#7f56d9"]} gradientSwatches={[{ gradient: GRADIENT, label: "Sunset" }]} />);
    // On Solid: the colour chip is there and the ramp is not. A gradient cannot be a colour swatch —
    // flattening it would name the chip after a stop it does not look like.
    expect(screen.getByRole("option", { name: "Color #7f56d9" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Sunset" })).toBeNull();

    // Switched through the STRIP rather than by re-rendering with another `initial`: that prop seeds
    // `useState` and is read once, and the tab is the gesture a user actually has.
    fireEvent.click(screen.getByRole("tab", { name: "Gradient" }));
    expect(screen.getByRole("option", { name: "Sunset" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Color #7f56d9" })).toBeNull();
  });

  it("carries a gradient pick's meta out of the panel unwrapped", () => {
    const onValueChange = vi.fn();
    render(
      <Harness
        initial={{ ...GRADIENT, angle: 45 }}
        gradientSwatches={[{ gradient: GRADIENT, label: "Sunset" }]}
        onValueChange={onValueChange}
        addingGradientSwatch={false}
      />
    );
    fireEvent.click(screen.getByRole("option", { name: "Sunset" }));
    expect(onValueChange).toHaveBeenCalledWith(GRADIENT, { label: "Sunset" });
  });

  it("forwards Add to the caller's gradient handler", () => {
    const onAddGradientSwatch = vi.fn();
    render(<Harness initial={GRADIENT} gradientSwatches={[]} onAddGradientSwatch={onAddGradientSwatch} />);
    fireEvent.click(screen.getByRole("button", { name: "Save linear-gradient(90deg, #ff0000 0%, #0000ff 100%)" }));
    expect(onAddGradientSwatch).toHaveBeenCalledWith(GRADIENT);
  });
});

describe("ColorPicker — the mode strip", () => {
  it("renders NO strip when a caller NARROWS `modes` to one — one tab is not a choice", () => {
    render(<Harness modes={["solid"]} />);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("renders the strip BY DEFAULT, now that there is a gradient body to switch to", () => {
    render(<Harness />);
    expect(screen.getByRole("tab", { name: "Solid" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Gradient" })).toBeInTheDocument();
  });

  it("renders the strip for two, with the active tab derived from value.kind", () => {
    render(<Harness modes={["solid", "gradient"]} />);
    expect(screen.getByRole("tab", { name: "Solid" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Gradient" })).toHaveAttribute("aria-selected", "false");
  });

  it("CONVERTS on the first visit to an unused tab, then restores the stash on the way back", () => {
    const onValueChange = vi.fn();
    render(<Harness modes={["solid", "gradient"]} onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole("tab", { name: "Gradient" }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      kind: "gradient",
      type: "linear",
      angle: 90,
      stops: [
        { color: "#7f56d9", offset: 0 },
        { color: "#d956b0", offset: 1 },
      ],
    });

    fireEvent.click(screen.getByRole("tab", { name: "Solid" }));
    expect(onValueChange).toHaveBeenLastCalledWith(PURPLE);
  });

  it("reports a gradient value with no Gradient tab, and shows its first stop rather than emitting", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onValueChange = vi.fn();
    render(
      <Harness
        // Only reachable when a caller NARROWS `modes` — which is exactly when the warning is worth
        // printing, since the default now ships the tab this value needs.
        modes={["solid"]}
        initial={{
          kind: "gradient",
          type: "linear",
          angle: 90,
          stops: [
            { color: "#00ff00", offset: 0 },
            { color: "#0000ff", offset: 1 },
          ],
        }}
        onValueChange={onValueChange}
      />
    );
    expect(String(warn.mock.calls[0]?.[0])).toContain("no tab to edit it in");
    expect(valueInput()).toHaveValue("#00ff00");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("ColorPicker — the eyedropper", () => {
  it("is ABSENT where the browser has no EyeDropper, rather than disabled with no explanation", () => {
    render(<Harness />);
    expect(screen.queryByRole("button", { name: "Pick a color from the screen" })).toBeNull();
  });

  it("samples a colour where the API exists", async () => {
    const open = vi.fn().mockResolvedValue({ sRGBHex: "#00ff00" });
    vi.stubGlobal(
      "EyeDropper",
      class {
        open = open;
      }
    );
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Pick a color from the screen" }));
    await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith({ kind: "solid", color: "#00ff00" }));
    vi.unstubAllGlobals();
  });

  it("stays silent when the sample is cancelled", async () => {
    const open = vi.fn().mockRejectedValue(new Error("AbortError"));
    vi.stubGlobal(
      "EyeDropper",
      class {
        open = open;
      }
    );
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Pick a color from the screen" }));
    await vi.waitFor(() => expect(open).toHaveBeenCalled());
    expect(onValueChange).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("can be dropped by the caller even where it is supported", () => {
    vi.stubGlobal(
      "EyeDropper",
      class {
        open = vi.fn();
      }
    );
    render(<Harness eyedropper={false} />);
    expect(screen.queryByRole("button", { name: "Pick a color from the screen" })).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("ColorPicker — the host contract", () => {
  it("reports a padded host, because a double gutter is invisible in the panel's own markup", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <div style={{ padding: "16px" }}>
        <Harness />
      </div>
    );
    expect(warn.mock.calls.some((c) => String(c[0]).includes("expects an UNPADDED host"))).toBe(true);
  });

  it("says nothing about a host that contributes no gutter", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Harness />);
    expect(warn.mock.calls.some((c) => String(c[0]).includes("expects an UNPADDED host"))).toBe(false);
  });
});
