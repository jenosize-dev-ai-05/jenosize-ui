import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { VerificationCodeInput } from "./VerificationCodeInput";

/* Base UI's `OTPField` owns the engine — auto-advance, arrow navigation, Backspace semantics, RTL,
 * boundary modifiers and paste. We do NOT re-test its engine; we smoke-test that it is WIRED, and
 * test everything that is ours: the frame contract, the grouping arithmetic, the size tables, the
 * validity plumbing and the props we pass through.
 *
 * Class assertions match TOKENS, never substrings: `toContain("size-1")` passes on `size-10`, and
 * this repo has already been bitten by `"py-2.5".includes("py-2")`. */

const slots = (c: HTMLElement) => [...c.querySelectorAll("input")].filter((i) => i.getAttribute("aria-hidden") !== "true");
const group = () => screen.getByRole("group");
const token = (t: string) => new RegExp(String.raw`(^|\s)${t.replaceAll(".", String.raw`\.`)}(\s|$)`);

/** Slots whose edge is ACTUALLY red.
 *
 *  Deliberately not `querySelectorAll('[class*="outline-error_subtle"]')`, the probe every other
 *  Field test uses: `controlBoxClasses` emits `data-[invalid]:outline-error_subtle` unconditionally
 *  (it is the hook for hosts whose box element sets the attribute itself), so the substring matches
 *  on every slot in every state and the probe can only ever pass. The token form requires a
 *  whitespace boundary before the class, which the `data-[invalid]:` prefix does not provide. */
const erroredSlots = (c: HTMLElement) => slots(c).filter((s) => token("outline-error_subtle").test(s.className));

/** The mask glyphs actually painted over the slots — one `<svg>` per FILLED slot while masked. */
const maskGlyphs = (c: HTMLElement) => [...c.querySelectorAll(':scope span[aria-hidden="true"] > svg')];

/** The decorative dashes between groups. */
const separators = (c: HTMLElement) => [...c.querySelectorAll('span[aria-hidden="true"]')].filter((s) => s.textContent === "–");

/** The text a screen reader would get from the GROUP's `aria-describedby` — the hint, or the error
 *  once one shows. Base UI merges the field's description ids onto the group rather than onto each
 *  slot, so this is the element to read them off. */
const describedText = (c: HTMLElement) =>
  (group().getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => c.ownerDocument.querySelector(`#${CSS.escape(id)}`)?.textContent ?? "")
    .join(" ");

describe("VerificationCodeInput — frame contract", () => {
  it("the label names the slot group", () => {
    render(<VerificationCodeInput label="Verification code" length={6} />);
    expect(screen.getByRole("group", { name: "Verification code" })).toBeInTheDocument();
  });

  it('an empty error ("") is NOT an error — the hint stays and no slot reddens', () => {
    // The `useFieldValidity` contract: a NON-EMPTY error implies invalid. Six controls had drifted
    // to `invalid || error != null`, which treats `error=""` as invalid.
    const { container } = render(<VerificationCodeInput label="Code" length={6} error="" hint="Still here" />);
    expect(screen.getByText("Still here")).toBeInTheDocument();
    expect(erroredSlots(container)).toHaveLength(0);
    for (const s of slots(container)) expect(s).not.toHaveAttribute("aria-invalid", "true");
  });

  it("error shows the message, hides the hint, and reddens EVERY slot", () => {
    // An error state that only reaches slot 1 is the failure mode, hence the count assertion.
    const { container } = render(<VerificationCodeInput label="Code" length={6} hint="Hidden now" error="Wrong code" />);
    expect(screen.getByText("Wrong code")).toBeInTheDocument();
    expect(screen.queryByText("Hidden now")).not.toBeInTheDocument();
    expect(erroredSlots(container)).toHaveLength(6);
    for (const s of slots(container)) expect(s).toHaveAttribute("aria-invalid", "true");
  });

  it("required renders the asterisk; hideRequiredIndicator suppresses it", () => {
    const { rerender } = render(<VerificationCodeInput label="Code" length={6} />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();

    rerender(<VerificationCodeInput label="Code" length={6} required />);
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");

    rerender(<VerificationCodeInput label="Code" length={6} required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("invalid alone (no error) still reddens — isInvalid is `invalid || showError`", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} invalid />);
    expect(erroredSlots(container)).toHaveLength(6);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("the tooltip trigger renders after the label and stays enabled while disabled", () => {
    render(<VerificationCodeInput label="Code" length={6} tooltip="Where do I find this?" tooltipDescription="Check your inbox." disabled />);
    expect(screen.getByRole("button", { name: "Where do I find this?" })).toBeEnabled();
  });
});

describe("VerificationCodeInput — geometry", () => {
  it.each([
    ["sm", "size-9"],
    ["md", "size-10"],
    ["lg", "size-11"],
  ] as const)("size=%s puts %s on every slot", (size, cls) => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} size={size} />);
    for (const s of slots(container)) expect(s.className).toMatch(token(cls));
  });

  it("md is the default size", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    expect(slots(container)[0]?.className).toMatch(token("size-10"));
  });

  it.each([
    ["sm", "gap-1.5"],
    ["md", "gap-2"],
    ["lg", "gap-2"],
  ] as const)("size=%s puts %s on the group", (size, cls) => {
    render(<VerificationCodeInput label="Code" length={6} size={size} />);
    expect(group().className).toMatch(token(cls));
  });

  it("every slot carries shrink-0 — the mechanism that keeps a box square", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    for (const s of slots(container)) expect(s.className).toMatch(token("shrink-0"));
  });

  it("the field column declares NO flat min-width", () => {
    // An explicit min-width REPLACES `min-width: auto`, which LOWERS the content floor rather than
    // raising it (measured on Input: 205 → 112). Also covered family-wide in field-parity.
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    expect(container.firstElementChild?.className ?? "").not.toMatch(/(^|\s)min-w-\d/);
  });

  it("slots are centred, medium and tabular — the documented deviation from <Input>", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    const cls = slots(container)[0]?.className ?? "";
    for (const t of ["text-center", "font-medium", "tabular-nums"]) expect(cls).toMatch(token(t));
  });
});

