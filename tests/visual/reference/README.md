# Untitled UI fidelity — reference goldens

These PNGs are the **definition of "Untitled UI 1:1"** for the LM-judge eval
(`scripts/visual-judge.ts`). They are cropped screenshots of **MIT free-tier**
[Untitled UI React](https://www.untitledui.com/react/components) components.

## Rules

- **Free tier only.** Capture only the MIT components (button, input, checkbox,
  radio, select, toggle, textarea, badge, avatar, tooltip, …). **Never** capture
  or commit the PRO page examples (dashboards, settings, marketing) — they are not
  MIT-licensed.
- One PNG per component **state**, named `tests/visual/reference/<component>/<state>.png`
  (e.g. `button/primary-md.png`, `input/error.png`, `checkbox/checked.png`).
- Capture at 100% zoom, light theme, on a white background, cropped tightly to the
  component. Add a dark-theme variant as `<state>-dark.png` when relevant.

## Provenance

Record where each crop came from so it can be refreshed:

| File                        | Source page                                     | Captured   |
| --------------------------- | ----------------------------------------------- | ---------- |
| _(add rows as you capture)_ | https://www.untitledui.com/react/components/... | YYYY-MM-DD |

## How the eval uses these

`scripts/capture-candidates.ts` renders OUR component (the matching playground
example) and writes `tests/visual/candidates/<component>/<state>.png`.
`scripts/visual-judge.ts` then asks Claude (vision) to score each candidate
against its reference on a 6-axis rubric (spacing, color, radius, shadow,
typography, states), gating at overall ≥ 0.9. Run it on demand:

```
ANTHROPIC_API_KEY=… pnpm eval:visual
```

This is **not** in PR CI (it costs tokens + needs the key + reference images);
it runs via the `visual-eval` GitHub workflow (manual / nightly).
