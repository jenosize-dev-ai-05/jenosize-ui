import { Check, Copy, Send } from "lucide-react";
import * as React from "react";

import { Button, Input, TagInput, TagInputOuter, type TagInputSeparator, type TagInputSize, Textarea } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { SLOT_OPTIONS, slotCode, slotProps, type SlotChoice } from "../ui/controls/slotControls";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const LAYOUT_OPTIONS = [
  { value: "inner", label: "inner" },
  { value: "outer", label: "outer" },
] as const;

type Layout = (typeof LAYOUT_OPTIONS)[number]["value"];

/** Separator presets — the `separators` prop as four realistic shapes. */
const SEPARATOR_OPTIONS = [
  { value: "default", label: "enter · comma (default)" },
  { value: "space", label: "enter · comma · space" },
  { value: "semicolon", label: "enter · semicolon" },
  { value: "tab", label: "enter · comma · tab" },
] as const;

type SepPreset = (typeof SEPARATOR_OPTIONS)[number]["value"];

const SEPARATORS: Record<SepPreset, TagInputSeparator[]> = {
  default: ["enter", "comma"],
  space: ["enter", "comma", "space"],
  semicolon: ["enter", "semicolon"],
  tab: ["enter", "comma", "tab"],
};

/** Source form of each preset (the default is omitted from generated code). */
const SEPARATORS_SRC: Record<SepPreset, string | null> = {
  default: null,
  space: '["enter", "comma", "space"]',
  semicolon: '["enter", "semicolon"]',
  tab: '["enter", "comma", "tab"]',
};

/** Each separator owns ONE paste character too — `enter` is the newline, `tab` is the tab. */
const SPLIT_CHARS: Record<SepPreset, string> = {
  default: "newlines and commas",
  space: "newlines, commas and spaces",
  semicolon: "newlines and semicolons",
  tab: "newlines, commas and tabs",
};

const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

// Deterministic overflow fodder — short labels so a row holds several pills.
const TAG_POOL = [
  "alpha",
  "bravo",
  "charlie",
  "delta",
  "echo",
  "foxtrot",
  "golf",
  "hotel",
  "india",
  "juliet",
  "kilo",
  "lima",
  "mike",
  "november",
  "oscar",
  "papa",
  "quebec",
  "romeo",
  "sierra",
  "tango",
];

function num(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

/* ================================================================= page scaffolds */

/** Section heading that opens each locked section (Stories · behavioral · family · reference). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Shared shell so every behavioral/story playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ a note/code footer). Takes `controls` as a prop, so `pnpm play:check`
 *  treats it as a scaffold — the concrete playground that USES it supplies its own code footer. */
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
        <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/** A small "copy this to your clipboard, then paste it into the field" affordance — the only
 *  honest way to demo paste-splitting (we can't paste on the reader's behalf). */
function CopySampleButton({ sample }: { sample: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const id = globalThis.setTimeout(() => setCopied(false), 1500);
    return () => globalThis.clearTimeout(id);
  }, [copied]);

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      leading={copied ? <Check /> : <Copy />}
      onClick={() => {
        void navigator.clipboard?.writeText(sample);
        setCopied(true);
      }}
    >
      {copied ? "Copied — now paste" : "Copy the sample"}
    </Button>
  );
}

/* ================================ 1 · KITCHEN-SINK (reused by 4 · THE FAMILY) */

type Cfg = {
  size: TagInputSize;
  placeholder: string;
  separators: SepPreset;
  emailsOnly: boolean;
  max: string;
  maxRows: string;
  allowDuplicates: boolean;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
  affix: SlotChoice;
};

const DEFAULT_CFG: Cfg = {
  size: "md",
  affix: "none",
  placeholder: "",
  separators: "default",
  emailsOnly: false,
  max: "",
  maxRows: "",
  allowDuplicates: false,
  hint: false,
  tooltip: false,
  tooltipDescription: false,
  required: false,
  invalid: false,
  error: false,
  disabled: false,
  fullWidth: true,
};

const HINT_TEXT = "Type and press Enter or comma.";
const TOOLTIP_TEXT = "Tags help teammates find this.";
const TOOLTIP_DESC_TEXT = "They show on the card and in search.";
const ERROR_TEXT = "Add at least one tag.";

/** Serializes from the SAME config the preview renders from, so code and preview can't drift. */
/** An email/skills field: a `to:` affix and a Clear-all add-on are the realistic pair. */
const TI_SLOT_DEMO = { icon: <Check />, iconCode: "<Check />", leadingText: "to:", trailingText: "max 5", addonText: "to:", buttonLabel: "Clear all" };

