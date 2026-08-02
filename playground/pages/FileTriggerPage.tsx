import { Camera, Check, CircleAlert, FolderUp, Paperclip, Trash2, UploadCloud } from "lucide-react";
import * as React from "react";

import { Avatar, Button, cn, FileTrigger, Input, type InputSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const ACCEPT_OPTIONS = [
  { value: "any", label: "any file" },
  { value: "images", label: "images — image/*" },
  { value: "docs", label: "documents — .pdf,.doc,.docx" },
] as const;

type AcceptPreset = (typeof ACCEPT_OPTIONS)[number]["value"];

const ACCEPT_VALUE: Record<AcceptPreset, string | undefined> = {
  any: undefined,
  images: "image/*",
  docs: ".pdf,.doc,.docx",
};

/** A picked `File` satisfies this shape, so the same row renderer serves live picks and seeded demo data. */
type Attachment = { name: string; size: number };

function fmtSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** What a picker field displays: nothing · the one filename · a count summary. */
function displayValue(files: readonly Attachment[]): string {
  if (files.length === 0) return "";
  return files.length === 1 ? (files[0]?.name ?? "") : `${files.length} files selected`;
}

/* ================================================================= page scaffolds */

/** Section heading that opens each locked section (Stories · behavioral · reference). */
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

/**
 * THE PICKER FIELD — the composition this page is really about, wrapped once so the previews
 * below stay short. Every snippet spells it out in full, because it is only four moving parts:
 * `FileTrigger`'s `open()` render-fn, a readOnly `<Input>` showing the selection, an `onClick`
 * on the field, and a seamless add-on `<Button>` calling the SAME `open()`.
 */
function PickerField({
  files,
  onFiles,
  size,
  label,
  placeholder = "Choose a file",
  buttonLabel = "Upload",
  hint,
  invalid,
  error,
  accept,
  multiple,
  required,
  tooltip,
  tooltipDescription,
  disabled,
}: {
  files: readonly Attachment[];
  onFiles?: (files: File[]) => void;
  size?: InputSize;
  label?: string;
  placeholder?: string;
  buttonLabel?: string;
  hint?: React.ReactNode;
  invalid?: boolean;
  error?: string;
  accept?: string;
  multiple?: boolean;
  required?: boolean;
  tooltip?: string;
  tooltipDescription?: string;
  disabled?: boolean;
}) {
  return (
    <FileTrigger accept={accept} multiple={multiple} onFilesChange={onFiles}>
      {({ open }) => (
        <Input
          size={size}
          label={label}
          hint={hint}
          invalid={invalid}
          error={error}
          required={required}
          tooltip={tooltip}
          tooltipDescription={tooltipDescription}
          disabled={disabled}
          readOnly
          value={displayValue(files)}
          placeholder={placeholder}
          onClick={disabled ? undefined : open}
          trailingAddon={
            <Button variant="secondary" seamless disabled={disabled} onClick={open}>
              {buttonLabel}
            </Button>
          }
          fullWidth
        />
      )}
    </FileTrigger>
  );
}

/** Attachment rows — the list YOU render from `onFilesChange`. A picker field never lists
 *  files (it shows one filename or an "N files selected" summary). */
function AttachmentRows({ files, onRemove }: { files: readonly Attachment[]; onRemove?: (file: Attachment) => void }) {
  if (files.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {files.map((f) => (
        <li key={f.name} className="flex items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2">
          <Paperclip className="size-4 shrink-0 text-fg-quaternary" />
          <span className="min-w-0 flex-1 truncate text-sm text-fg">{f.name}</span>
          <span className="shrink-0 text-sm text-fg-muted tabular-nums">{fmtSize(f.size)}</span>
          {onRemove ? <Button variant="tertiary" size="sm" iconOnly aria-label={`Remove ${f.name}`} leading={<Trash2 />} onClick={() => onRemove(f)} /> : null}
        </li>
      ))}
    </ul>
  );
}

/** Reset button used inside control panels (matches the InputPage control-panel button). */
function ControlButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
    >
      {label}
    </button>
  );
}

/* ============================================================ 1 · KITCHEN-SINK */

const VARIANT_OPTIONS = [
  { value: "primary", label: "primary" },
  { value: "secondary", label: "secondary" },
  { value: "tertiary", label: "tertiary" },
  { value: "link", label: "link" },
] as const;

const ICON_OPTIONS = [
  { value: "upload", label: "upload cloud" },
  { value: "camera", label: "camera" },
  { value: "folder", label: "folder" },
  { value: "none", label: "no icon" },
] as const;

const CAMERA_OPTIONS = [
  { value: "none", label: "off (file dialog)" },
  { value: "environment", label: "environment (rear)" },
  { value: "user", label: "user (front)" },
] as const;

type Cfg = {
  variant: (typeof VARIANT_OPTIONS)[number]["value"];
  size: InputSize;
  icon: (typeof ICON_OPTIONS)[number]["value"];
  label: string;
  accept: AcceptPreset;
  multiple: boolean;
  acceptDirectory: boolean;
  camera: (typeof CAMERA_OPTIONS)[number]["value"];
  disabled: boolean;
};

const ICON_JSX: Record<Cfg["icon"], string> = {
  upload: "<UploadCloud />",
  camera: "<Camera />",
  folder: "<FolderUp />",
  none: "",
};

function iconNode(icon: Cfg["icon"]): React.ReactNode {
  if (icon === "upload") return <UploadCloud />;
  if (icon === "camera") return <Camera />;
  if (icon === "folder") return <FolderUp />;
  return undefined;
}

function buildTriggerCode(c: Cfg): string {
  const props: string[] = [];
  const accept = ACCEPT_VALUE[c.accept];
  if (accept) props.push(`accept="${accept}"`);
  if (c.multiple) props.push("multiple");
  if (c.acceptDirectory) props.push("acceptDirectory");
  if (c.camera !== "none") props.push(`defaultCamera="${c.camera}"`);
  props.push("onFilesChange={setFiles}");

  const buttonProps = [`variant="${c.variant}"`];
  if (c.size !== "md") buttonProps.push(`size="${c.size}"`);
  if (c.icon !== "none") buttonProps.push(`leading={${ICON_JSX[c.icon]}}`);
  if (c.disabled) buttonProps.push("disabled");
  props.push(`render={<Button ${buttonProps.join(" ")} />}`);

  return `const [files, setFiles] = React.useState<File[]>([]);

{/* no chrome of its own — FileTrigger just makes any element open the OS dialog */}
<FileTrigger
${props.map((s) => `  ${s}`).join("\n")}
>
  ${c.label}
</FileTrigger>`;
}

function TriggerPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "secondary",
    size: "md",
    icon: "upload",
    label: "Upload files",
    accept: "images",
    multiple: true,
    acceptDirectory: false,
    camera: "none",
    disabled: false,
  });
  const [files, setFiles] = React.useState<Attachment[]>([]);

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">File trigger playground</h3>
        <p className="text-sm text-fg-muted">
          Configure the opener and copy the code — every prop is a control. The trigger element itself is yours; FileTrigger only supplies the dialog.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-bg p-6">
          <FileTrigger
            accept={ACCEPT_VALUE[cfg.accept]}
            multiple={cfg.multiple}
            acceptDirectory={cfg.acceptDirectory}
            defaultCamera={cfg.camera === "none" ? undefined : cfg.camera}
            onFilesChange={setFiles}
            render={<Button variant={cfg.variant} size={cfg.size} leading={iconNode(cfg.icon)} disabled={cfg.disabled} />}
          >
            {cfg.label}
          </FileTrigger>
          <div className="w-full max-w-sm">
            <AttachmentRows files={files.slice(0, 3)} />
            {files.length > 3 ? <p className="mt-2 text-sm text-fg-muted">+{files.length - 3} more</p> : null}
          </div>
        </div>

        <ControlPanel>
          <ControlSelect label="Button variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          <Field label="Button size">
            <SegmentedControl aria-label="Button size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Icon" value={cfg.icon} options={ICON_OPTIONS} onChange={(v) => set("icon", v)} />
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlSelect label="Accept" value={cfg.accept} options={ACCEPT_OPTIONS} onChange={(v) => set("accept", v)} />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          <ControlToggle label="Accept directory" checked={cfg.acceptDirectory} onChange={(v) => set("acceptDirectory", v)} />
          <ControlSelect label="Default camera" value={cfg.camera} options={CAMERA_OPTIONS} onChange={(v) => set("camera", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlButton label="Clear picks" onClick={() => setFiles([])} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTriggerCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- The picker field (the hero): Input + a trailing add-on, one open() ---- */

type FieldCfg = {
  size: InputSize;
  buttonLabel: string;
  placeholder: string;
  accept: AcceptPreset;
  multiple: boolean;
  hint: boolean;
  required: boolean;
  error: boolean;
  disabled: boolean;
};

function buildFieldCode(c: FieldCfg): string {
  const inputProps = ['label="Attachment"'];
  if (c.size !== "md") inputProps.push(`size="${c.size}"`);
  if (c.required) inputProps.push("required");
  if (c.hint && !c.error) inputProps.push('hint="PDF, PNG or JPG — max 10 MB."');
  if (c.error) inputProps.push('error="Please choose a file."');

  const triggerProps: string[] = [];
  const accept = ACCEPT_VALUE[c.accept];
  if (accept) triggerProps.push(`accept="${accept}"`);
  if (c.multiple) triggerProps.push("multiple");
  triggerProps.push("onFilesChange={setFiles}");

  const display = c.multiple
    ? 'const display = files.length === 0 ? "" : files.length === 1 ? files[0].name : `${files.length} files selected`;'
    : 'const display = files[0]?.name ?? "";';

  return `const [files, setFiles] = React.useState<File[]>([]);
${display}

{/* the render-fn hands you open() — wire it to EVERY surface that should pick */}
<FileTrigger
${triggerProps.map((s) => `  ${s}`).join("\n")}
>
  {({ open }) => (
    <Input
${inputProps.map((s) => `      ${s}`).join("\n")}
      readOnly
      value={display}
      placeholder="${c.placeholder}"${c.disabled ? "\n      disabled" : "\n      onClick={open}"}
      trailingAddon={
        <Button variant="secondary" seamless${c.disabled ? " disabled" : ""} onClick={open}>
          ${c.buttonLabel}
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`;
}

function FieldPlayground() {
  const [cfg, setCfg] = React.useState<FieldCfg>({
    size: "md",
    buttonLabel: "Upload",
    placeholder: "Choose a file",
    accept: "docs",
    multiple: false,
    hint: true,
    required: false,
    error: false,
    disabled: false,
  });
  const [files, setFiles] = React.useState<Attachment[]>([]);

  function set<K extends keyof FieldCfg>(key: K, value: FieldCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="The picker field"
      description="The composition that carries a file pick inside a form: a readOnly Input showing the selection, a seamless Button in its trailing add-on slot, and ONE open() driving both — click the text, click the button, same dialog. The value is yours, so clearing is a setState, not a remount."
      preview={
        <div className="w-full max-w-sm">
          <PickerField
            files={files}
            onFiles={setFiles}
            size={cfg.size}
            label="Attachment"
            placeholder={cfg.placeholder}
            buttonLabel={cfg.buttonLabel}
            accept={ACCEPT_VALUE[cfg.accept]}
            multiple={cfg.multiple}
            hint={cfg.hint && !cfg.error ? "PDF, PNG or JPG — max 10 MB." : undefined}
            error={cfg.error ? "Please choose a file." : undefined}
            required={cfg.required}
            disabled={cfg.disabled}
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Button label" value={cfg.buttonLabel} onChange={(v) => set("buttonLabel", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlSelect label="Accept" value={cfg.accept} options={ACCEPT_OPTIONS} onChange={(v) => set("accept", v)} />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlButton label="Clear selection" onClick={() => setFiles([])} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {files.length === 0
              ? `Empty — the field shows the placeholder “${cfg.placeholder}” in fg-subtle.`
              : files.length === 1
                ? `One file — the field shows its name (“${files[0]?.name}”).`
                : `${files.length} files — the field summarises; render your own rows if the names matter.`}{" "}
            The add-on Button is <code className="text-fg">seamless</code>, so it drops its own box and inherits the field&apos;s shell: one ring around the
            pair, a hairline divider between them.
          </p>
          <CodeBlock code={buildFieldCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---- Profile & documents (the hero example) ---- */

const PROFILE_CODE = `function ProfileSettings() {
  const [photo, setPhoto] = React.useState<string | undefined>(undefined);
  const [proof, setProof] = React.useState<File[]>([]);
  const photoRef = React.useRef<string | undefined>(undefined);

  // A picked image becomes a local object URL; revoke the previous one so it can't leak.
  function pickPhoto(files: File[]) {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    const file = files[0];
    photoRef.current = file ? URL.createObjectURL(file) : undefined;
    setPhoto(photoRef.current);
  }

  return (
    <form className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Personal info</h4>

      {/* an avatar upload needs no field at all — the Avatar IS the preview and the empty state */}
      <div className="flex items-center gap-4">
        <Avatar size="xl" src={photo} name="Olivia Rhye" />
        <FileTrigger accept="image/*" onFilesChange={pickPhoto} render={<Button variant="secondary" leading={<UploadCloud />} />}>
          {photo ? "Replace photo" : "Upload photo"}
        </FileTrigger>
        {photo ? (
          <Button variant="tertiary" onClick={() => setPhoto(undefined)}>
            Remove
          </Button>
        ) : null}
      </div>

      {/* a document, where the filename has to be visible — the picker field */}
      <FileTrigger accept=".pdf,.png,.jpg" onFilesChange={setProof}>
        {({ open }) => (
          <Input
            label="Proof of address"
            required
            tooltip="A recent utility bill or bank statement"
            tooltipDescription="Issued within the last 3 months and showing your full name."
            hint="PDF or a photo of the document — max 10 MB."
            readOnly
            value={proof[0]?.name ?? ""}
            placeholder="Choose a file"
            onClick={open}
            trailingAddon={
              <Button variant="secondary" seamless onClick={open}>
                Upload
              </Button>
            }
            fullWidth
          />
        )}
      </FileTrigger>

      <Button type="submit" className="self-start">
        Save changes
      </Button>
    </form>
  );
}`;

function ProfileSettingsStory() {
  const [photo, setPhoto] = React.useState<string | undefined>(undefined);
  const [proof, setProof] = React.useState<Attachment[]>([]);
  const photoRef = React.useRef<string | undefined>(undefined);

  React.useEffect(
    () => () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    },
    []
  );

  function pickPhoto(files: File[]) {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    const file = files[0];
    photoRef.current = file ? URL.createObjectURL(file) : undefined;
    setPhoto(photoRef.current);
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Personal info</h4>

      <div className="flex items-center gap-4">
        <Avatar size="xl" src={photo} name="Olivia Rhye" />
        <FileTrigger accept="image/*" onFilesChange={pickPhoto} render={<Button variant="secondary" leading={<UploadCloud />} />}>
          {photo ? "Replace photo" : "Upload photo"}
        </FileTrigger>
        {photo ? (
          <Button variant="tertiary" onClick={() => setPhoto(undefined)}>
            Remove
          </Button>
        ) : null}
      </div>

      <PickerField
        files={proof}
        onFiles={setProof}
        label="Proof of address"
        required
        accept=".pdf,.png,.jpg"
        tooltip="A recent utility bill or bank statement"
        tooltipDescription="Issued within the last 3 months and showing your full name."
        hint="PDF or a photo of the document — max 10 MB."
      />

      <Button type="submit" className="self-start">
        Save changes
      </Button>
    </form>
  );
}

/* ---- Attachments panel (mini-playground) — the trigger picks, YOUR list owns the state ---- */

const SEED_ATTACHMENTS: Attachment[] = [
  { name: "brand-guidelines.pdf", size: 2_411_724 },
  { name: "hero-shot.png", size: 845_000 },
];

type AttachCfg = { shape: "field" | "button"; accept: AcceptPreset; multiple: boolean };

const SHAPE_OPTIONS = [
  { value: "field", label: "picker field" },
  { value: "button", label: "bare button" },
] as const;

function buildAttachmentsCode(c: AttachCfg): string {
  const triggerProps: string[] = [];
  const accept = ACCEPT_VALUE[c.accept];
  if (accept) triggerProps.push(`accept="${accept}"`);
  if (c.multiple) triggerProps.push("multiple");
  triggerProps.push("onFilesChange={(picked) => setFiles((prev) => [...prev, ...picked.filter((f) => prev.every((p) => p.name !== f.name))])}");

  const picker =
    c.shape === "field"
      ? `{/* the picker field — held empty, because the rows below are the real record */}
<FileTrigger
${triggerProps.map((s) => `  ${s}`).join("\n")}
>
  {({ open }) => (
    <Input
      label="Attachments"
      hint="Up to 10 files — 10 MB each."
      readOnly
      value=""
      placeholder="No files attached"
      onClick={open}
      trailingAddon={
        <Button variant="secondary" seamless onClick={open}>
          Attach
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`
      : `{/* no field at all: the list IS the display, so a bare button is enough */}
<FileTrigger
${triggerProps.map((s) => `  ${s}`).join("\n")}
  render={<Button variant="secondary" size="sm" leading={<Paperclip />} />}
>
  Attach files
</FileTrigger>`;

  return `// A real File already satisfies this shape, so one row renderer serves picks and seeded data.
type Attachment = { name: string; size: number };

const [files, setFiles] = React.useState<Attachment[]>([
  { name: "brand-guidelines.pdf", size: 2411724 },
  { name: "hero-shot.png", size: 845000 },
]);

${picker}

{/* your list is the source of truth — which is what makes a per-row Remove possible */}
<ul className="flex flex-col gap-2">
  {files.map((f) => (
    <li key={f.name} className="flex items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2">
      <Paperclip className="size-4 shrink-0 text-fg-quaternary" />
      <span className="min-w-0 flex-1 truncate text-sm text-fg">{f.name}</span>
      <span className="shrink-0 text-sm tabular-nums text-fg-muted">{Math.round(f.size / 1024)} KB</span>
      <Button variant="tertiary" size="sm" iconOnly aria-label={\`Remove \${f.name}\`} leading={<Trash2 />} onClick={() => setFiles((prev) => prev.filter((p) => p !== f))} />
    </li>
  ))}
</ul>`;
}

function AttachmentsPlayground() {
  const [cfg, setCfg] = React.useState<AttachCfg>({ shape: "field", accept: "any", multiple: true });
  const [files, setFiles] = React.useState<Attachment[]>(SEED_ATTACHMENTS);

  function append(picked: File[]) {
    setFiles((prev) => [...prev, ...picked.filter((f) => prev.every((p) => p.name !== f.name))]);
  }

  return (
    <StoryPlayground
      title="Attachments panel"
      description="What a real uploader looks like: the trigger PICKS, and the list you render from onFilesChange is the state. Because your array is the source of truth, a per-row Remove works — and the picker itself can be a full field or just a button, depending on whether a filename needs its own line."
      preview={
        <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs">
          <h4 className="text-md font-semibold text-fg">New message</h4>
          {cfg.shape === "field" ? (
            <PickerField
              files={[]}
              onFiles={append}
              label="Attachments"
              buttonLabel="Attach"
              placeholder="No files attached"
              hint="Up to 10 files — 10 MB each."
              accept={ACCEPT_VALUE[cfg.accept]}
              multiple={cfg.multiple}
            />
          ) : (
            <FileTrigger
              accept={ACCEPT_VALUE[cfg.accept]}
              multiple={cfg.multiple}
              onFilesChange={append}
              render={<Button variant="secondary" size="sm" className="self-start" leading={<Paperclip />} />}
            >
              Attach files
            </FileTrigger>
          )}
          <AttachmentRows files={files} onRemove={(file) => setFiles((prev) => prev.filter((p) => p !== file))} />
        </div>
      }
      controls={
        <>
          <Field label="Picker">
            <SegmentedControl aria-label="Picker" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, shape: v }))} />
          </Field>
          <ControlSelect label="Accept" value={cfg.accept} options={ACCEPT_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, accept: v }))} />
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => setCfg((c) => ({ ...c, multiple: v }))} />
          <ControlButton label="Reset list" onClick={() => setFiles(SEED_ATTACHMENTS)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {files.length === 0
              ? "The list is empty — only the picker shows. Attach something to grow it."
              : `${files.length} attachment${files.length === 1 ? "" : "s"} in your state.`}{" "}
            {cfg.shape === "field"
              ? "The field is held empty on purpose: the rows below are the record, so echoing the last filename inside the control would say the same thing twice."
              : "With no field, nothing duplicates the list — this is the shape to reach for when rows already show the names."}
          </p>
          <CodeBlock code={buildAttachmentsCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---- Dropzone — a composition, not a component ---- */

const DROPZONE_CODE = `// The library ships no Dropzone component. This is the composition: your own surface for the
// drag path + FileTrigger for the click path. The drag events are plain DOM.
function Dropzone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [over, setOver] = React.useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
      className={
        "flex flex-col items-center gap-3 rounded-xl border px-6 py-5 text-center transition-colors " +
        (over ? "border-border-brand bg-bg-brand-soft" : "border-border bg-bg")
      }
    >
      <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-bg shadow-xs">
        <UploadCloud className="size-5 text-fg-secondary" />
      </span>

      {/* the click path — the same OS dialog, wrapped around a link Button */}
      <p className="text-sm text-fg-muted">
        <FileTrigger accept="image/*" multiple onFilesChange={onFiles} render={<Button variant="link" size="sm" />}>
          Click to upload
        </FileTrigger>{" "}
        or drag and drop
      </p>
      <p className="text-xs text-fg-muted">SVG, PNG or JPG (max. 800×400px)</p>
    </div>
  );
}`;

function DropzonePlayground() {
  const [forceOver, setForceOver] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const [multiple, setMultiple] = React.useState(true);
  const [files, setFiles] = React.useState<Attachment[]>([]);
  const over = forceOver || dragOver;

  return (
    <StoryPlayground
      title="Dropzone (composition) & the drag-over state"
      description="There is no Dropzone component. When you need one, compose it: your own surface handles the drag events, FileTrigger handles the click path. Toggle “Force drag-over” to inspect the hover state without dragging, or drag a real file onto the surface."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              setFiles([...e.dataTransfer.files]);
            }}
            className={cn(
              "flex flex-col items-center gap-3 rounded-xl border px-6 py-5 text-center transition-colors",
              over ? "border-border-brand bg-bg-brand-soft" : "border-border bg-bg"
            )}
          >
            <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-bg shadow-xs">
              <UploadCloud className="size-5 text-fg-secondary" />
            </span>
            <p className="text-sm text-fg-muted">
              <FileTrigger accept="image/*" multiple={multiple} onFilesChange={setFiles} render={<Button variant="link" size="sm" />}>
                Click to upload
              </FileTrigger>{" "}
              or drag and drop
            </p>
            <p className="text-xs text-fg-muted">SVG, PNG or JPG (max. 800×400px)</p>
          </div>
          <AttachmentRows files={files.slice(0, 3)} />
        </div>
      }
      controls={
        <>
          <ControlToggle label="Force drag-over" checked={forceOver} onChange={setForceOver} />
          <ControlToggle label="Multiple" checked={multiple} onChange={setMultiple} />
          <ControlButton label="Clear" onClick={() => setFiles([])} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {over
              ? "Drag-over — the surface recolours to the brand soft wash with a brand border. Nothing about this state is built in: it is your own boolean, so it can be as loud or as quiet as your product needs."
              : "Resting — a neutral card. Remember to preventDefault on BOTH dragover and drop, or the browser navigates to the dropped file instead."}
          </p>
          <CodeBlock code={DROPZONE_CODE} />
        </div>
      }
    />
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Empty / filled / cleared ---- */

function buildDisplayCode(placeholder: string, multiple: boolean): string {
  const display = multiple
    ? 'const display = files.length === 0 ? "" : files.length === 1 ? files[0].name : `${files.length} files selected`;'
    : 'const display = files[0]?.name ?? "";';

  return `const [files, setFiles] = React.useState<File[]>([]);
${display}

{/* empty ⇒ the placeholder (fg-subtle) · 1 file ⇒ its name · N files ⇒ a count summary */}
<FileTrigger${multiple ? " multiple" : ""} onFilesChange={setFiles}>
  {({ open }) => (
    <Input
      label="Design file"
      readOnly
      value={display}
      placeholder="${placeholder}"
      onClick={open}
      trailingAddon={
        <Button variant="secondary" seamless onClick={open}>
          Upload
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>

{/* the value is YOURS, so clearing is one setState — no remount, no key trick */}
<Button variant="secondary" onClick={() => setFiles([])}>
  Clear
</Button>`;
}

function DisplayPlayground() {
  const [placeholder, setPlaceholder] = React.useState("Choose a file");
  const [multiple, setMultiple] = React.useState(false);
  const [files, setFiles] = React.useState<Attachment[]>([]);

  return (
    <StoryPlayground
      title="Empty · filled · cleared"
      description="Three display states, all derived from state you own: empty shows the placeholder in fg-subtle, one file shows its name, more than one collapses to a count. This is the part a self-contained file input could never do — because the value lives in your component, Clear is a plain setState."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PickerField files={files} onFiles={setFiles} label="Design file" placeholder={placeholder} multiple={multiple} />
          <p className="text-sm text-fg-muted">
            {files.length === 0 ? "onFilesChange has not fired — nothing selected." : `onFilesChange: ${files.map((f) => f.name).join(", ")}`}
          </p>
        </div>
      }
      controls={
        <>
          <ControlTextInput label="Placeholder" value={placeholder} onChange={setPlaceholder} />
          <ControlToggle label="Multiple" checked={multiple} onChange={setMultiple} />
          <ControlButton label="Clear" onClick={() => setFiles([])} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {files.length === 0
              ? `Empty — the field renders the placeholder “${placeholder}” in fg-subtle.`
              : files.length === 1
                ? `One file — the field shows its name (“${files[0]?.name}”) in full-contrast fg.`
                : `${files.length} files — the field collapses to “${files.length} files selected”; render your own list if you need the names.`}{" "}
            Picking the SAME file twice still fires onFilesChange: FileTrigger clears the hidden input before every open.
          </p>
          <CodeBlock code={buildDisplayCode(placeholder, multiple)} />
        </div>
      }
    />
  );
}

