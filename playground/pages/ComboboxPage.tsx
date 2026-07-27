import { Code2, DollarSign, Globe, Headphones, Languages, Layers, Megaphone, Palette, Tag, User } from "lucide-react";
import * as React from "react";

import { Avatar, Button, Combobox, Indicator, cn } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { ComboboxIndicator, ComboboxIndicatorAlign, ComboboxOption, ComboboxSize } from "../../src";

/* ---------------------------------------------------------------- shared data */

/** The canonical country list (data-first `options` — `ComboboxOption[]`). */
const COUNTRIES = [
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

const COUNTRY_ITEMS: ComboboxOption[] = COUNTRIES.map((c) => ({ ...c }));
const COUNTRY_ICON_ITEMS: ComboboxOption[] = COUNTRIES.map((c) => ({ ...c, leading: <Globe /> }));

const LANGUAGE_ITEMS: ComboboxOption[] = [
  { value: "en", label: "English", leading: <Languages /> },
  { value: "th", label: "Thai", leading: <Languages /> },
  { value: "ja", label: "Japanese", leading: <Languages /> },
  { value: "de", label: "German", leading: <Languages /> },
  { value: "fr", label: "French", leading: <Languages /> },
  { value: "es", label: "Spanish", leading: <Languages />, disabled: true },
];

/** Team tags — the multi-select (chips) dataset, each with a leading glyph. */
const TAGS = [
  { value: "design", label: "Design", Icon: Palette, iconName: "Palette" },
  { value: "eng", label: "Engineering", Icon: Code2, iconName: "Code2" },
  { value: "marketing", label: "Marketing", Icon: Megaphone, iconName: "Megaphone" },
  { value: "sales", label: "Sales", Icon: DollarSign, iconName: "DollarSign" },
  { value: "support", label: "Support", Icon: Headphones, iconName: "Headphones" },
  { value: "ops", label: "Operations", Icon: Layers, iconName: "Layers" },
] as const;

const TAG_ITEMS: ComboboxOption[] = TAGS.map((t) => ({ value: t.value, label: t.label }));
const TAG_ICON_ITEMS: ComboboxOption[] = TAGS.map((t) => ({ value: t.value, label: t.label, leading: <t.Icon /> }));

/** Grouped options — the nested `{ label, options }` shape (AGENTS §11). */
const FRAMEWORK_GROUPS: { label: string; options: ComboboxOption[] }[] = [
  {
    label: "Frontend",
    options: [
      { value: "react", label: "React", leading: <Layers /> },
      { value: "vue", label: "Vue", leading: <Layers /> },
      { value: "svelte", label: "Svelte", leading: <Layers /> },
      { value: "solid", label: "Solid", leading: <Layers /> },
    ],
  },
  {
    label: "Backend",
    options: [
      { value: "express", label: "Express", leading: <Code2 /> },
      { value: "nest", label: "NestJS", leading: <Code2 /> },
      { value: "fastify", label: "Fastify", leading: <Code2 /> },
      { value: "django", label: "Django", leading: <Code2 /> },
    ],
  },
];

/** People with avatar + email — drives the avatar-chip, rich-row, async and killer demos. */
const PEOPLE = [
  { value: "ada", name: "Ada Lovelace", email: "ada@example.com", avatarSrc: "https://i.pravatar.cc/80?img=5" },
  { value: "alan", name: "Alan Turing", email: "alan@example.com", avatarSrc: "https://i.pravatar.cc/80?img=12" },
  { value: "grace", name: "Grace Hopper", email: "grace@example.com", avatarSrc: "https://i.pravatar.cc/80?img=45" },
  { value: "linus", name: "Linus Torvalds", email: "linus@example.com", avatarSrc: "https://i.pravatar.cc/80?img=15" },
] as const;

const PEOPLE_ITEMS: ComboboxOption[] = PEOPLE.map((p) => ({
  value: p.value,
  label: p.name,
  supporting: p.email,
  leading: <Avatar size="xs" src={p.avatarSrc} name={p.name} />,
}));

/** Availability list for the dot-leading rich-option example — a status-toned `Indicator` dot. */
const STATUS_ITEMS: ComboboxOption[] = [
  { value: "online", label: "Online", leading: <Indicator color="success" /> },
  { value: "busy", label: "Busy", leading: <Indicator color="error" /> },
  { value: "offline", label: "Offline", leading: <Indicator color="neutral" /> },
];

/** Command rows pairing a leading icon with a trailing kbd shortcut — all via the options channel. */
const COMMAND_ITEMS: ComboboxOption[] = [
  { value: "new", label: "New file", leading: <Code2 />, trailing: <CommandKbd>⌘N</CommandKbd> },
  { value: "search", label: "Search", leading: <Globe />, trailing: <CommandKbd>⌘K</CommandKbd> },
  { value: "settings", label: "Settings", leading: <Layers />, trailing: <CommandKbd>⌘,</CommandKbd> },
  { value: "profile", label: "Profile", leading: <User />, trailing: <CommandKbd>⌘P</CommandKbd> },
];

function CommandKbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-border px-1 font-sans text-xs text-fg-quaternary">{children}</kbd>;
}

const LONG_ITEMS: ComboboxOption[] = [
  { value: "1", label: "Antidisestablishmentarianism research working group (Northern division)", leading: <Tag /> },
  { value: "2", label: "Supercalifragilisticexpialidocious onboarding & enablement programme", leading: <Tag /> },
  { value: "3", label: "Pneumonoultramicroscopicsilicovolcanoconiosis awareness committee", leading: <Tag /> },
  { value: "4", label: "Short one", leading: <Tag /> },
];

