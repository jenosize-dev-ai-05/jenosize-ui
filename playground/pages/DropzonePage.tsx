import * as React from "react";

import {
  Badge,
  Button,
  Card,
  Dropzone,
  FileList,
  Input,
  Textarea,
  formatFileSize,
  toUploadFile,
  useUploads,
  type FileListTreatment,
  type FileRejection,
  type UploadFile,
  type UploadTransport,
} from "../../src";
import { ImageIcon } from "../../src/entries/icons";
import { useForm } from "../../src/form";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { DragFileTray, mockEntryReader, type MockBundle, type MockDrop, type MockFile, type MockFolder } from "../ui/DragFileTray";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* NOTHING on this page moves UNTIL THE READER ACTS. Every seeded `progress` is a STATIC number, and
 * a timer only ever exists as the tail of a gesture — a drop, or a press of Play — never on mount.
 * No `Math.random()`, no `new Date()`, ever. The visual gate samples this page in both themes and
 * takes no such gesture, so it still sees the same two renders; a timer left running ON MOUNT is
 * what makes a baseline stop meaning anything, not motion as such.
 *
 * That distinction is the whole design here: a static screenshot cannot show an upload, and an
 * upload that never moves does not read as one. So the seeded rows hold their percentages and the
 * rows the reader creates walk a simulated upload. */

/** The simulated upload: +7% every 120ms, so a row takes ~1.7s to fill. Fixed numbers, never random
 *  — two runs must produce the same frames, and a demo that jitters cannot be compared to itself. */
const TICK_MS = 120;
const TICK_STEP = 7;

/** Advance every `uploading` row one tick, completing it at the top. `status` is what flips at 100 —
 *  the row's word, tint and affordance all follow it, and never `progress === 100` (the reference's
 *  own bug, which `FileList` exists partly to not repeat). */
function tickRows(rows: readonly UploadFile[], shouldTick: (row: UploadFile) => boolean): readonly UploadFile[] {
  return rows.map((row) => {
    if (row.status !== "uploading" || !shouldTick(row)) return row;
    const next = (row.progress ?? 0) + TICK_STEP;
    return next >= 100 ? { ...row, progress: 100, status: "complete" as const } : { ...row, progress: next };
  });
}

/** Run `tick` on an interval while `active`, and stop dead when it goes false. The cleanup is the
 *  point: a story that unmounts mid-upload must not leave a timer writing into a dead tree. */
function useTicker(active: boolean, tick: () => void) {
  const latest = React.useRef(tick);
  latest.current = tick;

  React.useEffect(() => {
    if (!active) return;
    const id = globalThis.setInterval(() => latest.current(), TICK_MS);
    return () => globalThis.clearInterval(id);
  }, [active]);
}

const TREATMENT_OPTIONS: ReadonlyArray<{ label: string; value: FileListTreatment }> = [
  { label: "bar", value: "bar" },
  { label: "fill", value: "fill" },
];

/** Four rows that cover every state a list can be in, at fixed percentages. */
const SAMPLE_ROWS: readonly UploadFile[] = [
  { id: "r1", name: "brand-guidelines.pdf", size: 1_992_294, status: "uploading", progress: 0, type: "application/pdf" },
  { id: "r2", name: "hero-shot.png", size: 4_206_592, status: "uploading", progress: 37, type: "image/png" },
  { id: "r3", name: "q3-forecast.xlsx", size: 720_896, status: "complete", type: "application/vnd.ms-excel" },
  { id: "r4", name: "site-archive.zip", size: 86_400_000, status: "failed", error: "Upload failed — the connection dropped.", type: "application/zip" },
];

/** The kitchen sink starts WITH rows. `treatment` is a `FileList` prop, and an empty list renders
 *  nothing at all — so on a zero-row start the segmented control is a dead switch until the reader
 *  guesses that it has to drop something first. One row in flight is what actually separates the two
 *  treatments (a `<Progress>` track vs a wash + percentage); the finished one shows the divergence
 *  in words.
 *
 *  These two hold their percentages FOREVER — the ticker only touches rows the reader dropped. That
 *  is what keeps the switch legible after the dropped rows have all completed, and what keeps the
 *  page's resting render identical twice over. */
const KITCHEN_ROWS: readonly UploadFile[] = [
  { id: "k1", name: "hero-shot.png", size: 4_206_592, status: "uploading", progress: 37, type: "image/png" },
  { id: "k2", name: "q3-forecast.xlsx", size: 720_896, status: "complete", type: "application/vnd.ms-excel" },
];

/** Serialized into the shown code so the snippet starts from the SAME two rows the preview does. */
const KITCHEN_ROWS_CODE = `[
  { id: "k1", name: "hero-shot.png", size: 4206592, status: "uploading", progress: 37, type: "image/png" },
  { id: "k2", name: "q3-forecast.xlsx", size: 720896, status: "complete", type: "application/vnd.ms-excel" },
]`;

/* ───────────────────────────────────────────────── kitchen-sink playground */

interface DropzoneCfg {
  treatment: FileListTreatment;
  accept: string;
  multiple: boolean;
  maxSize: boolean;
  maxFiles: boolean;
  acceptDirectory: boolean;
  label: string;
  hint: string;
  required: boolean;
  invalid: boolean;
  error: string;
  disabled: boolean;
  fullWidth: boolean;
}

const MAX_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

/* ── the draggable trays ───────────────────────────────────────────────────
 * Every live zone on this page gets one, and each tray holds the files THAT zone's rules have
 * something to say about — a reader should be able to bounce a block's own rule without editing
 * anything. Sizes are really allocated on drop, so `maxSize` and `formatFileSize` see the truth. */

/** The kitchen sink's rules are whatever the reader has toggled, so its tray covers every axis:
 *  two that pass the defaults, one untyped, one over the 10 MB cap. */
const MIXED_FILES: readonly MockFile[] = [
  { name: "hero-shot.png", type: "image/png", size: 248_320 },
  { name: "brand-guidelines.pdf", type: "application/pdf", size: 1_992_294 },
  { name: "installer.exe", type: "", size: 65_536 },
  { name: "raw-scan.pdf", type: "application/pdf", size: 12_582_912 },
];

/** THREE files in one gesture — what selecting a few in Finder and dragging them produces, and the
 *  only thing on the page that can bounce `multiple={false}` (the 2nd and 3rd report as `count`) or
 *  spend `maxFiles`' remaining room in a single drop. All three comply, so the batch is about the
 *  COUNT rules and nothing else. */
const RECEIPT_BUNDLE: MockBundle = {
  label: "3 receipts",
  files: [
    { name: "receipt-jan.pdf", type: "application/pdf", size: 122_880 },
    { name: "receipt-feb.pdf", type: "application/pdf", size: 139_264 },
    { name: "receipt-mar.pdf", type: "application/pdf", size: 151_552 },
  ],
};

/** A FOLDER, nested one level so the walk is genuinely recursive rather than a flat listing.
 *  Needs `_readEntry={mockEntryReader}` on the zone — a folder is the one thing a script cannot put
 *  on a `DataTransfer` (see `DragFileTray`). With `acceptDirectory` off it rejects as `directory`;
 *  with it on, all three files arrive, the nested one inlined after its parent's slot. */
const INVOICES_FOLDER: MockFolder = {
  name: "invoices",
  contents: [
    { name: "2025-11.pdf", type: "application/pdf", size: 184_320 },
    { name: "2025-12.pdf", type: "application/pdf", size: 210_944 },
    { name: "archive", contents: [{ name: "2024-summary.pdf", type: "application/pdf", size: 268_288 }] },
  ],
};

