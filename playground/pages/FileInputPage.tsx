import * as React from "react";

import { Button, FileInput, FileUploadTrigger, type FileInputSize } from "../../src";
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

type Cfg = {
  size: FileInputSize;
  label: string;
  placeholder: string;
  buttonLabel: string;
  accept: string;
  multiple: boolean;
  loading: boolean;
  hint: boolean;
  tooltip: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
};

function buildCode(c: Cfg): string {
  const p: string[] = [];
  if (c.label.trim() !== "") p.push(`label="${c.label}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.accept.trim() !== "") p.push(`accept="${c.accept}"`);
  if (c.multiple) p.push("multiple");
  if (c.loading) p.push("loading");
  if (c.placeholder !== "Choose a file") p.push(`placeholder="${c.placeholder}"`);
  if (c.buttonLabel !== "Upload") p.push(`buttonLabel="${c.buttonLabel}"`);
  if (c.tooltip) p.push('tooltip="Max 5 MB"', 'tooltipDescription="Larger files are rejected on upload."');
  if (c.hint) p.push('hint="SVG, PNG, JPG or GIF."');
  if (c.required) p.push("required");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Please choose a file"');
  if (c.disabled) p.push("disabled");
  if (c.fullWidth) p.push("fullWidth");
  return `<FileInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function FileInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Upload file",
    placeholder: "Choose a file",
    buttonLabel: "Upload",
    accept: "image/*",
    multiple: false,
    loading: false,
    hint: false,
    tooltip: false,
    required: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">File input playground</h3>
        <p className="text-sm text-fg-muted">Configure one file input and copy the code. Click the field or the button — both open the OS dialog.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <FileInput
            size={cfg.size}
            label={cfg.label.trim() || undefined}
            placeholder={cfg.placeholder}
            buttonLabel={cfg.buttonLabel}
            accept={cfg.accept.trim() || undefined}
            multiple={cfg.multiple}
            loading={cfg.loading}
            tooltip={cfg.tooltip ? "Max 5 MB" : undefined}
            tooltipDescription={cfg.tooltip ? "Larger files are rejected on upload." : undefined}
            hint={cfg.hint ? "SVG, PNG, JPG or GIF." : undefined}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? "Please choose a file" : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlTextInput label="Button label" value={cfg.buttonLabel} onChange={(v) => set("buttonLabel", v)} />
          <ControlTextInput label="Accept" value={cfg.accept} onChange={(v) => set("accept", v)} placeholder="image/*" />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          <ControlToggle label="Loading" checked={cfg.loading} onChange={(v) => set("loading", v)} />
          <ControlToggle label="Tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

function fmtSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}

function FileList({ files }: { files: File[] }) {
  if (files.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-sm text-fg-muted">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex justify-between gap-4">
          <span className="truncate">{f.name}</span>
          <span className="shrink-0 tabular-nums">{fmtSize(f.size)}</span>
        </li>
      ))}
    </ul>
  );
}

function SelectionReadout() {
  const [files, setFiles] = React.useState<File[]>([]);
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <FileInput
        label="Attachments"
        multiple
        onFilesChange={setFiles}
        hint={files.length === 0 ? "Pick one or many files — the callback lists them below." : undefined}
        fullWidth
      />
      <FileList files={files} />
    </div>
  );
}

function NativeFormDemo() {
  const [result, setResult] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const file = new FormData(e.currentTarget).get("attachment");
        setResult(file instanceof File && file.name !== "" ? `FormData got "${file.name}"` : "No file in FormData");
      }}
    >
      <FileInput label="Attachment" name="attachment" required hint="Submitting empty triggers the native “please select a file” bubble." fullWidth />
      <div className="flex items-center gap-3">
        <Button type="submit">Submit</Button>
        {result ? <span className="text-sm text-fg-muted">{result}</span> : null}
      </div>
    </form>
  );
}

