import * as React from "react";

import { Button, toast, type ToastOptions, type ToastType } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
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

/* ---------------------------------------------------------------- example handlers
 * Module-level so the example JSX stays short. Each fires a real toast on click. */

const showInfo = () => toast.info("Heads up", { description: "A neutral, informational message." });
const showSuccess = () => toast.success("Changes saved", { description: "Your profile was updated." });
const showWarning = () => toast.warning("Storage almost full", { description: "You have used 90% of your quota." });
const showError = () => toast.error("Upload failed", { description: "The file exceeds the 25 MB limit." });

// Content shapes.
const showTitleOnly = () => toast("Copied to clipboard");
const showWithDescription = () =>
  toast.success("Invitation sent", {
    description: "olivia@untitledui.com will receive an email shortly.",
  });
const showLongText = () =>
  toast.warning("Scheduled maintenance will interrupt background processing for all workspaces in the EU region this weekend", {
    description:
      "Between Saturday 22:00 and Sunday 02:00 UTC, exports, webhooks, and scheduled reports will be queued instead of delivered. " +
      "Queued work resumes automatically once maintenance completes. No action is required.",
    duration: Infinity,
  });

// Actions.
const showUndoAction = () =>
  toast("Message archived", {
    action: { label: "Undo", onClick: () => toast.success("Restored to inbox") },
  });
const showErrorRetry = () =>
  toast.error("Upload failed", {
    description: "The file exceeds the 25 MB limit.",
    action: { label: "Retry", onClick: () => toast.info("Retrying upload…") },
  });

// Duration & persistence.
const showDefaultDuration = () => toast.info("Default duration", { description: "Auto-dismisses after 5 seconds." });
const showCustomDuration = () => toast.info("Custom duration", { description: "Auto-dismisses after 10 seconds.", duration: 10_000 });
const showPersistent = () =>
  toast.warning("Sync paused", {
    description: "Reconnect to resume syncing.",
    duration: Infinity,
  });

// Stacking / keyboard.
const STACK_MESSAGES = ["Deploy queued", "Building project", "Running tests", "Uploading assets", "Deploy finished"];

const fireStack = () => {
  for (const [i, message] of STACK_MESSAGES.entries()) {
    toast.info(message, { description: `Step ${i + 1} of ${STACK_MESSAGES.length}.` });
  }
};

const fireHoverPause = () => toast.success("Hover me", { description: "The 5-second timer pauses while the pointer is over the stack." });

const fireKeyboardPair = () => {
  toast.info("First card", { description: "Press F6 to focus the toast viewport.", duration: Infinity });
  toast.success("Second card", { description: "Arrow keys move between cards; Esc dismisses.", duration: Infinity });
};

// Edge cases.
const showDedupe = () => toast.info("Autosaved", { id: "autosave", description: "Same id — the second call replaces, not stacks." });
const showLongWord = () =>
  toast.error("Export failed", {
    description: "quarterly-financial-consolidation-report-2026-Q3-final-revision-APPROVED-v14-DO-NOT-EDIT.xlsx",
    duration: Infinity,
  });

/* ---------------------------------------------------------------- Toast playground */

type ToastCfg = {
  type: ToastType;
  title: string;
  description: string;
  withAction: boolean;
  duration: string; // ms as text; empty = provider default
  persistent: boolean;
};

function parseDuration(raw: string): number | undefined {
  const n = Number(raw);
  return raw.trim() !== "" && Number.isFinite(n) && n > 0 ? n : undefined;
}

function buildToastCode(c: ToastCfg): string {
  const opts: string[] = [];
  if (c.description) opts.push(`  description: ${JSON.stringify(c.description)},`);
  if (c.withAction) opts.push(`  action: { label: "Undo", onClick: () => {} },`);
  if (c.persistent) opts.push(`  duration: Infinity,`);
  else if (parseDuration(c.duration) !== undefined) opts.push(`  duration: ${parseDuration(c.duration)},`);
  const title = JSON.stringify(c.title);
  if (opts.length === 0) return `toast.${c.type}(${title});`;
  return `toast.${c.type}(${title}, {\n${opts.join("\n")}\n});`;
}

