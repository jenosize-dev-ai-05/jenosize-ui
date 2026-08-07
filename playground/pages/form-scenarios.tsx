/* Complex real-world forms, rendered with the SAME flat API as the simple ones.
 *
 * Each block is a shape that usually pushes a form library over to a schema, a
 * `superRefine`, or a hand-rolled `useEffect` mess: a branch that swaps which
 * fields exist, a rule that reads the OTHER rows of an array, a parent select
 * that invalidates its children, a wizard that validates one step at a time, an
 * aggregate over line items, and "one of these two is required".
 *
 * Every one of them is: fields with a `validate` bag, `check` when a rule spans
 * fields, and `setFormError` when the verdict belongs to the whole form. */

import * as React from "react";

import { Card, Badge, Button, Checkbox, Indicator, toast, type RadioOption } from "../../src";
import { WandSparklesIcon, RefreshCcwIcon, TrashIcon } from "../../src/entries/icons";
import { useForm, useWatch, type BoundForm, type FieldOptions, type JzForm } from "../../src/form";
import { CodeBlock } from "../ui/CodeBlock";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";

/* ------------------------------------------------------------------ helpers */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Minutes since midnight for a `"HH:mm"` clock time — what a time-only field emits. */
const minutes = (time: string | null) => {
  if (!time) return null;
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
};

/** Do two `[start, end)` clock ranges overlap? */
const overlaps = (aStart: string | null, aEnd: string | null, bStart: string | null, bEnd: string | null) => {
  const [a1, a2, b1, b2] = [minutes(aStart), minutes(aEnd), minutes(bStart), minutes(bEnd)];
  if (a1 == null || a2 == null || b1 == null || b2 == null) return false;
  return a1 < b2 && b1 < a2;
};

/** Whole days between two ISO days, inclusive of both ends. */
const daysBetween = (from: string | null, to: string | null) =>
  from && to ? Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000) + 1 : 0;

const money = (baht: number) => `฿${baht.toLocaleString("en-US")}`;

const pad2 = (value: number) => String(value).padStart(2, "0");

/** `"YYYY-MM-DD"` for today + `days`, local time — the shape a date-only field emits,
 *  and always in the future so a `min: "today"` rule passes. */
const isoDay = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

/** WHEN the rules run: RHF's own `mode`, passed straight through by `useForm`. It is a form
 *  option, not a per-rule setting — the same six scenarios behave differently only in timing.
 *  (`reValidateMode` is RHF's separate answer for "after the first failed submit", and its
 *  default `onChange` applies whatever `mode` says.) */
type ValidationMode = "onSubmit" | "onBlur" | "onChange";

const VALIDATION_MODES: readonly ValidationMode[] = ["onSubmit", "onBlur", "onChange"];

/** The `mode` line a snippet shows — omitted at the default, so the copied code stays the
 *  short form until the reader actually changes the timing. */
const modeLine = (mode: ValidationMode) => (mode === "onSubmit" ? "" : `  mode: "${mode}",\n`);

/** Each scenario is driven by the timing switch its `Scenario` wrapper owns — the wrapper
 *  holds the state because the SHOWN CODE has to read the same `mode` the preview runs. */
interface ScenarioProps {
  mode: ValidationMode;
  onModeChange: (mode: ValidationMode) => void;
}

/** Demo chrome, not part of the API being shown — two affordances every scenario gets:
 *
 *  - a **filler**, so a reader can reach the interesting state (a submit, the async
 *    grandchild, the last wizard step) without typing six fields first. It goes through the
 *    public door (`form.reset` / `form.setValue`), exactly what an app's "load a draft"
 *    button would do, and it sits OUTSIDE the `<form>` so it can never submit.
 *  - a **timing switch**, which is just `useForm({ mode })`. RHF picks a changed `mode` up
 *    live, so flipping it keeps whatever the reader already typed — no remount, no reset. */
function Panel({
  title,
  onFill,
  mode,
  onModeChange,
  children,
}: {
  title: string;
  onFill?: () => void | Promise<void>;
  mode?: ValidationMode;
  onModeChange?: (mode: ValidationMode) => void;
  children: React.ReactNode;
}) {
  const [filling, setFilling] = React.useState(false);
  const fill = async () => {
    if (!onFill) return;
    setFilling(true);
    try {
      await onFill();
    } finally {
      setFilling(false);
    }
  };
  return (
    <Card padding="lg" className="flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-primary">{title}</h4>
          {onFill ? (
            <Button variant="tertiary" size="sm" leading={<WandSparklesIcon />} loading={filling} showTextWhileLoading onClick={fill}>
              Fill sample data
            </Button>
          ) : null}
        </div>
        {mode && onModeChange ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-tertiary">Validate on</span>
            <SegmentedControl value={mode} options={VALIDATION_MODES} onChange={onModeChange} aria-label="When the rules run" />
          </div>
        ) : null}
      </div>
      {children}
    </Card>
  );
}

/** The submitted payload, so a reader can see exactly what each branch produced. */
function Payload({ value }: { value: unknown }) {
  if (value === undefined) return null;
  return (
    <Card variant="outlined" padding="none">
      <pre className="overflow-x-auto rounded-[inherit] p-3 text-xs leading-relaxed text-primary">{JSON.stringify(value, null, 2)}</pre>
    </Card>
  );
}

/* ═══════════════════════════════════════════ 1 · branch: full day ↔ hourly ══ */

type LeaveKind = "day" | "hourly";

interface LeaveRequestValues {
  kind: LeaveKind;
  /** full-day branch */
  fromDate: string | null;
  toDate: string | null;
  /** hourly branch */
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  reason: string;
}

const LEAVE_KINDS: FieldOptions<LeaveKind, RadioOption> = [
  { value: "day", label: "Full day" },
  { value: "hourly", label: "Hourly" },
];

