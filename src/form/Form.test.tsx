import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { z } from "zod";

import { Form } from "./Form";

const schema = z.object({ name: z.string().min(1, "Name is required") });
type Values = z.infer<typeof schema>;

function Harness({ onSubmit }: { onSubmit: (values: Values) => void }) {
  return (
    <Form<Values> schema={schema} defaultValues={{ name: "" }} onSubmit={onSubmit}>
      <Form.Input<Values> name="name" label="Name" />
      <Form.Submit>Save</Form.Submit>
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
});