/** The kitchen sink offers all three chip kinds, because it is the block whose rules move. */
const KITCHEN_DROPS: readonly MockDrop[] = [...MIXED_FILES, RECEIPT_BUNDLE, INVOICES_FOLDER];

function buildDropzoneCode(c: DropzoneCfg, fileCount: number): string {
  const props: string[] = [];
  if (c.label) props.push(`  label="${c.label}"`);
  if (c.hint) props.push(`  hint="${c.hint}"`);
  if (c.accept) props.push(`  accept="${c.accept}"`);
  if (!c.multiple) props.push(`  multiple={false}`);
  if (c.maxSize) props.push(`  maxSize={${MAX_SIZE}}`);
  if (c.maxFiles) props.push(`  maxFiles={${MAX_FILES}}`);
  if (c.maxFiles) props.push(`  fileCount={${fileCount}}`);
  if (c.acceptDirectory) props.push(`  acceptDirectory`);
  if (c.required) props.push(`  required`);
  if (c.invalid) props.push(`  invalid`);
  if (c.error) props.push(`  error="${c.error}"`);
  if (c.disabled) props.push(`  disabled`);
  if (!c.fullWidth) props.push(`  fullWidth={false}`);
  props.push(`  onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map(toUploadFile)])}`, `  onReject={(rejections) => report(rejections)}`);

  // `onCancel` and `onRemove` both, because a row in flight owns the CANCEL affordance and a
  // finished one owns REMOVE — a snippet showing only the second teaches a list with a dead corner
  // for the whole upload.
  const handlers = `onCancel={abort} onRemove={remove}`;
  const list = c.treatment === "bar" ? `<FileList files={files} ${handlers} />` : `<FileList files={files} treatment="fill" ${handlers} />`;

  return `const [files, setFiles] = React.useState<UploadFile[]>(${KITCHEN_ROWS_CODE});\n\n<Dropzone\n${props.join("\n")}\n/>\n\n${list}`;
}

function DropzonePlayground() {
  const [cfg, setCfg] = React.useState<DropzoneCfg>({
    treatment: "bar",
    accept: ".pdf,image/*",
    multiple: true,
    maxSize: true,
    maxFiles: true,
    acceptDirectory: false,
    label: "Attachments",
    hint: "PDF or images, up to 10 MB each",
    required: false,
    invalid: false,
    error: "",
    disabled: false,
    fullWidth: true,
  });
  const [files, setFiles] = React.useState<readonly UploadFile[]>(KITCHEN_ROWS);
  const [refused, setRefused] = React.useState<string>();
  const zoneRef = React.useRef<HTMLDivElement>(null);

  // WHICH rows the ticker owns, by id. A ref, not state: it is written during the drop that also
  // sets `files`, and reading it a render later would tick a row the list has already forgotten.
  // The two seeded rows are never in it, so they hold their percentages while dropped rows fill.
  const simulated = React.useRef(new Set<string>());
  const flying = files.some((file) => file.status === "uploading" && simulated.current.has(file.id));
  useTicker(flying, () => setFiles((held) => tickRows(held, (row) => simulated.current.has(row.id))));

  const set = <K extends keyof DropzoneCfg>(key: K, value: DropzoneCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="Every prop, live"
      description="Drop real files onto it — the chips above are draggable — or use your own, or click. The rules run on BOTH paths: a drop bypasses the picker dialog entirely, so `accept` is re-checked on arrival. The list below starts with two rows, so `treatment` has something to switch: `bar` gives the in-flight row its own `<Progress>` track and reads in words, `fill` washes the whole row and reads a bare percentage. maxFiles bounds the LIST, not one drop — those two rows are already spent, so the fourth new file reports as `count` while the third lands. Two chips aren't loose files: the STACK drops 3 at once (turn `multiple` off and the last two report as `count` from a single gesture), and the FOLDER is a directory drop — with `acceptDirectory` off it reports as `directory` rather than vanishing, with it on the walk inlines all three files, the nested one included."
      layout="stack"
      stageClassName="items-stretch px-8 py-8"
      preview={
        <div className="flex w-full max-w-xl flex-col gap-4">
          <DragFileTray
            items={KITCHEN_DROPS}
            zoneRef={zoneRef}
            caption="Drag one onto the zone, or press it — or use a real file. The stack drops 3 files in one gesture; the folder needs `acceptDirectory`."
          />

          <div ref={zoneRef}>
            <Dropzone
              /* The folder chip's tree. Demo-only, and it falls through to the platform reader for
                 anything it didn't synthesize — a real folder dropped here still walks for real. */
              _readEntry={mockEntryReader}
              label={cfg.label || undefined}
              hint={cfg.hint || undefined}
              accept={cfg.accept || undefined}
              multiple={cfg.multiple}
              maxSize={cfg.maxSize ? MAX_SIZE : undefined}
              maxFiles={cfg.maxFiles ? MAX_FILES : undefined}
              fileCount={files.length}
              acceptDirectory={cfg.acceptDirectory}
              required={cfg.required}
              invalid={cfg.invalid}
              error={cfg.error || refused}
              disabled={cfg.disabled}
              fullWidth={cfg.fullWidth}
              onFilesChange={(picked) => {
                setRefused(undefined);
                // `toUploadFile` already yields `uploading` at 0% — the shape a real caller hands to
                // its network layer. The ticker below stands in for that layer, so a dropped row
                // actually fills and finishes instead of arriving pre-`complete`, which is an upload
                // nobody watched happen.
                const rows = picked.map(toUploadFile);
                for (const row of rows) simulated.current.add(row.id);
                setFiles((held) => [...held, ...rows]);
              }}
              onReject={(rejections) => setRefused(`${rejections[0]!.file.name} was refused — ${rejections[0]!.reason}.`)}
            />
          </div>
          {/* `onCancel` as well as `onRemove`, now that a dropped row is genuinely in flight: while
              `status === "uploading"` the affordance belongs to CANCEL, so wiring only `onRemove`
              left the filling row with no button at all until it finished. Aborting an upload that
              never left the browser just drops the row. */}
          <FileList
            files={files}
            treatment={cfg.treatment}
            onCancel={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))}
            onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))}
          />
        </div>
      }
      controls={
        <ControlPanel className="sm:grid sm:grid-cols-2 sm:gap-x-6">
          <Field label="treatment">
            <SegmentedControl aria-label="treatment" value={cfg.treatment} options={TREATMENT_OPTIONS} onChange={(v) => set("treatment", v)} />
          </Field>
          <ControlTextInput label="label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlTextInput label="accept" value={cfg.accept} onChange={(v) => set("accept", v)} placeholder=".pdf,image/*" />
          <ControlTextInput label="error" value={cfg.error} onChange={(v) => set("error", v)} placeholder="At least one file is required." />
          <ControlToggle label="multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} />
          <ControlToggle label="maxSize (10 MB)" checked={cfg.maxSize} onChange={(v) => set("maxSize", v)} />
          <ControlToggle label="maxFiles (5)" hint="Counts the LIST, not one drop" checked={cfg.maxFiles} onChange={(v) => set("maxFiles", v)} />
          <ControlToggle label="acceptDirectory" hint="Walk a dropped folder" checked={cfg.acceptDirectory} onChange={(v) => set("acceptDirectory", v)} />
          <ControlToggle label="required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="fullWidth" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildDropzoneCode(cfg, files.length)} />}
    />
  );
}

/* ──────────────────────────────────────────────────────────────── stories */

const TICKET_CODE = `const [files, setFiles] = React.useState<UploadFile[]>([]);

<Card variant="outlined" className="flex flex-col gap-5">
  <Input label="Subject" placeholder="Briefly, what went wrong?" />
  <Textarea label="What happened" rows={3} placeholder="Steps, expected, actual…" />

  <Dropzone
    label="Attachments"
    hint="Screenshots or a log file — PDF, PNG or TXT, up to 10 MB each"
    accept=".pdf,.txt,image/*"
    maxSize={10 * 1024 * 1024}
    maxFiles={5}
    fileCount={files.length}
    onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map(toUploadFile)])}
  />

  <FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />

  <Button fullWidth>Submit ticket</Button>
</Card>`;

/** The ticket zone takes `.pdf,.txt,image/*`, so both of these land — this tray is about the FORM,
 *  not about bouncing anything. */
const TICKET_FILES: readonly MockFile[] = [
  { name: "payment-step.png", type: "image/png", size: 196_608 },
  { name: "network.har.txt", type: "text/plain", size: 8192 },
];

function TicketStory() {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [files, setFiles] = React.useState<readonly UploadFile[]>([
    { id: "t1", name: "checkout-error.png", size: 248_320, status: "complete", type: "image/png" },
    { id: "t2", name: "console.txt", size: 4096, status: "complete", type: "text/plain" },
  ]);

  return (
    <ExampleBlock
      hero
      title="Attach files to a support ticket"
      description="The job it actually does: a form where the attachment is one field among several, with the picked rows underneath. Note the zone renders no rows of its own — WHERE they go is the page's decision, which is exactly why these are two components."
      code={TICKET_CODE}
    >
      <Card variant="outlined" className="flex w-full max-w-xl flex-col gap-5">
        <Input label="Subject" placeholder="Briefly, what went wrong?" defaultValue="Checkout fails on the payment step" />
        <Textarea label="What happened" rows={3} placeholder="Steps, expected, actual…" />

        <DragFileTray items={TICKET_FILES} zoneRef={zoneRef} caption="Drag one onto the field, or press it" />

        <div ref={zoneRef}>
          <Dropzone
            label="Attachments"
            hint="Screenshots or a log file — PDF, PNG or TXT, up to 10 MB each"
            accept=".pdf,.txt,image/*"
            maxSize={10 * 1024 * 1024}
            maxFiles={5}
            fileCount={files.length}
            onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map((f) => ({ ...toUploadFile(f), status: "complete" as const }))])}
          />
        </div>

        <FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />

        <Button fullWidth>Submit ticket</Button>
      </Card>
    </ExampleBlock>
  );
}

