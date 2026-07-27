import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge, BadgeGroup } from "./Badge";

describe("Badge", () => {
  it("resolves color + variant to semantic token classes (no raw ramp)", () => {
    render(
      <Badge color="success" variant="solid">
        Done
      </Badge>
    );
    const el = screen.getByText("Done");
    expect(el.className).toContain("bg-bg-success-solid");
    expect(el.className).toContain("text-fg-on-brand");
    expect(el.className).not.toMatch(/-(success|gray)-\d{2,3}\b/);
  });

  it("subtle gray is the default, on the badge-grade utility triplet with the Untitled UI hairline ring", () => {
    render(<Badge>Tag</Badge>);
    const el = screen.getByText("Tag");
    expect(el.className).toContain("bg-utility-gray-soft");
    expect(el.className).toContain("text-utility-gray-fg");
    expect(el.className).toContain("ring-1");
    expect(el.className).toContain("ring-inset");
    expect(el.className).toContain("ring-utility-gray-border");
    // default chip radius is 6px = OUR rounded-sm (UUI's un-overridden rounded-md)
    expect(el.className).toContain("rounded-sm");
  });

  it("subtle feedback colors use the utility-* triplet (pale -200 ring, -700 text)", () => {
    render(<Badge color="brand">Beta</Badge>);
    const el = screen.getByText("Beta");
    expect(el.className).toContain("bg-utility-brand-soft");
    expect(el.className).toContain("text-utility-brand-fg");
    expect(el.className).toContain("ring-utility-brand-border");
  });

  it("shape='pill' renders fully rounded", () => {
    render(<Badge shape="pill">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("rounded-full");
  });

  it("size sm uses the xs text scale", () => {
    render(<Badge size="sm">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("text-xs");
  });

  it("size lg keeps text-sm, grows to py-1, and steps the chip radius up to rounded-md", () => {
    render(<Badge size="lg">Tag</Badge>);
    const el = screen.getByText("Tag");
    expect(el.className).toContain("text-sm");
    expect(el.className).toContain("py-1");
    expect(el.className).toContain("rounded-md");
  });

  it("the `info` tone resolves to the utility-info-* soft roles (aliased to blue)", () => {
    render(
      <Badge color="info" variant="subtle">
        Info
      </Badge>
    );
    const el = screen.getByText("Info");
    expect(el.className).toContain("bg-utility-info-soft");
    expect(el.className).toContain("text-utility-info-fg");
    expect(el.className).toContain("ring-utility-info-border");
  });

  it("variant='modern' is a neutral chip with a gray-300 ring (color survives only on the dot/icon)", () => {
    render(
      <Badge variant="modern" color="brand" dot>
        Modern
      </Badge>
    );
    const el = screen.getByText("Modern");
    expect(el.className).toContain("bg-bg");
    expect(el.className).toContain("text-fg-secondary");
    expect(el.className).toContain("ring-border-strong");
    expect(el.className).toContain("shadow-xs");
  });

  it("the dot is Untitled UI's constant 8×8 SVG tinted the -500 accent, at every size", () => {
    const { container } = render(
      <Badge color="success" dot size="sm">
        Active
      </Badge>
    );
    const dot = container.querySelector("svg");
    expect(dot).not.toBeNull();
    expect(dot?.getAttribute("width")).toBe("8");
    expect(dot?.getAttribute("viewBox")).toBe("0 0 8 8");
    expect(dot?.querySelector("circle")?.getAttribute("r")).toBe("2.5");
    expect(dot?.getAttribute("class")).toContain("text-utility-success-accent");
  });

  it("trailing tightens the right edge and scales the gap (md: gap-1 pr-1.5 on the chip)", () => {
    render(<Badge trailing={<svg />}>Up</Badge>);
    const el = screen.getByText("Up");
    expect(el.className).toContain("gap-1");
    expect(el.className).toContain("pr-1.5");
    expect(el.className).toContain("pl-2");
  });

  it("leading with no label collapses to the icon-only square chip (UUI BadgeIcon)", () => {
    const { container } = render(<Badge color="brand" leading={<svg data-testid="i" />} />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain("p-1.5");
    expect(el.className).not.toContain("py-0.5");
    expect(el.className).not.toContain("pl-");
  });

  it("a dot with no label collapses to a uniform-padded square chip (centered, no label geometry)", () => {
    const { container } = render(<Badge color="success" dot aria-label="Active" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain("p-1.5");
    // no asymmetric label geometry / leftover gap
    expect(el.className).not.toContain("pl-");
    expect(el.className).not.toContain("pr-");
    expect(el.className).not.toContain("gap-");
  });

  it("a named slot-only badge takes role='img' (aria-label is prohibited on a role-less span)", () => {
    const { container } = render(<Badge color="success" dot aria-label="Active" />);
    expect((container.firstElementChild as HTMLElement).getAttribute("role")).toBe("img");
  });

  it("adds no role to a labelled badge, nor to an unnamed slot-only chip", () => {
    const { container } = render(
      <>
        <Badge color="brand">Beta</Badge>
        <Badge color="brand" leading={<svg />} />
      </>
    );
    for (const el of container.children) expect(el.getAttribute("role")).toBeNull();
  });

  it("imageSrc renders a leading 16px round image and tightens the left edge", () => {
    render(
      <Badge shape="pill" imageSrc="/x.jpg" imageAlt="">
        Olivia
      </Badge>
    );
    const el = screen.getByText("Olivia");
    const img = el.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.className).toContain("size-4");
    expect(img?.className).toContain("rounded-full");
    expect(el.className).toContain("pl-1");
  });

  it("every tone (incl. info) supports the solid variant — a filled fill + white label", () => {
    render(
      <Badge color="info" variant="solid">
        Yes
      </Badge>
    );
    const el = screen.getByText("Yes");
    expect(el.className).toContain("bg-bg-info");
    expect(el.className).toContain("text-fg-on-brand");
  });

  it("warns when both dot and leading are supplied", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Badge dot leading={<svg />}>
        Tag
      </Badge>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("leading"));
    warn.mockRestore();
  });

  it("onDismiss renders a labelled dismiss button that fires on click", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <Badge onDismiss={onDismiss} dismissLabel="Remove">
        Tag
      </Badge>
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("dismiss button follows UUI's recipe: -400 resting glyph, -500 + -100 wash on hover, CSS outline focus, 100ms linear, no active restyle", () => {
    render(
      <Badge color="brand" onDismiss={() => {}}>
        Tag
      </Badge>
    );
    const btn = screen.getByRole("button", { name: "Dismiss" });
    expect(btn.className).toContain("text-utility-brand-accent-muted");
    expect(btn.className).toContain("hover:text-utility-brand-accent");
    expect(btn.className).toContain("hover:bg-utility-brand-soft-hover");
    expect(btn.className).toContain("outline-ring");
    expect(btn.className).toContain("focus-visible:outline-2");
    expect(btn.className).toContain("duration-100");
    expect(btn.className).toContain("ease-linear");
    expect(btn.className).not.toContain("active:");
    expect(btn.className).not.toContain("focus-visible:ring-2");
  });

  it("dismiss button on solid/outline falls back to the currentColor overlay", () => {
    render(
      <Badge color="brand" variant="solid" onDismiss={() => {}}>
        Tag
      </Badge>
    );
    const btn = screen.getByRole("button", { name: "Dismiss" });
    expect(btn.className).toContain("text-current");
    expect(btn.className).toContain("hover:bg-current/10");
  });

  it("renders a trailing alongside the label (and the dismiss button)", () => {
    render(
      <Badge leading={<span>L</span>} trailing={<span>T</span>} onDismiss={() => {}}>
        Tag
      </Badge>
    );
    expect(screen.getByText("L")).toBeInTheDocument();
    expect(screen.getByText("T")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("by default the label stays on one line (whitespace-nowrap, items-center, no wrapper span)", () => {
    const { container } = render(<Badge>Plain label</Badge>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).toContain("items-center");
    // no leading/trailing slots and no truncate/wrap → the text sits directly on the root
    expect(root.querySelector("span")).toBeNull();
  });

  it("truncate keeps one line and clips the label via a truncating inner span", () => {
    const { container } = render(
      <Badge truncate className="max-w-24">
        Very long label
      </Badge>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).toContain("min-w-0");
    const label = screen.getByText("Very long label");
    expect(label.tagName).toBe("SPAN");
    expect(label).not.toBe(root);
    expect(label.className).toContain("truncate");
  });

  it("wrap drops nowrap, keeps slots centered (items-center), and lets the label span wrap (no truncate)", () => {
    render(
      <Badge wrap className="max-w-24">
        A very long wrapping label
      </Badge>
    );
    const label = screen.getByText("A very long wrapping label");
    expect(label.tagName).toBe("SPAN");
    expect(label.className).not.toContain("truncate");
    const root = label.parentElement as HTMLElement;
    expect(root.className).toContain("items-center");
    expect(root.className).not.toContain("items-start");
    expect(root.className).not.toContain("whitespace-nowrap");
    expect(root.className).toContain("min-w-0");
  });

  it("wrap keeps the leading icon slot vertically centered (no first-line pinning)", () => {
    const { container } = render(
      <Badge wrap leading={<svg data-testid="i" />} className="max-w-24">
        A long wrapping label here
      </Badge>
    );
    const iconSlot = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(iconSlot.className).not.toContain("self-start");
    expect(iconSlot.className).not.toContain("h-[1lh]");
  });

  it("warns and lets wrap win when both wrap and truncate are set", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Badge wrap truncate className="max-w-24">
        Both flags on this label
      </Badge>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mutually exclusive"));
    expect(screen.getByText("Both flags on this label").className).not.toContain("truncate");
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Badge color="brand">Beta</Badge>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations for the named dot-only / icon-only chips (no aria-prohibited-attr)", async () => {
    const { container } = render(
      <>
        <Badge color="success" shape="pill" dot aria-label="Active" />
        <Badge color="brand" shape="pill" leading={<svg />} aria-label="Add" />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("BadgeGroup", () => {
  it("light theme renders the tinted pill-in-pill with a white sub-badge and a default arrow", () => {
    const { container } = render(<BadgeGroup addonText="New feature">Check out the dashboard</BadgeGroup>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("bg-utility-brand-soft");
    expect(root.className).toContain("text-utility-brand-fg");
    expect(root.className).toContain("ring-utility-brand-border");
    expect(root.className).toContain("hover:bg-utility-brand-soft-hover");
    expect(root.className).toContain("rounded-full");
    const addon = screen.getByText("New feature");
    expect(addon.className).toContain("bg-bg");
    expect(addon.className).toContain("ring-utility-brand-border");
    // default trailing arrow is present and decorative
    expect(root.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Check out the dashboard")).toBeInTheDocument();
  });

  it("modern theme is a neutral 10px-radius card with a colored halo dot", () => {
    const { container } = render(
      <BadgeGroup theme="modern" color="success" addonText="Online" trailing={null}>
        All systems operational
      </BadgeGroup>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("rounded-[10px]");
    expect(root.className).toContain("bg-bg");
    expect(root.className).toContain("text-fg-secondary");
    expect(root.className).toContain("ring-border-strong");
    expect(root.className).toContain("shadow-xs");
    const dot = root.querySelector(":scope span > span[aria-hidden]") ?? root.querySelector(":scope span[aria-hidden]");
    expect(dot?.className).toContain("bg-utility-success-accent");
    // trailing={null} hides the arrow
    expect(root.querySelector("svg")).toBeNull();
  });

  it("leading renders a decorative 12px icon inside the addon, before addonText", () => {
    render(
      <BadgeGroup addonText="New feature" leading={<svg data-testid="spark" />}>
        Check out the dashboard
      </BadgeGroup>
    );
    const addon = screen.getByText("New feature");
    const icon = addon.querySelector('[aria-hidden="true"]');
    expect(icon).not.toBeNull();
    expect(icon?.querySelector('[data-testid="spark"]')).not.toBeNull();
    expect(icon?.className).toContain("[&_svg]:size-3");
    // it sits before the addon text within the addon
    expect(addon.firstElementChild).toBe(icon);
  });

  it("align='trailing' puts the sub-badge after the message", () => {
    render(
      <BadgeGroup color="error" align="trailing" addonText="View incident">
        Partial outage
      </BadgeGroup>
    );
    const addon = screen.getByText("View incident");
    expect(addon.className).toContain("ml-2");
  });

  it("has no axe violations", async () => {
    const { container } = render(<BadgeGroup addonText="New feature">Check out the dashboard</BadgeGroup>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
