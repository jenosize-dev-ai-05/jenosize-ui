import * as React from "react";

import {
  Card,
  cn,
  Button,
  ButtonUtility,
  CloseButton,
  Input,
  SEMANTIC_COLORS,
  Separator,
  type ButtonSize,
  type ButtonUtilitySize,
  type ButtonUtilityVariant,
  type ButtonVariant,
  type CloseButtonSize,
  type CloseButtonTheme,
  type OverflowMode,
  type SemanticColor,
  type TooltipSide,
} from "../../src";
import {
  AlignLeftIcon,
  ArrowRightIcon,
  BoldIcon,
  CheckIcon,
  CopyIcon,
  ListIcon,
  EditIcon,
  ItalicIcon,
  LinkIcon,
  PlusIcon,
  Undo2Icon,
  Redo2Icon,
  StarsIcon,
  TrashIcon,
  UnderlineIcon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[200px] p-4", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

/** Emphasis axis — orthogonal to `color`. The four values of `ButtonVariant`. */
const EMPHASES = ["primary", "secondary", "tertiary", "link"] as const;

/** Variant-aware default tone (mirrors Button's own DEFAULT_COLOR) — the kitchen-sink
 *  code-gen omits `color` when it equals the emphasis's default so a bare
 *  `<Button variant="…">` serializes without a redundant `color`. */
const DEFAULT_COLOR: Record<ButtonVariant, SemanticColor> = {
  primary: "brand",
  secondary: "neutral",
  tertiary: "neutral",
  link: "brand",
};

const SIZE_OPTIONS = [
  { value: "xs", label: "xs" },
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
  { value: "xl", label: "xl" },
] as const;
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

const titleCase = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/* ---------------------------------------------------------------- shared layout helpers */

/** Story shell: one live preview + the controls that drive it (+ optional footer).
 *  Keeps every behavioral playground visually consistent (matches AvatarPage). */
/* ---------------------------------------------------------------- 1 · KITCHEN-SINK PLAYGROUND */

type Cfg = {
  variant: ButtonVariant;
  color: SemanticColor;
  size: ButtonSize;
  leading: boolean;
  trailing: boolean;
  loading: boolean;
  showTextWhileLoading: boolean;
  noTextPadding: boolean;
  iconOnly: boolean;
  fullWidth: boolean;
  disabled: boolean;
};

function buildCode(c: Cfg): string {
  const p: string[] = [];
  if (c.variant !== "primary") p.push(`variant="${c.variant}"`);
  // `color`'s default is variant-aware — omit it only when it equals that default.
  if (c.color !== DEFAULT_COLOR[c.variant]) p.push(`color="${c.color}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.iconOnly) p.push("iconOnly", 'aria-label="Add"', "leading={<PlusIcon />}");
  else {
    if (c.leading) p.push("leading={<PlusIcon />}");
    if (c.trailing) p.push("trailing={<ArrowRightIcon />}");
  }
  if (c.loading) p.push("loading");
  if (c.loading && c.showTextWhileLoading) p.push("showTextWhileLoading");
  if (c.noTextPadding) p.push("noTextPadding");
  if (c.fullWidth) p.push("fullWidth");
  if (c.disabled) p.push("disabled");
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
  return c.iconOnly ? `<Button${attrs} />` : `<Button${attrs}>Button</Button>`;
}

function ButtonPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "primary",
    color: "brand",
    size: "md",
    leading: false,
    trailing: false,
    loading: false,
    showTextWhileLoading: false,
    noTextPadding: false,
    iconOnly: false,
    fullWidth: false,
    disabled: false,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Button playground</h3>
        <p className="text-sm text-tertiary">Configure one button and copy the code.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          <Button
            variant={cfg.variant}
            color={cfg.color}
            size={cfg.size}
            loading={cfg.loading}
            showTextWhileLoading={cfg.showTextWhileLoading}
            noTextPadding={cfg.noTextPadding}
            iconOnly={cfg.iconOnly}
            fullWidth={cfg.fullWidth}
            disabled={cfg.disabled}
            aria-label={cfg.iconOnly ? "Add" : undefined}
            leading={cfg.iconOnly || cfg.leading ? <PlusIcon /> : undefined}
            trailing={!cfg.iconOnly && cfg.trailing ? <ArrowRightIcon /> : undefined}
          >
            Button
          </Button>
        </Card>

        <ControlPanel>
          <ControlSelect label="Variant" value={cfg.variant} options={EMPHASES} onChange={(v) => set("variant", v)} />
          <ControlSelect label="Color" value={cfg.color} options={SEMANTIC_COLORS} onChange={(v) => set("color", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Leading icon" checked={cfg.leading} onChange={(v) => set("leading", v)} />
          <ControlToggle label="Trailing icon" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlToggle label="Loading" checked={cfg.loading} onChange={(v) => set("loading", v)} />
          <ControlToggle label="Show text while loading" checked={cfg.showTextWhileLoading} onChange={(v) => set("showTextWhileLoading", v)} />
          <ControlToggle label="No text padding" checked={cfg.noTextPadding} onChange={(v) => set("noTextPadding", v)} />
          <ControlToggle label="Icon only" checked={cfg.iconOnly} onChange={(v) => set("iconOnly", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- 2 · STORIES */

/* -------- Hero: a form's action row with an async submit -------- */

const ACTION_ROW_CODE = `<form onSubmit={(e) => { e.preventDefault(); save(); }}>
  <Input label="Workspace name" defaultValue="Untitled workspace" />
  {/* the canonical action row: destructive left, cancel + submit right */}
  <div className="flex items-center justify-between">
    <Button variant="secondary" color="error" type="button" leading={<TrashIcon />} disabled={saving}>Delete</Button>
    <div className="flex gap-3">
      <Button variant="tertiary" type="button" disabled={saving}>Cancel</Button>
      <Button type="submit" loading={saving} leading={<CheckIcon />}>Save changes</Button>
    </div>
  </div>
</form>`;

type Outcome = "success" | "error";
const OUTCOME_OPTIONS = [
  { value: "success", label: "Succeeds" },
  { value: "error", label: "Fails" },
] as const;

function ActionRowCard() {
  const [outcome, setOutcome] = React.useState<Outcome>("success");
  const [saving, setSaving] = React.useState(false);
  const [result, setResult] = React.useState<"idle" | "saved" | "failed">("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function save() {
    setSaving(true);
    setResult("idle");
    timer.current = setTimeout(() => {
      setSaving(false);
      setResult(outcome === "success" ? "saved" : "failed");
    }, 1800);
  }

  return (
    <Card padding="none" className="flex w-full max-w-md flex-col gap-5 p-5">
      <div className="flex flex-col gap-0.5">
        <h4 className="text-md font-semibold text-primary">Workspace settings</h4>
        <p className="text-sm text-tertiary">Rename or remove this workspace. Saving is simulated (~1.8s).</p>
      </div>

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Input label="Workspace name" defaultValue="Untitled workspace" />

        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" color="error" type="button" leading={<TrashIcon />} disabled={saving}>
            Delete
          </Button>
          <div className="flex items-center gap-3">
            <Button variant="tertiary" type="button" disabled={saving} onClick={() => setResult("idle")}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} leading={<CheckIcon />}>
              Save changes
            </Button>
          </div>
        </div>
      </form>

      <div className="min-h-5 text-sm">
        {result === "saved" ? <span className="text-success-primary">Saved — the primary spinner cleared and the row is interactive again.</span> : null}
        {result === "failed" ? <span className="text-error-primary">Couldn’t save. Try again — the button reset out of its pending state.</span> : null}
      </div>

      <div className="border-t border-secondary pt-4">
        <Field label="Simulated outcome">
          <SegmentedControl aria-label="Simulated outcome" value={outcome} options={OUTCOME_OPTIONS} onChange={(v) => setOutcome(v)} />
        </Field>
      </div>
    </Card>
  );
}

/* -------- Toolbar of ButtonUtility icon buttons -------- */

const TOOLBAR_CODE = `<Card variant="outlined" padding="none" role="toolbar" aria-label="Text formatting" className="flex items-center gap-1 p-1">
  <ButtonUtility variant="tertiary" icon={<Undo2Icon />} tooltip="Undo" />
  <ButtonUtility variant="tertiary" icon={<Redo2Icon />} tooltip="Redo" />
  <Separator orientation="vertical" className="mx-1" />
  <ButtonUtility variant="tertiary" icon={<BoldIcon />} tooltip="Bold" />
  <ButtonUtility variant="tertiary" icon={<ItalicIcon />} tooltip="Italic" />
  <ButtonUtility variant="tertiary" icon={<UnderlineIcon />} tooltip="Underline" />
  <Separator orientation="vertical" className="mx-1" />
  <ButtonUtility variant="tertiary" icon={<LinkIcon />} tooltip="Insert link" />
  <ButtonUtility variant="tertiary" icon={<ListIcon />} tooltip="Numbered list" />
  <ButtonUtility variant="tertiary" icon={<AlignLeftIcon />} tooltip="Align left" />
</Card>`;

function EditorToolbar() {
  return (
    <Card variant="outlined" padding="none" role="toolbar" aria-label="Text formatting" className="flex items-center gap-1 p-1">
      <ButtonUtility variant="tertiary" icon={<Undo2Icon />} tooltip="Undo" />
      <ButtonUtility variant="tertiary" icon={<Redo2Icon />} tooltip="Redo" />
      <Separator orientation="vertical" className="mx-1" />
      <ButtonUtility variant="tertiary" icon={<BoldIcon />} tooltip="Bold" />
      <ButtonUtility variant="tertiary" icon={<ItalicIcon />} tooltip="Italic" />
      <ButtonUtility variant="tertiary" icon={<UnderlineIcon />} tooltip="Underline" />
      <Separator orientation="vertical" className="mx-1" />
      <ButtonUtility variant="tertiary" icon={<LinkIcon />} tooltip="Insert link" />
      <ButtonUtility variant="tertiary" icon={<ListIcon />} tooltip="Numbered list" />
      <ButtonUtility variant="tertiary" icon={<AlignLeftIcon />} tooltip="Align left" />
    </Card>
  );
}

/* -------- CloseButton on a banner/card -------- */

const BANNER_CODE = `{/* light announcement banner */}
<Card className="flex items-center gap-3">
  <StarsIcon className="text-brand-secondary" />
  <p className="flex-1 text-sm text-secondary">We’ve shipped a redesigned dashboard.</p>
  <Button variant="link" size="sm" trailing={<ArrowRightIcon />}>See what’s new</Button>
  <CloseButton size="sm" label="Dismiss announcement" onClick={dismiss} />
</Card>

{/* dark promo banner — CloseButton theme="dark" for a constant-dark surface */}
<div className="flex items-center gap-3 rounded-xl bg-primary-solid p-4">
  <p className="flex-1 text-sm text-fg-white">Upgrade before Friday for 20% off.</p>
  <CloseButton theme="dark" size="sm" label="Dismiss promo" onClick={dismiss} />
</div>`;

function DismissibleBanners() {
  const [light, setLight] = React.useState(true);
  const [dark, setDark] = React.useState(true);

  if (!light && !dark) {
    return (
      <div className="flex w-full max-w-lg flex-col items-center gap-3 py-4">
        <p className="text-sm text-tertiary">Both banners dismissed.</p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setLight(true);
            setDark(true);
          }}
        >
          Bring them back
        </Button>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      {light ? (
        <Card className="flex items-center gap-3">
          <StarsIcon className="size-5 shrink-0 text-brand-secondary" />
          <p className="flex-1 text-sm text-secondary">We’ve shipped a redesigned dashboard.</p>
          <Button variant="link" size="sm" trailing={<ArrowRightIcon />} className="shrink-0">
            See what’s new
          </Button>
          <CloseButton size="sm" label="Dismiss announcement" onClick={() => setLight(false)} />
        </Card>
      ) : null}
      {dark ? (
        <div className="flex items-center gap-3 rounded-xl bg-primary-solid p-4">
          <p className="flex-1 text-sm text-fg-white">Upgrade before Friday for 20% off.</p>
          <CloseButton theme="dark" size="sm" label="Dismiss promo" onClick={() => setDark(false)} />
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- 2b · BEHAVIORAL PLAYGROUNDS */

/* -------- Loading / async -------- */

const LOADING_MODE_OPTIONS = [
  { value: "default", label: "Default (hide content)" },
  { value: "inline", label: "showTextWhileLoading" },
] as const;
type LoadingMode = "default" | "inline";

const LOADING_NOTE: Record<LoadingMode, string> = {
  default:
    "Default: the button keeps full opacity + its hover fill, the content turns invisible so the width never shifts, and a spinner centers. aria-busy is set and interaction is locked.",
  inline:
    "showTextWhileLoading keeps the label and puts the spinner in the leading slot in-flow (any leading/trailing icons drop out). Use it when the label itself is the progress message (“Saving…”).",
};

function buildLoadingCode(mode: LoadingMode): string {
  if (mode === "inline") {
    return `<Button loading={saving} showTextWhileLoading onClick={save}>
  {saving ? "Saving…" : "Save changes"}
</Button>`;
  }
  return `<Button loading={saving} onClick={save} leading={<CheckIcon />} trailing={<ArrowRightIcon />}>
  Save changes
</Button>`;
}

function LoadingPlayground() {
  const [mode, setMode] = React.useState<LoadingMode>("default");
  const [loading, setLoading] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 2000);
  }

  const inline = mode === "inline";

  return (
    <StoryPlayground
      title="Loading playground"
      description="Trigger a real submit and watch the pending affordance. Switch modes to compare the two loading treatments — both set aria-busy and lock interaction."
      preview={
        <Button
          variant="primary"
          loading={loading}
          showTextWhileLoading={inline}
          onClick={start}
          leading={inline ? undefined : <CheckIcon />}
          trailing={inline ? undefined : <ArrowRightIcon />}
        >
          {inline && loading ? "Saving…" : "Save changes"}
        </Button>
      }
      controls={
        <>
          <Field label="Loading mode">
            <SegmentedControl aria-label="Loading mode" value={mode} options={LOADING_MODE_OPTIONS} onChange={(v) => setMode(v)} />
          </Field>
          <button
            type="button"
            onClick={start}
            disabled={loading}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Submitting…" : "Trigger submit"}
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{LOADING_NOTE[mode]}</p>
          <CodeBlock code={buildLoadingCode(mode)} />
        </div>
      }
    />
  );
}

/* -------- Disabled in context -------- */

const DISABLED_CODE = String.raw`const [email, setEmail] = React.useState("");
const valid = /.+@.+\..+/.test(email.trim());

<form onSubmit={(e) => { e.preventDefault(); setEmail(""); }}>
  <Input label="Email address" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
  <Button type="submit" fullWidth disabled={!valid} trailing={<ArrowRightIcon />}>
    Continue
  </Button>
</form>`;

function DisabledPlayground() {
  const [email, setEmail] = React.useState("");
  const valid = /.+@.+\..+/.test(email.trim());

  return (
    <StoryPlayground
      title="Disabled in context"
      description="A gate the user can actually clear: the submit stays disabled until the email is valid. Disabled buttons keep their variant color at opacity-50 with cursor-not-allowed — never a gray swap."
      preview={
        <form
          className="flex w-full max-w-sm flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setEmail("");
          }}
        >
          <Input label="Email address" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" fullWidth disabled={!valid} trailing={<ArrowRightIcon />}>
            Continue
          </Button>
        </form>
      }
      controls={
        <>
          <ControlTextInput label="Type an email" value={email} onChange={setEmail} placeholder="you@company.com" />
          <button
            type="button"
            onClick={() => setEmail("")}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
          >
            Clear (re-disable)
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {valid ? "Valid email → the submit is enabled." : "Empty / invalid email → the submit is disabled (faded, cursor-not-allowed)."} `loading` disables
            the same way.
          </p>
          <CodeBlock code={DISABLED_CODE} />
        </div>
      }
    />
  );
}

/* -------- Overflow & full width -------- */

const WIDTH_OPTIONS = [
  { value: "narrow", label: "Narrow (180px)" },
  { value: "medium", label: "Medium (280px)" },
  { value: "wide", label: "Wide (420px)" },
] as const;
type WidthKey = "narrow" | "medium" | "wide";
const WIDTH_PX: Record<WidthKey, number> = { narrow: 180, medium: 280, wide: 420 };

const SHORT_LABEL = "Continue";
const LONG_LABEL = "Save changes and continue to the next step";

const OVERFLOW_OPTIONS = [
  { value: "truncate", label: "truncate" },
  { value: "wrap", label: "wrap" },
  { value: "visible", label: "visible" },
] as const;

function buildOverflowCode(width: WidthKey, fullWidth: boolean, longLabel: boolean, overflow: OverflowMode): string {
  const p: string[] = [];
  if (fullWidth) p.push("fullWidth");
  // `truncate` is the default, so a faithful snippet omits it — the reader should not
  // learn a prop spelling the library doesn't require.
  if (overflow !== "truncate") p.push(`overflow="${overflow}"`);
  p.push("trailing={<ArrowRightIcon />}");
  return `<div style={{ width: ${WIDTH_PX[width]} }}>
  <Button ${p.join(" ")}>
    ${longLabel ? LONG_LABEL : SHORT_LABEL}
  </Button>
</div>`;
}

/** What the CURRENT cell of the matrix demonstrates. The two modes do NOT need the same thing:
 *  `wrap` works on an unbounded button (a shrink-to-fit inline-flex box wraps against the space
 *  available to it), while `truncate` needs a real width bound or the button simply grows to its
 *  intrinsic size and never clips. Saying "both need a bound" would be wrong. */
function overflowNote(fullWidth: boolean, longLabel: boolean, overflow: OverflowMode): string {
  if (!longLabel) return "A short label fits, so no mode has anything to do. Turn on “Long label”.";
  if (overflow === "wrap") {
    return fullWidth
      ? "The label flows onto multiple lines, left-aligned. The fixed height becomes min-h-* + matching padding, so the button GROWS instead of overflowing."
      : "wrap needs no explicit bound: a shrink-to-fit button wraps against the width available to it, so it fits the container and grows taller. Compare truncate, which does need one.";
  }
  if (overflow === "visible") {
    return fullWidth
      ? 'fullWidth pins the BOX to the container, but overflow="visible" refuses to clip — so the label paints outside the button\'s own background. This is exactly why truncate is the default.'
      : 'overflow="visible" + intrinsic width: the button sizes to its nowrap label and pokes past the dashed container. Nothing clips it — that is the mode\'s whole point.';
  }
  return fullWidth
    ? "Bounded by fullWidth → the default truncate clips the label to one line with an ellipsis. The trailing icon keeps its place."
    : "The button is UNBOUNDED (no fullWidth, no max-w, no min-w-0), so it takes its intrinsic width and truncate never fires — nothing is too small to fit. Turn on Full width.";
}

function OverflowPlayground() {
  const [width, setWidth] = React.useState<WidthKey>("narrow");
  const [fullWidth, setFullWidth] = React.useState(true);
  const [longLabel, setLongLabel] = React.useState(true);
  const [overflow, setOverflow] = React.useState<OverflowMode>("truncate");

  return (
    <StoryPlayground
      title="Overflow & full width"
      description="Two independent axes. fullWidth decides the button's WIDTH (w-full vs intrinsic); overflow decides what the LABEL does once that width is too small — truncate (default) clips to an ellipsis, wrap flows onto multiple lines, visible refuses to do either. The dashed box is the container, so you can see what overflows it."
      preview={
        /* The dashed box IS the container — without a visible boundary "it overflows" is
           invisible, which is exactly how the old version of this story read as a bug. */
        <div className="rounded-lg border border-dashed border-primary p-2" style={{ width: WIDTH_PX[width] }}>
          <Button fullWidth={fullWidth} overflow={overflow} trailing={<ArrowRightIcon />}>
            {longLabel ? LONG_LABEL : SHORT_LABEL}
          </Button>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Container width" value={width} options={WIDTH_OPTIONS} onChange={(v) => setWidth(v)} />
          <Field label="overflow">
            <SegmentedControl aria-label="Overflow mode" value={overflow} options={OVERFLOW_OPTIONS} onChange={(v) => setOverflow(v)} />
          </Field>
          <ControlToggle label="Full width" checked={fullWidth} onChange={setFullWidth} />
          <ControlToggle label="Long label" checked={longLabel} onChange={setLongLabel} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{overflowNote(fullWidth, longLabel, overflow)}</p>
          <CodeBlock code={buildOverflowCode(width, fullWidth, longLabel, overflow)} />
        </div>
      }
    />
  );
}

/* -------- Icon-only needs aria-label -------- */

const ICONONLY_VARIANTS = ["primary", "secondary", "tertiary"] as const;

function buildIconOnlyCode(variant: (typeof ICONONLY_VARIANTS)[number], size: ButtonSize, labelled: boolean): string {
  const p: string[] = [];
  if (variant !== "primary") p.push(`variant="${variant}"`);
  if (size !== "md") p.push(`size="${size}"`);
  p.push("iconOnly");
  if (labelled) p.push('aria-label="Add item"');
  p.push("leading={<PlusIcon />}");
  return `<Button ${p.join(" ")} />`;
}

function IconOnlyPlayground() {
  const [variant, setVariant] = React.useState<(typeof ICONONLY_VARIANTS)[number]>("secondary");
  const [size, setSize] = React.useState<ButtonSize>("md");
  const [labelled, setLabelled] = React.useState(true);

  return (
    <StoryPlayground
      title="Icon-only needs an aria-label"
      description="An iconOnly button renders no text, so it MUST carry an aria-label — otherwise screen readers announce nothing and a dev-mode console warning fires. Toggle the label to see the accessible name appear and disappear."
      preview={
        <div className="flex flex-col items-center gap-3">
          {/* No children: `aria-label` is the ONLY labelling channel an iconOnly button has —
              matching buildIconOnlyCode's self-closing `<Button … />` exactly. */}
          <Button variant={variant} size={size} iconOnly leading={<PlusIcon />} aria-label={labelled ? "Add item" : undefined} />
          <p className="text-xs text-tertiary">
            Accessible name:{" "}
            {labelled ? (
              <code className="rounded bg-tertiary px-1 text-secondary">“Add item”</code>
            ) : (
              <span className="font-medium text-error-primary">(none — console warning)</span>
            )}
          </p>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Variant" value={variant} options={ICONONLY_VARIANTS} onChange={(v) => setVariant(v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
          <ControlToggle label="Provide aria-label" checked={labelled} onChange={setLabelled} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {labelled
              ? "Labelled — the button is announced as a “Add item” button."
              : "Unlabelled — open the console: [jenosize-ui] <Button iconOnly> requires an `aria-label`."}
          </p>
          <CodeBlock code={buildIconOnlyCode(variant, size, labelled)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- 3 · THE FAMILY */

/* -------- ButtonUtility playground -------- */

const UTILITY_VARIANT_OPTIONS = [
  { value: "secondary", label: "Secondary" },
  { value: "tertiary", label: "Tertiary" },
] as const;
const UTILITY_SIZE_OPTIONS = [
  { value: "xs", label: "xs (16px)" },
  { value: "sm", label: "sm (20px)" },
] as const;
const UTILITY_ICON_OPTIONS = [
  { value: "copy", label: "Copy" },
  { value: "edit", label: "Edit" },
  { value: "delete", label: "Delete" },
] as const;
type UtilityIconKey = (typeof UTILITY_ICON_OPTIONS)[number]["value"];
const UTILITY_ICON: Record<UtilityIconKey, React.ReactNode> = { copy: <CopyIcon />, edit: <EditIcon />, delete: <TrashIcon /> };
const UTILITY_ICON_NAME: Record<UtilityIconKey, string> = { copy: "CopyIcon", edit: "EditIcon", delete: "TrashIcon" };
const TOOLTIP_SIDE_OPTIONS = [
  { value: "top", label: "top" },
  { value: "right", label: "right" },
  { value: "bottom", label: "bottom" },
  { value: "left", label: "left" },
] as const;

type UtilityCfg = {
  variant: ButtonUtilityVariant;
  color: SemanticColor;
  size: ButtonUtilitySize;
  icon: UtilityIconKey;
  tooltip: string;
  tooltipSide: TooltipSide;
  disabled: boolean;
};

function buildUtilityCode(c: UtilityCfg): string {
  const p: string[] = [];
  if (c.variant !== "secondary") p.push(`variant="${c.variant}"`);
  if (c.color !== "neutral") p.push(`color="${c.color}"`);
  if (c.size !== "sm") p.push(`size="${c.size}"`);
  p.push(`icon={<${UTILITY_ICON_NAME[c.icon]} />}`);
  if (c.tooltip) p.push(`tooltip="${c.tooltip}"`);
  else p.push('aria-label="Utility action"');
  if (c.tooltipSide !== "top") p.push(`tooltipSide="${c.tooltipSide}"`);
  if (c.disabled) p.push("disabled");
  return `<ButtonUtility ${p.join(" ")} />`;
}

function UtilityPlayground() {
  const [cfg, setCfg] = React.useState<UtilityCfg>({
    variant: "secondary",
    color: "neutral",
    size: "sm",
    icon: "copy",
    tooltip: "Copy",
    tooltipSide: "top",
    disabled: false,
  });
  function set<K extends keyof UtilityCfg>(key: K, value: UtilityCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">ButtonUtility playground</h3>
        <p className="text-sm text-tertiary">
          The compact icon-only utility (used inside cards, tags, and toolbars). Its tooltip doubles as the aria-label — clear it and pass your own aria-label
          instead.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          <ButtonUtility
            variant={cfg.variant}
            color={cfg.color}
            size={cfg.size}
            icon={UTILITY_ICON[cfg.icon]}
            tooltip={cfg.tooltip || undefined}
            tooltipSide={cfg.tooltipSide}
            disabled={cfg.disabled}
            aria-label={cfg.tooltip ? undefined : "Utility action"}
          />
        </Card>

        <ControlPanel>
          <ControlSelect label="Variant" value={cfg.variant} options={UTILITY_VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          <ControlSelect label="Color (the glyph)" value={cfg.color} options={SEMANTIC_COLORS} onChange={(v) => set("color", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={UTILITY_SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Icon" value={cfg.icon} options={UTILITY_ICON_OPTIONS} onChange={(v) => set("icon", v)} />
          <ControlTextInput label="Tooltip (= aria-label)" value={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlSelect label="Tooltip side" value={cfg.tooltipSide} options={TOOLTIP_SIDE_OPTIONS} onChange={(v) => set("tooltipSide", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildUtilityCode(cfg)} />
    </section>
  );
}

/* -------- CloseButton playground -------- */

const CLOSE_SIZE_OPTIONS = [
  { value: "xs", label: "xs (28px)" },
  { value: "sm", label: "sm (36px)" },
  { value: "md", label: "md (40px)" },
  { value: "lg", label: "lg (44px)" },
] as const;
const CLOSE_THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

type CloseCfg = {
  size: CloseButtonSize;
  theme: CloseButtonTheme;
  label: string;
  disabled: boolean;
};

function buildCloseCode(c: CloseCfg): string {
  const p: string[] = [];
  if (c.size !== "sm") p.push(`size="${c.size}"`);
  if (c.theme !== "light") p.push(`theme="${c.theme}"`);
  if (c.label && c.label !== "Close") p.push(`label="${c.label}"`);
  if (c.disabled) p.push("disabled");
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
  return `<CloseButton${attrs} />`;
}

function ClosePlayground() {
  const [cfg, setCfg] = React.useState<CloseCfg>({ size: "sm", theme: "light", label: "Close", disabled: false });
  function set<K extends keyof CloseCfg>(key: K, value: CloseCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const isDark = cfg.theme === "dark";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">CloseButton playground</h3>
        <p className="text-sm text-tertiary">
          The standard dismiss well (dialogs, banners, slideouts). The X glyph is built in; the dark theme is a constant-white treatment for always-dark
          surfaces.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        {/* surface-ok: the dark branch is `bg-primary-solid`, an always-dark stage Card has no variant
            for. Splitting this into a Card for light and a bare div for dark would swap the element
            under CloseButton on every toggle, remounting the very control being demoed. */}
        <div
          className={`flex min-h-[160px] items-center justify-center rounded-lg border ${isDark ? "border-transparent bg-primary-solid" : "border-secondary bg-primary"}`}
        >
          <CloseButton size={cfg.size} theme={cfg.theme} label={cfg.label || "Close"} disabled={cfg.disabled} />
        </div>

        <ControlPanel>
          <ControlSelect label="Size" value={cfg.size} options={CLOSE_SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          <Field label="Theme">
            <SegmentedControl aria-label="Theme" value={cfg.theme} options={CLOSE_THEME_OPTIONS} onChange={(v) => set("theme", v)} />
          </Field>
          <ControlTextInput label="Label (aria-label)" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildCloseCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

const CLOSE_BUTTON_LABELS_NOTE =
  "Every ✕ in the library routes through CloseButton — a Dialog's, a Drawer's, a Toast's, a Popover's — so its accessible name is one key reaching all of them. Its scope is `closeButton`, not `button`: a Button's text is content the caller already passes in.";

const CLOSE_BUTTON_LABELS_CODE = `import { CloseButton, JenosizeUIProvider } from "jenosize-ui";

{/* One key, every ✕ in the library — Dialog, Drawer, Toast, Popover. */}
<JenosizeUIProvider labels={{ closeButton: { close: "ปิด" } }}>{children}</JenosizeUIProvider>

{/* Per instance, where one ✕ needs to say what it closes. */}
<CloseButton labels={{ close: "ปิดหน้าต่างการตั้งค่า" }} />

{/* Button itself has NO labels scope: its label is \`children\`, which you already supply. */}`;

export function ButtonPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Button"
        description="Four emphases (primary · secondary · tertiary · link) × six semantic colors × five sizes (xs·sm·md·lg·xl), with icon, loading, icon-only, and full-width treatments — plus the ButtonUtility and CloseButton family. Polymorphic via Base UI's render prop."
        importLine={'import { Button, ButtonUtility, CloseButton } from "jenosize-ui"'}
      />

      {/* ============================ 1 · KITCHEN-SINK PLAYGROUND ============================ */}
      <ButtonPlayground />

      {/* ================================= 2 · STORIES ====================================== */}
      <Category
        title="Stories"
        description="Button doing real work — the action rows, toolbars, and banners it actually ships in, then how it behaves under real conditions."
      />

      <ExampleBlock
        hero
        title="A form’s action row"
        description="The canonical layout: a destructive action on the left, cancel + primary submit on the right. Click Save changes to run an async submit (flip the outcome to watch the pending state resolve to success or error)."
        code={ACTION_ROW_CODE}
      >
        <ActionRowCard />
      </ExampleBlock>

      <ExampleBlock
        title="An editor toolbar"
        description="A row of ButtonUtility icon buttons grouped by dividers. Each tooltip doubles as its accessible name, so the whole toolbar is operable without visible labels. Hover or focus any button to see the tooltip."
        code={TOOLBAR_CODE}
      >
        <EditorToolbar />
      </ExampleBlock>

      <ExampleBlock
        title="Dismissible banners"
        description={
          'CloseButton is the dismiss affordance for banners and cards. The light banner pairs it with a brand link CTA; the dark promo uses theme="dark" for a constant-white glyph on an always-dark surface. Dismiss either, then bring them back.'
        }
        code={BANNER_CODE}
      >
        <DismissibleBanners />
      </ExampleBlock>

      {/* ============================ 2b · BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the pending window of an async submit, a disabled gate, a label that outgrows its container, and the icon-only accessibility contract — each one you can drive."
      />

      <LoadingPlayground />
      <DisabledPlayground />
      <OverflowPlayground />
      <IconOnlyPlayground />

      {/* ============================== 3 · THE FAMILY ====================================== */}
      <Category
        title="The Button family"
        description="ButtonUtility and CloseButton — the two icon-only siblings, each with its own fully-configurable playground."
      />

      <UtilityPlayground />
      <ClosePlayground />

      {/* =============================== 4 · REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every variant, size, icon slot, and state. Coverage lives here so the stories above can stay focused. Use each block’s theme toggle to check light AND dark."
      />

      <ExampleBlock
        title="Emphasis × color"
        description="The full matrix: each of the four emphases (primary · secondary · tertiary · link) across all six semantic colors (neutral · brand · success · warning · error · info). `color` is orthogonal to `variant` — the old destructive tier is simply the error column, and link-gray is link + neutral."
        code={`{/* primary — solid fill per tone (white label, skeuomorphic lift + gloss) */}
<Button color="neutral">Neutral</Button>
<Button color="brand">Brand</Button>
<Button color="success">Success</Button>
<Button color="warning">Warning</Button>
<Button color="error">Error</Button>
<Button color="info">Info</Button>

{/* secondary — white box; the ring + label take the tone */}
<Button variant="secondary" color="neutral">Neutral</Button>
<Button variant="secondary" color="brand">Brand</Button>
<Button variant="secondary" color="success">Success</Button>
<Button variant="secondary" color="warning">Warning</Button>
<Button variant="secondary" color="error">Error</Button>
<Button variant="secondary" color="info">Info</Button>

{/* tertiary — ghost; the tone shows in the label + the hover wash */}
<Button variant="tertiary" color="neutral">Neutral</Button>
<Button variant="tertiary" color="brand">Brand</Button>
<Button variant="tertiary" color="success">Success</Button>
<Button variant="tertiary" color="warning">Warning</Button>
<Button variant="tertiary" color="error">Error</Button>
<Button variant="tertiary" color="info">Info</Button>

{/* link — no box; the tone drives the label + the fade-in underline */}
<Button variant="link" color="neutral">Neutral</Button>
<Button variant="link" color="brand">Brand</Button>
<Button variant="link" color="success">Success</Button>
<Button variant="link" color="warning">Warning</Button>
<Button variant="link" color="error">Error</Button>
<Button variant="link" color="info">Info</Button>`}
      >
        <div className="flex w-full flex-col gap-5">
          {EMPHASES.map((v) => (
            <div key={v} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-tertiary">{titleCase(v)}</span>
              <div className="flex flex-wrap items-center gap-4">
                {SEMANTIC_COLORS.map((c) => (
                  <Button key={c} variant={v} color={c}>
                    {titleCase(c)}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="xs (h-8) · sm (h-9) · md (h-10) · lg (h-11) · xl (h-12).">
        {SIZES.map((s) => (
          <Button key={s} size={s}>
            Button
          </Button>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="With icons"
        description="Leading and trailing icons, auto-sized to the control. Hover: icons rest LIGHTER than the label (gray-400 on secondary/tertiary, white/60 on solids) and darken one step separately."
        code={`{/* leading icons */}
<Button leading={<CheckIcon />}>Save changes</Button>
<Button variant="secondary" leading={<EditIcon />}>Edit</Button>
<Button color="error" leading={<TrashIcon />}>Delete</Button>

{/* trailing icons */}
<Button trailing={<ArrowRightIcon />}>Continue</Button>
<Button variant="secondary" trailing={<ArrowRightIcon />}>Next step</Button>
<Button variant="secondary" color="error" trailing={<TrashIcon />}>Remove</Button>`}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button leading={<CheckIcon />}>Save changes</Button>
          <Button variant="secondary" leading={<EditIcon />}>
            Edit
          </Button>
          <Button color="error" leading={<TrashIcon />}>
            Delete
          </Button>
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button trailing={<ArrowRightIcon />}>Continue</Button>
          <Button variant="secondary" trailing={<ArrowRightIcon />}>
            Next step
          </Button>
          <Button variant="secondary" color="error" trailing={<TrashIcon />}>
            Remove
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icon only"
        description="Square button; requires an aria-label. Works on every emphasis and color — toolbar-style secondary/tertiary and the error tone included."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {SIZES.map((s) => (
            <Button key={s} size={s} iconOnly aria-label="Add" leading={<PlusIcon />} />
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="secondary" iconOnly aria-label="Copy" leading={<CopyIcon />} />
          <Button variant="tertiary" iconOnly aria-label="Edit" leading={<EditIcon />} />
          <Button color="error" iconOnly aria-label="Delete" leading={<TrashIcon />} />
          <Button variant="tertiary" color="error" iconOnly aria-label="Delete" leading={<TrashIcon />} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Link buttons"
        description="Links have no box — size scales only the label text (xs–md text-sm, lg–xl text-md) and gap. Hover: the underline fades in (brand on the default link, neutral on color='neutral', currentColor on color='error') and icons tint separately."
        code={`{/* size scale — only the label text + gap grow */}
<Button variant="link" size="xs">Link xs</Button>
<Button variant="link" size="sm">Link sm</Button>
<Button variant="link" size="md">Link md</Button>
<Button variant="link" size="lg">Link lg</Button>
<Button variant="link" size="xl">Link xl</Button>

{/* icons + link colors — brand · neutral · error */}
<Button variant="link" leading={<PlusIcon />}>With icon</Button>
<Button variant="link" trailing={<ArrowRightIcon />}>Continue</Button>
<Button variant="link" color="neutral" trailing={<ArrowRightIcon />}>Learn more</Button>
<Button variant="link" color="error" leading={<TrashIcon />}>Delete account</Button>`}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {SIZES.map((s) => (
            <Button key={s} variant="link" size={s}>
              Link {s}
            </Button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="link" leading={<PlusIcon />}>
            With icon
          </Button>
          <Button variant="link" trailing={<ArrowRightIcon />}>
            Continue
          </Button>
          <Button variant="link" color="neutral" trailing={<ArrowRightIcon />}>
            Learn more
          </Button>
          <Button variant="link" color="error" leading={<TrashIcon />}>
            Delete account
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Loading"
        description="Default (UUI): full opacity + hover fill, content turns invisible (width stays stable), spinner centers, aria-busy + interaction disabled. showTextWhileLoading keeps the label with an inline spinner."
        code={`{/* default — content turns invisible, a spinner centers, width stays stable */}
<Button variant="primary" loading>Saving</Button>
<Button variant="secondary" loading>Saving</Button>
<Button variant="tertiary" loading>Saving</Button>
<Button color="error" loading>Saving</Button>
<Button variant="secondary" color="error" loading>Saving</Button>
<Button variant="link" loading>Saving</Button>
<Button iconOnly loading aria-label="Saving" leading={<PlusIcon />} />

{/* showTextWhileLoading — label stays, spinner sits inline in the leading slot */}
<Button loading showTextWhileLoading>Saving…</Button>
<Button variant="secondary" loading showTextWhileLoading>Saving…</Button>`}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button variant="primary" loading>
            Saving
          </Button>
          <Button variant="secondary" loading>
            Saving
          </Button>
          <Button variant="tertiary" loading>
            Saving
          </Button>
          <Button color="error" loading>
            Saving
          </Button>
          <Button variant="secondary" color="error" loading>
            Saving
          </Button>
          <Button variant="link" loading>
            Saving
          </Button>
          <Button iconOnly loading aria-label="Saving" leading={<PlusIcon />} />
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          <Button loading showTextWhileLoading>
            Saving…
          </Button>
          <Button variant="secondary" loading showTextWhileLoading>
            Saving…
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Faded to opacity-50 (emphasis + color retained, plus the dimmed skeuomorphic shadow), cursor-not-allowed — across every emphasis, at the default color and at color='error'."
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {EMPHASES.map((v) => (
            <Button key={v} variant={v} disabled>
              {titleCase(v)}
            </Button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-4">
          {EMPHASES.map((v) => (
            <Button key={v} variant={v} color="error" disabled>
              {titleCase(v)} error
            </Button>
          ))}
          <Button iconOnly disabled aria-label="Add" leading={<PlusIcon />} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus ring"
        description="Tab to each — an OUTSET 2px brand outline at a 2px transparent offset (color='error' recolors it to the error ring); never clipped, no painted gap."
      >
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button color="error">Error</Button>
        <Button variant="secondary" color="error">
          Secondary error
        </Button>
        <Button variant="link">Link</Button>
        <Button variant="link" color="error">
          Link error
        </Button>
      </ExampleBlock>

      <ExampleBlock
        title="Full width"
        description="fullWidth stretches to the container; labels never wrap (whitespace-nowrap). className stays layout-only per house rules (self-start here — never restyling)."
        code={`<div className="flex w-full max-w-xs flex-col gap-3">
  {/* stretches to the full container width */}
  <Button fullWidth>Continue</Button>

  {/* full width with a leading icon */}
  <Button variant="secondary" fullWidth leading={<PlusIcon />}>Add item</Button>

  {/* a long label never wraps — it stays on one line */}
  <Button fullWidth trailing={<ArrowRightIcon />}>A deliberately very long call-to-action label</Button>

  {/* className is layout-only: self-start, never restyling internals */}
  <Button variant="secondary" className="self-start">self-start via className</Button>
</div>`}
      >
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button fullWidth>Continue</Button>
          <Button variant="secondary" fullWidth leading={<PlusIcon />}>
            Add item
          </Button>
          <Button fullWidth trailing={<ArrowRightIcon />}>
            A deliberately very long call-to-action label
          </Button>
          <Button variant="secondary" className="self-start">
            self-start via className
          </Button>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Seamless (inside an Input add-on)"
        description="seamless drops the button's own box — radius, shadow, ring, background and the offset focus outline — so it sits FLUSH inside an <Input> add-on slot. The slot supplies the divider + size-matched bleed and owns the focus ring, and the button ADOPTS the field's size (the sm field below shrinks its add-on even though the Button's own default is md). It is a slot affordance, not a standalone look."
        code={`{/* md field — an iconOnly secondary Button as the trailing add-on */}
<Input
  label="Invite link"
  defaultValue="https://acme.jenosize.app/i/abc123"
  trailingAddon={<Button variant="secondary" iconOnly seamless leading={<CopyIcon />} aria-label="Copy invite link" />}
/>

{/* sm field — the same add-on adopts the field size from the slot */}
<Input
  size="sm"
  label="Invite link (sm field)"
  defaultValue="https://acme.jenosize.app/i/abc123"
  trailingAddon={<Button variant="secondary" iconOnly seamless leading={<CopyIcon />} aria-label="Copy invite link" />}
/>`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input
            label="Invite link"
            defaultValue="https://acme.jenosize.app/i/abc123"
            trailingAddon={<Button variant="secondary" iconOnly seamless leading={<CopyIcon />} aria-label="Copy invite link" />}
          />
          <Input
            size="sm"
            label="Invite link (sm field)"
            defaultValue="https://acme.jenosize.app/i/abc123"
            trailingAddon={<Button variant="secondary" iconOnly seamless leading={<CopyIcon />} aria-label="Copy invite link" />}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Polymorphic (render)"
        description="Render as an anchor — styling is preserved, no `as` prop."
        code={`{/* box button rendered as an anchor */}
<Button render={<a href="#/components/button" />}>Link button</Button>

{/* link variant rendered as an anchor */}
<Button variant="link" render={<a href="#/components/button" />} trailing={<ArrowRightIcon />}>Anchor link button</Button>`}
      >
        <Button render={<a href="#/components/button" />}>Link button</Button>
        <Button variant="link" render={<a href="#/components/button" />} trailing={<ArrowRightIcon />}>
          Anchor link button
        </Button>
      </ExampleBlock>

      <ExampleBlock
        title="ButtonUtility — variants × sizes"
        description="Compact icon-only utility: secondary (white fill + ring) · tertiary (ghost), in xs (16px icon) and sm (20px icon), plus disabled."
        code={`{/* secondary — white fill + ring (sm 20px · xs 16px) */}
<ButtonUtility icon={<CopyIcon />} tooltip="Copy (secondary sm)" />
<ButtonUtility size="xs" icon={<CopyIcon />} tooltip="Copy (secondary xs)" />

{/* tertiary — ghost (sm · xs) */}
<ButtonUtility variant="tertiary" icon={<EditIcon />} tooltip="Edit (tertiary sm)" />
<ButtonUtility variant="tertiary" size="xs" icon={<TrashIcon />} tooltip="Delete (tertiary xs)" />

{/* disabled */}
<ButtonUtility icon={<CopyIcon />} tooltip="Disabled" disabled />`}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          <ButtonUtility icon={<CopyIcon />} tooltip="Copy (secondary sm)" />
          <ButtonUtility size="xs" icon={<CopyIcon />} tooltip="Copy (secondary xs)" />
          <ButtonUtility variant="tertiary" icon={<EditIcon />} tooltip="Edit (tertiary sm)" />
          <ButtonUtility variant="tertiary" size="xs" icon={<TrashIcon />} tooltip="Delete (tertiary xs)" />
          <ButtonUtility icon={<CopyIcon />} tooltip="Disabled" disabled />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="ButtonUtility — tones × variants"
        description="color tints the GLYPH; variant owns the BOX. The two are orthogonal, so a destructive utility is a ghost with a red mark rather than a red button — the same six-tone axis Button and Badge use. Every tone steps on hover as well as at rest: over the ghost wash, success and warning at rest measure 2.97 and 2.95, under WCAG 1.4.11's 3:1 for an interactive glyph, so the step is part of the recipe rather than polish."
        code={`{/* tertiary — a ghost box, tinted glyph */}
<ButtonUtility variant="tertiary" color="neutral" icon={<CopyIcon />} tooltip="neutral" />
<ButtonUtility variant="tertiary" color="brand" icon={<CopyIcon />} tooltip="brand" />
<ButtonUtility variant="tertiary" color="success" icon={<CopyIcon />} tooltip="success" />
<ButtonUtility variant="tertiary" color="warning" icon={<CopyIcon />} tooltip="warning" />
<ButtonUtility variant="tertiary" color="error" icon={<CopyIcon />} tooltip="error" />
<ButtonUtility variant="tertiary" color="info" icon={<CopyIcon />} tooltip="info" />

{/* secondary — the same six tones inside the ringed white box */}
<ButtonUtility color="neutral" icon={<CopyIcon />} tooltip="neutral" />
<ButtonUtility color="brand" icon={<CopyIcon />} tooltip="brand" />
<ButtonUtility color="success" icon={<CopyIcon />} tooltip="success" />
<ButtonUtility color="warning" icon={<CopyIcon />} tooltip="warning" />
<ButtonUtility color="error" icon={<CopyIcon />} tooltip="error" />
<ButtonUtility color="info" icon={<CopyIcon />} tooltip="info" />`}
      >
        <div className="flex w-full flex-col gap-4">
          {(["tertiary", "secondary"] as const).map((variant) => (
            <div key={variant} className="flex flex-wrap items-center gap-4">
              {SEMANTIC_COLORS.map((color) => (
                <ButtonUtility key={color} variant={variant} color={color} icon={<CopyIcon />} tooltip={`${color} (${variant})`} />
              ))}
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="CloseButton — sizes × themes"
        description="The square dismiss well in xs–lg, light theme on normal surfaces and dark theme on a constant-dark surface."
        code={`{/* light theme — normal surfaces (xs · sm · md · lg + disabled) */}
<CloseButton size="xs" label="Close (xs)" />
<CloseButton size="sm" label="Close (sm)" />
<CloseButton size="md" label="Close (md)" />
<CloseButton size="lg" label="Close (lg)" />
<CloseButton disabled label="Close (disabled)" />

{/* dark theme — constant-white glyph on an always-dark surface */}
<div className="flex items-center gap-2 rounded-lg bg-primary-solid p-2">
  <span className="px-1 text-sm font-medium text-fg-white">Dark surface</span>
  <CloseButton theme="dark" size="xs" label="Close (xs)" />
  <CloseButton theme="dark" size="sm" label="Close (sm)" />
  <CloseButton theme="dark" size="md" label="Close (md)" />
  <CloseButton theme="dark" size="lg" label="Close (lg)" />
</div>`}
      >
        <div className="flex w-full flex-wrap items-center gap-4">
          {(["xs", "sm", "md", "lg"] as const).map((s) => (
            <CloseButton key={s} size={s} label={`Close (${s})`} />
          ))}
          <CloseButton disabled label="Close (disabled)" />
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-primary-solid p-2">
          <span className="px-1 text-sm font-medium text-fg-white">Dark surface</span>
          {(["xs", "sm", "md", "lg"] as const).map((s) => (
            <CloseButton key={s} theme="dark" size={s} label={`Close (${s})`} />
          ))}
        </div>
      </ExampleBlock>
      <LabelsBlock note={CLOSE_BUTTON_LABELS_NOTE} code={CLOSE_BUTTON_LABELS_CODE} />
    </div>
  );
}
