# Untitled UI 1:1 fidelity rubric

The non-deterministic gate. Apply it by eye against the Untitled UI reference (and,
when wired, via `scripts/visual-judge.ts`). Score each axis 0–1; the component
passes at **overall ≥ 0.9** with **every axis ≥ 0.85**, in **light AND dark**.

| Axis           | Pass when …                                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **spacing**    | height, horizontal/vertical padding, and internal gaps match the reference (use the `sm`/`md`/`lg` h-9/h-10/h-11 convention)                         |
| **color**      | fill, text, border, and ring map to the correct semantic roles; light + dark both correct (no raw ramp stops)                                        |
| **radius**     | corner radius matches (`--radius-md` = 8px default control radius)                                                                                   |
| **shadow**     | elevation matches the `--shadow-*` ramp (cool-gray, low opacity)                                                                                     |
| **typography** | font size, weight, and letter-spacing match (`@theme` type scale)                                                                                    |
| **states**     | hover, focus-visible (2px `ring-ring`), active, disabled, and any open/selected/checked states all match — driven by Base UI `data-[...]` attributes |

Common misses to check:

- focus-visible ring missing or wrong color (should be `ring-2 ring-ring`, error → `ring-ring-error`).
- disabled uses the faded `disabled:opacity-50` treatment (variant color retained, `cursor-not-allowed`) — NOT a gray `bg-bg-muted`/`text-fg-disabled` swap. This matches Untitled UI.
- dark mode wrong because a raw ramp stop bypassed the semantic layer.
- icon size not tied to control size (`[&_svg]:size-4/5`).
- radius/height off by a step between sizes.

To gate automatically: capture an MIT free-tier reference crop into
`tests/visual/reference/<name>/<state>.png`, mark the candidate in the playground
page with `data-fidelity="<state>"`, then run `pnpm eval:visual`.

## Story-first page (also gated)

1:1 is not enough — the `ready` page must be **story-first** (exemplar: `AvatarPage.tsx`): it sells the
component in real contexts and under real conditions, then keeps the exhaustive matrix as an appendix.
The locked section order:

**1 · Kitchen-sink playground** — one all-in-one live Playground (a control for **every** prop/axis +
working code-gen).

**2 · Stories** (the headline):

- [ ] **Real-context compositions** — the component doing its actual job in a believable UI fragment
      (account menu, settings row, a real form …), not a swatch grid. Keep them **few and self-explanatory**,
      and each must show its **source** (inline JSX or a `code` prop) — never an opaque custom component
      (`<CommentThread/>`) the reader can't inspect. At least one with a focused mini-playground.
- [ ] **Behavioral rubric** — **each applicable dimension is its OWN interactive playground**, not a
      static preview+code row. A playground = a control that switches scenario/option + one live preview +
      a note on what the current selection means, so the reader learns each state by driving it (a row of N
      unlabeled avatars is exactly the failure to avoid). Expose **every relevant option and real scenario**,
      including async / **server-side fetch** (loaded-N-of-M, a simulated refetch/loading window) and any
      enable/disable of a behaviour — not a token selector. Per component, cover the ones that apply (mark
      N/A explicitly):
  - [ ] **Empty / fallback** — no data / no value (avatar with no image, empty list, no selection).
  - [ ] **Media resilience** — a broken image → graceful fallback (no broken-glyph); a non-square /
        over- or under-sized source → `object-cover`, **shown next to the raw source** so the crop's
        cause→effect is visible (use deterministic inline data-URIs, never a random network image — it
        would break the visual baselines).
  - [ ] **Loading / async** — the load/pending window (fallback-holds-the-box, skeleton, spinner).
  - [ ] **Overflow / quantity** — long text truncation/wrap; 1 vs many (`+N`, scroll).
  - [ ] **Error / invalid in context** — the Field error contract inside a real form, not a swatch.
  - [ ] **Interaction in a real scene** — hover/focus-visible/open/selected/checked shown in context.

**3 · The family** — a focused playground per sibling component, if any, **as configurable as the main
playground** (every prop of the sibling exposed as a control — not a reduced set).

**4 · Reference** (appendix) — the exhaustive matrix, so coverage is never lost:

- [ ] One `ExampleBlock` per **variant** axis showing **all** values; same for **size**.
- [ ] **Every applicable state** and **every slot / public prop** demonstrated at least once.

- [ ] The whole page looks correct in **light AND dark**.

A page that is only a variant grid — however 1:1 — is INCOMPLETE: it documents the API but never shows
what the component is FOR or how it behaves when reality gets messy.
