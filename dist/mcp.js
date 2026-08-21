#!/usr/bin/env node

// scripts/mcp/bin.mjs
import { existsSync as existsSync2, readFileSync as readFileSync2 } from "fs";
import { dirname, join as join2 } from "path";
import process2 from "process";
import { fileURLToPath, pathToFileURL } from "url";

// scripts/mcp/rpc.mjs
var SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];
var isPlainObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var PARSE_ERROR = -32700;
var INVALID_REQUEST = -32600;
var METHOD_NOT_FOUND = -32601;
var INTERNAL_ERROR = -32603;
function serve({ serverInfo, tools: tools2, input = process.stdin, output = process.stdout }) {
  const send = (message) => output.write(`${JSON.stringify(message)}
`);
  const result = (id, value) => send({ jsonrpc: "2.0", id, result: value });
  const failure = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });
  const callTool = (params) => {
    const name = params?.name;
    const tool = Object.hasOwn(tools2, name) ? tools2[name] : void 0;
    if (!tool) return { content: [{ type: "text", text: `Unknown tool "${name}". Available: ${Object.keys(tools2).join(", ")}` }], isError: true };
    try {
      return tool.run(params?.arguments ?? {});
    } catch (error) {
      return { content: [{ type: "text", text: `Error: ${error?.message ?? String(error)}` }], isError: true };
    }
  };
  const handle = (message) => {
    if (!isPlainObject(message)) return failure(null, INVALID_REQUEST, "Expected a JSON-RPC object.");
    const { id, method } = message;
    const isNotification = id === void 0 || id === null;
    if (typeof method !== "string") return isNotification ? void 0 : failure(id, INVALID_REQUEST, "Missing `method`.");
    switch (method) {
      case "initialize": {
        const asked = message.params?.protocolVersion;
        return result(id, {
          protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
          capabilities: { tools: {} },
          serverInfo
        });
      }
      case "ping":
        return result(id, {});
      case "tools/list":
        return result(id, {
          tools: Object.entries(tools2).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema }))
        });
      case "tools/call":
        return result(id, callTool(message.params));
      default:
        return isNotification ? void 0 : failure(id, METHOD_NOT_FOUND, `Unknown method "${method}".`);
    }
  };
  return new Promise((resolve) => {
    let buffer = "";
    input.setEncoding("utf8");
    input.on("data", (chunk) => {
      buffer += chunk;
      let cut;
      while ((cut = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line) continue;
        let parsed;
        try {
          parsed = JSON.parse(line);
        } catch {
          failure(null, PARSE_ERROR, "Invalid JSON.");
          continue;
        }
        try {
          if (Array.isArray(parsed)) for (const one of parsed) handle(one);
          else handle(parsed);
        } catch (error) {
          failure(isPlainObject(parsed) ? parsed.id ?? null : null, INTERNAL_ERROR, error?.message ?? String(error));
        }
      }
    });
    input.on("end", resolve);
    input.on("close", resolve);
  });
}

// scripts/mcp/tools.mjs
import { existsSync, readFileSync } from "fs";
import { join } from "path";
var text = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }]
});
function createTools({ catalog: catalog2, galleryDir: galleryDir2, demoBase }) {
  const bySlug = new Map(catalog2.components.map((c) => [c.slug, c]));
  const slugList = catalog2.components.map((c) => c.slug);
  const notFound = (slug) => ({
    content: [{ type: "text", text: `Unknown component "${slug}". Available: ${slugList.join(", ")}` }],
    isError: true
  });
  const slugInput = {
    type: "object",
    properties: { slug: { type: "string", description: `Component slug, one of: ${slugList.join(", ")}` } },
    required: ["slug"],
    additionalProperties: false
  };
  const demoUrl = (slug, theme) => `${demoBase}/components/${slug}?theme=${theme}`;
  return {
    list_components: {
      description: "List every jenosize-ui component with its slug, title, import path, status, and one-line summary. Call this first to discover what the library ships.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      run: () => text(
        catalog2.components.map((c) => ({
          slug: c.slug,
          title: c.title,
          import: c.import,
          status: c.status,
          summary: c.spec?.summary ?? null
        }))
      )
    },
    get_component: {
      description: "Full catalog entry for one component: import statement, summary, prop tables, usage code, and the narrative sections (variants, states, accessibility, what is deliberately NOT exposed, do/don't). Use before generating code with a component.",
      inputSchema: slugInput,
      run: ({ slug }) => bySlug.has(slug) ? text(bySlug.get(slug)) : notFound(slug)
    },
    get_props: {
      description: "Just the prop schema for a component \u2014 one group per (sub-)component, each row = { prop, type, default, description }. For when an agent only needs the API surface.",
      inputSchema: slugInput,
      run: ({ slug }) => {
        const c = bySlug.get(slug);
        return c ? text({ slug, import: c.import, props: c.spec?.props ?? [] }) : notFound(slug);
      }
    },
    get_usage: {
      description: "The copy-paste usage example (real tsx) for a component, plus its import statement.",
      inputSchema: slugInput,
      run: ({ slug }) => {
        const c = bySlug.get(slug);
        return c ? text({ slug, import: c.import, usage: c.spec?.usage ?? null }) : notFound(slug);
      }
    },
    search_components: {
      description: "Find components whose slug, title, or summary matches a query (case-insensitive substring). Use to locate the right component from an intent like 'dropdown' or 'date'.",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string", description: "Search term, e.g. 'select' or 'overlay'." } },
        required: ["query"],
        additionalProperties: false
      },
      run: ({ query }) => {
        const q = String(query ?? "").toLowerCase();
        const hits = catalog2.components.filter(
          (c) => c.slug.includes(q) || c.title.toLowerCase().includes(q) || (c.spec?.summary ?? "").toLowerCase().includes(q)
        );
        return text(hits.map((c) => ({ slug: c.slug, title: c.title, import: c.import, summary: c.spec?.summary ?? null })));
      }
    },
    /* ONE tool, two behaviours, chosen by what is actually on disk.
     *
     * In a checkout the gallery is a local file that costs nothing to serve, and an `image` content
     * block is strictly better than a link: the model SEES the component. Installed from npm there
     * is no gallery — shipping 12 MB of PNGs would octuple the download, and they would go stale
     * per release with no gate able to notice (that failure already happened once: 27 of 55 slugs
     * silently had no shot). So the fallback is the live demo, which cannot go stale because it is
     * the deployed site. The description is built from the same condition, so `tools/list` always
     * states which of the two this process will do. */
    screenshot_component: {
      description: galleryDir2 ? "Return a PNG screenshot of a component's hero example so the agent can SEE how it looks. Themes: 'light' (default) or 'dark'. Capture the gallery first with `pnpm gallery`." : "Return a URL to the component's live demo page, theme pinned, so an agent that can open a page will SEE how it looks. Themes: 'light' (default) or 'dark'.",
      inputSchema: {
        type: "object",
        properties: {
          slug: { type: "string", description: `Component slug, one of: ${slugList.join(", ")}` },
          theme: { type: "string", enum: ["light", "dark"], description: "Colour scheme (default light)." }
        },
        required: ["slug"],
        additionalProperties: false
      },
      run: ({ slug, theme }) => {
        if (!bySlug.has(slug)) return notFound(slug);
        const t = theme === "dark" ? "dark" : "light";
        if (!galleryDir2) return text({ slug, theme: t, url: demoUrl(slug, t), note: "Open this page to see the component rendered." });
        const file = join(galleryDir2, `${slug}.${t}.png`);
        if (!existsSync(file))
          return {
            content: [{ type: "text", text: `No ${t} screenshot for "${slug}" yet. Run \`pnpm gallery ${slug}\`, or open ${demoUrl(slug, t)}.` }],
            isError: true
          };
        return { content: [{ type: "image", data: readFileSync(file).toString("base64"), mimeType: "image/png" }] };
      }
    }
  };
}

