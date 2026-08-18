import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { saveBlob, serializeSvg } from "./download";

/* The raster is deliberately untested here. jsdom has no 2D canvas context (`src/test/chart-size.ts`
 * stubs `getContext = () => null` for the chart suite) and no `img.decode`, so a test that mocks its way
 * to a green PNG assertion proves the mock works. `tests/visual/qr-download.spec.ts` reads the actual
 * bytes of the actual file instead. */

function makeSvg(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 49 49");
  svg.setAttribute("class", "aspect-square w-full");

  const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("width", "49");
  rect.setAttribute("fill", "#ffffff");
  rect.setAttribute("class", "some-utility");
  svg.append(rect);

  document.body.append(svg);
  return svg;
}

describe("serializeSvg", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("gives the clone an explicit size, because the live element has none", () => {
    // The live svg is `w-full aspect-square` — no width/height attributes at all. A data-URI SVG with
    // no intrinsic size draws at 300×150 or 0×0 depending on the engine, which is a blank PNG.
    const markup = serializeSvg(makeSvg(), 512);

    expect(markup).toContain('width="512"');
    expect(markup).toContain('height="512"');
    expect(markup).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it("strips every class, the ROOT's included", () => {
    // `querySelectorAll` searches descendants only, so a sweep that forgets the root leaves exactly the
    // most misleading attribute in the file: the outermost `aspect-square w-full`.
    expect(serializeSvg(makeSvg(), 512)).not.toContain("class=");
  });

  it("declares the namespace exactly once", () => {
    // A serializer emits the declaration itself for a namespaced node, so adding one by hand yields a
    // DUPLICATE attribute — invalid XML that a strict `.svg` viewer rejects outright.
    const markup = serializeSvg(makeSvg(), 512);
    expect(markup.match(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g)).toHaveLength(1);
  });

  it("keeps the viewBox and the paint, which are attributes rather than classes", () => {
    const markup = serializeSvg(makeSvg(), 512);

    expect(markup).toContain('viewBox="0 0 49 49"');
    expect(markup).toContain('fill="#ffffff"');
  });

  it("omits width/height entirely when no pixelSize is given", () => {
    const markup = serializeSvg(makeSvg());

    expect(markup).not.toContain('width="5');
    expect(markup).not.toContain("height=");
  });

  it("does not mutate the live element", () => {
    const svg = makeSvg();
    serializeSvg(svg, 512);

    expect(svg.hasAttribute("width")).toBe(false);
    expect(svg.getAttribute("class")).toBe("aspect-square w-full");
  });
});

describe("saveBlob", () => {
  let revoke: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    revoke = vi.fn();
    // jsdom ships neither of these.
    vi.stubGlobal("URL", Object.assign(Object.create(URL), URL, { createObjectURL: () => "blob:x", revokeObjectURL: revoke }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("revokes the object URL a tick after the click, not during it", () => {
    vi.useFakeTimers();

    saveBlob(new Blob(["x"]), "a.png");

    // Revoking synchronously after `click()` cancels the download outright in some browsers — the click
    // starts a fetch of the object URL and the revoke wins the race.
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:x");
  });

  it("names the file, marks the anchor noopener, and leaves nothing in the DOM", () => {
    const clicks: { download: string; rel: string; href: string }[] = [];
    // Read off the DOM rather than off `this`, which also proves the second half of the contract: the
    // anchor is ATTACHED while the click happens. A detached anchor's click does not download at all.
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {
      const anchor = document.querySelector("a");
      if (anchor !== null) clicks.push({ download: anchor.download, rel: anchor.rel, href: anchor.href });
    });

    saveBlob(new Blob(["x"]), "survey-01.png");

    expect(clicks).toStrictEqual([{ download: "survey-01.png", rel: "noopener", href: "blob:x" }]);
    expect(document.querySelector("a")).toBeNull();
    click.mockRestore();
  });
});