const BRANCH_CODE = (mode: ValidationMode) => `type LeaveKind = "day" | "hourly";

interface LeaveRequestValues {
  kind: LeaveKind;
  fromDate: string | null;   // full-day branch
  toDate: string | null;
  date: string | null;       // hourly branch
  startTime: string | null;  // "09:00" — a time-only DateInput
  endTime: string | null;
  reason: string;
}

const [form, Form] = useForm<LeaveRequestValues>({
${modeLine(mode)}  defaultValues: { kind: "day", fromDate: null, toDate: null, date: null, startTime: null, endTime: null, reason: "" },
  onSubmit: (values) => createLeave(values),
});

// the branch itself is ordinary state — read it, and render the fields it owns
const kind = useWatch({ control: form.control, name: "kind" });

// switching branches is the APP's call, not the library's: the values of the
// branch you left are still in the payload until someone clears them.
React.useEffect(() => {
  if (kind === "day") form.reset({ ...form.getValues(), date: null, startTime: null, endTime: null }, { keepDirty: true });
  else form.reset({ ...form.getValues(), fromDate: null, toDate: null }, { keepDirty: true });
}, [kind]);

<Form>
  <Form.RadioGroup
    name="kind"
    label="Leave type"
    orientation="horizontal"
    options={[
      { value: "day", label: "Full day" },
      { value: "hourly", label: "Hourly" },
    ]}
    validate={{ required: true }}
  />

  {kind === "day" ? (
    <div className="grid grid-cols-2 gap-4">
      {/* an unmounted field has NO rules — so a branch field says \`required: true\`,
          never \`required: (v) => v.kind === "day"\` */}
      <Form.DateInput name="fromDate" label="From Date" validate={{ required: true, min: "today" }} />
      <Form.DateInput name="toDate" label="To Date" validate={{ required: true, min: (v) => v.fromDate }} />
    </div>
  ) : (
    <>
      <Form.DateInput name="date" label="Date" validate={{ required: true, min: "today" }} />
      <div className="grid grid-cols-2 gap-4">
        {/* format="HH:mm" ⇒ the value IS a clock time, and the date rules compare it */}
        <Form.DateInput name="startTime" format="HH:mm" label="Start Time" validate={{ required: true }} />
        <Form.DateInput
          name="endTime"
          format="HH:mm"
          label="End Time"
          validate={{
            required: true,
            after: (v) => v.startTime,
            check: (value, v) => (minutes(value)! - minutes(v.startTime)! > 8 * 60 ? "One request can't exceed 8 hours" : false),
          }}
        />
      </div>
    </>
  )}

  {/* a field that STAYS mounted is where a conditional \`required\` earns its keep */}
  <Form.Textarea
    name="reason"
    label="Reason"
    hint="Required for 3 days or more"
    rows={2}
    validate={{ required: (v) => daysBetween(v.fromDate, v.toDate) >= 3 }}
  />

  <Form.Submit fullWidth>Submit request</Form.Submit>
</Form>`;

function BranchScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [form, Form] = useForm<LeaveRequestValues>({
    mode,
    defaultValues: { kind: "day", fromDate: null, toDate: null, date: null, startTime: null, endTime: null, reason: "" },
    onSubmit: async (values) => {
      await sleep(300);
      setSent(values);
      toast.success("Leave request submitted");
    },
  });
  const kind = useWatch({ control: form.control, name: "kind" });

  // Clearing the branch you left is the app's job — the library keeps whatever
  // the user typed until told otherwise (see the payload below).
  React.useEffect(() => {
    const values = form.getValues();
    const cleared: LeaveRequestValues =
      kind === "day" ? { ...values, date: null, startTime: null, endTime: null } : { ...values, fromDate: null, toDate: null };
    form.reset(cleared, { keepDirty: true, keepErrors: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  // Fills the branch that is CURRENTLY showing (the other one's fields aren't mounted, so
  // filling them would only put values back in the payload the branch effect just cleared).
  // The full-day sample spans 3 days on purpose — that is what makes Reason required.
  const fill = () =>
    form.reset(
      kind === "day"
        ? { kind, fromDate: isoDay(7), toDate: isoDay(9), date: null, startTime: null, endTime: null, reason: "Family trip — back on Monday" }
        : { kind, fromDate: null, toDate: null, date: isoDay(3), startTime: "09:00", endTime: "12:00", reason: "" }
    );

  return (
    <Panel title="Request leave" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <Form>
        <Form.RadioGroup name="kind" label="Leave type" orientation="horizontal" options={LEAVE_KINDS} validate={{ required: true }} />
        {kind === "day" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Form.DateInput name="fromDate" label="From Date" validate={{ required: true, min: "today" }} />
            <Form.DateInput name="toDate" label="To Date" validate={{ required: true, min: (v) => v.fromDate }} />
          </div>
        ) : (
          <>
            <Form.DateInput name="date" label="Date" validate={{ required: true, min: "today" }} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Form.DateInput name="startTime" format="HH:mm" label="Start Time" validate={{ required: true }} />
              <Form.DateInput
                name="endTime"
                format="HH:mm"
                label="End Time"
                validate={{
                  required: true,
                  after: (v) => v.startTime,
                  check: (value, v) => {
                    const span = (minutes(value) ?? 0) - (minutes(v.startTime) ?? 0);
                    return span > 8 * 60 ? "One request can't exceed 8 hours" : false;
                  },
                }}
              />
            </div>
          </>
        )}
        <Form.Textarea
          name="reason"
          label="Reason"
          hint="Required for 3 days or more"
          rows={2}
          validate={{ required: (v) => daysBetween(v.fromDate, v.toDate) >= 3 }}
        />
        <Form.Submit fullWidth>Submit request</Form.Submit>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ══════════════════════════════════════════ 2 · a rule across ARRAY rows ══ */

interface SlotRow {
  startTime: string | null;
  endTime: string | null;
}

interface SlotsValues {
  date: string | null;
  slots: SlotRow[];
}

const CROSS_ROW_CODE = (mode: ValidationMode) => `interface SlotsValues {
  date: string | null;
  slots: { startTime: string | null; endTime: string | null }[];
}

const [, Form] = useForm<SlotsValues>({
${modeLine(mode)}  defaultValues: { date: null, slots: [{ startTime: "09:00", endTime: "10:30" }] },
  onSubmit: (values) => book(values),
});

<Form>
  <Form.DateInput name="date" label="Day" validate={{ required: true, min: "today" }} />

  <Form.Array name="slots" label="Time slots" min={1} max={4} empty={{ startTime: null, endTime: null }} addLabel="Add slot">
    {(row) => (
      <div className="flex items-start gap-3">
        <row.DateInput name="startTime" format="HH:mm" label={row.first ? "From" : undefined} validate={{ required: true }} />

        <row.DateInput
          name="endTime"
          format="HH:mm"
          label={row.first ? "To" : undefined}
          validate={{
            required: true,
            // \`row.index\` is in scope, so a rule can read THIS row…
            after: (v) => v.slots[row.index]?.startTime ?? null,
            // …and every OTHER row: the overlap rule that usually needs a schema
            check: (value, v) => {
              const clash = v.slots.some(
                (other, i) => i !== row.index && overlaps(v.slots[row.index]?.startTime, value, other.startTime, other.endTime)
              );
              return clash && "Overlaps another slot";
            },
          }}
        />

        <row.Remove leading={<TrashIcon />} aria-label="Remove slot" className={row.first ? "mt-7" : undefined} />
      </div>
    )}
  </Form.Array>

  <Form.Submit>Book slots</Form.Submit>
</Form>`;

function CrossRowScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [form, Form] = useForm<SlotsValues>({
    mode,
    defaultValues: {
      date: null,
      slots: [
        { startTime: "09:00", endTime: "10:30" },
        { startTime: "10:00", endTime: "11:00" },
      ],
    },
    onSubmit: async (values) => {
      await sleep(250);
      setSent(values);
      toast.success(`Booked ${values.slots.length} slot(s)`);
    },
  });

  // A reset replaces the array rows too, so the filler is also the "clear the clash" button:
  // three slots that pass the overlap rule.
  const fill = () =>
    form.reset({
      date: isoDay(1),
      slots: [
        { startTime: "09:00", endTime: "10:30" },
        { startTime: "11:00", endTime: "12:00" },
        { startTime: "13:30", endTime: "14:00" },
      ],
    });

  return (
    <Panel title="Book meeting-room slots" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <Form>
        <Form.DateInput name="date" label="Day" validate={{ required: true, min: "today" }} />
        <Form.Array
          name="slots"
          label="Time slots"
          hint="Two slots may not overlap"
          min={1}
          max={4}
          empty={{ startTime: null, endTime: null }}
          addLabel="Add slot"
        >
          {(row) => (
            <div className="flex items-start gap-3">
              <row.DateInput name="startTime" format="HH:mm" label={row.first ? "From" : undefined} validate={{ required: true }} />
              <row.DateInput
                name="endTime"
                format="HH:mm"
                label={row.first ? "To" : undefined}
                validate={{
                  required: true,
                  after: (v) => v.slots[row.index]?.startTime ?? null,
                  check: (value, v) => {
                    const clash = v.slots.some(
                      (other, index) => index !== row.index && overlaps(v.slots[row.index]?.startTime ?? null, value, other.startTime, other.endTime)
                    );
                    return clash && "Overlaps another slot";
                  },
                }}
              />
              <row.Remove leading={<TrashIcon />} aria-label="Remove slot" className={row.first ? "mt-7" : undefined} />
            </div>
          )}
        </Form.Array>
        <Form.Submit>Book slots</Form.Submit>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ══════════════════════════════════════════════ 3 · cascading + async ══ */

type Country = "th" | "jp";

interface AddressValues {
  country: Country | null;
  province: string | null;
  district: string | null;
}

const COUNTRIES: FieldOptions<Country> = [
  { value: "th", label: "Thailand" },
  { value: "jp", label: "Japan" },
];

const PROVINCES: Record<Country, { value: string; label: string }[]> = {
  th: [
    { value: "bkk", label: "Bangkok" },
    { value: "cnx", label: "Chiang Mai" },
  ],
  jp: [
    { value: "tky", label: "Tokyo" },
    { value: "osa", label: "Osaka" },
  ],
};

const DISTRICTS: Record<string, string[]> = {
  bkk: ["Watthana", "Sathon", "Chatuchak"],
  cnx: ["Mueang", "Hang Dong"],
  tky: ["Shibuya", "Shinjuku"],
  osa: ["Kita", "Chuo"],
};

const CASCADE_CODE = (mode: ValidationMode) => `interface AddressValues {
  country: "th" | "jp" | null;
  province: string | null;
  district: string | null;
}

const [form, Form] = useForm<AddressValues>({
${modeLine(mode)}  defaultValues: { country: null, province: null, district: null },
  onSubmit: (values) => save(values),
});

const [country, province] = useWatch({ control: form.control, name: ["country", "province"] });

// a parent change invalidates its children — clear them, or the payload keeps a
// province that does not belong to the country
React.useEffect(() => {
  form.setValue("province", null);
  form.setValue("district", null);
}, [country]);

// the grandchild list is fetched; \`loading\` is the Combobox's own row
const [districts, setDistricts] = React.useState<string[]>([]);
const [loading, setLoading] = React.useState(false);
React.useEffect(() => {
  if (!province) return setDistricts([]);
  setLoading(true);
  fetchDistricts(province).then((d) => { setDistricts(d); setLoading(false); });
}, [province]);

<Form>
  <Form.Select name="country" label="Country" placeholder="Pick a country" options={COUNTRIES} validate={{ required: true }} />

  {/* options derive from the parent — an empty list is a real state, not a bug */}
  <Form.Select
    name="province"
    label="Province"
    placeholder={country ? "Pick a province" : "Pick a country first"}
    disabled={!country}
    options={country ? PROVINCES[country] : []}
    validate={{ required: true }}
  />

  <Form.Combobox
    name="district"
    label="District"
    placeholder="Search…"
    disabled={!province}
    loading={loading}
    emptyMessage="No districts here"
    options={districts.map((d) => ({ value: d, label: d }))}
    validate={{ required: true }}
  />

  <Form.Submit fullWidth>Save address</Form.Submit>
</Form>`;

function CascadeScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [form, Form] = useForm<AddressValues>({
    mode,
    defaultValues: { country: null, province: null, district: null },
    onSubmit: async (values) => {
      await sleep(250);
      setSent(values);
      toast.success("Address saved");
    },
  });
  const country = useWatch({ control: form.control, name: "country" });
  const province = useWatch({ control: form.control, name: "province" });

  const [districts, setDistricts] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    form.setValue("province", null);
    form.setValue("district", null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  React.useEffect(() => {
    if (!province) {
      setDistricts([]);
      return;
    }
    let live = true;
    setLoading(true);
    void sleep(600).then(() => {
      if (!live) return;
      setDistricts(DISTRICTS[province] ?? []);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [province]);

  // A cascade can't be filled in one `reset`: setting the country CLEARS its children on the
  // next commit (that is the whole point of the effect above), and the district options don't
  // exist until the fetch lands. So the filler drives the same three steps a user would, in
  // order — parent, then child, then the grandchild once its list has arrived.
  const fill = async () => {
    form.setValue("country", "th");
    await sleep(60); // let the clearing effect run, or it wipes what we set next
    form.setValue("province", "bkk");
    await sleep(800); // the district fetch below is a fake 600ms — a value with no option shows blank
    form.setValue("district", "Watthana");
  };

  return (
    <Panel title="Delivery address" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <Form>
        <Form.Select name="country" label="Country" placeholder="Pick a country" options={COUNTRIES} validate={{ required: true }} />
        <Form.Select
          name="province"
          label="Province"
          placeholder={country ? "Pick a province" : "Pick a country first"}
          disabled={!country}
          options={country ? PROVINCES[country] : []}
          validate={{ required: true }}
        />
        <Form.Combobox
          name="district"
          label="District"
          placeholder={province ? "Search…" : "Pick a province first"}
          disabled={!province}
          loading={loading}
          emptyMessage="No districts here"
          options={districts.map((d) => ({ value: d, label: d }))}
          validate={{ required: true }}
        />
        <Form.Submit fullWidth>Save address</Form.Submit>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ═══════════════════════════════════════════════════ 4 · wizard steps ══ */

interface SignupValues {
  email: string;
  password: string;
  company: string;
  seats: number | null;
  plan: "starter" | "pro" | null;
  agree: boolean;
}

const PLANS: FieldOptions<SignupValues["plan"], RadioOption> = [
  { value: "starter", label: "Starter", hint: "฿0 / month" },
  { value: "pro", label: "Pro", hint: "฿590 / seat" },
];

/** Each step owns the fields it gates — the same names the controls bind to. */
const STEPS = [
  { title: "Account", fields: ["email", "password"] },
  { title: "Company", fields: ["company", "seats"] },
  { title: "Plan", fields: ["plan", "agree"] },
] as const;

const WIZARD_CODE = (mode: ValidationMode) => `const STEPS = [
  { title: "Account", fields: ["email", "password"] },
  { title: "Company", fields: ["company", "seats"] },
  { title: "Plan", fields: ["plan", "agree"] },
] as const;

const [form, Form] = useForm<SignupValues>({
${modeLine(mode)}  defaultValues: { email: "", password: "", company: "", seats: null, plan: null, agree: false },
  onSubmit: async (values, api) => {
    const res = await register(values);
    // a server error for a field on ANOTHER step still surfaces — <Form> puts an
    // error whose control is not mounted into the banner instead of blocking silently
    if (res.emailTaken) return api.setError("email", "That email already has an account");
  },
});

const [step, setStep] = React.useState(0);

// one door for step gating: validate exactly this step's fields
const next = async () => {
  if (await form.validate([...STEPS[step].fields])) setStep((s) => s + 1);
};

<Form>
  {step === 0 && (
    <>
      <Form.Input name="email" label="Work email" validate={{ required: true, email: true }} />
      <Form.Input name="password" type="password" label="Password" validate={{ required: true, minLength: 8 }} />
    </>
  )}

  {step === 1 && (
    <>
      <Form.Input name="company" label="Company" validate={{ required: true, minLength: 2 }} />
      <Form.NumberInput name="seats" label="Seats" validate={{ required: true, integer: true, min: 1, max: 500 }} />
    </>
  )}

  {step === 2 && (
    <>
      <Form.RadioGroup name="plan" label="Plan" options={PLANS} validate={{ required: true }} />
      <Form.Checkbox name="agree" label="I agree to the terms" validate={{ required: true }} />
    </>
  )}

  <div className="flex justify-between">
    <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>Back</Button>
    {step < STEPS.length - 1 ? <Button onClick={next}>Next</Button> : <Form.Submit>Create account</Form.Submit>}
  </div>
</Form>`;

function WizardScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [step, setStep] = React.useState(0);
  const [form, Form] = useForm<SignupValues>({
    mode,
    defaultValues: { email: "", password: "", company: "", seats: null, plan: null, agree: false },
    onSubmit: async (values, api) => {
      await sleep(300);
      // The one email the fake API rejects — its field lives on step 1, so the
      // message has to reach the user from step 3.
      if (values.email === "taken@x.io") return api.setError("email", "That email already has an account");
      setSent(values);
      toast.success("Account created");
    },
  });

  const next = async () => {
    const fields = [...(STEPS[step] ?? STEPS[0]).fields];
    if (await form.validate(fields)) setStep((s) => s + 1);
  };

  // Every step at once — one form instance means one `reset`, even for the fields whose step
  // is not mounted. Next still gates each step; it just has something to pass.
  const fill = () => form.reset({ email: "ada@example.com", password: "correct-horse-battery", company: "Jenosize", seats: 12, plan: "pro", agree: true });

  return (
    <Panel title="Create your workspace" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <div className="flex items-center gap-2">
        {STEPS.map((s, index) => (
          <Badge key={s.title} color={index === step ? "brand" : index < step ? "success" : "neutral"}>
            {index + 1}. {s.title}
          </Badge>
        ))}
      </div>
      <Form>
        {step === 0 ? (
          <>
            <Form.Input name="email" label="Work email" placeholder="taken@x.io rejects on submit" validate={{ required: true, email: true }} />
            <Form.Input name="password" type="password" label="Password" validate={{ required: true, minLength: 8 }} />
          </>
        ) : null}
        {step === 1 ? (
          <>
            <Form.Input name="company" label="Company" validate={{ required: true, minLength: 2 }} />
            <Form.NumberInput name="seats" label="Seats" validate={{ required: true, integer: true, min: 1, max: 500 }} />
          </>
        ) : null}
        {step === 2 ? (
          <>
            <Form.RadioGroup name="plan" label="Plan" options={PLANS} validate={{ required: true }} />
            <Form.Checkbox name="agree" label="I agree to the terms" validate={{ required: true }} />
          </>
        ) : null}
        <div className="flex items-center justify-between">
          <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? <Button onClick={next}>Next</Button> : <Form.Submit>Create account</Form.Submit>}
        </div>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ═════════════════════════════════════ 5 · line items + an aggregate rule ══ */

interface OrderLine {
  sku: string;
  qty: number | null;
  unitPrice: number | null;
}

interface OrderValues {
  budget: number | null;
  items: OrderLine[];
}

const lineTotal = (line: OrderLine) => (line.qty ?? 0) * (line.unitPrice ?? 0);
const orderTotal = (items: OrderLine[]) => items.reduce((sum, line) => sum + lineTotal(line), 0);

const ORDER_CODE = (mode: ValidationMode) => `interface OrderValues {
  budget: number | null;
  items: { sku: string; qty: number | null; unitPrice: number | null }[];
}

const total = (items: OrderValues["items"]) => items.reduce((s, l) => s + (l.qty ?? 0) * (l.unitPrice ?? 0), 0);

const [form, Form] = useForm<OrderValues>({
${modeLine(mode)}  defaultValues: { budget: 50000, items: [{ sku: "", qty: 1, unitPrice: null }] },
  onSubmit: async (values, api) => {
    // an AGGREGATE verdict has no single field to blame ⇒ the banner
    if (total(values.items) > (values.budget ?? 0)) return api.setFormError("Order exceeds the budget");

    const res = await submitOrder(values);
    // …while a per-row server error goes exactly where it belongs
    if (res.outOfStock !== undefined) return api.setError(\`items.\${res.outOfStock}.sku\`, "Out of stock");
  },
});

// a live total is just useWatch — no form-library feature required
const items = useWatch({ control: form.control, name: "items" });

<Form>
  <Form.NumberInput name="budget" label="Budget (฿)" validate={{ required: true, min: 0 }} />

  <Form.Array name="items" label="Line items" min={1} max={5} unique="sku" empty={{ sku: "", qty: 1, unitPrice: null }}>
    {(row) => (
      <div className="flex items-start gap-3">
        <row.Input name="sku" label={row.first ? "SKU" : undefined} validate={{ required: true, pattern: /^[A-Z]{2}-\\d{3}$/ }} messages={{ pattern: "Format: AB-123" }} />
        <row.NumberInput name="qty" label={row.first ? "Qty" : undefined} validate={{ required: true, integer: true, min: 1 }} />
        <row.NumberInput name="unitPrice" label={row.first ? "Unit ฿" : undefined} validate={{ required: true, min: 1 }} />
        <row.Remove leading={<TrashIcon />} aria-label="Remove line" className={row.first ? "mt-7" : undefined} />
      </div>
    )}
  </Form.Array>

  <p>Total {total(items)} — try SKU <code>XX-999</code> for the out-of-stock reply</p>

  <Form.Submit fullWidth>Place order</Form.Submit>
</Form>`;

function OrderScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [form, Form] = useForm<OrderValues>({
    mode,
    defaultValues: { budget: 50_000, items: [{ sku: "AB-123", qty: 2, unitPrice: 4200 }] },
    onSubmit: async (values, api) => {
      if (orderTotal(values.items) > (values.budget ?? 0)) return api.setFormError(`Order is ${money(orderTotal(values.items))} — over the budget`);
      await sleep(300);
      const index = values.items.findIndex((line) => line.sku === "XX-999");
      if (index !== -1) return api.setError(`items.${index}.sku`, "Out of stock");
      setSent(values);
      toast.success("Order placed");
    },
  });
  const items = useWatch({ control: form.control, name: "items" });
  const total = orderTotal(items ?? []);
  const budget = useWatch({ control: form.control, name: "budget" }) ?? 0;

  // Three valid lines that stay under the budget — raise a qty afterwards to trip the
  // aggregate rule, or rename a SKU to XX-999 for the per-row server error.
  const fill = () =>
    form.reset({
      budget: 50_000,
      items: [
        { sku: "AB-123", qty: 2, unitPrice: 4200 },
        { sku: "CD-456", qty: 1, unitPrice: 9900 },
        { sku: "EF-789", qty: 4, unitPrice: 1250 },
      ],
    });

  return (
    <Panel title="Purchase order" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <Form>
        <Form.NumberInput name="budget" label="Budget (฿)" validate={{ required: true, min: 0 }} />
        <Form.Array name="items" label="Line items" min={1} max={5} unique="sku" empty={{ sku: "", qty: 1, unitPrice: null }} addLabel="Add line">
          {(row) => (
            <div className="flex items-start gap-3">
              <row.Input
                name="sku"
                label={row.first ? "SKU" : undefined}
                placeholder="AB-123"
                validate={{ required: true, pattern: /^[A-Z]{2}-\d{3}$/ }}
                messages={{ pattern: "Format: AB-123" }}
                className="min-w-0 flex-1"
              />
              <row.NumberInput name="qty" label={row.first ? "Qty" : undefined} validate={{ required: true, integer: true, min: 1 }} className="w-20" />
              <row.NumberInput name="unitPrice" label={row.first ? "Unit ฿" : undefined} validate={{ required: true, min: 1 }} className="w-28" />
              <row.Remove leading={<TrashIcon />} aria-label="Remove line" className={row.first ? "mt-7" : undefined} />
            </div>
          )}
        </Form.Array>
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-tertiary">
            Total <span className="text-quaternary">· try SKU XX-999</span>
          </span>
          <span className={total > budget ? "font-semibold text-error-primary" : "font-semibold text-primary"}>
            {money(total)} / {money(budget)}
          </span>
        </div>
        <Form.Submit fullWidth>Place order</Form.Submit>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ═══════════════════════════ 6 · one-of-two + an "other" free-text reveal ══ */

type Channel = "email" | "phone" | "other";

interface ContactValues {
  email: string;
  phone: string;
  channel: Channel | null;
  otherChannel: string;
}

const CHANNELS: FieldOptions<Channel> = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "other", label: "Something else" },
];

const ONE_OF_CODE = (mode: ValidationMode) => `interface ContactValues {
  email: string;
  phone: string;
  channel: "email" | "phone" | "other" | null;
  otherChannel: string;
}

const [form, Form] = useForm<ContactValues>({
${modeLine(mode)}  defaultValues: { email: "", phone: "", channel: null, otherChannel: "" },
  onSubmit: (values) => save(values),
});

const channel = useWatch({ control: form.control, name: "channel" });

<Form>
  {/* "at least one of these two" is a REQUIRED that reads the other field — not a
      \`check\`, because an empty optional field skips its rules by design (that is what
      keeps \`email: true\` quiet on ""). Bonus: the asterisk appears and disappears live. */}
  <Form.Input
    name="email"
    label="Email"
    validate={{ email: true, required: (v) => !v.phone }}
    messages={{ required: "Give us an email or a phone number" }}
  />
  <Form.Input
    name="phone"
    label="Phone"
    validate={{ pattern: /^[0-9-+ ]{9,}$/, required: (v) => !v.email }}
    messages={{ required: "Give us an email or a phone number", pattern: "Digits, spaces, + and - only" }}
  />

  <Form.Select name="channel" label="Preferred channel" placeholder="Pick one" options={CHANNELS} validate={{ required: true }} />

  {/* the reveal: the field only exists for one choice, so it needs no conditional rule */}
  {channel === "other" ? <Form.Input name="otherChannel" label="Which one?" validate={{ required: true, minLength: 2 }} /> : null}

  <Form.Submit fullWidth>Save preferences</Form.Submit>
</Form>`;

function OneOfScenario({ mode, onModeChange }: ScenarioProps) {
  const [sent, setSent] = React.useState<unknown>();
  const [form, Form] = useForm<ContactValues>({
    mode,
    defaultValues: { email: "", phone: "", channel: null, otherChannel: "" },
    onSubmit: async (values) => {
      await sleep(200);
      setSent(values);
      toast.success("Preferences saved");
    },
  });
  const channel = useWatch({ control: form.control, name: "channel" });

  // Picks "Something else" so the reveal fires and its required field arrives pre-filled;
  // clear either email or phone afterwards to watch the other one's asterisk come back.
  const fill = () => form.reset({ email: "ada@example.com", phone: "+66 81 234 5678", channel: "other", otherChannel: "LINE" });

  return (
    <Panel title="How should we reach you?" onFill={fill} mode={mode} onModeChange={onModeChange}>
      <Form>
        <Form.Input
          name="email"
          label="Email"
          validate={{ email: true, required: (v) => !v.phone }}
          messages={{ required: "Give us an email or a phone number" }}
        />
        <Form.Input
          name="phone"
          label="Phone"
          validate={{ pattern: /^[0-9-+ ]{9,}$/, required: (v) => !v.email }}
          messages={{ required: "Give us an email or a phone number", pattern: "Digits, spaces, + and - only" }}
        />
        <Form.Select name="channel" label="Preferred channel" placeholder="Pick one" options={CHANNELS} validate={{ required: true }} />
        {channel === "other" ? <Form.Input name="otherChannel" label="Which one?" validate={{ required: true, minLength: 2 }} /> : null}
        <Form.Submit fullWidth>Save preferences</Form.Submit>
      </Form>
      <Payload value={sent} />
    </Panel>
  );
}

/* ══════════════════════════ 7 · a record that arrives AFTER the form mounts ══ */

/** Every EDIT screen has this race: the component mounts, the GET is still in flight, and the
 *  values the form was supposed to start with do not exist yet. `defaultValues` alone cannot
 *  answer it — RHF snapshots it on the FIRST render, so the record that lands 1.2s later is
 *  ignored. The two spellings that DO work trade against each other, which is what this block
 *  is for: `values` fills in front of the user (the blink), gating the mount removes the blink
 *  by not mounting until there is something to mount. */

type Role = "admin" | "editor" | "viewer";

interface ProfileValues {
  name: string;
  email: string;
  role: Role | null;
  newsletter: boolean;
}

const ROLES: FieldOptions<Role> = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

/** The shape, with every key present — a form's type and its empty state are the same object (§5). */
const EMPTY_PROFILE: ProfileValues = { name: "", email: "", role: null, newsletter: false };

/** What the fake `GET /me` resolves with, well after the form is already on screen. */
const SERVER_PROFILE: ProfileValues = { name: "Ada Lovelace", email: "ada@analytical.dev", role: "editor", newsletter: true };

/** Long enough that the empty→filled flip is unmistakable, not a suspicion. */
const FETCH_MS = 1200;

/** How the fetched record is supposed to reach the form. */
type LoadStrategy = "defaults" | "values" | "gate";

const LOAD_STRATEGIES: ReadonlyArray<{ value: LoadStrategy; label: string }> = [
  { value: "defaults", label: "defaultValues only" },
  { value: "values", label: "values" },
  { value: "gate", label: "gate the mount" },
];

/** A fake `GET /me`, re-run whenever `runKey` changes so the mount race can be replayed.
 *
 *  The result is stored WITH the key it belongs to, and read back only if that key is still
 *  current — so a replay is null on the very render that starts it. Clearing in the effect
 *  instead leaves one commit holding the PREVIOUS run's record, which the remount below
 *  captures as its `defaultValues`: the broken strategy would then look like it worked. */
function useProfileFetch(runKey: string): ProfileValues | null {
  const [loaded, setLoaded] = React.useState<{ key: string; data: ProfileValues } | null>(null);
  React.useEffect(() => {
    let live = true;
    void sleep(FETCH_MS).then(() => {
      if (live) setLoaded({ key: runKey, data: SERVER_PROFILE });
    });
    return () => {
      live = false;
    };
  }, [runKey]);
  return loaded?.key === runKey ? loaded.data : null;
}

/** The same four fields for all three strategies — only the `useForm()` call above them differs.
 *  The live readout is the answer to "did it actually work": it is the form's own state, not the
 *  fetched object, so a strategy that never syncs shows an empty payload next to filled-in props. */
function ProfileFields({
  form,
  Form,
}: {
  form: JzForm<ProfileValues>;
  // The bound `<Form>` is a component, so it keeps its PascalCase name across the prop too.
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Form: BoundForm<ProfileValues>;
}) {
  const values = useWatch({ control: form.control });
  return (
    <>
      <Form>
        <Form.Input name="name" label="Name" validate={{ required: true }} />
        <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />
        <Form.Select name="role" label="Role" placeholder="Pick a role" options={ROLES} validate={{ required: true }} />
        <Form.Switch name="newsletter" label="Product updates" />
        <Form.Submit fullWidth>Save profile</Form.Submit>
      </Form>
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-xs font-medium text-tertiary">What the FORM holds right now</span>
        <Card variant="outlined" padding="none">
          <pre className="overflow-x-auto rounded-[inherit] p-3 text-xs leading-relaxed text-primary">{JSON.stringify(values, null, 2)}</pre>
        </Card>
      </div>
    </>
  );
}

/** ❌ The one that does not work. `defaultValues` is read on the first render and never again,
 *  so the prop changing when the fetch lands moves nothing: the fields stay empty forever. */
function DefaultsOnlyProfile({ data }: { data: ProfileValues | null }) {
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: data ?? EMPTY_PROFILE,
    onSubmit: (values) => {
      toast.success(`Saved ${values.name || "(nothing)"}`);
    },
  });
  return <ProfileFields form={form} Form={Form} />;
}

/** ✅ `values` is the async door — RHF re-syncs whenever that object changes. The cost is the
 *  blink (the fields fill while the user is looking at them) and, by default, the re-sync also
 *  discards whatever they typed during the wait: `keepDirtyValues` is what keeps it. */
function ValuesProfile({ data, keepDirty }: { data: ProfileValues | null; keepDirty: boolean }) {
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: EMPTY_PROFILE,
    values: data ?? undefined,
    resetOptions: keepDirty ? { keepDirtyValues: true } : undefined,
    onSubmit: (values) => {
      toast.success(`Saved ${values.name || "(nothing)"}`);
    },
  });
  return <ProfileFields form={form} Form={Form} />;
}

/** ✅ No re-sync at all: this only mounts once the record exists, so `defaultValues` IS the
 *  record. Nothing changes under the user — the wait was a skeleton instead. */
function GatedProfile({ record }: { record: ProfileValues }) {
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: record,
    onSubmit: (values) => {
      toast.success(`Saved ${values.name || "(nothing)"}`);
    },
  });
  return <ProfileFields form={form} Form={Form} />;
}

/** The gated branch's wait. It occupies the same room the form will, so the card does not jump. */
function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="flex animate-pulse flex-col gap-4">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex flex-col gap-1.5">
          <div className="h-3 w-20 rounded bg-tertiary" />
          <div className="h-10 w-full rounded-lg bg-tertiary" />
        </div>
      ))}
    </div>
  );
}

