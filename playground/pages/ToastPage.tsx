import { Check, Download, RefreshCw, Rocket, Trash2 } from "lucide-react";
import * as React from "react";

import { Button, cn, Input, toast, type ToastActionConfig, type ToastOptions, type ToastPosition, type ToastType } from "../../src";
import { TOAST_PROVIDER_DEFAULTS, useToastConfig, type ToastProviderConfig } from "../toast-config";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared */

const TYPE_OPTIONS = [
  { value: "info", label: "Info" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
] as const;

const ROW = "flex flex-wrap items-center gap-3";

/** Mocked latency so the async stories have a real pending window to look at. */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

/* ---------------------------------------------------------------- shared shells */

/** Category heading that separates the story-first sections (exemplar: AvatarPage). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** One story = a live preview + the controls that drive it (+ note/code footer). */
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
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/** The muted "what the current selection means" line under a story playground. */
function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-fg-muted">{children}</p>;
}

/* ================================================================== */
/*  KITCHEN-SINK PLAYGROUND — a control for every option              */
/* ================================================================== */

type DurationMode = "default" | "custom" | "persistent";

const DURATION_MODE_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "custom", label: "Custom" },
  { value: "persistent", label: "Persistent" },
] as const;

/** `inherit` = leave `position` off the call; anything else overrides the provider. */
const TOAST_POSITION_OPTIONS = [
  { value: "inherit", label: "(provider default)" },
  { value: "top-left", label: "top-left" },
  { value: "top-center", label: "top-center" },
  { value: "top-right", label: "top-right" },
  { value: "bottom-left", label: "bottom-left" },
  { value: "bottom-center", label: "bottom-center" },
  { value: "bottom-right", label: "bottom-right" },
] as const;

type ToastCfg = {
  type: ToastType;
  title: string;
  description: string;
  withAction: boolean;
  actionLabel: string;
  actionHref: string; // empty = a button action; set = a real <a>
  position: ToastPosition | "inherit"; // "inherit" = omit `position` from the call
  durationMode: DurationMode;
  duration: string; // ms as text, used when durationMode === "custom"
  dedupeId: string; // empty = auto-generated id
  withOnClose: boolean;
};

function parseDuration(raw: string): number | undefined {
  const n = Number(raw);
  return raw.trim() !== "" && Number.isFinite(n) && n > 0 ? n : undefined;
}

/** The action for the current config — a link when `actionHref` is filled in. */
function toastAction(c: ToastCfg): ToastActionConfig {
  const label = c.actionLabel || "Undo";
  const href = c.actionHref.trim();
  return href ? { label, href } : { label, onClick: () => toast("Action pressed") };
}

/** Serialize the SAME config the Fire button enqueues, so preview and code can't drift. */
function buildToastCode(c: ToastCfg): string {
  const opts: string[] = [];
  if (c.description) opts.push(`  description: ${JSON.stringify(c.description)},`);
  if (c.withAction) {
    const label = JSON.stringify(c.actionLabel || "Undo");
    const href = c.actionHref.trim();
    opts.push(href ? `  action: { label: ${label}, href: ${JSON.stringify(href)} },` : `  action: { label: ${label}, onClick: () => {} },`);
  }
  if (c.position !== "inherit") opts.push(`  position: ${JSON.stringify(c.position)},`);
  if (c.durationMode === "persistent") opts.push(`  duration: Infinity,`);
  else if (c.durationMode === "custom" && parseDuration(c.duration) !== undefined) opts.push(`  duration: ${parseDuration(c.duration)},`);
  if (c.dedupeId.trim()) opts.push(`  id: ${JSON.stringify(c.dedupeId.trim())},`);
  if (c.withOnClose) opts.push(`  onClose: () => console.log("dismissed"),`);
  const title = JSON.stringify(c.title);
  if (opts.length === 0) return `toast.${c.type}(${title});`;
  return `toast.${c.type}(${title}, {\n${opts.join("\n")}\n});`;
}