/** A long query string, seeded into the field so its text overflows the constrained width
 *  and the horizontal scroll-fade is visible on mount (matches option 2's label). */
const LONG_QUERY = typeof LONG_ITEMS[1]?.label === "string" ? LONG_ITEMS[1].label : "";

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: ComboboxSize;
  label: string;
  placeholder: string;
  hint: string;
  tooltip: boolean;
  multiple: boolean;
  indicator: ComboboxIndicator;
  indicatorAlign: ComboboxIndicatorAlign;
  withIcons: boolean;
  clearable: boolean;
  searchIcon: boolean;
  shortcut: boolean;
  scrollFade: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  fullWidth: boolean;
};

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

/* The returned string is example source code, so the literal JSX braces
   (`options={options}`, `{value}`) are intentional, not real interpolation. */

function buildComboboxCode(c: Cfg): string {
  // Data-first, flat-only form: one `<Combobox options=… />` renders AND filters the
  // whole field + popup (built-in case-insensitive "contains"). Async search opts out
  // via `filter={null}` + `onInputChange`; a pinned "＋ Create" row is `actions`.
  const data = c.multiple ? TAGS : COUNTRIES;
  const optionLines = data.map((o) => {
    const icon = c.withIcons ? `, leading: <${c.multiple ? (o as (typeof TAGS)[number]).iconName : "Globe"} />` : "";
    return `  { value: "${o.value}", label: "${o.label}"${icon} },`;
  });
  const optionsBlock = ["const options = [", ...optionLines, "];"].join("\n");

  const attrs: string[] = ["options={options}"];
  if (c.multiple) attrs.push("multiple");
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.label) attrs.push(`label="${c.label}"`);
  if (c.hint) attrs.push(`hint="${c.hint}"`);
  if (c.tooltip) attrs.push('tooltip="What is this?"', 'tooltipDescription="The value used for billing."');
  const defaultIndicator = c.multiple ? "checkbox" : "checkmark";
  if (c.indicator !== defaultIndicator) attrs.push(`selectionIndicator="${c.indicator}"`);
  if (c.indicator === "checkbox" && c.indicatorAlign !== "left") attrs.push(`selectionIndicatorAlign="${c.indicatorAlign}"`);
  attrs.push(`placeholder="${c.placeholder}"`, "value={value}", "onValueChange={setValue}");
  if (c.clearable) attrs.push("clearable");
  if (!c.searchIcon) attrs.push("searchIcon={false}");
  if (c.shortcut) attrs.push("shortcut");
  if (!c.multiple && c.scrollFade) attrs.push("scrollFade");
  if (c.required) attrs.push("required");
  if (c.error) attrs.push(`error="${c.multiple ? "Please add at least one tag." : "Please select a country."}"`);
  else if (c.invalid) attrs.push("invalid");
  if (c.disabled) attrs.push("disabled");
  if (!c.multiple && c.readOnly) attrs.push("readOnly");
  if (c.fullWidth) attrs.push("fullWidth");

  return [optionsBlock, "", "<Combobox", ...attrs.map((a) => `  ${a}`), "/>"].join("\n");
}

function ComboboxPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Country",
    placeholder: "Search countries…",
    hint: "",
    tooltip: false,
    multiple: false,
    indicator: "checkmark",
    indicatorAlign: "left",
    withIcons: false,
    clearable: true,
    searchIcon: true,
    shortcut: false,
    scrollFade: false,
    invalid: false,
    error: false,
    disabled: false,
    readOnly: false,
    required: false,
    fullWidth: true,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const shared = {
    size: cfg.size,
    label: cfg.label || undefined,
    hint: cfg.hint || undefined,
    tooltip: cfg.tooltip ? "What is this?" : undefined,
    tooltipDescription: cfg.tooltip ? "The value used for billing." : undefined,
    selectionIndicator: cfg.indicator,
    selectionIndicatorAlign: cfg.indicatorAlign,
    placeholder: cfg.placeholder,
    clearable: cfg.clearable,
    searchIcon: cfg.searchIcon,
    shortcut: cfg.shortcut,
    required: cfg.required,
    invalid: cfg.invalid && !cfg.error,
    disabled: cfg.disabled,
    fullWidth: cfg.fullWidth,
  };

  // Single vs multiple render as distinct keyed trees so the value type flips cleanly
  // (string ↔ array) and Base UI remounts rather than reconciling.
  const preview = cfg.multiple ? (
    <Combobox
      key="multi"
      multiple
      options={cfg.withIcons ? TAG_ICON_ITEMS : TAG_ITEMS}
      error={cfg.error ? "Please add at least one tag." : undefined}
      {...shared}
    />
  ) : (
    <Combobox
      key="single"
      options={cfg.withIcons ? COUNTRY_ICON_ITEMS : COUNTRY_ITEMS}
      error={cfg.error ? "Please select a country." : undefined}
      readOnly={cfg.readOnly}
      scrollFade={cfg.scrollFade}
      {...shared}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Combobox playground</h3>
        <p className="text-sm text-fg-muted">
          Configure every prop and copy the generated code — the canonical data-first form: one <code>&lt;Combobox options&gt;</code> renders and filters the
          whole field + popup. Click in and type to filter.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-start justify-center rounded-lg border border-border bg-bg p-6">
          <div className={cn("w-full", cfg.multiple ? "max-w-sm" : "max-w-xs")}>{preview}</div>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          <Field label="Indicator">
            <SegmentedControl aria-label="Indicator" value={cfg.indicator} options={INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          </Field>
          {cfg.indicator === "checkbox" ? (
            <Field label="Indicator align">
              <SegmentedControl aria-label="Indicator align" value={cfg.indicatorAlign} options={ALIGN_OPTIONS} onChange={(v) => set("indicatorAlign", v)} />
            </Field>
          ) : null}
          <ControlToggle label="Leading icons" checked={cfg.withIcons} onChange={(v) => set("withIcons", v)} />
          <ControlToggle label="Clearable" checked={cfg.clearable} onChange={(v) => set("clearable", v)} />
          <ControlToggle label="Search icon" checked={cfg.searchIcon} onChange={(v) => set("searchIcon", v)} />
          <ControlToggle label="Shortcut (⌘K)" checked={cfg.shortcut} onChange={(v) => set("shortcut", v)} />
          {!cfg.multiple ? <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} /> : null}
          <ControlToggle label="Tooltip (?)" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid (no message)" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error (with message)" checked={cfg.error} onChange={(v) => set("error", v)} />
          {!cfg.multiple ? <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} /> : null}
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildComboboxCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- filtering & async */

