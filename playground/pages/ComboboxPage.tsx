import * as React from "react";

import { Card, Badge, Avatar, Button, Combobox, Indicator, InputAddon, cn } from "../../src";
import {
  MegaphoneIcon,
  CodeIcon,
  CommandIcon,
  CircleDollarSignIcon,
  GlobeIcon,
  HeadphonesIcon,
  Layers3Icon,
  PaletteIcon,
  PlusIcon,
  SearchIcon,
  TagIcon,
  LanguagesIcon,
  UserIcon,
  UserPlusIcon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { SLOT_OPTIONS, slotCode, slotProps, type SlotChoice } from "../ui/controls/slotControls";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import type { ComboboxDisplay, ComboboxIndicatorAlign, ComboboxIndicator, ComboboxOption, ComboboxSize, OptionOrGroup } from "../../src";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[220px] items-start", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const INDICATOR_OPTIONS = [
  { value: "checkmark", label: "check" },
  { value: "checkbox", label: "checkbox" },
] as const;

const ALIGN_OPTIONS = [
  { value: "left", label: "left" },
  { value: "right", label: "right" },
] as const;

/** Read a `ReactNode` label/supporting back as plain text (for readouts + code-gen). */
const txt = (v: React.ReactNode) => String(v ?? "");

const photo = (img: number) => `https://i.pravatar.cc/80?img=${img}`;

/** The canonical country list — the searchable single-select dataset. */
const COUNTRY_RAW = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  { value: "de", label: "Germany" },
  { value: "fr", label: "France" },
  { value: "br", label: "Brazil" },
  { value: "ca", label: "Canada" },
  { value: "au", label: "Australia" },
  { value: "in", label: "India" },
  { value: "za", label: "South Africa" },
] as const;

const COUNTRIES: ComboboxOption[] = COUNTRY_RAW.map((c) => ({ value: c.value, label: c.label }));
const COUNTRIES_ICON: ComboboxOption[] = COUNTRY_RAW.map((c) => ({ value: c.value, label: c.label, leading: <GlobeIcon /> }));

/** A deliberately long country list so the popup hits its per-size max-height cap and scrolls. */
const MANY_COUNTRY_NAMES = [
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

/** The workspace directory — the async people-search dataset (avatar + email rows). */
const PEOPLE_RAW = [
  { value: "olivia", name: "Olivia Rhye", email: "olivia@example.com", img: 5 },
  { value: "phoenix", name: "Phoenix Baker", email: "phoenix@example.com", img: 13 },
  { value: "lana", name: "Lana Steiner", email: "lana@example.com", img: 45 },
  { value: "demi", name: "Demi Wilkinson", email: "demi@example.com", img: 32 },
  { value: "candice", name: "Candice Wu", email: "candice@example.com", img: 47 },
  { value: "natali", name: "Natali Craig", email: "natali@example.com", img: 26 },
  { value: "drew", name: "Drew Cano", email: "drew@example.com", img: 8 },
  { value: "orlando", name: "Orlando Diggs", email: "orlando@example.com", img: 15 },
] as const;

const PEOPLE: ComboboxOption[] = PEOPLE_RAW.map((p) => ({
  value: p.value,
  label: p.name,
  supporting: p.email,
  leading: <Avatar size="xs" src={photo(p.img)} name={p.name} alt="" />,
}));

/** Topic tags — the multi-select (removable chips) dataset. `code` drives the `renderChip` demo. */
const TOPIC_RAW = [
  { value: "design", label: "Design", code: "DSGN", Icon: PaletteIcon, iconName: "PaletteIcon" },
  { value: "eng", label: "Engineering", code: "ENG", Icon: CodeIcon, iconName: "CodeIcon" },
  { value: "marketing", label: "Marketing", code: "MKTG", Icon: MegaphoneIcon, iconName: "MegaphoneIcon" },
  { value: "sales", label: "Sales", code: "SALE", Icon: CircleDollarSignIcon, iconName: "CircleDollarSignIcon" },
  { value: "support", label: "Support", code: "SUPP", Icon: HeadphonesIcon, iconName: "HeadphonesIcon" },
  { value: "ops", label: "Operations", code: "OPS", Icon: Layers3Icon, iconName: "Layers3Icon" },
] as const;

const TOPICS: ComboboxOption[] = TOPIC_RAW.map((t) => ({ value: t.value, label: t.label }));
const TOPICS_ICON: ComboboxOption[] = TOPIC_RAW.map((t) => ({ value: t.value, label: t.label, leading: <t.Icon /> }));

/** Roles carrying a one-line permission summary (`supporting`). */
const ROLE_DESCRIPTIONS: ComboboxOption[] = [
  { value: "owner", label: "Owner", supporting: "Full access" },
  { value: "admin", label: "Admin", supporting: "Manage the team & billing" },
  { value: "editor", label: "Editor", supporting: "Create & edit content" },
  { value: "viewer", label: "Viewer", supporting: "Read-only access" },
];

/** Availability statuses — a status-toned `Indicator` dot in `leading`. */
const STATUS_RAW = [
  { value: "online", label: "Online", tone: "success" },
  { value: "away", label: "Away", tone: "warning" },
  { value: "busy", label: "Do not disturb", tone: "error" },
  { value: "offline", label: "Offline", tone: "neutral" },
] as const;

const STATUSES: ComboboxOption[] = STATUS_RAW.map((s) => ({ value: s.value, label: s.label, leading: <Indicator color={s.tone} /> }));

const LANGUAGES: ComboboxOption[] = [
  { value: "en", label: "English", leading: <LanguagesIcon /> },
  { value: "th", label: "Thai", leading: <LanguagesIcon /> },
  { value: "ja", label: "Japanese", leading: <LanguagesIcon /> },
  { value: "de", label: "German", leading: <LanguagesIcon /> },
  { value: "fr", label: "French", leading: <LanguagesIcon /> },
  { value: "es", label: "Spanish", leading: <LanguagesIcon />, disabled: true },
];

/** Command-palette rows — a leading glyph plus a trailing ⌘-hint, both via `options`. */
const COMMANDS: ComboboxOption[] = [
  {
    value: "new-doc",
    label: "New document",
    leading: <PlusIcon />,
    trailing: (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘N
      </Badge>
    ),
  },
  {
    value: "search",
    label: "Search everything",
    leading: <GlobeIcon />,
    trailing: (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘K
      </Badge>
    ),
  },
  {
    value: "invite",
    label: "Invite teammate",
    leading: <UserPlusIcon />,
    trailing: (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘I
      </Badge>
    ),
  },
  {
    value: "settings",
    label: "Open settings",
    leading: <Layers3Icon />,
    trailing: (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘,
      </Badge>
    ),
  },
  {
    value: "profile",
    label: "Your profile",
    leading: <UserIcon />,
    trailing: (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘P
      </Badge>
    ),
  },
];

/** Grouped options — the nested `{ label, options }[]` shape (AGENTS §11). */
const FRAMEWORK_GROUPS: OptionOrGroup<ComboboxOption>[] = [
  {
    label: "Frontend",
    options: [
      { value: "react", label: "React", leading: <Layers3Icon /> },
      { value: "vue", label: "Vue", leading: <Layers3Icon /> },
      { value: "svelte", label: "Svelte", leading: <Layers3Icon /> },
      { value: "solid", label: "Solid", leading: <Layers3Icon /> },
    ],
  },
  {
    label: "Backend",
    options: [
      { value: "express", label: "Express", leading: <CodeIcon /> },
      { value: "nest", label: "NestJS", leading: <CodeIcon /> },
      { value: "fastify", label: "Fastify", leading: <CodeIcon /> },
      { value: "django", label: "Django", leading: <CodeIcon /> },
    ],
  },
];

const LONG_OPTIONS: ComboboxOption[] = [
  { value: "1", label: "Antidisestablishmentarianism research working group (Northern division)", leading: <TagIcon /> },
  { value: "2", label: "Supercalifragilisticexpialidocious onboarding & enablement programme", leading: <TagIcon /> },
  { value: "3", label: "Pneumonoultramicroscopicsilicovolcanoconiosis awareness committee", leading: <TagIcon /> },
  { value: "4", label: "Short one", leading: <TagIcon /> },
];

/** A long query seeded into the field so its text overflows and the scroll-fade is visible. */
const LONG_QUERY = "Supercalifragilisticexpialidocious onboarding & enablement programme";

/** A demo click handler stand-in (module scope so it isn't recreated per render). */
const NOOP = () => {};

/* ---------------------------------------------------------------- shared shells */

/** Story shell: one live preview + the controls that drive it (+ optional footer).
 *  Keeps every behavioral playground visually consistent (matches AvatarPage / SelectPage). */
/** Reference toggle for the blocks whose subject lives INSIDE the popup. */
function OpenToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-fit rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
    >
      {open ? "Close the list" : "Open the list"}
    </button>
  );
}

/* ================================================================ 1 · KITCHEN-SINK PLAYGROUND */

/** The playground's option presets — each maps to a rich-option dataset. */
type OptionStyle = "plain" | "icons" | "avatars" | "dots" | "supporting" | "grouped";

const OPTION_STYLE_OPTIONS = [
  { value: "plain", label: "Plain" },
  { value: "icons", label: "Icon" },
  { value: "avatars", label: "Avatar" },
  { value: "dots", label: "Dot" },
  { value: "supporting", label: "Text" },
  { value: "grouped", label: "Groups" },
] as const;

/** Live options per style (the SAME array the code-gen serializes from). */
function styleData(style: OptionStyle): OptionOrGroup<ComboboxOption>[] {
  switch (style) {
    case "icons": {
      return COUNTRIES_ICON;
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
    case "grouped": {
      return FRAMEWORK_GROUPS;
    }
    default: {
      return COUNTRIES;
    }
  }
}

/** The `const options = [...]` literal per style — every rich slot is a node you pass. */
function styleOptionLines(style: OptionStyle): string[] {
  switch (style) {
    case "icons": {
      return COUNTRY_RAW.map((c) => `  { value: "${c.value}", label: "${c.label}", leading: <GlobeIcon /> },`);
    }
    case "avatars": {
      return PEOPLE_RAW.map(
        (p) =>
          `  { value: "${p.value}", label: "${p.name}", supporting: "${p.email}", leading: <Avatar size="xs" src="${photo(p.img)}" name="${p.name}" alt="" /> },`
      );
    }
    case "dots": {
      return STATUS_RAW.map((s) => `  { value: "${s.value}", label: "${s.label}", leading: <Indicator color="${s.tone}" /> },`);
    }
    case "supporting": {
      return ROLE_DESCRIPTIONS.map((o) => `  { value: "${o.value}", label: "${txt(o.label)}", supporting: "${txt(o.supporting)}" },`);
    }
    case "grouped": {
      return [
        `  { label: "Frontend", options: [{ value: "react", label: "React", leading: <Layers3Icon /> }, { value: "vue", label: "Vue", leading: <Layers3Icon /> }] },`,
        `  { label: "Backend", options: [{ value: "express", label: "Express", leading: <CodeIcon /> }, { value: "nest", label: "NestJS", leading: <CodeIcon /> }] },`,
      ];
    }
    default: {
      return COUNTRY_RAW.map((c) => `  { value: "${c.value}", label: "${c.label}" },`);
    }
  }
}

/** The placeholder each preset ships with — one source for the live field AND the code. */
function stylePlaceholder(style: OptionStyle, multiple: boolean): string {
  if (style === "avatars") return multiple ? "Add teammates…" : "Search teammates…";
  if (style === "dots") return "Set your status…";
  if (style === "supporting") return "Search roles…";
  if (style === "grouped") return "Search frameworks…";
  return multiple ? "Add countries…" : "Search countries…";
}

type Cfg = {
  size: ComboboxSize;
  label: string;
  hint: string;
  tooltip: boolean;
  optionStyle: OptionStyle;
  multiple: boolean;
  display: ComboboxDisplay;
  /** `0` = no cap (the `maxRows` prop left off). */
  maxRows: number;
  indicator: ComboboxIndicator;
  indicatorAlign: ComboboxIndicatorAlign;
  clearable: boolean;
  searchGlyph: boolean;
  kbd: boolean;
  scrollFade: boolean;
  loading: boolean;
  action: boolean;
  meta: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  fullWidth: boolean;
  affix: SlotChoice;
};

/* The returned string is example source code, so the literal JSX braces
   (`options={options}`) are intentional, not real interpolation. */
/** Combobox owns no leading glyph, so the icon choice is the ONLY thing that renders on that edge. */
const CB_SLOT_DEMO = { icon: <CommandIcon />, iconCode: "<CommandIcon />", leadingText: "in:", trailingText: "⌘K", addonText: "in:", buttonLabel: "Go" };

function buildComboboxCode(c: Cfg): string {
  // Data-first, flat-only form: one `<Combobox options=… />` renders AND filters the
  // whole field + popup (built-in case-insensitive "contains"). Async search opts out
  // via `filter={null}` + `onInputChange`; a pinned "＋ Create" row is `actions`.
  const optionsBlock = ["const options = [", ...styleOptionLines(c.optionStyle), "];"].join("\n");

  const attrs: string[] = ["options={options}"];
  if (c.multiple) attrs.push("multiple");
  if (c.multiple && c.display !== "tags") attrs.push(`display="${c.display}"`);
  if (c.multiple && c.display === "tags" && c.maxRows > 0) attrs.push(`maxRows={${c.maxRows}}`);
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.label) attrs.push(`label="${c.label}"`);
  if (c.hint) attrs.push(`hint="${c.hint}"`);
  if (c.tooltip) attrs.push('tooltip="What is this?"', 'tooltipDescription="It decides what we bill and where."');
  // Emit the indicator only when it differs from the auto default (checkbox for
  // multiple, checkmark for single).
  const defaultIndicator = c.multiple ? "checkbox" : "checkmark";
  if (c.indicator !== defaultIndicator) attrs.push(`selectionIndicator="${c.indicator}"`);
  if (c.indicator === "checkbox" && c.indicatorAlign !== "left") attrs.push(`selectionIndicatorAlign="${c.indicatorAlign}"`);
  attrs.push(`placeholder="${stylePlaceholder(c.optionStyle, c.multiple)}"`);
  if (c.clearable) attrs.push("clearable");
  if (!c.searchGlyph) attrs.push("leading={null}");
  if (c.kbd) attrs.push(`trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>}`);
  if (!c.multiple && c.scrollFade) attrs.push("scrollFade");
  if (c.loading) attrs.push("loading", 'loadingMessage="Searching…"');
  if (c.meta) attrs.push('meta="Showing 10 of 240"');
  if (c.action) attrs.push('actions={[{ label: "Create new option", icon: <PlusIcon />, onClick: createOption }]}');
  if (c.required) attrs.push("required");
  if (c.error) attrs.push('error="Please pick at least one."');
  else if (c.invalid) attrs.push("invalid");
  if (c.disabled) attrs.push("disabled");
  if (!c.multiple && c.readOnly) attrs.push("readOnly");
  const slot = slotCode(c.affix, CB_SLOT_DEMO);
  if (slot) attrs.push(slot);
  if (!c.fullWidth) attrs.push("fullWidth={false}");

  return [optionsBlock, "", "<Combobox", ...attrs.map((a) => `  ${a}`), "/>"].join("\n");
}

function ComboboxPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Country",
    hint: "",
    tooltip: false,
    optionStyle: "plain",
    multiple: false,
    display: "tags",
    maxRows: 0,
    indicator: "checkmark",
    indicatorAlign: "left",
    clearable: true,
    searchGlyph: true,
    kbd: false,
    scrollFade: false,
    loading: false,
    action: false,
    meta: false,
    invalid: false,
    error: false,
    disabled: false,
    readOnly: false,
    required: false,
    fullWidth: true,
    affix: "none",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const shared = {
    size: cfg.size,
    options: styleData(cfg.optionStyle),
    label: cfg.label || undefined,
    hint: cfg.hint || undefined,
    tooltip: cfg.tooltip ? "What is this?" : undefined,
    tooltipDescription: cfg.tooltip ? "It decides what we bill and where." : undefined,
    selectionIndicator: cfg.indicator,
    selectionIndicatorAlign: cfg.indicatorAlign,
    placeholder: stylePlaceholder(cfg.optionStyle, cfg.multiple),
    clearable: cfg.clearable,
    leading: cfg.searchGlyph ? undefined : null,
    trailing: cfg.kbd ? (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘K
      </Badge>
    ) : undefined,
    loading: cfg.loading,
    loadingMessage: cfg.loading ? "Searching…" : undefined,
    meta: cfg.meta ? "Showing 10 of 240" : undefined,
    actions: cfg.action ? [{ label: "Create new option", icon: <PlusIcon />, onClick: NOOP }] : undefined,
    required: cfg.required,
    invalid: cfg.invalid && !cfg.error,
    error: cfg.error ? "Please pick at least one." : undefined,
    disabled: cfg.disabled,
    fullWidth: cfg.fullWidth,
    ...slotProps(cfg.affix, CB_SLOT_DEMO),
  };

  // Single vs multiple render as distinct keyed trees so the value type flips cleanly
  // (string ↔ array) and Base UI remounts rather than reconciling.
  const preview = cfg.multiple ? (
    <Combobox key="multi" multiple display={cfg.display} maxRows={cfg.display === "tags" && cfg.maxRows > 0 ? cfg.maxRows : undefined} {...shared} />
  ) : (
    <Combobox key="single" readOnly={cfg.readOnly} scrollFade={cfg.scrollFade} defaultValue={cfg.readOnly ? "th" : undefined} {...shared} />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Combobox playground</h3>
        <p className="text-sm text-tertiary">
          Configure every prop and copy the generated code — the canonical data-first form: one <code>&lt;Combobox options&gt;</code> renders AND filters the
          whole field + popup. Switch the option preset to see icon / avatar / dot / supporting-text / grouped rows. Click in and type to filter.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[220px] items-start justify-center">
          {/* flex-col + items-start, not a plain block: a block wrapper makes the `fullWidth`
              control DEAD, because a `w-auto` field column fills a block parent exactly like
              `w-full` does. */}
          <div className={cn("flex w-full flex-col items-start", cfg.multiple ? "max-w-sm" : "max-w-xs")}>{preview}</div>
        </Card>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Options">
            <SegmentedControl aria-label="Options" value={cfg.optionStyle} options={OPTION_STYLE_OPTIONS} onChange={(v) => set("optionStyle", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Multiple (chips)" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          {cfg.multiple ? (
            <Field label="Display">
              <SegmentedControl aria-label="Display" value={cfg.display} options={DISPLAY_OPTIONS} onChange={(v) => set("display", v)} />
            </Field>
          ) : null}
          {cfg.multiple && cfg.display === "tags" ? (
            <ControlSelect label="Row cap" value={String(cfg.maxRows)} options={MAX_ROWS_OPTIONS} onChange={(v) => set("maxRows", Number(v))} />
          ) : null}
          <Field label="Indicator">
            <SegmentedControl aria-label="Indicator" value={cfg.indicator} options={INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          </Field>
          {cfg.indicator === "checkbox" ? (
            <Field label="Indicator align">
              <SegmentedControl aria-label="Indicator align" value={cfg.indicatorAlign} options={ALIGN_OPTIONS} onChange={(v) => set("indicatorAlign", v)} />
            </Field>
          ) : null}
          <ControlToggle label="Clearable" checked={cfg.clearable} onChange={(v) => set("clearable", v)} />
          <ControlToggle label="Search glyph" checked={cfg.searchGlyph} onChange={(v) => set("searchGlyph", v)} />
          <ControlToggle label="⌘K chip" checked={cfg.kbd} onChange={(v) => set("kbd", v)} />
          {!cfg.multiple ? <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} /> : null}
          <ControlToggle label="Loading row" checked={cfg.loading} onChange={(v) => set("loading", v)} />
          <ControlToggle label="Footer meta" checked={cfg.meta} onChange={(v) => set("meta", v)} />
          <ControlToggle label="Footer action (＋)" checked={cfg.action} onChange={(v) => set("action", v)} />
          <ControlToggle label="Tooltip (?)" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid (no message)" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error (with message)" checked={cfg.error} onChange={(v) => set("error", v)} />
          {!cfg.multiple ? <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} /> : null}
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlSelect label="Affix / add-on" value={cfg.affix} options={SLOT_OPTIONS} onChange={(v) => set("affix", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildComboboxCode(cfg)} />
    </section>
  );
}

/* ================================================================ 2 · STORIES */

const GLANCE_CODE = `{/* searchable single-select — type to filter, the pick fills the field */}
const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];
<Combobox options={countries} defaultValue="th" placeholder="Search countries…" clearable />

{/* people search — avatar + email rows; the field shows the LABEL, not the raw value */}
const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "olivia@example.com", leading: <Avatar size="xs" src={src} name="Olivia Rhye" alt="" /> },
  // …
];
<Combobox options={people} defaultValue="olivia" placeholder="Search teammates…" clearable />

{/* multiple — every pick becomes a removable chip before the caret */}
const topics = [
  { value: "design", label: "Design", leading: <PaletteIcon /> },
  { value: "eng", label: "Engineering", leading: <CodeIcon /> },
  // …
];
<Combobox multiple options={topics} defaultValue={["design", "eng"]} placeholder="Add topics…" clearable />

{/* command palette — leading glyph + trailing ⌘-hint + the ⌘K chip */}
const commands = [
  { value: "new-doc", label: "New document", leading: <PlusIcon />, trailing: <kbd>⌘N</kbd> },
  { value: "search", label: "Search everything", leading: <GlobeIcon />, trailing: <kbd>⌘K</kbd> },
  // …
];
<Combobox options={commands} trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>} placeholder="Type a command…" />`;

/* -------- Story A: async user search — a reviewer picker over a server directory -------- */

type Directory = "full" | "empty";
const DIRECTORY_OPTIONS = [
  { value: "full", label: "8 teammates" },
  { value: "empty", label: "Nobody" },
] as const;

type Latency = "fast" | "slow";
const LATENCY_OPTIONS = [
  { value: "fast", label: "350 ms" },
  { value: "slow", label: "1200 ms" },
] as const;

const latencyMs = (l: Latency) => (l === "fast" ? 350 : 1200);

type Debounce = "off" | "on";
const DEBOUNCE_MS = 300;
const DEBOUNCE_OPTIONS = [
  { value: "off", label: "Off" },
  { value: "on", label: `${DEBOUNCE_MS} ms` },
] as const;

function buildReviewerCode(directory: Directory, latency: Latency, debounce: Debounce): string {
  const ms = debounce === "on" ? DEBOUNCE_MS : 0;
  return `const [reviewer, setReviewer] = useState<string | null>(null);
const [query, setQuery] = useState("");
const [pending, setPending] = useState(false);
const [results, setResults] = useState<ComboboxOption[]>([]);

${
  debounce === "on"
    ? `// One request per settled query — and no re-arming timer here, because searchDebounce
// below already holds onInputChange. This effect only owns the round-trip.`
    : `// One request per KEYSTROKE, because searchDebounce is 0. Every letter re-enters this
// effect, so a ten-letter name is ten round-trips the last one supersedes.`
}
useEffect(() => {
  if (query.trim() === "") return setResults([]);
  setPending(true);
  let live = true;
  api.searchDirectory(query).then((rows) => {   // ~${latencyMs(latency)} ms${directory === "empty" ? " → []" : " → avatar + email rows"}
    if (!live) return;                          // a superseded response must not land
    setResults(rows);
    setPending(false);
  });
  return () => { live = false; };
}, [query]);

<Combobox
  label="Request a review from"
  options={results}
  filter={null}                       // the server already filtered
  onInputChange={setQuery}
  searchDebounce={${ms}}${
    debounce === "on"
      ? `              // typing stays instant; the CALLBACK waits ${DEBOUNCE_MS}ms
                                      // clearing the field is exempt — results reset at once`
      : `                  // 0 = the default: every keystroke is a request`
  }
  loading={pending}
  loadingMessage="Searching the directory…"
  emptyMessage={query.trim() === "" ? "Type a name or email to search" : "No teammates match that search"}
  value={reviewer}
  onValueChange={setReviewer}
  placeholder="Search teammates…"
  clearable
