import { Mail, Trash2, UserPlus } from "lucide-react";
import * as React from "react";

import { AlertDialog, Button, Checkbox, Dialog, Input, Select, type DialogSize, type SelectOption } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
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

/** Long body copy so the scrollable `Dialog.Body` actually overflows. */
const LONG_PARAGRAPHS = [
  "We've refreshed our terms of service and data-processing agreement. Please read through the summary below before you continue using your workspace.",
  "Your content stays yours. We never sell personal data, and you can export or delete everything you've created from the privacy dashboard at any time.",
  "We now process a small amount of usage telemetry to improve reliability. This is aggregated and anonymized, and you can opt out from Settings → Privacy.",
  "Billing is unchanged. Your current plan, seats, and renewal date all carry over, and you'll get a 30-day notice before any pricing change takes effect.",
  "Support response times are now backed by a service-level commitment for paid workspaces, with priority routing for security and availability incidents.",
  "By continuing you agree to the updated terms. If you have questions, reach out to legal@untitledui.com and our team will walk you through the specifics.",
  "These changes take effect immediately for new workspaces and in 14 days for existing ones, giving your administrators time to review and roll them out.",
];

function LongBody() {
  return (
    <div className="flex flex-col gap-4">
      {LONG_PARAGRAPHS.map((para, idx) => (
        <p key={idx}>{para}</p>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- demo helper */

interface DemoDialogProps {
  /** The element passed to `Dialog.Trigger`'s `render` prop (a jenosizeui Button). */
  trigger: React.ReactElement;
  size?: DialogSize;
  showClose?: boolean;
  dismissible?: boolean;
  /** Layout-only `className` forwarded to `Dialog.Content` (e.g. a tighter gap). */
  contentClassName?: string;
  title: string;
  description?: string;
  body: React.ReactNode;
  /** Optional — the Footer slot is independent; omit it for informational dialogs. */
  footer?: React.ReactNode;
  /** Marks a canonical example for the visual-eval harness (set on the wrapper). */
  fidelity?: string;
}

/** A self-contained, uncontrolled dialog opened from its own trigger button.
 *  Dialogs are portaled + modal, so they can't be shown statically open inside a
 *  card — the correct demo is a trigger that opens the real overlay. */
function DemoDialog({ trigger, size, showClose, dismissible, contentClassName, title, description, body, footer, fidelity }: DemoDialogProps) {
  return (
    <span data-fidelity={fidelity}>
      <Dialog.Root dismissible={dismissible}>
        <Dialog.Trigger render={trigger} />
        <Dialog.Content size={size} showClose={showClose} className={contentClassName}>
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
            {description ? <Dialog.Description>{description}</Dialog.Description> : null}
          </Dialog.Header>
          <Dialog.Body>{body}</Dialog.Body>
          {footer ? <Dialog.Footer>{footer}</Dialog.Footer> : null}
        </Dialog.Content>
      </Dialog.Root>
    </span>
  );
}

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: DialogSize;
  showClose: boolean;
  dismissible: boolean;
  longBody: boolean;
};

function buildDialogCode(c: Cfg): string {
  const rootProps = c.dismissible ? "" : " dismissible={false}";
  const contentProps: string[] = [];
  if (c.size !== "md") contentProps.push(`size="${c.size}"`);
  if (!c.showClose) contentProps.push("showClose={false}");
  const contentAttrs = contentProps.length > 0 ? ` ${contentProps.join(" ")}` : "";
  const body = c.longBody
    ? "      {/* Long content scrolls inside the body; header and footer stay pinned. */}\n      {paragraphs.map((p) => (\n        <p key={p}>{p}</p>\n      ))}"
    : "      <p>Update your profile details and we'll keep everything in sync across your team.</p>";
  return `<Dialog.Root${rootProps}>
  <Dialog.Trigger render={<Button>Open dialog</Button>} />
  <Dialog.Content${contentAttrs}>
    <Dialog.Header>
      <Dialog.Title>Edit profile</Dialog.Title>
      <Dialog.Description>Make changes to your profile here. Click save when you're done.</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
${body}
    </Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
      <Button>Save changes</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>`;
}

function DialogPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    showClose: true,
    dismissible: true,
    longBody: false,
  });
  const [open, setOpen] = React.useState(false);

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Dialog playground</h3>
        <p className="text-sm text-fg-muted">Configure the dialog, open it from the trigger, and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg" data-fidelity="trigger">
          <Dialog.Root open={open} onOpenChange={(next) => setOpen(next)} dismissible={cfg.dismissible}>
            <Dialog.Trigger render={<Button>Open dialog</Button>} />
            <Dialog.Content size={cfg.size} showClose={cfg.showClose}>
              <Dialog.Header>
                <Dialog.Title>Edit profile</Dialog.Title>
                <Dialog.Description>Make changes to your profile here. Click save when you're done.</Dialog.Description>
              </Dialog.Header>
              <Dialog.Body>{cfg.longBody ? <LongBody /> : <p>Update your profile details and we'll keep everything in sync across your team.</p>}</Dialog.Body>
              <Dialog.Footer>
                <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
                <Dialog.Close render={<Button>Save changes</Button>} />
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Show close icon" checked={cfg.showClose} onChange={(v) => set("showClose", v)} />
          <ControlToggle label="Dismissible (Esc / backdrop)" checked={cfg.dismissible} onChange={(v) => set("dismissible", v)} />
          <ControlToggle label="Long, scrolling body" checked={cfg.longBody} onChange={(v) => set("longBody", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildDialogCode(cfg)} />
    </section>
  );
}

/* ------------------------------------------------------------ controlled demo */

const CONTROLLED_CODE = `// Controlled: own the open state — open it from anywhere, close it after async work.
const [open, setOpen] = React.useState(false);

<Button variant="secondary" onClick={() => setOpen(true)}>Open programmatically</Button>

<Dialog.Root open={open} onOpenChange={setOpen}>
  <Dialog.Trigger render={<Button variant="secondary">Open from trigger</Button>} />
  <Dialog.Content>…</Dialog.Content>
</Dialog.Root>

// Uncontrolled initial-open: no state needed — the dialog mounts open once.
<Dialog.Root defaultOpen>…</Dialog.Root>`;

function ControlledDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger render={<Button variant="secondary">Open from trigger</Button>} />
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Controlled dialog</Dialog.Title>
            <Dialog.Description>Its open state lives in the parent — the readout next to the triggers tracks it live.</Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <p>Every path in or out (trigger, programmatic button, Esc, backdrop, close icon, footer) flows through the same onOpenChange.</p>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
            <Button onClick={() => setOpen(false)}>Done</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open programmatically
      </Button>
      <span className="font-mono text-sm text-fg-muted">open: {String(open)}</span>
    </div>
  );
}

