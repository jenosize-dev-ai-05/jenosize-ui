import * as React from "react";

import {
  Card,
  cn,
  AlertDialog,
  Button,
  Checkbox,
  Dialog,
  Input,
  OVERLAY_BACKDROPS,
  Select,
  Textarea,
  type DialogFooter,
  type DialogSize,
  type OverlayBackdrop,
  type PanelDividers,
  type SelectOption,
} from "../../src";
import { MailIcon, TrashIcon, UserPlusIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** The library-wide rule vocabulary, plus the named off state. */
const DIVIDERS: PanelDividers[] = ["none", "line", "dot", "dashed"];

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[200px] p-0", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const SIZE_META: Record<DialogSize, { label: string; width: string }> = {
  sm: { label: "Small", width: "384px" },
  md: { label: "Medium", width: "512px" },
  lg: { label: "Large", width: "672px" },
};

const ROLE_OPTIONS: SelectOption[] = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "admin", label: "Admin" },
];

/** Long body copy so the scrollable body actually overflows. */
const LONG_PARAGRAPHS = [
  "We've refreshed our terms of service and data-processing agreement. Please read through the summary below before you continue using your workspace.",
  "Your content stays yours. We never sell personal data, and you can export or delete everything you've created from the privacy dashboard at any time.",
  "We now process a small amount of usage telemetry to improve reliability. This is aggregated and anonymized, and you can opt out from Settings → Privacy.",
  "Billing is unchanged. Your current plan, seats, and renewal date all carry over, and you'll get a 30-day notice before any pricing change takes effect.",
  "Support response times are now backed by a service-level commitment for paid workspaces, with priority routing for security and availability incidents.",
  "By continuing you agree to the updated terms. If you have questions, reach out to legal@example.com and our team will walk you through the specifics.",
  "These changes take effect immediately for new workspaces and in 14 days for existing ones, giving your administrators time to review and roll them out.",
];

// Playground-only: pins a scrolling demo's popup to a short height so the body
// reliably overflows on ANY screen — otherwise a tall viewport swallows even the
// long body and the scroll-fade never shows. The real default already caps at the
// viewport (max-h-[calc(100dvh-2rem)]); consumers never need this.
const DEMO_CAP = "max-h-[360px]";

function LongBody({ count = LONG_PARAGRAPHS.length }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {LONG_PARAGRAPHS.slice(0, count).map((para, idx) => (
        <p key={idx}>{para}</p>
      ))}
    </div>
  );
}

/** The common footer: a secondary Cancel + a confirm button, both dismissing via the
 *  `close()` render-fn (works in controlled and uncontrolled/trigger modes alike). */
const confirmFooter =
  (confirm: string, cancel = "Cancel") =>
  (close: () => void) => (
    <>
      <Button variant="secondary" onClick={close}>
        {cancel}
      </Button>
      <Button onClick={close}>{confirm}</Button>
    </>
  );

/* ---------------------------------------------------------------- shared shells */

/** One behavioral story = a live preview + the controls that drive it (+ note/code footer). */
/* ---------------------------------------------------------------- demo helper */

interface DemoDialogProps {
  /** The element passed to Dialog's `trigger` prop (a jenosize-ui Button). */
  trigger: React.ReactElement;
  size?: DialogSize;
  showClose?: boolean;
  dividers?: PanelDividers;
  dismissible?: boolean;
  /** Layout-only `className` forwarded to the popup (e.g. a tighter gap). */
  className?: string;
  title: React.ReactNode;
  description?: string;
  body: React.ReactNode;
  /** Optional — the footer is independent; omit it for informational dialogs. */
  footer?: DialogFooter;
}

/** A self-contained, uncontrolled dialog opened from its own trigger button.
 *  Dialogs are portaled + modal, so they can't be shown statically open inside a
 *  card — the correct demo is a trigger that opens the real overlay. */
