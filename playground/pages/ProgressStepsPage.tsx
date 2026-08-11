import * as React from "react";

import {
  Button,
  Card,
  Callout,
  Input,
  ProgressSteps,
  StepPanel,
  useSteps,
  type StepConnector,
  type StepItem,
  type StepMarker,
  type StepMount,
  type StepOrientation,
  type StepSize,
} from "../../src";
import { BuildingIcon, CircleCheckIcon, CreditCardIcon, Share2Icon, UserIcon, UsersIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ───────────────────────────────────────────────────────────── control vocabularies */

const MARKERS: ReadonlyArray<{ label: string; value: StepMarker }> = [
  { label: "number", value: "number" },
  { label: "dot", value: "dot" },
  { label: "icon", value: "icon" },
  { label: "featured", value: "featured" },
  { label: "bar", value: "bar" },
];
const CONNECTORS: ReadonlyArray<{ label: string; value: StepConnector }> = [
  { label: "line", value: "line" },
  { label: "dot", value: "dot" },
  { label: "dashed", value: "dashed" },
  { label: "none", value: "none" },
];
const ORIENTATIONS: ReadonlyArray<{ label: string; value: StepOrientation }> = [
  { label: "horizontal", value: "horizontal" },
  { label: "vertical", value: "vertical" },
];
const SIZES: ReadonlyArray<{ label: string; value: StepSize }> = [
  { label: "sm", value: "sm" },
  { label: "md", value: "md" },
  { label: "lg", value: "lg" },
];
const MOUNTS: ReadonlyArray<{ label: string; value: StepMount }> = [
  { label: "visited", value: "visited" },
  { label: "all", value: "all" },
  { label: "current", value: "current" },
];

/* A caption above a reference row. Same shape the other reference appendices use. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      {children}
    </div>
  );
}

/* ───────────────────────────────────────────────────────────── reset (every demo has one) */

/* Every preview on this page is otherwise ONE-WAY: a wizard keeps its `completed` set and its
 * typed panel text, and a reference rail that is clicked stops documenting what its caption says
 * until the page is reloaded.
 *
 * `steps.reset()` alone is not enough for either. The panels hold UNCONTROLLED <Input>s and
 * StepPanel defaults to mount="visited", so typed text survives it; and on a reference rail
 * reset() is actively wrong — it commits an EMPTY completed set, so a rail built with
 * `defaultCompleted: ["one"]` would come back with no completed step at all. Remounting the
 * subtree is what makes "back to first paint" honest, so that is the mechanism, with reset()
 * alongside it wherever the hook instance outlives the remount. */
function useResetKey(): readonly [number, () => void] {
  const [nonce, bump] = React.useReducer((n: number) => n + 1, 0);
  return [nonce, bump] as const;
}

/* Never `disabled`: typed panel text is not observable state, so a disabled Reset would lie
 * exactly when there IS something to clear. `size` follows the row it joins, and `variant` follows
 * whether it HAS a row: beside Back/Continue the neighbours say it is a button, so `tertiary` keeps
 * it quiet; standing alone above a reference stage a boxless button reads as stray label text, so
 * that one is `secondary`. */
function ResetButton({ onClick, size = "sm", variant = "tertiary" }: { onClick: () => void; size?: "sm" | "md"; variant?: "tertiary" | "secondary" }) {
  return (
    <Button variant={variant} size={size} type="button" onClick={onClick}>
      Reset
    </Button>
  );
}

/* The `controls` slot of a block whose rails can be reset. It goes there rather than in `children`
 * for one reason: a block without a hand-written `code` prop SERIALIZES its children into the Code
 * tab, so a Reset in there would ship page-local demo furniture as documented source. `controls` is
 * not serialized. */
function resetControl(onClick: () => void) {
  return (
    <div className="flex">
      <ResetButton variant="secondary" onClick={onClick} />
    </div>
  );
}

/* An ExampleBlock whose rails can be put back to first paint — one Reset per block, remounting
 * every rail inside it at once. The key is cloned onto the single child rather than wrapped in a
 * Fragment so serialization is byte-identical (the serializer already drops `key`).
 *
 * Deliberately has NO `code` prop: `snippet:check` resolves `code={SOME_CONST}` at the ExampleBlock
 * call site and refuses to pass a snippet it cannot read, so forwarding one through a wrapper would
 * make it unreadable. The two blocks that DO carry hand-written source open their own ExampleBlock
 * below. */
function ResettableExample({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  const [nonce, reset] = useResetKey();
  return (
    <ExampleBlock title={title} description={description} controls={resetControl(reset)}>
      {React.isValidElement(children) ? React.cloneElement(children, { key: nonce }) : <React.Fragment key={nonce}>{children}</React.Fragment>}
    </ExampleBlock>
  );
}

/* ───────────────────────────────────────────────────── 1 · kitchen-sink playground */

interface Cfg {
  marker: StepMarker;
  labels: boolean;
  connector: StepConnector;
  orientation: StepOrientation;
  size: StepSize;
  count: "3" | "5";
  descriptions: boolean;
  disabledStep: boolean;
  errorStep: boolean;
}

const KITCHEN_LABELS = ["Your details", "Company details", "Invite your team", "Add your socials", "Review"] as const;
const KITCHEN_DESCRIPTIONS = ["Name and email", "Website and location", "Start collaborating", "Automatic sharing", "Check and confirm"] as const;

/* The glyph AND its identifier, because the code-gen has to serialize what the preview renders and a
 * React element cannot be printed back as `<UserIcon />`. Same reason `MARKERS` carries label+value. */
const KITCHEN_ICONS = [
  { name: "UserIcon", node: <UserIcon /> },
  { name: "BuildingIcon", node: <BuildingIcon /> },
  { name: "UsersIcon", node: <UsersIcon /> },
  { name: "Share2Icon", node: <Share2Icon /> },
  { name: "CircleCheckIcon", node: <CircleCheckIcon /> },
] as const;

/* Only two of the four markers read `StepItem.icon` — and an item that carries none falls back to the
 * step NUMBER, which is how the `icon` option used to be an invisible no-op here. ONE predicate, read
 * by the preview and by the snippet, so the two cannot answer it differently. */
const wantsIcon = (marker: StepMarker) => marker === "icon" || marker === "featured";

function kitchenItems(c: Cfg): StepItem<string>[] {
  const n = Number(c.count);
  return KITCHEN_LABELS.slice(0, n).map((label, i) => ({
    value: `s${i + 1}`,
    label,
    description: c.descriptions ? KITCHEN_DESCRIPTIONS[i] : undefined,
    icon: wantsIcon(c.marker) ? KITCHEN_ICONS[i]?.node : undefined,
    disabled: c.disabledStep && i === n - 1,
    status: c.errorStep && i === 1 ? ("error" as const) : undefined,
  }));
}

/** Serialised from the SAME config the preview renders from, so the two cannot drift. */
function buildKitchenCode(c: Cfg): string {
  const item = (label: string, i: number) => {
    const parts = [`value: "s${i + 1}"`, `label: ${JSON.stringify(label)}`];
    if (c.descriptions) parts.push(`description: ${JSON.stringify(KITCHEN_DESCRIPTIONS[i])}`);
    if (wantsIcon(c.marker)) parts.push(`icon: <${KITCHEN_ICONS[i]?.name} />`);
    if (c.disabledStep && i === Number(c.count) - 1) parts.push("disabled: true");
    if (c.errorStep && i === 1) parts.push('status: "error"');
    return `  { ${parts.join(", ")} },`;
  };
  const view: string[] = [];
  if (c.marker !== "number") view.push(`marker="${c.marker}"`);
  if (!c.labels) view.push(`labels={false}`);
  if (c.connector !== "line") view.push(`connector="${c.connector}"`);
  if (c.orientation !== "horizontal") view.push(`orientation="${c.orientation}"`);
  if (c.size !== "md") view.push(`size="${c.size}"`);
  return [
    `const STEPS = [`,
    ...KITCHEN_LABELS.slice(0, Number(c.count)).map((label, i) => item(label, i)),
    `] as const satisfies readonly StepItem[];`,
    ``,
    `function Wizard() {`,
    `  const steps = useSteps({ items: STEPS });`,
    `  return <ProgressSteps steps={steps}${view.length > 0 ? " " + view.join(" ") : ""} />;`,
    `}`,
  ].join("\n");
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<Cfg>({
    marker: "number",
    labels: true,
    connector: "line",
    orientation: "horizontal",
    size: "md",
    count: "3",
    descriptions: true,
    disabledStep: false,
    errorStep: false,
  });
  const set = <K extends keyof Cfg>(key: K, value: Cfg[K]) => setCfg((p) => ({ ...p, [key]: value }));

  const items = React.useMemo(() => kitchenItems(cfg), [cfg]);
  const steps = useSteps({ items });

  return (
    <StoryPlayground
      title="Playground"
      description="Every axis at once. The rail is a read-only indicator — it is driven by a real useSteps() instance, and the buttons below are what move the cursor."
      layout="stack"
      preview={
        <div className="flex w-full flex-col gap-6">
          <ProgressSteps steps={steps} marker={cfg.marker} labels={cfg.labels} connector={cfg.connector} orientation={cfg.orientation} size={cfg.size} />
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
              Back
            </Button>
            <Button size="sm" onClick={() => void steps.next()} disabled={steps.isLast}>
              Continue
            </Button>
            {/* wizard-only — `cfg` belongs to the control panel, so Reset must not touch it */}
            <ResetButton onClick={() => steps.reset()} />
          </div>
        </div>
      }
      controls={
        <ControlPanel>
          <ControlSelect label="marker" value={cfg.marker} options={MARKERS} onChange={(v) => set("marker", v)} />
          <ControlSelect label="connector" value={cfg.connector} options={CONNECTORS} onChange={(v) => set("connector", v)} />
          <ControlSelect label="orientation" value={cfg.orientation} options={ORIENTATIONS} onChange={(v) => set("orientation", v)} />
          <ControlSelect label="size" value={cfg.size} options={SIZES} onChange={(v) => set("size", v)} />
          <ControlSelect
            label="steps"
            value={cfg.count}
            options={[
              { label: "3", value: "3" as const },
              { label: "5", value: "5" as const },
            ]}
            onChange={(v) => set("count", v)}
          />
          <ControlToggle label="labels" checked={cfg.labels} onChange={(v) => set("labels", v)} />
          <ControlToggle label="descriptions" checked={cfg.descriptions} onChange={(v) => set("descriptions", v)} />
          <ControlToggle label="last step disabled" checked={cfg.disabledStep} onChange={(v) => set("disabledStep", v)} />
          <ControlToggle label="step 2 in error" checked={cfg.errorStep} onChange={(v) => set("errorStep", v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildKitchenCode(cfg)} />}
    />
  );
}

/* ─────────────────────────────────────────────────────────── 2 · stories */

const CHECKOUT_CODE = `const STEPS = [
  { value: "cart", label: "Cart", description: "2 items" },
  { value: "address", label: "Address", description: "Where to ship" },
  { value: "payment", label: "Payment", description: "Card or transfer" },
  { value: "review", label: "Review", description: "Check and confirm" },
] as const satisfies readonly StepItem[];

function Checkout() {
  const steps = useSteps({ items: STEPS });
  return (
    <>
      <ProgressSteps steps={steps} />
      <StepPanel steps={steps} />

      <div className="flex justify-between">
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => steps.back()} disabled={steps.isFirst}>
            Back
          </Button>
          {/* reset() clears current + completed + errors; visited is deliberately kept */}
          <Button variant="tertiary" onClick={() => steps.reset()}>
            Reset
          </Button>
        </div>
        <Button onClick={() => void steps.next()} loading={steps.validating}>
          {steps.isLast ? "Place order" : "Continue"}
        </Button>
      </div>
    </>
  );
}`;

function CheckoutStory() {
  const items = React.useMemo<StepItem<string>[]>(
    () => [
      { value: "cart", label: "Cart", description: "2 items", content: <p className="text-sm text-tertiary">Your basket: 1 × Keyboard, 1 × Cable.</p> },
      {
        value: "address",
        label: "Address",
        description: "Where to ship",
        content: (
          <div className="flex flex-col gap-3">
            <Input label="Street" placeholder="221B Baker Street" />
            <Input label="City" placeholder="London" />
          </div>
        ),
      },
      { value: "payment", label: "Payment", description: "Card or transfer", content: <Input label="Card number" placeholder="4242 4242 4242 4242" /> },
      { value: "review", label: "Review", description: "Check and confirm", content: <p className="text-sm text-tertiary">Everything looks right?</p> },
    ],
    []
  );
  const steps = useSteps({ items });
  const [nonce, bump] = useResetKey();

  return (
    <ExampleBlock
      title="Checkout"
      description="The everyday case — four steps, numbered markers, real Field controls in the panels, and Back/Continue driven by the hook."
      code={CHECKOUT_CODE}
    >
      <div className="flex w-full flex-col gap-6">
        <ProgressSteps steps={steps} />
        <Card padding="md">
          {/* keyed so Reset also clears the Street/City/Card fields, which are uncontrolled */}
          <StepPanel key={nonce} steps={steps} />
        </Card>
        <div className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => steps.back()} disabled={steps.isFirst}>
              Back
            </Button>
            <ResetButton
              size="md"
              onClick={() => {
                steps.reset();
                bump();
              }}
            />
          </div>
          <Button onClick={() => void steps.next()} loading={steps.validating}>
            {steps.isLast ? "Place order" : "Continue"}
          </Button>
        </div>
      </div>
    </ExampleBlock>
  );
}

const ONBOARDING_CODE = `const STEPS = [
  { value: "profile", label: "Your profile", description: "Name and photo", icon: <UserIcon /> },
  { value: "company", label: "Company", description: "Where you work", icon: <BuildingIcon /> },
  { value: "team", label: "Invite your team", description: "Up to 5 seats", icon: <UsersIcon /> },
  { value: "billing", label: "Billing", description: "Start your trial", icon: <CreditCardIcon /> },
] as const satisfies readonly StepItem[];

function Onboarding() {
  const steps = useSteps({ items: STEPS });
  return (
    <div className="flex gap-8">
      <ProgressSteps steps={steps} orientation="vertical" marker="icon" className="w-56 shrink-0" />
      <StepPanel steps={steps} className="flex-1" />
    </div>
  );
}`;

function OnboardingStory() {
  const items = React.useMemo<StepItem<string>[]>(
    () => [
      {
        value: "profile",
        label: "Your profile",
        description: "Name and photo",
        icon: <UserIcon />,
        content: <Input label="Full name" placeholder="Ada Lovelace" />,
      },
      {
        value: "company",
        label: "Company",
        description: "Where you work",
        icon: <BuildingIcon />,
        content: <Input label="Company" placeholder="Analytical Engines Ltd" />,
      },
      {
        value: "team",
        label: "Invite your team",
        description: "Up to 5 seats",
        icon: <UsersIcon />,
        content: <Input label="Teammate email" placeholder="charles@example.com" />,
      },
      {
        value: "billing",
        label: "Billing",
        description: "Start your trial",
        icon: <CreditCardIcon />,
        content: <p className="text-sm text-tertiary">14 days free, cancel any time.</p>,
      },
    ],
    []
  );
  const steps = useSteps({ items });
  const [nonce, bump] = useResetKey();

  return (
    <ExampleBlock
      title="Onboarding — a vertical rail beside the panel"
      description='orientation="vertical" puts the rail in a column with the descriptions visible, and marker="icon" gives each step its own glyph.'
      code={ONBOARDING_CODE}
    >
      <div className="flex w-full flex-col gap-6">
        <div className="flex gap-8">
          <ProgressSteps steps={steps} orientation="vertical" marker="icon" className="w-56 shrink-0" />
          <Card padding="md" className="flex-1">
            {/* keyed so Reset also clears the uncontrolled fields in the panels */}
            <StepPanel key={nonce} steps={steps} />
          </Card>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
            Back
          </Button>
          <Button size="sm" onClick={() => void steps.next()} disabled={steps.isLast}>
            Continue
          </Button>
          <ResetButton
            onClick={() => {
              steps.reset();
              bump();
            }}
          />
        </div>
      </div>
    </ExampleBlock>
  );
}

/* -------- the headline: per-step validate, which is what replaces a built-in form integration -- */

const VALIDATE_CODE = `const STEPS = [
  {
    value: "email",
    label: "Email",
    description: "We'll send a receipt here",
    // Return the MESSAGE, or null when it passes — the same contract a Field's
    // \`error\` prop has. The hook knows nothing about your form library.
    validate: async () => {
      await new Promise((r) => setTimeout(r, 900));
      return email.includes("@") ? null : "Enter a valid email address";
    },
  },
  { value: "plan", label: "Plan", description: "Pick a tier" },
  { value: "done", label: "Done", description: "All set" },
] as const satisfies readonly StepItem[];

function Signup() {
  const steps = useSteps({ items: STEPS });
  return (
    <>
      <ProgressSteps steps={steps} />
      {/* \`loading\` from the hook; \`disabled\` from YOUR form state — no boolean
          on the result may be misread as "validation would pass". */}
      <Button onClick={() => void steps.next()} loading={steps.validating}>
        Continue
      </Button>
    </>
  );
}`;

function ValidationStory() {
  const [email, setEmail] = React.useState("");
  const emailRef = React.useRef(email);
  emailRef.current = email;

  const items = React.useMemo<StepItem<string>[]>(
    () => [
      {
        value: "email",
        label: "Email",
        description: "We'll send a receipt here",
        validate: async () => {
          await new Promise((r) => setTimeout(r, 900));
          return emailRef.current.includes("@") ? null : "Enter a valid email address";
        },
        content: (
          <div className="flex flex-col gap-2">
            <Input label="Email" placeholder="ada@example.com" hint="Try Continue with an invalid address first." onChange={(e) => setEmail(e.target.value)} />
          </div>
        ),
      },
      { value: "plan", label: "Plan", description: "Pick a tier", content: <p className="text-sm text-tertiary">Pro · $19 / month.</p> },
      { value: "done", label: "Done", description: "All set", content: <p className="text-sm text-tertiary">Welcome aboard.</p> },
    ],
    []
  );
  const steps = useSteps({ items });
  const [nonce, bump] = useResetKey();
  const error = steps.errors.get(steps.current);

  return (
    <ExampleBlock
      title="Async validation, error in context, and the loading state"
      description="One validate predicate per step is what a built-in form integration was traded for. It gates leaving the step, drives the button's spinner, paints the marker red, and clears itself on the next success."
      code={VALIDATE_CODE}
    >
      <div className="flex w-full flex-col gap-6">
        <ProgressSteps steps={steps} />
        <Card padding="md">
          {/* keyed so Reset clears the typed address too — the Input is uncontrolled (onChange
              only), so `setEmail("")` alone would leave the text sitting in the DOM. */}
          <StepPanel key={nonce} steps={steps} />
        </Card>
        {error == null ? null : <Callout color="error" title={error} />}
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
            Back
          </Button>
          <Button size="sm" onClick={() => void steps.next()} loading={steps.validating} disabled={steps.isLast}>
            Continue
          </Button>
          <ResetButton
            onClick={() => {
              steps.reset();
              setEmail("");
              bump();
            }}
          />
        </div>
      </div>
    </ExampleBlock>
  );
}

/* -------- behavioral: the mount union, which is the only way to SEE decision 13 -------- */

function buildMountCode(mount: StepMount): string {
  return `const STEPS = [
  { value: "one", label: "One", content: <Input label="Type something" /> },
  { value: "two", label: "Two", content: <p>Now go Back.</p> },
] as const satisfies readonly StepItem[];

function Wizard() {
  const steps = useSteps({ items: STEPS });
  return (
    <>
      <ProgressSteps steps={steps} />
      {/* ${mount === "visited" ? "the default — the panel stays mounted (hidden), so Back restores what you typed" : mount === "all" ? "every panel mounted upfront — for deep links, print, or a form that registers all fields" : "the panel is destroyed on leave; the input's value goes with it"} */}
      <StepPanel steps={steps} mount="${mount}" />
    </>
  );
}`;
}

function MountPlayground() {
  const [mount, setMount] = React.useState<StepMount>("visited");
  const items = React.useMemo<StepItem<string>[]>(
    () => [
      { value: "one", label: "One", content: <Input label="Type something" placeholder="then advance and come back" /> },
      { value: "two", label: "Two", content: <p className="text-sm text-tertiary">Now press Back — is your text still there?</p> },
    ],
    []
  );
  const steps = useSteps({ items });
  const [nonce, bump] = useResetKey();

  return (
    <StoryPlayground
      title="mount — does a wizard eat what you typed?"
      description="Type into step one, advance, then come Back. Under visited (the default) an uncontrolled input still holds its value; under current the panel was destroyed and it is gone."
      layout="stack"
      preview={
        <div className="flex w-full flex-col gap-4">
          {/* Remounting on `mount` change is the point: the union decides what SURVIVES, so
              comparing two modes has to start each from a clean panel. */}
          <ProgressSteps steps={steps} />
          <Card padding="md">
            <StepPanel key={`${mount}-${nonce}`} steps={steps} mount={mount} />
          </Card>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
              Back
            </Button>
            <Button size="sm" onClick={() => void steps.next()} disabled={steps.isLast}>
              Continue
            </Button>
            {/* clearing the typed value IS the demo, so Reset must bump the panel key too */}
            <ResetButton
              onClick={() => {
                steps.reset();
                bump();
              }}
            />
          </div>
        </div>
      }
      controls={
        <ControlPanel>
          <ControlSelect label="mount" value={mount} options={MOUNTS} onChange={(v) => setMount(v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildMountCode(mount)} />}
    />
  );
}

/* -------- behavioral: the rail is read-only — code moves the cursor -------- */

type SettingsStep = "a" | "b" | "c" | "d";

const SETTINGS_LABEL: Record<SettingsStep, string> = { a: "Account", b: "Profile", c: "Notifications", d: "Billing" };
const JUMP_TARGETS = (Object.keys(SETTINGS_LABEL) as SettingsStep[]).map((value) => ({ label: SETTINGS_LABEL[value], value }));

function buildImperativeCode(target: SettingsStep, profileFails: boolean): string {
  const targetLabel = SETTINGS_LABEL[target];
  return `const STEPS = [
  { value: "a", label: "Account" },
  { value: "b", label: "Profile"${profileFails ? `, validate: () => "Add a display name first"` : ""} },
  { value: "c", label: "Notifications" },
  { value: "d", label: "Billing" },
] as const satisfies readonly StepItem[];

function Settings() {
  const steps = useSteps({ items: STEPS });
  return (
    <>
      {/* nothing in the rail is clickable — it reports, it does not navigate */}
      <ProgressSteps steps={steps} />

      {/* back() never validates */}
      <Button variant="secondary" onClick={() => steps.back()} disabled={steps.isFirst}>
        Back
      </Button>

      {/* next() validates the step you are leaving */}
      <Button onClick={() => void steps.next()} disabled={steps.isLast}>
        Continue
      </Button>

      {/* a FORWARD goTo validates everything it passes and lands on the first failure */}
      <Button variant="secondary" onClick={() => void steps.goTo("${target}")}>
        Jump to ${targetLabel}
      </Button>
    </>
  );
}`;
}

function ImperativeNavPlayground() {
  const [target, setTarget] = React.useState<SettingsStep>("d");
  const [profileFails, setProfileFails] = React.useState(true);

  const items = React.useMemo<StepItem<string>[]>(
    () => [
      { value: "a", label: "Account" },
      { value: "b", label: "Profile", validate: profileFails ? () => "Add a display name first" : undefined },
      { value: "c", label: "Notifications" },
      { value: "d", label: "Billing" },
    ],
    [profileFails]
  );
  const steps = useSteps({ items });

  return (
    <StoryPlayground
      title="Changing the step — from code, never from the rail"
      description="No step is clickable: the rail reports progress, it does not navigate. back() never validates; next() validates the step you are leaving; a FORWARD goTo validates every step it passes and lands on the first failure — turn on the failing Profile step and jump past it to see the bounce."
      layout="stack"
      preview={
        <div className="flex w-full flex-col gap-4">
          <ProgressSteps steps={steps} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
              Back
            </Button>
            <Button size="sm" onClick={() => void steps.next()} disabled={steps.isLast}>
              Continue
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void steps.goTo(target)}>
              Jump to {SETTINGS_LABEL[target]}
            </Button>
            {/* no panel here — the hook holds everything this demo can change */}
            <ResetButton onClick={() => steps.reset()} />
          </div>
        </div>
      }
      controls={
        <ControlPanel>
          <ControlSelect label="goTo target" value={target} options={JUMP_TARGETS} onChange={(v) => setTarget(v)} />
          <ControlToggle label="Profile fails validation" checked={profileFails} onChange={setProfileFails} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildImperativeCode(target, profileFails)} />}
    />
  );
}

/* -------- behavioral: one step, and eight long ones -------- */

const SINGLE_CODE = `{/* a one-step "wizard" — no connectors, immediately last */}
<ProgressSteps
  steps={useSteps({ items: [{ value: "only", label: "Confirm", description: "Nothing else to do" }] as const })}
/>`;

const OVERFLOW_CODE = `{/* Horizontal steps SHRINK, they do not scroll: labels truncate and
    descriptions hide below md. A rail you must scroll hides how far you
    have left to go, which is the component's entire job. */}
<ProgressSteps steps={steps} />

{/* A responsive wizard renders two rails and swaps them at the breakpoint —
    the caller is changing its whole layout there anyway. */}
<div className="md:hidden">
  <ProgressSteps steps={steps} marker="dot" connector="line" />
</div>
<div className="hidden md:block">
  <ProgressSteps steps={steps} />
</div>`;

/* These two open their own ExampleBlock rather than going through `ResettableExample`, because
 * `snippet:check` resolves `code={SOME_CONST}` at the call site and cannot follow it through a
 * wrapper prop. Same Reset, same nonce key. */
function SingleStepExample() {
  const [nonce, reset] = useResetKey();
  return (
    <ExampleBlock
      title="A one-step flow"
      description="The degenerate case: no connectors, isFirst and isLast are both true, and next() resolves false. Nothing special-cased — it falls out of the same rail."
      code={SINGLE_CODE}
      controls={resetControl(reset)}
    >
      <ReferenceRail key={nonce} items={[{ value: "only", label: "Confirm", description: "Nothing else to do" }]} completed={[]} value="only" />
    </ExampleBlock>
  );
}

function OverflowExample() {
  const [nonce, reset] = useResetKey();
  return (
    <ExampleBlock
      title="Eight steps, long labels, narrow"
      description="Horizontal steps shrink rather than scroll — labels truncate and descriptions hide below md. There is deliberately no automatic collapse; a responsive wizard renders two rails and swaps them."
      code={OVERFLOW_CODE}
      controls={resetControl(reset)}
    >
      <div className="w-full max-w-2xl">
        <ReferenceRail
          key={nonce}
          items={[
            { value: "a", label: "Create your account", description: "Email and password" },
            { value: "b", label: "Verify your email address", description: "Check your inbox" },
            { value: "c", label: "Company details", description: "Name and address" },
            { value: "d", label: "Invite your teammates", description: "Up to five seats" },
            { value: "e", label: "Connect an integration", description: "Slack or Teams" },
            { value: "f", label: "Import your data", description: "CSV upload" },
            { value: "g", label: "Choose a plan", description: "Monthly or annual" },
            { value: "h", label: "Review and confirm", description: "Nearly there" },
          ]}
          completed={["a", "b"]}
          value="c"
        />
      </div>
    </ExampleBlock>
  );
}

const COMPACT_CODE = `{/* marker="bar" — no marker at all: one 4px rule per step, which IS the
    track. It ignores connector, because two adjacent bars have nothing
    between them to draw. */}
<ProgressSteps steps={steps} marker="bar" />

{/* labels={false} — markers only, hugging and centred. The text leaves the
    LAYOUT, never the accessible name, so the visible count beside it is the
    caller's to write: the hook already knows both numbers. */}
<div className="flex items-center gap-3">
  <span className="text-sm font-medium text-secondary">
    Step {steps.currentIndex + 1} of {steps.items.length}
  </span>
  <ProgressSteps steps={steps} labels={false} />
</div>`;

const COMPACT_STEPS: StepItem<string>[] = [
  { value: "cart", label: "Cart" },
  { value: "address", label: "Address" },
  { value: "payment", label: "Payment" },
  { value: "review", label: "Review" },
];

/* The two rails that have no room for a full label column, driven by ONE instance so the compact
 * forms are visibly the same rail — not a second component with its own idea of where you are. */
function CompactDemo() {
  const steps = useSteps({ items: COMPACT_STEPS, defaultCompleted: ["cart"], defaultValue: "address" });
  return (
    <div className="flex w-full flex-col gap-10">
      <ProgressSteps steps={steps} marker="bar" />

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-secondary">
          Step {steps.currentIndex + 1} of {steps.items.length}
        </span>
        <ProgressSteps steps={steps} labels={false} className="w-auto" />
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => steps.back()} disabled={steps.isFirst}>
          Back
        </Button>
        <Button size="sm" onClick={() => void steps.next()} disabled={steps.isLast}>
          Continue
        </Button>
      </div>
    </div>
  );
}

