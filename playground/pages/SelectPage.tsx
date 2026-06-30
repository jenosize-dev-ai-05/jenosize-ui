import { ShieldCheck, User, Pencil, Eye, CreditCard, Globe } from "lucide-react";
import * as React from "react";

import { Select, type SelectSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

/** The canonical short option list reused across most examples. */
const ROLES = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
  { value: "billing", label: "Billing manager" },
] as const;

/** Same roles, each with a leading lucide glyph. */
const ICON_ROLES = [
  { value: "owner", label: "Owner", Icon: ShieldCheck },
  { value: "admin", label: "Admin", Icon: User },
  { value: "editor", label: "Editor", Icon: Pencil },
  { value: "viewer", label: "Viewer", Icon: Eye },
  { value: "billing", label: "Billing manager", Icon: CreditCard },
] as const;

/** Grouped options for the Group/GroupLabel example. */
const COUNTRY_GROUPS = [
  {
    label: "Asia",
    items: [
      { value: "th", label: "Thailand" },
      { value: "jp", label: "Japan" },
      { value: "sg", label: "Singapore" },
    ],
  },
  {
    label: "Europe",
    items: [
      { value: "fr", label: "France" },
      { value: "de", label: "Germany" },
      { value: "gb", label: "United Kingdom" },
    ],
  },
  {
    label: "Americas",
    items: [
      { value: "us", label: "United States" },
      { value: "ca", label: "Canada" },
      { value: "br", label: "Brazil" },
    ],
  },
] as const;

/** A deliberately long list so the popup overflows and the scroll arrows appear. */
const COUNTRIES = [
  "Argentina",
  "Australia",
  "Austria",
  "Belgium",
  "Brazil",
  "Canada",
  "Chile",
  "China",
  "Denmark",
  "Egypt",
  "Finland",
  "France",
  "Germany",
  "Greece",
  "India",
  "Indonesia",
  "Ireland",
  "Italy",
  "Japan",
  "Mexico",
  "Netherlands",
  "Norway",
  "Poland",
  "Portugal",
  "Singapore",
  "Spain",
  "Sweden",
  "Switzerland",
  "Thailand",
  "Turkey",
  "United Kingdom",
  "United States",
] as const;

const slugify = (s: string) => s.toLowerCase().replaceAll(/\s+/g, "-");

