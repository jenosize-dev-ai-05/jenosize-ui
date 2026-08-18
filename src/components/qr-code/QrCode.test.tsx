import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { JenosizeUIProvider } from "../../provider/Provider";
import { ZapIcon } from "../icons/core";

import { QrCode } from "./QrCode";

/** A real LIFF survey link — 45 chars, version 6 at level H, well clear of the locator warning. */
const URL_VALUE = "https://liff.line.me/ajt-loyalty/survey/SV-01";

/* The raster is deliberately absent from this file. jsdom has no 2D canvas context
 * (`src/test/chart-size.ts` stubs `getContext = () => null`) and no `img.decode`, so a test that mocks
 * its way to a green PNG assertion proves the mock works. `tests/visual/qr-download.spec.ts` reads the
 * actual bytes of the actual file instead. */

afterEach(() => {
  vi.restoreAllMocks();
});

describe("QrCode — accessibility", () => {
  it("has no axe violations bare", async () => {
    const { container } = render(<QrCode value={URL_VALUE} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with a logo and both download buttons", async () => {
    const { container } = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} download={{ formats: ["png", "svg"] }} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("names the image with the VALUE, not with the word 'QR code'", () => {
    render(<QrCode value={URL_VALUE} />);
    // The ChartFrame doctrine made testable: an SVG is unreadable to a screen reader no matter how many
    // ARIA attributes it carries, so the honest name is the real content — the destination.
    expect(screen.getByRole("img")).toHaveAccessibleName(`QR code for ${URL_VALUE}`);
  });

  it("lets `aria-label` win and drops the sr-only copy, so the value is not announced twice", () => {
    const { container } = render(<QrCode value={URL_VALUE} aria-label="Survey SV-01" />);

    expect(screen.getByRole("img")).toHaveAccessibleName("Survey SV-01");
    expect(container.querySelector(".sr-only")).toBeNull();
    expect(screen.getByRole("img")).not.toHaveAttribute("aria-labelledby");
  });
});

describe("QrCode — the logo", () => {
  it("draws the mark INSIDE the svg, where a download can serialize it", () => {
    const { container } = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />);

    const group = container.querySelector(":scope svg > g[transform]");
    expect(group).not.toBeNull();
    expect(group?.querySelector("svg")).not.toBeNull();
  });

  it("puts no <span> inside the svg", () => {
    // What a reflexive `<Slot>` wrapper would produce. `src/lib/slot.tsx` emits a `<span>`, and a
    // `<span>` inside `<svg>` is not rendered at all — so this fails no gate and shows nothing.
    const { container } = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />);
    expect(container.querySelector(":scope svg span")).toBeNull();
  });

  it("does not aria-hidden the caller's node", () => {
    // Hiding it is a one-way door (AGENTS §Slots). A decorative mark hides itself.
    const { container } = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />);
    expect(container.querySelector(":scope svg > g[transform]")).not.toHaveAttribute("aria-hidden");
  });

  it("paints the mark with an inline style, because a class does not survive the download", () => {
    const { container } = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />);
    // `serializeSvg` strips classes for exactly this reason; `currentColor` must still resolve to black
    // once the file is opened standalone.
    expect(container.querySelector<SVGGElement>(":scope svg > g[transform]")?.style.color).toBe("rgb(0, 0, 0)");
  });

  it("punches a white hole only when there is a mark", () => {
    const withLogo = render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />).container;
    expect(withLogo.querySelectorAll(':scope svg rect[fill="#ffffff"]')).toHaveLength(2); // plate + hole

    const without = render(<QrCode value={URL_VALUE} />).container;
    expect(without.querySelectorAll(':scope svg rect[fill="#ffffff"]')).toHaveLength(1); // the plate alone
    expect(without.querySelector(":scope svg > g[transform]")).toBeNull();
  });

  it("warns once when the code is too small to carry a mark", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // 5 chars is version 1 at H — 21 modules, where the hole covers the finder separators and the
    // format bits. Measured; see `encode.ts`'s LOCATOR_TYPES.
    render(<QrCode value="SV-01" logo={<ZapIcon />} />);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("will not scan"));
  });

  it("stays quiet for a value a real call site passes", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />);
    expect(warn).not.toHaveBeenCalled();
  });
});

