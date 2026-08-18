import * as React from "react";
import { z } from "zod";

import { Card, cn, Badge, Button, Dialog, FileList, toast, toUploadFile, type RadioOption, type SelectOption } from "../../src";
import { TrashIcon } from "../../src/entries/icons";
import { FormMessages, useForm, useWatch, type FieldOptions, type FieldValues, type FormMessagesValue, type JzForm } from "../../src/form";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import { FormScenarios } from "./form-scenarios";

/* ================================================================= shared data */

/* Every enum a form holds is a UNION, not a `string` — which is what makes an
 * option `value` (and a `setValue` call) checkable. `FieldOptions<T>` ties a
 * shared options const to that union: a typo is a compile error here, at the
 * data, not a silent no-match at runtime. */

type Venue = "hall-a" | "hall-b" | "online";
type Role = "design" | "engineering" | "product";
type Visibility = "public" | "internal" | "private";
type LeaveType = "day" | "hourly";
type Tool = "figma" | "linear";
type Country = "th" | "sg";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Hours between two ISO values — the kind of helper a cross-field `check` calls. */
const hoursBetween = (from: string | null, to: string | null) => (from && to ? Math.abs(new Date(to).getTime() - new Date(from).getTime()) / 3_600_000 : 0);

/** The one address the fake API rejects — every server-error story uses it. */
const TAKEN_EMAIL = "olivia@example.com";

const ROLE_OPTIONS: FieldOptions<Role> = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "product", label: "Product" },
];

const VENUE_OPTIONS: FieldOptions<Venue, SelectOption> = [
  { value: "hall-a", label: "Hall A", supporting: "Seats 300" },
  { value: "hall-b", label: "Hall B", supporting: "Seats 80" },
  { value: "online", label: "Online" },
];

const VISIBILITY_OPTIONS: FieldOptions<Visibility, RadioOption> = [
  { value: "public", label: "Public" },
  { value: "internal", label: "Internal", hint: "Anyone with a company login" },
  { value: "private", label: "Private" },
];

/* ============================================================ page scaffolds */

/** Shared shell so every story reads as ONE thing: a live preview + the controls that
 *  drive it (+ a code footer). Takes `controls` as a prop, so `pnpm play:check` treats
 *  it as a scaffold — the concrete playground that USES it supplies the code. */
/** Live JSON of a form's values — proves the *typed* output: strings render with quotes,
 *  numbers/booleans without, empty number/date as `null`, arrays as lists.
 *  Generic over the form's shape and subscribed through its control: reading form state
 *  outside the `<form>` never needs a second `<Form>` (that would duplicate the DOM id). */
function LiveValues<TFieldValues extends FieldValues>({
  form,
  label = "Live form values — the actual typed state",
}: {
  form: JzForm<TFieldValues>;
  label?: string;
}) {
  const values = useWatch({ control: form.control });
  const json = JSON.stringify(
    values,
    (_key, value) => {
      if (Array.isArray(value) && value[0] instanceof File) return value.map((file: File) => file.name);
      if (value instanceof File) return value.name;
      return value;
    },
    2
  );
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-medium text-tertiary">{label}</span>
      <Card variant="outlined" padding="none">
        <pre className="overflow-x-auto rounded-[inherit] p-4 text-xs leading-relaxed text-primary">{json}</pre>
      </Card>
    </div>
  );
}

/* ============================================================== kitchen sink */

type KsMode = "onSubmit" | "onBlur" | "onChange";

interface KsCfg {
  mode: KsMode;
  conditional: boolean;
  crossField: boolean;
  formError: boolean;
  asyncCheck: boolean;
  thai: boolean;
  errorSummary: boolean;
}

/** The kitchen-sink form's shape — declared ONCE, and the source of every check
 *  below: field names, option values, rule callbacks and the submitted payload. */
interface EventValues {
  title: string;
  venue: Venue | null;
  seats: number | null;
  startsAt: string | null;
  endsAt: string | null;
  contact: string;
}

const TH_MESSAGES: FormMessagesValue = {
  required: ({ label }) => `กรุณากรอก${label ?? "ข้อมูล"}`,
  email: "รูปแบบอีเมลไม่ถูกต้อง",
  minLength: ({ min }) => `ต้องยาวอย่างน้อย ${min} ตัวอักษร`,
  min: ({ min }) => `ต้องไม่น้อยกว่า ${min}`,
  max: ({ max }) => `ต้องไม่เกิน ${max}`,
  after: "ต้องเป็นวันหลังจากวันเริ่ม",
  oneOf: "เลือกจากตัวเลือกที่มีให้",
};

