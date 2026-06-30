import { z } from "zod";

import { RadioGroup, Select, toast } from "../../src";
import { Form } from "../../src/form";
import { PageHeader } from "../ui/PageHeader";

const schema = z.object({
  name: z.string().min(1, "Your name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  role: z.string().min(1, "Pick a role"),
  plan: z.enum(["free", "pro"]),
  bio: z.string().max(200, "Keep it under 200 characters").optional(),
  newsletter: z.boolean(),
  acceptTerms: z.boolean().refine((value) => value, "You must accept the terms"),
});

type Values = z.infer<typeof schema>;

const DEFAULTS: Values = {
  name: "",
  email: "",
  role: "",
  plan: "free",
  bio: "",
  newsletter: false,
  acceptTerms: false,
};

export function FormPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Form"
        description="React Hook Form + Zod bound to the Field-based controls. Validation messages flow into each control's Field.Error. Import from the jenosizeui/form subpath."
        importLine={'import { Form } from "jenosizeui/form"'}
      />

      <section className="flex max-w-md flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-fg">Validated form</h3>
          <p className="text-sm text-fg-muted">Submit empty to see Zod errors; fix the fields and submit to fire a toast.</p>
        </div>

        <div className="rounded-xl border border-border bg-bg-subtle p-6">
          <Form<Values>
            schema={schema}
            defaultValues={DEFAULTS}
            onSubmit={(values) => {
              toast.success(`Submitted as ${values.name || "anonymous"}`);
            }}
          >
            <Form.Input<Values> name="name" label="Name" placeholder="Jane Doe" fullWidth />
            <Form.Input<Values> name="email" type="email" label="Email" placeholder="jane@acme.com" fullWidth />

            <Form.Select<Values> name="role">
              <Select.Trigger placeholder="Select a role…" fullWidth />
              <Select.Content>
                <Select.Item value="design">Design</Select.Item>
                <Select.Item value="engineering">Engineering</Select.Item>
                <Select.Item value="product">Product</Select.Item>
              </Select.Content>
            </Form.Select>

            <Form.RadioGroup<Values> name="plan" aria-label="Plan" orientation="horizontal">
              <RadioGroup.Item value="free" label="Free" />
              <RadioGroup.Item value="pro" label="Pro" />
            </Form.RadioGroup>

            <Form.Textarea<Values> name="bio" label="Bio" hint="Optional, max 200 characters" fullWidth />

            <Form.Switch<Values> name="newsletter" label="Email me product updates" />
            <Form.Checkbox<Values> name="acceptTerms" label="I accept the terms" />

            <Form.Submit>Create account</Form.Submit>
          </Form>
        </div>
      </section>
    </div>
  );
}
