# jenosize-ui MCP server

The **consumption surface** for AI coding agents. It lets an agent building an app that
_uses_ jenosize-ui ask the library about itself — what components exist, their props and
variants, and copy-paste usage — so it generates correct, on-contract code instead of
guessing. (This is the opposite of the _authoring_ tooling in `.claude/` / `AGENTS.md`,
which is for agents building the library.)

## What it serves

The server reads the same `buildCatalog()` the CLI does (`scripts/catalog-lib.mjs`) — derived
from `playground/components-registry.ts` + `package.json#exports` + `docs/components/*.md` — so
there is **no second data source to drift**. Rebuild the snapshot with `pnpm catalog`
(writes `catalog.json`); the server itself builds fresh on each launch.

## Tools

| Tool                   | Input              | Returns                                                                                              |
| ---------------------- | ------------------ | ---------------------------------------------------------------------------------------------------- |
| `list_components`      | —                  | Every component: slug, title, import path, status, one-line summary. **Call this first.**            |
| `get_component`        | `{ slug }`         | Full entry: import, summary, prop tables, usage code, variants/states/a11y/fixed-by-design/do-don't. |
| `get_props`            | `{ slug }`         | Just the prop schema — groups of `{ prop, type, default, description }`.                             |
| `get_usage`            | `{ slug }`         | The copy-paste `tsx` usage example + import statement.                                               |
| `search_components`    | `{ query }`        | Components whose slug/title/summary matches (case-insensitive).                                      |
| `screenshot_component` | `{ slug, theme? }` | A PNG of the component's hero example so the agent can SEE it (`light`/`dark`).                      |

## Visual gallery

`screenshot_component` serves PNGs from `gallery/<slug>.<theme>.png` — our own rendered
components (not the UUI reference). Capture / refresh them with:

```bash
pnpm gallery              # every `ready` component, light + dark
pnpm gallery button badge  # just these slugs
```

`scripts/capture-gallery.mjs` boots the Vite playground (or reuses one on :5173) and
screenshots each page's **curated hero** at @2x, theme pinned via `?theme=`. The hero shows the
component's visually-distinct variants (structure / intent / state — with/without icon,
single/multiple, checked/error/open), **not** size tiling and **not** the interactive Playground.
It is author-picked per page:

- **`data-hero`** on an `ExampleBlock` (via its `hero` prop) — the block that best shows the
  distinct variants. Some pages compose a dedicated hero block (Select, Combobox, Switch, Avatar).
- **`data-hero-open="<selector>"`** on a trigger — for overlays whose real look is the OPEN state
  (Dialog → `[role=dialog]`, DropdownMenu → `[role=menu]`, Toast → `[data-slot=toast]`): the capture
  clicks the trigger, waits for the portal, and shoots that surface.

The PNGs are **gitignored** (local/derived — regenerate rather than commit); the MCP tool tells the
agent to run `pnpm gallery` if a shot is missing.

## Run / register

```bash
pnpm mcp   # runs scripts/mcp-server.mjs over stdio
```

This repo ships `.mcp.json`, so opening it in Claude Code auto-discovers the server (approve
it once). To register elsewhere:

```bash
claude mcp add jenosize-ui -- node /abs/path/to/jenosize-ui/scripts/mcp-server.mjs
```

## Notes

- Built on `@modelcontextprotocol/sdk` (low-level `Server` + JSON-Schema tool inputs, so it's
  decoupled from the SDK's internal zod version).
- `@modelcontextprotocol/sdk` is a **devDependency** — the server runs from a repo checkout
  (the me-only distribution model). Shipping it to consuming projects (bundled server + a
  `screenshot_component` tool driving the playground) is future work.
