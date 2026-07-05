# Untitled UI fidelity — reference goldens

These PNGs are the **definition of "Untitled UI 1:1"** for the LM-judge eval
(`scripts/visual-judge.ts`). They are cropped screenshots of **MIT free-tier**
[Untitled UI React](https://www.untitledui.com/react/components) components.

## Rules

- **Free tier only.** Capture only the MIT components (button, input, checkbox,
  radio, select, toggle, textarea, badge, avatar, tooltip, …). **Never** capture
  or commit the PRO page examples (dashboards, settings, marketing) — they are not
  MIT-licensed.
- One PNG per component **state × theme**, named
  `tests/visual/reference/<component>/<state>.<theme>.png` where `<theme>` is `light` or `dark`
  (e.g. `button/primary-md.light.png`, `input/error.dark.png`, `switch/on.light.png`).
  The `<state>` must match a **theme-agnostic** `data-fidelity="<state>"` marker in the
  playground page (e.g. `on`, `disabled`) — do **not** bake the theme into the marker.
- Capture at 100% zoom, cropped tightly to the component: the `.light` crop on the light
  background, the `.dark` crop on the dark background. The capture script pins our render's
  theme from the filename via the playground's `?theme=` URL, so light and dark are compared
  independently.

## Provenance

Record where each crop came from so it can be refreshed:

| File                        | Source page                                     | Captured   |
| --------------------------- | ----------------------------------------------- | ---------- |
| _(add rows as you capture)_ | https://www.untitledui.com/react/components/... | YYYY-MM-DD |

## How the eval uses these

`scripts/capture-candidates.ts` renders OUR component (the matching playground
example, theme pinned via `?theme=<theme>`) and writes
`tests/visual/candidates/<component>/<state>.<theme>.png`.
`scripts/visual-judge.ts` then asks Claude (vision) to score each candidate
against its reference on a 6-axis rubric (spacing, color, radius, shadow,
typography, states), gating at overall ≥ 0.9. Run it on demand:

```
ANTHROPIC_API_KEY=… pnpm eval:visual
```

This is **not** in PR CI (it costs tokens + needs the key + reference images);
it runs via the `visual-eval` GitHub workflow (manual / nightly).