/** Live async demo on the callable form: `filter={null}` opts out of built-in filtering,
 *  `onInputChange` drives a fake 600 ms request, `loading` shows the pending row. */
function AsyncPeopleCombobox() {
  const [value, setValue] = React.useState<string | null>(null);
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
      setResults(PEOPLE_ITEMS.filter((p) => String(p.label).toLowerCase().includes(q)));
      setPending(false);
    }, 600);
    return () => globalThis.clearTimeout(id);
  }, [query]);

  return (
    <div className="w-full max-w-xs">
      <Combobox
        options={results}
        filter={null}
        loading={pending}
        loadingMessage="Searching…"
        emptyMessage={query.trim() === "" ? "Type to search people…" : "No people found."}
        value={value}
        onValueChange={(v) => setValue(v)}
        onInputChange={(v) => setQuery(v)}
        placeholder="Search people…"
        clearable
        fullWidth
      />
    </div>
  );
}

/** Creatable pattern: the `actions` prop pins a bounded action row that
 *  adds the typed query as a brand-new option and selects it. */
function CreatableTagCombobox() {
  const [options, setOptions] = React.useState<ComboboxOption[]>(TAG_ITEMS);
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const trimmed = query.trim();
  const exists = options.some((o) => String(o.label).toLowerCase() === trimmed.toLowerCase());

  function create() {
    if (trimmed === "" || exists) return;
    const next = { value: trimmed.toLowerCase().replaceAll(/\s+/g, "-"), label: trimmed };
    setOptions((prev) => [...prev, next]);
    setValue(next.value);
  }

  return (
    <div className="w-full max-w-xs" data-fidelity="open">
      <Combobox
        options={options}
        value={value}
        onValueChange={(v) => setValue(v)}
        onInputChange={(v) => setQuery(v)}
        placeholder="Search or create a tag…"
        emptyMessage="No tags found — create one below."
        clearable
        fullWidth
        actions={[{ label: <>Create {trimmed ? `“${trimmed}”` : "a new tag"}</>, onClick: create }]}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- controlled / form */

/** Controlled single-select with a live value readout under the field. */
function ControlledCombobox() {
  const [value, setValue] = React.useState<string | null>("jp");
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Combobox
        label="Controlled"
        options={COUNTRY_ITEMS}
        value={value}
        onValueChange={(v) => setValue(v)}
        placeholder="Search countries…"
        clearable
        fullWidth
      />
      <p className="font-sans text-sm text-fg-muted">
        value: <code className="text-fg">{value ?? "null"}</code>
      </p>
    </div>
  );
}

/** In-a-form composition: required Combobox + submit; empty submit walks the Field
 *  error path (red ring + message), a pick clears it. */
function CountryForm() {
  const [country, setCountry] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | undefined>();

  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(country == null ? "Please select a country." : undefined);
      }}
    >
      <Combobox
        label="Country"
        required
        options={COUNTRY_ITEMS}
        value={country}
        onValueChange={(v) => {
          setCountry(v);
          if (v != null) setError(undefined);
        }}
        error={error}
        hint="Used for billing and tax."
        placeholder="Search countries…"
        clearable
        fullWidth
        name="country"
      />
      <Button type="submit" size="sm">
        Save
      </Button>
    </form>
  );
}

/* ---------------------------------------------------------------- killer demo */

/** "Invite your team" — every headline capability in one realistic composition:
 *  data-first multiple, rich options (avatar + email), simulated server search with
 *  the loading row, a actions invite row, and the full Field chrome. */
