import * as React from "react";

import { Badge, Card, FILE_TONE_BUCKETS, FileTypeGlyph, Input, Tabs } from "../../src";
import * as appIcons from "../../src/components/icons/app";
import * as coreIcons from "../../src/components/icons/core";
import * as flagIcons from "../../src/components/icons/flag";
import * as integrationIcons from "../../src/components/icons/integration";
import * as paymentIcons from "../../src/components/icons/payment";
import { SearchIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { PageHeader } from "../ui/PageHeader";

/* Namespace imports, deliberately. A catalogue's job is to enumerate, so it is the ONE place that
 * genuinely wants every export — and `import * as` is what makes that possible without a hand-kept
 * list going stale the moment a family grows.
 *
 * This does defeat tree-shaking, for the playground bundle only. That is not the regression it looks
 * like: `pnpm treeshake:check` proves an app importing one icon still ships one icon
 * (0.05% of the core family, 0.01% of the flags). Only this page pays for all of them. */

import type { BrandIconProps, IconProps } from "../../src/components/icons/shared";

/* ────────────────────────────────────────────────────────────────── the families */

type AnyIcon = React.FC<IconProps> | React.FC<BrandIconProps>;

interface Family {
  slug: string;
  title: string;
  /** The subpath a reader types to import from this family. */
  importPath: string;
  entries: [name: string, Icon: AnyIcon][];
  /** How a mark from this family wants to be sized. Non-square marks get ONE axis (see below). */
  tileClass: string;
  blurb: string;
}

/** `Object.entries` minus the non-component exports.
 *
 * `typeof === "function"` is NOT sufficient and silently rendered an EMPTY core grid: Lucide builds
 * every icon with `forwardRef`, and a `forwardRef` result is a plain OBJECT carrying `$$typeof`, not
 * a function. Our own hand-drawn glyphs and the vendored brand marks ARE functions, so the two forms
 * have to be accepted side by side. */
const isComponent = (v: unknown): boolean => typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in v);

const iconsOf = (mod: Record<string, unknown>): [string, AnyIcon][] =>
  Object.entries(mod)
    .filter((e): e is [string, AnyIcon] => isComponent(e[1]) && e[0].endsWith("Icon"))
    // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` is ES2023; this repo targets ES2021.
    .sort((a, b) => a[0].localeCompare(b[0], "en"));

const FAMILIES: Family[] = [
  {
    slug: "core",
    title: "Core",
    importPath: "jenosize-ui/icons",
    entries: iconsOf(coreIcons),
    tileClass: "size-6",
    blurb:
      "The Lucide line set (ISC) — one stroke weight, one 24×24 grid, everything inherits currentColor. Names are Lucide's own, so lucide.dev is the search index.",
  },
  {
    slug: "payment",
    title: "Payment",
    importPath: "jenosize-ui/icons/payment",
    entries: iconsOf(paymentIcons),
    // 34×24 — height only, so the trademark keeps its aspect instead of being squared.
    tileClass: "h-6",
    blurb: "Card networks and wallets. Multi-colour trademarks on a 34×24 card, so size them on the height and let the width follow.",
  },
  {
    slug: "app",
    title: "App",
    importPath: "jenosize-ui/icons/app",
    entries: iconsOf(appIcons),
    tileClass: "size-6",
    blurb: 'Product and social marks — the logos you sign in with. Most take tone="mono" for a flat single-colour cut.',
  },
  {
    slug: "integration",
    title: "Integration",
    importPath: "jenosize-ui/icons/integration",
    entries: iconsOf(integrationIcons),
    tileClass: "size-6",
    blurb: "The tools an app connects TO. Separate from App because upstream ships Figma and GitHub in both sets — the family prefix is what keeps them apart.",
  },
  {
    slug: "flag",
    title: "Flag",
    importPath: "jenosize-ui/icons/flag",
    entries: iconsOf(flagIcons),
    // Flags are 4:3 or 1:1 depending on the shape, so height only again.
    tileClass: "h-5 rounded-sm",
    blurb: "271 countries × two shapes, from the MIT flag-icons set. Rect is 4:3, Square is 1:1 — size on the height.",
  },
];

/* ──────────────────────────────────────────────────────────────────── the grid */

/** The snippet a reader copies once they have found their icon. */
function usageCode(family: Family, name: string): string {
  const sizing = family.slug === "payment" || family.slug === "flag" ? 'className="h-6"' : 'className="size-5 text-tertiary"';
  return `import { ${name} } from "${family.importPath}";\n\n<${name} ${sizing} />`;
}

function IconTile({
  name,
  icon: Icon,
  tileClass,
  selected,
  onSelect,
}: {
  name: string;
  icon: AnyIcon;
  tileClass: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      title={name}
      className={[
        "flex cursor-pointer flex-col items-center gap-2 rounded-lg px-2 py-3 text-tertiary transition",
        "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
        selected ? "bg-brand-primary text-brand-secondary" : "hover:bg-ghost-hover hover:text-primary",
      ].join(" ")}
    >
      <Icon className={tileClass} />
      <span className="w-full truncate text-center font-mono text-[10px] leading-tight">{name.replace(/Icon$/, "")}</span>
    </button>
  );
}

