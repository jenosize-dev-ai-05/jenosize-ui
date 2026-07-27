import * as React from "react";

import { Button, Textarea, type TextareaResize, type TextareaSize } from "../../src";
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

const RESIZE_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "none", label: "none" },
] as const;

const ERROR_MESSAGE = "Bio must be at least 20 characters.";
const TOOLTIP_TITLE = "Shown on your public profile";
const TOOLTIP_DESCRIPTION = "Markdown is rendered on your profile page.";

/** A multi-line seed value so the auto-resize growth (and overflow scroll) is visible. */
const MULTILINE = ["Line one — type more and the box grows to fit.", "Line two keeps the field tall.", "Line three.", "Line four.", "Line five."].join("\n");

const LONG_TEXT =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const LONG_WORD = "Supercalifragilisticexpialidocious-pneumonoultramicroscopicsilicovolcanoconiosis-antidisestablishmentarianism";

/* ------------------------------------------------ authored snippets (shown code)
 * Hand-written so each block's Code tab reads as separated, commented examples
 * (not one auto-serialized wall) and is copy-pasteable — every value is inlined,
 * no page-local const/phantom ref. */

const SIZES_CODE = `{/* sm · md (default) · lg — the fixed visible row count steps 3 · 4 · 5 */}
<Textarea size="sm" label="Small (3 rows)" placeholder="Placeholder" fullWidth />
<Textarea size="md" label="Medium (4 rows)" placeholder="Placeholder" fullWidth />
<Textarea size="lg" label="Large (5 rows)" placeholder="Placeholder" fullWidth />

{/* rows overrides the fixed count — a taller/shorter box at the same density */}
<Textarea size="md" rows={2} label="rows={2} (compact md)" placeholder="Two visible rows" fullWidth />
<Textarea size="md" rows={8} label="rows={8} (tall md)" placeholder="Eight visible rows" fullWidth />`;

const LABEL_CODE = `{/* label + hint — auto-associated with the control */}
<Textarea label="Description" hint="Markdown is supported." placeholder="Tell us what happened…" fullWidth />

{/* required (brand asterisk) + tooltip help-circle with a secondary line */}
<Textarea
  label="Bio"
  required
  tooltip="Shown on your public profile"
  tooltipDescription="Markdown is rendered on your profile page."
  placeholder="A short introduction"
  fullWidth
/>

{/* no label — name the field with aria-label instead */}
<Textarea aria-label="Notes" placeholder="Label-less field (aria-label)" fullWidth />`;

const STATES_CODE = `{/* default — click to focus and see the 2px brand ring. focus is a live
    interaction, so it is not a prop; the preview above pins the focus /
    focus-error rows for the visual harness. */}
<Textarea label="Default" placeholder="Click to focus" fullWidth />

{/* invalid — 2px error ring, no message */}
<Textarea label="Invalid (no message)" defaultValue="short" invalid fullWidth />

{/* error — a non-empty string drives both the message and the error styling
    (the hint is hidden while an error shows) */}
<Textarea
  label="Error (with message)"
  error="Bio must be at least 20 characters."
  hint="This hint is hidden while the error shows."
  defaultValue="short"
  fullWidth
/>

{/* disabled — the whole control fades, resize grip included */}
<Textarea label="Disabled" defaultValue="This control is locked and faded — the grip fades with it." disabled fullWidth />

{/* read-only — selectable and readable, but locked */}
<Textarea label="Read-only" defaultValue="You can select and copy this text, but not edit it." readOnly fullWidth />`;

const RESIZE_CODE = String.raw`{/* vertical (default) — custom drag grip in the bottom-right corner */}
<Textarea
  aria-label="Vertical resize"
  resize="vertical"
  defaultValue="Drag the handle in the bottom-right corner to grow or shrink me."
  fullWidth
/>

{/* none — height locked, no grip */}
<Textarea aria-label="No resize" resize="none" defaultValue="My height is locked — no drag handle is shown." fullWidth />

{/* autoResize (seeded) — grows to fit content, grip removed */}
<Textarea
  aria-label="Auto resize"
  autoResize
  defaultValue={"Line one — type more and the box grows to fit.\nLine two keeps the field tall.\nLine three.\nLine four.\nLine five."}
  fullWidth
/>

{/* autoResize (empty) — starts one row tall, grows as you type */}
<Textarea aria-label="Auto resize from empty" autoResize placeholder="Starts one row tall — type to grow" fullWidth />`;

