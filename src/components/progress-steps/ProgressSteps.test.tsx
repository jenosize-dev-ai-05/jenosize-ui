import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { ProgressSteps, type ProgressStepsProps } from "./ProgressSteps";
import { CONNECTOR, CONNECTOR_FEATURED, FEATURED_HALO, MARKER_HALO } from "./shared";
import { StepPanel, type StepMount } from "./StepPanel";
import { useSteps, type UseStepsOptions } from "./use-steps";

import type { StepItem } from "./steps";

/* Render-level contract for the rail and the panel.
 *
 * Class assertions go through the TOKEN helper below, never `includes()` — `"size-3.5"` contains
 * `"size-3"`, so a substring check silently passes a near-miss. */

const classes = (el: Element) => el.className.split(/\s+/).filter(Boolean);
const hasClass = (el: Element, token: string) => classes(el).includes(token);

type Ids = "one" | "two" | "three";

const STEPS: StepItem<Ids>[] = [
  { value: "one", label: "One", description: "First up" },
  { value: "two", label: "Two", description: "Then this" },
  { value: "three", label: "Three" },
];

function Harness({ hook = {}, ...view }: { hook?: Partial<UseStepsOptions<Ids>> } & Omit<ProgressStepsProps<Ids>, "steps"> & { panel?: StepMount | false }) {
  const { panel, ...railProps } = view as Omit<ProgressStepsProps<Ids>, "steps"> & { panel?: StepMount | false };
  const steps = useSteps<Ids>({ items: STEPS, ...hook });
  return (
    <>
      <ProgressSteps steps={steps} {...railProps} />
      {panel === false || panel === undefined ? null : <StepPanel steps={steps} mount={panel} />}
    </>
  );
}

const rail = () => screen.getByRole("list");
const listItems = () => screen.getAllByRole("listitem");
const connectors = (container: HTMLElement) => [...container.querySelectorAll("[data-step-connector]")];
const panels = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>("[data-step]")];
const textCol = (c: HTMLElement) => classes(c.querySelector(":scope li [data-step-text]")!).join(" ");
const byId = (id: string) => document.querySelector(`#${CSS.escape(id)}`);