function InviteTeamCombobox() {
  const [values, setValues] = React.useState<string[]>(["ada"]);
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [results, setResults] = React.useState<ComboboxOption[]>(PEOPLE_ITEMS);

  React.useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q === "") {
      setPending(false);
      setResults(PEOPLE_ITEMS);
      return;
    }
    setPending(true);
    const id = globalThis.setTimeout(() => {
      setResults(PEOPLE_ITEMS.filter((p) => `${String(p.label)} ${String(p.supporting)}`.toLowerCase().includes(q)));
      setPending(false);
    }, 600);
    return () => globalThis.clearTimeout(id);
  }, [query]);

  const invitee = query.trim() === "" ? "someone" : `${query.trim().toLowerCase().replaceAll(/\s+/g, ".")}@example.com`;

  return (
    <div className="w-full max-w-sm" data-fidelity="open">
      <Combobox
        multiple
        label="Invite teammates"
        tooltip="Who can I add?"
        tooltipDescription="Anyone in your workspace, or a brand-new email."
        hint="They'll get an email invite."
        required
        options={results}
        filter={null}
        loading={pending}
        loadingMessage="Searching directory…"
        emptyMessage="Nobody matches — invite them by email below."
        value={values}
        onValueChange={(v) => setValues(v)}
        onInputChange={(v) => setQuery(v)}
        placeholder="Add teammates…"
        clearable
        fullWidth
        actions={[{ label: <>Invite {invitee}</>, onClick: () => {} }]}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- consumer-controlled filter */

/** Consumer-controlled filtering on the flat form: `filter={null}` opts out of the
 *  built-in filter, `onInputChange` drives the parent's own predicate, and the
 *  pre-filtered `options` (with per-value avatar metadata — the first row overrides
 *  its avatar) render the rows. */
function ConsumerFilterCombobox() {
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const selected = PEOPLE.find((p) => p.value === value)?.name ?? "";
  const q = query.trim().toLowerCase();
  const showAll = q === "" || q === selected.toLowerCase();
  const matches = showAll ? PEOPLE : PEOPLE.filter((p) => p.name.toLowerCase().includes(q));

  // Fold the per-row display into the options channel — the first row overrides its
  // avatar; the rest read name/email from their own metadata.
  const options: ComboboxOption[] = matches.map((p, i) => ({
    value: p.value,
    label: p.name,
    supporting: p.email,
    leading: <Avatar size="xs" src={i === 0 ? "https://i.pravatar.cc/80?img=8" : p.avatarSrc} name={p.name} />,
  }));

  return (
    <div className="w-full max-w-xs" data-fidelity="open">
      <Combobox
        options={options}
        value={value}
        onValueChange={(v) => setValue(v)}
        filter={null}
        onInputChange={(v) => setQuery(v)}
        placeholder="Assign a reviewer…"
        emptyMessage="No people found."
        clearable
        fullWidth
      />
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export function ComboboxPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Combobox"
        description="A searchable select / autocomplete with all of Select's power plus type-ahead. The canonical form is data-first: one <Combobox options> renders AND filters the field + popup (built-in contains, custom predicate, or filter={null} for server search). Three sizes, single + multiple (removable chips), checkmark or checkbox indicators (left/right), the rich-option options channel, ghost-text inline-autocomplete, an optional ⌘K shortcut, clear button, groups, a pinned create action, and async loading / empty states — all wired through Base UI for full listbox a11y."
        importLine={'import { Combobox } from "jenosizeui"'}
      />

      <ComboboxPlayground />

      <ExampleBlock
        hero
        title="Single & multiple (chips)"
        description="The distinct axes: type-ahead single-select, and the multiple variant that turns picks into removable chips before the caret."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  // …
];

const tags = [
  { value: "design", label: "Design", leading: <Palette /> },
  { value: "eng", label: "Engineering", leading: <Code2 /> },
  // …
];

{/* single — type-ahead select */}
<Combobox options={countries} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />

{/* multiple — picks become removable chips before the caret */}
<Combobox multiple options={tags} defaultValue={["design", "eng"]} placeholder="Add tags…" emptyMessage="No tags found." clearable fullWidth />`}
      >
        <div className="w-full max-w-xs">
          <Combobox options={COUNTRY_ITEMS} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />
        </div>
        <div className="w-full max-w-xs">
          <Combobox
            multiple
            options={TAG_ICON_ITEMS}
            defaultValue={["design", "eng"]}
            placeholder="Add tags…"
            emptyMessage="No tags found."
            clearable
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Basic — single select"
        description="The data-first pattern: pass options (ComboboxOption[]) and type to filter (built-in case-insensitive contains). Up/Down moves, Enter picks, and the selected label fills the field at font-medium. With clearable, a ✕ button appears next to the chevron once there is a value; activating it empties the field and refocuses it."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  // …
];

{/* empty — the clear ✕ appears next to the chevron once there is a value */}
<Combobox options={countries} placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />

{/* preselected — defaultValue fills the field with the matching label */}
<Combobox options={countries} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />`}
      >
        <div className="w-full max-w-xs" data-fidelity="default">
          <Combobox options={COUNTRY_ITEMS} placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />
        </div>
        <div className="w-full max-w-xs">
          <Combobox options={COUNTRY_ITEMS} defaultValue="th" placeholder="Search countries…" emptyMessage="No countries found." clearable fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). Field height, padding, text, item density, and the popup height cap all scale together."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

<Combobox size="sm" options={countries} placeholder="Size sm…" emptyMessage="No countries found." clearable fullWidth />

<Combobox size="md" options={countries} placeholder="Size md…" emptyMessage="No countries found." clearable fullWidth />