function buildCode(layout: Layout, c: Cfg, tags: string[]): string {
  const name = layout === "inner" ? "TagInput" : "TagInputOuter";
  const p = ['label="Skills"'];
  if (tags.length > 0) p.push(`defaultValue={${JSON.stringify(tags)}}`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.placeholder !== "") p.push(`placeholder="${c.placeholder}"`);
  const sep = SEPARATORS_SRC[c.separators];
  if (sep) p.push(`separators={${sep}}`);
  if (c.emailsOnly) p.push(String.raw`accept={(t) => /^\S+@\S+\.\S+$/.test(t)}`);
  if (num(c.max) !== undefined) p.push(`max={${num(c.max)}}`);
  if (num(c.maxRows) !== undefined) p.push(`maxRows={${num(c.maxRows)}}`);
  if (c.allowDuplicates) p.push("allowDuplicates");
  if (c.hint) p.push(`hint="${HINT_TEXT}"`);
  if (c.tooltip) p.push(`tooltip="${TOOLTIP_TEXT}"`);
  if (c.tooltip && c.tooltipDescription) p.push(`tooltipDescription="${TOOLTIP_DESC_TEXT}"`);
  if (c.required) p.push("required");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push(`error="${ERROR_TEXT}"`);
  if (c.disabled) p.push("disabled");
  const slot = slotCode(c.affix, TI_SLOT_DEMO);
  if (slot) p.push(slot);
  if (c.fullWidth) p.push("fullWidth");
  return `<${name}\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

/** The all-in-one playground — a control for EVERY prop. Rendered twice: once for the inner
 *  layout (the kitchen sink) and once for `TagInputOuter` (the family section), so the sibling
 *  is exactly as configurable as the main control. */
function FullPlayground({ layout, title, description }: { layout: Layout; title: string; description: React.ReactNode }) {
  const [cfg, setCfg] = React.useState<Cfg>(DEFAULT_CFG);
  const [tags, setTags] = React.useState<string[]>(["design", "research"]);
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const Component = layout === "inner" ? TagInput : TagInputOuter;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-start justify-center rounded-lg border border-border bg-bg p-6">
          <Component
            size={cfg.size}
            label="Skills"
            value={tags}
            onValueChange={setTags}
            placeholder={cfg.placeholder === "" ? undefined : cfg.placeholder}
            separators={SEPARATORS[cfg.separators]}
            accept={cfg.emailsOnly ? isEmail : undefined}
            max={num(cfg.max)}
            maxRows={num(cfg.maxRows)}
            allowDuplicates={cfg.allowDuplicates}
            hint={cfg.hint ? HINT_TEXT : undefined}
            tooltip={cfg.tooltip ? TOOLTIP_TEXT : undefined}
            tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? TOOLTIP_DESC_TEXT : undefined}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? ERROR_TEXT : undefined}
            disabled={cfg.disabled}
            {...slotProps(cfg.affix, TI_SLOT_DEMO)}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="Add tag…" />
          <ControlSelect label="Separators" value={cfg.separators} options={SEPARATOR_OPTIONS} onChange={(v) => set("separators", v)} />
          <ControlTextInput label="Max" value={cfg.max} onChange={(v) => set("max", v)} placeholder="none" />
          <ControlTextInput label="Max rows" value={cfg.maxRows} onChange={(v) => set("maxRows", v)} placeholder="none" />
          <ControlToggle label="Validate (emails only)" checked={cfg.emailsOnly} onChange={(v) => set("emailsOnly", v)} />
          <ControlToggle label="Allow duplicates" checked={cfg.allowDuplicates} onChange={(v) => set("allowDuplicates", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlSelect label="Affix / add-on" value={cfg.affix} options={SLOT_OPTIONS} onChange={(v) => set("affix", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(layout, cfg, tags)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Compose a message (the hero) — the recipients field doing its actual job ---- */

const COMPOSE_CODE = String.raw`const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

<form
  noValidate
  onSubmit={(e) => {
    e.preventDefault();
    // one hidden <input name="to"> per pill, so a plain FormData read gets the list
    console.log(new FormData(e.currentTarget).getAll("to"));
  }}
>
  {/* recipients — comma OR space commits, non-emails are rejected, caps at 2 rows */}
  <TagInput
    label="To"
    name="to"
    required
    placeholder="Add recipient…"
    separators={["enter", "comma", "space"]}
    accept={isEmail}
    max={10}
    maxRows={2}
    hint="Paste a comma-separated list — we'll split it."
    defaultValue={["olivia@acme.com", "phoenix@acme.com"]}
    fullWidth
  />

  <Input label="Subject" name="subject" defaultValue="Q3 roadmap review" fullWidth />

  <Textarea label="Message" name="body" placeholder="Write your message…" rows={3} fullWidth />

  <Button type="submit" leading={<Send />}>Send</Button>
</form>`;

function ComposeStory() {
  const [sent, setSent] = React.useState<string | null>(null);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const to = new FormData(e.currentTarget).getAll("to").map(String);
        setSent(to.length > 0 ? to.join(", ") : "(no recipients)");
      }}
      className="flex w-full max-w-lg flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs"
    >
      <h4 className="text-lg font-semibold text-fg">New message</h4>

      <TagInput
        label="To"
        name="to"
        required
        placeholder="Add recipient…"
        separators={["enter", "comma", "space"]}
        accept={isEmail}
        max={10}
        maxRows={2}
        hint="Paste a comma-separated list — we'll split it."
        defaultValue={["olivia@acme.com", "phoenix@acme.com"]}
        fullWidth
      />

      <Input label="Subject" name="subject" defaultValue="Q3 roadmap review" fullWidth />

      <Textarea label="Message" name="body" placeholder="Write your message…" rows={3} fullWidth />

      <div className="flex items-center justify-between gap-4">
        <Button type="submit" leading={<Send />}>
          Send
        </Button>
        {sent ? <p className="truncate font-mono text-xs text-fg-success">to: {sent}</p> : null}
      </div>
    </form>
  );
}

/* ---- Keywords on an article — a focused mini-playground ---- */

function buildKeywordsCode(size: TagInputSize, max: number, keywords: string[]): string {
  const p = ['label="Keywords"'];
  if (size !== "md") p.push(`size="${size}"`);
  p.push(
    'tooltip="Keywords power search and related posts."',
    'placeholder="Add a keyword…"',
    "value={keywords}",
    "onValueChange={setKeywords}",
    `max={${max}}`,
    `hint={\`\${keywords.length} of ${max} keywords used\`}`,
    "fullWidth"
  );
  return `const [keywords, setKeywords] = React.useState(${JSON.stringify(keywords)});\n\n<TagInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function KeywordsPlayground() {
  const [size, setSize] = React.useState<TagInputSize>("sm");
  const [max, setMax] = React.useState(5);
  const [keywords, setKeywords] = React.useState<string[]>(["design systems", "tailwind"]);
  const full = keywords.length >= max;

  return (
    <StoryPlayground
      title="Article keywords"
      description="The other job this control does: a bounded taxonomy field in a publishing sidebar. max caps the list, and the hint doubles as a live counter — once the cap is hit, new entries are simply ignored."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs">
          <h4 className="text-md font-semibold text-fg">Article settings</h4>
          <TagInput
            label="Keywords"
            size={size}
            tooltip="Keywords power search and related posts."
            placeholder="Add a keyword…"
            value={keywords}
            onValueChange={setKeywords}
            max={max}
            hint={`${keywords.length} of ${max} keywords used`}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          </Field>
          <ControlSelect
            label="Max keywords"
            value={String(max)}
            options={[
              { value: "3", label: "3" },
              { value: "5", label: "5" },
              { value: "8", label: "8" },
            ]}
            onChange={(v) => setMax(Number(v))}
          />
          <Button type="button" variant="secondary" size="sm" onClick={() => setKeywords([])}>
            Clear keywords
          </Button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {full
              ? `The cap is reached (${keywords.length}/${max}) — typing another keyword and pressing Enter does nothing, and the draft stays put.`
              : `${max - keywords.length} slot${max - keywords.length === 1 ? "" : "s"} left — add one to watch the counter hint follow the value.`}
          </p>
          <CodeBlock code={buildKeywordsCode(size, max, keywords)} />
        </div>
      }
    />
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Add & remove — the interaction, with the callbacks it fires ---- */

function buildAddRemoveCode(sep: SepPreset, allowDuplicates: boolean, tags: string[]): string {
  const p = ['label="Skills"', "value={tags}", "onValueChange={setTags}"];
  const sepSrc = SEPARATORS_SRC[sep];
  if (sepSrc) p.push(`separators={${sepSrc}}`);
  p.push("onTagAdded={(t) => setLog((l) => [`added “${t}”`, ...l])}", "onTagRemoved={(t) => setLog((l) => [`removed “${t}”`, ...l])}");
  if (allowDuplicates) p.push("allowDuplicates");
  p.push("fullWidth");
  return [
    `const [tags, setTags] = React.useState(${JSON.stringify(tags)});`,
    "const [log, setLog] = React.useState<string[]>([]);",
    "",
    `<TagInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`,
  ].join("\n");
}

function AddRemovePlayground() {
  const [sep, setSep] = React.useState<SepPreset>("default");
  const [allowDuplicates, setAllowDuplicates] = React.useState(false);
  const [tags, setTags] = React.useState<string[]>(["react", "typescript"]);
  const [log, setLog] = React.useState<string[]>([]);

  return (
    <StoryPlayground
      title="Adding & removing"
      description="The whole interaction model in one field. Type + a separator key to commit; click a pill’s ✕ to remove it. From an empty draft, Backspace or ← focuses the LAST pill (it never deletes blind) — then Backspace/Delete removes it, ←/→ walk the pills, and → past the last one returns to the caret. Every commit and removal fires a callback."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <TagInput
            label="Skills"
            value={tags}
            onValueChange={setTags}
            separators={SEPARATORS[sep]}
            allowDuplicates={allowDuplicates}
            onTagAdded={(t) => setLog((l) => [`added “${t}”`, ...l].slice(0, 4))}
            onTagRemoved={(t) => setLog((l) => [`removed “${t}”`, ...l].slice(0, 4))}
            fullWidth
          />
          <ul className="flex flex-col gap-1 font-mono text-xs text-fg-muted">
            {log.length === 0 ? <li>— no events yet, add or remove a tag —</li> : log.map((line, i) => <li key={`${line}-${i}`}>{line}</li>)}
          </ul>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Separators" value={sep} options={SEPARATOR_OPTIONS} onChange={setSep} />
          <ControlToggle label="Allow duplicates" checked={allowDuplicates} onChange={setAllowDuplicates} />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setTags(["react", "typescript"]);
              setLog([]);
            }}
          >
            Reset
          </Button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {/* The names ARE readable — no `" " → "space"` translation table needed. */}
            Committing keys right now: <span className="font-mono text-fg">{SEPARATORS[sep].join(" · ")}</span>.{" "}
            {allowDuplicates
              ? "Duplicates are allowed — re-adding “react” appends a second pill."
              : "Duplicates are rejected — re-adding “react” is silently ignored (the draft stays)."}
          </p>
          <CodeBlock code={buildAddRemoveCode(sep, allowDuplicates, tags)} />
        </div>
      }
    />
  );
}

/* ---- Paste to split ---- */

const PASTE_SAMPLE_OPTIONS = [
  { value: "comma", label: "Comma-separated list" },
  { value: "newline", label: "One address per line" },
  { value: "semicolon", label: "Semicolon-separated list" },
  { value: "tab", label: "Tab-separated (a spreadsheet row)" },
] as const;

type PasteSample = (typeof PASTE_SAMPLE_OPTIONS)[number]["value"];

const PASTE_SAMPLES: Record<PasteSample, string> = {
  comma: "olivia@acme.com, phoenix@acme.com, lana@acme.com",
  newline: "olivia@acme.com\nphoenix@acme.com\nlana@acme.com",
  semicolon: "olivia@acme.com; phoenix@acme.com; lana@acme.com",
  tab: "olivia@acme.com\tphoenix@acme.com\tlana@acme.com",
};

/** Which separator NAME each sample needs. One name owns exactly one paste character, so this is
 *  exact — no guessing from string length, and `newline` belongs to `enter` like any other. */
const SAMPLE_NEEDS: Record<PasteSample, TagInputSeparator> = { comma: "comma", newline: "enter", semicolon: "semicolon", tab: "tab" };

function splitsSample(sep: SepPreset, sample: PasteSample): boolean {
  return SEPARATORS[sep].includes(SAMPLE_NEEDS[sample]);
}

function buildPasteCode(sep: SepPreset, sample: PasteSample): string {
  const p = ['label="Recipients"', 'placeholder="Paste a list…"'];
  const sepSrc = SEPARATORS_SRC[sep];
  if (sepSrc) p.push(`separators={${sepSrc}}`);
  p.push(`hint="Paste ${PASTE_SAMPLES[sample].replaceAll("\n", " ⏎ ").replaceAll("\t", " ⇥ ")}"`, "fullWidth");
  return `{/* a paste splits on the character each separator owns — enter is the newline */}\n<TagInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function PastePlayground() {
  const [sep, setSep] = React.useState<SepPreset>("default");
  const [sample, setSample] = React.useState<PasteSample>("comma");
  const splits = splitsSample(sep, sample);

  return (
    <StoryPlayground
      title="Paste to split"
      description="Pasting a list is the fast path a recipients field lives on. Every separator owns one paste character as well as one commit key — `enter` owns the newline, `tab` the tab — so the set you configure IS the split rule. Each part is trimmed, and every part still has to pass max / duplicate / accept before it becomes a pill. Copy a sample and paste it into the field."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <TagInput
            key={`${sep}-${sample}`}
            label="Recipients"
            placeholder="Paste a list…"
            separators={SEPARATORS[sep]}
            hint={`Paste ${PASTE_SAMPLES[sample].replaceAll("\n", " ⏎ ").replaceAll("\t", " ⇥ ")}`}
            fullWidth
          />
          <CopySampleButton sample={PASTE_SAMPLES[sample]} />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Clipboard sample" value={sample} options={PASTE_SAMPLE_OPTIONS} onChange={setSample} />
          <ControlSelect label="Separators" value={sep} options={SEPARATOR_OPTIONS} onChange={setSep} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            This field splits on <span className="font-mono text-fg">{SPLIT_CHARS[sep]}</span> —{" "}
            {splits
              ? "so the sample lands as three separate pills."
              : "which this sample does not contain — so the paste is not intercepted at all and the whole string sits in the draft, becoming one tag only once you press a separator key. The set you configure is the contract; nothing is guessed."}
          </p>
          <CodeBlock code={buildPasteCode(sep, sample)} />
        </div>
      }
    />
  );
}

