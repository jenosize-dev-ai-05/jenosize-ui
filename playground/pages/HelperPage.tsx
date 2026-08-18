import * as React from "react";

import { BarChart, Card, PieChart, token } from "../../src";
import { RAMPS, ROLES } from "../foundations/tokens.generated";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

import type { ColorToken } from "../../src";

/* Not one token name is typed into this file. `RAMPS`/`ROLES` come from
 * `../foundations/tokens.generated`, which `pnpm tokens` derives from `src/styles/theme.css` — the
 * same file `ColorToken` itself is generated from. That is what keeps this page honest across a
 * retune: a swatch here is painted by the real cascade beside its real name, so a stale page would
 * contradict itself rather than quietly lie. */

const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "capabilities", label: "Capabilities" },
  { id: "why", label: "Why it's built this way" },
  { id: "reference", label: "Reference" },
];

/** Every legal `token()` argument, in theme.css order — ramps first, then the semantic roles. */
const ALL_TOKENS: readonly string[] = [...RAMPS, ...ROLES].flatMap((g) => g.rows.map((r) => r.role));

/** A handful of representative names for the picker, so the select is usable rather than 127 long. */
const PICKS = ALL_TOKENS.filter((n) =>
  /^(utility-(brand|blue|green|amber|red|neutral)-600|brand-\d00|bg-primary|bg-sunken|text-primary|border-strong|focus-ring)$/.test(n)
);

/* ------------------------------------------------------------- 1 · playground */

function KitchenSink() {
  const [name, setName] = React.useState<string>(PICKS[0] ?? "brand-500");
  const value = token(name as ColorToken);

  return (
    <section id="playground" className="flex scroll-mt-28 flex-col gap-6">
      <Category divider="bottom" title="Playground" description="Pick a token; the swatch is painted by the string the function returns." />

      <StoryPlayground
        title="token()"
        description="A house colour as a CSS value. The argument is a generated union of every --color-* property theme.css declares, so a typo is a compile error rather than an unpainted element."
        preview={
          <div className="flex items-center gap-4">
            <span className="size-16 shrink-0 rounded-lg ring-1 ring-secondary ring-inset" style={{ background: value }} />
            <code className="font-mono text-xs text-tertiary">{value}</code>
          </div>
        }
        controls={
          <ControlPanel>
            <ControlSelect
              label="name"
              value={name}
              options={PICKS.map((n) => ({ value: n, label: n }))}
              onChange={setName}
              hint="Every --color-* role theme.css declares is legal."
            />
          </ControlPanel>
        }
        footer={<CodeBlock code={`import { token } from "jenosize-ui";\n\ntoken("${name}"); // → "${value}"`} />}
      />
    </section>
  );
}

/* ------------------------------------------------------------- 2 · capabilities */

const CHART_CODE = `import { BarChart, token } from "jenosize-ui";

const ROWS = [
  { month: "Jan", visits: 186, signups: 80, trials: 44 },
  { month: "Feb", visits: 305, signups: 200, trials: 96 },
  { month: "Mar", visits: 237, signups: 120, trials: 61 },
];

{/* a house palette — every entry checked at compile time */}
<BarChart
  data={ROWS}
  x="month"
  series={[
    { key: "visits", label: "Visits" },
    { key: "signups", label: "Signups" },
    { key: "trials", label: "Trials" },
  ]}
  palette={[token("utility-blue-600"), token("utility-green-600"), token("utility-amber-600")]}
  legend="bottom"
  aria-label="Traffic"
/>

{/* someone else's brand — a hex is just as valid, and the list is as long as you make it */}
<BarChart
  data={ROWS}
  x="month"
  series={[
    { key: "visits", label: "Visits" },
    { key: "signups", label: "Signups" },
    { key: "trials", label: "Trials" },
  ]}
  palette={["#e11d48", "#0ea5e9", "#f59e0b"]}
  legend="bottom"
  aria-label="Traffic"
/>`;

const ROWS = [
  { month: "Jan", visits: 186, signups: 80, trials: 44 },
  { month: "Feb", visits: 305, signups: 200, trials: 96 },
  { month: "Mar", visits: 237, signups: 120, trials: 61 },
];

const SERIES = [
  { key: "visits", label: "Visits" },
  { key: "signups", label: "Signups" },
  { key: "trials", label: "Trials" },
] as const;

const NINE_CODE = `import { PieChart } from "jenosize-ui";

{/* nine slices, nine colours. The palette used to be a closed union of six hues, so this
    was unreachable by any prop — the seventh slice wore the first one's colour. */}
<PieChart
  data={[
    { label: "Direct", value: 200 },
    { label: "Organic", value: 350 },
    { label: "Referral", value: 100 },
    { label: "Social", value: 120 },
    { label: "Email", value: 90 },
    { label: "Affiliate", value: 70 },
    { label: "Paid", value: 140 },
    { label: "Events", value: 55 },
    { label: "Other", value: 40 },
  ]}
  palette={["#e11d48", "#0ea5e9", "#16a34a", "#f59e0b", "#8b5cf6", "#14b8a6", "#ec4899", "#64748b", "#a16207"]}
  legend="right"
  aria-label="Traffic by source"
/>`;

const NINE_SLICES = [
  { label: "Direct", value: 200 },
  { label: "Organic", value: 350 },
  { label: "Referral", value: 100 },
  { label: "Social", value: 120 },
  { label: "Email", value: 90 },
  { label: "Affiliate", value: 70 },
  { label: "Paid", value: 140 },
  { label: "Events", value: 55 },
  { label: "Other", value: 40 },
];

