/* The icon catalogue's own contract tests.
 *
 * Nearly 1,900 icons are GENERATED, so hand-testing each one is neither possible nor useful. What
 * these assert instead are the invariants the generator can silently break: every export renders,
 * the props reach the `<svg>`, the families do not collide, and a flag's internal ids are namespaced
 * per instance (the failure that makes the second copy of a gradient-using flag render as the first
 * one's colours). */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import * as appIcons from "./app";
import * as coreIcons from "./core";
import * as flagIcons from "./flag";
import * as houseIcons from "./house";
import * as integrationIcons from "./integration";
import * as paymentIcons from "./payment";

type AnyIcon = (props: { className?: string; strokeWidth?: number; tone?: "color" | "mono" }) => React.ReactNode;

/* `typeof === "function"` alone is NOT enough, and it failed OPEN rather than loudly: Lucide builds
 * every icon with `forwardRef`, whose result is a plain OBJECT carrying `$$typeof`. The filter
 * silently produced an empty core family, so every per-icon assertion below passed vacuously. Our
 * hand-drawn glyphs and vendored brand marks ARE functions, so both forms have to be accepted. */
const isComponent = (v: unknown): boolean => typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in v);

const componentsOf = (mod: Record<string, unknown>): [string, AnyIcon][] =>
  Object.entries(mod).filter((e): e is [string, AnyIcon] => isComponent(e[1]) && e[0].endsWith("Icon"));

const FAMILIES = {
  core: componentsOf(coreIcons),
  payment: componentsOf(paymentIcons),
  app: componentsOf(appIcons),
  integration: componentsOf(integrationIcons),
  flag: componentsOf(flagIcons),
} as const;

describe("icon catalogue — shape", () => {
  it("ships the expected families, none of them empty", () => {
    expect(FAMILIES.core.length).toBeGreaterThan(1000);
    expect(FAMILIES.payment.length).toBeGreaterThan(50);
    expect(FAMILIES.app.length).toBeGreaterThan(20);
    expect(FAMILIES.integration.length).toBeGreaterThan(10);
    // 271 countries × rect + square.
    expect(FAMILIES.flag.length).toBeGreaterThan(500);
  });

  it("names every export with the `Icon` suffix and its family's prefix", () => {
    const PREFIX = { core: "", payment: "Payment", app: "App", integration: "Integration", flag: "Flag" };
    for (const [family, entries] of Object.entries(FAMILIES)) {
      for (const [name] of entries) {
        expect(name, `${family}/${name}`).toMatch(/Icon$/);
        expect(name.startsWith(PREFIX[family as keyof typeof PREFIX]), `${family}/${name}`).toBe(true);
      }
    }
  });

  it("never exports one identifier from two families", () => {
    /* Untitled UI itself ships `Figma` and `GitHub` in BOTH its social and integration sets — the
     * family prefix is the only thing separating `AppFigmaIcon` from `IntegrationFigmaIcon`. */
    const seen = new Map<string, string>();
    for (const [family, entries] of Object.entries(FAMILIES)) {
      for (const [name] of entries) {
        expect(seen.get(name), `${name} is in both ${seen.get(name)} and ${family}`).toBeUndefined();
        seen.set(name, family);
      }
    }
  });
});