const DRAG_CODE = `const [files, setFiles] = React.useState<UploadFile[]>([]);
const [refused, setRefused] = React.useState<string>();

{/* Nothing below is drag-specific — the surface owns dragenter / dragover /
    dragleave / drop itself, so the SAME props serve a click, a keyboard press
    and a drag. The chips above the zone are a demo device that synthesizes a
    real DragEvent; your users drag from the OS. */}
<Dropzone
  label="Attachments"
  hint="PDF or images, up to 10 MB each"
  accept=".pdf,image/*"
  maxSize={10 * 1024 * 1024}
  error={refused}
  onFilesChange={(picked) => {
    setRefused(undefined);
    setFiles((held) => [...held, ...picked.map(toUploadFile)]);
  }}
  onReject={(rejections) => setRefused(\`\${rejections[0]!.file.name} was refused — \${rejections[0]!.reason}.\`)}
/>

<FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />`;

function DragStory() {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [files, setFiles] = React.useState<readonly UploadFile[]>([]);
  const [refused, setRefused] = React.useState<string>();

  return (
    <ExampleBlock
      title="Drag a file onto it"
      description="The state a screenshot can't hold. Drag one of the chips over the zone and the surface lights up — a brand wash on top of a 2px brand ring, so the drag-over state out-reads the hover it replaces. Let go and it drops for real: the tray synthesizes a genuine `DragEvent`, so the accept, size and count rules run exactly as they do for a file from your desktop. `installer.exe` bounces on type, `raw-scan.pdf` on size."
      code={DRAG_CODE}
      controls={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => {
              setFiles([]);
              setRefused(undefined);
            }}
            disabled={files.length === 0 && !refused}
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        {/* The chips are page furniture, not a component — a `<button>` each, so pressing one
            drops without a gesture and the demo is not mouse-only. */}
        <DragFileTray items={MIXED_FILES} zoneRef={zoneRef} caption="Drag one onto the zone, or press it" />

        <div ref={zoneRef}>
          <Dropzone
            label="Attachments"
            hint="PDF or images, up to 10 MB each"
            accept=".pdf,image/*"
            maxSize={10 * 1024 * 1024}
            error={refused}
            onFilesChange={(picked) => {
              setRefused(undefined);
              setFiles((held) => [...held, ...picked.map((file) => ({ ...toUploadFile(file), status: "complete" as const }))]);
            }}
            onReject={(rejections) => setRefused(`${rejections[0]!.file.name} was refused — ${rejections[0]!.reason}.`)}
          />
        </div>

        <FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />
      </div>
    </ExampleBlock>
  );
}

const REFUSED_CODE = `const [files, setFiles] = React.useState<UploadFile[]>([]);
const [error, setError] = React.useState<string>();

// ONE table: a reason becomes a sentence here and nowhere else. A future rule is a
// new MEMBER of the union — never a fourth callback, which is what the reference ships.
const MESSAGE: Record<FileRejectReason, (name: string) => string> = {
  type: (name) => \`\${name} isn't an accepted file type.\`,
  size: (name) => \`\${name} is larger than 1 MB.\`,
  count: () => "You can upload at most 2 files.",
  directory: () => "Folders can't be uploaded — drop files instead.",
};

{/* onReject is the CALLER's channel — the component cannot know your wording.
    Wire it to \`error\` and a refused drop reports exactly where a validation
    failure does: through Field.Error, announced, in red. */}
<Dropzone
  label="Attachments"
  hint="PDF only, up to 1 MB, 2 files at most"
  accept=".pdf"
  maxSize={1024 * 1024}
  maxFiles={2}
  fileCount={files.length}
  error={error}
  onFilesChange={(picked) => {
    setError(undefined);
    setFiles((held) => [...held, ...picked.map(toUploadFile)]);
  }}
  onReject={(rejections) => {
    const first = rejections[0]!;
    setError(MESSAGE[first.reason](first.file.name));
  }}
/>

{/* The accepted rows are what make the refusals falsifiable — a complying file has to LAND
    somewhere, and holding them is also what gives \`fileCount\` a number to bound. */}
<FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />`;

/** ONE table: a reason becomes a sentence here and nowhere else — the same shape `Form.Dropzone`
 *  uses internally. A future rule is a new member, never a fourth callback. */
const REJECT_MESSAGE: Record<FileRejection["reason"], (name: string) => string> = {
  type: (name) => `${name} isn't an accepted file type.`,
  size: (name) => `${name} is larger than 1 MB.`,
  count: () => "You can upload at most 2 files.",
  directory: () => "Folders can't be uploaded — drop files instead.",
};

/* The `directory` member has no canned button: this zone leaves `acceptDirectory` off, so the folder
 * CHIP fires that rejection from a real drop — a simulated one would only prove the sentence table. */
const CANNED: ReadonlyArray<{ label: string; rejection: FileRejection }> = [
  { label: "Wrong type", rejection: { file: new File([], "installer.exe"), reason: "type" } },
  { label: "Too big", rejection: { file: new File([], "raw-scan.pdf"), reason: "size" } },
  { label: "Too many", rejection: { file: new File([], "extra.pdf"), reason: "count" } },
];

