import { ShieldCheck, User, Pencil, Eye, CreditCard, Globe, Plus, Archive, UserPlus } from "lucide-react";
import * as React from "react";

import {
  Select,
  NativeSelect,
  Avatar,
  Indicator,
  Input,
  cn,
  type SelectSize,
  type SelectOption,
  type SelectAction,
  type SelectDisplay,
  type SelectIndicator,
  type SelectIndicatorAlign,
  type OptionOrGroup,
  type NativeSelectSize,
} from "../../src";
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

/** Roles carrying a one-line permission summary (`supporting`). */
const ROLE_DESCRIPTIONS: SelectOption[] = [
  { value: "owner", label: "Owner", supporting: "Full access" },
  { value: "admin", label: "Admin", supporting: "Manage the team & billing" },
  { value: "editor", label: "Editor", supporting: "Create & edit content" },
  { value: "viewer", label: "Viewer", supporting: "Read-only access" },
];

const photo = (img: number) => `https://i.pravatar.cc/80?img=${img}`;

/** Raw people data — drives BOTH the live `leading` avatar node and the code-gen. */
const PEOPLE_RAW = [
  { value: "olivia", name: "Olivia Rhye", handle: "@olivia", img: 5 },
  { value: "phoenix", name: "Phoenix Baker", handle: "@phoenix", img: 13 },
  { value: "lana", name: "Lana Steiner", handle: "@lana", img: 45 },
  { value: "demi", name: "Demi Wilkinson", handle: "@demi", img: 32 },
] as const;

/** People with an avatar `leading` node + handle `supporting`. */
const PEOPLE: SelectOption[] = PEOPLE_RAW.map((p) => ({
  value: p.value,
  label: p.name,
  supporting: p.handle,
  leading: <Avatar size="xs" src={photo(p.img)} name={p.name} />,
}));

/** Availability statuses — a status-toned `Indicator` dot in `leading`. */
const STATUS_RAW = [
  { value: "online", label: "Online", tone: "success" },
  { value: "away", label: "Away", tone: "warning" },
  { value: "busy", label: "Do not disturb", tone: "error" },
  { value: "offline", label: "Offline", tone: "neutral" },
] as const;
const STATUSES: SelectOption[] = STATUS_RAW.map((s) => ({ value: s.value, label: s.label, leading: <Indicator color={s.tone} /> }));

/** Same roles, each with a leading lucide glyph (`iconName` drives the code-gen). */
const ICON_ROLES = [
  { value: "owner", label: "Owner", Icon: ShieldCheck, iconName: "ShieldCheck" },
  { value: "admin", label: "Admin", Icon: User, iconName: "User" },
  { value: "editor", label: "Editor", Icon: Pencil, iconName: "Pencil" },
  { value: "viewer", label: "Viewer", Icon: Eye, iconName: "Eye" },
  { value: "billing", label: "Billing manager", Icon: CreditCard, iconName: "CreditCard" },
] as const;

/** Roles as `SelectOption[]` with a bare icon node in `leading` (auto-sized by the slot). */
const ICON_OPTS: SelectOption[] = ICON_ROLES.map((r) => ({ value: r.value, label: r.label, leading: <r.Icon /> }));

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

/** Code-gen for the `const options = [...]` array literal, per style. Every rich
 *  slot is a node you pass — `leading` / `trailing` / `supporting`. */
function styleItemsArrayLines(style: OptionStyle): string[] {
  switch (style) {
    case "icons": {
      return ICON_ROLES.map((r) => `  { value: "${r.value}", label: "${r.label}", leading: <${r.iconName} /> },`);
    }
    case "avatars": {
      return PEOPLE_RAW.map(
        (p) => `  { value: "${p.value}", label: "${p.name}", supporting: "${p.handle}", leading: <Avatar size="xs" src="${photo(p.img)}" name="${p.name}" /> },`
      );
    }
    case "dots": {
      return STATUS_RAW.map((o) => `  { value: "${o.value}", label: "${o.label}", leading: <Indicator color="${o.tone}" /> },`);
    }
    case "supporting": {
      return ROLE_DESCRIPTIONS.map((o) => `  { value: "${o.value}", label: "${txt(o.label)}", supporting: "${txt(o.supporting)}" },`);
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
  options: g.items.map((it) => ({ value: it.value, label: it.label, leading: <Globe /> })),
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

/** A demo click handler stand-in (module-scope so it isn't recreated per render). */
const NOOP = () => {};

/** A ~90-char label for the truncation edge case. */
const LONG_LABEL = "Editor with publishing rights, analytics access, billing visibility and quarterly review sign-off";

/** Grouped reviewers for the multi-select tags story. Chips render the SAME
 *  `leading` node, so the avatar is kept small (`size="xs"`). */
const REVIEWER_GROUPS = [
  {
    label: "Design",
    options: [
      { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={photo(5)} name="Olivia Rhye" /> },
      { value: "demi", label: "Demi Wilkinson", supporting: "@demi", leading: <Avatar size="xs" src={photo(32)} name="Demi Wilkinson" /> },
    ],
  },
  {
    label: "Engineering",
    options: [
      { value: "phoenix", label: "Phoenix Baker", supporting: "@phoenix", leading: <Avatar size="xs" src={photo(13)} name="Phoenix Baker" /> },
      {
        value: "lana",
        label: "Lana Steiner",
        supporting: "Out of office",
        leading: <Avatar size="xs" src={photo(45)} name="Lana Steiner" />,
        disabled: true,
      },
    ],
  },
];

/* ---------------------------------------------------------------- shared shells */

/** Category heading — a titled divider between the four locked sections. */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Story shell: one live preview + the controls that drive it (+ optional footer).
 *  Keeps every behavioral playground visually consistent (matches AvatarPage). */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] items-start justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/** Skeleton shown (as the `emptyMessage`) while an async `options` fetch is in flight.
 *  Purely presentational (aria-hidden) — it stands in for the not-yet-loaded rows. */
function SkeletonRows({ rows = 3 }: { rows?: number }) {
  const widths = ["w-3/4", "w-2/3", "w-1/2", "w-3/5"];
  return (
    <div aria-hidden="true" className="flex flex-col gap-0.5 p-1">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-2 px-1 py-2">
          <span className="size-6 shrink-0 animate-pulse rounded-full bg-bg-muted" />
          <span className={`h-2.5 animate-pulse rounded bg-bg-muted ${widths[i % widths.length]}`} />
        </div>
      ))}
    </div>
  );
}

/* ================================================================ 1 · KITCHEN-SINK PLAYGROUND */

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
  // Data-first, flat-only form: one `<Select options=… />` renders the whole
  // trigger + listbox. Every row is `value + label + metadata` on the option;
  // there are no compound parts.
  let optionLines = styleItemsArrayLines(c.optionStyle);
  if (c.trailing) optionLines = optionLines.map((l) => l.replace(/ },$/, ", trailing: <kbd>⌘K</kbd> },"));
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
  // in the data-first form it lives on the option's `trailing` node.
  const options: SelectOption[] = cfg.trailing
    ? data.map((o) => ({ ...o, trailing: <kbd className="rounded border border-border px-1 font-sans text-xs text-fg-quaternary">⌘K</kbd> }))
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