/* ---- Uploading — progress lives in the hint ---- */

const UPLOAD_FILE: Attachment = { name: "brand-assets.zip", size: 48_300_000 };

const SPEED_OPTIONS = [
  { value: "fast", label: "fast" },
  { value: "slow", label: "slow" },
] as const;

type Speed = (typeof SPEED_OPTIONS)[number]["value"];

const SPEED_MS: Record<Speed, number> = { fast: 90, slow: 320 };

function buildUploadCode(showBar: boolean, speed: Speed): string {
  const hint = showBar
    ? `hint={
        phase === "uploading" ? (
          <span className="flex flex-col gap-1.5">
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-bg-muted">
              <span className="block h-full rounded-full bg-bg-brand transition-[width] duration-200" style={{ width: \`\${progress}%\` }} />
            </span>
            <span>Uploading — {progress}%</span>
          </span>
        ) : phase === "done" ? (
          "Uploaded — 46.1 MB."
        ) : (
          "ZIP or folder — max 100 MB."
        )
      }`
    : `hint={phase === "uploading" ? \`Uploading — \${progress}%\` : phase === "done" ? "Uploaded — 46.1 MB." : "ZIP or folder — max 100 MB."}`;

  return `const [files, setFiles] = React.useState<File[]>([]);
const [phase, setPhase] = React.useState<"idle" | "uploading" | "done">("idle");
const [progress, setProgress] = React.useState(0);

// Drive the bar from your real upload progress event; here a ${SPEED_MS[speed]}ms tick stands in for it.
React.useEffect(() => {
  if (phase !== "uploading") return;
  const id = setInterval(() => {
    setProgress((p) => {
      if (p < 100) return p + 4;
      setPhase("done");
      return 100;
    });
  }, ${SPEED_MS[speed]});
  return () => clearInterval(id);
}, [phase]);

{/* the upload is yours — the field just keeps picking, mid-flight included */}
<FileTrigger
  accept=".zip"
  onFilesChange={(picked) => {
    setFiles(picked);
    setProgress(0);
    setPhase("uploading");
  }}
>
  {({ open }) => (
    <Input
      label="Design assets"
      readOnly
      value={files[0]?.name ?? ""}
      placeholder="Choose a file"
      onClick={open}
      ${hint}
      trailingAddon={
        <Button variant="secondary" seamless onClick={open}>
          {phase === "uploading" ? "Replace" : "Upload"}
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`;
}

