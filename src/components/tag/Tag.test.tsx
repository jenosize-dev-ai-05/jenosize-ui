import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Avatar } from "../avatar/Avatar";
import { Badge } from "../badge/Badge";
import { Indicator } from "../indicator/Indicator";

import { Tag, TagGroup } from "./Tag";

describe("Tag", () => {
  it("renders a neutral pill with semantic tokens (no raw ramp)", () => {
    render(<Tag>Design</Tag>);
    const el = screen.getByText("Design").closest("span")!.parentElement!;
    expect(el.className).toContain("bg-bg");
    expect(el.className).toContain("text-fg-secondary");
    expect(el.className).toContain("ring-border-strong");
    expect(el.className).toContain("rounded-sm");
    expect(el.className).toContain("cursor-default");
    expect(el.className).not.toMatch(/-(gray|brand|success)-\d{2,3}\b/);
  });

  it("disabled shows cursor-not-allowed on the pill (no dim, per UUI) and disables the close button", () => {
    render(
      <Tag disabled onRemove={() => {}}>
        Design
      </Tag>
    );
    const el = screen.getByText("Design").closest("span")!.parentElement!;
    expect(el.className).toContain("cursor-not-allowed");
    expect(el.className).not.toContain("cursor-default"); // tailwind-merge: the disabled cursor wins
    expect(el.className).not.toContain("opacity-50");
    const close = screen.getByRole("button", { name: "Remove Design" });
    expect(close).toBeDisabled();
    expect(close.className).not.toContain("disabled:opacity-50"); // UUI TagCloseX keeps full color
    expect(close.className).toContain("disabled:cursor-not-allowed");
  });

  it("renders a labelled close button that fires onRemove", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Tag onRemove={onRemove}>react</Tag>);
    await user.click(screen.getByRole("button", { name: "Remove react" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("removeLabel overrides the close button's accessible name", () => {
    render(
      <Tag onRemove={() => {}} removeLabel="Remove filter react">
        react
      </Tag>
    );
    expect(screen.getByRole("button", { name: "Remove filter react" })).toBeInTheDocument();
  });

  it("removeExcludeFromTabOrder takes the close button out of the tab order", () => {
    render(
      <Tag onRemove={() => {}} removeExcludeFromTabOrder>
        react
      </Tag>
    );
    expect(screen.getByRole("button", { name: "Remove react" })).toHaveAttribute("tabindex", "-1");
  });

  it("renders leading and trailing nodes (count Badge, avatar, status dot)", () => {
    const { rerender, container } = render(
      <Tag
        trailing={
          <Badge seamless size="sm">
            8
          </Badge>
        }
      >
        Label
      </Tag>
    );
    expect(screen.getByText("8")).toBeInTheDocument();

    rerender(<Tag leading={<Avatar size="xxs" src="/olivia.png" name="Olivia" />}>Olivia</Tag>);
    // The Avatar root carries role="img" + aria-label={name}; the leading slot is
    // aria-hidden, so query the DOM attribute directly rather than the a11y tree.
    expect(container.querySelector('[role="img"][aria-label="Olivia"]')).toBeInTheDocument();

    rerender(<Tag leading={<Indicator size="sm" color="success" label="Live status" />}>Live</Tag>);
    // The Indicator's sr-only label proves the dot node rendered in the pill.
    expect(screen.getByText("Live status")).toBeInTheDocument();
  });

  it("takes a trailing <Badge seamless> as the count chip — it inherits the pill's color, not its own", () => {
    render(
      <Tag
        trailing={
          <Badge seamless size="sm">
            8
          </Badge>
        }
      >
        Label
      </Tag>
    );
    const chip = screen.getByText("8");
    // `seamless` drops the Badge's own token pair; fill + hairline derive from the inherited color.
    expect(chip.className).toContain("text-inherit");
    expect(chip.className).toContain("bg-current/10");
    expect(chip.className).not.toContain("bg-utility-gray-soft");
  });

  it("the count chip cannot outgrow the pill's line box — no vertical padding of its own", () => {
    // Regression guard, measured in the browser: a chip that emits `py-*` is 22px tall inside a
    // 20px line box, so the CHIP sets the pill height — an `md` tag with a count rendered 26px
    // against 24px for its plain siblings (and `sm` 28 vs 24). The chip's box is the host's to give.
    render(
      <>
        <Tag
          trailing={
            <Badge seamless size="sm">
              8
            </Badge>
          }
        >
          Label
        </Tag>
        <Tag
          size="lg"
          trailing={
            <Badge seamless size="md">
              8
            </Badge>
          }
        >
          Large
        </Tag>
      </>
    );
    for (const chip of screen.getAllByText("8")) {
      expect(chip.className).not.toContain("py-");
      expect(chip.className).toMatch(/min-h-(4\.5|5)\b/);
    }
  });

  it("a plain (non-seamless) <Badge> in a slot keeps its OWN color — the pill never overrides it", () => {
    render(<Tag leading={<Badge color="success">Live</Badge>}>Label</Tag>);
    expect(screen.getByText("Live").className).toContain("bg-utility-success-soft");
  });

  it("places a leading node in a slot that does NOT hide it (the node owns its semantics)", () => {
    const { container } = render(<Tag leading={<span data-testid="lead-node" />}>Live</Tag>);
    const node = container.querySelector('[data-testid="lead-node"]')!;
    const slot = node.parentElement!;
    expect(slot.className).toContain("shrink-0");
    // Hiding here would be a one-way door: a caller could not un-hide an <Avatar>'s name or a count
    // chip from inside it. Decorative nodes (<Indicator>, a bare <svg>) stay silent on their own.
    expect(slot).not.toHaveAttribute("aria-hidden");
  });

  // A bare `<svg>` in a slot must be capped to the pill's icon step — lucide defaults to 24px,
  // which inflated a 24px `md` pill to 28px. The cap is DIRECT-child only, so a composed node
  // (`<Avatar>`, `<Indicator>`, `<Badge>`) keeps owning its size and the svgs INSIDE it — e.g.
  // Avatar's fallback user glyph — are never touched.
  it.each([
    ["sm", "[&>svg]:size-3"],
    ["md", "[&>svg]:size-3.5"],
    ["lg", "[&>svg]:size-4"],
  ] as const)("size %s caps a bare <svg> dropped into the leading/trailing slots", (size, expected) => {
    const { container } = render(
      <Tag size={size} leading={<svg data-testid="lead" />} trailing={<svg data-testid="trail" />}>
        Design
      </Tag>
    );
    for (const id of ["lead", "trail"]) {
      const slot = container.querySelector(`[data-testid="${CSS.escape(id)}"]`)!.parentElement!;
      expect(slot.className).toContain(expected);
      expect(slot.className).toContain("shrink-0");
      // Descendant form would reach inside a composed node (Avatar's own glyph) — never use it.
      expect(slot.className).not.toContain("[&_svg]");
    }
  });

  it("is whitespace-nowrap by default with a bare label (no min-w-0, no wrapper span)", () => {
    const { container } = render(<Tag>Design</Tag>);
    const root = container.firstChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).not.toContain("min-w-0");
    // bare text node: getByText returns the content wrapper, not a min-w-0 label span
    expect(screen.getByText("Design").className).not.toContain("min-w-0");
  });

  it("wrap drops whitespace-nowrap, adds min-w-0, and lets long tokens break-words", () => {
    const { container } = render(<Tag overflow="wrap">Design</Tag>);
    const root = container.firstChild as HTMLElement;
    expect(root.className).not.toContain("whitespace-nowrap");
    expect(root.className).toContain("min-w-0");
    const label = screen.getByText("Design");
    expect(label.className).toContain("min-w-0");
    expect(label.className).toContain("break-words");
    expect(label.className).not.toContain("truncate");
    // one library-wide rule (lib/overflow.ts): a wrapped label is left-aligned everywhere
    expect(label.className).toContain("text-left");
  });

  it("truncate keeps one line and clamps the label with an ellipsis", () => {
    const { container } = render(<Tag overflow="truncate">Design</Tag>);
    const root = container.firstChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).toContain("min-w-0");
    const label = screen.getByText("Design");
    expect(label.className).toContain("truncate");
    expect(label.className).not.toContain("break-words");
  });

  // `wrap`+`truncate` was previously representable (two booleans) and policed by a dev-warn.
  // The union removes the state at the type level, so there is no warning left to assert —
  // `overflow="visible"` is the explicit spelling of the old both-false default.
  it('overflow="visible" is the default: nowrap, no min-w-0, bare label', () => {
    const { container } = render(<Tag overflow="visible">Design</Tag>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).not.toContain("min-w-0");
    // bare text node — `visible` emits no label wrapper span
    expect(screen.getByText("Design").className).not.toContain("break-words");
  });

  it("has no axe violations (display + removable)", async () => {
    const { container } = render(
      <div>
        <Tag>Design</Tag>
        <Tag
          leading={<Indicator size="sm" color="success" />}
          trailing={
            <Badge seamless size="sm">
              3
            </Badge>
          }
        >
          Live
        </Tag>
        <Tag onRemove={() => {}}>react</Tag>
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

// The option union the group is built from — `TagGroup` infers it from `options`, so the state has to
// speak it too (a plain `string[]` no longer type-checks, which is the point).
type Filter = "design" | "research" | "product";

function Group({ multiple, initial = ["design"] }: { multiple?: boolean; initial?: Filter[] }) {
  const [value, setValue] = React.useState<Filter[]>(initial);
  return (
    <TagGroup
      aria-label="Filters"
      multiple={multiple}
      value={value}
      onValueChange={setValue}
      options={[
        { value: "design", label: "Design" },
        { value: "research", label: "Research" },
        { value: "product", label: "Product", disabled: true },
      ]}
    />
  );
}

const checkboxOf = (name: string) => screen.getByRole("button", { name }).querySelector("[data-tag-checkbox]");

describe("TagGroup", () => {
  it("renders items as toggle buttons reflecting selection via aria-pressed", () => {
    render(<Group />);
    expect(screen.getByRole("button", { name: "Design", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Research", pressed: false })).toBeInTheDocument();
  });

  it("multi-select adds to the selection on click", async () => {
    const user = userEvent.setup();
    render(<Group multiple />);
    await user.click(screen.getByRole("button", { name: "Research" }));
    expect(screen.getByRole("button", { name: "Design", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Research", pressed: true })).toBeInTheDocument();
  });

  it("single-select replaces the selection on click", async () => {
    const user = userEvent.setup();
    render(<Group multiple={false} />);
    await user.click(screen.getByRole("button", { name: "Research" }));
    expect(screen.getByRole("button", { name: "Research", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Design", pressed: false })).toBeInTheDocument();
  });

  it("single-select disallows an empty selection (clicking the pressed tag keeps it)", async () => {
    const user = userEvent.setup();
    render(<Group multiple={false} />);
    await user.click(screen.getByRole("button", { name: "Design", pressed: true }));
    expect(screen.getByRole("button", { name: "Design", pressed: true })).toBeInTheDocument();
  });

  it("multi-select CAN be emptied", async () => {
    const user = userEvent.setup();
    render(<Group multiple />);
    await user.click(screen.getByRole("button", { name: "Design", pressed: true }));
    expect(screen.getByRole("button", { name: "Design", pressed: false })).toBeInTheDocument();
  });

  it("works uncontrolled via defaultValue", async () => {
    const user = userEvent.setup();
    render(
      <TagGroup
        aria-label="Filters"
        defaultValue={["design"]}
        options={[
          { value: "design", label: "Design" },
          { value: "research", label: "Research" },
        ]}
      />
    );
    expect(screen.getByRole("button", { name: "Design", pressed: true })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Research" }));
    expect(screen.getByRole("button", { name: "Research", pressed: true })).toBeInTheDocument();
  });

  it("renders the persistent UUI mini checkbox: neutral box + pressed brand fill + on-brand glyph", () => {
    render(<Group />);
    const box = checkboxOf("Design")!;
    expect(box).toBeInTheDocument();
    expect(box).toHaveAttribute("aria-hidden", "true");
    expect(box.className).toContain("rounded-xs");
    expect(box.className).toContain("bg-bg");
    expect(box.className).toContain("ring-border-strong");
    expect(box.className).toContain("size-4"); // md
    expect(box.className).toContain("cursor-pointer");
    expect(box.className).toContain("group-data-[pressed]/tag:bg-bg-brand");
    expect(box.className).toContain("group-data-[pressed]/tag:ring-border-brand-solid");
    const glyph = box.querySelector("svg")!;
    expect(glyph.getAttribute("class")).toContain("text-fg-on-brand");
    expect(glyph.getAttribute("class")).toContain("opacity-0");
    expect(glyph.getAttribute("class")).toContain("group-data-[pressed]/tag:opacity-100");
  });

  it("scales the checkbox with size (sm 14px · lg 18px) and pads the pill for it", () => {
    const { rerender } = render(<TagGroup aria-label="Filters" size="sm" defaultValue={[]} options={[{ value: "design", label: "Design" }]} />);
    expect(checkboxOf("Design")!.className).toContain("size-3.5");
    expect(screen.getByRole("button", { name: "Design" }).className).toContain("pl-1.25");

    rerender(<TagGroup aria-label="Filters" size="lg" defaultValue={[]} options={[{ value: "design", label: "Design" }]} />);
    expect(checkboxOf("Design")!.className).toContain("size-4.5");
    expect(screen.getByRole("button", { name: "Design" }).className).toContain("pl-1.25");
  });

  it("keeps the pill neutral (no brand tint, no hover) but pointer-cursored across the whole toggle when the checkbox shows", () => {
    render(<Group />);
    const item = screen.getByRole("button", { name: "Design", pressed: true });
    expect(item.className).not.toContain("bg-bg-brand-soft");
    expect(item.className).not.toContain("hover:bg-bg-subtle");
    // The whole pill IS the toggle button, so the pointer cursor covers all of it.
    expect(item.className).toContain("cursor-pointer");
  });

  it("showCheck={false} hides the checkbox and falls back to the house brand tint", () => {
    render(<TagGroup aria-label="Filters" showCheck={false} value={["design"]} onValueChange={() => {}} options={[{ value: "design", label: "Design" }]} />);
    const item = screen.getByRole("button", { name: "Design" });
    expect(item.querySelector("[data-tag-checkbox]")).not.toBeInTheDocument();
    expect(item.className).toContain("data-[pressed]:bg-bg-brand-soft");
    expect(item.className).toContain("data-[pressed]:text-fg-brand");
  });

  it("showCheck={false} dims the pill itself when disabled (the checkbox that normally carries it is gone)", () => {
    render(<TagGroup aria-label="Filters" showCheck={false} disabled defaultValue={["design"]} options={[{ value: "design", label: "Design" }]} />);
    const item = screen.getByRole("button", { name: "Design" });
    expect(item.className).toContain("data-[disabled]:opacity-50");
    expect(item).toHaveAttribute("data-disabled");
  });

  it("keeps the pill full-color when disabled WITH the checkbox showing (UUI)", () => {
    render(<TagGroup aria-label="Filters" disabled defaultValue={["design"]} options={[{ value: "design", label: "Design" }]} />);
    expect(screen.getByRole("button", { name: "Design" }).className).not.toContain("opacity-50");
  });

  it("disabled dims only the checkbox, not the pill (UUI)", () => {
    render(<Group />);
    const item = screen.getByRole("button", { name: "Product" });
    expect(item).toBeDisabled();
    expect(item.className).not.toContain("opacity-50");
    expect(item.className).toContain("cursor-not-allowed");
    const box = checkboxOf("Product")!;
    expect(box.className).toContain("group-data-[disabled]/tag:opacity-50");
    expect(box.className).toContain("group-data-[disabled]/tag:not-group-data-[pressed]/tag:bg-bg-muted");
  });

  it("a disabled item is not toggleable", async () => {
    const user = userEvent.setup();
    render(<Group />);
    const product = screen.getByRole("button", { name: "Product" });
    expect(product).toBeDisabled();
    await user.click(product);
    expect(screen.getByRole("button", { name: "Product", pressed: false })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Group />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders items from the `options` prop (data-first) and toggles on click", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TagGroup
        aria-label="Filters"
        multiple
        onValueChange={onValueChange}
        options={[
          { value: "design", label: "Design" },
          {
            value: "research",
            label: "Research",
            trailing: (
              <Badge seamless size="sm">
                3
              </Badge>
            ),
          },
          { value: "product", label: "Product", disabled: true },
          { value: "live", label: "Live", leading: <Indicator size="sm" color="neutral" /> },
        ]}
      />
    );
    expect(screen.getByRole("button", { name: /Design/ })).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Product/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Live/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Design/ }));
    expect(onValueChange).toHaveBeenCalledWith(["design"]);
  });

  it('group-level overflow="wrap" flows to every item; an item can override it', () => {
    render(
      <TagGroup
        aria-label="Filters"
        overflow="wrap"
        defaultValue={[]}
        options={[
          { value: "a", label: "Alpha" },
          { value: "b", label: "Bravo", overflow: "visible" },
        ]}
      />
    );
    // Group default wrap → item Alpha wraps (no whitespace-nowrap, break-words label).
    const alpha = screen.getByRole("button", { name: "Alpha" });
    expect(alpha.className).not.toContain("whitespace-nowrap");
    expect(screen.getByText("Alpha").className).toContain("break-words");
    expect(screen.getByText("Alpha").className).toContain("text-left");
    // Item override overflow="visible" → Bravo falls back to nowrap.
    const bravo = screen.getByRole("button", { name: "Bravo" });
    expect(bravo.className).toContain("whitespace-nowrap");
  });

  it('group-level overflow="truncate" clamps every item\'s label', () => {
    render(<TagGroup aria-label="Filters" overflow="truncate" defaultValue={[]} options={[{ value: "a", label: "Alpha" }]} />);
    expect(screen.getByText("Alpha").className).toContain("truncate");
  });
});
