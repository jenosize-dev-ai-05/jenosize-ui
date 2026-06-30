import * as React from "react";

import { Textarea, type TextareaResize, type TextareaSize } from "../../src";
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

/** A multi-line seed value so the auto-resize growth (and overflow scroll) is visible. */
const MULTILINE = ["Line one — type more and the box grows to fit.", "Line two keeps the field tall.", "Line three.", "Line four.", "Line five."].join("\n");

const LONG_TEXT =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const LONG_WORD = "Supercalifragilisticexpialidocious-pneumonoultramicroscopicsilicovolcanoconiosis-antidisestablishmentarianism";

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: TextareaSize;
  label: string;
  hint: string;
  placeholder: string;
  error: boolean;
  resize: TextareaResize;
  autoResize: boolean;
  fullWidth: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

function buildTextareaCode(c: Cfg): string {
  const p: string[] = [];
  if (c.label) p.push(`label="${c.label}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.placeholder) p.push(`placeholder="${c.placeholder}"`);
  // Hint is hidden while an error is shown, so only emit it when there is no error.
  if (c.hint && !c.error) p.push(`hint="${c.hint}"`);
  if (c.error) p.push(`error="${ERROR_MESSAGE}"`);
  if (c.autoResize) p.push("autoResize");
  else if (c.resize !== "vertical") p.push(`resize="${c.resize}"`);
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
    hint: "Markdown is supported.",
    placeholder: "Tell us what happened…",
    error: false,
    resize: "vertical",
    autoResize: false,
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
              hint={cfg.hint || undefined}
              placeholder={cfg.placeholder || undefined}
              error={cfg.error ? ERROR_MESSAGE : undefined}
              resize={cfg.resize}
              autoResize={cfg.autoResize}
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
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <Field label="Resize" hint={cfg.autoResize ? "Ignored while autoResize is on." : undefined}>
            <SegmentedControl aria-label="Resize" value={cfg.resize} options={RESIZE_OPTIONS} onChange={(v) => set("resize", v)} />
          </Field>
          <ControlToggle label="Auto-resize" checked={cfg.autoResize} onChange={(v) => set("autoResize", v)} />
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

/* ---------------------------------------------------------------- page */

export function TextareaPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Textarea"
        description="A Field-based multi-line text input: three sizes with fixed row counts, label + hint + error wiring, a required indicator, vertical / locked / auto-grow resize, and disabled/read-only states."
        importLine={'import { Textarea } from "jenosizeui"'}
      />

      <TextareaPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg. Padding, text scale, and the fixed visible row count step together — sm=3 rows, md=4 rows, lg=5 rows."
      >
        <div className="grid w-full gap-4 sm:grid-cols-3">
          <Textarea size="sm" label="Small (3 rows)" placeholder="Placeholder" fullWidth />
          <div data-fidelity="default">
            <Textarea size="md" label="Medium (4 rows)" placeholder="Placeholder" fullWidth />
          </div>
          <Textarea size="lg" label="Large (5 rows)" placeholder="Placeholder" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & required"
        description="Field.Label + Field.Description, auto-associated with the control. required adds a brand asterisk; omit the label only with an aria-label."
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Description" hint="Markdown is supported." placeholder="Tell us what happened…" fullWidth />
          <Textarea label="Bio" required placeholder="A short introduction" fullWidth />
          <Textarea aria-label="Notes" placeholder="Label-less field (aria-label)" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Click any field to see the 2px brand focus ring (red in the error state). Disabled fades the whole control and removes the handle; read-only stays readable but locked; a string error drives both the message and the error styling."
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <div data-fidelity="default">
            <Textarea label="Default" placeholder="Click to focus" fullWidth />
          </div>
          <div data-fidelity="disabled">
            <Textarea label="Disabled" defaultValue="This control is locked and faded." disabled fullWidth />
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
        description="vertical (default) shows a drag handle; none locks the height; autoResize grows to fit content and removes the handle. Type into the auto-resize field — it starts at five lines and keeps growing."
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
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
            <span className="text-xs font-medium text-fg-muted">autoResize</span>
            <Textarea aria-label="Auto resize" autoResize defaultValue={MULTILINE} fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Full width"
        description="By default the textarea hugs its container; fullWidth stretches it to fill the available width (here a constrained card)."
      >
        <div className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-border bg-bg-subtle p-4">
          <Textarea label="Default width (hugs content)" placeholder="Native textarea sizing" />
          <Textarea label="fullWidth (fills the container)" placeholder="Stretches edge to edge" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="An empty placeholder, a very long pre-filled value that overflows into a vertical scroll, and a single unbroken word that wraps inside the box."
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Empty with placeholder" placeholder="Start typing…" fullWidth />
          <Textarea label="Overflowing value (scrolls)" defaultValue={LONG_TEXT} fullWidth />
          <Textarea label="Long single word (wraps)" defaultValue={LONG_WORD} fullWidth />
        </div>
      </ExampleBlock>
    </div>
  );
}