function UploadingPlayground() {
  const [phase, setPhase] = React.useState<"idle" | "uploading" | "done">("idle");
  const [progress, setProgress] = React.useState(0);
  const [showBar, setShowBar] = React.useState(true);
  const [speed, setSpeed] = React.useState<Speed>("fast");
  const [files, setFiles] = React.useState<Attachment[]>([]);

  // Nothing ticks until a real interaction starts an upload, so the resting render is deterministic.
  React.useEffect(() => {
    if (phase !== "uploading") return;
    const id = globalThis.setInterval(() => {
      setProgress((p) => {
        if (p < 100) return p + 4;
        setPhase("done");
        return 100;
      });
    }, SPEED_MS[speed]);
    return () => globalThis.clearInterval(id);
  }, [phase, speed]);

  function start(picked?: File[]) {
    setFiles(picked && picked.length > 0 ? picked : [UPLOAD_FILE]);
    setProgress(0);
    setPhase("uploading");
  }

  const name = files[0]?.name ?? UPLOAD_FILE.name;
  const hint = showBar ? (
    phase === "uploading" ? (
      <span className="flex flex-col gap-1.5">
        <span className="block h-1.5 w-full overflow-hidden rounded-full bg-bg-muted">
          <span className="block h-full rounded-full bg-bg-brand transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </span>
        <span>Uploading — {progress}%</span>
      </span>
    ) : phase === "done" ? (
      `Uploaded ${name} — ${fmtSize(UPLOAD_FILE.size)}.`
    ) : (
      "ZIP or folder — max 100 MB."
    )
  ) : phase === "uploading" ? (
    `Uploading — ${progress}%`
  ) : phase === "done" ? (
    `Uploaded ${name} — ${fmtSize(UPLOAD_FILE.size)}.`
  ) : (
    "ZIP or folder — max 100 MB."
  );

  return (
    <StoryPlayground
      title="Uploading (progress in the hint)"
      description="Neither FileTrigger nor Input owns an upload — so there is no loading prop to set. Progress is yours to render, and the hint slot takes any node, so the bar lives there. The field deliberately stays live throughout: a user can swap the file mid-upload."
      preview={
        <div className="w-full max-w-sm">
          <PickerField
            files={phase === "idle" ? [] : files}
            onFiles={start}
            label="Design assets"
            accept=".zip"
            hint={hint}
            buttonLabel={phase === "uploading" ? "Replace" : "Upload"}
          />
        </div>
      }
      controls={
        <>
          <Field label="Tick speed">
            <SegmentedControl aria-label="Tick speed" value={speed} options={SPEED_OPTIONS} onChange={setSpeed} />
          </Field>
          <ControlToggle label="Progress bar in hint" checked={showBar} onChange={setShowBar} />
          <ControlButton label={phase === "uploading" ? "Restart upload" : "Simulate upload"} onClick={() => start()} />
          <ControlButton
            label="Reset"
            onClick={() => {
              setPhase("idle");
              setProgress(0);
              setFiles([]);
            }}
          />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {phase === "uploading"
              ? "Uploading — the hint carries the bar and the add-on switches to “Replace”. Both surfaces still open the dialog: nothing is locked mid-flight."
              : phase === "done"
                ? "Done — the hint carries the result. There is no built-in success state; the hint (or your own row) tells the story."
                : "Idle — the resting field. Press “Simulate upload”, or pick a real file, to start."}
          </p>
          <CodeBlock code={buildUploadCode(showBar, speed)} />
        </div>
      }
    />
  );
}