describe("VerificationCodeInput — grouping arithmetic", () => {
  it("length={6} renders 6 slots and no separator", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    expect(slots(container)).toHaveLength(6);
    expect(separators(container)).toHaveLength(0);
  });

  it("length={[3, 3]} renders 6 slots, 1 separator, and it sits between index 2 and 3", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={[3, 3]} />);
    expect(slots(container)).toHaveLength(6);
    const seps = separators(container);
    expect(seps).toHaveLength(1);

    const children = [...group().children];
    expect(children.indexOf(seps[0] as Element)).toBe(3);
  });

  it("length={[2, 3, 2]} renders 7 slots and 2 separators", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={[2, 3, 2]} />);
    expect(slots(container)).toHaveLength(7);
    expect(separators(container)).toHaveLength(2);
  });

  it("the separator is aria-hidden and out of the accessible tree", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={[3, 3]} />);
    expect(separators(container)[0]).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText("–", { ignore: "[aria-hidden='true']" })).not.toBeInTheDocument();
  });

  it("the hidden validation input's pattern uses the SUM, not the first group", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={[3, 3]} name="otp" />);
    const hidden = container.querySelector('input[aria-hidden="true"]');
    expect(hidden).toHaveAttribute("pattern", String.raw`\d{6}`);
  });

  it("slot indices survive the separators — a grouped code emits its digits in order", async () => {
    // The one place Base UI's `IndexGuessBehavior.GuessFromOrder` could bite: a non-registering
    // sibling (our separator span) between registered ones would misindex every later slot.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<VerificationCodeInput label="Code" length={[3, 3]} onValueChange={onValueChange} />);

    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("913472");

    expect(slots(container).map((s) => s.value)).toEqual(["9", "1", "3", "4", "7", "2"]);
    expect(onValueChange).toHaveBeenLastCalledWith("913472");
  });
});

