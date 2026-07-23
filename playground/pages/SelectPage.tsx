import { ShieldCheck, User, Pencil, Eye, CreditCard, Globe, Plus, Archive, UserPlus } from "lucide-react";
import * as React from "react";

import { Select, NativeSelect, type SelectSize, type SelectOption, type SelectDisplay, type SelectIndicator } from "../../src";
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

const DISPLAY_OPTIONS = [
  { value: "count", label: "count" },
  { value: "tags", label: "tags" },
] as const;

const INDICATOR_OPTIONS = [
  { value: "checkmark", label: "check" },
  { value: "checkbox", label: "checkbox" },
] as const;

/** The canonical short option list reused across most examples. */
const ROLES = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
  { value: "billing", label: "Billing manager" },
] as const;

/** The same roles as a mutable `SelectOption[]` — passed as `options` so the
 *  multi-select trigger can mirror labels as pills. */
const ROLE_OPTS: SelectOption[] = ROLES.map((r) => ({ value: r.value, label: r.label }));

/** Roles carrying a one-line permission summary (supporting text). */
const ROLE_DESCRIPTIONS: SelectOption[] = [
  { value: "owner", label: "Owner", supportingText: "Full access" },
  { value: "admin", label: "Admin", supportingText: "Manage the team & billing" },
  { value: "editor", label: "Editor", supportingText: "Create & edit content" },
  { value: "viewer", label: "Viewer", supportingText: "Read-only access" },
];

/** People with avatars + handles — for the avatar-leading + supporting-text demos. */
const PEOPLE: SelectOption[] = [
  { value: "olivia", label: "Olivia Rhye", supportingText: "@olivia", avatar: { name: "Olivia Rhye", src: "https://i.pravatar.cc/80?img=5" } },
  { value: "phoenix", label: "Phoenix Baker", supportingText: "@phoenix", avatar: { name: "Phoenix Baker", src: "https://i.pravatar.cc/80?img=13" } },
  { value: "lana", label: "Lana Steiner", supportingText: "@lana", avatar: { name: "Lana Steiner", src: "https://i.pravatar.cc/80?img=45" } },
  { value: "demi", label: "Demi Wilkinson", supportingText: "@demi", avatar: { name: "Demi Wilkinson", src: "https://i.pravatar.cc/80?img=32" } },
];

/** Availability statuses shown with a leading status dot. */
const STATUSES: SelectOption[] = [
  { value: "online", label: "Online", dot: true },
  { value: "away", label: "Away", dot: true },
  { value: "busy", label: "Do not disturb", dot: true },
  { value: "offline", label: "Offline", dot: true },
];

/** Same roles, each with a leading lucide glyph (`iconName` drives the code-gen). */
const ICON_ROLES = [
  { value: "owner", label: "Owner", Icon: ShieldCheck, iconName: "ShieldCheck" },
  { value: "admin", label: "Admin", Icon: User, iconName: "User" },
  { value: "editor", label: "Editor", Icon: Pencil, iconName: "Pencil" },
  { value: "viewer", label: "Viewer", Icon: Eye, iconName: "Eye" },
  { value: "billing", label: "Billing manager", Icon: CreditCard, iconName: "CreditCard" },
] as const;

/** Roles as `SelectOption[]` with a leading icon node (for the "icons" option style). */
const ICON_OPTS: SelectOption[] = ICON_ROLES.map((r) => ({ value: r.value, label: r.label, leadingIcon: <r.Icon /> }));

/** The interactive playground's five option presets — each maps to a rich-option dataset. */
type OptionStyle = "plain" | "icons" | "avatars" | "dots" | "supporting";

const OPTION_STYLE_OPTIONS = [
  { value: "plain", label: "Plain" },
  { value: "icons", label: "Icon" },
  { value: "avatars", label: "Avatar" },
  { value: "dots", label: "Dot" },
  { value: "supporting", label: "Text" },
] as const;

/** Live `SelectOption[]` dataset per option style (passed as `options`). */
function styleData(style: OptionStyle): SelectOption[] {
  switch (style) {
    case "icons": {
      return ICON_OPTS;
    }
    case "avatars": {
      return PEOPLE;
    }
    case "dots": {
      return STATUSES;
    }
    case "supporting": {
      return ROLE_DESCRIPTIONS;
    }
    default: {
      return ROLE_OPTS;
    }
  }
}