/** This zone takes `.pdf` up to 1 MB, so each chip bounces off a DIFFERENT rule — and the small PDF
 *  proves the same gesture still lands when it complies. The stack spends the whole 2-file ceiling
 *  in one gesture (its third file reports as `count`), and the folder covers the fourth reason. */
const REFUSED_DROPS: readonly MockDrop[] = [
  { name: "page-1.pdf", type: "application/pdf", size: 245_760 },
  { name: "installer.exe", type: "", size: 65_536 },
  { name: "raw-scan.pdf", type: "application/pdf", size: 2_097_152 },
  RECEIPT_BUNDLE,
  INVOICES_FOLDER,
];

function RefusedStory() {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string>();
  // A refusal story still has to show the ACCEPTANCE, or "page-1.pdf complies" is an unfalsifiable
  // claim — the compliant drop cleared the error and then landed nowhere visible. Holding the
  // accepted rows is also what makes `maxFiles` real here: the ceiling counts the LIST, so without
  // `fileCount` the `count` rule could only ever fire from the canned button.
  const [files, setFiles] = React.useState<readonly UploadFile[]>([]);

  return (
    <ExampleBlock
      title="The drop, refused"
      description="Four ways a drop bounces, each with its own reason. The rejection channel is ONE callback carrying a reason union — not the reference's three callbacks, all of which can fire from a single drop. Every reason is reachable from a REAL drop here: the stack spends the 2-file ceiling and reports its third as `count`, and the folder reports as `directory` because this zone leaves `acceptDirectory` off. The buttons fire the same rejections without a gesture."
      code={REFUSED_CODE}
      controls={
        <div className="flex flex-wrap gap-2">
          {CANNED.map((c) => (
            <Button key={c.label} variant="secondary" size="sm" onClick={() => setError(REJECT_MESSAGE[c.rejection.reason](c.rejection.file.name))}>
              {c.label}
            </Button>
          ))}
          <Button
            variant="tertiary"
            size="sm"
            disabled={files.length === 0 && !error}
            onClick={() => {
              setError(undefined);
              setFiles([]);
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <DragFileTray
          items={REFUSED_DROPS}
          zoneRef={zoneRef}
          caption="Drag one onto the zone — `page-1.pdf` complies; the other four each bounce off a different rule"
        />

        <div ref={zoneRef}>
          <Dropzone
            /* So the folder chip drops a real directory. Falls through to the platform reader for
               everything else, including a genuine folder from the OS. */
            _readEntry={mockEntryReader}
            label="Attachments"
            hint="PDF only, up to 1 MB, 2 files at most"
            accept=".pdf"
            maxSize={1024 * 1024}
            maxFiles={2}
            fileCount={files.length}
            error={error}
            onFilesChange={(picked) => {
              setError(undefined);
              setFiles((held) => [...held, ...picked.map((file) => ({ ...toUploadFile(file), status: "complete" as const }))]);
            }}
            onReject={(rejections) => setError(REJECT_MESSAGE[rejections[0]!.reason](rejections[0]!.file.name))}
          />
        </div>

        <FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />
      </div>
    </ExampleBlock>
  );
}

const IN_FLIGHT_CODE = `{/* status is the ONE source of truth — never \`progress === 100\`, which is a
    SECOND one: a file the server rejects at 100% would render as complete AND
    failed. The affordance follows status too: ✕ while uploading, 🗑 after. */}
<FileList
  files={[
    { id: "1", name: "brand-guidelines.pdf", size: 1992294, status: "uploading", progress: 0, type: "application/pdf" },
    { id: "2", name: "hero-shot.png", size: 4206592, status: "uploading", progress: 37, type: "image/png" },
    { id: "3", name: "q3-forecast.xlsx", size: 720896, status: "complete", type: "application/vnd.ms-excel" },
    { id: "4", name: "site-archive.zip", size: 86400000, status: "failed", error: "Upload failed — the connection dropped." },
  ]}
  onCancel={(row) => abort(row.id)}
  onRemove={(row) => drop(row.id)}
  onRetry={(row) => retry(row.id)}
/>`;

function InFlightStory() {
  const [rows, setRows] = React.useState<readonly UploadFile[]>(SAMPLE_ROWS);
  const [playing, setPlaying] = React.useState(false);
  const [treatment, setTreatment] = React.useState<FileListTreatment>("bar");

  // Every `uploading` row here belongs to the script, so the ticker takes all of them. It stops
  // itself the moment the last one completes — `flying` goes false and the effect tears the
  // interval down, so a finished story holds a still frame rather than spinning.
  const flying = rows.some((row) => row.status === "uploading");
  useTicker(playing && flying, () => setRows((held) => tickRows(held, () => true)));
  React.useEffect(() => {
    if (!flying) setPlaying(false);
  }, [flying]);

  return (
    <ExampleBlock
      title="An upload in flight"
      description="Two rows uploading, one complete, one failed — every state a list can hold, side by side. Press Play and the two in-flight rows fill for real, at 7% a tick, and flip to Complete at the top: `status` is what changes there, never `progress === 100`. It starts still and returns to still, because the page's resting render is what the pixel gate compares — and the same run in `fill` shows what a dense list looks like when four stacked tracks would be noise."
      code={IN_FLIGHT_CODE}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPlaying((p) => !p)} disabled={!flying}>
            {playing ? "Pause" : "Play"}
          </Button>
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => {
              setPlaying(false);
              setRows(SAMPLE_ROWS);
            }}
            disabled={rows === SAMPLE_ROWS}
          >
            Reset
          </Button>
          <SegmentedControl aria-label="treatment" value={treatment} options={TREATMENT_OPTIONS} onChange={setTreatment} />
          <Badge size="sm">{flying ? `${rows.filter((row) => row.status === "uploading").length} in flight` : "all settled"}</Badge>
        </div>
      }
    >
      <div className="w-full max-w-xl">
        <FileList
          files={rows}
          treatment={treatment}
          onCancel={(row) => setRows((held) => held.filter((f) => f.id !== row.id))}
          onRemove={(row) => setRows((held) => held.filter((f) => f.id !== row.id))}
          onRetry={() => {
            setPlaying(false);
            setRows(SAMPLE_ROWS);
          }}
        />
      </div>
    </ExampleBlock>
  );
}

/* ── The queue ─────────────────────────────────────────────────────────────── */

/** SIX files in one gesture, so the queue is genuinely a queue at every `concurrency` the control
 *  offers. Sizes differ by ~4× on purpose: at `batchSize > 1` the progress split weights by BYTES,
 *  so equal-sized files would hide the one thing that story is about. */
const QUEUE_BUNDLE: MockBundle = {
  label: "6 clips",
  files: [
    { name: "clip-01.mp4", type: "video/mp4", size: 1_048_576 },
    { name: "clip-02.mp4", type: "video/mp4", size: 4_194_304 },
    { name: "clip-03.mp4", type: "video/mp4", size: 1_572_864 },
    { name: "clip-04.mp4", type: "video/mp4", size: 3_145_728 },
    { name: "clip-05.mp4", type: "video/mp4", size: 2_097_152 },
    { name: "clip-06.mp4", type: "video/mp4", size: 1_310_720 },
  ],
};

// `SegmentedControl` is a string control, so the numbers round-trip through `String`/`Number` here
// rather than the story keeping a second, stringly-typed copy of its own config.
const CONCURRENCY_OPTIONS = ["1", "2", "3", "6"].map((value) => ({ label: value, value }));
const BATCH_OPTIONS = ["1", "2", "3"].map((value) => ({ label: value, value }));

