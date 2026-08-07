import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Indicator } from "../indicator/Indicator";

import { Badge, BadgeGroup } from "./Badge";

describe("Badge", () => {
  it("resolves color + variant to semantic token classes (no raw ramp)", () => {
    render(
      <Badge color="success" variant="solid">
        Done
      </Badge>
    );
    const el = screen.getByText("Done");
    expect(el.className).toContain("bg-success-solid");
    expect(el.className).toContain("text-fg-white");
    expect(el.className).not.toMatch(/-(success|gray)-\d{2,3}\b/);
  });

  it("subtle gray is the default, on the badge-grade utility triplet with the Untitled UI hairline ring", () => {
    render(<Badge>Tag</Badge>);
    const el = screen.getByText("Tag");
    expect(el.className).toContain("bg-utility-neutral-50");
    expect(el.className).toContain("text-utility-neutral-700");
    expect(el.className).toContain("ring-1");
    expect(el.className).toContain("ring-inset");
    expect(el.className).toContain("ring-utility-neutral-200");
    // default chip radius is 6px = OUR rounded-md (UUI's un-overridden rounded-lg)
    expect(el.className).toContain("rounded-md");
  });

  it("subtle feedback colors use the utility-* triplet (pale -200 ring, -700 text)", () => {
    render(<Badge color="brand">Beta</Badge>);
    const el = screen.getByText("Beta");
    expect(el.className).toContain("bg-utility-brand-50");
    expect(el.className).toContain("text-utility-brand-700");
    expect(el.className).toContain("ring-utility-brand-200");
  });

  it("shape='pill' renders fully rounded", () => {
    render(<Badge shape="pill">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("rounded-full");
  });

  it("size sm uses the xs text scale", () => {
    render(<Badge size="sm">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("text-xs");
  });

  it("size lg keeps text-sm, grows to py-1, and steps the chip radius up to rounded-lg", () => {
    render(<Badge size="lg">Tag</Badge>);
    const el = screen.getByText("Tag");
    expect(el.className).toContain("text-sm");
    expect(el.className).toContain("py-1");
    expect(el.className).toContain("rounded-lg");
  });

  it("the `info` tone resolves to the utility-info-* soft roles (aliased to blue)", () => {
    render(
      <Badge color="info" variant="subtle">
        Info
      </Badge>
    );
    const el = screen.getByText("Info");
    expect(el.className).toContain("bg-utility-blue-50");
    expect(el.className).toContain("text-utility-blue-700");
    expect(el.className).toContain("ring-utility-blue-200");
  });

  it("variant='outline' at the default neutral tone IS Untitled UI's retired 'modern' chip (surface + gray-300 hairline + shadow-xs)", () => {
    render(<Badge variant="outline">Draft</Badge>);
    const el = screen.getByText("Draft");
    expect(el.className).toContain("bg-primary");
    expect(el.className).toContain("text-secondary");
    expect(el.className).toContain("ring-primary");
    expect(el.className).toContain("shadow-xs");
  });

  it("variant='outline' colors the BOX per tone — the pale -200 hairline + -700 label (subtle minus the fill)", () => {
    render(
      <Badge variant="outline" color="error">
        Failed
      </Badge>
    );
    const el = screen.getByText("Failed");
    expect(el.className).toContain("bg-primary");
    expect(el.className).toContain("text-utility-red-700");
    expect(el.className).toContain("ring-utility-red-200");
    // NOT the old neutral-for-every-tone `modern` recipe
    expect(el.className).not.toContain("text-secondary");
    expect(el.className).not.toContain("ring-primary");
  });

  it("outline uses an INSET RING, never a border — a border grew the box 2px past its subtle/solid siblings", () => {
    const { container } = render(
      <>
        <Badge variant="outline">Outline</Badge>
        <Badge variant="subtle">Subtle</Badge>
        <Badge variant="solid">Solid</Badge>
      </>
    );
    const [outline, subtle, solid] = [...container.children] as HTMLElement[];
    expect(outline!.className).toContain("ring-inset");
    // `border` (the bare width utility) is what added the 2px; `border-<color>` alone is inert
    expect(outline!.className.split(/\s+/)).not.toContain("border");
    // all three carry the identical padding/geometry, so the boxes agree
    for (const el of [outline, subtle, solid]) {
      expect(el!.className).toContain("py-0.5");
      expect(el!.className).toContain("pl-2");
      expect(el!.className).toContain("pr-2");
    }
  });

  it("EVERY variant carries the same shadow-xs — elevation is badge-wide, not the ex-modern chip's alone", () => {
    const { container } = render(
      <>
        <Badge variant="subtle">Subtle</Badge>
        <Badge variant="solid">Solid</Badge>
        <Badge variant="outline">Outline</Badge>
      </>
    );
    for (const el of container.children) expect(el.className).toContain("shadow-xs");
  });

  it("seamless opts OUT of the elevation — a count chip inside a host slot stays flat", () => {
    const { container } = render(<Badge seamless>8</Badge>);
    expect((container.firstElementChild as HTMLElement).className).not.toContain("shadow-xs");
  });

  // ── The count-chip box (`seamless` = color AND vertical box) ────────────────
  // A chip sits in the HOST's line, so emitting `py-*` would make the chip — not the label — set
  // the host's height. That is what pushed a <Tag> with a count to 26px against 24px for its plain
  // siblings, and a SidebarNavigation row to 40px against 36px.
  it("a seamless chip emits NO vertical padding — the host's line box owns its height", () => {
    const { container } = render(
      <Badge seamless size="sm">
        8
      </Badge>
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).not.toContain("py-");
    // …and floors to a square at that line box (18px at sm, 20px at md/lg)
    expect(el.className).toContain("min-h-4.5");
    expect(el.className).toContain("min-w-4.5");
  });

  it("the seamless chip's floor steps with its own size, not the host's", () => {
    const { container } = render(
      <>
        <Badge seamless size="sm">
          8
        </Badge>
        <Badge seamless size="md">
          8
        </Badge>
        <Badge seamless size="lg">
          8
        </Badge>
      </>
    );
    const [sm, md, lg] = [...container.children] as HTMLElement[];
    expect(sm!.className).toContain("min-h-4.5"); // text-xs → 18px
    expect(md!.className).toContain("min-h-5"); //   text-sm → 20px
    expect(lg!.className).toContain("min-h-5"); //   text-sm too; only the horizontal pad steps
  });

  it("a seamless chip gets tabular-nums so a changing count doesn't resize it", () => {
    const { container } = render(<Badge seamless>12</Badge>);
    expect((container.firstElementChild as HTMLElement).className).toContain("tabular-nums");
    // a standalone badge keeps the same proportional figures as the text around it
    const plain = render(<Badge>12</Badge>);
    expect((plain.container.firstElementChild as HTMLElement).className).not.toContain("tabular-nums");
  });

  it("a seamless chip keeps its `shape`'s radius — the corner is the badge's own, not the host's", () => {
    const { container } = render(
      <>
        <Badge seamless>8</Badge>
        <Badge seamless size="lg">
          8
        </Badge>
        <Badge seamless shape="pill">
          8
        </Badge>
      </>
    );
    const [chip, lg, pill] = [...container.children] as HTMLElement[];
    expect(chip!.className).toContain("rounded-md");
    expect(lg!.className).toContain("rounded-lg");
    expect(pill!.className).toContain("rounded-full");
  });

  // The two count elements UUI ships, cloned by ONE `seamless` Badge split on `shape`:
  // a TAG's count is their tight bespoke span (`tags.tsx`: px-1/1.25/1.5), a TAB's is a real
  // `pill-color` Badge at px-2 — which our `pill` row already matches, so it must not tighten.
  it("a bare seamless `badge` chip pads a step tighter than standalone — UUI's tag-count span", () => {
    const { container } = render(
      <>
        <Badge seamless size="sm">
          8
        </Badge>
        <Badge seamless size="md">
          8
        </Badge>
        <Badge seamless size="lg">
          8
        </Badge>
        <Badge size="sm">8</Badge>
      </>
    );
    const [sm, md, lg, standalone] = [...container.children] as HTMLElement[];
    expect(sm!.className).toContain("px-1");
    expect(md!.className).toContain("px-1.25");
    expect(lg!.className).toContain("px-1.5");
    // the standalone badge is untouched — the tightening is the CHIP's, not the size's
    expect(standalone!.className).toContain("pl-1.5");
  });

  it("a seamless `pill` chip keeps the standalone padding — that row already IS UUI's tab-count badge", () => {
    const { container } = render(
      <Badge seamless shape="pill" size="sm">
        8
      </Badge>
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain("pl-2");
    expect(el.className).not.toContain("px-1");
  });

  it("a seamless chip WITH a slot keeps the roomier slot geometry (UUI's count span never has one)", () => {
    const { container } = render(
      <Badge seamless leading={<Indicator seamless />}>
        8
      </Badge>
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.className.split(/\s+/)).toContain("pl-1.5"); // GEO_LEADING.badge.md, not the tight base row
    expect(el.className).not.toContain("px-1.25");
  });

  // ── "At least square" floor ────────────────────────────────────────────────
  it("every size carries a width floor equal to its own height, so a 1-char badge can't be a portrait sliver", () => {
    const { container } = render(
      <>
        <Badge size="sm">5</Badge>
        <Badge size="md">5</Badge>
        <Badge size="lg">5</Badge>
      </>
    );
    const [sm, md, lg] = [...container.children] as HTMLElement[];
    expect(sm!.className).toContain("min-w-5.5"); // 18 line box + 2·2 py = 22px
    expect(md!.className).toContain("min-w-6"); //   20 + 2·2 = 24px
    expect(lg!.className).toContain("min-w-7"); //   20 + 2·4 = 28px
    // the floor is inert without `justify-center` — the digit would sit against the left padding
    for (const el of [sm, md, lg]) expect(el!.className).toContain("justify-center");
  });

  it("a slot-only chip takes NO floor — uniform padding already squares it (a 22px floor would turn an 18px dot landscape)", () => {
    const { container } = render(<Badge leading={<Indicator seamless />} aria-label="Active" size="sm" />);
    expect((container.firstElementChild as HTMLElement).className).not.toContain("min-w-5.5");
  });

  it("a bounded badge keeps min-w-0 — the floor must not out-merge what lets it shrink", () => {
    const { container } = render(
      <>
        <Badge overflow="truncate">A very long label indeed</Badge>
        <Badge overflow="wrap">A very long label indeed</Badge>
        <Badge seamless overflow="truncate">
          A very long label indeed
        </Badge>
      </>
    );
    for (const el of container.children) {
      expect(el.className).toContain("min-w-0");
      expect(el.className).not.toMatch(/min-w-(5\.5|6|7|4\.5|5)\b/);
    }
  });

  it("the leading slot carries the -500 accent on outline too (both unfilled variants sit on a light surface)", () => {
    const { container } = render(
      <Badge variant="outline" color="success" leading={<svg />}>
        Active
      </Badge>
    );
    // the accent lands on the SLOT as its text color, so it reaches the node as `currentColor`
    expect(container.querySelector(":scope > span > span")?.getAttribute("class")).toContain("text-utility-green-500");
  });

  /* The whole `dot` → `leading={<Indicator seamless/>}` mechanism, end to end. Badge no longer draws
   * a disc of its own: it puts the -500 accent on the slot as a TEXT color and the composed dot picks
   * that up through `bg-current`. What this proves is that no color is named at the call site — the
   * tint is still derived from `color`, which is the one thing the deleted `dot` prop was buying. */
  it("a composed seamless dot inherits the accent — 6px, bg-current, and no color of its own", () => {
    const { container } = render(
      <Badge color="success" size="sm" leading={<Indicator seamless />}>
        Active
      </Badge>
    );
    const slot = container.querySelector(":scope > span > span");
    expect(slot?.getAttribute("class")).toContain("text-utility-green-500");

    const dot = slot?.firstElementChild;
    expect(dot?.getAttribute("class")?.split(/\s+/)).toContain("size-1.5");
    expect(dot?.firstElementChild?.getAttribute("class")?.split(/\s+/)).toContain("bg-current");
    // no fill token anywhere in the dot — the hue comes only from the inherited accent
    expect(container.innerHTML).not.toContain("bg-fg-success-secondary");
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
    const { container } = render(<Badge color="success" leading={<Indicator seamless />} aria-label="Active" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain("p-1.5");
    // no asymmetric label geometry / leftover gap
    expect(el.className).not.toContain("pl-");
    expect(el.className).not.toContain("pr-");
    expect(el.className).not.toContain("gap-");
  });

  it("a named slot-only badge takes role='img' (aria-label is prohibited on a role-less span)", () => {
    const { container } = render(<Badge color="success" leading={<Indicator seamless />} aria-label="Active" />);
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

  /* Was `imageSrc`, which drew its own 16px `<img>` and claimed a tighter `pl-1` image geometry row.
   * A 16px round image is now the caller's node (`leading={<Avatar size="xxs" src=…/>}`, whose box is
   * the same `size-4`) placed through the one leading channel — so it takes the one leading geometry
   * row like every other node, and the badge no longer renders an `<img>` of its own. */
  it("places a caller's 16px image through the leading slot and takes the leading geometry", () => {
    render(
      <Badge shape="pill" leading={<img src="/x.jpg" alt="" className="size-4 rounded-full" />}>
        Olivia
      </Badge>
    );
    const el = screen.getByText("Olivia");
    const img = el.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.className).toContain("size-4");
    expect(el.className.split(/\s+/)).toContain("pl-2"); // GEO_LEADING.pill.md
  });

  it("every tone (incl. info) supports the solid variant — a filled fill + white label", () => {
    render(
      <Badge color="info" variant="solid">
        Yes
      </Badge>
    );
    const el = screen.getByText("Yes");
    expect(el.className).toContain("bg-utility-blue-600");
    expect(el.className).toContain("text-fg-white");
  });

  /* The "warns when dot and leading collide" test is deliberately gone, not ported: `dot` and
   * `imageSrc` are deleted, so there is exactly ONE leading channel and the contradiction that
   * warning policed is no longer spellable. A type that cannot express the mistake beats a runtime
   * report of it (AGENTS.md §4). */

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

  it("dismiss glyph: contrast-safe resting tint, `-fg` + wash on hover, CSS outline focus, 100ms linear, no active restyle", () => {
    render(
      <Badge color="brand" onDismiss={() => {}}>
        Tag
      </Badge>
    );
    const btn = screen.getByRole("button", { name: "Dismiss" });
    expect(btn.className).toContain("text-utility-brand-600");
    // Hover is `-fg`, not `-accent`. The resting tint had to move to clear WCAG 1.4.11 (3:1 for an
    // interactive non-text control on its own wash — it was measuring 2.32), which put it AT
    // `-accent`, so hovering there would have changed nothing.
    expect(btn.className).toContain("hover:text-utility-brand-700");
    expect(btn.className).toContain("hover:bg-utility-brand-100");
    expect(btn.className).toContain("outline-focus-ring");
    expect(btn.className).toContain("focus-visible:outline-2");
    expect(btn.className).toContain("duration-100");
    expect(btn.className).toContain("ease-linear");
    expect(btn.className).not.toContain("active:");
    expect(btn.className).not.toContain("focus-visible:ring-2");
  });

  it("dismiss button on solid falls back to the currentColor overlay (the tinted recipe needs a light surface)", () => {
    render(
      <Badge color="brand" variant="solid" onDismiss={() => {}}>
        Tag
      </Badge>
    );
    const btn = screen.getByRole("button", { name: "Dismiss" });
    expect(btn.className).toContain("text-current");
    expect(btn.className).toContain("hover:bg-current/10");
  });

  it("dismiss button on outline keeps the tinted per-tone recipe (it sits on a light card, like subtle)", () => {
    render(
      <Badge color="brand" variant="outline" onDismiss={() => {}}>
        Tag
      </Badge>
    );
    const btn = screen.getByRole("button", { name: "Dismiss" });
    expect(btn.className).toContain("text-utility-brand-600");
    expect(btn.className).toContain("hover:bg-utility-brand-100");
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
    // no leading/trailing slots and overflow="visible" → the text sits directly on the root
    expect(root.querySelector("span")).toBeNull();
  });

  it("truncate keeps one line and clips the label via a truncating inner span", () => {
    const { container } = render(
      <Badge overflow="truncate" className="max-w-24">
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
      <Badge overflow="wrap" className="max-w-24">
        A very long wrapping label
      </Badge>
    );
    const label = screen.getByText("A very long wrapping label");
    expect(label.tagName).toBe("SPAN");
    expect(label.className).not.toContain("truncate");
    // one library-wide rule (lib/overflow.ts): a wrapped label is left-aligned everywhere
    expect(label.className).toContain("text-left");
    const root = label.parentElement as HTMLElement;
    expect(root.className).toContain("items-center");
    expect(root.className).not.toContain("items-start");
    expect(root.className).not.toContain("whitespace-nowrap");
    expect(root.className).toContain("min-w-0");
  });

  it("wrap keeps the leading icon slot vertically centered (no first-line pinning)", () => {
    const { container } = render(
      <Badge overflow="wrap" leading={<svg data-testid="i" />} className="max-w-24">
        A long wrapping label here
      </Badge>
    );
    // The slot no longer carries `aria-hidden` (the caller's node owns its own semantics —
    // docs/slot-policy.md), so find it through the node the caller passed.
    const iconSlot = container.querySelector('[data-testid="i"]')!.parentElement as HTMLElement;
    expect(iconSlot.className).not.toContain("self-start");
    expect(iconSlot.className).not.toContain("h-[1lh]");
  });

  // `wrap` + `truncate` used to be two booleans that could both be set, so the component
  // shipped a dev-warn to police the contradiction. The union deletes that state at the type
  // level instead — there is nothing left to warn about, so what's tested is the third member.
  it('overflow="visible" (the default) keeps nowrap, adds no min-w-0, and wraps the label in nothing', () => {
    const { container } = render(<Badge className="max-w-24">Very long label here</Badge>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("whitespace-nowrap");
    expect(root.className).not.toContain("min-w-0");
    // the label is a bare text child — no wrapper span is emitted in `visible` mode
    expect(root.querySelector("span")).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Badge color="brand">Beta</Badge>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations for the named dot-only / icon-only chips (no aria-prohibited-attr)", async () => {
    const { container } = render(
      <>
        <Badge color="success" shape="pill" leading={<Indicator seamless />} aria-label="Active" />
        <Badge color="brand" shape="pill" leading={<svg />} aria-label="Add" />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("BadgeGroup", () => {
  it("renders the tinted pill-in-pill with a white sub-badge and a default arrow", () => {
    const { container } = render(<BadgeGroup addonText="New feature">Check out the dashboard</BadgeGroup>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("bg-utility-brand-50");
    expect(root.className).toContain("text-utility-brand-700");
    expect(root.className).toContain("ring-utility-brand-200");
    expect(root.className).toContain("hover:bg-utility-brand-100");
    expect(root.className).toContain("rounded-full");
    const addon = screen.getByText("New feature");
    expect(addon.className).toContain("bg-primary");
    expect(addon.className).toContain("ring-utility-brand-200");
    // default trailing arrow is present and decorative
    expect(root.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Check out the dashboard")).toBeInTheDocument();
  });

  it("is always the tinted pill — the neutral 'modern' card + halo dot was removed, so there is no theme axis", () => {
    const { container } = render(
      <BadgeGroup color="success" addonText="Online" trailing={null}>
        All systems operational
      </BadgeGroup>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("rounded-full");
    expect(root.className).toContain("bg-utility-green-50");
    expect(root.className).not.toContain("rounded-[10px]");
    expect(root.className).not.toContain("ring-primary");
    // no halo dot survives anywhere in the tree
    expect(root.querySelector("span[aria-hidden]")).toBeNull();
    // trailing={null} hides the arrow
    expect(root.querySelector("svg")).toBeNull();
  });

  it("both pills carry the family elevation — the outer pill AND the nested addon sub-badge", () => {
    const { container } = render(<BadgeGroup addonText="New feature">Check out the dashboard</BadgeGroup>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("shadow-xs");
    expect(screen.getByText("New feature").className).toContain("shadow-xs");
  });

  it("leading renders a 12px icon slot inside the addon, before addonText", () => {
    render(
      <BadgeGroup addonText="New feature" leading={<svg data-testid="spark" />}>
        Check out the dashboard
      </BadgeGroup>
    );
    const addon = screen.getByText("New feature");
    // A caller-supplied node is NOT blanket-hidden (docs/slot-policy.md) — a bare `<svg>` is silent
    // on its own anyway. The group's DEFAULT arrow is its own glyph and stays `aria-hidden`.
    const icon = addon.querySelector('[data-testid="spark"]')!.parentElement;
    expect(icon).not.toBeNull();
    expect(icon).not.toHaveAttribute("aria-hidden");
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