/>`;
}

function ReviewerSearchStory() {
  const [directory, setDirectory] = React.useState<Directory>("full");
  const [latency, setLatency] = React.useState<Latency>("fast");
  const [debounce, setDebounce] = React.useState<Debounce>("on");
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [results, setResults] = React.useState<ComboboxOption[]>([]);
  const [reviewer, setReviewer] = React.useState<string | null>(null);
  // The number that makes the prop visible: one request per settled query with the debounce on,
  // one per letter with it off.
  const [requests, setRequests] = React.useState(0);
  const lastRequest = React.useRef<string | null>(null);

  const ms = latencyMs(latency);

  // The round-trip ONLY. There is no re-arming timer here any more — `searchDebounce` on the
  // Combobox holds `onInputChange`, so by the time `query` moves it is already the settled one.
  React.useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q === "") {
      setPending(false);
      setResults([]);
      return;
    }
    setPending(true);
    // Counted off the query itself, not off the effect firing: React's dev-mode double-invoke
    // replays this with identical deps, and a counter that reads 2 for one letter proves nothing.
    if (lastRequest.current !== q) {
      lastRequest.current = q;
      setRequests((n) => n + 1);
    }
    const id = globalThis.setTimeout(() => {
      setResults(directory === "empty" ? [] : PEOPLE.filter((p) => `${txt(p.label)} ${txt(p.supporting)}`.toLowerCase().includes(q)));
      setPending(false);
    }, ms);
    return () => globalThis.clearTimeout(id);
  }, [query, directory, ms]);

  // Switching the delay mid-session would leave a count that measures two different settings.
  React.useEffect(() => {
    setRequests(0);
    lastRequest.current = null;
  }, [debounce]);

  const picked = PEOPLE_RAW.find((p) => p.value === reviewer);

  return (
    <StoryPlayground
      title="Request a review — async search over a server directory"
      description="The job Combobox exists for: a list too large to ship to the client. filter={null} hands filtering to the server, onInputChange drives the request, loading holds the popup with a spinner row, and emptyMessage covers both “haven't typed yet” and “nothing matched”. searchDebounce is what keeps that request off every keystroke: the input and the popup stay instant, only the callback waits. Flip it Off and type “strawberry” — the request counter climbs once per letter. Back On, the same word costs one. Clearing the field is exempt either way, so the results reset the moment the box is empty."
      preview={
        <Card padding="none" className="w-full max-w-sm p-5">
          <p className="text-xs font-medium tracking-wide text-tertiary uppercase">Pull request #482</p>
          <h4 className="mt-1 text-md font-semibold text-primary">Checkout — split the payment step in two</h4>
          <div className="mt-4">
            <Combobox
              label="Request a review from"
              options={results}
              filter={null}
              onInputChange={(v) => setQuery(v)}
              searchDebounce={debounce === "on" ? DEBOUNCE_MS : 0}
              loading={pending}
              loadingMessage="Searching the directory…"
              emptyMessage={query.trim() === "" ? "Type a name or email to search" : "No teammates match that search"}
              value={reviewer}
              onValueChange={(v) => setReviewer(v)}
              placeholder="Search teammates…"
              clearable
            />
          </div>
          <p className="mt-3 text-sm text-tertiary">
            {picked ? (
              <>
                Review requested from <span className="font-medium text-primary">{picked.name}</span> ({picked.email}).
              </>
            ) : (
              "No reviewer yet — this PR can't merge."
            )}
          </p>
        </Card>
      }
      controls={
        <>
          <Field label="Directory returns">
            <SegmentedControl aria-label="Directory returns" value={directory} options={DIRECTORY_OPTIONS} onChange={(v) => setDirectory(v)} />
          </Field>
          <Field label="Round-trip latency">
            <SegmentedControl aria-label="Round-trip latency" value={latency} options={LATENCY_OPTIONS} onChange={(v) => setLatency(v)} />
          </Field>
          <Field label="Search debounce" hint="Off = one request per keystroke.">
            <SegmentedControl aria-label="Search debounce" value={debounce} options={DEBOUNCE_OPTIONS} onChange={(v) => setDebounce(v)} />
          </Field>
          <p className="text-xs text-tertiary">
            <span className="font-medium text-primary tabular-nums">
              {requests} request{requests === 1 ? "" : "s"}
            </span>{" "}
            fired this run ·{" "}
            {pending
              ? "one in flight — the popup shows the loading row."
              : query.trim() === ""
                ? "idle, nothing searched yet."
                : `returned ${results.length} ${results.length === 1 ? "match" : "matches"} for “${query.trim()}”.`}
          </p>
        </>
      }
      footer={<CodeBlock code={buildReviewerCode(directory, latency, debounce)} />}
    />
  );
}

/* -------- Story B: multi-select with removable tags — an article's topics -------- */

type ChipLabel = "name" | "code";
const CHIP_LABEL_OPTIONS = [
  { value: "name", label: "Topic name" },
  { value: "code", label: "Short code" },
] as const;

function buildTopicsCode(size: ComboboxSize, chipLabel: ChipLabel, clearable: boolean): string {
  const attrs = [
    "multiple",
    'label="Topics"',
    "options={topicOptions}",
    "value={topics}",
    "onValueChange={setTopics}",
    ...(size === "md" ? [] : [`size="${size}"`]),
    ...(chipLabel === "code" ? ["renderChip={(v) => ({ label: shortCode[v], leading: byValue[v]?.leading })}"] : []),
    'placeholder="Add a topic…"',
    'hint="Topics decide where the article surfaces."',
    ...(clearable ? ["clearable"] : []),
  ];
  const codeMap =
    chipLabel === "code"
      ? `
// renderChip overrides ONLY the pill content — the rows keep their options display.
const shortCode = { design: "DSGN", eng: "ENG", marketing: "MKTG", sales: "SALE", support: "SUPP", ops: "OPS" };
const byValue = Object.fromEntries(topicOptions.map((t) => [t.value, t]));
`
      : "";

  return `const topicOptions = [
${TOPIC_RAW.map((t) => `  { value: "${t.value}", label: "${t.label}", leading: <${t.iconName} /> },`).join("\n")}
];
${codeMap}
const [topics, setTopics] = useState<string[]>(["design", "eng"]);

<Combobox
${attrs.map((a) => `  ${a}`).join("\n")}
/>`;
}

function TopicTagsStory() {
  const [size, setSize] = React.useState<ComboboxSize>("md");
  const [chipLabel, setChipLabel] = React.useState<ChipLabel>("name");
  const [clearable, setClearable] = React.useState(true);
  const [values, setValues] = React.useState<string[]>(["design", "eng"]);

  const byValue = new Map<string, (typeof TOPIC_RAW)[number]>(TOPIC_RAW.map((t) => [t.value, t]));
  const chosen = values.map((v) => byValue.get(v)).filter((t) => t !== undefined);

  return (
    <StoryPlayground
      title="Topics — multi-select with removable tags"
      description="multiple turns the field into a tag input: each pick becomes a chip before the caret with its own ✕, rows switch to checkbox markers, the popup stays open so you can keep picking, and Backspace on an empty caret drops the last chip. renderChip rewrites only the pill content — the rows keep their options display."
      preview={
        <Card padding="none" className="w-full max-w-sm p-5">
          <p className="text-xs font-medium tracking-wide text-tertiary uppercase">Draft</p>
          <h4 className="mt-1 text-md font-semibold text-primary">Shipping a design system in 90 days</h4>
          <div className="mt-4">
            <Combobox
              multiple
              size={size}
              label="Topics"
              options={TOPICS_ICON}
              value={values}
              onValueChange={(v) => setValues(v)}
              renderChip={
                chipLabel === "code" ? (v) => ({ label: byValue.get(v)?.code ?? v, leading: TOPICS_ICON.find((t) => t.value === v)?.leading }) : undefined
              }
              placeholder="Add a topic…"
              hint="Topics decide where the article surfaces."
              clearable={clearable}
            />
          </div>
          <p className="mt-3 text-sm text-tertiary">
            {chosen.length === 0 ? "Untagged — it won't show up in any topic feed." : `Publishing to ${chosen.map((t) => t.label).join(", ")}.`}
          </p>
        </Card>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
          <Field label="Chip label">
            <SegmentedControl aria-label="Chip label" value={chipLabel} options={CHIP_LABEL_OPTIONS} onChange={(v) => setChipLabel(v)} />
          </Field>
          <ControlToggle label="Clearable" checked={clearable} onChange={setClearable} />
          <button
            type="button"
            onClick={() => setValues([])}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
          >
            Remove all topics
          </button>
          <p className="font-mono text-xs text-tertiary">value: {JSON.stringify(values)}</p>
        </>
      }
      footer={<CodeBlock code={buildTopicsCode(size, chipLabel, clearable)} />}
    />
  );
}

const COMMAND_PALETTE_CODE = `const commands = [
  { value: "new-doc", label: "New document", leading: <PlusIcon />, trailing: <kbd>⌘N</kbd> },
  { value: "search", label: "Search everything", leading: <GlobeIcon />, trailing: <kbd>⌘K</kbd> },
  { value: "invite", label: "Invite teammate", leading: <UserPlusIcon />, trailing: <kbd>⌘I</kbd> },
  { value: "settings", label: "Open settings", leading: <Layers3Icon />, trailing: <kbd>⌘,</kbd> },
  { value: "profile", label: "Your profile", leading: <UserIcon />, trailing: <kbd>⌘P</kbd> },
];

<Combobox
  options={commands}
  trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>}
  placeholder="Type a command or search…"
  emptyMessage="No command matches."
  onValueChange={(command) => run(command)}
/>`;

/* ================================================================ 3 · BEHAVIORAL (the rubric) */

/* -------- Empty / no-results: nothing to show, and the four ways to say so -------- */

type EmptyScenario = "noOptions" | "noResults" | "cta" | "create";

const EMPTY_SCENARIO_OPTIONS = [
  { value: "noOptions", label: "No options at all" },
  { value: "noResults", label: "Filtered to nothing" },
  { value: "cta", label: "Empty + CTA node" },
  { value: "create", label: "Empty + create row" },
] as const;

const EMPTY_NOTE: Record<EmptyScenario, string> = {
  noOptions: "options={[]} — the data never arrived (or there is none yet). The popup still opens; emptyMessage is what stops it reading as broken.",
  noResults: "A full list filtered to nothing by the query. Same row, different cause — so name the query in the copy rather than saying “no options”.",
  cta: "emptyMessage takes any ReactNode, so a dead end can offer the next step — “Invite by email →” instead of a shrug.",
  create: "The other escape hatch: keep emptyMessage plain and pin the way out as an actions row, which stays visible whether or not the list is empty.",
};

/** An empty-state node with a CTA — proves `emptyMessage` takes any ReactNode. */
const EMPTY_CTA = (
  <div className="px-3 py-6 text-center text-sm text-tertiary">
    Nobody by that name.{" "}
    <button type="button" className="cursor-pointer font-medium text-brand-secondary outline-none hover:underline focus-visible:underline">
      Invite by email →
    </button>
  </div>
);

function buildEmptyCode(scenario: EmptyScenario): string {
  switch (scenario) {
    case "noResults": {
      return `const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* a full list, filtered to nothing — name the query, don't say "no options" */}
const [query, setQuery] = useState("zzz");

<Combobox
  label="Country"
  options={countries}
  defaultInputValue="zzz"
  onInputChange={setQuery}
  emptyMessage={\`No country matches “\${query}”\`}
  placeholder="Search countries…"
  clearable
/>`;
    }
    case "cta": {
      return `{/* emptyMessage is a ReactNode — the dead end can carry the next step */}
<Combobox
  label="Reviewer"
  options={[]}
  placeholder="Search teammates…"
  emptyMessage={
    <div className="px-3 py-6 text-center text-sm text-tertiary">
      Nobody by that name.{" "}
      <button className="font-medium text-brand-secondary hover:underline">Invite by email →</button>
    </div>
  }
/>`;
    }
    case "create": {
      return `{/* actions pins the way out under the results — visible empty OR not */}
<Combobox
  label="Tag"
  options={[]}
  placeholder="Search or create a tag…"
  emptyMessage="No tags yet."
  actions={[{ label: "Create a new tag", icon: <PlusIcon />, onClick: createTag }]}
/>`;
    }
    default: {
      return `{/* the data never arrived — emptyMessage is what stops a blank panel reading as broken */}
<Combobox label="Country" options={[]} placeholder="Search countries…" emptyMessage="No countries available yet." />`;
    }
  }
}

