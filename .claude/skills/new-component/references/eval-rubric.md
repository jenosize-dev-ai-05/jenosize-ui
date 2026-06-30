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

## Playground completeness (also gated)

1:1 is not enough — the `ready` playground page must EXHAUSTIVELY cover the component,
grouped into clearly-titled categories (the `AvatarPage.tsx` bar). Check, and fail the page if any is missing:

- [ ] A live **Playground** with a control for **every** prop/axis + working code-gen.
- [ ] One `ExampleBlock` per **variant** axis showing **all** values; same for **size**.
- [ ] **Every applicable state** shown: default · hover · focus-visible · disabled · loading ·
      error/invalid · read-only · open / selected / checked / indeterminate.
- [ ] **Every slot / feature / public prop** demonstrated at least once (icons, prefix/suffix,
      dot/badge/indicator, fallbacks, `fullWidth`, …).
- [ ] **Edge cases:** empty · very long text (overflow/truncation) · fallback / no-value.
- [ ] Looks correct in **light AND dark**.

A page that shows only a couple of variants is INCOMPLETE even if those pixels are 1:1.
