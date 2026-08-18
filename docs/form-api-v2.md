# Form API v2 — spec

> **สถานะ: IMPLEMENTED + AUDITED** (2026-07-31) — เอกสารนี้เขียนเป็น spec ก่อน แล้วโค้ดตามมาให้ตรง
> โค้ดอยู่ที่ `src/form/` — `useForm.ts` (hook + resolver) · `rules.ts` (rule engine) ·
> `messages.tsx` (i18n cascade) · `context.tsx` (registry + array prefix) · `Form.tsx` ·
> `fields.tsx` · `FormArray.tsx` · `FormField.tsx`
> เดโมสด: playground `/#/components/form` — รวม section **Complex scenarios** (แตกสาขา · กฎข้ามแถวใน array ·
> select ลูกโซ่ + async · wizard · aggregate/งบ · one-of-two) ที่ `playground/pages/form-scenarios.tsx` · เทสต์: `src/form/Form.test.tsx` (32 เคส — รวม
> regression ของทุกจุดที่ audit เจอ) ＋ `src/form/types.test-d.tsx` (type-level)
>
> **2026-07-31 — เหลือ escape ชั้นเดียว (breaking):** `rules[]` และ `schema` ถูก **ลบทิ้ง**
> กฎมีบ้านเดียวคือ `validate={{…}}` ข้าง control — `check` รับ `(value, values)` อยู่แล้ว
> กฎข้ามฟิลด์จึงเป็นแค่กฎที่อ่าน field เพื่อนบ้าน และ schema library ยังใช้ได้ในฐานะ
> **predicate ที่เรียกใน `check`** ไม่ใช่ช่องตั้งค่าที่สอง · ข้อความที่ไม่เป็นของ field ไหนเลย
> ไม่ใช่ "กฎ" แต่เป็น **ผลของการ submit** → `form.setFormError()` ใน `onSubmit` (ประตูเดียวกับ
> server error) · ผลพลอยได้: `__form` / `mergeErrors()` / dependency ของ `zod` +
> `@hookform/resolvers` หายไปทั้งหมด — ดู [§4.7](#47-escape-ชั้นเดียว--check)
>
> **2026-07-31 — hard typing (breaking):** `useForm()` คืน **tuple** `[form, Form]` (เรียงแบบ
> `useState`) ตัว `Form` ที่คืนมา **ผูก type ของฟอร์มไว้แล้ว** และเป็นทางเดียวที่จะเข้าถึง bound
> control ⇒ `name` / ค่าใน `options` / ชื่อ array / `unique` / `empty` ถูกเช็คทั้งหมด **โดยไม่ต้อง
> เขียน generic ที่ call site** (ของเดิม `<Form.Input>` ที่ import มาตรง ๆ fallback เป็น
> `FieldValues` = `name: string` ⇒ demo ทั้งหน้าไม่มีการเช็คเลย) `Form` ที่ export แยกและ
> `FormInput`/`FormSelect`/… ถูกถอดออกจาก public API — ดู [§4.8](#48-type-safety--อะไรที่คอมไพล์ไม่ผ่าน)
>
> **audit รอบแรกเจอ 7 จุด แก้แล้วทั้งหมด:** merge error ของ `schema` ระดับใบ (ตกไปพร้อม
> option `schema`) ·
> cache ของ async `check` ที่ค้างเมื่อ field อื่นเปลี่ยน (§6) · trim ที่ทำให้ state กับ payload
> ไม่ตรงกัน (§5) · error ที่ไม่มี field แสดง = บล็อกฟอร์มเงียบ ๆ (§4.2) · `<Form>` สองอันต่อ
> instance เดียว = id ซ้ำ (§4.2) · `min` ของ `Form.Array` ไม่ทำงานตอนไม่มีแถว (§4.3) ·
> `Form.Array` ไม่มี group semantics + focus หายตอนลบแถว (§4.6)
> ที่มา: การรีวิว `src/form/` + หลักฐานจากแอป `hw/web` (`z.object(` 79 ไฟล์ · `superRefine`/`errorMap`
> 26 ไฟล์ · `useForm` 176 ไฟล์ · `FormProvider` 53 ไฟล์)

---

## สารบัญ

1. [หลักคิด 4 ข้อ](#1-หลักคิด-4-ข้อ)
2. [รูปร่างสุดท้าย](#2-รูปร่างสุดท้าย)
3. [**ตัวอย่างเต็ม — kitchen-sink form**](#3-ตัวอย่างเต็ม--kitchen-sink-form) ← หัวใจของเอกสารนี้
4. [API reference](#4-api-reference)
5. [กฎ null / undefined / ค่าว่าง](#5-กฎ-null--undefined--ค่าว่าง)
6. [เบื้องหลัง — registry + resolver เดียว](#6-เบื้องหลัง--registry--resolver-เดียว)
7. [สิ่งที่จงใจไม่ทำ](#7-สิ่งที่จงใจไม่ทำ)
8. [Migration + ของที่จะพัง](#8-migration--ของที่จะพัง)
9. [ที่ยังไม่ตัดสิน](#9-ที่ยังไม่ตัดสิน)

---

## 1. หลักคิด 4 ข้อ

1. **ทางเดียวเสมอ (house rule)** — เหมือน flat-only ใน [`api-policy.md`](./api-policy.md)
   ฟอร์มมีรูปเดียว: `const [form, Form] = useForm<Values>({…})` — hook เป็นเจ้าของ state,
   `<Form>` ที่มันคืนมาเป็นตัวเรนเดอร์ **ไม่มีโหมด "`<Form>` สร้าง instance ให้"** และ
   **ไม่มี `Form.Input` แบบลอย ๆ ให้ import** (ถ้ามี = มีรูปแบบที่เขียนได้โดยไม่ถูกเช็ค type)
2. **Zod เป็น implementation detail ไม่ใช่ public API** — control รู้ payload ของตัวเองอยู่แล้ว
   (`NumberInput`→`number`, `DateInput`→ISO, `FileInput`→`File[]`) การให้คนประกาศ type ซ้ำใน
   `z.object` คือข้อมูลซ้ำ 100% และเป็นต้นเหตุของรูรั่ว `name ↔ type`
3. **"จำกัดการป้อน" กับ "จำกัดการผ่าน" คนละเรื่อง** — `max={99}` บน `NumberInput` clamp ปุ่ม stepper
   (`NumberInput.tsx:55-60`), `maxLength` บน `Input` ห้ามพิมพ์เกิน ส่วนกฎ validation อยู่ใน
   **`validate={{…}}` ก้อนเดียว** ไม่ปนกัน
4. **ค่าว่างมีหน้าตาเดียวต่อ payload** — ดู [§5](#5-กฎ-null--undefined--ค่าว่าง)

---

## 2. รูปร่างสุดท้าย

```
const [form, Form] = useForm<Values>({…})   ← คืน 2 ช่อง เรียงแบบ useState

form  ← state + API (RHF ยกก้อน ยกเว้น register + ของเรา)  Form  ← ตัวเรนเดอร์ + bound control ที่ผูก type แล้ว
  ├ formState / watch / setValue / reset          ├ <Form> ......... <form noValidate id> · FormProvider
  ├ setFormError() · dirtyValues()                │                  · error banner · focus-on-error
  ├ submit() · validate(names?)                   ├ <Form.Input validate={…}/>  bound control + กฎของตัวเอง
  └ control ...... ใช้กับ useWatch นอกฟอร์ม      ├ <Form.Array name="…">      prefix ชื่อ + re-type `row.*`
                                                  ├ <Form.Submit/>             type=submit + loading
options ของ useForm                               └ <Form.Field>               escape: bind เอง
  ├ defaultValues            ← ค่าเริ่มต้น (type มาจาก generic `Values`)
  ├ onSubmit(values, form)   ← actions มากับ argument ที่ 2 ไม่ต้อง closure หา instance
  ├ onInvalid(errors, form)  ← หลัง focus-on-error
  └ registry                 ← field ลงทะเบียน validate bag เข้ามาเอง (internal)
                                ★ ไม่มี `rules[]` ไม่มี `schema` — กฎอยู่ข้าง control ที่เดียว

<FormMessages>               ← provider ระดับแอป: default message ต่อ rule (i18n)
```

**ประกาศ 3 ที่ จบ:** ชนิดของค่า มาจาก `Values` (generic ตัวเดียว — `defaultValues` ต้องตรงกับมัน) ·
กฎ มาจาก `validate` ข้าง control · ข้อความ มาจาก `FormMessages` — ไม่มี schema ให้ sync กับอะไรอีก

**ทำไมต้องเป็น tuple:** ช่องที่สองคือ **type channel** — control จะเขียนได้ก็ต่อเมื่อมีฟอร์มให้เทียบ
เท่ากับว่า `name` / ค่าใน `options` / ชื่อ array ถูกเช็คโดยไม่ต้องจำ generic ที่ call site และ
"ลืมแล้วเงียบ" เป็นไปไม่ได้ ฟอร์มที่ไม่อ่าน state เขียน `const [, Form] = useForm<Values>({…})`

---

## 3. ตัวอย่างเต็ม — kitchen-sink form

ฟอร์มเดียวที่กิน: ทุก control × ทุกชนิดกฎ × escape (`check`) × i18n × array ×
conditional-required × cross-field × async × server error × dirty guard
(สมมติเป็นหน้า "ขออนุมัติจัดงาน" ที่ยัดทุกอย่างเข้าไปโดยตั้งใจ)

### 3.1 App root — ตั้ง message ครั้งเดียวทั้งแอป

```tsx
// app/providers.tsx
import { FormMessages } from "jenosize-ui/form";
import { useTranslation } from "react-i18next";

export function Providers({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <FormMessages
      value={{
        required: ({ label }) => t("form.required", { label }),
        minLength: ({ min }) => t("form.minLength", { min }),
        maxLength: ({ max }) => t("form.maxLength", { max }),
        email: () => t("form.email"),
        url: () => t("form.url"),
        pattern: () => t("form.pattern"),
        equals: () => t("form.equals"),
        min: ({ min }) => t("form.min", { min }),
        max: ({ max }) => t("form.max", { max }),
        integer: () => t("form.integer"),
        after: () => t("form.after"),
        before: () => t("form.before"),
        minItems: ({ min }) => t("form.minItems", { min }),
        maxItems: ({ max }) => t("form.maxItems", { max }),
        unique: () => t("form.unique"),
        maxSize: ({ max }) => t("form.maxSize", { max: formatBytes(max) }),
        accept: () => t("form.accept"),
        oneOf: () => t("form.oneOf"),
      }}
    >
      {children}
    </FormMessages>
  );
}
```

### 3.2 ตัวฟอร์ม

```tsx
import { differenceInHours } from "date-fns";
import { Trash2 } from "lucide-react";

import { Badge, Button, Dialog, type RadioOption, type SelectOption } from "jenosize-ui";
import { useForm, type FieldOptions } from "jenosize-ui/form";

//  1️⃣ ชนิดของค่า ประกาศครั้งเดียว — enum เป็น UNION ไม่ใช่ string
//     (นี่คือสิ่งที่ทำให้ option value กับ setValue ถูกเช็ค)
type Visibility = "public" | "internal" | "private";
type Venue = "hall-a" | "hall-b" | "online";
type Role = "speaker" | "staff" | "guest";

interface EventValues {
  title: string;
  slug: string;
  visibility: Visibility;
  venue: Venue | null;
  startAt: string | null;
  endAt: string | null;
  seats: number | null;
  budget: number | null;
  tags: string[];
  docs: File[];
  contactEmail: string;
  password: string;
  confirmPassword: string;
  needsInvoice: boolean;
  notifyTeam: boolean;
  note: string;
  invites: { email: string; role: Role }[];
}

//  options ที่ใช้ร่วม: annotate ด้วย FieldOptions<T> แล้วพิมพ์ผิด = แดงตรงข้อมูล ไม่ใช่ตอน runtime
const VISIBILITY: FieldOptions<Visibility, RadioOption> = [
  { value: "public", label: "เปิดสาธารณะ" },
  { value: "internal", label: "เฉพาะพนักงาน", hint: "ต้องล็อกอินด้วยอีเมลบริษัท" },
  { value: "private", label: "ส่วนตัว" },
];
const VENUES: FieldOptions<Venue, SelectOption> = [
  { value: "hall-a", label: "Hall A", supporting: "จุ 300 คน" },
  { value: "hall-b", label: "Hall B", supporting: "จุ 80 คน" },
  { value: "online", label: "ออนไลน์" },
];
const ROLES: FieldOptions<Role> = [
  { value: "speaker", label: "Speaker" },
  { value: "staff", label: "Staff" },
  { value: "guest", label: "Guest" },
];

export function EventRequestForm({ requireBudgetDoc }: { requireBudgetDoc: boolean }) {
  const [form, Form] = useForm<EventValues>({
    //  defaultValues ต้องมีครบทุก key ของ EventValues — `null` ไม่ต้อง cast อีกแล้ว
    defaultValues: {
      title: "",
      slug: "",
      visibility: "internal",
      venue: null,
      startAt: null,
      endAt: null,
      seats: null,
      budget: null,
      tags: [],
      docs: [],
      contactEmail: "",
      password: "",
      confirmPassword: "",
      needsInvoice: false,
      notifyTeam: true,
      note: "",
      invites: [{ email: "", role: "guest" }],
    },

    //  2️⃣ actions มากับ argument ที่ 2 — ไม่ต้องปิด closure หา instance
    //     และคำตัดสินระดับ "ทั้งฟอร์ม" (ไม่มี field ให้เกาะ) อยู่ตรงนี้ ไม่ใช่กฎ
    onSubmit: async (values, form) => {
      if (values.venue === "hall-b" && (values.seats ?? 0) > 80) {
        return form.setFormError("Hall B รับได้ 80 ที่นั่ง — ลดจำนวนหรือเปลี่ยนสถานที่");
      }
      const res = await createEvent(values);
      if (res.slugTaken) return form.setError("slug", "slug นี้ถูกใช้แล้ว");
      if (res.overBudget) return form.setFormError("งบประมาณเกินโควตาแผนกในไตรมาสนี้");
      form.reset(values); // ให้ค่าที่เพิ่ง save เป็น baseline ใหม่ → isDirty กลับเป็น false
      toast.success("ส่งคำขอแล้ว");
    },
  });

  //  form instance อยู่ในมือเรา → เอา state ไปใช้ที่ไหนก็ได้ ไม่ต้องมี prop วิเศษ
  useBeforeUnload(form.formState.isDirty);

  return (
    <>
      <PageHeader title="ขออนุมัติจัดงาน" actions={form.formState.isDirty && <Badge color="warning">ยังไม่ได้บันทึก</Badge>} />

      <Form>
        {/* ── string ──────────────────────────────────────────────── */}
        <Form.Input
          name="title"
          label="ชื่องาน"
          placeholder="Tech Talk #12"
          maxLength={80} /* จำกัดการ "ป้อน" — พิมพ์เกินไม่ได้ */
          validate={{ required: true, minLength: 3 }} /* จำกัดการ "ผ่าน" */
          fullWidth
        />

        <Form.Input
          name="slug"
          label="URL"
          leading="events.jenosize.com/"
          validate={{
            required: true,
            maxLength: 40,
            //  async — ยิงตอน blur + ตอน submit เท่านั้น ไม่ยิงทุกคีย์
            check: async (value) => (await slugTaken(value)) && "slug นี้ถูกใช้แล้ว",
          }}
          fullWidth
        />

        {/* ── enum: ค่าที่ถูกต้อง derive จาก options ให้ฟรี ไม่ต้องประกาศซ้ำ ── */}
        <Form.RadioGroup name="visibility" label="การมองเห็น" options={VISIBILITY} validate={{ required: true }} />

        <Form.Select name="venue" label="สถานที่" options={VENUES} placeholder="เลือกสถานที่" validate={{ required: true }} fullWidth />

        {/* ── date: cross-field เป็น function ของ values · กฎที่พัน 2 field
               (งานยาวเกิน 8 ชม.) คือ `check` ที่อ่าน field เพื่อนบ้าน ── */}
        <div className="grid grid-cols-2 gap-4">
          <Form.DateInput name="startAt" label="เริ่ม" validate={{ required: true, min: "today" }} fullWidth />
          <Form.DateInput
            name="endAt"
            label="สิ้นสุด"
            validate={{
              required: true,
              after: (v) => v.startAt,
              check: (value, v) => differenceInHours(new Date(value), new Date(v.startAt!)) > 8 && "งานเดียวห้ามยาวเกิน 8 ชั่วโมง",
            }}
            fullWidth
          />
        </div>

        {/* ── number ── */}
        <div className="grid grid-cols-2 gap-4">
          <Form.NumberInput
            name="seats"
            label="จำนวนที่นั่ง"
            min={0}
            max={500} /* clamp ปุ่ม stepper */
            validate={{ required: true, integer: true, min: 1, max: (v) => (v.venue === "hall-b" ? 80 : 500) }}
            fullWidth
          />
          <Form.NumberInput
            name="budget"
            label="งบประมาณ (สตางค์)"
            hint="เก็บเป็นหน่วยย่อย — ไม่มีทศนิยมให้ปัด"
            validate={{ integer: true, nonNegative: true, required: (v) => v.visibility === "public" }}
            fullWidth
          />
        </div>

        {/* ── array ── */}
        <Form.TagInput name="tags" label="แท็ก" validate={{ required: true, minItems: 1, maxItems: 5, unique: true }} fullWidth />

        {/* ── File[] : required แบบมีเงื่อนไขจาก runtime config (เดิมคือ schema factory) ── */}
        <Form.FileInput
          name="docs"
          label="เอกสารงบประมาณ"
          multiple
          accept="application/pdf" /* กรอง picker */
          validate={{ required: requireBudgetDoc, maxFiles: 3, maxSize: 5 * 1024 * 1024, accept: "application/pdf" }}
          fullWidth
        />

        {/* ── string เทียบกันเอง ── */}
        <Form.Input name="contactEmail" label="อีเมลผู้ติดต่อ" validate={{ required: true, email: true }} fullWidth />
        <Form.Input name="password" type="password" label="รหัสผ่านหน้างาน" validate={{ required: true, minLength: 8 }} fullWidth />
        <Form.Input
          name="confirmPassword"
          type="password"
          label="ยืนยันรหัสผ่าน"
          validate={{ required: true, equals: (v) => v.password }}
          messages={{ equals: "รหัสผ่านไม่ตรงกัน" }} /* override เฉพาะจุด — key space เดียวกับ provider */
          fullWidth
        />

        {/* ── boolean: required = ต้องเป็น true ── */}
        <Form.Checkbox name="needsInvoice" label="ต้องการใบกำกับภาษี" validate={{ required: true }} />

        {/* Switch ไม่มี validate — เป็น setting toggle "ผิด" ไม่ได้ (AGENTS §6) */}
        <Form.Switch name="notifyTeam" label="แจ้งทีมทาง Slack" />

        <Form.Textarea name="note" label="หมายเหตุ" rows={3} validate={{ maxLength: 500 }} fullWidth />

        {/* ── dynamic rows: ชื่อ field ถูก prefix ให้เอง (invites.0.email …) ── */}
        <Form.Array name="invites" label="ผู้ได้รับเชิญ" min={1} max={10} unique="email" empty={{ email: "", role: "guest" }} addLabel="เพิ่มอีกคน">
          {(row) => (
            <div className="flex items-start gap-3">
              <row.Input
                name="email" /* → invites.{row.index}.email — เช็คกับ shape ของแถว */
                label={row.first ? "อีเมล" : undefined}
                validate={{ required: true, email: true }}
                className="min-w-0 flex-1"
                fullWidth
              />
              <row.Select name="role" label={row.first ? "บทบาท" : undefined} options={ROLES} validate={{ required: true }} />
              <row.Remove leading={<Trash2 />} /> {/* disabled อัตโนมัติเมื่อถึง min */}
            </div>
          )}
        </Form.Array>

        <Form.Submit fullWidth>ส่งคำขอ</Form.Submit>
      </Form>
    </>
  );
}
```

### 3.3 เคสที่เคยบังคับให้ต้องมี `useForm` — ตอนนี้เป็นเรื่องปกติ

**ปุ่ม submit อยู่นอก `<form>` (Dialog footer เป็น prop ไม่ใช่ children)**

```tsx
const [, Form] = useForm<{ email: string; role: Role }>({
  defaultValues: { email: "", role: "guest" },
  onSubmit: async (values) => {
    await invite(values);
    setOpen(false);
  },
});

<Dialog
  title="เชิญเพื่อนร่วมทีม"
  trigger={<Button>เชิญ</Button>}
  //  ปุ่มอยู่คนละที่กับ <form> → ผูกด้วย HTML form-owner (`form={id}`) ให้อัตโนมัติ
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>
        ยกเลิก
      </Button>
      <Form.Submit>ส่งคำเชิญ</Form.Submit>
    </>
  )}
>
  <Form>
    <Form.Input name="email" label="อีเมล" validate={{ required: true, email: true }} fullWidth />
    <Form.Select name="role" label="บทบาท" options={ROLES} validate={{ required: true }} />
  </Form>
</Dialog>;
```

**เขียนค่าจากภายนอก / autosave / defaults ที่มาช้า**

```tsx
const { data } = useQuery(["event", id]);

const [form] = useForm<EventValues>({
  defaultValues: EMPTY_EVENT,
  values: data, //  มาเมื่อไหร่ก็ sync ให้เอง — ไม่ต้อง useEffect(() => reset(data))
  onSubmit: save,
});

<TemplatePicker onPick={(t) => form.reset(t, { keepDirty: true })} />;
useInterval(() => form.formState.isDirty && save(form.getValues()), 5000);
```

**ส่งเฉพาะที่เปลี่ยน (PATCH)**

```tsx
onSubmit: (values, form) => api.patch(id, form.dirtyValues()),
```

---

## 4. API reference

### 4.1 `useForm(options)`

| option                        | ชนิด                                                         | หมายเหตุ                                                                                                       |
| ----------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `defaultValues`               | `T`                                                          | **บังคับ** — ต้องมีครบทุก key (ดู [§5](#5-กฎ-null--undefined--ค่าว่าง)) และเป็นแหล่ง type เดียว                |
| `values`                      | `T \| undefined`                                             | sync จาก server เมื่อมาถึง (RHF ให้มาอยู่แล้ว)                                                                 |
| `onSubmit`                    | `(values: T, form: FormActions<T>) => void \| Promise<void>` | ถูกเรียกเมื่อ valid เท่านั้น                                                                                   |
| `onInvalid`                   | `(errors, form) => void`                                     | หลัง focus-on-error ทำงานแล้ว                                                                                  |
| `mode` / `reValidateMode` / … | เดิมของ RHF                                                  | ผ่านทะลุ — และใช้ได้กับ **ทุก control** ไม่ใช่แค่ text input ([§4.9](#49-เวลาที่กฎทำงาน--mode--นิยามของ-blur)) |

**ไม่มี option สำหรับ "กฎ" เลยสักตัว** — ไม่มี `rules[]` ไม่มี `schema` กฎอยู่ที่ `validate={{…}}`
ข้าง control ที่เดียว ([§4.7](#47-escape-ชั้นเดียว--check))

**คืนค่า:** tuple `[form, Form]` เรียงแบบ `useState`

| ช่อง   | คือ                                                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `form` | state + API — `UseFormReturn<T>` ของ RHF (ตัด `handleSubmit` ออก — `<Form>` เรียกให้แล้ว) บวกของเราด้านล่าง                                                 |
| `Form` | ตัวเรนเดอร์ **ที่ผูก type ของฟอร์มไว้แล้ว** พร้อม `Form.Input`/`…`/`Form.Array`/`Form.Submit`/`Form.Field` — [§4.8](#48-type-safety--อะไรที่คอมไพล์ไม่ผ่าน) |

`Form` ถูกสร้าง **ครั้งเดียวต่อ instance** (memo) และ control 13 ตัวในนั้นคือ reference ระดับโมดูล
ตัวเดิม (re-type เฉย ๆ) ⇒ identity ไม่เคยเปลี่ยน ไม่ remount ไม่ทำ focus หลุด และไม่มี re-render
เพิ่มจากเดิม

**ที่เพิ่มจาก RHF:**

| เพิ่ม               | ทำอะไร                                         |
| ------------------- | ---------------------------------------------- |
| `setFormError(msg)` | = `setError("root", …)` → ขึ้น banner หัวฟอร์ม |
| `dirtyValues()`     | เฉพาะ field ที่ dirty (สำหรับ PATCH)           |
| `submit()`          | ยิง submit เอง (นอก `<form>`)                  |
| `validate(names?)`  | trigger เฉพาะบางฟิลด์ — ใช้ทำ wizard เองได้    |

`setError` · `reset` · `getValues` · `setValue` · `watch` · `trigger` · `formState` · `control` ของ RHF อยู่ครบเหมือนเดิม

**ที่ตัดออกจาก type — `register` / `unregister`:** resolver อ่านแหล่งเดียวคือ `FieldRegistry`
ที่ control ทุกตัวที่ mount แล้ว publish `validate` bag เข้ามา ([§6](#6-เบื้องหลัง--registry--resolver-เดียว))
field ที่ `register()` เองด้วยมือจึงไม่เคยเข้า registry = **ไม่ถูก validate เลย** โดยไม่มี error
ไม่มี warning — เป็นเคส "กลืนเงียบ" ที่ house rule ห้าม และ type คือที่เดียวที่ดักได้
ต่อ control เข้าฟอร์มมี 2 ทางที่รองรับ: bound control (`<Form.Input>`) กับ `<Form.Field>`
ทั้งคู่ register ให้ถูกต้องอยู่แล้ว

ส่วน `watch` / `setFocus` / `resetField` / `subscribe` / `getFieldState` **ยังอยู่ครบ** —
พวกนี้แค่ซ้ำซ้อนหรือช้ากว่าทางบ้าน (`useWatch` ดีกว่า `watch` เพราะไม่ re-render ทั้งฟอร์ม)
ไม่ใช่ผิด → กำกับด้วยเอกสาร ไม่ใช่ด้วย type

**Import จาก `jenosize-ui/form` ได้ทุกอย่าง — ไม่ต้องแตะ `react-hook-form`:** type ของ path/value
มีชื่อของเราให้แล้ว `FormPath` · `FormPathValue` · `FormPathByValue` · `FormControl` ·
`FormArrayPath` · `FormArrayValue` · `FormErrorOption` (ที่มีของเราอยู่แล้วไม่ต้อง alias:
`UseFormOptions` · `JzForm` · `FormFieldRenderArgs`) ทาง runtime เหลือ `useWatch` ตัวเดียว —
`Controller` / `useController` / `useFormContext` / `useFormState` **ไม่ re-export แล้ว**
(bind เองใช้ `<Form.Field render={…}>` ซึ่งเป็นเจ้าของ `<BlurScope>` — `Controller` เปล่า ๆ
ไม่เรียก `field.onBlur` ให้ ทำให้ `mode: "onBlur"` เงียบสนิท)

### 4.2 `<Form>`

| prop           | default | ทำอะไร                                                                       |
| -------------- | ------- | ---------------------------------------------------------------------------- |
| `errorSummary` | `true`  | banner รวม error ระดับฟอร์ม **＋ error ที่ไม่มี field ให้แสดง** (ดูด้านล่าง) |
| `className`    | —       | layout/spacing เท่านั้น ผ่าน `cn()` (default `flex flex-col gap-6`)          |

(ไม่มี prop `form` — ตัว `<Form>` มาจาก `useForm()` ของฟอร์มนั้นอยู่แล้ว)

ทำ 4 อย่าง: `<form noValidate id={formId}>` · `FormProvider` · banner · focus-on-error

**banner แสดง 2 อย่าง** (ไม่ใช่แค่ `root`):

1. `setFormError()` → `errors.root`
2. **error ที่ field ไม่ได้ mount** — เช่น server error ของ field ที่อยู่คนละ step ถ้าไม่ดักไว้
   ฟอร์มจะ **บล็อกเงียบ ๆ**: submit ไม่ผ่านและไม่มีข้อความโผล่ที่ไหนเลย

**สามกฎที่ทำให้ banner ไม่มี "ผี"** (ทั้งสามข้อคือบั๊กที่เจอจริงตอน audit รอบสอง):

1. **error เป็นผลผลิตของกฎ ⇒ มันหายไปพร้อม field** — ตอน control unmount (สลับสาขา/เปลี่ยน step)
   registry ถอนกฎออก **และเคลียร์ error ของ field นั้น** ไม่งั้นค่าที่ค้างจะไม่บล็อกอะไร (resolver
   ไม่ผลิตมันแล้ว) แต่จะโผล่ใน banner เพราะ banner แสดง error ที่ไม่มี field รองรับ · การเคลียร์
   **เลื่อนไป microtask แล้วเช็คว่าชื่อนั้นถูกลงทะเบียนใหม่หรือยัง** เพราะแถวใน `Form.Array` ที่
   _เลื่อนขึ้น_ (`rows.1` → `rows.0`) หน้าตาเหมือน "แถวหายไป" ตอน cleanup — เคลียร์ตรง ๆ จะลบ error
   ของแถวที่ยังอยู่
2. **คำตัดสินของ field ที่ unmount ระหว่างทางจะไม่ลง** — `check` แบบ async ที่ resolve หลัง field
   หายไปแล้วถูกทิ้ง (resolver เช็ค registry อีกครั้งก่อนเขียน error)
3. **banner ห้าม memo** — ทั้ง registry (Map) และ `errors` ของ RHF ถูก **mutate ในที่เดิม**
   (`unset()` ไม่สร้าง object ใหม่) memo ที่ผูกกับ identity จึงค้างแสดงข้อความที่ถูกลบไปแล้ว

**หนึ่ง instance = หนึ่ง `<form>`** — element ถือ id ของ instance (ตัวที่ทำให้ปุ่มนอกฟอร์มผูกกลับมาได้)
ถ้าเรนเดอร์ `<Form>` ของ instance เดียวกันสองที่ id จะซ้ำใน DOM → dev warning จะเตือน อยากอ่าน state นอกฟอร์ม
ใช้ `useWatch({ control: form.control })` ไม่ใช่ `<Form>` อีกอัน
(หา `[aria-invalid="true"]` ตัวแรกที่ enable — RHF `shouldFocusError` ใช้ไม่ได้เพราะ control เรา
ไม่ register `field.ref`; ต้องรอ double rAF ตาม `Form.tsx:56-76` เดิม)

### 4.3 `validate` bag — rule inventory

ทุก bag มี 2 ตัวนี้เหมือนกันหมด:

| rule       | ชนิด                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `required` | `boolean \| ((values: T) => boolean)`                                                                                                      |
| `check`    | `(value, values) => string \| false \| undefined \| Promise<…>` — **return string = ไม่ผ่านพร้อมข้อความนั้น** (async ยิงตอน blur + submit) |

ที่เหลือแคบตามชนิด control (ใส่ผิดชนิด TS แดงตอน compile):

| payload                 | control                                      | rule                                                                                                         |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `string`                | `Input` `Textarea` `PaymentInput`            | `minLength` `maxLength` `pattern: RegExp` `email` `url` `equals: (v) => string`                              |
| `string` (enum)         | `Select` `Combobox` `RadioGroup`             | — (ค่าที่ถูกต้อง **derive จาก `options`** ให้ฟรี)                                                            |
| `string` (CSS colour)   | `ColorInput`                                 | กฎชุด `string` ทั้งหมด — field ถือ **CSS string** ไม่ใช่ union (`toCss`/`parseCss` คือขอบเขต)                |
| `number \| null`        | `NumberInput`                                | `min` `max` (`number \| ((v) => number \| null)`) `integer` `positive` `negative` `nonNegative` `multipleOf` |
| `string \| null` (ISO)  | `DateInput`                                  | `min` `max` `after` `before` — รับ ISO, `"today"`, หรือ `(v) => string \| null`                              |
| `boolean`               | `Checkbox`                                   | `required` = ต้องเป็น `true`                                                                                 |
| `boolean`               | `Switch`                                     | **ไม่มี `validate`** — setting toggle ไม่มี validity (AGENTS §6)                                             |
| `string[]`              | `TagInput` `Select multiple` `CheckboxGroup` | `minItems` `maxItems` `unique`                                                                               |
| `string[]` (upload ids) | `Uploads`                                    | `minItems` `maxItems` — ตัวไฟล์คัดที่ prop (`accept`/`maxSize`) เพราะ value เป็น id ไม่ใช่ `File`            |
| `File[]`                | `FileInput` `Dropzone`                       | `minFiles` `maxFiles` `maxSize` (bytes) `accept`                                                             |

**`Form.ColorInput` ถือ CSS string ไม่ใช่ `ColorPickerValue`.** ค่าที่ field เก็บคือ `"#7f56d9"` /
`"linear-gradient(…)"` — ตัว control ยังทำงานด้วย union เหมือนเดิม แต่ binding ข้ามขอบเขตให้ด้วย
`toCss` / `parseCss` ซึ่งเป็นคู่ที่ entry ของ colour family ประกาศไว้อยู่แล้วว่าเป็น "ขอบเขตที่ caller
ข้ามไปถือเป็น string". ได้สามอย่างที่ `FieldKind` ใหม่ (`"color"`) ต้องไปสร้างเองทั้งหมด: `required`
ใช้ได้ทันที (ไม่ได้เลือกสี ⇒ serialise เป็น `""` ซึ่ง `isEmpty("string")` อ่านว่าว่างอยู่แล้ว), กฎ
`string` ตัวอื่นใช้ได้ครบ, และค่า serialise ลง payload ได้ตรง ๆ ไม่ต้องมี adapter ที่ขอบ. ค่าที่อ่าน
ไม่ออกจะ fallback เป็นว่าง (โชว์ placeholder) พร้อม dev-warn — ไม่ absorb เงียบ ๆ.

**`File[]` มีสอง control และเลือกจาก "ฟอร์มมีที่ว่างแค่ไหน"** — `Form.FileInput` คือ **แถบเลือกไฟล์
บรรทัดเดียว** (readOnly `Input` + ปุ่ม Upload, ขึ้นว่า "3 files selected"); `Form.Dropzone` คือ
**พื้นที่ลากวาง**เต็มกล่อง (hero + hover + drag state). value type เดียวกัน (`File[]`), `kind` เดียวกัน
(`"file"`), กฎชุดเดียวกัน. ข้อต่างของ `Form.Dropzone` ที่ต้องรู้ 3 ข้อ:

1. **ไม่มี prop `accept` / `maxSize` / `maxFiles`** — อ่านจาก `validate` ตัวเดียว เพื่อไม่ให้ตัวเลข
   ที่ใช้คัดตอน drop กับตัวเลขที่ resolver ตรวจ **ขัดกันเองได้** (AGENTS §11)
2. **drop คือ APPEND ไม่ใช่ replace** — การทิ้งไฟล์ก้อนที่สองไม่ลบสามไฟล์แรกทิ้ง (`maxFiles` จึงนับ
   ทั้ง LIST ไม่ใช่ต่อ drop)
3. **ไฟล์ที่ถูกปฏิเสธกลายเป็นข้อความของ field เอง** (ผ่าน `Field.Error` เดียวกับกฎ) และจะหายไปเมื่อ
   drop ครั้งถัดไปผ่าน — ส่ง `onReject` เองเมื่อไหร่ ตัวมันจะไม่ set อะไรเลย
4. **`Form.Dropzone` เรนเดอร์เฉพาะพื้นที่ลากวาง ไม่มี `FileList`** — จะโชว์แถวไฟล์ที่เลือกไว้ตรงไหน
   เป็นการตัดสินใจของหน้า: `<FileList files={form.watch("attachments").map(toUploadFile)} />`

#### `Form.Uploads` — อัปโหลดตอน PICK (value เป็น `string[]`)

**นี่คือ "จังหวะอัปโหลด" อีกแบบ ไม่ใช่ variant ของ `Form.Dropzone`.** `Form.Dropzone` อัปโหลดตอน
**SUBMIT** — field ถือ `File[]`, กด Save แล้วยิง multipart ก้อนเดียว (ไม่มี %, ยกเลิกไม่ได้, และเป็น
request เดียวที่ proxy timeout ได้). `Form.Uploads` อัปโหลดตอน **PICK** — `useUploads` ส่งไฟล์ทันทีที่
ทิ้งลงมา, พอกด Save ไฟล์อยู่บนเซิร์ฟเวอร์แล้ว ฟอร์มจึง submit **id** เป็น JSON ก้อนเล็ก. value type
คนละชนิด ⇒ **เป็นคนละ component** — ถ้าทำเป็น flag ตัวเดียว value type จะขึ้นกับ boolean และ prop
ครึ่งหนึ่งจะตายในแต่ละโหมด

```tsx
const uploads = useUploads({ transport: post }); // post = wire ของคุณเอง
const [form, Form] = useForm<{ attachments: string[] }>({ defaultValues: { attachments: [] }, onSubmit });

<Form.Uploads
  name="attachments"
  label="Attachments"
  accept=".pdf,image/*"
  maxSize={2 * 1024 * 1024}
  uploads={uploads}
  validate={{ required: true, maxItems: 3 }}
/>;
```

4 ข้อที่ต้องรู้:

1. **`uploads` เป็น state owner ตัวเดียว และ REQUIRED** (AGENTS §11) — แถว, progress,
   `AbortController`, retry เป็นของ hook; field แค่เรนเดอร์ `<FileList>` ของมันและ **project**
   `uploads.results` ลง value. ไม่มีโหมด `File[]` ที่นี่ และไม่มี data channel ที่สอง
2. **`accept` / `maxSize` เป็น prop ไม่ใช่ `validate`** (ตรงข้ามกับ `Form.Dropzone`) — สองตัวนี้พูดถึง
   `File` ตอน drop แต่ value คือ id, resolver ที่อ่าน `["att_9f3"]` ไม่มีอะไรให้ตรวจแล้ว.
   **`maxFiles` ไม่ใช่ prop** เพราะ "จำนวน" ตรวจจาก id ได้ ⇒ มาจาก `validate.maxItems` ตัวเลขเดียว
3. **submit ถูกบล็อกระหว่างยังอัปโหลดไม่เสร็จ** — ไม่งั้น Save จะยิงค่าที่ยังโตอยู่ แล้วไฟล์สุดท้าย
   หายเงียบ ๆ; และ **บล็อกอีกครั้งเมื่อมีแถว failed** — ฟอร์มที่ submit "4 จาก 5 ไฟล์" โดยไม่บอก
   แย่กว่าฟอร์มที่ปฏิเสธ
4. **ลำดับ id เรียงตาม ROW ไม่ใช่ตามคิวที่เสร็จก่อน** — `results` เป็น Map ที่ order = ลำดับที่ resolve,
   ซึ่งคือลำดับที่ request จบ; attachment ที่สลับที่เองระหว่างอัปโหลดคือ defect ที่ผู้ใช้เห็น

**"อย่างน้อยหนึ่งในสอง" = `required` ที่อ่านอีก field** (ไม่ใช่ `check`) — เพราะ field ที่ว่างและไม่ required
จะข้ามกฎที่เหลือทั้งหมด `check` ก็ถูกข้ามด้วย ⇒ กฎที่ต้อง "ยิงตอนว่าง" คือความ required เสมอ:
`<Form.Input name="email" validate={{ required: (v) => !v.phone }} messages={{ required: "อีเมลหรือเบอร์ อย่างน้อยหนึ่ง" }} />`
(ได้ asterisk ที่โผล่/หายตามสถานะเป็นของแถม) ดูเดโม "One-of-two" ในหน้า Form

**ค่าว่าง = ข้ามกฎที่เหลือ ยกเว้น "ขอบล่างของ collection"** — field ที่ optional และว่างจะไม่ถูกตรวจ
ต่อ (`min` บนตัวเลขที่ยังไม่กรอกไม่ใช่ความผิด มันแค่ยังไม่มีค่า) **แต่** `minItems` / `minFiles`
(รวมถึง `<Form.Array min>`) ยังตรวจ เพราะมันพูดถึงตัว collection เอง — ไม่งั้น "อย่างน้อย 1 อัน"
จะต้องเขียน `required` กำกับด้วยทุกครั้ง

> **`Form.Uploads` มีคำตัดสินที่ไม่ได้มาจาก value** และมันมาก่อนทุกกฎ รวมถึง `required`:
> `RegisteredField.guard` (internal, ใช้ที่เดียว). ระหว่างไฟล์เดียวยังบินอยู่ value **คือ** `[]` —
> ถ้าปล่อยให้ `required` ยิงก่อน ผู้ใช้จะเห็น "Attachments is required" ทั้งที่เพิ่งแนบไฟล์ไป.
> เหตุที่ไม่ทำเป็น `check`: `check` ถูกข้ามเมื่อ value ว่าง (ถูกแล้วสำหรับกฎที่พูดถึง value) และถูก
> **memoize** ด้วยคีย์ `value|values` — ลบแถว failed ทิ้งแล้วทั้งคู่ยังเป็น `[]` เท่าเดิม คำตอบเก่าจะค้าง
> จนฟอร์ม submit ไม่ได้อีกเลย

**ลำดับการตรวจ (คงที่ ไม่ขึ้นกับลำดับ key ใน object):**
`required` → format (`email`/`url`/`pattern`/`integer`) → bounds (`min`/`max`/`minLength`/…) →
cross-field (`equals`/`after`/`before`) → `check` — **เจอ fail ตัวแรกแล้วหยุด** (1 field = 1 ข้อความ)

**`required` ถูกถอดออกจาก bound control** (`Bound<>` omit เพิ่มจาก `value`/`onChange`/…) —
ในฟอร์มมีทางเดียวคือ `validate={{ required }}` ซึ่งขับทั้ง `*` และกฎ ประกาศที่เดียว
(`hideRequiredIndicator` ยังอยู่ สำหรับฟอร์มที่ required ทุกช่องจน `*` กลายเป็น noise)

### 4.4 กฎที่พัน ≥2 field

**ไม่มี API แยกสำหรับเคสนี้** — ทุก callback ใน `validate` รับ values ทั้งก้อนอยู่แล้ว:

| อยากได้                            | เขียน                                                                             |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| ขอบเขตอิงอีก field                 | `validate={{ after: (v) => v.startAt }}` (bound เป็นฟังก์ชัน)                     |
| เท่ากับอีก field                   | `validate={{ equals: (v) => v.password }}`                                        |
| required เมื่ออีก field เป็นค่านี้ | `validate={{ required: (v) => v.leaveType === "hourly" }}`                        |
| กฎอิสระที่พันหลาย field            | `validate={{ check: (value, v) => hours(v.startAt, value) > 8 && "เกิน 8 ชม." }}` |
| คำตัดสินระดับทั้งฟอร์ม             | `form.setFormError(msg)` ใน `onSubmit` — **ไม่ใช่กฎ แต่เป็นผลลัพธ์**              |

**เกาะที่ field ที่ต้องไปแก้เสมอ** ซึ่งเป็นข้อดีที่ `rules[]` เดิมทำได้แย่กว่า: message ที่ผูกกับ
field ที่ผู้ใช้ต้องแก้ ย่อมอยู่ถูกที่กว่า banner ที่ต้องอ่านแล้วไล่หาเอง

> **หมายเหตุ dependency:** กฎที่เป็น function อ่าน `values` ทั้งก้อน เราเลย **revalidate ทั้งฟอร์ม
> ทุกครั้งที่ค่าเปลี่ยน** (ฟอร์มเราเล็ก ราคาถูกกว่าบังคับให้เขียน `deps={["startAt"]}` เอง)
> — นี่คือสิ่งที่ทำให้ confirm-password อัปเดตตอนแก้ `password` โดยไม่ต้องทำอะไรเพิ่ม

### 4.5 message + i18n

```ts
type MessageCtx = { name: string; label?: string; value: unknown; values: any; min?: any; max?: any };
type FormMessage = string | ((ctx: MessageCtx) => string);
type FormMessagesValue = Partial<Record<RuleName, FormMessage>>;
```

**2 ชั้นเท่านั้น** (key space เดียวกัน cascade แบบ CSS):

1. `<FormMessages value={…}>` — ระดับแอป mount ครั้งเดียวข้าง ๆ i18n provider
2. `messages={{ … }}` บน field — override เฉพาะจุด

fallback: field → provider → default อังกฤษที่ฝังมากับ library

**ชั้น field คือคำตอบของ "rule เดียวกัน แต่คนละความหมาย"** — ฟอร์มหนึ่งมี DateInput สองตัวที่ผิดกฎ
ตระกูลเดียวกันคนละเหตุผลได้ (`after` อีก field vs `before` ค่าที่คำนวณจาก field นั้น) ต่างคนต่างมี
ข้อความของตัวเอง เพราะ `messages` อยู่ที่ field ไม่ใช่ที่ฟอร์ม:

```tsx
<Form.DateInput name="endAt" validate={{ after: (v) => v.startAt }} messages={{ after: ({ min }) => `ต้องหลังเวลาเริ่ม (${min})` }} />
<Form.DateInput
  name="submitBy"
  validate={{ before: (v) => minusHours(v.startAt, 8) }}
  messages={{ before: ({ max }) => `ปิดรับก่อนเริ่มงาน 8 ชม. — ส่งภายใน ${max}` }}
/>
```

**ctx พก bound ที่กฎเรียกร้องมาด้วยเสมอ** — `min` = ขอบล่าง (`min` / `minLength` / `minItems` /
`minFiles` / `multipleOf` **และ `after`**) · `max` = ขอบบน (`max` / `maxLength` / `maxItems` /
`maxFiles` / `maxSize` **และ `before`**) ข้อนี้สำคัญกับ bound ที่เป็น **function**: ค่าที่คำนวณได้
(`(v) => v.startAt − 8h`) มีอยู่แค่ในตัว resolver ถ้าไม่ส่งมา ข้อความจะบอกวันที่ที่มันต้องการไม่ได้
ต้องไปคำนวณซ้ำเองจาก `ctx.values` (default อังกฤษก็ใช้ค่านี้: `Must be after 2026-08-10`)

> ตั้งแต่ตัด option `schema` ทิ้ง (§4.7) **ไม่มีข้อความไหนหลุด registry นี้อีก** — ข้อความจาก
> schema library ที่ถูกเรียกใน `check` ก็ยังเป็นสตริงที่เราส่งเข้าไปเอง

### 4.6 `Form.Array`

```tsx
<Form.Array name="invites" min={1} max={10} unique="email" empty={{ email: "", role: "guest" }} addLabel="เพิ่มอีกคน">
  {(row) => (
    <>
      <row.Input name="email" validate={{ required: true, email: true }} />
      <row.Select name="role" options={ROLE_OPTIONS} validate={{ required: true }} />
      <row.Remove />
    </>
  )}
</Form.Array>
```

**ไม่มี prop `form` ให้ลืมแล้ว** — `Form.Array` มาจากฟอร์มของมันเองอยู่แล้ว ⇒ `name` ถูกเช็คว่าเป็น
array field จริงของฟอร์ม, `unique` ต้องเป็น key ของ **แถว**, `empty` ต้องเป็น **แถว** ทั้งอัน และ
`row.*` เช็คกับ shape ของแถวนั้น (array ซ้อนใน `row.Array` ก็ scope ต่อให้เอง)

**a11y:** เมื่อมี `label` กล่องทั้งก้อนเป็น `role="group"` ที่ชื่อด้วย `aria-labelledby` (ไม่ใช่
`<label>` — กลุ่มมีหลาย control การคลิก label จะไปกดตัวใดตัวหนึ่ง) และ `hint`/error ระดับ array
ผูกเป็น `aria-describedby` — รูปแบบเดียวกับ `FieldGroupFrame` (AGENTS §6) · การลบแถวจะ**ย้าย focus
ไปปุ่ม Add** ไม่ปล่อยให้ตกไปที่ `document.body`

| prop          | ทำอะไร                                                                        |
| ------------- | ----------------------------------------------------------------------------- |
| `min` / `max` | จำนวนแถว — เรนเดอร์ message ตรงจุด ไม่ใช่ `errors.invites.root` ที่ไม่มีใครหา |
| `unique`      | ชื่อ key ที่ห้ามซ้ำข้ามแถว (เคส invite ซ้ำ)                                   |
| `empty`       | ค่าเริ่มต้นของแถวใหม่                                                         |
| `sortable`    | (ทีหลัง)                                                                      |

`row` = `{ index, first, last, count, remove, Remove }` **＋ bound control ทุกตัวที่ re-type ให้แถวนี้**
(`row.Input` / `row.Select` / `row.NumberInput` / … / `row.Array`) — children เป็น **render function**
เลย custom รายแถวได้อิสระ (`label={row.index === 2 ? "อีเมลสำรอง" : "อีเมล"}`)

**ทำไมต้องเป็น `row.Input` ไม่ใช่ `Form.Input`:** ชื่อสั้น (`name="email"`) ที่ตรวจ type ได้ต้องรู้ว่า
"แถว" หน้าตายังไง — `row.Input` คือ `Form.Input` **ตัวเดิม** (reference เดียวกัน ไม่ remount) ที่ถูก
re-type ให้ `name` เช็คกับ shape ของแถว ส่วน `validate` ยัง**รับ values ทั้งฟอร์ม**เหมือนเดิม
(ตรงกับที่ resolver ส่งจริง) — `<Form.Input name="email">` ในแถวจะไม่ผ่าน type check เพราะ `email`
ไม่ใช่ field ระดับบนสุด

**ซ้อนกันได้** — `row.Array` ข้างใน (ไม่ต้องส่ง `form` ซ้ำ เพราะแถวแม่ scope ให้แล้ว):

```tsx
<Form.Array name="orders" empty={{ ref: "", items: [] }}>
  {(order) => (
    <>
      <order.Input name="ref" />
      <order.Array name="items" empty={{ sku: "", qty: 0 }}>
        {(item) => <item.NumberInput name="qty" validate={{ min: 1 }} />} {/* → orders.2.items.5.qty */}
      </order.Array>
    </>
  )}
</Form.Array>
```

### 4.7 escape ชั้นเดียว — `check`

```ts
check?: (value, values) => string | false | undefined | Promise<…>   // string = ไม่ผ่าน พร้อมข้อความนั้น
```

เมื่อก่อนมี 3 ชั้น (`check` / `rules[]` / `schema`) **ตอนนี้เหลือชั้นเดียว** — เพราะสามชั้นนั้นคือ
สามวิธีเขียนข้อกำหนดเดียวกัน ซึ่งขัดกฎหลักของ library นี้ (ข้อกำหนดหนึ่ง = การเขียนหนึ่งแบบ)
`check` รับ values ทั้งก้อนอยู่แล้ว จึงครอบคลุมของที่หายไปหมด:

| เคสเดิม                      | เขียนใหม่                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `rules: [{ name: "endAt" }]` | `<Form.DateInput name="endAt" validate={{ check: (value, v) => … }} />`               |
| `rules: [{ name: "root" }]`  | `form.setFormError(msg)` ใน `onSubmit` — มันคือ**ผลของ submit** ไม่ใช่กฎของ field ไหน |
| `schema: z.object({…})`      | เรียก schema **ข้างใน** `check`: `check: (v) => !SLUG.safeParse(v).success && "…"`    |

Zod/valibot/yup ยังใช้ได้เต็มที่ — แค่ในฐานะ **predicate ที่เราเรียก** ไม่ใช่ช่องตั้งค่าที่สอง
(ผลพลอยได้: `jenosize-ui/form` ไม่ import `zod` / `@hookform/resolvers` อีกแล้ว และข้อความทุกอันวิ่ง
ผ่าน registry ของ §4.5 เหมือนกันหมด — ของเดิมข้อความจาก `schema` แหกกฎ i18n อยู่ชั้นเดียว)

### 4.8 type safety — อะไรที่คอมไพล์ไม่ผ่าน

ทุกอย่างข้างล่างนี้ **ไม่ต้องเขียน generic ที่ call site เลย** — มันมาจากการที่ control ถูกหยิบผ่าน
`Form` ที่ `useForm<Values>()` คืนมา

```tsx
type Venue = "hall-a" | "hall-b" | "online";

interface EventValues {
  title: string;
  venue: Venue | null;
  seats: number | null;
  invites: { email: string; role: "design" | "engineering" }[];
}

const [form, Form] = useForm<EventValues>({ defaultValues: {} /* … */ });

// ✓ ผ่าน
<Form.Input name="title" validate={{ required: true }} />
<Form.NumberInput name="seats" validate={{ min: 1 }} />
<Form.Select name="venue" options={[{ value: "hall-a", label: "Hall A" }]} />
form.setValue("venue", "hall-b");

// ✗ compile error ทุกบรรทัด
<Form.Input name="ttile" />                                   // ไม่ใช่ field ของ EventValues
<Form.Input name="seats" />                                   // seats เป็น number — Input คาย string
<Form.Select name="venue" options={[{ value: "hall-z" }]} />  // "hall-z" ไม่ใช่ Venue
<Form.Array name="invitess" empty={{ email: "", role: "design" }}>…   // ไม่ใช่ array field
<Form.Array name="invites" unique="emial" empty={{ email: "" }}>…     // ไม่ใช่ key ของแถว / ไม่ใช่แถว
  {(row) => <row.Input name="emial" />}                       // ไม่ใช่ field ของแถว
form.setValue("venue", "hall-z");                             // ไม่ใช่ค่าที่ venue รับ
```

**สามชั้นที่ถูกเช็ค**

| ชั้น                 | เช็คกับอะไร                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `name`               | path ของ `Values` **ที่ payload ตรงกับ control** (`Input`→`string`, `NumberInput`→`number \| null`) |
| ค่าใน `options`      | union ของ field นั้นเอง (`Venue`) — field แบบหลายค่าใช้ **ชนิดของสมาชิก** (`Tool[]` → `Tool`)       |
| array (`Form.Array`) | `name` = array field จริง · `unique` = key ของแถว · `empty` = ทั้งแถว · `row.*` = field ของแถว      |

`options` ที่ใช้ร่วมกันหลายที่ annotate ด้วย **`FieldOptions<T>`** (หรือ `FieldOptions<T, SelectOption>` /
`<T, RadioOption>` เมื่อต้องการ `supporting`/`hint`) — พิมพ์ผิดจะแดง **ที่ตัวข้อมูล** ไม่ใช่ที่ call site:

```ts
const VENUES: FieldOptions<Venue> = [
  { value: "hall-a", label: "Hall A" },
  { value: "hall-z", label: "Nope" }, // ✗ ตรงนี้เลย
];
```

> เพดานที่ยังเหลือ: `FieldOptions` เช็คว่าค่าที่ใส่ **อยู่ใน** union — ไม่ได้บังคับว่าต้อง **ครบ**
> ทุกสมาชิก (ตั้งใจ: บางฟอร์มโชว์แค่บางตัวเลือก) และ `label` เป็น `ReactNode` ตามเดิม

### 4.9 เวลาที่กฎทำงาน — `mode` + นิยามของ "blur"

**"กฎคืออะไร" กับ "กฎทำงานเมื่อไหร่" เป็นคนละเรื่อง** — อย่างแรกอยู่ที่ `validate={{…}}` ข้าง control,
อย่างหลังเป็น option **ของฟอร์ม** ตัวเดียว ไม่ใช่ setting ราย rule:

```tsx
useForm<Values>({ mode: "onBlur", defaultValues, onSubmit }); // "onSubmit" (default) | "onBlur" | "onChange" | "onTouched" | "all"
```

หลัง submit ที่ fail ครั้งแรก `reValidateMode` (default `"onChange"`) เข้ามาแทน `mode` — เป็นพฤติกรรม
ของ RHF ตามเดิม และ RHF อ่าน `mode` ใหม่ทุก render (เปลี่ยนกลางคันได้ ไม่ต้อง remount)

**`mode: "onBlur"` / `"onTouched"` ใช้ได้กับทุก control** — Select, NumberInput, DateInput,
RadioGroup, Checkbox ฯลฯ ไม่ใช่แค่ text input. RHF จะรู้ว่า field ถูก blur ก็ต่อเมื่อ binding
เรียก `field.onBlur()` และ `Controller` ไม่เรียกให้เอง — เดิมจึงมีแค่ `Form.Input` ตัวเดียวที่ทำงาน
(มันบังเอิญมี handler ไว้ trim) ส่วนที่เหลือรอ submit เงียบๆ ทั้งที่ `mode` บอกอย่างอื่น
ตอนนี้ `FormField` เป็นเจ้าของเรื่องนี้ให้ทุก control ผ่าน `<BlurScope>` (`src/form/blur-scope.tsx`)
— control ไม่ต้องมี prop `onBlur` (ส่วนใหญ่ก็ไม่มี)

**"blur" ของเรา = โฟกัสออกจาก control จริงๆ** ไม่ใช่ทุก `focusout` เพราะสิ่งเหล่านี้ไม่ใช่การเลิกใช้ field:

- ย้ายระหว่าง segment ของ `DateInput`
- ไปที่ปุ่ม ✕ ของ chip ใน `TagInput`
- **เข้า popup ของตัวเอง** — listbox ของ `Select` อยู่ใน portal ⇒ เช็คแค่ DOM containment จะตอบว่า
  "ออกไปแล้ว" ทั้งที่ยังเลือกอยู่ (จึงเช็ค `aria-controls`/`aria-owns` ของ trigger ด้วย)

ทั้งหมดตรวจ **หลัง focusout 1 task** เพราะตอน `focusout` ยิง `activeElement` ยังไม่อัปเดต และตัว
`<BlurScope>` เป็น `<span style="display: contents">` — ไม่มี box จึงไม่กระทบ layout ของ control ที่ครอบ

---

## 5. กฎ null / undefined / ค่าว่าง

**`undefined` ห้ามมีใน values เด็ดขาด** — `defaultValues` ต้องครบทุก key,
`undefined` แปลว่า "ยังไม่ init" เท่านั้น ห้ามรอดถึง `onSubmit`

**`null` มีอยู่เฉพาะ payload ที่ไม่มี "ค่าว่าง" ในตัวเอง:**

| payload               | ว่าง =  | ทำไม                                              |
| --------------------- | ------- | ------------------------------------------------- |
| `string`              | `""`    | มี empty ในตัว และ **ผู้ใช้เดินถึงได้**           |
| `string[]` / `File[]` | `[]`    | เหมือนกัน                                         |
| `boolean`             | `false` | เหมือนกัน                                         |
| `number`              | `null`  | `0` เป็นค่าจริง `NaN` เป็นพิษ → ไม่มี empty ในตัว |
| ISO date (`string`)   | `null`  | `""` ไม่ใช่วันที่ที่ parse ได้                    |

> **ทำไม string ไม่เป็น `null`:** `fields.tsx:36` เขียน `value={field.value ?? ""}` อยู่แล้ว —
> จำเป็นจริง เพราะ `value={null}` ลง DOM input = React ถือเป็น **uncontrolled** (เตือน
> "changing a controlled input to be uncontrolled" + ค่าค้างใน DOM) ผลคือ `null` ไม่มีวันถึงตัว input,
> พอผู้ใช้พิมพ์แล้วลบ control emit `""` → ค่าเดินทางเดียว `null → ""` **ย้อนกลับไม่ได้**
> เท่ากับ `null` = "ยังไม่เคยแตะ" ซึ่งซ้ำกับ `touchedFields`/`dirtyFields` ที่ RHF มีให้แล้ว
> แถมทำให้ `isDirty` โกหกและ `required` ต้องเช็คสองแบบตลอดไป
> — `number`/`date` ไม่โดนกับดักนี้เพราะ `NumberInput`/`DateInput` ไม่ใช่ DOM input ตรง ๆ

**เพิ่มเติมที่ล็อกเป็น default:**

- string ถูก **trim ตอน blur** (เห็นกับตา) และ resolver trim ซ้ำก่อน validate/submit เสมอ
  (`"   "` ไม่ผ่าน `required` โดยไม่ต้องเขียน `.trim().min(1)` ทุกที่)
  — สองชั้นนี้จำเป็น: ถ้า trim แค่ตอน submit ค่าที่ผู้ใช้เห็น (`"  ada  "`) กับค่าที่ยิงออกไป
  (`"ada"`) จะไม่ตรงกัน แล้ว `dirtyValues()` / `reset(values)` จะเพี้ยนตามทั้งคู่
- boolean: `required` = ต้องเป็น `true` (ไม่ใช่ "มีค่า")
- number: `0` ผ่าน `required` (ว่าง = `null` เท่านั้น)
- เงินเก็บเป็น **หน่วยย่อย (สตางค์) เป็น integer** — ไม่ต้อง validate ทศนิยม ไม่เจอ `0.1+0.2`
- backend ที่แยก `""` กับ `NULL` → map ที่ขอบ (`note: values.note || null`) ที่เดียวกับที่ mapper
  strip field อยู่แล้ว **ไม่ลากเข้ามาในฟอร์ม**

---

## 6. เบื้องหลัง — registry + resolver เดียว

**ข้อเท็จจริงที่ทดสอบแล้ว (probe test, RHF 7):** ถ้ามี `resolver` RHF จะ **ข้าม `rules` ของ
`Controller` ทั้งหมด** — ไม่มี resolver → rules ยิง / มี resolver → ไม่ยิงเลย
ดังนั้น **ห้าม** คอมไพล์ `validate` bag เป็น `Controller rules`: มันจะเงียบทันทีที่ resolver มีอยู่
(และ resolver ของเรามีอยู่เสมอ)

**ทางที่ถูก — resolver เดียว อ่านแหล่งเดียว:**

```
useForm ของเรา
 ├ สร้าง registry: Map<fieldName, ValidateBag>   (ref, ไม่ทำให้ re-render)
 ├ ติดตั้ง resolver เสมอ
 └ resolver(values):
      1. trim ค่าทุก string (§5)
      2. เดิน registry ตามลำดับ field → ตรวจตามลำดับใน §4.3 → เจอ fail ตัวแรกของ field นั้นแล้วหยุด
      3. คืน RHF error object
      (จบ — ไม่มีชั้น rules[] ไม่มีชั้น schema ให้ merge อีกแล้ว)

<Form.X> ลงทะเบียน validate bag เข้า registry ตอน mount / ถอนตอน unmount
 └ conditional field จึงได้ฟรี: field ที่ไม่ถูกเรนเดอร์ ไม่มีกฎ
```

registry อยู่ใน **ตัว form instance** (ไม่ใช่ใน `<Form>`) — เลยไม่ขัดกับหลัก "useForm เป็นเจ้าของ state"
และ `Form.Array` แค่เติม prefix ให้ชื่อที่ลงทะเบียนผ่าน context

**สามเรื่องที่เจอตอน implement/audit (จดไว้เพราะไม่ obvious):**

1. **`errors.root` ถูก RHF ลบทิ้งทุกครั้งที่เริ่ม `handleSubmit`** — ถูกแล้วสำหรับ `setFormError`
   (server error ต้องล้างก่อนลองใหม่) และนี่คือเหตุผลที่ข้อความระดับฟอร์ม **ต้อง** ถูกตั้งใน
   `onSubmit` ไม่ใช่ระหว่าง validate: rule ที่เก็บไว้ที่ `root` จะถูกลบ **ก่อน** RHF เช็คว่า errors
   ว่างไหม → ฟอร์มที่ผิดจะ submit ผ่าน (เดิมแก้ด้วย key ลับ `__form`; พอ `rules[]` หายไป
   ทั้ง workaround นั้นก็ถูกลบทิ้ง)
2. **`<FormProvider>` ต้องได้ object ของ RHF ตรง ๆ** — hook ของเราคืน `Object.create(rhf)`
   (เพื่อให้ proxy ของ `formState` ยังทำงาน) การ spread wrapper จะได้แค่ own property
   คือของที่เราเติม → provider ว่างเปล่า ไม่มี `control`/`register`
3. **cache ของ async `check` ต้อง key ด้วย values ทั้งก้อน** — `check(value, values)` อ่าน field อื่นได้
   ถ้า key ด้วยค่าของตัวเองอย่างเดียว พอ field อื่นเปลี่ยนจะคืนคำตอบเก่า → ขึ้น error ผิด ๆ ค้าง
   (error ผิดแย่กว่ายิงซ้ำหนึ่งครั้ง — `check` ที่แพงให้ debounce ข้างในเอง)

ส่วนที่เหลือเหมือนเดิม: `Controller` ทุกช่อง (ไม่ใช่ `register`) เพราะ control emit payload
เชิง domain (`onValueChange(number)`, `onCheckedChange(boolean)`) ไม่มี `e.target.value`
และ node ที่ focus ได้อยู่ลึกใน Base UI subtree

---

## 7. สิ่งที่จงใจไม่ทำ

| ไม่ทำ                                                    | ทำไม                                                                                                                                                         |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `<Form defaultValues onSubmit>` (โหมดสร้าง instance เอง) | ทางที่สองของเรื่องเดียวกัน — ถ้ามีทั้งสองโหมด ทุกฟอร์มต้องตัดสินใจใหม่ทุกครั้ง                                                                               |
| re-export `useForm` ของ RHF เปล่า ๆ                      | `onSubmit`/registry ไม่มีที่อยู่ → จะไหลกลับไปเป็น prop บน `<Form>`                                                                                          |
| `fields={{…}}` object (ฟอร์มจาก data)                    | ภาษาที่สองสำหรับเรื่องเดียวกัน + custom รายแถว/layout พิเศษทำไม่ได้ ฟอร์มที่ shape มาจาก backend ให้แอป map JSON → JSX เอง (`switch (f.control)` ~30 บรรทัด) |
| `Form.Step` / `Form.Nav`                                 | chrome ของ wizard เป็น navigation ไม่ใช่ form — ฝั่ง form เปิดแค่ `form.validate(names)` พอ                                                                  |
| `messages` ระดับฟอร์ม (ชั้นที่ 3)                        | app-wide = i18n, field-level = ข้อความเฉพาะกิจ ไม่มีเคสที่สาม                                                                                                |
| `deps={[…]}` ต่อ rule                                    | revalidate ทั้งฟอร์มถูกกว่าสำหรับขนาดฟอร์มของเรา                                                                                                             |
| `rules[]` ระดับฟอร์ม + option `schema`                   | **ตัดทิ้ง 2026-07-31** — สามที่สำหรับข้อกำหนดเดียวกัน `check` รับ values ทั้งก้อนอยู่แล้ว ส่วนข้อความระดับฟอร์มคือผลของ submit (`setFormError`) ไม่ใช่กฎ     |
| ให้ `required` (prop เดิม) validate ด้วย                 | จะกลายเป็นประกาศ requiredness 2 ที่ — ถอด prop ออกจาก bound control ไปเลยดีกว่า TS จะบอกเองว่าต้องแก้ตรงไหน                                                  |

---

## 8. Migration + ของที่จะพัง

**พังแน่ ๆ (breaking โดยตั้งใจ):**

1. `<Form defaultValues={…} onSubmit={…}>` ทุกที่ → ย้าย config ขึ้นไปที่ `useForm()` แล้วเหลือ
   `<Form>` — เป็น mechanical แต่แตะทุกไฟล์ที่มีฟอร์ม
2. `import { useForm } from "react-hook-form"` → `from "jenosize-ui/form"` (ของเรา)
   ตัว RHF ตรง ๆ จะไม่มี `onSubmit` และเชื่อมกับ `validate` bag ไม่ได้
3. `required` บน `<Form.Input>` ฯลฯ → `validate={{ required: true }}` (TS แดง ไม่ใช่พังเงียบ)
4. **(2026-07-31) `rules[]` + `schema` ถูกลบ** → กฎข้ามฟิลด์ย้ายไปเป็น `check` ที่ field ที่ต้องแก้,
   `name: "root"` ย้ายไป `form.setFormError()` ใน `onSubmit`, `schema` ทั้งก้อนแตกเป็น `check`
   ต่อ field (เรียก schema เดิมข้างในได้) — TS แดงทุกจุดเพราะ option หายไปจาก type
5. **(2026-07-31) `const form = useForm(…)` → `const [form, Form] = useForm<Values>(…)`** และ
   `import { Form } from "jenosize-ui/form"` หายไป — `<Form form={form}>` เหลือ `<Form>`,
   `<Form.Array form={form}>` เหลือ `<Form.Array>`, `<Form.Submit form={form}>` เหลือ
   `<Form.Submit>` · `FormInput`/`FormSelect`/… ที่เคย export แยกก็หายไปด้วย (เขียนได้โดยไม่ถูก
   เช็ค type) · TS แดงทุกจุด ไม่มีอะไรพังเงียบ

**ไม่พัง:** `Form.Field` (escape hatch), `Form.Submit`, ตัว control ทุกตัว, `useFieldArray` ของเดิม
(ยังใช้ได้ แต่ `Form.Array` ดีกว่า)

**รูที่รู้อยู่แล้วว่ายังไม่แก้:** Enter-to-submit ในฟอร์มที่อยู่ใน Dialog portal — native implicit
submission ต้องการ form-owner ที่ตัว `<input>` ด้วย ไม่ใช่แค่ที่ปุ่ม (แก้ทีหลังด้วยการส่ง
`form={id}` ลงถึง control ผ่าน context)

---

## 9. ที่ตัดสินไปแล้ว + ที่ยังค้าง

**ตัดสินแล้วตอน implement:**

1. **`validate` รับ object ล้วน** — เคส custom เขียน `{ check: … }` ไม่มีรูป function เดี่ยว
2. **`Form.Submit` ทำงานทั้งในและนอก `<form>`** (Dialog footer) — ผูกด้วย
   `form={formId}` ที่ hook gen ให้ + subscribe `isSubmitting` จาก instance ของมันเอง
3. **`Form.CheckboxGroup`** ถูกเพิ่มเข้ามาด้วย (v1 ไม่มี) — payload `string[]`
4. **`TagInput.validate` → `accept`** (ดู §4.5)

5. **type safety — ปิดรูหมดแล้ว (2026-07-31)** ด้วย tuple + `Form` ที่ผูก type (ดู §4.8): ทั้ง `name`,
   ค่าใน `options`, ชื่อ array, `unique`, `empty` และ `row.*` ถูกเช็คโดยไม่ต้องมี generic ที่ call site
   · `NoInfer` ถูกถอดออก (ไม่จำเป็นแล้ว เพราะ scope ถูก fix ก่อน) · พิสูจน์ด้วย
   **`src/form/types.test-d.tsx`** (type-level test ที่ `pnpm typecheck` รันด้วย — ทุก
   `@ts-expect-error` ต้อง error จริง) และ demo ทั้งหน้าใน playground ที่ประกาศ type ของตัวเองครบ

6. **`FieldOptions<T>`** — ชนิดสำหรับ annotate options const ที่ใช้ร่วมกัน (§4.8)

**ที่ยังค้างจริง ๆ:**

1. **`FieldOptions` ไม่บังคับความครบของ union** — ใส่ค่านอก union ไม่ได้ แต่ใส่ไม่ครบได้
   (ตั้งใจ: ฟอร์มหนึ่งอาจโชว์แค่บางตัวเลือก)
2. **`Form.Array` ใช้ `min`/`max`/`unique` ของตัวเอง** ไม่ใช่ `validate={{ minItems }}` แบบ TagInput
   — ตั้งใจ (แถวไม่ใช่ค่า) แต่ยังไม่ชัวร์ว่าชื่อไม่สับสน
3. **`PaymentInput` payload** — เป็น `string` ล้วน ถ้าจะ validate เลขบัตร/วันหมดอายุแยกกัน
   อาจต้องเป็น object → ยังไม่แตะในรอบนี้
4. **ยกไปใช้ที่ `hw/web`** — ยังไม่ได้ทำ (ดู §8 ว่าอะไรจะพังบ้าง)