function EmptyPlayground() {
  const [scenario, setScenario] = React.useState<EmptyScenario>("noResults");
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("zzz");

  const pick = (next: EmptyScenario) => {
    setScenario(next);
    setQuery("zzz");
    setOpen(true);
  };

  const emptyMessage =
    scenario === "cta"
      ? EMPTY_CTA
      : scenario === "noResults"
        ? `No country matches “${query.trim() || "…"}”`
        : scenario === "create"
          ? "No tags yet."
          : "No countries available yet.";

  return (
    <StoryPlayground
      title="Empty & no-results"
      description="Two different dead ends that look identical if you're careless: a list that has no data, and a full list the query filtered to nothing. Pick a scenario — the popup stays open so you see the row — and note how the copy changes with the cause."
      preview={
        /* While open, reserve vertical room so the popup floats over the panel and not the code
           below; while closed, drop it so the preview isn't a tall empty box. */
        <div className={cn("w-full max-w-xs", open && "pb-64")}>
          <Combobox
            key={scenario}
            label={scenario === "create" ? "Tag" : scenario === "cta" ? "Reviewer" : "Country"}
            options={scenario === "noResults" ? COUNTRIES : []}
            defaultInputValue={scenario === "noResults" ? "zzz" : undefined}
            onInputChange={(v) => setQuery(v)}
            emptyMessage={emptyMessage}
            actions={scenario === "create" ? [{ label: "Create a new tag", icon: <PlusIcon />, onClick: NOOP }] : undefined}
            placeholder={scenario === "create" ? "Search or create a tag…" : scenario === "cta" ? "Search teammates…" : "Search countries…"}
            open={open}
            onOpenChange={setOpen}
            clearable
          />
        </div>
      }
      controls={
        <>
          <Field label="Empty scenario">
            <SegmentedControl aria-label="Empty scenario" value={scenario} options={EMPTY_SCENARIO_OPTIONS} onChange={pick} />
          </Field>
          <OpenToggle open={open} onToggle={() => setOpen((o) => !o)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{EMPTY_NOTE[scenario]}</p>
          <CodeBlock code={buildEmptyCode(scenario)} />
        </div>
      }
    />
  );
}

/* -------- Loading / async: the three rows a server-backed listbox cycles through -------- */

type FetchPhase = "idle" | "loading" | "results" | "empty";

const FETCH_RETURNS_OPTIONS = [
  { value: "full", label: "8 teammates" },
  { value: "empty", label: "Nobody" },
] as const;

const PHASE_NOTE: Record<FetchPhase, string> = {
  idle: "Before the first keystroke there is nothing to load and nothing to say “no results” about — emptyMessage carries the instruction instead.",
  loading: "loading takes over the whole list: the spinner row replaces the results (it does NOT stack under stale rows) and is announced via the live region.",
  results: "The response lands as options. With filter={null} they render exactly as the server returned them — no second client-side filter.",
  empty: "A response CAN be empty. loading goes false, options stays [], and emptyMessage is the only thing between the user and a blank panel.",
};

function buildAsyncCode(returns: "full" | "empty", latency: Latency): string {
  return `const [query, setQuery] = useState("");
const [pending, setPending] = useState(false);
const [people, setPeople] = useState<ComboboxOption[]>([]);

async function search(q: string) {
  setPending(true);                       // → the spinner row replaces the list
  const rows = await api.searchPeople(q); // ~${latencyMs(latency)} ms${returns === "empty" ? " → []" : " → 8 rows"}
  setPeople(rows);
  setPending(false);                      // → results, or emptyMessage if rows is []
}

<Combobox
  label="Assignee"
  options={people}
  filter={null}                           // the server filters; never filter twice
  onInputChange={(q) => { setQuery(q); void search(q); }}
  loading={pending}
  loadingMessage="Searching the directory…"
  emptyMessage={query.trim() === "" ? "Type to search teammates" : "No teammates found"}
  placeholder="Search teammates…"
  clearable
/>`;
}

function AsyncPlayground() {
  const [returns, setReturns] = React.useState<"full" | "empty">("full");
  const [latency, setLatency] = React.useState<Latency>("slow");
  const [phase, setPhase] = React.useState<FetchPhase>("idle");
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  // Replay the whole round-trip on demand: pending → settled. Pinning the popup open
  // means the reader watches the ROWS change, not just a spinner inside a closed field.
  const run = () => {
    clearTimeout(timer.current);
    setOpen(true);
    setPhase("loading");
    timer.current = setTimeout(() => setPhase(returns === "empty" ? "empty" : "results"), latencyMs(latency));
  };

  const reset = () => {
    clearTimeout(timer.current);
    setPhase("idle");
  };

  const options = phase === "results" ? PEOPLE : [];
  const emptyMessage = phase === "idle" ? "Type to search teammates" : "No teammates found";

  return (
    <StoryPlayground
      title="Loading / async"
      description="A server-backed list cycles through three rows — instruction, spinner, then results or “no results”. Run the fetch and watch the open popup swap between them; slow latency makes the loading window impossible to miss."
      preview={
        <div className={cn("w-full max-w-xs", open && "pb-64")}>
          <Combobox
            label="Assignee"
            options={options}
            filter={null}
            loading={phase === "loading"}
            loadingMessage="Searching the directory…"
            emptyMessage={emptyMessage}
            placeholder="Search teammates…"
            open={open}
            onOpenChange={setOpen}
            clearable
          />
        </div>
      }
      controls={
        <>
          <Field label="Response returns">
            <SegmentedControl
              aria-label="Response returns"
              value={returns}
              options={FETCH_RETURNS_OPTIONS}
              onChange={(v) => {
                setReturns(v);
                reset();
              }}
            />
          </Field>
          <Field label="Latency">
            <SegmentedControl
              aria-label="Latency"
              value={latency}
              options={LATENCY_OPTIONS}
              onChange={(v) => {
                setLatency(v);
                reset();
              }}
            />
          </Field>
          <button
            type="button"
            onClick={run}
            className="rounded-lg bg-brand-solid px-3 py-2 text-sm font-semibold text-fg-white transition-colors hover:bg-brand-solid_hover"
          >
            Run the fetch
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={phase === "idle"}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary disabled:opacity-50"
          >
            Reset to idle
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{PHASE_NOTE[phase]}</p>
          <CodeBlock code={buildAsyncCode(returns, latency)} />
        </div>
      }
    />
  );
}

/* -------- Ghost-text / typeahead: the inline autocomplete interaction -------- */

const GHOST_QUERY_PRESETS = [
  { value: "un", label: "“un”" },
  { value: "th", label: "“th”" },
  { value: "ja", label: "“ja”" },
] as const;

function buildGhostCode(query: string, multiple: boolean, searchGlyph: boolean, kbd: boolean): string {
  const attrs = [
    ...(multiple ? ["multiple"] : []),
    "options={countries}",
    multiple ? "inputValue={query}" : "inputValue={query}",
    "onInputChange={setQuery}",
    ...(searchGlyph ? [] : ["leading={null}"]),
    ...(kbd ? [`trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>}`] : []),
    'placeholder="Search countries…"',
    "clearable",
  ];
  const note = multiple
    ? "// multiple uses a plain input — no ghost-text (its reference is UUI TagSelect)."
    : `// Typing “${query}” completes the first matching label inline: the typed prefix stays
// solid, the suggested remainder renders muted. The real input stays opaque and
// remains the source of truth; the overlay only draws the remainder.`;

  return `const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  // …
];

const [query, setQuery] = useState("${query}");

${note}
<Combobox
${attrs.map((a) => `  ${a}`).join("\n")}
/>`;
}

function GhostTextPlayground() {
  const [query, setQuery] = React.useState("un");
  const [multiple, setMultiple] = React.useState(false);
  const [searchGlyph, setSearchGlyph] = React.useState(true);
  const [kbd, setKbd] = React.useState(false);

  // The completion the overlay draws: the first label that starts with the query.
  const trimmed = query.trim().toLowerCase();
  const match = trimmed === "" ? undefined : COUNTRY_RAW.find((c) => c.label.toLowerCase().startsWith(trimmed));

  const shared = {
    options: COUNTRIES,
    inputValue: query,
    onInputChange: (v: string) => setQuery(v),
    leading: searchGlyph ? undefined : null,
    trailing: kbd ? (
      <Badge variant="outline" size="sm" className="pointer-events-none">
        ⌘K
      </Badge>
    ) : undefined,
    placeholder: "Search countries…",
    clearable: true,
    fullWidth: true,
  };

  return (
    <StoryPlayground
      title="Ghost-text & typeahead"
      description="Single-select completes inline as you type: the typed prefix stays solid, the rest of the first matching label renders muted behind the caret, and Enter on the highlighted row accepts it. The input itself stays opaque — it is the source of truth — so the overlay only ever adds the remainder. Multi-select opts out (a plain input, since chips already occupy the field)."
      preview={
        <div className="flex w-full max-w-xs flex-col gap-3">
          {multiple ? <Combobox key="multi" multiple {...shared} /> : <Combobox key="single" {...shared} />}
          <dl className="flex flex-col gap-1 font-mono text-xs text-tertiary">
            <div className="flex gap-1">
              <dt>typed:</dt>
              <dd className="font-medium text-primary">{JSON.stringify(query)}</dd>
            </div>
            <div className="flex gap-1">
              <dt>completes to:</dt>
              <dd className="font-medium text-primary">{multiple ? "— (multi has no ghost-text)" : (match?.label ?? "— (no match)")}</dd>
            </div>
          </dl>
        </div>
      }
      controls={
        <>
          <Field label="Typed query">
            <SegmentedControl aria-label="Typed query" value={query} options={GHOST_QUERY_PRESETS} onChange={(v) => setQuery(v)} />
          </Field>
          <ControlTextInput label="…or type it here" value={query} onChange={setQuery} placeholder="Type to filter" />
          <ControlToggle label="Multiple (drops ghost-text)" checked={multiple} onChange={setMultiple} />
          <ControlToggle label="Search glyph" checked={searchGlyph} onChange={setSearchGlyph} />
          <ControlToggle label="⌘K chip" checked={kbd} onChange={setKbd} />
        </>
      }
      footer={<CodeBlock code={buildGhostCode(query, multiple, searchGlyph, kbd)} />}
    />
  );
}

/* -------- Overflow: a capped scrolling popup, truncating labels, wrapping chips -------- */

const LENGTH_OPTIONS = [
  { value: "short", label: "10 options" },
  { value: "long", label: "32 options" },
] as const;

const LABEL_OPTIONS = [
  { value: "short", label: "Short labels" },
  { value: "long", label: "Long labels" },
] as const;

const MODE_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "multiple", label: "Multiple" },
] as const;

const WIDTH_OPTIONS = [
  { value: "narrow", label: "Narrow field" },
  { value: "roomy", label: "Roomy field" },
] as const;

type OverflowWidth = (typeof WIDTH_OPTIONS)[number]["value"];

// The field's own width — the popup's FLOOR, not its ceiling. `max-w-40` (160px) is
// deliberately too narrow for the rows, so the panel visibly outgrows its field.
const OVERFLOW_WIDTH: Record<OverflowWidth, string> = { narrow: "max-w-40", roomy: "max-w-72" };

function overflowData(length: "short" | "long", labels: "short" | "long"): ComboboxOption[] {
  const source = length === "long" ? MANY_COUNTRY_NAMES : MANY_COUNTRY_NAMES.slice(0, 10);
  return source.map((c) => ({
    value: slugify(c),
    label: labels === "long" ? `${c} — regional data-residency & billing zone (${slugify(c)})` : c,
  }));
}

const CHIP_COUNT_OPTIONS = [
  { value: "3", label: "3" },
  { value: "8", label: "8" },
  { value: "20", label: "20" },
] as const;

const DISPLAY_OPTIONS = [
  { value: "tags", label: "tags" },
  { value: "count", label: "count" },
] as const;

/** The `maxRows` cap — one contract shared with TagInput and Select. `0` spells "no cap". */
const MAX_ROWS_OPTIONS = [
  { value: "0", label: "No cap (wraps freely)" },
  { value: "1", label: "maxRows = 1" },
  { value: "2", label: "maxRows = 2" },
  { value: "3", label: "maxRows = 3" },
] as const;

/** `["a", "b", …]` on one line, or packed onto wrapped lines once it would run past the code column. */
function serializeValues(values: string[], indent: string): string {
  const items = values.map((v) => `"${v}"`);
  const flat = `[${items.join(", ")}]`;
  if (flat.length <= 90) return flat;
  const lines: string[] = [];
  let line = "";
  for (const item of items) {
    const next = line === "" ? item : `${line}, ${item}`;
    if (next.length > 60) {
      lines.push(`${line},`);
      line = item;
    } else {
      line = next;
    }
  }
  if (line !== "") lines.push(`${line},`);
  return `[\n${lines.map((l) => `${indent}  ${l}`).join("\n")}\n${indent}]`;
}

interface OverflowCfg {
  length: "short" | "long";
  labels: "short" | "long";
  mode: "single" | "multiple";
  size: ComboboxSize;
  scrollFade: boolean;
  chipCount: number;
  display: ComboboxDisplay;
  maxRows: number;
  width: OverflowWidth;
}

