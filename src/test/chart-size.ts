/**
 * The jsdom sizing stub for the chart suite — **and the reason it is scoped, not global.**
 *
 * Recharts' `ResponsiveContainer` renders **nothing** at 0×0, which is exactly what jsdom reports
 * for every element. Without this, every assertion in the chart suite would pass vacuously against
 * an empty DOM: no paths, no rects, no text, and a green run.
 *
 * `ResponsiveContainer` reads `containerRef.current.getBoundingClientRect()` synchronously in its
 * mount effect (and only then falls back to the `ResizeObserver`), so overriding that one method is
 * enough — the no-op `ResizeObserver` in `setup.ts` never has to fire.
 *
 * **Scoped on purpose.** A global `getBoundingClientRect` override perturbs the Calendar and Table
 * suites, which measure real boxes and would start seeing an 800×400 one everywhere. Call this in
 * the chart tests' `beforeAll` and restore in `afterAll`.
 */
/* eslint-disable unicorn/no-this-outside-of-class --
 * This file's whole job is replacing a PROTOTYPE method. The element the patched method was called
 * on is reachable only as the receiver, so `this` is not a style choice here. The rule targets stray
 * `this` in module scope, which none of these are. */

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 400;

/**
 * Patch `getBoundingClientRect` to report a real box **for the responsive container only**. Returns
 * the restore function.
 *
 * The scoping is load-bearing, and a blanket override is actively wrong. Recharts' `<Legend>`
 * measures its OWN wrapper to decide how much of the chart to reserve for itself; a stub that hands
 * every element the same 800×400 tells the legend it is the full size of the chart, so it reserves
 * everything and the plot collapses to zero. The symptom is not an error — it is a chart that still
 * renders its marks and its Y axis while silently dropping the X axis and the grid, which is exactly
 * the kind of half-empty DOM these tests exist to catch. Everything but the container keeps jsdom's
 * honest 0×0, so the legend reserves nothing and the plot gets the whole box.
 */
export function stubChartSize(width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT): () => void {
  const original = Element.prototype.getBoundingClientRect;

  Element.prototype.getBoundingClientRect = function getBoundingClientRect(this: Element): DOMRect {
    if (!this.classList?.contains("recharts-responsive-container")) {
      return original.call(this);
    }
    return {
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect;
  };

  /*
   * Recharts measures text through a 2D canvas context. jsdom ships none, so every chart render
   * prints "Not implemented: HTMLCanvasElement's getContext()" to stderr — 19 lines in a full run,
   * for a call whose null result recharts already handles by falling back to DOM measurement.
   * Returning null explicitly is the same answer without the noise.
   */
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = () => null;

  return () => {
    Element.prototype.getBoundingClientRect = original;
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  };
}