/* ---- Overflow — many tags vs. the maxRows cap ---- */

const COUNT_OPTIONS = [
  { value: "3", label: "3 tags" },
  { value: "8", label: "8 tags" },
  { value: "20", label: "20 tags" },
] as const;

const MAX_ROWS_OPTIONS = [
  { value: "0", label: "No cap (wraps freely)" },
  { value: "1", label: "maxRows = 1" },
  { value: "2", label: "maxRows = 2" },
  { value: "3", label: "maxRows = 3" },
] as const;

/** `["a", "b", …]` on one line, or packed onto wrapped lines once it would run past the code column. */
function serializeTags(tags: string[], indent: string): string {
  const items = tags.map((t) => `"${t}"`);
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

function buildOverflowCode(layout: Layout, count: number, maxRows: number): string {
  const name = layout === "inner" ? "TagInput" : "TagInputOuter";
  const p = ['label="Labels"', `defaultValue={${serializeTags(TAG_POOL.slice(0, count), "  ")}}`];
  if (maxRows > 0) p.push(`maxRows={${maxRows}}`);
  p.push("fullWidth");
  return `<${name}\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function OverflowPlayground() {
  const [layout, setLayout] = React.useState<Layout>("inner");
  const [count, setCount] = React.useState(20);
  const [maxRows, setMaxRows] = React.useState(2);
  const Component = layout === "inner" ? TagInput : TagInputOuter;
  const capped = maxRows > 0;

  return (
    <StoryPlayground
      title="Overflow — many tags"
      description="A tag field has no natural height: uncapped, 20 pills wrap and push the form apart. maxRows is a CAP, so leaving it off means exactly that — no cap, grow to fit. Set it to 1 for a fixed bar whose pills scroll SIDEWAYS, or to N for at most N wrapped rows that then scroll VERTICALLY — the row height is measured from the rendered pill, so the cap holds at any size and font, and either way the excess sits behind a soft edge fade."
      preview={
        <div className="w-full max-w-sm" key={`${layout}-${count}-${maxRows}`}>
          <Component label="Labels" defaultValue={TAG_POOL.slice(0, count)} maxRows={capped ? maxRows : undefined} fullWidth />
        </div>
      }
      controls={
        <>
          <Field label="Layout">
            <SegmentedControl aria-label="Layout" value={layout} options={LAYOUT_OPTIONS} onChange={setLayout} />
          </Field>
          <ControlSelect label="Tags" value={String(count)} options={COUNT_OPTIONS} onChange={(v) => setCount(Number(v))} />
          <ControlSelect label="Row cap" value={String(maxRows)} options={MAX_ROWS_OPTIONS} onChange={(v) => setMaxRows(Number(v))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {!capped
              ? "No cap — the pills wrap and the control grows as tall as it needs to (auto-resize). Fine for a handful of tags, a problem for twenty."
              : maxRows === 1
                ? layout === "inner"
                  ? "One row — the field holds a fixed bar height and the pills scroll SIDEWAYS behind an edge fade, with the caret at the end of the line."
                  : "One row — the pill BLOCK below the field becomes a single sideways-scrolling line; the field keeps its own height."
                : layout === "inner"
                  ? `Capped at ${maxRows} rows — the pills wrap and the FIELD itself scrolls vertically (the box chrome stays put, so the border never gets masked); the caret stays reachable at the end of the list.`
                  : `Capped at ${maxRows} rows — the single-line field keeps its height and the PILL BLOCK below it scrolls vertically instead.`}
          </p>
          <CodeBlock code={buildOverflowCode(layout, count, capped ? maxRows : 0)} />
        </div>
      }
    />
  );
}

/* ---- Empty / fallback ---- */

function buildEmptyCode(layout: Layout, hasTags: boolean, placeholder: string, showHint: boolean): string {
  const name = layout === "inner" ? "TagInput" : "TagInputOuter";
  const p = ['label="Recipients"'];
  if (hasTags) p.push('defaultValue={["olivia@acme.com"]}');
  if (placeholder !== "") p.push(`placeholder="${placeholder}"`);
  if (showHint) p.push('hint="Add at least one recipient."');
  p.push("fullWidth");
  return `<${name}\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function EmptyPlayground() {
  const [layout, setLayout] = React.useState<Layout>("inner");
  const [hasTags, setHasTags] = React.useState(false);
  const [showHint, setShowHint] = React.useState(true);
  const [placeholder, setPlaceholder] = React.useState("Add recipient…");
  const Component = layout === "inner" ? TagInput : TagInputOuter;

  return (
    <StoryPlayground
      title="Empty state"
      description="With no tags the control is just a text field: the placeholder carries the whole instruction, so write it as one. The inner layout drops its placeholder the moment a pill exists (the pills are the content); the outer layout keeps the placeholder and instead hides its hint once the pill block appears."
      preview={
        <div className="w-full max-w-sm" key={`${layout}-${String(hasTags)}-${placeholder}`}>
          <Component
            label="Recipients"
            defaultValue={hasTags ? ["olivia@acme.com"] : undefined}
            placeholder={placeholder === "" ? undefined : placeholder}
            hint={showHint ? "Add at least one recipient." : undefined}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <Field label="Layout">
            <SegmentedControl aria-label="Layout" value={layout} options={LAYOUT_OPTIONS} onChange={setLayout} />
          </Field>
          <ControlToggle label="Has a tag" checked={hasTags} onChange={setHasTags} />
          <ControlToggle label="Hint" checked={showHint} onChange={setShowHint} />
          <ControlTextInput label="Placeholder" value={placeholder} onChange={setPlaceholder} placeholder="Add tag…" />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {!hasTags
              ? "Empty — the placeholder shows in both layouts, and the field is exactly one row tall."
              : layout === "inner"
                ? "One pill — the inner layout suppresses the placeholder (the caret follows the pills) while the hint stays."
                : "One pill — the outer layout keeps the placeholder in the empty field, but the pill block replaces the hint line (an error would still show)."}
          </p>
          <CodeBlock code={buildEmptyCode(layout, hasTags, placeholder, showHint)} />
        </div>
      }
    />
  );
}

/* ---- Error in a real form — the Field validity contract ---- */

function buildErrorCode(required: boolean, showHint: boolean, hasError: boolean): string {
  const p = ['label="Share with"', 'name="recipients"', "value={recipients}", "onValueChange={setRecipients}"];
  if (required) p.push("required");
  p.push('placeholder="Add teammate…"', "accept={isEmail}");
  if (showHint) p.push('hint="They get an email with a link to this doc."');
  if (hasError) p.push('error="Add at least one recipient."  // truthy ⇒ invalid; the hint is hidden');
  p.push("fullWidth");
  return [
    String.raw`const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);`,
    "const [recipients, setRecipients] = React.useState<string[]>([]);",
    "const [submitted, setSubmitted] = React.useState(false);",
    "",
    "<form noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}>",
    `  <TagInput\n${p.map((s) => `    ${s}`).join("\n")}\n  />`,
    '  <Button type="submit" fullWidth>Share</Button>',
    "</form>",
  ].join("\n");
}

function ErrorFormPlayground() {
  const [recipients, setRecipients] = React.useState<string[]>([]);
  const [submitted, setSubmitted] = React.useState(true);
  const [required, setRequired] = React.useState(true);
  const [showHint, setShowHint] = React.useState(true);

  const invalid = submitted && recipients.length === 0;
  const error = invalid ? "Add at least one recipient." : undefined;

  return (
    <StoryPlayground
      title="Error in a form"
      description="The rule the whole Field family shares, on a multi-value control: a non-empty error implies invalid — the shell ring turns red, aria-invalid is set, the required * reddens, and the message replaces the hint. Submit with no recipients to engage it, then add one to watch it release."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <TagInput
            label="Share with"
            name="recipients"
            value={recipients}
            onValueChange={setRecipients}
            required={required}
            placeholder="Add teammate…"
            accept={isEmail}
            hint={showHint ? "They get an email with a link to this doc." : undefined}
            error={error}
            fullWidth
          />
          <Button type="submit" fullWidth>
            Share
          </Button>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Required (show *)" checked={required} onChange={setRequired} />
          <ControlToggle label="Hint" checked={showHint} onChange={setShowHint} />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setRecipients([]);
              setSubmitted(true);
            }}
          >
            Reset to invalid
          </Button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {error
              ? "error is non-empty → invalid: red ring on the shell, red asterisk, and the message replaces the hint. Note the pills themselves keep their normal styling — the field is invalid, not each tag."
              : `${recipients.length} recipient${recipients.length === 1 ? "" : "s"} → the requirement is satisfied, so the ring and asterisk return to rest and the hint comes back. (accept still silently rejects anything that isn’t an email.)`}
          </p>
          <CodeBlock code={buildErrorCode(required, showHint, Boolean(error))} />
        </div>
      }
    />
  );
}