function CompactExample() {
  const [nonce, reset] = useResetKey();
  return (
    <ExampleBlock
      title="No room for a label column"
      description='Two rails for a header or a toolbar. marker="bar" keeps the labels and drops the markers; labels={false} does the opposite. Both still announce the full step name and count — what they drop is pixels, not the accessible name.'
      code={COMPACT_CODE}
      controls={resetControl(reset)}
    >
      <CompactDemo key={nonce} />
    </ExampleBlock>
  );
}

/* ───────────────────────────────────────────────────────────── 4 · reference appendix */

function ReferenceRail(props: {
  marker?: StepMarker;
  labels?: boolean;
  connector?: StepConnector;
  orientation?: StepOrientation;
  size?: StepSize;
  items?: StepItem<string>[];
  completed?: string[];
  value?: string;
}) {
  const { items, completed, value, ...view } = props;
  const data = React.useMemo<StepItem<string>[]>(
    () =>
      items ?? [
        { value: "one", label: "One", description: "First" },
        { value: "two", label: "Two", description: "Second" },
        { value: "three", label: "Three", description: "Third" },
      ],
    [items]
  );
  const steps = useSteps({ items: data, defaultCompleted: completed ?? ["one"], defaultValue: value ?? "two" });
  return <ProgressSteps steps={steps} {...view} />;
}