function buildKsCode(cfg: KsCfg): string {
  const lines: string[] = [
    `type Venue = "hall-a" | "hall-b" | "online";`,
    ``,
    `interface EventValues {`,
    `  title: string;`,
    `  venue: Venue | null;   // an enum field is a UNION — that is what checks the options`,
    `  seats: number | null;  // empty is null: 0 is a real value`,
    `  startsAt: string | null;`,
    `  endsAt: string | null;`,
    `  contact: string;`,
    `}`,
    ``,
    `const [form, Form] = useForm<EventValues>({`,
    `  defaultValues: { title: "", venue: null, seats: null, startsAt: null, endsAt: null, contact: "" },`,
  ];
  if (cfg.mode !== "onSubmit") lines.push(`  mode: "${cfg.mode}",`);
  lines.push(`  onSubmit: async (values, form) => {`);
  if (cfg.formError) {
    lines.push(
      `    // a verdict about the WHOLE form is an outcome, not a rule — it has no`,
      `    // field to sit under, so it goes to the banner through setFormError()`,
      `    if (values.venue === "hall-b" && (values.seats ?? 0) > 80) {`,
      `      return form.setFormError("Hall B seats 80 — pick a bigger room or fewer seats");`,
      `    }`
    );
  }
  lines.push(
    `    const res = await createEvent(values);          // values: EventValues`,
    `    if (res.taken) return form.setError("contact", "That address is already an organiser");`,
    `    form.reset(values);`,
    `  },`,
    `});`,
    ``,
    `<Form${cfg.errorSummary ? "" : " errorSummary={false}"}>`,
    `  {/* string — the control's maxLength limits TYPING, validate limits PASSING */}`,
    `  <Form.Input name="title" label="Event name" maxLength={80} validate={{ required: true, minLength: 3 }} />`,
    ``,
    `  {/* enum — every option value must be a Venue, and the valid set needs no oneOf */}`,
    `  <Form.Select`,
    `    name="venue"`,
    `    label="Venue"`,
    `    placeholder="Pick a room"`,
    `    options={[`,
    `      { value: "hall-a", label: "Hall A", supporting: "Seats 300" },`,
    `      { value: "hall-b", label: "Hall B", supporting: "Seats 80" },`,
    `      { value: "online", label: "Online" },`,
    `    ]}`,
    `    validate={{ required: true }}`,
    `  />`,
    ``,
    `  {/* number — 0 is a value, empty is null */}`,
    `  <Form.NumberInput`,
    `    name="seats"`,
    `    label="Seats"`,
    `    min={0}`,
    `    max={500}`,
    `    validate={{ required: true, integer: true, min: 1${cfg.crossField ? `, max: (v) => (v.venue === "hall-b" ? 80 : 500)` : `, max: 500`} }}`,
    `  />`,
    ``,
    `  {/* date — cross-field bounds are functions of the (typed) values */}`,
    `  <Form.DateInput name="startsAt" label="Starts" validate={{ required: true, min: "today" }} />`,
    `  <Form.DateInput name="endsAt" label="Ends" validate={{ required: true${cfg.crossField ? `, after: (v) => v.startsAt` : ""} }} />`,
    ``
  );
  const contactRule = cfg.conditional ? `required: (v) => v.venue === "online", email: true` : `required: true, email: true`;
  const contactCheck = cfg.asyncCheck ? `,\n      check: async (value) => ((await isTaken(value)) ? "Already an organiser" : false)` : "";
  lines.push(
    `  {/* ${cfg.conditional ? "conditional required — one prop, no superRefine" : "string + format"} */}`,
    `  <Form.Input name="contact" label="Organiser email" validate={{ ${contactRule}${contactCheck} }} />`,
    ``,
    `  <Form.Submit fullWidth>Create event</Form.Submit>`,
    `</Form>`
  );

  const provider = cfg.thai
    ? [
        `// app root — one place for every default message (this is the i18n seam)`,
        `<FormMessages value={{ required: ({ label }) => \`กรุณากรอก\${label}\`, email: "รูปแบบอีเมลไม่ถูกต้อง" }}>`,
        `  {/* …your whole app; every form below inherits these defaults */}`,
        `</FormMessages>`,
        ``,
      ]
    : [];
  return [...provider, ...lines].join("\n");
}

function KitchenSinkForm({ cfg }: { cfg: KsCfg }) {
  const [form, Form] = useForm<EventValues>({
    defaultValues: { title: "", venue: null, seats: null, startsAt: null, endsAt: null, contact: "" },
    mode: cfg.mode,
    onSubmit: async (values, api) => {
      if (cfg.formError && values.venue === "hall-b" && (values.seats ?? 0) > 80) {
        return api.setFormError("Hall B seats 80 — pick a bigger room or fewer seats");
      }
      await sleep(600);
      if (values.contact === TAKEN_EMAIL) return api.setError("contact", "That address is already an organiser");
      toast.success("Event created");
      api.reset(values);
    },
  });

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <Form errorSummary={cfg.errorSummary} className="min-w-0">
        <Form.Input name="title" label="Event name" placeholder="Tech Talk #12" maxLength={80} validate={{ required: true, minLength: 3 }} />
        <Form.Select name="venue" label="Venue" placeholder="Pick a room" options={VENUE_OPTIONS} validate={{ required: true }} />
        <Form.NumberInput
          name="seats"
          label="Seats"
          min={0}
          max={500}
          validate={{
            required: true,
            integer: true,
            min: 1,
            max: cfg.crossField ? (v) => (v.venue === "hall-b" ? 80 : 500) : 500,
          }}
        />
        <Form.DateInput name="startsAt" label="Starts" validate={{ required: true, min: "today" }} />
        <Form.DateInput name="endsAt" label="Ends" validate={{ required: true, ...(cfg.crossField && { after: (v) => v.startsAt }) }} />
        <Form.Input
          name="contact"
          label="Organiser email"
          placeholder={TAKEN_EMAIL}
          validate={{
            required: cfg.conditional ? (v) => v.venue === "online" : true,
            email: true,
            ...(cfg.asyncCheck && {
              check: async (value: string) => {
                await sleep(400);
                return value === TAKEN_EMAIL ? "Already an organiser" : false;
              },
            }),
          }}
          hint={cfg.asyncCheck ? `Async check runs on submit — try ${TAKEN_EMAIL}` : undefined}
        />
        <Form.Submit fullWidth>Create event</Form.Submit>
      </Form>
      <div className="min-w-0">
        <LiveValues form={form} />
      </div>
    </div>
  );
}