function buildOverflowCode(c: OverflowCfg, values: string[]): string {
  const notes = [
    c.length === "long"
      ? "// 32 rows > the per-size cap (14/16/20rem) → the popup scrolls instead of growing."
      : "// A short list sizes to its content — no scroll.",
    c.labels === "long" ? "// Over-long labels: the FIELD truncates; the popup widens past it to fit the row." : "",
    c.mode === "multiple"
      ? c.display === "count"
        ? '// count — "N selected" is one line at any selection size; maxRows does not apply.'
        : c.maxRows === 0
          ? "// tags, no cap — the chips wrap and the FIELD grows (its shell is min-h)."
          : c.maxRows === 1
            ? "// tags, maxRows={1} — one line, scrolling sideways at a fixed bar height."
            : `// tags, maxRows={${c.maxRows}} — wrap into ${c.maxRows} rows, then scroll vertically.`
      : "",
    c.mode === "single" && c.scrollFade ? "// scrollFade fades a long query's overflowing edge instead of hard-clipping it." : "",
  ].filter(Boolean);

  const attrs = [
    ...(c.mode === "multiple" ? ["multiple"] : []),
    ...(c.size === "md" ? [] : [`size="${c.size}"`]),
    "options={countries}",
    // 4-space indent: the snippet nests the control inside its width wrapper.
    c.mode === "multiple" ? `defaultValue={${serializeValues(values, " ".repeat(4))}}` : 'defaultValue="argentina"',
    // `display` defaults to "tags" (the shared contract with Select), so only "count" is emitted.
    ...(c.mode === "multiple" && c.display === "count" ? ['display="count"', 'supportingText="of 32"'] : []),
    ...(c.mode === "multiple" && c.display === "tags" && c.maxRows > 0 ? [`maxRows={${c.maxRows}}`] : []),
    ...(c.mode === "single" && c.scrollFade ? ["scrollFade"] : []),
    'placeholder="Search countries…"',
    "clearable",
  ];

  // The wrapper is part of the story — the popup is NOT bound by it.
  return `${notes.join("\n")}
<div className="${OVERFLOW_WIDTH[c.width]}">
  <Combobox
${attrs.map((a) => `    ${a}`).join("\n")}
  />
</div>`;
}

function OverflowPlayground() {
  const [length, setLength] = React.useState<"short" | "long">("long");
  const [labels, setLabels] = React.useState<"short" | "long">("short");
  const [mode, setMode] = React.useState<"single" | "multiple">("single");
  const [size, setSize] = React.useState<ComboboxSize>("md");
  const [scrollFade, setScrollFade] = React.useState(false);
  const [chipCount, setChipCount] = React.useState(8);
  const [display, setDisplay] = React.useState<ComboboxDisplay>("tags");
  const [maxRows, setMaxRows] = React.useState(2);
  const [width, setWidth] = React.useState<OverflowWidth>("narrow");

  const data = overflowData(length, labels);
  const manyValues = data.slice(0, chipCount).map((o) => o.value);
  const capped = display === "tags" && maxRows > 0;

  const shared = { size, options: data, placeholder: "Search countries…", clearable: true, fullWidth: true };
  const cfg: OverflowCfg = { length, labels, mode, size, scrollFade, chipCount, display, maxRows, width };

  return (
    <StoryPlayground
      title="Overflow & truncation"
      description="Quantity is the interesting axis for a listbox. A long list never becomes a floor-to-ceiling menu — the popup caps at its per-size max-height (14/16/20rem) and scrolls. Width goes the other way: the field is the popup's FLOOR, not its width, so a narrow field still gets a panel wide enough to read — it grows to the longest row and only ellipsizes at the viewport edge. The field itself truncates, since it holds one bar height. In multiple mode the SELECTION has its own overflow story, and it is the same contract as TagInput and Select: display picks chips vs a count, and maxRows caps the chip rows — off, they wrap and the field grows; 1 holds one sideways-scrolling line; N wraps into N rows then scrolls vertically."
      preview={
        <div className={`w-full ${OVERFLOW_WIDTH[width]}`}>
          {mode === "multiple" ? (
            <Combobox
              key={`multi-${length}-${labels}-${size}-${chipCount}-${display}-${maxRows}`}
              multiple
              display={display}
              supportingText={display === "count" ? "of 32" : undefined}
              maxRows={capped ? maxRows : undefined}
              defaultValue={manyValues}
              {...shared}
            />
          ) : (
            <Combobox key={`single-${length}-${labels}-${size}-${String(scrollFade)}`} scrollFade={scrollFade} defaultValue={data[0]?.value} {...shared} />
          )}
        </div>
      }
      controls={
        <>
          <Field label="Mode">
            <SegmentedControl aria-label="Mode" value={mode} options={MODE_OPTIONS} onChange={(v) => setMode(v)} />
          </Field>
          <Field label="List length">
            <SegmentedControl aria-label="List length" value={length} options={LENGTH_OPTIONS} onChange={(v) => setLength(v)} />
          </Field>
          <Field label="Label length">
            <SegmentedControl aria-label="Label length" value={labels} options={LABEL_OPTIONS} onChange={(v) => setLabels(v)} />
          </Field>
          <Field label="Field width">
            <SegmentedControl aria-label="Field width" value={width} options={WIDTH_OPTIONS} onChange={(v) => setWidth(v)} />
          </Field>
          {mode === "multiple" ? (
            <>
              <Field label="Selected">
                <SegmentedControl aria-label="Selected" value={String(chipCount)} options={CHIP_COUNT_OPTIONS} onChange={(v) => setChipCount(Number(v))} />
              </Field>
              <Field label="Display">
                <SegmentedControl aria-label="Display" value={display} options={DISPLAY_OPTIONS} onChange={setDisplay} />
              </Field>
              {display === "tags" ? (
                <ControlSelect label="Row cap" value={String(maxRows)} options={MAX_ROWS_OPTIONS} onChange={(v) => setMaxRows(Number(v))} />
              ) : null}
            </>
          ) : null}
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
          {mode === "single" ? <ControlToggle label="Scroll fade" checked={scrollFade} onChange={setScrollFade} /> : null}
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          {mode === "multiple" ? (
            <p className="text-sm text-tertiary">
              {display === "count"
                ? 'display="count" sidesteps overflow entirely — one line at any selection size. The trade: no per-chip ✕ (uncheck rows in the popup instead) and Backspace no longer removes the last value, since that is a Combobox.Chips behaviour.'
                : maxRows === 0
                  ? "No cap — the chips wrap and the field grows into its min-h headroom. The search caret keeps its own row once the chips fill the line."
                  : maxRows === 1
                    ? "One row — the field holds its bar height and the chips scroll SIDEWAYS behind an edge fade; focusing the input scrolls the caret back into view."
                    : `Capped at ${maxRows} rows — the chips wrap, then scroll VERTICALLY behind a top/bottom fade, and the affixes + trailing controls top-align with the first row.`}
            </p>
          ) : null}
          <CodeBlock code={buildOverflowCode(cfg, manyValues)} />
        </div>
      }
    />
  );
}

/* -------- Error in a form: the Field validity contract on submit -------- */

function buildErrorFormCode(multiple: boolean): string {
  return multiple
    ? `const topicOptions = [
  { value: "design", label: "Design", leading: <PaletteIcon /> },
  { value: "eng", label: "Engineering", leading: <CodeIcon /> },
  // …
];

const [topics, setTopics] = useState<string[]>([]);
const [error, setError] = useState<string>();

<form
  onSubmit={(e) => {
    e.preventDefault();
    setError(topics.length > 0 ? undefined : "Pick at least one topic.");
  }}
>
  <Combobox
    multiple
    label="Topics"
    required
    options={topicOptions}
    value={topics}
    onValueChange={(v) => { setTopics(v); setError(undefined); }}
    hint="Topics decide where the article surfaces."
    error={error}              // non-empty error ⇒ invalid + the hint is hidden
    placeholder="Add a topic…"
    clearable
  />
  <Button type="submit">Publish</Button>
</form>`
    : `const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

const [country, setCountry] = useState<string | null>(null);
const [error, setError] = useState<string>();

<form
  onSubmit={(e) => {
    e.preventDefault();
    setError(country ? undefined : "Please select a country.");
  }}
>
  <Combobox
    label="Country"
    required
    name="country"
    options={countries}
    value={country}
    onValueChange={(v) => { setCountry(v); setError(undefined); }}
    hint="Used for billing and tax."
    error={error}              // non-empty error ⇒ invalid + the hint is hidden
    placeholder="Search countries…"
    clearable
  />
  <Button type="submit">Save</Button>
</form>`;
}

function ErrorFormPlayground() {
  const [multiple, setMultiple] = React.useState(false);
  const [country, setCountry] = React.useState<string | null>(null);
  const [topics, setTopics] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [saved, setSaved] = React.useState(false);

  const reset = () => {
    setError(undefined);
    setSaved(false);
  };

  return (
    <StoryPlayground
      title="Error / invalid in a form"
      description="The Field contract in a real submit flow: a non-empty error implies invalid (red ring + aria-invalid) and hides the hint while it shows. Submit with nothing chosen to fire it, then pick a value to clear it — the chips variant proves the same ring works with a filled field."
      preview={
        <form
          className="flex w-full max-w-sm flex-col items-start gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = multiple ? topics.length > 0 : country != null;
            setError(ok ? undefined : multiple ? "Pick at least one topic." : "Please select a country.");
            setSaved(ok);
          }}
        >
          {multiple ? (
            <Combobox
              key="multi"
              multiple
              label="Topics"
              required
              options={TOPICS_ICON}
              value={topics}
              onValueChange={(v) => {
                setTopics(v);
                reset();
              }}
              hint="Topics decide where the article surfaces."
              error={error}
              placeholder="Add a topic…"
              clearable
            />
          ) : (
            <Combobox
              key="single"
              label="Country"
              required
              name="country"
              options={COUNTRIES}
              value={country}
              onValueChange={(v) => {
                setCountry(v);
                reset();
              }}
              hint="Used for billing and tax."
              error={error}
              placeholder="Search countries…"
              clearable
            />
          )}
          <Button type="submit" size="sm">
            {multiple ? "Publish" : "Save"}
          </Button>
          {saved ? <p className="font-sans text-sm text-success-primary">Saved.</p> : null}
        </form>
      }
      controls={
        <>
          <ControlToggle
            label="Multiple (chips)"
            checked={multiple}
            onChange={(v) => {
              setMultiple(v);
              reset();
            }}
          />
          <p className="text-sm text-tertiary">
            The form drives this story — submit empty, then pick a value. The <code className="rounded bg-tertiary px-1">error</code> string is the only thing
            toggling validity.
          </p>
        </>
      }
      footer={<CodeBlock code={buildErrorFormCode(multiple)} />}
    />
  );
}

/* ---- Creatable — suggest from the directory, then coin a brand-new recipient ---- */

const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

