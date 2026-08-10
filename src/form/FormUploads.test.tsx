import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useUploads, type UploadContext } from "../components/dropzone/use-uploads";

import { useForm } from "./useForm";

import type { ArrayValidate } from "./rules";

/* `Form.Uploads` is the upload-at-PICK sibling of `Form.Dropzone`: the field holds `string[]` — the
 * ids the transport returned — not `File[]`. What this file proves is the PROJECTION (the form value
 * follows `useUploads.results`, in ROW order, never completion order) and the two submit guards that
 * only exist because the upload no longer happens at submit time. */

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
  attachments: string[];
}

/** A transport every test resolves by hand, so completion ORDER is a thing a test can choose. */
function deferred() {
  const calls: { files: File[]; resolve: (v: readonly string[]) => void; reject: (e: unknown) => void }[] = [];
  const transport = (files: File[], _ctx: UploadContext) =>
    new Promise<readonly string[]>((resolve, reject) => {
      calls.push({ files, resolve, reject });
    });
  return { transport, calls };
}

function Harness({
  transport,
  validate,
  onSubmit = vi.fn(),
}: {
  transport: (files: File[], ctx: UploadContext) => Promise<readonly string[]>;
  validate?: ArrayValidate<Values>;
  onSubmit?: (values: Values) => void;
}) {
  const [form, Form] = useForm<Values>({ defaultValues: { attachments: [] }, onSubmit });
  const uploads = useUploads<string>({ transport, concurrency: 4 });
  return (
    <Form>
      <Form.Uploads name="attachments" label="Attachments" uploads={uploads} validate={validate} />
      <p data-testid="value">{(form.watch("attachments") ?? []).join(",")}</p>
      <Form.Submit>Save</Form.Submit>
    </Form>
  );
}

describe("Form.Uploads — the projection", () => {
  it("puts the transport's ids in the field, not the Files", async () => {
    const { transport, calls } = deferred();
    render(<Harness transport={transport} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.resolve(["att_a"]);

    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("att_a"));
  });

  it("orders ids by ROW, not by which request finished first", async () => {
    const { transport, calls } = deferred();
    render(<Harness transport={transport} />);

    drop([file("a.pdf"), file("b.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(2));

    // The SECOND row lands first. A naive projection reading `results` insertion order would
    // submit ["att_b","att_a"] and quietly reorder the user's attachments.
    calls[1]!.resolve(["att_b"]);
    calls[0]!.resolve(["att_a"]);

    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("att_a,att_b"));
  });

  it("holds an unfinished row OUT of the value", async () => {
    const { transport, calls } = deferred();
    render(<Harness transport={transport} />);

    drop([file("a.pdf"), file("b.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(2));
    calls[0]!.resolve(["att_a"]);

    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("att_a"));
    expect(screen.getByTestId("value")).not.toHaveTextContent("att_b");
  });
});

describe("Form.Uploads — the submit guards", () => {
  it("REFUSES to submit while an upload is still in flight", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { transport, calls } = deferred();
    render(<Harness transport={transport} onSubmit={onSubmit} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("Wait for the uploads to finish.")).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("outranks `required` while in flight — the file IS attached, it just has not landed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { transport, calls } = deferred();
    render(<Harness transport={transport} onSubmit={onSubmit} validate={{ required: true }} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "Save" }));
    // "Attachments is required" would tell the user to attach the file they just attached: the
    // value is `[]` only because the upload has not finished.
    await waitFor(() => expect(screen.getByText("Wait for the uploads to finish.")).toBeInTheDocument());
    expect(screen.queryByText(/is required/i)).not.toBeInTheDocument();
  });

  it("REFUSES to submit while a row is failed, and accepts once it is gone", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { transport, calls } = deferred();
    render(<Harness transport={transport} onSubmit={onSubmit} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.reject(new Error("The server said 500."));
    await waitFor(() => expect(screen.getByText("The server said 500.")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("Retry or remove the failed upload.")).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();

    // Remove the failed row — the guard lifts and an empty list submits.
    await user.click(screen.getByRole("button", { name: /^Remove /i }));
    await waitFor(() => expect(screen.queryByText("The server said 500.")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  });

  it("submits the ids once everything has landed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { transport, calls } = deferred();
    render(<Harness transport={transport} onSubmit={onSubmit} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.resolve(["att_a"]);
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("att_a"));

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ attachments: ["att_a"] }), expect.anything()));
  });

  it("still runs the caller's own `check` after the built-in guards pass", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { transport, calls } = deferred();
    render(<Harness transport={transport} onSubmit={onSubmit} validate={{ check: () => "Attach the signed copy too." }} />);

    drop([file("a.pdf")]);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.resolve(["att_a"]);
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("att_a"));

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("Attach the signed copy too.")).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("Form.Uploads — the rules", () => {
  it("drives the zone's LIST-wide maxFiles from `validate.maxItems`, so there is one number", async () => {
    const { transport, calls } = deferred();
    render(<Harness transport={transport} validate={{ maxItems: 1 }} />);

    drop([file("a.pdf"), file("b.pdf")]);

    // The second file never reaches the transport: it was bucketed out as `count` at the zone.
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(screen.getByText("You can upload at most 1 files.")).toBeInTheDocument();
  });
});