const txt = (v: React.ReactNode) => String(v ?? "");

/** Code-gen for the `const options = [...]` array literal, per style. */
function styleItemsArrayLines(style: OptionStyle): string[] {
  switch (style) {
    case "icons": {
      return ICON_ROLES.map((r) => `  { value: "${r.value}", label: "${r.label}", leadingIcon: <${r.iconName} /> },`);
    }
    case "avatars": {
      return PEOPLE.map(
        (p) =>
          `  { value: "${p.value}", label: "${txt(p.label)}", supportingText: "${txt(p.supportingText)}", avatar: { src: "${p.avatar?.src}", name: "${p.avatar?.name}" } },`
      );
    }
    case "dots": {
      return STATUSES.map((o) => `  { value: "${o.value}", label: "${txt(o.label)}", dot: true },`);
    }
    case "supporting": {
      return ROLE_DESCRIPTIONS.map((o) => `  { value: "${o.value}", label: "${txt(o.label)}", supportingText: "${txt(o.supportingText)}" },`);
    }
    default: {
      return ROLE_OPTS.map((o) => `  { value: "${o.value}", label: "${txt(o.label)}" },`);
    }
  }
}

/** Grouped options in the data-first nested `options` shape (`{ label, options }[]`),
 *  each row carrying a leading globe glyph. */
const COUNTRY_OPTIONS = [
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
].map((g) => ({
  label: g.label,
  options: g.items.map((it) => ({ value: it.value, label: it.label, leadingIcon: <Globe /> })),
}));

/** A deliberately long list so the popup hits its per-size max-height cap and scrolls. */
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

/** A ~90-char label for the truncation edge case. */
const LONG_LABEL = "Editor with publishing rights, analytics access, billing visibility and quarterly review sign-off";

const LONG_OPTS: SelectOption[] = [
  { value: "short", label: "Viewer" },
  { value: "long", label: LONG_LABEL },
];

/** Grouped reviewers for the "Assign reviewers" power showcase. */
const REVIEWER_GROUPS = [
  {
    label: "Design",
    options: [
      { value: "olivia", label: "Olivia Rhye", supportingText: "@olivia", avatar: { name: "Olivia Rhye", src: "https://i.pravatar.cc/80?img=5" } },
      { value: "demi", label: "Demi Wilkinson", supportingText: "@demi", avatar: { name: "Demi Wilkinson", src: "https://i.pravatar.cc/80?img=32" } },
    ],
  },
  {
    label: "Engineering",
    options: [
      { value: "phoenix", label: "Phoenix Baker", supportingText: "@phoenix", avatar: { name: "Phoenix Baker", src: "https://i.pravatar.cc/80?img=13" } },
      {
        value: "lana",
        label: "Lana Steiner",
        supportingText: "Out of office",
        avatar: { name: "Lana Steiner", src: "https://i.pravatar.cc/80?img=45" },
        disabled: true,
      },
    ],
  },
];

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: SelectSize;
  label: string;
  placeholder: string;
  hint: string;
  tooltip: string;
  supportingText: string;
  optionStyle: OptionStyle;
  multiple: boolean;
  display: SelectDisplay;
  indicator: SelectIndicator;
  trailing: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  required: boolean;
  hideAsterisk: boolean;
  fullWidth: boolean;
};