/* ------------------------------------------------------------ killer demo */

const INVITE_CODE = String.raw`const [open, setOpen] = React.useState(false);
const [email, setEmail] = React.useState("");
const [error, setError] = React.useState<string | undefined>();

function sendInvite() {
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    setError("Enter a valid email address."); // invalid → dialog stays open
    return;
  }
  setError(undefined);
  setOpen(false); // success → close via controlled state
}

<Dialog.Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(undefined); }}>
  <Dialog.Trigger render={<Button leadingIcon={<UserPlus />}>Invite members</Button>} />
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Invite your team</Dialog.Title>
      <Dialog.Description>They'll get an email with a magic link — no password needed.</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <div className="flex flex-col gap-4 p-1">
        <Input label="Email address" placeholder="olivia@untitledui.com" leadingIcon={<Mail />}
               value={email} onChange={(e) => setEmail(e.target.value)} error={error} fullWidth />
        <Select label="Role" options={roles} defaultValue="viewer" fullWidth />
        <Checkbox label="Send me a copy of the invitation" />
      </div>
    </Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
      <Button onClick={sendInvite}>Send invite</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>`;

function InviteTeamDemo() {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>(undefined);

  function sendInvite() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(undefined);
    setEmail("");
    setOpen(false);
  }

  return (
    <span data-fidelity="invite">
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setError(undefined);
        }}
      >
        <Dialog.Trigger
          render={
            <Button data-hero-open="[role=dialog]" leadingIcon={<UserPlus />}>
              Invite members
            </Button>
          }
        />
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Invite your team</Dialog.Title>
            <Dialog.Description>They'll get an email with a magic link — no password needed.</Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            {/* p-1 keeps the controls' focus rings clear of the scroll clip. */}
            <div className="flex flex-col gap-4 p-1">
              <Input
                label="Email address"
                placeholder="olivia@untitledui.com"
                leadingIcon={<Mail />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
                fullWidth
              />
              <Select label="Role" options={ROLE_OPTIONS} defaultValue="viewer" fullWidth />
              <Checkbox label="Send me a copy of the invitation" />
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
            <Button onClick={sendInvite}>Send invite</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </span>
  );
}

/* ------------------------------------------------------------ alert dialog */