/** Stands in for the network, on the same fixed ticker the rest of the page uses — never
 *  `Math.random()`, and started ONLY by a drop, so nothing here runs on mount. The abort listener is
 *  what makes cancel real: `useUploads` owns the `AbortController`, this owns what abort MEANS. */
function makeQueueTransport(failing: boolean): UploadTransport<string> {
  return (files, { signal, onProgress }) =>
    new Promise<readonly string[]>((resolve, reject) => {
      let percent = 0;
      const id = globalThis.setInterval(() => {
        percent += TICK_STEP * 2;
        if (percent < 100) {
          onProgress(percent);
          return;
        }
        globalThis.clearInterval(id);
        // One request carries every file in its batch, so ONE rejection fails all of them — which is
        // exactly the cost the `batchSize` control is here to make visible.
        if (failing && files.some((file) => file.name === "clip-04.mp4")) {
          reject(new Error("Upload failed — the server said 502."));
          return;
        }
        resolve(files.map((file) => `/uploads/${file.name}`));
      }, TICK_MS);
      signal.addEventListener(
        "abort",
        () => {
          globalThis.clearInterval(id);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });
}

interface QueueCfg {
  concurrency: number;
  batchSize: number;
  failing: boolean;
}

function buildQueueCode(c: QueueCfg): string {
  const batchNote =
    c.batchSize > 1
      ? `\n\n{/* batchSize > 1 ⇒ listProps.onCancel is WITHHELD: one request cannot cancel one of its\n    files, and a button that killed the siblings would be lying. A rejection fails every row it\n    carried; a retry re-sends that ONE file alone. */}`
      : "";

  return `// Your wire, and the only thing the hook cannot supply — no URL, verb, field name or error
// copy lives in jenosize-ui. (The preview above simulates this on a timer.)
function post(files: File[], { signal, onProgress }: UploadContext) {
  const body = new FormData();
  for (const file of files) body.append("file", file);

  return new Promise<readonly string[]>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    signal.addEventListener("abort", () => xhr.abort(), { once: true });

    // THE percentage: bytes the browser has handed to the socket. A server cannot report this,
    // and fetch() cannot measure it. 100% means "sent", never "accepted".
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(JSON.parse(xhr.responseText) as string[])
        : reject(new Error(\`Upload failed — the server said \${xhr.status}.\`));
    xhr.onerror = () => reject(new Error("Upload failed — the connection dropped."));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));

    xhr.open("POST", "/api/attachments");
    xhr.send(body);
  });
}

const uploads = useUploads({
  transport: post,
  concurrency: ${c.concurrency}, // requests in flight; the rest queue. Default 3.
  batchSize: ${c.batchSize}, // files per request. Default 1.
});

<Dropzone label="Clips" fileCount={uploads.files.length} onFilesChange={uploads.add} />

<FileList {...uploads.listProps} />${batchNote}`;
}

function QueueStory() {
  const [cfg, setCfg] = React.useState<QueueCfg>({ concurrency: 3, batchSize: 1, failing: true }); // the real default, so the story cannot teach a number the library does not use
  const zoneRef = React.useRef<HTMLDivElement>(null);

  const uploads = useUploads<string>({
    transport: makeQueueTransport(cfg.failing),
    concurrency: cfg.concurrency,
    batchSize: cfg.batchSize,
  });

  const set = <K extends keyof QueueCfg>(key: K, value: QueueCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="The queue — concurrency, cancel and batching"
      description="`useUploads` owns the rows, the progress writes, the `AbortController`s, the retry and the queue; you own only the `transport`. Drop the 6-clip stack and watch `concurrency` hold the rest at 0% — a queued file is `uploading` with no bytes sent, because `UploadStatus` deliberately has no fourth `queued` member. Turn `fail clip-04` on to reach the retry affordance, and cancel a row in flight to see the abort land. `batchSize` is the honest one: above 1 the cancel button DISAPPEARS, because one request cannot cancel one of its files — and one rejection then fails every row that request carried."
      layout="stack"
      stageClassName="items-stretch px-8 py-8"
      preview={
        <div className="flex w-full max-w-xl flex-col gap-4">
          <DragFileTray items={[QUEUE_BUNDLE]} zoneRef={zoneRef} caption="One gesture, six files — enough to see the queue hold." />

          <div ref={zoneRef}>
            <Dropzone
              label="Clips"
              hint="The upload is simulated; the queue, the abort and the retry are real."
              fileCount={uploads.files.length}
              onFilesChange={uploads.add}
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-tertiary">
            <Badge size="sm" color={uploads.activeCount > 0 ? "brand" : "neutral"}>
              {uploads.activeCount} in flight or queued
            </Badge>
            <Badge size="sm" color="success">
              {uploads.results.size} stored
            </Badge>
            <Button size="sm" variant="tertiary" className="ml-auto" onClick={uploads.clear} disabled={uploads.files.length === 0}>
              Clear
            </Button>
          </div>

          <FileList {...uploads.listProps} />
        </div>
      }
      controls={
        <ControlPanel className="sm:grid sm:grid-cols-2 sm:gap-x-6">
          <Field label="concurrency" hint="Requests in flight. Default 3 — above ~6 only queues in the browser.">
            <SegmentedControl
              aria-label="concurrency"
              value={String(cfg.concurrency)}
              options={CONCURRENCY_OPTIONS}
              onChange={(v) => set("concurrency", Number(v))}
            />
          </Field>
          <Field label="batchSize" hint="Files per request. Above 1 withholds onCancel.">
            <SegmentedControl aria-label="batchSize" value={String(cfg.batchSize)} options={BATCH_OPTIONS} onChange={(v) => set("batchSize", Number(v))} />
          </Field>
          <ControlToggle label="fail clip-04" hint="Reject its request, to reach Try again" checked={cfg.failing} onChange={(v) => set("failing", v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildQueueCode(cfg)} />}
    />
  );
}

const TREATMENT_CODE = `{/* bar — a real <Progress valuePosition="right"> and the status in words */}
<FileList files={rows} treatment="bar" onCancel={abort} onRemove={drop} onRetry={retry} />

{/* fill — the whole row washes from the left and reads a bare percentage.
    There is no <Progress> here at all: the wash itself carries role="progressbar",
    aria-valuenow and the ring on its own layer, so the fill slides UNDER the edge. */}
<FileList files={rows} treatment="fill" onCancel={abort} onRemove={drop} onRetry={retry} />`;

function TreatmentStory() {
  return (
    <ExampleBlock
      title="Bar vs fill"
      description="The same four rows in both treatments. `bar` reads in words and stands alone; `fill` reads as a percentage and stays quiet in a dense list, where four stacked tracks would be noise."
      code={TREATMENT_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">treatment=&quot;bar&quot;</p>
          <FileList files={SAMPLE_ROWS} onCancel={() => {}} onRemove={() => {}} onRetry={() => {}} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">treatment=&quot;fill&quot;</p>
          <FileList files={SAMPLE_ROWS} treatment="fill" onCancel={() => {}} onRemove={() => {}} onRetry={() => {}} />
        </div>
      </div>
    </ExampleBlock>
  );
}

const OVERFLOW_CODE = `{/* a 90-character name truncates at the row's width — the size, the divider and
    the status keep their space, because the NAME is the only thing that gives */}
<FileList
  files={[
    {
      id: "long",
      name: "2026-Q3-brand-refresh-final-approved-v12-with-legal-annotations-and-appendix.pdf",
      size: 12582912,
      status: "uploading",
      progress: 62,
      type: "application/pdf",
    },
    ...Array.from({ length: 11 }, (_, i) => ({
      id: \`f\${i}\`,
      name: \`attachment-\${i + 1}.pdf\`,
      size: 262144 * (i + 1),
      status: "complete" as const,
      type: "application/pdf",
    })),
  ]}
  onRemove={drop}
/>`;

const MANY: readonly UploadFile[] = [
  {
    id: "long",
    name: "2026-Q3-brand-refresh-final-approved-v12-with-legal-annotations-and-appendix.pdf",
    size: 12_582_912,
    status: "uploading",
    progress: 62,
    type: "application/pdf",
  },
  ...Array.from({ length: 11 }, (_, i) => ({
    id: `f${i}`,
    name: `attachment-${i + 1}.pdf`,
    size: 262_144 * (i + 1),
    status: "complete" as const,
    type: "application/pdf",
  })),
];

function OverflowStory() {
  return (
    <ExampleBlock
      title="Long names and many files"
      description="A 90-character filename and twelve rows. The name truncates; the size, the divider and the status never do. There is no virtualization — 500 files render 500 rows, on purpose."
      code={OVERFLOW_CODE}
    >
      <div className="max-h-96 w-full max-w-xl overflow-y-auto">
        <FileList files={MANY} onCancel={() => {}} onRemove={() => {}} />
      </div>
    </ExampleBlock>
  );
}

const EMPTY_CODE = `const [files, setFiles] = React.useState<UploadFile[]>([]);

{/* while \`files\` is empty the list renders NOTHING — no <ul>, no placeholder,
    no "0 files". The zone above it is already the empty state, and a <Callout>
    is a full-panel block by its own spec. There is no \`emptyMessage\` prop, and
    the first dropped file is what puts an element on the page at all. */}
<Dropzone
  label="Attachments"
  hint="Nothing attached yet"
  onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map(toUploadFile)])}
/>
<FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />`;

/** One compliant file: this zone has no rules at all, so the tray's job is to show the empty list
 *  becoming a non-empty one. */
const EMPTY_FILES: readonly MockFile[] = [{ name: "hero-shot.png", type: "image/png", size: 248_320 }];

function EmptyStory() {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [files, setFiles] = React.useState<readonly UploadFile[]>([]);

  return (
    <ExampleBlock
      title="Nothing yet"
      description="An empty `FileList` next to its zone. It renders no element at all — which is why there is no `empty` or `emptyMessage` prop to reach for. Drop the chip and a row appears where there was no element; Reset takes it back to nothing."
      code={EMPTY_CODE}
      controls={
        <Button variant="tertiary" size="sm" onClick={() => setFiles([])} disabled={files.length === 0}>
          Reset
        </Button>
      }
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <DragFileTray items={EMPTY_FILES} zoneRef={zoneRef} caption="Drag it onto the zone, or press it" />

        <div ref={zoneRef}>
          <Dropzone
            label="Attachments"
            hint="Nothing attached yet"
            onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map((file) => ({ ...toUploadFile(file), status: "complete" as const }))])}
          />
        </div>
        <FileList files={files} onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))} />
      </div>
    </ExampleBlock>
  );
}