function ToastPlayground() {
  const [cfg, setCfg] = React.useState<ToastCfg>({
    type: "success",
    title: "Changes saved",
    description: "Your profile was updated.",
    withAction: false,
    actionLabel: "Undo",
    actionHref: "",
    position: "inherit",
    durationMode: "default",
    duration: "10000",
    dedupeId: "",
    withOnClose: false,
  });
  const [closed, setClosed] = React.useState(0);

  function set<K extends keyof ToastCfg>(key: K, value: ToastCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function fire() {
    const options: ToastOptions = {};
    if (cfg.description) options.description = cfg.description;
    if (cfg.withAction) options.action = toastAction(cfg);
    if (cfg.durationMode === "persistent") options.duration = Infinity;
    else if (cfg.durationMode === "custom") {
      const ms = parseDuration(cfg.duration);
      if (ms !== undefined) options.duration = ms;
    }
    if (cfg.position !== "inherit") options.position = cfg.position;
    if (cfg.dedupeId.trim()) options.id = cfg.dedupeId.trim();
    if (cfg.withOnClose) options.onClose = () => setClosed((n) => n + 1);
    toast[cfg.type](cfg.title, options);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Toast playground</h3>
        <p className="text-sm text-fg-muted">Configure a toast, fire it from the button, and copy the exact imperative call.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-bg p-6">
          <Button onClick={fire}>Fire toast</Button>
          {cfg.withOnClose ? (
            <p className="text-sm text-fg-muted">
              onClose fired <span className="font-semibold text-fg">{closed}</span> time{closed === 1 ? "" : "s"}
            </p>
          ) : null}
        </div>

        <ControlPanel>
          <Field label="Type">
            <SegmentedControl aria-label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          </Field>
          <ControlTextInput label="Title" value={cfg.title} onChange={(v) => set("title", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} />
          <ControlToggle label="With action" checked={cfg.withAction} onChange={(v) => set("withAction", v)} />
          {cfg.withAction ? (
            <>
              <ControlTextInput label="Action label" value={cfg.actionLabel} onChange={(v) => set("actionLabel", v)} />
              <ControlTextInput
                label="Action href (blank = button)"
                value={cfg.actionHref}
                placeholder="/invoices/8412"
                onChange={(v) => set("actionHref", v)}
              />
            </>
          ) : null}
          <ControlSelect label="Position (this toast only)" value={cfg.position} options={TOAST_POSITION_OPTIONS} onChange={(v) => set("position", v)} />
          <Field label="Duration">
            <SegmentedControl aria-label="Duration" value={cfg.durationMode} options={DURATION_MODE_OPTIONS} onChange={(v) => set("durationMode", v)} />
          </Field>
          {cfg.durationMode === "custom" ? (
            <ControlTextInput label="Duration (ms)" value={cfg.duration} placeholder="10000" onChange={(v) => set("duration", v)} />
          ) : null}
          <ControlTextInput label="Dedupe id" value={cfg.dedupeId} placeholder="auto-generated" onChange={(v) => set("dedupeId", v)} />
          <ControlToggle label="With onClose" checked={cfg.withOnClose} onChange={(v) => set("withOnClose", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildToastCode(cfg)} />
    </section>
  );
}

/* ================================================================== */
/*  STORIES — Toast doing its actual job                              */
/* ================================================================== */

/* -------- Story 1: save-success flow (the hero) ----------------------------- */

const SAVE_CODE = `const [name, setName] = React.useState("Olivia Rhye");
const [saving, setSaving] = React.useState(false);

async function save() {
  const previous = name;           // keep the old value so Undo can restore it
  setSaving(true);
  await api.updateProfile({ name });
  setSaving(false);

  toast.success("Changes saved", {
    description: \`Your display name is now “\${name}”.\`,
    action: {
      label: "Undo",
      onClick: async () => {
        setName(previous);
        await api.updateProfile({ name: previous });
        toast("Change reverted", { description: \`Back to “\${previous}”.\` });
      },
    },
  });
}

<form onSubmit={(e) => { e.preventDefault(); void save(); }} className="flex flex-col gap-4">
  <Input label="Display name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
  <Button type="submit" loading={saving} showTextWhileLoading leading={<Check />}>
    Save changes
  </Button>
</form>`;

function ProfileSettingsCard() {
  const [name, setName] = React.useState("Olivia Rhye");
  const [saving, setSaving] = React.useState(false);

  async function save() {
    const previous = name;
    setSaving(true);
    await delay(700); // stands in for the real API call
    setSaving(false);

    toast.success("Changes saved", {
      description: `Your display name is now “${name}”.`,
      action: {
        label: "Undo",
        onClick: () => {
          setName(previous);
          toast("Change reverted", { description: `Back to “${previous}”.` });
        },
      },
    });
  }

  return (
    <form
      className="w-full max-w-sm rounded-xl border border-border bg-bg p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h4 className="text-sm font-semibold text-fg">Profile</h4>
      <p className="mt-1 text-sm text-fg-muted">This is how your name appears to your teammates.</p>
      <div className="mt-4 flex flex-col gap-4">
        <Input label="Display name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
        {/* data-hero-open: the gallery clicks this, waits for the portal, and shoots the
         *  live toast card — a toast's only meaningful visual. */}
        <Button data-hero-open="[data-slot=toast]" type="submit" loading={saving} showTextWhileLoading leading={<Check />}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

/* -------- Story 2: a failure that offers Retry ------------------------------ */

const RETRY_CODE = `const attempts = React.useRef(0);

function exportCsv() {
  attempts.current += 1;
  const failed = attempts.current === 1;  // your real request's outcome

  if (failed) {
    toast.error("Export failed", {
      description: "The report service timed out after 30s.",
      duration: Infinity,                 // a failure waits for the user
      action: { label: "Retry", onClick: exportCsv },
    });
    return;
  }

  // A download is a navigation, not a callback — give the action an href and it
  // renders a real <a>, so ⌘-click and the status bar behave as the user expects.
  toast.success("Export ready", {
    description: "transactions-2026-Q3.csv · 1.4 MB",
    action: { label: "Download", href: "/exports/transactions-2026-Q3.csv" },
  });
}

<Button variant="secondary" leading={<Download />} onClick={exportCsv}>
  Export CSV
</Button>`;

function ExportRowCard() {
  const attempts = React.useRef(0);

  const exportCsv = React.useCallback(() => {
    attempts.current += 1;
    const failed = attempts.current === 1;

    if (failed) {
      toast.error("Export failed", {
        description: "The report service timed out after 30s.",
        duration: Infinity,
        action: { label: "Retry", onClick: exportCsv },
      });
      return;
    }

    toast.success("Export ready", {
      // A download is a navigation — an href action renders a real <a>.
      description: "transactions-2026-Q3.csv · 1.4 MB",
      action: { label: "Download", href: "/exports/transactions-2026-Q3.csv" },
    });
  }, []);

  return (
    <div className="flex w-full max-w-md items-center justify-between gap-4 rounded-xl border border-border bg-bg p-5">
      <div className="min-w-0">
        <h4 className="text-sm font-semibold text-fg">Transactions</h4>
        <p className="mt-1 text-sm text-fg-muted">Q3 2026 · 8,412 rows</p>
      </div>
      <Button variant="secondary" leading={<Download />} onClick={exportCsv}>
        Export CSV
      </Button>
    </div>
  );
}

/* -------- Story 3: promise toast (loading → success | error) ---------------- */

type PromiseOutcome = "resolve" | "reject";
type PromiseSpeed = "fast" | "slow";

const PROMISE_OUTCOME_OPTIONS = [
  { value: "resolve", label: "Resolves" },
  { value: "reject", label: "Rejects" },
] as const;

const PROMISE_SPEED_OPTIONS = [
  { value: "fast", label: "Fast (0.8s)" },
  { value: "slow", label: "Slow (2.5s)" },
] as const;

const SPEED_MS: Record<PromiseSpeed, number> = { fast: 800, slow: 2500 };

/** Serialize the same helper the preview runs — the only variable is which branch fires. */
function buildPromiseCode(outcome: PromiseOutcome): string {
  return `// A promise toast: one card that starts pending and RESOLVES IN PLACE.
// toast.update keeps the same id, so the card never restacks or flickers.
function toastPromise(promise, messages) {
  const id = toast.info(messages.loading, { duration: Infinity });

  promise.then(
    (value) => toast.update(id, { type: "success", title: messages.success(value), duration: 5000 }),
    (error) => toast.update(id, {
      type: "error",
      title: messages.error(error),
      duration: Infinity,
      action: { label: "Retry", onClick: () => {} },
    }),
  );

  return promise;
}

// the call site — ${outcome === "resolve" ? "this deploy succeeds" : "this deploy fails"}
toastPromise(api.deploy("production"), {
  loading: "Deploying to production…",
  success: (build) => \`Deployed \${build.sha} to production\`,
  error: (e) => \`Deploy failed — \${e.message}\`,
});`;
}

function PromiseToastPlayground() {
  const [outcome, setOutcome] = React.useState<PromiseOutcome>("resolve");
  const [speed, setSpeed] = React.useState<PromiseSpeed>("slow");
  const [running, setRunning] = React.useState(false);

  async function deploy() {
    setRunning(true);
    const id = toast.info("Deploying to production…", { duration: Infinity });
    await delay(SPEED_MS[speed]);

    if (outcome === "resolve") {
      toast.update(id, { type: "success", title: "Deployed 4f21c9a to production", duration: 5000 });
    } else {
      toast.update(id, {
        type: "error",
        title: "Deploy failed — build step exited with code 1",
        duration: Infinity,
        action: { label: "Retry", onClick: () => void deploy() },
      });
    }
    setRunning(false);
  }

  return (
    <StoryPlayground
      title="Promise toast — loading → success | error"
      description="The pattern behind every async action: fire a persistent pending toast, keep its id, then resolve it IN PLACE. One card, one position in the stack, no flicker."
      preview={
        <Button loading={running} showTextWhileLoading leading={<Rocket />} onClick={() => void deploy()}>
          Deploy to production
        </Button>
      }
      controls={
        <>
          <Field label="Outcome">
            <SegmentedControl aria-label="Outcome" value={outcome} options={PROMISE_OUTCOME_OPTIONS} onChange={(v) => setOutcome(v)} />
          </Field>
          <Field label="Latency">
            <SegmentedControl aria-label="Latency" value={speed} options={PROMISE_SPEED_OPTIONS} onChange={(v) => setSpeed(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>
            {outcome === "resolve"
              ? `The pending card holds for ${SPEED_MS[speed] / 1000}s, then becomes a success that auto-dismisses after 5s.`
              : `The pending card holds for ${SPEED_MS[speed] / 1000}s, then becomes an assertively-announced error that stays up (duration: Infinity) with a Retry action.`}
          </Note>
          <CodeBlock code={buildPromiseCode(outcome)} />
        </div>
      }
    />
  );
}

/* ================================================================== */
/*  BEHAVIORAL — the rubric, each as its own interactive playground    */
/* ================================================================== */

/* -------- Loading & async transitions: update-in-place vs. a new toast ------ */

type TransitionCfg = { outcome: "success" | "error"; progress: boolean; inPlace: boolean };

function buildTransitionCode(c: TransitionCfg): string {
  const head = `// pending — persistent, because we don't know how long the work takes
const id = toast.info("Uploading Q3-report.pdf", {
  description: "0% of 4.2 MB",
  duration: Infinity,
});`;

  const ticks = c.progress
    ? `

// progress — the SAME card, re-described in place (no restack, no flicker)
toast.update(id, { description: "38% of 4.2 MB" });
toast.update(id, { description: "76% of 4.2 MB" });`
    : "";

  const resolveInPlace =
    c.outcome === "success"
      ? `

// resolve in place — type, title, description, action and duration all swap at once
toast.update(id, {
  type: "success",
  title: "Upload complete",
  description: "Saved to Shared/Finance.",
  action: { label: "View file", onClick: () => {} },
  duration: 5000,
});`
      : `

// resolve in place — an error is assertive and waits for the user
toast.update(id, {
  type: "error",
  title: "Upload failed",
  description: "The connection dropped at 76%.",
  action: { label: "Retry", onClick: () => {} },
  duration: Infinity,
});`;

  const resolveAsNew =
    c.outcome === "success"
      ? `

// resolve as a SEPARATE toast — the pending card leaves, a new one enters below it
toast.dismiss(id);
toast.success("Upload complete", {
  description: "Saved to Shared/Finance.",
  action: { label: "View file", onClick: () => {} },
});`
      : `

// resolve as a SEPARATE toast — the pending card leaves, a new one enters below it
toast.dismiss(id);
toast.error("Upload failed", {
  description: "The connection dropped at 76%.",
  action: { label: "Retry", onClick: () => {} },
  duration: Infinity,
});`;

  return head + ticks + (c.inPlace ? resolveInPlace : resolveAsNew);
}

function TransitionPlayground() {
  const [cfg, setCfg] = React.useState<TransitionCfg>({ outcome: "success", progress: true, inPlace: true });
  const [running, setRunning] = React.useState(false);
  const timers = React.useRef<ReturnType<typeof globalThis.setTimeout>[]>([]);

  React.useEffect(
    () => () => {
      for (const t of timers.current) globalThis.clearTimeout(t);
    },
    []
  );

  function set<K extends keyof TransitionCfg>(key: K, value: TransitionCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function run() {
    for (const t of timers.current) globalThis.clearTimeout(t);
    timers.current = [];
    setRunning(true);

    const id = toast.info("Uploading Q3-report.pdf", { description: "0% of 4.2 MB", duration: Infinity });

    if (cfg.progress) {
      timers.current.push(
        globalThis.setTimeout(() => toast.update(id, { description: "38% of 4.2 MB" }), 600),
        globalThis.setTimeout(() => toast.update(id, { description: "76% of 4.2 MB" }), 1200)
      );
    }

    timers.current.push(
      globalThis.setTimeout(
        () => {
          setRunning(false);
          const success = cfg.outcome === "success";
          const title = success ? "Upload complete" : "Upload failed";
          const description = success ? "Saved to Shared/Finance." : "The connection dropped at 76%.";
          const action = success ? { label: "View file", onClick: () => toast("Opening Q3-report.pdf…") } : { label: "Retry", onClick: () => run() };
          const duration = success ? 5000 : Infinity;

          if (cfg.inPlace) {
            toast.update(id, { type: success ? "success" : "error", title, description, action, duration });
          } else {
            toast.dismiss(id);
            toast[success ? "success" : "error"](title, { description, action, duration });
          }
        },
        cfg.progress ? 1900 : 1200
      )
    );
  }

  return (
    <StoryPlayground
      title="Loading & async transitions"
      description="An upload that starts as a persistent pending card and then resolves. Switch how it resolves — in place via toast.update, or as a separate toast — and watch the difference in the stack."
      preview={
        <Button loading={running} showTextWhileLoading onClick={run}>
          Upload Q3-report.pdf
        </Button>
      }
      controls={
        <>
          <Field label="Resolve as">
            <SegmentedControl
              aria-label="Resolve as"
              value={cfg.outcome}
              options={[
                { value: "success", label: "Success" },
                { value: "error", label: "Error" },
              ]}
              onChange={(v) => set("outcome", v)}
            />
          </Field>
          <ControlToggle label="Progress ticks" checked={cfg.progress} onChange={(v) => set("progress", v)} />
          <ControlToggle label="Resolve in place (toast.update)" checked={cfg.inPlace} onChange={(v) => set("inPlace", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>
            {cfg.inPlace
              ? "In place: the card keeps its id and its slot in the stack — the icon, text, action and timer swap under the reader's eye."
              : "As a separate toast: the pending card slides out and a fresh one enters. Two cards briefly coexist, and the new one starts at the bottom of the stack — which is why toast.update is the default advice."}
          </Note>
          <CodeBlock code={buildTransitionCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- Overflow: long content inside the fixed max-w-sm card ------------- */

type OverflowPreset = "titleOnly" | "short" | "longTitle" | "longDescription" | "unbrokenToken" | "longWithAction";

const OVERFLOW_OPTIONS = [
  { value: "short", label: "Short (baseline)" },
  { value: "titleOnly", label: "Title only (compact)" },
  { value: "longTitle", label: "Long title" },
  { value: "longDescription", label: "Long description" },
  { value: "unbrokenToken", label: "Unbroken filename" },
  { value: "longWithAction", label: "Long + action" },
] as const;

/** Single source for both the live toast and its code — preview and snippet can't drift. */
const OVERFLOW_CONTENT: Record<OverflowPreset, { type: ToastType; title: string; description?: string; action?: string; note: string }> = {
  titleOnly: {
    type: "success",
    title: "Copied to clipboard",
    note: "The compact shape — the only one shorter than the 36px icon circle, so the whole row (icon · title · close X) is vertically centered instead of top-aligned. Add a description or an action and it switches to top-aligned, keeping the icon on the first line.",
  },
  short: {
    type: "success",
    title: "Changes saved",
    description: "Your profile was updated.",
    note: "The baseline: one line of title, one of description. The card shrinks to its content — max-w-sm is a cap, not a fixed width.",
  },
  longTitle: {
    type: "warning",
    title: "Scheduled maintenance will interrupt background processing for all workspaces in the EU region this weekend",
    note: "The title wraps to as many lines as it needs. The text column is min-w-0, so it can never push the icon or the close button out of the card.",
  },
  longDescription: {
    type: "warning",
    title: "Scheduled maintenance",
    description:
      "Between Saturday 22:00 and Sunday 02:00 UTC, exports, webhooks, and scheduled reports will be queued instead of delivered. Queued work resumes automatically once maintenance completes. No action is required.",
    note: "A long description wraps under the title and the card just gets taller. Toast has no truncation — a message you can't finish reading is worse than a tall card.",
  },
  unbrokenToken: {
    type: "error",
    title: "Export failed",
    description: "quarterly-financial-consolidation-report-2026-Q3-final-revision-APPROVED-v14-DO-NOT-EDIT.xlsx",
    note: "An unbroken token (a filename, a URL, an id) has no space to wrap at — break-words splits it mid-token instead of blowing the card width.",
  },
  longWithAction: {
    type: "error",
    title: "We couldn't reach the sync service",
    description: "Your last three changes are queued locally and will upload as soon as the connection is back.",
    action: "Retry now",
    note: "The action sits under the text column, so it stays left-aligned and reachable no matter how many lines the message wrapped to.",
  },
};

function buildOverflowCode(preset: OverflowPreset, persistent: boolean): string {
  const c = OVERFLOW_CONTENT[preset];
  const opts: string[] = [];
  if (c.description) opts.push(`  description: ${JSON.stringify(c.description)},`);
  if (c.action) opts.push(`  action: { label: ${JSON.stringify(c.action)}, onClick: () => {} },`);
  if (persistent) opts.push(`  duration: Infinity,`);
  const title = JSON.stringify(c.title);
  if (opts.length === 0) return `toast.${c.type}(${title});`;
  return `toast.${c.type}(${title}, {\n${opts.join("\n")}\n});`;
}

function OverflowPlayground() {
  const [preset, setPreset] = React.useState<OverflowPreset>("longDescription");
  const [persistent, setPersistent] = React.useState(true);
  const content = OVERFLOW_CONTENT[preset];

  function fire() {
    const options: ToastOptions = {};
    if (content.description) options.description = content.description;
    if (content.action) options.action = { label: content.action, onClick: () => toast("Retrying…") };
    if (persistent) options.duration = Infinity;
    toast[content.type](content.title, options);
  }

  return (
    <StoryPlayground
      title="Overflow — long messages"
      description="The card is capped at max-w-sm and never truncates. Fire each content shape and watch how the text column wraps inside that fixed width."
      preview={<Button variant="secondary" onClick={fire}>{`Fire the “${OVERFLOW_OPTIONS.find((o) => o.value === preset)?.label}” toast`}</Button>}
      controls={
        <>
          <ControlSelect label="Content" value={preset} options={OVERFLOW_OPTIONS} onChange={(v) => setPreset(v)} />
          <ControlToggle label="Persistent (so you can read it)" checked={persistent} onChange={(v) => setPersistent(v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>{content.note}</Note>
          <CodeBlock code={buildOverflowCode(preset, persistent)} />
        </div>
      }
    />
  );
}

/* -------- Stacking & quantity: 1 vs many, the limit, the fan-out ----------- */

type StackCfg = { count: number; stagger: boolean; mixed: boolean };

const COUNT_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "5", label: "5" },
  { value: "8", label: "8" },
] as const;

const STACK_STEPS = [
  "Deploy queued",
  "Building project",
  "Running tests",
  "Uploading assets",
  "Invalidating CDN",
  "Warming caches",
  "Health check",
  "Deploy finished",
];
const STACK_TYPES: ToastType[] = ["info", "success", "warning", "error"];

function buildStackCode(c: StackCfg): string {
  const steps = STACK_STEPS.slice(0, c.count);
  const list = steps.map((s) => `  ${JSON.stringify(s)},`).join("\n");
  const call = c.mixed
    ? `toast[["info", "success", "warning", "error"][i % 4]](step, { description: \`Step \${i + 1} of \${steps.length}.\` })`
    : `toast.info(step, { description: \`Step \${i + 1} of \${steps.length}.\` })`;

  const head = `const steps = [\n${list}\n];\n\n`;

  if (!c.stagger) {
    return `${head}// fired in one tick — the provider keeps "limit" (3 by default) visible and collapses the rest\nsteps.forEach((step, i) => ${call});`;
  }
  return `${head}// staggered — each toast enters 400ms after the previous one\nsteps.forEach((step, i) => {\n  setTimeout(() => ${call}, i * 400);\n});`;
}

function StackingPlayground() {
  const [cfg, setCfg] = React.useState<StackCfg>({ count: 5, stagger: false, mixed: false });
  const timers = React.useRef<ReturnType<typeof globalThis.setTimeout>[]>([]);

  React.useEffect(
    () => () => {
      for (const t of timers.current) globalThis.clearTimeout(t);
    },
    []
  );

  function set<K extends keyof StackCfg>(key: K, value: StackCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function fire() {
    const steps = STACK_STEPS.slice(0, cfg.count);
    for (const [i, step] of steps.entries()) {
      const type = cfg.mixed ? (STACK_TYPES[i % STACK_TYPES.length] as ToastType) : "info";
      const show = () => toast[type](step, { description: `Step ${i + 1} of ${steps.length}.` });
      if (cfg.stagger) timers.current.push(globalThis.setTimeout(show, i * 400));
      else show();
    }
  }

  return (
    <StoryPlayground
      title="Stacking & quantity"
      description="ToastProvider renders at most limit cards (3 by default); everything past it is held back. Stacked — the default, and what this story assumes — collapses them into one pile: hover or focus it to fan it out, then move away to let it collapse again. Change limit or turn stacking off in the ToastProvider playground below."
      preview={
        <>
          <Button variant="secondary" onClick={fire}>
            Fire {cfg.count} toast{cfg.count === 1 ? "" : "s"}
          </Button>
          <Button variant="tertiary" onClick={() => toast.dismiss()}>
            Clear the stack
          </Button>
        </>
      }
      controls={
        <>
          <ControlSelect label="How many" value={String(cfg.count)} options={COUNT_OPTIONS} onChange={(v) => set("count", Number(v))} />
          <ControlToggle label="Stagger by 400ms" checked={cfg.stagger} onChange={(v) => set("stagger", v)} />
          <ControlToggle label="Mixed types" checked={cfg.mixed} onChange={(v) => set("mixed", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>
            {cfg.count <= 3
              ? `${cfg.count} toast${cfg.count === 1 ? "" : "s"} — under the limit, so every card is fully visible, newest in front and the stack growing away from the anchored edge.`
              : `${cfg.count} toasts — only 3 are visible; the other ${cfg.count - 3} are held behind them at reduced scale. ${
                  cfg.stagger
                    ? "Staggered, the earlier ones start expiring while the later ones are still arriving."
                    : "Fired in one tick, they all enter together."
                }`}
          </Note>
          <CodeBlock code={buildStackCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- Auto-dismiss: the timer, the pause, and every dismissal path ----- */

type DismissCfg = { duration: string; withAction: boolean };

const DISMISS_DURATION_OPTIONS = [
  { value: "2000", label: "2 seconds" },
  { value: "5000", label: "5 seconds (provider default)" },
  { value: "10000", label: "10 seconds" },
  { value: "Infinity", label: "Never (duration: Infinity)" },
] as const;

function buildDismissCode(c: DismissCfg): string {
  const opts = [`  description: "Hover the card to freeze its timer.",`];
  if (c.withAction) opts.push(`  action: { label: "Undo", onClick: () => {} },`);
  if (c.duration === "Infinity") opts.push(`  duration: Infinity,`);
  else if (c.duration !== "5000") opts.push(`  duration: ${c.duration},`);
  opts.push(`  onClose: () => console.log("dismissed"),   // timeout, swipe, action, or the X`);
  return `toast.info("Watch the timer", {\n${opts.join("\n")}\n});`;
}

function AutoDismissPlayground() {
  const [cfg, setCfg] = React.useState<DismissCfg>({ duration: "5000", withAction: false });
  const [open, setOpen] = React.useState(0);
  const [closed, setClosed] = React.useState(0);

  function set<K extends keyof DismissCfg>(key: K, value: DismissCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function fire() {
    const options: ToastOptions = {
      description: "Hover the card to freeze its timer.",
      onClose: () => {
        setOpen((n) => Math.max(0, n - 1));
        setClosed((n) => n + 1);
      },
    };
    if (cfg.withAction) options.action = { label: "Undo", onClick: () => toast("Undone") };
    options.duration = cfg.duration === "Infinity" ? Infinity : Number(cfg.duration);

    setOpen((n) => n + 1);
    toast.info("Watch the timer", options);
  }

  return (
    <StoryPlayground
      title="Auto-dismiss & pause on hover"
      description="Every toast carries its own timer. Hovering (or keyboard-focusing) the stack pauses every timer until the pointer leaves — so a message can't expire while it's being read."
      preview={
        <>
          <Button variant="secondary" onClick={fire}>
            Fire a {cfg.duration === "Infinity" ? "persistent" : `${Number(cfg.duration) / 1000}s`} toast
          </Button>
          <p className="text-sm text-fg-muted">
            open: <span className="font-semibold text-fg">{open}</span> · onClose fired: <span className="font-semibold text-fg">{closed}</span>
          </p>
        </>
      }
      controls={
        <>
          <ControlSelect label="Duration" value={cfg.duration} options={DISMISS_DURATION_OPTIONS} onChange={(v) => set("duration", v)} />
          <ControlToggle label="With action" checked={cfg.withAction} onChange={(v) => set("withAction", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>
            {cfg.duration === "Infinity"
              ? "Persistent: the timer never starts. The only ways out are the X, a swipe off the anchored edge, Esc while the viewport is focused, the action button, or toast.dismiss()."
              : `The card dismisses itself after ${Number(cfg.duration) / 1000}s. Hold the pointer over it and the counter above stops moving; leave and the timer resumes.`}{" "}
            {cfg.withAction ? "Pressing the action runs its onClick and then dismisses the toast — which also counts as an onClose." : ""}
          </Note>
          <CodeBlock code={buildDismissCode(cfg)} />
        </div>
      }
    />
  );
}

/* ================================================================== */
/*  THE FAMILY — ToastProvider, the one sibling component             */
/* ================================================================== */

const POSITION_OPTIONS = [
  { value: "top-left", label: "top-left" },
  { value: "top-center", label: "top-center" },
  { value: "top-right", label: "top-right (default)" },
  { value: "bottom-left", label: "bottom-left" },
  { value: "bottom-center", label: "bottom-center" },
  { value: "bottom-right", label: "bottom-right" },
] as const;

const LIMIT_OPTIONS = [
  { value: "1", label: "1 — one at a time" },
  { value: "2", label: "2" },
  { value: "3", label: "3 (default)" },
  { value: "5", label: "5" },
  { value: "8", label: "8" },
] as const;

const PROVIDER_DURATION_OPTIONS = [
  { value: "3000", label: "3 seconds" },
  { value: "5000", label: "5 seconds (default)" },
  { value: "8000", label: "8 seconds" },
  { value: "20000", label: "20 seconds" },
] as const;

/** Serialize only what differs from the defaults — the copy-pasteable mount. */
function buildProviderCode(c: ToastProviderConfig): string {
  const props: string[] = [];
  if (c.position !== TOAST_PROVIDER_DEFAULTS.position) props.push(`  position="${c.position}"`);
  if (!c.stacked) props.push(`  stacked={false}`);
  if (c.limit !== TOAST_PROVIDER_DEFAULTS.limit) props.push(`  limit={${c.limit}}`);
  if (c.duration !== TOAST_PROVIDER_DEFAULTS.duration) props.push(`  duration={${c.duration}}`);
  const head = "// app root — mount exactly once; every toast() call feeds this one viewport";
  if (props.length === 0) return `${head}\n<ToastProvider />`;
  return `${head}\n<ToastProvider\n${props.join("\n")}\n/>`;
}

const PROVIDER_STEPS: { title: string; description: string; type: ToastType }[] = [
  { title: "Deploy queued", description: "Waiting for a runner.", type: "info" },
  { title: "Tests passed", description: "312 specs, 0 failures.", type: "success" },
  { title: "Bundle size grew", description: "+18 KB over the budget.", type: "warning" },
  { title: "Health check failed", description: "2 of 3 replicas are unhealthy.", type: "error" },
  { title: "Deploy finished", description: "Live in eu-west-1.", type: "success" },
];

/** Fire the first `count` deploy steps — the sample traffic for the provider demo. */
function fireProviderSteps(count: number) {
  for (const step of PROVIDER_STEPS.slice(0, count)) {
    toast[step.type](step.title, { description: step.description });
  }
}

function ProviderPlayground() {
  const { config, set, reset } = useToastConfig();

  // The provider config is APP state (one provider, mounted in App.tsx), so leaving
  // this page must not strand the rest of the playground at bottom-center/20s.
  React.useEffect(() => reset, [reset]);

  return (
    <StoryPlayground
      title="ToastProvider playground"
      description="The provider owns the app-wide defaults: where the viewport sits, whether cards collapse into a stack, how many render at once, and the auto-dismiss. These controls drive the real provider mounted in this playground's App — fire a few toasts and watch the whole system move. (A single toast can still override position and duration; the kitchen sink at the top does both.)"
      preview={
        <>
          <div className={ROW}>
            <Button variant="secondary" onClick={() => fireProviderSteps(1)}>
              Fire 1
            </Button>
            <Button variant="secondary" onClick={() => fireProviderSteps(3)}>
              Fire 3
            </Button>
            <Button variant="secondary" onClick={() => fireProviderSteps(5)}>
              Fire 5
            </Button>
            <Button variant="tertiary" onClick={() => toast.dismiss()}>
              Clear
            </Button>
          </div>
          <p className="max-w-xs text-center text-sm text-fg-muted">
            Now at <span className="font-semibold text-fg">{config.position}</span> · {config.stacked ? "stacked" : "plain list"} · up to{" "}
            <span className="font-semibold text-fg">{config.limit}</span> at once
          </p>
        </>
      }
      controls={
        <>
          <ControlSelect label="Position" value={config.position} options={POSITION_OPTIONS} onChange={(v) => set("position", v)} />
          <ControlToggle label="Stacked (collapse into a stack)" checked={config.stacked} onChange={(v) => set("stacked", v)} />
          <ControlSelect label="Limit (visible at once)" value={String(config.limit)} options={LIMIT_OPTIONS} onChange={(v) => set("limit", Number(v))} />
          <ControlSelect
            label="Default duration"
            value={String(config.duration)}
            options={PROVIDER_DURATION_OPTIONS}
            onChange={(v) => set("duration", Number(v))}
          />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <Note>
            {config.stacked
              ? `Stacked: the newest card sits in front and the rest peek out ${config.position.startsWith("top") ? "below" : "above"} it at reduced scale — hover or focus the stack to fan it out. Anything past limit=${config.limit} is held back entirely.`
              : `Unstacked: every visible card is laid out in a plain list, all readable at once — nothing overlaps and there is nothing to hover open. limit=${config.limit} is what bounds the list's length.`}{" "}
            Cards enter and leave{" "}
            {config.position.endsWith("center")
              ? `through the ${config.position.startsWith("top") ? "top" : "bottom"} edge, and swipe that way to dismiss`
              : `from the ${config.position.endsWith("left") ? "left" : "right"}, and swipe that way to dismiss`}
            .
          </Note>
          <CodeBlock code={buildProviderCode(config)} />
        </div>
      }
    />
  );
}

/* ================================================================== */
/*  REFERENCE — the exhaustive matrix                                 */
/* ================================================================== */

const showInfo = () => toast.info("Heads up", { description: "A neutral, informational message." });
const showSuccess = () => toast.success("Changes saved", { description: "Your profile was updated." });
const showWarning = () => toast.warning("Storage almost full", { description: "You have used 90% of your quota." });
const showError = () => toast.error("Upload failed", { description: "The file exceeds the 25 MB limit." });

const TYPES_CODE = `// info — the neutral default (a bare toast() is the same intent)
toast.info("Heads up", { description: "A neutral, informational message." });

// success
toast.success("Changes saved", { description: "Your profile was updated." });

// warning — announced assertively
toast.warning("Storage almost full", { description: "You have used 90% of your quota." });

// error — announced assertively
toast.error("Upload failed", { description: "The file exceeds the 25 MB limit." });`;

const showTitleOnly = () => toast("Copied to clipboard");
const showWithDescription = () => toast.success("Invitation sent", { description: "olivia@untitledui.com will receive an email shortly." });
const showWithBoth = () =>
  toast.success("Invitation sent", {
    description: "olivia@untitledui.com will receive an email shortly.",
    action: { label: "Resend", onClick: () => toast("Invitation resent") },
  });

const CONTENT_CODE = `// title only — the most common shape; a bare toast() defaults to info
toast("Copied to clipboard");

// title + description
toast.success("Invitation sent", {
  description: "olivia@untitledui.com will receive an email shortly.",
});

// title + description + action
toast.success("Invitation sent", {
  description: "olivia@untitledui.com will receive an email shortly.",
  action: { label: "Resend", onClick: () => {} },
});`;

const showUndoAction = () => toast("Message archived", { action: { label: "Undo", onClick: () => toast.success("Restored to inbox") } });
const showErrorRetry = () =>
  toast.error("Upload failed", {
    description: "The file exceeds the 25 MB limit.",
    action: { label: "Retry", onClick: () => toast.info("Retrying upload…") },
  });
const showDestructiveUndo = () =>
  toast("Project deleted", {
    description: "“Untitled UI Kit” was moved to trash.",
    duration: 10_000,
    action: { label: "Undo", onClick: () => toast.success("Project restored") },
  });
const showLinkAction = () =>
  toast.success("Invoice paid", {
    description: "USD 2,400.00 · receipt #8412",
    action: { label: "View invoice", href: "#/components/toast" },
  });
const showExternalLinkAction = () =>
  toast.info("Base UI released 1.7", {
    description: "The toast primitive gained anchored positioning.",
    action: { label: "Read the changelog", href: "https://base-ui.com", target: "_blank" },
  });

const ACTION_CODE = `// undo — the action runs onClick, then dismisses the toast
toast("Message archived", {
  action: { label: "Undo", onClick: () => toast.success("Restored to inbox") },
});

// error + retry — the action can itself fire another toast
toast.error("Upload failed", {
  description: "The file exceeds the 25 MB limit.",
  action: { label: "Retry", onClick: () => toast.info("Retrying upload…") },
});

// destructive undo — give the user longer than the 5s default to catch it
toast("Project deleted", {
  description: "“Untitled UI Kit” was moved to trash.",
  duration: 10_000,
  action: { label: "Undo", onClick: () => toast.success("Project restored") },
});

// href — a REAL <a>, so ⌘-click / middle-click / the status bar all work
toast.success("Invoice paid", {
  description: "USD 2,400.00 · receipt #8412",
  action: { label: "View invoice", href: "/invoices/8412" },
});

// external link — target="_blank" defaults rel to "noreferrer"
toast.info("Base UI released 1.7", {
  description: "The toast primitive gained anchored positioning.",
  action: { label: "Read the changelog", href: "https://base-ui.com", target: "_blank" },
});`;

const showDefaultDuration = () => toast.info("Default duration", { description: "Auto-dismisses after 5 seconds." });
const showCustomDuration = () => toast.info("Custom duration", { description: "Auto-dismisses after 10 seconds.", duration: 10_000 });
const showPersistent = () => toast.warning("Sync paused", { description: "Reconnect to resume syncing.", duration: Infinity });

const DURATION_CODE = `// default — auto-dismisses after the provider's 5 seconds
toast.info("Default duration", { description: "Auto-dismisses after 5 seconds." });

// custom — a per-toast duration (ms) overrides the provider default
toast.info("Custom duration", { description: "Auto-dismisses after 10 seconds.", duration: 10_000 });

// persistent — stays until the user dismisses it (the X, swipe, or Esc)
toast.warning("Sync paused", {
  description: "Reconnect to resume syncing.",
  duration: Infinity,
});`;

const UPDATE_CODE = `// fire a persistent "pending" toast — keep the id it returns
const id = toast.info("Syncing your data…", {
  description: "This may take a moment.",
  duration: Infinity,
});

// later — resolve it IN PLACE: type, title, description, and duration all swap
toast.update(id, {
  type: "success",
  title: "Sync complete",
  description: "Everything is up to date.",
  duration: 5000,
});`;

function UpdateDemo() {
  const idRef = React.useRef<string | null>(null);

  const start = () => {
    idRef.current = toast.info("Syncing your data…", { description: "This may take a moment.", duration: Infinity });
  };

  const resolve = () => {
    if (idRef.current === null) {
      toast.warning("Start the sync first", { description: "Click Start sync to create a toast to update." });
      return;
    }
    toast.update(idRef.current, { type: "success", title: "Sync complete", description: "Everything is up to date.", duration: 5000 });
    idRef.current = null;
  };

  return (
    <div className={ROW}>
      <Button variant="secondary" onClick={start}>
        Start sync
      </Button>
      <Button onClick={resolve}>Resolve to success</Button>
    </div>
  );
}

const DISMISS_CODE = `// every enqueue returns an id — keep the first
const first = toast.info("First reminder", {
  description: "These three stay until you dismiss them.",
  duration: Infinity,
});
toast.success("Second reminder", { duration: Infinity });
toast.warning("Third reminder", { duration: Infinity });

// dismiss just that one
toast.dismiss(first);

// dismiss every visible toast
toast.dismiss();`;

function DismissDemo() {
  const firstIdRef = React.useRef<string | null>(null);

  const fireBatch = () => {
    firstIdRef.current = toast.info("First reminder", { description: "These three stay until you dismiss them.", duration: Infinity });
    toast.success("Second reminder", { duration: Infinity });
    toast.warning("Third reminder", { duration: Infinity });
  };

  const dismissFirst = () => {
    if (firstIdRef.current === null) {
      toast.warning("Fire the toasts first", { description: "There is no first toast to dismiss yet." });
      return;
    }
    toast.dismiss(firstIdRef.current);
    firstIdRef.current = null;
  };

  return (
    <div className={ROW}>
      <Button variant="secondary" onClick={fireBatch}>
        Fire three toasts
      </Button>
      <Button variant="secondary" onClick={dismissFirst}>
        Dismiss first only
      </Button>
      <Button color="error" leading={<Trash2 />} onClick={() => toast.dismiss()}>
        Dismiss all
      </Button>
    </div>
  );
}

const showDedupe = () => toast.info("Autosaved", { id: "autosave", description: "Same id — the second call replaces, not stacks." });

const EDGE_CODE = `// dedupe — firing the same id again REPLACES the live toast instead of stacking a duplicate
toast.info("Autosaved", {
  id: "autosave",
  description: "Same id — the second call replaces, not stacks.",
});

// onClose — observe every dismissal (timeout, swipe, action, or the X)
toast.info("Watch the counter", {
  description: "onClose fires on timeout, swipe, action, or the X.",
  duration: 3000,
  onClose: () => console.log("toast closed"),
});`;

function OnCloseDemo() {
  const [closed, setClosed] = React.useState(0);

  const fire = () =>
    toast.info("Watch the counter", {
      description: "onClose fires on timeout, swipe, action, or the X.",
      duration: 3000,
      onClose: () => setClosed((n) => n + 1),
    });

  return (
    <div className={ROW}>
      <Button variant="secondary" leading={<RefreshCw />} onClick={fire}>
        Fire with onClose
      </Button>
      <span className="text-sm text-fg-muted">
        onClose fired: <span className="font-semibold text-fg">{closed}</span> time{closed === 1 ? "" : "s"}
      </span>
    </div>
  );
}

const KEYBOARD_CODE = `// two persistent cards — press F6 to focus the viewport, then arrows / Tab move, Esc dismisses
toast.info("First card", {
  description: "Press F6 to focus the toast viewport.",
  duration: Infinity,
});

toast.success("Second card", {
  description: "Arrow keys move between cards; Esc dismisses.",
  duration: Infinity,
});`;

const fireKeyboardPair = () => {
  toast.info("First card", { description: "Press F6 to focus the toast viewport.", duration: Infinity });
  toast.success("Second card", { description: "Arrow keys move between cards; Esc dismisses.", duration: Infinity });
};

/** All six anchors at a glance — where the viewport sits and which way the stack grows. */
function PositionDiagram() {
  const cells: { position: string; box: string; label: string }[] = [
    { position: "top-left", box: "top-11 left-3 items-start", label: "grows ↓" },
    { position: "top-center", box: "top-11 left-1/2 -translate-x-1/2 items-center", label: "grows ↓" },
    { position: "top-right", box: "top-11 right-3 items-end", label: "grows ↓ · default" },
    { position: "bottom-left", box: "bottom-3 left-3 items-start", label: "grows ↑" },
    { position: "bottom-center", box: "bottom-3 left-1/2 -translate-x-1/2 items-center", label: "grows ↑" },
    { position: "bottom-right", box: "bottom-3 right-3 items-end", label: "grows ↑" },
  ];
  return (
    <div className="relative h-64 w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-bg-subtle">
      <div className="absolute inset-x-0 top-0 flex h-8 items-center gap-1.5 border-b border-border bg-bg px-3">
        <span className="size-2 rounded-full bg-bg-muted" />
        <span className="size-2 rounded-full bg-bg-muted" />
        <span className="size-2 rounded-full bg-bg-muted" />
        <span className="ml-2 text-xs text-fg-subtle">your app — one viewport, six places it can live</span>
      </div>
      {cells.map((cell) => (
        <div key={cell.position} className={cn("absolute flex w-40 flex-col gap-0.5 rounded-lg border border-dashed border-border-brand bg-bg p-2", cell.box)}>
          <span className="text-xs font-semibold text-fg">{cell.position}</span>
          <span className="text-[11px] text-fg-muted">{cell.label}</span>
        </div>
      ))}
    </div>
  );
}

const POSITION_CODE = `// Position is a PROVIDER prop — it sets where notifications appear app-wide, so a
// user learns one place to look.
<ToastProvider position="top-right" />     {/* default */}
<ToastProvider position="top-center" />
<ToastProvider position="top-left" />
<ToastProvider position="bottom-right" />
<ToastProvider position="bottom-center" />
<ToastProvider position="bottom-left" />

// The value drives everything positional: top-* stacks grow DOWNWARD and bottom-*
// grow UPWARD, side anchors slide in from their own edge (and swipe that way to
// dismiss) while centered ones slide through the top/bottom edge.

// className stays the layout-only nudge — e.g. clear a fixed 64px app header:
<ToastProvider position="top-right" className="top-20" />

// A single toast can override it the same way duration overrides the provider's
// default. The override gets its OWN viewport region (own stack, own hover state),
// mounted on first use — so use it for the exception, not the rule.
toast.error("Render farm offline", { position: "bottom-left" });`;

const PROVIDER_CODE = `// app root — mount exactly once
<ToastProvider
  position="bottom-right" // which edge the single viewport occupies
  stacked={false}         // plain list instead of an overlapping stack
  limit={5}               // how many render at once
  duration={8000}         // default auto-dismiss (ms); per-toast duration overrides it
  className="top-20"      // layout/offset only — e.g. clear a fixed app header
/>`;

/* ---------------------------------------------------------------- page */

export function ToastPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Toast"
        description="Imperative, auto-dismissing notifications with four feedback types, an optional button-or-link action, and a single viewport you anchor once (six positions, stacked or a plain list). There is no element to render — fire them from anywhere via the toast() facade."
        importLine={'import { toast } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <ToastPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="Toast doing real work — confirming an action, recovering from a failure, and narrating an async task from start to finish."
      />

      <ExampleBlock
        hero
        title="Save a settings form"
        description="The most common toast in any app: a form submits, the page stays where it is, and a success toast confirms it — with an Undo action that puts the old value back. Edit the name and save."
        code={SAVE_CODE}
        align="center"
      >
        <ProfileSettingsCard />
      </ExampleBlock>

      <ExampleBlock
        title="A failure that offers Retry"
        description="An error toast is the one place a toast may outlive the reader's glance: it is announced assertively, it stays up (duration: Infinity), and it carries the recovery right on the card. The first export fails and its Retry action is a callback; the retry succeeds and its Download action is an href, so that one is a real link."
        code={RETRY_CODE}
        align="center"
      >
        <ExportRowCard />
      </ExampleBlock>

      <PromiseToastPlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a button grid never shows: the pending window, a message too long for the card, a burst of them at once, and the timer that decides when they leave."
      />

      <TransitionPlayground />

      <OverflowPlayground />

      <StackingPlayground />

      <AutoDismissPlayground />

      <ExampleBlock
        title="Keyboard & focus"
        description="Fire the two persistent cards, then press F6 to focus the toast viewport: arrow keys (or Tab) move between the card, its action, and its close button — each shows the 2px focus outline — and Esc dismisses. Keyboard focus also pauses the auto-dismiss timers, exactly like hover."
        code={KEYBOARD_CODE}
      >
        <div className={ROW}>
          <Button variant="secondary" onClick={fireKeyboardPair}>
            Fire two persistent toasts
          </Button>
        </div>
      </ExampleBlock>

      {/* ============================== THE FAMILY ====================================== */}
      <Category
        title="The Toast family"
        description="ToastProvider is the one sibling component — the app-wide half of the API. Its controls below drive the real provider this playground is mounted with."
      />

      <ProviderPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every type, every content shape, every option on ToastOptions, and the facade's update/dismiss methods. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Types"
        description="Four feedback intents — each sets the leading icon and its soft-tinted circle. warning and error are announced assertively (aria-live), info and success politely. A plain toast() defaults to info."
        code={TYPES_CODE}
      >
        <div className={ROW}>
          <Button variant="secondary" onClick={showInfo}>
            Info
          </Button>
          <Button variant="secondary" onClick={showSuccess}>
            Success
          </Button>
          <Button variant="secondary" onClick={showWarning}>
            Warning
          </Button>
          <Button variant="secondary" onClick={showError}>
            Error
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Content shapes"
        description="Title is the only required field; description and action stack under it in the text column."
        code={CONTENT_CODE}
      >
        <div className={ROW}>
          <Button variant="secondary" onClick={showTitleOnly}>
            Title only
          </Button>
          <Button variant="secondary" onClick={showWithDescription}>
            + description
          </Button>
          <Button variant="secondary" onClick={showWithBoth}>
            + action
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With action"
        description="A single action button on the link-button recipe (semibold, brand, one step darker on hover); clicking it runs onClick and then dismisses the toast."
        code={ACTION_CODE}
      >
        <div className={ROW}>
          <Button variant="secondary" onClick={showUndoAction}>
            Undo
          </Button>
          <Button variant="secondary" onClick={showErrorRetry}>
            Error + retry
          </Button>
          <Button variant="secondary" onClick={showDestructiveUndo}>
            Destructive undo (10s)
          </Button>
          <Button variant="secondary" onClick={showLinkAction}>
            Link action (href)
          </Button>
          <Button variant="secondary" onClick={showExternalLinkAction}>
            External link (_blank)
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Duration & persistence"
        description="Auto-dismiss defaults to the provider's 5 seconds; a per-toast duration overrides it. duration: Infinity keeps the toast up until the user dismisses it (the X, a swipe off the anchored edge, or Esc while the viewport is focused)."
        code={DURATION_CODE}
      >
        <div className={ROW}>
          <Button variant="secondary" onClick={showDefaultDuration}>
            Default (5s)
          </Button>
          <Button variant="secondary" onClick={showCustomDuration}>
            Custom (10s)
          </Button>
          <Button variant="secondary" onClick={showPersistent}>
            Persistent (Infinity)
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="toast.update"
        description="Fire a persistent “pending” toast with a known id, then update it in place. Only the keys you pass are replaced — a partial update leaves the rest of the card alone."
        code={UPDATE_CODE}
      >
        <UpdateDemo />
      </ExampleBlock>

      <ExampleBlock
        title="toast.dismiss"
        description="toast.dismiss(id) clears one toast — every enqueue returns its id; toast.dismiss() with no argument clears them all."
        code={DISMISS_CODE}
      >
        <DismissDemo />
      </ExampleBlock>

      <ExampleBlock
        title="id (dedupe) & onClose"
        description="A caller-supplied id dedupes: firing { id: 'autosave' } again replaces the live toast instead of stacking a duplicate — click it twice. onClose observes every dismissal path."
        code={EDGE_CODE}
      >
        <div className="flex flex-col gap-4">
          <div className={ROW}>
            <Button variant="secondary" onClick={showDedupe}>
              Dedupe via id (click twice)
            </Button>
          </div>
          <OnCloseDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Position — all six anchors"
        description="position on ToastProvider sets where notifications appear app-wide; a single toast can override it (ToastOptions.position) and gets its own viewport region. Drive the app-wide value in the ToastProvider playground above, and the per-toast override in the kitchen sink at the top."
        code={POSITION_CODE}
        align="center"
      >
        <PositionDiagram />
      </ExampleBlock>

      <ExampleBlock
        title="Provider configuration"
        description="Every ToastProvider prop in one mount. position and stacked are visual; limit bounds how many render at once (limit={1} is one-at-a-time); duration is the default auto-dismiss that a per-toast duration overrides; className stays layout-only."
        code={PROVIDER_CODE}
      >
        <CodeBlock code={PROVIDER_CODE} />
      </ExampleBlock>
    </div>
  );
}