const ALERT_CODE = `<AlertDialog.Root>
  <AlertDialog.Trigger render={<Button variant="secondary">Delete project</Button>} />
  <AlertDialog.Content size="sm">
    <AlertDialog.Header>
      <AlertDialog.Title>Delete project</AlertDialog.Title>
      <AlertDialog.Description>
        This permanently removes the project and all of its data. This action cannot be undone.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Body>
      <p>Everyone with access will lose it immediately.</p>
    </AlertDialog.Body>
    <AlertDialog.Footer>
      <AlertDialog.Close render={<Button variant="secondary">Cancel</Button>} />
      <AlertDialog.Close render={<Button variant="destructive" leadingIcon={<Trash2 />}>Delete</Button>} />
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>`;

function DestructiveConfirmDemo() {
  return (
    <span data-fidelity="destructive">
      <AlertDialog.Root>
        <AlertDialog.Trigger render={<Button variant="secondary">Delete project</Button>} />
        <AlertDialog.Content size="sm">
          <AlertDialog.Header>
            <AlertDialog.Title>Delete project</AlertDialog.Title>
            <AlertDialog.Description>This permanently removes the project and all of its data. This action cannot be undone.</AlertDialog.Description>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p>Everyone with access will lose it immediately, and any integrations pointing at this project will stop working.</p>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <AlertDialog.Close render={<Button variant="secondary">Cancel</Button>} />
            <AlertDialog.Close
              render={
                <Button variant="destructive" leadingIcon={<Trash2 />}>
                  Delete
                </Button>
              }
            />
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </span>
  );
}

function NestedConfirmDemo() {
  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  return (
    <Dialog.Root open={editOpen} onOpenChange={setEditOpen}>
      <Dialog.Trigger render={<Button variant="secondary">Edit note (nested confirm)</Button>} />
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Edit note</Dialog.Title>
          <Dialog.Description>Discarding opens a nested alert dialog on top — its scrim stacks and focus returns here on cancel.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <p>Pretend you typed something important here, then hit Discard to see the stacked confirmation.</p>
        </Dialog.Body>
        <Dialog.Footer>
          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
            Discard
          </Button>
          <Dialog.Close render={<Button>Save</Button>} />
        </Dialog.Footer>

        <AlertDialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialog.Content size="sm">
            <AlertDialog.Header>
              <AlertDialog.Title>Discard changes?</AlertDialog.Title>
              <AlertDialog.Description>Your edits will be lost. This cannot be undone.</AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Close render={<Button variant="secondary">Keep editing</Button>} />
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirmOpen(false);
                  setEditOpen(false);
                }}
              >
                Discard
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </Dialog.Content>
    </Dialog.Root>
  );
}

/* ---------------------------------------------------------------- page */

