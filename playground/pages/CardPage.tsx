import * as React from "react";

import {
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  Indicator,
  SURFACE_SHADOWS,
  Switch,
  type CardPadding,
  type CardShadow,
  type CardVariant,
  type PanelDividers,
} from "../../src";
import { AlertTriangleIcon, CreditCardIcon, EllipsisIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const VARIANTS: CardVariant[] = ["outlined", "subtle"];
const PADDINGS: CardPadding[] = ["none", "sm", "md", "lg"];
/** The library-wide rule vocabulary, plus the named off state. */
const DIVIDERS: PanelDividers[] = ["none", "line", "dot", "dashed"];

/* ---------------------------------------------------------------- kitchen sink */

interface Cfg {
  variant: CardVariant;
  shadow: CardShadow;
  padding: CardPadding;
  dividers: PanelDividers;
  title: string;
  description: string;
  leading: boolean;
  trailing: boolean;
  footer: boolean;
  body: string;
}

function buildCardCode(c: Cfg): string {
  const p: string[] = [];
  if (c.variant !== "outlined") p.push(`variant="${c.variant}"`);
  if (c.shadow !== "none") p.push(`shadow="${c.shadow}"`);
  if (c.padding !== "md") p.push(`padding="${c.padding}"`);
  if (c.dividers !== "none") p.push(`dividers="${c.dividers}"`);
  if (c.leading) p.push('leading={<Avatar size="sm" name="Olivia Rhye" />}');
  if (c.title) p.push(`title="${c.title}"`);
  if (c.description) p.push(`description="${c.description}"`);
  if (c.trailing) p.push('trailing={<Badge color="success">Active</Badge>}');
  if (c.footer) p.push('footer={<Button size="sm">Manage plan</Button>}');

  if (p.length === 0) return `<Card>${c.body}</Card>`;
  return [`<Card`, ...p.map((s) => `  ${s}`), `>`, `  ${c.body}`, `</Card>`].join("\n");
}

function CardPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "outlined",
    shadow: "sm",
    padding: "md",
    dividers: "none",
    title: "Team plan",
    description: "Billed annually",
    leading: false,
    trailing: true,
    footer: true,
    body: "Your workspace has 8 members.",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-primary">Playground</h2>
        <p className="text-sm text-tertiary">Every prop, live. Clear the title and description to see the header disappear entirely.</p>
      </div>

      <Card variant="subtle" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[220px] items-center justify-center">
          <Card
            variant={cfg.variant}
            shadow={cfg.shadow}
            padding={cfg.padding}
            dividers={cfg.dividers}
            leading={cfg.leading ? <Avatar size="sm" name="Olivia Rhye" /> : undefined}
            title={cfg.title || undefined}
            description={cfg.description || undefined}
            trailing={cfg.trailing ? <Badge color="success">Active</Badge> : undefined}
            footer={cfg.footer ? <Button size="sm">Manage plan</Button> : undefined}
            className="w-full max-w-sm"
          >
            {cfg.body}
          </Card>
        </Card>

        <ControlPanel>
          <ControlSelect label="Variant" value={cfg.variant} options={VARIANTS} onChange={(v) => set("variant", v)} />
          <ControlSelect
            label="Shadow"
            value={cfg.shadow}
            options={SURFACE_SHADOWS}
            onChange={(v) => set("shadow", v)}
            hint={cfg.variant === "subtle" ? "A well takes the shadow but never the lifted fill — so in dark this changes nothing." : undefined}
          />
          <ControlSelect label="Padding" value={cfg.padding} options={PADDINGS} onChange={(v) => set("padding", v)} />
          <ControlSelect label="Dividers" value={cfg.dividers} options={DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlTextInput label="Title" value={cfg.title} onChange={(v) => set("title", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} />
          <ControlTextInput label="Body" value={cfg.body} onChange={(v) => set("body", v)} />
          <ControlToggle label="Leading avatar" checked={cfg.leading} onChange={(v) => set("leading", v)} />
          <ControlToggle label="Trailing badge" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlToggle label="Footer" checked={cfg.footer} onChange={(v) => set("footer", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildCardCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- category heading */

/* ---------------------------------------------------------------- story: billing */

const BILLING_CODE = `<Card
  dividers="line"
  title="Payment method"
  description="Charged on the 1st of each month"
  trailing={<Button variant="tertiary" size="sm">Edit</Button>}
  footer={<span className="text-sm text-tertiary">Next invoice 1 Sep · $240.00</span>}
>
  <div className="flex items-center gap-3">
    <CreditCardIcon className="size-8 text-fg-quaternary" />
    <div className="flex flex-col">
      <span className="text-sm font-medium text-primary">Visa ending in 4242</span>
      <span className="text-sm text-tertiary">Expires 04/2027</span>
    </div>
  </div>
</Card>`;

function BillingCard() {
  return (
    <Card
      dividers="line"
      title="Payment method"
      description="Charged on the 1st of each month"
      trailing={
        <Button variant="tertiary" size="sm">
          Edit
        </Button>
      }
      footer={<span className="text-sm text-tertiary">Next invoice 1 Sep · $240.00</span>}
      className="w-full max-w-md"
    >
      <div className="flex items-center gap-3">
        <CreditCardIcon className="size-8 text-fg-quaternary" />
        <div className="flex flex-col">
          <span className="text-sm font-medium text-primary">Visa ending in 4242</span>
          <span className="text-sm text-tertiary">Expires 04/2027</span>
        </div>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- story: settings rows */

const SETTINGS_CODE = `const rows = [
  { label: "Comments", on: true },
  { label: "Mentions", on: true },
  { label: "Weekly digest", on: false },
];

{/* padding="none" + a divided list: each row reaches the radius, so the
    Card must clip — it does not do so by default (that would cut off a
    child's focus ring). */}
<Card padding="none" className="w-full max-w-md overflow-hidden">
  <ul className="divide-y divide-border-secondary">
    {rows.map((row) => (
      <li key={row.label} className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="text-sm font-medium text-primary">{row.label}</span>
        <Switch defaultChecked={row.on} aria-label={row.label} />
      </li>
    ))}
  </ul>
</Card>`;

const SETTINGS_ROWS = [
  { label: "Comments", on: true },
  { label: "Mentions", on: true },
  { label: "Weekly digest", on: false },
];

function SettingsCard() {
  return (
    <Card padding="none" className="w-full max-w-md overflow-hidden">
      <ul className="divide-y divide-border-secondary">
        {SETTINGS_ROWS.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm font-medium text-primary">{row.label}</span>
            <Switch defaultChecked={row.on} aria-label={row.label} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------------------------------------------------------------- story: member card */

const MEMBER_CODE = `<Card
  leading={<Avatar size="md" src={olivia} name="Olivia Rhye" />}
  title="Olivia Rhye"
  description="olivia@example.com"
  trailing={<Badge seamless>Owner</Badge>}
  footer={<Button variant="secondary" size="sm">Message</Button>}
/>`;

/* ---------------------------------------------------------------- page */

export function CardPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Card"
        description="The in-flow panel surface — one recipe for every bordered/rounded box in the document flow. Flat like Dialog: title/description/leading/trailing/footer props plus a children body, and no compound parts."
        importLine='import { Card } from "jenosize-ui"'
      />

      <CardPlayground />

      {/* ── stories ─────────────────────────────────────────────────────────── */}
      <Category title="In context" description="What a Card is actually for — a bounded region of related content, with its own header and actions." />

      <ExampleBlock
        hero
        title="A billing card"
        description="The whole API in one shape: header (title + description + a trailing action), body, footer — with `dividers` fencing the chrome off from the content."
        code={BILLING_CODE}
      >
        <BillingCard />
      </ExampleBlock>

      <ExampleBlock
        title='Full-bleed content — padding="none"'
        description="A divided list has to reach the radius, so the Card hands ALL spacing to the rows and the call site clips."
        code={SETTINGS_CODE}
      >
        <SettingsCard />
      </ExampleBlock>

      <ExampleBlock
        title="Header slots"
        description="`leading` and `trailing` take the caller's own nodes — an Avatar, a Badge, a menu trigger — and never aria-hide them, so a count chip stays announced."
        code={MEMBER_CODE}
      >
        <Card
          leading={<Avatar size="md" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />}
          title="Olivia Rhye"
          description="olivia@example.com"
          trailing={<Badge seamless>Owner</Badge>}
          footer={
            <Button variant="secondary" size="sm">
              Message
            </Button>
          }
          className="w-full max-w-md"
        />
      </ExampleBlock>

      {/* ── behavioral ──────────────────────────────────────────────────────── */}
      <Category title="Behaviour" description="The things a variant grid never shows." />

      <ExampleBlock
        title="No chrome ⇒ purely a box"
        description="With no title/description/leading/trailing/footer, the Card imposes no display and no gap — so the caller's own layout className governs its children directly. That is what lets a control panel be a `grid`."
        code={`{/* chrome present — the Card owns a flex-col stack */}
<Card title="Stacked" footer={<Button size="sm">Go</Button>}>
  Body sits between the header and the footer.
</Card>

{/* no chrome — the caller's grid applies to the children */}
<Card variant="subtle" className="grid grid-cols-2 gap-4">
  <div className="text-sm text-primary">Left</div>
  <div className="text-sm text-primary">Right</div>
</Card>`}
      >
        <div className="grid w-full gap-4 md:grid-cols-2">
          <Card title="Stacked" footer={<Button size="sm">Go</Button>}>
            Body sits between the header and the footer.
          </Card>
          <Card variant="subtle" className="grid grid-cols-2 gap-4">
            <div className="text-sm text-primary">Left</div>
            <div className="text-sm text-primary">Right</div>
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Overflow — a long title keeps its neighbours"
        description="The text column is `min-w-0`, so an unbroken title wraps inside its own column instead of pushing the trailing slot out of the card."
        code={`<Card
  title="Q3-reconciliation-and-year-end-adjustments-final-v4"
  description="Uploaded by Olivia Rhye"
  trailing={<Badge color="warning">Pending</Badge>}
/>`}
      >
        <Card
          title="Q3-reconciliation-and-year-end-adjustments-final-v4"
          description="Uploaded by Olivia Rhye"
          trailing={<Badge color="warning">Pending</Badge>}
          className="w-full max-w-sm"
        />
      </ExampleBlock>

      <ExampleBlock
        title="Empty — a Card is a frame, not content"
        description="`Callout` deliberately ships no surface of its own, because the frame belongs to whatever hosts it. That host is a Card."
        code={`<Card padding="none">
  <Callout
    size="sm"
    icon={<AlertTriangleIcon />}
    title="Nothing to reconcile"
    description="New transactions will appear here."
  />
</Card>`}
      >
        <Card padding="none" className="w-full max-w-md">
          <Callout size="sm" icon={<AlertTriangleIcon />} title="Nothing to reconcile" description="New transactions will appear here." />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Nesting — a `subtle` well inside a lifted card"
        description="A well inside a card recedes; a second lifted card inside a lifted one just reads as a mistake. Nest the fill, not the shadow."
        code={`<Card shadow="sm" title="Deployment" description="main @ 4f2a19c">
  <Card variant="subtle" padding="sm">
    <span className="font-mono text-xs text-tertiary">
      build succeeded in 42s
    </span>
  </Card>
</Card>`}
      >
        <Card shadow="sm" title="Deployment" description="main @ 4f2a19c" className="w-full max-w-md">
          <Card variant="subtle" padding="sm">
            <span className="font-mono text-xs text-tertiary">build succeeded in 42s</span>
          </Card>
        </Card>
      </ExampleBlock>

      {/* ── reference ───────────────────────────────────────────────────────── */}
      <Category
        title="Reference"
        description="Every variant, shadow step and padding, plus the header/footer permutations. Flip each block to dark with the toolbar."
      />

      <ExampleBlock
        title="Variants"
        description="outlined (default) · subtle. Edge + fill only — the lift is its own prop. Both ring the edge, and each has its OWN fill, so no two cards ever paint the same box. Flip to dark: outlined sits flush with the page, subtle steps down to pure black."
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <Card variant="outlined" title="outlined" description="Flush with the page." />
          <Card variant="subtle" title="subtle" description="A sunken well." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Shadow"
        description="none (default) · xs · sm · md · lg · xl · 2xl — the design system's published scale, straight off theme.css's --shadow-*. Any step but `none` ALSO raises the fill one stop, and flipping to dark is the reason: a black shadow at 3–18% opacity composites to a 1/255 step there, so in dark the fill is the entire lift and every card below draws the identical shadow — nothing."
      >
        <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SURFACE_SHADOWS.map((s) => (
            <Card key={s} shadow={s}>
              <span className="text-sm font-medium text-primary">shadow=&quot;{s}&quot;</span>
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Shadow on a `subtle` well"
        description="A well takes the box-shadow but keeps its own fill — giving it the lifted one would render it as an `outlined` card, which is the one-box-drawn-twice defect the split exists to prevent. So in dark these are all the same card."
      >
        <div className="grid w-full gap-6 sm:grid-cols-3">
          {(["none", "sm", "lg"] as const).map((s) => (
            <Card key={s} variant="subtle" shadow={s}>
              <span className="text-sm font-medium text-primary">subtle · shadow=&quot;{s}&quot;</span>
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="Padding" description="none (p-0) · sm (p-3) · md (p-4, default) · lg (p-6). The gutter scales; the type never does.">
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PADDINGS.map((p) => (
            <Card key={p} variant="outlined" padding={p}>
              <span className="text-sm font-medium text-primary">padding=&quot;{p}&quot;</span>
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Dividers"
        description="Off by default. On, each rule bleeds to the radius and the chrome keeps a tighter gutter than the gap between rows."
      >
        <div className="grid w-full gap-4 md:grid-cols-2">
          <Card title="Without dividers" description="Proximity alone groups the rows." footer={<Button size="sm">Save</Button>}>
            The body sits in the middle.
          </Card>
          <Card dividers="line" title="With dividers" description="Each rule reaches the radius." footer={<Button size="sm">Save</Button>}>
            The body sits in the middle.
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Header and footer permutations"
        description="Every slot is independent — the header renders for any one of the four, the footer for its own."
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card title="Title only" />
          <Card title="Title" description="and a description" />
          <Card leading={<Indicator color="success" />} title="With leading" />
          <Card title="With trailing" trailing={<Badge color="brand">New</Badge>} />
          <Card trailing={<EllipsisIcon className="size-5 text-fg-quaternary" />}>Trailing with no title.</Card>
          <Card footer={<Button size="sm">Footer only</Button>}>No header at all.</Card>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Body-only" description="The bare surface — no chrome, no imposed layout. This is what most callers reach for.">
        <div className="grid w-full gap-4 sm:grid-cols-2">
          {VARIANTS.map((v) => (
            <Card key={v} variant={v}>
              <span className="text-sm text-primary">A plain {v} box.</span>
            </Card>
          ))}
        </div>
      </ExampleBlock>
    </div>
  );
}