/* ---- Rejected — wrong type, too large, or missing ---- */

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const REJECTION_OPTIONS = [
  { value: "none", label: "accepted" },
  { value: "type", label: "wrong type" },
  { value: "size", label: "too large" },
  { value: "missing", label: "required, empty" },
] as const;

type Rejection = (typeof REJECTION_OPTIONS)[number]["value"];

const REJECTION_ERROR: Record<Rejection, string | undefined> = {
  none: undefined,
  type: "brand-video.mov isn’t a supported type — upload a PDF, PNG or JPG.",
  size: "site-backup.zip is 24.1 MB — the limit is 10 MB.",
  missing: "Please attach your proof of address.",
};

const REJECTION_NOTE: Record<Rejection, string> = {
  none: "Accepted — no error, so the hint shows and the required asterisk sits at its resting brand colour.",
  type: "accept only FILTERS the OS dialog — it is a convenience, not a guarantee (a user can switch the dialog to “All files”). Always re-check the type in onFilesChange, as this scenario does.",
  size: "There is no size limit to configure — the browser can’t enforce one. Read file.size in onFilesChange and set error yourself.",
  missing:
    "A readOnly input is exempt from native constraint validation, so an empty required file field can’t raise the browser bubble: check it on submit, or bind the field through jenosizeui/form, which does it for you.",
};

function buildRejectionCode(r: Rejection): string {
  const message = REJECTION_ERROR[r];
  return `const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ACCEPTED = [".pdf", ".png", ".jpg"];

const [files, setFiles] = React.useState<File[]>([]);
const [error, setError] = React.useState<string | undefined>(${message ? `"${message}"` : "undefined"});

{/* a non-empty error IMPLIES invalid: red ring + aria-invalid + a red asterisk, and the hint yields */}
<FileTrigger
  accept=".pdf,.png,.jpg"
  onFilesChange={(picked) => {
    setFiles(picked);
    const file = picked[0];
    if (!file) return setError("Please attach your proof of address.");
    if (!ACCEPTED.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      return setError(\`\${file.name} isn’t a supported type — upload a PDF, PNG or JPG.\`);
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return setError(\`\${file.name} is \${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 10 MB.\`);
    }
    setError(undefined);
  }}
>
  {({ open }) => (
    <Input
      label="Proof of address"
      required
      hint="PDF, PNG or JPG — max 10 MB."
      error={error}
      readOnly
      value={files[0]?.name ?? ""}
      placeholder="Choose a file"
      onClick={open}
      trailingAddon={
        <Button variant="secondary" seamless onClick={open}>
          Upload
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`;
}

