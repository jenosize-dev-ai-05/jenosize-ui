/* eslint-disable unicorn/consistent-function-scoping -- each harness owns its own
   useForm() instance, so it belongs inside the test that configures it. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useForm } from "./useForm";

import type { FileValidate } from "./rules";

/* `Form.Dropzone` binds the full drop surface to the same `kind: "file"` channel `Form.FileInput`
 * uses, so `FileValidate` is reused verbatim and `rules.ts` is not touched. What this file proves is
 * the binding: append-not-replace, reset, blur, the LIST-wide `maxFiles`, and where a rejection goes. */

function file(name: string, { size = 1024, type = "" } = {}): File {
  const f = new File([""], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
}

/** jsdom has no `DataTransfer`; a drop only needs the `files` list to reach `readDropContents`. */
const transfer = (files: File[]) => ({ files, items: undefined, dropEffect: "none" });

const zone = () => screen.getByRole("button", { name: /click to upload/i });
const drop = (files: File[]) => fireEvent.drop(zone(), { dataTransfer: transfer(files) });

interface Values {
  attachments: File[];
}

function Harness({
  validate,
  onSubmit = vi.fn(),
  mode,
  onReject,
}: {
  validate?: FileValidate<Values>;
  onSubmit?: (values: Values) => void;
  mode?: "onBlur";
  onReject?: (rejections: readonly { reason: string }[]) => void;
}) {
  const [form, Form] = useForm<Values>({ defaultValues: { attachments: [] }, onSubmit, ...(mode && { mode }) });
  return (
    <Form>
      <Form.Dropzone name="attachments" label="Attachments" validate={validate} onReject={onReject} />
      {/* `watch` and not `getValues` — the latter reads without subscribing, so the count would
          never re-render and every append assertion would read a stale zero. */}
      <p data-testid="count">{form.watch("attachments")?.length ?? 0}</p>
      <Form.Submit>Save</Form.Submit>
      <button type="button" onClick={() => form.reset()}>
        Reset
      </button>
    </Form>
  );
}

describe("Form.Dropzone — the value", () => {
  // #2 — the one that bites. Replacing is what a PICKER does.
  it("APPENDS a drop to the existing value instead of replacing it", async () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("1"));

    drop([file("b.pdf"), file("c.pdf")]);
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("3"));

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0].attachments.map((f: File) => f.name)).toEqual(["a.pdf", "b.pdf", "c.pdf"]);
  });

  // #1
  it("clears on reset()", async () => {
    render(<Harness />);

    drop([file("a.pdf"), file("b.pdf")]);
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("2"));

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("0"));
  });
});

describe("Form.Dropzone — the rules", () => {
  // #3
  it("blocks submit and renders the required message through Field.Error", async () => {
    const onSubmit = vi.fn();
    render(<Harness validate={{ required: true }} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Attachments is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(zone()).toHaveAttribute("aria-invalid", "true");
  });

  it("paints the visible asterisk from `validate={{ required }}`, not a `required` prop", () => {
    render(<Harness validate={{ required: true }} />);
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  // #5 — `maxFiles` bounds the LIST, so the second drop is judged against what the first left
  it("bounds the LIST with maxFiles, not one drop", async () => {
    render(<Harness validate={{ maxFiles: 4 }} />);

    drop([file("a.pdf"), file("b.pdf"), file("c.pdf")]);
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("3"));

    drop([file("d.pdf"), file("e.pdf")]);
    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("4"));
    expect(await screen.findByText("You can upload at most 4 files.")).toBeInTheDocument();
  });

  it("takes `accept` from the rules, so the drop and the resolver cannot disagree", async () => {
    render(<Harness validate={{ accept: ".pdf" }} />);

    drop([file("a.exe", { type: "application/x-msdownload" })]);
    expect(await screen.findByText("a.exe isn't an accepted file type.")).toBeInTheDocument();
    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  it("names the byte bound in a size rejection", async () => {
    render(<Harness validate={{ maxSize: 1000 }} />);

    drop([file("huge.pdf", { size: 5000 })]);
    expect(await screen.findByText("huge.pdf is larger than 1000 B.")).toBeInTheDocument();
  });
});

describe("Form.Dropzone — where a rejection goes", () => {
  // #6, both directions
  it("turns a rejection into the field's message by default", async () => {
    render(<Harness validate={{ accept: ".pdf" }} />);

    drop([file("a.exe"), file("b.exe")]);
    expect(await screen.findByText("a.exe isn't an accepted file type. (and 1 more)")).toBeInTheDocument();
  });

  it("clears that message once a drop is accepted", async () => {
    render(<Harness validate={{ accept: ".pdf" }} />);

    drop([file("a.exe")]);
    expect(await screen.findByText(/isn't an accepted file type/)).toBeInTheDocument();

    drop([file("b.pdf")]);
    await waitFor(() => expect(screen.queryByText(/isn't an accepted file type/)).not.toBeInTheDocument());
  });

  it("sets NOTHING when the caller supplies onReject", async () => {
    const onReject = vi.fn();
    render(<Harness validate={{ accept: ".pdf" }} onReject={onReject} />);

    drop([file("a.exe")]);
    await waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/isn't an accepted file type/)).not.toBeInTheDocument();
  });
});

describe("Form.Dropzone — the surrounding form", () => {
  // #4 — RHF's Controller never calls `field.onBlur` for us; `FormField`'s `<BlurScope>` owns it,
  //      and without an owner `mode: "onBlur"` would never validate this field at all.
  it("validates on blur under `mode: onBlur`", async () => {
    render(<Harness mode="onBlur" validate={{ required: true }} />);

    // A real tab-out, not `fireEvent.blur`: `BlurScope` listens for `focusout` (blur does not
    // bubble) and then reads `activeElement` one task later, so a synthetic blur reaches nothing.
    zone().focus();
    await userEvent.tab();

    expect(await screen.findByText("Attachments is required")).toBeInTheDocument();
  });

  // #7
  it("disables the zone when the field is disabled", () => {
    function Disabled() {
      const [, Form] = useForm<Values>({ defaultValues: { attachments: [] }, onSubmit: vi.fn() });
      return (
        <Form>
          <Form.Dropzone name="attachments" label="Attachments" disabled />
        </Form>
      );
    }
    render(<Disabled />);
    expect(zone()).toBeDisabled();
  });
});
