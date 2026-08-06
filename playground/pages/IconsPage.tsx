import * as React from "react";

import { Badge, Card, Input, Tabs } from "../../src";
import * as appIcons from "../../src/components/icons/app";
import * as coreIcons from "../../src/components/icons/core";
import { FILE_ICON_TYPES, FileTypeIcon, type FileIconType } from "../../src/components/icons/file";
import * as flagIcons from "../../src/components/icons/flag";
import * as integrationIcons from "../../src/components/icons/integration";
import * as paymentIcons from "../../src/components/icons/payment";
import { SearchLgIcon } from "../../src/entries/icons";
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

/** `Object.entries` minus the non-component exports (`FILE_ICON_TYPES` and friends). */
const iconsOf = (mod: Record<string, unknown>): [string, AnyIcon][] =>
  Object.entries(mod)
    .filter((e): e is [string, AnyIcon] => typeof e[1] === "function" && e[0].endsWith("Icon"))
    // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` is ES2023; this repo targets ES2021.
    .sort((a, b) => a[0].localeCompare(b[0], "en"));

const FAMILIES: Family[] = [
  {
    slug: "core",
    title: "Core",
    importPath: "jenosizeui/icons",
    entries: iconsOf(coreIcons),
    tileClass: "size-6",
    blurb: "The Untitled UI line set — one stroke weight, one 24×24 grid, everything inherits currentColor.",
  },
  {
    slug: "payment",
    title: "Payment",
    importPath: "jenosizeui/icons/payment",
    entries: iconsOf(paymentIcons),
    // 34×24 — height only, so the trademark keeps its aspect instead of being squared.
    tileClass: "h-6",
    blurb: "Card networks and wallets. Multi-colour trademarks on a 34×24 card, so size them on the height and let the width follow.",
  },
  {
    slug: "app",
    title: "App",
    importPath: "jenosizeui/icons/app",
    entries: iconsOf(appIcons),
    tileClass: "size-6",
    blurb: 'Product and social marks — the logos you sign in with. Most take tone="mono" for a flat single-colour cut.',
  },
  {
    slug: "integration",
    title: "Integration",
    importPath: "jenosizeui/icons/integration",
    entries: iconsOf(integrationIcons),
    tileClass: "size-6",
    blurb:
      "The tools an app connects TO. Separate from App because Untitled UI ships Figma and GitHub in both sets — the family prefix is what keeps them apart.",
  },
  {
    slug: "flag",
    title: "Flag",
    importPath: "jenosizeui/icons/flag",
    entries: iconsOf(flagIcons),
    // Flags are 4:3 or 1:1 depending on the shape, so height only again.
    tileClass: "h-5 rounded-xs",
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
          leading={<SearchLgIcon />}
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

/* The file family is ONE component with a closed `type` union, not per-icon exports — 50 small marks
 * do not justify 50 modules, and upstream holds them all internally anyway. So it gets its own grid
 * keyed by `type` rather than by export name. */
function FileGrid() {
  const [query, setQuery] = React.useState("");
  const [tone, setTone] = React.useState<"color" | "mono" | "solid">("color");
  const [selected, setSelected] = React.useState<FileIconType | null>(null);

  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return FILE_ICON_TYPES.filter((t) => !q || t.includes(q));
  }, [query]);

  const chosen = selected && matches.includes(selected) ? selected : (matches[0] ?? null);

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-sm text-tertiary">
        File-format marks. One component with a closed <code className="font-mono text-xs">type</code> union — a typo is a compile error, not a blank box.
      </p>

      <div className="flex items-center gap-3">
        <Input
          label="Search"
          placeholder="Filter 52 formats…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leading={<SearchLgIcon />}
          className="max-w-72"
        />
        <Tabs
          variant="pill"
          size="sm"
          className="mt-6 shrink-0"
          value={tone}
          onValueChange={(v) => setTone(v as typeof tone)}
          items={[
            { value: "color", label: "color" },
            { value: "mono", label: "mono" },
            { value: "solid", label: "solid" },
          ]}
        />
      </div>

      {chosen ? (
        <CodeBlock
          code={`import { FileTypeIcon } from "jenosizeui/icons/file";\n\n<FileTypeIcon type="${chosen}"${tone === "color" ? "" : ` tone="${tone}"`} className="size-10" />`}
        />
      ) : null}

      <Card variant="outlined" padding="md">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1">
          {matches.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelected(type)}
              title={type}
              className={[
                "flex cursor-pointer flex-col items-center gap-2 rounded-lg px-2 py-3 transition",
                "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
                type === chosen ? "bg-brand-primary" : "hover:bg-ghost-hover",
              ].join(" ")}
            >
              <FileTypeIcon type={type} tone={tone} className="size-8" />
              <span className="w-full truncate text-center font-mono text-[10px] leading-tight text-tertiary">{type}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function IconsPage() {
  const total = FAMILIES.reduce((n, f) => n + f.entries.length, 0) + FILE_ICON_TYPES.length;

  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Icons"
        description={
          <>
            {total.toLocaleString("en")} icons across six families, each on its own subpath so a second source could join later without renaming anything. Click
            a tile for its import line. Importing one icon ships one icon — the whole family stays out of your bundle.
          </>
        }
        importLine='import { SearchLgIcon } from "jenosizeui/icons"'
      />

      <section className="flex flex-col gap-8">
        <Category
          title="Catalogue"
          description="Every icon the library ships. The core set is referenced from @untitledui/icons rather than copied — the payment, app, integration and flag families are vendored from MIT sources. See docs/icon-policy.md for why the two differ."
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
              label: "File",
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  {FILE_ICON_TYPES.length}
                </Badge>
              ),
              content: () => <FileGrid />,
            },
          ]}
        />
      </section>
    </div>
  );
}