function DemoDialog({ trigger, size, showClose, dividers, dismissible, className, title, description, body, footer }: DemoDialogProps) {
  return (
    <Dialog
      trigger={trigger}
      size={size}
      showClose={showClose}
      dividers={dividers}
      dismissible={dismissible}
      className={className}
      title={title}
      description={description}
      footer={footer}
    >
      {body}
    </Dialog>
  );
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Cfg = {
  size: DialogSize;
  backdrop: OverlayBackdrop;
  footer: boolean;
  showClose: boolean;
  dividers: PanelDividers;
  keepMounted: boolean;
  dismissible: boolean;
  longBody: boolean;
};

function buildDialogCode(c: Cfg): string {
  const attrs = [
    "  trigger={<Button>Open dialog</Button>}",
    ...(c.size !== "md" ? [`  size="${c.size}"`] : []),
    ...(c.backdrop === "scrim" ? [] : [`  backdrop="${c.backdrop}"`]),
    ...(c.showClose ? [] : ["  showClose={false}"]),
    ...(c.dividers === "line" ? [] : [`  dividers="${c.dividers}"`]),
    ...(c.keepMounted ? ["  keepMounted"] : []),
    ...(c.dismissible ? [] : ["  dismissible={false}"]),
    ...(c.longBody ? [`  className="${DEMO_CAP}" // demo-only: cap height so the long body scrolls (default caps at the viewport)`] : []),
    '  title="Edit profile"',
    '  description="Make changes to your profile here. Click save when you\'re done."',
    ...(c.footer
      ? [
          "  footer={(close) => (",
          "    <>",
          '      <Button variant="secondary" onClick={close}>Cancel</Button>',
          "      <Button onClick={close}>Save changes</Button>",
          "    </>",
          "  )}",
        ]
      : []),
  ];
  const body = c.longBody
    ? ["  {/* Long content scrolls in the body; the header + footer stay pinned. */}", "  {paragraphs.map((p) => (", "    <p key={p}>{p}</p>", "  ))}"].join(
        "\n"
      )
    : [
        "  {/* p-1 keeps the controls' focus rings clear of the scroll clip. */}",
        '  <div className="flex flex-col gap-4 p-1">',
        '    <Input label="Name" defaultValue="Olivia Rhye" />',
        '    <Input label="Email address" type="email" defaultValue="olivia@example.com" leading={<MailIcon />} />',
        "  </div>",
      ].join("\n");
  return ["<Dialog", ...attrs, ">", body, "</Dialog>"].join("\n");
}

function DialogPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    backdrop: "scrim",
    footer: true,
    showClose: true,
    dividers: "line",
    keepMounted: false,
    dismissible: true,
    longBody: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Dialog playground</h3>
        <p className="text-sm text-tertiary">
          Configure the dialog, open it from the trigger, and copy the code. A dialog is portaled + modal, so the only way to see it is to open the real
          overlay.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[200px] items-center justify-center">
          <Dialog
            trigger={<Button>Open dialog</Button>}
            size={cfg.size}
            backdrop={cfg.backdrop}
            showClose={cfg.showClose}
            dividers={cfg.dividers}
            keepMounted={cfg.keepMounted}
            dismissible={cfg.dismissible}
            className={cfg.longBody ? DEMO_CAP : undefined}
            title="Edit profile"
            description="Make changes to your profile here. Click save when you're done."
            footer={cfg.footer ? confirmFooter("Save changes") : undefined}
          >
            {/* An "Edit profile" body holds the form it edits — NOT a second prose paragraph. Prose
                here would reuse the description's own type token (text-sm text-tertiary), so the
                header and the body would scan as two peer paragraphs. Kept in lockstep with
                `buildDialogCode`'s short-body branch. */}
            {cfg.longBody ? (
              <LongBody />
            ) : (
              /* p-1 keeps the controls' focus rings clear of the scroll clip. */
              <div className="flex flex-col gap-4 p-1">
                <Input label="Name" defaultValue="Olivia Rhye" />
                <Input label="Email address" type="email" defaultValue="olivia@example.com" leading={<MailIcon />} />
              </div>
            )}
          </Dialog>
        </Card>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect
            label="Backdrop"
            value={cfg.backdrop}
            options={OVERLAY_BACKDROPS}
            onChange={(v) => set("backdrop", v)}
            hint="`blur` trades the 50% curtain for a 20% wash ＋ a 6px frost — open the dialog: layout still reads, content does not."
          />
          <ControlToggle label="Footer actions" checked={cfg.footer} onChange={(v) => set("footer", v)} />
          <ControlToggle label="Show close icon" checked={cfg.showClose} onChange={(v) => set("showClose", v)} />
          <ControlSelect label="Dividers (header / footer lines)" value={cfg.dividers} options={DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlToggle label="Keep mounted when closed" checked={cfg.keepMounted} onChange={(v) => set("keepMounted", v)} />
          <ControlToggle label="Dismissible (Esc / backdrop)" checked={cfg.dismissible} onChange={(v) => set("dismissible", v)} />
          <ControlToggle label="Long, scrolling body" checked={cfg.longBody} onChange={(v) => set("longBody", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildDialogCode(cfg)} />
    </section>
  );
}

/* ============================================================================ */
/*  STORIES — the component doing real work                                     */
/* ============================================================================ */

/* -------- Form in a dialog (the hero) --------------------------------------- */

const INVITE_CODE = String.raw`const [email, setEmail] = React.useState("");
const [error, setError] = React.useState<string | undefined>();

function sendInvite(close: () => void) {
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    setError("Enter a valid email address."); // invalid → the dialog stays open
    return;
  }
  setError(undefined);
  close(); // success → dismiss (the render-fn close() works uncontrolled too)
}

<Dialog
  trigger={<Button leading={<UserPlusIcon />}>Invite members</Button>}
  onOpenChange={(open) => { if (!open) setError(undefined); }}
  title="Invite your team"
  description="They'll get an email with a magic link — no password needed."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={() => sendInvite(close)}>Send invite</Button>
    </>
  )}
>
  <div className="flex flex-col gap-4 p-1">
    <Input label="Email address" placeholder="olivia@example.com" leading={<MailIcon />}
           value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
    <Select label="Role" options={roles} defaultValue="viewer" />
    <Textarea label="Add a note (optional)" placeholder="Welcome to the team!" rows={2} />
    <Checkbox label="Send me a copy of the invitation" />
  </div>
</Dialog>`;

function InviteTeamDemo() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>(undefined);

  function sendInvite(close: () => void) {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(undefined);
    setEmail("");
    close();
  }

  return (
    <Dialog
      // data-hero-open: the gallery clicks this, waits for the portal, and shoots
      // the open [role=dialog] surface — a dialog's only meaningful visual.
      trigger={
        <Button data-hero-open="[role=dialog]" leading={<UserPlusIcon />}>
          Invite members
        </Button>
      }
      onOpenChange={(open) => {
        if (!open) setError(undefined);
      }}
      title="Invite your team"
      description="They'll get an email with a magic link — no password needed."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => sendInvite(close)}>Send invite</Button>
        </>
      )}
    >
      {/* p-1 keeps the controls' focus rings clear of the scroll clip. */}
      <div className="flex flex-col gap-4 p-1">
        <Input
          label="Email address"
          placeholder="olivia@example.com"
          leading={<MailIcon />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Select label="Role" options={ROLE_OPTIONS} defaultValue="viewer" />
        <Textarea label="Add a note (optional)" placeholder="Welcome to the team!" rows={2} />
        <Checkbox label="Send me a copy of the invitation" />
      </div>
    </Dialog>
  );
}

/* -------- Destructive confirm (AlertDialog) in a Danger zone card ----------- */