function buildSelectCode(c: Cfg): string {
  // Data-first canonical form: one `<Select options=… />` renders the whole
  // trigger + listbox. (The compound `Select.Root`/`.Item` parts stay available
  // as an escape hatch — see the "Compound (escape hatch)" example below.)
  let optionLines = styleItemsArrayLines(c.optionStyle);
  if (c.trailing) optionLines = optionLines.map((l) => l.replace(/ },$/, ", trailingIcon: <kbd>⌘K</kbd> },"));
  const optionsBlock = ["const options = [", ...optionLines, "];"].join("\n");

  const attrs: string[] = ["options={options}"];
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.multiple) attrs.push("multiple");
  // Emit the indicator only when it differs from the auto default (checkbox for
  // multiple, checkmark for single).
  if (c.indicator !== (c.multiple ? "checkbox" : "checkmark")) attrs.push(`selectionIndicator="${c.indicator}"`);
  if (c.label) attrs.push(`label="${c.label}"`);
  if (c.tooltip) attrs.push(`tooltip="${c.tooltip}"`);
  if (c.hint) attrs.push(`hint="${c.hint}"`);
  if (c.error) attrs.push('error="Please select a role"');
  else if (c.invalid) attrs.push("invalid");
  if (c.disabled) attrs.push("disabled");
  if (c.required) attrs.push("required");
  if (c.required && c.hideAsterisk) attrs.push("hideRequiredIndicator");
  attrs.push(`placeholder="${c.placeholder}"`);
  if (c.multiple && c.display !== "count") attrs.push(`display="${c.display}"`);
  if (c.multiple && c.display === "count" && c.supportingText) attrs.push(`supportingText="${c.supportingText}"`);
  if (c.fullWidth) attrs.push("fullWidth");

  return [optionsBlock, "", "<Select", ...attrs.map((a) => `  ${a}`), "/>"].join("\n");
}

function SelectPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Role",
    placeholder: "Select a role",
    hint: "",
    tooltip: "",
    supportingText: "",
    optionStyle: "plain",
    multiple: false,
    display: "count",
    indicator: "checkmark",
    trailing: false,
    invalid: false,
    error: false,
    disabled: false,
    required: false,
    hideAsterisk: false,
    fullWidth: true,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const data = styleData(cfg.optionStyle);
  // The trailing ⌘K is per-option metadata now (mirrored on the trigger too) —
  // in the data-first form it lives on the option, not on a Select.Item child.
  const options: SelectOption[] = cfg.trailing
    ? data.map((o) => ({ ...o, trailingIcon: <kbd className="rounded border border-border px-1 font-sans text-xs text-fg-quaternary">⌘K</kbd> }))
    : data;

  const shared = {
    size: cfg.size,
    options,
    selectionIndicator: cfg.indicator,
    label: cfg.label || undefined,
    tooltip: cfg.tooltip || undefined,
    hint: cfg.hint || undefined,
    invalid: cfg.invalid,
    error: cfg.error ? "Please select a role" : undefined,
    disabled: cfg.disabled,
    required: cfg.required,
    hideRequiredIndicator: cfg.hideAsterisk,
    placeholder: cfg.placeholder,
    fullWidth: cfg.fullWidth,
  };

  // Single vs multiple are rendered as distinct trees (and keyed) so the value
  // type flips cleanly and Base UI remounts rather than reconciling string↔array.
  const preview = cfg.multiple ? (
    <Select key="multi" multiple display={cfg.display} supportingText={cfg.supportingText || undefined} {...shared} />
  ) : (
    <Select key="single" {...shared} />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Select playground</h3>
        <p className="text-sm text-fg-muted">
          Configure every prop and copy the generated code. Switch the option style to see icon / avatar / dot / supporting-text rows. Click the trigger to open
          the listbox.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <div className="w-full max-w-xs">{preview}</div>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Options">
            <SegmentedControl aria-label="Options" value={cfg.optionStyle} options={OPTION_STYLE_OPTIONS} onChange={(v) => set("optionStyle", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Tooltip" value={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          {cfg.multiple ? (
            <Field label="Trigger display">
              <SegmentedControl aria-label="Trigger display" value={cfg.display} options={DISPLAY_OPTIONS} onChange={(v) => set("display", v)} />
            </Field>
          ) : null}
          {cfg.multiple && cfg.display === "count" ? (
            <ControlTextInput label="Supporting text" value={cfg.supportingText} onChange={(v) => set("supportingText", v)} />
          ) : null}
          <Field label="Indicator">
            <SegmentedControl aria-label="Indicator" value={cfg.indicator} options={INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          </Field>
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? <ControlToggle label="Hide required *" checked={cfg.hideAsterisk} onChange={(v) => set("hideAsterisk", v)} /> : null}
          <ControlToggle label="Trailing (⌘K)" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildSelectCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- form demos */

function ControlledDemo() {
  const [role, setRole] = React.useState<string | null>("admin");
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Select label="Role" value={role} onValueChange={setRole} options={ROLE_OPTS} placeholder="Select a role" fullWidth />
      <p className="font-sans text-sm text-fg-muted">
        Current value: <code className="rounded bg-bg-subtle px-1 font-mono text-xs text-fg">{JSON.stringify(role)}</code>
      </p>
    </div>
  );
}