const ASYNC_LOAD_CODE = (strategy: LoadStrategy, keepDirty: boolean) => {
  // The empty shape is only part of the story where a form has to exist BEFORE the record does.
  // The gated branch never mounts one, so shipping the const there would be dead code in a
  // snippet a reader is meant to paste.
  const shape = `interface ProfileValues {
  name: string;
  email: string;
  role: "admin" | "editor" | "viewer" | null;
  newsletter: boolean;
}${
    strategy === "gate"
      ? ""
      : `

// the shape (and the form's TYPE) — available immediately, unlike the record
const EMPTY_PROFILE: ProfileValues = { name: "", email: "", role: null, newsletter: false };`
  }`;

  const fields = `<Form>
  <Form.Input name="name" label="Name" validate={{ required: true }} />
  <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />
  <Form.Select
    name="role"
    label="Role"
    placeholder="Pick a role"
    options={[
      { value: "admin", label: "Admin" },
      { value: "editor", label: "Editor" },
      { value: "viewer", label: "Viewer" },
    ]}
    validate={{ required: true }}
  />
  <Form.Switch name="newsletter" label="Product updates" />
  <Form.Submit fullWidth>Save profile</Form.Submit>
</Form>`;

  if (strategy === "defaults") {
    return `${shape}

function EditProfile() {
  const { data } = useProfile(); // resolves ~1.2s after this mounts

  // ❌ DOES NOT WORK. RHF reads \`defaultValues\` ONCE, on the first render — when
  //    \`data\` is still null. The prop changes when the request lands; the form
  //    never hears about it, so every field stays empty — for good.
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: data ?? EMPTY_PROFILE,
    onSubmit: (values) => save(values),
  });

  return (
    ${fields.replaceAll("\n", "\n    ")}
  );
}`;
  }

  if (strategy === "values") {
    return `${shape}

function EditProfile() {
  const { data } = useProfile(); // resolves ~1.2s after this mounts

  // ✅ WORKS, and yes — it BLINKS: the fields are on screen empty first, then fill
  //    in front of the user. \`values\` is RHF's async door; it re-syncs whenever
  //    that object changes (which is also what makes a later refetch land).
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: EMPTY_PROFILE,
    values: data ?? undefined,${
      keepDirty
        ? `
    // …and a re-sync overwrites the form. This keeps the fields the user already
    // touched while the request was in flight, and syncs only the untouched ones.
    resetOptions: { keepDirtyValues: true },`
        : `
    // NOTE: with no \`resetOptions\`, the arriving record overwrites ANYTHING typed
    // during the wait. \`resetOptions: { keepDirtyValues: true }\` is what keeps it.`
    }
    onSubmit: (values) => save(values),
  });

  return (
    ${fields.replaceAll("\n", "\n    ")}
  );
}`;
  }

  return `${shape}

