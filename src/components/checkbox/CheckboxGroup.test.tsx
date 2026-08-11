import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CheckboxGroup } from "./CheckboxGroup";

/* `required` on a GROUP has no attribute to ride.
 *
 * A single control carries its own `required`/`aria-required`, which is why the frame's `*` is
 * `aria-hidden`. A group cannot: `aria-required` is only valid on widget roles like `radiogroup`,
 * never on a plain `role="group"`. Base UI's CheckboxGroup takes no `required` either — so the
 * component painted the asterisk and wired nothing, and checkbox.md advertised a
 * `hideRequiredIndicator` that "keeps required semantics" which did not exist.
 *
 * RadioGroup is the contrast: its role DOES take `aria-required`, so it passes `required` straight
 * to Base UI and must NOT also announce, or it would say it twice. */

const OPTIONS = [
  { value: "gym", label: "Gym" },
  { value: "meals", label: "Meals" },
];

describe("CheckboxGroup — `required` is announced, not just painted", () => {
  it("puts the requirement in the group's accessible name", () => {
    render(<CheckboxGroup label="Perks" required options={OPTIONS} />);
    expect(screen.getByRole("group")).toHaveAccessibleName("Perks, required");
  });

  it("still announces it when the visual asterisk is suppressed", () => {
    // `hideRequiredIndicator` drops the VISUAL `*` "while keeping required semantics" — so it must
    // not take the announcement with it.
    render(<CheckboxGroup label="Perks" required hideRequiredIndicator options={OPTIONS} />);
    expect(screen.getByRole("group")).toHaveAccessibleName("Perks, required");
  });

  it("says nothing extra when the group is optional", () => {
    render(<CheckboxGroup label="Perks" options={OPTIONS} />);
    expect(screen.getByRole("group")).toHaveAccessibleName("Perks");
  });
});

/* The sibling of `RadioGroup`'s id test. CheckboxGroup does NOT share RadioGroup's defect —
 * every `<Checkbox>` renders its own `Field.Root`, so each option already gets its own labelable
 * scope, and Base UI suffixes the hidden input by value on top of that. Pinned rather than
 * assumed: this is the assertion that would have caught the RadioGroup bug, and the two controls
 * must not drift apart. */
describe("CheckboxGroup — DOM ids", () => {
  it("gives every option its own DOM id, across groups", () => {
    const { container } = render(
      <>
        <CheckboxGroup aria-label="Perks A" options={OPTIONS} />
        <CheckboxGroup aria-label="Perks B" options={OPTIONS} />
      </>
    );

    const inputs = [...container.querySelectorAll('input[type="checkbox"]')];
    expect(inputs.length).toBe(OPTIONS.length * 2);
    expect(new Set(inputs.map((el) => el.id)).size).toBe(inputs.length);
  });
});
