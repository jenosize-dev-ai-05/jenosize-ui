import { Check, Globe, Sparkles, Star, Zap } from "lucide-react";
import * as React from "react";

import { Badge, Button } from "../../src";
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

const COLORS = ["gray", "brand", "success", "warning", "error"] as const;
const VARIANTS = ["subtle", "solid", "outline"] as const;

const VARIANT_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
] as const;

const SHAPE_OPTIONS = [
  { value: "badge", label: "Badge" },
  { value: "pill", label: "Pill" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

/** Per-color status label for the dot examples (status is reinforced by text, never color alone). */
const STATUS_LABEL: Record<BadgeColor, string> = {
  gray: "Inactive",
  brand: "New",
  success: "Active",
  warning: "Pending",
  error: "Failed",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------- playground */

type Cfg = {
  color: BadgeColor;
  variant: BadgeVariant;
  shape: BadgeShape;
  size: BadgeSize;
  dot: boolean;
  leadingIcon: boolean;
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
  else if (c.dot) p.push("dot");
  if (c.dismiss) p.push("onDismiss={() => {}}");
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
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
    dismiss: false,
    label: "Label",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <Badge
      color={cfg.color}
      variant={cfg.variant}
      shape={cfg.shape}
      size={cfg.size}
      dot={cfg.dot}
      leadingIcon={cfg.leadingIcon ? <Check /> : undefined}
      onDismiss={cfg.dismiss ? () => set("dismiss", false) : undefined}
      dismissLabel="Remove badge"
    >
      {cfg.label || "Label"}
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
          <ControlSelect label="Color" value={cfg.color} options={COLORS} onChange={(v) => set("color", v)} />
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
          <ControlToggle label="Dismissible" checked={cfg.dismiss} onChange={(v) => set("dismiss", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildBadgeCode(cfg)} />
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

/* ---------------------------------------------------------------- page */

export function BadgePage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Badge"
        description="A small non-interactive status/label chip: a fixed five-color palette, three fill styles (subtle · solid · outline), two shapes (chip · pill), two sizes, plus an optional leading dot, leading icon, or trailing dismiss button."
        importLine={'import { Badge } from "jenosizeui"'}
      />

      <BadgePlayground />

      <ExampleBlock
        title="Colors × variants"
        description="The full matrix — five colors (gray · brand · success · warning · error) across three fill styles. subtle is the everyday default; reserve solid for a single high-emphasis badge."
      >
        <div className="grid w-full grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center gap-x-6 gap-y-4">
          <span aria-hidden="true" />
          {VARIANTS.map((v) => (
            <span key={v} className="text-xs font-medium text-fg-muted">
              {cap(v)}
            </span>
          ))}
          {COLORS.map((color) => (
            <React.Fragment key={color}>
              <span className="text-xs font-medium text-fg-muted">{cap(color)}</span>
              {VARIANTS.map((v) => (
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
        title="Shapes"
        description="badge (a rounded chip at --radius-sm, the default) vs pill (fully rounded — Untitled UI's signature badge shape). Shape is orthogonal to color, variant, and size."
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

      <ExampleBlock title="Sizes" description="Two fixed sizes — sm (text-xs) and md (text-sm, default). The dot and icon scale with the size.">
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
              <Badge size={s.value} color="error" variant="outline" shape="pill">
                Pill
              </Badge>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With dot"
        description="A leading filled dot in the current text color — the classic at-a-glance status cue. Pairs naturally with the pill shape."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" dot data-fidelity={c === "success" ? "dot" : undefined}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {COLORS.map((c) => (
              <Badge key={c} color={c} variant="solid" shape="pill" dot>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With leading icon"
        description="Any lucide icon as a ReactNode — auto-sized (12px sm / 14px md), tinted to the text color, and forced aria-hidden."
      >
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
      </ExampleBlock>

      <ExampleBlock
        title="Dismissible"
        description="onDismiss adds a real trailing <button> (native keyboard support + a visible focus ring). Click or press Enter/Space on an × to remove that filter; Reset restores them."
      >
        <DismissibleFilters />
      </ExampleBlock>

      <ExampleBlock
        title="Subtle hairline ring"
        description="The default subtle variant pairs a tinted surface with a 1px inset hairline ring in the palette's border color — Untitled UI's soft-badge signature. Compare the ringed subtle row with the transparent border-only outline row."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-fg-muted">Subtle</span>
            {COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" data-fidelity={c === "gray" ? "subtle" : undefined}>
                {cap(c)}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-fg-muted">Outline</span>
            {COLORS.map((c) => (
              <Badge key={c} color={c} variant="outline" shape="pill">
                {cap(c)}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long labels never wrap (whitespace-nowrap); passing dot + leadingIcon together resolves to the icon (a dev-only console warning fires); short numeric-ish labels stay legible."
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
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
