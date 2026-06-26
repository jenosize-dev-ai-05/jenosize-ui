# jenosizeui

A **personal, opinionated** React component library — original code that mimics the visual *feel*
of Untitled UI. Every interactive component ships **fixed styling that is ours**, built on a
best-in-slot **headless primitive** ([Base UI](https://base-ui.com) — `@base-ui/react`); behavior +
accessibility come from the primitive, the look comes from us.

It is **opinionated, not flexible**: few fixed variants, strong defaults, no arbitrary color/style
props. `className` is for layout/spacing only. Distributed as a **git dependency** pinned by tag —
never published to npm.

- **Specs:** [`docs/`](./docs/) — the per-component contracts, theme tokens, and typography.
- **Implementation plan:** [`docs/IMPLEMENTATION-PLAN.md`](./docs/IMPLEMENTATION-PLAN.md).
- **Install guide:** [`docs/install.md`](./docs/install.md).

## Components (16)

`Button` · `Input` · `Textarea` · `Select` · `Combobox` · `Checkbox` · `RadioGroup` · `Switch` ·
`Dialog` · `DropdownMenu` · `Tooltip` · `Tabs` · `Command` · `Badge` · `Avatar` · `Toast`

## Quick start

```bash
# install (tag-pinned git dependency) + peers
pnpm add jenosizeui@"git+ssh://git@gitlab.example.com/group/jenosizeui.git#v0.1.0"
pnpm add react react-dom @base-ui/react
pnpm add -D tailwindcss @tailwindcss/postcss      # or @tailwindcss/vite
# optional peers: cmdk (Command), sonner (Sonner-backed Toast)
```

```css
/* app/global.css — Tailwind v4 (CSS-first, no tailwind.config.js) */
@import "tailwindcss";
@import "jenosizeui/theme.css";                    /* @theme tokens + .dark remap   */
@source "../node_modules/jenosizeui/dist";         /* let Tailwind scan the lib      */
/* …or skip @source and use the precompiled bundle: @import "jenosizeui/styles.css"; */
```

```tsx
import { Button } from "jenosizeui";

export default function Page() {
  return (
    <main className="min-h-dvh bg-bg text-fg p-8">
      <Button variant="primary">Get started</Button>
    </main>
  );
}
```

Toggle dark mode by putting `class="dark"` on `<html>`.

## Develop

```bash
pnpm install
pnpm dev          # Vite playground at http://localhost:5173
pnpm typecheck    # tsc --noEmit
pnpm build        # ESM .js + .d.ts + theme.css + styles.css → dist/
```

## License

Private / unlicensed — personal use only.