function buildCreatableCode(creatable: boolean, gated: boolean): string {
  const p = ["multiple", 'label="Share with"', "options={people}", "value={value}", "onValueChange={setValue}", 'placeholder="Name or email…"'];
  if (creatable) {
    p.push(
      "creatable",
      "// persist the coined value so it renders with its real metadata next time",
      "onCreate={(v) => setPeople((prev) => [...prev, { value: v, label: v }])}",
      "createLabel={(q) => `Invite “${q}”`}"
    );
    if (gated) p.push(String.raw`validateCreate={(q) => /^\S+@\S+\.\S+$/.test(q)}`);
  }
  p.push('emptyMessage="No teammates found."');
  const directory = [
    "const [people, setPeople] = React.useState([",
    '  { value: "olivia", label: "Olivia Rhye", supporting: "olivia@example.com", leading: <Avatar size="xs" src="/olivia.jpg" name="Olivia Rhye" alt="" /> },',
    '  { value: "phoenix", label: "Phoenix Baker", supporting: "phoenix@example.com", leading: <Avatar size="xs" src="/phoenix.jpg" name="Phoenix Baker" alt="" /> },',
    "  // …the rest of the directory",
    "]);",
    "const [value, setValue] = React.useState<string[]>([]);",
  ].join("\n");
  return `${directory}\n\n<Combobox\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function CreatablePlayground() {
  const [creatable, setCreatable] = React.useState(true);
  const [gated, setGated] = React.useState(false);
  const [people, setPeople] = React.useState<ComboboxOption[]>(PEOPLE);
  const [value, setValue] = React.useState<string[]>([]);
  const [coined, setCoined] = React.useState<string[]>([]);

  const reset = () => {
    setPeople(PEOPLE);
    setValue([]);
    setCoined([]);
  };

  return (
    <StoryPlayground
      title="Creatable — suggest, then coin"
      description="The open-vocabulary case: the directory suggests teammates, but a guest who isn't in it can still be invited by typing their email. The Create row is appended AFTER the matches (picking a real person always wins), and Enter coins the query only when nothing matches. Turn creatable off to feel the difference — an unknown address becomes un-enterable. (No suggestions AT ALL is a different control: that is TagInput.)"
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <Combobox
            multiple
            label="Share with"
            options={people}
            value={value}
            onValueChange={(v) => setValue(v)}
            placeholder="Name or email…"
            creatable={creatable}
            onCreate={(v) => {
              setPeople((prev) => [...prev, { value: v, label: v }]);
              setCoined((prev) => [...prev, v]);
            }}
            createLabel={(q) => `Invite “${q}”`}
            validateCreate={gated ? isEmail : undefined}
            emptyMessage="No teammates found."
          />
          <p className="font-mono text-xs text-tertiary">
            onCreate → <span className="text-success-primary">{coined.length > 0 ? coined.join(", ") : "—"}</span>
          </p>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Creatable" checked={creatable} onChange={setCreatable} />
          <ControlToggle label="Validate create (emails only)" checked={gated} onChange={setGated} />
          <Button type="button" variant="secondary" size="sm" onClick={reset}>
            Reset directory
          </Button>
          <p className="text-sm text-tertiary">
            Try <code className="rounded bg-tertiary px-1">guest@acme.com</code> (not in the directory), then{" "}
            <code className="rounded bg-tertiary px-1">oli</code> (a real match).
          </p>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {!creatable
              ? "creatable off — a closed vocabulary. An unknown query only ever reaches the empty row; the value space is exactly `options`."
              : gated
                ? "validateCreate gates the row: only a well-formed email is offered, so “guest” alone can’t become a recipient — but “guest@acme.com” can."
                : "creatable on — any non-empty query that isn’t already an option or a selected value is offered as “Invite …”, and onCreate pushes it into options so the chip keeps its metadata."}
          </p>
          <CodeBlock code={buildCreatableCode(creatable, gated)} />
        </div>
      }
    />
  );
}

/* ================================================================ 4 · REFERENCE helpers */

/** The alignment axis exists ONLY on popup rows, so a closed field demonstrates nothing.
 *  Pin the popup open and flip the axis in place. */
function IndicatorReference() {
  const [indicator, setIndicator] = React.useState<ComboboxIndicator>("checkmark");
  const [align, setAlign] = React.useState<ComboboxIndicatorAlign>("left");
  const [open, setOpen] = React.useState(false);

  return (
    <div className={cn("flex w-full flex-col gap-4", open && "pb-72")}>
      <div className="flex flex-wrap gap-4">
        <div className="w-56">
          <Field label="Indicator">
            <SegmentedControl
              aria-label="Indicator"
              value={indicator}
              options={INDICATOR_OPTIONS}
              onChange={(v) => {
                setIndicator(v);
                setOpen(true);
              }}
            />
          </Field>
        </div>
        {indicator === "checkbox" ? (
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
        ) : null}
      </div>
      <div className="w-64">
        <Combobox
          options={COUNTRIES}
          defaultValue="th"
          selectionIndicator={indicator}
          selectionIndicatorAlign={align}
          placeholder="Search countries…"
          open={open}
          onOpenChange={setOpen}
        />
      </div>
    </div>
  );
}

/** Group dividers only exist inside the popup — pin it open on demand. */
function GroupsReference() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className={cn("flex w-full flex-col items-start gap-4", open && "pb-72")}>
      <OpenToggle open={open} onToggle={() => setOpen((o) => !o)} />
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-64">
          <Combobox
            options={FRAMEWORK_GROUPS}
            placeholder="Search frameworks…"
            emptyMessage="No frameworks found."
            open={open}
            onOpenChange={setOpen}
            clearable
          />
        </div>
        <div className="w-72">
          <Combobox
            multiple
            options={FRAMEWORK_GROUPS}
            defaultValue={["react", "express"]}
            placeholder="Pick your stack…"
            emptyMessage="No frameworks found."
            clearable
          />
        </div>
      </div>
    </div>
  );
}

/** The footer (`meta` + `actions`) only renders inside the popup — pin it open. */
function FooterReference() {
  const [open, setOpen] = React.useState(false);
  const [loaded, setLoaded] = React.useState(5);
  const total = MANY_COUNTRY_NAMES.length;
  const remaining = total - loaded;
  const options = MANY_COUNTRY_NAMES.slice(0, loaded).map((c) => ({ value: slugify(c), label: c }));

  return (
    <div className={cn("flex w-full flex-col items-start gap-4", open && "pb-72")}>
      <OpenToggle
        open={open}
        onToggle={() => {
          setLoaded(5);
          setOpen((o) => !o);
        }}
      />
      <div className="w-64">
        <Combobox
          options={options}
          placeholder="Search countries…"
          emptyMessage="No countries found."
          meta={`Showing ${loaded} of ${total}`}
          actions={remaining > 0 ? [{ label: `Load ${Math.min(5, remaining)} more`, onClick: () => setLoaded((n) => Math.min(total, n + 5)) }] : undefined}
          open={open}
          onOpenChange={setOpen}
        />
      </div>
    </div>
  );
}

/** Server search, live — the reference-section counterpart to the async story. */
function AsyncReference() {
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [results, setResults] = React.useState<ComboboxOption[]>([]);

  React.useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q === "") {
      setPending(false);
      setResults([]);
      return;
    }
    setPending(true);
    const id = globalThis.setTimeout(() => {
      setResults(PEOPLE.filter((p) => `${txt(p.label)} ${txt(p.supporting)}`.toLowerCase().includes(q)));
      setPending(false);
    }, 600);
    return () => globalThis.clearTimeout(id);
  }, [query]);

  return (
    <Combobox
      options={results}
      filter={null}
      loading={pending}
      loadingMessage="Searching…"
      emptyMessage={query.trim() === "" ? "Type to search teammates…" : "No teammates found."}
      onInputChange={(v) => setQuery(v)}
      placeholder="Search teammates…"
      clearable
    />
  );
}

/** Creatable pattern: `actions` pins a row that adds the typed query as a new option. */
function CreatableReference() {
  const [options, setOptions] = React.useState<ComboboxOption[]>(TOPICS);
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const trimmed = query.trim();
  const exists = options.some((o) => txt(o.label).toLowerCase() === trimmed.toLowerCase());

  function create() {
    if (trimmed === "" || exists) return;
    const next = { value: slugify(trimmed), label: trimmed };
    setOptions((prev) => [...prev, next]);
    setValue(next.value);
  }

  return (
    <div className="w-full max-w-xs">
      <Combobox
        options={options}
        value={value}
        onValueChange={(v) => setValue(v)}
        onInputChange={(v) => setQuery(v)}
        placeholder="Search or create a topic…"
        emptyMessage="No topics found — create one below."
        actions={[{ label: trimmed === "" ? "Create a new topic" : `Create “${trimmed}”`, icon: <PlusIcon />, onClick: create }]}
        clearable
      />
    </div>
  );
}

const REF_CREATABLE_CODE = [
  "{/* creatable — the coined value IS the query; onCreate persists it into options */}",
  "const [topics, setTopics] = React.useState([",
  '  { value: "design", label: "Design" },',
  '  { value: "eng", label: "Engineering" },',
  "  // …",
  "]);",
  "const [value, setValue] = React.useState<string | null>(null);",
  "",
  "<Combobox",
  '  label="Topic"',
  "  options={topics}",
  "  value={value}",
  "  onValueChange={setValue}",
  '  placeholder="Search or create a topic…"',
  "  creatable",
  "  onCreate={(v) => setTopics((prev) => [...prev, { value: v, label: v }])}",
  "  clearable",
  "/>",
  "",
  "{/* createLabel + validateCreate — custom copy, and only a real email may be coined */}",
  "<Combobox",
  "  multiple",
  '  label="Recipients"',
  '  options={[{ value: "olivia@example.com", label: "Olivia Rhye" }]}',
  '  placeholder="Name or email…"',
  "  creatable",
  "  createLabel={(q) => `Invite “${q}”`}",
  String.raw`  validateCreate={(q) => /^\S+@\S+\.\S+$/.test(q)}`,
  '  hint="Type “guest” (no row) then “guest@acme.com” (row appears)."',
  "/>",
].join("\n");

/** `creatable` in its plainest form: single-select, default copy, options grow via onCreate. */
function CreatableRowReference() {
  const [topics, setTopics] = React.useState<ComboboxOption[]>(TOPICS);
  const [value, setValue] = React.useState<string | null>(null);

  return (
    <div className="w-full max-w-xs">
      <Combobox
        label="Topic"
        options={topics}
        value={value}
        onValueChange={(v) => setValue(v)}
        placeholder="Search or create a topic…"
        creatable
        onCreate={(v) => setTopics((prev) => [...prev, { value: v, label: v }])}
        clearable
      />
    </div>
  );
}

/** The gated variant: custom row copy + `validateCreate`, so only an email can be coined. */
function CreatableGatedReference() {
  const [recipients, setRecipients] = React.useState<string[]>([]);
  return (
    <div className="w-full max-w-xs">
      <Combobox
        multiple
        label="Recipients"
        options={[{ value: "olivia@example.com", label: "Olivia Rhye" }]}
        value={recipients}
        onValueChange={(v) => setRecipients(v)}
        placeholder="Name or email…"
        creatable
        createLabel={(q) => `Invite “${q}”`}
        validateCreate={isEmail}
        hint="Type “guest” (no row) then “guest@acme.com” (row appears)."
      />
    </div>
  );
}

/** Controlled single-select with a live value readout under the field. */
function ControlledReference() {
  const [value, setValue] = React.useState<string | null>("jp");
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Combobox label="Controlled" options={COUNTRIES} value={value} onValueChange={(v) => setValue(v)} placeholder="Search countries…" clearable />
      <p className="font-sans text-sm text-tertiary">
        value: <code className="text-primary">{value ?? "null"}</code>
      </p>
    </div>
  );
}

/* ================================================================ page */

/* ---------------------------------------------------------------- slots reference */

const CB_SLOTS_CODE = `{/* no leading glyph by default — a combobox is not inherently a search field */}
<Combobox label="Command" options={commands} />

{/* opt into one, magnifier or otherwise — it is just a node */}
<Combobox label="Search" leading={<SearchIcon />} options={commands} />

{/* trailing sits OUTSIDE the chevron + clear, which shift inward */}
<Combobox label="Search" trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>} options={commands} />

{/* leadingAddon — a bordered scope picker flush to the edge */}
<Combobox label="Scope" leadingAddon={<InputAddon>in:</InputAddon>} options={commands} />`;

const CB_SLOT_OPTIONS: ComboboxOption[] = [
  { value: "new", label: "New document" },
  { value: "open", label: "Open recent" },
];

function ComboboxSlotsStory() {
  return (
    <ExampleBlock
      title="Slots — the leading edge is yours, not the component's"
      description="Combobox ships NO leading glyph. The old `searchIcon` boolean is gone and did not become a default: a combobox is just as often a country or assignee picker as a search field, so a magnifier nobody asked for is chrome you would have to fight. Pass any node to `leading` to opt in. On the trailing edge the chevron and clear ARE the component's own glyphs, so your node sits outside them."
      code={CB_SLOTS_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <Combobox label="Command" options={CB_SLOT_OPTIONS} />
        <Combobox label="Search" leading={<SearchIcon />} options={CB_SLOT_OPTIONS} />
        <Combobox
          label="Search"
          trailing={
            <Badge variant="outline" size="sm" className="pointer-events-none">
              ⌘K
            </Badge>
          }
          options={CB_SLOT_OPTIONS}
        />
        <Combobox label="Scope" leadingAddon={<InputAddon>in:</InputAddon>} options={CB_SLOT_OPTIONS} />
      </div>
    </ExampleBlock>
  );
}
const COMBOBOX_LABELS_NOTE =
  "The trigger's “Show options”, the clear button, each selected chip's remove button, and the “Create …” row — all spoken names the caller never supplies. `placeholder` and `emptyMessage` are also keys here, but only as the default a per-instance prop overrides.";

const COMBOBOX_LABELS_CODE = `import { Combobox, JenosizeUIProvider } from "jenosize-ui";