function FamilyGrid({ family }: { family: Family }) {
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<string | null>(null);

  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return family.entries;
    return family.entries.filter(([name]) => name.toLowerCase().includes(q));
  }, [family.entries, query]);

  const chosen = selected && matches.some(([n]) => n === selected) ? selected : (matches[0]?.[0] ?? null);

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-sm text-tertiary">{family.blurb}</p>

      <div className="flex items-center gap-3">
        <Input
          label="Search"
          placeholder={`Filter ${family.entries.length} icons…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leading={<SearchIcon />}
          className="max-w-72"
        />
        <Badge color="neutral" variant="subtle" className="mt-6 shrink-0">
          {matches.length} of {family.entries.length}
        </Badge>
      </div>

      {chosen ? <CodeBlock code={usageCode(family, chosen)} /> : null}

      {matches.length === 0 ? (
        <Card variant="outlined" padding="lg" className="text-center text-sm text-tertiary">
          No icon in this family matches “{query}”.
        </Card>
      ) : (
        <Card variant="outlined" padding="md">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1">
            {matches.map(([name, Icon]) => (
              <IconTile key={name} name={name} icon={Icon} tileClass={family.tileClass} selected={name === chosen} onSelect={() => setSelected(name)} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function IconsPage() {
  const total = FAMILIES.reduce((n, f) => n + f.entries.length, 0);

  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Icons"
        description={
          <>
            {total.toLocaleString("en")} icons across five families, each on its own subpath so a second source could join later without renaming anything.
            Click a tile for its import line. Importing one icon ships one icon — the whole family stays out of your bundle. The sixth tab, File types, is a
            composition over Core rather than a family, so it imports from the main barrel instead.
          </>
        }
        importLine='import { SearchIcon } from "jenosize-ui/icons"'
      />

      <section className="flex flex-col gap-8">
        <Category
          title="Catalogue"
          description="Every icon the library ships. The core set is re-exported from lucide-react (ISC) rather than copied — the payment, app, integration and flag families are vendored from MIT sources. See docs/icon-policy.md for why the two differ. The last tab is the odd one out: file types are a COMPOSITION over the core family, so FileTypeGlyph ships from the main barrel beside FileList rather than from an icons subpath."
        />
        <Tabs
          items={[
            ...FAMILIES.map((f) => ({
              value: f.slug,
              label: f.title,
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  {f.entries.length}
                </Badge>
              ),
              content: () => <FamilyGrid family={f} />,
            })),
            {
              value: "file",
              label: "File types",
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  {FILE_TYPE_COUNT}
                </Badge>
              ),
              content: () => <FileTypeGrid />,
            },
          ]}
        />
      </section>
    </div>
  );
}

/* ───────────────────────────────────────────────────────── file-type reference
 *
 * Iterates the table `dropzone/shared.ts` EXPORTS, never a hand-kept copy — a second literal list
 * here is exactly the thing that goes stale the first time a bucket gains an extension. */

const FILE_TYPE_COUNT = FILE_TONE_BUCKETS.reduce((n, b) => n + b.extensions.length, 0);

/** The import line, same as every family tab shows — the tile is public, it is just not an icon.
 *
 * It leads with the literal `extension="xlsx"` because that IS the checked case now: the prop is the
 * type, and the 27 known members autocomplete. The runtime form (`fileExtension(fileGlyphSource(…))`)
 * comes second, so the snippet shows both that parsing is the caller's step and that an unlisted
 * extension is an answer rather than a failure. */
const FILE_GLYPH_CODE = `import { FileTypeGlyph, extensionTone, fileExtension, fileGlyphSource } from "jenosize-ui";
import type { KnownFileExtension } from "jenosize-ui";

// the prop is the TYPE, required — the 27 known members autocomplete
<FileTypeGlyph extension="xlsx" />

// a real row: pick the MIME-or-name, then reduce it. Parsing is the CALLER's step.
<FileTypeGlyph extension={fileExtension(fileGlyphSource(file))} />

// anything unlisted still renders — neutral is an answer, not an error
<FileTypeGlyph extension="parquet" />
extensionTone("parquet"); // → "neutral"
extensionTone("xlsx"); // → "success"

// holding a literal? annotate it and a typo stops compiling
const sheet: KnownFileExtension = "xlsx";`;

function FileTypeGrid() {
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-sm text-tertiary">
        The 40px tile a <code className="font-mono text-xs">FileList</code> row leads with, and the one tab that is not an icon family — so it is the one that
        does NOT import from <code className="font-mono text-xs">jenosize-ui/icons</code>. An icon is a fixed drawing taking{" "}
        <code className="font-mono text-xs">IconProps</code>, interchangeable with its neighbours; this takes a required{" "}
        <code className="font-mono text-xs">extension</code> and derives its chip and tone from it. The page silhouette is{" "}
        <code className="font-mono text-xs">FileIcon</code> from Core and the chip is filled from <code className="font-mono text-xs">src/lib/color.ts</code>
        &rsquo;s six-tone axis — no new artwork, no new hue vocabulary. There is no colour prop: the colour IS what the type means. Any extension works; an
        unrecognised one is <code className="font-mono text-xs">neutral</code>. Pass <code className="font-mono text-xs">fileIcon</code> to{" "}
        <code className="font-mono text-xs">&lt;FileList&gt;</code> to replace the tile per row.
      </p>

      <CodeBlock code={FILE_GLYPH_CODE} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FILE_TONE_BUCKETS.map((bucket) => (
          <Card key={bucket.tone} variant="outlined" className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              {bucket.extensions.slice(0, 3).map((ext) => (
                <FileTypeGlyph key={ext} extension={ext} />
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-secondary">
                {bucket.label} <span className="font-mono text-xs text-tertiary">· {bucket.tone}</span>
              </p>
              <p className="font-mono text-xs break-words text-tertiary">{bucket.extensions.join(" · ")}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
