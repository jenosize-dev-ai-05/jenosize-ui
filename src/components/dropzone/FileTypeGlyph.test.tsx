import { render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";

import { FileTypeGlyph } from "./FileTypeGlyph";

const RAW_RAMP = /\b(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/;

/**
 * Scoped per container: two renders share one document body, so an unscoped `getByText` sees both.
 */
const chipOf = (ui: React.ReactElement) => render(ui).container.querySelector("span")?.className;

describe("FileTypeGlyph", () => {
  // #16 — `icons:check` bans an inline `<svg>` in `src/`; the only one here must be the imported icon
  it("draws no `<svg>` of its own beyond the imported icon", () => {
    const { container } = render(<FileTypeGlyph extension="pdf" />);
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("renders the extension as TEXT in a span, not artwork", () => {
    const { getByText } = render(<FileTypeGlyph extension="pdf" />);
    expect(getByText("pdf").tagName).toBe("SPAN");
  });

  it("renders the bare page for an empty extension — what `Makefile` or `.env` resolves to", () => {
    const { container } = render(<FileTypeGlyph extension="" />);
    expect(container.querySelector("span")).toBeNull();
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("truncates a long extension to four characters", () => {
    const { getByText } = render(<FileTypeGlyph extension="pages" />);
    expect(getByText("page")).toBeInTheDocument();
  });

  it("takes its tone from the ONE table — a pdf is the error fill, an image the brand one", () => {
    const { getByText: pdf } = render(<FileTypeGlyph extension="pdf" />);
    expect(pdf("pdf").className).toContain("bg-error-solid");

    const { getByText: png } = render(<FileTypeGlyph extension="png" />);
    expect(png("png").className).toContain("bg-brand-solid");
  });

  it("falls back to neutral for an extension the table does not name", () => {
    const { getByText } = render(<FileTypeGlyph extension="parquet" />);
    // Not an error state — an unlisted extension has a documented answer, which is why there is no
    // dev-warn here (the dominant caller passes a real `file.name`, where unknown is the norm).
    expect(getByText("parq").className).toContain("bg-secondary-solid");
  });

  // The colour IS what the type means, so there is exactly one way to reach it and no override to
  // contradict it. These assert the ABSENCE — a re-added `tone` prop has to fail something.
  it("has no colour input at all — the tone is a pure function of the extension", () => {
    // `className` is the only other prop, and it must not reach the chip.
    expect(chipOf(<FileTypeGlyph extension="pdf" />)).toBe(chipOf(<FileTypeGlyph extension="pdf" className="mt-2" />));
  });

  it("does NOT read a file name — the prop is the type, and a name is not one", () => {
    // Passed a whole name, the glyph treats it as the type verbatim rather than parsing it. That is
    // the contract: `fileExtension()` is the caller's step. If this ever renders "pdf" in the error
    // tone, name-sniffing has crept back in.
    const { getByText } = render(<FileTypeGlyph extension="report.pdf" />);
    const chip = getByText("repo");
    expect(chip.className).toContain("bg-secondary-solid");
    expect(chip.className).not.toContain("bg-error-solid");
  });

  // Our own fixed chrome — the row's `<p>` already announces the file name
  it("hides the whole tile from the accessibility tree", () => {
    const { container } = render(<FileTypeGlyph extension="pdf" />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("uses no raw ramp stop", () => {
    const { container } = render(<FileTypeGlyph extension="pdf" />);
    for (const el of container.querySelectorAll("*")) {
      expect(el.getAttribute("class") ?? "").not.toMatch(RAW_RAMP);
    }
  });
});
