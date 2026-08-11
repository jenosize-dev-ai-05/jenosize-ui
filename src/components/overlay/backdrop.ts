/**
 * The scrim behind a modal overlay — ONE table, shared by Dialog, AlertDialog and Drawer.
 *
 * The two members are **alternatives, not a switch layered on a shared wash** — each states its own
 * complete paint, and they differ on BOTH axes:
 *
 * | member    | paints                                  | reads as                                        |
 * | --------- | --------------------------------------- | ----------------------------------------------- |
 * | `scrim`   | `bg-overlay` — gray-950 @ 50%           | dimmed; the page is plainly out of play         |
 * | `blur`    | `bg-overlay-soft` (@ 20%) ＋ a 6px blur  | frosted; the page is present but unreadable     |
 *
 * **A union, not a `blur?: boolean`** (AGENTS §4): the two answer the same question and only one can
 * win, so the off state gets a real name instead of being an unspellable `{false}`, and a third
 * treatment could join without a breaking change.
 *
 * **`scrim` is the default** — it is what shipped, so upgrading changes nothing. `blur` is offered as
 * an opt-in rather than imposed on every existing dialog in every consuming app.
 *
 * ## Why 20% ＋ 6px, where the design system says ~70% ＋ 16px
 *
 * Both numbers are ours, and both were settled by rendering them on a real page rather than by reading
 * the reference. That is not a liberty taken lightly — it is forced, because the Figma Modal frame has
 * **nothing behind it**: an empty white artboard cannot show what a blur does, so its radius was never
 * validated against content at all. Its wash we could at least measure: the render samples
 * `rgb(84,84,84)` over white and `bg-overlay` is `#0a0a0a`, so `255 − 245α = 84` ⇒ α ≈ 0.70.
 *
 * Seven combinations were rendered over this library's own playground page and compared:
 *
 * | wash ＋ radius | verdict                                                                        |
 * | ------------- | ------------------------------------------------------------------------------ |
 * | 50% ＋ 16px    | mush — bright enough to still resolve as shapes, so the backdrop out-shouts the dialog it frames |
 * | 50% ＋ 6px     | calm but heavy; reads as the old curtain with a softening                       |
 * | 0% ＋ 2px      | barely present — no dimming, not enough blur to say the page is inert          |
 * | 0% ＋ 4px      | clean glass, text still legible as text                                        |
 * | 0% ＋ 6px      | clean glass, content fully illegible — but see the boundary cost below         |
 * | 20% ＋ 6px     | **chosen** — layout crisp, content illegible, dialog is the brightest thing    |
 * | 20% ＋ 7–8px   | 8px merges the sidebar rows into one column; 7px is indistinguishable from 6px |
 *
 * **The 20% is there to buy back a boundary, and that is a measured thing, not a taste.** With no wash
 * at all, light-theme dialog-vs-backdrop contrast falls from **3.74:1** (`#FFF` on `rgb(132)`) to
 * **1.00:1** — white on white wherever the page behind the panel is empty, leaving its edge to the 1px
 * `ring-secondary_alt` hairline and a `shadow-xl` alone. 20% restores a visible step while staying far
 * from the curtain. (In **dark** the wash buys nothing either way: the popup's `bg-primary` is
 * neutral-950 and any neutral-950 wash over a neutral-950 page composites back to neutral-950, so dark
 * has always separated by hairline alone — the same reason a black shadow cannot render there, see
 * `src/lib/surface.ts`.)
 *
 * **More blur is not the lever; the wash is.** Past 6px the radius stops hiding content — which is
 * already fully hidden — and starts dissolving LAYOUT, which is the one thing a backdrop should leave
 * legible so the reader knows where they are.
 *
 * One caveat before adding a third member: `backdrop-filter` is defeated by any ancestor that creates
 * a backdrop root (a `filter`, `opacity`, `transform` or `will-change` on the way up). It works here
 * because the Backdrop is a direct child of the portal and carries its own opacity transition rather
 * than inheriting one.
 */
export type OverlayBackdrop = "scrim" | "blur";

export const OVERLAY_BACKDROPS: readonly OverlayBackdrop[] = ["scrim", "blur"];

/**
 * Each member's COMPLETE paint — not a shared base plus a per-member addition.
 *
 * It was the other shape first (`BACKDROP_BASE = "bg-overlay"` ＋ an extra), on the idea that a member
 * could only ever ADD to one wash. The members do not share a wash: they use different ones. A "base"
 * that a member has to override is not a base, and both classes would then sit in the string with only
 * source order deciding which won. One row per member, each complete, nothing to override.
 */
export const BACKDROP_TREATMENT: Record<OverlayBackdrop, string> = {
  scrim: "bg-overlay",
  blur: "bg-overlay-soft backdrop-blur-overlay",
};