const SCROLL_CODE = `const LONG =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

{/* default — a value past the fixed row count hard-clips and scrolls (the box never grows) */}
<Textarea aria-label="Without scroll fade" defaultValue={LONG} fullWidth />

{/* scrollFade — the top/bottom edge of overflowing text fades as a scroll hint,
    following the scroll position (the border moves to a wrapper so it stays crisp) */}
<Textarea aria-label="With scroll fade" defaultValue={LONG} scrollFade fullWidth />`;

const WIDTH_CODE = `{/* default — hugs its container (native textarea sizing) */}
<Textarea label="Default width (hugs content)" placeholder="Native textarea sizing" />

{/* fullWidth — stretches to fill the available width */}
<Textarea label="fullWidth (fills the container)" placeholder="Stretches edge to edge" fullWidth />`;

const COUNT_CODE = `const SOFT_LIMIT = 200;
const HARD_LIMIT = 80;
const [bio, setBio] = React.useState(
  "Design systems engineer. I turn ambiguous product ideas into accessible, token-driven component libraries — and I write about the process."
);
const [note, setNote] = React.useState("Native maxLength stops the keyboard at the cap.");
const over = bio.length > SOFT_LIMIT;

{/* soft budget — a live counter in the hint; flips to the error state past 200 chars */}
<Textarea
  label="Bio (soft budget)"
  value={bio}
  onChange={(e) => setBio(e.target.value)}
  hint={\`\${bio.length} / \${SOFT_LIMIT} characters\`}
  error={over ? \`Bio is over the \${SOFT_LIMIT}-character limit.\` : undefined}
  fullWidth
/>

{/* hard cap — the native maxLength stops typing at the cap */}
<Textarea
  label={\`Note (native maxLength={\${HARD_LIMIT}})\`}
  value={note}
  onChange={(e) => setNote(e.target.value)}
  maxLength={HARD_LIMIT}
  hint={\`\${note.length} / \${HARD_LIMIT} characters — typing stops at the cap\`}
  fullWidth
/>`;

const COMPOSER_CODE = `const LIMIT = 500;
const [reply, setReply] = React.useState(
  [
    "Hi Olivia — thanks for flagging this.",
    "We reproduced the broken CSV export on our side and a fix is rolling out tonight.",
    "I'll follow up here the moment it lands.",
  ].join("\\n")
);
const over = reply.length > LIMIT;

<div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs">
  <div className="flex flex-col gap-0.5">
    <span className="text-sm font-semibold text-fg">Ticket #4821 — CSV export fails</span>
    <span className="text-xs text-fg-muted">Olivia Rhye · olivia@acme.com</span>
  </div>

  {/* controlled + autoResize — grows with the draft; required + tooltip;
      a live budget flips to error past 500 chars, disabling Send */}
  <Textarea
    label="Reply"
    tooltip="Visible to the customer"
    tooltipDescription="Replies are sent by email immediately."
    required
    autoResize
    fullWidth
    value={reply}
    onChange={(e) => setReply(e.target.value)}
    hint={\`\${reply.length} / \${LIMIT} characters\`}
    error={over ? \`Reply is over the \${LIMIT}-character limit.\` : undefined}
  />

  <div className="flex justify-end gap-3">
    <Button variant="secondary">Save draft</Button>
    <Button disabled={over}>Send reply</Button>
  </div>
</div>`;

const EDGE_CODE = `{/* empty placeholder */}
<Textarea label="Empty with placeholder" placeholder="Start typing…" fullWidth />

{/* long unbroken word — wraps inside the box instead of overflowing horizontally */}
<Textarea
  label="Long single word (wraps)"
  defaultValue="Supercalifragilisticexpialidocious-pneumonoultramicroscopicsilicovolcanoconiosis-antidisestablishmentarianism"
  fullWidth
/>`;

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: TextareaSize;
  label: string;
  tooltip: string;
  tooltipDescription: boolean;
  hint: string;
  placeholder: string;
  rows: string;
  invalid: boolean;
  error: boolean;
  resize: TextareaResize;
  autoResize: boolean;
  scrollFade: boolean;
  fullWidth: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

