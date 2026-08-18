import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, afterEach } from "vitest";
import { axe } from "vitest-axe";

import { Switch } from "./Switch";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Switch", () => {
  it("wires the label to toggle the switch when it is clicked", async () => {
    const user = userEvent.setup();
    render(<Switch label="Wi-Fi" />);
    const sw = screen.getByRole("switch");
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByText("Wi-Fi"));
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("renders a hint as supporting text under the label", () => {
    render(<Switch label="Email notifications" hint="Get a nudge when someone replies." />);
    expect(screen.getByText("Get a nudge when someone replies.")).toBeInTheDocument();
  });

  it("warns in dev for a switch without an accessible name, and stays quiet with a label or aria-label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Switch />);
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockClear();
    rerender(<Switch label="Sound" />);
    expect(warn).not.toHaveBeenCalled();

    warn.mockClear();
    rerender(<Switch aria-label="Sound" />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("applies per-size track geometry and label typography", () => {
    const { rerender } = render(<Switch size="md" label="Small" />);
    expect(screen.getByRole("switch").className).toContain("h-5");
    expect(screen.getByRole("switch").className).toContain("w-9");
    expect(screen.getByText("Small").className).toContain("text-sm");

    rerender(<Switch size="lg" label="Medium" />);
    expect(screen.getByRole("switch").className).toContain("h-6");
    expect(screen.getByRole("switch").className).toContain("w-11");
    expect(screen.getByText("Medium").className).toContain("text-md");
  });

  it("carries the checked travel class on the thumb", () => {
    render(<Switch label="On" defaultChecked />);
    const sw = screen.getByRole("switch");
    expect(sw).toHaveAttribute("aria-checked", "true");
    // Base UI renders the thumb plus a hidden input, so target the thumb by its travel class.
    // The default md track travels 16px; lg travels 20px (`translate-x-5`).
    expect(sw.querySelector('[class*="translate-x-4"]')).not.toBeNull();
  });

  it("disabled fades only the pill (opacity-50 + not-allowed) and keeps the label full-color", () => {
    render(<Switch label="Disabled" disabled />);
    // Base UI Switch.Root is a role="switch" span → aria-disabled, not the disabled attribute.
    const sw = screen.getByRole("switch");
    expect(sw).toHaveAttribute("aria-disabled", "true");
    expect(sw.className).toContain("opacity-50");
    expect(sw.className).toContain("cursor-not-allowed");
    const label = screen.getByText("Disabled");
    // UUI dims only the pill; the label keeps its color (never swapped to a disabled gray).
    expect(label.className).toContain("text-secondary");
    expect(label.className).not.toContain("text-fg-disabled");
  });

  it("the whole row is clickable — clicking the hint text toggles the switch", async () => {
    const user = userEvent.setup();
    render(<Switch label="Notifications" hint="Click me too" />);
    const sw = screen.getByRole("switch");
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByText("Click me too"));
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("renders a hint-only text column (aria-label name) and the whole row still toggles", async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Data sharing" hint="Anonymous usage statistics only." />);
    const sw = screen.getByRole("switch");
    // The consumer's aria-label is on the control. (Base UI additionally auto-wires
    // aria-labelledby to the wrapping OptionRow <label>, so the computed accessible
    // name lists the aria-label first, then the hint text.)
    expect(sw).toHaveAttribute("aria-label", "Data sharing");
    expect(sw).toHaveAccessibleName(/^Data sharing/);
    const hint = screen.getByText("Anonymous usage statistics only.");
    expect(sw).toHaveAttribute("aria-describedby", hint.id);
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(hint);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("participates in native forms: name/value submit while on, are omitted while off", async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Switch name="marketing" value="yes" label="Marketing emails" defaultChecked />
        <Switch name="digest" value="weekly" label="Weekly digest" />
      </form>
    );
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(Object.fromEntries(new FormData(form))).toEqual({ marketing: "yes" });

    await user.click(screen.getByText("Weekly digest"));
    expect(Object.fromEntries(new FormData(form))).toEqual({ marketing: "yes", digest: "weekly" });
  });

  it("required marks the hidden input for native validation", () => {
    const { container } = render(<Switch name="terms" value="accepted" required label="Accept the terms" />);
    const input = container.querySelector('input[name="terms"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.required).toBe(true);
    expect(input.checkValidity()).toBe(false); // off + required → blocks submit
  });

  it("bordered wraps the switch + text in a card that highlights its border on check", async () => {
    const user = userEvent.setup();
    render(<Switch label="Notifications" hint="Card style." bordered />);
    const sw = screen.getByRole("switch");
    const card = sw.parentElement as HTMLElement;
    // Full-width bordered card with the selected-edge highlight wired via :has().
    expect(card.className).toContain("rounded-xl");
    // Inset ring, never a border — so checking the option cannot resize its card (src/lib/surface.ts).
    expect(card.className).toContain("ring-1 ring-secondary ring-inset");
    expect(card.className).toContain("has-[[data-checked]]:ring-2");
    expect(card.className).toContain("has-[[data-checked]]:ring-brand");
    // Toggling flips data-checked so the has-selector is reachable.
    expect(sw).not.toHaveAttribute("data-checked");
    await user.click(screen.getByText("Notifications"));
    expect(sw).toHaveAttribute("data-checked");
  });

  it("has no axe violations (labeled, hinted, and standalone)", async () => {
    const { container } = render(
      <div>
        <Switch label="Marketing emails" hint="Product news and occasional tips." />
        <Switch aria-label="Standalone" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("OptionRow — the hint is a description, never part of the name", () => {
  it("keeps an `aria-label`-named row's name free of its hint", () => {
    // Base UI points the control's `aria-labelledby` at the wrapping `<label>` — OptionRow's row
    // element — and computing that element's text recurses through its descendants: the control
    // AND the hint. With a visible label the host overrides `aria-labelledby` to the label span, so
    // the hint is excluded; without one, the measured name was
    // "Dark mode Follows the system by default".
    render(<Switch aria-label="Dark mode" hint="Follows the system by default" />);
    const control = screen.getByRole("switch");
    expect(control).toHaveAccessibleName("Dark mode");
    // Still announced — a describedby reference resolves text through `aria-hidden`.
    expect(control).toHaveAccessibleDescription("Follows the system by default");
  });

  it("is unchanged when there IS a visible label", () => {
    render(<Switch label="Dark mode" hint="Follows the system by default" />);
    const control = screen.getByRole("switch");
    expect(control).toHaveAccessibleName("Dark mode");
    expect(control).toHaveAccessibleDescription("Follows the system by default");
  });

  it("honours a caller's `aria-labelledby` / `aria-describedby` when it renders no label of its own", () => {
    // Both attributes are set AFTER the `{...rest}` spread, so writing `undefined` there ERASED the
    // caller's value rather than falling back to it — a standalone switch pointed at a label the
    // caller already renders had NO accessible name, silently and only in a browser.
    render(
      <>
        <span id="ext-label">Auto-update</span>
        <span id="ext-desc">Checks nightly</span>
        <Switch aria-labelledby="ext-label" aria-describedby="ext-desc" />
      </>
    );
    const control = screen.getByRole("switch");
    expect(control).toHaveAccessibleName("Auto-update");
    expect(control).toHaveAccessibleDescription("Checks nightly");
  });

  it("lets its own `label` win over a caller's `aria-labelledby`", () => {
    render(
      <>
        <span id="loser">Ignored</span>
        <Switch label="Dark mode" aria-labelledby="loser" />
      </>
    );
    expect(screen.getByRole("switch")).toHaveAccessibleName("Dark mode");
  });
});
