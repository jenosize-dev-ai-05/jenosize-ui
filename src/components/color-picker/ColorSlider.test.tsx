import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { JenosizeUIProvider } from "../../provider/Provider";

import { ColorSlider } from "./ColorSlider";
import { trackKeyStep } from "./track-drag";

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * jsdom reports an all-zero `getBoundingClientRect()`, and `useTrackDrag` refuses to emit `NaN` from
 * one — so a pointer test has to supply the rect the browser would have. `calendar/drag.test.tsx`
 * hands its grid a rect the same way. The gesture itself (capture, retargeting, `touch-action`) is
 * proven in Playwright; what jsdom can prove is the MAPPING, which is the part with maths in it.
 */
function stubRect(el: Element, rect: Partial<DOMRect>) {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    toJSON: () => ({}),
    ...rect,
  } as DOMRect);
}

const track = () => screen.getByRole("group");
const thumb = () => screen.getByRole("slider");

describe("ColorSlider — accessibility", () => {
  it("has no axe violations on either channel", async () => {
    const hue = render(<ColorSlider channel="hue" value={259} onValueChange={() => {}} />);
    expect(await axe(hue.container)).toHaveNoViolations();
    hue.unmount();

    const alpha = render(<ColorSlider channel="alpha" baseColor="#7f56d9" value={0.5} onValueChange={() => {}} />);
    expect(await axe(alpha.container)).toHaveNoViolations();
  });

  it("publishes the slider contract, so AT reads a value and not a div", () => {
    render(<ColorSlider channel="hue" value={259} onValueChange={() => {}} />);
    expect(thumb()).toHaveAttribute("aria-valuenow", "259");
    expect(thumb()).toHaveAttribute("aria-valuemax", "360");
    expect(thumb()).toHaveAttribute("aria-valuetext", "259 degrees");
    expect(thumb()).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("announces alpha as a percentage, because 0.5 is not what a user set", () => {
    render(<ColorSlider channel="alpha" baseColor="#7f56d9" value={0.5} onValueChange={() => {}} />);
    expect(thumb()).toHaveAttribute("aria-valuenow", "50");
    expect(thumb()).toHaveAttribute("aria-valuetext", "50% opacity");
  });

  it("takes its names from the label layer, not from literals", () => {
    render(
      <JenosizeUIProvider labels={{ colorPicker: { hue: "เฉดสี", hueValue: (c) => `${c.degrees} องศา` } }}>
        <ColorSlider channel="hue" value={100} onValueChange={() => {}} />
      </JenosizeUIProvider>
    );
    expect(thumb()).toHaveAccessibleName("เฉดสี");
    expect(thumb()).toHaveAttribute("aria-valuetext", "100 องศา");
  });
});

describe("ColorSlider — pointer", () => {
  it("sets the value on POINTER DOWN, with no move required", () => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="hue" value={0} onValueChange={onValueChange} />);
    stubRect(track(), { left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });

    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: 100, clientY: 6 });
    // Half way along a 0–360 track. `useDrag` would have recorded an origin and written nothing.
    expect(onValueChange).toHaveBeenCalledWith(180);
  });

  it("clamps a pointer that leaves the track rather than emitting an out-of-range value", () => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="alpha" baseColor="#7f56d9" value={0.5} onValueChange={onValueChange} />);
    stubRect(track(), { left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });

    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: -50, clientY: 6 });
    expect(onValueChange).toHaveBeenCalledWith(0);
  });

  it("ignores a secondary button, so a right-click never repaints the value", () => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="hue" value={0} onValueChange={onValueChange} />);
    stubRect(track(), { left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });

    fireEvent.pointerDown(track(), { button: 2, pointerId: 1, clientX: 100, clientY: 6 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("emits nothing at all from a zero rect, rather than a NaN that would unmount the thumb", () => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="hue" value={0} onValueChange={onValueChange} />);
    // No rect stub — this is jsdom's own all-zero box.
    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: 100, clientY: 6 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("STOPS Escape mid-drag, so cancelling a drag never also closes the enclosing Popover", () => {
    render(<ColorSlider channel="hue" value={0} onValueChange={() => {}} />);
    stubRect(track(), { left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });

    const onDocumentKey = vi.fn();
    document.addEventListener("keydown", onDocumentKey); // bubble phase — where Base UI's dismiss listens

    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: 100, clientY: 6 });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDocumentKey).not.toHaveBeenCalled();

    // …and only while a gesture is live. Once released, Escape belongs to the panel again.
    fireEvent.pointerUp(track(), { pointerId: 1 });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDocumentKey).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", onDocumentKey);
  });
});