const LOCKED_CODE = `{/* the zone leaves the tab order entirely, and drop is blocked too — not just click */}
<Dropzone label="Attachments" hint="This ticket is closed" disabled />

{/* no callbacks ⇒ no affordances. Never a disabled ghost button: an affordance
    the caller did not wire is one that does not exist. */}
<FileList files={rows} />`;

/** Anything at all — the point is that NOTHING happens. */
const LOCKED_FILES: readonly MockFile[] = [{ name: "hero-shot.png", type: "image/png", size: 248_320 }];

function LockedStory() {
  const zoneRef = React.useRef<HTMLDivElement>(null);

  return (
    <ExampleBlock
      title="Locked"
      description="A disabled zone and a read-only list. `disabled` blocks click, keyboard AND drop; a `FileList` with no callbacks renders no ✕, no 🗑 and no Try again — an absent affordance, not a disabled one. Drag the chip over the zone to see it: no ring, no row, no rejection either — the drop never reaches the rules."
      code={LOCKED_CODE}
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <DragFileTray items={LOCKED_FILES} zoneRef={zoneRef} caption="Drag it onto the zone — nothing happens, on purpose" />

        <div ref={zoneRef}>
          <Dropzone label="Attachments" hint="This ticket is closed" disabled />
        </div>
        <FileList files={SAMPLE_ROWS} />
      </div>
    </ExampleBlock>
  );
}

/* ───────────────────────────────────────────────────────────────── the family */

const GLYPH_CODE = `{/* fileIcon is a function of DATA → NODE, the same category Table's \`cell\` and
    TabItem's \`content\` occupy: it chooses what a glyph SAYS, never how the row is
    built. Its return is never aria-hidden-wrapped — that is your node. */}
<FileList
  files={rows}
  fileIcon={(file) => (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary">
      <ImageIcon className="size-5 text-fg-brand-secondary" />
    </span>
  )}
  onRemove={drop}
/>`;

function GlyphStory() {
  const [custom, setCustom] = React.useState(false);

  return (
    <ExampleBlock
      title="`FileList` alone — an attachments panel"
      description="No drop target at all: rows a record page already holds. This is why the two are separate components. The toggle swaps our default 40px glyph (a page silhouette plus a colour-coded extension chip) for the caller's own."
      code={GLYPH_CODE}
      controls={<ControlToggle label="Custom fileIcon" checked={custom} onChange={setCustom} />}
    >
      <Card variant="outlined" className="w-full max-w-xl">
        <FileList
          files={SAMPLE_ROWS.filter((row) => row.status === "complete" || row.status === "failed")}
          onRemove={() => {}}
          onRetry={() => {}}
          fileIcon={
            custom
              ? () => (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary">
                    <ImageIcon className="size-5 text-fg-brand-secondary" />
                  </span>
                )
              : undefined
          }
        />
      </Card>
    </ExampleBlock>
  );
}

/** Two files, small enough that the simulated upload finishes while the reader is still looking. */
const FORM_TRAY: readonly MockFile[] = [
  { name: "contract.pdf", type: "application/pdf", size: 102_400 },
  { name: "id-scan.png", type: "image/png", size: 204_800 },
];

/** The submitted value, rendered so the DIFFERENCE between the two fields is a thing you can read
 *  rather than a claim in prose: `File[]` on one side, `string[]` of ids on the other. */
function SubmittedValue({ label, value }: { label: string; value: string | undefined }) {
  return (
    <Card variant="subtle" padding="sm" className="w-full">
      <p className="font-mono text-xs text-tertiary">{value ? `${label} ${value}` : "not submitted yet"}</p>
    </Card>
  );
}

const FORM_SUBMIT_CODE = `// Upload at SUBMIT. The field holds File[]; nothing hits the network until Save.
const [form, Form] = useForm<{ attachments: File[] }>({
  defaultValues: { attachments: [] },
  onSubmit: (values) => postMultipart(values.attachments), // one big request
});

<Form>
  {/* no accept / maxSize / maxFiles props — the RULES are those numbers, so the
      drop and the resolver cannot disagree. A drop APPENDS; maxFiles bounds the
      list; a refused file becomes the field's own message. */}
  <Form.Dropzone
    name="attachments"
    label="Attachments"
    hint="PDF or images, up to 2 MB each"
    validate={{ required: true, maxFiles: 3, maxSize: 2 * 1024 * 1024, accept: ".pdf,image/*" }}
  />
  <Form.Submit fullWidth>Submit</Form.Submit>
</Form>`;

