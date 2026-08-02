/* TYPE-level test — no runtime assertions, no vitest run (the include glob is
 * `*.test.tsx`). It lives here so `pnpm typecheck` fails the moment the form's
 * hard typing regresses: every `@ts-expect-error` below MUST error, and every
 * other line MUST compile.
 *
 * What it pins (docs/form-api-v2.md §9) — note that NOTHING here writes a
 * generic at a call site: the checking comes from reaching a control through the
 * `Form` that `useForm()` returned, so it cannot be lost by forgetting one.
 *  · a top-level `name` is checked against the form's shape AND the control's payload
 *  · an option `value` is checked against the FIELD's own union
 *  · an array `name` is checked against the form's ARRAY fields, `unique`/`empty` against the ROW
 *  · a ROW field's short `name` is checked against the ROW's shape + payload
 *  · a row's `validate` callback still receives the WHOLE form's values
 */
import { useForm } from "./useForm";

import type { FieldOptions } from "./fields";

type Venue = "hall-a" | "hall-b" | "online";
type Tool = "figma" | "linear";
type Role = "design" | "engineering";

interface Values {
  title: string;
  venue: Venue | null;
  seats: number | null;
  tools: Tool[];
  invites: { email: string; role: Role; count: number }[];
  orders: { ref: string; items: { sku: string; qty: number }[] }[];
}

/** A shared options const carries the field's union too — annotate and typos die here. */
const VENUES: FieldOptions<Venue> = [
  { value: "hall-a", label: "Hall A" },
  { value: "online", label: "Online" },
];

export function Probe() {
  const [form, Form] = useForm<Values>({
    defaultValues: { title: "", venue: null, seats: null, tools: [], invites: [{ email: "", role: "design", count: 0 }], orders: [] },
  });
  // The instance keeps RHF's surface, typed.
  form.setValue("venue", "hall-b");
  // @ts-expect-error — not a value `venue` accepts
  form.setValue("venue", "hall-z");

  return (
    <Form>
      <Form.Input name="title" />
      {/* @ts-expect-error — not a field of Values */}
      <Form.Input name="ttile" />
      {/* @ts-expect-error — `seats` is a number, Input emits a string */}
      <Form.Input name="seats" />
      <Form.NumberInput name="seats" />

      <Form.Select name="venue" options={VENUES} />
      <Form.Select name="venue" options={[{ value: "hall-b", label: "Hall B" }]} />
      <Form.Select
        name="venue"
        options={[
          // @ts-expect-error — "hall-z" is not in Venue
          { value: "hall-z", label: "Nope" },
        ]}
      />
      {/* a multi-value field takes its ITEM type */}
      <Form.CheckboxGroup name="tools" options={[{ value: "figma", label: "Figma" }]} />
      <Form.CheckboxGroup
        name="tools"
        options={[
          // @ts-expect-error — "sketch" is not in Tool
          { value: "sketch", label: "Sketch" },
        ]}
      />

      {/* @ts-expect-error — no such array field */}
      <Form.Array name="invitess" empty={{ email: "", role: "design", count: 0 }}>
        {() => null}
      </Form.Array>
      {/* @ts-expect-error — `title` is not an array */}
      <Form.Array name="title" empty={{ email: "" }}>
        {() => null}
      </Form.Array>
      {/* @ts-expect-error — `unique` must name a key of the ROW */}
      <Form.Array name="invites" unique="emial" empty={{ email: "", role: "design", count: 0 }}>
        {() => null}
      </Form.Array>
      {/* @ts-expect-error — `empty` must BE a row */}
      <Form.Array name="invites" empty={{ email: "" }}>
        {() => null}
      </Form.Array>

      <Form.Array name="invites" unique="email" empty={{ email: "", role: "design", count: 0 }}>
        {(row) => (
          <>
            <row.Input name="email" validate={{ required: true, equals: (v) => v.title }} />
            {/* @ts-expect-error — typo in a ROW field */}
            <row.Input name="emial" />
            {/* @ts-expect-error — `count` is a number, Input emits a string */}
            <row.Input name="count" />
            <row.NumberInput name="count" />
            <row.Select name="role" options={[{ value: "design", label: "Design" }]} />
            <row.Select
              name="role"
              options={[
                // @ts-expect-error — "sales" is not in Role
                { value: "sales", label: "Sales" },
              ]}
            />
          </>
        )}
      </Form.Array>

      {/* nested: the inner array is scoped by its parent row */}
      <Form.Array name="orders" empty={{ ref: "", items: [] }}>
        {(order) => (
          <>
            <order.Input name="ref" />
            {/* @ts-expect-error — `sku` belongs to the INNER row, not this one */}
            <order.Input name="sku" />
            <order.Array name="items" empty={{ sku: "", qty: 0 }}>
              {(item) => (
                <>
                  <item.Input name="sku" />
                  <item.NumberInput name="qty" validate={{ required: true, max: (v) => v.seats ?? 0 }} />
                  {/* @ts-expect-error — typo two levels deep is still caught */}
                  <item.NumberInput name="qtyy" />
                </>
              )}
            </order.Array>
          </>
        )}
      </Form.Array>
    </Form>
  );
}
