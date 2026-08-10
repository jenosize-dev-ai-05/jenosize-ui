import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CheckboxGroup } from "../checkbox/CheckboxGroup";
import { Combobox } from "../combobox/Combobox";
import { DateInput } from "../date-input/DateInput";
import { DatePicker } from "../date-picker/DatePicker";
import { DateRangePicker } from "../date-picker/DateRangePicker";
import { Input } from "../input/Input";
import { NumberInput } from "../number-input/NumberInput";
import { PaymentInput } from "../payment-input/PaymentInput";
import { RadioGroup } from "../radio/Radio";
import { NativeSelect } from "../select/NativeSelect";
import { Select } from "../select/Select";
import { TagInput } from "../tag-input/TagInput";
import { TagInputOuter } from "../tag-input/TagInputOuter";
import { Textarea } from "../textarea/Textarea";
import { VerificationCodeInput } from "../verification-code-input/VerificationCodeInput";

/** The Field-family chrome contract is centralized in FieldFrame/FieldGroupFrame, so a shared
 *  prop must behave the SAME on every control wrapped in one — not just on whichever component
 *  it was first implemented for. `pnpm field:check` proves each control declares + forwards the
 *  props; this proves the forwarding actually reaches the label. */
const OPTIONS = [
  { value: "a", label: "Option A" },
  { value: "b", label: "Option B" },
];