const STATUS_ITEMS: StepItem<string>[] = [
  { value: "done", label: "Complete", description: "Passed" },
  { value: "here", label: "Current", description: "You are here" },
  { value: "todo", label: "Incomplete", description: "Not yet" },
  { value: "bad", label: "Error", description: "Rejected", status: "error" },
  { value: "skip", label: "Skipped", description: "Jumped", status: "skipped" },
];

export function ProgressStepsPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="ProgressSteps"
        description="Guides a user through an ordered, gated sequence of steps and shows how far along they are. The rail, its panel and the engine that owns current / completed / validation."
        importLine={`import { ProgressSteps, StepPanel, useSteps } from "jenosize-ui";`}
      />

      <KitchenSink />

      <Category title="Stories" description="What the component is for, doing its actual job." />
      <CheckoutStory />
      <OnboardingStory />
      <ValidationStory />
      <ImperativeNavPlayground />
      <MountPlayground />

      <SingleStepExample />
      <OverflowExample />
      <CompactExample />

      <Category
        title="Reference"
        description="Every value of every axis. Media resilience is N/A — a step marker renders a glyph the caller composes, never a remote image."
      />

      <ResettableExample
        title="marker"
        description="Four markers, each on EVERY step — these rails carry no completed step on purpose. A complete / error / skipped step replaces the marker with the component's own status glyph (that is the status block's job, below), so one completed step would open all four rows with the same check. icon and featured render StepItem.icon, falling back to the step NUMBER when the item has none."
      >
        <div className="flex w-full flex-col gap-8">
          {/* number — the default */}
          <Row label='marker="number"'>
            <ReferenceRail marker="number" completed={[]} />
          </Row>

          {/* dot — the quietest marker */}
          <Row label='marker="dot"'>
            <ReferenceRail marker="dot" completed={[]} />
          </Row>

          {/* icon — the caller's glyph, per step */}
          <Row label='marker="icon"'>
            <ReferenceRail
              marker="icon"
              completed={[]}
              items={[
                { value: "one", label: "One", description: "First", icon: <UserIcon /> },
                { value: "two", label: "Two", description: "Second", icon: <BuildingIcon /> },
                { value: "three", label: "Three", description: "Third", icon: <UsersIcon /> },
              ]}
            />
          </Row>

          {/* featured — the bigger rounded-square box */}
          <Row label='marker="featured"'>
            <ReferenceRail
              marker="featured"
              completed={[]}
              items={[
                { value: "one", label: "One", description: "First", icon: <UserIcon /> },
                { value: "two", label: "Two", description: "Second", icon: <BuildingIcon /> },
                { value: "three", label: "Three", description: "Third", icon: <CreditCardIcon /> },
              ]}
            />
          </Row>

          {/* bar — no marker at all: the rule IS the step, and it is its own connector */}
          <Row label='marker="bar"'>
            <ReferenceRail marker="bar" completed={[]} />
          </Row>
        </div>
      </ResettableExample>

      <ResettableExample
        title="labels"
        description="false is the compact rail: markers only, hugging and centred. The text leaves the LAYOUT, never the accessible name — a screen reader still hears the label and the step count, so pair it with a caption of your own only when the count should be visible."
      >
        <div className="flex w-full flex-col gap-8">
          <Row label="labels (default)">
            <ReferenceRail />
          </Row>
          <Row label="labels={false}">
            <ReferenceRail labels={false} />
          </Row>
          <Row label='labels={false} connector="none"'>
            <ReferenceRail labels={false} connector="none" />
          </Row>
        </div>
      </ResettableExample>

      <ResettableExample
        title="connector"
        description="The library-wide texture vocabulary — the same three <Separator> and a panel's dividers take. The connector is the one host where all three read at full strength: it is a 2px bar, not a hairline, so a true dash and a full-height dot both render crisply. Texture changes the ink, never the colour: every run still follows the status of the step it leads AWAY from, so a completed step's is brand and the rest are not."
      >
        <div className="flex w-full flex-col gap-8">
          <Row label='connector="line"'>
            <ReferenceRail connector="line" />
          </Row>
          <Row label='connector="dot"'>
            <ReferenceRail connector="dot" />
          </Row>
          <Row label='connector="dashed"'>
            <ReferenceRail connector="dashed" />
          </Row>
          <Row label='connector="none"'>
            <ReferenceRail connector="none" />
          </Row>
        </div>
      </ResettableExample>

      <ResettableExample title="orientation">
        <div className="flex w-full flex-col gap-8">
          <Row label='orientation="horizontal"'>
            <ReferenceRail orientation="horizontal" />
          </Row>
          <Row label='orientation="vertical"'>
            <ReferenceRail orientation="vertical" />
          </Row>

          {/* the featured box is 40px, so a vertical row has to give it more height than a 24px
              marker needs — the one layout where the marker changes the ROW, not just the glyph */}
          <Row label='orientation="vertical" marker="featured"'>
            <ReferenceRail
              orientation="vertical"
              marker="featured"
              items={[
                { value: "one", label: "One", description: "First", icon: <UserIcon /> },
                { value: "two", label: "Two", description: "Second", icon: <BuildingIcon /> },
                { value: "three", label: "Three", description: "Third", icon: <CreditCardIcon /> },
              ]}
            />
          </Row>
        </div>
      </ResettableExample>

      <ResettableExample title="size">
        <div className="flex w-full flex-col gap-8">
          <Row label='size="sm"'>
            <ReferenceRail size="sm" />
          </Row>
          <Row label='size="md"'>
            <ReferenceRail size="md" />
          </Row>
          <Row label='size="lg"'>
            <ReferenceRail size="lg" />
          </Row>
        </div>
      </ResettableExample>

      <ResettableExample
        title="status"
        description="Five states, resolved in ONE table: a live validate failure, then the item's own status override, then completed, then current, then incomplete. Shown on both marker boxes, because the featured one paints them from its OWN table — it stays bg-primary in every state and says the state with the hairline, where the round marker fills."
      >
        <div className="flex w-full flex-col gap-8">
          <Row label='marker="number"'>
            <ReferenceRail items={STATUS_ITEMS} completed={["done"]} value="here" />
          </Row>

          {/* iconless on purpose: it documents the fallback to the step NUMBER inside the square box
              at the same time as the five featured tones */}
          <Row label='marker="featured"'>
            <ReferenceRail marker="featured" items={STATUS_ITEMS} completed={["done"]} value="here" />
          </Row>
        </div>
      </ResettableExample>
    </div>
  );
}
