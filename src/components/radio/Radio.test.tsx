import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { axe } from "vitest-axe";

import { RadioGroup } from "./Radio";

afterEach(() => {
  vi.restoreAllMocks();
});

function Plans(props: React.ComponentProps<typeof RadioGroup>) {
  return (
    <RadioGroup
      aria-label="Plan"
      options={[
        { value: "starter", label: "Starter", hint: "For individuals." },
        { value: "pro", label: "Pro", hint: "For teams." },
        { value: "enterprise", label: "Enterprise" },
      ]}
      {...props}
    />
  );
}

/** Harness for the controlled contract test. */
function ControlledPlans() {
  const [value, setValue] = React.useState("starter");
  return <Plans value={value} onValueChange={setValue} />;
}

describe("RadioGroup", () => {
  it("renders each item's label + hint and selects on click", async () => {
    const user = userEvent.setup();
    render(<Plans />);
    expect(screen.getByText("For individuals.")).toBeInTheDocument();

    const pro = screen.getByRole("radio", { name: "Pro" });
    expect(pro).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByText("Pro"));
    expect(pro).toHaveAttribute("aria-checked", "true");
  });

  it("scales the control and text with the group size", () => {
    const { rerender } = render(<Plans size="md" />);
    let control = screen.getByRole("radio", { name: "Starter" });
    expect(control.className).toContain("h-4");
    expect(control.className).toContain("w-4");
    expect(screen.getByText("Starter").className).toContain("text-sm");

    rerender(<Plans size="lg" />);
    control = screen.getByRole("radio", { name: "Starter" });
    expect(control.className).toContain("h-5");
    expect(control.className).toContain("w-5");
    expect(screen.getByText("Starter").className).toContain("text-md");
  });

  it("control is a bg circle with a strong ring that turns brand only on selection — no hover/active styling", () => {
    render(<Plans defaultValue="pro" />);
    const control = screen.getByRole("radio", { name: "Pro" });
    expect(control.className).toContain("rounded-full");
    expect(control.className).toContain("ring-inset");
    expect(control.className).toContain("ring-border-strong");
    expect(control.className).toContain("data-[checked]:bg-bg-brand");
    expect(control.className).toContain("data-[checked]:ring-border-brand-solid");
    // UUI has NO hover and NO active state on the control (Checkbox/Switch parity).
    expect(control.className).not.toMatch(/hover:/);
    expect(control.className).not.toMatch(/active:/);
  });

  it("keeps the indicator dot mounted and toggles it via opacity (UUI structure)", () => {
    render(<Plans defaultValue="pro" />);
    const unchecked = screen.getByRole("radio", { name: "Starter" });
    const dot = unchecked.querySelector("span");
    expect(dot).not.toBeNull();
    expect((dot as HTMLElement).className).toContain("opacity-0");
    expect((dot as HTMLElement).className).toContain("data-[checked]:opacity-100");
    expect((dot as HTMLElement).className).toContain("bg-fg-on-brand");
  });

  it("disables every control when the group is disabled (faded control, not-allowed cursor)", () => {
    render(<Plans disabled defaultValue="pro" />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-disabled", "true");
      expect(radio.className).toContain("opacity-50");
      expect(radio.className).toContain("cursor-not-allowed");
      expect(radio.className).toContain("data-[unchecked]:bg-bg-muted");
    }
  });

  it("invalid paints the error ring; error renders the message and implies invalid", () => {
    const { rerender } = render(<Plans invalid />);
    let control = screen.getByRole("radio", { name: "Pro" });
    expect(control.className).toContain("ring-border-error");
    expect(control.className).toContain("outline-ring-error");

    rerender(<Plans error="Select a plan to continue" />);
    control = screen.getByRole("radio", { name: "Pro" });
    expect(control.className).toContain("ring-border-error");
    expect(screen.getByText("Select a plan to continue")).toBeInTheDocument();
  });

  it("bordered wraps each item in a card that highlights its border on select", async () => {
    const user = userEvent.setup();
    render(<Plans bordered />);
    const proCard = screen.getByRole("radio", { name: "Pro" }).closest("label") as HTMLElement;
    expect(proCard.className).toContain("rounded-xl");
    // Inset ring, never a border — so checking the option cannot resize its card (src/lib/surface.ts).
    expect(proCard.className).toContain("ring-1 ring-border ring-inset");
    expect(proCard.className).toContain("has-[[data-checked]]:ring-2");
    expect(proCard.className).toContain("has-[[data-checked]]:ring-border-brand");

    const pro = screen.getByRole("radio", { name: "Pro" });
    expect(pro).not.toHaveAttribute("data-checked");
    await user.click(screen.getByText("Pro"));
    expect(pro).toHaveAttribute("data-checked");
  });

  it("has no axe violations (plain and bordered)", async () => {
    const { container } = render(
      <div>
        <Plans defaultValue="pro" />
        <Plans bordered defaultValue="starter" aria-label="Plan bordered" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders items from the `options` prop (data-first) and selects on click", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroup
        aria-label="Plan"
        options={[
          { value: "starter", label: "Starter", hint: "For individuals." },
          { value: "pro", label: "Pro", hint: "For teams." },
          { value: "enterprise", label: "Enterprise", disabled: true },
        ]}
      />
    );
    expect(screen.getByText("For individuals.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Enterprise" })).toHaveAttribute("aria-disabled", "true");

    const pro = screen.getByRole("radio", { name: "Pro" });
    expect(pro).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByText("Pro"));
    expect(pro).toHaveAttribute("aria-checked", "true");
  });

  it("renders titled clusters from grouped options (nested { label, options })", () => {
    render(
      <RadioGroup
        aria-label="Plan"
        options={[
          {
            label: "Personal",
            options: [
              { value: "free", label: "Free" },
              { value: "pro", label: "Pro" },
            ],
          },
          { label: "Business", options: [{ value: "team", label: "Team" }] },
        ]}
      />
    );
    // Section headings render (non-interactive), plus every nested radio.
    expect(screen.getByText("Personal")).toBeInTheDocument();
    expect(screen.getByText("Business")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Free" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Team" })).toBeInTheDocument();
  });

  it("supports the controlled contract (value + onValueChange)", async () => {
    const user = userEvent.setup();
    render(<ControlledPlans />);
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByText("Pro"));
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveAttribute("aria-checked", "false");
  });

  it("names the group from a visible `label` (aria-labelledby) — no aria-label needed", () => {
    render(
      <RadioGroup
        label="Billing plan"
        required
        hint="Choose the plan for this workspace."
        options={[
          { value: "starter", label: "Starter" },
          { value: "pro", label: "Pro" },
        ]}
      />
    );
    // The visible group label supplies the radiogroup's accessible name.
    expect(screen.getByRole("radiogroup", { name: "Billing plan" })).toBeInTheDocument();
    // Group-level hint renders under the group.
    expect(screen.getByText("Choose the plan for this workspace.")).toBeInTheDocument();
  });

  it("shows a group-level error (and hides the hint) when `error` is set", () => {
    render(
      <RadioGroup
        label="Billing plan"
        hint="Choose the plan for this workspace."
        error="Please pick a plan."
        options={[{ value: "starter", label: "Starter" }]}
      />
    );
    expect(screen.getByText("Please pick a plan.")).toBeInTheDocument();
    // Hint is suppressed while the error shows (AGENTS §6).
    expect(screen.queryByText("Choose the plan for this workspace.")).not.toBeInTheDocument();
  });

  it("submits the selection through the hidden input when `name` is set", () => {
    let submitted: FormDataEntryValue | null = null;
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitted = new FormData(e.currentTarget).get("plan");
        }}
      >
        <Plans name="plan" defaultValue="pro" />
        <button type="submit">Go</button>
      </form>
    );
    screen.getByText("Go").click();
    expect(submitted).toBe("pro");
  });
});
