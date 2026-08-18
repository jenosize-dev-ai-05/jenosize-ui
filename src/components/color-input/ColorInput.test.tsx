import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { ColorInput } from "./ColorInput";

import type { ColorPickerValue } from "../../lib/color-value";

afterEach(() => {
  vi.restoreAllMocks();
});

const PURPLE: ColorPickerValue = { kind: "solid", color: "#7f56d9" };

function Harness({
  onValueChange,
  ...rest
}: { onValueChange?: (v: ColorPickerValue) => void } & Omit<React.ComponentProps<typeof ColorInput>, "value" | "onValueChange">) {
  const [value, setValue] = React.useState<ColorPickerValue>(PURPLE);
  return (
    <ColorInput
      {...rest}
      value={value}
      onValueChange={(v) => {
        setValue(v);
        onValueChange?.(v);
      }}
    />
  );
}

const bar = () => screen.getByRole("button", { name: /Brand color/ });
const open = async () => {
  fireEvent.click(bar());
  await screen.findByRole("slider", { name: "Hue" });
};

describe("ColorInput — accessibility", () => {
  it("has no axe violations closed", async () => {
    const { container } = render(<Harness label="Brand color" hint="Used on the marketing site" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations open", async () => {
    render(<Harness label="Brand color" commit="confirm" />);
    await open();
    // The popup is portalled, so the assertion runs against the document rather than the container —
    // and `region` is switched off there, the way every other portalled surface's test does it: it is
    // a PAGE-level rule about landmarks, which a component test has no page to satisfy.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it("announces the label AND the current colour, because one without the other is useless", () => {
    render(<Harness label="Brand color" />);
    expect(bar()).toHaveAccessibleName("Brand color #7f56d9");
  });

  it("carries `required` in the NAME, since aria-required is illegal on a button role", () => {
    render(<Harness label="Brand color" required />);
    expect(bar()).toHaveAccessibleName("Brand color #7f56d9 required");
    expect(bar()).not.toHaveAttribute("aria-required");
  });
});

describe("ColorInput — commit", () => {
  it("commits live under `instant`", async () => {
    const onValueChange = vi.fn();
    render(<Harness label="Brand color" onValueChange={onValueChange} />);
    await open();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Hue" }), { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("renders NO footer under `instant` — there is nothing to confirm", async () => {
    render(<Harness label="Brand color" />);
    await open();
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  });

  it("stages under `confirm` and only commits on Apply", async () => {
    const onValueChange = vi.fn();
    render(<Harness label="Brand color" commit="confirm" onValueChange={onValueChange} />);
    await open();

    fireEvent.keyDown(screen.getByRole("slider", { name: "Hue" }), { key: "ArrowRight" });
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("throws the draft away on Cancel, and shows the committed value again on reopen", async () => {
    const onValueChange = vi.fn();
    render(<Harness label="Brand color" commit="confirm" onValueChange={onValueChange} />);
    await open();

    fireEvent.change(screen.getByRole("textbox", { name: "Color value" }), { target: { value: "#00ff00" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull());

    // Re-seeded from the committed value on EVERY open — which is what makes Cancel need no callback.
    await open();
    expect(screen.getByRole("textbox", { name: "Color value" })).toHaveValue("#7f56d9");
  });
});

describe("ColorInput — the bar", () => {
  it("submits the value as CSS through a hidden input", () => {
    const { container } = render(<Harness label="Brand color" name="brand" />);
    const hidden = container.querySelector('input[name="brand"]');
    expect(hidden).toHaveValue("#7f56d9");
  });

  it("has no dead edges — a press on the padding strip opens the picker", async () => {
    render(<Harness label="Brand color" />);
    const shell = bar().parentElement!;
    fireEvent.mouseDown(shell, { target: shell });
    await waitFor(() => expect(screen.getByRole("slider", { name: "Hue" })).toBeInTheDocument());
  });

  it("cannot open while disabled", () => {
    render(<Harness label="Brand color" disabled />);
    fireEvent.click(bar());
    expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull();
  });

  it("shows the placeholder in the quaternary tone when there is no colour", () => {
    render(<ColorInput label="Brand color" value={{ kind: "solid", color: "" }} onValueChange={() => {}} />);
    expect(screen.getByText("Select color").className).toMatch(/\btext-quaternary\b/);
  });

  it("paints a GRADIENT value in the trigger swatch, rather than nesting it into nothing", () => {
    const css = "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)";
    const { container } = render(
      <ColorInput
        label="Brand color"
        value={{
          kind: "gradient",
          type: "linear",
          angle: 90,
          stops: [
            { color: "#ff0000", offset: 0 },
            { color: "#0000ff", offset: 1 },
          ],
        }}
        onValueChange={() => {}}
      />
    );
    // A gradient is already a background LAYER. Wrapping it the way a flat colour is wrapped produces
    // `linear-gradient(linear-gradient(…), …)`, which is not a colour — the browser drops the whole
    // declaration and the chip renders as bare checkerboard, with nothing anywhere reporting it.
    // jsdom re-serializes hex as `rgb()`, so the assertion is on the STRUCTURE: the gradient is the
    // outermost layer, and there is no gradient nested inside a gradient.
    const style = container.querySelector('[aria-hidden="true"]')?.getAttribute("style") ?? "";
    expect(style).toContain("background: linear-gradient(90deg,");
    expect(style).not.toContain("linear-gradient(linear-gradient");
    // …and the bar prints the CSS, since there is no single hex to print.
    expect(screen.getByText(css)).toBeInTheDocument();
  });

  it("paints the invalid ring and the message from a non-empty `error`", () => {
    render(<Harness label="Brand color" error="Pick something legible" />);
    expect(bar()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Pick something legible")).toBeInTheDocument();
  });
});