<Combobox size="lg" options={countries} placeholder="Size lg…" emptyMessage="No countries found." clearable fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <div key={s} data-fidelity={s === "md" ? "default" : undefined}>
              <Combobox size={s} options={COUNTRY_ITEMS} placeholder={`Size ${s}…`} emptyMessage="No countries found." clearable fullWidth />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Search & autocomplete"
        description="Three facets of the same input affordance. Left: the fixed leading search glyph (on by default; searchIcon={false} drops it). Middle: ghost-text inline autocomplete — with options set, typing “un” completes “United States”: the typed prefix stays solid, the suggested remainder renders muted. Right: the trailing keyboard-shortcut chip — shortcut renders ⌘K, or pass a custom node like a “/” hotkey (hidden below the md breakpoint)."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* no leading search glyph */}
<Combobox options={countries} searchIcon={false} placeholder="No search icon…" emptyMessage="No countries found." fullWidth />

{/* ghost-text autocomplete — typing “un” completes “United States” */}
<Combobox options={countries} defaultInputValue="un" placeholder="Type “un”…" emptyMessage="No countries found." clearable fullWidth />

{/* trailing ⌘K shortcut chip */}
<Combobox options={countries} shortcut placeholder="Search… ⌘K" emptyMessage="No countries found." fullWidth />

{/* custom hotkey chip node */}
<Combobox options={countries} shortcut={<span>/</span>} placeholder="Custom hotkey chip…" emptyMessage="No countries found." fullWidth />`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-3xs">
            <Combobox options={COUNTRY_ITEMS} searchIcon={false} placeholder="No search icon…" emptyMessage="No countries found." fullWidth />
          </div>
          <div className="w-full max-w-3xs" data-fidelity="open">
            <Combobox options={COUNTRY_ITEMS} defaultInputValue="un" placeholder="Type “un”…" emptyMessage="No countries found." clearable fullWidth />
          </div>
          <div className="flex w-full max-w-3xs flex-col gap-4">
            <Combobox options={COUNTRY_ITEMS} shortcut placeholder="Search… ⌘K" emptyMessage="No countries found." fullWidth />
            <Combobox options={COUNTRY_ITEMS} shortcut={<span>/</span>} placeholder="Custom hotkey chip…" emptyMessage="No countries found." fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Multiple (chips)"
        description="Set multiple to turn the field into a tag input: selected values render as removable chips before the caret, rows default to a leading checkbox, selecting keeps the popup open, and Backspace removes the last chip. Chips read their label from options; the second row shows sm and lg, the third the error state with chips selected."
        code={`const tags = [
  { value: "design", label: "Design", leading: <Palette /> },
  { value: "eng", label: "Engineering", leading: <Code2 /> },
  { value: "marketing", label: "Marketing", leading: <Megaphone /> },
  // …
];

{/* multiple — checkbox rows + removable chips */}
<Combobox multiple options={tags} defaultValue={["design"]} placeholder="Add tags…" emptyMessage="No tags found." clearable fullWidth />

{/* sizes carry through to both chips and rows */}
<Combobox multiple size="sm" options={tags} defaultValue={["design", "eng"]} placeholder="sm…" emptyMessage="No tags found." fullWidth />

<Combobox multiple size="lg" options={tags} defaultValue={["marketing"]} placeholder="lg…" emptyMessage="No tags found." fullWidth />

{/* error state with chips selected */}
<Combobox multiple options={tags} defaultValue={["design"]} error="Please add at least two tags." placeholder="Add tags…" emptyMessage="No tags found." fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <div data-fidelity="multiple">
            <Combobox multiple options={TAG_ICON_ITEMS} defaultValue={["design"]} placeholder="Add tags…" emptyMessage="No tags found." clearable fullWidth />
          </div>
          <Combobox multiple size="sm" options={TAG_ICON_ITEMS} defaultValue={["design", "eng"]} placeholder="sm…" emptyMessage="No tags found." fullWidth />
          <Combobox multiple size="lg" options={TAG_ICON_ITEMS} defaultValue={["marketing"]} placeholder="lg…" emptyMessage="No tags found." fullWidth />
          <Combobox
            multiple
            options={TAG_ICON_ITEMS}
            defaultValue={["design"]}
            error="Please add at least two tags."
            placeholder="Add tags…"
            emptyMessage="No tags found."
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Chips with avatars & renderChip"
        description="Left: options metadata enriches BOTH the chips (avatar + name) and the rows (avatar + email) by value — no per-Item props. Right: renderChip overrides the pill content per value (emails instead of names) while the rows keep the options display."
        code={`const people = [
  { value: "ada", label: "Ada Lovelace", supporting: "ada@example.com", leading: <Avatar size="xs" src="https://i.pravatar.cc/80?img=5" name="Ada Lovelace" /> },
  { value: "grace", label: "Grace Hopper", supporting: "grace@example.com", leading: <Avatar size="xs" src="https://i.pravatar.cc/80?img=45" name="Grace Hopper" /> },
  // …
];

{/* options metadata drives BOTH chips (avatar + name) and rows (avatar + email) */}
<Combobox multiple options={people} defaultValue={["ada", "grace"]} placeholder="Add people…" emptyMessage="No people found." clearable fullWidth />

{/* renderChip overrides the pill content per value (emails instead of names) */}
<Combobox
  multiple
  options={people}
  defaultValue={["ada", "grace"]}
  renderChip={(v) => {
    const p = people.find((person) => person.value === v);
    return { label: p?.supporting ?? v, leading: p?.leading };
  }}
  placeholder="Add people…"
  emptyMessage="No people found."
  fullWidth
/>`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-sm" data-fidelity="open">
            <Combobox
              multiple
              options={PEOPLE_ITEMS}
              defaultValue={["ada", "grace"]}
              placeholder="Add people…"
              emptyMessage="No people found."
              clearable
              fullWidth
            />
          </div>
          <div className="w-full max-w-sm">
            <Combobox
              multiple
              options={PEOPLE_ITEMS}
              defaultValue={["ada", "grace"]}
              renderChip={(v) => {
                const p = PEOPLE.find((person) => person.value === v);
                return { label: p?.email ?? v, leading: p ? <Avatar size="xxs" src={p.avatarSrc} name={p.name} /> : undefined };
              }}
              placeholder="Add people…"
              emptyMessage="No people found."
              fullWidth
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selection indicator"
        description="Rows mark the selection with a trailing brand check (checkmark, single default) or a brand checkbox (checkbox, multiple default). selectionIndicator overrides either way; selectionIndicatorAlign moves the checkbox to the row's trailing edge (the checkmark is always trailing)."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* checkmark — the single-select default (always trailing) */}