function FormPlayground() {
  const [cfg, setCfg] = React.useState<KsCfg>({
    mode: "onSubmit",
    conditional: false,
    crossField: true,
    formError: true,
    asyncCheck: false,
    thai: false,
    errorSummary: true,
  });
  const set = <K extends keyof KsCfg>(key: K, value: KsCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  const preview = (
    <div className="w-full min-w-0">
      {cfg.thai ? (
        <FormMessages value={TH_MESSAGES}>
          <KitchenSinkForm key={`th-${cfg.mode}`} cfg={cfg} />
        </FormMessages>
      ) : (
        <KitchenSinkForm key={`en-${cfg.mode}`} cfg={cfg} />
      )}
    </div>
  );

  return (
    <StoryPlayground
      title="Playground"
      description="Every layer of the form API on one screen: a declared value type, rules beside the control, cross-field bounds as functions, a form-level rule in the banner, async availability, and the message table swapped for Thai."
      preview={preview}
      controls={
        <>
          <ControlSelect<KsMode> label="Mode" value={cfg.mode} options={["onSubmit", "onBlur", "onChange"]} onChange={(v) => set("mode", v)} />
          <ControlToggle label="Cross-field bounds" checked={cfg.crossField} onChange={(v) => set("crossField", v)} />
          <ControlToggle label="Conditional required" checked={cfg.conditional} onChange={(v) => set("conditional", v)} />
          <ControlToggle label="Form-level error (banner)" checked={cfg.formError} onChange={(v) => set("formError", v)} />
          <ControlToggle label="Async check" checked={cfg.asyncCheck} onChange={(v) => set("asyncCheck", v)} />
          <ControlToggle label="Error summary banner" checked={cfg.errorSummary} onChange={(v) => set("errorSummary", v)} />
          <ControlToggle label="Thai messages" checked={cfg.thai} onChange={(v) => set("thai", v)} />
        </>
      }
      footer={<CodeBlock code={buildKsCode(cfg)} />}
    />
  );
}

/* =================================================================== stories */

interface SignUpValues {
  email: string;
  password: string;
  confirm: string;
  terms: boolean;
}

const SIGN_UP_CODE = `interface SignUpValues {
  email: string;
  password: string;
  confirm: string;
  terms: boolean;
}

// no state to read outside the form ⇒ take only the second slot
const [, Form] = useForm<SignUpValues>({
  defaultValues: { email: "", password: "", confirm: "", terms: false },
  onSubmit: async (values, form) => {
    const res = await signUp(values);
    if (res.emailTaken) return form.setError("email", "That email already has an account");
    if (res.locked) return form.setFormError("This account is locked. Contact support.");
    form.reset(values);
  },
});

<Form>
  <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />

  <Form.Input name="password" type="password" label="Password" validate={{ required: true, minLength: 8 }} />

  {/* confirm re-checks itself whenever password changes — and \`v\` is SignUpValues, so \`v.password\` is typed */}
  <Form.Input
    name="confirm"
    type="password"
    label="Confirm password"
    validate={{ required: true, equals: (v) => v.password }}
    messages={{ equals: "Passwords do not match" }}
  />

  {/* a boolean's \`required\` means "must be checked" */}
  <Form.Checkbox name="terms" label="I agree to the terms" validate={{ required: true }} messages={{ required: "Please accept the terms" }} />

  <Form.Submit fullWidth>Create account</Form.Submit>
</Form>`;

function SignUpStory() {
  const [, Form] = useForm<SignUpValues>({
    defaultValues: { email: "", password: "", confirm: "", terms: false },
    onSubmit: async (values, api) => {
      await sleep(700);
      if (values.email === TAKEN_EMAIL) return api.setError("email", "That email already has an account");
      if (values.email.endsWith("@locked.io")) return api.setFormError("This account is locked. Contact support.");
      toast.success("Account created");
      api.reset(values);
    },
  });

  return (
    <ExampleBlock
      title="Sign-up — the complete path"
      description={`The whole loop in one form: field rules, a cross-field compare, a boolean that must be true, a field-level server error (${TAKEN_EMAIL}) and a form-level one (anything @locked.io).`}
      code={SIGN_UP_CODE}
      align="center"
      hero
    >
      <Card padding="lg" className="w-full max-w-md">
        <Form>
          <Form.Input name="email" label="Email" placeholder={TAKEN_EMAIL} validate={{ required: true, email: true }} />
          <Form.Input name="password" type="password" label="Password" validate={{ required: true, minLength: 8 }} />
          <Form.Input
            name="confirm"
            type="password"
            label="Confirm password"
            validate={{ required: true, equals: (v) => v.password }}
            messages={{ equals: "Passwords do not match" }}
          />
          <Form.Checkbox name="terms" label="I agree to the terms" validate={{ required: true }} messages={{ required: "Please accept the terms" }} />
          <Form.Submit fullWidth>Create account</Form.Submit>
        </Form>
      </Card>
    </ExampleBlock>
  );
}

interface LeaveValues {
  leaveType: LeaveType;
  date: string | null;
  startAt: string | null;
  endAt: string | null;
  reason: string;
  docs: File[];
}

const LEAVE_CODE = `// The rule that used to be 36 lines of validate.ts + a 27-line superRefine.
type LeaveType = "day" | "hourly";

interface LeaveValues {
  leaveType: LeaveType;
  date: string | null;
  startAt: string | null;
  endAt: string | null;
  reason: string;
  docs: File[];
}

const [form, Form] = useForm<LeaveValues>({
  defaultValues: { leaveType: "day", date: null, startAt: null, endAt: null, reason: "", docs: [] },
  onSubmit: (values, form) => createLeave(values).catch(() => form.setFormError("Could not submit")),
});

<Form>
  <Form.RadioGroup
    name="leaveType"
    label="Leave type"
    options={[
      { value: "day", label: "Full day" },
      { value: "hourly", label: "Hourly" },
    ]}
    validate={{ required: true }}
  />

  {/* required only for the hourly variant — the conditional that needed superRefine */}
  <Form.DateInput name="date" label="Date" validate={{ required: (v) => v.leaveType === "hourly" }} />

  <Form.DateInput name="startAt" label="From" validate={{ required: true }} />

  {/* cross-field bound as a function of the values — and the 8-hour cap that used to
      live in a form-level rules array is just a \`check\` that reads the sibling */}
  <Form.DateInput
    name="endAt"
    label="To"
    validate={{
      required: true,
      after: (v) => v.startAt,
      check: (value, v) => hoursBetween(v.startAt, value) > 8 && "A single request can't exceed 8 hours",
    }}
  />

  <Form.Textarea name="reason" label="Reason" rows={3} validate={{ required: true, maxLength: 120 }} />

  {/* a runtime flag becomes a prop — no more schema factory */}
  <Form.FileInput name="docs" label="Attachments" multiple validate={{ required: requireDocument, maxFiles: 3 }} />

  <Form.Submit fullWidth>Submit request</Form.Submit>
</Form>`;

function LeaveStory() {
  const [requireDocument, setRequireDocument] = React.useState(true);
  const [leaveType, setLeaveType] = React.useState<LeaveType>("day");

  const [form, Form] = useForm<LeaveValues>({
    defaultValues: { leaveType, date: null, startAt: null, endAt: null, reason: "", docs: [] },
    onSubmit: async () => {
      await sleep(400);
      toast.success("Leave request submitted");
    },
  });

  return (
    <StoryPlayground
      title="The rule set that used to need Zod"
      description="A real HR form: conditional requiredness, a cross-field date bound, an 8-hour cap that reads a sibling, and a runtime config flag — the four shapes that used to mean superRefine, an errorMap, a form-level rule and a schema factory."
      preview={
        <div className="w-full max-w-md min-w-0">
          <Form>
            <Form.RadioGroup
              name="leaveType"
              label="Leave type"
              options={[
                { value: "day", label: "Full day" },
                { value: "hourly", label: "Hourly" },
              ]}
              validate={{ required: true }}
            />
            <Form.DateInput name="date" label="Date" validate={{ required: (v) => v.leaveType === "hourly" }} />
            <Form.DateInput name="startAt" label="From" validate={{ required: true }} />
            <Form.DateInput
              name="endAt"
              label="To"
              validate={{
                required: true,
                after: (v) => v.startAt,
                check: (value, v) => hoursBetween(v.startAt, value) > 8 && "A single request can't exceed 8 hours",
              }}
            />
            <Form.Textarea name="reason" label="Reason" rows={3} validate={{ required: true, maxLength: 120 }} />
            <Form.FileInput name="docs" label="Attachments" multiple validate={{ required: requireDocument, maxFiles: 3 }} />
            <Form.Submit fullWidth>Submit request</Form.Submit>
          </Form>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Require document (runtime flag)" checked={requireDocument} onChange={setRequireDocument} />
          <Field label="Leave type" hint="Hourly makes `date` required — watch the asterisk appear">
            <SegmentedControl<LeaveType>
              aria-label="Leave type"
              value={leaveType}
              options={[
                { value: "day", label: "day" },
                { value: "hourly", label: "hourly" },
              ]}
              onChange={(v) => {
                setLeaveType(v);
                form.setValue("leaveType", v);
              }}
            />
          </Field>
        </>
      }
      footer={<CodeBlock code={LEAVE_CODE} />}
    />
  );
}

interface Invite {
  email: string;
  role: Role;
}

interface InviteValues {
  invites: Invite[];
}

const ARRAY_CODE = `type Role = "design" | "engineering" | "product";

interface InviteValues {
  invites: { email: string; role: Role }[];
}

const [, Form] = useForm<InviteValues>({
  defaultValues: { invites: [{ email: "", role: "design" }] },
  onSubmit: async (values) => { await invite(values.invites); },
});

<Form.Array
  name="invites"
  label="Invite teammates"
  min={1}
  max={5}
  unique="email"                     {/* must be a key of the ROW */}
  empty={{ email: "", role: "design" }}  {/* must BE a row */}
  addLabel="Add another"
>
  {(row) => (
    <div className="flex items-start gap-3">
      {/* row.Input is Form.Input re-typed for the ROW — short name, still checked */}
      <row.Input
        name="email"
        label={row.first ? "Email" : undefined}
        validate={{ required: true, email: true }}
        className="min-w-0 flex-1"
      />

      <row.Select
        name="role"
        label={row.first ? "Role" : undefined}
        options={[
          { value: "design", label: "Design" },
          { value: "engineering", label: "Engineering" },
          { value: "product", label: "Product" },
        ]}
        validate={{ required: true }}
      />

      {/* disabled automatically at \`min\` */}
      <row.Remove leading={<TrashIcon />} aria-label="Remove invite" className={row.first ? "mt-7" : undefined} />
    </div>
  )}
</Form.Array>`;

function InvitesStory() {
  const [, Form] = useForm<InviteValues>({
    defaultValues: { invites: [{ email: "", role: "design" }] },
    onSubmit: async (values) => {
      await sleep(400);
      toast.success(`Invited ${values.invites.length} teammate(s)`);
    },
  });

  return (
    <ExampleBlock
      title="Dynamic rows — Form.Array"
      description="No useFieldArray, no `invites.${index}.email` template to typo. The array owns the name prefix; min/max/unique are array-level rules that render where the user is looking — and `unique`, `empty` and every `row.*` name are checked against the row's own shape."
      code={ARRAY_CODE}
    >
      <div className="w-full max-w-xl">
        <Form>
          <Form.Array name="invites" label="Invite teammates" min={1} max={5} unique="email" empty={{ email: "", role: "design" }} addLabel="Add another">
            {(row) => (
              <div className="flex items-start gap-3">
                <row.Input
                  name="email"
                  label={row.first ? "Email" : undefined}
                  placeholder="name@company.com"
                  validate={{ required: true, email: true }}
                  className="min-w-0 flex-1"
                />
                <row.Select name="role" label={row.first ? "Role" : undefined} options={ROLE_OPTIONS} validate={{ required: true }} />
                <row.Remove leading={<TrashIcon />} aria-label="Remove invite" className={row.first ? "mt-7" : undefined} />
              </div>
            )}
          </Form.Array>
          <Form.Submit>Send invites</Form.Submit>
        </Form>
      </div>
    </ExampleBlock>
  );
}

interface InviteOneValues {
  email: string;
  role: Role;
}

const DIALOG_CODE = `// The submit button lives in the Dialog's \`footer\` prop — outside the <form>
// element. Form.Submit came from this instance, so it owns the form through its
// \`form\` attribute, and picks up \`isSubmitting\` at the same time.
const [, Form] = useForm<{ email: string; role: Role }>({
  defaultValues: { email: "", role: "design" },
  onSubmit: async (values) => { await invite(values); setOpen(false); },
});

<Dialog
  open={open}
  onOpenChange={setOpen}
  title="Invite teammate"
  trigger={<Button>Invite</Button>}
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Form.Submit>Send invite</Form.Submit>
    </>
  )}
>
  <Form>
    <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />

    <Form.Select
      name="role"
      label="Role"
      options={[
        { value: "design", label: "Design" },
        { value: "engineering", label: "Engineering" },
        { value: "product", label: "Product" },
      ]}
      validate={{ required: true }}
    />
  </Form>
</Dialog>`;

function DialogStory() {
  const [open, setOpen] = React.useState(false);
  const [, Form] = useForm<InviteOneValues>({
    defaultValues: { email: "", role: "design" },
    onSubmit: async () => {
      await sleep(600);
      toast.success("Invite sent");
      setOpen(false);
    },
  });

  return (
    <ExampleBlock
      title="A submit button outside the <form>"
      description="The case that used to force a bare useForm. The Dialog renders its footer as a prop, so the button is not inside the form element — it owns the form by id instead."
      code={DIALOG_CODE}
      align="center"
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Invite teammate"
        description="They'll get an email with a join link."
        trigger={<Button>Invite</Button>}
        footer={(close) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Form.Submit>Send invite</Form.Submit>
          </>
        )}
      >
        <Form>
          <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />
          <Form.Select name="role" label="Role" options={ROLE_OPTIONS} validate={{ required: true }} />
        </Form>
      </Dialog>
    </ExampleBlock>
  );
}

