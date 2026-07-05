import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { z } from "zod";

import { Form } from "./Form";

import { useForm } from "./index";

const schema = z.object({ name: z.string().min(1, "Name is required") });
type Values = z.infer<typeof schema>;

function Harness({ onSubmit, onInvalid }: { onSubmit: (values: Values) => void; onInvalid?: (errors: unknown) => void }) {
  return (
    <Form<Values> schema={schema} defaultValues={{ name: "" }} onSubmit={onSubmit} onInvalid={onInvalid}>
      <Form.Input<Values> name="name" label="Name" />
      <Form.Submit>Save</Form.Submit>
    </Form>
  );
}

/** Bring-your-own-form harness: exposes setError/reset via buttons. */
function ControlledHarness() {
  const form = useForm<Values>({ defaultValues: { name: "" } });
  return (
    <Form<Values> form={form}>
      <Form.Input<Values> name="name" label="Name" />
      <button type="button" onClick={() => form.setError("name", { type: "server", message: "Name already taken" })}>
        Inject server error
      </button>
      <button type="button" onClick={() => form.reset()}>
        Reset
      </button>
    </Form>
  );
}

describe("Form (RHF + Zod adapter)", () => {
  it("surfaces a Zod message and blocks submit when invalid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
  });

  it("submits the validated values when valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Name"), "Jane");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ name: "Jane" });
  });

  it("calls onInvalid with the field errors on a failed submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onInvalid = vi.fn();
    render(<Harness onSubmit={onSubmit} onInvalid={onInvalid} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    await vi.waitFor(() => expect(onInvalid).toHaveBeenCalledTimes(1));
    expect(onInvalid.mock.calls[0]?.[0]).toMatchObject({ name: { message: "Name is required" } });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("renders a vertical stack and merges className layout-only via cn()", () => {
    const { container } = render(
      <Form<Values> schema={schema} defaultValues={{ name: "" }} className="gap-4">
        <Form.Input<Values> name="name" label="Name" />
      </Form>
    );
    const form = container.querySelector("form");
    expect(form).toHaveClass("flex", "flex-col", "gap-4");
    // tailwind-merge collapses the default gap-6 in favor of the caller's gap-4.
    expect(form).not.toHaveClass("gap-6");
  });

  it("passes useForm options through (mode: 'onChange' validates without a submit)", async () => {
    const user = userEvent.setup();
    render(
      <Form<Values> schema={schema} defaultValues={{ name: "" }} mode="onChange">
        <Form.Input<Values> name="name" label="Name" />
      </Form>
    );

    await user.type(screen.getByLabelText("Name"), "J");
    await user.clear(screen.getByLabelText("Name"));

    // No submit happened — mode: "onChange" surfaced the error while typing.
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
  });

  it("accepts a bring-your-own form (setError shows a server error; reset clears it)", async () => {
    const user = userEvent.setup();
    render(<ControlledHarness />);

    await user.click(screen.getByRole("button", { name: "Inject server error" }));
    expect(await screen.findByText("Name already taken")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.queryByText("Name already taken")).not.toBeInTheDocument());
  });

  it("children-as-function receives the form instance (isDirty-gated submit)", async () => {
    const user = userEvent.setup();
    render(
      <Form<Values> schema={schema} defaultValues={{ name: "" }} onSubmit={vi.fn()}>
        {(form) => (
          <>
            <Form.Input<Values> name="name" label="Name" />
            <Form.Submit disabled={!form.formState.isDirty}>Save</Form.Submit>
          </>
        )}
      </Form>
    );

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await user.type(screen.getByLabelText("Name"), "J");
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  });

  it("Form.Submit reflects isSubmitting as the Button loading state (aria-busy)", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 120));
    });
    render(<Harness onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Name"), "Jane");
    await user.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true"));
    await waitFor(() => expect(screen.getByRole("button")).not.toHaveAttribute("aria-busy"));
  });

  it("Form.Select with `options` renders the whole data-first trigger tree", () => {
    const roleSchema = z.object({ role: z.string() });
    type RoleValues = z.infer<typeof roleSchema>;
    render(
      <Form<RoleValues> schema={roleSchema} defaultValues={{ role: "" }}>
        <Form.Select<RoleValues>
          name="role"
          label="Role"
          placeholder="Pick a role"
          options={[
            { value: "design", label: "Design" },
            { value: "engineering", label: "Engineering" },
          ]}
        />
      </Form>
    );

    expect(screen.getByRole("combobox", { name: "Role" })).toBeInTheDocument();
    expect(screen.getByText("Pick a role")).toBeInTheDocument();
  });

  it("Form.Combobox with `options` renders the data-first input", () => {
    const countrySchema = z.object({ country: z.string() });
    type CountryValues = z.infer<typeof countrySchema>;
    render(
      <Form<CountryValues> schema={countrySchema} defaultValues={{ country: "" }}>
        <Form.Combobox<CountryValues> name="country" label="Country" options={[{ value: "th", label: "Thailand" }]} />
      </Form>
    );

    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
  });

  it("binds Form.NumberInput and surfaces its Zod error through Field.Error", async () => {
    const user = userEvent.setup();
    const qtySchema = z.object({ qty: z.number().min(2, "Min 2") });
    type QtyValues = z.infer<typeof qtySchema>;
    render(
      <Form<QtyValues> schema={qtySchema} defaultValues={{ qty: 1 }} onSubmit={vi.fn()}>
        <Form.NumberInput<QtyValues> name="qty" label="Qty" />
        <Form.Submit>Save</Form.Submit>
      </Form>
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Min 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Qty")).toHaveValue("1");
  });

  it("Form.Field honors an explicit `control` outside the <Form> provider", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    function Split() {
      const form = useForm<Values>({ defaultValues: { name: "" } });
      return (
        <>
          {/* Field lives OUTSIDE the provider — wired via control= */}
          <Form.Input<Values> name="name" label="Name" control={form.control} />
          <Form<Values> form={form} onSubmit={onSubmit}>
            <Form.Submit>Save</Form.Submit>
          </Form>
        </>
      );
    }
    render(<Split />);

    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ name: "Ada" });
  });
});