/** The five plain role items, reused inside several `Select.Content`s. */
function RoleItems() {
  return (
    <>
      {ROLES.map((r) => (
        <Select.Item key={r.value} value={r.value}>
          {r.label}
        </Select.Item>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: SelectSize;
  placeholder: string;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  fullWidth: boolean;
};

function buildSelectCode(c: Cfg): string {
  const root: string[] = [];
  if (c.size !== "md") root.push(`size="${c.size}"`);
  if (c.invalid) root.push('error="Please select a role"');
  if (c.disabled) root.push("disabled");
  if (c.required) root.push("required");
  const rootLine = root.length > 0 ? `<Select.Root ${root.join(" ")}>` : "<Select.Root>";

  const triggerAttrs = [`placeholder="${c.placeholder}"`];
  if (c.fullWidth) triggerAttrs.push("fullWidth");

  const items = ROLES.map((r) => `    <Select.Item value="${r.value}">${r.label}</Select.Item>`).join("\n");

  return [rootLine, `  <Select.Trigger ${triggerAttrs.join(" ")} />`, "  <Select.Content>", items, "  </Select.Content>", "</Select.Root>"].join("\n");
}

function SelectPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    placeholder: "Select a role",
    invalid: false,
    disabled: false,
    required: false,
    fullWidth: true,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <Select.Root size={cfg.size} error={cfg.invalid ? "Please select a role" : undefined} disabled={cfg.disabled} required={cfg.required}>
      <Select.Trigger placeholder={cfg.placeholder} fullWidth={cfg.fullWidth} />
      <Select.Content>
        <RoleItems />
      </Select.Content>
    </Select.Root>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Select playground</h3>
        <p className="text-sm text-fg-muted">Configure one select and copy the code. Click the trigger to open the listbox.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <div className="w-full max-w-xs">{preview}</div>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlToggle label="Error" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildSelectCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function SelectPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Select"
        description="A single-select dropdown built on Base UI Select: a fixed-styled trigger with chevron, a portalled listbox popup with selected-check indicators, three sizes, optional item icons, groups, validity wiring, and collision-aware positioning with scroll arrows for long lists."
        importLine={'import { Select } from "jenosizeui"'}
      />

      <SelectPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). Trigger height/padding/text and item density all step with the size set on Root."
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <div key={s} className="w-48">
            <Select.Root size={s} defaultValue="editor">
              <Select.Trigger placeholder="Select a role" fullWidth />
              <Select.Content>
                <RoleItems />
              </Select.Content>
            </Select.Root>
          </div>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Placeholder vs selected"
        description="With no value the trigger shows the placeholder in fg-subtle; once selected it shows the chosen label. Open the right-hand select to see the brand check on the active item."
      >
        <div className="w-56">
          <Select.Root>
            <Select.Trigger placeholder="Select a role" fullWidth />
            <Select.Content>
              <RoleItems />
            </Select.Content>
          </Select.Root>
        </div>
        <div className="w-56">
          <Select.Root defaultValue="editor">
            <Select.Trigger placeholder="Select a role" fullWidth />
            <Select.Content>
              <RoleItems />
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Leading icons"
        description="Each Select.Item can carry a leadingIcon (tinted fg-muted, scaled to the active size). The selected check still renders on the trailing edge. Open it to see the full list."
      >
        <div className="w-64" data-fidelity="open">
          <Select.Root defaultValue="admin">
            <Select.Trigger placeholder="Pick a role" fullWidth />
            <Select.Content>
              {ICON_ROLES.map(({ value, label, Icon }) => (
                <Select.Item key={value} value={value} leadingIcon={<Icon />}>
                  {label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Wrap items in Select.Group with a Select.GroupLabel to section the list. Labels are non-interactive; keyboard nav and type-ahead skip across them."
      >
        <div className="w-64">
          <Select.Root defaultValue="jp">
            <Select.Trigger placeholder="Select a country" fullWidth />
            <Select.Content>
              {COUNTRY_GROUPS.map((g) => (
                <Select.Group key={g.label}>
                  <Select.GroupLabel>{g.label}</Select.GroupLabel>
                  {g.items.map((it) => (
                    <Select.Item key={it.value} value={it.value} leadingIcon={<Globe />}>
                      {it.label}
                    </Select.Item>
                  ))}
                </Select.Group>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default, error (red border + ring with a message via the error prop), disabled at the Root (the whole trigger fades), and a single disabled Select.Item inside an otherwise-enabled select."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-56" data-fidelity="default">
              <Select.Root defaultValue="editor">
                <Select.Trigger placeholder="Select a role" fullWidth />
                <Select.Content>
                  <RoleItems />
                </Select.Content>
              </Select.Root>
            </div>

            <div className="w-56" data-fidelity="error">
              <Select.Root error="Please select a role">
                <Select.Trigger placeholder="Select a role" fullWidth />
                <Select.Content>
                  <RoleItems />
                </Select.Content>
              </Select.Root>
            </div>

            <div className="w-56" data-fidelity="disabled">
              <Select.Root disabled defaultValue="admin">
                <Select.Trigger placeholder="Select a role" fullWidth />
                <Select.Content>
                  <RoleItems />
                </Select.Content>
              </Select.Root>
            </div>
          </div>

          <div className="w-56">
            <Select.Root defaultValue="owner">
              <Select.Trigger placeholder="Select a role" fullWidth />
              <Select.Content>
                <Select.Item value="owner">Owner</Select.Item>
                <Select.Item value="admin">Admin</Select.Item>
                <Select.Item value="editor" disabled>
                  Editor (locked)
                </Select.Item>
                <Select.Item value="viewer">Viewer</Select.Item>
              </Select.Content>
            </Select.Root>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Long list"
        description="When the options overflow the available height the popup scrolls and the sticky up/down scroll arrows appear. Open it and scroll, or use type-ahead to jump."
      >
        <div className="w-64">
          <Select.Root defaultValue={slugify("Japan")}>
            <Select.Trigger placeholder="Select a country" fullWidth />
            <Select.Content>
              {COUNTRIES.map((c) => (
                <Select.Item key={c} value={slugify(c)}>
                  {c}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Full width"
        description="By default the trigger hugs its content; fullWidth stretches it to the container. Here both sit in the same constrained column."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Select.Root defaultValue="owner">
            <Select.Trigger placeholder="Auto width (hugs content)" />
            <Select.Content>
              <RoleItems />
            </Select.Content>
          </Select.Root>
          <Select.Root defaultValue="owner">
            <Select.Trigger placeholder="Full width (fills the row)" fullWidth />
            <Select.Content>
              <RoleItems />
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>
    </div>
  );
}
