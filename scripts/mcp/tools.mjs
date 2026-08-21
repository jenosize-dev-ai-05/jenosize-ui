/**
 * The six tools, as pure functions over a catalog.
 *
 * Nothing here reads the filesystem to FIND its data — the caller resolves the catalog and hands it
 * in, which is what lets one implementation serve both contexts: the repo (fresh catalog built from
 * `playground/components-registry.ts` + `docs/components/*.md`, plus a local gallery) and an
 * installed package (the `catalog.json` snapshot shipped in `dist/`, no gallery).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const text = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

/**
 * @param {object} options
 * @param {{ components: Array<object> }} options.catalog
 * @param {string | null} options.galleryDir  directory of `<slug>.<theme>.png`, or null when absent
 * @param {string} options.demoBase          the live playground's base URL
 */
export function createTools({ catalog, galleryDir, demoBase }) {
  const bySlug = new Map(catalog.components.map((c) => [c.slug, c]));
  const slugList = catalog.components.map((c) => c.slug);

  const notFound = (slug) => ({
    content: [{ type: "text", text: `Unknown component "${slug}". Available: ${slugList.join(", ")}` }],
    isError: true,
  });

  const slugInput = {
    type: "object",
    properties: { slug: { type: "string", description: `Component slug, one of: ${slugList.join(", ")}` } },
    required: ["slug"],
    additionalProperties: false,
  };

  const demoUrl = (slug, theme) => `${demoBase}/components/${slug}?theme=${theme}`;

  return {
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
      inputSchema: slugInput,
      run: ({ slug }) => (bySlug.has(slug) ? text(bySlug.get(slug)) : notFound(slug)),
    },

    get_props: {
      description:
        "Just the prop schema for a component — one group per (sub-)component, each row = { prop, type, default, description }. For when an agent only needs the API surface.",
      inputSchema: slugInput,
      run: ({ slug }) => {
        const c = bySlug.get(slug);
        return c ? text({ slug, import: c.import, props: c.spec?.props ?? [] }) : notFound(slug);
      },
    },

    get_usage: {
      description: "The copy-paste usage example (real tsx) for a component, plus its import statement.",
      inputSchema: slugInput,
      run: ({ slug }) => {
        const c = bySlug.get(slug);
        return c ? text({ slug, import: c.import, usage: c.spec?.usage ?? null }) : notFound(slug);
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
      description: galleryDir
        ? "Return a PNG screenshot of a component's hero example so the agent can SEE how it looks. Themes: 'light' (default) or 'dark'. Capture the gallery first with `pnpm gallery`."
        : "Return a URL to the component's live demo page, theme pinned, so an agent that can open a page will SEE how it looks. Themes: 'light' (default) or 'dark'.",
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
        if (!galleryDir) return text({ slug, theme: t, url: demoUrl(slug, t), note: "Open this page to see the component rendered." });
        const file = join(galleryDir, `${slug}.${t}.png`);
        if (!existsSync(file))
          return {
            content: [{ type: "text", text: `No ${t} screenshot for "${slug}" yet. Run \`pnpm gallery ${slug}\`, or open ${demoUrl(slug, t)}.` }],
            isError: true,
          };
        return { content: [{ type: "image", data: readFileSync(file).toString("base64"), mimeType: "image/png" }] };
      },
    },
  };
}
