import { ArrowDown, ArrowUp, Check, Globe, Plus, Sparkles, Star, Zap } from "lucide-react";
import * as React from "react";

import { Badge, BadgeGroup, Button } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { BadgeColor, BadgeShape, BadgeSize, BadgeVariant } from "../../src";

/* ---------------------------------------------------------------- shared data */

/** The 5 feedback colors — available in every variant. */
const FEEDBACK_COLORS = ["gray", "brand", "success", "warning", "error"] as const;
/** The categorical (utility) colors — soft-only (subtle / modern). */
const UTILITY_COLORS = ["blue", "indigo", "purple", "pink", "orange", "teal"] as const;
const ALL_COLORS = [...FEEDBACK_COLORS, ...UTILITY_COLORS] as const;
/** The fill variants that take any of the 5 feedback colors. */
const FILL_VARIANTS = ["subtle", "solid", "outline"] as const;

const VARIANT_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
  { value: "modern", label: "Modern" },
] as const;

const SHAPE_OPTIONS = [
  { value: "badge", label: "Badge" },
  { value: "pill", label: "Pill" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

/** Per-color status label for the dot examples (status is reinforced by text, never color alone). */
const STATUS_LABEL: Record<(typeof FEEDBACK_COLORS)[number], string> = {
  gray: "Inactive",
  brand: "New",
  success: "Active",
  warning: "Pending",
  error: "Failed",
};

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;
const flag = (cc: string) => `https://flagcdn.com/w40/${cc}.png`;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------- playground */

type Cfg = {
  color: BadgeColor;
  variant: BadgeVariant;
  shape: BadgeShape;
  size: BadgeSize;
  dot: boolean;
  leadingIcon: boolean;
  image: boolean;
  trailingIcon: boolean;
  dismiss: boolean;
  label: string;
};

function buildBadgeCode(c: Cfg): string {
  const p: string[] = [];
  if (c.color !== "gray") p.push(`color="${c.color}"`);
  if (c.variant !== "subtle") p.push(`variant="${c.variant}"`);
  if (c.shape !== "badge") p.push(`shape="${c.shape}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.leadingIcon) p.push("leadingIcon={<Check />}");
  else if (c.image) p.push('imageSrc="/avatar.jpg"');
  else if (c.dot) p.push("dot");
  if (c.trailingIcon) p.push("trailingIcon={<ArrowUp />}");
  if (c.dismiss) p.push('onDismiss={() => {}} dismissLabel="Remove badge"');
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
  if (!c.label && c.leadingIcon && !c.trailingIcon && !c.dismiss) return `<Badge${attrs} />`;
  return `<Badge${attrs}>${c.label || "Label"}</Badge>`;
}

function BadgePlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    color: "gray",
    variant: "subtle",
    shape: "badge",
    size: "md",
    dot: false,
    leadingIcon: false,
    image: false,
    trailingIcon: false,
    dismiss: false,
    label: "Label",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const iconOnly = !cfg.label && cfg.leadingIcon && !cfg.trailingIcon && !cfg.dismiss;

  const preview = (
    <Badge
      color={cfg.color}
      variant={cfg.variant}
      shape={cfg.shape}
      size={cfg.size}
      dot={cfg.dot}
      leadingIcon={cfg.leadingIcon ? <Check /> : undefined}
      imageSrc={cfg.image && !cfg.leadingIcon ? photo(1) : undefined}
      trailingIcon={cfg.trailingIcon ? <ArrowUp /> : undefined}
      onDismiss={cfg.dismiss ? () => set("dismiss", false) : undefined}
      dismissLabel="Remove badge"
    >
      {iconOnly ? undefined : cfg.label || "Label"}
    </Badge>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Badge playground</h3>
        <p className="text-sm text-fg-muted">Configure one badge and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <ControlSelect label="Color" value={cfg.color} options={ALL_COLORS} onChange={(v) => set("color", v)} />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlToggle label="Dot" checked={cfg.dot} onChange={(v) => set("dot", v)} />
          <ControlToggle label="Leading icon" checked={cfg.leadingIcon} onChange={(v) => set("leadingIcon", v)} />
          <ControlToggle label="Image" checked={cfg.image} onChange={(v) => set("image", v)} />
          <ControlToggle label="Trailing icon" checked={cfg.trailingIcon} onChange={(v) => set("trailingIcon", v)} />
          <ControlToggle label="Dismissible" checked={cfg.dismiss} onChange={(v) => set("dismiss", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildBadgeCode(cfg)} />
      <p className="text-xs text-fg-muted">
        The categorical colors (blue · indigo · purple · pink · orange · teal) are soft-only — pick <code>subtle</code> or <code>modern</code>; pairing them
        with <code>solid</code>/<code>outline</code> logs a dev warning and falls back to subtle. Leading slots are exclusive (icon &gt; image &gt; dot); clear
        the label with a leading icon on to get the icon-only square chip.
      </p>
    </section>
  );
}

/* ---------------------------------------------------------------- dismissible (interactive) */

type Tag = { id: string; label: string; color: BadgeColor };

const INITIAL_TAGS: Tag[] = [
  { id: "design", label: "Design", color: "gray" },
  { id: "engineering", label: "Engineering", color: "brand" },
  { id: "research", label: "Research", color: "success" },
  { id: "marketing", label: "Marketing", color: "warning" },
  { id: "ops", label: "Ops", color: "error" },
];

function DismissibleFilters() {
  const [tags, setTags] = React.useState<Tag[]>([...INITIAL_TAGS]);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        {tags.length > 0 ? (
          tags.map((t) => (
            <Badge
              key={t.id}
              color={t.color}
              shape="pill"
              onDismiss={() => setTags((prev) => prev.filter((x) => x.id !== t.id))}
              dismissLabel={`Remove ${t.label} filter`}
              data-fidelity={t.id === "design" ? "dismiss" : undefined}
            >
              {t.label}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-fg-muted">All filters cleared.</span>
        )}
      </div>
      {tags.length < INITIAL_TAGS.length ? (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => setTags([...INITIAL_TAGS])}>
          Reset filters
        </Button>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- killer demo: service status board */

type Service = {
  name: string;
  status: { label: string; color: BadgeColor };
  topics: { label: string; color: BadgeColor }[];
  trend: { value: string; up: boolean };
  incidents: number;
};

const SERVICES: Service[] = [
  {
    name: "api-gateway",
    status: { label: "Healthy", color: "success" },
    topics: [
      { label: "API", color: "blue" },
      { label: "Infra", color: "purple" },
    ],
    trend: { value: "12%", up: true },
    incidents: 0,
  },
  {
    name: "billing-worker",
    status: { label: "Degraded", color: "warning" },
    topics: [
      { label: "Payments", color: "indigo" },
      { label: "Infra", color: "purple" },
    ],
    trend: { value: "3%", up: false },
    incidents: 1,
  },
  {
    name: "web-app",
    status: { label: "Failed", color: "error" },
    topics: [
      { label: "Frontend", color: "pink" },
      { label: "API", color: "blue" },
    ],
    trend: { value: "8%", up: false },
    incidents: 3,
  },
  {
    name: "ml-pipeline",
    status: { label: "Deploying", color: "brand" },
    topics: [
      { label: "ML", color: "teal" },
      { label: "Data", color: "orange" },
    ],
    trend: { value: "24%", up: true },
    incidents: 0,
  },
];

const BOARD_FILTERS: Tag[] = [
  { id: "design", label: "Design", color: "gray" },
  { id: "engineering", label: "Engineering", color: "brand" },
  { id: "research", label: "Research", color: "success" },
];

function ServiceStatusBoard() {
  const [filters, setFilters] = React.useState<Tag[]>([...BOARD_FILTERS]);

  return (
    <div className="flex w-full flex-col gap-4">
      <BadgeGroup color="brand" addonText="New feature" className="self-start">
        Live incident trends per service
      </BadgeGroup>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-fg-muted">Teams:</span>
        {filters.map((t) => (
          <Badge
            key={t.id}
            color={t.color}
            shape="pill"
            size="sm"
            onDismiss={() => setFilters((prev) => prev.filter((x) => x.id !== t.id))}
            dismissLabel={`Remove ${t.label} filter`}
          >
            {t.label}
          </Badge>
        ))}
        {filters.length < BOARD_FILTERS.length ? (
          <Button variant="tertiary" size="sm" onClick={() => setFilters([...BOARD_FILTERS])}>
            Reset
          </Button>
        ) : null}
      </div>

      <div className="w-full divide-y divide-border rounded-lg border border-border bg-bg">
        {SERVICES.map((s) => (
          <div key={s.name} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <code className="w-32 shrink-0 text-sm text-fg">{s.name}</code>
            <Badge variant="modern" shape="pill" color={s.status.color} dot>
              {s.status.label}
            </Badge>
            <span className="flex items-center gap-1.5">
              {s.topics.map((t) => (
                <Badge key={t.label} color={t.color} size="sm">
                  {t.label}
                </Badge>
              ))}
            </span>
            <span className="ml-auto flex items-center gap-2">
              <Badge color={s.trend.up ? "success" : "error"} shape="pill" trailingIcon={s.trend.up ? <ArrowUp /> : <ArrowDown />}>
                {s.trend.value}
              </Badge>
              {s.incidents > 0 ? (
                <Badge color="error" variant="solid" shape="pill" size="sm">
                  {s.incidents}
                </Badge>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export function BadgePage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Badge"
        description="A small non-interactive status/label chip. Eleven colors (five feedback + six categorical), four fill styles (subtle · solid · outline · modern), two shapes (chip · pill), three sizes, plus a leading dot, icon, or 16px image, a trailing icon, an icon-only mode, and a dismiss button. BadgeGroup adds the badge-in-badge announcement pill."
        importLine={'import { Badge, BadgeGroup } from "jenosizeui"'}
      />

      <BadgePlayground />

      <ExampleBlock
        hero
        title="Colors × variants"
        description="The feedback matrix — five colors (gray · brand · success · warning · error) across three fill styles. subtle (the everyday default) pairs a -50 tinted surface with Untitled UI's soft-badge signature: a 1px inset hairline ring at the pale -200 stop. Reserve solid for a single high-emphasis badge. (modern lives in its own section below.)"
      >
        <div className="grid w-full grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center gap-x-6 gap-y-4">
          <span aria-hidden="true" />
          {FILL_VARIANTS.map((v) => (
            <span key={v} className="text-xs font-medium text-fg-muted">
              {cap(v)}
            </span>
          ))}
          {FEEDBACK_COLORS.map((color) => (
            <React.Fragment key={color}>
              <span className="text-xs font-medium text-fg-muted">{cap(color)}</span>
              {FILL_VARIANTS.map((v) => (
                <div key={v}>
                  <Badge
                    color={color}
                    variant={v}
                    data-fidelity={color === "gray" && v === "subtle" ? "subtle" : color === "brand" && v === "solid" ? "solid" : undefined}
                  >
                    {cap(color)}
                  </Badge>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Categorical (utility) colors"
        description="Six soft-only categorical colors for non-status labelling (channels, topics, tags) — each a tinted surface + a 1px inset ring + a saturated leading dot. Rendered on subtle; also available on modern."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {UTILITY_COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" dot data-fidelity={c === "blue" ? "utility" : undefined}>
                {cap(c)}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {UTILITY_COLORS.map((c) => (
              <Badge key={c} color={c} leadingIcon={<Sparkles />}>
                {cap(c)}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Modern"
        description="Untitled UI's modern type — a neutral chip (surface + a gray-300 hairline ring + shadow-xs) where only the leading dot/icon carries the color. Works with every color, including the categorical set. The label stays neutral gray."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {FEEDBACK_COLORS.map((c) => (
              <Badge key={c} variant="modern" color={c} shape="pill" dot data-fidelity={c === "brand" ? "modern" : undefined}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {UTILITY_COLORS.map((c) => (
              <Badge key={c} variant="modern" color={c} leadingIcon={<Star />}>
                {cap(c)}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Shapes"
        description="badge (a 6px rounded chip, the default — 8px at size lg) vs pill (fully rounded, Untitled UI's signature badge shape). Shape is orthogonal to color, variant, and size."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-12 text-sm text-fg-muted">Badge</span>
            <Badge color="brand">Label</Badge>
            <Badge color="success" variant="solid">
              Active
            </Badge>
            <Badge color="gray" variant="outline">
              Tag
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-12 text-sm text-fg-muted">Pill</span>
            <Badge color="brand" shape="pill" data-fidelity="pill">
              Label
            </Badge>
            <Badge color="success" variant="solid" shape="pill">
              Active
            </Badge>
            <Badge color="gray" variant="outline" shape="pill">
              Tag
            </Badge>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="Three fixed sizes — sm (text-xs), md (text-sm, default), and lg (text-sm with taller py-1 padding; the lg chip steps up to an 8px radius). The dot and icons stay a constant 8px/12px at every size; only the gap scales (gap-0.5 at sm → gap-1 from md up)."
      >
        <div className="flex w-full flex-col gap-5">
          {SIZE_OPTIONS.map((s) => (
            <div key={s.value} className="flex flex-wrap items-center gap-4">
              <span className="w-10 text-sm text-fg-muted">{s.label}</span>
              <Badge size={s.value}>Label</Badge>
              <Badge size={s.value} color="brand" variant="solid">
                Label
              </Badge>
              <Badge size={s.value} color="success" dot>
                Active
              </Badge>
              <Badge size={s.value} color="warning" leadingIcon={<Zap />}>
                Beta
              </Badge>
              <Badge size={s.value} color="success" shape="pill" trailingIcon={<ArrowUp />}>
                12%
              </Badge>
              <Badge size={s.value} color="error" variant="outline" shape="pill">
                Pill
              </Badge>
              <Badge size={s.value} color="brand" onDismiss={() => {}} dismissLabel="Remove">
                Dismiss
              </Badge>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Status dots"
        description="A leading status dot — Untitled UI's constant 8×8 Dot SVG (a 5px visual circle) at every size — in the palette's saturated -500 accent, one step brighter than the label. The classic at-a-glance status cue; pairs naturally with the pill shape."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {FEEDBACK_COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" dot data-fidelity={c === "success" ? "dot" : undefined}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {FEEDBACK_COLORS.map((c) => (
              <Badge key={c} color={c} variant="solid" shape="pill" dot>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icons — leading & trailing"
        description="Any lucide icon as a ReactNode — auto-sized to 12px at every size with a bold 3px stroke, tinted to the -500 accent (subtle/modern) or the text color (solid/outline), and forced aria-hidden. trailingIcon mirrors the slot on the right (Untitled UI's metric-trend badge); a leadingIcon with no label collapses to the icon-only square chip (UUI's BadgeIcon)."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-fg-muted">Leading</span>
            <Badge color="brand" leadingIcon={<Sparkles />}>
              New
            </Badge>
            <Badge color="success" leadingIcon={<Check />}>
              Verified
            </Badge>
            <Badge color="warning" leadingIcon={<Zap />}>
              Beta
            </Badge>
            <Badge color="gray" leadingIcon={<Globe />}>
              Global
            </Badge>
            <Badge color="error" variant="solid" shape="pill" leadingIcon={<Star />}>
              Featured
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-fg-muted">Trailing</span>
            <Badge color="success" shape="pill" trailingIcon={<ArrowUp />} data-fidelity="trailing">
              12%
            </Badge>
            <Badge color="error" shape="pill" trailingIcon={<ArrowDown />}>
              4%
            </Badge>
            <Badge variant="modern" color="gray" trailingIcon={<ArrowUp />}>
              10%
            </Badge>
            <Badge color="blue" trailingIcon={<Globe />}>
              Public
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-fg-muted">Icon-only</span>
            {SIZE_OPTIONS.map((s) => (
              <Badge key={s.value} size={s.value} color="brand" shape="pill" leadingIcon={<Plus />} />
            ))}
            <Badge color="success" leadingIcon={<Check />} />
            <Badge variant="modern" color="warning" leadingIcon={<Zap />} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Images & flags"
        description="imageSrc renders a leading 16px round image hugging the left edge (pl-1 at md) — Untitled UI's avatar-in-badge and country-flag compositions. imageAlt defaults to empty (decorative); the label carries the meaning."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge shape="pill" imageSrc={photo(1)} data-fidelity="image">
              Olivia Rhye
            </Badge>
            <Badge color="brand" shape="pill" imageSrc={photo(12)}>
              Phoenix Baker
            </Badge>
            <Badge color="gray" imageSrc={photo(5)}>
              Lana Steiner
            </Badge>
            <Badge variant="modern" imageSrc={photo(9)} onDismiss={() => {}} dismissLabel="Remove assignee">
              Demi Wilkinson
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge shape="pill" imageSrc={flag("au")}>
              Australia
            </Badge>
            <Badge shape="pill" color="blue" imageSrc={flag("us")}>
              United States
            </Badge>
            <Badge imageSrc={flag("th")}>Thailand</Badge>
            <Badge size="lg" shape="pill" imageSrc={flag("de")}>
              Germany
            </Badge>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Badge group"
        description="BadgeGroup — Untitled UI's badge-in-badge announcement pill. theme=light nests a white sub-badge inside a tinted pill; theme=modern is a neutral card with a colored halo dot. align picks whether the sub-badge leads or trails; the trailing arrow is default (pass iconTrailing={null} to hide)."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="brand" addonText="New feature" data-fidelity="badge-group">
              Check out the team dashboard
            </BadgeGroup>
            <BadgeGroup color="success" align="trailing" addonText="Read more">
              We just shipped v2.0!
            </BadgeGroup>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup theme="modern" color="success" addonText="Online" iconTrailing={null}>
              All systems operational
            </BadgeGroup>
            <BadgeGroup theme="modern" color="error" align="trailing" addonText="View incident">
              Partial outage in eu-west-1
            </BadgeGroup>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {FEEDBACK_COLORS.map((c) => (
              <BadgeGroup key={c} color={c} addonText={cap(c)} size="md">
                Announcement
              </BadgeGroup>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="brand" size="lg" addonText="New feature">
              lg — text-sm message
            </BadgeGroup>
            <BadgeGroup theme="modern" color="brand" size="lg" align="trailing" addonText="Read more">
              lg modern trailing
            </BadgeGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Dismissible"
        description="onDismiss adds a real trailing <button> (native keyboard support). Its states follow Untitled UI's per-color recipe: the × rests one stop lighter than the label (-400), and on hover regains the -500 accent over a -100 wash; keyboard focus draws a 2px outline (Tab to an × below to see it). Click or press Enter/Space to remove a filter; Reset restores them."
      >
        <DismissibleFilters />
      </ExampleBlock>

      <ExampleBlock
        title="In context — service status board"
        description="A single composition exercising the whole API: a BadgeGroup announcement, a filter bar of dismissible pills, and per-service rows combining a modern status badge with dot, categorical topic chips, a trailing-icon trend badge, and a solid error incident count."
      >
        <ServiceStatusBoard />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long labels never wrap (whitespace-nowrap); passing dot + leadingIcon together resolves to the icon (a dev-only console warning fires); short numeric-ish labels stay legible; a broken imageSrc keeps its 16px slot without collapsing the label."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge color="brand">A deliberately very long badge label that stays on one line</Badge>
            <Badge color="gray" variant="outline">
              Another long label kept on a single line
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge color="success" dot leadingIcon={<Check />}>
              Icon wins
            </Badge>
            <Badge color="gray" shape="pill">
              1
            </Badge>
            <Badge color="brand" variant="solid" shape="pill">
              99+
            </Badge>
            <Badge color="error" variant="solid" shape="pill">
              3
            </Badge>
            <Badge shape="pill" imageSrc="/broken-src.jpg" imageAlt="">
              Broken image
            </Badge>
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