/* ============================================================ 5 · REFERENCE (appendix) */

/** The `name` → hidden-inputs contract, proven by reading FormData back out. */
function FormReferenceDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const values = new FormData(e.currentTarget).getAll("skills").map(String);
        setSubmitted(values.length > 0 ? values.join(", ") : "(none)");
      }}
      className="flex w-full max-w-md flex-col gap-4"
    >
      <TagInput id="skills-field" label="Skills" name="skills" defaultValue={["react", "typescript"]} fullWidth />
      <div>
        <Button type="submit" size="sm">
          Submit
        </Button>
      </div>
      <p className="font-mono text-xs text-fg-muted">
        FormData.getAll(&quot;skills&quot;) → <span className="text-fg-success">{submitted ?? "—"}</span>
      </p>
    </form>
  );
}

/* Hand-authored source for the Reference blocks: each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). These strings show the examples themselves, blank-line separated, each named by a
 * short JSX comment (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_LAYOUTS_CODE = `{/* inner — pills wrap INSIDE the field, which grows as they wrap */}
<TagInput label="Skills (inner)" defaultValue={["react", "typescript", "css"]} fullWidth />

{/* outer — single-line field, pills render in a block underneath */}
<TagInputOuter label="Recipients (outer)" defaultValue={["olivia@acme.com", "phoenix@acme.com"]} placeholder="Add email…" fullWidth />`;

const REF_SIZES_CODE = `<TagInput size="sm" label="Inner sm" defaultValue={["one", "two"]} fullWidth />