describe("ProgressSteps — structure", () => {
  it("1 · renders one <li> per item, in order", () => {
    const { container } = render(<Harness />);
    expect(listItems()).toHaveLength(3);
    // The VISIBLE label, not `textContent` — every step also carries its visually-hidden
    // "step N of M, status" name, which is the point and would swamp this assertion.
    expect([...container.querySelectorAll('[id*="-label-"]')].map((el) => el.textContent)).toEqual(["One", "Two", "Three"]);
  });

  it("2 · data-status on each <li> matches statusOf", () => {
    render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    expect(listItems().map((li) => li.dataset.status)).toEqual(["complete", "current", "incomplete"]);
  });

  it("3 · a step that is current AND complete carries the halo AND data-status='complete'", () => {
    const { container: both } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "one" }} />);
    const first = both.querySelector("li")!;
    expect(first.dataset.status).toBe("complete");
    // ONE value, two questions: the halo is read from `current`, not from the status. Asserted
    // against the exported recipe, so re-spelling the halo cannot leave this test asserting a class
    // the component no longer writes (it did once — `ring-2 ring-offset-2`).
    expect(hasClass(first.querySelector("[data-step-glyph]")!, MARKER_HALO)).toBe(true);

    // …and a step that is merely complete, with the cursor elsewhere, does NOT get it.
    const { container: doneOnly } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    expect(hasClass(doneOnly.querySelector("li")!.querySelector("[data-step-glyph]")!, MARKER_HALO)).toBe(false);
  });

  /* `featured` keeps the house BUTTON box it is named for, and maps each status onto the Button
   * variant that status corresponds to — `secondary`/neutral ahead of the cursor, `primary`/brand once
   * current or done, `primary`/error on failure. Every layer comes from `src/lib/color.ts`, the tables
   * `Button` itself composes; the old featured marker COPIED Button's secondary string, and owning a
   * copy is what let it drift onto a different state grammar until `complete` rendered identically to
   * `incomplete`.
   *
   * So the two things are not in tension: the shape stays button-like AND the status vocabulary is the
   * one every marker shares. Only the copy made them look like they were. */
  it("3b · marker='featured' wears the BUTTON box, mapped per status onto a Button variant", () => {
    const { container } = render(<Harness marker="featured" hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    const [done, current, ahead] = [...container.querySelectorAll("li")].map((li) => li.querySelector("[data-step-glyph]")!);

    // The button box survives on every status — this is the whole point of the variant, and dropping
    // it was the over-correction that the status fix originally shipped with.
    for (const box of [done!, current!, ahead!]) expect(hasClass(box, "rounded-lg")).toBe(true);
    expect(hasClass(ahead!, "shadow-skeuomorphic")).toBe(true);

    // ahead → Button `secondary` / neutral.
    expect(hasClass(ahead!, "bg-primary")).toBe(true);
    expect(hasClass(ahead!, "ring-primary")).toBe(true);

    // done AND current → Button `primary` / brand: FILLED, so a finished step is toned. The gloss is
    // the solid variant's own top-lit hairline, so the marker still reads as a solid button.
    for (const box of [done!, current!]) {
      expect(hasClass(box, "bg-brand-solid")).toBe(true);
      expect(hasClass(box, "ring-transparent")).toBe(true);
      expect(box.className).toContain("before:border-white/12");
    }

    // The halo separates current from merely-done, and on THIS shape it must arrive composed with the
    // skeuomorphic layers in one value — two `shadow-*` classes can never both survive `cn()`.
    expect(hasClass(current!, FEATURED_HALO)).toBe(true);
    expect(current!.className).toContain("inset_0_0_0_1px");
    expect(current!.className).toContain("0_0_0_4px_var(--color-fg-brand-secondary)");
    expect(hasClass(done!, FEATURED_HALO)).toBe(false);
    expect(hasClass(ahead!, FEATURED_HALO)).toBe(false);
    // …and the plain halo is never used here: it would lose the skeuomorphic box to the merge.
    expect(hasClass(current!, MARKER_HALO)).toBe(false);

    // The glyph table is shared with every other marker shape — white on a filled box.
    expect(hasClass(current!.firstElementChild!, "text-fg-white")).toBe(true);
    expect(hasClass(ahead!.firstElementChild!, "text-fg-quaternary")).toBe(true);
  });

  // A skipped step is the one status that must NOT look like a control, even in the variant whose
  // point is looking like one.
  it("3c · marker='featured' drops the button shadow on a skipped step", () => {
    // `skipped` is a per-ITEM status override, not hook state — `steps.ts` resolves `item.status`
    // second, after the hook's own facts.
    const { container } = render(
      <Harness
        marker="featured"
        hook={{
          items: [
            { value: "one", label: "One", status: "skipped" },
            { value: "two", label: "Two" },
            { value: "three", label: "Three" },
          ],
          defaultValue: "two",
        }}
      />
    );
    const skipped = container.querySelector("li")!.querySelector("[data-step-glyph]")!;
    expect(hasClass(skipped, "shadow-skeuomorphic")).toBe(false);
    expect(hasClass(skipped, "bg-secondary")).toBe(true);
  });

  /* The rail is READ-ONLY. Every step is a `<span>` with no role, whatever its status — there is no
   * mode, prop or state that turns one into a button, so this holds for the whole component. */
  it("4 · every step is a <span> with no role, and the rail has zero interactive elements", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(container.querySelectorAll("button, a, [tabindex]")).toHaveLength(0);

    for (const li of listItems()) {
      expect(li.firstElementChild!.tagName).toBe("SPAN");
      expect(li.firstElementChild!.hasAttribute("role")).toBe(false);
    }
  });

  it("5 · no step carries a click affordance — no cursor, no hover wash, not even when disabled", () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", disabled: true },
      { value: "three", label: "Three" },
    ];
    render(<Harness hook={{ items }} />);

    /* `cursor-not-allowed` on the disabled row would imply the OTHERS can be clicked, which is the
     * exact affordance this rail does not offer — so the fade is the whole treatment. */
    const shells = listItems().map((li) => li.firstElementChild!);
    for (const shell of shells) {
      for (const token of ["cursor-pointer", "cursor-not-allowed", "hover:bg-ghost-hover", "focus-visible:outline-2"]) {
        expect(hasClass(shell, token)).toBe(false);
      }
    }
    // …the disabled step still SAYS so: the fade rides the shell as a descendant variant.
    expect(hasClass(shells[1]!, "[&_[data-step-glyph]]:opacity-50")).toBe(true);
    expect(hasClass(shells[0]!, "[&_[data-step-glyph]]:opacity-50")).toBe(false);
  });

  it("6 · connector='none' renders zero connector elements", () => {
    const { container } = render(<Harness connector="none" />);
    expect(connectors(container)).toHaveLength(0);
  });

  it("7 · the last step never renders a trailing connector", () => {
    const { container } = render(<Harness />);
    expect(connectors(container)).toHaveLength(2); // 3 steps ⇒ 2 connectors
    expect(listItems()[2]!.querySelector("[data-step-connector]")).toBeNull();
  });

  it("8 · a connector's colour follows the status of the step it leads AWAY from", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    const [afterComplete, afterCurrent] = connectors(container);
    // The colour half of the shared paint (`src/lib/rule.ts`), published as `--rule`.
    expect(hasClass(afterComplete!, "[--rule:var(--color-fg-brand-secondary)]")).toBe(true); // one is complete
    expect(hasClass(afterCurrent!, "[--rule:var(--color-border-secondary)]")).toBe(true); // two is merely current
  });

  it("8b · a connector wears the library-wide texture vocabulary, on the axis it separates", () => {
    // Horizontal: the rule runs across, so it separates on `y`.
    const { container, rerender } = render(<Harness connector="dot" />);
    const [first] = connectors(container);
    expect(hasClass(first!, "rule-y")).toBe(true);
    expect(first!.className).toContain("[--rule-size:5px_3px]");

    // Vertical: the rule runs DOWN, so it separates on `x` — read the other way, the dots would
    // tile across the connector's own 3px width and paint one clipped dot.
    rerender(<Harness connector="dot" orientation="vertical" />);
    const [down] = connectors(container);
    expect(hasClass(down!, "rule-x")).toBe(true);
    expect(down!.className).toContain("[--rule-size:3px_5px]");

    rerender(<Harness connector="dashed" />);
    expect(connectors(container)[0]!.className).toContain("to_right");
  });

  /* The run is CENTRE-TO-CENTRE with NO end gap, in both orientations: the marker is opaque and the
   * step body sits at `z-1` over the line's `z-0`, so both ends — and `MARKER_HALO`, an OUTER shadow
   * that paints in the body's stacking level — cover it. The 4px gap this replaced needed a second
   * table to clear the halo, and still left two ragged joints per current step. */
  it("8b · the connector runs centre to centre with no end gap, and never carries a clearance margin", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    for (const line of connectors(container)) {
      expect(hasClass(line, "left-[50%]")).toBe(true);
      expect(hasClass(line, "right-[-50%]")).toBe(true);
      expect(hasClass(line, "z-0")).toBe(true);
      for (const margin of ["ml-1", "mr-1", "ml-2", "mr-2"]) expect(hasClass(line, margin)).toBe(false);
    }

    // …and the step body is what covers those ends.
    expect(hasClass(container.querySelector("[data-step-glyph]")!.parentElement!, "z-1")).toBe(true);

    // Vertical is the same rule on the other axis: this marker's centre to the next marker's.
    const { container: v } = render(<Harness orientation="vertical" hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    for (const line of connectors(v)) {
      expect(hasClass(line, "top-[12px]")).toBe(true);
      expect(hasClass(line, "bottom-[-12px]")).toBe(true);
      for (const margin of ["mt-1", "mb-1"]) expect(hasClass(line, margin)).toBe(false);
    }
  });

  /* Every offset is a LITERAL, because Tailwind's JIT scans source text — a computed
   * `top-[calc(...)]` produces no class at all. So the two tables are asserted to differ by the one
   * thing that actually differs: the cross-axis offset, which is the marker's half-size. */
  it("8c · a featured marker moves the connector onto ITS centre line, not the round marker's", () => {
    expect(CONNECTOR.horizontal.md).toContain("top-[11px]"); // 24px marker → radius 12, 2px bar
    expect(CONNECTOR_FEATURED.horizontal.md).toContain("top-[19px]"); // 40px box → half 20
    expect(CONNECTOR.vertical.md).toContain("left-[11px]");
    expect(CONNECTOR_FEATURED.vertical.md).toContain("left-[19px]");

    const { container } = render(<Harness marker="featured" hook={{ defaultValue: "two" }} />);
    expect(hasClass(connectors(container)[0]!, "top-[19px]")).toBe(true);
  });

  /* The minimal rail's line is a flex SIBLING, so it cannot run under anything — it butts against
   * both markers instead, which is the same zero gap by a different mechanism. */
  it("8d · the minimal rail's segment butts against both markers", () => {
    const { container } = render(<Harness labels={false} hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    for (const line of connectors(container)) {
      expect(hasClass(line, "w-20")).toBe(true);
      for (const margin of ["mx-1", "ml-1", "mr-1", "ml-2", "mr-2"]) expect(hasClass(line, margin)).toBe(false);
    }
  });

  it("9 · orientation lands as data-orientation on the <ol>", () => {
    render(<Harness orientation="vertical" size="lg" />);
    expect(rail()).toHaveAttribute("data-orientation", "vertical");
    expect(rail()).toHaveAttribute("data-size", "lg");
  });

  /* Where the label sits is DERIVED, never asked for. A horizontal marker rail centres it, and both
   * a vertical rail and `marker="bar"` put it left — there is no prop that can say otherwise. */
  it("10 · the text column is centred horizontally, and left everywhere else", () => {
    const { container: h } = render(<Harness />);
    expect(textCol(h)).toContain("items-center");

    const { container: v } = render(<Harness orientation="vertical" />);
    expect(textCol(v)).toContain("items-start");
    expect(textCol(v)).not.toContain("items-center");

    const { container: b } = render(<Harness marker="bar" />);
    expect(textCol(b)).toContain("items-start");
  });

  it("11 · each marker value renders its expected element", () => {
    const icon = <svg data-testid="caller-icon" />;
    const items: StepItem<Ids>[] = [{ value: "one", label: "One", icon }, ...STEPS.slice(1)];

    const { container: dot } = render(<Harness marker="dot" />);
    expect(dot.querySelector(":scope [data-step-glyph] > span")!.className).toContain("rounded-full");

    const { container: num } = render(<Harness marker="number" />);
    expect(num.querySelector("[data-step-glyph]")!.textContent).toBe("1");

    function IconHarness() {
      const steps = useSteps<Ids>({ items });
      return <ProgressSteps steps={steps} marker="icon" />;
    }
    render(<IconHarness />);
    expect(screen.getByTestId("caller-icon")).toBeInTheDocument();

    const { container: feat } = render(<Harness marker="featured" />);
    expect(hasClass(feat.querySelector("[data-step-glyph]")!, "rounded-lg")).toBe(true);

    // `bar` draws no marker AT ALL — it is a rule pinned to the cell.
    const { container: bar } = render(<Harness marker="bar" />);
    expect(bar.querySelector("[data-step-glyph]")).toBeNull();
    expect(hasClass(bar.querySelector("[data-step-connector]")!, "h-1")).toBe(true);
  });

  /* `bar` IS the track, so there is nothing between two of them for a connector to draw. It is
   * ignored rather than dev-warned: a warning would police a state the type invented (AGENTS §4). */
  it("11b · marker='bar' draws one rule per step and ignores `connector`", () => {
    const { container } = render(<Harness marker="bar" connector="dashed" />);
    const rules = container.querySelectorAll("[data-step-connector]");
    // One per STEP, not one per joint — three steps, three bars (a line would give two).
    expect(rules).toHaveLength(3);
    for (const rule of rules) expect(rule.className).not.toContain("rule-y");
  });

  it("11c · a bar's colour follows its own status, and the track ahead is flat", () => {
    const { container } = render(<Harness marker="bar" hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    const [done, current, ahead] = [...container.querySelectorAll("[data-step-connector]")];
    expect(hasClass(done!, "bg-brand-solid")).toBe(true);
    expect(hasClass(current!, "bg-brand-solid")).toBe(true);
    expect(hasClass(ahead!, "bg-quaternary")).toBe(true);
  });

  /* The compact rail drops the text from the LAYOUT, never from the accessible name — the sr-only
   * "<label>, step N of M" is the whole reason a marker-only rail is still readable. */
  it("11d · labels={false} drops the text column but keeps the accessible name", () => {
    const { container } = render(<Harness labels={false} />);
    expect(container.querySelector("[data-step-text]")).toBeNull();
    expect(screen.getByText("One, step 1 of 3, current step")).toBeInTheDocument();
    expect(container.querySelector("[data-step-glyph]")).not.toBeNull();
  });

  it("12 · marker='icon' with no item.icon falls back to the NUMBER, not an empty box", () => {
    const { container } = render(<Harness marker="icon" />);
    expect(container.querySelector("li")!.querySelector("[data-step-glyph]")!.textContent).toBe("1");
  });

  it("13 · className lands on the root and does not replace a base class", () => {
    const { container } = render(<Harness className="mt-8" />);
    const root = container.firstElementChild!;
    expect(hasClass(root, "mt-8")).toBe(true);
    expect(hasClass(root, "flex")).toBe(true);
  });

  it("14 · every STEP_SIZE key produces a distinct marker class token", () => {
    const marks = (["sm", "md", "lg"] as const).map((size) => {
      const { container } = render(<Harness size={size} />);
      return classes(container.querySelector("[data-step-glyph]")!).find((c) => c.startsWith("size-"));
    });
    expect(new Set(marks).size).toBe(3);
  });
});