interface ProfileValues {
  name: string;
  title: string;
  email: string;
}

function DirtyStory() {
  const [patched, setPatched] = React.useState<string>("—");
  const [guard, setGuard] = React.useState(true);

  const [form, Form] = useForm<ProfileValues>({
    defaultValues: { name: "Olivia Rhye", title: "Product Designer", email: "olivia@example.com" },
    onSubmit: async (_values, api) => {
      await sleep(300);
      setPatched(JSON.stringify(api.dirtyValues()));
      api.reset(api.getValues());
    },
  });
  const dirty = form.formState.isDirty;

  return (
    <StoryPlayground
      title="Dirty state, outside the form"
      description="The first tuple slot lives in your component, so form state is readable anywhere — a header badge, an unsaved-changes guard, a PATCH body built from dirtyValues()."
      preview={
        <div className="flex w-full max-w-md min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-primary">Profile</span>
            {dirty ? <Badge color="warning">Unsaved changes</Badge> : <Badge color="success">Saved</Badge>}
          </div>
          <Form>
            <Form.Input name="name" label="Name" validate={{ required: true }} />
            <Form.Input name="title" label="Title" />
            <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />
            <div className="flex gap-3">
              <Form.Submit disabled={guard && !dirty}>Save changes</Form.Submit>
              <Button variant="secondary" onClick={() => form.reset()} disabled={!dirty}>
                Discard
              </Button>
            </div>
          </Form>
          <p className="text-xs text-tertiary">
            Last PATCH body: <code className="text-primary">{patched}</code>
          </p>
        </div>
      }
      controls={<ControlToggle label="Disable Save until dirty" checked={guard} onChange={setGuard} />}
      footer={
        <CodeBlock
          code={`interface ProfileValues {
  name: string;
  title: string;
  email: string;
}

const [form, Form] = useForm<ProfileValues>({
  defaultValues: profile,
  onSubmit: async (_values, form) => {
    await api.patch(id, form.dirtyValues()); // Partial<ProfileValues> — only what changed
    form.reset(form.getValues());            // the saved values become the new baseline
  },
});

// form state is ordinary React state — read it anywhere in the component
{form.formState.isDirty ? <Badge color="warning">Unsaved changes</Badge> : <Badge color="success">Saved</Badge>}

<Form>
  <Form.Input name="name" label="Name" validate={{ required: true }} />

  <Form.Submit disabled={!form.formState.isDirty}>Save changes</Form.Submit>
</Form>`}
        />
      }
    />
  );
}