<TagInput label="Inner md" defaultValue={["one", "two"]} fullWidth />

<TagInput size="lg" label="Inner lg" defaultValue={["one", "two"]} fullWidth />

<TagInputOuter size="sm" label="Outer sm" defaultValue={["one", "two"]} fullWidth />

<TagInputOuter label="Outer md" defaultValue={["one", "two"]} fullWidth />

<TagInputOuter size="lg" label="Outer lg" defaultValue={["one", "two"]} fullWidth />`;

const REF_LIMITS_CODE = String.raw`const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

{/* max — caps the tag count; further commits are ignored */}
<TagInput label="Up to 3" defaultValue={["a", "b", "c"]} max={3} hint="Max reached — new tags are ignored." fullWidth />

{/* max, not yet reached — the cap only bites at the limit */}
<TagInput label="Up to 3 (one used)" defaultValue={["a"]} max={3} hint="Two slots left." fullWidth />

{/* duplicates are rejected by default … */}
<TagInput label="Duplicates rejected" defaultValue={["dup"]} hint="Re-adding “dup” is ignored." fullWidth />

{/* … unless allowDuplicates */}
<TagInput label="Allow duplicates" defaultValue={["dup", "dup"]} allowDuplicates fullWidth />

{/* accept — rejects non-matching input, which stays in the draft */}
<TagInput label="Emails only" accept={isEmail} placeholder="name@acme.com" hint="Invalid entries are rejected and stay in the draft." fullWidth />`;

const REF_SEPARATORS_CODE = `{/* default — enter and comma commit */}
<TagInput label="Default separators" placeholder="Type “alpha,” …" fullWidth />