/* ================================================================ 2 · STORIES */

/* -------- Story A: assignee picker (avatar + supporting rows) — a mini-playground -------- */

function AssigneeStory() {
  const [assignee, setAssignee] = React.useState<string | null>("olivia");
  const selected = PEOPLE.find((p) => p.value === assignee);

  return (
    <StoryPlayground
      title="Assignee picker — rich rows (avatar + supporting text)"
      description="The everyday people-picker: each row's leading node is an <Avatar> and supporting is an @handle, and the pick mirrors both onto the trigger. Change the assignee and watch the task card update."
      preview={
        <div className="w-full max-w-sm rounded-xl border border-border bg-bg p-5 shadow-sm">
          <p className="text-xs font-medium tracking-wide text-fg-muted uppercase">Task</p>
          <h4 className="mt-1 text-md font-semibold text-fg">Design review — checkout flow</h4>
          <div className="mt-4">
            <Select label="Assignee" value={assignee} onValueChange={(v) => setAssignee(v)} options={PEOPLE} placeholder="Assign to…" fullWidth />
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            {selected ? (
              <>
                Assigned to <span className="font-medium text-fg">{txt(selected.label)}</span> ({txt(selected.supporting)}).
              </>
            ) : (
              "Unassigned — pick a teammate above."
            )}
          </p>
        </div>
      }
      controls={
        <>
          <Field label="Assignee">
            <SegmentedControl
              aria-label="Assignee"
              value={assignee ?? "none"}
              options={[...PEOPLE.map((p) => ({ value: p.value, label: txt(p.label).split(" ", 1)[0] ?? p.value })), { value: "none", label: "None" }]}
              onChange={(v) => setAssignee(v === "none" ? null : v)}
            />
          </Field>
          <p className="text-xs text-fg-muted">
            Selecting a row and this segmented control both drive the same controlled <code className="rounded bg-bg-muted px-1">value</code>.
          </p>
        </>
      }
      footer={
        <CodeBlock
          code={`const [assignee, setAssignee] = useState<string | null>("olivia");

const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={src} name="Olivia Rhye" /> },
  // …
];

<Select
  label="Assignee"
  value={assignee}
  onValueChange={setAssignee}
  options={people}
  placeholder="Assign to…"
  fullWidth
/>`}
        />
      }
    />
  );
}

const GLANCE_CODE = `{/* rich single-select — avatar + @handle rows; the pick mirrors onto the trigger */}
const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={src} name="Olivia Rhye" /> },
  // …
];
<Select options={people} defaultValue="olivia" placeholder="Assign to…" fullWidth />

{/* multi-select — display="tags" mirrors each pick as a view-only pill */}
const roles = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  // …
];
<Select multiple display="tags" options={roles} defaultValue={["admin", "editor"]} placeholder="Select roles" fullWidth />

{/* grouped listbox — nested { label, options }[] draws a section divider */}
const countries = [
  { label: "Asia", options: [{ value: "jp", label: "Japan", leading: <Globe /> }, /* … */] },
  // …
];
<Select options={countries} defaultValue="jp" placeholder="Select a country" fullWidth />

{/* checkbox indicator — the multi-select marker, even in single-select */}
<Select selectionIndicator="checkbox" options={roles} defaultValue="editor" placeholder="Select a role" fullWidth />`;

const REVIEWERS_CODE = `const groups = [
  { label: "Design", options: [{ value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={…} name="Olivia Rhye" /> }, /* … */] },
  { label: "Engineering", options: [/* … */, { value: "lana", label: "Lana Steiner", supporting: "Out of office", disabled: true }] },
];

<Select
  multiple
  display="tags"
  required
  label="Reviewers"
  hint="They'll be notified on assignment"
  placeholder="Choose reviewers…"
  defaultValue={["olivia", "phoenix"]}
  options={groups}
  fullWidth
  actions={[
    { label: "Invite teammate", icon: <UserPlus />, onClick: inviteTeammate },
    { label: "See all teammates", onClick: seeAll },
  ]}
/>`;

const ADDRESS_CODE = `const countries = [
  { label: "Asia", options: [{ value: "th", label: "Thailand", leading: <Globe /> }, /* … */] },
  { label: "Europe", options: [/* … */] },
  { label: "Americas", options: [/* … */] },
];

<Select label="Country / region" options={countries} defaultValue="th" placeholder="Select a country" fullWidth />`;

/* ================================================================ 3 · BEHAVIORAL (the rubric) */

/* -------- Empty: an empty options array + the emptyMessage escape hatch -------- */

type EmptyScenario = "bare" | "message" | "cta";
const EMPTY_OPTIONS = [
  { value: "bare", label: "Empty popup" },
  { value: "message", label: "Message" },
  { value: "cta", label: "CTA node" },
] as const;
const EMPTY_NOTE: Record<EmptyScenario, string> = {
  bare: "options={[]} renders a valid — but blank — popup. Fine for a control that's simply awaiting data, but it tells the reader nothing.",
  message: "Fill the empty listbox with an emptyMessage string: any copy reads far better than a blank panel.",
  cta: "emptyMessage is a ReactNode, so the empty state can carry an action — e.g. “No teammates found. Invite by email →”.",
};

/** An empty-state node with a CTA — proves `emptyMessage` takes any ReactNode. */
const EMPTY_CTA = (
  <div className="px-3 py-6 text-center text-sm text-fg-muted">
    No teammates found.{" "}
    <button type="button" className="cursor-pointer font-medium text-fg-brand outline-none hover:underline focus-visible:underline">
      Invite by email →
    </button>
  </div>
);

function emptyMessageFor(scenario: EmptyScenario): React.ReactNode {
  if (scenario === "message") return "No roles yet — create the first one";
  if (scenario === "cta") return EMPTY_CTA;
  return undefined;
}

function buildEmptyCode(scenario: EmptyScenario): string {
  if (scenario === "cta")
    return `<Select
  label="Assignee"
  options={[]}
  placeholder="Search teammates…"
  emptyMessage={
    <div className="px-3 py-6 text-center text-sm text-fg-muted">
      No teammates found.{" "}
      <button className="font-medium text-fg-brand hover:underline">Invite by email →</button>
    </div>
  }
  fullWidth
/>`;
  if (scenario === "message")
    return `<Select label="Role" options={[]} placeholder="No roles yet" emptyMessage="No roles yet — create the first one" fullWidth />`;
  return `// A valid but blank listbox.
<Select label="Role" options={[]} placeholder="No roles available" fullWidth />`;
}