const DELETE_CODE = `<AlertDialog
  trigger={<Button color="error" leading={<TrashIcon />}>Delete project</Button>}
  size="sm"
  title='Delete "Untitled UI Kit"?'
  description="This permanently removes the project and all of its data. This action cannot be undone."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button color="error" leading={<TrashIcon />} onClick={close}>Delete</Button>
    </>
  )}
>
  <p>Everyone with access will lose it immediately, and any integrations pointing at this project will stop working.</p>
</AlertDialog>`;

function DangerZoneCard() {
  return (
    <div className="w-full max-w-md rounded-xl border border-error_subtle bg-primary p-5">
      <h4 className="text-sm font-semibold text-primary">Delete this project</h4>
      <p className="mt-1 text-sm text-tertiary">Once deleted, the project and all of its data are gone for good. This can't be undone.</p>
      <div className="mt-4">
        <AlertDialog
          trigger={
            <Button color="error" leading={<TrashIcon />}>
              Delete project
            </Button>
          }
          size="sm"
          title={'Delete "Untitled UI Kit"?'}
          description="This permanently removes the project and all of its data. This action cannot be undone."
          footer={(close) => (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button color="error" leading={<TrashIcon />} onClick={close}>
                Delete
              </Button>
            </>
          )}
        >
          <p>Everyone with access will lose it immediately, and any integrations pointing at this project will stop working.</p>
        </AlertDialog>
      </div>
    </div>
  );
}

/* -------- Scrollable-body acceptance ---------------------------------------- */

const TERMS_CODE = `<Dialog
  trigger={<Button variant="secondary">Review updated terms</Button>}
  size="lg"
  dismissible={false}
  showClose={false}
  title="Updated terms of service"
  description="Please read the summary below, then accept to continue."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Decline</Button>
      <Button onClick={close}>Accept and continue</Button>
    </>
  )}
>
  {/* Long content scrolls; the scroll-fade masks the clipped edge. */}
  {paragraphs.map((p) => <p key={p}>{p}</p>)}
</Dialog>`;

function TermsDemo() {
  return (
    <Dialog
      trigger={<Button variant="secondary">Review updated terms</Button>}
      size="lg"
      dismissible={false}
      showClose={false}
      title="Updated terms of service"
      description="Please read the summary below, then accept to continue."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Decline
          </Button>
          <Button onClick={close}>Accept and continue</Button>
        </>
      )}
    >
      <LongBody />
    </Dialog>
  );
}

/* ============================================================================ */
/*  BEHAVIORAL — the rubric, each as its own interactive playground             */
/* ============================================================================ */

/* -------- Open & close: focus trap, Esc, backdrop --------------------------- */

type OcCfg = { dismissible: boolean; showClose: boolean };

function buildOpenCloseCode(c: OcCfg): string {
  const attrs = [
    "  open={open}",
    "  onOpenChange={setOpen}",
    "  trigger={<Button>Open dialog</Button>}",
    ...(c.showClose ? [] : ["  showClose={false}"]),
    ...(c.dismissible ? [] : ["  dismissible={false}"]),
    '  title="Keyboard and focus"',
    '  description="Focus is trapped while open; closing returns it to the trigger."',
    "  footer={(close) => (",
    "    <>",
    '      <Button variant="secondary" onClick={close}>Cancel</Button>',
    "      <Button onClick={close}>Got it</Button>",
    "    </>",
    "  )}",
  ];
  const body = [
    '  <div className="flex flex-col gap-3">',
    "    <p>Tab and Shift-Tab cycle only through the controls inside the dialog — the page behind it is inert.</p>",
    '    <div className="flex gap-2">',
    '      <Button variant="secondary" size="sm">First</Button>',
    '      <Button variant="secondary" size="sm">Second</Button>',
    "    </div>",
    "  </div>",
  ].join("\n");
  return ["<Dialog", ...attrs, ">", body, "</Dialog>"].join("\n");
}

