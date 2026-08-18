import { fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { GradientPicker, type GradientValue } from "./GradientPicker";

import type { ColorPickMeta } from "./swatches";

afterEach(() => {
  vi.restoreAllMocks();
});

const RED_BLUE: GradientValue = {
  kind: "gradient",
  type: "linear",
  angle: 90,
  stops: [
    { color: "#ff0000", offset: 0 },
    { color: "#0000ff", offset: 1 },
  ],
};

function Harness({
  initial = RED_BLUE,
  onValueChange,
  ...rest
}: { initial?: GradientValue; onValueChange?: (v: GradientValue, meta?: ColorPickMeta) => void } & Omit<
  React.ComponentProps<typeof GradientPicker>,
  "value" | "onValueChange"
>) {
  const [value, setValue] = React.useState(initial);
  return (
    <GradientPicker
      {...rest}
      value={value}
      onValueChange={(v, meta) => {
        setValue(v);
        // Forwarded with the SAME arity it arrived with, the way `emitPick` emits it — spelling this
        // `onValueChange?.(v, meta)` would make every ordinary edit a two-argument call and quietly
        // destroy the one guarantee the meta channel makes about the calls that carry nothing.
        if (meta === undefined) onValueChange?.(v);
        else onValueChange?.(v, meta);
      }}
    />
  );
}

/** jsdom's rect is all zeros, and `useTrackDrag` refuses to emit `NaN` from one. */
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

const rail = () => screen.getByRole("group", { name: "Gradient stops" });
const area = () => screen.getByRole("group", { name: "Gradient direction and stops" });
const railThumbs = () => within(rail()).getAllByRole("slider");

describe("GradientPicker — accessibility", () => {
  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("names every stop by WHERE it is, which is the only thing that distinguishes two of them", () => {
    render(<Harness />);
    expect(screen.getAllByRole("slider", { name: "Gradient stop at 0%" })).not.toHaveLength(0);
    expect(screen.getAllByRole("slider", { name: "Gradient stop at 100%" })).not.toHaveLength(0);
  });
});

describe("GradientPicker — the direction area", () => {
  it("derives both endpoints from the angle, so 90deg runs left to right", () => {
    render(<Harness />);
    const [start, end] = within(area()).getAllByRole("slider");
    expect(start).toHaveStyle({ left: "0%", top: "50%" });
    expect(end).toHaveStyle({ left: "100%", top: "50%" });
  });

  it("puts 0deg at the top, because CSS measures clockwise from north", () => {
    render(<Harness initial={{ ...RED_BLUE, angle: 0 }} />);
    const [, end] = within(area()).getAllByRole("slider");
    expect(end).toHaveStyle({ left: "50%", top: "0%" });
  });

  it("sets the angle from a dragged endpoint, and the OPPOSITE end sets its mirror", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    stubRect(area(), { left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 });
    const [start, end] = within(area()).getAllByRole("slider");

    // A press on a handle BUBBLES to the area, which is the gesture owner — so the press lands at
    // the handle's own position (a no-op) and the MOVE is what re-aims it. Drag the end handle to
    // the top edge → 0deg.
    fireEvent.pointerDown(end!, { button: 0, pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(area(), { pointerId: 1, clientX: 100, clientY: 0 });
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ angle: 0 }));
    fireEvent.pointerUp(area(), { pointerId: 1 });

    // The START handle at the top means the gradient points DOWN — 180deg.
    fireEvent.pointerDown(start!, { button: 0, pointerId: 2, clientX: 0, clientY: 100 });
    fireEvent.pointerMove(area(), { pointerId: 2, clientX: 100, clientY: 0 });
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ angle: 180 }));
  });

  it("turns the angle with the arrow keys", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const [, end] = within(area()).getAllByRole("slider");
    fireEvent.keyDown(end!, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ angle: 91 }));
  });
});