function EmptyPlayground() {
  const [scenario, setScenario] = React.useState<EmptyScenario>("cta");
  return (
    <StoryPlayground
      title="Empty options"
      description="An empty options array is legal — the popup just opens blank. When a list can be empty, pass an emptyMessage — a string, or a full ReactNode with a CTA — instead of showing nothing."
      preview={
        <div className="w-full max-w-xs" data-fidelity="open">
          <Select
            key={scenario}
            label={scenario === "cta" ? "Assignee" : "Role"}
            options={[]}
            placeholder={scenario === "bare" ? "No roles available" : scenario === "cta" ? "Search teammates…" : "No roles yet"}
            emptyMessage={emptyMessageFor(scenario)}
            fullWidth
          />
        </div>
      }
      controls={
        <Field label="Empty style">
          <SegmentedControl aria-label="Empty style" value={scenario} options={EMPTY_OPTIONS} onChange={(v) => setScenario(v)} />
        </Field>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{EMPTY_NOTE[scenario]}</p>
          <CodeBlock code={buildEmptyCode(scenario)} />
        </div>
      }
    />
  );
}

/* -------- Loading / async: fetch on open → skeleton → results (or empty) -------- */

type AsyncResult = "results" | "empty";
const ASYNC_OPTIONS = [
  { value: "results", label: "Loads teammates" },
  { value: "empty", label: "Loads nothing" },
] as const;
type AsyncStatus = "idle" | "loading" | "loaded";

function buildAsyncCode(result: AsyncResult): string {
  return [
    "// A tiny presentational skeleton that fills the popup while options load.",
    "const SkeletonRows = () => (",
    '  <div aria-hidden className="flex flex-col gap-0.5 p-1">',
    "    {Array.from({ length: 3 }, (_, i) => (",
    '      <div key={i} className="flex items-center gap-2 px-1 py-2">',
    '        <span className="size-6 shrink-0 animate-pulse rounded-full bg-bg-muted" />',
    '        <span className="h-2.5 w-2/3 animate-pulse rounded bg-bg-muted" />',
    "      </div>",
    "    ))}",
    "  </div>",
    ");",
    "",
    "// Fetch on the first open; show a skeleton in the empty popup while it's in flight,",
    "// then feed the results in as `options`. While `options` is empty the `emptyMessage`",
    "// node fills the listbox — a skeleton mid-fetch, a “no results” line when loaded empty.",
    'const [status, setStatus] = useState<"idle" | "loading" | "loaded">("idle");',
    "const [people, setPeople] = useState<SelectOption[]>([]);",
    "",
    "<Select",
    '  label="Assignee"',
    '  placeholder="Search teammates…"',
    "  options={people}",
    "  onOpenChange={(open) => {",
    '    if (!open || status !== "idle") return;',
    '    setStatus("loading");',
    "    api.fetchTeammates().then((rows) => {",
    `      setPeople(rows); // ${result === "empty" ? "[] → empty state" : "avatar + @handle rows"}`,
    '      setStatus("loaded");',
    "    });",
    "  }}",
    "  emptyMessage={",
    '    status === "loading" ? <SkeletonRows /> :',
    '    status === "loaded" ? "No teammates found" : undefined',
    "  }",
    "  fullWidth",
    "/>",
  ].join("\n");
}

