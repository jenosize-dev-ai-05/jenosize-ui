import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { ILLUSTRATION_TYPES, Illustration, type IllustrationSize } from "./Illustration";

const SIZES: readonly IllustrationSize[] = ["sm", "md", "lg"];

/** Whole-token match — `h-3` is a substring of `h-30`, so a bare `.includes` proves nothing. */
const hasClass = (el: Element | null | undefined, token: string) => (el?.className.toString() ?? "").split(/\s+/).includes(token);

function root(ui: React.JSX.Element) {
  const { container } = render(ui);
  return container.firstElementChild as HTMLElement;
}

describe("Illustration", () => {
  it("draws every type at every size", () => {
    for (const type of ILLUSTRATION_TYPES) {
      for (const size of SIZES) {
        const el = root(<Illustration type={type} size={size} />);
        expect(el.querySelector("svg"), `${type}/${size}`).toBeInTheDocument();
      }
    }
  });

  it("draws each size separately — they are different pictures, not one scaled", () => {
    for (const type of ILLUSTRATION_TYPES) {
      const boxes = SIZES.map((size) =>
        root(<Illustration type={type} size={size} />)
          .querySelector("svg")
          ?.getAttribute("viewBox")
      );
      expect(new Set(boxes).size, `${type} reuses a viewBox across sizes`).toBe(3);
    }
  });

  it("defaults to md — the house default size is always called md, even where the source says lg", () => {
    const el = root(<Illustration type="cloud" />);
    const explicit = root(<Illustration type="cloud" size="md" />);
    expect(el.className).toBe(explicit.className);
  });

  it("is decoration — hidden from assistive tech, with no name of its own", async () => {
    const el = root(<Illustration type="documents" />);
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.querySelector("title")).toBeNull();
    expect(await axe(el)).toHaveNoViolations();
  });

  it("binds all four palette steps — a drawing that reads an unset var paints black", () => {
    for (const type of ILLUSTRATION_TYPES) {
      const cls = root(<Illustration type={type} />).className;
      for (const step of [1, 2, 3, 4]) expect(cls, `${type} step ${step}`).toContain(`[--art-${step}:var(--color-illustration-neutral-${step})]`);
    }
  });

  it("has ONE palette and no tone axis — the drawing is always the reference gray", () => {
    for (const type of ILLUSTRATION_TYPES) {
      for (const size of SIZES) {
        const el = root(<Illustration type={type} size={size} />);
        /* POSITIVE first, and that ordering is the point. The two negatives below are the only thing
         * guarding "one palette, no tone axis" — and a negative assertion matched on the
         * `illustration-` NAMESPACE passes vacuously the moment that namespace is renamed, with the
         * suite still green. (It nearly happened: the family moved `gray` → `neutral` in the
         * repalette.) Asserting the binding that must EXIST makes a namespace rename fail loudly. */
        expect(el.className, `${type}/${size}`).toMatch(/illustration-neutral-1\b/);
        // Only ONE family exists in the ramp; a coloured one here means the tone axis came back.
        expect(el.className, `${type}/${size}`).not.toMatch(/illustration-(brand|success|warning|error|info)-\d/);
        // And the artwork names no colour of its own — it only ever reads the four variables.
        expect(el.innerHTML, `${type}/${size}`).not.toMatch(/illustration-\w+-\d/);
      }
    }
  });

  it("namespaces its svg ids per render — two of the same drawing must not share a filter", () => {
    const { container } = render(
      <>
        <Illustration type="box" size="sm" />
        <Illustration type="box" size="sm" />
      </>
    );
    const ids = [...container.querySelectorAll("[id]")].map((n) => n.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every url(#…) reference at an id that exists in the same drawing", () => {
    for (const type of ILLUSTRATION_TYPES) {
      for (const size of SIZES) {
        const el = root(<Illustration type={type} size={size} />);
        const ids = new Set([...el.querySelectorAll("[id]")].map((n) => n.id));
        const refs: string[] = Array.from(el.innerHTML.matchAll(/url\(#([^)]+)\)/g), (m) => m[1] as string);
        expect(refs.length, `${type}/${size} has no defs references`).toBeGreaterThan(0);
        for (const ref of refs) expect(ids.has(ref), `${type}/${size} dangling url(#${ref})`).toBe(true);
      }
    }
  });

  it("merges className for layout without dropping the size box", () => {
    const el = root(<Illustration type="cloud" size="lg" className="mb-6" />);
    expect(hasClass(el, "mb-6")).toBe(true);
    expect(hasClass(el, "w-55")).toBe(true);
  });

  it("uses semantic tokens only", () => {
    for (const type of ILLUSTRATION_TYPES) {
      const { container } = render(<Illustration type={type} />);
      expect(container.innerHTML, type).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
    }
  });
});