function RejectionPlayground() {
  const [rejection, setRejection] = React.useState<Rejection>("size");
  const [live, setLive] = React.useState<string | undefined>(undefined);
  const [files, setFiles] = React.useState<Attachment[]>([]);

  function validate(picked: File[]) {
    setFiles(picked);
    const file = picked[0];
    if (!file) {
      setRejection("missing");
      setLive(undefined);
      return;
    }
    const okType = [".pdf", ".png", ".jpg"].some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!okType) {
      setRejection("type");
      setLive(`${file.name} isn’t a supported type — upload a PDF, PNG or JPG.`);
    } else if (file.size > MAX_UPLOAD_BYTES) {
      setRejection("size");
      setLive(`${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 10 MB.`);
    } else {
      setRejection("none");
      setLive(undefined);
    }
  }

  const error = live ?? REJECTION_ERROR[rejection];

  return (
    <StoryPlayground
      title="Rejected — wrong type, too large, or missing"
      description="The Field validity contract in a real check. Neither accept nor the browser can enforce a size limit, so rejection is app logic: validate inside onFilesChange and flip error. Pick a scenario, or pick a real file and watch the same rules run against it."
      preview={
        <div className="w-full max-w-sm">
          <PickerField
            files={files}
            onFiles={validate}
            label="Proof of address"
            required
            accept=".pdf,.png,.jpg"
            hint="PDF, PNG or JPG — max 10 MB."
            error={error}
          />
        </div>
      }
      controls={
        <>
          <ControlSelect
            label="Scenario"
            value={rejection}
            options={REJECTION_OPTIONS}
            onChange={(v) => {
              setRejection(v);
              setLive(undefined);
            }}
          />
          <ControlButton
            label="Clear error"
            onClick={() => {
              setRejection("none");
              setLive(undefined);
            }}
          />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{REJECTION_NOTE[rejection]}</p>
          <CodeBlock code={buildRejectionCode(rejection)} />
        </div>
      }
    />
  );
}

/* ---- Overflow & quantity ---- */

const LONG_FILENAME = "quarterly-financial-report-2026-Q2-consolidated-FINAL-v7-revised-approved.xlsx";
const LONG_LABEL = "A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned";
const LONG_HINT =
  "Accepted: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, GIF, SVG, ZIP — each file up to 10 MB, twenty files per submission, and folders are expanded before upload.";
const LONG_ERROR =
  "That file could not be attached: the type is unsupported and it also exceeds the 10 MB limit. Convert it to PDF, compress it under 10 MB, and try again.";

const MANY_ATTACHMENTS: Attachment[] = [
  { name: LONG_FILENAME, size: 4_915_200 },
  { name: "kickoff-deck.key", size: 18_874_368 },
  { name: "logo-mark.svg", size: 12_288 },
  { name: "contract-signed.pdf", size: 1_048_576 },
  { name: "site-photo-01.jpg", size: 3_355_443 },
  { name: "site-photo-02.jpg", size: 3_251_200 },
];

const OVERFLOW_OPTIONS = [
  { value: "filename", label: "Long filename" },
  { value: "many", label: "Many files" },
  { value: "label", label: "Long label" },
  { value: "hint", label: "Long hint" },
  { value: "error", label: "Long error" },
  { value: "narrow", label: "Narrow container" },
] as const;

type OverflowCase = (typeof OVERFLOW_OPTIONS)[number]["value"];

const OVERFLOW_NOTE: Record<OverflowCase, string> = {
  filename:
    "An over-long name truncates with an ellipsis inside the field — the shell never grows and the add-on never moves. (The placeholder stands in for the value here: both render in the same element, so they clip identically.)",
  many: "More than one file collapses to an “N files selected” summary — a field is a picker, not a list. Render your own rows if the names matter; long ones truncate there too.",
  label: "The label wraps freely above the control; the control keeps its height and the hint stays aligned under it.",
  hint: "A long hint wraps under the field. It never truncates — the reader needs the whole constraint.",
  error: "A long error wraps the same way, and hides the hint while it shows (one message at a time is the Field contract).",
  narrow: "In a narrow container the text segment absorbs all the shrink: the add-on keeps its intrinsic width so the action never becomes unreadable.",
};

/** One picker-field snippet, so every overflow case shows the SAME composition it renders. */
function fieldSnippet(inputProps: string[], triggerProps = ""): string {
  return `<FileTrigger${triggerProps}>
  {({ open }) => (
    <Input
${inputProps.map((s) => `      ${s}`).join("\n")}
      readOnly
      value=""
      onClick={open}
      trailingAddon={
        <Button variant="secondary" seamless onClick={open}>
          Upload
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`;
}

function buildOverflowCode(c: OverflowCase): string {
  switch (c) {
    case "filename": {
      return `{/* over-long value/placeholder — truncates with an ellipsis, the add-on holds its place */}
${fieldSnippet(['label="Attachment"', `placeholder="${LONG_FILENAME}"`])}`;
    }
    case "many": {
      return `{/* the field summarises; the list you render carries the names */}
${fieldSnippet(['label="Attachments"', 'placeholder="6 files selected"'], " multiple")}

<ul className="flex flex-col gap-2">
  {[
    { name: "${LONG_FILENAME}", size: 4915200 },
    { name: "kickoff-deck.key", size: 18874368 },
    { name: "logo-mark.svg", size: 12288 },
  ].map((f) => (
    <li key={f.name} className="flex items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2">
      <Paperclip className="size-4 shrink-0 text-fg-quaternary" />
      <span className="min-w-0 flex-1 truncate text-sm text-fg">{f.name}</span>
      <span className="shrink-0 text-sm tabular-nums text-fg-muted">{Math.round(f.size / 1024)} KB</span>
    </li>
  ))}
</ul>`;
    }
    case "label": {
      return `{/* long label — wraps to a second line, control + hint stay aligned */}
${fieldSnippet([`label="${LONG_LABEL}"`, 'hint="The label above wraps; the field below stays put."', 'placeholder="Choose a file"'])}`;
    }
    case "hint": {
      return `{/* long hint — wraps under the field, never truncates */}
${fieldSnippet(['label="Attachment"', `hint="${LONG_HINT}"`, 'placeholder="Choose a file"'])}`;
    }
    case "error": {
      return `{/* long error — wraps, and replaces the hint while it shows */}
${fieldSnippet(['label="Attachment"', "required", 'hint="PDF, PNG or JPG — max 10 MB."', `error="${LONG_ERROR}"`, 'placeholder="Choose a file"'])}`;
    }
    case "narrow": {
      return `{/* narrow container — the text segment shrinks, the add-on button does not */}
<div className="w-[220px]">
${fieldSnippet(['label="Attachment"', `placeholder="${LONG_FILENAME}"`])
  .split("\n")
  .map((l) => `  ${l}`)
  .join("\n")}
</div>`;
    }
  }
}