/** The punched hole is the second white rect; the plate is the first. */
function holeWidth(container: HTMLElement): number {
  const rects = container.querySelectorAll(':scope svg rect[fill="#ffffff"]');
  return Number(rects[1]?.getAttribute("width"));
}

/** Every `<path fill>` inside the code, in document order: modules, then ring, then pupil. */
function fills(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll(":scope svg path")].map((p) => p.getAttribute("fill"));
}

/** The punched hole is the second white rect; the plate is the first. */
function holeRect(container: HTMLElement): Element | undefined {
  return container.querySelectorAll(':scope svg rect[fill="#ffffff"]')[1];
}

/** The mark's composed `translate … scale`, which is `logoBox` read back off the DOM. */
function markTransform(shape: "square" | "circle"): string | null | undefined {
  return render(<QrCode value={URL_VALUE} logo={{ node: <ZapIcon />, shape }} />)
    .container.querySelector(":scope svg > g[transform]")
    ?.getAttribute("transform");
}

describe("QrCode — the logo shape", () => {
  it("leaves a square hole with no radius and no rendering override", () => {
    for (const logo of [<ZapIcon key="bare" />, { node: <ZapIcon />, shape: "square" as const }]) {
      const hole = holeRect(render(<QrCode value={URL_VALUE} logo={logo} />).container);
      expect(hole?.getAttribute("rx")).toBeNull();
      expect(hole?.getAttribute("shape-rendering")).toBeNull();
    }
  });

  it("cuts the plate as a real curve, at half the hole's short side", () => {
    const { container } = render(<QrCode value={URL_VALUE} logo={{ node: <ZapIcon />, shape: "circle" }} />);
    const hole = holeRect(container);
    const w = Number(hole?.getAttribute("width"));
    const h = Number(hole?.getAttribute("height"));
    expect(Number(hole?.getAttribute("rx"))).toBe(Math.min(w, h) / 2);
  });

  it("overrides `shape-rendering` on the HOLE alone, never on the svg", () => {
    /* The trap: the svg carries `crispEdges`, which disables antialiasing per spec, so a curve inheriting
     * it rasterizes as a hard-edged polygon. Widening `shapeRenderingFor` would fix that by softening
     * every module boundary in the symbol — the exact trade its own comment exists to refuse. */
    const { container } = render(<QrCode value={URL_VALUE} logo={{ node: <ZapIcon />, shape: "circle" }} />);
    expect(container.querySelector(":scope svg")?.getAttribute("shape-rendering")).toBe("crispEdges");
    expect(holeRect(container)?.getAttribute("shape-rendering")).toBe("geometricPrecision");
  });

  it("keeps the mark the size a square hole gives it", () => {
    // The saving is banked as scan margin, not spent on a bigger mark — so the box must not move.
    expect(markTransform("circle")).toBe(markTransform("square"));
  });
});