// ✅ WORKS AND DOES NOT BLINK. The form is only created once its data exists, so
//    \`defaultValues\` IS the record and there is nothing to re-sync. The price is
//    that the fields are not on screen during the wait — a skeleton is.
function EditProfile() {
  const { data } = useProfile();
  if (!data) return <ProfileSkeleton />;

  // a CHILD component, so the hook below runs once, with real values
  return <ProfileForm record={data} />;
}

// it occupies the same room the form will, so nothing jumps when the record lands
function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="flex animate-pulse flex-col gap-4">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex flex-col gap-1.5">
          <div className="h-3 w-20 rounded bg-tertiary" />
          <div className="h-10 w-full rounded-lg bg-tertiary" />
        </div>
      ))}
    </div>
  );
}

function ProfileForm({ record }: { record: ProfileValues }) {
  const [form, Form] = useForm<ProfileValues>({
    defaultValues: record,
    onSubmit: (values) => save(values),
  });

  return (
    ${fields.replaceAll("\n", "\n    ")}
  );
}`;
};

/** The stage only. The strategy switch lives ABOVE the block (it selects which source is shown, so
 *  it has to outlive the Preview tab); *Replay* stays here, because replaying a load you cannot see
 *  is not a thing anyone wants. */
function AsyncLoadScenario({ strategy, keepDirty }: { strategy: LoadStrategy; keepDirty: boolean }) {
  const [runId, setRunId] = React.useState(0);
  // Switching strategy replays the load too — otherwise the next strategy would start with the
  // record already in hand, which is the one state none of this is about.
  const data = useProfileFetch(`${strategy}:${keepDirty}:${runId}`);
  const loading = data === null;

  return (
    <Card padding="lg" className="flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-primary">Edit profile</h4>
          <Button variant="tertiary" size="sm" leading={<RefreshCcwIcon />} onClick={() => setRunId((n) => n + 1)}>
            Replay the load
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Badge color={loading ? "warning" : "success"} size="sm" leading={<Indicator seamless />}>
            {loading ? `GET /me — ${FETCH_MS}ms` : "200 OK"}
          </Badge>
          {/* What the wait LOOKS like is the whole difference between the branches: two of them
              already have the form on screen (which is why they can blink), the gated one does
              not. Saying "already on screen" under a skeleton would describe the wrong branch. */}
          <span className="text-xs text-tertiary">
            {loading ? (strategy === "gate" ? "no form yet — a skeleton holds the room" : "the form is already on screen") : "record delivered"}
          </span>
        </div>
      </div>

      {strategy === "defaults" ? <DefaultsOnlyProfile key={`defaults-${runId}`} data={data} /> : null}
      {strategy === "values" ? <ValuesProfile key={`values-${keepDirty}-${runId}`} data={data} keepDirty={keepDirty} /> : null}
      {strategy === "gate" ? data ? <GatedProfile key={`gate-${runId}`} record={data} /> : <ProfileSkeleton /> : null}
    </Card>
  );
}

/* ═════════════════════════════════════════════════════════════ the section ══ */

/** One scenario = one `ExampleBlock` + the timing switch that drives it. The `mode` lives
 *  HERE, above both, so the shown snippet is generated from the very config the preview is
 *  running — flip the switch and the `useForm({ mode })` line appears in the code too. */
function Scenario({
  title,
  description,
  code,
  children,
}: {
  title: string;
  description: string;
  code: (mode: ValidationMode) => string;
  children: (props: ScenarioProps) => React.ReactNode;
}) {
  const [mode, setMode] = React.useState<ValidationMode>("onSubmit");
  return (
    <ExampleBlock title={title} description={description} code={code(mode)} align="center">
      {children({ mode, onModeChange: setMode })}
    </ExampleBlock>
  );
}

/** Scenario 7 owns two switches instead of the timing one, and for the same reason: the shown
 *  snippet is generated from the very config the preview runs — there is ONE strategy on screen at
 *  a time, and the Code tab shows that strategy's source. Both switches go in `controls` rather
 *  than in the stage: they choose which of the three answers you are reading, so they have to stay
 *  reachable while you are reading it. */
function AsyncLoadBlock() {
  const [strategy, setStrategy] = React.useState<LoadStrategy>("defaults");
  const [keepDirty, setKeepDirty] = React.useState(false);
  return (
    <ExampleBlock
      title="A record that arrives AFTER the form mounts"
      description="Every edit screen races its own GET. `defaultValues` alone does NOT work: RHF snapshots it on the first render, so the record landing 1.2s later is ignored and the fields stay empty — the live payload proves it. `values` does work, and yes, it blinks: empty fields fill in front of the user, and by default the arriving record also wipes whatever they typed while waiting (`resetOptions: { keepDirtyValues: true }` is what keeps it). Gating the mount removes the blink instead of managing it — the form is created once, with real values, and the wait is a skeleton. Same three answers apply to a refetch: only `values` (or a hand-rolled `form.reset(data)`, which is the same move spelled longer) keeps a live form in sync."
      code={ASYNC_LOAD_CODE(strategy, keepDirty)}
      align="center"
      controls={
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-tertiary">The record reaches the form via</span>
            <SegmentedControl value={strategy} options={LOAD_STRATEGIES} onChange={setStrategy} aria-label="How the fetched record reaches the form" />
          </div>
          {strategy === "values" ? (
            <Checkbox
              checked={keepDirty}
              onCheckedChange={setKeepDirty}
              label="resetOptions: { keepDirtyValues: true }"
              hint="Type in Name during the wait, then watch what the arriving record does to it."
            />
          ) : null}
        </>
      }
    >
      <AsyncLoadScenario strategy={strategy} keepDirty={keepDirty} />
    </ExampleBlock>
  );
}

export function FormScenarios() {
  return (
    <>
      <Scenario
        title="Branching — the fields themselves change"
        description="Full day asks for a date RANGE; Hourly asks for one date plus two time-only fields. Two rules make this easy: an unmounted field has no rules at all (so a branch field is plainly `required: true`), and a conditional `required` is for the field that STAYS (Reason, required from 3 days). Clearing the branch you left is the app's call — submit each branch and read the payload."
        code={BRANCH_CODE}
      >
        {(props) => <BranchScenario {...props} />}
      </Scenario>

      <Scenario
        title="A rule that reads the OTHER rows"
        description="Slots on one day that may not overlap. `row.index` is in scope inside the render function, so a row's `check` can reach its own siblings (`v.slots[row.index]`) and every other row — the shape that usually forces a schema-level superRefine. The two seeded rows already clash; press Book."
        code={CROSS_ROW_CODE}
      >
        {(props) => <CrossRowScenario {...props} />}
      </Scenario>

      <Scenario
        title="Cascading selects, with an async grandchild"
        description="Country → Province → District. The options of a child are derived from its parent's value, changing a parent clears what it invalidated, and the last list is fetched (the Combobox's own `loading` row covers the wait). No form-library feature is involved: it is `useWatch` + `setValue`."
        code={CASCADE_CODE}
      >
        {(props) => <CascadeScenario {...props} />}
      </Scenario>

      <Scenario
        title="A wizard — one instance, three steps"
        description="`form.validate([...fields])` gates each Next, so a step can't be left invalid, and the whole thing is still ONE form with ONE submit. Finish the wizard with taken@x.io: the server error belongs to a field on step 1 while you are on step 3, and the banner shows it instead of blocking in silence."
        code={WIZARD_CODE}
      >
        {(props) => <WizardScenario {...props} />}
      </Scenario>

      <Scenario
        title="Line items, a live total and an aggregate limit"
        description="Per-row rules (SKU pattern, qty, price) plus two verdicts that are NOT per-row: the total against the budget — which has no field to blame, so it is `setFormError` — and a server rejection that does have one, mapped back onto `items.N.sku`. Raise the qty past the budget, or use SKU XX-999."
        code={ORDER_CODE}
      >
        {(props) => <OrderScenario {...props} />}
      </Scenario>

      <Scenario
        title="One-of-two, and an “other” that reveals a field"
        description="“Email or phone, at least one” is a `required` that reads the other field — fill either one and BOTH asterisks disappear. It is not a `check`: an empty optional field skips its rules by design (that is what keeps `email: true` quiet on an untouched field), so “must be filled in this situation” is always requiredness. Picking “Something else” then mounts a required field that did not exist a moment ago. (Typing re-validates the field that CHANGED — RHF’s own behaviour with a resolver — so the other one’s message clears on the next full pass.)"
        code={ONE_OF_CODE}
      >
        {(props) => <OneOfScenario {...props} />}
      </Scenario>

      <AsyncLoadBlock />

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold text-primary">The whole vocabulary these six used</h3>
        <p className="text-sm text-tertiary">
          Six forms, no schema, no `superRefine`, no per-scenario escape hatch — every rule above is one of these five moves, and WHEN they run is a sixth thing
          entirely: one option on the form, never a setting on a rule.
        </p>
        <CodeBlock
          code={`// 1 · a rule about ONE field