function AsyncPlayground() {
  const [result, setResult] = React.useState<AsyncResult>("results");
  const [status, setStatus] = React.useState<AsyncStatus>("idle");
  const [attempt, setAttempt] = React.useState(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  // Re-arm: forget the fetch and remount (closed) so the next open fetches fresh.
  const reset = () => {
    clearTimeout(timer.current);
    setStatus("idle");
    setAttempt((a) => a + 1);
  };

  // Fires on the first open — mock a 900 ms fetch, then flip to loaded.
  const startFetch = () => {
    if (status !== "idle") return;
    setStatus("loading");
    timer.current = setTimeout(() => setStatus("loaded"), 900);
  };

  const data = status === "loaded" && result === "results" ? PEOPLE : [];
  const emptyMessage = status === "loading" ? <SkeletonRows /> : status === "loaded" && data.length === 0 ? "No teammates found" : undefined;

  return (
    <StoryPlayground
      title="Loading / async options"
      description="Real listboxes fetch their rows. Open the trigger to kick off a mocked 900 ms fetch — the popup shows a skeleton, then the rows fill in (or a “no results” footer). “Re-arm” resets so you can watch it again."
      preview={
        <div className="w-full max-w-xs" data-fidelity="open">
          <Select
            key={`${result}-${attempt}`}
            label="Assignee"
            options={data}
            emptyMessage={emptyMessage}
            onOpenChange={(open) => {
              if (open) startFetch();
            }}
            placeholder="Search teammates…"
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <Field label="Fetch returns">
            <SegmentedControl
              aria-label="Fetch returns"
              value={result}
              options={ASYNC_OPTIONS}
              onChange={(v) => {
                setResult(v);
                reset();
              }}
            />
          </Field>
          <button
            type="button"
            onClick={reset}
            disabled={status === "idle"}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted disabled:opacity-50"
          >
            Re-arm fetch
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {status === "idle"
              ? "Idle — open the trigger to start the fetch."
              : status === "loading"
                ? "Loading… the skeleton holds the popup until the rows arrive."
                : data.length > 0
                  ? `Loaded ${data.length} teammates.`
                  : "Loaded 0 rows — the footer shows the empty state."}
          </p>
          <CodeBlock code={buildAsyncCode(result)} />
        </div>
      }
    />
  );
}

/* -------- Footer & listbox extras: EVERY meta / actions / empty / grouped config in one place -------- */

/* The footer/extras showcase. The scattered "open a Select to discover it" problem is that a
 * footer only shows inside the popup — so there was no single view of what a listbox can pin
 * under (or in place of) its options. This one playground enumerates the whole range via a
 * "Footer configuration" selector, keeps the popup pinned OPEN, and code-gens each. Covers the
 * 1–10 use-cases we settled on: 1·create, 2·count, 3·see-all, 4/7·multiple/bulk, 6·empty-CTA,
 * 9·grouped divider, 10·load-more. */

type FooterConfig = "none" | "create" | "seeAll" | "multiple" | "count" | "loadMore" | "emptyCta" | "grouped";

const FOOTER_CONFIG_OPTIONS = [
  { value: "none", label: "None — plain list" },
  { value: "create", label: "Create action (1)" },
  { value: "seeAll", label: "See-all action (3)" },
  { value: "multiple", label: "Multiple / bulk actions (4·7)" },
  { value: "count", label: "Count meta (2)" },
  { value: "loadMore", label: "Count + load more (2·10)" },
  { value: "emptyCta", label: "Empty + CTA node (6)" },
  { value: "grouped", label: "Grouped divider (9)" },
] as const;

const FOOTER_NOTE: Record<FooterConfig, string> = {
  none: "The baseline — options only, no footer. Everything below pins onto this.",
  create: "actions renders a brand ＋Create row under the options — add a new one without leaving the picker.",
  seeAll: "A lone action doubles as a navigational escape hatch — “See all results” when the list is only a preview.",
  multiple: "actions is an array, so rows stack — invite + see-all, or bulk operations. The control owns the look; you pass label + intent.",
  count: "meta is a muted, non-interactive status line (here a count). It never intercepts keyboard nav.",
  loadMore: "meta + actions together: a “Showing N of M” count plus a “Load more” row that pages in the rest WITHOUT closing the popup.",
  emptyCta: "With no options, emptyMessage fills the panel — and it takes any ReactNode, so the empty state carries its own CTA.",
  grouped: "Nested { label, options }[] draws a group-label divider between clusters; labels are inert and keyboard nav skips them.",
};

/** Roles split into two titled clusters — the divider demo (use-case 9). */
const ROLE_GROUPS: OptionOrGroup<SelectOption>[] = [
  {
    label: "Standard",
    options: [
      { value: "viewer", label: "Viewer" },
      { value: "editor", label: "Editor" },
    ],
  },
  {
    label: "Privileged",
    options: [
      { value: "admin", label: "Admin" },
      { value: "owner", label: "Owner" },
    ],
  },
];

function buildFooterCode(config: FooterConfig, loaded: number, total: number): string {
  switch (config) {
    case "create": {
      return `<Select label="Role" options={roles} placeholder="Select a role"
  actions={[{ label: "Create new role", icon: <Plus />, onClick: createRole }]}   // 1 · create
/>`;
    }
    case "seeAll": {
      return `<Select label="Role" options={roles} placeholder="Select a role"
  actions={[{ label: "See all 42 results", onClick: goToResults }]}   // 3 · navigational
/>`;
    }
    case "multiple": {
      return `<Select label="Assignee" options={roles} placeholder="Assign a teammate"
  actions={[                                                     // 4 · 7 — rows stack
    { label: "Invite teammate", icon: <UserPlus />, onClick: invite },
    { label: "See all teammates", onClick: seeAll },
  ]}
/>`;
    }
    case "count": {
      return `<Select label="Role" options={roles} placeholder="Select a role"
  meta="Showing 5 of 42"   // 2 · muted status line, no interaction
/>`;
    }
    case "loadMore": {
      const remaining = total - loaded;
      // Serialize the label from the SAME clamped expression the preview renders, so the
      // last page reads "Load 2 more" in both the popup and the code.
      const step = Math.min(5, remaining);
      return `const [loaded, setLoaded] = useState(5);
const opts = countries.slice(0, loaded);

<Select label="Country" options={opts} placeholder="Select a country"
  meta={\`Showing \${loaded} of ${total}\`}                              // 2 · count
  actions={${remaining > 0 ? `[{ label: "Load ${step} more", onClick: () => setLoaded((n) => n + 5) }]` : "undefined"}}   // 10 · load more
/>`;
    }
    case "emptyCta": {
      return `<Select label="Assignee" options={[]} placeholder="Search teammates…"
  emptyMessage={                                          // 6 · any ReactNode
    <div className="px-3 py-6 text-center text-sm text-fg-muted">
      No teammates found. <button className="font-medium text-fg-brand hover:underline">Invite by email →</button>
    </div>
  }
/>`;
    }
    case "grouped": {
      return `<Select label="Role" placeholder="Select a role"
  options={[                                              // 9 · group-label dividers
    { label: "Standard", options: [{ value: "viewer", label: "Viewer" }, { value: "editor", label: "Editor" }] },
    { label: "Privileged", options: [{ value: "admin", label: "Admin" }, { value: "owner", label: "Owner" }] },
  ]}
/>`;
    }
    default: {
      return `<Select label="Role" options={roles} placeholder="Select a role" />`;
    }
  }
}

function FooterPlayground() {
  const [config, setConfig] = React.useState<FooterConfig>("create");
  // Starts closed so the section doesn't grab focus / scroll-jump on page load.
  const [open, setOpen] = React.useState(false);
  const total = COUNTRIES.length;
  const [loaded, setLoaded] = React.useState(5);
  const remaining = total - loaded;

  // Switch config AND (re)open the popup so the footer is instantly visible. A plain
  // onClick is enough because the popup is non-modal (see `modal={false}` below), so
  // the press reaches the button instead of being swallowed by a dismiss layer.
  const selectConfig = (next: FooterConfig) => {
    setConfig(next);
    setLoaded(5);
    setOpen(true);
  };

  const options: OptionOrGroup<SelectOption>[] =
    config === "emptyCta"
      ? []
      : config === "grouped"
        ? ROLE_GROUPS
        : config === "loadMore"
          ? COUNTRIES.slice(0, loaded).map((c) => ({ value: slugify(c), label: c }))
          : ROLE_OPTS;

  const meta = config === "count" ? "Showing 5 of 42" : config === "loadMore" ? `Showing ${loaded} of ${total}` : undefined;

  const actions: SelectAction[] | undefined =
    config === "create"
      ? [{ label: "Create new role", icon: <Plus />, onClick: NOOP }]
      : config === "seeAll"
        ? [{ label: "See all 42 results", onClick: NOOP }]
        : config === "multiple"
          ? [
              { label: "Invite teammate", icon: <UserPlus />, onClick: NOOP },
              { label: "See all teammates", onClick: NOOP },
            ]
          : config === "loadMore" && remaining > 0
            ? [{ label: `Load ${Math.min(5, remaining)} more`, onClick: () => setLoaded((n) => Math.min(total, n + 5)) }]
            : undefined;

  return (
    <StoryPlayground
      title="Footer & listbox extras — every configuration"
      description="A footer only appears inside the open popup, so here is the whole range in one place. Pick a configuration — the list stays open so you SEE each footer/extra render. Covers create, count, see-all, multiple, load-more, empty-CTA, and the grouped divider."
      preview={
        /* pb reserves vertical room so the pinned-open popup floats over the panel, not the code below. */
        <div className="w-full max-w-xs pb-72" data-fidelity="open">
          <Select
            label={config === "emptyCta" || config === "multiple" ? "Assignee" : config === "loadMore" ? "Country" : "Role"}
            options={options}
            open={open}
            onOpenChange={setOpen}
            // Non-modal: the open popup does NOT block outside pointer events, so
            // the "Footer configuration" buttons beside it stay clickable while the
            // list is open (a modal Select swallows that first press to dismiss).
            modal={false}
            placeholder={config === "emptyCta" ? "Search teammates…" : config === "loadMore" ? "Select a country" : "Select a role"}
            meta={meta}
            actions={actions}
            emptyMessage={config === "emptyCta" ? EMPTY_CTA : undefined}
            fullWidth
          />
        </div>
      }
      controls={
        <Field label="Footer configuration">
          <div className="flex flex-col gap-1">
            {FOOTER_CONFIG_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => selectConfig(o.value)}
                className={cn(
                  "rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  config === o.value ? "bg-bg-brand text-fg-on-brand" : "text-fg-secondary hover:bg-bg-muted"
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </Field>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{FOOTER_NOTE[config]}</p>
          <CodeBlock code={buildFooterCode(config, loaded, total)} />
        </div>
      }
    />
  );
}

/* -------- Overflow: many options → the max-height cap scrolls; long labels truncate -------- */

const LENGTH_OPTIONS = [
  { value: "short", label: "5 options" },
  { value: "long", label: "32 options" },
] as const;
const LABEL_OPTIONS = [
  { value: "short", label: "Short labels" },
  { value: "long", label: "Long labels" },
] as const;

function overflowData(length: "short" | "long", labels: "short" | "long"): SelectOption[] {
  const source = length === "long" ? COUNTRIES : COUNTRIES.slice(0, 5);
  return source.map((c) => ({ value: slugify(c), label: labels === "long" ? `${c} — regional data-residency & billing zone (${slugify(c)})` : c }));
}

function buildOverflowCode(length: "short" | "long", labels: "short" | "long", size: SelectSize): string {
  const attrs = [size !== "md" ? `size="${size}"` : "", "options={countries}", 'defaultValue="argentina"', 'placeholder="Select a country"', "fullWidth"]
    .filter(Boolean)
    .map((a) => `  ${a}`);
  const note =
    length === "long"
      ? "// 32 rows > the per-size cap (14/16/20rem) → the popup scrolls with an edge fade."
      : "// A short list sizes to its content — no scroll.";
  const labelNote = labels === "long" ? "\n// Long labels truncate in the trigger AND in each row." : "";
  return `${note}${labelNote}\n<Select\n${attrs.join("\n")}\n/>`;
}

function OverflowPlayground() {
  const [length, setLength] = React.useState<"short" | "long">("long");
  const [labels, setLabels] = React.useState<"short" | "long">("short");
  const [size, setSize] = React.useState<SelectSize>("md");
  const data = overflowData(length, labels);
  return (
    <StoryPlayground
      title="Overflow & truncation"
      description="A long list never becomes a floor-to-ceiling menu: the popup caps at its per-size max-height (14/16/20rem) and scrolls with an edge fade. Over-long labels truncate in the trigger and in each row rather than wrapping."
      preview={
        <div className="w-full max-w-72" data-fidelity="open">
          <Select key={`${length}-${labels}-${size}`} size={size} options={data} defaultValue={data[0]?.value} placeholder="Select a country" fullWidth />
        </div>
      }
      controls={
        <>
          <Field label="List length">
            <SegmentedControl aria-label="List length" value={length} options={LENGTH_OPTIONS} onChange={(v) => setLength(v)} />
          </Field>
          <Field label="Label length">
            <SegmentedControl aria-label="Label length" value={labels} options={LABEL_OPTIONS} onChange={(v) => setLabels(v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
        </>
      }
      footer={<CodeBlock code={buildOverflowCode(length, labels, size)} />}
    />
  );
}

/* -------- Error in a form: the Field validity contract on submit -------- */

const ERROR_FORM_CODE = `const [role, setRole] = useState<string | null>(null);
const [error, setError] = useState<string>();

<form
  onSubmit={(e) => {
    e.preventDefault();
    setError(role ? undefined : "Please select a role");
  }}
>
  <Select
    label="Role"
    required
    value={role}
    onValueChange={(v) => { setRole(v); setError(undefined); }}
    options={roles}
    hint="Decides what this teammate can see and edit"
    error={error}                 // non-empty error ⇒ invalid + hint hidden
    placeholder="Select a role"
    fullWidth
  />
  <Button type="submit">Add teammate</Button>
</form>`;

function ErrorFormPlayground() {
  const [role, setRole] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [added, setAdded] = React.useState<string | null>(null);

  return (
    <StoryPlayground
      title="Error / invalid in a form"
      description="The Field contract in a real submit flow: a non-empty error implies invalid (red ring + aria-invalid) and hides the hint while it shows. Submit with nothing selected to see it fire; pick a role to clear it."
      preview={
        <form
          className="flex w-full max-w-sm flex-col items-start gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (role) {
              setAdded(role);
              setError(undefined);
            } else {
              setError("Please select a role");
              setAdded(null);
            }
          }}
        >
          <Select
            label="Role"
            required
            value={role}
            onValueChange={(v) => {
              setRole(v);
              setError(undefined);
              setAdded(null);
            }}
            options={ROLE_DESCRIPTIONS}
            hint="Decides what this teammate can see and edit"
            error={error}
            placeholder="Select a role"
            fullWidth
          />
          <button
            type="submit"
            className="cursor-pointer rounded-md bg-bg-brand px-3 py-2 font-sans text-sm font-semibold text-fg-on-brand shadow-xs hover:bg-bg-brand-hover"
          >
            Add teammate
          </button>
          {added ? (
            <p className="font-sans text-sm text-fg-success">Added with role “{txt(ROLE_DESCRIPTIONS.find((r) => r.value === added)?.label)}”.</p>
          ) : null}
        </form>
      }
      controls={
        <p className="text-sm text-fg-muted">
          This story is driven by the form itself — submit empty, then pick a role. The <code className="rounded bg-bg-muted px-1">error</code> string is the
          only thing toggling validity.
        </p>
      }
      footer={<CodeBlock code={ERROR_FORM_CODE} />}
    />
  );
}

/* -------- Open & selected interaction: controlled open + value with a live readout -------- */

const INTERACTION_CODE = `const [open, setOpen] = useState(false);
const [value, setValue] = useState<string | null>("editor");

<Select
  label="Role"
  open={open}
  onOpenChange={setOpen}
  value={value}
  onValueChange={setValue}
  options={roles}
  placeholder="Select a role"
  fullWidth
/>`;

function InteractionPlayground() {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState<string | null>("editor");
  return (
    <StoryPlayground
      title="Open & selected interaction"
      description="open and value are both controllable. The 2px brand ring stays on the trigger the whole time the popup is open (not just on focus-visible); the highlighted row follows the keyboard. Drive open from the toggle and watch the state readout."
      preview={
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Select
            label="Role"
            open={open}
            onOpenChange={setOpen}
            value={value}
            onValueChange={(v) => setValue(v)}
            options={ROLE_OPTS}
            placeholder="Select a role"
            fullWidth
          />
          <dl className="flex gap-4 font-mono text-xs text-fg-muted">
            <div className="flex gap-1">
              <dt>open:</dt>
              <dd className="font-medium text-fg">{String(open)}</dd>
            </div>
            <div className="flex gap-1">
              <dt>value:</dt>
              <dd className="font-medium text-fg">{JSON.stringify(value)}</dd>
            </div>
          </dl>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Open" checked={open} onChange={setOpen} />
          <button
            type="button"
            onClick={() => setValue(null)}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Clear selection
          </button>
        </>
      }
      footer={<CodeBlock code={INTERACTION_CODE} />}
    />
  );
}

/* ================================================================ 4 · THE FAMILY — NativeSelect */

type NativeCfg = {
  size: NativeSelectSize;
  label: string;
  hint: string;
  tooltip: string;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  required: boolean;
  hideAsterisk: boolean;
  fullWidth: boolean;
};

const NATIVE_ROLE_OPTIONS = ROLE_OPTS.map((o) => ({ value: o.value, label: String(o.label) }));

function buildNativeCode(c: NativeCfg): string {
  const attrs: string[] = ["options={options}"];
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.label) attrs.push(`label="${c.label}"`);
  if (c.tooltip) attrs.push(`tooltip="${c.tooltip}"`);
  if (c.hint) attrs.push(`hint="${c.hint}"`);
  if (c.error) attrs.push('error="Please select a role"');
  else if (c.invalid) attrs.push("invalid");
  if (c.disabled) attrs.push("disabled");
  if (c.required) attrs.push("required");
  if (c.required && c.hideAsterisk) attrs.push("hideRequiredIndicator");
  attrs.push('defaultValue="editor"');
  if (c.fullWidth) attrs.push("fullWidth");
  const optionsBlock = `const options = [\n${NATIVE_ROLE_OPTIONS.map((o) => `  { value: "${o.value}", label: "${o.label}" },`).join("\n")}\n];`;
  return [optionsBlock, "", "<NativeSelect", ...attrs.map((a) => `  ${a}`), "/>"].join("\n");
}

function NativeSelectPlayground() {
  const [cfg, setCfg] = React.useState<NativeCfg>({
    size: "md",
    label: "Role",
    hint: "",
    tooltip: "",
    invalid: false,
    error: false,
    disabled: false,
    required: false,
    hideAsterisk: false,
    fullWidth: true,
  });

  function set<K extends keyof NativeCfg>(key: K, value: NativeCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="NativeSelect playground"
      description="The styled platform <select>: same bar geometry, ring, focus and chevron as the styled trigger, but the popup is the OS picker (best for mobile-first plain forms). Rows are text-only; label/hint/error/validity use the same Field scaffold."
      preview={
        <div className="w-full max-w-xs">
          <NativeSelect
            size={cfg.size}
            label={cfg.label || undefined}
            tooltip={cfg.tooltip || undefined}
            hint={cfg.hint || undefined}
            invalid={cfg.invalid}
            error={cfg.error ? "Please select a role" : undefined}
            disabled={cfg.disabled}
            required={cfg.required}
            hideRequiredIndicator={cfg.hideAsterisk}
            defaultValue="editor"
            fullWidth={cfg.fullWidth}
            options={NATIVE_ROLE_OPTIONS}
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Tooltip" value={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? <ControlToggle label="Hide required *" checked={cfg.hideAsterisk} onChange={(v) => set("hideAsterisk", v)} /> : null}
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </>
      }
      footer={<CodeBlock code={buildNativeCode(cfg)} />}
    />
  );
}

/* ================================================================ 5 · REFERENCE helpers */

/** Currencies for the seamless add-on reference (short labels — an add-on segment is narrow). */
const CURRENCIES = [
  { value: "usd", label: "USD" },
  { value: "eur", label: "EUR" },
  { value: "thb", label: "THB" },
];

const SEAMLESS_CODE = `const currencies = [
  { value: "usd", label: "USD" },
  { value: "eur", label: "EUR" },
  { value: "thb", label: "THB" },
];

{/* in an add-on slot — seamless drops the box; the slot owns the divider + size-matched bleed */}
<Input
  label="Price per seat"
  leading="$"
  placeholder="0.00"
  trailingAddon={<Select seamless aria-label="Currency" options={currencies} defaultValue="usd" />}
  fullWidth
/>

{/* standalone — still boxless, but it keeps its own inset focus ring */}
<Select seamless aria-label="Currency" options={currencies} defaultValue="usd" />`;

const ALIGN_OPTIONS = [
  { value: "left", label: "left (default)" },
  { value: "right", label: "right" },
] as const;

const ALIGN_CODE = `const options = [
  { value: "owner", label: "Owner" },
  { value: "editor", label: "Editor" },
  // …
];

{/* leading checkbox — the default align="left" */}
<Select selectionIndicator="checkbox" selectionIndicatorAlign="left" options={options} defaultValue="editor" placeholder="Select a role" fullWidth />

{/* trailing checkbox — one root prop moves the marker on EVERY row */}
<Select selectionIndicator="checkbox" selectionIndicatorAlign="right" options={options} defaultValue="editor" placeholder="Select a role" fullWidth />`;

/** The alignment axis exists ONLY on popup rows, so a closed trigger demonstrates nothing.
 *  Pin the popup open (non-modal, with reserved room below) and flip the axis in place. */
function AlignReference() {
  const [align, setAlign] = React.useState<SelectIndicatorAlign>("left");
  const [open, setOpen] = React.useState(false);

  return (
    <div className="flex w-full flex-col gap-4 pb-72">
      <div className="w-56">
        <Field label="Marker edge">
          <SegmentedControl
            aria-label="Marker edge"
            value={align}
            options={ALIGN_OPTIONS}
            onChange={(v) => {
              setAlign(v);
              setOpen(true);
            }}
          />
        </Field>
      </div>
      <div className="w-56" data-fidelity="open">
        <Select
          selectionIndicator="checkbox"
          selectionIndicatorAlign={align}
          defaultValue="editor"
          options={ROLE_OPTS}
          placeholder="Select a role"
          open={open}
          onOpenChange={setOpen}
          modal={false}
          fullWidth
        />
      </div>
    </div>
  );
}

/** Reference toggle for the blocks whose subject lives INSIDE the popup. */
function OpenToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-fit rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
    >
      {open ? "Close the list" : "Open the list"}
    </button>
  );
}

