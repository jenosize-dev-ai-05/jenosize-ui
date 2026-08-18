import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Avatar } from "./Avatar";
import { AvatarAddButton } from "./AvatarAddButton";
import { AvatarGroup } from "./AvatarGroup";
import { AvatarLabelGroup } from "./AvatarLabelGroup";
import { AvatarProfilePhoto } from "./AvatarProfilePhoto";
import { getInitials } from "./shared";

describe("getInitials", () => {
  it("takes first + last initial, uppercased", () => {
    expect(getInitials("Jane Doe")).toBe("JD");
  });
  it("single word -> one letter", () => {
    expect(getInitials("madonna")).toBe("M");
  });
  it("empty / whitespace -> empty", () => {
    expect(getInitials(" ".repeat(3))).toBe("");
  });
});

describe("Avatar", () => {
  it("with a name exposes role=img and the name as the accessible label", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" })).toBeInTheDocument();
  });

  it("without a name is decorative (no role=img)", () => {
    render(<Avatar />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders derived initials in the fallback", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("accepts imageProps (lazy/CDN pass-through) without breaking the accessible avatar", () => {
    // The real <img> is owned by Base UI's Avatar.Image and isn't mounted in jsdom until
    // load, so we assert the typed prop is accepted and the avatar still renders its name.
    render(<Avatar name="Jane Doe" src="https://example.com/j.jpg" imageProps={{ loading: "lazy", referrerPolicy: "no-referrer" }} />);
    expect(screen.getByRole("img", { name: "Jane Doe" })).toBeInTheDocument();
  });

  it("xxs suppresses initials (icon fallback) but keeps the accessible name", () => {
    render(<Avatar name="Jane Doe" size="xxs" />);
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Jane Doe" })).toBeInTheDocument();
  });

  it("applies the per-size box geometry (md = size-10)", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByRole("img").className).toContain("size-10");
  });

  it("square shape uses the 6px stop (our rounded-md = UUI rounded-lg)", () => {
    render(<Avatar name="Jane Doe" shape="square" />);
    const root = screen.getByRole("img");
    expect(root.className).toContain("rounded-md");
    expect(root.className).not.toContain("rounded-full");
  });

  it("border draws the outer border-alt ring with per-size padding", () => {
    render(<Avatar name="Jane Doe" border />);
    const root = screen.getByRole("img");
    expect(root.className).toContain("ring-1");
    expect(root.className).toContain("ring-secondary_alt");
    expect(root.className).toContain("p-px"); // md pad
  });

  it("border at xl steps the pad up to p-0.5", () => {
    render(<Avatar name="Jane Doe" size="xl" border />);
    expect(screen.getByRole("img").className).toContain("p-0.5");
  });

  it("focusable adds the group-scoped focus-visible outline classes", () => {
    render(<Avatar name="Jane Doe" focusable />);
    const root = screen.getByRole("img");
    expect(root.className).toContain("group-focus-visible:outline-2");
    expect(root.className).toContain("group-focus-visible:outline-offset-2");
    expect(root.className).toContain("group-focus-visible:outline-focus-ring");
  });

  it("status renders a visually-hidden presence label (not color-only)", () => {
    render(<Avatar name="Jane Doe" status="online" />);
    expect(screen.getByText("Online")).toHaveClass("sr-only");
  });

  it("count renders the error-solid numeric badge in the shared indicator slot", () => {
    render(<Avatar name="Jane Doe" count={3} />);
    const badge = screen.getByText("3").parentElement!;
    expect(badge.className).toContain("bg-error-solid");
    expect(badge.className).toContain("font-semibold");
    // shares the verified/badge slot geometry: per-size box (md = size-3.5) + page-bg cutout ring
    expect(badge.className).toContain("size-3.5");
    expect(badge.className).toContain("ring-bg-primary");
  });

  it("indicator slot precedence: verified wins over status, status wins over count", () => {
    render(<Avatar name="Jane Doe" verified status="online" count={3} />);
    expect(screen.getByText("Verified")).toHaveClass("sr-only");
    expect(screen.queryByText("Online")).not.toBeInTheDocument();
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("placeholderIcon replaces the default icon fallback", () => {
    render(<Avatar placeholderIcon={<span data-testid="custom-icon" />} />);
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });

  it("placeholder renders a free-form fallback node (initials still win)", () => {
    render(<Avatar placeholder={<span data-testid="free-form">🦊</span>} />);
    expect(screen.getByTestId("free-form")).toBeInTheDocument();

    render(<Avatar name="Jane Doe" placeholder={<span data-testid="loses" />} />);
    expect(screen.getByText("JD")).toBeInTheDocument();
    expect(screen.queryByTestId("loses")).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Avatar name="Jane Doe" status="online" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("AvatarGroup", () => {
  it("collapses the overflow into a '+N' reveal button when there are hidden avatars", () => {
    render(
      <AvatarGroup aria-label="Project members" max={2}>
        <Avatar name="Jane Doe" />
        <Avatar name="John Roe" />
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" />
      </AvatarGroup>
    );
    expect(screen.getByRole("list", { name: "Project members" })).toBeInTheDocument();
    // hidden avatars exist → the tile is a popover trigger that reveals the rest
    const tile = screen.getByRole("button", { name: "Show 2 more" });
    expect(tile).toHaveTextContent("+2");
    expect(tile.className).toContain("bg-tertiary");
  });

  it("`total` shows a '+N' beyond the children, static when nothing is hidden to reveal", () => {
    render(
      <AvatarGroup aria-label="Members" max={4} total={8}>
        <Avatar name="Jane Doe" />
        <Avatar name="John Roe" />
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" />
      </AvatarGroup>
    );
    // 8 total − 4 visible = "+4", but no hidden children back it → static, non-interactive tile
    const tile = screen.getByRole("img", { name: "4 more" });
    expect(tile).toHaveTextContent("+4");
    expect(screen.queryByRole("button", { name: /Show/ })).not.toBeInTheDocument();
  });

  it("`onReveal` makes a server-side '+N' interactive even with no hidden children, and fires on open", () => {
    const onReveal = vi.fn();
    render(
      <AvatarGroup aria-label="Members" max={4} total={20} onReveal={onReveal}>
        <Avatar name="Jane Doe" />
        <Avatar name="John Roe" />
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" />
      </AvatarGroup>
    );
    // 20 total − 4 visible = "+16"; nothing loaded behind it, but onReveal makes it a button.
    const tile = screen.getByRole("button", { name: "Show 16 more" });
    expect(tile).toHaveTextContent("+16");
    expect(onReveal).not.toHaveBeenCalled();
    fireEvent.click(tile);
    expect(onReveal).toHaveBeenCalledTimes(1);
  });

  it("`revealing` shows a busy loading state inside the reveal popover", () => {
    render(
      <AvatarGroup aria-label="Members" max={4} total={20} onReveal={() => {}} revealing>
        <Avatar name="Jane Doe" />
        <Avatar name="John Roe" />
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" />
      </AvatarGroup>
    );
    fireEvent.click(screen.getByRole("button", { name: "Show 16 more" }));
    const list = screen.getAllByRole("list").find((el) => el.getAttribute("aria-busy") === "true");
    expect(list).toBeDefined();
  });

  it("injects size/shape into children and renders no tile when max >= children", () => {
    render(
      <AvatarGroup aria-label="Reviewers" size="sm" max={5}>
        <Avatar name="Jane Doe" size="2xl" />
      </AvatarGroup>
    );
    expect(screen.getByRole("img", { name: "Jane Doe" }).className).toContain("size-8");
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <AvatarGroup aria-label="Project members" max={1}>
        <Avatar name="Jane Doe" />
        <Avatar name="John Roe" />
      </AvatarGroup>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("AvatarLabelGroup", () => {
  it("renders title + subtitle; only the subtitle truncates (UUI)", () => {
    render(<AvatarLabelGroup title="Jane Doe" subtitle="jane@example.com" />);
    expect(screen.getByText("Jane Doe").className).not.toContain("truncate");
    expect(screen.getByText("jane@example.com").className).toContain("truncate");
  });

  it("always renders its avatar with the border frame (UUI)", () => {
    render(<AvatarLabelGroup title="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" }).className).toContain("ring-secondary_alt");
  });

  it("subtitle is optional (title-only row)", () => {
    render(<AvatarLabelGroup title="Jane Doe" />);
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
  });
});

describe("AvatarProfilePhoto", () => {
  it("renders the two-layer frame: page-bg root + border-alt hairline ring (md = size-24)", () => {
    render(<AvatarProfilePhoto name="Jane Doe" />);
    const root = screen.getByRole("img", { name: "Jane Doe" });
    expect(root.className).toContain("bg-primary");
    expect(root.className).toContain("ring-1");
    expect(root.className).toContain("ring-secondary_alt");
    expect(root.className).toContain("size-24");
  });

  it("initials use the display type scale (lg = text-display-xl)", () => {
    render(<AvatarProfilePhoto name="Jane Doe" size="lg" />);
    expect(screen.getByText("JD").className).toContain("text-display-xl");
  });

  it("placeholder state widens the frame padding and rings the fallback circle", () => {
    render(<AvatarProfilePhoto name="Jane Doe" size="md" />);
    // no loaded image -> placeholder padding p-[5px] on the root
    expect(screen.getByRole("img", { name: "Jane Doe" }).className).toContain("p-[5px]");
  });

  // This host reaches `AvatarIndicator` directly instead of through `<Avatar>`, so it does NOT
  // inherit that component's exclusivity check and owes its own — `verified` + `status` used to
  // drop the status with nothing logged. Three props here, not four: there is no `count`.
  it("warns when two indicator props compete for the single slot, naming the winner", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<AvatarProfilePhoto name="Olivia Rhye" verified status="online" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<AvatarProfilePhoto>"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`verified` + `status`"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`verified` wins"));

    warn.mockClear();
    render(<AvatarProfilePhoto name="Olivia Rhye" status="online" />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("AvatarAddButton", () => {
  it("is a real button whose title doubles as the accessible name", () => {
    render(<AvatarAddButton title="Add member" />);
    expect(screen.getByRole("button", { name: "Add member" })).toBeInTheDocument();
  });

  it("defaults to 'Add user' and wears the dashed hairline treatment", () => {
    render(<AvatarAddButton />);
    const btn = screen.getByRole("button", { name: "Add user" });
    expect(btn.className).toContain("border-dashed");
    expect(btn.className).toContain("border-primary");
    expect(btn.className).toContain("rounded-full");
    expect(btn.className).toContain("size-10"); // md default
  });

  it("supports the xs/sm boxes and native disabled", () => {
    render(<AvatarAddButton size="xs" disabled />);
    const btn = screen.getByRole("button", { name: "Add user" });
    expect(btn.className).toContain("size-6");
    expect(btn).toBeDisabled();
  });

  it("lets a caller's own aria-label win over the title default", () => {
    // `aria-label={title}` used to be written AFTER `{...rest}`, and `title` always has a default,
    // so a caller who passed `aria-label` had it deleted — the visible tooltip stayed theirs while
    // the announced name silently reverted to "Add user". An `aria-label` is an OVERRIDE, so the
    // default now sits ABOVE the spread and the caller beats it.
    render(<AvatarAddButton title="Add member" aria-label="Invite a teammate to this project" />);
    expect(screen.getByRole("button", { name: "Invite a teammate to this project" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add member" })).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<AvatarAddButton />);
    expect(await axe(container)).toHaveNoViolations();
  });
  // FOUR props compete for ONE bottom-right slot, resolved by a documented priority chain. A type
  // can't say "at most one of these", so the contradiction is reported at runtime instead.
  it("warns when two indicator props compete for the single slot, naming the winner", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Avatar name="Olivia Rhye" verified status="online" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`verified` + `status`"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`verified` wins"));

    warn.mockClear();
    render(<Avatar name="Olivia Rhye" status="online" />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("AvatarGroup — `total` can never hide a child", () => {
  const ten = Array.from({ length: 10 }, (_, i) => <Avatar key={i} name={`P ${i}`} />);

  it("floors `+N` at the hidden-child count when `total` under-reports", () => {
    // `overflow` used to be `Math.max(0, total - visible)`, and `overflow > 0` is the only thing
    // that renders the "+N" tile — which is the only thing that renders the hidden children. So a
    // `total` at or below the visible count DROPPED every avatar past `max` with no tile and no
    // report: six of ten people simply gone.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <AvatarGroup aria-label="Members" max={4} total={4}>
        {ten}
      </AvatarGroup>
    );
    expect(screen.getByRole("button", { name: "Show 6 more" })).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`total` is 4 but 10 avatars were passed"));
    warn.mockRestore();
  });

  it("still lets an explicit `total` inflate `+N` past the children", () => {
    render(
      <AvatarGroup aria-label="Members" max={4} total={200}>
        {ten}
      </AvatarGroup>
    );
    expect(screen.getByRole("button", { name: "Show 196 more" })).toBeInTheDocument();
  });
});