describe("VerificationCodeInput — pass-through props", () => {
  it("either mask mode renders every slot as type=password; without it, type=text", () => {
    const { container, rerender } = render(<VerificationCodeInput label="Code" length={4} />);
    for (const s of slots(container)) expect(s).toHaveAttribute("type", "text");

    for (const mode of ["star", "dot"] as const) {
      rerender(<VerificationCodeInput label="Code" length={4} mask={mode} />);
      for (const s of slots(container)) expect(s).toHaveAttribute("type", "password");
    }
  });

  it("a masked slot paints its own glyph — only once filled, and only where the mask says", () => {
    // The browser's password bullet is hidden (`text-transparent`) and OURS is drawn over the box,
    // because no browser lets you choose that glyph. So the glyph must track BOTH the mode and the
    // per-slot filled state — an empty slot showing a dot would read as a filled one.
    const { container, rerender } = render(<VerificationCodeInput label="PIN" length={4} mask="dot" defaultValue="91" />);
    for (const s of slots(container)) expect(s.className).toMatch(token("text-transparent"));
    expect(maskGlyphs(container)).toHaveLength(2);
    expect(maskGlyphs(container).every((g) => g.classList.contains("fill-current"))).toBe(true);

    rerender(<VerificationCodeInput label="PIN" length={4} mask="star" defaultValue="91" />);
    expect(maskGlyphs(container)).toHaveLength(2);
    expect(maskGlyphs(container).some((g) => g.classList.contains("fill-current"))).toBe(false);

    rerender(<VerificationCodeInput label="PIN" length={4} defaultValue="91" />);
    expect(maskGlyphs(container)).toHaveLength(0);
    for (const s of slots(container)) expect(s.className).not.toMatch(token("text-transparent"));
  });

  it("validationType drives what a slot accepts", async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<VerificationCodeInput label="Code" length={4} />);
    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("a");
    expect(slots(container)[0]?.value).toBe("");
    unmount();

    const alnum = render(<VerificationCodeInput label="Code" length={4} validationType="alphanumeric" />);
    await user.click(slots(alnum.container)[0] as HTMLElement);
    await user.keyboard("a");
    expect(slots(alnum.container)[0]?.value).toBe("a");
  });

  it("validationType drives inputMode and the validation pattern", () => {
    const { container, rerender } = render(<VerificationCodeInput label="Code" length={4} />);
    expect(slots(container)[0]).toHaveAttribute("inputmode", "numeric");
    expect(slots(container)[0]).toHaveAttribute("pattern", String.raw`\d{1}`);

    rerender(<VerificationCodeInput label="Code" length={4} validationType="none" />);
    expect(slots(container)[0]).not.toHaveAttribute("pattern");
  });

  it("disabled disables every slot and fades the row", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={4} defaultValue="9134" disabled />);
    for (const s of slots(container)) {
      expect(s).toBeDisabled();
      expect(s.className).toMatch(token("opacity-50"));
    }
  });

  it("readOnly keeps the value and refuses edits", async () => {
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={4} defaultValue="9134" readOnly />);
    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("7");
    expect(slots(container).map((s) => s.value)).toEqual(["9", "1", "3", "4"]);
  });

  it("a controlled value renders across the slots, and onValueChange reports the WHOLE string", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<VerificationCodeInput label="Code" length={4} value="91" onValueChange={onValueChange} />);
    expect(slots(container).map((s) => s.value)).toEqual(["9", "1", "", ""]);

    await user.click(slots(container)[2] as HTMLElement);
    await user.keyboard("3");
    expect(onValueChange).toHaveBeenLastCalledWith("913");
  });

  it("name puts a hidden submission input in the DOM, and it carries required", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} name="otp" required />);
    const hidden = container.querySelector('input[name="otp"]');
    expect(hidden).not.toBeNull();
    expect(hidden).toHaveAttribute("aria-hidden", "true");
    expect(hidden).toBeRequired();
  });

  it("autocomplete=one-time-code is on slot 0 only — iOS SMS autofill, without a bubble per box", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    const [first, ...rest] = slots(container);
    expect(first).toHaveAttribute("autocomplete", "one-time-code");
    for (const s of rest) expect(s).toHaveAttribute("autocomplete", "off");
  });

  it("rest props reach the group element", () => {
    render(<VerificationCodeInput label="Code" length={4} data-testid="probe" />);
    expect(group()).toHaveAttribute("data-testid", "probe");
  });
});

