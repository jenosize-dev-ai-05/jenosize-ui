import { Code2, DollarSign, Globe, Headphones, Languages, Layers, Megaphone, Palette, Tag, User } from "lucide-react";
import * as React from "react";

import { Combobox, cn } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { ComboboxSize } from "../../src";

/* ---------------------------------------------------------------- shared data */

type Option = { value: string; label: string; icon?: React.ReactNode };
type OptionGroup = { label: string; options: readonly Option[] };

const COUNTRY_OPTIONS: readonly Option[] = [
  { value: "us", label: "United States", icon: <Globe /> },
  { value: "th", label: "Thailand", icon: <Globe /> },
  { value: "jp", label: "Japan", icon: <Globe /> },
  { value: "de", label: "Germany", icon: <Globe /> },
  { value: "fr", label: "France", icon: <Globe /> },
  { value: "br", label: "Brazil", icon: <Globe /> },
  { value: "ca", label: "Canada", icon: <Globe /> },
  { value: "au", label: "Australia", icon: <Globe /> },
  { value: "in", label: "India", icon: <Globe /> },
  { value: "za", label: "South Africa", icon: <Globe /> },
];

const PLAIN_COUNTRY_OPTIONS: readonly Option[] = COUNTRY_OPTIONS.map((o) => ({ value: o.value, label: o.label }));

const LANGUAGE_OPTIONS: readonly Option[] = [
  { value: "en", label: "English", icon: <Languages /> },
  { value: "th", label: "Thai", icon: <Languages /> },
  { value: "ja", label: "Japanese", icon: <Languages /> },
  { value: "de", label: "German", icon: <Languages /> },
  { value: "fr", label: "French", icon: <Languages /> },
  { value: "es", label: "Spanish", icon: <Languages /> },
];

const TAG_OPTIONS: readonly Option[] = [
  { value: "design", label: "Design", icon: <Palette /> },
  { value: "eng", label: "Engineering", icon: <Code2 /> },
  { value: "marketing", label: "Marketing", icon: <Megaphone /> },
  { value: "sales", label: "Sales", icon: <DollarSign /> },
  { value: "support", label: "Support", icon: <Headphones /> },
  { value: "ops", label: "Operations", icon: <Layers /> },
];

const FRAMEWORK_GROUPS: readonly OptionGroup[] = [
  {
    label: "Frontend",
    options: [
      { value: "react", label: "React", icon: <Layers /> },
      { value: "vue", label: "Vue", icon: <Layers /> },
      { value: "svelte", label: "Svelte", icon: <Layers /> },
      { value: "solid", label: "Solid", icon: <Layers /> },
    ],
  },
  {
    label: "Backend",
    options: [
      { value: "express", label: "Express", icon: <Code2 /> },
      { value: "nest", label: "NestJS", icon: <Code2 /> },
      { value: "fastify", label: "Fastify", icon: <Code2 /> },
      { value: "django", label: "Django", icon: <Code2 /> },
    ],
  },
];

const PEOPLE_OPTIONS: readonly Option[] = [
  { value: "olivia", label: "Olivia Rhye", icon: <User /> },
  { value: "phoenix", label: "Phoenix Baker", icon: <User /> },
  { value: "lana", label: "Lana Steiner", icon: <User /> },
  { value: "demi", label: "Demi Wilkinson", icon: <User /> },
  { value: "candice", label: "Candice Wu", icon: <User /> },
  { value: "natali", label: "Natali Craig", icon: <User /> },
  { value: "drew", label: "Drew Cano", icon: <User /> },
];

const LONG_OPTIONS: readonly Option[] = [
  { value: "1", label: "Antidisestablishmentarianism research working group (Northern division)", icon: <Tag /> },
  { value: "2", label: "Supercalifragilisticexpialidocious onboarding & enablement programme", icon: <Tag /> },
  { value: "3", label: "Pneumonoultramicroscopicsilicovolcanoconiosis awareness committee", icon: <Tag /> },
  { value: "4", label: "Short one", icon: <Tag /> },
];

/* A case-insensitive "contains" matcher — the same default Base UI uses, applied
   by us because our `Content` (Empty/Loading live inside the list) rules out Base
   UI's closed-template filtering. We feed already-filtered items with filter={null}. */
function contains(label: string, query: string) {
  return label.toLowerCase().includes(query.trim().toLowerCase());
}

/* ---------------------------------------------------------------- reusable single-select */

