import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CheckboxGroup } from "../checkbox/CheckboxGroup";
import { Combobox } from "../combobox/Combobox";
import { DateInput } from "../date-input/DateInput";
import { Input } from "../input/Input";
import { NumberInput } from "../number-input/NumberInput";
import { PaymentInput } from "../payment-input/PaymentInput";
import { RadioGroup } from "../radio/Radio";
import { NativeSelect } from "../select/NativeSelect";
import { Select } from "../select/Select";
import { TagInput } from "../tag-input/TagInput";
import { TagInputOuter } from "../tag-input/TagInputOuter";
import { Textarea } from "../textarea/Textarea";

/** The Field-family chrome contract is centralized in FieldFrame/FieldGroupFrame, so a shared
 *  prop must behave the SAME on every control wrapped in one — not just on whichever component
 *  it was first implemented for. `pnpm field:check` proves each control declares + forwards the
 *  props; this proves the forwarding actually reaches the label. */
const OPTIONS = [
  { value: "a", label: "Option A" },
  { value: "b", label: "Option B" },
];

const CONTROLS: ReadonlyArray<{ name: string; render: (p: { required: true; hideRequiredIndicator?: boolean; fullWidth?: boolean }) => React.ReactElement }> = [
  { name: "Input", render: (p) => <Input label="Field" {...p} /> },
  { name: "Textarea", render: (p) => <Textarea label="Field" {...p} /> },
  { name: "NumberInput", render: (p) => <NumberInput label="Field" {...p} /> },
  { name: "Select", render: (p) => <Select label="Field" options={OPTIONS} {...p} /> },
  { name: "NativeSelect", render: (p) => <NativeSelect label="Field" options={OPTIONS} {...p} /> },
  { name: "Combobox", render: (p) => <Combobox label="Field" options={OPTIONS} {...p} /> },
  { name: "DateInput", render: (p) => <DateInput label="Field" {...p} /> },
  { name: "PaymentInput", render: (p) => <PaymentInput label="Field" {...p} /> },
  { name: "TagInput", render: (p) => <TagInput label="Field" {...p} /> },
  { name: "TagInputOuter", render: (p) => <TagInputOuter label="Field" {...p} /> },
  { name: "RadioGroup", render: (p) => <RadioGroup label="Field" options={OPTIONS} {...p} /> },
  { name: "CheckboxGroup", render: (p) => <CheckboxGroup label="Field" options={OPTIONS} {...p} /> },
];

describe("Field family — shared frame props", () => {
  for (const c of CONTROLS) {
    it(`${c.name}: required shows the asterisk, hideRequiredIndicator suppresses it`, () => {
      const shown = render(c.render({ required: true }));
      expect(shown.container.textContent).toContain("*");
      shown.unmount();

      render(c.render({ required: true, hideRequiredIndicator: true }));
      expect(screen.queryByText("*")).not.toBeInTheDocument();
    });
  }

  it("className lands on the field column (the layout hook), not swallowed by the primitive root", () => {
    // Base UI's Select.Root / Combobox.Root render NO DOM node, so a className left in their
    // prop spread vanishes without a warning. It has to be pulled out and put on the frame.
    for (const c of [
      { name: "Input", el: <Input label="X" className="probe-cls" /> },
      { name: "Select", el: <Select label="X" options={OPTIONS} className="probe-cls" /> },
      { name: "Combobox", el: <Combobox label="X" options={OPTIONS} className="probe-cls" /> },
      { name: "Textarea", el: <Textarea label="X" className="probe-cls" /> },
    ]) {
      const { container, unmount } = render(c.el);
      expect(container.firstElementChild?.className, `${c.name} dropped className`).toContain("probe-cls");
      unmount();
    }
  });

  it("fullWidth stretches the frame column on group controls too (not just single fields)", () => {
    const { container: auto } = render(<RadioGroup label="Plan" options={OPTIONS} />);
    expect(auto.firstElementChild?.className).toContain("w-auto");

    const { container: full } = render(<RadioGroup label="Plan" options={OPTIONS} fullWidth />);
    expect(full.firstElementChild?.className).toContain("w-full");

    const { container: group } = render(<CheckboxGroup label="Perks" options={OPTIONS} fullWidth />);
    expect(group.firstElementChild?.className).toContain("w-full");
  });

  it("fullWidth reaches the field COLUMN on every control — not just the inner box", () => {
    // Select used to widen only its trigger, leaving the column `w-auto`: inside a flex row or an
    // `items-start` column the field then refused to stretch while an Input in the same slot did.
    for (const c of CONTROLS) {
      const { container, unmount } = render(c.render({ required: true, fullWidth: true }));
      expect(container.firstElementChild?.className, `${c.name} did not stretch its column`).toContain("w-full");
      unmount();
    }
  });
});