<Combobox options={countries} defaultValue="th" placeholder="Checkmark (default)…" emptyMessage="No countries found." fullWidth />

{/* checkbox indicator */}
<Combobox options={countries} defaultValue="th" selectionIndicator="checkbox" placeholder="Checkbox…" emptyMessage="No countries found." fullWidth />

{/* checkbox aligned to the row's trailing edge */}
<Combobox options={countries} defaultValue="th" selectionIndicator="checkbox" selectionIndicatorAlign="right" placeholder="Checkbox · right…" emptyMessage="No countries found." fullWidth />`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-3xs" data-fidelity="open">
            <Combobox options={COUNTRY_ITEMS} defaultValue="th" placeholder="Checkmark (default)…" emptyMessage="No countries found." fullWidth />
          </div>
          <div className="w-full max-w-3xs">
            <Combobox
              options={COUNTRY_ITEMS}
              defaultValue="th"
              selectionIndicator="checkbox"
              placeholder="Checkbox…"
              emptyMessage="No countries found."
              fullWidth
            />
          </div>
          <div className="w-full max-w-3xs">
            <Combobox
              options={COUNTRY_ITEMS}
              defaultValue="th"
              selectionIndicator="checkbox"
              selectionIndicatorAlign="right"
              placeholder="Checkbox · right…"
              emptyMessage="No countries found."
              fullWidth
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Rich options"
        description="Every row reads display metadata from options (ComboboxOption[]): a people picker with avatar + email supporting (preselected — the field shows the LABEL “Ada Lovelace”, not the raw value, and the text stays fully opaque), a status list with leading dots, leading icons (one row disabled), and per-row trailing kbd shortcuts pairing with leading icons."
        code={`{/* people — avatar leading + email supporting (the field shows the LABEL, not the value) */}
const people = [
  { value: "ada", label: "Ada Lovelace", supporting: "ada@example.com", leading: <Avatar size="xs" src="https://i.pravatar.cc/80?img=5" name="Ada Lovelace" /> },
  // …
];
<Combobox options={people} defaultValue="ada" placeholder="Assign to…" emptyMessage="No people found." clearable fullWidth />

{/* status — a status-toned Indicator dot in \`leading\` */}
const statuses = [
  { value: "online", label: "Online", leading: <Indicator color="success" /> },
  { value: "busy", label: "Busy", leading: <Indicator color="error" /> },
  { value: "offline", label: "Offline", leading: <Indicator color="neutral" /> },
];
<Combobox options={statuses} defaultValue="online" placeholder="Set status…" emptyMessage="No statuses found." fullWidth />

{/* leading icons — one row disabled */}
const languages = [
  { value: "en", label: "English", leading: <Languages /> },
  { value: "es", label: "Spanish", leading: <Languages />, disabled: true },
  // …
];
<Combobox options={languages} placeholder="Pick a language…" emptyMessage="No languages found." clearable fullWidth />

{/* leading icon + trailing kbd shortcut, both via the options channel */}
const commands = [
  { value: "new", label: "New file", leading: <Code2 />, trailing: <kbd>⌘N</kbd> },
  { value: "search", label: "Search", leading: <Globe />, trailing: <kbd>⌘K</kbd> },
  // …
];
<Combobox options={commands} placeholder="Run a command…" emptyMessage="No commands found." clearable fullWidth />`}
      >
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          <div data-fidelity="open">
            <Combobox options={PEOPLE_ITEMS} defaultValue="ada" placeholder="Assign to…" emptyMessage="No people found." clearable fullWidth />
          </div>
          <Combobox options={STATUS_ITEMS} defaultValue="online" placeholder="Set status…" emptyMessage="No statuses found." fullWidth />
          <Combobox options={LANGUAGE_ITEMS} placeholder="Pick a language…" emptyMessage="No languages found." clearable fullWidth />
          <Combobox options={COMMAND_ITEMS} placeholder="Run a command…" emptyMessage="No commands found." clearable fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Nest options as { label, options } to section the list — filtering narrows within each group and hides groups that end up empty. Groups compose with multiple too: checkbox rows + chips."
        code={`const groups = [
  {
    label: "Frontend",
    options: [
      { value: "react", label: "React", leading: <Layers /> },
      { value: "vue", label: "Vue", leading: <Layers /> },
      // …
    ],
  },
  {
    label: "Backend",
    options: [
      { value: "express", label: "Express", leading: <Code2 /> },
      { value: "nest", label: "NestJS", leading: <Code2 /> },
      // …
    ],
  },
];

