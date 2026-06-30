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

const showWithDescription = () =>
  toast.success("Invitation sent", {
    description: "olivia@untitledui.com will receive an email shortly.",
  });

const showUndoAction = () =>
  toast("Message archived", {
    action: { label: "Undo", onClick: () => toast.success("Restored to inbox") },
  });

const showErrorRetry = () =>
  toast.error("Upload failed", {
    description: "The file exceeds the 25 MB limit.",
    action: { label: "Retry", onClick: () => toast.info("Retrying upload…") },
  });

const showPersistent = () =>
  toast.warning("Sync paused", {
    description: "Reconnect to resume syncing.",
    duration: Infinity,
  });

const fireDismissBatch = () => {
  toast.info("First reminder", { description: "These three stay until you dismiss them.", duration: Infinity });
  toast.success("Second reminder", { duration: Infinity });
  toast.warning("Third reminder", { duration: Infinity });
};

const STACK_MESSAGES = ["Deploy queued", "Building project", "Running tests", "Uploading assets", "Deploy finished"];

const fireStack = () => {
  for (const [i, message] of STACK_MESSAGES.entries()) {
    toast.info(message, { description: `Step ${i + 1} of ${STACK_MESSAGES.length}.` });
  }
};

/* ---------------------------------------------------------------- Toast playground */

type ToastCfg = {
  type: ToastType;
  title: string;
  description: string;
  withAction: boolean;
  persistent: boolean;
};

function buildToastCode(c: ToastCfg): string {
  const opts: string[] = [];
  if (c.description) opts.push(`  description: ${JSON.stringify(c.description)},`);
  if (c.withAction) opts.push(`  action: { label: "Undo", onClick: () => {} },`);
  if (c.persistent) opts.push(`  duration: Infinity,`);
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
          <Button onClick={fire}>Fire toast</Button>
        </div>

        <ControlPanel>
          <Field label="Type">
            <SegmentedControl aria-label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          </Field>
          <ControlTextInput label="Title" value={cfg.title} onChange={(v) => set("title", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} />
          <ControlToggle label="With action" checked={cfg.withAction} onChange={(v) => set("withAction", v)} />
          <ControlToggle label="Persistent (duration: Infinity)" checked={cfg.persistent} onChange={(v) => set("persistent", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildToastCode(cfg)} />
    </section>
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

      <ExampleBlock title="With description" description="A secondary line under the title via the description option. Click to see the two-line layout.">
        <Button variant="secondary" onClick={showWithDescription}>
          Show toast with description
        </Button>
      </ExampleBlock>

      <ExampleBlock
        title="With action"
        description="A single action button; clicking the action runs its onClick and then dismisses the toast. Try the action inside each toast."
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
        title="Persistent"
        description="duration: Infinity keeps the toast up until the user dismisses it (the X, swipe-right, or Esc while the viewport is focused). Click and watch it stay."
      >
        <Button variant="secondary" onClick={showPersistent}>
          Show persistent toast
        </Button>
      </ExampleBlock>

      <ExampleBlock
        title="Update"
        description="Fire a persistent “pending” toast with a known id, then update it in place with toast.update(id, …). Click Start sync, then Resolve to success."
      >
        <UpdateDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Dismiss"
        description="toast.dismiss(id) clears one toast; toast.dismiss() (no argument) clears them all. Fire the three persistent toasts, then dismiss them together."
      >
        <div className={ROW} data-fidelity="dismiss">
          <Button variant="secondary" onClick={fireDismissBatch}>
            Fire three toasts
          </Button>
          <Button variant="destructive" onClick={() => toast.dismiss()}>
            Dismiss all
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Stacking & limit"
        description="The provider shows at most limit (default 3) toasts; the rest collapse behind the stack and fan out on hover or keyboard focus. Fire five at once to see it."
      >
        <div className={ROW} data-fidelity="stacking">
          <Button variant="secondary" onClick={fireStack}>
            Fire five toasts
          </Button>
        </div>
      </ExampleBlock>
    </div>
  );
}