/** The group-label dividers only exist inside the popup, so the closed trigger shows
 *  nothing — pin it open on demand (non-modal, with reserved room below). */
function GroupsReference() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex w-full flex-col items-start gap-4 pb-72">
      <OpenToggle open={open} onToggle={() => setOpen((o) => !o)} />
      <div className="w-64" data-fidelity="open">
        <Select options={COUNTRY_OPTIONS} defaultValue="jp" placeholder="Select a country" open={open} onOpenChange={setOpen} modal={false} fullWidth />
      </div>
    </div>
  );
}

/* ================================================================ page */

export function SelectPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Select"
        description="A single- or multi-select dropdown built on Base UI Select: a fixed-styled trigger with chevron, a portalled listbox popup with check or checkbox indicators, three sizes, rich options (leading icon / avatar / status dot + supporting text), a count or tags trigger for multi-select, groups, validity wiring, and a styled native <select> (NativeSelect) for platform pickers."
        importLine={'import { Select, NativeSelect } from "jenosizeui"'}
      />

      {/* ============================ 1 · KITCHEN-SINK PLAYGROUND ============================ */}
      <SelectPlayground />

      {/* ================================= 2 · STORIES ================================= */}
      <Category
        title="Stories"
        description="Select doing real work — the data-first options prop is the canonical API; lead with it. These are the contexts it actually ships in."
      />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct forms in one row: a rich single-select (avatar + handle), a multi-select rendering picks as tags, a grouped country listbox, and the checkbox indicator. Every one is a single data-first `<Select options=… />`."
        code={GLANCE_CODE}
      >
        <div className="w-56">
          <Select options={PEOPLE} defaultValue="olivia" placeholder="Assign to…" fullWidth />
        </div>
        <div className="w-72">
          <Select multiple display="tags" defaultValue={["admin", "editor"]} options={ROLE_OPTS} placeholder="Select roles" fullWidth />
        </div>
        <div className="w-56">
          <Select options={COUNTRY_OPTIONS} defaultValue="jp" placeholder="Select a country" fullWidth />
        </div>
        <div className="w-56">
          <Select selectionIndicator="checkbox" defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
        </div>
      </ExampleBlock>

      <AssigneeStory />

      <ExampleBlock
        title="Reviewers — multi-select rendering tags"
        description='A PR reviewers field: multiple + display="tags" mirrors each pick as a view-only pill (labels + avatars come from options), grouped by team, with a disabled out-of-office row and TWO pinned footer actions (invite + see-all). Removal happens by unchecking rows — for removable pills-in-field, use Combobox.'
        code={REVIEWERS_CODE}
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
            actions={[
              { label: "Invite teammate", icon: <UserPlus className="size-4" />, onClick: () => {} },
              { label: "See all teammates", onClick: () => {} },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Country / region — a grouped listbox"
        description="Shipping address forms group long lists so they stay scannable. Nest options as { label, options }[] and Select renders a group label per section; labels are non-interactive and keyboard nav skips across them."
        code={ADDRESS_CODE}
      >
        <form className="grid w-full max-w-md grid-cols-2 gap-4">
          <div className="col-span-2">
            <Select label="Country / region" options={COUNTRY_OPTIONS} defaultValue="th" placeholder="Select a country" fullWidth />
          </div>
          <div className="col-span-2">
            <ControlTextInput label="Address line" value="121/1 Rama IX Rd" onChange={() => {}} />
          </div>
          <ControlTextInput label="City" value="Bangkok" onChange={() => {}} />
          <ControlTextInput label="Postal code" value="10310" onChange={() => {}} />
        </form>
      </ExampleBlock>

      {/* ============================ 3 · BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: an empty list, an async fetch, an overflowing/long list, the error contract in a form, and controlled open/selection. Media-resilience is N/A — a listbox renders no media of its own (its avatar rows lean on Avatar's own fallbacks)."
      />

      <EmptyPlayground />
      <AsyncPlayground />
      <FooterPlayground />
      <OverflowPlayground />
      <ErrorFormPlayground />
      <InteractionPlayground />

      {/* ============================== 4 · THE FAMILY ====================================== */}
      <Category title="The Select family" description="NativeSelect — the styled platform <select> — with its own fully-configurable playground." />

      <NativeSelectPlayground />

      {/* =============================== 5 · REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every axis, size, indicator, slot, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9, asymmetric pl-3/pr-2.5) · md (h-10, default) · lg (h-11). Trigger height/padding/text, chevron size (16px at sm/md, 20px at lg) and item density all step with the size prop."
        code={`const options = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  // …
];

<Select size="sm" options={options} defaultValue="editor" placeholder="Select a role" fullWidth />

<Select size="md" options={options} defaultValue="editor" placeholder="Select a role" fullWidth />

<Select size="lg" options={options} defaultValue="editor" placeholder="Select a role" fullWidth />`}
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <div key={s} className="w-48">
            <Select size={s} defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
          </div>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Rich options — icon · avatar · status dot · supporting text"
        description="One `leading`-node axis, four datasets. Each option drops its own node into leading (an <Avatar>, a bare icon, or a colored dot) plus optional supporting text; because it comes from options, the selection mirrors onto the trigger too. Open any of them to see the rows."
        code={`{/* icon rows — a bare lucide glyph in \`leading\` (auto-sized by the slot) */}
const iconRoles = [
  { value: "owner", label: "Owner", leading: <ShieldCheck /> },
  { value: "admin", label: "Admin", leading: <User /> },
  // …
];
<Select options={iconRoles} defaultValue="admin" placeholder="Pick a role" fullWidth />

{/* avatar rows — an <Avatar> in \`leading\` + an @handle in \`supporting\` */}
const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={src} name="Olivia Rhye" /> },
  // …
];
<Select options={people} defaultValue="olivia" placeholder="Assign to…" fullWidth />