describe("GradientPicker — the stop rail", () => {
  it("adds a stop on a press, in the colour the ramp ALREADY shows there", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    stubRect(rail(), { left: 0, top: 0, width: 200, height: 12, right: 200, bottom: 12 });

    fireEvent.pointerDown(rail(), { button: 0, pointerId: 1, clientX: 100, clientY: 6 });
    // Half way along red → blue is #800080, NOT red. Taking the nearest stop's colour would change
    // the gradient a click was supposed to leave alone.
    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        stops: [
          { color: "#ff0000", offset: 0 },
          { color: "#800080", offset: 0.5 },
          { color: "#0000ff", offset: 1 },
        ],
      })
    );
  });

  it("moves a stop with the arrow keys and keeps the list sorted", () => {
    const onValueChange = vi.fn();
    render(
      <Harness
        initial={{
          ...RED_BLUE,
          stops: [
            { color: "#ff0000", offset: 0 },
            { color: "#00ff00", offset: 0.5 },
            { color: "#0000ff", offset: 1 },
          ],
        }}
        onValueChange={onValueChange}
      />
    );
    fireEvent.keyDown(railThumbs()[1]!, { key: "ArrowRight" });
    const stops = onValueChange.mock.calls.at(-1)?.[0].stops;
    expect(stops.map((s: { offset: number }) => s.offset)).toEqual([0, 0.51, 1]);
  });

  it("removes a focused stop with Delete — but never below two", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Harness
        initial={{
          ...RED_BLUE,
          stops: [
            { color: "#ff0000", offset: 0 },
            { color: "#00ff00", offset: 0.5 },
            { color: "#0000ff", offset: 1 },
          ],
        }}
        onValueChange={onValueChange}
      />
    );
    fireEvent.keyDown(railThumbs()[1]!, { key: "Delete" });
    expect(onValueChange.mock.calls.at(-1)?.[0].stops).toHaveLength(2);

    onValueChange.mockClear();
    rerender(<Harness onValueChange={onValueChange} />);
    fireEvent.keyDown(railThumbs()[0]!, { key: "Delete" });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("GradientPicker — the stop rows", () => {
  it("edits a stop's colour through its own value pair", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const inputs = screen.getAllByRole("textbox", { name: "Color value" });
    fireEvent.change(inputs[0]!, { target: { value: "#00ff00" } });
    expect(onValueChange.mock.calls.at(-1)?.[0].stops[0]).toEqual({ color: "#00ff00", offset: 0 });
  });

  it("edits a stop's position through the percentage box", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const offsets = screen.getAllByRole("textbox", { name: "Stop position" });
    fireEvent.change(offsets[0]!, { target: { value: "25" } });
    expect(onValueChange.mock.calls.at(-1)?.[0].stops[0]).toEqual({ color: "#ff0000", offset: 0.25 });
  });

  it("hides the remove button at the minimum rather than disabling it", () => {
    const two = render(<Harness />);
    expect(screen.queryByRole("button", { name: /Remove the stop/ })).toBeNull();
    // A second `render`, not a `rerender`: `initial` seeds `useState` and is read once by design.
    two.unmount();

    render(
      <Harness
        initial={{
          ...RED_BLUE,
          stops: [
            { color: "#ff0000", offset: 0 },
            { color: "#00ff00", offset: 0.5 },
            { color: "#0000ff", offset: 1 },
          ],
        }}
      />
    );
    expect(screen.getAllByRole("button", { name: /Remove the stop/ })).toHaveLength(3);
  });

  it("adds a stop in the WIDEST gap, so Add never stacks two on one offset", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onValueChange.mock.calls.at(-1)?.[0].stops[1]).toEqual({ color: "#800080", offset: 0.5 });
  });
});

describe("GradientPicker — type and reverse", () => {
  it("switches the type without touching the stops", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Gradient type" }), { target: { value: "angular" } });
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ type: "angular", stops: RED_BLUE.stops }));
  });

  it("reverses the ramp and LEAVES the angle alone — that is a different edit", () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Reverse gradient" }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      ...RED_BLUE,
      angle: 90,
      stops: [
        { color: "#0000ff", offset: 0 },
        { color: "#ff0000", offset: 1 },
      ],
    });
  });
});

/** What `toCss` makes of {@link RED_BLUE} — the fallback name of an unlabelled chip. */
const RED_BLUE_CSS = "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)";