export function DialogPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Dialog"
        description="A modal, focus-trapping dialog with fixed header / body / footer slots and three width sizes, plus an AlertDialog for blocking confirmations. Behavior + a11y come from Base UI; the trigger and close compose onto our Button via the render prop."
        importLine={'import { Dialog, AlertDialog } from "jenosizeui"'}
      />

      <DialogPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm (384px) · md (512px, default) · lg (672px). Size drives only the popup max-width — padding, radius, and elevation are fixed."
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <DemoDialog
            key={s}
            fidelity={s === "md" ? "trigger" : undefined}
            size={s}
            trigger={<Button variant="secondary">{SIZE_META[s].label} dialog</Button>}
            title={`${SIZE_META[s].label} dialog`}
            description={`The ${s} surface caps at ${SIZE_META[s].width}, centered with side gutters on small viewports.`}
            body={<p>Same padding, radius, and shadow at every size — only the maximum width changes.</p>}
            footer={
              <>
                <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
                <Button>Confirm</Button>
              </>
            }
          />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Anatomy"
        description="Header (Title + Description) + scrollable Body + right-aligned Footer. Trigger and Close are behavior-only wrappers — compose them onto our Button via render (their className channel is layout-only, e.g. self-start on the trigger)."
      >
        <DemoDialog
          fidelity="open"
          trigger={<Button>Edit profile</Button>}
          title="Edit profile"
          description="Make changes to your profile here. Click save when you're done."
          body={
            <div className="flex flex-col gap-3">
              <p>Update your display name, role, and notification preferences.</p>
              <p>
                Title labels the dialog (aria-labelledby), the description labels it for screen readers (aria-describedby), and the body holds the form or
                content.
              </p>
            </div>
          }
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
              <Button>Save changes</Button>
            </>
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="Close icon (showClose)"
        description="The top-right close icon renders by default (see every other demo — the header reserves room for it). showClose={false} removes it, drops the reserved padding, and hands dismissal to the footer."
      >
        <DemoDialog
          showClose={false}
          trigger={<Button variant="secondary">Without close icon</Button>}
          title="Without close icon"
          description="No top-right icon — the header drops its reserved padding and the footer carries the dismiss action."
          body={<p>Use this when you want the user's eyes on the footer choices rather than a quick escape hatch.</p>}
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
              <Button>Confirm</Button>
            </>
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="Dismiss behavior (dismissible)"
        description="By default Esc and a backdrop click close the dialog (try it in any demo above). dismissible={false} ignores both; combined with showClose={false} the footer choice is the only way out."
      >
        <DemoDialog
          dismissible={false}
          trigger={<Button variant="secondary">Not dismissible</Button>}
          title="Confirm your choice"
          description="Esc and backdrop clicks are disabled — the close icon and footer buttons still work."
          body={<p>Use this for flows that must not be dismissed by accident.</p>}
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
              <Dialog.Close render={<Button>I understand</Button>} />
            </>
          }
        />
        <DemoDialog
          dismissible={false}
          showClose={false}
          trigger={<Button variant="secondary">Fully locked</Button>}
          title="Accept to continue"
          description="No close icon, no Esc, no backdrop — the footer is the only way out."
          body={
            <p>
              The strictest combination: showClose={"{false}"} + dismissible={"{false}"}. Reserve it for legal / irreversible gates.
            </p>
          }
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Decline</Button>} />
              <Dialog.Close render={<Button>Accept</Button>} />
            </>
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="Scrollable body"
        description="When content overflows, Dialog.Body scrolls internally while the header and footer stay pinned; page scroll is locked by the primitive."
      >
        <DemoDialog
          size="lg"
          trigger={<Button variant="secondary">Review updated terms</Button>}
          title="Updated terms of service"
          description="Scroll to read the summary, then accept to continue."
          body={<LongBody />}
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Decline</Button>} />
              <Dialog.Close render={<Button>Accept</Button>} />
            </>
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="Controlled state"
        description="Own the open state with open + onOpenChange to open the dialog programmatically (e.g. after an async action) — the readout tracks every open/close path. For a one-shot initial open without state, use defaultOpen (uncontrolled)."
        code={CONTROLLED_CODE}
      >
        <ControlledDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Form in a dialog"
        description="The canonical composition: a real Field-family form (Input + Select + Checkbox) in the Body, validation that keeps the dialog open on error, and a controlled close on success. Focus is trapped inside while open."
        code={INVITE_CODE}
      >
        <InviteTeamDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Destructive confirm (AlertDialog)"
        description="AlertDialog renders role=alertdialog on the same styled surface and is non-dismissible by design: backdrop clicks never close it (Esc still works, per WAI-ARIA) and there is no close icon by default. The nested demo stacks a confirm on top of an open dialog."
        code={ALERT_CODE}
      >
        <DestructiveConfirmDemo />
        <NestedConfirmDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Optional slots and overflow: a title-only dialog (no Description → no aria-describedby), a body-only announcement (no Footer), a long wrapping title clearing the close icon, and a layout-only className tweak on Content."
      >
        <DemoDialog
          trigger={<Button variant="secondary">Title only</Button>}
          title="Session refreshed"
          body={<p>Description omitted — the header keeps its spacing and Base UI simply skips aria-describedby.</p>}
          footer={<Dialog.Close render={<Button>OK</Button>} />}
        />
        <DemoDialog
          trigger={<Button variant="secondary">Body only (no footer)</Button>}
          title="What's new in 2.4"
          description="An informational announcement — the close icon is the only dismiss affordance."
          body={
            <div className="flex flex-col gap-3">
              <p>Slots are independent: this dialog renders Header + Body and omits the Footer entirely.</p>
              <p>Use this shape for release notes, tips, and other read-only content.</p>
            </div>
          }
        />
        <DemoDialog
          size="sm"
          trigger={<Button variant="secondary">Long wrapping title</Button>}
          title="Are you absolutely sure you want to archive every project in this workspace right now?"
          description="A two-line title wraps cleanly under the reserved close-icon gutter (pr-10) instead of colliding with the button."
          body={<p>Long titles wrap; they never truncate or slide under the close icon.</p>}
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
              <Button>Archive</Button>
            </>
          }
        />
        <DemoDialog
          size="sm"
          contentClassName="gap-4"
          trigger={<Button variant="secondary">Tighter layout (className)</Button>}
          title="Compact confirm"
          description="Content's className is layout-only — this one tightens the slot gap to gap-4. It cannot recolor the surface or scrim."
          body={<p>Spacing tweaks only; the visual identity stays fixed.</p>}
          footer={
            <>
              <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
              <Dialog.Close render={<Button>Confirm</Button>} />
            </>
          }
        />
      </ExampleBlock>
    </div>
  );
}