describe("ProgressSteps — accessibility", () => {
  it("a1 · exactly one element carries aria-current='step', and it is the current one", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    const marked = [...container.querySelectorAll('[aria-current="step"]')];
    expect(marked).toHaveLength(1);
    expect(marked[0]!.textContent).toContain("Two");
  });

  it("a2 · …even when the current step is ALSO complete", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "one" }} />);
    const marked = [...container.querySelectorAll('[aria-current="step"]')];
    expect(marked).toHaveLength(1);
    expect(listItems()[0]!.dataset.status).toBe("complete");
  });

  it("a3 · each step names itself 'label, step N of M, status' in visually-hidden text", () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    /* Every step spells its name the only way a role-less `<span>` can — `aria-label` is prohibited
     * on `role=generic`, which is the trap Breadcrumb's current crumb hit. `incomplete` adds no
     * status word: silence is the honest answer for a step with no news. */
    const names = [...container.querySelectorAll(":scope li .sr-only")].map((el) => el.textContent);
    expect(names).toEqual(["One, step 1 of 3, completed", "Two, step 2 of 3, current step", "Three, step 3 of 3"]);
  });

  it("a4 · the description is plain content — the rail sets no aria-label or aria-describedby at all", () => {
    const { container } = render(<Harness />);
    /* With no interactive element left there is nothing to name or describe by reference: the
     * description sits in the step's own content, where a screen reader reads it after the name. */
    expect(container.querySelectorAll(":scope li [aria-label], :scope li [aria-describedby]")).toHaveLength(0);
    expect(listItems()[0]!.textContent).toContain("First up");
    // The `<ol>`'s own name is the exception, and it is the list's, not a step's.
    expect(rail()).toHaveAttribute("aria-label", "Progress");
  });

  it("a5 · the marker glyph and the connector are aria-hidden", () => {
    const { container } = render(<Harness />);
    expect(container.querySelector("[data-step-glyph]")!.getAttribute("aria-hidden")).toBe("true");
    expect(connectors(container)[0]!.getAttribute("aria-hidden")).toBe("true");
  });

  it("a6 · a disabled step carries NO aria-disabled — that state is a lie on a non-interactive element", () => {
    const items: StepItem<Ids>[] = [STEPS[0]!, { value: "two", label: "Two", disabled: true }, STEPS[2]!];
    function H() {
      const steps = useSteps<Ids>({ items });
      return <ProgressSteps steps={steps} />;
    }
    const { container } = render(<H />);

    /* `disabled` is a fact about NAVIGATION — `next()`/`back()` skip the step and `goTo()` refuses
     * it — not about a control the user could have operated. Announcing it as disabled would
     * promise an interaction that never existed anywhere on this rail. */
    expect(container.querySelectorAll("[aria-disabled], [disabled]")).toHaveLength(0);
    expect(listItems()[1]!.textContent).toContain("Two, step 2 of 3");
  });

  it("a8 · a failed validate writes into the SINGLE live region, and there is only one", async () => {
    const items: StepItem<Ids>[] = [{ value: "one", label: "One", validate: () => "Card was declined" }, ...STEPS.slice(1)];
    function H() {
      const steps = useSteps<Ids>({ items });
      return (
        <>
          <ProgressSteps steps={steps} />
          <button type="button" onClick={() => void steps.next()}>
            Continue
          </button>
        </>
      );
    }
    const { container } = render(<H />);
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);

    await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(container.querySelector('[role="status"]')!.textContent).toBe("Card was declined"));
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(listItems()[0]!.dataset.status).toBe("error");
  });

  it("a9 · the rail takes no tab stop of its own — Tab moves straight past it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Harness hook={{ defaultCompleted: ["one", "two"], defaultValue: "three" }} />
        <button type="button">After the rail</button>
      </>
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After the rail" }));
  });

  it("a10 · axe — mixed statuses, horizontal", async () => {
    const { container } = render(<Harness hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a10b · axe — marker='bar', and the compact rail with no visible labels", async () => {
    const { container: b } = render(<Harness marker="bar" hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    expect(await axe(b)).toHaveNoViolations();

    const { container: m } = render(<Harness labels={false} hook={{ defaultCompleted: ["one"], defaultValue: "two" }} />);
    expect(await axe(m)).toHaveNoViolations();
  });

  it("a11 · axe — vertical, marker='dot'", async () => {
    const { container } = render(<Harness orientation="vertical" marker="dot" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a12 · axe — rail + StepPanel together, with an error showing", async () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", description: "First up", content: <p>Panel one</p>, validate: () => "Nope" },
      { value: "two", label: "Two", content: <p>Panel two</p> },
      { value: "three", label: "Three", content: <p>Panel three</p> },
    ];
    function H() {
      const steps = useSteps<Ids>({ items });
      React.useEffect(() => void steps.next(), []); // eslint-disable-line react-hooks/exhaustive-deps
      return (
        <>
          <ProgressSteps steps={steps} />
          <StepPanel steps={steps} />
        </>
      );
    }
    const { container } = render(<H />);
    await waitFor(() => expect(listItems()[0]!.dataset.status).toBe("error"));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("StepPanel — the mount union", () => {
  const withContent: StepItem<Ids>[] = [
    { value: "one", label: "One", content: <input aria-label="Name" defaultValue="" /> },
    { value: "two", label: "Two", content: <p>Panel two</p> },
    { value: "three", label: "Three", content: <p>Panel three</p> },
  ];

  function Wizard({ mount, items = withContent }: { mount?: StepMount; items?: StepItem<Ids>[] }) {
    const steps = useSteps<Ids>({ items });
    return (
      <>
        <ProgressSteps steps={steps} />
        <StepPanel steps={steps} mount={mount} />
        <button type="button" onClick={() => void steps.next()}>
          Continue
        </button>
        <button type="button" onClick={() => steps.back()}>
          Back
        </button>
        <button type="button" onClick={() => steps.reset()}>
          Reset
        </button>
      </>
    );
  }

  it("p1 · visited — a left panel stays in the DOM, hidden", async () => {
    const { container } = render(<Wizard />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(panels(container)).toHaveLength(2));
    expect(panels(container)[0]!.hasAttribute("hidden")).toBe(true);
  });

  it("p2 · …and its uncontrolled input still holds its value after going Back", async () => {
    const user = userEvent.setup();
    render(<Wizard />);
    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
  });

  it("p3 · current — the left panel is GONE from the DOM", async () => {
    const { container } = render(<Wizard mount="current" />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(panels(container)).toHaveLength(1));
    expect(panels(container)[0]!.dataset.step).toBe("two");
  });

  it("p4 · all — every panel present on first render, exactly one visible", () => {
    const { container } = render(<Wizard mount="all" />);
    expect(panels(container)).toHaveLength(3);
    expect(panels(container).filter((p) => !p.hasAttribute("hidden"))).toHaveLength(1);
  });

  it("p5 · a never-visited panel is absent under visited, present under all", () => {
    const { container: v } = render(<Wizard />);
    expect(panels(v)).toHaveLength(1);
    const { container: a } = render(<Wizard mount="all" />);
    expect(panels(a)).toHaveLength(3);
  });

  it("p6 · a function content is invoked exactly ONCE across re-renders", async () => {
    const thunk = vi.fn(() => <p>Lazy</p>);
    const items: StepItem<Ids>[] = [{ value: "one", label: "One", content: thunk }, ...withContent.slice(1)];
    const { rerender } = render(<Wizard items={items} mount="all" />);
    rerender(<Wizard items={items} mount="all" />);
    rerender(<Wizard items={items} mount="all" />);
    expect(thunk).toHaveBeenCalledTimes(1);
  });

  it("p7 · a function content is NOT invoked for an unmounted panel", () => {
    const thunk = vi.fn(() => <p>Lazy</p>);
    const items: StepItem<Ids>[] = [withContent[0]!, { value: "two", label: "Two", content: thunk }, withContent[2]!];
    render(<Wizard items={items} />);
    expect(thunk).not.toHaveBeenCalled();
  });

  it("p8 · under mount='current', leaving and returning re-invokes the thunk (the cache went with it)", async () => {
    const user = userEvent.setup();
    const thunk = vi.fn(() => <p>Lazy</p>);
    const items: StepItem<Ids>[] = [{ value: "one", label: "One", content: thunk }, ...withContent.slice(1)];
    render(<Wizard items={items} mount="current" />);
    expect(thunk).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Back" }));

    await waitFor(() => expect(thunk).toHaveBeenCalledTimes(2));
  });

  it("p9 · the visible panel's aria-labelledby resolves to the RAIL's label element", () => {
    render(<Wizard mount="all" />);
    const visible = [...document.querySelectorAll("[data-step]")].find((p) => !p.hasAttribute("hidden"))!;
    const labelId = visible.getAttribute("aria-labelledby")!;
    const label = byId(labelId);
    expect(label).not.toBeNull();
    expect(label!.textContent).toBe("One");
    expect(screen.getByRole("list").contains(label)).toBe(true);
  });

  it("p10 · exactly one panel lacks `hidden` at any time", async () => {
    const { container } = render(<Wizard mount="all" />);
    const visible = () => panels(container).filter((p) => !p.hasAttribute("hidden"));
    expect(visible()).toHaveLength(1);
    await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(visible()[0]!.dataset.step).toBe("two"));
    expect(visible()).toHaveLength(1);
  });
});
