import { ArrowRight, Check, Copy, PenLine, Plus, Trash2 } from "lucide-react";
import * as React from "react";

import { Button, ButtonUtility, CloseButton, Input, type ButtonSize, type ButtonVariant } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const VARIANTS = [
  "primary",
  "secondary",
  "tertiary",
  "destructive",
  "secondary-destructive",
  "tertiary-destructive",
  "link",
  "link-gray",
  "link-destructive",
] as const;
const BOX_VARIANTS = ["primary", "secondary", "tertiary", "destructive", "secondary-destructive", "tertiary-destructive"] as const;
const LINK_VARIANTS = ["link", "link-gray", "link-destructive"] as const;
const SIZE_OPTIONS = [
  { value: "xs", label: "xs" },
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
  { value: "xl", label: "xl" },
] as const;
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

const titleCase = (v: string) => v[0]!.toUpperCase() + v.slice(1);

type Cfg = {
  variant: ButtonVariant;
  size: ButtonSize;
  leadingIcon: boolean;
  trailingIcon: boolean;
  loading: boolean;
  showTextWhileLoading: boolean;
  noTextPadding: boolean;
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
  if (c.loading && c.showTextWhileLoading) p.push("showTextWhileLoading");
  if (c.noTextPadding) p.push("noTextPadding");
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
    showTextWhileLoading: false,
    noTextPadding: false,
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
            showTextWhileLoading={cfg.showTextWhileLoading}
            noTextPadding={cfg.noTextPadding}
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
          <ControlToggle label="Show text while loading" checked={cfg.showTextWhileLoading} onChange={(v) => set("showTextWhileLoading", v)} />
          <ControlToggle label="No text padding" checked={cfg.noTextPadding} onChange={(v) => set("noTextPadding", v)} />
          <ControlToggle label="Icon only" checked={cfg.iconOnly} onChange={(v) => set("iconOnly", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ── Killer demo: one realistic card exercising the whole API ─────────────── */

const INVITE_CODE = `<Button loading={sending} onClick={sendInvite}>Send invite</Button>
<Button variant="secondary" leadingIcon={<Copy />}>Copy link</Button>
<Button variant="tertiary">Cancel</Button>
<Button variant="link" trailingIcon={<ArrowRight />}>View invite docs</Button>
<ButtonUtility variant="tertiary" size="xs" icon={<Copy />} tooltip="Copy invite link" />
<Button variant="tertiary-destructive" size="sm" iconOnly aria-label="Revoke invite" leadingIcon={<Trash2 />} />
<CloseButton size="xs" label="Dismiss invite card" />`;

function InviteTeamCard() {
  const [sending, setSending] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function sendInvite() {
    setSending(true);
    timer.current = setTimeout(() => setSending(false), 2600);
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-md font-semibold text-fg">Invite your team</h4>
          <p className="text-sm text-fg-muted">Send an invite or share the workspace link.</p>
        </div>
        <CloseButton size="xs" label="Dismiss invite card" />
      </div>

      <div className="flex items-center gap-3">
        <Input aria-label="Email address" placeholder="teammate@company.com" fullWidth className="flex-1" />
        <Button loading={sending} onClick={sendInvite} className="shrink-0">
          Send invite
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle px-3 py-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium text-fg-secondary">olivia@company.com</span>
          <span className="text-xs text-fg-subtle">Invite pending</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ButtonUtility variant="tertiary" size="xs" icon={<Copy />} tooltip="Copy invite link" />
          <Button variant="tertiary-destructive" size="sm" iconOnly aria-label="Revoke invite" leadingIcon={<Trash2 />} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="secondary" leadingIcon={<Copy />}>
          Copy link
        </Button>
        <Button variant="tertiary">Cancel</Button>
        <Button variant="link" trailingIcon={<ArrowRight />} className="ml-auto">
          View invite docs
        </Button>
      </div>
    </div>
  );
}

/* ── Loading: live width-stability proof ──────────────────────────────────── */

const LOADING_TOGGLE_CODE = `const [loading, setLoading] = React.useState(false);

<Button loading={loading} onClick={() => setLoading(true)} leadingIcon={<Check />} trailingIcon={<ArrowRight />}>
  Save changes
</Button>
<Button loading={loading} showTextWhileLoading onClick={() => setLoading(true)}>
  Saving…
</Button>`;

function LoadingToggleDemo() {
  const [loading, setLoading] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 2600);
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button loading={loading} onClick={start} leadingIcon={<Check />} trailingIcon={<ArrowRight />}>
        Save changes
      </Button>
      <Button variant="secondary" loading={loading} showTextWhileLoading onClick={start}>
        {loading ? "Saving…" : "Save (inline spinner)"}
      </Button>
    </div>
  );
}

/* ── In a form: native type="submit" composition ──────────────────────────── */

const FORM_CODE = `<form onSubmit={(e) => { e.preventDefault(); subscribe(); }}>
  <Input label="Email" type="email" placeholder="you@company.com" fullWidth />
  <div className="flex gap-3">
    <Button type="submit">Subscribe</Button>
    <Button variant="tertiary">Cancel</Button>
  </div>
</form>`;

function FormDemo() {
  const [submitted, setSubmitted] = React.useState(false);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <Input label="Email" type="email" placeholder="you@company.com" fullWidth />
      <div className="flex items-center gap-3">
        <Button type="submit">Subscribe</Button>
        <Button variant="tertiary" onClick={() => setSubmitted(false)}>
          Cancel
        </Button>
      </div>
      {submitted ? <p className="text-sm text-fg-success">Submitted — `type="submit"` triggered the form&apos;s onSubmit.</p> : null}
    </form>
  );
}