describe("VerificationCodeInput — behaviour (wiring, not engine)", () => {
  it("the grid is ONE tab stop, entered at the first EMPTY slot", () => {
    // Roving tabIndex: exactly one slot is reachable by Tab, and it is the one the user would
    // continue from — verified in a real browser, where a partly-filled row entered at index 2.
    const empty = render(<VerificationCodeInput label="Code" length={6} />);
    expect(slots(empty.container).map((s) => s.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
    empty.unmount();

    // A FRESH render, not a rerender: `defaultValue` is uncontrolled and only read on mount, so
    // rerendering with a new one changes nothing and the assertion would test the empty case twice.
    const partial = render(<VerificationCodeInput label="Code" length={6} defaultValue="91" />);
    expect(slots(partial.container).map((s) => s.tabIndex)).toEqual([-1, -1, 0, -1, -1, -1]);
  });

  it("typing advances to the next slot", async () => {
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("4");
    expect(slots(container)[1]).toHaveFocus();
  });

  it("Backspace clears the filled slot it is IN, and always steps focus back", async () => {
    // Measured in a real browser, then confirmed at source: `targetIndex = max(0, index - 1)` runs
    // on BOTH paths, so focus always steps back. Only the DELETED index differs —
    // `deleteIndex = slotValue === "" ? targetIndex : index`. The plan's phase-03 note said a
    // filled slot "clears in place" (implying focus stays); it does not.
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={6} defaultValue="913" />);

    await user.click(slots(container)[2] as HTMLElement);
    await user.keyboard("{Backspace}");
    expect(slots(container).map((s) => s.value)).toEqual(["9", "1", "", "", "", ""]);
    expect(slots(container)[1]).toHaveFocus();
  });

  it("Backspace on an EMPTY slot clears the PREVIOUS one and steps back", async () => {
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={6} defaultValue="91" />);

    await user.click(slots(container)[2] as HTMLElement);
    await user.keyboard("{Backspace}");
    expect(slots(container).map((s) => s.value)).toEqual(["9", "", "", "", "", ""]);
    expect(slots(container)[1]).toHaveFocus();
  });

  it("arrow keys are bounded by the FILLED PREFIX, not by the slot count", async () => {
    // Measured in a real browser and then confirmed at source. `focusInput` is vetoed by
    // `handleInputFocus`: `if (index > value.length) focusInput(min(value.length, length - 1))`.
    // So the right-hand bound is the FIRST EMPTY slot, not the last slot — on an empty row
    // ArrowRight cannot move at all. The plan's phase-03 checklist said "at the ends they stop",
    // which reads as "the last slot"; the real end is the caret position.
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={6} defaultValue="913" />);
    const at = () => slots(container).indexOf(document.activeElement as HTMLInputElement);

    await user.click(slots(container)[0] as HTMLElement);
    expect(at()).toBe(0);

    await user.keyboard("{ArrowLeft}");
    expect(at()).toBe(0); // clamped at the start, never wrapped

    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(at()).toBe(3); // the first empty slot

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(at()).toBe(3); // …and no further, though slots 4 and 5 exist

    await user.keyboard("{Home}");
    expect(at()).toBe(0);
    await user.keyboard("{End}");
    expect(at()).toBe(3);
  });

  it("an EMPTY row has nowhere to arrow to", async () => {
    const user = userEvent.setup();
    const { container } = render(<VerificationCodeInput label="Code" length={6} />);
    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("{ArrowRight}{End}");
    expect(slots(container)[0]).toHaveFocus();
  });

  it("a paste fills every slot and fires onComplete exactly ONCE", async () => {
    // Guard the COUNT: onComplete firing per-slot would be a silent double-submit under autoSubmit.
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { container } = render(<VerificationCodeInput label="Code" length={6} onComplete={onComplete} />);

    await user.click(slots(container)[0] as HTMLElement);
    await user.paste("913472");

    expect(slots(container).map((s) => s.value)).toEqual(["9", "1", "3", "4", "7", "2"]);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith("913472");
  });

  it("onComplete fires once on the last keystroke of a typed code", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { container } = render(<VerificationCodeInput label="Code" length={4} onComplete={onComplete} />);

    await user.click(slots(container)[0] as HTMLElement);
    await user.keyboard("913");
    expect(onComplete).not.toHaveBeenCalled();

    await user.keyboard("4");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith("9134");
  });

  it("onComplete does NOT fire on mount for an already-complete defaultValue", () => {
    // `onValueComplete` is reachable only from `setValue`, which only interaction calls — so a
    // story with a complete default is safe. Asserted so a Base UI upgrade cannot regress it into
    // a spurious submit on every page load.
    const onComplete = vi.fn();
    render(<VerificationCodeInput label="Code" length={4} defaultValue="9134" onComplete={onComplete} />);
    expect(onComplete).not.toHaveBeenCalled();
  });
});

describe("VerificationCodeInput — accessibility", () => {
  it("has no axe violations (valid + invalid + grouped + masked)", async () => {
    const { container } = render(
      <div>
        <VerificationCodeInput label="Code" length={6} />
        <VerificationCodeInput label="Code with error" length={6} error="Wrong code" />
        <VerificationCodeInput label="Grouped" length={[3, 3]} />
        <VerificationCodeInput label="PIN" length={4} mask="star" defaultValue="12" />
        <VerificationCodeInput label="PIN (dots)" length={4} mask="dot" defaultValue="12" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("the field's describedby reaches the group, for both the hint and the error", () => {
    const { container, rerender } = render(<VerificationCodeInput label="Code" length={6} hint="Expires in 10 minutes" />);
    expect(describedText(container)).toContain("Expires in 10 minutes");

    rerender(<VerificationCodeInput label="Code" length={6} hint="Expires in 10 minutes" error="Wrong code" />);
    expect(describedText(container)).toContain("Wrong code");
  });

  it("an invalid field with NO message describes nothing — there is nothing to point at", () => {
    const { container } = render(<VerificationCodeInput label="Code" length={6} invalid />);
    expect(describedText(container)).toBe("");
  });
});
