/* eslint-disable unicorn/consistent-function-scoping -- each harness owns its own
   useForm() instance, so it belongs inside the test that configures it. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";

import { FormMessages } from "./messages";
import { useForm } from "./useForm";

/* The v2 contract (docs/form-api-v2.md): `useForm()` owns the state, `<Form>`
 * only renders, and a rule has exactly ONE home — `validate={{…}}` on the
 * control. No schema declares the shape (`defaultValues` IS the type) and there
 * is no form-level `rules` array; a cross-field rule is a `check` that reads a
 * sibling, and a message that belongs to no field is `setFormError()`. */

const ROLES = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
];

describe("useForm + <Form> — rules from the validate bag", () => {
  function Basic({ onSubmit = vi.fn() }: { onSubmit?: (values: { name: string }) => void }) {
    const [, Form] = useForm({ defaultValues: { name: "" }, onSubmit });
    return (
      <Form>
        <Form.Input name="name" label="Name" validate={{ required: true, minLength: 3 }} />
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
  }

  it("blocks submit and shows the default required message", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Basic onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Name/)).toHaveAttribute("aria-invalid", "true");
  });

  it("`validate={{ required }}` also paints the visible asterisk", () => {
    render(<Basic />);
    expect(screen.getByLabelText(/Name/).closest("div")?.parentElement?.textContent).toContain("*");
  });

  it("runs the rules in a fixed order (required → length)", async () => {
    const user = userEvent.setup();
    render(<Basic />);

    await user.type(screen.getByLabelText(/Name/), "Jo");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Must be at least 3 characters")).toBeInTheDocument();
  });

  it("trims strings before validating AND before submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Basic onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/Name/), " ".repeat(3));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Name/), "Ada   ");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ name: "Ada" });
  });

  it("makes `required` conditional on another field", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Conditional() {
      const [, Form] = useForm({ defaultValues: { needsNote: false, note: "" }, onSubmit });
      return (
        <Form>
          <Form.Checkbox name="needsNote" label="Add a note" />
          <Form.Input name="note" label="Note" validate={{ required: (v) => v.needsNote }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Conditional />);

    // Unchecked → the empty note is fine.
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));

    await user.click(screen.getByRole("checkbox", { name: "Add a note" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Note is required")).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  // "at least one of these two" — and the reason it is `required`, not `check`:
  // an empty optional field deliberately skips its other rules, so a `check` that
  // wants to fire ON emptiness would never run.
  it("expresses one-of-two as a `required` that reads the other field", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Contact() {
      const [, Form] = useForm({ defaultValues: { email: "", phone: "" }, onSubmit });
      return (
        <Form>
          <Form.Input name="email" label="Email" validate={{ email: true, required: (v) => !v.phone }} messages={{ required: "Email or phone, please" }} />
          <Form.Input name="phone" label="Phone" validate={{ required: (v) => !v.email }} messages={{ required: "Email or phone, please" }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Contact />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findAllByText("Email or phone, please")).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();

    // Focus-on-error runs on a double rAF, so it lands AFTER this assertion — wait
    // for it, or the test types into a field the focus pass is about to leave (a
    // human cannot out-type two frames; a test can).
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Email/)));

    // Filling EITHER one satisfies both. Typing re-validates the field that CHANGED
    // (RHF's own behaviour with a resolver), so the phone message goes at once and
    // the email one goes on the next full pass — the submit below, which succeeds.
    await user.type(screen.getByLabelText(/Phone/), "02-123-4567");
    await waitFor(() => expect(screen.queryAllByText("Email or phone, please")).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.queryAllByText("Email or phone, please")).toHaveLength(0);
  });

  it("compares fields with `equals` and re-checks when the other field changes", async () => {
    const user = userEvent.setup();
    function Passwords() {
      const [, Form] = useForm({ defaultValues: { password: "", confirm: "" }, mode: "onChange" });
      return (
        <Form>
          <Form.Input name="password" label="Password" validate={{ required: true }} />
          <Form.Input name="confirm" label="Confirm" validate={{ required: true, equals: (v) => v.password }} messages={{ equals: "No match" }} />
        </Form>
      );
    }
    render(<Passwords />);

    await user.type(screen.getByLabelText(/Password/), "hunter2");
    await user.type(screen.getByLabelText(/Confirm/), "hunter");
    expect(await screen.findByText("No match")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Confirm/), "2");
    await waitFor(() => expect(screen.queryByText("No match")).not.toBeInTheDocument());
  });

  it("number rules read `0` as a real value, not as empty", async () => {
    const user = userEvent.setup();
    render(
      (() => {
        function Qty() {
          const [, Form] = useForm({ defaultValues: { qty: 0 } });
          return (
            <Form>
              <Form.NumberInput name="qty" label="Qty" validate={{ required: true, min: 2 }} />
              <Form.Submit>Save</Form.Submit>
            </Form>
          );
        }
        return <Qty />;
      })()
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    // `required` passed (0 is a value); the `min` rule is what fails.
    expect(await screen.findByText("Must be at least 2")).toBeInTheDocument();
  });

  it("derives the valid set from `options` — no oneOf rule to write", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Roles() {
      const [, Form] = useForm({ defaultValues: { role: "ghost" }, onSubmit });
      return (
        <Form>
          <Form.Select name="role" label="Role" options={ROLES} placeholder="Pick" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Roles />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Pick one of the available options")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("runs an async `check` only after the sync rules pass", async () => {
    const user = userEvent.setup();
    const taken = vi.fn(async (value: string) => (value === "ada" ? "Taken" : false));
    function Slug() {
      const [, Form] = useForm({
        defaultValues: { slug: "" },
      });
      return (
        <Form>
          <Form.Input name="slug" label="Slug" validate={{ required: true, check: (value) => taken(value) }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Slug />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Slug is required");
    expect(taken).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Slug/), "ada");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Taken")).toBeInTheDocument();
  });
});

describe("cross-field rules, banner and server errors", () => {
  // The old form-level `rules` array is gone: a rule that spans fields is a
  // `check` on the field the user must FIX, which is where the message belongs.
  it("a cross-field `check` reads a sibling and lands on the field to fix", async () => {
    const user = userEvent.setup();
    function Range() {
      const [, Form] = useForm({
        defaultValues: { from: 5, to: 1 },
      });
      return (
        <Form>
          <Form.NumberInput name="from" label="From" />
          <Form.NumberInput name="to" label="To" validate={{ check: (value, values) => (value ?? 0) < (values.from ?? 0) && "Must be after the start" }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Range />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Must be after the start")).toBeInTheDocument();
    expect(screen.getByLabelText(/To/)).toHaveAttribute("aria-invalid", "true");
  });

  // …and a verdict that belongs to NO field is an outcome of the submit, not a
  // rule: `setFormError` is the same door a server error comes through.
  it("a whole-form verdict reaches the banner through setFormError in onSubmit", async () => {
    const user = userEvent.setup();
    const saved = vi.fn();
    function Seats() {
      const [, Form] = useForm({
        defaultValues: { venue: "hall-b", seats: 100 },
        onSubmit: (values, api) => {
          if (values.venue === "hall-b" && (values.seats ?? 0) > 80) return api.setFormError("Over capacity");
          saved(values);
        },
      });
      return (
        <Form>
          <Form.NumberInput name="seats" label="Seats" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Seats />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Over capacity");
    expect(saved).not.toHaveBeenCalled();
  });

  it("`setFormError` from onSubmit lands in the banner; `setError` lands on the field", async () => {
    const user = userEvent.setup();
    function ServerErrors() {
      const [, Form] = useForm({
        defaultValues: { email: "" },
        onSubmit: (values, api) => {
          if (values.email === "taken@x.io") api.setError("email", "Already registered");
          else api.setFormError("Service unavailable");
        },
      });
      return (
        <Form>
          <Form.Input name="email" label="Email" validate={{ required: true, email: true }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<ServerErrors />);

    await user.type(screen.getByLabelText(/Email/), "taken@x.io");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Already registered")).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Email/));
    await user.type(screen.getByLabelText(/Email/), "free@x.io");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
  });

  // The `schema` option is gone, but a schema library is still usable — INSIDE a
  // field's `check`, like any other predicate. One channel, no merge semantics.
  it("a validator library still works, as a `check` on the field it validates", async () => {
    const user = userEvent.setup();
    const slugSchema = { safeParse: (v: string) => ({ success: /^[a-z-]+$/.test(v) }) };
    function Slug() {
      const [, Form] = useForm({ defaultValues: { slug: "Bad Slug", title: "" } });
      return (
        <Form>
          <Form.Input name="title" label="Title" validate={{ required: true }} />
          <Form.Input name="slug" label="Slug" validate={{ check: (value) => !slugSchema.safeParse(value).success && "Lowercase and dashes only" }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Slug />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(await screen.findByText("Lowercase and dashes only")).toBeInTheDocument();
  });
});

describe("messages", () => {
  it("cascades field override → provider → built-in default", async () => {
    const user = userEvent.setup();
    function Two() {
      const [, Form] = useForm({ defaultValues: { a: "", b: "" } });
      return (
        <Form>
          <Form.Input name="a" label="A" validate={{ required: true }} />
          <Form.Input name="b" label="B" validate={{ required: true }} messages={{ required: "B needs a value" }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(
      <FormMessages value={{ required: ({ label }) => `กรุณากรอก${label}` }}>
        <Two />
      </FormMessages>
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("กรุณากรอกA")).toBeInTheDocument();
    expect(screen.getByText("B needs a value")).toBeInTheDocument();
  });

  // Two fields, ONE rule name, two different bounds ⇒ two different sentences.
  // The override is per field, so `after`/`before` are not stuck with one wording —
  // and each message can NAME the bound it demanded, which for a computed bound
  // (`(v) => …startAt − 8h`) exists nowhere else.
  it("gives two date fields their own wording for the same rule, bound included", async () => {
    const user = userEvent.setup();
    const minusHours = (iso: string | null, hours: number) => (iso ? new Date(new Date(iso).getTime() - hours * 3_600_000).toISOString().slice(0, 10) : null);

    function Shift() {
      const [, Form] = useForm({
        defaultValues: { startAt: "2026-08-10", endAt: "2026-08-01", submitBy: "2026-08-10" },
      });
      return (
        <Form>
          <Form.DateInput name="startAt" label="Start" />
          <Form.DateInput
            name="endAt"
            label="End"
            validate={{ after: (v) => v.startAt }}
            messages={{ after: ({ min }) => `End must come after the start (${min})` }}
          />
          <Form.DateInput
            name="submitBy"
            label="Submit by"
            validate={{ before: (v) => minusHours(v.startAt, 8) }}
            messages={{ before: ({ max }) => `Requests close 8h before the shift — file it by ${max}` }}
          />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Shift />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("End must come after the start (2026-08-10)")).toBeInTheDocument();
    expect(screen.getByText("Requests close 8h before the shift — file it by 2026-08-09")).toBeInTheDocument();
  });

  // A time-only DateInput (`format="HH:mm"`) emits "09:30", which `new Date()`
  // cannot parse — every date rule used to skip in silence on those fields.
  it('date rules compare TIME-ONLY values (the `format="HH:mm"` field)', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Shift() {
      const [, Form] = useForm({
        defaultValues: { startTime: "13:00", endTime: "09:00" },
        onSubmit,
      });
      return (
        <Form>
          <Form.DateInput name="startTime" format="HH:mm" label="Start" validate={{ required: true, min: "08:00" }} />
          <Form.DateInput name="endTime" format="HH:mm" label="End" validate={{ required: true, after: (v) => v.startTime }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Shift />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Must be after 13:00")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("names the bound in the built-in default too", async () => {
    const user = userEvent.setup();
    function Dates() {
      const [, Form] = useForm({ defaultValues: { startAt: "2026-08-10", endAt: "2026-08-01" } });
      return (
        <Form>
          <Form.DateInput name="startAt" label="Start" />
          <Form.DateInput name="endAt" label="End" validate={{ after: (v) => v.startAt }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Dates />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Must be after 2026-08-10")).toBeInTheDocument();
  });
});

describe("Form.Array", () => {
  function Invites({ min = 1, max = 3 }: { min?: number; max?: number }) {
    const [, Form] = useForm({
      defaultValues: { invites: [{ email: "" }] as { email: string }[] },
      onSubmit: vi.fn(),
    });
    return (
      <Form>
        <Form.Array name="invites" label="Invites" min={min} max={max} unique="email" empty={{ email: "" }} addLabel="Add another">
          {(row) => (
            <div>
              {/* short name, checked against the ROW's shape — `row.Input`, not `Form.Input` */}
              <row.Input name="email" label={`Email ${row.index + 1}`} validate={{ required: true, email: true }} />
              <row.Remove>Remove</row.Remove>
            </div>
          )}
        </Form.Array>
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
  }

  it("adds and removes rows, and prefixes row-relative names", async () => {
    const user = userEvent.setup();
    render(<Invites />);

    await user.click(screen.getByRole("button", { name: "Add another" }));
    expect(screen.getByLabelText(/Email 2/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email 2/), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Save" }));
    // The error belongs to row 2 only.
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("disables Remove at `min` and Add at `max`", async () => {
    const user = userEvent.setup();
    render(<Invites min={1} max={2} />);

    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Add another" }));
    expect(screen.getByRole("button", { name: "Add another" })).toBeDisabled();
  });

  it("reports duplicate rows through `unique`", async () => {
    const user = userEvent.setup();
    render(<Invites />);

    await user.type(screen.getByLabelText(/Email 1/), "ada@x.io");
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.type(screen.getByLabelText(/Email 2/), "ada@x.io");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Duplicates are not allowed")).toBeInTheDocument();
  });

  it("drops a removed row's rules (a field that is gone has no rules)", async () => {
    const user = userEvent.setup();
    render(<Invites min={0} />);

    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.type(screen.getByLabelText(/Email 1/), "ada@x.io");
    // Row 2 is empty + required — remove it and the form is valid again.
    const removes = screen.getAllByRole("button", { name: "Remove" });
    await user.click(removes[1]!);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByText(/is required/)).not.toBeInTheDocument());
  });
});

describe("Form.Array — nested", () => {
  it("composes the prefix through row.Array (orders.0.items.0.sku)", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Orders() {
      const [, Form] = useForm({
        defaultValues: { orders: [{ ref: "A-1", items: [{ sku: "" }] }] as { ref: string; items: { sku: string }[] }[] },
        onSubmit,
      });
      return (
        <Form>
          <Form.Array name="orders" empty={{ ref: "", items: [] }} addLabel={null}>
            {(order) => (
              <div>
                <order.Input name="ref" label="Ref" />
                <order.Array name="items" empty={{ sku: "" }} addLabel="Add item">
                  {(item) => <item.Input name="sku" label={`SKU ${order.index}-${item.index}`} validate={{ required: true }} />}
                </order.Array>
              </div>
            )}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Orders />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    // The inner row's rule fired, which only works if its name resolved to the
    // full nested path.
    expect(await screen.findByText("SKU 0-0 is required")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/SKU 0-0/), "ABC");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ orders: [{ ref: "A-1", items: [{ sku: "ABC" }] }] });
  });
});

describe("the form instance is the escape hatch", () => {
  it("`Form.Submit form={form}` submits from outside the <form> element", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Split() {
      const [, Form] = useForm({ defaultValues: { name: "Ada" }, onSubmit });
      return (
        <>
          <Form>
            <Form.Input name="name" label="Name" validate={{ required: true }} />
          </Form>
          {/* outside the provider AND the element — owned via the form attribute */}
          <Form.Submit>Save</Form.Submit>
        </>
      );
    }
    render(<Split />);

    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("form");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it("`dirtyValues()` returns only what the user changed", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    function Patch() {
      const [, Form] = useForm({
        defaultValues: { first: "Ada", last: "Lovelace" },
        onSubmit: (_values, api) => void seen.push(api.dirtyValues()),
      });
      return (
        <Form>
          <Form.Input name="first" label="First" />
          <Form.Input name="last" label="Last" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Patch />);

    await user.clear(screen.getByLabelText(/Last/));
    await user.type(screen.getByLabelText(/Last/), "Byron");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]).toEqual({ last: "Byron" });
  });

  it("Form.Submit reflects isSubmitting as the Button loading state (aria-busy)", async () => {
    const user = userEvent.setup();
    function Slow() {
      const [, Form] = useForm({
        defaultValues: { name: "Ada" },
        onSubmit: async () => {
          await new Promise((resolve) => setTimeout(resolve, 120));
        },
      });
      return (
        <Form>
          <Form.Input name="name" label="Name" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Slow />);

    await user.click(screen.getByRole("button", { name: /Save/ }));
    await waitFor(() => expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true"));
    await waitFor(() => expect(screen.getByRole("button")).not.toHaveAttribute("aria-busy"));
  });

  it("renders a vertical stack and merges className layout-only via cn()", () => {
    function Layout() {
      const [, Form] = useForm({ defaultValues: { name: "" } });
      return (
        <Form className="gap-4">
          <Form.Input name="name" label="Name" />
        </Form>
      );
    }
    const { container } = render(<Layout />);
    const element = container.querySelector("form");
    expect(element).toHaveClass("flex", "flex-col", "gap-4");
    expect(element).not.toHaveClass("gap-6");
  });
});

describe("audit regressions — every one of these was a real defect", () => {
  // (D) was "a schema leaf must merge next to our own errors" — the whole merge
  //     problem is gone with the `schema` option. What replaced it: two errors
  //     under ONE top-level key (two fields of the same row) must both survive.
  it("two rules under the same top-level key both report", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({
        defaultValues: { rows: [{ a: "", b: "BAD" }] as { a: string; b: string }[] },
      });
      return (
        <Form>
          <Form.Array name="rows" empty={{ a: "", b: "" }} addLabel={null}>
            {(row) => (
              <>
                <row.Input name="a" label="A" validate={{ required: true }} />
                <row.Input name="b" label="B" validate={{ check: (value) => value !== "ok" && "must be ok" }} />
              </>
            )}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("A is required")).toBeInTheDocument();
    expect(screen.queryByText("must be ok"), "sibling error under an already-errored top-level key").toBeTruthy();
  });

  // (34) two <Form> for one instance ⇒ duplicate DOM ids?
  it("warns when two <Form> elements share one instance (duplicate DOM id)", () => {
    function Harness() {
      const [, Form] = useForm({ defaultValues: { a: "" } });
      return (
        <>
          <Form>
            <Form.Input name="a" label="A" />
          </Form>
          <Form>
            <span>side panel</span>
          </Form>
        </>
      );
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Harness />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("share one useForm() instance"));
    warn.mockRestore();
  });

  // (F) is the value in form state the same as the value handed to onSubmit?
  it("the trimmed value the server gets is the value the state holds", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    function Harness() {
      const [, Form] = useForm({
        defaultValues: { a: "" },
        onSubmit: (values, api) => void seen.push([values.a, api.getValues().a]),
      });
      return (
        <Form>
          <Form.Input name="a" label="A" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    await user.type(screen.getByLabelText("A"), "  hi  ");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]).toEqual(["hi", "hi"]);
  });

  // (2) async check cached by value only — does it go stale when ANOTHER field changes?
  it("an async `check` re-runs when a field it reads changes", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    function Harness() {
      const [, Form] = useForm({
        defaultValues: { mode: "strict", code: "abc" },
        mode: "onChange",
      });
      return (
        <Form>
          <Form.Input name="mode" label="Mode" />
          <Form.Input
            name="code"
            label="Code"
            validate={{
              check: (value, values) => {
                calls.push(`${values.mode}:${value}`);
                return values.mode === "strict" ? "strict rejects everything" : false;
              },
            }}
          />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("strict rejects everything")).toBeInTheDocument();

    // flip the OTHER field — the code value is unchanged, so a value-keyed cache
    // would keep reporting the stale failure
    await user.clear(screen.getByLabelText("Mode"));
    await user.type(screen.getByLabelText("Mode"), "loose");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText("strict rejects everything"), `check calls: ${calls.join(" | ")}`).not.toBeInTheDocument();
  });
});

describe("audit regressions — a11y + visibility", () => {
  // (7) an error whose field is not mounted used to block submit INVISIBLY —
  //     now the only way to make one is `setError` for a field on another step.
  it("an error with no mounted field surfaces in the banner instead of blocking silently", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({
        defaultValues: { visible: "ok", hidden: "" },
        onSubmit: (_values, api) => api.setError("hidden", "The hidden step is incomplete"),
      });
      return (
        <Form>
          <Form.Input name="visible" label="Visible" />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The hidden step is incomplete");
  });

  // A branch you switch AWAY from must not leave a ghost: its rules are gone, so
  // its errors are gone too — otherwise they reappear in the banner (the banner
  // shows exactly the errors whose field is not mounted).
  it("a field that unmounts takes its error with it", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [show, setShow] = React.useState(true);
      const [, Form] = useForm({ defaultValues: { a: "", b: "" } });
      return (
        <Form>
          <Form.Input name="a" label="A" validate={{ required: true }} />
          {show ? <Form.Input name="b" label="B" validate={{ required: true }} /> : null}
          <button type="button" onClick={() => setShow(false)}>
            hide B
          </button>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("B is required")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "hide B" }));
    await waitFor(() => expect(screen.queryByText("B is required")).not.toBeInTheDocument());
    expect(screen.queryByRole("alert"), "a hidden field's stale error must not become a banner ghost").not.toBeInTheDocument();
  });

  // …and the mirror: a banner message must MOVE to the field the moment the field
  // arrives, instead of being shown in both places.
  it("hands an orphan message back to its field when the field mounts", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [show, setShow] = React.useState(false);
      const [form, Form] = useForm({
        defaultValues: { a: "ok", b: "" },
        // a server error for a field that is NOT on screen (another step)
        onSubmit: (_values, api) => api.setError("b", "The other step is incomplete"),
      });
      return (
        <>
          <Form>
            <Form.Input name="a" label="A" />
            {show ? <Form.Input name="b" label="B" /> : null}
            <Form.Submit>Save</Form.Submit>
          </Form>
          <button type="button" onClick={() => setShow(true)}>
            show B
          </button>
          <span data-testid="dirty">{String(form.formState.isDirty)}</span>
        </>
      );
    }
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The other step is incomplete");

    await user.click(screen.getByRole("button", { name: "show B" }));
    // now B owns it: exactly one copy, and it is the field's
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(screen.getAllByText("The other step is incomplete")).toHaveLength(1);
  });

  // Removing a row SHIFTS the rows below it, so at cleanup time a row that moved
  // down looks exactly like a row that left — clearing "its" error would delete the
  // live message that just shifted into that path.
  it("removing an array row keeps the surviving row's error", async () => {
    const user = userEvent.setup();
    function Rows() {
      const [, Form] = useForm({ defaultValues: { rows: [{ a: "" }, { a: "" }] as { a: string }[] } });
      return (
        <Form>
          <Form.Array name="rows" empty={{ a: "" }} addLabel={null}>
            {(row) => (
              <>
                <row.Input name="a" label={`A${row.index}`} validate={{ required: true }} />
                <row.Remove>Remove {row.index}</row.Remove>
              </>
            )}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Rows />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findAllByText(/is required/)).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Remove 0" }));
    await waitFor(() => expect(screen.getAllByText(/is required/)).toHaveLength(1));
    expect(screen.queryByRole("alert"), "and no orphan banner from the row that left").not.toBeInTheDocument();
  });

  it("a time-only field validates its bounds", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Shift() {
      const [, Form] = useForm({ defaultValues: { start: "07:00" }, onSubmit });
      return (
        <Form>
          <Form.DateInput name="start" format="HH:mm" label="Start" validate={{ required: true, min: "08:00", max: "18:00" }} />
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Shift />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/Must be at least 08:00/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("two forms on one page keep their registries apart", async () => {
    const user = userEvent.setup();
    const saved = vi.fn();
    function Two() {
      const [, FormA] = useForm({ defaultValues: { shared: "ok" }, onSubmit: saved });
      const [, FormB] = useForm({ defaultValues: { shared: "" } });
      return (
        <>
          <FormA>
            <FormA.Input name="shared" label="A" />
            <FormA.Submit>Save A</FormA.Submit>
          </FormA>
          <FormB>
            <FormB.Input name="shared" label="B" validate={{ required: true }} />
          </FormB>
        </>
      );
    }
    render(<Two />);
    await user.click(screen.getByRole("button", { name: "Save A" }));
    // B has a same-named required field: it must neither block A nor leak into it
    await vi.waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("an async check that resolves after its field unmounts leaves no ghost", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [show, setShow] = React.useState(true);
      const [, Form] = useForm({ defaultValues: { slug: "taken" } });
      return (
        <Form>
          {show ? (
            <Form.Input
              name="slug"
              label="Slug"
              validate={{
                check: async (value) => {
                  await new Promise((r) => setTimeout(r, 150));
                  return value === "taken" ? "Already taken" : false;
                },
              }}
            />
          ) : null}
          <button type="button" onClick={() => setShow(false)}>
            hide
          </button>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "hide" })); // unmount mid-check
    await new Promise((r) => setTimeout(r, 400));
    expect(screen.queryByRole("alert"), "a verdict for a field that left must not land").not.toBeInTheDocument();
  });

  // Adding/removing a row changes the value the ARRAY-level rules judge, so the
  // verdict has to be recomputed — otherwise the row you deleted leaves its
  // message on the row that stayed.
  it("re-validates when a row is ADDED (the count changed)", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({ defaultValues: { rows: [{ a: "x" }] as { a: string }[] } });
      return (
        <Form>
          <Form.Array name="rows" label="Rows" min={2} empty={{ a: "x" }} addLabel="Add">
            {(row) => <row.Input name="a" label={`A${row.index}`} />}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Add at least 2")).toBeInTheDocument();
    // adding the missing row clears it WITHOUT another submit
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.queryByText("Add at least 2")).not.toBeInTheDocument());
  });

  it("re-validates when a row is REMOVED (the siblings changed)", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({ defaultValues: { rows: [{ a: "same" }, { a: "same" }] as { a: string }[] } });
      return (
        <Form>
          <Form.Array name="rows" label="Rows" unique="a" empty={{ a: "" }} addLabel={null}>
            {(row) => (
              <>
                <row.Input name="a" label={`A${row.index}`} />
                <row.Remove />
              </>
            )}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Duplicates are not allowed")).toBeInTheDocument();

    // deleting one of the two duplicates resolves the conflict — the verdict must
    // be recomputed, not left on the row that stayed
    await user.click(screen.getAllByRole("button", { name: "Remove row" })[1]!);
    await waitFor(() => expect(screen.queryByText("Duplicates are not allowed")).not.toBeInTheDocument());
  });

  // (C) the row group is a labelled group, like every other multi-control field
  it("Form.Array is a named group whose hint/error is its accessible description", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({ defaultValues: { rows: [] as { a: string }[] } });
      return (
        <Form>
          <Form.Array name="rows" label="Rows" hint="At least one" min={1} empty={{ a: "" }}>
            {(row) => <row.Input name="a" label="A" />}
          </Form.Array>
          <Form.Submit>Save</Form.Submit>
        </Form>
      );
    }
    render(<Harness />);
    const group = screen.getByRole("group", { name: "Rows" });
    expect(group).toHaveAccessibleDescription("At least one");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Add at least 1");
    expect(group).toHaveAccessibleDescription("Add at least 1");
  });

  // (2b) removing a row must not strand keyboard focus on document.body
  it("removing a row hands focus to Add instead of dropping it", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [, Form] = useForm({ defaultValues: { rows: [{ a: "" }, { a: "" }] as { a: string }[] } });
      return (
        <Form>
          <Form.Array name="rows" empty={{ a: "" }} addLabel="Add row">
            {(row) => (
              <>
                <row.Input name="a" label={`A${row.index}`} />
                <row.Remove>Remove</row.Remove>
              </>
            )}
          </Form.Array>
        </Form>
      );
    }
    render(<Harness />);
    const [firstRemove] = screen.getAllByRole("button", { name: "Remove" });
    await user.click(firstRemove!);
    const add = screen.getByRole("button", { name: "Add row" });
    await vi.waitFor(() => expect(document.activeElement).toBe(add));
  });
});

/* `mode` is RHF's, passed straight through — but it only works if the binding tells RHF the
 * field was blurred, and `Controller` never does that on its own. For a long while exactly one
 * control did (`Form.Input`, which wired an `onBlur` for trimming), so `mode: "onBlur"` looked
 * like it worked while every Select / NumberInput / DateInput / group silently waited for
 * submit. `FormField` now owns it for all of them — see `blur-scope.tsx`. */
describe("validation timing — `mode` reaches every control, not just text inputs", () => {
  const CHANNELS = [
    { value: "email", label: "Email" },
    { value: "phone", label: "Phone" },
  ];

  function Timing({ mode }: { mode: "onSubmit" | "onBlur" | "onChange" }) {
    const [, Form] = useForm({
      defaultValues: { channel: null as string | null, qty: null as number | null, day: null as string | null, agree: false },
      mode,
    });
    return (
      <Form>
        <Form.Select name="channel" label="Channel" placeholder="Pick one" options={CHANNELS} validate={{ required: true }} />
        <Form.NumberInput name="qty" label="Qty" validate={{ required: true }} />
        <Form.DateInput name="day" label="Day" validate={{ required: true }} />
        <Form.Checkbox name="agree" label="Agree" validate={{ required: true }} />
        <button type="button">Elsewhere</button>
      </Form>
    );
  }

  const leave = () => (screen.getByRole("button", { name: "Elsewhere" }) as HTMLElement).focus();

  it("a Select validates when focus leaves it", async () => {
    render(<Timing mode="onBlur" />);
    screen.getByRole("combobox", { name: /Channel/ }).focus();
    leave();
    expect(await screen.findByText("Channel is required")).toBeInTheDocument();
  });

  it("a NumberInput validates when focus leaves it", async () => {
    render(<Timing mode="onBlur" />);
    screen.getByLabelText(/Qty/).focus();
    leave();
    expect(await screen.findByText("Qty is required")).toBeInTheDocument();
  });

  it("a Checkbox validates when focus leaves it", async () => {
    render(<Timing mode="onBlur" />);
    screen.getByRole("checkbox", { name: /Agree/ }).focus();
    leave();
    expect(await screen.findByText("Agree is required")).toBeInTheDocument();
  });

  it("opening a Select's own popup is NOT leaving it (the popup is a portal)", async () => {
    const user = userEvent.setup();
    render(<Timing mode="onBlur" />);
    await user.click(screen.getByRole("combobox", { name: /Channel/ }));

    // Focus really did move out of the trigger's subtree — into the popup Base UI portals
    // to <body> — which is exactly the case a naive `contains(relatedTarget)` gets wrong.
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Channel is required")).not.toBeInTheDocument());
  });

  it("moving between a DateInput's segments is NOT leaving it", async () => {
    const user = userEvent.setup();
    render(<Timing mode="onBlur" />);
    const segments = screen.getAllByRole("spinbutton");
    expect(segments.length).toBeGreaterThan(1);

    segments[0]!.focus();
    await user.tab();
    expect(document.activeElement).toBe(segments[1]);
    await waitFor(() => expect(screen.queryByText("Day is required")).not.toBeInTheDocument());

    leave();
    expect(await screen.findByText("Day is required")).toBeInTheDocument();
  });

  it("`onSubmit` (the default) stays quiet until submit", async () => {
    render(<Timing mode="onSubmit" />);
    screen.getByRole("combobox", { name: /Channel/ }).focus();
    leave();
    await waitFor(() => expect(screen.queryByText("Channel is required")).not.toBeInTheDocument());
  });
});

/* ─────────────────────────────────────────────────────────── Form.ColorInput */

/**
 * The colour field's binding is the one that crosses a value boundary: the FIELD holds a CSS string
 * while the CONTROL holds the union, with `toCss` / `parseCss` between them. So what these prove is
 * not "the picker works" (that is `ColorInput.test.tsx`) but that the crossing is lossless in both
 * directions and that `required` still means what it means everywhere else.
 */
describe("Form.ColorInput — the field holds a CSS string", () => {
  function Brand({ defaultValue = "", onSubmit = vi.fn() }: { defaultValue?: string; onSubmit?: (values: { accent: string }) => void }) {
    const [, Form] = useForm({ defaultValues: { accent: defaultValue }, onSubmit });
    return (
      <Form>
        <Form.ColorInput name="accent" label="Accent" validate={{ required: true }} />
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
  }

  it("an empty string is EMPTY, so `required` fires and submit is blocked", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Brand onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Accent is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("renders the placeholder for an empty field rather than a swatch of black", () => {
    render(<Brand />);
    // The trigger's accessible name is label + VALUE, which is what a user tabbing past it hears.
    expect(screen.getByRole("button", { name: /Accent/ })).toHaveAccessibleName(/Select color/);
  });

  it("a stored string reaches the control as the union, and submits back as a string", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Brand defaultValue="#7f56d9" onSubmit={onSubmit} />);

    // parseCss ran: the trigger prints the parsed colour, not the raw stored text.
    expect(screen.getByRole("button", { name: /Accent/ })).toHaveAccessibleName(/#7f56d9/i);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toEqual({ accent: "#7f56d9" });
  });

  it("an alpha value survives the crossing — the quantisation is what makes it exact", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Brand defaultValue="#7f56d980" onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toEqual({ accent: "#7f56d980" });
  });

  it("a change made in the PANEL lands in the field as a string, not as the union", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Brand defaultValue="#7f56d9" onSubmit={onSubmit} />);

    // Open the panel and type a new colour into its value row — the outbound half of the crossing.
    await user.click(screen.getByRole("button", { name: /Accent/ }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Color value" }), { target: { value: "#12b76a" } });
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    // A string, byte for byte — not `{ kind: "solid", color: … }`, which is what reaches the field
    // if the binding forwards the union and lets the form serialise an object it cannot store.
    expect(onSubmit.mock.calls[0]![0]).toEqual({ accent: "#12b76a" });
    expect(typeof onSubmit.mock.calls[0]![0].accent).toBe("string");
  });

  it("an UNREADABLE stored value shows the placeholder instead of throwing", () => {
    // `parseCss` returns null and dev-warns; the field falls back to empty, which is the honest
    // rendering of "we could not read what was saved". Named CSS colours are deliberately unsupported.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Brand defaultValue="rebeccapurple" />);
    expect(screen.getByRole("button", { name: /Accent/ })).toHaveAccessibleName(/Select color/);
    warn.mockRestore();
  });
});