{/* status-dot rows — a status-toned Indicator dot in \`leading\` */}
const statuses = [
  { value: "online", label: "Online", leading: <Indicator color="success" /> },
  { value: "away", label: "Away", leading: <Indicator color="warning" /> },
  // …
];
<Select options={statuses} defaultValue="online" placeholder="Set status" fullWidth />

{/* supporting text — a one-line description under each label */}
const roles = [
  { value: "owner", label: "Owner", supporting: "Full access" },
  { value: "admin", label: "Admin", supporting: "Manage the team & billing" },
  // …
];
<Select options={roles} defaultValue="admin" placeholder="Select a role" fullWidth />`}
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
          'Set the multiple prop: rows gain a left checkbox and the trigger shows an "N selected" count (the default). display="tags" mirrors each selected value as a view-only pill instead (labels come from options).'
        }
        code={`const roles = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  // …
];

{/* count trigger (default) — "N selected"; name the noun with supportingText */}
<Select multiple options={roles} defaultValue={["admin", "editor"]} supportingText="roles" placeholder="Select roles" fullWidth />

{/* tags trigger — each pick mirrored as a view-only pill */}
<Select multiple display="tags" options={roles} defaultValue={["admin", "editor", "viewer"]} placeholder="Select roles" fullWidth />`}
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
        code={`const roles = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  // …
];

