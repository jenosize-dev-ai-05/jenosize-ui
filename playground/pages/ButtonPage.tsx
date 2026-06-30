import { ArrowRight, Plus } from "lucide-react";
import * as React from "react";

import { Button, type ButtonSize, type ButtonVariant } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const VARIANTS = ["primary", "secondary", "tertiary", "destructive", "link"] as const;
const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

type Cfg = {
  variant: ButtonVariant;
  size: ButtonSize;
  leadingIcon: boolean;
  trailingIcon: boolean;
  loading: boolean;
  iconOnly: boolean;
  fullWidth: boolean;
  disabled: boolean;
};

function buildCode(c: Cfg): string {
  const p: string[] = [];
  if (c.variant !== "primary") p.push(`variant="${c.variant}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.iconOnly) p.push("iconOnly", 'aria-label="Add"', "leadingIcon={<Plus />}");
  else {
    if (c.leadingIcon) p.push("leadingIcon={<Plus />}");
    if (c.trailingIcon) p.push("trailingIcon={<ArrowRight />}");
  }
  if (c.loading) p.push("loading");
  if (c.fullWidth) p.push("fullWidth");
  if (c.disabled) p.push("disabled");
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
  return c.iconOnly ? `<Button${attrs} />` : `<Button${attrs}>Button</Button>`;
}

function ButtonPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "primary",
    size: "md",
    leadingIcon: false,
    trailingIcon: false,
    loading: false,
    iconOnly: false,
    fullWidth: false,
    disabled: false,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Button playground</h3>
        <p className="text-sm text-fg-muted">Configure one button and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg">
          <Button
            variant={cfg.variant}
            size={cfg.size}
            loading={cfg.loading}
            iconOnly={cfg.iconOnly}
            fullWidth={cfg.fullWidth}
            disabled={cfg.disabled}
            aria-label={cfg.iconOnly ? "Add" : undefined}
            leadingIcon={cfg.iconOnly || cfg.leadingIcon ? <Plus /> : undefined}
            trailingIcon={!cfg.iconOnly && cfg.trailingIcon ? <ArrowRight /> : undefined}
          >
            Button
          </Button>
        </div>

        <ControlPanel>
          <ControlSelect label="Variant" value={cfg.variant} options={VARIANTS} onChange={(v) => set("variant", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Leading icon" checked={cfg.leadingIcon} onChange={(v) => set("leadingIcon", v)} />
          <ControlToggle label="Trailing icon" checked={cfg.trailingIcon} onChange={(v) => set("trailingIcon", v)} />
          <ControlToggle label="Loading" checked={cfg.loading} onChange={(v) => set("loading", v)} />
          <ControlToggle label="Icon only" checked={cfg.iconOnly} onChange={(v) => set("iconOnly", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

export function ButtonPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Button"
        description="Five variants × three sizes, with icon, loading, icon-only, and full-width treatments. Polymorphic via Base UI's render prop."
        importLine={'import { Button } from "jenosizeui"'}
      />

      <ButtonPlayground />

      <ExampleBlock title="Variants" description="primary · secondary · tertiary · destructive · link.">
        {VARIANTS.map((v) => (
          <Button key={v} variant={v} data-fidelity={v === "primary" ? "primary-md" : undefined}>
            {v[0]!.toUpperCase() + v.slice(1)}
          </Button>
        ))}
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="sm (h-9) · md (h-10) · lg (h-11).">
        {(["sm", "md", "lg"] as const).map((s) => (
          <Button key={s} size={s}>
            Button
          </Button>
        ))}
      </ExampleBlock>

      <ExampleBlock title="With icons" description="Leading and trailing icons, auto-sized to the control.">
        <Button leadingIcon={<Plus />}>Add item</Button>
        <Button variant="secondary" trailingIcon={<ArrowRight />}>
          Continue
        </Button>
      </ExampleBlock>

      <ExampleBlock title="Loading" description="Spinner + aria-busy + disabled interaction.">
        {(["primary", "secondary", "destructive"] as const).map((v) => (
          <Button key={v} variant={v} loading>
            Saving
          </Button>
        ))}
      </ExampleBlock>

      <ExampleBlock title="Icon only" description="Square button; requires an aria-label.">
        {(["sm", "md", "lg"] as const).map((s) => (
          <Button key={s} size={s} iconOnly aria-label="Add" leadingIcon={<Plus />} />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Faded to opacity-50 (variant color + its dimmed skeuomorphic shadow retained), cursor-not-allowed — across every variant."
      >
        {VARIANTS.map((v) => (
          <Button key={v} variant={v} disabled>
            {v[0]!.toUpperCase() + v.slice(1)}
          </Button>
        ))}
        <Button iconOnly disabled aria-label="Add" leadingIcon={<Plus />} />
      </ExampleBlock>

      <ExampleBlock
        title="Focus ring"
        description="Tab to each — an OUTSET 2px brand outline at a 2px transparent offset (destructive uses the error ring); never clipped, no painted gap."
      >
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="link">Link</Button>
      </ExampleBlock>

      <ExampleBlock title="Full width" description="Stretches to the container width; icons stay centered with the label.">
        <div className="flex w-full flex-col gap-3">
          <Button fullWidth>Continue</Button>
          <Button variant="secondary" fullWidth leadingIcon={<Plus />}>
            Add item
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Long label (no wrap)" description="Labels never wrap (whitespace-nowrap); constrain width and the button keeps its line.">
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button fullWidth trailingIcon={<ArrowRight />}>
            A deliberately very long call-to-action label
          </Button>
          <Button variant="secondary" fullWidth>
            Another long secondary action button label
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Polymorphic (render)" description="Render as an anchor — styling is preserved, no `as` prop.">
        <Button render={<a href="#/components/button" />}>Link button</Button>
      </ExampleBlock>
    </div>
  );
}