{/* single — filtering narrows within each group; empty groups hide */}
<Combobox options={groups} placeholder="Search frameworks…" emptyMessage="No frameworks found." clearable fullWidth />

{/* multiple — groups compose with checkbox rows + chips */}
<Combobox multiple options={groups} defaultValue={["react", "express"]} placeholder="Pick your stack…" emptyMessage="No frameworks found." clearable fullWidth />`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-xs" data-fidelity="open">
            <Combobox options={FRAMEWORK_GROUPS} placeholder="Search frameworks…" emptyMessage="No frameworks found." clearable fullWidth />
          </div>
          <div className="w-full max-w-sm">
            <Combobox
              multiple
              options={FRAMEWORK_GROUPS}
              defaultValue={["react", "express"]}
              placeholder="Pick your stack…"
              emptyMessage="No frameworks found."
              clearable
              fullWidth
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Filtering & async"
        description="Left pair: the built-in contains filter vs a custom predicate (startsWith — type “an” to see them diverge). Right pair: server search — filter={null} opts out of client filtering, onInputChange drives a simulated 600 ms request, loading shows the spinner row (frozen on the far right for reference), and the empty row is never silent."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* built-in contains filter (the default) */}
<Combobox options={countries} placeholder="contains (default)…" emptyMessage="No countries found." fullWidth />

{/* custom predicate — startsWith */}
<Combobox
  options={countries}
  filter={(o, q) => String(o.label).toLowerCase().startsWith(q.trim().toLowerCase())}
  placeholder="startsWith (custom filter)…"
  emptyMessage="No countries found."
  fullWidth
/>

{/* server search — filter={null} opts out; onInputChange drives the request, loading shows the spinner row */}
const [query, setQuery] = useState("");
const [pending, setPending] = useState(false);
const [results, setResults] = useState<ComboboxOption[]>([]);
// …debounced fetch keyed on query sets results + pending…
<Combobox
  options={results}
  filter={null}
  loading={pending}
  loadingMessage="Searching…"
  emptyMessage={query.trim() ? "No people found." : "Type to search people…"}
  onInputChange={setQuery}
  placeholder="Search people…"
  clearable
  fullWidth
/>

{/* loading state in isolation */}
<Combobox options={[]} filter={null} loading loadingMessage="Loading options…" placeholder="Search…" fullWidth />`}
      >
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          <Combobox options={COUNTRY_ITEMS} placeholder="contains (default)…" emptyMessage="No countries found." fullWidth />
          <Combobox
            options={COUNTRY_ITEMS}
            filter={(o, q) => String(o.label).toLowerCase().startsWith(q.trim().toLowerCase())}
            placeholder="startsWith (custom filter)…"
            emptyMessage="No countries found."
            fullWidth
          />
          <AsyncPeopleCombobox />
          <div className="w-full max-w-xs" data-fidelity="loading">
            <Combobox options={[]} filter={null} loading loadingMessage="Loading options…" placeholder="Search…" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Create action"
        description="The actions prop pins a bounded “＋ Create” row inside the popup after the mapped options — here it adds the typed query as a new option and selects it. Type something new to see the empty row + create action together."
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
  const next = { value: label.toLowerCase(), label };
  setOptions((prev) => [...prev, next]);
  setValue(next.value);
}

{/* actions pins a bounded ＋Create row after the mapped options */}
<Combobox
  options={options}
  value={value}
  onValueChange={setValue}
  onInputChange={setQuery}
  placeholder="Search or create a tag…"
  emptyMessage="No tags found — create one below."
  clearable
  fullWidth
  actions={[{ label: query.trim() ? 'Create "' + query.trim() + '"' : "Create a new tag", onClick: create }]}
/>`}
      >
        <CreatableTagCombobox />
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="The field carries a label, a helper hint below, an optional help-circle tooltip after the label (title + description lines), and a required asterisk — all via the shared Field scaffold."
      >
        <div className="w-full max-w-sm">
          <Combobox
            label="Country"
            hint="Used for billing and tax."
            tooltip="Why we ask"
            tooltipDescription="Your country sets the currency and tax rules."
            required
            options={COUNTRY_ITEMS}
            placeholder="Search countries…"
            emptyMessage="No countries found."
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default, focus (click or Tab into the second field — the inset ring widens to 2px and recolors to brand, or to the error ring when invalid), invalid (red ring, no text), error (red ring + message via Field), disabled (uniform opacity-50 fade, won't open), and read-only (shows a value, blocks typing/opening)."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* default */}
<Combobox options={countries} placeholder="Default" emptyMessage="No countries found." fullWidth />

{/* focus — the inset ring widens to 2px and recolors to brand */}
<Combobox options={countries} placeholder="Click or Tab to focus" emptyMessage="No countries found." fullWidth />

{/* invalid — red ring, no message */}
<Combobox options={countries} invalid placeholder="Invalid" emptyMessage="No countries found." fullWidth />

{/* error — red ring + message via Field */}
<Combobox options={countries} error="Please select a country." placeholder="Error" emptyMessage="No countries found." fullWidth />

{/* disabled — opacity-50 fade, won't open */}
<Combobox options={countries} disabled placeholder="Disabled" emptyMessage="No countries found." fullWidth />

{/* read-only — shows a value, blocks typing/opening */}
<Combobox options={countries} defaultValue="th" readOnly emptyMessage="No countries found." fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <div data-fidelity="default">
            <Combobox options={COUNTRY_ITEMS} placeholder="Default" emptyMessage="No countries found." fullWidth />
          </div>
          <div data-fidelity="focus">
            <Combobox options={COUNTRY_ITEMS} placeholder="Click or Tab to focus" emptyMessage="No countries found." fullWidth />
          </div>
          <Combobox options={COUNTRY_ITEMS} placeholder="Invalid" invalid emptyMessage="No countries found." fullWidth />
          <div data-fidelity="error">
            <Combobox options={COUNTRY_ITEMS} placeholder="Error" error="Please select a country." emptyMessage="No countries found." fullWidth />
          </div>
          <div data-fidelity="disabled">
            <Combobox options={COUNTRY_ITEMS} placeholder="Disabled" disabled emptyMessage="No countries found." fullWidth />
          </div>
          <Combobox options={COUNTRY_ITEMS} defaultValue="th" readOnly emptyMessage="No countries found." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled vs uncontrolled"
        description="Left: uncontrolled — seed the selection with defaultValue and let the component own it. Right: controlled — value + onValueChange, with the live value echoed below."
        code={`const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
  // …
];