describe("ColorSlider — keyboard", () => {
  it.each([
    ["ArrowRight", 260],
    ["ArrowLeft", 258],
    ["ArrowUp", 260],
    ["ArrowDown", 258],
    ["PageUp", 269],
    ["PageDown", 249],
    ["Home", 0],
    ["End", 360],
  ])("%s moves hue to %s", (key, expected) => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="hue" value={259} onValueChange={onValueChange} />);
    fireEvent.keyDown(thumb(), { key });
    expect(onValueChange).toHaveBeenCalledWith(expected);
  });

  it("prevents the default, or an arrow would scroll the Popover body under the thumb", () => {
    render(<ColorSlider channel="hue" value={259} onValueChange={() => {}} />);
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
    fireEvent(thumb(), event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves a key it does not own alone", () => {
    const onValueChange = vi.fn();
    render(<ColorSlider channel="hue" value={259} onValueChange={onValueChange} />);
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    fireEvent(thumb(), event);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("clamps at both ends instead of wrapping, so aria-valuenow stays monotonic", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ColorSlider channel="hue" value={360} onValueChange={onValueChange} />);
    fireEvent.keyDown(thumb(), { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(360);

    rerender(<ColorSlider channel="hue" value={0} onValueChange={onValueChange} />);
    fireEvent.keyDown(thumb(), { key: "ArrowLeft" });
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });
});

describe("ColorSlider — layout", () => {
  it("floors the readout width, so the track cannot resize while it is being dragged", () => {
    render(<ColorSlider channel="hue" value={9} onValueChange={() => {}} />);
    const readout = screen.getByText("9°");
    // `w-9` fits `360°` — the widest string the channel can print, not the current one.
    expect(readout.className).toMatch(/\bw-9\b/);
    expect(readout.className).toMatch(/\btabular-nums\b/);
  });

  it("drops the chip and the readout independently — both are real switches", () => {
    const { container } = render(<ColorSlider channel="hue" value={9} onValueChange={() => {}} swatch={false} readout={false} />);
    expect(screen.queryByText("9°")).toBeNull();
    expect(container.querySelectorAll("span")).toHaveLength(0);
  });
});

describe("trackKeyStep — pure, so the whole keyboard model needs no rect", () => {
  const opts = { axis: "x", step: 0.1, largeStep: 0.5 } as const;

  it("maps ↑/↓ to MORE/LESS on a 1-D track", () => {
    expect(trackKeyStep("ArrowUp", opts)).toEqual({ dx: 0.1, dy: 0 });
    expect(trackKeyStep("ArrowDown", opts)).toEqual({ dx: -0.1, dy: 0 });
  });

  it("maps ↑/↓ to the OTHER AXIS on the area, with up meaning up", () => {
    const area = { axis: "xy", step: 0.1, largeStep: 0.5 } as const;
    expect(trackKeyStep("ArrowUp", area)).toEqual({ dx: 0, dy: -0.1 });
    expect(trackKeyStep("ArrowDown", area)).toEqual({ dx: 0, dy: 0.1 });
    expect(trackKeyStep("ArrowLeft", area)).toEqual({ dx: -0.1, dy: 0 });
  });

  it("reports Home/End as absolutes, not as a step big enough to reach the end", () => {
    expect(trackKeyStep("Home", opts)).toEqual({ absolute: "min" });
    expect(trackKeyStep("End", opts)).toEqual({ absolute: "max" });
  });

  it("returns null for a key it does not own", () => {
    expect(trackKeyStep("Tab", opts)).toBeNull();
    expect(trackKeyStep("a", opts)).toBeNull();
  });
});