describe("QrCode — the logo size", () => {
  it("widens the hole one step at a time", () => {
    /* A version-7 value, chosen because `md` and `lg` are genuinely different footprints there. They are
     * NOT at every version — the hole snaps to an odd module count, so the two steps collapse onto one
     * integer at versions 4 and 6 among others. `encode.test.ts` owns that story; this asserts only that
     * the prop reaches the geometry. */
    const long = `${URL_VALUE}?utm_source=pack&utm_campaign=q3`;
    const sm = holeWidth(render(<QrCode value={long} logo={{ node: <ZapIcon />, size: "sm" }} />).container);
    const md = holeWidth(render(<QrCode value={long} logo={{ node: <ZapIcon />, size: "md" }} />).container);
    const lg = holeWidth(render(<QrCode value={long} logo={{ node: <ZapIcon />, size: "lg" }} />).container);

    expect(sm).toBeLessThan(md);
    expect(md).toBeLessThan(lg);
  });

  it("treats a bare node and an explicit md as the same mark", () => {
    // What keeps every existing call site byte-identical: the object form is additive, not a new default.
    const bare = holeWidth(render(<QrCode value={URL_VALUE} logo={<ZapIcon />} />).container);
    const explicit = holeWidth(render(<QrCode value={URL_VALUE} logo={{ node: <ZapIcon />, size: "md" }} />).container);
    expect(bare).toBe(explicit);
  });

  it("reads `{ node, size }` as the object form, not as the node itself", () => {
    /* The discriminator regression this locks down: it used to require BOTH `node` and `aspect`, so an
     * object carrying only `node` and `size` would have fallen through and been rendered as the mark. */
    const { container } = render(<QrCode value={URL_VALUE} logo={{ node: <ZapIcon />, size: "lg" }} />);
    expect(container.querySelector(":scope svg > g[transform] svg")).not.toBeNull();
  });

  it("warns when the mark outspends what the level can recover", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    /* 20 chars is version 3 at H; the TALLEST mark at the largest step measures 105% of its budget.
     * Well clear of the locator band (versions 1–2), so the budget warning speaks alone.
     *
     * It was `aspect: 2` here until `centredHole` stopped letting the aspect's surplus land as dead white
     * on one axis — the hole went 21×9 → 17×9 around the identical mark, which took that combination to
     * exactly 21/21 and off the cliff. The warning is a MARGIN warning, and its own copy says so ("may
     * still decode from a clean screen and fail off a printed label"): this case does decode from a clean
     * raster. The combination that genuinely dies is pinned in `tests/visual/qr-decode.spec.ts`, which is
     * where the decode evidence belongs. */
    render(<QrCode value={"x".repeat(20)} logo={{ node: <ZapIcon />, size: "lg", aspect: 0.5 }} />);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("more of the code than `ecc` can recover"));
  });

  it("says the worse thing once, not both things, when a code is simply too small", () => {
    // A version-1 code trips the locator check AND the budget. They are one mistake, so the locator
    // warning — the unrecoverable one — speaks and the budget warning stands down.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value="SV-01" logo={{ node: <ZapIcon />, size: "lg" }} />);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("will not scan"));
  });
});