function FormSubmitTimingStory() {
  const [submitted, setSubmitted] = React.useState<string>();
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [, Form] = useForm<{ attachments: File[] }>({
    defaultValues: { attachments: [] },
    onSubmit: (values) => setSubmitted(`File[] → [${values.attachments.map((file) => file.name).join(", ")}]`),
  });

  return (
    <ExampleBlock
      title="Upload at SUBMIT — `Form.Dropzone`"
      description="The field holds `File[]` and nothing leaves the browser until Save, which then posts one multipart body. Simple, and the right shape for a short form — but there is no percentage to show, nothing to cancel, and one request a proxy can time out. `accept`/`maxSize`/`maxFiles` come from `validate`, so the drop and the resolver cannot disagree."
      code={FORM_SUBMIT_CODE}
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <DragFileTray items={FORM_TRAY} zoneRef={zoneRef} caption="Drop one, then Submit — the value is File objects." />
        <div ref={zoneRef}>
          <Form>
            <div className="flex flex-col gap-4">
              <Form.Dropzone
                name="attachments"
                label="Attachments"
                hint="PDF or images, up to 2 MB each"
                validate={{ required: true, maxFiles: 3, maxSize: 2 * 1024 * 1024, accept: ".pdf,image/*" }}
              />
              <Form.Submit fullWidth>Submit</Form.Submit>
            </div>
          </Form>
        </div>
        <SubmittedValue label="submitted" value={submitted} />
      </div>
    </ExampleBlock>
  );
}

const FORM_PICK_CODE = `// Upload at PICK. The field holds the ids your transport returned, so Save posts JSON.
function post(files: File[], { signal, onProgress }: UploadContext): Promise<readonly string[]> {
  const body = new FormData();
  for (const file of files) body.append("file", file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error("Upload failed.")));
    xhr.onerror = () => reject(new Error("Upload failed — the connection dropped."));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.open("POST", "/api/attachments");
    xhr.send(body);
  });
}

const [form, Form] = useForm<{ attachments: string[] }>({
  defaultValues: { attachments: [] },
  onSubmit: (values) => save({ attachmentIds: values.attachments }), // small JSON POST
});
const uploads = useUploads({ transport: post });

<Form>
  {/* uploads is the single state owner: it renders its own <FileList>, projects the finished
      ids onto the field, and REFUSES the submit while anything is in flight or failed.
      maxFiles is not a prop — the count is checkable from ids, so it is validate.maxItems. */}
  <Form.Uploads
    name="attachments"
    label="Attachments"
    hint="PDF or images, up to 2 MB each"
    accept=".pdf,image/*"
    maxSize={2 * 1024 * 1024}
    uploads={uploads}
    validate={{ required: true, maxItems: 3 }}
  />
  <Form.Submit fullWidth>Submit</Form.Submit>
</Form>`;

function FormPickTimingStory() {
  const [submitted, setSubmitted] = React.useState<string>();
  const zoneRef = React.useRef<HTMLDivElement>(null);

  // The same simulated wire the queue story uses — started only by a drop, never on mount.
  const uploads = useUploads<string>({ transport: makeQueueTransport(false) });
  const [, Form] = useForm<{ attachments: string[] }>({
    defaultValues: { attachments: [] },
    onSubmit: (values) => setSubmitted(`string[] → [${values.attachments.join(", ")}]`),
  });

  return (
    <ExampleBlock
      title="Upload at PICK — `Form.Uploads`"
      description="The file uploads the moment it lands, so by the time Save is pressed the bytes are stored and the form submits ids. That buys the progress row, the cancel and the retry — and costs two guards this field enforces for you: Save is REFUSED while anything is in flight, and refused again while a row is failed. Press Submit during the upload to see the first one."
      code={FORM_PICK_CODE}
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <DragFileTray items={FORM_TRAY} zoneRef={zoneRef} caption="Drop one, then press Submit IMMEDIATELY — the guard blocks it." />
        <div ref={zoneRef}>
          <Form>
            <div className="flex flex-col gap-4">
              <Form.Uploads
                name="attachments"
                label="Attachments"
                hint="PDF or images, up to 2 MB each"
                accept=".pdf,image/*"
                maxSize={2 * 1024 * 1024}
                uploads={uploads}
                validate={{ required: true, maxItems: 3 }}
              />
              <Form.Submit fullWidth>Submit</Form.Submit>
            </div>
          </Form>
        </div>
        <SubmittedValue label="submitted" value={submitted} />
      </div>
    </ExampleBlock>
  );
}

/* ─────────────────────────────────────────────────────────── reference appendix */

const STATE_ROWS: ReadonlyArray<{ caption: string; rows: readonly UploadFile[] }> = [
  {
    caption: 'status="uploading" · progress 0',
    rows: [{ id: "s1", name: "report.pdf", size: 1_992_294, status: "uploading", progress: 0, type: "application/pdf" }],
  },
  {
    caption: 'status="uploading" · progress 62',
    rows: [{ id: "s2", name: "report.pdf", size: 1_992_294, status: "uploading", progress: 62, type: "application/pdf" }],
  },
  { caption: 'status="complete"', rows: [{ id: "s3", name: "report.pdf", size: 1_992_294, status: "complete", type: "application/pdf" }] },
  { caption: 'status="failed" (default message)', rows: [{ id: "s4", name: "report.pdf", size: 1_992_294, status: "failed", type: "application/pdf" }] },
  {
    caption: 'status="failed" + error',
    rows: [{ id: "s5", name: "report.pdf", size: 1_992_294, status: "failed", error: "The server refused this file.", type: "application/pdf" }],
  },
];

const GLYPH_SAMPLES: readonly UploadFile[] = [
  { id: "g1", name: "contract.pdf", size: 102_400, status: "complete", type: "application/pdf" },
  { id: "g2", name: "notes.docx", size: 102_400, status: "complete", type: "application/msword" },
  { id: "g3", name: "budget.xlsx", size: 102_400, status: "complete", type: "application/vnd.ms-excel" },
  { id: "g4", name: "hero.png", size: 102_400, status: "complete", type: "image/png" },
  { id: "g5", name: "bundle.zip", size: 102_400, status: "complete", type: "application/zip" },
  { id: "g6", name: "installer.exe", size: 102_400, status: "complete" },
];

const SIZE_SAMPLES = [0, 1, 999, 1024, 720_896, 1_048_576, 1_992_294, 5_368_709_120];

function ReferenceRow({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{caption}</p>
      {children}
    </div>
  );
}

const ZONE_STATES_CODE = `{/* idle — the resting surface */}
<Dropzone label="Attachments" hint="PDF or images, up to 10 MB each" />

{/* invalid — a red edge AND a red message; the reference reddens only the hint */}
<Dropzone label="Attachments" error="At least one file is required." />

{/* required — a visible * plus ", required" in the accessible name, because
    aria-required is illegal on a role="button" */}
<Dropzone label="Attachments" hint="At least one file" required />

{/* disabled — out of the tab order, and drop is blocked too */}
<Dropzone label="Attachments" hint="This ticket is closed" disabled />

{/* no label at all — the surface still names itself from its own text */}
<Dropzone />`;

const DROPZONE_LABELS_NOTE =
  "Two scopes meet on this page. `dropzone` owns the drop prompt and every upload status; `fileList` owns each row's cancel, remove and retry controls — icon-only buttons whose names are the only thing announced, plus the sentence read out when an upload fails.";