const CONTROLLED_CODE = `const [role, setRole] = useState<string | null>("admin");

<Select
  label="Role"
  value={role}
  onValueChange={setRole}
  options={options}
  placeholder="Select a role"
  fullWidth
/>`;

function FormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-sm flex-col items-start gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSubmitted(String(data.get("role")));
      }}
    >
      <Select name="role" required label="Role" defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
      <button
        type="submit"
        className="cursor-pointer rounded-md bg-bg-brand px-3 py-2 font-sans text-sm font-semibold text-fg-on-brand shadow-xs hover:bg-bg-brand-hover"
      >
        Submit
      </button>
      <p className="font-sans text-sm text-fg-muted">
        {submitted == null ? "Base UI renders a hidden native input, so name + required just work." : `FormData → role: "${submitted}"`}
      </p>
    </form>
  );
}

const FORM_CODE = `<form onSubmit={(e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  console.log(data.get("role"));
}}>
  <Select name="role" required label="Role" options={options} placeholder="Select a role" fullWidth />
  <button type="submit">Submit</button>
</form>`;

/* ---------------------------------------------------------------- page */

export function SelectPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Select"
        description="A single- or multi-select dropdown built on Base UI Select: a fixed-styled trigger with chevron, a portalled listbox popup with check or checkbox indicators, three sizes, rich options (leading icon / avatar / status dot + supporting text), a count or tags trigger for multi-select, groups, validity wiring, and a styled native <select> (NativeSelect) for platform pickers."
        importLine={'import { Select, NativeSelect } from "jenosizeui"'}
      />

      <SelectPlayground />

      <ExampleBlock
        hero
        title="Single, rich & multiple"
        description="The axes that change the look: a rich single-select (leading icons come from options and mirror onto the trigger), and a multiple-select rendering picks as pills."
      >
        <div className="w-56">
          <Select defaultValue="admin" options={ICON_OPTS} placeholder="Pick a role" fullWidth />
        </div>
        <div className="w-72">
          <Select multiple display="tags" defaultValue={["admin", "editor"]} options={ROLE_OPTS} placeholder="Select roles" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (h-9, asymmetric pl-3/pr-2.5) · md (h-10, default) · lg (h-11). Trigger height/padding/text, chevron size (16px at sm/md, 20px at lg) and item density all step with the size set on Root."
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <div key={s} className="w-48">
            <Select size={s} defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
          </div>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Rich options — icon · avatar · status dot · supporting text"
        description="One options-metadata axis, four datasets. Each option carries its own leading piece (avatar > leadingIcon > dot) and optional supportingText; because it comes from options, the selection is mirrored on the trigger too. Open any of them to see the rows."
      >
        <div className="w-56" data-fidelity="open">
          <Select defaultValue="admin" options={ICON_OPTS} placeholder="Pick a role" fullWidth />
        </div>
        <div className="w-64">
          <Select options={PEOPLE} defaultValue="olivia" placeholder="Assign to…" fullWidth />
        </div>
        <div className="w-56">
          <Select options={STATUSES} defaultValue="online" placeholder="Set status" fullWidth />
        </div>
        <div className="w-72">
          <Select options={ROLE_DESCRIPTIONS} defaultValue="admin" placeholder="Select a role" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Multiple — count & tags triggers"
        description={
          'Set multiple on Root: rows gain a left checkbox and the trigger shows an "N selected" count (the default). display="tags" mirrors each selected value as a view-only pill instead (labels come from options) — removal happens by unchecking rows; for removable pills-in-field use Combobox.'
        }
      >
        <div className="w-64" data-fidelity="open">
          <Select multiple defaultValue={["admin", "editor"]} options={ROLE_OPTS} placeholder="Select roles" supportingText="roles" fullWidth />
        </div>
        <div className="w-72">
          <Select multiple options={ROLE_OPTS} defaultValue={["admin", "editor", "viewer"]} placeholder="Select roles" display="tags" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Multiple — sizes & invalid"
        description="The multi trigger and its checkbox rows step with size like single-select, and the invalid ring works the same in multiple mode (Combobox parity)."
      >
        <div className="w-56">
          <Select multiple size="sm" defaultValue={["admin"]} options={ROLE_OPTS} placeholder="Select roles" fullWidth />
        </div>
        <div className="w-56">
          <Select multiple size="lg" defaultValue={["admin"]} options={ROLE_OPTS} placeholder="Select roles" fullWidth />
        </div>
        <div className="w-56">
          <Select multiple error="Pick at least one role" defaultValue={[]} options={ROLE_OPTS} placeholder="Select roles" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checkbox indicator & alignment"
        description={
          'selectionIndicator="checkbox" swaps the trailing brand check for a checkbox marker even in single-select — the same marker multi-select uses by default. Per-item selectionIndicatorAlign="right" moves the box to the trailing edge (compound form; UUI SelectItem axis — the checkmark itself is always trailing).'
        }
        code={`// Leading checkbox (default align="left")
<Select selectionIndicator="checkbox" defaultValue="editor" options={options} fullWidth />

// Trailing checkbox — per-item align (compound escape hatch)
<Select.Root selectionIndicator="checkbox" defaultValue="editor" options={options}>
  <Select.Trigger placeholder="Select a role" fullWidth />
  <Select.Content>
    {options.map((o) => (
      <Select.Item key={o.value} value={o.value} selectionIndicatorAlign="right">
        {o.label}
      </Select.Item>
    ))}
  </Select.Content>
</Select.Root>`}
      >
        <div className="w-56" data-fidelity="open">
          <Select selectionIndicator="checkbox" defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
        </div>
        <div className="w-56">
          <Select.Root selectionIndicator="checkbox" defaultValue="editor" options={ROLE_OPTS}>
            <Select.Trigger placeholder="Select a role" fullWidth />
            <Select.Content>
              {ROLES.map((r) => (
                <Select.Item key={r.value} value={r.value} selectionIndicatorAlign="right">
                  {r.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Nest options as { label, options } to section the list — the callable form renders a Select.GroupLabel per group. Labels are non-interactive; keyboard nav and type-ahead skip across them."
      >
        <div className="w-64">
          <Select options={COUNTRY_OPTIONS} defaultValue="jp" placeholder="Select a country" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default (placeholder) and selected · focus (tab to the trigger — the 2px brand ring fires on any focus and stays while open; click any trigger to see the open popup) · invalid without a message · error with a message · disabled Root · a single disabled option."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-56" data-fidelity="default">
              <Select options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
            <div className="w-56">
              <Select defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
            <div className="w-56" data-fidelity="focus">
              {/* Tab to it: focus:ring-2 fires on any focus, not just focus-visible. */}
              <Select label="Focus me (Tab)" defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-4">
            <div className="w-56" data-fidelity="invalid">
              <Select invalid options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
            <div className="w-56" data-fidelity="error">
              <Select error="Please select a role" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
            <div className="w-56" data-fidelity="disabled">
              <Select disabled defaultValue="admin" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-4">
            <div className="w-56">
              {/* A single disabled option (dimmed, unselectable) via `disabled` on the option. */}
              <Select
                defaultValue="owner"
                placeholder="Select a role"
                fullWidth
                options={[
                  { value: "owner", label: "Owner" },
                  { value: "admin", label: "Admin" },
                  { value: "editor", label: "Editor (locked)", disabled: true },
                  { value: "viewer", label: "Viewer" },
                ]}
              />
            </div>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases — truncation · empty · long list · width"
        description="A ~90-char label truncates in the w-56 trigger and in the popup rows. An empty options array renders an empty popup. A long list stops at the per-size max-height cap (14/16/20rem — UUI max-h-56/64/80) and scrolls with an edge fade. Auto width hugs content vs fullWidth; triggerClassName stays layout-only (e.g. max-w-56)."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-56">
              <Select defaultValue="long" options={LONG_OPTS} placeholder="Select a role" fullWidth />
            </div>
            <div className="w-56">
              <Select options={[]} placeholder="No roles available" fullWidth />
            </div>
            <div className="w-64">
              <Select
                defaultValue={slugify("Japan")}
                options={COUNTRIES.map((c) => ({ value: slugify(c), label: c }))}
                placeholder="Select a country"
                fullWidth
              />
            </div>
          </div>
          <div className="flex w-full max-w-sm flex-col gap-4">
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="Auto width (hugs content)" />
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="Full width (fills the row)" fullWidth />
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="triggerClassName caps width" fullWidth triggerClassName="max-w-56" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled"
        description="value + onValueChange make the selection fully controlled; the current value is echoed below."
        code={CONTROLLED_CODE}
      >
        <ControlledDemo />
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        description="Base UI renders a hidden native input, so name + required participate in normal form submission — submit to read the FormData entry. The required label gets a brand asterisk (hideRequiredIndicator suppresses it; tooltip adds a help-circle)."
        code={FORM_CODE}
      >
        <FormDemo />
        <div className="w-64">
          <Select
            label="Role"
            required
            hideRequiredIndicator
            tooltip="Why we ask"
            tooltipDescription="Roles decide what teammates can see and edit."
            options={ROLE_OPTS}
            placeholder="Required, * hidden"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Native select"
        description="NativeSelect styles the platform <select> — same bar geometry, ring, focus and chevron as the styled trigger, but the popup is the OS picker (best for mobile-first plain forms). Rows are text-only; validity and label/hint/error use the same Field scaffold."
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <div key={s} className="w-48">
            <NativeSelect
              size={s}
              label={`Role (${s})`}
              defaultValue="editor"
              options={[...ROLE_OPTS.map((o) => ({ value: o.value, label: String(o.label) }))]}
            />
          </div>
        ))}
        <div className="w-48">
          <NativeSelect label="Role" error="Please select a role" options={ROLE_OPTS.map((o) => ({ value: o.value, label: String(o.label) }))} />
        </div>
        <div className="w-48">
          <NativeSelect label="Role" disabled defaultValue="admin" options={ROLE_OPTS.map((o) => ({ value: o.value, label: String(o.label) }))} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Compound (escape hatch)"
        description="Drop to Select.Root / .Trigger / .Content / .Item when the data model can't express a row: per-Item slots (avatar / leadingIcon / trailingIcon / supportingText) are set directly on the Items and win over any options metadata of the same value. The callable form's footer prop pins custom nodes under the mapped options."
      >
        <div className="w-64" data-fidelity="open">
          <Select.Root label="Quick action">
            <Select.Trigger placeholder="Choose an action" fullWidth />
            <Select.Content>
              <Select.Item value="assign" leadingIcon={<User />} supportingText="Pick a teammate">
                Assign
              </Select.Item>
              <Select.Item value="olivia" avatar={{ name: "Olivia Rhye", src: "https://i.pravatar.cc/80?img=5" }} supportingText="@olivia">
                Olivia Rhye
              </Select.Item>
              <Select.Item
                value="archive"
                leadingIcon={<Archive />}
                trailingIcon={<kbd className="rounded border border-border px-1 font-sans text-xs text-fg-quaternary">⌘A</kbd>}
              >
                Archive
              </Select.Item>
            </Select.Content>
          </Select.Root>
        </div>
        <div className="w-64">
          <Select
            defaultValue="editor"
            options={ROLE_OPTS}
            placeholder="Select a role"
            fullWidth
            footer={
              <>
                <div className="-mx-1 my-1 h-px bg-border" />
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm font-medium text-fg-brand outline-none hover:bg-bg-subtle"
                >
                  <Plus className="size-4" /> Create new role
                </button>
              </>
            }
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Assign reviewers (power showcase)"
        description="Everything at once: data-first grouped options, multi-select with a wrapping tags trigger, avatars + supporting text, a disabled out-of-office row, required label + hint, and a footer escape hatch — one realistic PR-reviewers field."
      >
        <div className="w-96" data-fidelity="open">
          <Select
            multiple
            display="tags"
            required
            label="Reviewers"
            hint="They'll be notified on assignment"
            placeholder="Choose reviewers…"
            defaultValue={["olivia", "phoenix"]}
            options={REVIEWER_GROUPS}
            fullWidth
            footer={
              <>
                <div className="-mx-1 my-1 h-px bg-border" />
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm font-medium text-fg-brand outline-none hover:bg-bg-subtle"
                >
                  <UserPlus className="size-4" /> Invite teammate
                </button>
              </>
            }
          />
        </div>
      </ExampleBlock>
    </div>
  );
}