interface SingleComboboxProps {
  options: readonly Option[];
  size?: ComboboxSize;
  placeholder?: string;
  clearable?: boolean;
  invalid?: boolean;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  fullWidth?: boolean;
  withIcons?: boolean;
  emptyText?: string;
  className?: string;
  fidelity?: string;
}

/** Single-select combobox with consumer-controlled "contains" filtering. */
function SingleCombobox({
  options,
  size,
  placeholder = "Search…",
  clearable,
  invalid,
  error,
  disabled,
  readOnly,
  fullWidth = true,
  withIcons = false,
  emptyText = "No results found.",
  className,
  fidelity,
}: SingleComboboxProps) {
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";
  const q = query.trim();
  // Mirror Base UI's single-select behaviour: when the field still shows the
  // selected label, don't over-filter — show the whole list on re-open.
  const showAll = q === "" || q.toLowerCase() === selectedLabel.toLowerCase();
  const matches = showAll ? options : options.filter((o) => contains(o.label, q));

  return (
    <div className={cn("w-full max-w-xs", className)} data-fidelity={fidelity}>
      <Combobox.Root
        size={size}
        value={value}
        onValueChange={(v) => setValue(v)}
        filter={null}
        onInputChange={(v) => setQuery(v)}
        clearable={clearable}
        invalid={invalid}
        error={error}
        disabled={disabled}
        readOnly={readOnly}
        fullWidth={fullWidth}
      >
        <Combobox.Input placeholder={placeholder}>
          {clearable ? <Combobox.Clear /> : null}
          <Combobox.Trigger />
        </Combobox.Input>
        <Combobox.Content>
          {matches.length === 0 ? <Combobox.Empty>{emptyText}</Combobox.Empty> : null}
          {matches.map((o) => (
            <Combobox.Item key={o.value} value={o.value} leadingIcon={withIcons ? o.icon : undefined}>
              {o.label}
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}

/* ---------------------------------------------------------------- reusable multiple-select */

interface MultiComboboxProps {
  options: readonly Option[];
  size?: ComboboxSize;
  placeholder?: string;
  clearable?: boolean;
  error?: string;
  withIcons?: boolean;
  emptyText?: string;
  className?: string;
  fidelity?: string;
}

/** Multi-select (chips) combobox with consumer-controlled filtering. */
function MultiCombobox({
  options,
  size,
  placeholder = "Add…",
  clearable,
  error,
  withIcons = false,
  emptyText = "No results found.",
  className,
  fidelity,
}: MultiComboboxProps) {
  const [value, setValue] = React.useState<string[]>([]);
  const [query, setQuery] = React.useState("");
  const q = query.trim();
  const matches = q === "" ? options : options.filter((o) => contains(o.label, q));

  return (
    <div className={cn("w-full max-w-sm", className)} data-fidelity={fidelity}>
      <Combobox.Root
        multiple
        size={size}
        value={value}
        onValueChange={(v) => setValue(v)}
        filter={null}
        onInputChange={(v) => setQuery(v)}
        clearable={clearable}
        error={error}
        fullWidth
      >
        <Combobox.Input placeholder={placeholder}>
          {clearable ? <Combobox.Clear /> : null}
          <Combobox.Trigger />
        </Combobox.Input>
        <Combobox.Content>
          {matches.length === 0 ? <Combobox.Empty>{emptyText}</Combobox.Empty> : null}
          {matches.map((o) => (
            <Combobox.Item key={o.value} value={o.value} leadingIcon={withIcons ? o.icon : undefined}>
              {o.label}
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}

/* ---------------------------------------------------------------- reusable grouped-select */

function GroupedCombobox({ groups, className, fidelity }: { groups: readonly OptionGroup[]; className?: string; fidelity?: string }) {
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const q = query.trim();

  const selectedLabel = groups.flatMap((g) => g.options).find((o) => o.value === value)?.label ?? "";
  const showAll = q === "" || q.toLowerCase() === selectedLabel.toLowerCase();

  const filteredGroups = groups
    .map((g) => ({ label: g.label, options: showAll ? g.options : g.options.filter((o) => contains(o.label, q)) }))
    .filter((g) => g.options.length > 0);

  const isEmpty = filteredGroups.length === 0;

  return (
    <div className={cn("w-full max-w-xs", className)} data-fidelity={fidelity}>
      <Combobox.Root value={value} onValueChange={(v) => setValue(v)} filter={null} onInputChange={(v) => setQuery(v)} clearable fullWidth>
        <Combobox.Input placeholder="Search frameworks…">
          <Combobox.Clear />
          <Combobox.Trigger />
        </Combobox.Input>
        <Combobox.Content>
          {isEmpty ? <Combobox.Empty>No frameworks found.</Combobox.Empty> : null}
          {filteredGroups.map((g) => (
            <Combobox.Group key={g.label}>
              <Combobox.GroupLabel>{g.label}</Combobox.GroupLabel>
              {g.options.map((o) => (
                <Combobox.Item key={o.value} value={o.value} leadingIcon={o.icon}>
                  {o.label}
                </Combobox.Item>
              ))}
            </Combobox.Group>
          ))}
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}

/* ---------------------------------------------------------------- async / loading */

/** Live async demo: types feed a fake request; `Loading` shows while pending. */
function AsyncCombobox() {
  const [value, setValue] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [results, setResults] = React.useState<readonly Option[]>([]);

  React.useEffect(() => {
    const q = query.trim();
    if (q === "") {
      setPending(false);
      setResults([]);
      return;
    }
    setPending(true);
    const id = globalThis.setTimeout(() => {
      setResults(PEOPLE_OPTIONS.filter((o) => contains(o.label, q)));
      setPending(false);
    }, 600);
    return () => globalThis.clearTimeout(id);
  }, [query]);

  const idle = !pending && query.trim() === "";
  const noResults = !pending && query.trim() !== "" && results.length === 0;

  return (
    <div className="w-full max-w-xs" data-fidelity="loading">
      <Combobox.Root value={value} onValueChange={(v) => setValue(v)} filter={null} onInputChange={(v) => setQuery(v)} clearable fullWidth>
        <Combobox.Input placeholder="Search people…">
          <Combobox.Clear />
          <Combobox.Trigger />
        </Combobox.Input>
        <Combobox.Content>
          {pending ? <Combobox.Loading>Searching…</Combobox.Loading> : null}
          {idle ? <Combobox.Empty>Type to search people…</Combobox.Empty> : null}
          {noResults ? <Combobox.Empty>No people found.</Combobox.Empty> : null}
          {!pending
            ? results.map((o) => (
                <Combobox.Item key={o.value} value={o.value} leadingIcon={o.icon}>
                  {o.label}
                </Combobox.Item>
              ))
            : null}
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}

/** A combobox frozen in the pending state, so the spinner row is always visible on open. */
function AlwaysLoadingCombobox() {
  return (
    <div className="w-full max-w-xs">
      <Combobox.Root value={null} filter={null} fullWidth>
        <Combobox.Input placeholder="Search…">
          <Combobox.Trigger />
        </Combobox.Input>
        <Combobox.Content>
          <Combobox.Loading>Loading options…</Combobox.Loading>
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: ComboboxSize;
  placeholder: string;
  clearable: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
};

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

/* The returned string is example source code, so the literal JSX braces
   (`key={country}`, `{country}`) are intentional, not real interpolation. */
/* eslint-disable unicorn/no-incorrect-template-string-interpolation */
function buildComboboxCode(c: Cfg): string {
  const props: string[] = [];
  if (c.size !== "md") props.push(`  size="${c.size}"`);
  props.push("  value={value}", "  onValueChange={setValue}", "  filter={null}", "  onInputChange={setQuery}");
  if (c.clearable) props.push("  clearable");
  if (c.error) props.push('  error="Please select a country."');
  else if (c.invalid) props.push("  invalid");
  if (c.disabled) props.push("  disabled");
  if (c.fullWidth) props.push("  fullWidth");
  const clear = c.clearable ? "\n    <Combobox.Clear />" : "";
  return `<Combobox.Root
${props.join("\n")}
>
  <Combobox.Input placeholder="${c.placeholder}">${clear}
    <Combobox.Trigger />
  </Combobox.Input>
  <Combobox.Content>
    {matches.length === 0 ? <Combobox.Empty>No results found.</Combobox.Empty> : null}
    {matches.map((country) => (
      <Combobox.Item key={country} value={country}>
        {country}
      </Combobox.Item>
    ))}
  </Combobox.Content>
</Combobox.Root>`;
}
/* eslint-enable unicorn/no-incorrect-template-string-interpolation */

function ComboboxPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    placeholder: "Search countries…",
    clearable: true,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <SingleCombobox
      options={PLAIN_COUNTRY_OPTIONS}
      size={cfg.size}
      placeholder={cfg.placeholder}
      clearable={cfg.clearable}
      invalid={cfg.invalid && !cfg.error}
      error={cfg.error ? "Please select a country." : undefined}
      disabled={cfg.disabled}
      fullWidth={cfg.fullWidth}
      emptyText="No results found."
      className="max-w-sm"
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Combobox playground</h3>
        <p className="text-sm text-fg-muted">Configure one combobox and copy the code. Click in and type to filter.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-start justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlToggle label="Clearable" checked={cfg.clearable} onChange={(v) => set("clearable", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Invalid (no message)" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error (with message)" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildComboboxCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function ComboboxPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Combobox"
        description="A searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type. Three sizes, single + multiple (chips) modes, optional clear button, leading item icons, groups, and async loading / empty states — all wired through Base UI for full listbox a11y."
        importLine={'import { Combobox } from "jenosizeui"'}
      />

      <ComboboxPlayground />

      <ExampleBlock
        title="Single select"
        description="The basic pattern: type to filter (case-insensitive contains), Up/Down to move, Enter to pick. The selected label fills the field."
      >
        <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Search countries…" emptyText="No countries found." fidelity="default" />
      </ExampleBlock>

      <ExampleBlock
        title="Multiple (chips)"
        description="Set multiple to turn the field into a tag input. Selected values render as removable chips before the caret; selecting keeps the popup open, Backspace removes the last chip."
      >
        <MultiCombobox options={TAG_OPTIONS} placeholder="Add tags…" emptyText="No tags found." withIcons fidelity="multiple" />
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="sm (h-9) · md (h-10, default) · lg (h-11). Field height, padding, text, and item density all scale together.">
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <SingleCombobox
              key={s}
              options={PLAIN_COUNTRY_OPTIONS}
              size={s}
              placeholder={`Size ${s}…`}
              emptyText="No countries found."
              fidelity={s === "md" ? "default" : undefined}
            />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Clearable"
        description="With clearable, a ✕ button appears next to the chevron once there is a value; activating it empties the field and refocuses it."
      >
        <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Search countries…" clearable emptyText="No countries found." />
      </ExampleBlock>

      <ExampleBlock
        title="Leading icons"
        description="Each item can carry a leading icon (tinted muted, sized to the active size). The trailing check marks the selection."
      >
        <SingleCombobox options={LANGUAGE_OPTIONS} placeholder="Pick a language…" clearable withIcons emptyText="No languages found." />
      </ExampleBlock>

      <ExampleBlock
        title="Groups"
        description="Wrap items in Combobox.Group with a Combobox.GroupLabel. Filtering narrows within each group and hides groups that end up empty."
      >
        <GroupedCombobox groups={FRAMEWORK_GROUPS} fidelity="open" />
      </ExampleBlock>

      <ExampleBlock
        title="Empty state"
        description="Combobox.Empty renders a centered muted row when the filter matches nothing — always include one so a filtered-to-nothing list is never silent. Type e.g. “zzz” to see it."
      >
        <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Type “zzz” for no match…" emptyText="No countries found." fidelity="empty" />
      </ExampleBlock>

      <ExampleBlock
        title="Loading state (async)"
        description="For server data, set filter={null}, fetch in onInputChange, and render Combobox.Loading while pending. Type a name to trigger the simulated 600 ms request."
      >
        <AsyncCombobox />
      </ExampleBlock>

      <ExampleBlock
        title="Loading row"
        description="The Combobox.Loading row on its own — a spinner glyph plus copy, announced via the primitive's live region. Open to view."
      >
        <AlwaysLoadingCombobox />
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default, invalid (red ring, no text), error (red ring + message via Field), disabled (faded, won't open), and read-only (shows a value, blocks typing/opening)."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Default" emptyText="No countries found." fidelity="default" />
          <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Invalid" invalid emptyText="No countries found." />
          <SingleCombobox
            options={PLAIN_COUNTRY_OPTIONS}
            placeholder="Error"
            error="Please select a country."
            emptyText="No countries found."
            fidelity="error"
          />
          <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Disabled" disabled emptyText="No countries found." fidelity="disabled" />
          <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Read-only" readOnly emptyText="No countries found." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long option labels truncate with an ellipsis inside the popup; an empty option set shows only the Empty row; the field stretches with fullWidth or hugs its content without it."
      >
        <div className="flex w-full flex-col gap-4">
          <SingleCombobox options={LONG_OPTIONS} placeholder="Long labels truncate…" withIcons emptyText="No matches." className="max-w-sm" />
          <SingleCombobox options={[]} placeholder="Empty option set…" emptyText="No options available." className="max-w-sm" />
          <div className="flex flex-wrap items-start gap-4">
            <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="fullWidth" emptyText="No countries found." className="max-w-[260px]" />
            <SingleCombobox options={PLAIN_COUNTRY_OPTIONS} placeholder="Auto width" emptyText="No countries found." fullWidth={false} className="max-w-none" />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