{/* small multi-select */}
<Select multiple size="sm" options={roles} defaultValue={["admin"]} placeholder="Select roles" fullWidth />

{/* large multi-select */}
<Select multiple size="lg" options={roles} defaultValue={["admin"]} placeholder="Select roles" fullWidth />

{/* invalid — the error ring works the same in multiple mode */}
<Select multiple error="Pick at least one role" options={roles} defaultValue={[]} placeholder="Select roles" fullWidth />`}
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
          'selectionIndicator="checkbox" swaps the trailing brand check for a checkbox marker even in single-select — the same marker multi-select uses by default. selectionIndicatorAlign="right" moves the box to the trailing edge (UUI SelectItem axis — the checkmark itself is always trailing). The axis only exists on popup rows, so flip the marker edge below and the list stays open to show it.'
        }
        code={ALIGN_CODE}
      >
        <AlignReference />
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Nest options as { label, options } to section the list — Select renders a group label per section. Labels are non-interactive; keyboard nav and type-ahead skip across them. Open the list to see the dividers."
        code={`const countries = [
  { label: "Asia", options: [{ value: "jp", label: "Japan", leading: <Globe /> }, /* … */] },
  { label: "Europe", options: [/* … */] },
  { label: "Americas", options: [/* … */] },
];

<Select options={countries} defaultValue="jp" placeholder="Select a country" fullWidth />`}
      >
        <GroupsReference />
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default (placeholder) and selected · focus (tab to the trigger — the 2px brand ring fires on any focus and stays while open) · invalid without a message · error with a message · disabled Select · a single disabled option."
        code={`const roles = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

{/* default — placeholder, nothing selected */}
<Select options={roles} placeholder="Select a role" fullWidth />

{/* selected value */}
<Select options={roles} defaultValue="editor" placeholder="Select a role" fullWidth />

{/* focus — the 2px brand ring fires on any focus, not just focus-visible */}
<Select label="Focus me (Tab)" options={roles} defaultValue="editor" placeholder="Select a role" fullWidth />

{/* invalid — red ring, no message */}
<Select invalid options={roles} placeholder="Select a role" fullWidth />

{/* error — invalid + a message (the hint is hidden while it shows) */}
<Select error="Please select a role" options={roles} placeholder="Select a role" fullWidth />