const NINE_PALETTE = ["#e11d48", "#0ea5e9", "#16a34a", "#f59e0b", "#8b5cf6", "#14b8a6", "#ec4899", "#64748b", "#a16207"];

const HOUSE_PALETTE = [token("utility-blue-600"), token("utility-green-600"), token("utility-amber-600")];

const BRAND_PALETTE = ["#e11d48", "#0ea5e9", "#f59e0b"];

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card padding="sm">
      <p className="text-xs font-medium text-quaternary">{label}</p>
      {children}
    </Card>
  );
}

function Capabilities() {
  return (
    <section id="capabilities" className="flex scroll-mt-28 flex-col gap-8">
      <Category divider="bottom" title="Capabilities" description="Where a colour has to be a value rather than a class." />

      <ExampleBlock
        title="A chart palette"
        description="The one place in the library that takes colours as data. A house palette and a caller's own brand are the same prop — `token()` is only how you spell the first kind without hand-writing `var(--color-…)`."
        code={CHART_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Cell label="palette from token()">
            <BarChart data={ROWS} x="month" series={SERIES} palette={HOUSE_PALETTE} legend="bottom" height={200} aria-label="house palette" />
          </Cell>
          <Cell label="palette from hexes">
            <BarChart data={ROWS} x="month" series={SERIES} palette={BRAND_PALETTE} legend="bottom" height={200} aria-label="brand palette" />
          </Cell>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="As long as you make it"
        description="Nine slices, nine distinct colours. The palette was a closed union of six hues until the colour stopped travelling as a Tailwind class, so this was unreachable by any prop — the seventh slice wore the first one's colour and the component logged a warning about it."
        code={NINE_CODE}
      >
        <PieChart data={NINE_SLICES} palette={NINE_PALETTE} legend="right" size="sm" aria-label="Traffic by source" />
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------- 3 · why */

const WHY_CODE = `// A typo is a compile error, not an unpainted element.
token("utility-blue-600"); // ✓ "var(--color-utility-blue-600)"
token("utility-pink-600"); // ✗ theme.css declares no pink

// What it cannot catch — which is exactly why it exists:
"var(--color-utility-pink-600)"; /* token-ok: the sample's whole point — this token does not exist */ // valid CSS, invalid at computed-value time,
                                 // so the element silently keeps its inherited colour`;

function Why() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-8">
      <Category divider="bottom" title="Why it's built this way" description="One decision, and it is about failure modes." />

      <ExampleBlock
        title="The union is generated, not hand-written"
        /* token-ok: prose about the hazard — `--color-nope` is the canonical name that does NOT exist */
        description="`var(--color-nope)` is perfectly valid CSS. It does not throw, does not warn and fails no gate — the declaration is invalid at computed-value time and the element keeps its INHERITED colour. That is the same silent-failure shape as an undeclared Tailwind class, so it gets the same answer: the vocabulary is ours, so it is a type. `src/lib/token.generated.ts` is emitted from theme.css by `pnpm tokens` and gated by `pnpm tokens:check`."
        code={WHY_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <Cell label="declared — paints">
            <span className="block h-10 rounded-md ring-1 ring-secondary ring-inset" style={{ background: token("utility-blue-600") }} />
          </Cell>
          <Cell label="undeclared — inherits, silently">
            {/* token-ok: the demo IS the silent failure — this swatch must render an undeclared token
                so a reader can see it not paint. `token()` could not express it, which is the lesson. */}
            <span className="block h-10 rounded-md ring-1 ring-secondary ring-inset" style={{ background: "var(--color-utility-pink-600)" }} />
          </Cell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------- 4 · reference */

const REFERENCE_CODE = `import { token } from "jenosize-ui";
// or, as its own entry point:
import { token } from "jenosize-ui/helper";

token("bg-primary"); // "var(--color-bg-primary)" — the --color- prefix is implied
token("brand-500"); // primitive ramp stops are legal too
token("neutral-950"); // ✗ Tailwind's stock palette is NOT declared in @theme`;

function Reference() {
  return (
    <section id="reference" className="flex scroll-mt-28 flex-col gap-8">
      <Category divider="bottom" title="Reference" description="Every name the union holds, grouped as theme.css declares them." />

      <ExampleBlock title="Import" code={REFERENCE_CODE}>
        <p className="text-sm text-tertiary">
          {ALL_TOKENS.length} names. Colours only — a radius or a shadow lives under a different property prefix and would need its own helper.
        </p>
      </ExampleBlock>

      <div className="flex flex-col gap-4">
        {[...RAMPS, ...ROLES].map((group) => (
          <Card key={group.label} padding="sm">
            <p className="text-xs font-medium text-quaternary">{group.label}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {group.rows.map((row) => (
                <span key={row.name} className="flex items-center gap-1.5 rounded-md px-1.5 py-1 ring-1 ring-secondary ring-inset">
                  <span className="size-4 shrink-0 rounded-sm ring-1 ring-secondary ring-inset" style={{ background: `var(--${row.name})` }} />
                  <code className="font-mono text-xs text-tertiary">{row.role}</code>
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function HelperPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Helpers"
        description="The small non-component utilities the library exports. Today that is token() — a house colour as a CSS value, for the few places that take a colour rather than a class."
        importLine={'import { token } from "jenosize-ui";'}
      />
      <SectionNav sections={SECTIONS} />
      <KitchenSink />
      <Capabilities />
      <Why />
      <Reference />
    </div>
  );
}
