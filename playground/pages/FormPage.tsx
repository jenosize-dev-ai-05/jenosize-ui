import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { z } from "zod";

import { Button, DateInput, Select, toast } from "../../src";
import { Form, useForm, useWatch } from "../../src/form";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { FieldValues } from "../../src/form";
import type { ZodType } from "zod";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------------------------------------------------------------- shared data */

const ROLE_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "product", label: "Product" },
];

const COUNTRY_OPTIONS = [
  { value: "th", label: "Thailand" },
  { value: "sg", label: "Singapore" },
  { value: "jp", label: "Japan" },
  { value: "de", label: "Germany" },
  { value: "us", label: "United States" },
];

const TICKET_OPTIONS = [
  { value: "standard", label: "Standard", supportingText: "$299" },
  { value: "pro", label: "Pro", supportingText: "$499" },
  { value: "vip", label: "VIP", supportingText: "$899", disabled: true },
];

/* ---------------------------------------------------------------- category heading */

function Category({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Live JSON of the surrounding form's values — proves the *typed* output:
 *  strings render with quotes, numbers/booleans without, arrays as lists. */
function LiveValues() {
  const values = useWatch() as Record<string, unknown>;
  const json = JSON.stringify(
    values,
    (_key, value) => {
      if (Array.isArray(value) && value[0] instanceof File) return value.map((f: File) => f.name);
      if (value instanceof File) return value.name;
      return value;
    },
    2
  );
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-fg-muted">Live form.getValues() — the actual typed state</span>
      <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-4 text-xs leading-relaxed text-fg">{json}</pre>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Playground — a live schema-driven form builder with code-gen
 * ------------------------------------------------------------------ */

type PgMode = "onSubmit" | "onBlur" | "onChange";

type PgCfg = {
  email: boolean;
  role: boolean;
  bio: boolean;
  terms: boolean;
  hints: boolean;
  disabledEmail: boolean;
  invalidToast: boolean;
  mode: PgMode;
};

const PG_MODES = ["onSubmit", "onBlur", "onChange"] as const;

function buildPgCode(c: PgCfg): string {
  const schemaLines = [`  name: z.string().min(1, "Name is required"),`];
  if (c.email) schemaLines.push(`  email: z.string().min(1, "Email is required").email("Enter a valid email"),`);
  if (c.role) schemaLines.push(`  role: z.string().min(1, "Pick a role"),`);
  if (c.bio) schemaLines.push(`  bio: z.string().max(120, "Max 120 characters").optional(),`);
  if (c.terms) schemaLines.push(`  terms: z.boolean().refine(Boolean, "You must accept the terms"),`);

  const defaults = [`name: ""`];
  if (c.email) defaults.push(`email: ${c.disabledEmail ? '"jane@jenosize.com"' : '""'}`);
  if (c.role) defaults.push(`role: ""`);
  if (c.bio) defaults.push(`bio: ""`);
  if (c.terms) defaults.push(`terms: false`);

  const formProps = [`  schema={schema}`, `  defaultValues={{ ${defaults.join(", ")} }}`];
  if (c.mode !== "onSubmit") formProps.push(`  mode="${c.mode}"`);
  formProps.push(`  onSubmit={(v) => toast.success("Submitted — all fields valid")}`);
  if (c.invalidToast) formProps.push("  onInvalid={(errors) => toast.error(`${Object.keys(errors).length} field(s) need attention`)}");

  const fields = [`  <Form.Input name="name" label="Name" placeholder="Jane Doe"${c.hints ? ' hint="As it appears on your ID"' : ""} fullWidth />`];
  if (c.email) {
    fields.push(
      `  <Form.Input name="email" type="email" label="Email"${c.disabledEmail ? " disabled" : ""}${
        c.hints ? ` hint="${c.disabledEmail ? "Managed by SSO" : "Work email preferred"}"` : ""
      } fullWidth />`
    );
  }
  if (c.role)
    fields.push(
      `  <Form.Select name="role" label="Role" placeholder="Select a role…" options={[{ value: "design", label: "Design" }, { value: "engineering", label: "Engineering" }, { value: "product", label: "Product" }]} fullWidth />`
    );
  if (c.bio) fields.push(`  <Form.Textarea name="bio" label="Bio"${c.hints ? ' hint="Max 120 characters"' : ""} fullWidth />`);
  if (c.terms) fields.push(`  <Form.Checkbox name="terms" label="I accept the terms" />`);
  fields.push(`  <Form.Submit className="w-fit">Submit</Form.Submit>`);

  return `const schema = z.object({\n${schemaLines.join("\n")}\n});\n\n<Form\n${formProps.join("\n")}\n>\n${fields.join("\n")}\n</Form>`;
}

function FormPlayground() {
  const [cfg, setCfg] = React.useState<PgCfg>({
    email: true,
    role: true,
    bio: false,
    terms: true,
    hints: true,
    disabledEmail: false,
    invalidToast: true,
    mode: "onSubmit",
  });

  function set<K extends keyof PgCfg>(key: K, value: PgCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const shape: Record<string, ZodType> = { name: z.string().min(1, "Name is required") };
  if (cfg.email) shape.email = z.string().min(1, "Email is required").email("Enter a valid email");
  if (cfg.role) shape.role = z.string().min(1, "Pick a role");
  if (cfg.bio) shape.bio = z.string().max(120, "Max 120 characters").optional();
  if (cfg.terms) shape.terms = z.boolean().refine(Boolean, "You must accept the terms");
  const schema = z.object(shape) as unknown as ZodType<FieldValues>;

  const defaults: Record<string, unknown> = { name: "" };
  if (cfg.email) defaults.email = cfg.disabledEmail ? "jane@jenosize.com" : "";
  if (cfg.role) defaults.role = "";
  if (cfg.bio) defaults.bio = "";
  if (cfg.terms) defaults.terms = false;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Form playground</h3>
        <p className="text-sm text-fg-muted">Toggle fields and useForm options, submit the live form, and copy the generated schema + JSX.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-lg border border-border bg-bg p-6">
          {/* Re-mount on every cfg change so useForm re-initializes its defaults. */}
          <Form
            key={JSON.stringify(cfg)}
            schema={schema}
            defaultValues={defaults}
            mode={cfg.mode}
            onSubmit={() => toast.success("Submitted — all fields valid")}
            onInvalid={cfg.invalidToast ? (errors) => toast.error(`${Object.keys(errors).length} field(s) need attention`) : undefined}
            className="max-w-md"
          >
            <Form.Input name="name" label="Name" placeholder="Jane Doe" hint={cfg.hints ? "As it appears on your ID" : undefined} fullWidth />
            {cfg.email ? (
              <Form.Input
                name="email"
                type="email"
                label="Email"
                placeholder="jane@acme.com"
                disabled={cfg.disabledEmail}
                hint={cfg.hints ? (cfg.disabledEmail ? "Managed by SSO" : "Work email preferred") : undefined}
                fullWidth
              />
            ) : null}
            {cfg.role ? <Form.Select name="role" label="Role" placeholder="Select a role…" options={ROLE_OPTIONS} fullWidth /> : null}
            {cfg.bio ? <Form.Textarea name="bio" label="Bio" hint={cfg.hints ? "Max 120 characters" : undefined} fullWidth /> : null}
            {cfg.terms ? <Form.Checkbox name="terms" label="I accept the terms" /> : null}
            <Form.Submit className="w-fit">Submit</Form.Submit>
          </Form>
        </div>

        <ControlPanel>
          <ControlSelect label="mode (validate on)" value={cfg.mode} options={PG_MODES} onChange={(v) => set("mode", v)} />
          <ControlToggle label="Email field" checked={cfg.email} onChange={(v) => set("email", v)} />
          {cfg.email ? <ControlToggle label="Email disabled (SSO)" checked={cfg.disabledEmail} onChange={(v) => set("disabledEmail", v)} /> : null}
          <ControlToggle label="Role field (Select, options-led)" checked={cfg.role} onChange={(v) => set("role", v)} />
          <ControlToggle label="Bio field (Textarea)" checked={cfg.bio} onChange={(v) => set("bio", v)} />
          <ControlToggle label="Terms field (Checkbox)" checked={cfg.terms} onChange={(v) => set("terms", v)} />
          <ControlToggle label="Hints" checked={cfg.hints} onChange={(v) => set("hints", v)} />
          <ControlToggle label="onInvalid toast" checked={cfg.invalidToast} onChange={(v) => set("invalidToast", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildPgCode(cfg)} />
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * Basics — single column (the canonical stacked, validated form)
 * ------------------------------------------------------------------ */

const signupSchema = z.object({
  name: z.string().min(1, "Your name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  company: z.string(),
  role: z.string().min(1, "Pick a role"),
  bio: z.string().max(200, "Keep it under 200 characters").optional(),
  newsletter: z.boolean(),
  acceptTerms: z.boolean().refine((value) => value, "You must accept the terms"),
});

type Signup = z.infer<typeof signupSchema>;

const SIGNUP_DEFAULTS: Signup = {
  name: "",
  email: "",
  company: "Jenosize Co.",
  role: "",
  bio: "",
  newsletter: false,
  acceptTerms: false,
};

const SIGNUP_CODE = `<Form<Signup>
  schema={signupSchema}
  defaultValues={{ name: "", email: "", company: "Jenosize Co.", role: "", bio: "", newsletter: false, acceptTerms: false }}
  onSubmit={(v) => toast.success(\`Submitted as \${v.name}\`)}
  onInvalid={(errors) => toast.error(\`\${Object.keys(errors).length} field(s) need attention\`)}
>
  {/* Default layout: a vertical stack (flex flex-col gap-6). */}
  <Form.Input<Signup> name="name" label="Name" placeholder="Jane Doe" fullWidth />
  <Form.Input<Signup> name="email" type="email" label="Email" placeholder="jane@acme.com" fullWidth />

  {/* Disabled fields keep their value and are skipped by focus-on-error. */}
  <Form.Input<Signup> name="company" label="Company" disabled hint="Managed by SSO" fullWidth />

  {/* Data-first: options renders the whole trigger + popup (AGENTS §11). */}
  <Form.Select<Signup>
    name="role"
    label="Role"
    placeholder="Select a role…"
    options={[
      { value: "design", label: "Design" },
      { value: "engineering", label: "Engineering" },
      { value: "product", label: "Product" },
    ]}
    fullWidth
  />

  <Form.Textarea<Signup> name="bio" label="Bio" hint="Optional, max 200 characters" fullWidth />

  <Form.Switch<Signup> name="newsletter" label="Email me product updates" />
  <Form.Checkbox<Signup> name="acceptTerms" label="I accept the terms" />

  <Form.Submit>Create account</Form.Submit>
</Form>`;

/* ------------------------------------------------------------------ *
 * Basics — layouts (grids, spans, titled sections, one submit)
 * ------------------------------------------------------------------ */

const layoutSchema = z.object({
  firstName: z.string().min(1, "Required"),
  lastName: z.string().min(1, "Required"),
  email: z.string().min(1, "Required").email("Enter a valid email"),
  incidentChannel: z
    .string()
    .min(1, "Tell us how to reach you when everything is on fire — this message is intentionally long to prove wrapping never breaks the column alignment"),
  city: z.string().min(1, "Required"),
  state: z.string().min(1, "Required"),
  zip: z.string().min(1, "Required"),
  address: z.string().optional(),
});

type Layout = z.infer<typeof layoutSchema>;

const LAYOUT_DEFAULTS: Layout = { firstName: "", lastName: "", email: "", incidentChannel: "", city: "", state: "", zip: "", address: "" };

const LAYOUT_CODE = `{/* Form only wires RHF + Zod — grids and sections are YOUR own wrappers. */}
<Form<Layout>
  schema={layoutSchema}
  defaultValues={{ firstName: "", lastName: "", email: "", incidentChannel: "", city: "", state: "", zip: "", address: "" }}
  onSubmit={onSubmit}
>
  <section className="flex flex-col gap-4">
    <h4 className="text-sm font-semibold text-fg">Contact</h4>
    {/* two per row */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Form.Input<Layout> name="firstName" label="First name" fullWidth />
      <Form.Input<Layout> name="lastName" label="Last name" fullWidth />
      <Form.Input<Layout> name="email" type="email" label="Email" fullWidth />
      {/* edge case: a very long label + long error must wrap, not break the grid */}
      <Form.Input<Layout>
        name="incidentChannel"
        label="Preferred contact channel for extremely urgent production incidents"
        fullWidth
      />
    </div>
  </section>

  <section className="flex flex-col gap-4">
    <h4 className="text-sm font-semibold text-fg">Address</h4>
    {/* three per row + a full-width span */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Form.Input<Layout> name="city" label="City" fullWidth />
      <Form.Input<Layout> name="state" label="State" fullWidth />
      <Form.Input<Layout> name="zip" label="ZIP" fullWidth />
      <Form.Input<Layout> name="address" label="Street address" className="sm:col-span-full" fullWidth />
    </div>
  </section>

  {/* one submit covers every section */}
  <Form.Submit className="w-fit">Save</Form.Submit>
</Form>

{/* className is layout-only, merged via cn(): flex-row + gap-3 replace the
    default flex-col gap-6 stack — an inline filter bar with zero wrappers. */}
<Form className="flex-row items-end gap-3" defaultValues={{ q: "", status: "" }} onSubmit={onFilter}>
  <Form.Input name="q" label="Search" placeholder="Order #, customer…" />
  <Form.Select
    name="status"
    label="Status"
    placeholder="Any"
    options={[
      { value: "open", label: "Open" },
      { value: "paid", label: "Paid" },
      { value: "refunded", label: "Refunded" },
    ]}
  />
  <Form.Submit variant="secondary">Filter</Form.Submit>
</Form>`;

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
];

/* ------------------------------------------------------------------ *
 * Every field type — all 12 bound variants + live typed output
 * ------------------------------------------------------------------ */

const allSchema = z.object({
  fullName: z.string().min(1, "Required"), //          Input        → string
  bio: z.string().optional(), //                       Textarea     → string
  role: z.string().min(1, "Pick one"), //              Select       → string
  country: z.string().min(1, "Pick one"), //           Combobox     → string
  plan: z.enum(["free", "pro"]), //                    RadioGroup   → "free" | "pro"
  quantity: z.number().min(1, "Min 1"), //             NumberInput  → number
  eventDate: z.string().optional(), //                 DateInput    → string (ISO)
  skills: z.array(z.string()), //                      TagInput     → string[]
  card: z.string().optional(), //                      PaymentInput → string
  attachments: z.array(z.instanceof(File)), //         FileInput    → File[]
  subscribe: z.boolean(), //                           Switch       → boolean
  agree: z.boolean().refine((v) => v, "Required"), //  Checkbox     → boolean
});

type All = z.infer<typeof allSchema>;

const ALL_DEFAULTS: All = {
  fullName: "",
  bio: "",
  role: "",
  country: "",
  plan: "free",
  quantity: 1,
  eventDate: "",
  skills: [],
  card: "",
  attachments: [],
  subscribe: false,
  agree: false,
};

const ALL_CODE = `// Each Zod type matches what the control emits — and every control is a
// one-liner bound variant: name in, value/onChange/invalid/error wired for you.
const schema = z.object({
  fullName: z.string().min(1, "Required"),   // Input        → string
  role: z.string().min(1, "Pick one"),       // Select       → string
  country: z.string().min(1, "Pick one"),    // Combobox     → string
  quantity: z.number().min(1, "Min 1"),      // NumberInput  → number
  eventDate: z.string().optional(),          // DateInput    → string (ISO)
  skills: z.array(z.string()),               // TagInput     → string[]
  card: z.string().optional(),               // PaymentInput → string
  attachments: z.array(z.instanceof(File)),  // FileInput    → File[]
  subscribe: z.boolean(),                    // Switch       → boolean (no error slot!)
  agree: z.boolean().refine(Boolean),        // Checkbox     → boolean
});

<Form.Input<All> name="fullName" label="Full name" fullWidth />
<Form.Textarea<All> name="bio" label="Bio" fullWidth />
<Form.Select<All> name="role" label="Role"
  options={[{ value: "design", label: "Design" }, { value: "engineering", label: "Engineering" }, { value: "product", label: "Product" }]} fullWidth />
<Form.Combobox<All> name="country" label="Country"
  options={[{ value: "th", label: "Thailand" }, { value: "sg", label: "Singapore" }, { value: "jp", label: "Japan" }, { value: "us", label: "United States" }]} fullWidth />
<Form.RadioGroup<All> name="plan" aria-label="Plan" orientation="horizontal"
  options={[{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }]} />
<Form.NumberInput<All> name="quantity" label="Quantity" fullWidth />
<Form.DateInput<All> name="eventDate" label="Event date" fullWidth />
<Form.TagInput<All> name="skills" label="Skills" fullWidth />
<Form.PaymentInput<All> name="card" label="Card" fullWidth />
<Form.FileInput<All> name="attachments" label="Attachments" multiple fullWidth />
<Form.Switch<All> name="subscribe" label="Subscribe" />
<Form.Checkbox<All> name="agree" label="I agree" />

// onSubmit receives fully-typed values: quantity is a number, skills a
// string[], attachments a File[] — not strings.
onSubmit={(values: All) => console.log(values.quantity + 1)}  // ✅ number math`;

/* ------------------------------------------------------------------ *
 * Lifecycle — controlled form (bring your own useForm)
 * ------------------------------------------------------------------ */

const accountSchema = z.object({
  displayName: z.string().optional(),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});

type Account = z.infer<typeof accountSchema>;

const TAKEN_EMAIL = "olivia@untitledui.com";

const CONTROLLED_CODE = `import { Form, useForm } from "jenosizeui/form";
import { zodResolver } from "@hookform/resolvers/zod";

// Your instance — full access to reset / setError / formState / watch.
// mode: "onBlur" = validate when a field loses focus; after the first
// submit, errors re-validate (and clear) as you type (reValidateMode).
const form = useForm<Account>({
  resolver: zodResolver(accountSchema),
  defaultValues: { displayName: "", email: "" },
  mode: "onBlur",
});

{/* A field can even live OUTSIDE <Form> — pass control= explicitly. */}
<Form.Input<Account> name="displayName" label="Display name" control={form.control} fullWidth />

<Form<Account>
  form={form}
  onSubmit={async (v) => {
    await sleep(800); // fake API call
    if (v.email === "${TAKEN_EMAIL}") {
      // Server-side errors flow into the same Field.Error slot:
      form.setError("email", { type: "server", message: "Email already registered" });
    } else {
      toast.success("Account created");
      form.reset();
    }
  }}
>
  {(f) => (
    <>
      <Form.Input<Account> name="email" label="Email" fullWidth />
      <div className="flex gap-3">
        {/* children-as-function: gate the submit on live formState */}
        <Form.Submit disabled={!f.formState.isDirty}>Create account</Form.Submit>
        <Button type="button" variant="secondary" onClick={() => f.reset()}>Reset</Button>
      </div>
    </>
  )}
</Form>`;

function ControlledDemo() {
  const form = useForm<Account>({
    resolver: zodResolver(accountSchema),
    defaultValues: { displayName: "", email: "" },
    mode: "onBlur",
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      {/* Outside the <Form> provider — wired via an explicit control=. */}
      <Form.Input<Account> name="displayName" label="Display name (outside <Form>, via control=)" control={form.control} fullWidth />

      <Form<Account>
        form={form}
        onSubmit={async (values) => {
          await sleep(800);
          if (values.email === TAKEN_EMAIL) {
            form.setError("email", { type: "server", message: "Email already registered" });
          } else {
            toast.success("Account created");
            form.reset();
          }
        }}
      >
        {(f) => (
          <>
            <Form.Input<Account> name="email" label="Email" placeholder="jane@acme.com" hint={`Try ${TAKEN_EMAIL} for a server error`} fullWidth />
            <div className="flex gap-3">
              <Form.Submit disabled={!f.formState.isDirty}>Create account</Form.Submit>
              <Button type="button" variant="secondary" onClick={() => f.reset()}>
                Reset
              </Button>
            </div>
          </>
        )}
      </Form>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Lifecycle — async submit & loading
 * ------------------------------------------------------------------ */

const noteSchema = z.object({ note: z.string().min(1, "Write something first") });
type Note = z.infer<typeof noteSchema>;

const ASYNC_CODE = `<Form<Note>
  schema={noteSchema}
  defaultValues={{ note: "" }}
  onSubmit={async () => {
    await sleep(1500); // awaited onSubmit → formState.isSubmitting is true
    toast.success("Saved");
  }}
>
  <Form.Input<Note> name="note" label="Note" fullWidth />
  {/* Form.Submit reflects isSubmitting as the Button spinner automatically. */}
  <Form.Submit className="w-fit">Save (1.5s)</Form.Submit>
</Form>

{/* The loading prop still overrides ({...rest} wins over isSubmitting): */}
<Form.Submit loading>Always loading</Form.Submit>`;

/* ------------------------------------------------------------------ *
 * Lifecycle — dependent fields (watch)
 * ------------------------------------------------------------------ */

const roleSchema = z
  .object({
    role: z.enum(["design", "engineering", "other"]),
    roleOther: z.string().optional(),
  })
  .refine((v) => v.role !== "other" || (v.roleOther?.trim() ?? "") !== "", { path: ["roleOther"], message: "Tell us your role" });

type Role = z.infer<typeof roleSchema>;

const DEPENDENT_CODE = `<Form<Role> schema={roleSchema} defaultValues={{ role: "design", roleOther: "" }} onSubmit={onSubmit}>
  {(form) => (
    <>
      <Form.RadioGroup<Role>
        name="role"
        aria-label="Role"
        orientation="horizontal"
        options={[
          { value: "design", label: "Design" },
          { value: "engineering", label: "Engineering" },
          { value: "other", label: "Other" },
        ]}
      />
      {/* watch() re-renders this children function on every change */}
      {form.watch("role") === "other" ? (
        <Form.Input<Role> name="roleOther" label="Your role" placeholder="e.g. Data science" fullWidth />
      ) : null}
      <Form.Submit className="w-fit">Save</Form.Submit>
    </>
  )}
</Form>`;

/* ------------------------------------------------------------------ *
 * Killer demo — event registration: one schema, every control,
 * real submit lifecycle (invalid → server error → success)
 * ------------------------------------------------------------------ */

const eventSchema = z.object({
  fullName: z.string().min(1, "Required"),
  email: z.string().min(1, "Required").email("Enter a valid email"),
  country: z.string().min(1, "Pick your country"),
  ticket: z.string().min(1, "Pick a ticket"),
  billing: z.enum(["monthly", "annual"]),
  seats: z.number().min(1, "At least 1 seat"),
  arrival: z.string().min(1, "Pick a date"),
  dietary: z.array(z.string()),
  card: z.string().min(15, "Enter the full card number"),
  visaLetter: z.array(z.instanceof(File)),
  newsletter: z.boolean(),
  terms: z.boolean().refine(Boolean, "You must accept the terms"),
});

type EventReg = z.infer<typeof eventSchema>;

const EVENT_DEFAULTS: EventReg = {
  fullName: "",
  email: "",
  country: "",
  ticket: "",
  billing: "monthly",
  seats: 1,
  arrival: "",
  dietary: [],
  card: "",
  visaLetter: [],
  newsletter: true,
  terms: false,
};

const EVENT_CODE = `const form = useForm<EventReg>({
  resolver: zodResolver(eventSchema),
  defaultValues: {
    fullName: "", email: "", country: "", ticket: "", billing: "monthly", seats: 1,
    arrival: "", dietary: [], card: "", visaLetter: [], newsletter: true, terms: false,
  },
});

<Form<EventReg>
  form={form}
  onSubmit={async (v) => {
    await sleep(1500); // spinner runs on Form.Submit
    if (v.email === "${TAKEN_EMAIL}") {
      form.setError("email", { type: "server", message: "This email is already registered" });
    } else {
      toast.success(\`Registered \${v.fullName} — \${v.seats} seat(s)\`);
    }
  }}
  onInvalid={(errors) => toast.error(\`\${Object.keys(errors).length} field(s) need attention\`)}
>
  <section>Attendee — Input ×2, Combobox (searchable country), Select (ticket, options + prices)</section>
  <section>Logistics — NumberInput (seats), DateInput (arrival), TagInput (dietary)</section>
  <section>Billing — RadioGroup (options-led), PaymentInput, FileInput</section>
  <section>Consent — Switch, Checkbox (refine-required)</section>

  <div className="flex gap-3">
    <Form.Submit disabled={!form.formState.isDirty}>Register (1.5s)</Form.Submit>
    <Button type="button" variant="secondary" onClick={() => form.reset()}>Reset</Button>
  </div>
  {/* + a LiveValues panel: quantity is a number, dietary a string[], visaLetter a File[] */}
</Form>`;

function EventRegistrationDemo() {
  const form = useForm<EventReg>({
    resolver: zodResolver(eventSchema),
    defaultValues: EVENT_DEFAULTS,
  });

  return (
    <div className="w-full max-w-5xl rounded-xl border border-border bg-bg-subtle p-6">
      <Form<EventReg>
        form={form}
        onSubmit={async (values) => {
          await sleep(1500);
          if (values.email === TAKEN_EMAIL) {
            form.setError("email", { type: "server", message: "This email is already registered" });
          } else {
            toast.success(`Registered ${values.fullName} — ${values.seats} seat(s)`);
          }
        }}
        onInvalid={(errors) => toast.error(`${Object.keys(errors).length} field(s) need attention`)}
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Attendee</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Form.Input<EventReg> name="fullName" label="Full name" placeholder="Jane Doe" fullWidth />
                <Form.Input<EventReg>
                  name="email"
                  type="email"
                  label="Email"
                  placeholder="jane@acme.com"
                  hint={`Try ${TAKEN_EMAIL} for a server error`}
                  fullWidth
                />
                <Form.Combobox<EventReg> name="country" label="Country" placeholder="Search countries…" options={COUNTRY_OPTIONS} fullWidth />
                <Form.Select<EventReg> name="ticket" label="Ticket" placeholder="Pick a ticket…" options={TICKET_OPTIONS} fullWidth />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Logistics</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Form.NumberInput<EventReg> name="seats" label="Seats" fullWidth />
                <Form.DateInput<EventReg> name="arrival" label="Arrival date" fullWidth />
                <Form.TagInput<EventReg> name="dietary" label="Dietary needs" hint="Press Enter to add" className="sm:col-span-2" fullWidth />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Billing</h4>
              <Form.RadioGroup<EventReg>
                name="billing"
                aria-label="Billing cycle"
                orientation="horizontal"
                options={[
                  { value: "monthly", label: "Monthly" },
                  { value: "annual", label: "Annual", hint: "2 months free" },
                ]}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Form.PaymentInput<EventReg> name="card" label="Card number" fullWidth />
                <Form.FileInput<EventReg> name="visaLetter" label="Visa letter (optional)" multiple fullWidth />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Consent</h4>
              <Form.Switch<EventReg> name="newsletter" label="Email me the schedule" />
              <Form.Checkbox<EventReg> name="terms" label="I accept the terms of attendance" />
            </section>

            <div className="flex gap-3">
              <Form.Submit disabled={!form.formState.isDirty}>Register (1.5s)</Form.Submit>
              <Button type="button" variant="secondary" onClick={() => form.reset()}>
                Reset
              </Button>
            </div>
          </div>

          <div className="lg:sticky lg:top-6 lg:self-start">
            <LiveValues />
          </div>
        </div>
      </Form>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Escape hatch & type safety — Form.Field + the type-mismatch caveat
 * ------------------------------------------------------------------ */

const hatchSchema = z.object({ tools: z.array(z.string()).min(1, "Pick at least one tool") });
type Hatch = z.infer<typeof hatchSchema>;

const TOOL_OPTIONS = [
  { value: "figma", label: "Figma" },
  { value: "framer", label: "Framer" },
  { value: "sketch", label: "Sketch" },
];

const mismatchSchema = z.object({
  when: z.number(), // WRONG on purpose — DateInput emits a string, not a number
});

type Mismatch = z.infer<typeof mismatchSchema>;

const HATCH_CODE = `// Form.Field hands you { field, invalid, error } — wire ANY control.
// The 2nd type arg (the field name) narrows field.value to that field's
// type (here: string[]); without it, field.value widens to the union of
// ALL field types and you'd have to cast.
//
// Example: multi-select. Form.Select binds single-select; multiple emits a
// string[] payload, so it goes through the hatch:
<Form.Field<Hatch, "tools">
  name="tools"
  render={({ field, invalid, error }) => (
    <Select
      multiple
      label="Design tools"
      placeholder="Pick tools…"
      options={[{ value: "figma", label: "Figma" }, { value: "framer", label: "Framer" }, { value: "sketch", label: "Sketch" }]}
      value={field.value ?? []}
      onValueChange={(v) => field.onChange(v)}
      invalid={invalid}
      error={error}
      fullWidth
    />
  )}
/>

// ── The caveat: reads are type-checked, writes are NOT ────────────────
const schema = z.object({ when: z.number() }); // ← wrong for a date

<Form.Field<Mismatch, "when">
  name="when"
  render={({ field, invalid, error }) => (
    <DateInput
      // READ: field.value is typed number; DateInput.value wants string | null
      // → TypeScript FLAGS this line (you must cast to even write the bug).
      value={(field.value as unknown as string | null) ?? null}
      // WRITE: field.onChange is (...event: any[]) => void, so a string slips
      // into the number field with NO compile error…
      onValueChange={(iso) => field.onChange(iso)}
      invalid={invalid}
      error={error}
    />
  )}
/>
// …but zodResolver runs z.number() against the ISO string at submit and FAILS:
//   → "Expected number, received string"; onSubmit never fires.
// Zod is your runtime safety net for anything the escape hatch lets through.`;

function EscapeHatchDemo() {
  return (
    <div className="flex w-full flex-col gap-6 lg:flex-row">
      <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
        <Form<Hatch> schema={hatchSchema} defaultValues={{ tools: [] }} onSubmit={(values) => toast.success(`${values.tools.length} tool(s) picked`)}>
          <Form.Field<Hatch, "tools">
            name="tools"
            render={({ field, invalid, error }) => (
              <Select
                multiple
                label="Design tools (multi Select via Form.Field)"
                placeholder="Pick tools…"
                options={TOOL_OPTIONS}
                value={field.value ?? []}
                onValueChange={(v) => field.onChange(v)}
                invalid={invalid}
                error={error}
                fullWidth
              />
            )}
          />
          <Form.Submit className="w-fit">Submit</Form.Submit>
        </Form>
      </div>

      <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
        <Form<Mismatch>
          schema={mismatchSchema}
          defaultValues={{ when: undefined as unknown as number }}
          onSubmit={() => toast.success("This never fires — Zod blocks the string")}
        >
          <Form.Field<Mismatch, "when">
            name="when"
            render={({ field, invalid, error }) => (
              <DateInput
                label="Event date (schema says z.number() — wrong on purpose)"
                value={(field.value as unknown as string | null) ?? null}
                onValueChange={(iso) => field.onChange(iso)}
                invalid={invalid}
                error={error}
                fullWidth
              />
            )}
          />
          <Form.Submit className="w-fit">Submit</Form.Submit>
        </Form>
      </div>
    </div>
  );
}

export function FormPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Form"
        description="React Hook Form + Zod bound to the Field-based controls: 12 one-liner bound variants (Form.Input … Form.FileInput), a Form.Field escape hatch, and Form.Submit with automatic isSubmitting loading. Import from the jenosizeui/form subpath."
        importLine={'import { Form, useForm } from "jenosizeui/form"'}
      />

      <FormPlayground />

      <Category title="Basics" description="The zero-config path: schema + defaultValues + onSubmit. Layout stays yours." />

      <ExampleBlock
        title="Single column"
        description="The default layout is a vertical stack (flex flex-col gap-6). Submit empty: Zod messages render in each control's Field.Error, onInvalid fires a toast, and focus jumps to the first invalid field — skipping the disabled SSO one."
        code={SIGNUP_CODE}
      >
        <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
          <Form<Signup>
            schema={signupSchema}
            defaultValues={SIGNUP_DEFAULTS}
            onSubmit={(values) => toast.success(`Submitted as ${values.name}`)}
            onInvalid={(errors) => toast.error(`${Object.keys(errors).length} field(s) need attention`)}
          >
            <Form.Input<Signup> name="name" label="Name" placeholder="Jane Doe" fullWidth />
            <Form.Input<Signup> name="email" type="email" label="Email" placeholder="jane@acme.com" fullWidth />
            <Form.Input<Signup> name="company" label="Company" disabled hint="Managed by SSO" fullWidth />
            <Form.Select<Signup> name="role" label="Role" placeholder="Select a role…" options={ROLE_OPTIONS} fullWidth />
            <Form.Textarea<Signup> name="bio" label="Bio" hint="Optional, max 200 characters" fullWidth />
            <Form.Switch<Signup> name="newsletter" label="Email me product updates" />
            <Form.Checkbox<Signup> name="acceptTerms" label="I accept the terms" />
            <Form.Submit>Create account</Form.Submit>
          </Form>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Layouts — grids, spans & titled sections"
        description="Form is just a provider + <form>; columns and sections are your own wrappers. Two-per-row, three-per-row, col-span-full, titled <section>s — one Form, one submit. The long-label cell proves wrapping never breaks column alignment. Below: className is layout-only via cn() — flex-row + gap-3 turn the default stack into an inline filter bar."
        code={LAYOUT_CODE}
      >
        <div className="w-full max-w-3xl rounded-xl border border-border bg-bg-subtle p-6">
          <Form<Layout> schema={layoutSchema} defaultValues={LAYOUT_DEFAULTS} onSubmit={() => toast.success("Saved")}>
            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Contact</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Form.Input<Layout> name="firstName" label="First name" placeholder="Jane" fullWidth />
                <Form.Input<Layout> name="lastName" label="Last name" placeholder="Doe" fullWidth />
                <Form.Input<Layout> name="email" type="email" label="Email" placeholder="jane@acme.com" fullWidth />
                <Form.Input<Layout> name="incidentChannel" label="Preferred contact channel for extremely urgent production incidents" fullWidth />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h4 className="text-sm font-semibold text-fg">Address</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Form.Input<Layout> name="city" label="City" fullWidth />
                <Form.Input<Layout> name="state" label="State" fullWidth />
                <Form.Input<Layout> name="zip" label="ZIP" fullWidth />
                <Form.Input<Layout> name="address" label="Street address" className="sm:col-span-full" fullWidth />
              </div>
            </section>

            <Form.Submit className="w-fit">Save</Form.Submit>
          </Form>
        </div>

        {/* className is layout-only via cn(): flex-row + gap-3 replace the default stack. */}
        <div className="w-full max-w-3xl rounded-xl border border-border bg-bg-subtle p-6">
          <Form
            className="flex-row items-end gap-3"
            defaultValues={{ q: "", status: "" }}
            onSubmit={(values) => toast.success(`Filtering "${String(values.q ?? "")}"…`)}
          >
            <Form.Input name="q" label="Search" placeholder="Order #, customer…" />
            <Form.Select name="status" label="Status" placeholder="Any" options={STATUS_OPTIONS} />
            <Form.Submit variant="secondary">Filter</Form.Submit>
          </Form>
        </div>
      </ExampleBlock>

      <Category title="Every field type" description="All 12 bound variants in one Form — each a one-liner — with the live typed state alongside." />

      <ExampleBlock
        title="All bound fields + live typed output"
        description="Every control is a bound one-liner now (Number/Date/Tag/Payment/File included). Edit any field and watch the live JSON — numbers/booleans have no quotes, strings do, arrays are lists. Caveat: Switch has no error slot, so put required consents on Checkbox."
        code={ALL_CODE}
      >
        <div className="w-full max-w-4xl rounded-xl border border-border bg-bg-subtle p-6">
          <Form<All>
            schema={allSchema}
            defaultValues={ALL_DEFAULTS}
            onSubmit={(values) => toast.success(`Submitted — quantity ${values.quantity}, ${values.skills.length} skill(s)`)}
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="flex flex-col gap-6">
                <Form.Input<All> name="fullName" label="Full name (Input → string)" placeholder="Jane Doe" fullWidth />
                <Form.Textarea<All> name="bio" label="Bio (Textarea → string)" fullWidth />
                <Form.Select<All> name="role" label="Role (Select → string)" placeholder="Select a role…" options={ROLE_OPTIONS} fullWidth />
                <Form.Combobox<All> name="country" label="Country (Combobox → string)" placeholder="Search countries…" options={COUNTRY_OPTIONS} fullWidth />
                <Form.RadioGroup<All>
                  name="plan"
                  aria-label="Plan (RadioGroup → string)"
                  orientation="horizontal"
                  options={[
                    { value: "free", label: "Free" },
                    { value: "pro", label: "Pro" },
                  ]}
                />
                <Form.NumberInput<All> name="quantity" label="Quantity (NumberInput → number)" fullWidth />
                <Form.DateInput<All> name="eventDate" label="Event date (DateInput → string, ISO)" fullWidth />
                <Form.TagInput<All> name="skills" label="Skills (TagInput → string[])" fullWidth />
                <Form.PaymentInput<All> name="card" label="Card (PaymentInput → string)" fullWidth />
                <Form.FileInput<All> name="attachments" label="Attachments (FileInput → File[])" multiple fullWidth />
                <Form.Switch<All> name="subscribe" label="Subscribe (Switch → boolean)" />
                <Form.Checkbox<All> name="agree" label="I agree (Checkbox → boolean)" />
                <Form.Submit className="w-fit">Submit</Form.Submit>
              </div>

              {/* Same Form — LiveValues watches the real state you type above. */}
              <div className="lg:sticky lg:top-6 lg:self-start">
                <LiveValues />
              </div>
            </div>
          </Form>
        </div>
      </ExampleBlock>

      <Category title="Form lifecycle" description="Controlled instances, server errors, async submits, and fields that react to each other." />

      <ExampleBlock
        title="Controlled form — bring your own useForm"
        description="Pass your own instance via the form prop for full access: reset(), setError() for server-side errors, live formState via children-as-function, mode: 'onBlur' validation timing, and control= for fields rendered outside the provider. useForm is re-exported from jenosizeui/form."
        code={CONTROLLED_CODE}
      >
        <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
          <ControlledDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Async submit & loading"
        description="An awaited onSubmit keeps formState.isSubmitting true for its duration — Form.Submit shows the Button spinner automatically. The loading prop still overrides it when you need manual control."
        code={ASYNC_CODE}
      >
        <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
          <Form<Note>
            schema={noteSchema}
            defaultValues={{ note: "" }}
            onSubmit={async () => {
              await sleep(1500);
              toast.success("Saved");
            }}
          >
            <Form.Input<Note> name="note" label="Note" placeholder="Something worth saving…" fullWidth />
            <div className="flex items-center gap-3">
              <Form.Submit className="w-fit">Save (1.5s)</Form.Submit>
              <Form.Submit variant="secondary" loading className="w-fit">
                loading override
              </Form.Submit>
            </div>
          </Form>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Dependent fields (watch)"
        description="children-as-function + form.watch(): picking “Other” reveals a follow-up field, and the schema's refine() makes it required only in that branch."
        code={DEPENDENT_CODE}
      >
        <div className="w-full max-w-md rounded-xl border border-border bg-bg-subtle p-6">
          <Form<Role> schema={roleSchema} defaultValues={{ role: "design", roleOther: "" }} onSubmit={() => toast.success("Saved")}>
            {(form) => (
              <>
                <Form.RadioGroup<Role>
                  name="role"
                  aria-label="Role"
                  orientation="horizontal"
                  options={[
                    { value: "design", label: "Design" },
                    { value: "engineering", label: "Engineering" },
                    { value: "other", label: "Other" },
                  ]}
                />
                {form.watch("role") === "other" ? <Form.Input<Role> name="roleOther" label="Your role" placeholder="e.g. Data science" fullWidth /> : null}
                <Form.Submit className="w-fit">Save</Form.Submit>
              </>
            )}
          </Form>
        </div>
      </ExampleBlock>

      <Category title="Kitchen sink" description="One realistic form that exercises the whole adapter at once." />

      <ExampleBlock
        title="Event registration — one schema, every control, real submit lifecycle"
        description={`One <Form> with all the bound field types in grouped sections: submit empty for the onInvalid toast + focus-on-error, use ${TAKEN_EMAIL} for a simulated server duplicate, anything else for the 1.5s spinner → success → the typed LiveValues panel proves seats is a number, dietary a string[], visaLetter a File[].`}
        code={EVENT_CODE}
      >
        <EventRegistrationDemo />
      </ExampleBlock>

      <Category title="Escape hatch & type safety" description="Form.Field wires anything the bound variants don't cover — with one caveat to know." />

      <ExampleBlock
        title="Form.Field — and the type-mismatch caveat"
        description="Left: a multi-select Select wired through Form.Field (the bound Form.Select is single-select; multiple emits string[]). Right: the caveat — the schema says z.number() but DateInput emits an ISO string; reads are type-checked, writes are not, and Zod rejects it at runtime (submit blocked, no toast)."
        code={HATCH_CODE}
      >
        <EscapeHatchDemo />
      </ExampleBlock>
    </div>
  );
}
