import { render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Progress } from "./Progress";

const RAW_RAMP = /\b(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/;

/** The track carries the role; the fill is its first child, and the overage notch (if any) its second. */
const bar = () => screen.getByRole("progressbar");
const fill = () => bar().firstElementChild as HTMLElement;
/** The notch is the track's only `aria-hidden` child — it exists only while an overage bar is over `max`. */
const notch = () => bar().querySelector("[aria-hidden]") as HTMLElement | null;
const tokens = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Progress", () => {
  it("wires the full ARIA value trio", () => {
    render(<Progress value={75} aria-label="Upload progress" />);
    expect(bar()).toHaveAttribute("aria-valuenow", "75");
    expect(bar()).toHaveAttribute("aria-valuemin", "0");
    expect(bar()).toHaveAttribute("aria-valuemax", "100");
    expect(bar()).toHaveAccessibleName("Upload progress");
  });

  it("respects a custom min/max scale", () => {
    render(<Progress value={3} min={1} max={5} aria-label="Step" />);
    expect(bar()).toHaveAttribute("aria-valuenow", "3");
    expect(bar()).toHaveAttribute("aria-valuemin", "1");
    expect(bar()).toHaveAttribute("aria-valuemax", "5");
    // (3 - 1) / (5 - 1) = 50%
    expect(fill().style.transform).toBe("translateX(-50%)");
  });

  it("fills by transform, never by width — width would animate layout every frame", () => {
    render(<Progress value={40} aria-label="Progress" />);
    expect(fill().style.transform).toBe("translateX(-60%)");
    expect(fill().style.width).toBe("");
    expect(tokens(fill())).toContain("transition-transform");
  });

  it("paints the fill from the SHARED fill table, defaulting to brand", () => {
    const { unmount } = render(<Progress value={40} aria-label="Progress" />);
    expect(tokens(fill())).toContain("bg-brand-solid");
    unmount();
    render(<Progress value={40} color="warning" aria-label="Quota" />);
    expect(tokens(fill())).toContain("bg-warning-solid");
  });

  /* `info` is the -500 SEAL blue, not `SOLID`'s label-safe -600, because nothing is printed on a bar.
   * That is `FILL`'s definition and the reason a bar shares a table with Toast's countdown rather
   * than with a Button; asserting the exact stop is what would catch a "tidy-up" onto `SOLID`. */
  it("takes the seal blue for info — a bar carries no label to be legible under", () => {
    render(<Progress value={40} color="info" aria-label="Sync" />);
    expect(tokens(fill())).toContain("bg-utility-blue-500");
  });

  it("keeps ONE fill colour across the overage notch — position is the signal, not hue", () => {
    render(<Progress value={120} max={100} overage color="error" aria-label="Quota" />);
    expect(tokens(fill())).toContain("bg-error-solid");
    expect(tokens(fill()).filter((c) => c.startsWith("bg-"))).toHaveLength(1);
  });

  it("clamps the PAINT but still reports an out-of-range value", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={150} aria-label="Progress" />);

    // Clamped so the fill cannot slide out of its own clip…
    expect(fill().style.transform).toBe("translateX(-0%)");
    // …but aria still says what the caller actually passed, and the mistake is reported.
    expect(bar()).toHaveAttribute("aria-valuenow", "150");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`value` must be between 0 and 100 — got 150"));
  });

  it("warns on a negative value and floors the fill", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={-10} aria-label="Progress" />);
    expect(fill().style.transform).toBe("translateX(-100%)");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`value` must be between 0 and 100 — got -10"));
  });

  it("warns on a degenerate scale instead of silently filling backwards", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={5} min={10} max={10} aria-label="Progress" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`max` (10) must be greater than `min` (10)"));
    expect(fill().style.transform).toBe("translateX(-100%)");
  });

  it("warns when it has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={50} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs an accessible name"));
  });

  it("accepts aria-labelledby as the name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <span id="p-label">Uploading files</span>
        <Progress value={50} aria-labelledby="p-label" />
      </>
    );
    expect(bar()).toHaveAccessibleName("Uploading files");
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("needs an accessible name"));
  });

  it("shows no value readout by default, and no aria-valuetext for a bare percentage", () => {
    render(<Progress value={75} aria-label="Progress" />);
    expect(screen.queryByText("75%")).not.toBeInTheDocument();
    expect(bar()).not.toHaveAttribute("aria-valuetext");
  });

  it.each(["right", "bottom", "top-floating", "bottom-floating"] as const)("renders the value readout for valuePosition=%s", (position) => {
    render(<Progress value={75} valuePosition={position} aria-label="Progress" />);
    expect(screen.getByText("75%")).toBeInTheDocument();
  });

  it("positions a floating readout at the fill's leading edge", () => {
    render(<Progress value={30} valuePosition="top-floating" aria-label="Progress" />);
    const bubble = screen.getByText("30%").parentElement as HTMLElement;
    expect(bubble.style.left).toBe("30%");
    expect(tokens(bubble)).toContain("-translate-x-1/2");
  });

  it("uses formatValue for both the readout and aria-valuetext", () => {
    render(<Progress value={3} min={0} max={12} formatValue={(v, p) => `${v} of 12 files (${Math.round(p)}%)`} valuePosition="right" aria-label="Upload" />);
    expect(screen.getByText("3 of 12 files (25%)")).toBeInTheDocument();
    expect(bar()).toHaveAttribute("aria-valuetext", "3 of 12 files (25%)");
  });

  it("steps the track height by size and keeps the pill corner", () => {
    const { unmount } = render(<Progress value={50} size="sm" aria-label="Progress" />);
    expect(tokens(bar())).toContain("h-1.5");
    expect(tokens(bar())).toContain("rounded-full");
    expect(tokens(bar())).not.toContain("h-2");
    unmount();

    render(<Progress value={50} aria-label="Progress" />);
    expect(tokens(bar())).toContain("h-2");
    expect(tokens(bar())).not.toContain("h-1.5");
  });

  it("clips the fill so the off-track portion never paints outside", () => {
    render(<Progress value={10} aria-label="Progress" />);
    expect(tokens(bar())).toContain("overflow-hidden");
  });

  it("merges className as layout only — on the track when bare, on the wrapper when the value reads", () => {
    const { unmount } = render(<Progress value={50} className="mt-4" aria-label="Progress" />);
    expect(tokens(bar())).toContain("mt-4");
    unmount();

    render(<Progress value={50} valuePosition="right" className="mt-4" aria-label="Progress" />);
    expect(tokens(bar())).not.toContain("mt-4");
    expect(tokens(bar().parentElement as HTMLElement)).toContain("mt-4");
  });

  it("emits no raw ramp-stop classes anywhere", () => {
    const { container } = render(<Progress value={60} valuePosition="bottom-floating" aria-label="Progress" />);
    for (const el of container.querySelectorAll("*")) {
      expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(<Progress value={60} valuePosition="right" aria-label="Upload progress" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Progress — overage", () => {
  it("fills the track and notches where max fell", () => {
    render(<Progress value={125} overage aria-label="Quota" />);
    // The scale's right edge IS the value now, so the fill is full…
    expect(fill().style.transform).toBe("translateX(-0%)");
    // …and `max` sits 100/125 of the way along it.
    expect(notch()?.style.left).toBe("80%");
  });

  it("moves the notch as the overage grows", () => {
    render(<Progress value={200} overage aria-label="Quota" />);
    expect(notch()?.style.left).toBe("50%");
  });

  it("scales the notch off min, not off zero", () => {
    render(<Progress value={130} min={10} max={110} overage aria-label="Quota" />);
    // Scale 10…130: `max` (110) is 100 of the 120-unit span.
    expect(notch()?.style.left).toBe(`${(10_000 / 120).toString()}%`);
    expect(fill().style.transform).toBe("translateX(-0%)");
  });

  it("reads percent-of-max, past 100", () => {
    render(<Progress value={125} overage valuePosition="right" aria-label="Quota" />);
    expect(screen.getByText("125%")).toBeInTheDocument();
  });

  it("hands formatValue the unclamped percent", () => {
    render(<Progress value={60} max={50} overage valuePosition="right" formatValue={(v, p) => `${v} GB · ${Math.round(p)}% of plan`} aria-label="Storage" />);
    expect(screen.getByText("60 GB · 120% of plan")).toBeInTheDocument();
  });

  it("keeps a floating readout on the track, not out past it", () => {
    render(<Progress value={125} overage valuePosition="top-floating" aria-label="Quota" />);
    const bubble = screen.getByText("125%").parentElement as HTMLElement;
    // The bubble points at the fill's leading edge — the readout number would send it 25% too far.
    expect(bubble.style.left).toBe("100%");
  });

  it("reports the overage through aria-valuetext, since the trio deliberately still says what full is", () => {
    render(<Progress value={125} overage aria-label="Quota" />);
    expect(bar()).toHaveAttribute("aria-valuenow", "125");
    expect(bar()).toHaveAttribute("aria-valuemax", "100");
    expect(bar()).toHaveAttribute("aria-valuetext", "125%");
  });

  it("does not warn about a value above max — that is the state it renders", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={125} overage aria-label="Quota" />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("still warns below min, with the one-sided wording", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={-10} overage aria-label="Quota" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`value` must be at least 0 — got -10"));
    expect(fill().style.transform).toBe("translateX(-100%)");
    expect(notch()).toBeNull();
  });

  it("costs nothing until the value exceeds max", () => {
    render(<Progress value={80} overage aria-label="Quota" />);
    expect(fill().style.transform).toBe("translateX(-20%)");
    expect(notch()).toBeNull();
    expect(bar()).not.toHaveAttribute("aria-valuetext");
  });

  it("changes nothing on a degenerate scale — that stays a reported mistake", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={5} min={10} max={10} overage aria-label="Quota" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`max` (10) must be greater than `min` (10)"));
    expect(fill().style.transform).toBe("translateX(-100%)");
    expect(notch()).toBeNull();
  });

  it("reports a non-finite value instead of notching at the left edge", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Progress value={Infinity} overage aria-label="Quota" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`value` must be at least 0 — got Infinity"));
    expect(notch()).toBeNull();
  });

  it("paints the notch in the track's own token, with no raw ramp stop", () => {
    render(<Progress value={125} overage aria-label="Quota" />);
    const el = notch() as HTMLElement;
    expect(tokens(el)).toContain("bg-primary");
    expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
  });

  it("has no axe violations while over max", async () => {
    const { container } = render(<Progress value={125} overage valuePosition="right" aria-label="Quota usage" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