function parseRows(raw: string): number | undefined {
  const n = Math.trunc(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function buildTextareaCode(c: Cfg): string {
  const p: string[] = [];
  const rows = parseRows(c.rows);
  if (c.label) p.push(`label="${c.label}"`);
  // A label-less field still needs an accessible name — mirror the live preview's fallback.
  else p.push(`aria-label="Description"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.tooltip) p.push(`tooltip="${c.tooltip}"`);
  if (c.tooltip && c.tooltipDescription) p.push(`tooltipDescription="${TOOLTIP_DESCRIPTION}"`);
  if (c.placeholder) p.push(`placeholder="${c.placeholder}"`);
  // Hint is hidden while an error is shown, so only emit it when there is no error.
  if (c.hint && !c.error) p.push(`hint="${c.hint}"`);
  if (rows !== undefined) p.push(`rows={${rows}}`);
  if (c.error) p.push(`error="${ERROR_MESSAGE}"`);
  else if (c.invalid) p.push("invalid");
  if (c.autoResize) p.push("autoResize");
  else if (c.resize !== "vertical") p.push(`resize="${c.resize}"`);
  if (c.scrollFade) p.push("scrollFade");
  if (c.fullWidth) p.push("fullWidth");
  if (c.required) p.push("required");
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  if (p.length === 0) return "<Textarea />";
  return `<Textarea\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function TextareaPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Description",
    tooltip: "",
    tooltipDescription: false,
    hint: "Markdown is supported.",
    placeholder: "Tell us what happened…",
    rows: "",
    invalid: false,
    error: false,
    resize: "vertical",
    autoResize: false,
    scrollFade: false,
    fullWidth: true,
    disabled: false,
    readOnly: false,
    required: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Textarea playground</h3>
        <p className="text-sm text-fg-muted">Configure one textarea and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <div className="w-full max-w-md">
            <Textarea
              size={cfg.size}
              label={cfg.label || undefined}
              aria-label={cfg.label ? undefined : "Description"}
              tooltip={cfg.tooltip || undefined}
              tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? TOOLTIP_DESCRIPTION : undefined}
              hint={cfg.hint || undefined}
              placeholder={cfg.placeholder || undefined}
              rows={parseRows(cfg.rows)}
              invalid={cfg.invalid}
              error={cfg.error ? ERROR_MESSAGE : undefined}
              resize={cfg.resize}
              autoResize={cfg.autoResize}
              scrollFade={cfg.scrollFade}
              fullWidth={cfg.fullWidth}
              disabled={cfg.disabled}
              readOnly={cfg.readOnly}
              required={cfg.required}
            />
          </div>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Tooltip" value={cfg.tooltip} onChange={(v) => set("tooltip", v)} placeholder="Help-circle after the label" />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlTextInput
            label="Rows"
            value={cfg.rows}
            onChange={(v) => set("rows", v)}
            placeholder={`size default (${{ sm: 3, md: 4, lg: 5 }[cfg.size]})`}
          />
          <Field label="Resize" hint={cfg.autoResize ? "Ignored while autoResize is on." : undefined}>
            <SegmentedControl aria-label="Resize" value={cfg.resize} options={RESIZE_OPTIONS} onChange={(v) => set("resize", v)} />
          </Field>
          <ControlToggle label="Auto-resize" checked={cfg.autoResize} onChange={(v) => set("autoResize", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTextareaCode(cfg)} />
    </section>
  );
}

/* --------------------------------------------- controlled & character count */

function CharacterCountDemo() {
  const SOFT_LIMIT = 200;
  const HARD_LIMIT = 80;
  const [bio, setBio] = React.useState(
    "Design systems engineer. I turn ambiguous product ideas into accessible, token-driven component libraries — and I write about the process."
  );
  const [note, setNote] = React.useState("Native maxLength stops the keyboard at the cap.");
  const over = bio.length > SOFT_LIMIT;

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Textarea
        label="Bio (soft budget)"
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        hint={`${bio.length} / ${SOFT_LIMIT} characters`}
        error={over ? `Bio is over the ${SOFT_LIMIT}-character limit.` : undefined}
        fullWidth
      />
      <Textarea
        label={`Note (native maxLength={${HARD_LIMIT}})`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={HARD_LIMIT}
        hint={`${note.length} / ${HARD_LIMIT} characters — typing stops at the cap`}
        fullWidth
      />
    </div>
  );
}

/* --------------------------------------------------- killer demo: reply form */

function SupportReplyComposer() {
  const LIMIT = 500;
  const [reply, setReply] = React.useState(
    [
      "Hi Olivia — thanks for flagging this.",
      "We reproduced the broken CSV export on our side and a fix is rolling out tonight.",
      "I'll follow up here the moment it lands.",
    ].join("\n")
  );
  const over = reply.length > LIMIT;

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-fg">Ticket #4821 — CSV export fails</span>
        <span className="text-xs text-fg-muted">Olivia Rhye · olivia@acme.com</span>
      </div>
      <Textarea
        label="Reply"
        tooltip="Visible to the customer"
        tooltipDescription="Replies are sent by email immediately."
        required
        autoResize
        fullWidth
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        hint={`${reply.length} / ${LIMIT} characters`}
        error={over ? `Reply is over the ${LIMIT}-character limit.` : undefined}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary">Save draft</Button>
        <Button disabled={over}>Send reply</Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export function TextareaPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Textarea"
        description="A Field-based multi-line text input: three sizes with fixed row counts (plus a rows override), label + tooltip + hint + error wiring, a required indicator, vertical / locked / auto-grow resize, and disabled/read-only states."
        importLine={'import { Textarea } from "jenosizeui"'}
      />

      <TextareaPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg. Padding, text scale, and the fixed visible row count step together — sm=3 rows, md=4 rows, lg=5 rows. rows overrides the fixed count for a taller/shorter box at the same density."
        code={SIZES_CODE}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="grid w-full gap-4 sm:grid-cols-3">
            <Textarea size="sm" label="Small (3 rows)" placeholder="Placeholder" fullWidth />
            <div data-fidelity="default">
              <Textarea size="md" label="Medium (4 rows)" placeholder="Placeholder" fullWidth />
            </div>
            <Textarea size="lg" label="Large (5 rows)" placeholder="Placeholder" fullWidth />
          </div>
          <div className="grid w-full gap-4 sm:grid-cols-2">
            <Textarea size="md" rows={2} label="rows={2} (compact md)" placeholder="Two visible rows" fullWidth />
            <Textarea size="md" rows={8} label="rows={8} (tall md)" placeholder="Eight visible rows" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="Field.Label + Field.Description, auto-associated with the control. required adds a brand asterisk; tooltip renders a help-circle after the label (tooltipDescription adds a secondary line); omit the label only with an aria-label."
        code={LABEL_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Description" hint="Markdown is supported." placeholder="Tell us what happened…" fullWidth />
          <Textarea label="Bio" required tooltip={TOOLTIP_TITLE} tooltipDescription={TOOLTIP_DESCRIPTION} placeholder="A short introduction" fullWidth />
          <Textarea aria-label="Notes" placeholder="Label-less field (aria-label)" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="States"
        description="Click any live field to see the 2px brand focus ring (red in the error state) — the two captured rows below pin focus for the visual harness. Disabled fades the whole control, resize grip included; read-only stays readable but locked; a string error drives both the message and the error styling."
        code={STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <div data-fidelity="default">
            <Textarea label="Default" placeholder="Click to focus" fullWidth />
          </div>
          <div data-fidelity="focus">
            <Textarea label="Focus (2px brand ring)" placeholder="Tell us what happened…" fullWidth />
          </div>
          <div data-fidelity="focus-error">
            <Textarea label="Focus + invalid (2px error ring)" invalid defaultValue="short" fullWidth />
          </div>
          <div data-fidelity="disabled">
            <Textarea label="Disabled" defaultValue="This control is locked and faded — the grip fades with it." disabled fullWidth />
          </div>
          <div data-fidelity="readonly">
            <Textarea label="Read-only" defaultValue="You can select and copy this text, but not edit it." readOnly fullWidth />
          </div>
          <div data-fidelity="invalid">
            <Textarea label="Invalid (no message)" defaultValue="short" invalid fullWidth />
          </div>
          <div data-fidelity="error">
            <Textarea label="Error (with message)" error={ERROR_MESSAGE} hint="This hint is hidden while the error shows." defaultValue="short" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Resize"
        description="vertical (default) shows a custom drag grip in the bottom-right corner — an SVG glyph drawn into the ::-webkit-resizer that replaces the native OS handle (webkit browsers); none locks the height; autoResize grows to fit content and removes the grip. The empty auto-resize field starts one row tall and grows from scratch as you type."
        code={RESIZE_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col gap-2" data-fidelity="resize-vertical">
            <span className="text-xs font-medium text-fg-muted">resize=&quot;vertical&quot;</span>
            <Textarea
              aria-label="Vertical resize"
              resize="vertical"
              defaultValue="Drag the handle in the bottom-right corner to grow or shrink me."
              fullWidth
            />
          </div>
          <div className="flex flex-col gap-2" data-fidelity="resize-none">
            <span className="text-xs font-medium text-fg-muted">resize=&quot;none&quot;</span>
            <Textarea aria-label="No resize" resize="none" defaultValue="My height is locked — no drag handle is shown." fullWidth />
          </div>
          <div className="flex flex-col gap-2" data-fidelity="autoresize">
            <span className="text-xs font-medium text-fg-muted">autoResize (seeded)</span>
            <Textarea aria-label="Auto resize" autoResize defaultValue={MULTILINE} fullWidth />
          </div>
          <div className="flex flex-col gap-2" data-fidelity="autoresize-empty">
            <span className="text-xs font-medium text-fg-muted">autoResize (empty)</span>
            <Textarea aria-label="Auto resize from empty" autoResize placeholder="Starts one row tall — type to grow" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade & overflow"
        description="A value longer than the fixed row count overflows into a vertical scroll (the box never grows without autoResize) — left is the default hard clip. scrollFade fades the top/bottom edge of overflowing text as a scroll hint (the border moves to a wrapper so it stays crisp); scroll it and the fade follows the position — bottom-only at the top, both edges in the middle, top-only at the end."
        code={SCROLL_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">default (hard clip)</span>
            <Textarea aria-label="Without scroll fade" defaultValue={LONG_TEXT} fullWidth />
          </div>
          <div className="flex flex-col gap-2" data-fidelity="scroll-fade">
            <span className="text-xs font-medium text-fg-muted">scrollFade</span>
            <Textarea aria-label="With scroll fade" defaultValue={LONG_TEXT} scrollFade fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Width"
        description="By default the textarea hugs its container; fullWidth stretches it to fill the available width (here a constrained card)."
        code={WIDTH_CODE}
      >
        <div className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-border bg-bg-subtle p-4">
          <Textarea label="Default width (hugs content)" placeholder="Native textarea sizing" />
          <Textarea label="fullWidth (fills the container)" placeholder="Stretches edge to edge" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & character count"
        description="value + onChange makes the field controlled; a live counter in the hint tracks the length. The soft-budget field flips to the error state past its 200-character limit (delete text to clear it); the second field passes the native maxLength through, so typing stops at the cap."
        code={COUNT_CODE}
      >
        <CharacterCountDemo />
      </ExampleBlock>

      <ExampleBlock
        title="In a form — support reply composer"
        description="Everything in one believable UI: label + tooltip + required, a controlled autoResize field that grows with the draft, a live character budget flipping to an error past 500 (Send disables), and a Button row underneath. Type into the reply and watch the box grow and the counter tick."
        code={COMPOSER_CODE}
      >
        <SupportReplyComposer />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="An empty placeholder and a single unbroken word that wraps inside the box instead of overflowing horizontally. (Overflowing long values live in the Scroll fade & overflow block above.)"
        code={EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Empty with placeholder" placeholder="Start typing…" fullWidth />
          <Textarea label="Long single word (wraps)" defaultValue={LONG_WORD} fullWidth />
        </div>
      </ExampleBlock>
    </div>
  );
}
