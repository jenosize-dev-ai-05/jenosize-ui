# jenosize-ui

[![npm version](https://img.shields.io/npm/v/jenosize-ui.svg)](https://www.npmjs.com/package/jenosize-ui)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/LICENSE)
![types: included](https://img.shields.io/badge/types-included-blue.svg)
[![React 19](https://img.shields.io/badge/React-19-149eca.svg)](https://react.dev)

React 19 component library: 58 components and a ~2,600-icon catalogue on
[Base UI](https://base-ui.com) primitives, styled with Tailwind CSS v4 semantic tokens.
TypeScript, ESM-only, one import subpath per component.

**[Live demo](https://jenosize-dev-ai-05.github.io/jenosize-ui/) ·
[Docs](https://github.com/jenosize-dev-ai-05/jenosize-ui/tree/main/docs) ·
[MCP server for AI agents](#for-ai-coding-agents) ·
[Source](https://github.com/jenosize-dev-ai-05/jenosize-ui) ·
[Changelog](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/CHANGELOG.md)**

## Install

```bash
npm i jenosize-ui react react-dom @base-ui/react
npm i -D tailwindcss @tailwindcss/postcss     # or @tailwindcss/vite
```

Nothing else. The engines behind the bigger components (`react-hook-form`,
`@tanstack/react-table`, `date-fns`, `react-day-picker`, `lucide-react`, `embla-carousel`,
`maplibre-gl`, ProseMirror) are real dependencies and install with the library — there is no
optional peer to remember.

## Setup

Tailwind v4 is CSS-first. There is no `tailwind.config.js`.

```css
/* app/global.css */
@import "tailwindcss";
@import "jenosize-ui/theme.css"; /* @theme tokens + the .dark remap */
@source "../node_modules/jenosize-ui/dist"; /* let Tailwind scan the library */

/* …or skip @source and take the precompiled bundle instead: */
/* @import "jenosize-ui/styles.css"; */
```

```tsx
import { Button } from "jenosize-ui";

export default function Page() {
  return (
    <main className="min-h-dvh bg-primary p-8 text-primary">
      <Button variant="primary">Get started</Button>
    </main>
  );
}
```

Dark mode is a global `class="dark"` on `<html>`. For SSR without a flash, render `<ThemeScript />`
from `jenosize-ui/theme-script` in `<head>`; for a runtime toggle, use `ThemeProvider` / `useTheme`
from `jenosize-ui/theme`.

Framework-by-framework setup (Next.js App Router, Vite, fonts, SSR):
[`docs/install.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/install.md).

## Requirements

| Requirement      | Value                         |
| ---------------- | ----------------------------- |
| Node             | ≥ 22                          |
| React            | ≥ 19 (peer, with `react-dom`) |
| `@base-ui/react` | ≥ 1 (peer)                    |
| Tailwind CSS     | ≥ 4 (peer, dev-side)          |
| Module format    | **ESM only**                  |

**ESM-only, `exports`-only.** There is no `main`, no `types` field, and no `require` condition — the
package resolves through `exports` alone. A CJS `require()`, or any tool that ignores `exports`,
resolves nothing.

## Imports

71 subpaths beside the barrel. Every component has its own, so a one-component import does not pull
the charts, the rich-text editor, or the map engine into your bundle.

```ts
import { Button, Input, Table } from "jenosize-ui"; // the barrel
import { Button } from "jenosize-ui/button"; // one component
import { useForm } from "jenosize-ui/form"; // the form layer
import { JenosizeUIProvider } from "jenosize-ui/provider"; // app-level config
import { ThemeProvider, useTheme } from "jenosize-ui/theme";
import { ThemeScript } from "jenosize-ui/theme-script"; // server-safe, no "use client"
import { SearchIcon, PlusIcon } from "jenosize-ui/icons";
import { PaymentVisaIcon } from "jenosize-ui/icons/payment"; // + /app /integration /flag
```

## API conventions

The same rules hold across every component, so one component teaches the rest.

- **Variants are closed string unions** (`variant`, `size`, `color`, `tone`) with a default in the
  type. There are no color, style, or token props — a value that is not in the union is a type error.
- **`className` is layout and spacing**, merged with `tailwind-merge`. It does not restyle internals;
  to change the look, change the theme tokens.
- **Polymorphism is Base UI's `render` prop** (`<Button render={<a href="/x" />}>`). There is no `as`
  prop.
- **List components are data-first and flat**: pass `options` (Select, Combobox, RadioGroup,
  CheckboxGroup, TagGroup), `items` (Tabs, DropdownMenu), or `columns` + `rows` into `useTable()`
  and hand the result to `<Table>`. No compound parts (`Select.Root`, `Select.Item`) are exported.
- **Validity is one contract**: `invalid?: boolean` plus `error?: string` on every field control; a
  non-empty `error` implies `invalid` and replaces the `hint`.
- **Copy, links, and locale are app-level**: wrap once in `<JenosizeUIProvider>` from
  `jenosize-ui/provider` to override built-in English strings (`labels`), hand the library your
  router's `Link` (`link`), or set `locale` / `timeZone`. Per-instance props win over it.

Full reference:
[`docs/api-policy.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/api-policy.md)
· [`docs/theme.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/theme.md).

## For AI coding agents

Three ways in, cheapest first. None of them needs a clone.

### 1. MCP server — one command

The library answers questions about itself over MCP. The server ships **inside the package**, so
there is nothing to clone and nothing extra to install:

```bash
claude mcp add jenosize-ui -- npx -p jenosize-ui jenosize-ui-mcp
```

Any MCP client works — the equivalent config entry is:

```json
{ "mcpServers": { "jenosize-ui": { "command": "npx", "args": ["-p", "jenosize-ui", "jenosize-ui-mcp"] } } }
```

| Tool                   | Input              | Returns                                                              |
| ---------------------- | ------------------ | -------------------------------------------------------------------- |
| `list_components`      | —                  | Every component: slug, import path, status, summary. **Call first.** |
| `get_component`        | `{ slug }`         | Full entry: props, usage, variants, states, a11y, do / don't         |
| `get_props`            | `{ slug }`         | Just the prop schema — `{ prop, type, default, description }`        |
| `get_usage`            | `{ slug }`         | The copy-paste `tsx` example + its import                            |
| `search_components`    | `{ query }`        | Slug / title / summary match                                         |
| `screenshot_component` | `{ slug, theme? }` | A link to the component rendered live, theme pinned                  |

It reads a catalog snapshot shipped in the package, so the answers describe **the version you
actually installed** — not whatever is on `main`. Zero dependencies of its own.

### 2. Read the contracts directly

Already installed? The catalog is a plain file in `node_modules` — no server, no network:

```
node_modules/jenosize-ui/dist/catalog.json
```

Or fetch it, along with the rest:

| URL                                                                                    | What it is                                                                   |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`/llms.txt`](https://jenosize-dev-ai-05.github.io/jenosize-ui/llms.txt)               | The index — start here                                                       |
| [`/catalog.json`](https://jenosize-dev-ai-05.github.io/jenosize-ui/catalog.json)       | Every component as JSON: import path, summary, prop tables, usage code, a11y |
| [`/api-snapshot.md`](https://jenosize-dev-ai-05.github.io/jenosize-ui/api-snapshot.md) | The whole public API — every export with its full signature                  |
| [`/components/<slug>`](https://jenosize-dev-ai-05.github.io/jenosize-ui/)              | The component rendered live; add `?theme=dark`                               |

Both generated files are gated against the code they describe, so they cannot fall behind a release.

### 3. A prompt you can paste

> Use the `jenosize-ui` component library. Its full API is at
> `https://jenosize-dev-ai-05.github.io/jenosize-ui/catalog.json` — fetch it before writing any UI.
> Rules: import from `jenosize-ui` or the per-component subpath, pass data through the documented
> props (`options` / `items` / `columns` + `rows`), never invent a prop, never pass colors or
> styling — `className` is layout and spacing only.

Context7 indexes this repo from `context7.json`, so an agent with the Context7 MCP server can ask
for `jenosize-ui` by name and get the specs under `docs/` plus the house rules. The three routes
above need no MCP server at all.

## Components (58)

`AreaChart` · `Avatar` · `Badge` · `BarChart` · `Breadcrumb` · `Button` · `Calendar` · `Callout` ·
`Card` · `Carousel` · `Checkbox` · `ColorInput` · `ColorPicker` · `Combobox` · `DataMap` · `DateCalendar` · `DateInput` · `DatePicker` · `Dialog` · `Drawer` ·
`DropdownMenu` · `Dropzone` · `FileList` · `FileTrigger` · `HeaderNavigation` · `Illustration` · `Indicator` ·
`InlineBanner` · `Input` ·
`KanbanBoard` · `LineChart` · `NumberInput` · `Pagination` · `PaymentInput` · `PieChart` ·
`Popover` · `Progress` · `ProgressSteps` · `QrCode` ·
`RadarChart` · `RadialChart` · `RadioGroup` · `RichTextEditor` · `ScrollArea` · `Select` · `Separator` · `SidebarNavigation` · `Skeleton` · `Slider` ·
`Switch` · `Table` · `Tabs` · `Tag` · `TagInput` · `Textarea` · `Toast` · `Tooltip` · `Tree` ·
`VerificationCodeInput`

Plus a **~2,600-icon catalogue** on its own subpaths (`jenosize-ui/icons` ＋ `/payment` `/app`
`/integration` `/flag`) and a **form layer** on `jenosize-ui/form`.

Every one of them is live in the
**[demo](https://jenosize-dev-ai-05.github.io/jenosize-ui/)** (pick from its sidebar) and specced in
**[`docs/components/`](https://github.com/jenosize-dev-ai-05/jenosize-ui/tree/main/docs/components)**.

## Documentation

- [`docs/`](https://github.com/jenosize-dev-ai-05/jenosize-ui/tree/main/docs) — the index.
- [`docs/install.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/install.md) — install and framework setup.
- [`docs/theme.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/theme.md) — every `@theme` token, generated from the stylesheet.
- [`docs/api-policy.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/api-policy.md) — why the list components are data-first and flat.
- [`docs/i18n-policy.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/i18n-policy.md) — overriding the library's built-in strings.
- [`docs/link-policy.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/link-policy.md) — wiring your router into every component that renders an `href`.
- [`docs/mcp.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/docs/mcp.md) — the MCP server.

Issues and source: [github.com/jenosize-dev-ai-05/jenosize-ui](https://github.com/jenosize-dev-ai-05/jenosize-ui).

## License

MIT — see [`LICENSE`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/LICENSE), which
ships inside the package.

This package redistributes third-party artwork (national flags, payment / app / integration brand
marks, and four illustrations) under separate permissive licences. Their copyright notices and full
licence texts are in
[`THIRD-PARTY-NOTICES.md`](https://github.com/jenosize-dev-ai-05/jenosize-ui/blob/main/THIRD-PARTY-NOTICES.md),
which ships inside the package too. The core icon catalogue (`jenosize-ui/icons`) contains no glyph
data — it re-exports lucide-react (ISC), which installs automatically as a plain dependency, so
there is no optional peer to install and no upstream terms to accept.

The brand marks and flags are third-party trademarks. MIT grants copyright permission, never
trademark rights, and their inclusion implies no affiliation or endorsement.
