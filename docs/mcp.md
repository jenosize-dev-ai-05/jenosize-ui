# jenosize-ui MCP server

The **consumption surface** for AI coding agents. It lets an agent building an app that _uses_
jenosize-ui ask the library about itself — what components exist, their props and variants, and
copy-paste usage — so it generates correct, on-contract code instead of guessing. (This is the
opposite of the _authoring_ tooling in `.claude/` / `AGENTS.md`, which is for agents building the
library.)

## Run it

**From an installed package — no clone, nothing extra to install:**

```bash
claude mcp add jenosize-ui -- npx -p jenosize-ui jenosize-ui-mcp
```

**From this checkout**, which is what you want while authoring — it builds the catalog fresh on
every launch and serves real screenshots:

```bash
pnpm mcp
```

This repo ships `.mcp.json`, so opening it in Claude Code auto-discovers that second form (approve
it once).

## Two contexts, one implementation

`scripts/mcp/bin.mjs` probes the disk rather than taking a flag, so neither caller has to know which
mode it is in:

|                        | a checkout (`pnpm mcp`)                                                                                    | an installed package (`npx …`)                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Catalog                | built **fresh** from `playground/components-registry.ts` + `package.json#exports` + `docs/components/*.md` | the `catalog.json` snapshot shipped in `dist/` |
| Describes              | your working tree                                                                                          | **the version actually installed**             |
| `screenshot_component` | a PNG from `gallery/`                                                                                      | a link to the live demo, theme pinned          |

The probe is for the two inputs the live build actually needs — `playground/components-registry.ts`
and `scripts/catalog-lib.mjs` — not for a `.git` directory, which is true of a consumer's own repo
and would send it down a path with no data.

That snapshot is why the installed server describes the installed version: a catalog fetched from
`main` would describe props that do not exist yet in the release someone has, and the agent would
write code that does not compile.

## Tools

| Tool                   | Input              | Returns                                                                                              |
| ---------------------- | ------------------ | ---------------------------------------------------------------------------------------------------- |
| `list_components`      | —                  | Every component: slug, title, import path, status, one-line summary. **Call this first.**            |
| `get_component`        | `{ slug }`         | Full entry: import, summary, prop tables, usage code, variants/states/a11y/fixed-by-design/do-don't. |
| `get_props`            | `{ slug }`         | Just the prop schema — groups of `{ prop, type, default, description }`.                             |
| `get_usage`            | `{ slug }`         | The copy-paste `tsx` usage example + import statement.                                               |
| `search_components`    | `{ query }`        | Components whose slug/title/summary matches (case-insensitive).                                      |
| `screenshot_component` | `{ slug, theme? }` | The component's hero, so the agent can SEE it (`light`/`dark`) — see below.                          |

## No SDK

The transport is hand-written (`scripts/mcp/rpc.mjs`, ~120 lines): MCP stdio is JSON-RPC 2.0 in
newline-delimited JSON, and the server side of it is a handshake plus two methods.

`@modelcontextprotocol/sdk` used to provide this as a devDependency, which was fine while the server
only ever ran from a checkout. It stopped being fine the moment the server had to reach someone who
installed from npm: `scripts/` is not in `files`, so the only way to run it was `git clone` — and
adding the SDK as a real dependency would install it for every app that wanted a `<Button>`. Zero
dependencies is what lets the bin ship inside `dist/`.

Two invariants a change must keep, both unforgiving:

- **stdout carries ONLY protocol frames.** Every log goes to stderr. One stray `console.log` and the
  client's parser desynchronises on a frame it cannot read.
- **A notification (no `id`) gets NO response.** `notifications/initialized` is sent by every client,
  immediately, and replying to it is a protocol violation.

## Build

`dist/mcp.js` is a fourth tsup config (`BIN` in `tsup.config.ts`) — no `.d.ts` (nobody types against
a bin), no treeshake (rollup cannot parse a hashbang: `dist/mcp.js (2:1): Expected ident`), and
`target: "node22"` because the entry uses top-level await, which the shared `es2021` target rejects.

`catalog.json` is **copied** to `dist/catalog.json`, not inlined into the bundle, so it stays a file
a consumer or their agent can read straight out of `node_modules` with no MCP client at all:

```
node_modules/jenosize-ui/dist/catalog.json
```

`package.json#exports` names it too (`jenosize-ui/catalog.json`). It adds **245 kB gzipped** to the
download and nothing at all to any app bundle — no component imports it.

## Visual gallery

In a checkout, `screenshot_component` serves PNGs from `gallery/<slug>.<theme>.png`. Capture or
refresh them with:

```bash
pnpm gallery              # every `ready` component, light + dark
pnpm gallery button badge # just these slugs
```

`scripts/capture-gallery.mjs` boots the Vite playground (or reuses one on :5173) and screenshots
each page's **curated hero** at @2x, theme pinned via `?theme=`. The hero shows the component's
visually-distinct variants (structure / intent / state — with/without icon, single/multiple,
checked/error/open), **not** size tiling and **not** the interactive Playground. It is author-picked
per page:

- **`data-hero`** on an `ExampleBlock` (via its `hero` prop) — the block that best shows the
  distinct variants. Some pages compose a dedicated hero block (Select, Combobox, Switch, Avatar).
- **`data-hero-open="<selector>"`** on a trigger — for overlays whose real look is the OPEN state
  (Dialog → `[role=dialog]`, DropdownMenu → `[role=menu]`, Toast → `[data-slot=toast]`): the capture
  clicks the trigger, waits for the portal, and shoots that surface.

The PNGs are **gitignored** (local/derived — regenerate rather than commit), and the server reports
coverage on startup, because this is the one surface no gate can assert freshness for. It rotted in
silence once: 27 of 55 slugs had no shot at all, and the only way to find out was to ask for one.

**Installed from npm there is no gallery**, and shipping one is not the answer: 110 files, 12 MB —
eight times the tarball — with per-release staleness nothing could catch. So the tool returns the
live demo URL instead (`…/components/<slug>?theme=<theme>`), which cannot go stale because it is the
deployed site. `tools/list` states which of the two behaviours the running process will do, built
from the same condition, so an agent is never told one and given the other.

The base URL is overridable with `JENOSIZE_UI_DEMO_BASE` for a fork.