function ToastPlayground() {
  const [cfg, setCfg] = React.useState<ToastCfg>({
    type: "info",
    title: "Changes saved",
    description: "Your profile was updated.",
    withAction: false,
    duration: "",
    persistent: false,
  });

  function set<K extends keyof ToastCfg>(key: K, value: ToastCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function fire() {
    const options: ToastOptions = {};
    if (cfg.description) options.description = cfg.description;
    if (cfg.withAction) options.action = { label: "Undo", onClick: () => toast.success("Undone") };
    if (cfg.persistent) options.duration = Infinity;
    else {
      const ms = parseDuration(cfg.duration);
      if (ms !== undefined) options.duration = ms;
    }
    toast[cfg.type](cfg.title, options);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Toast playground</h3>
        <p className="text-sm text-fg-muted">Configure a toast, fire it from the button, and copy the exact imperative call.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg">
          <Button data-hero-open="[data-slot=toast]" onClick={fire}>
            Fire toast
          </Button>
        </div>

        <ControlPanel>
          <Field label="Type">
            <SegmentedControl aria-label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          </Field>
          <ControlTextInput label="Title" value={cfg.title} onChange={(v) => set("title", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} />
          <ControlTextInput label="Duration (ms)" value={cfg.duration} placeholder="5000 (provider default)" onChange={(v) => set("duration", v)} />
          <ControlToggle label="With action" checked={cfg.withAction} onChange={(v) => set("withAction", v)} />
          <ControlToggle label="Persistent (duration: Infinity)" checked={cfg.persistent} onChange={(v) => set("persistent", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildToastCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- Upload pipeline (killer demo)
 * One realistic flow that uses every capability at once: persistent pending toast,
 * in-place progress updates, then resolve to success (with action) or error (with retry). */

const UPLOAD_CODE = `const id = toast.info("Uploading Q3-report.pdf", {
  description: "0% of 4.2 MB",
  duration: Infinity,
});
// …progress ticks…
toast.update(id, { description: "38% of 4.2 MB" });
toast.update(id, { description: "76% of 4.2 MB" });
// resolve in place — type, title, description, action, and duration all swap
toast.update(id, {
  type: "success",
  title: "Upload complete",
  description: "Saved to Shared/Finance.",
  action: { label: "View file", onClick: () => {} },
  duration: 5000,
});`;

function UploadPipelineDemo() {
  const idRef = React.useRef<string | null>(null);
  const timersRef = React.useRef<ReturnType<typeof globalThis.setTimeout>[]>([]);

  const clearTimers = () => {
    for (const t of timersRef.current) globalThis.clearTimeout(t);
    timersRef.current = [];
  };

  React.useEffect(() => clearTimers, []);

  const run = (outcome: "success" | "error") => {
    clearTimers();
    if (idRef.current !== null) toast.dismiss(idRef.current);

    const id = toast.info("Uploading Q3-report.pdf", { description: "0% of 4.2 MB", duration: Infinity });
    idRef.current = id;

    const tick = (pct: number, delay: number) => {
      timersRef.current.push(globalThis.setTimeout(() => toast.update(id, { description: `${pct}% of 4.2 MB` }), delay));
    };
    tick(38, 700);
    tick(76, 1400);

    timersRef.current.push(
      globalThis.setTimeout(() => {
        idRef.current = null;
        if (outcome === "success") {
          toast.update(id, {
            type: "success",
            title: "Upload complete",
            description: "Saved to Shared/Finance.",
            action: { label: "View file", onClick: () => toast.info("Opening Q3-report.pdf…") },
            duration: 5000,
          });
        } else {
          toast.update(id, {
            type: "error",
            title: "Upload failed",
            description: "The connection dropped at 76%.",
            action: { label: "Retry", onClick: () => run("success") },
            duration: Infinity,
          });
        }
      }, 2100)
    );
  };

  return (
    <div className={ROW} data-fidelity="upload-pipeline">
      <Button onClick={() => run("success")}>Upload Q3-report.pdf</Button>
      <Button variant="secondary" onClick={() => run("error")}>
        Simulate failure
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- Update demo
 * Holds the id of the last "pending" toast so a second button can resolve it. */

function UpdateDemo() {
  const idRef = React.useRef<string | null>(null);

  const start = () => {
    idRef.current = toast.info("Syncing your data…", {
      description: "This may take a moment.",
      duration: Infinity,
    });
  };

  const resolve = () => {
    if (idRef.current === null) {
      toast.warning("Start the sync first", { description: "Click Start sync to create a toast to update." });
      return;
    }
    toast.update(idRef.current, {
      type: "success",
      title: "Sync complete",
      description: "Everything is up to date.",
      duration: 5000,
    });
    idRef.current = null;
  };

  return (
    <div className={ROW} data-fidelity="update">
      <Button variant="secondary" onClick={start}>
        Start sync
      </Button>
      <Button onClick={resolve}>Resolve to success</Button>
    </div>
  );
}

/* ---------------------------------------------------------------- Dismiss demo
 * Keeps the id returned by the first enqueue so one button can target it. */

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
    <div className={ROW} data-fidelity="dismiss">
      <Button variant="secondary" onClick={fireBatch}>
        Fire three toasts
      </Button>
      <Button variant="secondary" onClick={dismissFirst}>
        Dismiss first only
      </Button>
      <Button color="error" onClick={() => toast.dismiss()}>
        Dismiss all
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- onClose demo
 * The callback increments a visible counter so the lifecycle is observable. */

function OnCloseDemo() {
  const [closed, setClosed] = React.useState(0);

  const fire = () =>
    toast.info("Watch the counter", {
      description: "onClose fires on timeout, swipe, action, or the X.",
      duration: 3000,
      onClose: () => setClosed((n) => n + 1),
    });

  return (
    <div className={ROW} data-fidelity="onclose">
      <Button variant="secondary" onClick={fire}>
        Fire with onClose
      </Button>
      <span className="text-sm text-fg-muted">
        onClose fired: <span className="font-semibold text-fg">{closed}</span> time{closed === 1 ? "" : "s"}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- provider config snippet */

const PROVIDER_CODE = `// app root — mount exactly once
<ToastProvider
  duration={8000}   // default auto-dismiss (ms); per-toast duration overrides it
  limit={5}         // max visible cards; older ones collapse behind the stack
  className="top-20" // layout/offset only — e.g. clear a fixed app header
/>`;

/* ---------------------------------------------------------------- example snippets
 * Each mirrors the imperative call(s) the matching preview button fires — the toast()
 * facade, not the demo <Button>, is what a reader copies. Distinct calls get a `//`
 * comment + a blank line so a multi-example block reads as units, not one wall. */

const TYPES_CODE = `// info — the neutral default (a bare toast() is the same intent)
toast.info("Heads up", { description: "A neutral, informational message." });

// success
toast.success("Changes saved", { description: "Your profile was updated." });

// warning
toast.warning("Storage almost full", { description: "You have used 90% of your quota." });

// error
toast.error("Upload failed", { description: "The file exceeds the 25 MB limit." });`;

const CONTENT_CODE = `// title only — the most common shape; a bare toast() defaults to info
toast("Copied to clipboard");

// title + description
toast.success("Invitation sent", {
  description: "olivia@untitledui.com will receive an email shortly.",
});

// long title + description — wraps inside the fixed max-w-sm card (kept up so you can read it)
toast.warning("Scheduled maintenance will interrupt background processing for all workspaces in the EU region this weekend", {
  description:
    "Between Saturday 22:00 and Sunday 02:00 UTC, exports, webhooks, and scheduled reports will be queued instead of delivered. Queued work resumes automatically once maintenance completes. No action is required.",
  duration: Infinity,
});`;

const ACTION_CODE = `// action button — runs onClick, then dismisses the toast
toast("Message archived", {
  action: { label: "Undo", onClick: () => toast.success("Restored to inbox") },
});

// error + retry — the action can itself fire another toast
toast.error("Upload failed", {
  description: "The file exceeds the 25 MB limit.",
  action: { label: "Retry", onClick: () => toast.info("Retrying upload…") },
});`;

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

const STACKING_CODE = `// fire five in a row — the provider caps the visible stack (limit) and collapses the rest
["Deploy queued", "Building project", "Running tests", "Uploading assets", "Deploy finished"].forEach(
  (message, i, all) => toast.info(message, { description: "Step " + (i + 1) + " of " + all.length + "." }),
);

// hover the stack to pause every auto-dismiss timer
toast.success("Hover me", {
  description: "The 5-second timer pauses while the pointer is over the stack.",
});`;

const KEYBOARD_CODE = `// two persistent cards — press F6 to focus the viewport, then arrow keys / Tab move, Esc dismisses
toast.info("First card", {
  description: "Press F6 to focus the toast viewport.",
  duration: Infinity,
});

toast.success("Second card", {
  description: "Arrow keys move between cards; Esc dismisses.",
  duration: Infinity,
});`;

const EDGE_CODE = `// dedupe — firing the same id again REPLACES the live toast instead of stacking a duplicate
toast.info("Autosaved", {
  id: "autosave",
  description: "Same id — the second call replaces, not stacks.",
});

// unbroken long token (URL/filename) wraps instead of blowing the card width
toast.error("Export failed", {
  description: "quarterly-financial-consolidation-report-2026-Q3-final-revision-APPROVED-v14-DO-NOT-EDIT.xlsx",
  duration: Infinity,
});

// onClose — observe every dismissal (timeout, swipe, action, or the X)
toast.info("Watch the counter", {
  description: "onClose fires on timeout, swipe, action, or the X.",
  duration: 3000,
  onClose: () => console.log("toast closed"),
});`;

/* ---------------------------------------------------------------- page */

export function ToastPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Toast"
        description="Imperative, auto-dismissing notifications with four feedback types, an optional action, and a single fixed top-right viewport. There is no element to render — fire them from anywhere via the toast() facade."
        importLine={'import { toast } from "jenosizeui"'}
      />

      <ToastPlayground />

      <ExampleBlock
        title="Types"
        description="Four feedback intents — each sets the leading icon and its soft-tinted circle. A plain toast() defaults to info. Click each button to fire it."
        code={TYPES_CODE}
      >
        <div className={ROW} data-fidelity="types">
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
        title="Content"
        description="Title-only is the most common real-world shape; description adds a secondary line. Long content wraps inside the fixed max-w-sm card — the text column is min-w-0, so it can never blow the card width."
        code={CONTENT_CODE}
      >
        <div className={ROW} data-fidelity="content">
          <Button variant="secondary" onClick={showTitleOnly}>
            Title only
          </Button>
          <Button variant="secondary" onClick={showWithDescription}>
            With description
          </Button>
          <Button variant="secondary" onClick={showLongText}>
            Long title + description
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With action"
        description="A single action button styled on the link-button recipe (semibold, brand, darkens on hover); clicking it runs onClick and then dismisses the toast. Try the action inside each toast."
        code={ACTION_CODE}
      >
        <div className={ROW} data-fidelity="action">
          <Button variant="secondary" onClick={showUndoAction}>
            Undo action
          </Button>
          <Button variant="secondary" onClick={showErrorRetry}>
            Error + retry
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Duration & persistence"
        description="Auto-dismiss defaults to the provider's 5 seconds; a per-toast duration overrides it. duration: Infinity keeps the toast up until the user dismisses it (the X, swipe-right, or Esc while the viewport is focused)."
        code={DURATION_CODE}
      >
        <div className={ROW} data-fidelity="duration">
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
        title="Update"
        description="Fire a persistent “pending” toast with a known id, then update it in place with toast.update(id, …). Click Start sync, then Resolve to success."
        code={UPDATE_CODE}
      >
        <UpdateDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Upload pipeline — pending, progress, resolve or retry"
        description="Every capability in one click: a persistent pending toast (duration: Infinity), in-place progress via toast.update, then an in-place resolve that swaps type, title, description, action, and duration at once. Simulate failure resolves the same toast to an assertively-announced error whose Retry action restarts the flow."
        code={UPLOAD_CODE}
      >
        <UploadPipelineDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Dismiss"
        description="toast.dismiss(id) clears one toast — every enqueue returns its id; toast.dismiss() (no argument) clears them all. Fire the three persistent toasts, then dismiss the first alone or all together."
        code={DISMISS_CODE}
      >
        <DismissDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Stacking, limit & pause-on-hover"
        description="The provider shows at most limit (default 3) toasts; the rest collapse behind the stack and fan out on hover or keyboard focus. Auto-dismiss timers pause while the pointer is over the stack — fire the hover toast and hold the pointer on it."
        code={STACKING_CODE}
      >
        <div className={ROW} data-fidelity="stacking">
          <Button variant="secondary" onClick={fireStack}>
            Fire five toasts
          </Button>
          <Button variant="secondary" onClick={fireHoverPause}>
            Hover pauses the timer
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Keyboard & focus"
        description="Fire the two persistent cards, then press F6 to focus the toast viewport: arrow keys (or Tab) move between the card, its action, and its close button — each shows the 2px focus outline — and Esc dismisses. This is also where the focus-visible states live."
        code={KEYBOARD_CODE}
      >
        <div className={ROW} data-fidelity="keyboard">
          <Button variant="secondary" onClick={fireKeyboardPair}>
            Fire two persistent toasts
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A caller-supplied id dedupes: firing { id: 'autosave' } again replaces the live toast instead of stacking a duplicate. onClose observes every dismissal. An unbroken long token (URL/filename) wraps instead of blowing the card width."
        code={EDGE_CODE}
      >
        <div className="flex flex-col gap-4" data-fidelity="edge">
          <div className={ROW}>
            <Button variant="secondary" onClick={showDedupe}>
              Dedupe via id (click twice)
            </Button>
            <Button variant="secondary" onClick={showLongWord}>
              Very long single word
            </Button>
          </div>
          <OnCloseDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Provider configuration"
        description="ToastProvider is a mount-once singleton, so these can't be varied live: duration sets the default auto-dismiss for every toast (per-toast duration wins), limit caps the visible stack, and className is layout-only for nudging the viewport inset."
        code={PROVIDER_CODE}
      >
        <CodeBlock code={PROVIDER_CODE} />
      </ExampleBlock>
    </div>
  );
}