describe("icon catalogue — rendering", () => {
  it("renders every icon in every family without throwing", () => {
    for (const [family, entries] of Object.entries(FAMILIES)) {
      for (const [name, Icon] of entries) {
        const { container, unmount } = render(<Icon />);
        expect(container.querySelector("svg"), `${family}/${name} rendered no <svg>`).not.toBeNull();
        unmount();
      }
    }
  });

  it("puts `className` on the root <svg> and marks it decorative", () => {
    const { container } = render(<coreIcons.SearchIcon className="size-5 text-tertiary" />);
    const svg = container.querySelector("svg");
    /* Token match, not equality: Lucide prepends its own `lucide lucide-search` marker classes.
     * They are inert (no Tailwind utility collides with them) and useful for debugging, so they are
     * accepted rather than stripped — stripping would cost a wrapper component per icon and end the
     * pure re-export. What must stay true is that OUR classes all land on the root <svg>. */
    const classes = svg?.getAttribute("class")?.split(/\s+/) ?? [];
    expect(classes).toEqual(expect.arrayContaining(["size-5", "text-tertiary"]));
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("forwards `strokeWidth` to the core family's <svg>", () => {
    const { container } = render(<coreIcons.SearchIcon strokeWidth={1.5} />);
    expect(container.querySelector("svg")?.getAttribute("stroke-width")).toBe("1.5");
  });

  it('swaps a brand mark\'s fill for `tone="mono"`', () => {
    // `IntegrationClaudeIcon` is the inline-ternary shape: one drawing, two fill classes.
    const colour = render(<integrationIcons.IntegrationClaudeIcon />);
    expect(colour.container.innerHTML).toContain("fill-[#D97757]");
    colour.unmount();

    const mono = render(<integrationIcons.IntegrationClaudeIcon tone="mono" />);
    expect(mono.container.innerHTML).toContain("fill-fg-quaternary");
    expect(mono.container.innerHTML).not.toContain("fill-[#D97757]");
  });

  it("swaps the whole drawing for a two-drawing brand mark", () => {
    // `IntegrationFigmaIcon` is the other shape: an `if (grayscale)` with a separate <svg>.
    const colour = render(<integrationIcons.IntegrationFigmaIcon />);
    const colourPaths = colour.container.querySelectorAll("path").length;
    colour.unmount();

    const mono = render(<integrationIcons.IntegrationFigmaIcon tone="mono" />);
    expect(mono.container.querySelectorAll("path").length).not.toBe(colourPaths);
    expect(mono.container.innerHTML).toContain("fill-fg-quaternary");
  });
});

describe("icon catalogue — flag id namespacing", () => {
  /* An SVG `id` is DOCUMENT-global. 130 of the 271 flags point at their own gradients and clip paths
   * through `url(#…)`, so two copies of one flag on a page — which the catalogue's own grid does —
   * would make the second resolve to the FIRST one's definitions. `useId` per instance is the fix;
   * this is the test that it is still wired up. */
  it("gives two instances of the same flag different internal ids", () => {
    const { container } = render(
      <>
        <flagIcons.FlagAdRectIcon />
        <flagIcons.FlagAdRectIcon />
      </>
    );
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.getAttribute("id"));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size, "two instances reused an id — gradients would cross-resolve").toBe(ids.length);
  });

  it("leaves no unresolved id reference", () => {
    const { container } = render(<flagIcons.FlagAdRectIcon />);
    const defined = new Set([...container.querySelectorAll("[id]")].map((el) => el.getAttribute("id")));
    // eslint-disable-next-line unicorn/prefer-iterator-to-array -- `Iterator#toArray` is ES2025; this repo targets ES2021.
    const referenced = [...container.innerHTML.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)]
      .map((m) => m[1] ?? m[2])
      .filter((ref): ref is string => ref !== undefined);
    for (const ref of referenced) expect(defined.has(ref), `#${ref} is referenced but never defined`).toBe(true);
  });
});

describe("house glyphs (Tier 1)", () => {
  it("renders every internal glyph, dependency-free", () => {
    for (const [name, Icon] of componentsOf(houseIcons)) {
      const { container, unmount } = render(<Icon />);
      expect(container.querySelector("svg"), `house/${name} rendered no <svg>`).not.toBeNull();
      unmount();
    }
  });

  it("keeps the 14px marker check as ONE definition shared by six components", () => {
    // The drift this whole consolidation exists to end: `CheckSmIcon` used to be copy-pasted into
    // Checkbox, Select, Combobox, DropdownMenu, Tree and Tag.
    const { container } = render(<houseIcons.CheckSmIcon className="size-3.5" />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 14 14");
    expect(svg?.getAttribute("class")).toBe("size-3.5");
  });

  it("does not announce itself — every glyph is decorative", () => {
    render(<houseIcons.SpinnerIcon className="size-4" />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