function UploadTriggerDemo() {
  const [picked, setPicked] = React.useState<File[]>([]);
  const [dirCount, setDirCount] = React.useState<number | null>(null);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <FileUploadTrigger accept="image/*" multiple onFilesChange={setPicked} render={<Button variant="secondary" />}>
          Upload images
        </FileUploadTrigger>
        <FileUploadTrigger acceptDirectory onFilesChange={(files) => setDirCount(files.length)} render={<Button variant="secondary" />}>
          Upload folder
        </FileUploadTrigger>
        <FileUploadTrigger accept="image/*" defaultCamera="environment" onFilesChange={setPicked} render={<Button variant="secondary" />}>
          Take a photo
        </FileUploadTrigger>
      </div>
      <FileList files={picked} />
      {dirCount != null ? <p className="text-sm text-fg-muted">Folder contained {dirCount} file(s).</p> : null}
    </div>
  );
}

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function JobApplicationDemo() {
  const [resumeError, setResumeError] = React.useState<string | undefined>(undefined);
  const [portfolio, setPortfolio] = React.useState<File[]>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  return (
    <form
      className="flex w-full max-w-md flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (resumeError) return;
        setSubmitted(false);
        setSubmitting(true);
        globalThis.setTimeout(() => {
          setSubmitting(false);
          setSubmitted(true);
        }, 1500);
      }}
    >
      <FileInput
        label="Résumé"
        name="resume"
        required
        tooltip="PDF preferred"
        tooltipDescription="We parse PDFs automatically."
        accept=".pdf,.doc,.docx"
        loading={submitting}
        error={resumeError}
        hint={submitted ? "Application received — we’ll be in touch." : "PDF, DOC or DOCX — max 5 MB."}
        onFilesChange={(files) => {
          const f = files[0];
          setResumeError(f && f.size > MAX_RESUME_BYTES ? `${f.name} exceeds 5 MB` : undefined);
        }}
        fullWidth
      />

      <div className="flex flex-col gap-2">
        <FileInput
          label="Portfolio images"
          name="portfolio"
          multiple
          accept="image/*"
          loading={submitting}
          hint="Up to 10 PNG/JPG files."
          onFilesChange={setPortfolio}
          fullWidth
        />
        <FileList files={portfolio} />
      </div>

      <Button type="submit" loading={submitting} className="self-start">
        Submit application
      </Button>
    </form>
  );
}