function OpenClosePlayground() {
  const [cfg, setCfg] = React.useState<OcCfg>({ dismissible: true, showClose: true });
  const [open, setOpen] = React.useState(false);

  function set<K extends keyof OcCfg>(key: K, value: OcCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const ways: string[] = [];
  if (cfg.dismissible) ways.push("Esc", "a backdrop click");
  if (cfg.showClose) ways.push("the ✕ icon");
  ways.push("the footer buttons");

  return (
    <StoryPlayground
      title="Open & close"
      description="Every way in and out of a modal, in one place. Open it, then try Esc, a backdrop click, and Tab / Shift-Tab — focus stays trapped inside and returns to the trigger on close. Toggle the dismiss affordances to see which exits stay available."
      preview={
        <div className="flex flex-col items-center gap-3">
          <Dialog
            open={open}
            onOpenChange={setOpen}
            trigger={<Button>Open dialog</Button>}
            showClose={cfg.showClose}
            dismissible={cfg.dismissible}
            title="Keyboard and focus"
            description="Focus is trapped while open; closing returns it to the trigger."
            footer={(close) => (
              <>
                <Button variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Button onClick={close}>Got it</Button>
              </>
            )}
          >
            <div className="flex flex-col gap-3 p-1">
              <p>Tab and Shift-Tab cycle only through the controls inside the dialog — the page behind it is inert.</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm">
                  First
                </Button>
                <Button variant="secondary" size="sm">
                  Second
                </Button>
              </div>
            </div>
          </Dialog>
          <span className="font-mono text-sm text-tertiary">open: {String(open)}</span>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Dismissible (Esc / backdrop)" checked={cfg.dismissible} onChange={(v) => set("dismissible", v)} />
          <ControlToggle label="Show close icon" checked={cfg.showClose} onChange={(v) => set("showClose", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            Closes via <span className="font-medium text-primary">{ways.join(", ")}</span>.{" "}
            {cfg.dismissible || cfg.showClose ? null : "With both off, the footer choice is the only way out — reserve it for gates that must be answered."}
          </p>
          <CodeBlock code={buildOpenCloseCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- Overflow: long scrolling body → the scroll-fade ------------------- */

type OverflowCfg = { size: DialogSize; count: number };

const LENGTH_OPTIONS = [
  { value: "1", label: "1 — fits" },
  { value: "3", label: "3 — scrolls" },
  { value: "7", label: "7 — scrolls" },
] as const;

function buildOverflowCode(c: OverflowCfg): string {
  return [
    "<Dialog",
    '  trigger={<Button variant="secondary">Read release notes</Button>}',
    ...(c.size !== "md" ? [`  size="${c.size}"`] : []),
    `  className="${DEMO_CAP}" // demo-only: force overflow; the real default caps at the viewport`,
    '  title="Release notes"',
    '  description="The header and footer stay pinned; only the body scrolls."',
    "  footer={(close) => <Button onClick={close}>Done</Button>}",
    ">",
    `  {/* ${c.count} paragraph(s) — a scroll-fade masks any clipped edge. */}`,
    `  {paragraphs.slice(0, ${c.count}).map((p) => <p key={p}>{p}</p>)}`,
    "</Dialog>",
  ].join("\n");
}

function OverflowPlayground() {
  const [cfg, setCfg] = React.useState<OverflowCfg>({ size: "md", count: 7 });

  function set<K extends keyof OverflowCfg>(key: K, value: OverflowCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const overflows = cfg.count > 1;

  return (
    <StoryPlayground
      title="Overflow & scroll-fade"
      description="When the body outgrows the popup's max height, only the body scrolls — the header and footer stay pinned — and a soft scroll-fade masks the clipped top/bottom edge so content never hard-cuts. Page scroll behind the dialog is locked. (This demo pins the popup to a short height so it overflows on any screen; the real default caps at the viewport.)"
      preview={
        <Dialog
          trigger={<Button variant="secondary">Read release notes</Button>}
          size={cfg.size}
          className={DEMO_CAP}
          title="Release notes"
          description="The header and footer stay pinned; only the body scrolls."
          footer={(close) => <Button onClick={close}>Done</Button>}
        >
          <LongBody count={cfg.count} />
        </Dialog>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Body length">
            <SegmentedControl aria-label="Body length" value={String(cfg.count)} options={LENGTH_OPTIONS} onChange={(v) => set("count", Number(v))} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {overflows
              ? "This body overflows the capped height — open it and scroll to watch the fade appear at whichever edge is clipped."
              : "A single paragraph fits inside the capped height — no scroll, no fade. Grow the body length to push it past the cap."}
          </p>
          <CodeBlock code={buildOverflowCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- Loading: an async confirm ----------------------------------------- */

type AsyncCfg = { outcome: "success" | "error"; lock: boolean };

const OUTCOME_OPTIONS = [
  { value: "success", label: "Success" },
  { value: "error", label: "Error" },
] as const;

function buildAsyncCode(c: AsyncCfg): string {
  return [
    "const [open, setOpen] = React.useState(false);",
    "const [pending, setPending] = React.useState(false);",
    "const [error, setError] = React.useState<string | undefined>();",
    "",
    "async function publish() {",
    "  setPending(true);",
    "  setError(undefined);",
    "  try {",
    `    await api.publish();  // ${c.outcome === "error" ? "rejects in this demo" : "resolves in this demo"}`,
    "    setOpen(false);       // success → close",
    "  } catch {",
    '    setError("Something went wrong. Try again.");',
    "  } finally {",
    "    setPending(false);",
    "  }",
    "}",
    "",
    "<Dialog",
    "  open={open}",
    "  onOpenChange={setOpen}",
    ...(c.lock ? ["  dismissible={!pending}"] : []),
    "  trigger={<Button>Publish changes</Button>}",
    '  size="sm"',
    '  title="Publish changes?"',
    '  description="This makes your edits live for everyone."',
    "  footer={(close) => (",
    "    <>",
    '      <Button variant="secondary" disabled={pending} onClick={close}>Cancel</Button>',
    "      <Button loading={pending} onClick={publish}>Publish</Button>",
    "    </>",
    "  )}",
    ">",
    '  {error ? <p className="font-medium text-error-primary">{error}</p> : <p>You can revert from the history at any time.</p>}',
    "</Dialog>",
  ].join("\n");
}

function AsyncConfirmPlayground() {
  const [outcome, setOutcome] = React.useState<"success" | "error">("success");
  const [lock, setLock] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  function publish() {
    setPending(true);
    setError(undefined);
    timer.current = setTimeout(() => {
      setPending(false);
      if (outcome === "success") setOpen(false);
      else setError("Something went wrong. Try again.");
    }, 1200);
  }

  return (
    <StoryPlayground
      title="Async confirm"
      description="A confirm that does real async work. The action button shows a spinner while the request is in flight; the dialog only closes once it resolves — and on failure it stays open and surfaces the error inline so the user can retry."
      preview={
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              setError(undefined);
              setPending(false);
              clearTimeout(timer.current);
            }
          }}
          dismissible={lock ? !pending : true}
          trigger={<Button>Publish changes</Button>}
          size="sm"
          title="Publish changes?"
          description="This makes your edits live for everyone."
          footer={(close) => (
            <>
              <Button variant="secondary" disabled={pending} onClick={close}>
                Cancel
              </Button>
              <Button loading={pending} onClick={publish}>
                Publish
              </Button>
            </>
          )}
        >
          {error ? <p className="font-medium text-error-primary">{error}</p> : <p>You can revert from the history at any time.</p>}
        </Dialog>
      }
      controls={
        <>
          <Field label="Outcome">
            <SegmentedControl aria-label="Outcome" value={outcome} options={OUTCOME_OPTIONS} onChange={(v) => setOutcome(v)} />
          </Field>
          <ControlToggle label="Lock while pending (dismissible={!pending})" checked={lock} onChange={setLock} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {pending
              ? lock
                ? "Working… the dialog can't be dismissed until the request settles."
                : "Working… (unlocked — Esc / backdrop can still bail out mid-flight)."
              : outcome === "success"
                ? "On success the controlled open state flips to false and the dialog closes."
                : "On failure the dialog stays open and shows the error in the body — retry or cancel."}
          </p>
          <CodeBlock code={buildAsyncCode({ outcome, lock })} />
        </div>
      }
    />
  );
}

/* -------- keepMounted: preserve body state across close/reopen -------------- */

function buildKeepMountedCode(on: boolean): string {
  return [
    "<Dialog",
    '  trigger={<Button variant="secondary">Open draft</Button>}',
    ...(on ? ["  keepMounted"] : []),
    '  title="Draft note"',
    '  description="Type below, close, then reopen."',
    "  footer={(close) => <Button onClick={close}>Done</Button>}",
    ">",
    "  {/* uncontrolled input — its value lives in the DOM, not React state */}",
    '  <Input label="Note (uncontrolled)" placeholder="Type something, then close & reopen…" />',
    "</Dialog>",
  ].join("\n");
}

function KeepMountedPlayground() {
  const [on, setOn] = React.useState(true);
  return (
    <StoryPlayground
      title="Keep mounted (preserve body state)"
      description="By default a dialog unmounts its body on close, so any un-lifted state — an uncontrolled input's text, a scroll position — resets on reopen. keepMounted keeps the body in the DOM (hidden) so that state survives. Type in the field, close, then reopen to feel the difference."
      preview={
        <Dialog
          // Remount when the mode flips so each scenario starts clean.
          key={on ? "keep" : "fresh"}
          trigger={<Button variant="secondary">Open draft</Button>}
          keepMounted={on}
          title="Draft note"
          description="Type below, close, then reopen."
          footer={(close) => <Button onClick={close}>Done</Button>}
        >
          <div className="p-1">
            <Input label="Note (uncontrolled)" placeholder="Type something, then close & reopen…" />
          </div>
        </Dialog>
      }
      controls={<ControlToggle label="Keep mounted when closed" checked={on} onChange={setOn} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {on
              ? "keepMounted on — the body stays mounted (hidden), so the field keeps what you typed across close / reopen."
              : "keepMounted off (default is on here) — the body remounts fresh, so the field is blank every time you reopen."}
          </p>
          <CodeBlock code={buildKeepMountedCode(on)} />
        </div>
      }
    />
  );
}

/* ============================================================================ */
/*  THE FAMILY — AlertDialog                                                    */
/* ============================================================================ */

type AdCfg = { size: DialogSize; destructive: boolean; body: boolean; showClose: boolean; dividers: PanelDividers; keepMounted: boolean };

/** One source of copy for BOTH the preview and the generated code, so they can't drift. */
function alertCopy(destructive: boolean) {
  return destructive
    ? {
        trigger: "Delete project",
        title: "Delete project?",
        description: "This permanently removes the project and all of its data.",
        body: "Boards, files, and comments go with it — for every member of the workspace.",
      }
    : {
        trigger: "Confirm action",
        title: "Are you sure?",
        description: "Confirm to continue with this action.",
        body: "You can undo this later from the activity log.",
      };
}

function buildAlertCode(c: AdCfg): string {
  const copy = alertCopy(c.destructive);
  const confirmBtn = c.destructive
    ? '      <Button color="error" leading={<TrashIcon />} onClick={close}>Delete</Button>'
    : "      <Button onClick={close}>Confirm</Button>";
  const attrs = [
    `  trigger={<Button variant="secondary">${copy.trigger}</Button>}`,
    ...(c.size !== "md" ? [`  size="${c.size}"`] : []),
    ...(c.showClose ? ["  showClose"] : []),
    ...(c.dividers === "line" ? [] : [`  dividers="${c.dividers}"`]),
    ...(c.keepMounted ? ["  keepMounted"] : []),
    `  title="${copy.title}"`,
    `  description="${copy.description}"`,
    "  footer={(close) => (",
    "    <>",
    '      <Button variant="secondary" onClick={close}>Cancel</Button>',
    confirmBtn,
    "    </>",
    "  )}",
  ];
  // No body ⇒ the self-closing form: header + footer only.
  return c.body ? ["<AlertDialog", ...attrs, ">", `  <p>${copy.body}</p>`, "</AlertDialog>"].join("\n") : ["<AlertDialog", ...attrs, "/>"].join("\n");
}

function AlertDialogPlayground() {
  const [cfg, setCfg] = React.useState<AdCfg>({ size: "sm", destructive: true, body: true, showClose: false, dividers: "line", keepMounted: false });

  function set<K extends keyof AdCfg>(key: K, value: AdCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const copy = alertCopy(cfg.destructive);

  return (
    <StoryPlayground
      title="AlertDialog playground"
      description="AlertDialog is Dialog's blocking sibling — same styled surface, same props, but it renders role=alertdialog, ships no close icon by default, and a backdrop click never dismisses it (Esc still works, per WAI-ARIA). Reach for it when the user must make a deliberate choice."
      preview={
        <AlertDialog
          trigger={<Button variant="secondary">{copy.trigger}</Button>}
          size={cfg.size}
          showClose={cfg.showClose}
          dividers={cfg.dividers}
          keepMounted={cfg.keepMounted}
          title={copy.title}
          description={copy.description}
          footer={(close) => (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              {cfg.destructive ? (
                <Button color="error" leading={<TrashIcon />} onClick={close}>
                  Delete
                </Button>
              ) : (
                <Button onClick={close}>Confirm</Button>
              )}
            </>
          )}
        >
          {cfg.body ? <p>{copy.body}</p> : null}
        </AlertDialog>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Destructive action" checked={cfg.destructive} onChange={(v) => set("destructive", v)} />
          <ControlToggle label="Body content" checked={cfg.body} onChange={(v) => set("body", v)} />
          <ControlToggle label="Show close icon (off by default)" checked={cfg.showClose} onChange={(v) => set("showClose", v)} />
          <ControlSelect label="Dividers (header / footer lines)" value={cfg.dividers} options={DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlToggle label="Keep mounted when closed" checked={cfg.keepMounted} onChange={(v) => set("keepMounted", v)} />
        </>
      }
      footer={<CodeBlock code={buildAlertCode(cfg)} />}
    />
  );
}

/* -------- Nested confirm (Dialog + AlertDialog stacked) --------------------- */

const NESTED_CODE = `const [editOpen, setEditOpen] = React.useState(false);
const [confirmOpen, setConfirmOpen] = React.useState(false);

<>
  <Dialog
    open={editOpen}
    onOpenChange={setEditOpen}
    trigger={<Button variant="secondary">Edit note</Button>}
    title="Edit note"
    footer={(close) => (
      <>
        <Button variant="secondary" onClick={() => setConfirmOpen(true)}>Discard</Button>
        <Button onClick={close}>Save</Button>
      </>
    )}
  >
    <p>…</p>
  </Dialog>

  {/* Sibling, controlled — stacks on top; its scrim layers and focus returns below on cancel. */}
  <AlertDialog
    open={confirmOpen}
    onOpenChange={setConfirmOpen}
    size="sm"
    title="Discard changes?"
    description="Your edits will be lost. This cannot be undone."
    footer={(close) => (
      <>
        <Button variant="secondary" onClick={close}>Keep editing</Button>
        <Button color="error" onClick={() => { setConfirmOpen(false); setEditOpen(false); }}>Discard</Button>
      </>
    )}
  />
</>`;

function NestedConfirmDemo() {
  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  return (
    <>
      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        trigger={<Button variant="secondary">Edit note (nested confirm)</Button>}
        title="Edit note"
        description="Discarding opens a nested alert dialog on top — its scrim stacks and focus returns here on cancel."
        footer={(close) => (
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
              Discard
            </Button>
            <Button onClick={close}>Save</Button>
          </>
        )}
      >
        <p>Pretend you typed something important here, then hit Discard to see the stacked confirmation.</p>
      </Dialog>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        size="sm"
        title="Discard changes?"
        description="Your edits will be lost. This cannot be undone."
        footer={(close) => (
          <>
            <Button variant="secondary" onClick={close}>
              Keep editing
            </Button>
            <Button
              color="error"
              onClick={() => {
                setConfirmOpen(false);
                setEditOpen(false);
              }}
            >
              Discard
            </Button>
          </>
        )}
      />
    </>
  );
}

/* ============================================================================ */
/*  REFERENCE — the exhaustive matrix (appendix)                                */
/* ============================================================================ */

const DIALOG_VS_ALERT_CODE = `{/* Dialog — role="dialog", dismissible by default, close icon on. */}
<Dialog trigger={<Button variant="secondary">Open Dialog</Button>} title="Dialog"
        footer={(close) => <Button onClick={close}>Done</Button>}>
  …
</Dialog>

{/* AlertDialog — role="alertdialog", NOT backdrop-dismissible, no close icon. */}
<AlertDialog trigger={<Button variant="secondary">Open AlertDialog</Button>} size="sm" title="AlertDialog"
             footer={(close) => (
               <>
                 <Button variant="secondary" onClick={close}>Cancel</Button>
                 <Button onClick={close}>Confirm</Button>
               </>
             )}>
  …
</AlertDialog>`;

/* ---------------------------------------------------------------- page */

export function DialogPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Dialog"
        description="A flat, modal, focus-trapping dialog — trigger or controlled open, title / description / footer props, and a scrollable body — plus an AlertDialog for blocking confirmations. Behavior + a11y come from Base UI; the trigger composes onto our Button, and a footer render-fn gets a close() helper."
        importLine={'import { Dialog, AlertDialog } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <DialogPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Dialog doing real work — the contexts it actually ships in, and how it behaves when reality gets messy." />

      <ExampleBlock
        hero
        title="Invite your team (form in a dialog)"
        description="The canonical composition: a real Field-family form (Input + Select + Textarea + Checkbox) in the body, validation that keeps the dialog open on error, and the footer's close() on success. Focus is trapped inside while open. Open it — this is the hero."
        code={INVITE_CODE}
      >
        <InviteTeamDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Delete with confirmation (AlertDialog)"
        description="A destructive action guarded by a blocking confirm. The trigger lives in a settings “danger zone”; the AlertDialog renders role=alertdialog and can only be answered — a stray backdrop click won't dismiss it."
        code={DELETE_CODE}
      >
        <DangerZoneCard />
      </ExampleBlock>

      <ExampleBlock
        title="Accept updated terms (scrollable body)"
        description="A must-answer gate: non-dismissible, no close icon, a long body that scrolls with the header and footer pinned, and Decline / Accept as the only exits."
        code={TERMS_CODE}
      >
        <TermsDemo />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a static grid never shows — how it opens and closes, what happens when the body overflows, and an async confirm. (Empty-state and media-resilience don't apply here: a dialog always has authored content and renders no intrinsic media.)"
      />

      <OpenClosePlayground />

      <OverflowPlayground />

      <AsyncConfirmPlayground />

      <KeepMountedPlayground />

      {/* ============================== THE FAMILY ====================================== */}
      <Category
        title="The Dialog family"
        description="AlertDialog — the blocking-confirmation sibling — with its own focused playground, plus a stacked nested confirm."
      />

      <AlertDialogPlayground />

      <ExampleBlock
        title="Nested confirm"
        description="An unsaved-changes guard: a Dialog whose Discard action opens an AlertDialog on top. The scrim stacks, the top dialog traps focus, and cancelling returns focus to the dialog beneath."
        code={NESTED_CODE}
      >
        <NestedConfirmDemo />
      </ExampleBlock>

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — sizes, slots, the dismiss/close switches, and Dialog vs AlertDialog. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes"
        description="sm (384px) · md (512px, default) · lg (672px). Size drives only the popup max-width — padding, radius, and elevation are fixed."
        code={`{([
  { size: "sm", label: "Small" },
  { size: "md", label: "Medium" },
  { size: "lg", label: "Large" },
] as const).map(({ size, label }) => (
  <Dialog
    key={size}
    trigger={<Button variant="secondary">{label} dialog</Button>}
    size={size}
    title={\`\${label} dialog\`}
    description="…"
    footer={(close) => (
      <>
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button onClick={close}>Confirm</Button>
      </>
    )}
  >
    <p>…</p>
  </Dialog>
))}`}
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <DemoDialog
            key={s}
            size={s}
            trigger={<Button variant="secondary">{SIZE_META[s].label} dialog</Button>}
            title={`${SIZE_META[s].label} dialog`}
            description={`The ${s} surface caps at ${SIZE_META[s].width}, centered with side gutters on small viewports.`}
            body={<p>Same padding, radius, and shadow at every size — only the maximum width changes.</p>}
            footer={confirmFooter("Confirm")}
          />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Anatomy — title / body / footer"
        description="title (aria-labelledby) + description (aria-describedby) form the header; children are the scrollable body; footer is the right-aligned action row. The trigger and the footer's close() are the only behavior wiring — everything else is plain props."
        code={`<Dialog
  trigger={<Button>Edit profile</Button>}
  title="Edit profile" // aria-labelledby
  description="Make changes here." // aria-describedby
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={close}>Save changes</Button>
    </>
  )}
>
  {/* the scrollable body */}
  <p>Update your display name, role, and notification preferences.</p>
</Dialog>`}
      >
        <DemoDialog
          trigger={<Button>Edit profile</Button>}
          title="Edit profile"
          description="Make changes to your profile here. Click save when you're done."
          body={
            <div className="flex flex-col gap-3">
              <p>Update your display name, role, and notification preferences.</p>
              <p>Title labels the dialog, the description labels it for screen readers, and the body holds the form or content.</p>
            </div>
          }
          footer={confirmFooter("Save changes")}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Close icon (showClose)"
        description="The top-right close icon renders by default; the header reserves room for it. showClose={false} removes it, drops the reserved padding, and hands dismissal to the footer."
        code={`{/* default — the close icon sits top-right; the header reserves room for it */}
<Dialog title="…" footer={…}>…</Dialog>

{/* showClose={false} — icon removed, reserved padding dropped, footer dismisses */}
<Dialog showClose={false} title="…" footer={…}>…</Dialog>`}
      >
        <DemoDialog
          trigger={<Button variant="secondary">With close icon</Button>}
          title="With close icon"
          description="The default — a quick escape hatch in the top-right, and the header reserves room for it."
          body={<p>Every other demo on this page shows the default close icon.</p>}
          footer={confirmFooter("Confirm")}
        />
        <DemoDialog
          showClose={false}
          trigger={<Button variant="secondary">Without close icon</Button>}
          title="Without close icon"
          description="No top-right icon — the header drops its reserved padding and the footer carries the dismiss action."
          body={<p>Use this when you want the user's eyes on the footer choices rather than a quick escape.</p>}
          footer={confirmFooter("Confirm")}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Dismiss behavior (dismissible)"
        description="By default Esc and a backdrop click close the dialog. dismissible={false} ignores both; combined with showClose={false} the footer choice is the only way out."
        code={`{/* not dismissible — Esc + backdrop ignored; the close icon and footer still work */}
<Dialog dismissible={false} title="…" footer={…}>…</Dialog>

{/* fully locked — + showClose={false} → the footer choice is the only way out */}
<Dialog dismissible={false} showClose={false} title="…" footer={…}>…</Dialog>`}
      >
        <DemoDialog
          dismissible={false}
          trigger={<Button variant="secondary">Not dismissible</Button>}
          title="Confirm your choice"
          description="Esc and backdrop clicks are disabled — the close icon and footer buttons still work."
          body={<p>Use this for flows that must not be dismissed by accident.</p>}
          footer={confirmFooter("I understand")}
        />
        <DemoDialog
          dismissible={false}
          showClose={false}
          trigger={<Button variant="secondary">Fully locked</Button>}
          title="Accept to continue"
          description="No close icon, no Esc, no backdrop — the footer is the only way out."
          body={<p>The strictest combination: showClose + dismissible both false. Reserve it for legal / irreversible gates.</p>}
          footer={(close) => (
            <>
              <Button variant="secondary" onClick={close}>
                Decline
              </Button>
              <Button onClick={close}>Accept</Button>
            </>
          )}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Dividers"
        description={
          'Full-bleed rules between the header and body, and the body and footer — a sectioned look that frames a scrolling body so the title and actions read as pinned bands. Defaults to "line"; pass "none" to remove them, or "dot" / "dashed" for a quieter rule from the library-wide vocabulary.'
        }
        code={`{/* default — dividers on */}
<Dialog
  trigger={<Button variant="secondary">Review changes</Button>}
  title="Review changes"
  description="42 files changed across 3 packages."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={close}>Merge</Button>
    </>
  )}
>
  {/* the body scrolls between the two hairlines */}
  {paragraphs.map((p) => <p key={p}>{p}</p>)}
</Dialog>

{/* opt out */}
<Dialog dividers="none" title="Review changes" …>…</Dialog>`}
      >
        <DemoDialog
          trigger={<Button variant="secondary">With dividers (default)</Button>}
          title="Review changes"
          description="42 files changed across 3 packages."
          body={<LongBody count={5} />}
          footer={confirmFooter("Merge")}
        />
        <DemoDialog
          dividers="none"
          trigger={<Button variant="secondary">Without dividers</Button>}
          title="Review changes"
          description="42 files changed across 3 packages."
          body={<LongBody count={5} />}
          footer={confirmFooter("Merge")}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Dialog vs AlertDialog"
        description="Same styled surface, different contract. Dialog is dismissible with a close icon; AlertDialog renders role=alertdialog, has no close icon by default, and never dismisses on a backdrop click (Esc still works)."
        code={DIALOG_VS_ALERT_CODE}
      >
        <DemoDialog
          trigger={<Button variant="secondary">Open Dialog</Button>}
          title="Dialog"
          description="role=dialog · dismissible · close icon by default."
          body={<p>Backdrop click and Esc both close it, and the top-right ✕ is present.</p>}
          footer={(close) => <Button onClick={close}>Done</Button>}
        />
        <AlertDialog
          trigger={<Button variant="secondary">Open AlertDialog</Button>}
          size="sm"
          title="AlertDialog"
          description="role=alertdialog · no backdrop dismiss · no close icon."
          footer={(close) => (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button onClick={close}>Confirm</Button>
            </>
          )}
        >
          <p>A backdrop click is ignored; only the footer (or Esc) answers it.</p>
        </AlertDialog>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Optional slots and overflow: a title-only dialog (no description → no aria-describedby), a body-only announcement (no footer), a chromeless dialog named by aria-label (no header at all), a long wrapping title clearing the close icon, and a layout-only className tweak."
        code={`{/* title only — no description ⇒ Base UI skips aria-describedby */}
<Dialog
  trigger={<Button variant="secondary">Title only</Button>}
  title="Session refreshed"
  footer={(close) => <Button onClick={close}>OK</Button>}
>
  <p>Description omitted — the header keeps its spacing and Base UI simply skips aria-describedby.</p>
</Dialog>

{/* body only — no footer prop ⇒ the close icon is the only dismiss affordance */}
<Dialog
  trigger={<Button variant="secondary">Body only (no footer)</Button>}
  title="What's new in 2.4"
  description="An informational announcement — the close icon is the only dismiss affordance."
>
  <p>Slots are independent: this dialog renders a header + body and omits the footer entirely.</p>
  <p>Use this shape for release notes, tips, and other read-only content.</p>
</Dialog>

{/* chromeless — no title AND no description ⇒ no header at all; aria-label names it */}
<Dialog
  aria-label="Cookie notice"
  trigger={<Button variant="secondary">Chromeless (aria-label)</Button>}
  size="sm"
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Manage</Button>
      <Button onClick={close}>Accept all</Button>
    </>
  )}
>
  <p>We use cookies to keep you signed in and to measure what's working. The body sits flush to the top — there is no header row and no divider above it.</p>
</Dialog>

{/* long title — wraps under the reserved close-icon gutter, never truncates */}
<Dialog
  trigger={<Button variant="secondary">Long wrapping title</Button>}
  size="sm"
  title="Are you absolutely sure you want to archive every project in this workspace right now?"
  description="A two-line title wraps cleanly under the reserved close-icon gutter instead of colliding with the button."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={close}>Archive</Button>
    </>
  )}
>
  <p>Long titles wrap; they never truncate or slide under the close icon.</p>
</Dialog>

{/* className — layout-only; tightens the slot gap to gap-4, can't recolor the surface */}
<Dialog
  trigger={<Button variant="secondary">Tighter layout (className)</Button>}
  size="sm"
  className="gap-4"
  title="Compact confirm"
  description="className is layout-only — this one tightens the slot gap to gap-4. It cannot recolor the surface or scrim."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button onClick={close}>Confirm</Button>
    </>
  )}
>
  <p>Spacing tweaks only; the visual identity stays fixed.</p>
</Dialog>`}
      >
        <DemoDialog
          trigger={<Button variant="secondary">Title only</Button>}
          title="Session refreshed"
          body={<p>Description omitted — the header keeps its spacing and Base UI simply skips aria-describedby.</p>}
          footer={(close) => <Button onClick={close}>OK</Button>}
        />
        <DemoDialog
          trigger={<Button variant="secondary">Body only (no footer)</Button>}
          title="What's new in 2.4"
          description="An informational announcement — the close icon is the only dismiss affordance."
          body={
            <div className="flex flex-col gap-3">
              <p>Slots are independent: this dialog renders a header + body and omits the footer entirely.</p>
              <p>Use this shape for release notes, tips, and other read-only content.</p>
            </div>
          }
        />
        <Dialog
          aria-label="Cookie notice"
          trigger={<Button variant="secondary">Chromeless (aria-label)</Button>}
          size="sm"
          footer={confirmFooter("Accept all", "Manage")}
        >
          <p>
            We use cookies to keep you signed in and to measure what&apos;s working. The body sits flush to the top — there is no header row and no divider
            above it.
          </p>
        </Dialog>
        <DemoDialog
          size="sm"
          trigger={<Button variant="secondary">Long wrapping title</Button>}
          title="Are you absolutely sure you want to archive every project in this workspace right now?"
          description="A two-line title wraps cleanly under the reserved close-icon gutter instead of colliding with the button."
          body={<p>Long titles wrap; they never truncate or slide under the close icon.</p>}
          footer={confirmFooter("Archive")}
        />
        <DemoDialog
          size="sm"
          className="gap-4"
          trigger={<Button variant="secondary">Tighter layout (className)</Button>}
          title="Compact confirm"
          description="className is layout-only — this one tightens the slot gap to gap-4. It cannot recolor the surface or scrim."
          body={<p>Spacing tweaks only; the visual identity stays fixed.</p>}
          footer={confirmFooter("Confirm")}
        />
      </ExampleBlock>
    </div>
  );
}