const CONTROLS: ReadonlyArray<{
  name: string;
  render: (p: { required: true; hideRequiredIndicator?: boolean; fullWidth?: boolean; className?: string }) => React.ReactElement;
}> = [
  { name: "Input", render: (p) => <Input label="Field" {...p} /> },
  { name: "Textarea", render: (p) => <Textarea label="Field" {...p} /> },
  { name: "NumberInput", render: (p) => <NumberInput label="Field" {...p} /> },
  { name: "Select", render: (p) => <Select label="Field" options={OPTIONS} {...p} /> },
  { name: "NativeSelect", render: (p) => <NativeSelect label="Field" options={OPTIONS} {...p} /> },
  { name: "Combobox", render: (p) => <Combobox label="Field" options={OPTIONS} {...p} /> },
  { name: "DateInput", render: (p) => <DateInput label="Field" {...p} /> },
  { name: "DatePicker", render: (p) => <DatePicker label="Field" {...p} /> },
  { name: "DateRangePicker", render: (p) => <DateRangePicker label="Field" {...p} /> },
  { name: "PaymentInput", render: (p) => <PaymentInput label="Field" {...p} /> },
  { name: "TagInput", render: (p) => <TagInput label="Field" {...p} /> },
  { name: "TagInputOuter", render: (p) => <TagInputOuter label="Field" {...p} /> },
  { name: "RadioGroup", render: (p) => <RadioGroup label="Field" options={OPTIONS} {...p} /> },
  { name: "CheckboxGroup", render: (p) => <CheckboxGroup label="Field" options={OPTIONS} {...p} /> },
  { name: "VerificationCodeInput", render: (p) => <VerificationCodeInput label="Field" length={6} {...p} /> },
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
      { name: "DatePicker", el: <DatePicker label="X" className="probe-cls" /> },
      { name: "DateRangePicker", el: <DateRangePicker label="X" className="probe-cls" /> },
    ]) {
      const { container, unmount } = render(c.el);
      expect(container.firstElementChild?.className, `${c.name} dropped className`).toContain("probe-cls");
      unmount();
    }
  });

  it("fullWidth DEFAULTS on, and `false` releases the column — on group controls too", () => {
    // The default is `true` across the family. A `w-auto` column already fills a plain block
    // parent, so `false` never read as "hug" where it mattered — it only showed up in a flex row
    // or a grid cell, i.e. exactly where a field is expected to stretch. Opting OUT is the rare
    // case, so it is the one that carries a prop.
    const { container: byDefault } = render(<RadioGroup label="Plan" options={OPTIONS} />);
    expect(byDefault.firstElementChild?.className).toContain("w-full");

    const { container: released } = render(<RadioGroup label="Plan" options={OPTIONS} fullWidth={false} />);
    expect(released.firstElementChild?.className).toContain("w-auto");

    const { container: group } = render(<CheckboxGroup label="Perks" options={OPTIONS} />);
    expect(group.firstElementChild?.className).toContain("w-full");

    const { container: groupReleased } = render(<CheckboxGroup label="Perks" options={OPTIONS} fullWidth={false} />);
    expect(groupReleased.firstElementChild?.className).toContain("w-auto");
  });

  it("the control BOX fills its field column on every control — no control hugs its own content", () => {
    // Select used to be the one outlier: `inline-flex w-auto` on its FieldShell plus `items-start`
    // on the column, so it shrink-wrapped its value while every sibling filled. That made a width
    // utility on `className` a CAP with no floor — the table toolbar's `min-w-40` facet filter
    // rendered ~103px inside the 160px slot it had reserved. Width is the COLUMN's to decide.
    // VerificationCodeInput is excluded for the same reason as the two group controls, by a
    // different mechanism: its box is a fixed SQUARE slot repeated N times, so the row's width is
    // `length × box + gaps` and no single box can carry `w-full`. The COLUMN still fills (asserted
    // by the fullWidth suites below); `shrink-0` on each slot is what keeps the boxes square, which
    // is the guarantee this test is really protecting.
    const BAR_CONTROLS = CONTROLS.filter((c) => c.name !== "RadioGroup" && c.name !== "CheckboxGroup" && c.name !== "VerificationCodeInput");
    for (const c of BAR_CONTROLS) {
      const { container, unmount } = render(c.render({ required: true }));
      // The FieldShell — the ring-bearing box every bar control wraps its input in.
      const box = container.querySelector('[class*="shadow-xs"]');
      expect(box, `${c.name} rendered no FieldShell`).not.toBeNull();
      expect(box?.className, `${c.name}'s box does not fill its column`).toContain("w-full");
      expect(box?.className, `${c.name}'s box hugs its content`).not.toMatch(/(^|\s)(w-auto|inline-flex)(\s|$)/);
      expect(container.firstElementChild?.className, `${c.name}'s column shrink-wraps its box`).not.toContain("items-start");
      unmount();
    }
  });

  it("NO field column declares a flat min-width — an explicit one REPLACES `min-width: auto`", () => {
    // This is a regression guard for a fix that made things worse. A flat `min-w-28` on the column
    // reads like a floor and is the opposite: a flex item's default `min-width: auto` already
    // floors it at min-content, and an explicit min-width REPLACES that, so the column could then
    // shrink BELOW its own content (measured: Input 205 → 112, PaymentInput 243 → 112).
    // Closed-set controls raise MIN-CONTENT instead — see `src/lib/intrinsic-width.tsx`.
    for (const c of CONTROLS) {
      if (c.name === "Textarea") continue; // the one legitimate hand-written floor, asserted below
      const { container, unmount } = render(c.render({ required: true }));
      const cls = container.firstElementChild?.className ?? "";
      expect(cls, `${c.name} declares a flat min-width, which lowers its content floor`).not.toMatch(/(^|\s)min-w-\d/);
      unmount();
    }
  });

  it("Textarea IS the exception — wrapped prose has no closed set to enumerate", () => {
    // Every other control's width can be recovered from its content: a Select's labels are
    // enumerable, a date field's value is bounded by its format. A `<textarea>`'s content is
    // wrapped prose, so its min-content is genuinely degenerate — 77px, narrower than its own
    // placeholder — and a hand-written floor is the only mechanism left.
    const { container } = render(<Textarea label="Field" />);
    expect(container.firstElementChild?.className).toMatch(/(^|\s)min-w-48(\s|$)/);

    // …and it stays overridable, or it would beat a width the caller stated out loud.
    const { container: opted } = render(<Textarea label="Field" className="min-w-0" />);
    expect(opted.firstElementChild?.className).toMatch(/(^|\s)min-w-0(\s|$)/);
    expect(opted.firstElementChild?.className).not.toMatch(/(^|\s)min-w-48(\s|$)/);
  });

  it("a hug-mode Select sizes to its WIDEST option, not the selected one", () => {
    // Left alone, a `fullWidth={false}` trigger hugs the CURRENT value, so the control reflows on
    // every selection — measured 112px on "Owner" and 116px on "Billing manager", i.e. it moved
    // under the cursor picking from it. The sizing layer puts every candidate in one grid cell so
    // min-content resolves to the widest.
    const OPTS = [
      { value: "a", label: "Owner" },
      { value: "b", label: "Billing manager" },
    ];
    const { container } = render(<Select label="Role" options={OPTS} defaultValue="a" fullWidth={false} />);
    const layer = container.querySelector('[aria-hidden="true"].invisible');
    expect(layer, "no sizing layer in hug mode").not.toBeNull();
    expect(layer?.textContent).toContain("Billing manager");

    // …and it is HUG-ONLY: in a filled column the layer would raise min-content for nothing, so a
    // fullWidth field in a narrow grid cell would refuse to shrink past its longest option.
    const { container: filled } = render(<Select label="Role" options={OPTS} defaultValue="a" />);
    expect(filled.querySelector('[aria-hidden="true"].invisible'), "sizing layer leaked into fullWidth").toBeNull();
  });

  it("fullWidth reaches the field COLUMN on every control — not just the inner box", () => {
    // Select used to widen only its trigger, leaving the column `w-auto`: inside a flex row or an
    // `items-start` column the field then refused to stretch while an Input in the same slot did.
    for (const c of CONTROLS) {
      const { container, unmount } = render(c.render({ required: true, fullWidth: true }));
      expect(container.firstElementChild?.className, `${c.name} did not stretch its column`).toContain("w-full");
      unmount();

      // …and it is the DEFAULT — one control quietly keeping `false` is exactly the drift this
      // gate exists to catch, because a form mixing the two renders ragged columns.
      const { container: byDefault, unmount: unmountDefault } = render(c.render({ required: true }));
      expect(byDefault.firstElementChild?.className, `${c.name} does not default to fullWidth`).toContain("w-full");
      unmountDefault();
    }
  });
});
