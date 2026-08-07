import * as React from "react";

import { Badge, Card } from "../../src";
import { COUNTS, RAMPS, ROLES, type TokenGroup, type TokenRow } from "../foundations/tokens.generated";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

/* NOT ONE ROLE NAME, HEX OR COUNT IS SPELLED IN THIS FILE. Everything comes from
 * `../foundations/tokens.generated`, which `pnpm tokens` derives from `src/styles/theme.css`.
 *
 * That is not tidiness. A stale DOC is wrong in one place; a stale PAGE renders the token LIVE,
 * painted by the real cascade, right beside a hand-typed value — so the reader sees a purple swatch
 * labelled with a teal hex and cannot tell which one is lying. It also makes this page immune to a
 * token rename: there is no name here for one to break. */

/** Module-level: `SectionNav`'s IntersectionObserver depends on `[sections]` and would re-subscribe
 *  on every render if this were inline. */
const SECTIONS = [
  { id: "tiers", label: "The three tiers" },
  { id: "explorer", label: "Explorer" },
  { id: "themes", label: "Both themes" },
  { id: "rebrand", label: "Rebranding" },
  { id: "reference", label: "Reference" },
] as const;

type Tier = "ramps" | "roles";

/* ── A swatch is painted by an inline `var()`, NEVER by an interpolated class ──────────────────
 *
 * Tailwind v4 scans SOURCE TEXT, so `className={`bg-${row.role}`}` compiles to nothing at all — no
 * error, no warning, an unstyled div. The `var()` form is not a workaround, it is the better
 * mechanism: it resolves against the element's OWN inherited value, so ONE component renders
 * correctly in both the light and the dark column with no duplication.
 *
 * No fill utility on the tile, deliberately: corner + edge + a `bg-*` fill is the three-ingredient
 * hand-rolled-surface shape `pnpm surface:check` bans, and the tile carries its colour inline. */
function Swatch({ token, className }: { token: string; className?: string }) {
  return <span className={className ?? "size-10 shrink-0 rounded-md ring-1 ring-secondary ring-inset"} style={{ background: `var(--${token})` }} />;
}

function Mono({ children }: { children: React.ReactNode }) {
  return <code className="font-mono text-xs text-tertiary">{children}</code>;
}

function RowLine({ row }: { row: TokenRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Swatch token={row.name} className="size-8 shrink-0 rounded-md ring-1 ring-secondary ring-inset" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-mono text-xs text-primary">{row.role}</span>
        <span className="truncate font-mono text-xs text-quaternary">
          {row.light.hex}
          {row.dark ? ` · ${row.dark.hex}` : ""}
        </span>
      </div>
    </div>
  );
}

function GroupGrid({ group }: { group: TokenGroup }) {
  return (
    <Card variant="outlined" padding="md" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-primary">{group.label}</h3>
        <Badge size="sm" color="neutral">
          {String(group.rows.length)}
        </Badge>
      </div>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {group.rows.map((row) => (
          <RowLine key={row.name} row={row} />
        ))}
      </div>
    </Card>
  );
}

/* ── The kitchen-sink explorer ─────────────────────────────────────────────────────────────── */

const TIER_OPTIONS = [
  { value: "roles", label: "Semantic roles" },
  { value: "ramps", label: "Primitive ramps" },
] as const;

/** Real usage, not this page's own machinery — `snippet:check` rejects a snippet naming a const the
 *  reader cannot import, and `ROLES` / `RAMPS` are exactly that. */
const EXPLORER_CODE = `// Components consume the SEMANTIC layer only — never a ramp stop.
<div className="bg-primary text-primary ring-1 ring-secondary ring-inset">
  <p className="text-tertiary">Supporting copy</p>
</div>

// The primitive ramps are the value source. A component naming one fails
// \`pnpm check:components\` and eslint both.`;

function Explorer() {
  const [tier, setTier] = React.useState<Tier>("roles");
  const groups = tier === "roles" ? ROLES : RAMPS;
  return (
    <StoryPlayground
      title="Token explorer"
      description="Every declared token, live. The swatch is painted by the token itself, so it cannot disagree with its label."
      layout="stack"
      bareStage
      preview={
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <GroupGrid key={g.label} group={g} />
          ))}
        </div>
      }
      controls={
        <Field label="Tier">
          <SegmentedControl aria-label="Tier" value={tier} options={TIER_OPTIONS} onChange={(v) => setTier(v)} />
        </Field>
      }
      footer={<CodeBlock code={EXPLORER_CODE} />}
    />
  );
}

/* ── Both themes, side by side ─────────────────────────────────────────────────────────────── */

/** The roles most worth seeing flip. Chosen by POSITION in the generated model, never by name — the
 *  first group is the surfaces and the second the type layer, so this survives a rename. */
const FLIP_ROWS: readonly TokenRow[] = [...(ROLES[0]?.rows ?? []).slice(0, 6), ...(ROLES[1]?.rows ?? []).slice(0, 4)];

function ThemeColumn({ scope, label }: { scope: string; label: string }) {
  return (
    <Card variant="outlined" padding="md" className={`${scope} flex flex-col gap-3`}>
      <span className="text-xs font-semibold tracking-wide text-tertiary uppercase">{label}</span>
      {FLIP_ROWS.map((row) => (
        <RowLine key={row.name} row={row} />
      ))}
    </Card>
  );
}

/* ── The page ──────────────────────────────────────────────────────────────────────────────── */

