# Untitled UI 1:1 — the porting workflow

**Goal:** the component looks _identical_ to Untitled UI React, but is our original
code on a Base UI primitive. Visual fidelity only; behavior/a11y stay Base UI.

## Workflow

1. **Find the reference.** Read the component's MIT source from the **local checkout** at
   `.refs/untitledui-react/components/base/<folder>/` (UUI folder names, often plural — `buttons`,
   `badges`, `radio-buttons`); classic ramp values in `.refs/untitledui-react/.storybook/colors.css`,
   tokens in `.refs/untitledui-react/styles/theme.css`. If `.refs/` is missing, run `pnpm ref:uui`.
   The live docs (https://www.untitledui.com/react/components) are a visual cross-check only.
   **Do not** use PRO page examples / `components/application/` (dashboards/settings/marketing) — not MIT.
2. **Read their classes.** Note the exact height, padding, gap, radius, shadow,
   font size/weight/tracking, and the color for every state (default / hover /
   focus-visible / active / disabled / selected / open). They use raw Tailwind +
   React Aria; we only borrow the _visual values_.
3. **Map raw → semantic.** Translate each raw class to OUR `@theme` role (table
   below). Never paste a raw ramp stop into a component. If a value has no role,
   add one to `src/styles/theme.css` (with a `.dark` pairing unless it's a constant
   like a scrim), then use it.
4. **Apply on Base UI.** Put the mapped classes on our structure via the
   `BASE`/`VARIANT`/`SIZE` maps + `cn()`. Drive stateful styling with Base UI's
   `data-[...]` attributes (e.g. `data-[checked]:`, `data-[disabled]:`), not extra props.
5. **Check both themes.** Toggle dark in the playground; the semantic roles should
   carry dark mode for free. Then run the rubric in `eval-rubric.md`.

## Raw class → semantic role cheat-sheet

Untitled UI's palette IS our primitive ramp, so their raw classes have a 1:1 role:

| Untitled UI raw                      | Our semantic role                                           | Notes                            |
| ------------------------------------ | ----------------------------------------------------------- | -------------------------------- |
| `bg-white` / page bg                 | `bg-bg`                                                     | base surface                     |
| `bg-gray-50`                         | `bg-bg-subtle`                                              | subtle surface                   |
| `bg-gray-100` (+`-200` hover)        | `bg-bg-muted` (`-hover`)                                    | muted fill                       |
| `bg-brand-600` (+`-700` hover)       | `bg-bg-brand` (`-hover`)                                    | primary fill                     |
| `bg-brand-50`                        | `bg-bg-brand-soft`                                          | soft brand tint                  |
| solid `gray/success/warning-600`     | `bg-bg-neutral-solid` / `-success-solid` / `-warning-solid` | badge solids                     |
| `bg-error-600` (+`-700`)             | `bg-bg-error` (`-hover`)                                    | destructive fill                 |
| scrim `bg-gray-950/50`               | `bg-bg-overlay`                                             | modal backdrop                   |
| `text-gray-900`                      | `text-fg`                                                   | primary text                     |
| `text-gray-600`                      | `text-fg-muted`                                             | secondary text                   |
| `text-gray-500`                      | `text-fg-subtle`                                            | placeholder/tertiary             |
| `text-gray-400` (disabled)           | `text-fg-disabled`                                          |                                  |
| `text-brand-700`                     | `text-fg-brand`                                             | brand text/link                  |
| white-on-fill                        | `text-fg-on-brand`                                          |                                  |
| `text-success/warning/error-600/700` | `text-fg-success` / `-warning` / `-error`                   | feedback text                    |
| `border-gray-200`                    | `border-border`                                             | default border                   |
| `border-gray-300`                    | `border-border-strong`                                      | input/strong border              |
| `border-brand-500`                   | `border-border-brand`                                       | focus border                     |
| `border-error-300`                   | `border-border-error`                                       | invalid border                   |
| focus ring `brand-500`               | `ring-ring`                                                 | `focus-visible:ring-2 ring-ring` |
| focus ring `error-500`               | `ring-ring-error`                                           | invalid focus                    |
| `bg-success/warning/error-50`        | `bg-bg-success-soft` / `-warning-soft` / `-error-soft`      | soft feedback                    |
| radius `rounded-md/lg`               | keep (`--radius-md` = 8px is the default control radius)    |                                  |
| `shadow-xs … xl`                     | keep (our shadows are the Untitled UI cool-gray ramp)       |                                  |

Sizing convention (controls): `sm` h-9 · **`md` h-10** · `lg` h-11. Type scale, weights,
radii, and shadows are all `@theme` tokens already tuned to Untitled UI — reuse them.