{/* disabled control */}
<Select disabled options={roles} defaultValue="admin" placeholder="Select a role" fullWidth />

{/* a single disabled option — dimmed + unselectable via \`disabled\` on the option */}
<Select
  defaultValue="owner"
  placeholder="Select a role"
  fullWidth
  options={[
    { value: "owner", label: "Owner" },
    { value: "editor", label: "Editor (locked)", disabled: true },
    { value: "viewer", label: "Viewer" },
  ]}
/>`}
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
        title="Width — auto · full · capped"
        description="Auto width hugs content; fullWidth fills the row; triggerClassName stays layout-only (e.g. max-w-56 to cap it). A ~90-char label truncates in the trigger and in the popup rows."
        code={`const roles = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  // …
];

{/* auto width — hugs its content (no fullWidth) */}
<Select options={roles} defaultValue="owner" placeholder="Auto width (hugs content)" />

{/* full width — fills the row */}
<Select options={roles} defaultValue="owner" placeholder="Full width (fills the row)" fullWidth />

{/* capped — triggerClassName stays layout-only (max-w-56) */}
<Select options={roles} defaultValue="owner" placeholder="triggerClassName caps width" fullWidth triggerClassName="max-w-56" />

{/* long label — truncates in the trigger and in each row */}
<Select
  defaultValue="long"
  placeholder="Select a role"
  fullWidth
  options={[
    { value: "short", label: "Viewer" },
    { value: "long", label: "Editor with publishing rights, analytics access, billing visibility and quarterly review sign-off" },
  ]}
/>`}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="flex w-full max-w-sm flex-col gap-4">
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="Auto width (hugs content)" />
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="Full width (fills the row)" fullWidth />
            <Select defaultValue="owner" options={ROLE_OPTS} placeholder="triggerClassName caps width" fullWidth triggerClassName="max-w-56" />
          </div>
          <div className="w-56">
            <Select
              defaultValue="long"
              placeholder="Select a role"
              fullWidth
              options={[
                { value: "short", label: "Viewer" },
                { value: "long", label: LONG_LABEL },
              ]}
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & in a form"
        description="value + onValueChange make the selection controlled; Base UI also renders a hidden native input, so name + required participate in normal form submission. tooltip adds a help-circle; hideRequiredIndicator suppresses the asterisk while keeping required semantics."
        code={`{/* controlled + native form participation — name + required submit like any input */}
<Select name="role" required label="Role" defaultValue="editor" options={roles} placeholder="Select a role" fullWidth />

{/* tooltip help-circle + hideRequiredIndicator (keeps required semantics, drops the *) */}
<Select
  label="Role"
  required
  hideRequiredIndicator
  tooltip="Why we ask"
  tooltipDescription="Roles decide what teammates can see and edit."
  options={roles}
  placeholder="Required, * hidden"
  fullWidth
/>`}
      >
        <div className="w-64">
          <Select name="role" required label="Role" defaultValue="editor" options={ROLE_OPTS} placeholder="Select a role" fullWidth />
        </div>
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
        title="Per-option nodes & footer actions"
        description="Every display slot is a node you pass — `leading` (an <Avatar>, an icon, a dot), `trailing` (a ⌘-hint / badge), and `supporting` — so even a heterogeneous list is a single data-first `<Select options=… />`. `actions` pins bounded, brand-styled footer rows (＋ Create, See all, …) under the options."
        code={`{/* per-option nodes — leading (icon / avatar), trailing (⌘-hint), and supporting */}
const items = [
  { value: "assign", label: "Assign", leading: <User />, supporting: "Pick a teammate" },
  { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={src} name="Olivia Rhye" /> },
  { value: "archive", label: "Archive", leading: <Archive />, trailing: <kbd>⌘A</kbd> },
];
<Select label="Quick action" options={items} placeholder="Choose an action" fullWidth />

{/* actions — bounded, brand-styled footer rows pinned under the options */}
<Select
  defaultValue="editor"
  options={roles}
  placeholder="Select a role"
  fullWidth
  actions={[{ label: "Create new role", icon: <Plus />, onClick: createRole }]}
/>`}
      >
        <div className="w-64" data-fidelity="open">
          <Select
            label="Quick action"
            placeholder="Choose an action"
            fullWidth
            options={[
              { value: "assign", label: "Assign", leading: <User />, supporting: "Pick a teammate" },
              { value: "olivia", label: "Olivia Rhye", supporting: "@olivia", leading: <Avatar size="xs" src={photo(5)} name="Olivia Rhye" /> },
              {
                value: "archive",
                label: "Archive",
                leading: <Archive />,
                trailing: <kbd className="rounded border border-border px-1 font-sans text-xs text-fg-quaternary">⌘A</kbd>,
              },
            ]}
          />
        </div>
        <div className="w-64">
          <Select
            defaultValue="editor"
            options={ROLE_OPTS}
            placeholder="Select a role"
            fullWidth
            actions={[{ label: "Create new role", icon: <Plus className="size-4" />, onClick: () => {} }]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Seamless — flush inside an Input add-on"
        description="seamless drops the trigger's own box (radius / ring / shadow / bg) and bypasses the field chrome so the picker reads as one segment of the host field — the divider, the size-matched bleed and the focus outline all belong to the <Input>. There is no label/hint/error in this mode: name it with aria-label. Standalone, a seamless trigger stays boxless but keeps its own inset focus ring."
        code={SEAMLESS_CODE}
      >
        <div className="w-full max-w-sm">
          <Input
            label="Price per seat"
            leading="$"
            placeholder="0.00"
            trailingAddon={<Select seamless aria-label="Currency" options={CURRENCIES} defaultValue="usd" />}
            fullWidth
          />
        </div>
        <div className="w-24">
          <Select seamless aria-label="Currency" options={CURRENCIES} defaultValue="usd" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="NativeSelect — sizes, error & disabled"
        description="The platform <select> across sizes plus its validity + disabled treatments, so the family's exhaustive coverage lives here alongside Select's."
        code={`const options = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  // …
];

{/* sizes — sm · md · lg, same bar geometry as the styled trigger */}
<NativeSelect size="sm" label="Role (sm)" options={options} defaultValue="editor" />
<NativeSelect size="md" label="Role (md)" options={options} defaultValue="editor" />
<NativeSelect size="lg" label="Role (lg)" options={options} defaultValue="editor" />

{/* error — the Field validity contract (a non-empty error ⇒ invalid) */}
<NativeSelect label="Role" error="Please select a role" options={options} />

{/* disabled */}
<NativeSelect label="Role" disabled options={options} defaultValue="admin" />`}
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <div key={s} className="w-48">
            <NativeSelect size={s} label={`Role (${s})`} defaultValue="editor" options={NATIVE_ROLE_OPTIONS} />
          </div>
        ))}
        <div className="w-48">
          <NativeSelect label="Role" error="Please select a role" options={NATIVE_ROLE_OPTIONS} />
        </div>
        <div className="w-48">
          <NativeSelect label="Role" disabled defaultValue="admin" options={NATIVE_ROLE_OPTIONS} />
        </div>
      </ExampleBlock>
    </div>
  );
}