/* ==================================================================== family */

interface FamilyValues {
  fullName: string;
  bio: string;
  role: Role | null;
  country: Country | null;
  visibility: Visibility;
  tools: Tool[];
  quantity: number | null;
  startsAt: string | null;
  /** A colour field holds the CSS string, not the union — `toCss`/`parseCss` are the boundary. */
  accent: string;
  skills: string[];
  card: string;
  files: File[];
  agree: boolean;
  notify: boolean;
}

const FAMILY_CODE = `interface FamilyValues {
  fullName: string;
  bio: string;
  role: Role | null;
  country: "th" | "sg" | null;
  visibility: "public" | "internal" | "private";
  tools: ("figma" | "linear")[];   // a multi-value field checks its ITEM type
  quantity: number | null;
  startsAt: string | null;
  accent: string;                  // a colour field holds the CSS string, not the union
  skills: string[];
  card: string;
  files: File[];
  agree: boolean;
  notify: boolean;
}

const [form, Form] = useForm<FamilyValues>({ defaultValues: { …every key… } });

<Form>
  <Form.Input name="fullName" label="Full name" validate={{ required: true, minLength: 2 }} />

  <Form.Textarea name="bio" label="Bio" rows={3} validate={{ maxLength: 160 }} />

  <Form.Select
    name="role"
    label="Role"
    placeholder="Pick a role"
    options={[
      { value: "design", label: "Design" },
      { value: "engineering", label: "Engineering" },
      { value: "product", label: "Product" },
    ]}
    validate={{ required: true }}
  />

  <Form.Combobox
    name="country"
    label="Country"
    options={[
      { value: "th", label: "Thailand" },
      { value: "sg", label: "Singapore" },
    ]}
    validate={{ required: true }}
  />

  <Form.RadioGroup
    name="visibility"
    label="Visibility"
    options={[
      { value: "public", label: "Public" },
      { value: "internal", label: "Internal", hint: "Anyone with a company login" },
      { value: "private", label: "Private" },
    ]}
    validate={{ required: true }}
  />

  <Form.CheckboxGroup
    name="tools"
    label="Tools"
    options={[
      { value: "figma", label: "Figma" },
      { value: "linear", label: "Linear" },
    ]}
    validate={{ minItems: 1 }}
  />

  <Form.NumberInput name="quantity" label="Seats" min={0} validate={{ required: true, integer: true, min: 1 }} />

  <Form.DateInput name="startsAt" label="Starts" validate={{ required: true, min: "today" }} />

  {/* the field holds "#7f56d9" — toCss/parseCss are the boundary, so the string rules apply */}
  <Form.ColorInput name="accent" label="Accent colour" validate={{ required: true }} />

  <Form.TagInput name="skills" label="Skills" validate={{ minItems: 1, maxItems: 5, unique: true }} />

  <Form.PaymentInput name="card" label="Card number" validate={{ minLength: 15 }} />

  <Form.FileInput name="files" label="Attachments" multiple validate={{ maxFiles: 2, maxSize: 2 * 1024 * 1024 }} />

  <Form.Checkbox name="agree" label="I agree to the terms" validate={{ required: true }} />

  {/* Switch is the one control with NO validity — it takes no validate bag */}
  <Form.Switch name="notify" label="Email me about updates" />

  <Form.Submit fullWidth>Submit</Form.Submit>
</Form>`;