export function FileInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="File input"
        description="A field-styled file picker: a focusable readOnly filename field with a full-size secondary 'Upload' button attached as a trailing addon, over a hidden native file input. Clicking either opens the OS dialog. Not a dropzone; accept, multiple, and form submission stay native."
        importLine={'import { FileInput, FileUploadTrigger } from "jenosizeui"'}
      />

      <FileInputPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). The trigger is a full-size secondary Button attached flush (-1px overlap, square inner corners)."
        code={`<FileInput size="sm" label="Size sm" fullWidth />

<FileInput size="md" label="Size md" fullWidth />

<FileInput size="lg" label="Size lg" fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <div key={s} data-fidelity={s === "md" ? "default" : undefined}>
              <FileInput size={s} label={`Size ${s}`} fullWidth />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Single vs multiple"
        description="Single shows the picked filename; multiple shows an 'N files selected' summary after picking more than one."
        code={`{/* single — shows the one picked filename */}
<FileInput label="Avatar" accept="image/*" hint="One image, SVG/PNG/JPG." fullWidth />

{/* multiple — shows an "N files selected" summary after picking >1 */}
<FileInput label="Attachments" multiple hint="Pick several files." fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <FileInput label="Avatar" accept="image/*" hint="One image, SVG/PNG/JPG." fullWidth />
          <FileInput label="Attachments" multiple hint="Pick several files." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Trigger button & placeholder"
        description="buttonLabel and placeholder are configurable; accept filters the dialog to the listed types."
        code={`{/* defaults — placeholder "Choose a file", button "Upload" (UUI) */}
<FileInput label="Defaults" hint='placeholder "Choose a file" · button "Upload" (UUI).' fullWidth />

{/* custom buttonLabel + placeholder + accept filter */}
<FileInput label="Résumé" accept=".pdf,.doc,.docx" buttonLabel="Browse…" placeholder="No document selected" fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <FileInput label="Defaults" hint='placeholder "Choose a file" · button "Upload" (UUI).' fullWidth />
          <FileInput label="Résumé" accept=".pdf,.doc,.docx" buttonLabel="Browse…" placeholder="No document selected" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="The label row can carry a required * (brand, red when invalid) and a help-circle tooltip with a title + description line; the hint renders below and swaps out for an error."
        code={`{/* required * + help tooltip + accept + hint */}
<FileInput
  label="Contract"
  required
  tooltip="Signed copies only"
  tooltipDescription="Scans and photos of the signed page are accepted."
  accept=".pdf"
  hint="PDF only — max 10 MB."
  fullWidth
/>

{/* required, no error message yet */}
<FileInput label="Cover letter (required, no error)" required fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <FileInput
            label="Contract"
            required
            tooltip="Signed copies only"
            tooltipDescription="Scans and photos of the signed page are accepted."
            accept=".pdf"
            hint="PDF only — max 10 MB."
            fullWidth
          />
          <FileInput label="Cover letter (required, no error)" required fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default · focus-visible (Tab: the field shows the 2px brand ring; Tab again: the trigger shows its own outset outline — never both) · disabled (single opacity-50 fade) · invalid without a message (red ring, hint stays) · error (message replaces the hint, asterisk turns red)."
        code={`{/* default */}
<FileInput label="Default" fullWidth />

{/* focus-visible — Tab into the field, then onto the button */}
<FileInput label="Focus" hint="Tab into the field, then onto the button." fullWidth />

{/* disabled — single opacity-50 fade */}
<FileInput label="Disabled" disabled fullWidth />

{/* invalid, no message — red ring, hint stays */}
<FileInput label="Invalid (no message)" invalid hint="The hint stays visible without an error message." fullWidth />

{/* error — message replaces the hint, asterisk turns red */}
<FileInput label="Required" required error="Please choose a file." fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <FileInput label="Default" fullWidth />
          <div data-fidelity="focus">
            <FileInput label="Focus" hint="Tab into the field, then onto the button." fullWidth />
          </div>
          <div data-fidelity="disabled">
            <FileInput label="Disabled" disabled fullWidth />
          </div>
          <div data-fidelity="invalid">
            <FileInput label="Invalid (no message)" invalid hint="The hint stays visible without an error message." fullWidth />
          </div>
          <FileInput label="Required" required error="Please choose a file." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Loading"
        description="loading shows the 16px track+arc spinner inside the field and sets aria-busy — nothing is disabled or faded; the field and Upload button stay fully interactive (UUI)."
      >
        <div className="flex w-full max-w-md flex-col gap-4" data-fidelity="loading">
          <FileInput label="Uploading…" loading fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Reading the selection"
        description="onFilesChange fires with the picked File[] — here rendered as a live name + size list under the field."
        code={`const [files, setFiles] = React.useState<File[]>([]);

{/* onFilesChange hands you the picked File[] */}
<FileInput
  label="Attachments"
  multiple
  onFilesChange={setFiles}
  hint={files.length === 0 ? "Pick one or many files — the callback lists them below." : undefined}
  fullWidth
/>

{/* render the live selection — name + size per file */}
<ul>
  {files.map((f, i) => (
    <li key={\`\${f.name}-\${i}\`} className="flex justify-between gap-4">
      <span className="truncate">{f.name}</span>
      <span className="tabular-nums">{(f.size / 1024).toFixed(1)} KB</span>
    </li>
  ))}
</ul>`}
      >
        <SelectionReadout />
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        description="name + required ride the real native file input, so FormData and native constraint validation just work."
        code={`{/* name + required ride the real native <input> — FormData + native validation just work */}
<form
  onSubmit={(e) => {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("attachment");
    // file is the picked File (or "" when empty) — POST the FormData, read file.name, …
  }}
>
  <FileInput
    label="Attachment"
    name="attachment"
    required
    hint="Submitting empty triggers the native “please select a file” bubble."
    fullWidth
  />
  <Button type="submit">Submit</Button>
</form>`}
      >
        <NativeFormDemo />
      </ExampleBlock>

      <ExampleBlock
        title="FileUploadTrigger (headless)"
        description="Wrap ANY trigger to open the file dialog — no field chrome. defaultCamera opens the camera on mobile; acceptDirectory picks a whole folder (webkitdirectory)."
        code={`{/* pick multiple images */}
<FileUploadTrigger accept="image/*" multiple onFilesChange={setFiles} render={<Button variant="secondary" />}>
  Upload images
</FileUploadTrigger>

{/* pick a whole folder (webkitdirectory) */}
<FileUploadTrigger acceptDirectory onFilesChange={setFiles} render={<Button variant="secondary" />}>
  Upload folder
</FileUploadTrigger>

{/* open the camera on mobile */}
<FileUploadTrigger accept="image/*" defaultCamera="environment" onFilesChange={setFiles} render={<Button variant="secondary" />}>
  Take a photo
</FileUploadTrigger>`}
      >
        <UploadTriggerDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Job application — résumé & portfolio uploader"
        description="One realistic flow: required résumé with tooltip + accept + a 5 MB size check that flips the hint to an error; a multiple portfolio picker with a live file list; Submit sets loading on both for 1.5 s, then swaps the hint to a success message."
        code={`const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function JobApplication() {
  const [resumeError, setResumeError] = React.useState<string>();
  const [portfolio, setPortfolio] = React.useState<File[]>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (resumeError) return;
        setSubmitting(true);
        setTimeout(() => {
          setSubmitting(false);
          setSubmitted(true);
        }, 1500);
      }}
    >
      {/* required résumé — a 5 MB size check flips the hint to an error */}
      <FileInput
        label="Résumé"
        name="resume"
        required
        tooltip="PDF preferred"
        tooltipDescription="We parse PDFs automatically."
        accept=".pdf,.doc,.docx"
        loading={submitting}
        error={resumeError}
        hint={submitted ? "Application received — we’ll be in touch." : "PDF, DOC or DOCX — max 5 MB."}
        onFilesChange={(files) => {
          const f = files[0];
          setResumeError(f && f.size > MAX_RESUME_BYTES ? \`\${f.name} exceeds 5 MB\` : undefined);
        }}
        fullWidth
      />

      {/* multiple portfolio picker — read \`portfolio\` to render a file list */}
      <FileInput
        label="Portfolio images"
        name="portfolio"
        multiple
        accept="image/*"
        loading={submitting}
        hint="Up to 10 PNG/JPG files."
        onFilesChange={setPortfolio}
        fullWidth
      />

      {/* Submit sets loading on both for 1.5 s */}
      <Button type="submit" loading={submitting}>
        Submit application
      </Button>
    </form>
  );
}`}
      >
        <JobApplicationDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long names truncate with an ellipsis inside the field; a long label wraps and keeps the control aligned; without fullWidth the field hugs its content."
        code={`{/* long filename — truncates with an ellipsis inside a narrow field */}
<div className="max-w-xs">
  <FileInput label="Long filename (truncate)" placeholder="quarterly-financial-report-2026-Q2-consolidated-FINAL-v7-revised.xlsx" fullWidth />
</div>

{/* long label — wraps to a second line, control + hint stay aligned */}
<FileInput
  label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
  hint="The label above wraps; the field below stays put."
  fullWidth
/>

{/* no fullWidth — the field hugs its content */}
<FileInput label="Auto width (no fullWidth)" />

{/* many files — summarizes as "N files selected" */}
<FileInput label="Many files" multiple hint="Pick a dozen files — the field summarizes as 'N files selected'." fullWidth />`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <div className="max-w-xs">
            <FileInput label="Long filename (truncate)" placeholder="quarterly-financial-report-2026-Q2-consolidated-FINAL-v7-revised.xlsx" fullWidth />
          </div>
          <FileInput
            label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
            hint="The label above wraps; the field below stays put."
            fullWidth
          />
          <FileInput label="Auto width (no fullWidth)" />
          <FileInput label="Many files" multiple hint="Pick a dozen files — the field summarizes as 'N files selected'." fullWidth />
        </div>
      </ExampleBlock>
    </div>
  );
}