describe("GradientPicker — saved gradients", () => {
  it("has no axe violations with the saved row open", async () => {
    const { container } = render(<Harness swatches={[RED_BLUE, { gradient: { ...RED_BLUE, angle: 45 }, label: "Sunset" }]} onAddSwatch={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("omits the whole section when `swatches` is absent, and shows an empty message for []", () => {
    const { rerender } = render(<Harness />);
    expect(screen.queryByText("Saved")).toBeNull();

    rerender(<Harness swatches={[]} />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
    // NOT "No colors to choose from" — that sentence is false in front of a row of ramps.
    expect(screen.getByText("No gradients to choose from")).toBeInTheDocument();
  });

  it("names a chip by its CSS, and a labelled one by its label", () => {
    render(<Harness swatches={[RED_BLUE, { gradient: { ...RED_BLUE, angle: 45 }, label: "Sunset" }]} />);
    expect(screen.getByRole("option", { name: `Gradient ${RED_BLUE_CSS}` })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Sunset" })).toBeInTheDocument();
  });

  it("marks a swatch selected by what the ramp IS, not by how it was declared", () => {
    render(
      <Harness
        swatches={[
          // The same gradient, stops declared end-first. A stop's offset is its identity, so this is
          // the value in force and the chip must say so.
          {
            gradient: {
              ...RED_BLUE,
              stops: [
                { color: "#0000ff", offset: 1 },
                { color: "#ff0000", offset: 0 },
              ],
            },
            label: "Same",
          },
          { gradient: { ...RED_BLUE, angle: 45 }, label: "Turned" },
        ]}
      />
    );
    expect(screen.getByRole("option", { name: "Same" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Turned" })).toHaveAttribute("aria-selected", "false");
  });

  it("emits the whole value on a pick, with the label as its meta", () => {
    const onValueChange = vi.fn();
    const turned: GradientValue = {
      ...RED_BLUE,
      type: "radial",
      stops: [
        { color: "#00ff00", offset: 0 },
        { color: "#000000", offset: 1 },
      ],
    };
    render(<Harness swatches={[{ gradient: turned, label: "Moss" }]} onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole("option", { name: "Moss" }));
    expect(onValueChange).toHaveBeenCalledWith(turned, { label: "Moss" });
  });

  it("emits with ONE argument when the swatch has no name to report", () => {
    const onValueChange = vi.fn();
    render(<Harness swatches={[{ ...RED_BLUE, angle: 45 }]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("option", { name: /^Gradient/ }));
    expect(onValueChange.mock.calls[0]).toHaveLength(1);
  });

  it("refuses a pick whose stop resolved to nothing real, rather than writing a `var()` into the value", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onValueChange = vi.fn();
    render(
      <Harness
        swatches={[
          {
            gradient: {
              ...RED_BLUE,
              stops: [
                { color: "var(--brand-hero)", offset: 0 },
                { color: "#0000ff", offset: 1 },
              ],
            },
            label: "Hero",
          },
        ]}
        onValueChange={onValueChange}
      />
    );
    // jsdom resolves no custom property, so the whole ramp is refused — a partial one would leave a
    // `var()` where `GradientStop.color` promises hex, and every stop row below would read black.
    fireEvent.click(screen.getByRole("option", { name: "Hero" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("offers Add only when the caller can receive it, named by WHAT it saves", () => {
    const onAddSwatch = vi.fn();
    const { rerender } = render(<Harness swatches={[]} />);
    expect(screen.queryByRole("button", { name: /^Save/ })).toBeNull();

    rerender(<Harness swatches={[]} onAddSwatch={onAddSwatch} />);
    // Named by its gradient rather than "Add", which is what keeps it distinct from the stop list's
    // own Add — two buttons announcing "Add" in one panel are unusable by name alone.
    fireEvent.click(screen.getByRole("button", { name: `Save ${RED_BLUE_CSS}` }));
    expect(onAddSwatch).toHaveBeenCalledWith(RED_BLUE);
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });

  it("keeps Add PRESENT but inert while a save is in flight", () => {
    const onAddSwatch = vi.fn();
    render(<Harness swatches={[]} onAddSwatch={onAddSwatch} addingSwatch />);
    const add = screen.getByRole("button", { name: `Save ${RED_BLUE_CSS}` });
    expect(add).toBeDisabled();
    fireEvent.click(add);
    expect(onAddSwatch).not.toHaveBeenCalled();
  });
});

describe("GradientPicker — the minimum", () => {
  it("reports a caller who passes fewer than two stops", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Harness initial={{ ...RED_BLUE, stops: [{ color: "#ff0000", offset: 0 }] }} />);
    expect(String(warn.mock.calls[0]?.[0])).toContain("needs at least 2");
  });
});