function FamilyForm() {
  const [form, Form] = useForm<FamilyValues>({
    defaultValues: {
      fullName: "",
      bio: "",
      role: null,
      country: null,
      visibility: "internal",
      tools: [],
      quantity: null,
      startsAt: null,
      accent: "",
      skills: [],
      card: "",
      files: [],
      agree: false,
      notify: true,
    },
    onSubmit: async () => {
      await sleep(400);
      toast.success("All bound controls submitted");
    },
  });

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 lg:flex-row lg:items-start">
      <Form className="min-w-0 flex-1">
        <Form.Input name="fullName" label="Full name" validate={{ required: true, minLength: 2 }} />
        <Form.Textarea name="bio" label="Bio" rows={3} validate={{ maxLength: 160 }} />
        <Form.Select name="role" label="Role" placeholder="Pick a role" options={ROLE_OPTIONS} validate={{ required: true }} />
        <Form.Combobox
          name="country"
          label="Country"
          options={[
            { value: "th", label: "Thailand" },
            { value: "sg", label: "Singapore" },
          ]}
          validate={{ required: true }}
        />
        <Form.RadioGroup name="visibility" label="Visibility" options={VISIBILITY_OPTIONS} validate={{ required: true }} />
        <Form.CheckboxGroup
          name="tools"
          label="Tools"
          options={[
            { value: "figma", label: "Figma" },
            { value: "linear", label: "Linear" },
          ]}
          validate={{ minItems: 1 }}
        />
        <Form.NumberInput name="quantity" label="Seats" min={0} validate={{ required: true, integer: true, min: 1 }} />
        <Form.DateInput name="startsAt" label="Starts" validate={{ required: true, min: "today" }} />
        <Form.ColorInput name="accent" label="Accent colour" validate={{ required: true }} />
        <Form.TagInput name="skills" label="Skills" validate={{ minItems: 1, maxItems: 5, unique: true }} />
        <Form.PaymentInput name="card" label="Card number" validate={{ minLength: 15 }} />
        <Form.FileInput name="files" label="Attachments" multiple validate={{ maxFiles: 2, maxSize: 2 * 1024 * 1024 }} />
        <Form.Checkbox name="agree" label="I agree to the terms" validate={{ required: true }} />
        <Form.Switch name="notify" label="Email me about updates" />
        <Form.Submit fullWidth>Submit</Form.Submit>
      </Form>
      <div className="min-w-0 lg:w-72">
        <LiveValues form={form} label="Every payload, typed" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------- Form.Dropzone */

const DROPZONE_FIELD_CODE = `interface TicketValues {
  attachments: File[];
}

const [form, Form] = useForm<TicketValues>({
  defaultValues: { attachments: [] },
  onSubmit: (values) => upload(values.attachments),
});

const picked = form.watch("attachments");

<Form>
  {/* no accept / maxSize / maxFiles props — the rules ARE those numbers */}
  <Form.Dropzone
    name="attachments"
    label="Attachments"
    hint="PDF or images, up to 2 MB each"
    validate={{ required: true, maxFiles: 3, maxSize: 2 * 1024 * 1024, accept: ".pdf,image/*" }}
  />

  {/* the zone renders no rows — pair it with a FileList off the form value */}
  <FileList
    files={picked.map(toUploadFile)}
    onRemove={(file) => form.setValue("attachments", picked.filter((f) => f.name !== file.name))}
  />

  <Form.Submit fullWidth>Submit</Form.Submit>
</Form>`;

interface TicketValues {
  attachments: File[];
}

function DropzoneFieldDemo() {
  const [form, Form] = useForm<TicketValues>({
    defaultValues: { attachments: [] },
    onSubmit: async (values) => {
      await sleep(400);
      toast.success(`${values.attachments.length} file${values.attachments.length === 1 ? "" : "s"} submitted`);
    },
  });

  const picked = form.watch("attachments");

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Form className="min-w-0 flex-1">
        <Form.Dropzone
          name="attachments"
          label="Attachments"
          hint="PDF or images, up to 2 MB each"
          validate={{ required: true, maxFiles: 3, maxSize: 2 * 1024 * 1024, accept: ".pdf,image/*" }}
        />
        {/* Every row is `complete`, because these files never left the browser — nothing is
            uploading, so a progress bar here would be theatre (and a moving one would make the
            visual baseline non-deterministic). */}
        <FileList
          files={picked.map((file) => ({ ...toUploadFile(file), status: "complete" as const }))}
          onRemove={(row) =>
            form.setValue(
              "attachments",
              picked.filter((file) => file.name !== row.name)
            )
          }
        />
        <Form.Submit fullWidth>Submit</Form.Submit>
      </Form>
    </div>
  );
}

/* ================================================================= reference */

/** What the compiler rejects — the whole point of the tuple's second slot. */
const TYPING_CODE = `type Venue = "hall-a" | "hall-b" | "online";

interface EventValues {
  title: string;
  venue: Venue | null;
  seats: number | null;
  invites: { email: string; role: "design" | "engineering" }[];
}

const [form, Form] = useForm<EventValues>({ defaultValues: { …} });

// ✓ compiles
<Form.Input name="title" validate={{ required: true }} />
<Form.NumberInput name="seats" validate={{ min: 1 }} />
<Form.Select name="venue" options={[{ value: "hall-a", label: "Hall A" }]} />
form.setValue("venue", "hall-b");

// ✗ every one of these is a COMPILE ERROR — no generic to remember, no way to opt out
<Form.Input name="ttile" />                                   // not a field of EventValues
<Form.Input name="seats" />                                   // seats is number | null; Input emits a string
<Form.Select name="venue" options={[{ value: "hall-z" }]} />  // "hall-z" is not a Venue
<Form.Array name="invitess" empty={{ email: "", role: "design" }}>…      // not an array field
<Form.Array name="invites" unique="emial" empty={{ email: "" }}>…        // not a row key / not a row
  {(row) => <row.Input name="emial" />}                       // not a field of the row
form.setValue("venue", "hall-z");                             // not a value venue accepts

// a shared options const is checked at the DATA, not at the call site
const VENUES: FieldOptions<Venue> = [
  { value: "hall-a", label: "Hall A" },
  { value: "hall-z", label: "Nope" },   // ✗ compile error, right here
];`;