function OverflowPlayground() {
  const [c, setCase] = React.useState<OverflowCase>("filename");

  return (
    <StoryPlayground
      title="Overflow & quantity"
      description="Long content never breaks the layout: the filename truncates, labels/hints/errors wrap, and many files collapse to a count. Pick a case to see which part gives."
      preview={
        <div className={cn("flex flex-col gap-3", c === "narrow" ? "w-[220px]" : "w-full max-w-sm")}>
          <PickerField
            files={[]}
            label={c === "label" ? LONG_LABEL : "Attachment"}
            multiple={c === "many"}
            required={c === "error"}
            placeholder={c === "filename" || c === "narrow" ? LONG_FILENAME : c === "many" ? `${MANY_ATTACHMENTS.length} files selected` : "Choose a file"}
            hint={
              c === "hint"
                ? LONG_HINT
                : c === "error"
                  ? "PDF, PNG or JPG — max 10 MB."
                  : c === "label"
                    ? "The label above wraps; the field below stays put."
                    : undefined
            }
            error={c === "error" ? LONG_ERROR : undefined}
          />
          {c === "many" ? <AttachmentRows files={MANY_ATTACHMENTS} /> : null}
        </div>
      }
      controls={<ControlSelect label="Case" value={c} options={OVERFLOW_OPTIONS} onChange={(v) => setCase(v)} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{OVERFLOW_NOTE[c]}</p>
          <CodeBlock code={buildOverflowCode(c)} />
        </div>
      }
    />
  );
}

/* ---- Locked — disabled on both shapes ---- */

const LOCKED_OPTIONS = [
  { value: "field", label: "picker field" },
  { value: "button", label: "bare button" },
] as const;

function buildDisabledCode(shape: "field" | "button", disabled: boolean): string {
  if (shape === "button") {
    return `{/* the trigger has no disabled of its own — the ELEMENT you render owns it */}
<FileTrigger accept=".pdf" render={<Button variant="secondary"${disabled ? " disabled" : ""} leading={<UploadCloud />} />}>
  Upload contract
</FileTrigger>`;
  }
  return `{/* a locked field: the Input fades and the add-on goes with it — and DROP the field's
    onClick, or dead-looking text would still open the dialog */}
<FileTrigger accept=".pdf">
  {({ open }) => (
    <Input
      label="Signed contract"
      hint="Uploads reopen once the deal moves to Review."
      readOnly
      value=""
      placeholder="Choose a file"${disabled ? "\n      disabled" : "\n      onClick={open}"}
      trailingAddon={
        <Button variant="secondary" seamless${disabled ? " disabled" : ""} onClick={open}>
          Upload
        </Button>
      }
      fullWidth
    />
  )}
</FileTrigger>`;
}

function DisabledPlayground() {
  const [disabled, setDisabled] = React.useState(true);
  const [shape, setShape] = React.useState<"field" | "button">("field");

  return (
    <StoryPlayground
      title="Locked (disabled)"
      description="FileTrigger has no disabled prop — it renders no visuals, so there is nothing to fade. The lock belongs to whatever you render: the Input (which takes its add-on with it) or the Button. Drop the field's onClick while it is disabled, or dead-looking text would still open the dialog."
      preview={
        <div className="w-full max-w-sm">
          {shape === "field" ? (
            <PickerField files={[]} label="Signed contract" accept=".pdf" hint="Uploads reopen once the deal moves to Review." disabled={disabled} />
          ) : (
            <FileTrigger accept=".pdf" render={<Button variant="secondary" disabled={disabled} leading={<UploadCloud />} />}>
              Upload contract
            </FileTrigger>
          )}
        </div>
      }
      controls={
        <>
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={shape} options={LOCKED_OPTIONS} onChange={setShape} />
          </Field>
          <ControlToggle label="Disabled" checked={disabled} onChange={setDisabled} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {disabled
              ? shape === "field"
                ? "Locked — the shell fades once and takes the seamless add-on with it (a seamless child has no box of its own to double-fade), and neither surface opens the dialog."
                : "Locked — a disabled Button never fires its onClick, so the dialog stays shut. The hidden input is still in the DOM; nothing can reach it."
              : "Live — every surface wired to open() picks a file."}
          </p>
          <CodeBlock code={buildDisabledCode(shape, disabled)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

const REF_TRIGGER_CODE = `const [files, setFiles] = React.useState<File[]>([]);

{/* plain multi-file opener */}
<FileTrigger accept="image/*" multiple onFilesChange={setFiles} render={<Button variant="secondary" leading={<UploadCloud />} />}>
  Upload images
</FileTrigger>

{/* a whole folder (webkitdirectory) — the selection expands to every file inside */}
<FileTrigger acceptDirectory onFilesChange={setFiles} render={<Button variant="secondary" leading={<FolderUp />} />}>
  Upload folder
</FileTrigger>

{/* camera capture on mobile — desktop falls back to the dialog */}
<FileTrigger accept="image/*" defaultCamera="environment" onFilesChange={setFiles} render={<Button variant="secondary" leading={<Camera />} />}>
  Take a photo
</FileTrigger>

{/* any element works — here a link Button, the shape the dropzone uses */}
<FileTrigger accept="image/*" onFilesChange={setFiles} render={<Button variant="link" size="sm" />}>
  Click to upload
</FileTrigger>

{/* icon-only, for a toolbar — the Button owns the aria-label */}
<FileTrigger accept="image/*" onFilesChange={setFiles} render={<Button variant="tertiary" iconOnly aria-label="Attach a file" leading={<Paperclip />} />} />`;

const REF_VARIANTS_CODE = `{/* FileTrigger contributes no styling — the trigger IS the Button you render */}
<FileTrigger render={<Button leading={<UploadCloud />} />}>Primary</FileTrigger>

<FileTrigger render={<Button variant="secondary" leading={<UploadCloud />} />}>Secondary</FileTrigger>

<FileTrigger render={<Button variant="tertiary" leading={<UploadCloud />} />}>Tertiary</FileTrigger>

<FileTrigger render={<Button variant="link" leading={<UploadCloud />} />}>Link</FileTrigger>`;

const REF_SIZES_CODE = `{/* sm — the seamless add-on reads the host Input's size, so the pair can't mismatch */}
<FileTrigger>
  {({ open }) => (
    <Input size="sm" label="Size sm" readOnly value="" placeholder="Choose a file" onClick={open}
      trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />
  )}
</FileTrigger>

{/* md — the default */}
<FileTrigger>
  {({ open }) => (
    <Input label="Size md" readOnly value="" placeholder="Choose a file" onClick={open}
      trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />
  )}
</FileTrigger>

{/* lg */}
<FileTrigger>
  {({ open }) => (
    <Input size="lg" label="Size lg" readOnly value="" placeholder="Choose a file" onClick={open}
      trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />
  )}
</FileTrigger>`;

const REF_STATES_CODE = `{/* every state is the Input's own — FileTrigger only supplies open() */}
<FileTrigger>
  {({ open }) => (
    <>
      {/* default — empty, placeholder in fg-subtle */}
      <Input label="Default" readOnly value="" placeholder="Choose a file" onClick={open}
        trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />

      {/* filled — the picked filename in full-contrast fg */}
      <Input label="Filled" readOnly value="brand-guidelines.pdf" onClick={open}
        trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />

      {/* invalid without a message — red ring, the hint stays */}
      <Input label="Invalid (no message)" required invalid hint="The hint stays visible without an error message."
        readOnly value="" placeholder="Choose a file" onClick={open}
        trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />

      {/* error — the message replaces the hint and the asterisk turns red */}
      <Input label="Required" required error="Please choose a file." readOnly value="" placeholder="Choose a file" onClick={open}
        trailingAddon={<Button variant="secondary" seamless onClick={open}>Upload</Button>} fullWidth />

      {/* disabled — the shell fades once, add-on included, and the onClick is dropped */}
      <Input label="Disabled" disabled readOnly value="" placeholder="Choose a file"
        trailingAddon={<Button variant="secondary" seamless disabled onClick={open}>Upload</Button>} fullWidth />
    </>
  )}
</FileTrigger>`;

const REF_FORM_CODE = `const [files, setFiles] = React.useState<File[]>([]);

{/* name rides the HIDDEN file input, so the pick lands in FormData on a native submit */}
<form
  onSubmit={(e) => {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("attachment");
    // file is the picked File (or "" when empty) — POST the FormData, read file.name, …
  }}
>
  <FileTrigger name="attachment" accept=".pdf" onFilesChange={setFiles} render={<Button variant="secondary" leading={<Paperclip />} />}>
    {files[0]?.name ?? "Attach a file"}
  </FileTrigger>
  <Button type="submit">Submit</Button>
</form>

{/* NOTE: required can't ride it — a hidden input can't anchor the browser's validation
    bubble. Check on submit, or bind the field with <Form.FileInput> from jenosizeui/form. */}`;

function TriggerReference() {
  const [files, setFiles] = React.useState<Attachment[]>([]);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <FileTrigger accept="image/*" multiple onFilesChange={setFiles} render={<Button variant="secondary" leading={<UploadCloud />} />}>
          Upload images
        </FileTrigger>
        <FileTrigger acceptDirectory onFilesChange={setFiles} render={<Button variant="secondary" leading={<FolderUp />} />}>
          Upload folder
        </FileTrigger>
        <FileTrigger accept="image/*" defaultCamera="environment" onFilesChange={setFiles} render={<Button variant="secondary" leading={<Camera />} />}>
          Take a photo
        </FileTrigger>
        <FileTrigger accept="image/*" onFilesChange={setFiles} render={<Button variant="link" size="sm" />}>
          Click to upload
        </FileTrigger>
        <FileTrigger
          accept="image/*"
          onFilesChange={setFiles}
          render={<Button variant="tertiary" iconOnly aria-label="Attach a file" leading={<Paperclip />} />}
        />
      </div>
      <AttachmentRows files={files.slice(0, 3)} />
    </div>
  );
}

function VariantReference() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <FileTrigger render={<Button leading={<UploadCloud />} />}>Primary</FileTrigger>
      <FileTrigger render={<Button variant="secondary" leading={<UploadCloud />} />}>Secondary</FileTrigger>
      <FileTrigger render={<Button variant="tertiary" leading={<UploadCloud />} />}>Tertiary</FileTrigger>
      <FileTrigger render={<Button variant="link" leading={<UploadCloud />} />}>Link</FileTrigger>
    </div>
  );
}

function StatesReference() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <PickerField files={[]} label="Default" />
      <PickerField files={[{ name: "brand-guidelines.pdf", size: 2_411_724 }]} label="Filled" />
      <div>
        <PickerField files={[]} label="Invalid (no message)" required invalid hint="The hint stays visible without an error message." />
      </div>
      <PickerField files={[]} label="Required" required error="Please choose a file." />
      <div>
        <PickerField files={[]} label="Disabled" disabled />
      </div>
    </div>
  );
}