describe("QrCode — per-eye colour", () => {
  it("paints everything with `color` when nothing else is named", () => {
    // One path, because the finders stay in the module loop — the byte-identical default.
    expect(fills(render(<QrCode value={URL_VALUE} color="#123456" />).container)).toEqual(["#123456"]);
  });

  it("splits the finders out the moment a tint disagrees with the data", () => {
    const { container } = render(<QrCode value={URL_VALUE} color="#111827" eyeColor="#06C755" />);
    // modules, ring, pupil — and the pupil inherits the ring, not the data colour.
    expect(fills(container)).toEqual(["#111827", "#06C755", "#06C755"]);
  });

  it("lets the pupil differ from its own ring", () => {
    const { container } = render(<QrCode value={URL_VALUE} color="#111827" eyeColor="#06C755" pupilColor="#111827" />);
    expect(fills(container)).toEqual(["#111827", "#06C755", "#111827"]);
  });

  it("does not split the path when the colours merely repeat", () => {
    /* The comparison is on RESOLVED values rather than on which props were passed, so naming the same
     * colour three times costs nothing — and a rejected value that fell back to the default does not
     * count as a tint either. */
    const { container } = render(<QrCode value={URL_VALUE} color="#111827" eyeColor="#111827" pupilColor="#111827" />);
    expect(fills(container)).toEqual(["#111827"]);
  });

  it("keeps the ring's evenodd rule and gives the pupil none", () => {
    // The ring is a donut whose gap shows the plate; the pupil is three rects that never overlap.
    const { container } = render(<QrCode value={URL_VALUE} eyeColor="#06C755" />);
    const paths = [...container.querySelectorAll(":scope svg path")];
    expect(paths[1]).toHaveAttribute("fill-rule", "evenodd");
    expect(paths[2]).not.toHaveAttribute("fill-rule");
  });

  it("names the offending prop when a tint is rejected", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={URL_VALUE} eyeColor={"rgb(0 0 0)" as `#${string}`} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`eyeColor` must be"));
  });

  it("holds a tinted finder to the print contrast floor", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={URL_VALUE} eyeColor="#cccccc" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("symbol contrast"));
  });

  it("has no axe violations with tinted finders", async () => {
    const { container } = render(<QrCode value={URL_VALUE} color="#111827" eyeColor="#06C755" pupilColor="#111827" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("QrCode — download", () => {
  it("renders no button by default", () => {
    render(<QrCode value={URL_VALUE} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders one button per format, in the order given", () => {
    render(<QrCode value={URL_VALUE} download={{ formats: ["svg", "png"] }} />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toStrictEqual(["Download SVG", "Download PNG"]);
  });

  it("defaults to PNG alone", () => {
    render(<QrCode value={URL_VALUE} download={{ fileName: "survey-01" }} />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toStrictEqual(["Download PNG"]);
  });

  it("warns on a pixelSize that is not a positive integer", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={URL_VALUE} download={{ pixelSize: 0 }} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`download.pixelSize` must be a positive integer"));
  });
});

describe("QrCode — an unencodable value", () => {
  it("renders the plate with no modules and says so, rather than throwing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<QrCode value="" download={{ formats: ["png", "svg"] }} />);

    // Scoped to `[role="img"]`: a bare `svg path` also matches the download button's own icon glyph.
    expect(container.querySelector(':scope [role="img"] path')).toBeNull();
    expect(container.querySelector(':scope svg rect[fill="#ffffff"]')).not.toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName("QR code unavailable");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("empty"));
  });

  it("disables every download button, because there is nothing to save", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={"x".repeat(1274)} download={{ formats: ["png", "svg"] }} />);

    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });
});

describe("QrCode — copy cascade", () => {
  it("falls back to the built-in English", () => {
    render(<QrCode value={URL_VALUE} download={{ formats: ["png"] }} />);
    expect(screen.getByRole("button")).toHaveTextContent("Download PNG");
  });

  it("takes the app-wide table from the provider", () => {
    render(
      <JenosizeUIProvider labels={{ qrCode: { downloadPng: "บันทึก PNG" } }}>
        <QrCode value={URL_VALUE} download={{ formats: ["png"] }} />
      </JenosizeUIProvider>
    );
    expect(screen.getByRole("button")).toHaveTextContent("บันทึก PNG");
  });

  it("lets the instance prop win over the provider — the more specific statement", () => {
    render(
      <JenosizeUIProvider labels={{ qrCode: { downloadPng: "บันทึก PNG" } }}>
        <QrCode value={URL_VALUE} download={{ formats: ["png"] }} labels={{ downloadPng: "เซฟรูป" }} />
      </JenosizeUIProvider>
    );
    expect(screen.getByRole("button")).toHaveTextContent("เซฟรูป");
  });

  it("accepts a plain string where the default takes a ctx", () => {
    // A language that does not need the interpolation should not have to write `() => "…"`.
    render(<QrCode value={URL_VALUE} labels={{ name: "คิวอาร์โค้ดแบบสำรวจ" }} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("คิวอาร์โค้ดแบบสำรวจ");
  });
});

describe("QrCode — geometry", () => {
  it("keeps the viewBox on the module grid and the box square", () => {
    const { container } = render(<QrCode value={URL_VALUE} />);
    const svg = container.querySelector("svg");

    // Version 6 at H is 41 modules, plus a four-module quiet zone on each side.
    expect(svg).toHaveAttribute("viewBox", "0 0 49 49");
    expect(svg?.getAttribute("class")?.split(/\s+/)).toContain("aspect-square");
    expect(svg).toHaveAttribute("shape-rendering", "crispEdges");
  });

  it("densifies rather than repainting as `ecc` rises", () => {
    const boxes = (["L", "M", "Q", "H"] as const).map((ecc) =>
      render(<QrCode value={"x".repeat(300)} ecc={ecc} />)
        .container.querySelector("svg")
        ?.getAttribute("viewBox")
    );
    // Measured: 61 → 69 → 81 → 89 code modules for the same 300-char payload, plus the 8-module zone.
    expect(boxes).toStrictEqual(["0 0 69 69", "0 0 77 77", "0 0 89 89", "0 0 97 97"]);
  });

  it("lands className on the wrapper, not on the svg", () => {
    const { container } = render(<QrCode value={URL_VALUE} className="max-w-56" />);
    expect((container.firstElementChild as HTMLElement).className.split(/\s+/)).toContain("max-w-56");
    expect(container.querySelector("svg")?.getAttribute("class")?.split(/\s+/)).not.toContain("max-w-56");
  });
});