function RuleTable() {
  const rows: Array<[string, string, string]> = [
    ["string", "Input · Textarea · PaymentInput", "minLength · maxLength · pattern · email · url · equals"],
    ["union | null (enum)", "Select · Combobox · RadioGroup", "— (the valid set comes from `options`)"],
    ["number | null", "NumberInput", "min · max · integer · positive · negative · nonNegative · multipleOf"],
    ["string | null (ISO)", "DateInput", 'min · max · after · before (ISO, "today", or (v) => …)'],
    ["boolean", "Checkbox", "required = must be checked"],
    ["boolean", "Switch", "no validate at all — a setting toggle has no validity"],
    ["T[] (union items)", "TagInput · CheckboxGroup · multi Select", "minItems · maxItems · unique"],
    ["File[]", "FileInput (picker bar) · Dropzone (drop surface)", "minFiles · maxFiles · maxSize · accept"],
  ];
  return (
    <Card variant="outlined" padding="none" className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-secondary text-tertiary">
          <tr>
            <th className="px-4 py-2.5 font-medium">payload</th>
            <th className="px-4 py-2.5 font-medium">control</th>
            <th className="px-4 py-2.5 font-medium">rules (plus `required` + `check` everywhere)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-secondary">
          {rows.map(([payload, control, rules]) => (
            <tr key={control + payload}>
              <td className="px-4 py-2.5 font-mono text-xs text-primary">{payload}</td>
              <td className="px-4 py-2.5 text-tertiary">{control}</td>
              <td className="px-4 py-2.5 text-tertiary">{rules}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function EmptyTable() {
  const rows: Array<[string, string, string]> = [
    ["string", '""', "it has an empty in-band — and the user can get back to it"],
    ["string[] · File[]", "[]", "same"],
    ["boolean", "false", "same"],
    ["number", "null", "`0` is a real value and `NaN` is poison"],
    ["ISO date", "null", '`""` is not a parseable date'],
    ["union (enum)", "null", "there is no empty member — declare `Venue | null`"],
  ];
  return (
    <Card variant="outlined" padding="none" className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-secondary text-tertiary">
          <tr>
            <th className="px-4 py-2.5 font-medium">payload</th>
            <th className="px-4 py-2.5 font-medium">empty is</th>
            <th className="px-4 py-2.5 font-medium">why</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-secondary">
          {rows.map(([payload, empty, why]) => (
            <tr key={payload}>
              <td className="px-4 py-2.5 font-mono text-xs text-primary">{payload}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-primary">{empty}</td>
              <td className="px-4 py-2.5 text-tertiary">{why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

interface PostValues {
  slug: string;
  title: string;
}

const ESCAPE_CODE = `// ONE escape: \`check\` on the field. It receives (value, values), so a rule that
// spans fields is just a rule that reads a sibling — and it lives next to the
// control the user has to fix. Sync or async; return a string to fail with it.
const SLUG = z.string().regex(/^[a-z0-9-]+$/);   // a schema is a PREDICATE here, not config

const [, Form] = useForm<{ startAt: string | null; endAt: string | null; email: string; slug: string }>({
  defaultValues: { startAt: null, endAt: null, email: "", slug: "" },

  // a verdict about the WHOLE form has no field to sit under — it is an OUTCOME
  // of the submit, not a rule, and it reaches the banner the same way a server
  // error does
  onSubmit: async (values, form) => {
    if (!values.startAt && !values.email) return form.setFormError("Give us a date or an email");
    await save(values);
  },
});

{/* async — one round trip, only after the sync rules pass */}
<Form.Input name="email" validate={{ check: async (v) => ((await isTaken(v)) ? "Already taken" : false) }} />

{/* cross-field — \`values\` is the whole (typed) form */}
<Form.DateInput name="endAt" validate={{ check: (v, values) => hoursBetween(values.startAt, v) > 8 && "Max 8 hours" }} />

{/* a schema library is not a config channel — it is a predicate you call in here */}
<Form.Input name="slug" validate={{ check: (v) => !SLUG.safeParse(v).success && "Lowercase, digits and dashes only" }} />`;

interface ShiftValues {
  startAt: string | null;
  endAt: string | null;
  submitBy: string | null;
}

/** Roll an ISO day back by N hours — a bound that is COMPUTED, not a constant. */
const minusHours = (iso: string | null, hours: number) => (iso ? new Date(new Date(iso).getTime() - hours * 3_600_000).toISOString().slice(0, 10) : null);

const PER_FIELD_CODE = `// Both fields fail the SAME rule family (a date bound) for different reasons,
// so each one carries its own wording. \`messages\` is per field — the rule name is
// the key, and the ctx hands back the bound that was demanded (\`min\` for after,
// \`max\` for before), including a bound computed from other fields.
const minusHours = (iso: string | null, h: number) =>
  iso ? new Date(new Date(iso).getTime() - h * 3600_000).toISOString().slice(0, 10) : null;

const [, Form] = useForm<{ startAt: string | null; endAt: string | null; submitBy: string | null }>({
  defaultValues: { startAt: "2026-08-10", endAt: "2026-08-01", submitBy: "2026-08-10" },
});

<Form>
  <Form.DateInput name="startAt" label="Shift starts" />

  {/* bound = another field */}
  <Form.DateInput
    name="endAt"
    label="Shift ends"
    validate={{ after: (v) => v.startAt }}
    messages={{ after: ({ min }) => \`The shift can't end before it starts (\${min})\` }}
  />

  {/* bound = COMPUTED from another field — only the message ctx knows the answer */}
  <Form.DateInput
    name="submitBy"
    label="File request by"
    validate={{ before: (v) => minusHours(v.startAt, 8) }}
    messages={{ before: ({ max }) => \`Requests close 8h before the shift — file it by \${max}\` }}
  />

  <Form.Submit>Validate</Form.Submit>
</Form>

// no \`messages\` at all ⇒ the built-in default names the bound too:
//   "Must be after 2026-08-10"  /  "Must be before 2026-08-09"`;

function PerFieldMessagesDemo() {
  const [, Form] = useForm<ShiftValues>({
    defaultValues: { startAt: "2026-08-10", endAt: "2026-08-01", submitBy: "2026-08-10" },
    onSubmit: async () => {
      await sleep(200);
      toast.success("Shift saved");
    },
  });
  return (
    <div className="w-full max-w-md">
      <Form>
        <Form.DateInput name="startAt" label="Shift starts" />
        <Form.DateInput
          name="endAt"
          label="Shift ends"
          validate={{ after: (v) => v.startAt }}
          messages={{ after: ({ min }) => `The shift can't end before it starts (${min})` }}
        />
        <Form.DateInput
          name="submitBy"
          label="File request by"
          validate={{ before: (v) => minusHours(v.startAt, 8) }}
          messages={{ before: ({ max }) => `Requests close 8h before the shift — file it by ${max}` }}
        />
        <Form.Submit>Validate</Form.Submit>
      </Form>
    </div>
  );
}

const MESSAGES_CODE = `// app root — the i18n seam. One table, keyed by rule name.
<FormMessages
  value={{
    required: ({ label }) => t("form.required", { label }),
    maxLength: ({ max }) => t("form.maxLength", { max }),
    email: () => t("form.email"),
  }}
>
  {/* …your whole app; every form below inherits these defaults */}
</FormMessages>

// one field wants its own wording — same keys, narrower scope
<Form.Input name="confirm" validate={{ equals: (v) => v.password }} messages={{ equals: "Passwords do not match" }} />`;

/** A Zod schema for ONE field — proof that a schema library is still welcome as a
 *  predicate inside `check`, it just isn't a second place to configure the form. */
const SLUG = z.string().regex(/^[a-z0-9-]+$/);

function EscapeDemo() {
  const [, Form] = useForm<PostValues>({
    defaultValues: { slug: "Not A Slug", title: "" },
    onSubmit: async (values, api) => {
      if (values.title.toLowerCase() === "untitled") return api.setFormError("Give the post a real title before saving");
      await sleep(200);
      toast.success("Saved");
    },
  });
  return (
    <div className="w-full max-w-md">
      <Form>
        <Form.Input name="title" label="Title" hint='Try "untitled" — a whole-form verdict goes to the banner' validate={{ required: true }} />
        <Form.Input
          name="slug"
          label="Slug"
          hint="Checked by a Zod schema called inside `check`"
          validate={{ check: (value) => !SLUG.safeParse(value).success && "Lowercase, digits and dashes only" }}
        />
        <Form.Submit>Save</Form.Submit>
      </Form>
    </div>
  );
}

/* ====================================================================== page */

export function FormPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Form"
        description="const [form, Form] = useForm<Values>() — the hook owns the state and the rules, the <Form> it returns renders them. Reaching a control through that Form is what checks every name, option value and array key against Values, so there is no schema to keep in sync and no way to lose the typing."
        importLine={`import { useForm, FormMessages } from "jenosize-ui/form";`}
      />

      <FormPlayground />

      <Category
        title="Stories"
        description="What the form layer is FOR — the shapes that used to mean a hand-written schema, a superRefine, or a bare useForm."
      />
      <SignUpStory />
      <LeaveStory />
      <InvitesStory />
      <DialogStory />
      <DirtyStory />

      <Category title="The family" description="Every bound control, each with the rule bag its payload supports — the integration check." />
      <ExampleBlock
        title="All of them in one form"
        description="Fourteen bound controls, one submit. The JSON on the right is the typed payload."
        code={FAMILY_CODE}
      >
        <FamilyForm />
      </ExampleBlock>

      <ExampleBlock
        title="`Form.Dropzone` — the same `File[]` field, with room to drag onto"
        description="`Form.FileInput` is the one-line picker bar; this is the full drop surface. Same value type, same file kind, same rules — but `accept`/`maxSize`/`maxFiles` come from `validate` alone, a drop APPENDS rather than replaces, and a refused file becomes the field's own message. It renders the zone only: where the picked rows go is the page's decision, so this one pairs it with a `FileList` built from the watched value."
        code={DROPZONE_FIELD_CODE}
      >
        <DropzoneFieldDemo />
      </ExampleBlock>

      <Category
        title="Complex scenarios"
        description="The forms that usually break a form library: a branch that swaps which fields exist, a rule that reads the other rows of an array, cascading selects with an async child, a wizard, an aggregate limit over line items, and one-of-two. Same flat API, same five moves."
      />
      <FormScenarios />

      <Category title="Reference" description="What the compiler enforces, which rules a payload supports, what empty means, and the one escape." />

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold text-primary">Hard typing — what will not compile</h3>
        <p className="text-sm text-tertiary">
          The second tuple slot IS the type channel: a bound control cannot be written without a form to check it against, so there is no generic to forget and
          no untyped fallback. Field names, option values, array names, `unique` keys and the `empty` row are all checked against the values type you declared.
        </p>
        <CodeBlock code={TYPING_CODE} />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold text-primary">Rule inventory</h3>
        <p className="text-sm text-tertiary">
          A control prop like `maxLength` limits what can be TYPED; the `validate` bag decides what PASSES. They are deliberately separate.
        </p>
        <RuleTable />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold text-primary">Empty values</h3>
        <p className="text-sm text-tertiary">
          `undefined` never belongs in form values. `null` exists only where the payload has no in-band empty — and strings are always trimmed before a rule
          sees them.
        </p>
        <EmptyTable />
      </section>

      <ExampleBlock
        title="The one escape — `check`"
        description="There is no second place to put a rule: no form-level rules array, no schema option. `check` gets (value, values), so a cross-field rule is a rule that reads a sibling, and a schema library is a predicate you call inside it. A verdict about the whole form isn't a rule at all — it's what `setFormError()` in `onSubmit` is for."
        code={ESCAPE_CODE}
      >
        <EscapeDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Messages & i18n"
        description="Two scopes, one key space: an app-level table (where t() plugs in) and a per-field override. The fallback chain ends at the built-in English defaults."
        code={MESSAGES_CODE}
      >
        <FormMessages value={TH_MESSAGES}>
          <MessagesDemo />
        </FormMessages>
      </ExampleBlock>

      <ExampleBlock
        title="One rule, two fields, two sentences"
        description="Two dates in one form fail the same rule for different reasons — `after` another field vs `before` a bound computed from it. The override is per field, and the message ctx carries the bound that was demanded (`min` for after, `max` for before), so each sentence can name the exact date it wants. Press Validate."
        code={PER_FIELD_CODE}
      >
        <PerFieldMessagesDemo />
      </ExampleBlock>
    </div>
  );
}

interface ContactValues {
  name: string;
  email: string;
  confirm: string;
}

function MessagesDemo() {
  const [, Form] = useForm<ContactValues>({ defaultValues: { name: "", email: "", confirm: "" } });
  return (
    <div className="w-full max-w-md">
      <Form>
        <Form.Input name="name" label="ชื่อ" validate={{ required: true }} />
        <Form.Input name="email" label="อีเมล" validate={{ required: true, email: true }} />
        <Form.Input name="confirm" label="ยืนยันอีเมล" validate={{ required: true, equals: (v) => v.email }} messages={{ equals: "อีเมลไม่ตรงกัน" }} />
        <Form.Submit>ส่ง</Form.Submit>
      </Form>
    </div>
  );
}

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase splitAt="lg" stageClassName={cn("min-h-[220px] items-start", stageClassName)} {...props} />;
}
