import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const CAROUSEL_LABELS = {
  /** The region's `aria-roledescription`. A screen reader reads it after the name, so a site that
   *  ships a Thai UI says "แกลเลอรี" rather than the English word. */
  roleDescription: "carousel",
  /** Each slide's `aria-roledescription`. */
  slideRoleDescription: "slide",
  previous: "Previous slide",
  next: "Next slide",
  /**
   * The live region's text, and each slide's fallback accessible name.
   *
   * `index` is 1-based and `total` is the slide count — both already decided by the component, which
   * is what a ctx carries: formatted display values, never an engine index. A language that puts the
   * total first overrides the whole function rather than fighting the word order.
   */
  slideOf: (ctx: { index: number; total: number }) => `${ctx.index} of ${ctx.total}`,
  /** Each indicator button, and each thumbnail. Deliberately not just "Slide 3" — the position is the
   *  whole information a dot carries, and "3" alone does not say how far there is to go. */
  goToSlide: (ctx: { index: number; total: number }) => `Go to slide ${ctx.index} of ${ctx.total}`,
  /**
   * Each indicator button once one press moves SEVERAL slides — `slides.perView > 1` or `step > 1`.
   *
   * A second key rather than a re-numbered `goToSlide`, because the component now has two countable
   * things and they do not agree: the pips count PAGES (four items three-per-view is two pages, and
   * `containScroll: "trimSnaps"` is what drops the third), while the thumbnail strip stays one thumb
   * per SLIDE — a picture of slide 3 is not a picture of page 2. `goToSlide` keeps the strip and every
   * ungrouped carousel's pips, so the default English of a one-slide-per-view carousel is unchanged.
   */
  goToPage: (ctx: { index: number; total: number }) => `Go to page ${ctx.index} of ${ctx.total}`,
  /** The indicator strip's group name. */
  slides: "Slides",
  /** The thumbnail strip's group name. */
  thumbnails: "Slide thumbnails",
  /** The autoplay toggle, whose LABEL is the state (there is no `aria-pressed` — a toggle that
   *  changes both announces twice). */
  pause: "Pause",
  play: "Play",
  /** Announced when the toggle is used. */
  paused: "Autoplay paused",
  playing: "Autoplay resumed",
} satisfies LabelTable;

export type CarouselLabels = LabelOverrides<typeof CAROUSEL_LABELS>;