{/* uncontrolled — seed with defaultValue, the component owns state */}
<Combobox label="Uncontrolled" options={countries} defaultValue="th" placeholder="Search countries…" clearable fullWidth />

{/* controlled — value + onValueChange, echo the value below */}
const [value, setValue] = useState<string | null>("jp");
<Combobox label="Controlled" options={countries} value={value} onValueChange={setValue} placeholder="Search countries…" clearable fullWidth />`}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
          <div className="w-full max-w-xs">
            <Combobox label="Uncontrolled" options={COUNTRY_ITEMS} defaultValue="th" placeholder="Search countries…" clearable fullWidth />
          </div>
          <ControlledCombobox />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        description="Field composition end-to-end: a required Combobox inside a form — submitting empty walks the error path (red ring + message + aria-invalid via Base UI Field); picking a value clears it."
      >
        <CountryForm />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long option labels truncate with an ellipsis inside the popup; an empty option set shows only the Empty row; scrollFade fades a long query's overflowing edge instead of a hard clip (top field = the default hard clip for comparison — focus and move the caret to see the fade follow); and the field stretches with fullWidth or hugs its content without it."
        code={`const longOptions = [
  { value: "1", label: "Antidisestablishmentarianism research working group (Northern division)", leading: <Tag /> },
  { value: "2", label: "Supercalifragilisticexpialidocious onboarding & enablement programme", leading: <Tag /> },
  // …
];

const countries = [
  { value: "us", label: "United States" },
  { value: "th", label: "Thailand" },
  // …
];

{/* long labels truncate with an ellipsis inside the popup */}
<Combobox options={longOptions} placeholder="Long labels truncate…" emptyMessage="No matches." fullWidth />

{/* empty option set — only the Empty row shows */}
<Combobox options={[]} placeholder="Empty option set…" emptyMessage="No options available." fullWidth />

{/* default hard clip vs scrollFade on a long overflowing query */}
<Combobox options={longOptions} defaultInputValue="Supercalifragilisticexpialidocious onboarding & enablement programme" placeholder="Type a long query…" emptyMessage="No matches." fullWidth />
<Combobox options={longOptions} defaultInputValue="Supercalifragilisticexpialidocious onboarding & enablement programme" scrollFade placeholder="Type a long query…" emptyMessage="No matches." fullWidth />

{/* fullWidth stretches; without it the field hugs its content */}
<Combobox options={countries} placeholder="fullWidth" emptyMessage="No countries found." fullWidth />
<Combobox options={countries} placeholder="Auto width" emptyMessage="No countries found." />`}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="w-full max-w-sm">
            <Combobox options={LONG_ITEMS} placeholder="Long labels truncate…" emptyMessage="No matches." fullWidth />
          </div>
          <div className="w-full max-w-sm">
            <Combobox options={[]} placeholder="Empty option set…" emptyMessage="No options available." fullWidth />
          </div>
          <div className="flex w-full max-w-xs flex-col gap-4">
            <Combobox options={LONG_ITEMS} defaultInputValue={LONG_QUERY} placeholder="Type a long query…" emptyMessage="No matches." fullWidth />
            <div data-fidelity="scroll-fade">
              <Combobox options={LONG_ITEMS} defaultInputValue={LONG_QUERY} scrollFade placeholder="Type a long query…" emptyMessage="No matches." fullWidth />
            </div>
          </div>
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-full max-w-[260px]">
              <Combobox options={COUNTRY_ITEMS} placeholder="fullWidth" emptyMessage="No countries found." fullWidth />
            </div>
            <Combobox options={COUNTRY_ITEMS} placeholder="Auto width" emptyMessage="No countries found." />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Invite your team"
        description="The whole surface in one realistic composition (~12 lines of JSX): a flat multiple Combobox with avatar chips, rows with avatar + email supporting + leading checkboxes, live simulated server search with the loading row, a rich empty row, a actions “＋ Invite …” row built from the query, and label / tooltip / hint / required from the Field scaffold. Backspace removes the last chip."
      >
        <InviteTeamCombobox />
      </ExampleBlock>

      <ExampleBlock
        title="Consumer-controlled filtering"
        description="The built-in contains filter covers the common case, but you can opt out (filter={null} + onInputChange) and drive the predicate yourself — here the parent filters PEOPLE and enriches each row via options metadata (the first row overrides its avatar)."
      >
        <ConsumerFilterCombobox />
      </ExampleBlock>
    </div>
  );
}