<JenosizeUIProvider
  labels={{
    combobox: {
      showOptions: "แสดงตัวเลือก",
      clear: "ล้าง",
      // Each chip's remove button names the value it removes.
      removeValue: (c) => \`ลบ \${c.label}\`,
      create: (c) => \`สร้าง “\${c.query}”\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* \`placeholder\` and \`emptyMessage\` are CONTENT props: they win over the table, which only
    supplies what they fall back to. That is what made this seam non-breaking. */}
<Combobox options={options} placeholder="ค้นหาพนักงาน" emptyMessage="ไม่พบผลลัพธ์" />`;

export function ComboboxPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Combobox"
        description="A searchable select / autocomplete: one data-first <Combobox options> renders AND filters the field + popup (built-in contains, a custom predicate, or filter={null} for server search). Three sizes, single + multiple (removable chips), checkmark or checkbox indicators (left/right), rich option rows (avatar / icon / status dot / supporting text), ghost-text inline autocomplete, an optional ⌘K chip, clear button, groups, pinned footer actions, and async loading / empty states — all wired through Base UI for full listbox a11y."
        importLine={'import { Combobox } from "jenosize-ui"'}
      />

      {/* ============================ 1 · KITCHEN-SINK PLAYGROUND ============================ */}
      <ComboboxPlayground />

      {/* ================================= 2 · STORIES ================================= */}
      <Category
        title="Stories"
        description="Combobox doing real work. The data-first options prop is the whole public API — lead with it. These are the contexts it actually ships in: a directory too big to ship to the client, a tag field, and a command palette."
      />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct forms in one row: a searchable single-select, a people search with avatar rows, a multi-select whose picks become removable chips, and a command palette. Every one is a single data-first `<Combobox options=… />`."
        code={GLANCE_CODE}
      >
        <div className="w-56">
          <Combobox options={COUNTRIES} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable />
        </div>
        <div className="w-64">
          <Combobox options={PEOPLE} defaultValue="olivia" placeholder="Search teammates…" emptyMessage="No teammates found." clearable />
        </div>
        <div className="w-72">
          <Combobox multiple options={TOPICS_ICON} defaultValue={["design", "eng"]} placeholder="Add topics…" emptyMessage="No topics found." clearable />
        </div>
        <div className="w-64">
          <Combobox
            options={COMMANDS}
            trailing={
              <Badge variant="outline" size="sm" className="pointer-events-none">
                ⌘K
              </Badge>
            }
            placeholder="Type a command…"
            emptyMessage="No command matches."
          />
        </div>
      </ExampleBlock>

      <ReviewerSearchStory />
      <TopicTagsStory />

      <ExampleBlock
        title="Command palette — ⌘K, icons and hints"
        description="The other everyday Combobox: no value to store, just a filter over actions. Rows pair a leading glyph with a trailing ⌘-hint (both plain nodes on the option), a <Badge> in the trailing slot puts a ⌘K chip at the field's trailing edge, and onValueChange runs the command instead of selecting it."
        code={COMMAND_PALETTE_CODE}
      >
        <div className="w-full max-w-sm">
          <Combobox
            options={COMMANDS}
            trailing={
              <Badge variant="outline" size="sm" className="pointer-events-none">
                ⌘K
              </Badge>
            }
            placeholder="Type a command or search…"
            emptyMessage="No command matches."
          />
        </div>
      </ExampleBlock>

      {/* ============================ 3 · BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: nothing to show, a slow server, the typeahead interaction itself, coining a value that isn't in the list, an overflowing list, and the error contract inside a real form. Media resilience is N/A — a listbox renders no media of its own (its avatar rows lean on Avatar's own fallbacks)."
      />

      <EmptyPlayground />
      <AsyncPlayground />
      <GhostTextPlayground />
      <CreatablePlayground />
      <OverflowPlayground />
      <ErrorFormPlayground />

      {/* =============================== 4 · REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every axis, size, indicator, slot and state, in light AND dark. Coverage lives here so the stories above stay focused. (Combobox has no sibling components, so there is no family section.)"
      />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). Field height, padding, text, item density, chip size and the popup height cap (14/16/20rem) all scale together."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

<Combobox size="sm" options={countries} placeholder="Size sm…" clearable />

<Combobox size="md" options={countries} placeholder="Size md…" clearable />

<Combobox size="lg" options={countries} placeholder="Size lg…" clearable />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <div key={s}>
              <Combobox size={s} options={COUNTRIES} placeholder={`Size ${s}…`} emptyMessage="No countries found." clearable />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Single & multiple"
        description="The two selection modes. Single fills the field with the picked label; multiple turns picks into removable chips before the caret, defaults rows to a checkbox marker, keeps the popup open while picking, and removes the last chip on Backspace. Sizes and the error ring carry through both."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

const topics = [
  { value: "design", label: "Design", leading: <PaletteIcon /> },
  { value: "eng", label: "Engineering", leading: <CodeIcon /> },
  // …
];

{/* single — the picked label fills the field */}
<Combobox options={countries} defaultValue="th" placeholder="Search countries…" clearable />

{/* multiple — picks become removable chips */}
<Combobox multiple options={topics} defaultValue={["design"]} placeholder="Add topics…" clearable />

{/* multiple · sm and lg — chips and rows step with the size */}
<Combobox multiple size="sm" options={topics} defaultValue={["design", "eng"]} placeholder="sm…" />

<Combobox multiple size="lg" options={topics} defaultValue={["marketing"]} placeholder="lg…" />

{/* multiple · error — the red ring works the same with chips in the field */}
<Combobox multiple options={topics} defaultValue={["design"]} error="Please add at least two topics." placeholder="Add topics…" />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Combobox options={COUNTRIES} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable />
          <div>
            <Combobox multiple options={TOPICS_ICON} defaultValue={["design"]} placeholder="Add topics…" emptyMessage="No topics found." clearable />
          </div>
          <Combobox multiple size="sm" options={TOPICS_ICON} defaultValue={["design", "eng"]} placeholder="sm…" emptyMessage="No topics found." />
          <Combobox multiple size="lg" options={TOPICS_ICON} defaultValue={["marketing"]} placeholder="lg…" emptyMessage="No topics found." />
          <Combobox
            multiple
            options={TOPICS_ICON}
            defaultValue={["design"]}
            error="Please add at least two topics."
            placeholder="Add topics…"
            emptyMessage="No topics found."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Searchable — glyph, ghost-text, ⌘K chip, scroll fade"
        description="Four facets of the same input affordance. A magnifier is opt-in via leading (there is no default glyph); ghost-text completes the first matching label inline; a <Badge> passed to trailing renders ⌘K (or any node) at the trailing edge; scrollFade fades an overflowing query instead of hard-clipping it."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* opt into a search glyph — nothing renders there unless you ask */}
<Combobox options={countries} leading={<SearchIcon />} placeholder="Search countries…" />

{/* ghost-text autocomplete — typing “un” completes “United States” */}
<Combobox options={countries} defaultInputValue="un" placeholder="Type “un”…" clearable />

{/* trailing ⌘K chip */}
<Combobox options={countries} trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>} placeholder="Search… ⌘K" />

{/* a custom hotkey chip node — same slot, any content */}
<Combobox options={countries} trailing={<Badge variant="outline" size="sm" className="pointer-events-none">/</Badge>} placeholder="Custom hotkey chip…" />

{/* hard clip (default) vs scrollFade on an overflowing query */}
<Combobox options={countries} defaultInputValue="A very long query that overflows the field" placeholder="Long query…" />

<Combobox options={countries} defaultInputValue="A very long query that overflows the field" scrollFade placeholder="Long query…" />`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-3xs">
            <Combobox options={COUNTRIES} leading={<SearchIcon />} placeholder="Search countries…" emptyMessage="No countries found." />
          </div>
          <div className="w-full max-w-3xs">
            <Combobox options={COUNTRIES} defaultInputValue="un" placeholder="Type “un”…" emptyMessage="No countries found." clearable />
          </div>
          <div className="flex w-full max-w-3xs flex-col gap-4">
            <Combobox
              options={COUNTRIES}
              trailing={
                <Badge variant="outline" size="sm" className="pointer-events-none">
                  ⌘K
                </Badge>
              }
              placeholder="Search… ⌘K"
              emptyMessage="No countries found."
            />
            <Combobox
              options={COUNTRIES}
              trailing={
                <Badge variant="outline" size="sm" className="pointer-events-none">
                  /
                </Badge>
              }
              placeholder="Custom hotkey chip…"
              emptyMessage="No countries found."
            />
          </div>
          <div className="flex w-full max-w-3xs flex-col gap-4">
            <Combobox options={LONG_OPTIONS} defaultInputValue={LONG_QUERY} placeholder="Long query…" emptyMessage="No matches." />
            <div>
              <Combobox options={LONG_OPTIONS} defaultInputValue={LONG_QUERY} scrollFade placeholder="Long query…" emptyMessage="No matches." />
            </div>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selection indicator & alignment"
        description="Rows mark the selection with a trailing brand check (checkmark — the single-select default) or a brand checkbox (checkbox — the multiple default). selectionIndicator overrides either way; selectionIndicatorAlign moves the checkbox to the row's trailing edge (the checkmark is always trailing). The axis lives on popup rows only, so flip it below and the list stays open."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* checkmark — the single-select default (always trailing) */}
<Combobox options={countries} defaultValue="th" placeholder="Search countries…" />

{/* checkbox marker, leading (the default edge) */}
<Combobox options={countries} defaultValue="th" selectionIndicator="checkbox" placeholder="Search countries…" />

{/* checkbox marker moved to the row's trailing edge */}
<Combobox options={countries} defaultValue="th" selectionIndicator="checkbox" selectionIndicatorAlign="right" placeholder="Search countries…" />`}
      >
        <IndicatorReference />
      </ExampleBlock>

      <ExampleBlock
        title="Rich options — avatar · dot · icon · supporting · trailing"
        description="Every row reads its display metadata from options: an <Avatar> or icon or status dot in leading, a muted supporting line, and a trailing node such as a ⌘-hint. Because it comes from options, a single-select mirrors the chosen row's label onto the field (and a multi-select onto its chips) with no per-row props."
        code={`{/* people — avatar leading + email supporting */}
const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "olivia@example.com", leading: <Avatar size="xs" src={src} name="Olivia Rhye" alt="" /> },
  // …
];
<Combobox options={people} defaultValue="olivia" placeholder="Search teammates…" clearable />

{/* status — a status-toned Indicator dot in leading */}
const statuses = [
  { value: "online", label: "Online", leading: <Indicator color="success" /> },
  { value: "away", label: "Away", leading: <Indicator color="warning" /> },
  // …
];
<Combobox options={statuses} defaultValue="online" placeholder="Set your status…" />

{/* icons — a bare glyph in leading (auto-sized by the slot); one row disabled */}
const languages = [
  { value: "en", label: "English", leading: <LanguagesIcon /> },
  { value: "es", label: "Spanish", leading: <LanguagesIcon />, disabled: true },
  // …
];
<Combobox options={languages} placeholder="Pick a language…" clearable />

{/* supporting text — a one-line description after each label */}
const roles = [
  { value: "owner", label: "Owner", supporting: "Full access" },
  { value: "admin", label: "Admin", supporting: "Manage the team & billing" },
  // …
];
<Combobox options={roles} defaultValue="admin" placeholder="Search roles…" />

{/* leading glyph + trailing ⌘-hint, both plain nodes on the option */}
const commands = [
  { value: "new-doc", label: "New document", leading: <PlusIcon />, trailing: <kbd>⌘N</kbd> },
  // …
];
<Combobox options={commands} placeholder="Run a command…" clearable />`}
      >
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          <div>
            <Combobox options={PEOPLE} defaultValue="olivia" placeholder="Search teammates…" emptyMessage="No teammates found." clearable />
          </div>
          <Combobox options={STATUSES} defaultValue="online" placeholder="Set your status…" emptyMessage="No statuses found." />
          <Combobox options={LANGUAGES} placeholder="Pick a language…" emptyMessage="No languages found." clearable />
          <Combobox options={ROLE_DESCRIPTIONS} defaultValue="admin" placeholder="Search roles…" emptyMessage="No roles found." />
          <Combobox options={COMMANDS} placeholder="Run a command…" emptyMessage="No commands found." clearable />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Chips — options-driven vs renderChip"
        description="In multiple mode the chips read their label and leading node from the value's options entry, so a rich row automatically yields a rich pill. renderChip overrides only the pill content (here: emails instead of names) while the rows keep their options display."
        code={`const people = [
  { value: "olivia", label: "Olivia Rhye", supporting: "olivia@example.com", leading: <Avatar size="xs" src={src} name="Olivia Rhye" alt="" /> },
  { value: "lana", label: "Lana Steiner", supporting: "lana@example.com", leading: <Avatar size="xs" src={src2} name="Lana Steiner" alt="" /> },
  // …
];

{/* chips read label + leading from options */}
<Combobox multiple options={people} defaultValue={["olivia", "lana"]} placeholder="Add teammates…" clearable />

{/* renderChip overrides the pill content per value — the rows are untouched */}
<Combobox
  multiple
  options={people}
  defaultValue={["olivia", "lana"]}
  renderChip={(v) => {
    const p = people.find((person) => person.value === v);
    return { label: p?.supporting ?? v, leading: p?.leading };
  }}
  placeholder="Add teammates…"
/>`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-sm">
            <Combobox multiple options={PEOPLE} defaultValue={["olivia", "lana"]} placeholder="Add teammates…" emptyMessage="No teammates found." clearable />
          </div>
          <div className="w-full max-w-sm">
            <Combobox
              multiple
              options={PEOPLE}
              defaultValue={["olivia", "lana"]}
              renderChip={(v) => {
                const p = PEOPLE_RAW.find((person) => person.value === v);
                return { label: p?.email ?? v, leading: p ? <Avatar size="xxs" src={photo(p.img)} name={p.name} alt="" /> : undefined };
              }}
              placeholder="Add teammates…"
              emptyMessage="No teammates found."
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Multiple — display & the maxRows cap"
        description='The two bounded layout knobs, shared verbatim with Select. display="tags" (the default) renders removable chips; display="count" collapses them to "N selected" (+ supportingText) and keeps the field typeable at a fixed bar height. For tags, maxRows caps the rows: off = wrap and grow, 1 = one sideways-scrolling line, 2 = two rows then vertical scroll.'
        code={`const topics = [
  { value: "design", label: "Design", leading: <PaletteIcon /> },
  { value: "eng", label: "Engineering", leading: <CodeIcon /> },
  // …
];
const all = topics.map((t) => t.value);

{/* tags (default) — no cap: chips wrap and the field grows */}
<Combobox multiple options={topics} defaultValue={all} placeholder="Add topics…" />

{/* tags, maxRows={1} — one line, scrolling sideways at a fixed bar height */}
<Combobox multiple maxRows={1} options={topics} defaultValue={all} placeholder="Add topics…" />

{/* tags, maxRows={2} — wraps into two rows, then scrolls vertically */}
<Combobox multiple maxRows={2} options={topics} defaultValue={all} placeholder="Add topics…" />

{/* count — one fixed bar at any selection size; removal moves to the popup rows */}
<Combobox multiple display="count" supportingText="of 6" options={topics} defaultValue={all} placeholder="Search topics…" />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Combobox multiple options={TOPICS_ICON} defaultValue={TOPICS_ICON.map((t) => t.value)} placeholder="Add topics…" />
          <Combobox multiple maxRows={1} options={TOPICS_ICON} defaultValue={TOPICS_ICON.map((t) => t.value)} placeholder="Add topics…" />
          <Combobox multiple maxRows={2} options={TOPICS_ICON} defaultValue={TOPICS_ICON.map((t) => t.value)} placeholder="Add topics…" />
          <Combobox
            multiple
            display="count"
            supportingText={`of ${TOPICS_ICON.length}`}
            options={TOPICS_ICON}
            defaultValue={TOPICS_ICON.map((t) => t.value)}
            placeholder="Search topics…"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Nest options as { label, options }[] to section the list — filtering narrows within each group and hides groups that empty out. Group labels are inert and keyboard nav skips them. Groups compose with multiple too: checkbox rows plus chips."
        code={`const frameworks = [
  { label: "Frontend", options: [{ value: "react", label: "React", leading: <Layers3Icon /> }, { value: "vue", label: "Vue", leading: <Layers3Icon /> }] },
  { label: "Backend", options: [{ value: "express", label: "Express", leading: <CodeIcon /> }, { value: "nest", label: "NestJS", leading: <CodeIcon /> }] },
];

{/* single — filtering narrows within each group; empty groups disappear */}
<Combobox options={frameworks} placeholder="Search frameworks…" emptyMessage="No frameworks found." clearable />

{/* multiple — the same groups with checkbox rows + chips */}
<Combobox multiple options={frameworks} defaultValue={["react", "express"]} placeholder="Pick your stack…" clearable />`}
      >
        <GroupsReference />
      </ExampleBlock>

      <ExampleBlock
        title="Filtering — built-in, custom predicate, server"
        description="Three filtering modes. The default is a case-insensitive “contains” on the label. Pass a predicate to change the rule (startsWith — type “an” to see them diverge). Pass filter={null} to opt out entirely: the parent drives onInputChange and feeds already-filtered options, with loading covering the round-trip."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* built-in contains (the default) */}
<Combobox options={countries} placeholder="contains (default)…" emptyMessage="No countries found." />

{/* a custom predicate — startsWith */}
<Combobox
  options={countries}
  filter={(option, query) => String(option.label).toLowerCase().startsWith(query.trim().toLowerCase())}
  placeholder="startsWith (custom filter)…"
  emptyMessage="No countries found."
/>

{/* server search — filter={null} opts out; onInputChange drives the request */}
const [query, setQuery] = useState("");
const [pending, setPending] = useState(false);
const [results, setResults] = useState<ComboboxOption[]>([]);
// …debounced fetch keyed on query sets results + pending…
<Combobox
  options={results}
  filter={null}
  loading={pending}
  loadingMessage="Searching…"
  emptyMessage={query.trim() ? "No teammates found." : "Type to search teammates…"}
  onInputChange={setQuery}
  placeholder="Search teammates…"
  clearable
/>

{/* the loading row in isolation */}
<Combobox options={[]} filter={null} loading loadingMessage="Loading options…" placeholder="Search…" />`}
      >
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          <Combobox options={COUNTRIES} placeholder="contains (default)…" emptyMessage="No countries found." />
          <Combobox
            options={COUNTRIES}
            filter={(option, query) => txt(option.label).toLowerCase().startsWith(query.trim().toLowerCase())}
            placeholder="startsWith (custom filter)…"
            emptyMessage="No countries found."
          />
          <AsyncReference />
          <div>
            <Combobox options={[]} filter={null} loading loadingMessage="Loading options…" placeholder="Search…" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Footer — meta & actions"
        description="Two bounded footer slots pinned under the results, outside the listbox so they never break keyboard nav. meta is a muted, non-interactive status line; actions are brand-styled rows. Together they make paging (“Showing N of M” + “Load more”) work without closing the popup."
        code={`const [loaded, setLoaded] = useState(5);
const options = countries.slice(0, loaded);

<Combobox
  options={options}
  placeholder="Search countries…"
  meta={\`Showing \${loaded} of 32\`}
  actions={[{ label: "Load 5 more", onClick: () => setLoaded((n) => n + 5) }]}
/>`}
      >
        <FooterReference />
      </ExampleBlock>

      <ExampleBlock
        title="Creatable — the built-in inline row"
        description="creatable appends a Create row AFTER the matches whenever the trimmed query is neither an existing option (by value or label) nor already selected; picking it selects the query itself and fires onCreate first. It also switches autoHighlight on, so Enter takes the first match while one exists and coins the query when none does. createLabel sets the copy; validateCreate withholds the row (and Enter) for a query that doesn't qualify. Type “brand” to see the row, then “Design” to watch it withdraw."
        code={REF_CREATABLE_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-6">
          <CreatableRowReference />
          <CreatableGatedReference />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Create action (footer) — when creating isn't just the query"
        description="The actions slot stays the right tool when the create step needs more than the typed text (open a dialog, pick a color, hit an API) or must sit outside the value space: it is a pinned footer button, not an option. Compare with creatable above — same intent, different mechanics: this one never becomes a value by itself."
        code={`const [options, setOptions] = useState<ComboboxOption[]>([
  { value: "design", label: "Design" },
  { value: "eng", label: "Engineering" },
  // …
]);
const [value, setValue] = useState<string | null>(null);
const [query, setQuery] = useState("");

function create() {
  const label = query.trim();
  if (!label) return;
  const next = { value: label.toLowerCase().replaceAll(/\\s+/g, "-"), label };
  setOptions((prev) => [...prev, next]);
  setValue(next.value);
}

<Combobox
  options={options}
  value={value}
  onValueChange={setValue}
  onInputChange={setQuery}
  placeholder="Search or create a topic…"
  emptyMessage="No topics found — create one below."
  actions={[{ label: query.trim() ? \`Create “\${query.trim()}”\` : "Create a new topic", icon: <PlusIcon />, onClick: create }]}
  clearable
/>`}
      >
        <CreatableReference />
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default · focus (click or Tab in — the inset ring widens to 2px and recolors to brand, or to the error ring when invalid) · invalid (red ring, no message) · error (red ring + message via Field) · disabled (uniform opacity-50, won't open) · read-only (shows a value, blocks typing and opening) · a single disabled option."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* default */}
<Combobox options={countries} placeholder="Default" />

{/* focus — the inset ring widens to 2px and recolors to brand */}
<Combobox options={countries} placeholder="Click or Tab to focus" />

{/* invalid — red ring, no message */}
<Combobox options={countries} invalid placeholder="Invalid" />

{/* error — red ring + message via Field */}
<Combobox options={countries} error="Please select a country." placeholder="Error" />

{/* disabled — opacity-50 fade, won't open */}
<Combobox options={countries} disabled placeholder="Disabled" />

{/* read-only — shows a value, blocks typing/opening */}
<Combobox options={countries} defaultValue="th" readOnly />

{/* a single disabled option — dimmed and skipped by keyboard nav */}
<Combobox
  placeholder="One row is locked"
  options={[
    { value: "en", label: "English" },
    { value: "th", label: "Thai" },
    { value: "es", label: "Spanish (coming soon)", disabled: true },
  ]}
/>`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <div>
            <Combobox options={COUNTRIES} placeholder="Default" emptyMessage="No countries found." />
          </div>
          <div>
            <Combobox options={COUNTRIES} placeholder="Click or Tab to focus" emptyMessage="No countries found." />
          </div>
          <div>
            <Combobox options={COUNTRIES} invalid placeholder="Invalid" emptyMessage="No countries found." />
          </div>
          <div>
            <Combobox options={COUNTRIES} error="Please select a country." placeholder="Error" emptyMessage="No countries found." />
          </div>
          <div>
            <Combobox options={COUNTRIES} disabled placeholder="Disabled" emptyMessage="No countries found." />
          </div>
          <Combobox options={COUNTRIES} defaultValue="th" readOnly emptyMessage="No countries found." />
          <Combobox
            placeholder="One row is locked"
            emptyMessage="No languages found."
            options={[
              { value: "en", label: "English" },
              { value: "th", label: "Thai" },
              { value: "es", label: "Spanish (coming soon)", disabled: true },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="The Field chrome: a label above the field, a helper hint below, an optional help-circle tooltip after the label (title + description lines), and the required asterisk. A non-empty error replaces the hint while it shows."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* label + hint + tooltip + required */}
<Combobox
  label="Country"
  hint="Used for billing and tax."
  tooltip="Why we ask"
  tooltipDescription="Your country sets the currency and tax rules."
  required
  options={countries}
  placeholder="Search countries…"
/>

{/* the same field, with the error replacing the hint */}
<Combobox
  label="Country"
  hint="Used for billing and tax."
  required
  error="Please select a country."
  options={countries}
  placeholder="Search countries…"
/>`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-xs">
            <Combobox
              label="Country"
              hint="Used for billing and tax."
              tooltip="Why we ask"
              tooltipDescription="Your country sets the currency and tax rules."
              required
              options={COUNTRIES}
              placeholder="Search countries…"
              emptyMessage="No countries found."
            />
          </div>
          <div className="w-full max-w-xs">
            <Combobox
              label="Country"
              hint="Used for billing and tax."
              required
              error="Please select a country."
              options={COUNTRIES}
              placeholder="Search countries…"
              emptyMessage="No countries found."
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled, uncontrolled & width"
        description="Seed the selection with defaultValue and let the component own it, or drive value + onValueChange yourself. name + required participate in normal form submission via the hidden native input. The field stretches by default; fullWidth={false} releases it to hug, which only shows where a parent would otherwise let the column shrink (a flex row)."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  // …
];

{/* uncontrolled — seed with defaultValue */}
<Combobox label="Uncontrolled" options={countries} defaultValue="th" placeholder="Search countries…" clearable />

{/* controlled — value + onValueChange, echo the value below */}
const [value, setValue] = useState<string | null>("jp");
<Combobox label="Controlled" options={countries} value={value} onValueChange={setValue} placeholder="Search countries…" clearable />

{/* form participation — name + required on the hidden native input */}
<Combobox label="Country" name="country" required options={countries} placeholder="Search countries…" />

{/* fullWidth={false} — the opt-out, visible only where a parent lets the column shrink */}
<div className="flex items-end gap-3">
  <Combobox options={countries} placeholder="Hugs" fullWidth={false} />
  <Combobox options={countries} placeholder="Takes the rest" />
</div>`}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
            <div className="w-full max-w-xs">
              <Combobox label="Uncontrolled" options={COUNTRIES} defaultValue="th" placeholder="Search countries…" clearable />
            </div>
            <ControlledReference />
            <div className="w-full max-w-xs">
              <Combobox label="Country" name="country" required options={COUNTRIES} placeholder="Search countries…" />
            </div>
          </div>
          <div className="flex max-w-3xl items-end gap-3">
            <Combobox options={COUNTRIES} placeholder="Hugs" emptyMessage="No countries found." fullWidth={false} />
            <Combobox options={COUNTRIES} placeholder="Takes the rest" emptyMessage="No countries found." />
          </div>
        </div>
      </ExampleBlock>
      <ComboboxSlotsStory />
      <LabelsBlock note={COMBOBOX_LABELS_NOTE} code={COMBOBOX_LABELS_CODE} />
    </div>
  );
}