validate={{ required: true, minLength: 8, pattern: /^[A-Z]{2}-\\d{3}$/ }}

// 2 · a rule that READS another field — every callback gets the whole (typed) values
validate={{ required: (v) => v.days >= 3, min: (v) => v.fromDate, equals: (v) => v.password }}

// 3 · anything else about one field, sync or async — return a string to fail
validate={{ check: (value, v) => somethingAbout(value, v) && "why it failed" }}

// 4 · inside an array row, \`row.index\` puts the siblings in reach
validate={{ check: (value, v) => v.slots.some((o, i) => i !== row.index && clash(o, value)) && "Overlaps" }}

// 4b · "at least one of" is requiredness that reads the other field — an EMPTY
//      optional field skips every other rule, \`check\` included, by design
validate={{ required: (v) => !v.phone }}  messages={{ required: "Give us an email or a phone number" }}

// 5 · a verdict about the WHOLE form (or from the server) — an outcome, not a rule
onSubmit: (values, form) => {
  if (total(values.items) > values.budget) return form.setFormError("Over budget");
  if (res.taken) return form.setError("items.2.sku", "Out of stock");
}

// 6 · WHEN all of the above run — RHF's \`mode\`, straight through, one per FORM (the
//     switch above each panel). It is deliberately not a per-rule option: a field that
//     validates on a different beat than its siblings is a bug report waiting to happen.
//     It reaches EVERY control, not just text inputs: the form layer marks a field
//     blurred when focus leaves the whole control — hopping between a DateInput's
//     segments, or opening a Select's own listbox, is not leaving it.
useForm<Values>({ mode: "onSubmit", defaultValues, onSubmit })  // "onBlur" | "onChange" | the default "onSubmit"

//     …and after the first FAILED submit, \`reValidateMode\` takes over — its default is
//     \`onChange\`, so every mode ends up live once the user has been told what is wrong.
useForm<Values>({ mode: "onBlur", reValidateMode: "onBlur", defaultValues, onSubmit })`}
        />
      </section>
    </>
  );
}