const DROPZONE_LABELS_CODE = `import { Dropzone, FileList, JenosizeUIProvider } from "jenosize-ui";

{/* TWO scopes, because they are two components — the drop target and the list beneath it. */}
<JenosizeUIProvider
  labels={{
    dropzone: {
      clickToUpload: "คลิกเพื่ออัปโหลด",
      dragAndDrop: "หรือลากไฟล์มาวาง",
      statusUploading: "กำลังอัปโหลด",
      statusComplete: "เสร็จสิ้น",
      statusFailed: "ล้มเหลว",
    },
    fileList: {
      cancel: "ยกเลิก",
      remove: "ลบ",
      retry: "ลองใหม่",
      // The name says WHICH file, so the button is not one of six identical "Remove"s.
      actionForFile: (c) => \`\${c.action} \${c.name}\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

<Dropzone onFilesAccepted={() => {}} labels={{ clickToUpload: "เลือกไฟล์" }} />
<FileList files={files} labels={{ retry: "ลองใหม่" }} />`;

export function DropzonePage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Dropzone"
        description="The drag-and-drop upload surface and the progress rows it feeds. `Dropzone` takes files — dragged, clicked or a whole folder — and reports what passed and what did not; `FileList` renders one row per file. You own the network; these own the surface."
        importLine='import { Dropzone, FileList } from "jenosize-ui"'
      />

      <DropzonePlayground />

      <Category
        divider="top"
        title="Stories"
        description="What the pair is FOR, and how it behaves under real conditions — a form field, a live drag, a refused drop, an upload in flight, and the states a variant grid buries."
      />
      <TicketStory />
      <DragStory />
      <RefusedStory />
      <InFlightStory />
      <QueueStory />
      <TreatmentStory />
      <OverflowStory />
      <EmptyStory />
      <LockedStory />

      <Category
        divider="top"
        title="The family"
        description="`FileList` without a zone, the `fileIcon` seam, and the two bound form fields — one per upload timing."
      />
      <GlyphStory />
      <FormSubmitTimingStory />
      <FormPickTimingStory />

      <Category divider="top" title="Reference" description="Every state, every treatment, the glyph map and the size formatter — in light and dark." />

      <ExampleBlock
        title="The zone, every state"
        description="Idle, invalid, required, disabled, and unlabelled. Hover and focus are live."
        code={ZONE_STATES_CODE}
      >
        <div className="grid w-full gap-6 lg:grid-cols-2">
          <ReferenceRow caption="idle">
            <Dropzone label="Attachments" hint="PDF or images, up to 10 MB each" />
          </ReferenceRow>
          <ReferenceRow caption="invalid + error">
            <Dropzone label="Attachments" error="At least one file is required." />
          </ReferenceRow>
          <ReferenceRow caption="required">
            <Dropzone label="Attachments" hint="At least one file" required />
          </ReferenceRow>
          <ReferenceRow caption="disabled">
            <Dropzone label="Attachments" hint="This ticket is closed" disabled />
          </ReferenceRow>
          <ReferenceRow caption="no label">
            <Dropzone />
          </ReferenceRow>
          <ReferenceRow caption="tooltip + hideRequiredIndicator">
            <Dropzone label="Attachments" tooltip="What to attach" tooltipDescription="Screenshots or a log file" required hideRequiredIndicator />
          </ReferenceRow>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A row, every state × every treatment"
        description="The full matrix. `bar` on the left, `fill` on the right — the same five rows, so the divergences (words vs percentage, the dropped divider on a failed fill row) read side by side."
        code={`{/* every status, in both treatments — one <FileList> per row of the matrix */}
<FileList files={[{ id: "1", name: "report.pdf", size: 1992294, status: "uploading", progress: 62 }]} treatment="bar" />
<FileList files={[{ id: "1", name: "report.pdf", size: 1992294, status: "uploading", progress: 62 }]} treatment="fill" />`}
      >
        <div className="flex w-full flex-col gap-6">
          {STATE_ROWS.map(({ caption, rows }) => (
            <ReferenceRow key={caption} caption={caption}>
              <div className="grid gap-4 lg:grid-cols-2">
                <FileList files={rows} onCancel={() => {}} onRemove={() => {}} onRetry={() => {}} />
                <FileList files={rows} treatment="fill" onCancel={() => {}} onRemove={() => {}} onRetry={() => {}} />
              </div>
            </ReferenceRow>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Every affordance combination"
        description="An affordance the caller did not wire does not exist — there is no disabled ghost. Each column below wires a different subset."
        code={`{/* all three */}
<FileList files={rows} onCancel={abort} onRemove={drop} onRetry={retry} />

{/* remove only — an uploading row then shows nothing, because ✕ is onCancel's */}
<FileList files={rows} onRemove={drop} />

{/* none — a read-only list */}
<FileList files={rows} />`}
      >
        <div className="grid w-full gap-6 lg:grid-cols-3">
          <ReferenceRow caption="onCancel + onRemove + onRetry">
            <FileList files={SAMPLE_ROWS} onCancel={() => {}} onRemove={() => {}} onRetry={() => {}} />
          </ReferenceRow>
          <ReferenceRow caption="onRemove only">
            <FileList files={SAMPLE_ROWS} onRemove={() => {}} />
          </ReferenceRow>
          <ReferenceRow caption="no callbacks">
            <FileList files={SAMPLE_ROWS} />
          </ReferenceRow>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The file glyph — extension → tone"
        description="Six buckets for the six semantic tones (`src/lib/color.ts`), so there is no new hue vocabulary. Anything unlisted, and any file with no type, is `neutral`. Pass `fileIcon` to replace the whole tile."
        code={`{/* the glyph reads the row's type when present and falls back to the NAME's
    extension — both "application/pdf" and "report.pdf" land on the same tone */}
<FileList
  files={[
    { id: "1", name: "contract.pdf", size: 102400, status: "complete", type: "application/pdf" },
    { id: "2", name: "notes.docx", size: 102400, status: "complete", type: "application/msword" },
    { id: "3", name: "budget.xlsx", size: 102400, status: "complete", type: "application/vnd.ms-excel" },
    { id: "4", name: "hero.png", size: 102400, status: "complete", type: "image/png" },
    { id: "5", name: "bundle.zip", size: 102400, status: "complete", type: "application/zip" },
    { id: "6", name: "installer.exe", size: 102400, status: "complete" },
  ]}
/>`}
      >
        <div className="w-full max-w-xl">
          <FileList files={GLYPH_SAMPLES} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="`formatFileSize` — public, so your rows match ours"
        description="It fixes the reference's two bugs: that one truncates (1,992,294 bytes prints as `1 MB`) and returns `0 KB` for zero. Ours rounds to a single decimal above KB and returns `0 B`; a negative or non-finite value returns `0 B` too, rather than `NaN undefined`."
        code={`import { formatFileSize } from "jenosize-ui";

formatFileSize(0);             // "0 B"    — the reference says "0 KB"
formatFileSize(999);           // "999 B"
formatFileSize(720_896);       // "704 KB" — no decimal below MB
formatFileSize(1_992_294);     // "1.9 MB" — the reference truncates to "1 MB"
formatFileSize(5_368_709_120); // "5 GB"
formatFileSize(-1);            // "0 B"    — the reference says "NaN undefined"`}
      >
        <Card variant="outlined" padding="none" className="w-full max-w-md overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary text-tertiary">
              <tr>
                <th className="px-4 py-2.5 font-medium">bytes</th>
                <th className="px-4 py-2.5 font-medium">formatFileSize</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_SAMPLES.map((bytes) => (
                <tr key={bytes} className="border-t border-secondary">
                  <td className="px-4 py-2.5 font-mono text-xs text-tertiary tabular-nums">{bytes.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2.5 font-medium text-secondary tabular-nums">{formatFileSize(bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </ExampleBlock>
      <LabelsBlock note={DROPZONE_LABELS_NOTE} code={DROPZONE_LABELS_CODE} />
    </div>
  );
}