export function ColorsPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Colors"
        description="A three-tier contract: primitive ramps feed semantic roles, and only the middle tier is public. Every value on this page is generated from theme.css — nothing here is typed by hand."
        importLine={'@import "jenosize-ui/theme.css"'}
      />
      <SectionNav sections={SECTIONS} />

      <section id="tiers" className="scroll-mt-28">
        <Category
          title="The three tiers"
          description="A component may only ever name the middle one. That single rule is what makes dark mode, rebranding and the contrast gate all work from one place."
          divider="bottom"
        />
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <Card variant="outlined" padding="md" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-primary">1 · Primitive ramps</h3>
            <p className="text-sm text-tertiary">
              Tailwind&rsquo;s stock palette plus one declared brand ramp — <Mono>{String(COUNTS.primitives)}</Mono> stops. Mode-invariant by construction: the
              dark block overrides none of them. Touch these only to rebrand.
            </p>
          </Card>
          <Card variant="outlined" padding="md" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-primary">2 · Semantic roles</h3>
            <p className="text-sm text-tertiary">
              <Mono>{String(COUNTS.roles)}</Mono> roles — the only tier a component may name. <Mono>{String(COUNTS.themeConstant)}</Mono> are theme-constant on
              purpose, declared by absence from the dark block plus an allowlist entry the contrast gate enforces.
            </p>
          </Card>
          <Card variant="outlined" padding="md" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-primary">3 · Property mirrors</h3>
            <p className="text-sm text-tertiary">
              A second, property-scoped layer carrying no values at all — it exists so a surface reads <Mono>bg-primary</Mono> rather than the stuttering{" "}
              <Mono>bg-bg-primary</Mono>. Both spellings stay valid.
            </p>
          </Card>
        </div>
      </section>

      <section id="explorer" className="scroll-mt-28">
        <Explorer />
      </section>

      <section id="themes" className="scroll-mt-28">
        <Category
          title="Both themes at once"
          description="Dark mode re-points roles at different stops; it never moves a ramp. Each column below states its own theme, so this reads correctly whichever theme the page itself is in."
        />
        <div className="mt-6">
          <ExampleBlock
            title="Light and dark, side by side"
            description="The left column carries `.jz-light`, the right `.dark`. A token page cannot rely on the page's own theme: `@theme` compiles to `:root`, and there is no `.light` rule — so without a generated counter-class a light column nested in a dark page renders dark, and the baseline is written without complaint."
            code={`// Each column declares its own theme. \`scheme-*\` keeps native chrome
// (scrollbars, caret, autofill) matching inside the column.
<div className="grid gap-4 sm:grid-cols-2">
  <Card className="jz-light scheme-light" padding="md">…</Card>
  <Card className="dark scheme-dark" padding="md">…</Card>
</div>`}
          >
            <div className="grid w-full gap-4 sm:grid-cols-2">
              <ThemeColumn scope="jz-light scheme-light" label="Light" />
              <ThemeColumn scope="dark scheme-dark" label="Dark" />
            </div>
          </ExampleBlock>
        </div>
      </section>

      <section id="rebrand" className="scroll-mt-28">
        <Category
          title="Rebranding is one ramp"
          description="Because dark mode re-points roles rather than shifting the ramp, replacing the brand stops moves both themes at once — no per-theme edit, and no role to re-check."
        />
        <div className="mt-6">
          <ExampleBlock
            title="Override the brand ramp on a subtree"
            description="The same override in `:root` after the library's stylesheet rebrands the whole app. Setting a custom property in `style` needs an explicit cast — TypeScript rejects the object literal without one."
            code={`// A custom property in \`style\` needs the cast — \`Properties<…>\` has no index
// signature, so TS rejects the literal without it. Reading one does not.
<div style={{ "--color-brand-600": "#0f766e" } as React.CSSProperties}>
  <Button>Inherits the new brand</Button>
</div>`}
          >
            <div className="flex w-full flex-wrap items-center gap-6">
              {RAMPS.map((ramp) => (
                <div key={ramp.label} className="flex items-center gap-1">
                  {ramp.rows.map((row) => (
                    <Swatch key={row.name} token={row.name} className="size-8 rounded-md ring-1 ring-secondary ring-inset" />
                  ))}
                </div>
              ))}
            </div>
          </ExampleBlock>
        </div>
      </section>

      <section id="reference" className="scroll-mt-28">
        <Category title="Reference" description="Every declared token, both themes. A dash in the dark column means the role is theme-constant on purpose." />
        <div className="mt-6 flex flex-col gap-8">
          {[...RAMPS, ...ROLES].map((group) => (
            <div key={group.label} className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-primary">{group.label}</h3>
              <Card padding="none" className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left">
                  <thead>
                    <tr className="border-b border-secondary">
                      {["", "Token", "Light", "Dark", "Authored"].map((h) => (
                        <th key={h} className="px-3 py-2 text-xs font-semibold text-tertiary">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.name} className="border-b border-tertiary last:border-0">
                        <td className="py-1.5 pl-3">
                          <Swatch token={row.name} className="size-6 rounded-sm ring-1 ring-secondary ring-inset" />
                        </td>
                        <td className="px-3 py-1.5 font-mono text-xs text-primary">{row.role}</td>
                        <td className="px-3 py-1.5 font-mono text-xs text-tertiary">{row.light.hex}</td>
                        <td className="px-3 py-1.5 font-mono text-xs text-tertiary">{row.dark ? row.dark.hex : "—"}</td>
                        <td className="px-3 py-1.5 font-mono text-xs text-quaternary">{row.light.authored}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