export function ButtonPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Button"
        description="Nine variants × five sizes (xs·sm·md·lg·xl), with icon, loading, icon-only, and full-width treatments — plus the ButtonUtility and CloseButton family. Polymorphic via Base UI's render prop."
        importLine={'import { Button, ButtonUtility, CloseButton } from "jenosizeui"'}
      />

      <ButtonPlayground />

      <ExampleBlock
        hero
        title="Invite your team — one card, every button"
        description="A realistic composition: primary send (click it — the spinner centers and the width stays put), secondary with the lighter gray-400 icon tint, tertiary cancel, a brand link with the fade-in underline, a tertiary-destructive icon-only revoke, a ButtonUtility copy, and a CloseButton."
        code={INVITE_CODE}
      >
        <InviteTeamCard />
      </ExampleBlock>

      <ExampleBlock
        title="Variants"
        description="The main tier, the destructive tier (solid · outlined · ghost), and the three link colors (brand · gray · destructive)."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {(["primary", "secondary", "tertiary", "destructive"] as const).map((v) => (
            <Button key={v} variant={v} data-fidelity={v === "primary" ? "primary-md" : undefined}>
              {titleCase(v)}
            </Button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="secondary-destructive">Secondary destructive</Button>
          <Button variant="tertiary-destructive">Tertiary destructive</Button>
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="link">Link</Button>
          <Button variant="link-gray">Link gray</Button>
          <Button variant="link-destructive">Link destructive</Button>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="xs (h-8) · sm (h-9) · md (h-10) · lg (h-11) · xl (h-12).">
        {SIZES.map((s) => (
          <Button key={s} size={s}>
            Button
          </Button>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="With icons"
        description="Leading and trailing icons, auto-sized to the control. Hover: icons rest LIGHTER than the label (gray-400 on secondary/tertiary, white/60 on solids) and darken one step separately."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button leadingIcon={<Check />}>Save changes</Button>
          <Button variant="secondary" leadingIcon={<PenLine />}>
            Edit
          </Button>
          <Button variant="destructive" leadingIcon={<Trash2 />}>
            Delete
          </Button>
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button trailingIcon={<ArrowRight />}>Continue</Button>
          <Button variant="secondary" trailingIcon={<ArrowRight />}>
            Next step
          </Button>
          <Button variant="secondary-destructive" trailingIcon={<Trash2 />}>
            Remove
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icon only"
        description="Square button; requires an aria-label. Works on every variant — toolbar-style secondary/tertiary/destructive included."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {SIZES.map((s) => (
            <Button key={s} size={s} iconOnly aria-label="Add" leadingIcon={<Plus />} />
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="secondary" iconOnly aria-label="Copy" leadingIcon={<Copy />} />
          <Button variant="tertiary" iconOnly aria-label="Edit" leadingIcon={<PenLine />} />
          <Button variant="destructive" iconOnly aria-label="Delete" leadingIcon={<Trash2 />} />
          <Button variant="tertiary-destructive" iconOnly aria-label="Delete" leadingIcon={<Trash2 />} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Link buttons"
        description="Links have no box — size scales only the label text (xs–md text-sm, lg–xl text-md) and gap. Hover: the underline fades in (brand-500 on link, gray-400 on link-gray, currentColor on link-destructive) and icons tint separately."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {SIZES.map((s) => (
            <Button key={s} variant="link" size={s}>
              Link {s}
            </Button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="link" leadingIcon={<Plus />}>
            With icon
          </Button>
          <Button variant="link" trailingIcon={<ArrowRight />}>
            Continue
          </Button>
          <Button variant="link-gray" trailingIcon={<ArrowRight />}>
            Learn more
          </Button>
          <Button variant="link-destructive" leadingIcon={<Trash2 />}>
            Delete account
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Loading"
        description="Default (UUI): full opacity + hover fill, content turns invisible (width stays stable), spinner centers, aria-busy + interaction disabled. showTextWhileLoading keeps the label with an inline spinner. Click the live pair to see it."
        code={LOADING_TOGGLE_CODE}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {(["primary", "secondary", "tertiary", "destructive", "secondary-destructive"] as const).map((v) => (
            <Button key={v} variant={v} loading>
              Saving
            </Button>
          ))}
          <Button variant="link" loading>
            Saving
          </Button>
          <Button iconOnly loading aria-label="Saving" leadingIcon={<Plus />} />
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button loading showTextWhileLoading>
            Saving…
          </Button>
          <Button variant="secondary" loading showTextWhileLoading>
            Saving…
          </Button>
        </div>
        <div className="w-full">
          <LoadingToggleDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Faded to opacity-50 (variant color + its dimmed skeuomorphic shadow retained), cursor-not-allowed — across every variant."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {BOX_VARIANTS.map((v) => (
            <Button key={v} variant={v} disabled>
              {titleCase(v).replace("-d", " d")}
            </Button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          {LINK_VARIANTS.map((v) => (
            <Button key={v} variant={v} disabled>
              {titleCase(v).replace("-", " ")}
            </Button>
          ))}
          <Button iconOnly disabled aria-label="Add" leadingIcon={<Plus />} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus ring"
        description="Tab to each — an OUTSET 2px brand outline at a 2px transparent offset (the destructive tier uses the error ring); never clipped, no painted gap."
      >
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="secondary-destructive">Secondary destructive</Button>
        <Button variant="link">Link</Button>
        <Button variant="link-destructive">Link destructive</Button>
      </ExampleBlock>

      <ExampleBlock
        title="Full width & overflow"
        description="fullWidth stretches to the container; labels never wrap (whitespace-nowrap) under a constrained width. className stays layout-only per house rules (self-start here — never restyling)."
      >
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button fullWidth>Continue</Button>
          <Button variant="secondary" fullWidth leadingIcon={<Plus />}>
            Add item
          </Button>
          <Button fullWidth trailingIcon={<ArrowRight />}>
            A deliberately very long call-to-action label
          </Button>
          <Button variant="secondary" className="self-start">
            self-start via className
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form (composition)"
        description={
          'type="submit" passes through natively — the primary action submits, the tertiary cancels. The explicit type="button" default elsewhere prevents accidental submits.'
        }
        code={FORM_CODE}
      >
        <FormDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Utility & close buttons"
        description="ButtonUtility: compact icon-only utility (xs 16px · sm 20px icons, secondary/tertiary) with a built-in dark tooltip that doubles as the aria-label. CloseButton: the square dismiss well (xs–lg) with a light theme and a constant-white dark theme for dark surfaces."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          <ButtonUtility icon={<Copy />} tooltip="Copy" />
          <ButtonUtility variant="tertiary" icon={<PenLine />} tooltip="Edit" />
          <ButtonUtility size="xs" icon={<Copy />} tooltip="Copy (xs)" />
          <ButtonUtility variant="tertiary" size="xs" icon={<Trash2 />} tooltip="Delete (xs)" />
          <ButtonUtility icon={<Copy />} tooltip="Disabled" disabled />
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          {(["xs", "sm", "md", "lg"] as const).map((s) => (
            <CloseButton key={s} size={s} label={`Close (${s})`} />
          ))}
          <div className="flex items-center gap-2 rounded-lg bg-bg-inverse p-2">
            <span className="px-1 text-sm font-medium text-fg-on-inverse">Dark surface</span>
            <CloseButton theme="dark" size="sm" label="Close banner" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Polymorphic (render)" description="Render as an anchor — styling is preserved, no `as` prop.">
        <Button render={<a href="#/components/button" />}>Link button</Button>
        <Button variant="link" render={<a href="#/components/button" />} trailingIcon={<ArrowRight />}>
          Anchor link button
        </Button>
      </ExampleBlock>
    </div>
  );
}