{/* space also commits — each word becomes a tag */}
<TagInput label="Space also commits" separators={["enter", "comma", "space"]} hint="Try typing two words." fullWidth />

{/* semicolon commits; comma types literally */}
<TagInput label="Semicolon commits" separators={["enter", "semicolon"]} hint="A comma is just a character here." fullWidth />

{/* tab commits — and only swallows the focus move when a tag was actually added */}
<TagInput label="Tab commits" separators={["enter", "comma", "tab"]} hint="Tab on an empty draft still leaves the field." fullWidth />`;

const REF_LABEL_CODE = `{/* hint — helper text under the field */}
<TagInput label="Skills" hint="Type and press Enter or comma." fullWidth />

{/* required — brand asterisk after the label */}
<TagInput label="Skills" required hint="Brand asterisk until invalid." fullWidth />

{/* tooltip (+ tooltipDescription) — help-circle after the label */}
<TagInput
  label="Topics"
  tooltip="Topics group related posts."
  tooltipDescription="Shown on the post header and in search."
  defaultValue={["release"]}
  fullWidth
/>

{/* outer, empty — the hint shows while there are no pills */}
<TagInputOuter label="Outer, empty — hint shows" hint="Add at least one recipient." placeholder="Add email…" fullWidth />

{/* outer, with pills — the pill block replaces the hint line */}
<TagInputOuter label="Outer, with pills — hint hides" hint="Add at least one recipient." defaultValue={["olivia@acme.com"]} fullWidth />`;

const REF_STATES_CODE = `{/* inner — resting */}
<TagInput label="Default" defaultValue={["hello"]} fullWidth />

{/* inner — focus-within widens the ring to 2px brand; Backspace then roves onto the last pill */}
<TagInput label="Focus me" defaultValue={["press", "backspace"]} hint="Click in, then press Backspace." fullWidth />

{/* inner — invalid alone keeps the hint */}
<TagInput label="Invalid (no message)" invalid defaultValue={["oops"]} hint="The hint stays visible with invalid alone." fullWidth />

{/* inner — required + error swaps the hint for the message */}
<TagInput label="Required + error" required error="Add at least one tag." fullWidth />

{/* inner — disabled (fades the field AND the pill remove buttons) */}
<TagInput label="Disabled" defaultValue={["locked", "tags"]} disabled fullWidth />

{/* outer — resting */}
<TagInputOuter label="Outer default" defaultValue={["hello"]} fullWidth />

{/* outer — invalid */}
<TagInputOuter label="Outer invalid" invalid defaultValue={["oops"]} fullWidth />

{/* outer — required + error */}
<TagInputOuter label="Outer required + error" required error="Add at least one recipient." defaultValue={["x@acme.com"]} fullWidth />

{/* outer — disabled */}
<TagInputOuter label="Outer disabled" defaultValue={["locked"]} disabled fullWidth />`;

const REF_MAX_ROWS_CODE = `{/* inner — capped to 2 rows; the field scrolls */}
<TagInput
  label="Inner — max 2 rows"
  defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"]}
  maxRows={2}
  fullWidth
/>

{/* outer — capped to 2 rows; the pill block scrolls */}
<TagInputOuter
  label="Outer — max 2 rows"
  defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"]}
  maxRows={2}
  fullWidth
/>

{/* no cap — the pills just wrap */}
<TagInput label="No cap — wraps freely" defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"]} fullWidth />`;

const REF_FORM_CODE = `{/* name — one hidden <input name="skills"> per tag, so FormData.getAll("skills") returns the list */}
<form
  noValidate
  onSubmit={(e) => {
    e.preventDefault();
    console.log(new FormData(e.currentTarget).getAll("skills"));
  }}
>
  <TagInput id="skills-field" label="Skills" name="skills" defaultValue={["react", "typescript"]} fullWidth />
  <Button type="submit" size="sm">Submit</Button>
</form>`;