function NativeFormDemo() {
  const [files, setFiles] = React.useState<Attachment[]>([]);
  const [result, setResult] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const file = new FormData(e.currentTarget).get("attachment");
        setResult(file instanceof File && file.name !== "" ? `FormData got “${file.name}”` : "No file in FormData");
      }}
    >
      <FileTrigger
        name="attachment"
        accept=".pdf"
        onFilesChange={setFiles}
        render={<Button variant="secondary" className="self-start" leading={<Paperclip />} />}
      >
        {files[0]?.name ?? "Attach a file"}
      </FileTrigger>
      <div className="flex items-center gap-3">
        <Button type="submit">Submit</Button>
        {result ? (
          <span className="flex items-center gap-1.5 text-sm text-fg-muted">
            {result.startsWith("FormData") ? <Check className="size-4 text-fg-success" /> : <CircleAlert className="size-4 text-fg-error" />}
            {result}
          </span>
        ) : null}
      </div>
    </form>
  );
}

export function FileTriggerPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="File trigger"
        description="The headless opener: wrap ANY element (via the house render prop, never an as string) and it opens the OS file dialog, with accept / multiple / folder / camera staying native. It has no visuals of its own — the field-styled picker below is a composition of Input + a seamless add-on Button, not a component."
        importLine={'import { FileTrigger, Input, Button } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TriggerPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="The shapes a file pick actually ships in — a form field, an avatar upload, an attachments panel, a dropzone — all built from the same open()."
      />

      <FieldPlayground />

      <ExampleBlock
        hero
        title="Profile & documents"
        description="Both shapes in one settings card: an avatar upload needs no field (the Avatar is the preview AND the empty state), while a document upload does — so it gets the picker field, with a required asterisk and a help tooltip. Pick a photo and the avatar updates."
        code={PROFILE_CODE}
        align="center"
      >
        <ProfileSettingsStory />
      </ExampleBlock>

      <AttachmentsPlayground />
      <DropzonePlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: what the field displays as the selection changes, the upload window, rejection, overflow, and the lock — each its own playground."
      />

      <DisplayPlayground />
      <UploadingPlayground />
      <RejectionPlayground />
      <OverflowPlayground />
      <DisabledPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every trigger shape, every picker-field size and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Trigger shapes"
        description="Every opener at once: a multi-file pick, a folder pick (webkitdirectory), a mobile camera capture, a bare link, and an icon-only toolbar button. The picked files land in the list below."
        code={REF_TRIGGER_CODE}
      >
        <TriggerReference />
      </ExampleBlock>

      <ExampleBlock
        title="Button variants"
        description="FileTrigger contributes no styling, so the trigger looks exactly like whatever you render — here the four Button variants, unchanged."
        code={REF_VARIANTS_CODE}
      >
        <VariantReference />
      </ExampleBlock>

      <ExampleBlock
        title="Picker field — sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). The seamless add-on has no size of its own: it reads the host Input's, so the pair can never mismatch."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <div key={s}>
              <PickerField files={[]} size={s} label={`Size ${s}`} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Picker field — states"
        description="Default · filled · invalid without a message (red ring, hint stays) · error (message replaces the hint, asterisk turns red) · disabled (the shell fades once, add-on included). Focus is the Input's own: Tab in for the ring, Tab again onto the add-on."
        code={REF_STATES_CODE}
      >
        <StatesReference />
      </ExampleBlock>

      <ExampleBlock
        title="In a native form"
        description="name rides the hidden file input, so a native submit puts the File in FormData. required cannot — a hidden input can't anchor the browser's bubble — so check on submit, or use jenosizeui/form."
        code={REF_FORM_CODE}
      >
        <NativeFormDemo />
      </ExampleBlock>
    </div>
  );
}
