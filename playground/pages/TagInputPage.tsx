import * as React from "react";

import { Button, TagInput, TagInputOuter, type TagInputSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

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

const MANY_TAGS = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"];

const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

/* ── Playground ─────────────────────────────────────────────────────────────── */

type Cfg = {
  layout: Layout;
  size: TagInputSize;
  placeholder: string;
  hint: boolean;
  tooltip: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
  max: string;
  maxRows: string;
  allowDuplicates: boolean;
};

function num(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function buildCode(c: Cfg, tags: string[]): string {
  const name = c.layout === "inner" ? "TagInput" : "TagInputOuter";
  const p = ['label="Skills"'];
  if (tags.length > 0) p.push(`defaultValue={${JSON.stringify(tags)}}`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.placeholder !== "") p.push(`placeholder="${c.placeholder}"`);
  if (c.hint) p.push('hint="Type and press Enter or comma."');
  if (c.tooltip) p.push('tooltip="Tags help teammates find this."');
  if (num(c.max) !== undefined) p.push(`max={${num(c.max)}}`);
  if (num(c.maxRows) !== undefined) p.push(`maxRows={${num(c.maxRows)}}`);
  if (c.allowDuplicates) p.push("allowDuplicates");
  if (c.required) p.push("required");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Add at least one tag."');
  if (c.disabled) p.push("disabled");
  if (c.fullWidth) p.push("fullWidth");
  return `<${name}\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function TagInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    layout: "inner",
    size: "md",
    placeholder: "",
    hint: false,
    tooltip: false,
    required: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
    max: "",
    maxRows: "",
    allowDuplicates: false,
  });
  const [tags, setTags] = React.useState<string[]>(["design", "research"]);
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const Component = cfg.layout === "inner" ? TagInput : TagInputOuter;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tag input playground</h3>
        <p className="text-sm text-fg-muted">Type + Enter/comma to add. Backspace on an empty draft focuses the last pill; Backspace again removes it.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-start justify-center rounded-lg border border-border bg-bg p-6">
          <Component
            size={cfg.size}
            label="Skills"
            value={tags}
            onValueChange={setTags}
            placeholder={cfg.placeholder === "" ? undefined : cfg.placeholder}
            hint={cfg.hint ? "Type and press Enter or comma." : undefined}
            tooltip={cfg.tooltip ? "Tags help teammates find this." : undefined}
            max={num(cfg.max)}
            maxRows={num(cfg.maxRows)}
            allowDuplicates={cfg.allowDuplicates}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? "Add at least one tag." : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Layout">
            <SegmentedControl aria-label="Layout" value={cfg.layout} options={LAYOUT_OPTIONS} onChange={(v) => set("layout", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="Add tag…" />
          <ControlTextInput label="Max" value={cfg.max} onChange={(v) => set("max", v)} placeholder="none" />
          <ControlTextInput label="Max rows" value={cfg.maxRows} onChange={(v) => set("maxRows", v)} placeholder="none" />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Allow duplicates" checked={cfg.allowDuplicates} onChange={(v) => set("allowDuplicates", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg, tags)} />
    </section>
  );
}

/* ── Killer demo — Invite teammates ─────────────────────────────────────────── */

const INVITE_CODE = String.raw`const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

{/* Inner — the whole API on realistic data */}
<form
  noValidate
  onSubmit={(e) => {
    e.preventDefault();
    console.log(new FormData(e.currentTarget).getAll("invitees"));
  }}
>
  <TagInput
    label="Invite teammates"
    tooltip="Teammates get an email invite"
    placeholder="Add email…"
    separators={["Enter", ",", " "]}
    validate={isEmail}
    max={10}
    maxRows={2}
    name="invitees"
    required
    hint="Paste a comma-separated list — we'll split it"
    defaultValue={["olivia@acme.com", "phoenix@acme.com", "lana@acme.com"]}
    fullWidth
  />
  <Button type="submit">Send invites</Button>
</form>

{/* Outer — same composer, pills render in a block below the field */}
<TagInputOuter
  label="Same composer, outer layout"
  placeholder="Add email…"
  separators={["Enter", ",", " "]}
  validate={isEmail}
  hint="Long recipient lists read better below the field."
  defaultValue={["demi@acme.com", "drew@acme.com", "kari@acme.com", "noah@acme.com", "zahir@acme.com"]}
  fullWidth
/>`;

/** Every differentiator at once: validate + separators (space commits) + paste-split +
 *  max + maxRows + name/FormData + hint + tooltip + required, on realistic data. */
function InviteTeammatesDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  return (
    <div className="flex w-full max-w-xl flex-col gap-10">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const emails = new FormData(e.currentTarget).getAll("invitees").map(String);
          setSubmitted(emails.length > 0 ? emails.join(", ") : "(none)");
        }}
        className="flex flex-col gap-4"
      >
        <TagInput
          label="Invite teammates"
          tooltip="Teammates get an email invite"
          placeholder="Add email…"
          separators={["Enter", ",", " "]}
          validate={isEmail}
          max={10}
          maxRows={2}
          name="invitees"
          required
          hint="Paste a comma-separated list — we'll split it"
          defaultValue={["olivia@acme.com", "phoenix@acme.com", "lana@acme.com"]}
          fullWidth
        />
        <div>
          <Button type="submit">Send invites</Button>
        </div>
        <p className="font-mono text-xs text-fg-muted">
          FormData.getAll(&quot;invitees&quot;) → <span className="text-fg-success">{submitted ?? "—"}</span>
        </p>
      </form>

      <TagInputOuter
        label="Same composer, outer layout"
        placeholder="Add email…"
        separators={["Enter", ",", " "]}
        validate={isEmail}
        hint="Long recipient lists read better below the field."
        defaultValue={["demi@acme.com", "drew@acme.com", "kari@acme.com", "noah@acme.com", "zahir@acme.com"]}
        fullWidth
      />
    </div>
  );
}

/* ── In a form & controlled ─────────────────────────────────────────────────── */

const CONTROLLED_CODE = `const [skills, setSkills] = React.useState(["react", "typescript"]);

<form noValidate onSubmit={(e) => {
  e.preventDefault();
  console.log(new FormData(e.currentTarget).getAll("skills"));
}}>
  <TagInput
    id="skills-field"
    label="Skills"
    name="skills"           // one hidden <input name="skills"> per tag
    value={skills}
    onValueChange={setSkills}
    onTagAdded={(t) => console.log("added", t)}
    onTagRemoved={(t) => console.log("removed", t)}
    fullWidth
  />
  <Button type="button" variant="secondary" onClick={() => setSkills((s) => [...s, "tailwind"])}>Add “tailwind”</Button>
  <Button type="button" variant="secondary" onClick={() => setSkills([])}>Clear all</Button>
  <Button type="submit">Submit</Button>
</form>`;

function ControlledFormDemo() {
  const [skills, setSkills] = React.useState<string[]>(["react", "typescript"]);
  const [lastEvent, setLastEvent] = React.useState<string>("—");
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const values = new FormData(e.currentTarget).getAll("skills").map(String);
        setSubmitted(values.length > 0 ? values.join(", ") : "(none)");
      }}
      className="flex w-full max-w-xl flex-col gap-4"
    >
      <TagInput
        id="skills-field"
        label="Skills"
        name="skills"
        value={skills}
        onValueChange={setSkills}
        onTagAdded={(t) => setLastEvent(`onTagAdded("${t}")`)}
        onTagRemoved={(t) => setLastEvent(`onTagRemoved("${t}")`)}
        fullWidth
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => setSkills((s) => (s.includes("tailwind") ? s : [...s, "tailwind"]))}>
          Add “tailwind”
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => setSkills([])}>
          Clear all
        </Button>
        <Button type="submit" size="sm">
          Submit
        </Button>
      </div>
      <p className="font-mono text-xs text-fg-muted">
        last callback → <span className="text-fg">{lastEvent}</span>
      </p>
      <p className="font-mono text-xs text-fg-muted">
        FormData.getAll(&quot;skills&quot;) → <span className="text-fg-success">{submitted ?? "—"}</span>
      </p>
    </form>
  );
}

/* ── Static-example snippets (authored so each cluster reads as distinct units) ─ */

const LAYOUTS_CODE = `{/* Inner — pills wrap inside the field, which grows as they wrap */}
<TagInput label="Skills (inner)" defaultValue={["react", "typescript", "css"]} fullWidth />

{/* Outer — single-line field, pills render in a block underneath */}
<TagInputOuter label="Recipients (outer)" defaultValue={["olivia@acme.com", "phoenix@acme.com"]} placeholder="Add email…" fullWidth />`;

const SIZES_CODE = `{/* Inner — sm · md (default) · lg */}
<TagInput size="sm" label="Inner sm" defaultValue={["one", "two"]} fullWidth />
<TagInput size="md" label="Inner md" defaultValue={["one", "two"]} fullWidth />
<TagInput size="lg" label="Inner lg" defaultValue={["one", "two"]} fullWidth />

{/* Outer — sm · md (default) · lg */}
<TagInputOuter size="sm" label="Outer sm" defaultValue={["one", "two"]} fullWidth />
<TagInputOuter size="md" label="Outer md" defaultValue={["one", "two"]} fullWidth />
<TagInputOuter size="lg" label="Outer lg" defaultValue={["one", "two"]} fullWidth />`;

const LABEL_HINT_CODE = `{/* hint — helper text under the label */}
<TagInput label="Skills" hint="Type and press Enter or comma." fullWidth />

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

const VALIDATION_CODE = String.raw`const isEmail = (t: string) => /^\S+@\S+\.\S+$/.test(t);

{/* max — caps the tag count */}
<TagInput label="Up to 3" defaultValue={["a", "b", "c"]} max={3} hint="Max reached — new tags are ignored." fullWidth />

{/* allowDuplicates — otherwise duplicates are rejected */}
<TagInput label="Allow duplicates" defaultValue={["dup", "dup"]} allowDuplicates fullWidth />

{/* validate — rejects non-matching input (it stays in the draft) */}
<TagInput label="Emails only" validate={isEmail} placeholder="name@acme.com" hint="Invalid entries are rejected and stay in the draft." fullWidth />`;

const SEPARATORS_CODE = `{/* space also commits the draft */}
<TagInput label="Space also commits" separators={["Enter", ",", " "]} hint='separators={["Enter", ",", " "]} — try typing two words.' fullWidth />

{/* semicolon commits; comma types literally */}
<TagInput label="Semicolon commits" separators={["Enter", ";"]} hint='separators={["Enter", ";"]} — comma types literally here.' fullWidth />`;

const STATES_CODE = `{/* inner — default */}
<TagInput label="Default" defaultValue={["hello"]} fullWidth />

{/* inner — focus ring + roving pill focus on Backspace */}
<TagInput label="Focus me" defaultValue={["press", "backspace"]} hint="Focus ring: brand, 2px. Backspace focuses the last pill." fullWidth />

{/* inner — invalid alone keeps the hint */}
<TagInput label="Invalid (no message)" invalid defaultValue={["oops"]} hint="The hint stays visible with invalid alone." fullWidth />

{/* inner — required (brand asterisk) */}
<TagInput label="Required" required hint="Brand asterisk until invalid." fullWidth />

{/* inner — required + error swaps the hint for the message */}
<TagInput label="Required + error" required error="Add at least one tag." fullWidth />

{/* inner — disabled */}
<TagInput label="Disabled" defaultValue={["locked", "tags"]} disabled fullWidth />

{/* outer — default */}
<TagInputOuter label="Outer default" defaultValue={["hello"]} fullWidth />

{/* outer — invalid (focus-within ring on click) */}
<TagInputOuter label="Outer invalid + focused ring" invalid defaultValue={["oops"]} fullWidth />

{/* outer — required + error */}
<TagInputOuter label="Outer required + error" required error="Add at least one recipient." defaultValue={["x@acme.com"]} fullWidth />

{/* outer — disabled */}
<TagInputOuter label="Outer disabled" defaultValue={["locked"]} disabled fullWidth />`;

const OVERFLOW_CODE = `{/* inner — capped to 2 rows; the overflow scrolls the field */}
<TagInput
  label="Inner — max 2 rows"
  defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"]}
  maxRows={2}
  fullWidth
/>

{/* outer — capped to 2 rows; the overflow scrolls the pill block */}
<TagInputOuter
  label="Outer — max 2 rows"
  defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"]}
  maxRows={2}
  fullWidth
/>

{/* no cap — the pills just wrap */}
<TagInput label="No cap — wraps freely" defaultValue={["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"]} fullWidth />`;

const EDGE_CODE = `{/* long tag — truncates inside the pill */}
<TagInput label="Long tag" defaultValue={["supercalifragilisticexpialidocious-tag-name"]} fullWidth />

{/* empty — the placeholder shows */}
<TagInput label="Empty — placeholder shows" placeholder="Add a tag to hide me…" fullWidth />

{/* filled — the placeholder is gone */}
<TagInput label="Filled — placeholder gone" placeholder="Add a tag to hide me…" defaultValue={["tag"]} fullWidth />

{/* no fullWidth — the field hugs its content */}
<TagInput label="Auto width (no fullWidth)" defaultValue={["compact"]} />`;

/* ── Page ───────────────────────────────────────────────────────────────────── */

export function TagInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tag input"
        description="A controlled multi-value field: type + Enter/comma to add removable pills; Backspace/ArrowLeft on an empty draft focuses the last pill (Delete/Backspace removes it, ArrowRight returns). Two layouts — pills inside the field (TagInput) or in a block below it (TagInputOuter)."
        importLine={'import { TagInput, TagInputOuter } from "jenosizeui"'}
      />

      <TagInputPlayground />

      <ExampleBlock
        title="Invite teammates"
        description={
          <>
            The whole API on realistic data. Try it: paste <code className="text-fg">demi@acme.com, drew@acme.com kari@acme.com</code> — it splits into three
            pills (comma + space separators). Type <code className="text-fg">not-an-email</code> + Enter — rejected by validate. Re-add an existing address —
            duplicate rejected. Keep adding — the field caps at two rows and scrolls. Backspace walks the pills off the end. Submit prints the FormData.
          </>
        }
        code={INVITE_CODE}
      >
        <InviteTeammatesDemo />
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Layouts — inner vs outer"
        description="TagInput wraps the pills before the caret and the field grows as they wrap; TagInputOuter keeps a single-line field and renders the pills in a block underneath."
        code={LAYOUTS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <TagInput label="Skills (inner)" defaultValue={["react", "typescript", "css"]} fullWidth data-fidelity="default" />
          <TagInputOuter label="Recipients (outer)" defaultValue={["olivia@acme.com", "phoenix@acme.com"]} placeholder="Add email…" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg for both layouts. The outer field bar is fixed-height (h-9/h-10/h-11); the inner shell grows from the same minimums. Pills cap at md — UUI downshifts lg fields to md pills."
        code={SIZES_CODE}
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
        title="Label, hint & tooltip"
        description="tooltip adds a help-circle after the label (tooltipDescription adds a second line). Note the outer layout shows its hint only while empty — once pills exist, the pill block replaces the helper line (error always shows)."
        code={LABEL_HINT_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Skills" hint="Type and press Enter or comma." fullWidth />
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
        title="Validation & limits"
        description="max caps the count; duplicates are rejected unless allowDuplicates; validate rejects silently — the rejected input stays in the draft, so pair it with a hint or error for messaging."
        code={VALIDATION_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Up to 3" defaultValue={["a", "b", "c"]} max={3} hint="Max reached — new tags are ignored." fullWidth />
          <TagInput label="Allow duplicates" defaultValue={["dup", "dup"]} allowDuplicates fullWidth />
          <TagInput label="Emails only" validate={isEmail} placeholder="name@acme.com" hint="Invalid entries are rejected and stay in the draft." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Separators & paste"
        description={
          <>
            separators (default <code className="text-fg">{'["Enter", ","]'}</code>) lists the keys that commit the draft; pasted text splits on the
            single-character ones plus newlines. Paste <code className="text-fg">alpha, bravo, charlie</code> into the first field — three pills appear.
          </>
        }
        code={SEPARATORS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Space also commits" separators={["Enter", ",", " "]} hint='separators={["Enter", ",", " "]} — try typing two words.' fullWidth />
          <TagInput label="Semicolon commits" separators={["Enter", ";"]} hint='separators={["Enter", ";"]} — comma types literally here.' fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Click into “Focus me” for the 2px brand focus-within ring — then press Backspace to see the roving pill focus ring. invalid alone keeps the hint; error swaps it for the message and reddens the required asterisk. Both layouts shown."
        code={STATES_CODE}
      >
        <div className="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <TagInput label="Default" defaultValue={["hello"]} fullWidth />
            <TagInput label="Focus me" defaultValue={["press", "backspace"]} hint="Focus ring: brand, 2px. Backspace focuses the last pill." fullWidth />
            <TagInput label="Invalid (no message)" invalid defaultValue={["oops"]} hint="The hint stays visible with invalid alone." fullWidth />
            <TagInput label="Required" required hint="Brand asterisk until invalid." fullWidth />
            <TagInput label="Required + error" required error="Add at least one tag." fullWidth />
            <TagInput label="Disabled" defaultValue={["locked", "tags"]} disabled fullWidth />
          </div>
          <div className="flex flex-col gap-4">
            <TagInputOuter label="Outer default" defaultValue={["hello"]} fullWidth />
            <TagInputOuter label="Outer invalid + focused ring" invalid defaultValue={["oops"]} fullWidth />
            <TagInputOuter label="Outer required + error" required error="Add at least one recipient." defaultValue={["x@acme.com"]} fullWidth />
            <TagInputOuter label="Outer disabled" defaultValue={["locked"]} disabled fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Overflow (maxRows)"
        description="maxRows caps the height to exactly N rows (measured at runtime) and the excess scrolls behind a subtle fade — the inner layout scrolls the field, the outer scrolls the pill block. Without maxRows the pills just wrap."
        code={OVERFLOW_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <TagInput label="Inner — max 2 rows" defaultValue={MANY_TAGS} maxRows={2} fullWidth />
          <TagInputOuter label="Outer — max 2 rows" defaultValue={MANY_TAGS} maxRows={2} fullWidth />
          <TagInput label="No cap — wraps freely" defaultValue={MANY_TAGS.slice(0, 8)} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form & controlled"
        description="name emits one hidden <input> per tag, so a plain FormData read gets the whole list; value/onValueChange make it controlled — the buttons mutate the same state the field edits. onTagAdded/onTagRemoved fire per tag for analytics/toasts. id pins the draft-input id."
        code={CONTROLLED_CODE}
      >
        <ControlledFormDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long tags truncate inside the pill; the placeholder shows only while the field is empty; without fullWidth the field hugs its content."
        code={EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagInput label="Long tag" defaultValue={["supercalifragilisticexpialidocious-tag-name"]} fullWidth />
          <TagInput label="Empty — placeholder shows" placeholder="Add a tag to hide me…" fullWidth />
          <TagInput label="Filled — placeholder gone" placeholder="Add a tag to hide me…" defaultValue={["tag"]} fullWidth />
          <TagInput label="Auto width (no fullWidth)" defaultValue={["compact"]} />
        </div>
      </ExampleBlock>
    </div>
  );
}