const REF_EDGE_CODE = `{/* a long tag keeps its pill on one line and pushes the caret onto the next row */}
<TagInput label="Long tag" defaultValue={["supercalifragilisticexpialidocious-tag-name"]} fullWidth />

{/* an unbroken token WIDER than the field is CLIPPED by the row's scroll region (edge fade),
    so nothing escapes the border — the pill never shrinks or truncates, you scroll to it */}
<TagInput
  label="Longer than the field"
  defaultValue={["pneumonoultramicroscopicsilicovolcanoconiosis-an-absurdly-long-single-word-tag"]}
  fullWidth
/>

{/* no fullWidth — the field hugs its content */}
<TagInput label="Auto width (no fullWidth)" defaultValue={["compact"]} />

{/* a draft that is only whitespace — trimmed away, so an empty tag can never be committed */}
<TagInput label="Whitespace is trimmed" placeholder="Press Enter on spaces — nothing happens" fullWidth />`;

/* ================================================================= page */

/* ---------------------------------------------------------------- slots reference */

const TI_SLOTS_CODE = `{/* leading — a glyph before the pill row */}
<TagInput label="Skills" leading={<Check />} defaultValue={["react", "typescript"]} fullWidth />

{/* trailingAddon — a bordered "Clear all" butted against the edge */}
<TagInput
  label="Recipients"
  trailingAddon={
    <Button variant="secondary" seamless>
      Clear all
    </Button>
  }
  defaultValue={["ada@example.com"]}
  fullWidth
/>`;

