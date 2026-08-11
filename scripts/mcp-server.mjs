#!/usr/bin/env node
/**
 * jenosize-ui MCP server — the CONSUMPTION surface for AI coding agents.
 *
 *   pnpm mcp            # run over stdio (what an MCP client spawns)
 *
 * It lets an agent building an app that USES jenosize-ui ask the library about
 * itself — what components exist, their props/variants, and copy-paste usage — so
 * it generates correct, on-contract code instead of guessing. It reads the same
 * `buildCatalog()` the CLI does (registry + package.json exports + docs specs), so
 * there is no separate data source to drift.
 *
 * Register it with Claude Code:
 *   claude mcp add jenosize-ui -- node /abs/path/to/scripts/mcp-server.mjs
 * or in .mcp.json:
 *   { "mcpServers": { "jenosize-ui": { "command": "node", "args": ["scripts/mcp-server.mjs"] } } }
 *
 * Uses the SDK's low-level Server + plain JSON-Schema tool inputs (no zod on our
 * side), so it's decoupled from the SDK's internal zod version.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

import { buildCatalog } from "./catalog-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GALLERY = join(ROOT, "gallery");

// Built once at startup. The catalog is derived from committed files; an editing
// session re-spawns the server, so a cold build is both fresh and cheap.
const catalog = buildCatalog(ROOT);
const bySlug = new Map(catalog.components.map((c) => [c.slug, c]));
const slugList = catalog.components.map((c) => c.slug);

const text = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});
const notFound = (slug) => ({
  content: [{ type: "text", text: `Unknown component "${slug}". Available: ${slugList.join(", ")}` }],
  isError: true,
});

const SLUG_INPUT = {
  type: "object",
  properties: { slug: { type: "string", description: `Component slug, one of: ${slugList.join(", ")}` } },
  required: ["slug"],
  additionalProperties: false,
};

/** name → { definition (for tools/list), run (for tools/call) }. */
const TOOLS = {
  list_components: {
    description:
      "List every jenosize-ui component with its slug, title, import path, status, and one-line summary. Call this first to discover what the library ships.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () =>
      text(
        catalog.components.map((c) => ({
          slug: c.slug,
          title: c.title,
          import: c.import,
          status: c.status,
          summary: c.spec?.summary ?? null,
        }))
      ),
  },

  get_component: {
    description:
      "Full catalog entry for one component: import statement, summary, prop tables, usage code, and the narrative sections (variants, states, accessibility, what is deliberately NOT exposed, do/don't). Use before generating code with a component.",
    inputSchema: SLUG_INPUT,
    run: ({ slug }) => (bySlug.get(slug) ? text(bySlug.get(slug)) : notFound(slug)),
  },

  get_props: {
    description:
      "Just the prop schema for a component — one group per (sub-)component, each row = { prop, type, default, description }. For when an agent only needs the API surface.",
    inputSchema: SLUG_INPUT,
    run: ({ slug }) => {
      const c = bySlug.get(slug);
      if (!c) return notFound(slug);
      return text({ slug, import: c.import, props: c.spec?.props ?? [] });
    },
  },

  get_usage: {
    description: "The copy-paste usage example (real tsx) for a component, plus its import statement.",
    inputSchema: SLUG_INPUT,
    run: ({ slug }) => {
      const c = bySlug.get(slug);
      if (!c) return notFound(slug);
      return text({ slug, import: c.import, usage: c.spec?.usage ?? null });
    },
  },

  search_components: {
    description:
      "Find components whose slug, title, or summary matches a query (case-insensitive substring). Use to locate the right component from an intent like 'dropdown' or 'date'.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Search term, e.g. 'select' or 'overlay'." } },
      required: ["query"],
      additionalProperties: false,
    },
    run: ({ query }) => {
      const q = String(query ?? "").toLowerCase();
      const hits = catalog.components.filter(
        (c) => c.slug.includes(q) || c.title.toLowerCase().includes(q) || (c.spec?.summary ?? "").toLowerCase().includes(q)
      );
      return text(hits.map((c) => ({ slug: c.slug, title: c.title, import: c.import, summary: c.spec?.summary ?? null })));
    },
  },

  screenshot_component: {
    description:
      "Return a PNG screenshot of a component's hero example so the agent can SEE how it looks. Themes: 'light' (default) or 'dark'. Capture the gallery first with `pnpm gallery`.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: `Component slug, one of: ${slugList.join(", ")}` },
        theme: { type: "string", enum: ["light", "dark"], description: "Colour scheme (default light)." },
      },
      required: ["slug"],
      additionalProperties: false,
    },
    run: ({ slug, theme }) => {
      if (!bySlug.has(slug)) return notFound(slug);
      const t = theme === "dark" ? "dark" : "light";
      const file = join(GALLERY, `${slug}.${t}.png`);
      if (!existsSync(file)) {
        return {
          content: [{ type: "text", text: `No ${t} screenshot for "${slug}" yet. Run \`pnpm gallery ${slug}\` to capture it.` }],
          isError: true,
        };
      }
      return { content: [{ type: "image", data: readFileSync(file).toString("base64"), mimeType: "image/png" }] };
    },
  },
};

const server = new Server({ name: "jenosize-ui", version: catalog.version ?? "0.1.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema })),
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const tool = TOOLS[req.params.name];
  if (!tool) return { content: [{ type: "text", text: `Unknown tool "${req.params.name}"` }], isError: true };
  try {
    return tool.run(req.params.arguments ?? {});
  } catch (error) {
    return { content: [{ type: "text", text: `Error: ${error?.message ?? String(error)}` }], isError: true };
  }
});

await server.connect(new StdioServerTransport());

/**
 * Gallery COVERAGE, reported at startup.
 *
 * `screenshot_component` is the one tool whose data is not derived from committed files: `gallery/`
 * is caught by .gitignore's blanket `*.png`, so a fresh clone has none and no gate can assert its
 * freshness. That made it the one surface able to rot in total silence — half the library (27 of 55
 * slugs) had no shot at all, and the only way to find out was to ask for one and be told "not yet".
 * A per-call error is too late; this line is the standing signal, so a stale gallery is visible
 * before an agent relies on it.
 */
const shot = catalog.components.filter((c) => existsSync(join(GALLERY, `${c.slug}.light.png`)) && existsSync(join(GALLERY, `${c.slug}.dark.png`)));
const gallery =
  shot.length === catalog.components.length
    ? `gallery complete (${shot.length}×2)`
    : `gallery ${shot.length}/${catalog.components.length} — run \`pnpm gallery\` (missing: ${catalog.components
        .filter((c) => !shot.includes(c))
        .map((c) => c.slug)
        .join(", ")})`;

// stderr so we never corrupt the stdio JSON-RPC stream on stdout.
console.error(`[jenosize-ui-mcp] ready — ${catalog.components.length} components, ${Object.keys(TOOLS).length} tools, ${gallery}.`);