// scripts/mcp/bin.mjs
var HERE = dirname(fileURLToPath(import.meta.url));
var DEMO_BASE = process2.env.JENOSIZE_UI_DEMO_BASE ?? "https://jenosize-dev-ai-05.github.io/jenosize-ui";
var findUp = (from, test, depth = 4) => {
  let dir = from;
  for (let i = 0; i <= depth; i++) {
    if (test(dir)) return dir;
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
};
var readJson = (file) => JSON.parse(readFileSync2(file, "utf8"));
var repoRoot = findUp(HERE, (d) => existsSync2(join2(d, "playground/components-registry.ts")) && existsSync2(join2(d, "scripts/catalog-lib.mjs")));
async function loadCatalog() {
  if (repoRoot) {
    const { buildCatalog } = await import(pathToFileURL(join2(repoRoot, "scripts/catalog-lib.mjs")).href);
    return { catalog: buildCatalog(repoRoot), source: "live (registry + docs)" };
  }
  const snapshot = [join2(HERE, "catalog.json"), join2(HERE, "..", "catalog.json"), join2(HERE, "..", "..", "catalog.json")].find((f) => existsSync2(f));
  if (!snapshot) {
    console.error(
      "[jenosize-ui-mcp] no catalog found. Expected dist/catalog.json beside this bundle (installed), or a checkout with playground/components-registry.ts (source). Reinstall jenosize-ui, or run `pnpm catalog` in a checkout."
    );
    process2.exit(1);
  }
  return { catalog: readJson(snapshot), source: `snapshot (${snapshot.replace(`${HERE}/`, "")})` };
}
var pkgFile = findUp(HERE, (d) => existsSync2(join2(d, "package.json")) && readJson(join2(d, "package.json")).name === "jenosize-ui");
var version = pkgFile ? readJson(join2(pkgFile, "package.json")).version : "0.0.0";
var { catalog, source } = await loadCatalog();
var galleryDir = repoRoot && existsSync2(join2(repoRoot, "gallery")) ? join2(repoRoot, "gallery") : null;
var shot = galleryDir ? catalog.components.filter((c) => existsSync2(join2(galleryDir, `${c.slug}.light.png`)) && existsSync2(join2(galleryDir, `${c.slug}.dark.png`))) : [];
var gallery = !galleryDir ? `screenshots \u2192 ${DEMO_BASE}` : shot.length === catalog.components.length ? `gallery complete (${shot.length}\xD72)` : `gallery ${shot.length}/${catalog.components.length} \u2014 run \`pnpm gallery\` (missing: ${catalog.components.filter((c) => !shot.includes(c)).map((c) => c.slug).join(", ")})`;
var tools = createTools({ catalog, galleryDir, demoBase: DEMO_BASE });
console.error(`[jenosize-ui-mcp] v${version} \u2014 ${catalog.components.length} components from ${source}, ${Object.keys(tools).length} tools, ${gallery}.`);
await serve({ serverInfo: { name: "jenosize-ui", version }, tools });