function TagInputSlotsStory() {
  return (
    <ExampleBlock
      title="Slots"
      description="The same four slots as every bar control. They sit outside the pill row, so they hold their place however many tags wrap — and the add-on stays flush to the edge as the field grows."
      code={TI_SLOTS_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <TagInput label="Skills" leading={<Check />} defaultValue={["react", "typescript"]} fullWidth />
        <TagInput
          label="Recipients"
          trailingAddon={
            <Button variant="secondary" seamless>
              Clear all
            </Button>
          }
          defaultValue={["ada@example.com"]}
          fullWidth
        />
      </div>
    </ExampleBlock>
  );
}
export function TagInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tag input"
        description="A multi-value field for an OPEN vocabulary with nothing to suggest — the user's typing is the data: type + Enter/comma to add removable pills, paste a list to split it, and walk the pills with the keyboard (Backspace/← from an empty draft focuses the last pill; Delete removes it). Two layouts — pills inside the field (TagInput) or in a block below it (TagInputOuter). If there IS a list to suggest from, that is Combobox instead — multiple for a closed set, creatable when the user may also coin values."
        importLine={'import { TagInput, TagInputOuter } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <FullPlayground
        layout="inner"
        title="Tag input playground"
        description="Configure one field and copy the code — every prop is a control. Type + Enter/comma to add; Backspace on an empty draft focuses the last pill, Backspace again removes it."
      />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="What a tag field is actually for: collecting a list of short, user-authored values — email recipients, keywords, labels — without a modal or a second screen."
      />

      <ExampleBlock
        hero
        title="Compose a message"
        description={
          <>
            The clearest picture of the job: a recipients field. Paste <code className="text-fg">demi@acme.com, drew@acme.com</code> — it splits into two pills
            (comma AND space commit here). Type <code className="text-fg">not-an-email</code> + Enter — rejected by <code className="text-fg">accept</code>, and
            the text stays in the draft so it can be fixed. Keep adding and the field caps at two rows and scrolls. Send prints the FormData list.
          </>
        }
        code={COMPOSE_CODE}
        align="center"
      >
        <ComposeStory />
      </ExampleBlock>

      <KeywordsPlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the add/remove interaction and its callbacks, a pasted list, twenty tags against a row cap, the empty state, and the validity contract inside a live form — each its own playground."
      />

      <AddRemovePlayground />
      <PastePlayground />
      <OverflowPlayground />
      <EmptyPlayground />
      <ErrorFormPlayground />

      {/* ============================== THE FAMILY ====================================== */}
      <Category
        title="The Tag input family"
        description="TagInputOuter — the same composer with the pills in a block below the field — with the same exhaustive playground. Reach for it when the list is long or the field sits in a tight row: the field never changes height."
      />

      <FullPlayground
        layout="outer"
        title="TagInputOuter playground"
        description="Identical API to TagInput; only the pill placement differs. Note two behavioural consequences: the field bar is fixed-height (h-9/h-10/h-11 like Input), and the hint hides once pills exist."
      />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, layout, limit, state and public prop, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Layouts — inner vs outer"
        description="TagInput wraps the pills before the caret and the field grows as they wrap; TagInputOuter keeps a single-line field and renders the pills in a block underneath. Same props, same keyboard model."
        code={REF_LAYOUTS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <TagInput label="Skills (inner)" defaultValue={["react", "typescript", "css"]} fullWidth />
          <TagInputOuter label="Recipients (outer)" defaultValue={["olivia@acme.com", "phoenix@acme.com"]} placeholder="Add email…" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (min-h-9) · md (min-h-10, default) · lg (min-h-11) for both layouts. The outer field bar is fixed-height; the inner shell grows from the same minimums as pills wrap. Pills cap at md — Untitled UI downshifts lg fields to md pills."
        code={REF_SIZES_CODE}
      >
        <div className="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <TagInput key={s} size={s} label={`Inner ${s}`} defaultValue={["one", "two"]} fullWidth />
            ))}
          </div>
          <div className="flex flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <TagInputOuter key={s} size={s} label={`Outer ${s}`} defaultValue={["one", "two"]} fullWidth />
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Limits — max, duplicates, accept"
        description="Three independent gates every candidate tag passes (typed, separator-committed or paste-split): max caps the count, duplicates are rejected unless allowDuplicates, and accept rejects anything that returns false. All three reject SILENTLY and leave the text in the draft — pair them with a hint or error for messaging."
        code={REF_LIMITS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Up to 3" defaultValue={["a", "b", "c"]} max={3} hint="Max reached — new tags are ignored." fullWidth />
          <TagInput label="Up to 3 (one used)" defaultValue={["a"]} max={3} hint="Two slots left." fullWidth />
          <TagInput label="Duplicates rejected" defaultValue={["dup"]} hint="Re-adding “dup” is ignored." fullWidth />
          <TagInput label="Allow duplicates" defaultValue={["dup", "dup"]} allowDuplicates fullWidth />
          <TagInput label="Emails only" accept={isEmail} placeholder="name@acme.com" hint="Invalid entries are rejected and stay in the draft." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Separators"
        description={
          <>
            separators (default <code className="text-fg">{'["enter", "comma"]'}</code>) is a named set — <code className="text-fg">enter</code> ·{" "}
            <code className="text-fg">comma</code> · <code className="text-fg">semicolon</code> · <code className="text-fg">space</code> ·{" "}
            <code className="text-fg">tab</code>. Each name owns one commit key AND one paste-split character (<code className="text-fg">enter</code> is the
            newline, <code className="text-fg">tab</code> the tab).
          </>
        }
        code={REF_SEPARATORS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Default separators" placeholder="Type “alpha,” …" fullWidth />
          <TagInput label="Space also commits" separators={["enter", "comma", "space"]} hint="Try typing two words." fullWidth />
          <TagInput label="Semicolon commits" separators={["enter", "semicolon"]} hint="A comma is just a character here." fullWidth />
          <TagInput label="Tab commits" separators={["enter", "comma", "tab"]} hint="Tab on an empty draft still leaves the field." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, required & tooltip"
        description="Field.Label + Field.Description, auto-associated with the draft input. required adds a brand asterisk that turns red once invalid; tooltip adds a help-circle after the label (tooltipDescription adds a second line). The outer layout shows its hint only while empty — once pills exist the pill block replaces the helper line (an error always shows)."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Skills" hint="Type and press Enter or comma." fullWidth />
          <TagInput label="Skills" required hint="Brand asterisk until invalid." fullWidth />
          <TagInput
            label="Topics"
            tooltip="Topics group related posts."
            tooltipDescription="Shown on the post header and in search."
            defaultValue={["release"]}
            fullWidth
          />
          <TagInputOuter label="Outer, empty — hint shows" hint="Add at least one recipient." placeholder="Add email…" fullWidth />
          <TagInputOuter label="Outer, with pills — hint hides" hint="Add at least one recipient." defaultValue={["olivia@acme.com"]} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Resting · focus-within · invalid · error · disabled, in both layouts. Focus is a live state — click “Focus me” to widen its inset ring to 2px brand, then press Backspace to see the roving pill focus ring. invalid alone keeps the hint; error swaps it for the message and reddens the required asterisk."
        code={REF_STATES_CODE}
      >
        <div className="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <TagInput label="Default" defaultValue={["hello"]} fullWidth />
            <div>
              <TagInput label="Focus me" defaultValue={["press", "backspace"]} hint="Click in, then press Backspace." fullWidth />
            </div>
            <TagInput label="Invalid (no message)" invalid defaultValue={["oops"]} hint="The hint stays visible with invalid alone." fullWidth />
            <TagInput label="Required + error" required error="Add at least one tag." fullWidth />
            <TagInput label="Disabled" defaultValue={["locked", "tags"]} disabled fullWidth />
          </div>
          <div className="flex flex-col gap-4">
            <TagInputOuter label="Outer default" defaultValue={["hello"]} fullWidth />
            <TagInputOuter label="Outer invalid" invalid defaultValue={["oops"]} fullWidth />
            <TagInputOuter label="Outer required + error" required error="Add at least one recipient." defaultValue={["x@acme.com"]} fullWidth />
            <TagInputOuter label="Outer disabled" defaultValue={["locked"]} disabled fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Row cap (maxRows)"
        description="maxRows caps the visible height to exactly N rows (measured at runtime from the rendered pill, so it survives a font or size change) and the excess scrolls behind a subtle fade — the inner layout scrolls the field, the outer scrolls the pill block. Without maxRows the pills just wrap."
        code={REF_MAX_ROWS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <TagInput label="Inner — max 2 rows" defaultValue={TAG_POOL.slice(0, 12)} maxRows={2} fullWidth />
          <TagInputOuter label="Outer — max 2 rows" defaultValue={TAG_POOL.slice(0, 12)} maxRows={2} fullWidth />
          <TagInput label="No cap — wraps freely" defaultValue={TAG_POOL.slice(0, 8)} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        description="name emits one hidden <input> per tag, so a plain FormData read gets the whole list with no adapter; id pins the draft input (handy for an external <label> or a focus() call). For controlled state use value/onValueChange, with onTagAdded/onTagRemoved for per-tag analytics — both shown in the Adding & removing playground above."
        code={REF_FORM_CODE}
      >
        <FormReferenceDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long tag keeps its pill on one line and pushes the caret onto the next row; an unbroken token WIDER than the field is clipped by the row's scroll region (edge fade) instead of escaping the border — the pill never shrinks, wraps, or ellipses, you scroll to it. Uncapped the field grows to fit its rows; maxRows={1} pins it to one sideways-scrolling line. Without fullWidth the field hugs its content, and a draft that is only whitespace is trimmed away, so an empty tag can never be committed."
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col items-start gap-4">
          <TagInput label="Long tag" defaultValue={["supercalifragilisticexpialidocious-tag-name"]} fullWidth />
          <TagInput label="Longer than the field" defaultValue={["pneumonoultramicroscopicsilicovolcanoconiosis-an-absurdly-long-single-word-tag"]} fullWidth />
          <TagInput label="Auto width (no fullWidth)" defaultValue={["compact"]} />
          <TagInput label="Whitespace is trimmed" placeholder="Press Enter on spaces — nothing happens" fullWidth />
        </div>
      </ExampleBlock>
      <TagInputSlotsStory />
    </div>
  );
}
